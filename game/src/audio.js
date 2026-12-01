// audio.js — tiny synthesised sounds for Sunpatch Hollow.
// No audio files: every sound is an oscillator blip, so the game needs
// no network and no assets.

let ctx = null;

function audioCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  return ctx;
}

export function unlockAudio() {
  const c = audioCtx();
  if (c && c.state === 'suspended') c.resume();
}

function blip(freq, dur, type, vol, when = 0) {
  const c = audioCtx();
  if (!c) return;
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function playSound(kind, muted) {
  if (muted) return;
  unlockAudio();
  if (kind === 'plant') blip(520, 0.12, 'sine', 0.12);
  else if (kind === 'water') { blip(300, 0.18, 'sine', 0.1); blip(420, 0.15, 'sine', 0.08, 0.06); }
  else if (kind === 'harvest') { blip(660, 0.1, 'triangle', 0.12); blip(880, 0.14, 'triangle', 0.12, 0.08); }
  else if (kind === 'coin') { blip(990, 0.1, 'square', 0.06); blip(1320, 0.16, 'square', 0.06, 0.07); }
  else if (kind === 'day') { blip(392, 0.14, 'sine', 0.1); blip(523, 0.14, 'sine', 0.1, 0.12); blip(659, 0.2, 'sine', 0.1, 0.24); }
  else if (kind === 'error') blip(160, 0.2, 'sawtooth', 0.06);
}
