// The rules of the night. No rendering here, so bots can play it in Node (tools/play.mjs).
import { solids, wallAt, type Solids } from './solids.ts';
export const T = {
  cruiseDrag: .14, speedDrag: .03, sideDrag: 3.4, yawDrag: 3, carve: .5, inertia: 4.2, push: 2.9, pushSpace: 1.2, pushPerfect: 1.38, pushMin: .62, perfectLo: .9, perfectHi: 1.32, autoPole: 1.28, maxSpeed: 9.4,
  turn: 1.7, lightRange: 13, lightCost: 8, lightTime: .4,
  oilMax: 100, flareCost: 3, contactDrain: 4, snuffGain: 6, refill: 30, refillR: 20, barrel: 15, lowOil: 20,
  grace: 32, drain: 15, drainLoop: 28, drainRoot: 36, heal: .12,
  surgeDark: 4.6, surgeLit: 3.1, surgeR: 11, telegraph: 20, gapStart: 52, gapEnd: 30, gapStep: 2, firstSurge: 15, secondAt: 540, repelHold: 1.1, repelRange: 19, recoil: 25,
  bellR: 160, bellCool: 90, hold: 75, engulf: 5, pulse: 42, towerFrom: 300, keep: 0, holdR: 90, drainHold: 20,
  ghosts: 5, ghostFrom: 50, ghostDrift: 1.9, ghostChase: 4.5, ghostTake: 18, seeLit: 34, seeFlare: 50, seeCover: 7.5, seeTime: 2.4, coverPush: .72,
  finds: 9, nerveR: 14, horses: 5, deal: 20, deals: 4, dealR: 9, peat: 0,
};
export const NIGHT = { ...T }, CALM = { ...T, telegraph: 28, gapStart: 85, gapEnd: 55, lightCost: 6, firstSurge: 35, secondAt: 1e9, towerFrom: 600, keep: 1, drainHold: 25, drain: 26, drainLoop: 46, drainRoot: 60, surgeDark: 3.9, surgeLit: 2.5, grace: 50, contactDrain: 2.5, ghosts: 4, ghostFrom: 70, ghostDrift: 1.7, ghostChase: 3.9, ghostTake: 10, seeLit: 30, seeFlare: 44, seeCover: 6, seeTime: 3.2 };
/** The year the bog itself burned. Smoke instead of fog: it comes often, fast and two at a time, but a raised lantern breaks it at once, and against a red sky the ghost boats see farther. No rain. */
export const PEAT = { ...T, peat: 1, keep: 1, telegraph: 19, gapStart: 58, gapEnd: 34, firstSurge: 22, secondAt: 210, towerFrom: 480, surgeDark: 6.4, surgeLit: 4.6, repelHold: .45, repelRange: 21, recoil: 14, drain: 22, drainLoop: 38, drainRoot: 48, drainHold: 22, grace: 42, contactDrain: 5, lightCost: 7, ghosts: 3, ghostFrom: 90, ghostTake: 12, seeLit: 42, seeFlare: 60, seeCover: 9, seeTime: 2.8 };
/** Every landmark gives oil. The castle and the tower always do, the others while they are linked. */
export const REFILL = ['castle', 'tower', 'synagogue', 'churches', 'cathedral', 'monument', 'florian', 'tree', 'stable'];
const WALLS: Record<string, string[]> = { churches: ['church1', 'church2'], cathedral: ['cathedral', 'belltower'] };
/** A boat with no boatman. It looks for the light of your lantern; it cannot see a covered one. */
export type Ghost = { x: number; z: number; a: number; st: 'off' | 'drift' | 'seek' | 'fade'; path: number[][]; seg: number; from: number; to: number; see: number; lost: number; t: number; k: number; v: number; near: number; paid: number };
/** Things the player has bought at the boatyard. Level 0 is the boat as it always was. */
export type Kit = { lantern: number; pole: number; hull: number };
export type Find = { x: number; z: number; v: number; k: number; got: boolean };
export type Ev = { t: string; x?: number; z?: number; n?: number; e?: number; v?: number; s?: string };
type Node = { x: number; z: number; lm?: string; label?: string; deg: number; lit: boolean; linked: boolean; loop: boolean; hp: number; grace: number; igniting: number; cool: number; was: boolean; lx: number; lz: number };
type Edge = { a: number; b: number; len: number; name: string; park?: number; pts: number[][]; lit: boolean; pulse: number; from: number };
export type Surge = { st: 'rest' | 'gather' | 'move' | 'drain' | 'recoil'; x: number; z: number; t: number; target: number; path: number[][]; seg: number; hunt: boolean; repel: number; on: boolean; power: number; tele: number };
export type Input = { fwd: boolean; push: boolean; left: number; right: number; flare: boolean; light: boolean; snuff: boolean; bell: boolean; back: boolean; cover: boolean; trade?: boolean };
export const noInput = (): Input => ({ fwd: false, push: false, left: 0, right: 0, flare: false, light: false, snuff: false, bell: false, back: false, cover: false });

