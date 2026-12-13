// Procedural WebAudio soundscape: no audio files, no network. A slow two-oscillator
// deep-water drone under short synthesized effects (draw, hit, block, coin, bell).
// Browsers only unlock audio inside a user gesture, so initAudio/resumeAudio
// are called from click handlers — the "Begin the Descent" click included.
// The mute choice is remembered across visits.
const MUTE_KEY = 'tidebound-muted';
let ctx = null, master = null;
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* private mode */ }
export const isMuted = () => muted;
export function resumeAudio() {
  initAudio();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    master = ctx.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ctx.destination);
    // Abyss drone: two detuned sines through a slow-breathing lowpass.
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 220;
    const g = ctx.createGain(); g.gain.value = .045;
    for (const f of [55, 82.4, 110.3]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(filter); o.start(); }
    filter.connect(g); g.connect(master);
    const lfo = ctx.createOscillator(); lfo.frequency.value = .07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 90;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
  } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = .18, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol = .12, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
export const sfx = {
  click: () => tone(660, .07, 'triangle', .08),
  draw: () => noise(.12, .05, 2400),
  play: () => { noise(.16, .07, 1400); tone(392, .12, 'triangle', .07, 587); },
  hit: () => { noise(.14, .16, 500); tone(140, .16, 'square', .1, 60); },
  heavy: () => { noise(.3, .2, 320); tone(90, .35, 'square', .14, 38); },
  block: () => tone(240, .14, 'triangle', .12, 180),
  poison: () => tone(520, .25, 'sine', .09, 180),
  coin: () => { tone(988, .09, 'square', .05); tone(1319, .16, 'square', .05, null, .07); },
  heal: () => { tone(523, .2, 'sine', .08); tone(784, .28, 'sine', .08, null, .1); },
  bell: () => { tone(196, 1.1, 'sine', .16); tone(294, .8, 'sine', .07); tone(392, .5, 'sine', .04); },
  hurt: () => tone(220, .22, 'sawtooth', .1, 110),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .4, 'triangle', .1, null, i * .13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .5, 'triangle', .1, null, i * .18)),
};
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : .5;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* private mode */ }
  return muted;
}
