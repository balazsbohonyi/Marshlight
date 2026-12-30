// The recordings the game works out for itself: which ones, how many, how long.
import { stroke, lap, creak, whisper, howl, dogs, caw, vulture, scream, growl, flap, slap, mutter } from './wet';
export const SR = 44100;
export type Clip = 'strokes' | 'creaks' | 'breaths' | 'lap' | 'wake' | 'howl' | 'dogs' | 'caw' | 'vulture' | 'scream' | 'shriek' | 'growl' | 'flap' | 'slap' | 'mutter';
/** In order of need: the loops and the pole first, then what frightens. */
export function* clips(): Generator<[Clip, Float32Array]> {
  const L: [Clip, number, (d: Float32Array) => void][] = [];
  for (let i = 0; i < 6; i++) L.push(['strokes', 2.7, d => stroke(d, SR, i > 2)]);
  for (let i = 0; i < 2; i++) L.push(['lap', 11, d => lap(d, SR, 7, 210, 900, .20, .16, 260)], ['wake', 6, d => lap(d, SR, 55, 260, 1900, .16, .30, 620)]);
  for (let i = 0; i < 4; i++) L.push(['creaks', 1.3, d => creak(d, SR)], ['breaths', 2.2 + i * .5, d => whisper(d, SR)]);
  for (let i = 0; i < 2; i++) L.push(['shriek', 1.4, d => scream(d, SR, true)], ['howl', 6.4, d => howl(d, SR)], ['dogs', 4, d => dogs(d, SR)], ['vulture', 1.9, d => vulture(d, SR)], ['scream', 2.3, d => scream(d, SR, false)], ['growl', 2.7, d => growl(d, SR)], ['flap', .6, d => flap(d, SR)], ['mutter', 9, d => mutter(d, SR)]);
  for (let i = 0; i < 4; i++) L.push(['caw', 1.6, d => caw(d, SR)], ['slap', .45, d => slap(d, SR)]);
  for (const [k, s, f] of L) { const d = new Float32Array(SR * s | 0); f(d); yield [k, d]; }
}