export class Sim {
  w: any; nodes: Node[]; edges: Edge[]; adj: { n: number; e: number }[][]; grid: Uint8Array;
  t = 0; seed: number; phase: 'play' | 'hold' | 'won' | 'lost' = 'play'; why = '';
  boat = { x: 0, z: 0, a: 0, vx: 0, vz: 0, oil: T.oilMax, flare: 0, cover: 0, lastPush: -9, rhythm: 0, engulf: 0, speed: 0, roll: 0, turn: 0, rub: 0, nose: -9, off: 1, nx: 0, nz: 0, stop: false, px: 1e9, pz: 0, jam: 0 };
  surges: Surge[] = []; ghosts: Ghost[] = []; gseed: number; barrels: { x: number; z: number; got: boolean }[] = []; ev: Ev[] = []; holdT = 0; ready = false; firstLink = -1; nextAt = 1e9; bellT: Record<string, number> = {}; recent: number[] = [];
  fogN = 128; fog = new Float32Array(128 * 128).fill(1); clearT: { x: number; z: number; t: number }[] = []; linkedCount = 0; solid: Solids; finds: Find[] = []; scrap = 0; dog = { x: 0, z: 0, got: false, t: 0 }; catcher = { x: 0, z: 0, a: 0, node: -1, left: T.deals }; kit: Kit; stats = { nerve: 0, close: 99, met: 0, lit: 0, lost: 0, hits: [] as number[], oilOnMove: 0, unannounced: 0, repels: 0 }; fogTick = 0;
  constructor(w: any, seed = 1, kit: Kit = { lantern: 0, pole: 0, hull: 0 }) {
    this.w = w; this.kit = kit; this.solid = solids(w); this.seed = seed >>> 0 || 1; this.gseed = (this.seed * 7919 + 13) >>> 0;
    const bin = atob(w.grid.b64); this.grid = Uint8Array.from(bin, c => c.charCodeAt(0));
    this.nodes = w.nodes.map((n: any) => ({ ...n, lit: false, linked: false, loop: false, hp: 1, grace: T.grace, igniting: 0, cool: 0, was: false, lx: n.x, lz: n.z }));
    this.edges = w.edges.map((e: any) => ({ ...e, lit: false, pulse: -1, from: 0 }));
    this.adj = this.nodes.map(() => []); this.edges.forEach((e, i) => { this.adj[e.a].push({ n: e.b, e: i }); this.adj[e.b].push({ n: e.a, e: i }); });
    // lamps stand at the edge of the junction, in the widest gap between streets
    this.nodes.forEach((n, i) => { const as = this.adj[i].map(a => { const e = this.edges[a.e], q = e.a === i ? e.pts : e.pts.slice().reverse(); let k = 1; while (k < q.length - 1 && Math.hypot(q[k][0] - n.x, q[k][1] - n.z) < 9) k++; return Math.atan2(q[k][0] - n.x, q[k][1] - n.z); }).sort((a, b) => a - b); let best = 0, gap = -1; as.forEach((a, k) => { const g = (k + 1 < as.length ? as[k + 1] : as[0] + Math.PI * 2) - a; if (g > gap) { gap = g; best = a + g / 2; } }); { const free = (a: number) => this.wall(n.x + Math.sin(a) * 4.5, n.z + Math.cos(a) * 4.5) > 1.6; if (!free(best)) for (let k = 1; k < 24; k++) { const a = best + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .262; if (free(a) && as.every(q => Math.abs(Math.atan2(Math.sin(q - a), Math.cos(q - a))) > .42)) { best = a; break; } } } let r = 4; while (r < 9 && this.water(n.x + Math.sin(best) * (r + .5), n.z + Math.cos(best) * (r + .5)) > 1.3 && this.wall(n.x + Math.sin(best) * (r + .5), n.z + Math.cos(best) * (r + .5)) > 1) r += .5; n.lx = n.x + Math.sin(best) * r; n.lz = n.z + Math.cos(best) * r; });
    // opening line: castle to tower is already lit
    const p = this.route(w.lm.castle, w.lm.tower)!; for (const n of p) this.nodes[n].lit = true;
    this.relink(true); for (const e of this.edges) if (e.lit) e.pulse = 2;
    const c = this.nodes[w.lm.castle], away = this.moatStart(); this.boat.x = away[0]; this.boat.z = away[1]; this.boat.a = away[2]; void c;
    this.nodes.forEach((n, i) => { if (n.deg === 1 && !n.lm) this.barrels.push({ x: n.x + 2.5, z: n.z + 2.5, got: false }); void i; });
    for (const i of [13, 35, 47, 19]) if (this.edges[i]) { const e = this.edges[i], q = e.pts[e.pts.length >> 1]; if (!e.lit) this.barrels.push({ x: q[0], z: q[1], got: false }); }
    this.surges.push(this.newSurge()); this.scatter(); this.moor(); this.strand();
  }
  /** Metres to the nearest wall; negative inside a building. */
  wall(x: number, z: number) { return wallAt(this.solid, x, z); }
  /** Things from drowned houses, afloat in the dark canals. They have their own random numbers, so the fog's plans stay the same. */
  private scatter() { let q = (this.gseed ^ 0x5bd1e995) >>> 0; const R = () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ q >>> 15, q | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, tw = this.nodes[this.w.lm.tower]; for (let k = 0; k < 900 && this.finds.length < T.finds; k++) { const e = this.edges[Math.floor(R() * this.edges.length)], i = 1 + Math.floor(R() * (e.pts.length - 1)), a = e.pts[i - 1], c = e.pts[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = R(), side = R() < .5 ? 1 : -1; if (e.lit) continue; let o = 0; const x0 = a[0] + (c[0] - a[0]) * u, z0 = a[1] + (c[1] - a[1]) * u, nx = -(c[1] - a[1]) / l * side, nz = (c[0] - a[0]) / l * side; while (o < 8 && this.open(x0 + nx * (o + .5), z0 + nz * (o + .5)) > 1.8) o += .5; const x = x0 + nx * o, z = z0 + nz * o; if (this.open(x, z) < 1.5 || Math.hypot(x - this.boat.x, z - this.boat.z) < 55 || this.finds.some(f => Math.hypot(f.x - x, f.z - z) < 75) || this.nodes.some(n => Math.hypot(n.lx - x, n.lz - z) < 9)) continue; const d = Math.hypot(x - tw.x, z - tw.z); this.finds.push({ x, z, v: d > 330 ? 3 : d > 200 ? 2 : 1, k: Math.floor(R() * 6), got: false }); } }
  /** A stream of random numbers of its own, for things that must not change the fog's plans. */
  private own(k: number) { let q = (this.gseed ^ k) >>> 0; return () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ q >>> 15, q | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /** The loach catcher from Berveni ties up along the bank at one of the dead ends, out of the way of the barrel and the lamp. */
  private moor() {
    const R = this.own(0x10ac4), ends = this.nodes.map((n, i) => i).filter(i => this.nodes[i].deg === 1 && !this.nodes[i].lm), from = Math.floor(R() * ends.length);
    for (let q = 0; q < ends.length && this.catcher.node < 0; q++) { const i = ends[(from + q) % ends.length], n = this.nodes[i], pts = this.edges[this.adj[i][0].e].pts; let best = 1e9; for (let k = 0; k < 72; k++) for (let r = 4; r < 13; r += .5) { const a = k / 72 * 6.2832, x = n.x + Math.sin(a) * r, z = n.z + Math.cos(a) * r, o = this.open(x, z); if (o < 1 || o > 2) continue; const gx = this.open(x + 1, z) - this.open(x - 1, z), gz = this.open(x, z + 1) - this.open(x, z - 1), h = Math.atan2(gz, -gx), ends = [-2.6, 2.6].map(s => this.open(x + Math.sin(h) * s, z + Math.cos(h) * s)); if (Math.min(...ends) < .75 || Math.hypot(x - n.lx, z - n.lz) < 5 || Math.hypot(x - n.x - 2.5, z - n.z - 2.5) < 4.5) continue; let lane = 99; for (let j = 1; j < pts.length; j++) for (let t = 0; t <= 1; t += .1) lane = Math.min(lane, Math.hypot(pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t - x, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t - z)); if (lane < 4) continue; const c = o + Math.abs(ends[0] - ends[1]) * 2 + r * .05; if (c < best) { best = c; this.catcher = { x, z, a: h, node: i, left: T.deals }; } } }
  }
  /** A dog sits on a floating door in one of the dark streets not far from the start. */
  private strand() { const R = this.own(0x9e3d06), b = this.boat; for (let k = 0; k < 1200; k++) { const e = this.edges[Math.floor(R() * this.edges.length)], i = 1 + Math.floor(R() * (e.pts.length - 1)), a = e.pts[i - 1], c = e.pts[i], u = R(), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, side = R() < .5 ? 1 : -1, nx = -(c[1] - a[1]) / l * side, nz = (c[0] - a[0]) / l * side; if (e.lit) continue; let o = 0; const x0 = a[0] + (c[0] - a[0]) * u, z0 = a[1] + (c[1] - a[1]) * u; while (o < 8 && this.open(x0 + nx * (o + .5), z0 + nz * (o + .5)) > 1.7) o += .5; const x = x0 + nx * o, z = z0 + nz * o, d = Math.hypot(x - b.x, z - b.z), lim = 170 + k * .3; if (this.open(x, z) < 1.4 || d < 75 || d > lim || this.finds.some(f => Math.hypot(f.x - x, f.z - z) < 14) || this.nodes.some(n => Math.hypot(n.lx - x, n.lz - z) < 9) || Math.hypot(this.catcher.x - x, this.catcher.z - z) < 20) continue; this.dog.x = x; this.dog.z = z; return; } this.dog.got = true; }
  /** Room to float: metres to the nearest bank or wall, whichever is closer. */
  open(x: number, z: number) { return Math.min(this.water(x, z), this.wall(x, z)); }
  newSurge(): Surge { return { st: 'rest', x: this.w.cx, z: this.w.cz - 999, t: 0, target: -1, path: [], seg: 0, hunt: false, repel: 0, on: false, power: 0, tele: T.telegraph }; }
  moatStart(): [number, number, number] { const lm = this.w.lm.castle, a = this.adj[lm].filter(x => !this.nodes[x.n].lit)[0] ?? this.adj[lm][0]; const e = this.edges[a.e], q = e.a === lm ? e.pts : e.pts.slice().reverse(); const i = Math.min(2, q.length - 1), j = Math.min(4, q.length - 1); return [q[i][0], q[i][1], Math.atan2(q[j][0] - q[i][0], q[j][1] - q[i][1])]; }
  rnd() { let t = (this.seed += 0x6D2B79F5); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  /** The ghost boats draw from their own numbers, so the fog's plans do not change with them. */
  grnd() { let t = (this.gseed += 0x6D2B79F5); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  emit(t: string, o: Partial<Ev> = {}) { this.ev.push({ t, ...o }); }
  /** Metres of open water around a point; negative on land. */
  water(x: number, z: number) { const g = this.w.grid, u = (x - g.ox) / g.cell, v = (z - g.oz) / g.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > g.n - 2 || j > g.n - 2) return -12; const f = u - i, h = v - j, G = this.grid, k = j * g.n + i; return ((G[k] * (1 - f) + G[k + 1] * f) * (1 - h) + (G[k + g.n] * (1 - f) + G[k + g.n + 1] * f) * h) / 10 - 12; }
  route(a: number, b: number, cost = (e: Edge) => e.len): number[] | null { const d = new Map([[a, 0]]), pr = new Map<number, number>(), done = new Set<number>(); for (;;) { let u = -1, m = 1e9; for (const [k, v] of d) if (!done.has(k) && v < m) { m = v; u = k; } if (u < 0) return null; if (u === b) { const r = [b]; while (pr.has(r[0])) r.unshift(pr.get(r[0])!); return r; } done.add(u); for (const { n, e } of this.adj[u]) { const q = m + cost(this.edges[e]); if (q < (d.get(n) ?? 1e9)) { d.set(n, q); pr.set(n, u); } } } }
  /** A goal counts while linked; on the first night it stays won once linked. */
  done(k: string) { const n: any = this.nodes[this.w.lm[k]]; return n.linked || !!T.keep && !!n.claimed; }
  has(k: string) { const i = this.w.lm[k]; return i != null && this.nodes[i].linked; }
  filling = '';
  /** Does this landmark give oil right now? */
  gives(k: string) { return k === 'castle' || k === 'tower' || this.has(k); }
  /** Where oil can be had: anywhere within reach of the walls. A place that gives it wins over one that is not linked yet. */
  refillAt(x: number, z: number): { k: string; ok: boolean } | null {
    let no: { k: string; ok: boolean } | null = null; for (const k of REFILL) { const n = this.nodes[this.w.lm[k]]; let d = Math.hypot(n.x - x, n.z - z); if (d > 140) continue; for (const s of WALLS[k] ?? [k]) { const g: number[][] = this.w.sites[s]; for (let i = 0; i < g.length; i++) { const a = g[i], c = g[(i + 1) % g.length], X = c[0] - a[0], Z = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1))); d = Math.min(d, Math.hypot(x - a[0] - X * t, z - a[1] - Z * t)); } } if (d < T.refillR) { if (this.gives(k)) return { k, ok: true }; no ??= { k, ok: false }; } }
    return no;
  }
  lightCost() { return this.has('florian') ? T.lightCost / 2 : T.lightCost; }
  roots() { const r = [this.w.lm.tower]; const s = this.nodes[this.w.lm.synagogue]; if (s.lm && (s as any).eternal) r.push(this.w.lm.synagogue); return r; }
  reach(skip = -1, skipE = -1) { const s = new Set<number>(), q: number[] = []; for (const r of this.roots()) if (this.nodes[r].lit && r !== skip) { s.add(r); q.push(r); } while (q.length) { const u = q.pop()!; for (const { n, e } of this.adj[u]) if (n !== skip && e !== skipE && this.nodes[n].lit && !s.has(n)) { s.add(n); q.push(n); } } return s; }
  /** Recompute which lamps hold. Light runs outwards along newly closed links. */
  relink(quiet = false) {
    let on = this.reach(); const syn: any = this.nodes[this.w.lm.synagogue]; if (on.has(this.w.lm.synagogue) && !syn.eternal) { syn.eternal = true; if (!quiet) this.emit('eternal', { x: syn.x, z: syn.z }); on = this.reach(); }
    const before = this.linkedCount; let gained = 0;
    this.nodes.forEach((n, i) => { n.was = n.linked; n.linked = on.has(i); if (n.linked) { n.grace = T.grace; if (!n.was) gained++; } else if (n.was && n.lit && !quiet) this.emit('cut', { x: n.x, z: n.z, n: i }); });
    this.edges.forEach((e, i) => { const l = on.has(e.a) && on.has(e.b); if (l && !e.lit) { e.pulse = 0; e.from = this.nodes[e.a].was ? 0 : 1; if (!quiet) this.emit('link', { x: this.nodes[e.a].x, z: this.nodes[e.a].z, e: i }); } if (!l) e.pulse = -1; e.lit = l; });
    this.nodes.forEach(n => { n.loop = false; }); this.edges.forEach((e, i) => { if (e.lit) { const r = this.reach(-1, i); if (r.size === on.size) { this.nodes[e.a].loop = this.nodes[e.b].loop = true; } } });
    this.linkedCount = on.size; if (!quiet && gained && before && this.firstLink < 0) { this.firstLink = this.t; this.nextAt = this.t + T.firstSurge; }
    for (const k of ['synagogue', 'churches', 'cathedral', 'monument', 'florian', 'tree', 'stable']) { const n: any = this.nodes[this.w.lm[k]]; if (n.linked && !n.claimed) { n.claimed = true; if (!quiet) this.emit('landmark', { n: this.w.lm[k], s: k, x: n.x, z: n.z }); } }
    const r = ['synagogue', 'churches', 'cathedral'].every(k => this.done(k)); if (r && !this.ready && !quiet) this.emit('ready'); this.ready = r;
  }
  gap() { return Math.max(T.gapEnd, T.gapStart - T.gapStep * Math.floor(this.t / 60)); }
  pickTarget(s: Surge) {
    const tree = this.has('tree'), tower = this.w.lm.tower, cand: { i: number; w: number }[] = [], base = this.linkedCount; if (this.phase === 'hold' && !this.surges.some(o => o !== s && o.on && o.st !== 'recoil' && o.target === tower)) return tower;
    this.nodes.forEach((n, i) => { if (!n.lit || !n.linked) return; if (i === tower && this.phase !== 'hold') return; if (i === this.w.lm.synagogue || i === this.w.lm.castle || (tree && this.adj[i].every(a => this.edges[a.e].park))) return; if (this.recent.includes(i) || this.surges.some(o => o !== s && o.on && o.target === i)) return;
      const loss = base - this.reach(i).size - 1; let w = 1 + Math.min(loss, 7) * .8; if (n.loop) w *= .55; if ((this as any).bait && (this as any).bait.t > this.t) { const b = (this as any).bait; w *= Math.hypot(b.x - n.x, b.z - n.z) < 150 ? 6 : .4; } if (i === tower) w = 9; if (this.phase === 'hold' && n.lm) w *= 2; if (this.adj[i].some(a => !this.nodes[a.n].lit)) w *= 1.8; cand.push({ i, w }); });
    if (!cand.length) { this.recent.length = 0; return this.t > T.towerFrom ? tower : -1; } cand.sort((a, b) => b.w - a.w); const top = cand.slice(0, 8); let r = this.rnd() * top.reduce((q, c) => q + c.w, 0); for (const c of top) if ((r -= c.w) <= 0) return c.i; return top[0].i;
  }
  launch(s: Surge) {
    const tg = this.pickTarget(s); if (tg < 0) return; s.target = tg; this.recent.push(tg); if (this.recent.length > 3) this.recent.shift();
    // rises on a dark lamp about 110 m away along the streets, never next to the player
    const far = this.nodes.map((_, i) => this.plen(this.polyline(this.route(i, tg)!))), d = (n: Node) => far[this.nodes.indexOf(n)], src = this.nodes.map((n, i) => ({ n, i })).filter(({ n }) => (!n.lit || this.phase === 'hold') && d(n) > 45 && Math.hypot(n.x - this.boat.x, n.z - this.boat.z) > 35).sort((a, b) => Math.abs(d(a.n) - 110) - Math.abs(d(b.n) - 110)).slice(0, 5);
    const from = src.length ? src[Math.floor(this.rnd() * src.length)].i : this.adj[tg][0].n; const n = this.nodes[from];
    s.x = n.x; s.z = n.z; s.st = 'gather'; s.t = 0; s.on = true; s.tele = T.telegraph + (this.has('stable') ? T.horses : 0); s.hunt = false; s.repel = 0; s.path = this.polyline(this.route(from, tg, e => e.len * (e.lit ? 1.6 : 1))!); s.seg = 0;
    this.emit('horn', { x: this.nodes[tg].x, z: this.nodes[tg].z, n: tg });
  }
  polyline(r: number[]) { const o: number[][] = [[this.nodes[r[0]].x, this.nodes[r[0]].z]]; for (let i = 1; i < r.length; i++) { const e = this.adj[r[i - 1]].filter(a => a.n === r[i]).map(a => this.edges[a.e]).sort((a, b) => a.len - b.len)[0]; o.push(...(e.a === r[i - 1] ? e.pts : e.pts.slice().reverse()).slice(1)); } return o; }
  nearest(x: number, z: number) { let b = 0, m = 1e9; this.nodes.forEach((n, i) => { const d = Math.hypot(n.x - x, n.z - z); if (d < m) { m = d; b = i; } }); return { i: b, d: m }; }
  streetAt(x: number, z: number) { let b = -1, m = 1e9; this.edges.forEach((e, i) => { for (let k = 1; k < e.pts.length; k++) { const a = e.pts[k - 1], c = e.pts[k], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < m) { m = d; b = i; } } }); return b; }
  step(dt: number, inp: Input) {
    if (this.phase === 'won' || this.phase === 'lost') { this.drift(dt); this.t += dt; return; }
    this.t += dt; const b = this.boat, before = b.oil;
    // --- pole and steer
    const since = this.t - b.lastPush; let push = 0; const cov = inp.cover && !inp.flare; b.cover += ((cov ? 1 : 0) - b.cover) * Math.min(1, dt * 6);
    if (inp.push && since > T.pushMin) { const perfect = since > T.perfectLo && since < T.perfectHi; b.rhythm = perfect ? Math.min(1, b.rhythm + .25) : since > 2.2 ? 0 : b.rhythm * .5; push = T.push * T.pushSpace * (1 + .055 * this.kit.pole) * (perfect ? T.pushPerfect + b.rhythm * .1 : 1); this.emit('push', { v: perfect ? 1 : 0 }); }
    else if (inp.fwd && since > T.autoPole) { push = T.push * (1 + .055 * this.kit.pole); b.rhythm = 0; this.emit('push', { v: 0 }); }
    const st = inp.left - inp.right, fx = Math.sin(b.a), fz = Math.cos(b.a);
    if (push) { push *= 1 - (1 - T.coverPush) * b.cover; b.lastPush = this.t; b.jam = Math.hypot(b.x - b.px, b.z - b.pz) < .9 ? b.jam + 1 : 0; b.px = b.x; b.pz = b.z; if (b.jam > 1) { b.jam = 0; b.stop = false; b.off = this.freer(); b.nose = this.t; b.vx = -fx * 3; b.vz = -fz * 3; b.turn += (st || b.off) * 1.5; this.emit('shove'); } /* wedged in: two strokes led nowhere, so he backs out and tries the other side */
      else if (b.stop && this.t < b.nose + 1.5) { const s = st || b.off; b.vx += b.nx * 1.5; b.vz += b.nz * 1.5; b.turn += s * 2.1; b.stop = false; b.off = s; b.lastPush -= .35; this.emit('shove'); } /* nose against something: he shoves off and swings the bow to the open side */ else { b.vx += fx * push; b.vz += fz * push; b.turn += st * .28; } }
    if (inp.back) { b.vx -= fx * 2.4 * dt; b.vz -= fz * 2.4 * dt; }
    b.roll += ((b.turn * b.speed * .013) - b.roll) * Math.min(1, dt * 4); this.stats.oilOnMove += before - b.oil; this.drift(dt, st, inp.back && b.vx * fx + b.vz * fz > 1 ? 1.25 : 1);
    // --- oil
    const flare = inp.flare && b.oil > 0; b.flare += ((flare ? 1 : 0) - b.flare) * Math.min(1, dt * 7); if (flare) b.oil -= T.flareCost * (1 - .16 * this.kit.lantern) * dt;
    const rf = this.refillAt(b.x, b.z); this.filling = rf?.ok && !flare && b.oil < T.oilMax ? rf.k : ''; if (rf?.ok && b.oil < T.oilMax) { if (b.oil < T.oilMax - 4 && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.emit('refill'); b.oil = Math.min(T.oilMax, b.oil + T.refill * dt); }
    for (const q of this.barrels) if (!q.got && Math.hypot(q.x - b.x, q.z - b.z) < 3.4) { q.got = true; b.oil = Math.min(T.oilMax, b.oil + T.barrel); this.emit('barrel', { x: q.x, z: q.z }); }
    for (const q of this.finds) if (!q.got && Math.hypot(q.x - b.x, q.z - b.z) < 3.6) { q.got = true; this.scrap += q.v; this.emit('salvage', { x: q.x, z: q.z, v: q.v, n: q.k }); }
    if (!this.dog.got && Math.hypot(this.dog.x - b.x, this.dog.z - b.z) < 4.2) { this.dog.got = true; this.dog.t = this.t; this.emit('dog', { x: this.dog.x, z: this.dog.z }); }
    // the loach catcher: one scrap for a can of oil, while he has any left
    if (inp.trade && this.catcher.node >= 0 && Math.hypot(this.catcher.x - b.x, this.catcher.z - b.z) < T.dealR) { const c = this.catcher, no = !c.left ? 'none' : !this.scrap ? 'scrap' : b.oil > T.oilMax - 5 ? 'full' : ''; if (no) this.emit('noDeal', { x: c.x, z: c.z, s: no }); else { c.left--; this.scrap--; b.oil = Math.min(T.oilMax, b.oil + T.deal); this.emit('deal', { x: c.x, z: c.z, v: T.deal, n: c.left }); } }
    // --- lamps
    const near = this.nearest(b.x, b.z), nn = this.nodes[near.i];
    if (inp.light && near.d < T.lightRange && !nn.lit && nn.igniting <= 0) { if (b.oil >= this.lightCost()) { b.oil -= this.lightCost(); nn.igniting = T.lightTime; this.emit('strike', { x: nn.x, z: nn.z, n: near.i }); } else this.emit('dry'); }
    if (inp.snuff && near.d < T.lightRange && nn.lit && !nn.lm) { nn.lit = false; nn.linked = false; b.oil = Math.min(T.oilMax, b.oil + T.snuffGain); (this as any).bait = { x: nn.x, z: nn.z, t: this.t + 60 }; this.emit('snuff', { x: nn.x, z: nn.z, n: near.i }); this.relink(); }
    if (inp.bell) for (const k of ['churches', 'cathedral']) { const n = this.nodes[this.w.lm[k]]; if (n.linked && Math.hypot(n.x - b.x, n.z - b.z) < T.bellR && (this.bellT[k] ?? -1e9) + T.bellCool < this.t) { this.bellT[k] = this.t; this.clearT.push({ x: n.x, z: n.z, t: 14 }); this.emit('bell', { x: n.x, z: n.z, s: k }); for (const s of this.surges) if (s.on && Math.hypot(s.x - n.x, s.z - n.z) < T.bellR) this.recoil(s); break; } }
    let dirty = false; this.nodes.forEach((n, i) => {
      if (n.igniting > 0 && (n.igniting -= dt) <= 0) { n.lit = true; n.hp = 1; n.grace = T.grace; this.stats.lit++; this.emit('lit', { x: n.x, z: n.z, n: i }); dirty = true; }
      if (n.lit && !n.linked) { n.grace -= dt; if (n.grace <= 0) { n.lit = false; this.emit('out', { x: n.x, z: n.z, n: i }); dirty = true; } }
      if (n.lit && !this.surges.some(s => s.st === 'drain' && s.target === i)) n.hp = Math.min(1, n.hp + T.heal * dt); });
    if (dirty) this.relink(); for (const e of this.edges) if (e.lit && e.pulse < 2) e.pulse = Math.min(2, e.pulse + T.pulse * dt / e.len);
    // --- the surge
    if (this.t > T.secondAt && this.surges.length < 2) this.surges.push(this.newSurge());
    if (this.t >= this.nextAt) { const s = this.surges.find(q => !q.on); if (s) { this.launch(s); this.nextAt = this.t + (this.phase === 'hold' ? 5 : this.gap() + T.telegraph); } else this.nextAt = this.t + 3; }
    // every goal is linked: the last stand starts when the boat is back at the tower
    if (this.phase === 'play' && this.ready) { const n = this.nodes[this.w.lm.tower]; if (Math.hypot(n.x - b.x, n.z - b.z) < T.holdR) { this.phase = 'hold'; this.holdT = 0; this.emit('hold'); while (this.surges.length < 2) this.surges.push(this.newSurge()); for (const s of this.surges) if (s.on && s.st !== 'drain') this.recoil(s); this.nextAt = this.t + 8; } }
    this.ghostStep(dt); let touch = false; for (const s of this.surges) if (s.on) touch = this.surgeStep(s, dt) || touch;
    if (touch) { const had = b.oil; b.oil = Math.max(0, b.oil - T.contactDrain * (1 - .17 * this.kit.hull) * dt); if (b.oil <= 0) { b.engulf += dt; if (b.engulf > T.engulf) { this.phase = 'lost'; this.why = 'boat'; this.emit('lost'); } } if (had > 0 && b.oil <= 0) this.emit('empty'); } else b.engulf = Math.max(0, b.engulf - dt * 2);
    if (this.phase === 'hold') { this.holdT += dt; if (this.holdT >= T.hold) { this.phase = 'won'; for (const s of this.surges) s.on = false; this.emit('won'); } }
    b.oil = Math.max(0, b.oil); if ((this.fogTick += dt) > .1) { this.fogStep(this.fogTick); this.fogTick = 0; }
  }
  recoil(s: Surge) { if (s.st === 'recoil') return; s.st = 'recoil'; s.t = 0; this.stats.repels++; this.emit('recoil', { x: s.x, z: s.z }); }
  surgeStep(s: Surge, dt: number) {
    const b = this.boat; s.t += dt; const db = Math.hypot(s.x - b.x, s.z - b.z), tg = this.nodes[s.target]; s.power += ((s.st === 'recoil' ? 0 : 1) - s.power) * Math.min(1, dt * (s.st === 'gather' ? .25 : 1));
    if (s.st === 'recoil') { if (s.t > 3) { s.on = false; s.st = 'rest'; this.nextAt = Math.max(this.nextAt, this.t + (this.phase === 'hold' ? 6 : T.recoil)); } return false; }
    if (b.flare > .6 && db < T.repelRange + 2.5 * this.kit.lantern) { s.repel += dt; if (s.repel > T.repelHold) { this.recoil(s); return false; } } else s.repel = Math.max(0, s.repel - dt);
    if (s.st === 'gather' && s.t > (this.phase === 'hold' ? 20 : s.tele) - Math.min(16, this.plen(s.path) / T.surgeDark)) s.st = 'move', s.t = 0, this.emit('move', { x: s.x, z: s.z });
    if (s.st === 'move') {
      // a weak lantern in the dark draws it to the boat
      const weak = b.oil < T.lowOil && b.flare < .5 && b.cover < .5 && this.phase !== 'hold'; if (!s.hunt && weak && db < 70) { s.hunt = true; this.emit('hunt', { x: s.x, z: s.z }); this.retarget(s, this.nearest(b.x, b.z).i); } if (s.hunt && !weak) { s.hunt = false; this.retarget(s, s.target); } if (s.hunt && s.t > 1.5) { s.t = 0; this.retarget(s, this.nearest(b.x, b.z).i); }
      if (!tg.lit && !s.hunt) { const n = this.pickTarget(s); if (n >= 0) { s.target = n; this.retarget(s, n); this.emit('horn', { x: this.nodes[n].x, z: this.nodes[n].z, n }); } else { s.on = false; s.st = 'rest'; return false; } }
      const e = this.streetAt(s.x, s.z); let v = (this.edges[e]?.lit && this.phase !== 'hold' ? T.surgeLit : T.surgeDark) * dt; if (s.hunt && db < 22) { const l = db || 1; s.x += (b.x - s.x) / l * v; s.z += (b.z - s.z) / l * v; }
      else while (v > 0 && s.seg < s.path.length) { const p = s.path[s.seg], dx = p[0] - s.x, dz = p[1] - s.z, l = Math.hypot(dx, dz); if (l <= v) { s.x = p[0]; s.z = p[1]; v -= l; s.seg++; } else { s.x += dx / l * v; s.z += dz / l * v; v = 0; } }
      if (!s.hunt && Math.hypot(s.x - tg.x, s.z - tg.z) < 5) { s.st = 'drain'; s.t = 0; this.emit('drain', { x: tg.x, z: tg.z, n: s.target }); }
    } else if (s.st === 'drain') {
      const root = s.target === this.w.lm.tower; const last = root && this.phase === 'hold'; tg.hp -= dt * (this.has('monument') && !last ? .5 : 1) / (last ? T.drainHold : root ? T.drainRoot : tg.loop ? T.drainLoop : T.drain);
      if (!tg.lit || tg.hp <= 0) { if (tg.lit) { tg.lit = false; this.stats.lost++; this.stats.hits.push(s.target); this.emit('out', { x: tg.x, z: tg.z, n: s.target }); if (root) { this.phase = 'lost'; this.why = 'tower'; this.emit('lost'); return false; } this.relink(); } s.on = false; s.st = 'rest'; this.nextAt = this.phase === 'hold' ? this.t + 2 : Math.max(this.nextAt, this.t + 8); return false; }
    }
    return s.st !== 'gather' && db < T.surgeR * .72;
  }
  /** Open water between two points. Houses and banks hide you. */
  clear(ax: number, az: number, bx: number, bz: number) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 2.5); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (this.water(x, z) < -2.6 || this.wall(x, z) < 0) return false; } return true; }
  private dark(n: number) { return !this.nodes[n].linked; }
  private leg(g: Ghost) { const opt = this.adj[g.to].filter(q => this.dark(q.n) && !this.edges[q.e].lit), away = opt.filter(q => q.n !== g.from), l = away.length ? away : opt; if (!l.length || !this.dark(g.to)) { g.st = 'fade'; g.t = 0; return; } const q = l[Math.floor(this.grnd() * l.length)], e = this.edges[q.e]; g.path = e.a === g.to ? e.pts : e.pts.slice().reverse(); g.seg = 1; g.from = g.to; g.to = q.n; }
  /** Ghost boats keep to the dark canals, turn back at linked lamps, and come for a lantern they can see. They rob oil; they cannot end the night. */
  ghostStep(dt: number) {
    const b = this.boat; if (this.t < T.ghostFrom) return; while (this.ghosts.length < T.ghosts) this.ghosts.push({ x: 0, z: 0, a: 0, st: 'off', path: [], seg: 0, from: -1, to: 0, see: 0, lost: 0, t: 6 * this.ghosts.length, k: 0, v: 0, near: 99, paid: -99 });
    for (const g of this.ghosts) {
      g.t += dt; g.k += ((g.st === 'drift' || g.st === 'seek' ? 1 : 0) - g.k) * Math.min(1, dt * 1.1); const d = Math.hypot(g.x - b.x, g.z - b.z);
      if (g.st === 'off') { if (g.t < 14 || this.phase !== 'play') continue; g.t = 0; const c = this.nodes.map((n, i) => i).filter(i => this.dark(i) && Math.hypot(this.nodes[i].x - b.x, this.nodes[i].z - b.z) > 75 && !this.ghosts.some(o => o !== g && o.st !== 'off' && Math.hypot(o.x - this.nodes[i].x, o.z - this.nodes[i].z) < 90)); if (!c.length) continue; const near = c.sort((p, q) => Math.hypot(this.nodes[p].x - b.x, this.nodes[p].z - b.z) - Math.hypot(this.nodes[q].x - b.x, this.nodes[q].z - b.z)).slice(0, 7), i = near[Math.floor(this.grnd() * near.length)]; g.to = i; g.from = -1; g.x = this.nodes[i].x; g.z = this.nodes[i].z; g.see = 0; g.v = 0; g.st = 'drift'; this.leg(g); if (g.st === 'drift') g.a = Math.atan2(g.path[1][0] - g.x, g.path[1][1] - g.z); continue; }
      if (g.st === 'fade') { if (g.t > 4) { g.st = 'off'; g.t = 0; } continue; } if (this.phase !== 'play') { g.st = 'fade'; g.t = 0; continue; }
      // what it can see: a raised lantern from far off, a covered one only when it is nearly on top of you
      const bank = this.water(b.x, b.z) < 2.6 ? .72 : 1, lit = b.oil <= 0 ? .4 : 1, R = (T.seeLit + (T.seeFlare - T.seeLit) * b.flare) * lit * (1 - b.cover) + T.seeCover * bank * b.cover, seen = d < R && this.clear(g.x, g.z, b.x, b.z); g.see = Math.max(0, Math.min(1, g.see + (seen ? dt / T.seeTime * (1.6 - d / R) : -dt / 5)));
      const safe = this.nodes.some(n => n.linked && Math.hypot(n.lx - g.x, n.lz - g.z) < 24) || this.nodes.some(n => n.linked && Math.hypot(n.lx - b.x, n.lz - b.z) < 20);
      // nerve: slip past it with the lantern covered. Paid once it is behind you again; being seen, or uncovering, loses it
      if (g.st !== 'drift' || b.cover < .5 || g.see > .97) g.near = 99; else if (d < T.nerveR && this.t - g.paid > 25 && this.clear(g.x, g.z, b.x, b.z)) g.near = Math.min(g.near, d); if (g.near < 90 && d > g.near + 6 && d > 9) { const v = Math.round(4 + 14 * Math.max(0, Math.min(1, (T.nerveR - g.near) / 10))); g.paid = this.t; this.stats.nerve++; this.stats.close = Math.min(this.stats.close, g.near); b.oil = Math.min(T.oilMax, b.oil + v); this.emit('nerve', { x: g.x, z: g.z, v, n: Math.max(1, Math.round(g.near)) }); g.near = 99; }
      if (g.st === 'drift' && g.see >= 1 && !safe) { g.st = 'seek'; g.lost = 0; this.emit('ghostSee', { x: g.x, z: g.z }); }
      if (g.st === 'seek') { g.lost = seen ? 0 : g.lost + dt; if (safe || g.lost > 3.5) { g.st = 'drift'; g.see = 0; g.to = this.nearest(g.x, g.z).i; g.from = -1; g.path = [[g.x, g.z], [this.nodes[g.to].x, this.nodes[g.to].z]]; g.seg = 1; this.emit('ghostLost', { x: g.x, z: g.z }); if (safe) { g.st = 'fade'; g.t = 0; } continue; }
        if (d < 3.3) { const take = Math.round(T.ghostTake * (1 - .17 * this.kit.hull)); b.oil = Math.max(Math.min(b.oil, 4), b.oil - take); g.near = 99; g.st = 'fade'; g.t = 0; b.vx *= .3; b.vz *= .3; this.emit('ghostCatch', { x: g.x, z: g.z, v: take }); continue; } }
      const go = g.st === 'seek' ? T.ghostChase : T.ghostDrift; g.v += (go - g.v) * Math.min(1, dt * .7); let tx = b.x, tz = b.z; if (g.st === 'drift') { if (g.seg >= g.path.length) this.leg(g); if (g.st !== 'drift') continue; const p = g.path[g.seg]; tx = p[0]; tz = p[1]; if (Math.hypot(tx - g.x, tz - g.z) < 2.5) { g.seg++; continue; } }
      else if (!this.clear(g.x, g.z, b.x, b.z)) { const p = this.polyline(this.route(this.nearest(g.x, g.z).i, this.nearest(b.x, b.z).i)!), q = p.find(q => Math.hypot(q[0] - g.x, q[1] - g.z) > 4 && this.clear(g.x, g.z, q[0], q[1])) ?? p[p.length - 1]; tx = q[0]; tz = q[1]; }
      let da = Math.atan2(tx - g.x, tz - g.z) - g.a; da = Math.atan2(Math.sin(da), Math.cos(da)); g.a += da * Math.min(1, dt * (g.st === 'seek' ? 1.8 : .9)); const l = Math.hypot(tx - g.x, tz - g.z) || 1, s = g.v * dt * Math.max(.25, Math.cos(da)); g.x += (tx - g.x) / l * s; g.z += (tz - g.z) / l * s;
      for (let k = 0; k < 2; k++) { const w = this.open(g.x, g.z) - 1.1; if (w < 0) { let gx = this.open(g.x + 1, g.z) - this.open(g.x - 1, g.z), gz = this.open(g.x, g.z + 1) - this.open(g.x, g.z - 1); const m = Math.hypot(gx, gz) || 1; g.x -= gx / m * w; g.z -= gz / m * w; } }
    }
  }
  retarget(s: Surge, n: number) { s.path = this.polyline(this.route(this.nearest(s.x, s.z).i, n)!); s.seg = 0; const p = s.path; if (p.length > 1) { const d0 = Math.hypot(p[1][0] - s.x, p[1][1] - s.z), d1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); if (d0 < d1) s.seg = 1; } }
  plen(p: number[][]) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
  /** Which side of the bow has more water: 1 left, -1 right. */
  private freer() { const b = this.boat, q = (s: number) => { let m = 0; for (const [d, r] of [[.9, 4], [.9, 8], [1.6, 5], [1.6, 9]]) m += Math.min(5, this.open(b.x + Math.sin(b.a + s * d) * r, b.z + Math.cos(b.a + s * d) * r)); return m; }; return q(1) >= q(-1) ? 1 : -1; }
  /** The hull meets something. o = where along the hull, n = the way out, deep = how far in. The boat is pushed out, loses what it ran in with, and the rest turns it about its middle, as a real hull does. */
  private touch(o: number, nx: number, nz: number, deep: number, what: string) {
    const b = this.boat, fx = Math.sin(b.a), fz = Math.cos(b.a); b.x += nx * deep; b.z += nz * deep; const px = b.vx + b.turn * o * fz, pz = b.vz - b.turn * o * fx, vn = px * nx + pz * nz, arm = o * (nx * fz - nz * fx), slide = Math.abs(px * nz - pz * nx);
    if (vn < 0) { if (vn < -1.6) this.emit('bump', { v: -vn, s: what }); const j = -1.12 * vn / (1 + arm * arm / T.inertia); b.vx += nx * j; b.vz += nz * j; b.turn += j * arm / T.inertia; }
    if (slide > .7 && this.t > b.rub) { b.rub = this.t + .5; this.emit('scrape', { v: slide, s: what, x: b.x + fx * o, z: b.z + fz * o }); }
    // the bow has run into it: remember the way out, so the next stroke shoves off instead of pushing into it again
    if (o > 1 && nx * fx + nz * fz < -.55) { if (this.t > b.nose + 5) { const c = nx * fz - nz * fx; b.off = Math.abs(c) > .35 ? Math.sign(c) : this.freer(); } b.nose = this.t; b.stop = true; b.nx = nx; b.nz = nz; }
  }
  /** Water on the hull. st: how hard the boatman levers the stern round, -1 to 1; grip: more when he digs the pole in to brake. The boat has weight: it takes a moment to start turning, slides outwards, and turns on a little when he stops. */
  drift(dt: number, st = 0, grip = 1) {
    const b = this.boat; let fx = Math.sin(b.a), fz = Math.cos(b.a), f = b.vx * fx + b.vz * fz, s = b.vx * fz - b.vz * fx; const hold = T.yawDrag + .12 * Math.abs(f), lever = st * T.turn * grip * (.55 + .45 * Math.min(1, Math.abs(f) / 4.5)) * hold; b.turn += lever * dt; b.turn *= Math.exp(-hold * dt); b.a += b.turn * dt;
    // he levers from the stern, so the stern swings out and the bow points in. Forwards the hull slips through the water, sideways it does not, and part of that push carries it round the bend
    const k = T.sideDrag + .5 * Math.abs(s), lost = Math.abs(s) * (1 - Math.exp(-k * dt)); s = (s - lever * .3 * dt) * Math.exp(-k * dt); f *= Math.exp(-(T.cruiseDrag + T.speedDrag * Math.abs(f)) * dt); if (f > 1) f += lost * Math.min(.6, Math.abs(s) / f) * T.carve; f = Math.min(f, T.maxSpeed);
    fx = Math.sin(b.a - b.turn * dt); fz = Math.cos(b.a - b.turn * dt); b.vx = fx * f + fz * s; b.vz = fz * f - fx * s; b.x += b.vx * dt; b.z += b.vz * dt; fx = Math.sin(b.a); fz = Math.cos(b.a);
    // lamp posts stand on a round stone. The hull is a long thin shape, so it can pass close by and swing round one
    for (const n of this.nodes) { const X = n.lx - b.x, Z = n.lz - b.z; if (X * X + Z * Z > 20) continue; const o = Math.max(-3.1, Math.min(3.1, X * fx + Z * fz)), dx = -X + fx * o, dz = -Z + fz * o, d = Math.hypot(dx, dz), R = .55 + .68 * Math.sqrt(Math.max(0, 1 - (o / 3.5) ** 4)); if (d < R) this.touch(o, d > .01 ? dx / d : fz, d > .01 ? dz / d : -fx, R - d, 'post'); }
    if (this.catcher.node >= 0 && Math.hypot(this.catcher.x - b.x, this.catcher.z - b.z) < 9) { const c = this.catcher; for (const o of [2.6, 0, -2.6]) for (const p of [2.2, 0, -2.2]) { const dx = b.x + fx * o - c.x - Math.sin(c.a) * p, dz = b.z + fz * o - c.z - Math.cos(c.a) * p, d = Math.hypot(dx, dz), R = 1.75; if (d < R && d > .01) this.touch(o, dx / d, dz / d, R - d, 'boat'); } }
    // banks and walls come last, so that nothing else can leave the boat on land or in a house
    for (const [o, R] of [[2.9, .6], [-2.9, .6], [1.7, 1.1], [-1.7, 1.1], [0, 1.1]]) { const x = b.x + fx * o, z = b.z + fz * o, d = this.water(x, z) - R; if (d < 0) { const gx = this.water(x + 1, z) - this.water(x - 1, z), gz = this.water(x, z + 1) - this.water(x, z - 1), l = Math.hypot(gx, gz) || 1; this.touch(o, gx / l, gz / l, -d, 'bank'); } }
    // walls: five points along the whole hull, so neither the bow nor the stern can go into a house
    for (const [o, R] of [[3.05, .6], [-3.05, .6], [1.6, .95], [-1.6, .95], [0, 1]]) { const x = b.x + fx * o, z = b.z + fz * o, d = this.wall(x, z) - R; if (d < 0) { const gx = this.wall(x + .6, z) - this.wall(x - .6, z), gz = this.wall(x, z + .6) - this.wall(x, z - .6), l = Math.hypot(gx, gz) || 1; this.touch(o, gx / l, gz / l, -d, 'wall'); } }
    b.speed = Math.hypot(b.vx, b.vz);
  }
  fogStep(dt: number) {
    const n = this.fogN, c = 6.5, ox = this.w.cx - n * c / 2, oz = this.w.cz - n * c / 2, k = 1 - Math.exp(-dt * .55); for (const q of this.clearT) q.t -= dt; this.clearT = this.clearT.filter(q => q.t > 0);
    const tgt = new Float32Array(n * n).fill(1); const dab = (x: number, z: number, r: number, v: number) => { const i0 = Math.max(0, Math.floor((x - r - ox) / c)), i1 = Math.min(n - 1, Math.ceil((x + r - ox) / c)), j0 = Math.max(0, Math.floor((z - r - oz) / c)), j1 = Math.min(n - 1, Math.ceil((z + r - oz) / c)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(ox + (i + .5) * c - x, oz + (j + .5) * c - z) / r; if (d < 1) { const q = v + (1 - v) * d * d; tgt[j * n + i] = Math.min(tgt[j * n + i], q); } } };
    for (const q of this.nodes) if (q.lit) dab(q.x, q.z, q.linked ? 44 : 26, q.linked ? .16 : .4); for (const e of this.edges) if (e.lit) for (const p of e.pts) dab(p[0], p[1], 26, .28); dab(this.boat.x, this.boat.z, 16 + 26 * this.boat.flare, .5 - .4 * this.boat.flare); for (const q of this.clearT) dab(q.x, q.z, T.bellR, .02);
    for (let i = 0; i < n * n; i++) this.fog[i] += (tgt[i] - this.fog[i]) * k;
  }
}
