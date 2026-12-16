/* =========================================================
   ChankArts Guitar — Performance Recorder
   Captures the processed output as downloadable audio.
   MediaRecorder when available, WAV fallback otherwise.
   ========================================================= */
window.CA = window.CA || {};

CA.Recorder = (function () {
  "use strict";

  const S = {
    recording: false,
    recorder: null,
    chunks: [],
    takes: [],
    startedAt: 0,
    timer: null,
    mode: "media",       /* "media" | "wav" */
    wav: null
  };

  function el(id) { return document.getElementById(id); }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function stamp() {
    const d = new Date();
    const pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      "_" + pad(d.getHours()) + "-" + pad(d.getMinutes()) + "-" + pad(d.getSeconds());
  }

  /* ---------- WAV encoding fallback ---------- */
  function encodeWav(channels, sampleRate) {
    const numCh = channels.length;
    const len = channels[0].length;
    const buffer = new ArrayBuffer(44 + len * numCh * 2);
    const view = new DataView(buffer);

    function writeStr(off, str) {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    }

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + len * numCh * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numCh * 2, true);
    view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, len * numCh * 2, true);

    let off = 44;
    for (let i = 0; i < len; i++) {
      for (let ch = 0; ch < numCh; ch++) {
        let sample = Math.max(-1, Math.min(1, channels[ch][i]));
        view.setInt16(off, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        off += 2;
      }
    }
    return new Blob([view], { type: "audio/wav" });
  }

  function startWavCapture() {
    const ctx = CA.Audio.getCtx();
    const node = CA.Audio.getRecNode();
    if (!ctx || !node) return false;

    const bufferSize = 4096;
    const proc = ctx.createScriptProcessor(bufferSize, 2, 2);
    const left = [];
    const right = [];
    let sampleCount = 0;

    proc.onaudioprocess = function (e) {
      if (!S.recording) return;
      left.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      right.push(new Float32Array(e.inputBuffer.getChannelData(1)));
      sampleCount += e.inputBuffer.length;
    };

    node.connect(proc);
    proc.connect(ctx.destination); /* keep the node alive */

    S.wav = {
      proc: proc,
      node: node,
      left: left,
      right: right,
      count: function () { return sampleCount; },
      finish: function () {
        try { proc.disconnect(); } catch (e) {}
        const merge = function (arrs) {
          const out = new Float32Array(sampleCount);
          let off = 0;
          arrs.forEach(function (a) { out.set(a, off); off += a.length; });
          return out;
        };
        return encodeWav([merge(left), merge(right)], ctx.sampleRate);
      }
    };
    return true;
  }

  /* ---------- main controls ---------- */
  async function start() {
    if (S.recording) return;
    const ctx = CA.Audio.getCtx();
    if (!ctx || !CA.Audio.getState().ready) {
      setStatus("Power on the engine first", true);
      return;
    }

    S.chunks = [];
    S.mode = "media";

    const stream = CA.Audio.getRecStream();
    const mimeTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    let chosen = null;
    if (stream && typeof MediaRecorder !== "undefined") {
      for (let i = 0; i < mimeTypes.length; i++) {
        if (MediaRecorder.isTypeSupported(mimeTypes[i])) { chosen = mimeTypes[i]; break; }
      }
    }

    if (chosen) {
      try {
        S.recorder = new MediaRecorder(stream, { mimeType: chosen, audioBitsPerSecond: 192000 });
        S.recorder.ondataavailable = function (e) {
          if (e.data && e.data.size > 0) S.chunks.push(e.data);
        };
        S.recorder.onstop = finalizeMedia;
        S.recorder.start(250);
      } catch (e) {
        S.mode = "wav";
      }
    } else {
      S.mode = "wav";
    }

    if (S.mode === "wav") {
      const ok = startWavCapture();
      if (!ok) {
        setStatus("Recording unavailable in this browser", true);
        return;
      }
    }

    S.recording = true;
    S.startedAt = Date.now();
    setStatus("Recording\u2026");
    updateTimer();
    S.timer = setInterval(updateTimer, 250);
  }

  function updateTimer() {
    const el2 = el("recTimer");
    if (el2) el2.textContent = fmtTime((Date.now() - S.startedAt) / 1000);
  }

  function stop() {
    if (!S.recording) return;
    S.recording = false;
    if (S.timer) clearInterval(S.timer);
    const duration = (Date.now() - S.startedAt) / 1000;

    if (S.mode === "media" && S.recorder && S.recorder.state !== "inactive") {
      S.recorder.stop();
      S.pendingDuration = duration;
    } else if (S.mode === "wav") {
      const blob = S.wav.finish();
      addTake(blob, "audio/wav", "wav", duration);
    }
    setStatus("Ready to record your performance");
  }

  function finalizeMedia() {
    const type = S.chunks.length ? S.chunks[0].type || "audio/webm" : "audio/webm";
    const blob = new Blob(S.chunks, { type: type });
    const ext = type.indexOf("mp4") !== -1 ? "m4a" : (type.indexOf("ogg") !== -1 ? "ogg" : "webm");
    addTake(blob, type, ext, S.pendingDuration || 0);
    S.chunks = [];
  }

  function addTake(blob, type, ext, duration) {
    const take = {
      id: "take-" + Date.now(),
      name: "ChankArts-Take_" + stamp() + "." + ext,
      blob: blob,
      type: type,
      duration: duration,
      size: blob.size,
      url: URL.createObjectURL(blob),
      date: new Date()
    };
    S.takes.unshift(take);
    renderTakes();
    setStatus("Take saved \u2014 " + take.name);
  }

  function setStatus(msg, isError) {
    const st = el("recStatus");
    if (st) {
      st.textContent = msg;
      st.style.color = isError ? "var(--danger)" : "";
    }
  }

  function renderTakes() {
    const list = el("takesList");
    if (!list) return;
    if (!S.takes.length) {
      list.innerHTML = '<div class="empty-state">No takes yet. Hit record and play something beautiful.</div>';
      return;
    }
    list.innerHTML = S.takes.map(function (t) {
      return '<div class="take" data-id="' + t.id + '">' +
        '<button class="take-play" data-act="play">\u25B6</button>' +
        '<div class="take-meta">' +
        '<div class="take-name">' + t.name + "</div>" +
        '<div class="take-sub">' + fmtTime(t.duration) + " \u00B7 " +
        (t.size / 1024 / 1024).toFixed(1) + " MB \u00B7 " +
        t.date.toLocaleTimeString() + "</div>" +
        "</div>" +
        '<audio controls preload="none" src="' + t.url + '"></audio>' +
        '<div class="take-actions">' +
        '<a class="ghost-btn" href="' + t.url + '" download="' + t.name + '">DOWNLOAD</a>' +
        '<button class="ghost-btn danger" data-act="del">DELETE</button>' +
        "</div>" +
        "</div>";
    }).join("");
  }

  function init() {
    el("recBtn").addEventListener("click", function () {
      toggle();
    });

    el("takesList").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const row = e.target.closest(".take");
      if (!row) return;
      const id = row.dataset.id;
      const idx = S.takes.findIndex(function (t) { return t.id === id; });
      if (idx === -1) return;

      if (btn.dataset.act === "del") {
        URL.revokeObjectURL(S.takes[idx].url);
        S.takes.splice(idx, 1);
        renderTakes();
      } else if (btn.dataset.act === "play") {
        const audio = row.querySelector("audio");
        if (audio.paused) {
          document.querySelectorAll(".take audio").forEach(function (a) { a.pause(); });
          audio.play();
          btn.textContent = "\u23F8";
        } else {
          audio.pause();
          btn.textContent = "\u25B6";
        }
      }
    });

    el("clearTakesBtn").addEventListener("click", function () {
      S.takes.forEach(function (t) { URL.revokeObjectURL(t.url); });
      S.takes = [];
      renderTakes();
    });

    renderTakes();
  }

  function toggle() {
    if (S.recording) stop();
    else start();
  }

  function isRecording() { return S.recording; }

  function updateRecButton() {
    const btn = el("recBtn");
    if (btn) btn.classList.toggle("recording", S.recording);
  }

  return {
    init: init,
    start: start,
    stop: stop,
    toggle: toggle,
    isRecording: isRecording,
    updateRecButton: updateRecButton
  };
})();
