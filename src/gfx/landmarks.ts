// Carei's landmarks, modelled in code from photographs used as reference only.
import { Build, V2, M } from './build';
import { castle, Glow } from './castle';
import { synagogue } from './synagogue';
import { waterTower } from './tower';
import { cathedral } from './cathedral';
import { churches } from './churches';
import { monument } from './monument';
import { stable } from './stable';
import { L } from './assets';
const cen = (g: V2[]): V2 => [g.reduce((s, p) => s + p[0], 0) / g.length, g.reduce((s, p) => s + p[1], 0) / g.length];
export type Spot = { name: 'florian'; x: number; y: number; z: number; r: number; s: number; flip: boolean };
export function landmarks(B: Build, w: any): { lights: Glow[]; spots: Spot[] } {
  const lights: Glow[] = [], spots: Spot[] = [];
  const S = w.sites, node = (k: string): V2 => [w.nodes[w.lm[k]].x, w.nodes[w.lm[k]].z];
  lights.push(...castle(B, S.castle, node('castle')));
  lights.push(...waterTower(B, S.tower, node('tower')));
  synagogue(B, S.synagogue, node('synagogue'));
  lights.push(...churches(B, S.church1, S.church2, node('churches')));
  lights.push(...cathedral(B, S.cathedral, S.belltower, node('cathedral')));
  if (S.monument) monument(B, S.monument, node('monument'));
  { const b = w.buildings.find((q: any) => q.k === 'stable'); if (b) lights.push(...stable(B, b.g)); }
  if (S.florian) { // Saint Florian stands on a limestone pedestal: stepped foot, panelled die, wide moulded cap
    const [x, z] = cen(S.florian), nd = node('florian'), r = Math.atan2(nd[0] - x, nd[1] - z), st: M = { a: L.plaster, tint: [1.12, 1.0, .80] }, sm: M = { ...st, tint: [1.25, 1.12, .9] }; B.box(x, -2.2, z, 2.5, 2.75, 2.5, r, blocksF); B.box(x, .55, z, 2.05, .16, 2.05, r, st); B.box(x, .71, z, 1.72, .14, 1.72, r, st); B.box(x, .85, z, 1.36, 1.95, 1.36, r, st); for (let k = 0; k < 4; k++) { const a = r + k * 1.5708, X = x + Math.sin(a) * .695, Z = z + Math.cos(a) * .695, c = Math.cos(a), s = Math.sin(a); for (const [u, y, w, h] of [[0, 1.02, 1.0, .05], [0, 2.38, 1.0, .05], [-.5, 1.02, .05, 1.41], [.5, 1.02, .05, 1.41]]) B.box(X + c * u, y, Z - s * u, w, h, .04, a, sm, 1); if (!k) for (let i = 0; i < 16; i++) B.box(X + c * (-.42 + i * .056), 2.52 + .02 * Math.sin(i * 2.4), Z - s * (-.42 + i * .056), i === 7 ? .008 : .034, i % 3 ? .055 : .085, .035, a, { a: L.wood, tint: [.3, .2, .13] }, 1); } for (const [w, y, h] of [[1.46, 2.80, .08], [1.62, 2.88, .08], [1.86, 2.96, .16], [1.74, 3.12, .06]]) B.box(x, y, z, w, h, w, r, sm);
    spots.push({ name: 'florian', x, y: 3.23, z, r, s: 1.12, flip: false });
  }
  return { lights, spots };
}
const blocksF: M = { a: L.stone, kind: 6, tint: [.8, .78, .72] };
