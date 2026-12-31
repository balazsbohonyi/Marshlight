// The water and wood sounds the game works out for itself: which ones, how many, how long. Voices, animals and music are recordings (public/snd).
import { stroke, lap, creak, flap, slap } from './wet';
export const SR = 44100;
export type Clip = 'strokes' | 'creaks' | 'lap' | 'wake' | 'flap' | 'slap';
/** In order of need: the loops and the pole first. */
export function* clips(): Generator<[Clip, Float32Array]> {
  const L: [Clip, number, (d: Float32Array) => void][] = [];
  for (let i = 0; i < 6; i++) L.push(['strokes', 2.7, d => stroke(d, SR, i > 2)]);
  for (let i = 0; i < 2; i++) L.push(['lap', 11, d => lap(d, SR, 7, 210, 900, .20, .16, 260)], ['wake', 6, d => lap(d, SR, 55, 260, 1900, .16, .30, 620)]);
  for (let i = 0; i < 4; i++) L.push(['creaks', 1.3, d => creak(d, SR)]);
  for (let i = 0; i < 2; i++) L.push(['flap', .6, d => flap(d, SR)]);
  for (let i = 0; i < 4; i++) L.push(['slap', .45, d => slap(d, SR)]);
  for (const [k, s, f] of L) { const d = new Float32Array(SR * s | 0); f(d); yield [k, d]; }
}
