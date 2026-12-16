/* =========================================================
   ChankArts Guitar — Chromatic Tuner
   Autocorrelation pitch detection + strobe-style gauge.
   ========================================================= */
window.CA = window.CA || {};

CA.Tuner = (function () {
  "use strict";

  const NOTES = ["C", "C\u266F", "D", "D\u266F", "E", "F", "F\u266F", "G", "G\u266F", "A", "A\u266F", "B"];
  const STRINGS = [
    { name: "E2", note: "E", freq: 82.41 },
    { name: "A2", note: "A", freq: 110.0 },
    { name: "D3", note: "D", freq: 146.83 },
    { name: "G3", note: "G", freq: 196.0 },
    { name: "B3", note: "B", freq: 246.94 },
    { name: "E4", note: "E", freq: 329.63 }
  ];

  const S = {
    ref: 440,
    running: false,
    raf: null,
    lastNote: null,
    stableCount: 0,
    canvas: null,
    ctx2d: null,
    needle: 0,       /* smoothed cents for animation */
    level: 0
  };

  /* ---------- pitch detection (autocorrelation) ---------- */
  function autoCorrelate(buf, sampleRate) {
    const SIZE = buf.length;
    let rms = 0;
    for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.006) return { freq: -1, rms: rms };

    /* trim edges below threshold */
    let r1 = 0, r2 = SIZE - 1;
    const thres = 0.18;
    for (let i = 0; i < SIZE / 2; i++) {
      if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    }
    for (let i = 1; i < SIZE / 2; i++) {
      if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
    }
    const data = buf.subarray(r1, r2);
    const N = data.length;
    if (N < 256) return { freq: -1, rms: rms };

    const MAX_SAMPLES = 1200;
    const step = N > MAX_SAMPLES ? Math.floor(N / MAX_SAMPLES) : 1;
    const size = Math.floor(N / step);
    const c = new Float32Array(size);

    for (let lag = 0; lag < size; lag++) {
      let sum = 0;
      for (let i = 0; i < size - lag; i++) {
        sum += data[i * step] * data[(i + lag) * step];
      }
      c[lag] = sum;
    }

    let d = 0;
    while (d < size - 1 && c[d] > c[d + 1]) d++;

    let maxVal = -1, maxPos = -1;
    for (let i = d; i < size; i++) {
      if (c[i] > maxVal) { maxVal = c[i]; maxPos = i; }
    }
    if (maxPos <= 0) return { freq: -1, rms: rms };

    /* parabolic interpolation */
    let T0 = maxPos;
    const x1 = c[maxPos - 1] || 0;
    const x2 = c[maxPos];
    const x3 = c[maxPos + 1] || 0;
    const denom = x1 - 2 * x2 + x3;
    if (denom !== 0) T0 = maxPos + (0.5 * (x1 - x3)) / denom;

    const freq = sampleRate / (T0 * step);
    if (freq < 25 || freq > 2500) return { freq: -1, rms: rms };
    return { freq: freq, rms: rms };
  }

  function freqToNote(freq) {
    const midi = 69 + 12 * Math.log2(freq / S.ref);
    const nearest = Math.round(midi);
    const cents = Math.round((midi - nearest) * 100);
    const name = NOTES[((nearest % 12) + 12) % 12];
    const octave = Math.floor(nearest / 12) - 1;
    return {
      name: name,
      octave: octave,
      label: name + octave,
      cents: cents,
      freq: freq,
      midi: nearest
    };
  }

  function nearestString(freq) {
    let best = STRINGS[0], bestDiff = Infinity;
    STRINGS.forEach(function (s) {
      const diff = Math.abs(Math.log2(freq / s.freq));
      if (diff < bestDiff) { bestDiff = diff; best = s; }
    });
    return bestDiff < 0.09 ? best.name : null;
  }

  /* ---------- UI ---------- */
  function el(id) { return document.getElementById(id); }

  function drawGauge(cents, active) {
    const canvas = S.canvas;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const g = S.ctx2d;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    const styles = getComputedStyle(document.body);
    const accent = styles.getPropertyValue("--accent").trim() || "#2fd3ff";
    const ok = styles.getPropertyValue("--ok").trim() || "#2fe0a0";
    const muted = styles.getPropertyValue("--muted").trim() || "#7d92b4";
    const line = styles.getPropertyValue("--line").trim() || "#17233a";

    const cx = w / 2;
    const cy = h * 0.92;
    const radius = Math.min(w * 0.42, h * 0.86);

    /* arc */
    g.lineWidth = 12;
    g.lineCap = "round";
    for (let i = -50; i <= 50; i += 2) {
      const a0 = Math.PI + ((i - 1) / 50) * (Math.PI / 2);
      const a1 = Math.PI + ((i + 1) / 50) * (Math.PI / 2);
      const inTune = Math.abs(i) <= 5;
      g.strokeStyle = inTune ? ok : line;
      g.globalAlpha = active ? (inTune ? 0.85 : 0.6) : 0.3;
      g.beginPath();
      g.arc(cx, cy, radius, a0, a1);
      g.stroke();
    }
    g.globalAlpha = 1;

    /* ticks */
    for (let i = -50; i <= 50; i += 10) {
      const a = Math.PI + (i / 50) * (Math.PI / 2);
      const inner = radius - 22;
      const outer = radius + 20;
      g.strokeStyle = i === 0 ? accent : muted;
      g.lineWidth = i === 0 ? 3 : 1.5;
      g.globalAlpha = i === 0 ? 1 : 0.45;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      g.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      g.stroke();
    }
    g.globalAlpha = 1;

    /* needle */
    const target = Math.max(-50, Math.min(50, cents));
    S.needle += (target - S.needle) * 0.16;
    const na = Math.PI + (S.needle / 50) * (Math.PI / 2);
    const nLen = radius - 30;

    g.strokeStyle = accent;
    g.lineWidth = 5;
    g.shadowBlur = 26;
    g.shadowColor = accent;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(na) * nLen, cy + Math.sin(na) * nLen);
    g.stroke();
    g.shadowBlur = 0;

    /* hub */
    g.fillStyle = accent;
    g.beginPath();
    g.arc(cx, cy, 9, 0, Math.PI * 2);
    g.fill();

    /* labels */
    g.fillStyle = muted;
    g.font = "600 11px " + getComputedStyle(document.body).getPropertyValue("--font");
    g.textAlign = "center";
    g.fillText("\u266D FLAT", cx - radius * 0.82, cy - 16);
    g.fillText("SHARP \u266F", cx + radius * 0.82, cy - 16);

    /* level bubbles */
    const bubbleCount = 22;
    for (let i = 0; i < bubbleCount; i++) {
      const t = i / (bubbleCount - 1);
      const bx = w * 0.08 + t * w * 0.84;
      const lit = S.level * bubbleCount * 1.15 > i;
      g.fillStyle = lit ? accent : line;
      g.globalAlpha = lit ? 0.75 : 0.5;
      g.beginPath();
      g.arc(bx, 20, lit ? 5 : 3.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function update() {
    if (!S.running) return;

    const buf = CA.Audio.getTunerBuffer();
    if (!buf) {
      drawGauge(S.needle, false);
      S.raf = requestAnimationFrame(update);
      return;
    }

    /* signal level */
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    S.level += (Math.min(1, rms * 6) - S.level) * 0.25;

    const result = autoCorrelate(buf, CA.Audio.getCtx().sampleRate);

    const noteEl = el("tunerNote");
    const octEl = el("tunerOctave");
    const freqEl = el("tunerFreq");
    const centsEl = el("tunerCents");
    const stateEl = el("tunerState");

    if (result.freq > 0 && rms > 0.008) {
      const note = freqToNote(result.freq);
      noteEl.textContent = note.name;
      octEl.textContent = note.octave;
      freqEl.textContent = note.freq.toFixed(1);
      const centsTxt = (note.cents > 0 ? "+" : "") + note.cents;
      centsEl.textContent = centsTxt + " cents";

      noteEl.classList.remove("in-tune");
      stateEl.classList.remove("good", "flat", "sharp");
      if (Math.abs(note.cents) <= 4) {
        stateEl.textContent = "IN TUNE";
        stateEl.classList.add("good");
        noteEl.classList.add("in-tune");
      } else if (note.cents < 0) {
        stateEl.textContent = "TUNE UP";
        stateEl.classList.add("sharp");
      } else {
        stateEl.textContent = "TUNE DOWN";
        stateEl.classList.add("flat");
      }

      /* string highlight */
      const sName = nearestString(result.freq);
      document.querySelectorAll(".string-chip").forEach(function (chip) {
        chip.classList.toggle("active", chip.dataset.string === sName);
      });

      drawGauge(note.cents, true);
    } else {
      noteEl.textContent = "\u2013";
      octEl.textContent = "";
      freqEl.textContent = "0.0";
      centsEl.textContent = "0 cents";
      stateEl.textContent = "PLAY A STRING";
      stateEl.classList.remove("good", "flat", "sharp");
      noteEl.classList.remove("in-tune");
      drawGauge(S.needle, false);
    }

    S.raf = requestAnimationFrame(update);
  }

  function init() {
    S.canvas = el("tunerCanvas");
    S.ctx2d = S.canvas.getContext("2d");

    const wrap = el("tunerStrings");
    wrap.innerHTML = STRINGS.map(function (s) {
      return '<div class="string-chip" data-string="' + s.name + '">' +
        '<span class="s-name">' + s.note + "</span>" +
        '<span class="s-freq">' + s.name + " \u00B7 " + s.freq.toFixed(0) + " Hz</span>" +
        "</div>";
    }).join("");

    wrap.addEventListener("click", function (e) {
      const chip = e.target.closest(".string-chip");
      if (!chip) return;
      wrap.querySelectorAll(".string-chip").forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
    });

    el("refDownBtn").addEventListener("click", function () {
      S.ref = Math.max(415, S.ref - 1);
      el("tunerRef").textContent = S.ref;
    });
    el("refUpBtn").addEventListener("click", function () {
      S.ref = Math.min(466, S.ref + 1);
      el("tunerRef").textContent = S.ref;
    });

    window.addEventListener("resize", function () { drawGauge(S.needle, false); });
  }

  function start() {
    if (S.running) return;
    S.running = true;
    S.raf = requestAnimationFrame(update);
  }

  function stop() {
    S.running = false;
    if (S.raf) cancelAnimationFrame(S.raf);
  }

  return { init: init, start: start, stop: stop, ref: function () { return S.ref; } };
})();
