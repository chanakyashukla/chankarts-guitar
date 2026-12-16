/* =========================================================
   ChankArts Guitar — Application Controller
   Builds the pedalboard UI, wires controls, presets, themes,
   keyboard shortcuts and the engine lifecycle.
   ========================================================= */
window.CA = window.CA || {};

CA.App = (function () {
  "use strict";

  const STORE = {
    theme: "ca.theme",
    params: "ca.params",
    custom: "ca.customPresets",
    device: "ca.device",
    monitor: "ca.monitor",
    master: "ca.master",
    inputGain: "ca.inputGain",
    monitorVol: "ca.monitorVol",
    latency: "ca.latency",
    sampleRate: "ca.sampleRate"
  };

  const S = {
    params: {},
    presets: [],
    activePreset: null,
    activeView: "pedalboard",
    globalBypass: false,
    savedBypass: null,
    custom: []
  };

  function el(id) { return document.getElementById(id); }
  function store(key, value) {
    try {
      if (value === undefined) return JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { return null; }
  }
  function storeRaw(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* =========================================================
     RANGE / VALUE HELPERS
     ========================================================= */
  function updateRangeFill(input) {
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const pct = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  }

  function updateParamReadout(key) {
    const readout = document.querySelector('[data-readout="' + key + '"]');
    if (readout) readout.textContent = CA.formatParam(key, S.params[key]);
  }

  /* =========================================================
     PEDALBOARD UI
     ========================================================= */
  function buildPedals() {
    const grid = el("pedalGrid");
    grid.innerHTML = "";

    CA.EFFECT_DEFS.forEach(function (fx) {
      const article = document.createElement("article");
      article.className = "pedal";
      article.dataset.effect = fx.id;

      const head = document.createElement("div");
      head.className = "pedal-head";
      head.innerHTML =
        '<div class="pedal-icon">' + fx.icon + "</div>" +
        '<div class="pedal-title"><h3>' + fx.name + "</h3><small>" + fx.tagline + "</small></div>" +
        '<button class="bypass-btn" data-bypass="' + fx.id + '">ON</button>';
      article.appendChild(head);

      const paramsWrap = document.createElement("div");
      paramsWrap.className = "pedal-params";

      fx.params.forEach(function (p) {
        const key = fx.id + "." + p.key;
        const box = document.createElement("div");
        box.className = "param" + (p.full ? " full" : "");

        if (p.type === "select") {
          box.innerHTML = "<label>" + p.name + "</label>";
          const sel = document.createElement("select");
          sel.dataset.param = key;
          p.options.forEach(function (o) {
            const opt = document.createElement("option");
            opt.value = o[0];
            opt.textContent = o[1];
            sel.appendChild(opt);
          });
          sel.value = String(S.params[key]);
          sel.addEventListener("change", function () {
            setParam(key, sel.value);
          });
          box.appendChild(sel);
        } else {
          const label = document.createElement("label");
          label.innerHTML = "<span>" + p.name + "</span>" +
            '<b data-readout="' + key + '">' + CA.formatParam(key, S.params[key]) + "</b>";
          const range = document.createElement("input");
          range.type = "range";
          range.min = p.min;
          range.max = p.max;
          range.step = p.step;
          range.value = S.params[key];
          range.dataset.param = key;
          updateRangeFill(range);
          range.addEventListener("input", function () {
            updateRangeFill(range);
            setParam(key, Number(range.value));
          });
          box.appendChild(label);
          box.appendChild(range);
        }
        paramsWrap.appendChild(box);
      });

      article.appendChild(paramsWrap);
      grid.appendChild(article);
    });

    grid.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-bypass]");
      if (!btn) return;
      const id = btn.dataset.bypass;
      const on = !(S.params[id + "._on"] === true);
      setBypass(id, on);
    });
  }

  function buildChainFlow() {
    const flow = el("chainFlow");
    const nodes = ["IN"].concat(CA.EFFECT_DEFS.map(function (f) { return f.short; })).concat(["LIMIT", "OUT"]);
    flow.innerHTML = nodes.map(function (name, i) {
      const arrow = i < nodes.length - 1 ? '<span class="chain-arrow">\u2794</span>' : "";
      return '<div class="chain-node" data-chain="' + name + '">' + name + "</div>" + arrow;
    }).join("");
  }

  function refreshPedalUI() {
    document.querySelectorAll(".pedal").forEach(function (pedal) {
      const id = pedal.dataset.effect;
      const on = S.params[id + "._on"] === true;
      pedal.classList.toggle("on", on);
      pedal.classList.toggle("bypassed", !on);
      const btn = pedal.querySelector(".bypass-btn");
      btn.classList.toggle("on", on);
      btn.textContent = on ? "ON" : "OFF";

      const chain = document.querySelector('[data-chain="' + (shortOf(id)) + '"]');
      if (chain) chain.classList.toggle("live", on);
    });

    CA.EFFECT_DEFS.forEach(function (fx) {
      fx.params.forEach(function (p) {
        const key = fx.id + "." + p.key;
        const ctrl = document.querySelector('[data-param="' + key + '"]');
        if (ctrl && String(ctrl.value) !== String(S.params[key])) ctrl.value = S.params[key];
        if (ctrl && ctrl.type === "range") updateRangeFill(ctrl);
        updateParamReadout(key);
      });
    });
  }

  function shortOf(id) {
    const fx = CA.EFFECT_DEFS.find(function (f) { return f.id === id; });
    return fx ? fx.short : id;
  }

  /* =========================================================
     PARAMS & BYPASS
     ========================================================= */
  function setParam(key, value, silentUI) {
    S.params[key] = value;
    CA.Audio.applyParam(key, value);
    if (!silentUI) {
      const ctrl = document.querySelector('[data-param="' + key + '"]');
      if (ctrl && String(ctrl.value) !== String(value)) {
        ctrl.value = value;
        if (ctrl.type === "range") updateRangeFill(ctrl);
      }
      updateParamReadout(key);
    }
    persistParams();
  }

  function setBypass(id, on) {
    S.params[id + "._on"] = on;
    CA.Audio.setBypass(id, on);
    refreshPedalUI();
    persistParams();
  }

  let persistTimer = null;
  function persistParams() {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(function () {
      store(STORE.params, S.params);
    }, 350);
  }

  function applyAllParams() {
    Object.keys(S.params).forEach(function (key) {
      if (key.indexOf("._on") !== -1) return;
      CA.Audio.applyParam(key, S.params[key], true);
    });
    CA.EFFECT_DEFS.forEach(function (fx) {
      CA.Audio.setBypass(fx.id, S.params[fx.id + "._on"] === true);
    });
    refreshPedalUI();
  }

  /* =========================================================
     PRESETS
     ========================================================= */
  function buildPresetList() {
    S.custom = store(STORE.custom) || [];
    S.presets = CA.FACTORY_PRESETS.concat(S.custom);
  }

  function renderPresets() {
    const strip = el("presetStrip");
    strip.innerHTML = S.presets.map(function (p, i) {
      const del = p.custom ? '<button class="p-del" data-del="' + p.id + '" title="Delete preset">\u2715</button>' : "";
      return '<div class="preset-card' + (S.activePreset === p.id ? " active" : "") + '" data-preset="' + p.id + '" data-index="' + i + '">' +
        del +
        '<span class="p-emoji">' + (p.emoji || "\u{1F3B8}") + "</span>" +
        '<div class="p-name">' + p.name + "</div>" +
        '<div class="p-desc">' + (p.desc || "Custom preset") + "</div>" +
        "</div>";
    }).join("");
  }

  function loadPreset(id) {
    const preset = S.presets.find(function (p) { return p.id === id; });
    if (!preset) return;

    /* reset to defaults, then apply the preset */
    const defaults = CA.defaultParams();
    Object.keys(defaults).forEach(function (k) { S.params[k] = defaults[k]; });
    Object.keys(preset.params || {}).forEach(function (k) { S.params[k] = preset.params[k]; });

    S.activePreset = id;
    applyAllParams();
    renderPresets();
    el("presetLabel").textContent = preset.name;
    el("statusPreset").textContent = "PRESET: " + preset.name;
  }

  function saveCurrentPreset() {
    const name = window.prompt("Name your preset:", "My Tone");
    if (!name) return;
    const preset = {
      id: "custom-" + Date.now(),
      emoji: "\u{1F3B8}",
      name: name.slice(0, 22),
      desc: "Your custom tone",
      custom: true,
      params: Object.assign({}, S.params)
    };
    S.custom.push(preset);
    store(STORE.custom, S.custom);
    buildPresetList();
    renderPresets();
    setStatus("Preset saved: " + preset.name);
  }

  function deletePreset(id) {
    S.custom = S.custom.filter(function (p) { return p.id !== id; });
    store(STORE.custom, S.custom);
    if (S.activePreset === id) {
      S.activePreset = null;
      loadPreset(CA.FACTORY_PRESETS[0].id);
    } else {
      buildPresetList();
      renderPresets();
    }
  }

  /* =========================================================
     ENGINE / DEVICES
     ========================================================= */
  async function powerOn() {
    const status = el("powerStatus");
    status.textContent = "Starting audio engine\u2026";
    el("powerBtn").disabled = true;
    try {
      const device = storeRaw(STORE.device) || "";
      el("deviceSelect").value = device;
      await CA.Audio.start(device);
      el("powerOverlay").classList.add("hidden");
      setStatus("LIVE \u2014 engine running");
      await refreshDevices();
      updateEngineStats();
    } catch (err) {
      status.textContent = "Could not open an audio input: " + (err && err.message ? err.message : err) +
        " \u2014 check your cable, interface and browser permission, then try again.";
    }
    el("powerBtn").disabled = false;
  }

  async function refreshDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter(function (d) { return d.kind === "audioinput"; });
      const select = el("deviceSelect");
      const current = select.value;
      select.innerHTML = "";
      if (!inputs.length) {
        select.innerHTML = '<option value="">Default Input</option>';
        return;
      }
      inputs.forEach(function (d, i) {
        const opt = document.createElement("option");
        opt.value = d.deviceId;
        opt.textContent = d.label || ("Input " + (i + 1));
        select.appendChild(opt);
      });
      if (current) select.value = current;
    } catch (e) { /* device list unavailable */ }
  }

  function updateEngineStats() {
    const state = CA.Audio.getState();
    const ctx = state.ctx;
    if (!ctx) return;

    el("statSampleRate").textContent = (ctx.sampleRate / 1000).toFixed(1) + " kHz";
    const base = (ctx.baseLatency || 0) * 1000;
    const out = (ctx.outputLatency || 0) * 1000;
    el("statBaseLatency").textContent = base.toFixed(1) + " ms";
    el("statOutputLatency").textContent = out.toFixed(1) + " ms";
    el("statState").textContent = (ctx.state || "—").toUpperCase();
    el("statBuffer").textContent = ctx.baseLatency
      ? Math.round(ctx.baseLatency * ctx.sampleRate) + " frames"
      : "—";

    const deviceLabel = el("deviceSelect").selectedOptions[0]
      ? el("deviceSelect").selectedOptions[0].textContent
      : "Default";
    el("statDevice").textContent = deviceLabel;

    el("statusLatency").textContent = "LATENCY: " + (base + out).toFixed(1) + " ms";
    el("statusRate").textContent = "RATE: " + (ctx.sampleRate / 1000).toFixed(1) + " kHz";
    el("statusDevice").textContent = "INPUT: " + (deviceLabel.length > 22 ? deviceLabel.slice(0, 22) + "…" : deviceLabel);
  }

  /* =========================================================
     VIEWS / TABS
     ========================================================= */
  function switchView(name) {
    S.activeView = name;
    document.querySelectorAll(".tab").forEach(function (t) {
      t.classList.toggle("active", t.dataset.view === name);
    });
    document.querySelectorAll(".view").forEach(function (v) {
      v.classList.toggle("active", v.id === "view-" + name);
    });

    if (name === "tuner") {
      CA.Tuner.start();
    } else {
      CA.Tuner.stop();
    }
    if (name === "stage") {
      CA.Visualizer.start();
    } else {
      CA.Visualizer.stop();
    }
  }

  /* =========================================================
     STATUS
     ========================================================= */
  function setStatus(msg) {
    el("statusText").textContent = msg;
  }

  function initMeter() {
    CA.Audio.onMeter(function (db) {
      const pct = Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
      el("meterFill").style.width = pct + "%";
    });
  }

  /* =========================================================
     KEYBOARD SHORTCUTS
     ========================================================= */
  function initKeyboard() {
    document.addEventListener("keydown", function (e) {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "select" || tag === "textarea") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case " ":
          e.preventDefault();
          toggleGlobalBypass();
          break;
        case "t": switchView("tuner"); break;
        case "v": switchView("stage"); break;
        case "p": switchView("pedalboard"); break;
        case "r":
          e.preventDefault();
          CA.Recorder.toggle();
          CA.Recorder.updateRecButton();
          break;
        case "f": toggleFullscreen(); break;
        case "m": {
          const btn = el("monitorBtn");
          btn.click();
          break;
        }
        default: {
          const num = parseInt(e.key, 10);
          if (!isNaN(num) && num >= 1 && num <= 9) {
            const preset = S.presets[num - 1];
            if (preset) loadPreset(preset.id);
          }
        }
      }
    });
  }

  function toggleGlobalBypass() {
    S.globalBypass = !S.globalBypass;
    if (S.globalBypass) {
      S.savedBypass = {};
      CA.EFFECT_DEFS.forEach(function (fx) {
        S.savedBypass[fx.id] = S.params[fx.id + "._on"] === true;
        setBypass(fx.id, false);
      });
      setStatus("ALL FX BYPASSED \u2014 press Space again");
    } else {
      CA.EFFECT_DEFS.forEach(function (fx) {
        setBypass(fx.id, S.savedBypass ? S.savedBypass[fx.id] !== false : true);
      });
      setStatus("LIVE \u2014 engine running");
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function () {});
    } else {
      document.exitFullscreen().catch(function () {});
    }
  }

  /* =========================================================
     INIT
     ========================================================= */
  function init() {
    /* --- params --- */
    const defaults = CA.defaultParams();
    const saved = store(STORE.params) || {};
    Object.keys(defaults).forEach(function (k) {
      S.params[k] = (saved[k] !== undefined && saved[k] !== null) ? saved[k] : defaults[k];
    });
    Object.keys(S.params).forEach(function (k) {
      CA.Audio.applyParam(k, S.params[k], true);
    });

    buildPresetList();
    buildPedals();
    buildChainFlow();

    /* --- restore theme --- */
    const savedTheme = storeRaw(STORE.theme) || "neon-blue";
    document.body.dataset.theme = savedTheme;
    el("themeSelect").value = savedTheme;

    /* --- preset strip --- */
    renderPresets();
    el("presetStrip").addEventListener("click", function (e) {
      const del = e.target.closest("[data-del]");
      if (del) {
        e.stopPropagation();
        if (window.confirm("Delete this custom preset?")) deletePreset(del.dataset.del);
        return;
      }
      const card = e.target.closest("[data-preset]");
      if (card) loadPreset(card.dataset.preset);
    });
    el("savePresetBtn").addEventListener("click", saveCurrentPreset);
    el("resetChainBtn").addEventListener("click", function () {
      S.activePreset = null;
      loadPreset(CA.FACTORY_PRESETS[0].id);
      setStatus("Pedalboard reset to Crystal Clean");
    });

    /* load first preset (or last saved state) */
    if (Object.keys(saved).length) {
      S.activePreset = null;
      refreshPedalUI();
      el("presetLabel").textContent = "Custom State";
      el("statusPreset").textContent = "PRESET: Custom State";
    } else {
      loadPreset(CA.FACTORY_PRESETS[0].id);
    }

    /* --- tabs --- */
    el("tabbar").addEventListener("click", function (e) {
      const tab = e.target.closest(".tab");
      if (tab) switchView(tab.dataset.view);
    });

    /* --- power --- */
    el("powerBtn").addEventListener("click", powerOn);

    /* --- top bar --- */
    el("deviceSelect").addEventListener("change", async function () {
      const id = this.value;
      storeRaw(STORE.device, id);
      if (CA.Audio.getState().ready) {
        setStatus("Switching input\u2026");
        try {
          await CA.Audio.start(id);
          applyAllParams();
          setStatus("LIVE \u2014 input switched");
          updateEngineStats();
        } catch (e) {
          setStatus("INPUT ERROR \u2014 " + e.message);
        }
      }
    });

    el("monitorBtn").addEventListener("click", function () {
      const on = !this.classList.contains("active");
      this.classList.toggle("active", on);
      CA.Audio.setMonitor(on);
      storeRaw(STORE.monitor, on ? "1" : "0");
      setStatus(on ? "Monitoring ON" : "Monitoring OFF \u2014 use your interface direct monitor");
    });

    const master = el("masterVolume");
    const savedMaster = Number(storeRaw(STORE.master));
    if (!isNaN(savedMaster) && savedMaster >= 0) master.value = savedMaster;
    updateRangeFill(master);
    el("masterVolumeVal").textContent = master.value;
    CA.Audio.setMaster(Number(master.value) / 100);
    master.addEventListener("input", function () {
      updateRangeFill(master);
      el("masterVolumeVal").textContent = master.value;
      CA.Audio.setMaster(Number(master.value) / 100);
      storeRaw(STORE.master, master.value);
    });

    el("themeSelect").addEventListener("change", function () {
      document.body.dataset.theme = this.value;
      storeRaw(STORE.theme, this.value);
      CA.Visualizer.setTheme();
    });

    el("fullscreenBtn").addEventListener("click", toggleFullscreen);

    /* --- visualizer toolbar --- */
    const mirrorBtn = el("vizMirrorBtn");
    const glowBtn = el("vizGlowBtn");
    mirrorBtn.classList.add("active");
    glowBtn.classList.add("active");
    el("vizFullscreenBtn").addEventListener("click", toggleFullscreen);

    /* --- recorder --- */
    CA.Recorder.init();

    /* --- tuner --- */
    CA.Tuner.init();

    /* --- visualizer --- */
    CA.Visualizer.init();

    /* --- settings --- */
    const inputGain = el("inputGain");
    const savedGain = Number(storeRaw(STORE.inputGain));
    if (!isNaN(savedGain) && savedGain >= 0) inputGain.value = savedGain;
    updateRangeFill(inputGain);
    el("inputGainVal").textContent = (Number(inputGain.value) / 100).toFixed(2);
    CA.Audio.setInputGain(Number(inputGain.value) / 100);
    inputGain.addEventListener("input", function () {
      updateRangeFill(inputGain);
      el("inputGainVal").textContent = (Number(inputGain.value) / 100).toFixed(2);
      CA.Audio.setInputGain(Number(inputGain.value) / 100);
      storeRaw(STORE.inputGain, inputGain.value);
    });

    const monitorVol = el("monitorVol");
    const savedMonVol = Number(storeRaw(STORE.monitorVol));
    if (!isNaN(savedMonVol) && savedMonVol >= 0) monitorVol.value = savedMonVol;
    updateRangeFill(monitorVol);
    el("monitorVolVal").textContent = monitorVol.value;
    CA.Audio.setMonitorVolume(Number(monitorVol.value) / 100);
    monitorVol.addEventListener("input", function () {
      updateRangeFill(monitorVol);
      el("monitorVolVal").textContent = monitorVol.value;
      CA.Audio.setMonitorVolume(Number(monitorVol.value) / 100);
      storeRaw(STORE.monitorVol, monitorVol.value);
    });

    const latencyMode = el("latencyMode");
    latencyMode.value = storeRaw(STORE.latency) || "interactive";
    CA.Audio.setLatencyMode(latencyMode.value);
    latencyMode.addEventListener("change", function () {
      CA.Audio.setLatencyMode(this.value);
      storeRaw(STORE.latency, this.value);
      setStatus("Latency mode set \u2014 restart the engine to apply");
    });

    const sampleRate = el("sampleRate");
    sampleRate.value = storeRaw(STORE.sampleRate) || "0";
    CA.Audio.setSampleRatePref(Number(sampleRate.value));
    sampleRate.addEventListener("change", function () {
      CA.Audio.setSampleRatePref(Number(this.value));
      storeRaw(STORE.sampleRate, this.value);
      setStatus("Sample rate set \u2014 restart the engine to apply");
    });

    el("wipeDataBtn").addEventListener("click", function () {
      if (!window.confirm("Delete all saved presets and settings?")) return;
      Object.keys(STORE).forEach(function (k) { localStorage.removeItem(STORE[k]); });
      window.location.reload();
    });

    /* --- engine restart on demand --- */
    const restartBtn = el("restartEngineBtn");
    if (restartBtn) {
      restartBtn.addEventListener("click", async function () {
        setStatus("Restarting engine\u2026");
        try {
          await CA.Audio.restart();
          applyAllParams();
          setStatus("LIVE \u2014 engine restarted");
          updateEngineStats();
        } catch (e) {
          setStatus("RESTART FAILED \u2014 " + e.message);
        }
      });
    }

    /* --- monitor state restore --- */
    if (storeRaw(STORE.monitor) === "0") {
      el("monitorBtn").classList.remove("active");
      CA.Audio.setMonitor(false);
    }

    /* --- keyboard --- */
    initKeyboard();
    initMeter();

    /* --- devices --- */
    refreshDevices();
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener("devicechange", refreshDevices);
    }

    /* --- status ticker --- */
    setInterval(function () {
      if (CA.Audio.getState().ready) {
        updateEngineStats();
        if (!el("recStatus").textContent.match(/^Recording/)) {
          setStatus(S.activeView === "stage" ? "LIVE \u2014 stage visuals" : "LIVE \u2014 engine running");
        }
      }
      CA.Recorder.updateRecButton();
    }, 1500);

    /* --- resize handling for pedal fills --- */
    window.addEventListener("resize", function () {
      document.querySelectorAll('input[type="range"]').forEach(updateRangeFill);
    });

    /* --- offline warning --- */
    window.addEventListener("beforeunload", function () {
      CA.Audio.stop();
    });
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    switchView: switchView,
    loadPreset: loadPreset,
    setStatus: setStatus
  };
})();
