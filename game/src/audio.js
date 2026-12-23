// Saffron Caldera GP — tiny WebAudio synth: engine, pickups, fanfare. No files.
let ctx = null, engineOsc = null, engineGain = null, muted = false;
export function toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = muted ? 0 : 0.035; return muted; }
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = muted ? 0 : 0.035;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination); engineOsc.start();
  } catch (e) { ctx = null; }
}
export function engineNote(speedRatio, boosting) {
  if (!ctx || !engineOsc) return;
  engineOsc.frequency.value = 52 + speedRatio * 150 + (boosting ? 34 : 0);
}
function blip(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  pickup: () => { blip(880, 0.12, 'sine', 0.12); setTimeout(() => blip(1318, 0.16, 'sine', 0.12), 70); },
  boost: () => blip(220, 0.45, 'sawtooth', 0.09, 880),
  hit: () => blip(320, 0.3, 'square', 0.11, 70),
  count: () => blip(440, 0.16, 'square', 0.1),
  go: () => blip(880, 0.4, 'square', 0.13),
  lap: () => { blip(659, 0.14, 'triangle', 0.13); setTimeout(() => blip(988, 0.2, 'triangle', 0.13), 110); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.32, 'triangle', 0.14), i * 140)),
};
