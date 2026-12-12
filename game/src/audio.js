// audio.js — original WebAudio sound: porcelain clinks, resin pops and a
// slow music-box loop, all synthesised. No audio files, no network.
let ctx = null;
let musicTimer = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  card: () => tone(880, 0.09, 'triangle', 0.08, 1320),
  hit: () => { tone(220, 0.14, 'square', 0.10, 90); tone(1560, 0.07, 'triangle', 0.06); },
  block: () => tone(520, 0.16, 'sine', 0.12, 380),
  sap: () => tone(340, 0.18, 'sine', 0.09, 180),
  crack: () => { tone(1900, 0.05, 'square', 0.05, 700); tone(1200, 0.09, 'square', 0.04, 500); },
  heal: () => { tone(660, 0.22, 'sine', 0.08); setTimeout(() => tone(990, 0.26, 'sine', 0.08), 110); },
  gold: () => { tone(1320, 0.1, 'triangle', 0.09); setTimeout(() => tone(1760, 0.14, 'triangle', 0.09), 80); },
  death: () => tone(160, 0.7, 'sawtooth', 0.10, 55),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.10), i * 140)),
  turn: () => tone(440, 0.08, 'triangle', 0.06, 554),
};

// Gentle pentatonic music-box: one plucked note every 900ms, seeded walk.
export function startMusicBox() {
  if (musicTimer || !ensureAudio()) return;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  let step = 2;
  musicTimer = setInterval(() => {
    step = Math.max(0, Math.min(scale.length - 1, step + (Math.random() < 0.5 ? -1 : 1)));
    tone(scale[step], 0.55, 'sine', 0.028);
  }, 900);
}
