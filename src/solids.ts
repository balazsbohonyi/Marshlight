// Everything a boat cannot pass through, as outlines on the map. Plain numbers only, so the rules can use it without any 3D code.
export type P2 = [number, number];
export type Solids = { ox: number; oz: number; n: number; d: Float32Array };
const mid = (g: P2[]): P2 => [g.reduce((s, p) => s + p[0], 0) / g.length, g.reduce((s, p) => s + p[1], 0) / g.length];
/** The five round corner towers of the castle: where they stand and how thick they are. */
export function drums(g: P2[]): { x: number; z: number; r: number }[] { const used: { x: number; z: number; r: number }[] = []; for (const p of g.slice().sort((a, b) => Math.hypot(b[0] - 32, b[1]) - Math.hypot(a[0] - 32, a[1]))) if (used.length < 5 && !used.some(u => Math.hypot(u.x - p[0], u.z - p[1]) < 14)) used.push({ x: p[0], z: p[1], r: used.length < 2 ? 3.7 : 2.8 }); return used; }
/** A box standing on the ground, given by centre, half sizes and the direction of its long side. */
export const rect = (x: number, z: number, hx: number, hz: number, a: number): P2[] => { const c = Math.cos(a), s = Math.sin(a); return ([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as P2[]).map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
/** Where the Greek-Catholic church really stands. The map holds only its eastern third (12.5 x 9 m), so the middle of the drum is placed from that, and the rest follows photographs. a = direction of the altar. */
export function greek(g: P2[]) { const a = Math.atan2(g[1][1] - g[0][1], g[1][0] - g[0][0]), c = mid(g); return { c: [c[0] - Math.cos(a) * 2.3, c[1] - Math.sin(a) * 2.3] as P2, a }; }
/** The Orthodox church beside it: middle of the outline and direction of the altar. */
export function orthodox(g: P2[]) { const a = Math.atan2(g[6][1] - g[5][1], g[6][0] - g[5][0]), e = [Math.cos(a), Math.sin(a)], u = g.map(p => p[0] * e[0] + p[1] * e[1]), v = g.map(p => p[1] * e[0] - p[0] * e[1]), U = (Math.min(...u) + Math.max(...u)) / 2, V = (Math.min(...v) + Math.max(...v)) / 2; return { c: [U * e[0] - V * e[1], U * e[1] + V * e[0]] as P2, a, l: (Math.max(...u) - Math.min(...u)) / 2, w: (Math.max(...v) - Math.min(...v)) / 2 }; }
/** The soldier monument: middle, direction along the wall (to the right, seen from the front) and direction of the front, which looks at the water. */
export function soldier(g: P2[], nd: P2) { let k = 0, m = 0; for (let i = 0; i < g.length; i++) { const b = g[(i + 1) % g.length], l = Math.hypot(b[0] - g[i][0], b[1] - g[i][1]); if (l > m) { m = l; k = i; } } const a = g[k], b = g[(k + 1) % g.length], c = mid(g), t = [(b[0] - a[0]) / m, (b[1] - a[1]) / m]; let n: P2 = [-t[1], t[0]]; if ((nd[0] - c[0]) * n[0] + (nd[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]]; return { c, n, d: [n[1], -n[0]] as P2 }; }
/** Parts of the landmark models that reach past their outline on the map. */
function extras(w: any): { g: P2[]; m: number }[] {
  const S = w.sites, o: { g: P2[]; m: number }[] = []; for (const d of drums(S.castle)) o.push({ g: [[d.x, d.z]], m: d.r + .4 });
  { const a = S.castle[7], b = S.castle[8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = mid([a, b]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), k = mid(S.castle); let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if ((c[0] - k[0]) * nx + (c[1] - k[1]) * nz < 0) { nx = -nx; nz = -nz; } o.push({ g: rect(c[0] + nx * 1.9, c[1] + nz * 1.9, 3.9, 1.9, t), m: .2 }, { g: rect(c[0], c[1], 6.3, 2.2, t), m: 0 }); }
  { const a = S.castle[12], b = S.castle[0], c = mid([a, b]); o.push({ g: rect(c[0], c[1], 7.7, 1.6, Math.atan2(b[1] - a[1], b[0] - a[0])), m: 0 }); }
  { const { c, a } = greek(S.church1), at = (u: number, v: number): P2 => [c[0] + Math.cos(a) * u - Math.sin(a) * v, c[1] + Math.sin(a) * u + Math.cos(a) * v], f = at(-15, 0), n = at(-8, 0); o.push({ g: rect(f[0], f[1], 2.4, 6.8, a), m: .1 }, { g: rect(n[0], n[1], 6, 5.6, a), m: .1 }, { g: [c], m: 5.4 }, { g: [at(4.4, 0)], m: 4.8 }, { g: [at(0, 4.2)], m: 4.4 }, { g: [at(0, -4.2)], m: 4.4 }); }
  { const { c, a, l } = orthodox(S.church2), at = (u: number, v: number): P2 => [c[0] + Math.cos(a) * u - Math.sin(a) * v, c[1] + Math.sin(a) * u + Math.cos(a) * v]; for (const s of [-1, 1]) o.push({ g: [at(l - 10.4, s * 4)], m: 3.1 }); o.push({ g: [at(l - 5.4, 0)], m: 5.6 }); }
  if (S.monument) { const k = w.nodes[w.lm.monument], { c, d } = soldier(S.monument, [k.x, k.z]); o.push({ g: rect(c[0] + d[0] * .35, c[1] + d[1] * .35, 9.2, 3.0, Math.atan2(d[1], d[0])), m: .1 }); }
  return o;
}
const CELL = 1;
/** Distance to the nearest wall on a one metre grid: positive outside, negative inside. Worked out once and kept with the map. */
export function solids(w: any): Solids {
  if (w.solid) return w.solid; const R = 420, n = Math.round(R * 2 / CELL), ox = w.cx - R, oz = w.cz - R, d = new Float32Array(n * n).fill(9), far = 6;
  const L = [...w.buildings.map((b: any) => ({ g: b.g, m: .15 })), ...Object.entries(w.sites).filter(([k]) => k !== 'tree').map(([k, g]: any) => ({ g, m: k === 'castle' ? .3 : k === 'stable' ? .5 : .25 })), ...extras(w), ...(w.more ?? [])];
  for (const { g, m } of L) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of g) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } const i0 = Math.max(0, Math.floor(x0 - far - m - ox)), i1 = Math.min(n - 1, Math.ceil(x1 + far + m - ox)), j0 = Math.max(0, Math.floor(z0 - far - m - oz)), j1 = Math.min(n - 1, Math.ceil(z1 + far + m - oz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = ox + i, z = oz + j; let e = 1e9, ins = false; for (let a = 0, b = g.length - 1; a < g.length; b = a++) { const A = g[a], C = g[b], dx = C[0] - A[0], dz = C[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(x - A[0] - dx * t, z - A[1] - dz * t)); if ((A[1] > z) !== (C[1] > z) && x < (C[0] - A[0]) * (z - A[1]) / (C[1] - A[1]) + A[0]) ins = !ins; } const v = (ins ? -e : e) - m, k = j * n + i; if (v < d[k]) d[k] = v; } }
  const s = { ox, oz, n, d }; Object.defineProperty(w, 'solid', { value: s, enumerable: false, configurable: true }); return s;
}
export function wallAt(s: Solids, x: number, z: number) { const u = x - s.ox, v = z - s.oz, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > s.n - 2 || j > s.n - 2) return 9; const f = u - i, h = v - j, k = j * s.n + i, d = s.d; return (d[k] * (1 - f) + d[k + 1] * f) * (1 - h) + (d[k + s.n] * (1 - f) + d[k + s.n + 1] * f) * h; }
