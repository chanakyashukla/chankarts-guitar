/* =========================================================
   ChankArts Guitar — Audio Engine
   Real-time Web Audio signal chain:
   IN → gate → comp → drive → EQ → chorus → flanger → phaser
     → tremolo → delay → reverb → master → limiter → OUT
   ========================================================= */
window.CA = window.CA || {};

CA.Audio = (function () {
  "use strict";

  const S = {
    ctx: null,
    ready: false,
    stream: null,
    source: null,
    deviceId: "",
    latencyMode: "interactive",
    sampleRatePref: 0,
    monitorOn: true,
    inputGainVal: 1,
    masterVal: 0.8,
    monitorVolVal: 1,
    params: {},
    bypass: {},
    nodes: {},
    gateTimer: null,
    irTimer: null,
    curveTimer: null,
    listeners: { param: [], state: [] }
  };

  /* ---------------- helpers ---------------- */
  function now() { return S.ctx.currentTime; }

  function emit(type, data) {
    (S.listeners[type] || []).forEach(function (fn) { fn(data); });
  }

  function onParam(fn) { S.listeners.param.push(fn); }
  function onState(fn) { S.listeners.state.push(fn); }

  function dbToGain(db) { return Math.pow(10, db / 20); }

  /* ---------------- waveshaper curves ---------------- */
  function makeCurve(amount, type) {
    const n = 2048;
    const curve = new Float32Array(n);
    const k = Math.max(0.0001, amount / 100);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      let y;
      switch (type) {
        case "clean":
          y = Math.tanh(x * (1 + k * 1.2)) / Math.tanh(1 + k * 1.2);
          break;
        case "overdrive": {
          const g = 1 + k * 9;
          y = Math.tanh(x * g) / Math.tanh(g);
          y = y * 0.86 + Math.sin(x * Math.PI) * 0.03;
          break;
        }
        case "distortion": {
          const g = 1 + k * 22;
          y = Math.tanh(x * g) / Math.tanh(g);
          if (y > 0.92) y = 0.92 + (y - 0.92) * 0.35;
          if (y < -0.92) y = -0.92 + (y + 0.92) * 0.35;
          break;
        }
        case "metal": {
          const g = 1 + k * 30;
          y = Math.tanh(x * g) / Math.tanh(g);
          y = Math.sign(y) * Math.pow(Math.abs(y), 0.72);
          break;
        }
        case "fuzz": {
          const g = 1 + k * 12;
          const soft = Math.tanh(x * g);
          y = Math.sign(soft) * Math.pow(Math.abs(soft), 0.42);
          break;
        }
        case "octave": {
          const g = 1 + k * 14;
          const soft = Math.tanh(x * g);
          const rect = Math.abs(soft);
          y = (Math.sign(soft) * Math.pow(Math.abs(soft), 0.5)) * 0.85 + (rect * rect * Math.sign(x)) * 0.45;
          y = Math.tanh(y * 1.4);
          break;
        }
        default:
          y = Math.tanh(x);
      }
      curve[i] = y;
    }
    return curve;
  }

  /* ---------------- convolution impulse response ---------------- */
  function makeIR(decay, tone, preDelayMs) {
    const rate = S.ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * Math.max(0.1, decay)));
    const buf = S.ctx.createBuffer(2, len, rate);
    const pre = Math.floor((preDelayMs / 1000) * rate);
    const brightness = Math.max(0.02, tone / 100);
    let lp = 0;
    const coeff = 0.04 + brightness * 0.55;

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        if (i < pre) { data[i] = 0; continue; }
        const t = (i - pre) / (len - pre);
        const env = Math.pow(1 - t, 1.6 + (1 - brightness) * 2.2);
        const noise = Math.random() * 2 - 1;
        lp = lp + (noise - lp) * coeff;
        data[i] = lp * env * 0.9;
      }
      /* early reflections for depth */
      const taps = 7;
      for (let e = 0; e < taps; e++) {
        const pos = pre + Math.floor(Math.random() * rate * 0.06) + 1;
        if (pos < len) data[pos] += (Math.random() * 2 - 1) * 0.32 * (1 - e / taps);
      }
    }
    return buf;
  }

  /* =========================================================
     GRAPH
     ========================================================= */
  function buildGraph() {
    const ctx = S.ctx;
    const n = S.nodes;

    n.inputGain = ctx.createGain();
    n.gateGain = ctx.createGain();
    n.gateGain.gain.value = 1;

    /* ---- compressor ---- */
    n.comp = ctx.createDynamicsCompressor();
    n.compMakeup = ctx.createGain();

    /* ---- drive ---- */
    n.drivePre = ctx.createGain();
    n.driveShape = ctx.createWaveShaper();
    n.driveShape.oversample = "4x";
    n.driveTone = ctx.createBiquadFilter();
    n.driveTone.type = "lowpass";
    n.driveLevel = ctx.createGain();
    n.driveWet = ctx.createGain();
    n.driveDry = ctx.createGain();
    n.driveSum = ctx.createGain();

    /* ---- EQ ---- */
    n.eqLow = ctx.createBiquadFilter();
    n.eqLow.type = "lowshelf";
    n.eqLow.frequency.value = 120;
    n.eqMid = ctx.createBiquadFilter();
    n.eqMid.type = "peaking";
    n.eqMid.frequency.value = 700;
    n.eqMid.Q.value = 0.9;
    n.eqHigh = ctx.createBiquadFilter();
    n.eqHigh.type = "highshelf";
    n.eqHigh.frequency.value = 3600;
    n.eqAir = ctx.createBiquadFilter();
    n.eqAir.type = "peaking";
    n.eqAir.frequency.value = 8200;
    n.eqAir.Q.value = 0.8;

    /* ---- chorus ---- */
    n.chorusDelay = ctx.createDelay(0.06);
    n.chorusDelay.delayTime.value = 0.014;
    n.chorusLfo = ctx.createOscillator();
    n.chorusLfo.type = "sine";
    n.chorusLfo.frequency.value = 0.8;
    n.chorusDepth = ctx.createGain();
    n.chorusDepth.gain.value = 0.004;
    n.chorusWet = ctx.createGain();
    n.chorusDry = ctx.createGain();
    n.chorusSum = ctx.createGain();

    /* ---- flanger ---- */
    n.flangerDelay = ctx.createDelay(0.05);
    n.flangerDelay.delayTime.value = 0.004;
    n.flangerLfo = ctx.createOscillator();
    n.flangerLfo.type = "triangle";
    n.flangerLfo.frequency.value = 0.35;
    n.flangerDepth = ctx.createGain();
    n.flangerDepth.gain.value = 0.0022;
    n.flangerFb = ctx.createGain();
    n.flangerFb.gain.value = 0.35;
    n.flangerWet = ctx.createGain();
    n.flangerDry = ctx.createGain();
    n.flangerSum = ctx.createGain();

    /* ---- phaser ---- */
    n.phaserLfo = ctx.createOscillator();
    n.phaserLfo.type = "sine";
    n.phaserLfo.frequency.value = 0.55;
    n.phaserDepth = ctx.createGain();
    n.phaserDepth.gain.value = 800;
    n.phaserFb = ctx.createGain();
    n.phaserFb.gain.value = 0.25;
    n.phaserAllpass = [];
    n.phaserWet = ctx.createGain();
    n.phaserDry = ctx.createGain();
    n.phaserSum = ctx.createGain();

    /* ---- tremolo ---- */
    n.tremGain = ctx.createGain();
    n.tremGain.gain.value = 1;
    n.tremLfo = ctx.createOscillator();
    n.tremLfo.type = "sine";
    n.tremLfo.frequency.value = 4.5;
    n.tremDepth = ctx.createGain();
    n.tremDepth.gain.value = 0.32;

    /* ---- delay ---- */
    n.delayNode = ctx.createDelay(2);
    n.delayNode.delayTime.value = 0.38;
    n.delayFb = ctx.createGain();
    n.delayFb.gain.value = 0.36;
    n.delayTone = ctx.createBiquadFilter();
    n.delayTone.type = "lowpass";
    n.delayTone.frequency.value = 4200;
    n.delayWet = ctx.createGain();
    n.delayDry = ctx.createGain();
    n.delaySum = ctx.createGain();

    /* ---- reverb ---- */
    n.verbPre = ctx.createDelay(0.3);
    n.verbPre.delayTime.value = 0.018;
    n.verbTone = ctx.createBiquadFilter();
    n.verbTone.type = "lowpass";
    n.verbTone.frequency.value = 4800;
    n.verbConv = ctx.createConvolver();
    n.verbConv.normalize = true;
    n.verbWet = ctx.createGain();
    n.verbDry = ctx.createGain();
    n.verbSum = ctx.createGain();

    /* ---- master ---- */
    n.master = ctx.createGain();
    n.limiter = ctx.createDynamicsCompressor();
    n.limiter.threshold.value = -1.5;
    n.limiter.knee.value = 0;
    n.limiter.ratio.value = 20;
    n.limiter.attack.value = 0.002;
    n.limiter.release.value = 0.12;

    n.analyser = ctx.createAnalyser();
    n.analyser.fftSize = 2048;
    n.analyser.smoothingTimeConstant = 0.78;

    n.tunerAnalyser = ctx.createAnalyser();
    n.tunerAnalyser.fftSize = 2048;
    n.tunerAnalyser.smoothingTimeConstant = 0;

    n.monitor = ctx.createGain();
    n.recDest = ctx.createMediaStreamDestination();

    /* ---------- wiring ---------- */
    n.inputGain.connect(n.tunerAnalyser);          /* clean tap for the tuner */
    n.inputGain.connect(n.gateGain);
    n.gateGain.connect(n.comp);
    n.comp.connect(n.compMakeup);

    /* drive */
    n.compMakeup.connect(n.driveDry);
    n.driveDry.connect(n.driveSum);
    n.compMakeup.connect(n.drivePre);
    n.drivePre.connect(n.driveShape);
    n.driveShape.connect(n.driveTone);
    n.driveTone.connect(n.driveLevel);
    n.driveLevel.connect(n.driveWet);
    n.driveWet.connect(n.driveSum);

    /* eq */
    n.driveSum.connect(n.eqLow);
    n.eqLow.connect(n.eqMid);
    n.eqMid.connect(n.eqHigh);
    n.eqHigh.connect(n.eqAir);

    /* chorus */
    n.eqAir.connect(n.chorusDry);
    n.chorusDry.connect(n.chorusSum);
    n.eqAir.connect(n.chorusDelay);
    n.chorusDelay.connect(n.chorusWet);
    n.chorusWet.connect(n.chorusSum);
    n.chorusLfo.connect(n.chorusDepth);
    n.chorusDepth.connect(n.chorusDelay.delayTime);

    /* flanger */
    n.chorusSum.connect(n.flangerDry);
    n.flangerDry.connect(n.flangerSum);
    n.chorusSum.connect(n.flangerDelay);
    n.flangerDelay.connect(n.flangerWet);
    n.flangerWet.connect(n.flangerSum);
    n.flangerDelay.connect(n.flangerFb);
    n.flangerFb.connect(n.flangerDelay);
    n.flangerLfo.connect(n.flangerDepth);
    n.flangerDepth.connect(n.flangerDelay.delayTime);

    /* phaser (chain of allpasses built on demand) */
    n.flangerSum.connect(n.phaserDry);
    n.phaserDry.connect(n.phaserSum);
    buildPhaserStages(4);
    n.flangerSum.connect(n.phaserIn);
    n.phaserIn.connect(n.phaserWet);
    n.phaserWet.connect(n.phaserSum);
    n.phaserLfo.connect(n.phaserDepth);

    /* tremolo */
    n.phaserSum.connect(n.tremGain);

    /* delay */
    n.tremGain.connect(n.delayDry);
    n.delayDry.connect(n.delaySum);
    n.tremGain.connect(n.delayNode);
    n.delayNode.connect(n.delayTone);
    n.delayTone.connect(n.delayWet);
    n.delayWet.connect(n.delaySum);
    n.delayNode.connect(n.delayFb);
    n.delayFb.connect(n.delayNode);

    /* reverb */
    n.delaySum.connect(n.verbDry);
    n.verbDry.connect(n.verbSum);
    n.delaySum.connect(n.verbPre);
    n.verbPre.connect(n.verbTone);
    n.verbTone.connect(n.verbConv);
    n.verbConv.connect(n.verbWet);
    n.verbWet.connect(n.verbSum);

    /* master */
    n.verbSum.connect(n.master);
    n.master.connect(n.limiter);
    n.limiter.connect(n.analyser);
    n.analyser.connect(n.monitor);
    n.monitor.connect(ctx.destination);
    n.limiter.connect(n.recDest);

    /* start LFOs */
    [n.chorusLfo, n.flangerLfo, n.phaserLfo, n.tremLfo].forEach(function (o) {
      try { o.start(0); } catch (e) { /* already started */ }
    });

    n.verbConv.buffer = makeIR(2.4, 58, 18);
  }

  function buildPhaserStages(count) {
    const ctx = S.ctx;
    const n = S.nodes;
    const prevIn = n.phaserIn;
    /* disconnect previous chain */
    if (n.phaserChain) {
      n.phaserChain.forEach(function (node) {
        try { node.disconnect(); } catch (e) {}
      });
      if (n.phaserLast) {
        try { n.phaserLast.disconnect(); } catch (e) {}
      }
    }
    if (prevIn) { try { prevIn.disconnect(); } catch (e) {} }

    n.phaserIn = ctx.createGain();
    n.phaserChain = [];
    let node = n.phaserIn;
    for (let i = 0; i < count; i++) {
      const ap = ctx.createBiquadFilter();
      ap.type = "allpass";
      ap.frequency.value = 400 + i * 320;
      ap.Q.value = 0.7;
      n.phaserDepth.connect(ap.frequency);
      node.connect(ap);
      node = ap;
      n.phaserChain.push(ap);
    }
    node.connect(n.phaserFb);
    n.phaserFb.connect(n.phaserIn);
    node.connect(n.phaserWet);
    n.phaserLast = node;
    /* feed the phaser chain from the previous stage in the signal path */
    if (n.flangerSum) n.flangerSum.connect(n.phaserIn);
  }

  /* =========================================================
     PARAM APPLICATION
     ========================================================= */
  const handlers = {
    "gate.threshold": function () { /* handled by gate poll loop */ },
    "gate.release": function () { /* handled by gate poll loop */ },
    "gate.floor": function () { /* handled by gate poll loop */ },

    "comp.threshold": function (v) { S.nodes.comp.threshold.value = v; },
    "comp.ratio": function (v) { S.nodes.comp.ratio.value = v; },
    "comp.attack": function (v) { S.nodes.comp.attack.value = v; },
    "comp.release": function (v) { S.nodes.comp.release.value = v; },
    "comp.makeup": function (v) { S.nodes.compMakeup.gain.value = dbToGain(v); },

    "drive.type": function () { scheduleCurve(); },
    "drive.amount": function () { scheduleCurve(); },
    "drive.tone": function (v) {
      const freq = 400 * Math.pow(2, (v / 100) * 5.4);
      S.nodes.driveTone.frequency.setTargetAtTime(freq, now(), 0.02);
    },
    "drive.level": function (v) { S.nodes.driveLevel.gain.value = (v / 100) * 1.35; },
    "drive.mix": function (v) { applyMix("drive", v); },

    "eq.low": function (v) { S.nodes.eqLow.gain.value = v; },
    "eq.mid": function (v) { S.nodes.eqMid.gain.value = v; },
    "eq.midFreq": function (v) { S.nodes.eqMid.frequency.value = v; },
    "eq.high": function (v) { S.nodes.eqHigh.gain.value = v; },
    "eq.air": function (v) { S.nodes.eqAir.gain.value = v; },

    "chorus.rate": function (v) { S.nodes.chorusLfo.frequency.setTargetAtTime(v, now(), 0.05); },
    "chorus.depth": function (v) { S.nodes.chorusDepth.gain.value = 0.0002 + (v / 100) * 0.0085; },
    "chorus.mix": function (v) { applyMix("chorus", v); },

    "flanger.rate": function (v) { S.nodes.flangerLfo.frequency.setTargetAtTime(v, now(), 0.05); },
    "flanger.depth": function (v) { S.nodes.flangerDepth.gain.value = 0.00005 + (v / 100) * 0.0038; },
    "flanger.feedback": function (v) { S.nodes.flangerFb.gain.value = (v / 100) * 0.92; },
    "flanger.mix": function (v) { applyMix("flanger", v); },

    "phaser.rate": function (v) { S.nodes.phaserLfo.frequency.setTargetAtTime(v, now(), 0.05); },
    "phaser.depth": function (v) { S.nodes.phaserDepth.gain.value = (v / 100) * 1600; },
    "phaser.feedback": function (v) { S.nodes.phaserFb.gain.value = (v / 100) * 0.88; },
    "phaser.stages": function (v) {
      buildPhaserStages(parseInt(v, 10) || 4);
      /* re-apply current levels */
      applyMix("phaser", S.params["phaser.mix"]);
    },
    "phaser.mix": function (v) { applyMix("phaser", v); },

    "tremolo.rate": function (v) { S.nodes.tremLfo.frequency.setTargetAtTime(v, now(), 0.05); },
    "tremolo.depth": function (v) {
      const d = v / 100;
      S.nodes.tremDepth.gain.value = d / 2;
      S.nodes.tremGain.gain.value = 1 - d / 2;
    },
    "tremolo.shape": function (v) { S.nodes.tremLfo.type = v === "square" ? "square" : (v === "triangle" ? "triangle" : "sine"); },

    "delay.time": function (v) { S.nodes.delayNode.delayTime.setTargetAtTime(v, now(), 0.08); },
    "delay.feedback": function (v) { S.nodes.delayFb.gain.value = (v / 100) * 0.94; },
    "delay.tone": function (v) {
      const freq = 700 * Math.pow(2, (v / 100) * 5.2);
      S.nodes.delayTone.frequency.setTargetAtTime(freq, now(), 0.03);
    },
    "delay.mix": function (v) { applyMix("delay", v); },

    "reverb.decay": function () { scheduleIR(); },
    "reverb.preDelay": function (v) { S.nodes.verbPre.delayTime.setTargetAtTime(v / 1000, now(), 0.05); },
    "reverb.tone": function () { scheduleIR(); },
    "reverb.mix": function (v) { applyMix("reverb", v); }
  };

  function applyMix(id, v) {
    const n = S.nodes;
    const on = S.bypass[id] !== false;
    const mix = on ? v / 100 : 0;

    if (id === "reverb") {
      /* reverb is voiced slightly wetter than a straight crossfade */
      n.verbWet.gain.setTargetAtTime(mix * 1.15, now(), 0.03);
      n.verbDry.gain.setTargetAtTime(1 - mix * 0.55, now(), 0.03);
      return;
    }
    n[id + "Wet"].gain.setTargetAtTime(mix, now(), 0.03);
    n[id + "Dry"].gain.setTargetAtTime(1 - mix, now(), 0.03);
  }

  function scheduleCurve() {
    if (S.curveTimer) clearTimeout(S.curveTimer);
    S.curveTimer = setTimeout(function () {
      const type = S.params["drive.type"] || "overdrive";
      const amount = S.params["drive.amount"] != null ? S.params["drive.amount"] : 40;
      S.nodes.driveShape.curve = makeCurve(amount, type);
      S.nodes.drivePre.gain.value = 0.7 + (amount / 100) * 2.4;
    }, 40);
  }

  function scheduleIR() {
    if (S.irTimer) clearTimeout(S.irTimer);
    S.irTimer = setTimeout(function () {
      const decay = S.params["reverb.decay"] || 2.4;
      const tone = S.params["reverb.tone"] != null ? S.params["reverb.tone"] : 58;
      const pre = S.params["reverb.preDelay"] || 18;
      S.nodes.verbConv.buffer = makeIR(decay, tone, pre);
    }, 260);
  }

  /* ---------------- gate poll loop ---------------- */
  function startGateLoop() {
    if (S.gateTimer) clearInterval(S.gateTimer);
    const buf = new Float32Array(S.nodes.tunerAnalyser.fftSize);
    S.gateTimer = setInterval(function () {
      if (!S.ready) return;
      const thr = S.params["gate.threshold"] != null ? S.params["gate.threshold"] : -62;
      const release = S.params["gate.release"] || 0.18;
      const floor = (S.params["gate.floor"] || 0) / 100;
      const on = S.bypass.gate !== false;

      S.nodes.tunerAnalyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const db = 20 * Math.log10(Math.max(1e-7, rms));

      const g = S.nodes.gateGain.gain;
      if (!on) {
        g.setTargetAtTime(1, now(), 0.02);
      } else if (db >= thr) {
        g.setTargetAtTime(1, now(), 0.008);   /* fast open */
      } else {
        g.setTargetAtTime(floor, now(), release / 3);  /* smooth close */
      }

      /* tuner + meter are polled by their own modules */
      if (S.meterCallback) S.meterCallback(db);
    }, 22);
  }

  /* =========================================================
     PUBLIC API
     ========================================================= */
  async function start(deviceId) {
    stop();
    const constraints = {
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: { ideal: 1 },
        latency: { ideal: 0 }
      }
    };
    if (deviceId) {
      constraints.audio.deviceId = { exact: deviceId };
      S.deviceId = deviceId;
    }

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    S.stream = stream;

    if (!S.ctx || S.ctx.state === "closed") {
      const opts = { latencyHint: S.latencyMode === "balanced" ? "balanced" : (S.latencyMode === "playback" ? "playback" : "interactive") };
      if (S.sampleRatePref) opts.sampleRate = S.sampleRatePref;
      S.ctx = new (window.AudioContext || window.webkitAudioContext)(opts);
      buildGraph();
      startGateLoop();
    }

    if (S.ctx.state === "suspended") await S.ctx.resume();

    S.source = S.ctx.createMediaStreamSource(stream);
    S.source.connect(S.nodes.inputGain);

    S.ready = true;
    /* re-apply every parameter to fresh nodes */
    Object.keys(S.params).forEach(function (key) {
      if (key.indexOf("._on") !== -1) return;
      applyParam(key, S.params[key], true);
    });
    CA.EFFECT_DEFS.forEach(function (fx) { setBypass(fx.id, S.bypass[fx.id] !== false); });

    /* restore user gain staging */
    S.nodes.inputGain.gain.value = S.inputGainVal;
    S.nodes.master.gain.value = S.masterVal;
    S.nodes.monitor.gain.value = S.monitorOn ? S.monitorVolVal : 0;

    emit("state", getState());
    return getState();
  }

  function stop() {
    S.ready = false;
    if (S.source) { try { S.source.disconnect(); } catch (e) {} S.source = null; }
    if (S.stream) {
      S.stream.getTracks().forEach(function (t) { t.stop(); });
      S.stream = null;
    }
    emit("state", getState());
  }

  async function restart() {
    if (S.ctx) {
      try { await S.ctx.close(); } catch (e) {}
    }
    S.ctx = null;
    S.nodes = {};
    return start(S.deviceId);
  }

  function applyParam(key, value, silent) {
    S.params[key] = value;
    if (!S.ready || !S.nodes.inputGain) return;
    const fn = handlers[key];
    if (fn) fn(value);
    if (!silent) emit("param", { key: key, value: value });
  }

  function setBypass(id, on) {
    S.bypass[id] = !on; /* on = effect active */
    if (!S.ready || !S.nodes.inputGain) return;
    if (id === "drive" || id === "chorus" || id === "flanger" || id === "phaser" || id === "delay" || id === "reverb") {
      applyMix(id, S.params[id + ".mix"] != null ? S.params[id + ".mix"] : 50);
    } else if (id === "tremolo") {
      const depth = on ? (S.params["tremolo.depth"] || 65) / 100 : 0;
      S.nodes.tremDepth.gain.setTargetAtTime(depth / 2, now(), 0.03);
      S.nodes.tremGain.gain.setTargetAtTime(1 - depth / 2, now(), 0.03);
    } else if (id === "comp") {
      S.nodes.comp.threshold.value = on ? (S.params["comp.threshold"] || -18) : 0;
      S.nodes.comp.ratio.value = on ? (S.params["comp.ratio"] || 4) : 1;
      S.nodes.compMakeup.gain.value = on ? dbToGain(S.params["comp.makeup"] || 0) : 1;
    } else if (id === "eq") {
      const active = on;
      S.nodes.eqLow.gain.value = active ? (S.params["eq.low"] || 0) : 0;
      S.nodes.eqMid.gain.value = active ? (S.params["eq.mid"] || 0) : 0;
      S.nodes.eqHigh.gain.value = active ? (S.params["eq.high"] || 0) : 0;
      S.nodes.eqAir.gain.value = active ? (S.params["eq.air"] || 0) : 0;
    }
    /* gate handled in poll loop */
    emit("state", getState());
  }

  function setMaster(v01) {
    S.masterVal = v01;
    if (S.ready && S.nodes.master) S.nodes.master.gain.setTargetAtTime(v01, now(), 0.03);
  }

  function setMonitor(on) {
    S.monitorOn = on;
    if (S.ready && S.nodes.monitor) {
      S.nodes.monitor.gain.setTargetAtTime(on ? S.monitorVolVal : 0, now(), 0.03);
    }
    emit("state", getState());
  }

  function setMonitorVolume(v01) {
    S.monitorVolVal = v01;
    if (S.ready && S.nodes.monitor && S.monitorOn) {
      S.nodes.monitor.gain.setTargetAtTime(v01, now(), 0.03);
    }
  }

  function setInputGain(v) {
    S.inputGainVal = v;
    if (S.ready && S.nodes.inputGain) S.nodes.inputGain.gain.setTargetAtTime(v, now(), 0.03);
  }

  function onMeter(cb) { S.meterCallback = cb; }

  function getTunerBuffer() {
    if (!S.ready) return null;
    const buf = new Float32Array(S.nodes.tunerAnalyser.fftSize);
    S.nodes.tunerAnalyser.getFloatTimeDomainData(buf);
    return buf;
  }

  function getAnalyser() {
    return S.ready ? S.nodes.analyser : null;
  }

  function getRecStream() {
    return S.ready ? S.nodes.recDest.stream : null;
  }

  function getRecNode() {
    return S.ready ? S.nodes.limiter : null;
  }

  function getCtx() { return S.ctx; }

  function getState() {
    return {
      ready: S.ready,
      deviceId: S.deviceId,
      monitorOn: S.monitorOn,
      bypass: Object.assign({}, S.bypass),
      ctx: S.ctx
    };
  }

  function setLatencyMode(mode) { S.latencyMode = mode; }
  function setSampleRatePref(rate) { S.sampleRatePref = rate; }
  function getParams() { return Object.assign({}, S.params); }

  return {
    start: start,
    stop: stop,
    restart: restart,
    applyParam: applyParam,
    setBypass: setBypass,
    setMaster: setMaster,
    setMonitor: setMonitor,
    setMonitorVolume: setMonitorVolume,
    setInputGain: setInputGain,
    onMeter: onMeter,
    onParam: onParam,
    onState: onState,
    getTunerBuffer: getTunerBuffer,
    getAnalyser: getAnalyser,
    getRecStream: getRecStream,
    getRecNode: getRecNode,
    getCtx: getCtx,
    getState: getState,
    getParams: getParams,
    setLatencyMode: setLatencyMode,
    setSampleRatePref: setSampleRatePref
  };
})();
