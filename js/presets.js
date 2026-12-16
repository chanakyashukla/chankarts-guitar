/* =========================================================
   ChankArts Guitar — Factory Presets
   Each preset only overrides what it needs; everything else
   falls back to the defaults in effects.js.
   ========================================================= */
window.CA = window.CA || {};

CA.FACTORY_PRESETS = [
  {
    id: "crystal-clean",
    emoji: "\u2728",
    name: "Crystal Clean",
    desc: "Pure, open, sparkly clean tone",
    params: {
      "drive._on": false, "chorus._on": false, "flanger._on": false,
      "phaser._on": false, "tremolo._on": false, "delay._on": false,
      "eq.low": 1, "eq.high": 2, "eq.air": 2,
      "reverb.mix": 18, "reverb.decay": 1.6, "reverb.tone": 66
    }
  },
  {
    id: "studio-clean",
    emoji: "\u{1F399}",
    name: "Studio Clean",
    desc: "Polished, compressed, radio-ready",
    params: {
      "drive._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "comp.threshold": -22, "comp.ratio": 5, "comp.attack": 0.01, "comp.makeup": 4,
      "eq.low": 1.5, "eq.mid": -1, "eq.high": 2.5, "eq.air": 3,
      "chorus.rate": 0.5, "chorus.depth": 28, "chorus.mix": 28,
      "delay.mix": 14, "delay.time": 0.28, "delay.feedback": 22,
      "reverb.mix": 22, "reverb.decay": 2
    }
  },
  {
    id: "blues-breaker",
    emoji: "\u{1F3B8}",
    name: "Blues Breaker",
    desc: "Bitey, touch-sensitive overdrive",
    params: {
      "flanger._on": false, "phaser._on": false, "tremolo._on": false, "chorus._on": false,
      "drive.type": "overdrive", "drive.amount": 42, "drive.tone": 58, "drive.level": 64, "drive.mix": 100,
      "comp.threshold": -26, "comp.ratio": 3, "comp.makeup": 2,
      "eq.low": 1, "eq.mid": 2.5, "eq.high": 1,
      "delay.mix": 16, "delay.time": 0.34, "delay.feedback": 28,
      "reverb.mix": 20, "reverb.decay": 1.8
    }
  },
  {
    id: "classic-crunch",
    emoji: "\u{1F525}",
    name: "Classic Crunch",
    desc: "The golden rock rhythm tone",
    params: {
      "chorus._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "gate.threshold": -58,
      "drive.type": "distortion", "drive.amount": 56, "drive.tone": 62, "drive.level": 62, "drive.mix": 100,
      "eq.low": 2, "eq.mid": 3, "eq.midFreq": 620, "eq.high": 1.5,
      "delay.mix": 14, "delay.time": 0.3, "delay.feedback": 24,
      "reverb.mix": 16, "reverb.decay": 1.5
    }
  },
  {
    id: "rock-rhythm",
    emoji: "\u{1F918}",
    name: "Rock Rhythm",
    desc: "Wide, tight and driving",
    params: {
      "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "gate.threshold": -56,
      "comp.threshold": -24, "comp.ratio": 4,
      "drive.type": "distortion", "drive.amount": 62, "drive.tone": 58, "drive.mix": 100,
      "eq.low": 2.5, "eq.mid": 1, "eq.high": 2,
      "chorus.rate": 0.6, "chorus.depth": 35, "chorus.mix": 30,
      "delay.mix": 12, "delay.time": 0.26, "delay.feedback": 18,
      "reverb.mix": 15, "reverb.decay": 1.4
    }
  },
  {
    id: "metal-core",
    emoji: "\u{1F480}",
    name: "Metal Core",
    desc: "Tight, gated, merciless",
    params: {
      "chorus._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false, "delay._on": false,
      "gate.threshold": -48, "gate.release": 0.1, "gate.floor": 12,
      "comp.threshold": -18, "comp.ratio": 6, "comp.attack": 0.002,
      "drive.type": "metal", "drive.amount": 82, "drive.tone": 46, "drive.level": 58, "drive.mix": 100,
      "eq.low": 3, "eq.mid": -2, "eq.midFreq": 800, "eq.high": 2.5, "eq.air": 3,
      "reverb.mix": 10, "reverb.decay": 1.1
    }
  },
  {
    id: "lead-singing",
    emoji: "\u{1F47E}",
    name: "Lead Singing",
    desc: "Soaring sustain with space",
    params: {
      "chorus._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "gate.threshold": -58,
      "comp.threshold": -28, "comp.ratio": 5, "comp.makeup": 3,
      "drive.type": "distortion", "drive.amount": 68, "drive.tone": 64, "drive.level": 66, "drive.mix": 100,
      "eq.low": 1.5, "eq.mid": 3.5, "eq.midFreq": 900, "eq.high": 2,
      "delay.mix": 26, "delay.time": 0.42, "delay.feedback": 42, "delay.tone": 55,
      "reverb.mix": 30, "reverb.decay": 3, "reverb.preDelay": 30
    }
  },
  {
    id: "ambient-dream",
    emoji: "\u{1F30C}",
    name: "Ambient Dream",
    desc: "Endless shimmer and space",
    params: {
      "drive._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false, "gate._on": false,
      "comp.threshold": -26, "comp.ratio": 3, "comp.makeup": 2,
      "eq.low": 1, "eq.high": 2, "eq.air": 4,
      "chorus.rate": 0.35, "chorus.depth": 62, "chorus.mix": 58,
      "delay.mix": 42, "delay.time": 0.62, "delay.feedback": 58, "delay.tone": 52,
      "reverb.mix": 52, "reverb.decay": 6.5, "reverb.preDelay": 45, "reverb.tone": 68
    }
  },
  {
    id: "chorus-clean",
    emoji: "\u{1F30B}",
    name: "80s Chorus",
    desc: "Lush glassy shimmer",
    params: {
      "drive._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "eq.low": 1, "eq.mid": -1, "eq.high": 3, "eq.air": 3,
      "chorus.rate": 0.55, "chorus.depth": 72, "chorus.mix": 62,
      "delay.mix": 18, "delay.time": 0.36, "delay.feedback": 26,
      "reverb.mix": 26, "reverb.decay": 2.6, "reverb.tone": 72
    }
  },
  {
    id: "flange-wash",
    emoji: "\u{1F300}",
    name: "Flange Wash",
    desc: "Slow metallic whoosh",
    params: {
      "drive._on": false, "chorus._on": false, "phaser._on": false, "tremolo._on": false,
      "flanger.rate": 0.22, "flanger.depth": 74, "flanger.feedback": 52, "flanger.mix": 62,
      "eq.high": 2,
      "delay.mix": 16, "delay.time": 0.3, "delay.feedback": 30,
      "reverb.mix": 24, "reverb.decay": 2.4
    }
  },
  {
    id: "phaser-voyage",
    emoji: "\u{1F6F8}",
    name: "Phaser Voyage",
    desc: "Deep cosmic sweep",
    params: {
      "drive._on": false, "chorus._on": false, "flanger._on": false, "tremolo._on": false,
      "phaser.rate": 0.32, "phaser.depth": 82, "phaser.feedback": 45, "phaser.stages": "6", "phaser.mix": 68,
      "drive.type": "overdrive", "drive.amount": 30, "drive.mix": 60,
      "delay.mix": 22, "delay.time": 0.44, "delay.feedback": 38,
      "reverb.mix": 30, "reverb.decay": 3.2
    }
  },
  {
    id: "tremolo-soul",
    emoji: "\u{1F4F6}",
    name: "Tremolo Soul",
    desc: "Vintage amp-style pulsing",
    params: {
      "drive._on": false, "chorus._on": false, "flanger._on": false, "phaser._on": false,
      "drive.type": "overdrive", "drive.amount": 26, "drive.tone": 62, "drive.mix": 78,
      "tremolo.rate": 5.2, "tremolo.depth": 72, "tremolo.shape": "sine",
      "eq.low": 1, "eq.mid": 2, "eq.high": 0,
      "reverb.mix": 22, "reverb.decay": 1.9
    }
  },
  {
    id: "acoustic-natural",
    emoji: "\u{1F3B8}",
    name: "Acoustic",
    desc: "Natural, airy, alive",
    params: {
      "drive._on": false, "chorus._on": false, "flanger._on": false,
      "phaser._on": false, "tremolo._on": false, "gate._on": false,
      "comp.threshold": -24, "comp.ratio": 3.5, "comp.attack": 0.012, "comp.release": 0.18, "comp.makeup": 3,
      "eq.low": 1, "eq.mid": -2, "eq.midFreq": 480, "eq.high": 3, "eq.air": 4,
      "delay.mix": 10, "delay.time": 0.22, "delay.feedback": 15,
      "reverb.mix": 24, "reverb.decay": 2.2, "reverb.tone": 70
    }
  },
  {
    id: "fuzz-factory",
    emoji: "\u{1F47B}",
    name: "Fuzz Factory",
    desc: "Nasty, velcro-fuzz chaos",
    params: {
      "chorus._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false, "comp._on": false,
      "gate.threshold": -54,
      "drive.type": "fuzz", "drive.amount": 88, "drive.tone": 38, "drive.level": 58, "drive.mix": 100,
      "eq.low": 3, "eq.mid": -3, "eq.midFreq": 900, "eq.high": 2,
      "delay.mix": 18, "delay.time": 0.26, "delay.feedback": 32,
      "reverb.mix": 18, "reverb.decay": 1.6
    }
  },
  {
    id: "jazz-warm",
    emoji: "\u{1F3B7}",
    name: "Jazz Warm",
    desc: "Dark, round and smoky",
    params: {
      "drive._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "comp.threshold": -22, "comp.ratio": 3, "comp.makeup": 2,
      "eq.low": 2, "eq.mid": 1, "eq.midFreq": 450, "eq.high": -3, "eq.air": -2,
      "chorus.rate": 0.42, "chorus.depth": 30, "chorus.mix": 32,
      "delay._on": false,
      "reverb.mix": 26, "reverb.decay": 2.8, "reverb.tone": 40
    }
  },
  {
    id: "solo-stage",
    emoji: "\u{1F3A4}",
    name: "Solo Stage",
    desc: "Big hall, big drama",
    params: {
      "chorus._on": false, "flanger._on": false, "phaser._on": false, "tremolo._on": false,
      "gate.threshold": -56,
      "comp.threshold": -26, "comp.ratio": 5, "comp.makeup": 3,
      "drive.type": "distortion", "drive.amount": 72, "drive.tone": 66, "drive.level": 68, "drive.mix": 100,
      "eq.low": 2, "eq.mid": 4, "eq.midFreq": 850, "eq.high": 2.5, "eq.air": 2,
      "delay.mix": 30, "delay.time": 0.48, "delay.feedback": 46, "delay.tone": 58,
      "reverb.mix": 38, "reverb.decay": 4.6, "reverb.preDelay": 38
    }
  }
];
