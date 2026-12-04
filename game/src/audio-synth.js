// Tiny WebAudio synth: scan pings, discovery chimes, hull thuds, dock hum.
// No audio files, no network. Starts only after a key press or click.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playScan() { tone(880, 0.5, 'sine', 0.08, 1760); }
export function playDiscovery() {
  tone(523, 0.35, 'triangle', 0.12);
  setTimeout(() => tone(784, 0.45, 'triangle', 0.12), 110);
  setTimeout(() => tone(1046, 0.6, 'sine', 0.1), 230);
}
export function playRelic() {
  [392, 587, 880, 1174].forEach((f, i) =>
    setTimeout(() => tone(f, 0.55, 'triangle', 0.12), i * 120));
}
export function playThud() { tone(90, 0.28, 'sawtooth', 0.14, 45); }
export function playDock() { tone(330, 0.4, 'sine', 0.1, 495); }
export function playAlarm() { tone(660, 0.18, 'square', 0.05, 440); }
export function playThrustTick() { tone(140, 0.07, 'sawtooth', 0.015, 110); }
