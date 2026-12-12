// A tiny local tween/timeline animator, written for this game (no library, no network).
// Patterns follow the GSAP core/timeline skills: named power/back easings, transform-only
// animation (x/y/scale/rotation), stagger for groups, and timelines that sequence steps
// with position offsets ("<", "+=0.1") instead of chained delays.
const EASES = {
  'none': t => t,
  'power1.out': t => 1 - (1 - t) ** 2,
  'power2.out': t => 1 - (1 - t) ** 3,
  'power3.out': t => 1 - (1 - t) ** 4,
  'power2.in': t => t ** 3,
  'power2.inOut': t => t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2,
  'back.out': t => { const s = 1.70158; return 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2; },
  'sine.inOut': t => -(Math.cos(Math.PI * t) - 1) / 2,
};
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let clock = 0;               // ms, advanced by rAF or deterministically by advanceTime()
const active = new Set();

function apply(el, p) {
  const x = p.x || 0, y = p.y || 0, sc = p.scale ?? 1, rot = p.rotation || 0;
  el.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg) scale(${sc})`;
  if (p.opacity !== undefined) el.style.opacity = String(p.opacity);
}

// tween(el, {x, y, scale, rotation, opacity, duration, ease, delay, onComplete})
// Animates from the element's current tweened values to the given ones.
export function tween(el, vars) {
  const from = el._tw || { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 };
  const to = { ...from };
  for (const k of ['x', 'y', 'scale', 'rotation', 'opacity']) if (vars[k] !== undefined) to[k] = vars[k];
  const tw = {
    el, from: { ...from }, to,
    start: clock + (vars.delay || 0) * 1000,
    dur: reduced ? 1 : Math.max(1, (vars.duration ?? .4) * 1000),
    ease: EASES[vars.ease] || EASES['power2.out'],
    onComplete: vars.onComplete, done: false,
  };
  el._tw = { ...to };
  active.add(tw);
  return tw;
}
export function setNow(el, p) { el._tw = { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, ...p }; apply(el, el._tw); }

// stagger(list, vars, eachSeconds): same tween, offset per element from the centre out.
export function stagger(els, vars, each = .06) {
  const mid = (els.length - 1) / 2;
  els.forEach((el, i) => tween(el, { ...vars, delay: (vars.delay || 0) + Math.abs(i - mid) * each }));
}

// timeline(): sequence steps; .add(fn, position) where position is seconds,
// "<" (with previous), or "+=s" (gap after previous). Steps run when reached.
export function timeline() {
  const steps = []; let cursor = 0, lastStart = 0;
  const tl = {
    add(fn, pos) {
      let at = cursor;
      if (typeof pos === 'number') at = pos;
      else if (pos === '<') at = lastStart;
      else if (typeof pos === 'string' && pos.startsWith('+=')) at = cursor + parseFloat(pos.slice(2));
      else if (typeof pos === 'string' && pos.startsWith('<')) at = lastStart + parseFloat(pos.slice(1) || 0);
      steps.push({ fn, at, fired: false });
      lastStart = at; cursor = Math.max(cursor, at);
      return tl;
    },
    wait(s) { cursor += s; return tl; },
    play() {
      const t0 = clock;
      const iv = { tick() {
        const t = (clock - t0) / 1000;
        for (const s of steps) if (!s.fired && t >= s.at) { s.fired = true; s.fn(); }
        return steps.every(s => s.fired);
      } };
      tickers.add(iv); iv.tick();
      return tl;
    },
  };
  return tl;
}
const tickers = new Set();

// Advance the animation clock; called by rAF in the browser and by tests directly.
export function advanceAnimator(ms) {
  clock += ms;
  for (const tw of [...active]) {
    const t = Math.min(1, Math.max(0, (clock - tw.start) / tw.dur));
    if (clock >= tw.start) {
      const e = tw.ease(t), p = {};
      for (const k of ['x', 'y', 'scale', 'rotation', 'opacity']) p[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      apply(tw.el, p);
    }
    if (t >= 1 && !tw.done) { tw.done = true; active.delete(tw); tw.onComplete && tw.onComplete(); }
  }
  for (const tk of [...tickers]) if (tk.tick()) tickers.delete(tk);
}
export function startAnimator() {
  let last = performance.now();
  const frame = now => { advanceAnimator(Math.min(50, now - last)); last = now; requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
export const animatorBusy = () => active.size > 0;
