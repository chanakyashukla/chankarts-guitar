/* =========================================================
   ChankArts Guitar — Stage Visualizer
   Four reactive canvases: Scope · Spectrum · Bloom · Stage
   ========================================================= */
window.CA = window.CA || {};

CA.Visualizer = (function () {
  "use strict";

  const S = {
    canvas: null,
    g: null,
    running: false,
    raf: null,
    mode: "scope",
    mirror: true,
    glow: true,
    time: 0,
    particles: [],
    history: [],
    accent: "#2fd3ff",
    accent2: "#0a84ff",
    ok: "#2fe0a0"
  };

  function el(id) { return document.getElementById(id); }

  function readTheme() {
    const cs = getComputedStyle(document.body);
    S.accent = cs.getPropertyValue("--accent").trim() || "#2fd3ff";
    S.accent2 = cs.getPropertyValue("--accent-2").trim() || "#0a84ff";
    S.ok = cs.getPropertyValue("--ok").trim() || "#2fe0a0";
  }

  function resize() {
    const canvas = S.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      S.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { w: w, h: h };
  }

  function hexToRgba(hex, a) {
    let h = hex.replace("#", "").trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  /* ---------------- data helpers ---------------- */
  function getData() {
    const analyser = CA.Audio.getAnalyser();
    if (!analyser) return null;
    if (!S.freq || S.freq.length !== analyser.frequencyBinCount) {
      S.freq = new Uint8Array(analyser.frequencyBinCount);
      S.wave = new Uint8Array(analyser.fftSize);
    }
    analyser.getByteFrequencyData(S.freq);
    analyser.getByteTimeDomainData(S.wave);
    return S;
  }

  function energy(data, lo, hi) {
    const bins = data.freq.length;
    const a = Math.floor((lo / 22050) * bins);
    const b = Math.min(bins - 1, Math.floor((hi / 22050) * bins));
    let sum = 0;
    for (let i = a; i <= b; i++) sum += data.freq[i];
    return sum / Math.max(1, (b - a + 1)) / 255;
  }

  /* ---------------- MODE: SCOPE ---------------- */
  function drawScope(d, w, h) {
    const g = S.g;
    g.fillStyle = "rgba(2, 4, 8, 0.26)";
    g.fillRect(0, 0, w, h);

    /* grid */
    g.strokeStyle = hexToRgba(S.accent, 0.07);
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 42) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    for (let y = 0; y < h; y += 42) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }

    const mid = h / 2;
    const amp = h * 0.36;

    function trace(offset, scale, color, width, alpha) {
      g.beginPath();
      g.lineWidth = width;
      g.strokeStyle = hexToRgba(color, alpha);
      g.shadowBlur = S.glow ? 26 : 0;
      g.shadowColor = color;
      const slice = w / d.wave.length;
      for (let i = 0; i < d.wave.length; i++) {
        const v = (d.wave[i] - 128) / 128;
        const x = i * slice;
        const y = mid + offset + v * amp * scale;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.shadowBlur = 0;
    }

    trace(-12, 1, S.accent2, 2, 0.35);
    trace(12, 1, S.accent2, 2, 0.35);
    trace(0, 1, S.accent, 3, 0.95);

    if (S.mirror) {
      g.save();
      g.translate(0, h);
      g.scale(1, -1);
      trace(0, 0.55, S.accent, 1.6, 0.22);
      g.restore();
    }
  }

  /* ---------------- MODE: SPECTRUM ---------------- */
  function drawSpectrum(d, w, h) {
    const g = S.g;
    g.fillStyle = "rgba(2, 4, 8, 0.3)";
    g.fillRect(0, 0, w, h);

    const bins = d.freq.length;
    const bars = Math.min(96, Math.floor(w / 10));
    const bw = w / bars;

    for (let i = 0; i < bars; i++) {
      /* logarithmic mapping */
      const lo = Math.floor(Math.pow(i / bars, 1.7) * bins * 0.92);
      const hi = Math.max(lo + 1, Math.floor(Math.pow((i + 1) / bars, 1.7) * bins * 0.92));
      let sum = 0;
      for (let k = lo; k < hi; k++) sum += d.freq[k];
      const v = sum / (hi - lo) / 255;
      const bh = Math.pow(v, 1.15) * h * 0.82;
      const x = i * bw;

      const grad = g.createLinearGradient(0, h, 0, h - bh);
      grad.addColorStop(0, hexToRgba(S.accent2, 0.28));
      grad.addColorStop(0.75, hexToRgba(S.accent, 0.95));
      grad.addColorStop(1, hexToRgba("#ffffff", 0.9));
      g.fillStyle = grad;
      g.shadowBlur = S.glow ? 18 : 0;
      g.shadowColor = S.accent;
      g.fillRect(x + 1, h - bh, bw - 2, bh);
      g.shadowBlur = 0;

      /* cap */
      g.fillStyle = hexToRgba("#ffffff", 0.85);
      g.fillRect(x + 1, h - bh - 3, bw - 2, 2.5);
    }

    /* reflection */
    if (S.mirror) {
      g.save();
      g.translate(0, h * 2);
      g.scale(1, -1);
      g.globalAlpha = 0.16;
      for (let i = 0; i < bars; i++) {
        const lo = Math.floor(Math.pow(i / bars, 1.7) * bins * 0.92);
        const hi = Math.max(lo + 1, Math.floor(Math.pow((i + 1) / bars, 1.7) * bins * 0.92));
        let sum = 0;
        for (let k = lo; k < hi; k++) sum += d.freq[k];
        const v = sum / (hi - lo) / 255;
        const bh = Math.pow(v, 1.15) * h * 0.82;
        g.fillStyle = S.accent;
        g.fillRect(i * bw + 1, h - bh, bw - 2, bh);
      }
      g.globalAlpha = 1;
      g.restore();
    }
  }

  /* ---------------- MODE: BLOOM ---------------- */
  function drawBloom(d, w, h) {
    const g = S.g;
    g.fillStyle = "rgba(2, 4, 8, 0.14)";
    g.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const bass = energy(d, 30, 180);
    const mid = energy(d, 180, 2200);
    const high = energy(d, 2200, 12000);

    const rings = 5;
    for (let r = 0; r < rings; r++) {
      const base = 60 + r * Math.min(w, h) * 0.11;
      const radius = base * (0.72 + bass * 0.85) + mid * 40;
      g.beginPath();
      const points = 180;
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        const bin = Math.floor((i / points) * d.freq.length * 0.55);
        const v = d.freq[bin] / 255;
        const wobble = Math.sin(a * (3 + r) + S.time * (0.6 + r * 0.12)) * (8 + v * 46);
        const rr = radius + wobble;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      const alpha = 0.5 - r * 0.07 + bass * 0.35;
      g.strokeStyle = hexToRgba(r % 2 ? S.accent2 : S.accent, Math.max(0.06, alpha));
      g.lineWidth = 2 + (1 - r / rings) * 3.2;
      g.shadowBlur = S.glow ? 30 : 0;
      g.shadowColor = S.accent;
      g.stroke();
      g.shadowBlur = 0;
    }

    /* core */
    const coreR = 26 + bass * 120;
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2.4);
    grad.addColorStop(0, hexToRgba("#ffffff", 0.5 + bass * 0.5));
    grad.addColorStop(0.32, hexToRgba(S.accent, 0.42 + bass * 0.4));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, coreR * 2.4, 0, Math.PI * 2);
    g.fill();

    /* rotating spokes */
    const spokes = 28;
    g.save();
    g.translate(cx, cy);
    g.rotate(S.time * 0.16);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const v = d.freq[Math.floor((i / spokes) * d.freq.length * 0.5)] / 255;
      const len = 30 + v * Math.min(w, h) * 0.36;
      g.strokeStyle = hexToRgba(S.accent, 0.1 + v * 0.5);
      g.lineWidth = 1.4 + v * 3;
      g.beginPath();
      g.moveTo(Math.cos(a) * coreR, Math.sin(a) * coreR);
      g.lineTo(Math.cos(a) * (coreR + len), Math.sin(a) * (coreR + len));
      g.stroke();
    }
    g.restore();
    g.shadowBlur = 0;
  }

  /* ---------------- MODE: STAGE (particles) ---------------- */
  function drawStage(d, w, h) {
    const g = S.g;
    g.fillStyle = "rgba(2, 4, 8, 0.16)";
    g.fillRect(0, 0, w, h);

    const bass = energy(d, 30, 180);
    const mid = energy(d, 180, 2200);
    const high = energy(d, 2200, 12000);

    /* horizon beams */
    for (let i = 0; i < 7; i++) {
      const x = w * (i + 0.5) / 7 + Math.sin(S.time * 0.4 + i) * 40;
      const grad = g.createLinearGradient(x, 0, x + Math.sin(S.time + i) * 120, h);
      grad.addColorStop(0, hexToRgba(S.accent, 0.02));
      grad.addColorStop(0.5, hexToRgba(S.accent, 0.05 + bass * 0.22));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x - 26, 0);
      g.lineTo(x + 26, 0);
      g.lineTo(x + 220 + Math.sin(S.time * 0.6 + i) * 90, h);
      g.lineTo(x - 220 + Math.cos(S.time * 0.5 + i) * 90, h);
      g.closePath();
      g.fill();
    }

    /* particles */
    const targetCount = 90 + Math.floor(bass * 140);
    while (S.particles.length < targetCount) {
      S.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -0.4 - Math.random() * 1.6,
        size: 1 + Math.random() * 3.4,
        life: 1
      });
    }

    for (let i = S.particles.length - 1; i >= 0; i--) {
      const p = S.particles[i];
      p.x += p.vx * (1 + bass * 3.2);
      p.y += p.vy * (1 + bass * 3.2);
      p.vx += (Math.random() - 0.5) * 0.12;
      p.life -= 0.004 + high * 0.012;

      if (p.life <= 0 || p.y < -30 || p.x < -30 || p.x > w + 30) {
        S.particles.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, p.life) * (0.28 + mid * 0.72);
      g.fillStyle = hexToRgba(Math.random() > 0.72 ? "#ffffff" : S.accent, alpha);
      g.shadowBlur = S.glow ? 12 : 0;
      g.shadowColor = S.accent;
      g.beginPath();
      g.arc(p.x, p.y, p.size * (0.7 + bass), 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;

    /* bass pulse rings from the bottom */
    const rings = 3;
    for (let i = 0; i < rings; i++) {
      const phase = (S.time * 0.5 + i / rings) % 1;
      const radius = phase * Math.max(w, h) * 0.8;
      g.strokeStyle = hexToRgba(S.accent2, (1 - phase) * (0.1 + bass * 0.55));
      g.lineWidth = 2 + bass * 8;
      g.beginPath();
      g.arc(w / 2, h * 1.06, radius, Math.PI, Math.PI * 2);
      g.stroke();
    }

    /* waveform ribbon at the bottom */
    g.beginPath();
    g.lineWidth = 3;
    g.strokeStyle = hexToRgba(S.accent, 0.85);
    g.shadowBlur = S.glow ? 22 : 0;
    g.shadowColor = S.accent;
    for (let i = 0; i < d.wave.length; i += 3) {
      const x = (i / d.wave.length) * w;
      const v = (d.wave[i] - 128) / 128;
      const y = h * 0.82 + v * h * 0.13 * (1 + bass);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.shadowBlur = 0;
  }

  /* ---------------- loop ---------------- */
  function frame() {
    if (!S.running) return;
    const size = resize();
    const d = getData();

    if (!d) {
      S.g.fillStyle = "rgba(2, 4, 8, 0.4)";
      S.g.fillRect(0, 0, size.w, size.h);
      S.g.fillStyle = hexToRgba(S.accent, 0.6);
      S.g.font = "600 15px " + getComputedStyle(document.body).getPropertyValue("--font");
      S.g.textAlign = "center";
      S.g.fillText("POWER ON THE ENGINE TO SEE THE SHOW", size.w / 2, size.h / 2);
    } else {
      S.time += 0.016;
      if (S.mode === "scope") drawScope(d, size.w, size.h);
      else if (S.mode === "spectrum") drawSpectrum(d, size.w, size.h);
      else if (S.mode === "bloom") drawBloom(d, size.w, size.h);
      else drawStage(d, size.w, size.h);
    }
    S.raf = requestAnimationFrame(frame);
  }

  function init() {
    S.canvas = el("vizCanvas");
    S.g = S.canvas.getContext("2d");
    readTheme();
    resize();

    document.getElementById("vizModes").addEventListener("click", function (e) {
      const btn = e.target.closest(".viz-mode, .chip[data-mode]");
      if (!btn) return;
      document.querySelectorAll("#vizModes .chip").forEach(function (c) { c.classList.remove("active"); });
      btn.classList.add("active");
      S.mode = btn.dataset.mode;
    });

    el("vizMirrorBtn").addEventListener("click", function () {
      S.mirror = !S.mirror;
      this.classList.toggle("active", S.mirror);
    });
    el("vizGlowBtn").addEventListener("click", function () {
      S.glow = !S.glow;
      this.classList.toggle("active", S.glow);
    });

    window.addEventListener("resize", resize);
  }

  function start() {
    if (S.running) return;
    S.running = true;
    readTheme();
    S.raf = requestAnimationFrame(frame);
  }

  function stop() {
    S.running = false;
    if (S.raf) cancelAnimationFrame(S.raf);
  }

  return {
    init: init,
    start: start,
    stop: stop,
    setTheme: readTheme
  };
})();
