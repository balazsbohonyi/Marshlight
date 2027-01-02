// The few sounds the game works out for itself: wings, and a wet hand on the hull. Everything else is a recording (public/snd).
import { flap, slap } from './wet';
export const SR = 44100;
export type Clip = 'flap' | 'slap';
export function* clips(): Generator<[Clip, Float32Array]> {
  const L: [Clip, number, (d: Float32Array) => void][] = [];
  for (let i = 0; i < 2; i++) L.push(['flap', .6, d => flap(d, SR)]);
  for (let i = 0; i < 4; i++) L.push(['slap', .45, d => slap(d, SR)]);
  for (const [k, s, f] of L) { const d = new Float32Array(SR * s | 0); f(d); yield [k, d]; }
}
