// The ghost boats: rotten hulls with a cold light at the bow and something made of smoke standing in them.
import * as THREE from 'three';
import { Build, M } from './build';
import { hull } from './boat';
import { L } from './assets';
import type { Smoke } from './smoke';
import type { Pipeline } from './pipeline';
import type { Sim } from '../sim';
/** Which smoke figure stands in which boat. 3 to 5 belong to the frights in omens.ts. */
const FIG = [0, 1, 2, 6, 7];
export class GhostBoats {
  g: { o: THREE.Group; lamp: THREE.MeshBasicMaterial; rip: number }[] = [];
  constructor(scene: THREE.Object3D, mat: THREE.Material) {
    const B = new Build(1e6), rot: M = { a: L.wood, tint: [.26, .27, .25] }, inn: M = { a: L.wood, tint: [.20, .20, .19] }, iron: M = { a: L.stone, kind: 8, tint: [.05, .055, .06] }; hull(B, rot, inn); for (const [x, z, a, h] of [[.5, -1.9, .3, .9], [-.52, -1.2, -.25, .7], [.55, .2, .2, .55], [-.5, 1.1, -.4, .8]]) B.tube([[x, .1, z], [x + a * .4, h * .6, z + .1], [x + a * .25, h, z - .05]], .03, rot, 5); B.tube([[0, .4, 2.7], [0, 1.5, 2.75], [0, 1.95, 2.95], [0, 1.85, 3.15], [0, 1.62, 3.2]], .022, iron, 6); B.tube([[-.45, .35, -2.3], [-.1, .28, -.3], [.4, .33, 1.9]], .035, rot, 5); const geos = B.meshes(mat); const orb = new THREE.SphereGeometry(.12, 12, 9);
    for (let i = 0; i < 5; i++) { const o = new THREE.Group(), lamp = new THREE.MeshBasicMaterial(); for (const m of geos) { const c = new THREE.Mesh(m.geometry, mat); c.castShadow = c.receiveShadow = true; o.add(c); } const q = new THREE.Mesh(orb, lamp); q.position.set(0, 1.55, 3.2); o.add(q); o.visible = false; scene.add(o); this.g.push({ o, lamp, rip: 0 }); }
  }
  update(sim: Sim, dt: number, t: number, wl: number, smoke: Smoke, pipe: Pipeline) {
    this.g.forEach((q, i) => { const g = sim.ghosts[i], k = g ? g.k : 0; q.o.visible = k > .03; const F = FIG[i]; if (!g || k <= .03) { smoke.F[F].w = 0; return; }
      const y = wl + .02 - (1 - k) * 1.9 + Math.sin(t * .9 + i * 2) * .035; q.o.position.set(g.x, y, g.z); q.o.rotation.set(Math.sin(t * .7 + i) * .025, g.a, .09 + Math.sin(t * .6 + i * 3) * .05, 'YXZ'); const hot = g.st === 'seek' ? 1 : g.see * .6, fl = (.75 + .25 * Math.sin(t * 9 + i) * Math.sin(t * 3.7)) * k; q.lamp.color.setRGB((2.0 + 5.2 * hot) * fl, (3.2 - 2.7 * hot) * fl, (2.9 - 2.75 * hot) * fl);
      smoke.put(F, g.x - Math.sin(g.a) * .8, y + .05, g.z - Math.cos(g.a) * .8, k * 1.1, g.a, 2.35, g.st === 'seek' ? .30 : .05); const d = Math.hypot(g.x - sim.boat.x, g.z - sim.boat.z); if (d < 24 && (q.rip -= dt) < 0) { q.rip = .28; pipe.ripple(g.x + Math.sin(g.a) * 3, g.z + Math.cos(g.a) * 3, .03 + g.v * .008, .3); } });
  }
}
