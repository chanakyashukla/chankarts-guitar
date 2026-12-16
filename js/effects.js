/* =========================================================
   ChankArts Guitar — Effect Definitions
   Every pedal in the signal chain, with parameter metadata.
   The UI, presets and audio engine all read from this file.
   ========================================================= */
window.CA = window.CA || {};

CA.EFFECT_DEFS = [
  {
    id: "gate",
    name: "Noise Gate",
    short: "GATE",
    icon: "\u{1F6E1}",
    tagline: "Silence the hum",
    params: [
      { key: "threshold", name: "Threshold", type: "range", min: -96, max: -20, step: 1, def: -62, unit: " dB" },
      { key: "release",   name: "Release",   type: "range", min: 0.01, max: 1.2, step: 0.01, def: 0.18, unit: " s" },
      { key: "floor",     name: "Floor",     type: "range", min: 0, max: 100, step: 1, def: 0, unit: "%" }
    ]
  },
  {
    id: "comp",
    name: "Compressor",
    short: "COMP",
    icon: "\u{1F4CA}",
    tagline: "Even out your dynamics",
    params: [
      { key: "threshold", name: "Threshold", type: "range", min: -60, max: 0, step: 1, def: -18, unit: " dB" },
      { key: "ratio",     name: "Ratio",     type: "range", min: 1, max: 20, step: 0.1, def: 4, unit: ":1" },
      { key: "attack",    name: "Attack",    type: "range", min: 0, max: 0.3, step: 0.005, def: 0.005, unit: " s" },
      { key: "release",   name: "Release",   type: "range", min: 0.02, max: 1, step: 0.01, def: 0.25, unit: " s" },
      { key: "makeup",    name: "Makeup",    type: "range", min: 0, max: 24, step: 0.5, def: 0, unit: " dB" }
    ]
  },
  {
    id: "drive",
    name: "Drive",
    short: "DRIVE",
    icon: "\u{1F525}",
    tagline: "Overdrive · Distortion · Fuzz",
    params: [
      {
        key: "type", name: "Character", type: "select", def: "overdrive", full: true,
        options: [
          ["clean", "Warm Tube"],
          ["overdrive", "Overdrive"],
          ["distortion", "Distortion"],
          ["metal", "Metal"],
          ["fuzz", "Fuzz"],
          ["octave", "Octave Fuzz"]
        ]
      },
      { key: "amount", name: "Amount", type: "range", min: 0, max: 100, step: 1, def: 40, unit: "%" },
      { key: "tone",   name: "Tone",   type: "range", min: 0, max: 100, step: 1, def: 62, unit: "%" },
      { key: "level",  name: "Level",  type: "range", min: 0, max: 100, step: 1, def: 62, unit: "%" },
      { key: "mix",    name: "Mix",    type: "range", min: 0, max: 100, step: 1, def: 100, unit: "%" }
    ]
  },
  {
    id: "eq",
    name: "Equalizer",
    short: "EQ",
    icon: "\u{1F39B}",
    tagline: "Shape your tone",
    params: [
      { key: "low",     name: "Low",      type: "range", min: -15, max: 15, step: 0.5, def: 0, unit: " dB" },
      { key: "mid",     name: "Mid",      type: "range", min: -15, max: 15, step: 0.5, def: 0, unit: " dB" },
      { key: "midFreq", name: "Mid Freq", type: "range", min: 200, max: 3000, step: 10, def: 700, unit: " Hz" },
      { key: "high",    name: "High",     type: "range", min: -15, max: 15, step: 0.5, def: 0, unit: " dB" },
      { key: "air",     name: "Presence", type: "range", min: -15, max: 15, step: 0.5, def: 0, unit: " dB" }
    ]
  },
  {
    id: "chorus",
    name: "Chorus",
    short: "CHORUS",
    icon: "\u{1F30A}",
    tagline: "Widen the sound",
    params: [
      { key: "rate",  name: "Rate",  type: "range", min: 0.05, max: 8, step: 0.05, def: 0.8, unit: " Hz" },
      { key: "depth", name: "Depth", type: "range", min: 0, max: 100, step: 1, def: 45, unit: "%" },
      { key: "mix",   name: "Mix",   type: "range", min: 0, max: 100, step: 1, def: 50, unit: "%" }
    ]
  },
  {
    id: "flanger",
    name: "Flanger",
    short: "FLANGE",
    icon: "\u{1F300}",
    tagline: "Jet-plane swirl",
    params: [
      { key: "rate",     name: "Rate",     type: "range", min: 0.05, max: 5, step: 0.05, def: 0.35, unit: " Hz" },
      { key: "depth",    name: "Depth",    type: "range", min: 0, max: 100, step: 1, def: 55, unit: "%" },
      { key: "feedback", name: "Feedback", type: "range", min: 0, max: 95, step: 1, def: 35, unit: "%" },
      { key: "mix",      name: "Mix",      type: "range", min: 0, max: 100, step: 1, def: 50, unit: "%" }
    ]
  },
  {
    id: "phaser",
    name: "Phaser",
    short: "PHASE",
    icon: "\u{1F6F8}",
    tagline: "Sweeping space waves",
    params: [
      { key: "rate",     name: "Rate",     type: "range", min: 0.05, max: 8, step: 0.05, def: 0.55, unit: " Hz" },
      { key: "depth",    name: "Depth",    type: "range", min: 0, max: 100, step: 1, def: 65, unit: "%" },
      { key: "feedback", name: "Feedback", type: "range", min: 0, max: 90, step: 1, def: 25, unit: "%" },
      {
        key: "stages", name: "Stages", type: "select", def: "4",
        options: [["2", "2 — subtle"], ["4", "4 — classic"], ["6", "6 — deep"]]
      },
      { key: "mix", name: "Mix", type: "range", min: 0, max: 100, step: 1, def: 55, unit: "%" }
    ]
  },
  {
    id: "tremolo",
    name: "Tremolo",
    short: "TREM",
    icon: "\u{1F4F6}",
    tagline: "Rhythmic volume pulses",
    params: [
      { key: "rate",  name: "Rate",  type: "range", min: 0.5, max: 16, step: 0.1, def: 4.5, unit: " Hz" },
      { key: "depth", name: "Depth", type: "range", min: 0, max: 100, step: 1, def: 65, unit: "%" },
      {
        key: "shape", name: "Shape", type: "select", def: "sine",
        options: [["sine", "Sine"], ["triangle", "Triangle"], ["square", "Square"]]
      }
    ]
  },
  {
    id: "delay",
    name: "Delay",
    short: "DELAY",
    icon: "\u{23F1}",
    tagline: "Echoes in time",
    params: [
      { key: "time",     name: "Time",     type: "range", min: 0.02, max: 1.5, step: 0.01, def: 0.38, unit: " s" },
      { key: "feedback", name: "Feedback", type: "range", min: 0, max: 92, step: 1, def: 36, unit: "%" },
      { key: "tone",     name: "Tone",     type: "range", min: 0, max: 100, step: 1, def: 62, unit: "%" },
      { key: "mix",      name: "Mix",      type: "range", min: 0, max: 100, step: 1, def: 32, unit: "%" }
    ]
  },
  {
    id: "reverb",
    name: "Reverb",
    short: "VERB",
    icon: "\u{1F3DB}",
    tagline: "Room · Hall · Cathedral",
    params: [
      { key: "decay",    name: "Size",     type: "range", min: 0.2, max: 8, step: 0.1, def: 2.4, unit: " s" },
      { key: "preDelay", name: "Pre-Delay", type: "range", min: 0, max: 120, step: 1, def: 18, unit: " ms" },
      { key: "tone",     name: "Tone",     type: "range", min: 0, max: 100, step: 1, def: 58, unit: "%" },
      { key: "mix",      name: "Mix",      type: "range", min: 0, max: 100, step: 1, def: 26, unit: "%" }
    ]
  }
];

