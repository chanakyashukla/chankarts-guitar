# ChankArts Guitar

**A complete, professional guitar processor that lives in your browser.**
Plug your electric or acoustic guitar into an audio interface (or your computer's
line-in), open the app, and start playing — no hardware pedalboard required.

---

## Quick Start

1. Open the `ChankArts-Guitar` folder.
2. **Easiest:** double-click `start.command` (macOS/Linux) or `start.bat` (Windows).
   It starts a tiny local server and opens the app in your browser.
   - *Alternative:* just double-click `index.html` — works in Chrome/Edge too.
3. Click **POWER ON** and allow microphone access.
4. Choose your **audio interface** in the `INPUT` selector in the top bar.
5. Plug in your guitar and play. That's it.

> **Recommended browsers:** Chrome, Edge or Arc (lowest latency). Safari and
> Firefox work too, but Chrome's audio stack is the tightest for live playing.

---

## What's Inside

| Feature | Details |
|---|---|
| **10-pedal signal chain** | Noise Gate · Compressor · Drive · EQ · Chorus · Flanger · Phaser · Tremolo · Delay · Reverb |
| **Drive characters** | Warm Tube · Overdrive · Distortion · Metal · Fuzz · Octave Fuzz |
| **16 factory presets** | Crystal Clean, Studio Clean, Blues Breaker, Classic Crunch, Rock Rhythm, Metal Core, Lead Singing, Ambient Dream, 80s Chorus, Flange Wash, Phaser Voyage, Tremolo Soul, Acoustic, Fuzz Factory, Jazz Warm, Solo Stage |
| **Custom presets** | Save your own tones — stored locally in your browser |
| **Built-in tuner** | Chromatic, live needle gauge, cents readout, standard-tuning string guide, adjustable A4 reference (415–466 Hz) |
| **Recording** | Captures the fully processed output; saves takes you can play back and download |
| **Stage visualizer** | 4 reactive modes — Scope, Spectrum, Bloom, Stage — in your theme colours |
| **Low-latency input** | Works with any USB/Thunderbolt audio interface; selectable input device, latency mode, sample rate |
| **3 themes** | Neon Blue · Neon Red · ChankArts Gold (black backgrounds, glowing accents) |
| **Stage-ready UI** | Fullscreen mode, keyboard shortcuts, big controls, live level meter |

---

## Signal Chain

```
GUITAR → Noise Gate → Compressor → Drive → EQ → Chorus → Flanger
       → Phaser → Tremolo → Delay → Reverb → Master → Limiter → OUT
```

Every pedal can be individually bypassed. Use the **SIGNAL CHAIN** strip at the
bottom of the pedalboard to see which pedals are live at a glance.

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Bypass / restore all effects (stomp switch) |
| `1` – `9` | Load preset 1–9 |
| `T` | Open tuner |
| `V` | Open stage visuals |
| `P` | Pedalboard |
| `R` | Start / stop recording |
| `F` | Fullscreen |
| `M` | Mute / unmute monitoring |
| `Esc` | Exit fullscreen |

---

## Getting the Lowest Latency

1. **Use an audio interface** (Focusrite Scarlett, MOTU, Universal Audio, etc.)
   and select it under `INPUT`. USB interfaces are class-compliant and appear
   automatically.
2. Set **Latency Mode → Ultra Low (interactive)** in Settings, then press
   **RESTART ENGINE**.
3. Turn **MONITOR** off in the top bar if your interface has hardware direct
   monitoring — you'll hear yourself with literally zero software latency.
4. Close heavy browser tabs and background apps so the OS keeps the audio buffer
   small. The exact buffer size and latency in ms are shown in
   `SETTINGS → ENGINE STATUS`.
5. Use headphones while monitoring to avoid feedback.

## Recording Your Performance

Hit the big red button (or press `R`). Recording captures **exactly** what you
hear — effects, EQ, master level and all. Each take appears in *Your Takes* with
playback and a **DOWNLOAD** button. Files are saved as `.webm` (or `.wav` /
`.m4a` depending on your browser).

## Themes

Switch instantly from the `THEME` selector in the top bar:

- **Neon Blue** — electric cyan glow on black
- **Neon Red** — burning red neon on black
- **ChankArts Gold** — the classic golden-on-black signature look

## Privacy

Everything — your presets, settings and recordings — stays on your device.
No servers, no accounts, no tracking. It runs fully offline once loaded.

---

### Made for practice. Built for the stage.
**ChankArts Guitar**
