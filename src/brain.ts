// A simple player used by tools/play.mjs and by ?bot in the browser.
import { REFILL, type Sim, type Input } from './sim.ts';
export class Brain {
  path: number[][] = []; fuel = false; hid = false; goal = -1; wait = 0; plan: number[]; skill: number; constructor(s: Sim, skill = 1) { this.skill = skill; const L = s.w.lm; this.plan = [L.cathedral, L.churches, L.synagogue].sort(() => s.rnd() - .5); }
  drive(s: Sim, i: Input, dt = 1 / 60) {
    const b = s.boat, L = s.w.lm, k = this.skill, dist = (n: number) => Math.hypot(s.nodes[n].x - b.x, s.nodes[n].z - b.z);
    if ((this.wait -= dt) <= 0) {
      this.wait = .5; const threat = s.surges.find(q => q.on && q.st !== 'recoil');
      if (b.oil < 26) this.fuel = true; if (b.oil > 88) this.fuel = false; if (this.fuel) this.goal = REFILL.filter(k => s.gives(k)).map(k => L[k]).sort((a, c) => dist(a) - dist(c))[0] ?? L.tower; else if (k > .2 && threat && b.oil > 35 && dist(threat.target) < (s.phase === 'hold' ? 999 : k > .5 ? 170 : 110)) this.goal = threat.target;
      else { const need = [...(k > .5 ? [L.tree] : []), ...this.plan].find(n => !s.nodes[n].linked && !(s.nodes[n].lm && s.done(s.nodes[n].lm!))); if (need != null) { const r = s.route(L.tower, need, (e: any) => e.len * (s.nodes[e.a].linked && s.nodes[e.b].linked ? .05 : 1))!; this.goal = r.find(n => !s.nodes[n].lit) ?? need; } else this.goal = L.tower; }
      const cut = (p: number[][]) => { const o: number[][] = []; for (let q = 1; q < p.length; q++) { const a = p[q - 1], c = p[q], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; for (let u = 0; u < l; u += 2) o.push([a[0] + (c[0] - a[0]) * u / l, a[1] + (c[1] - a[1]) * u / l]); } o.push(p[p.length - 1]); return o; }, e = s.edges[s.streetAt(b.x, b.z)], dn = cut(e.pts); let bi = 0, bm = 1e9; dn.forEach((q, n) => { const d = Math.hypot(q[0] - b.x, q[1] - b.z); if (d < bm) { bm = d; bi = n; } });
      const pl = (n: number) => { const r = s.route(n, this.goal)!; let c = 0; for (let q = 1; q < r.length; q++) c += Math.min(...s.adj[r[q - 1]].filter(a => a.n === r[q]).map(a => s.edges[a.e].len)); return { c, r }; }, A = pl(e.a), C = pl(e.b), via = A.c + bi * 2 < C.c + (dn.length - bi) * 2; this.path = (via ? dn.slice(0, bi + 1).reverse() : dn.slice(bi)).concat(cut(s.polyline((via ? A : C).r)));
    }
    let k0 = 0, m0 = 1e9; this.path.forEach((q, n) => { const d = Math.hypot(q[0] - b.x, q[1] - b.z); if (d < m0) { m0 = d; k0 = n; } }); const aim = this.path[Math.min(this.path.length - 1, k0 + 5)]; let d = Math.atan2(aim[0] - b.x, aim[1] - b.z) - b.a; d = Math.atan2(Math.sin(d), Math.cos(d)) - b.turn * .33; /* the boat turns on for a moment after he stops levering */ if (d > .08) i.left = 1; else if (d < -.08) i.right = 1;
    if (Math.abs(d) < (b.speed > 5 ? .7 : 1.1) && dist(this.goal) > 5) { if (k > .5) { if (s.t - b.lastPush > 1) i.push = true; } else i.fwd = true; }
    const n = s.nearest(b.x, b.z); if (!s.nodes[n.i].lit && n.d < 12 && b.oil > s.lightCost() + 2) i.light = true; for (const q of s.surges) if (q.on && q.st !== 'gather' && q.st !== 'recoil' && Math.hypot(q.x - b.x, q.z - b.z) < 18 && k > .2) i.flare = true; if (k > .5 && s.surges.some(q => q.on && q.st === 'drain')) i.bell = true;
    // hide from the ghost boats: cover the lantern, and wait in the dark while one passes
    if (k > .2 && !i.flare) { const g = s.ghosts.filter(q => q.k > .3 && (q.st === 'drift' || q.st === 'seek')).map(q => Math.hypot(q.x - b.x, q.z - b.z)).sort((a, c) => a - c)[0] ?? 99; if (g < (this.hid ? 46 : 38)) { i.cover = this.hid = true; } else this.hid = false; }
  }
}