/* Build a flat map of "effect.param" -> default value */
CA.defaultParams = function () {
  const out = {};
  CA.EFFECT_DEFS.forEach(function (fx) {
    fx.params.forEach(function (p) {
      out[fx.id + "." + p.key] = p.def;
    });
    out[fx.id + "._on"] = true;
  });
  return out;
};

/* Find a param definition by flat key */
CA.findParam = function (flatKey) {
  const parts = flatKey.split(".");
  for (let i = 0; i < CA.EFFECT_DEFS.length; i++) {
    const fx = CA.EFFECT_DEFS[i];
    if (fx.id !== parts[0]) continue;
    for (let j = 0; j < fx.params.length; j++) {
      if (fx.params[j].key === parts[1]) return fx.params[j];
    }
  }
  return null;
};

/* Pretty formatting of a parameter value for the UI */
CA.formatParam = function (flatKey, value) {
  const def = CA.findParam(flatKey);
  if (!def) return String(value);
  if (def.type === "select") {
    const opt = def.options.find(function (o) { return String(o[0]) === String(value); });
    return opt ? opt[1] : String(value);
  }
  let num = Number(value);
  let str;
  if (Math.abs(num) >= 100) str = String(Math.round(num));
  else if (Math.abs(num) >= 10) str = num.toFixed(num % 1 === 0 ? 0 : 1);
  else str = num.toFixed(num % 1 === 0 ? 0 : 2);
  return str + (def.unit || "");
};
