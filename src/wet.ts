/** Wings and wet hands, worked out sample by sample. A drop or a gulp of water rings because air is trapped under it: every bubble hums at a pitch set by its size, and that is what these add up. */
const R0 = Math.random, TAU = Math.PI * 2;
type D = Float32Array;
/** One bubble. f sets its size, and with it how fast it dies away. Writes past the end wrap round, so loops have no seam. */
export function bubble(d: D, R: number, t0: number, f: number, a: number, rise = .1) { const r = 3 / f, k = .13 / r + .0072 * r ** -1.5, n = Math.min(d.length, 6.5 / k * R | 0), s = t0 * R | 0; let ph = 0; for (let i = 0; i < n; i++) { const t = i / R; ph += TAU * f * (1 + Math.min(1.2, rise * k * t)) / R; d[(s + i) % d.length] += a * Math.sin(ph) * Math.exp(-k * t) * Math.min(1, i / 24); } }
/** Noise through a moving band. env runs 0..1 over the length. */
export function hiss(d: D, R: number, t0: number, len: number, f: (u: number) => number, q: number, a: number, env: (u: number) => number, low = false) { let l = 0, b = 0; const s = t0 * R | 0, n = len * R | 0; for (let i = 0; i < n; i++) { const u = i / n, g = 2 * Math.sin(Math.PI * Math.min(R / 6.5, f(u)) / R); l += g * b; b += g * (R0() * 2 - 1 - l - q * b); d[(s + i) % d.length] += (low ? l : b * q) * a * env(u); } }
const ex = (lo: number, hi: number, k = 1) => lo * (hi / lo) ** (R0() ** k), hump = (u: number) => Math.sin(Math.PI * u);
/** Bring a finished recording to a known level. */
export const level = (d: D, to = .9) => { let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); if (p > 0) for (let i = 0; i < d.length; i++) d[i] *= to / p; };
/** Wings right by the ear. */
export function flap(d: D, R: number) { for (let i = 0; i < 5; i++) hiss(d, R, .01 + i * .085, .10, u => 420 + 900 * hump(u), .6, .8 * (1 - i * .15), u => hump(u) ** 2); level(d); }
/** Wet hands on boards. */
export function slap(d: D, R: number) { hiss(d, R, .005, .05, u => 2600 - 1900 * u, .7, .9, u => (1 - u) ** 2); const f = 105 + R0() * 50; for (let i = 0; i < .16 * R; i++) { const t = i / R; d[(.006 * R | 0) + i] += .8 * Math.sin(TAU * f * t * (1 - t)) * Math.exp(-t * 34); } for (let i = 0; i < 12; i++) bubble(d, R, .03 + R0() * .3, ex(500, 2200), .12 * R0(), .1); level(d); }
