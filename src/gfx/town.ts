import * as THREE from 'three';
import { Build, V2, M, obb, inset, area, orient } from './build';
import { L } from './assets';
import { U, townMaterial, groundMaterial, NL } from './mat';
import { Herd } from './herd';
import { Flora, FloraData } from './flora';
import { landmarks } from './landmarks';
import { house, creep, Creeper } from './houses';
import { Glow } from './castle';
import { Lamps } from './lamps';
import { Sculpt, statue } from './sculpt';
import type { Sim } from '../sim';
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const vn = (x: number, z: number) => { const h = (i: number, j: number) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }; const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
/** Ground height from the canal distance: street bed, sloping bank, then uneven ground just above the water. */
export const ground = (d: number, x = 0, z = 0) => { const n = vn(x * .16, z * .16) * .6 + vn(x * .5, z * .5) * .28 + vn(x * 1.7, z * 1.7) * .12; const bed = -1.75 + (n - .5) * .22, top = .16 + n * .55 + Math.min(.35, Math.max(0, -d - 2) * .04) * n * 2; const t = Math.max(0, Math.min(1, (2.4 - d + (n - .5) * 1.3) / 3.4)), s = t * t * (3 - 2 * t); return bed + (top - bed) * s; };
export class Town {
  group = new THREE.Group(); noReflect: THREE.Object3D[] = []; posts!: Lamps; on!: Float32Array; lights: Glow[] = []; glow: THREE.Object3D[] = []; edgeTex!: THREE.DataTexture; barrels: THREE.Mesh[] = []; mat = townMaterial(); fineMat = townMaterial({ far: [58, 82] }); fine: THREE.Mesh[] = []; counts: Record<string, number> = {}; herds: Herd[] = [];
  constructor(public sim: Sim, flora: FloraData, sculpts: Record<string, Sculpt>) {
    const w = sim.w, R = rng(7), B = new Build(), g = this.group;
    this.terrain();
    // --- ordinary houses
    const tints: [number, number, number][] = [[1.1, 1, .82], [1.18, .98, .66], [1, .84, .68], [.86, .95, .84], [.98, .98, .95], [1.12, .88, .74], [.84, .9, .98], [1.2, 1.1, .86]];
    for (const b of w.buildings) house(B, b, tints[b.s % tints.length], (x, z) => sim.water(x, z));
    const vines: Creeper[] = [], wet = (x: number, z: number) => sim.water(x, z); for (const b of w.buildings) creep(vines, b.g, b.s, (b.s % 7) / 7 * .75 + .12, .13, wet, ground); creep(vines, w.sites.castle, 3, .8, .24, wet, ground, 1.35); creep(vines, w.sites.synagogue, 8, .42, .16, wet, ground, 1.1); for (const k of ['church1', 'church2', 'cathedral']) creep(vines, w.sites[k], 12, .5, .1, wet, ground, 1.15);
    const lm = landmarks(B, w); this.lights = lm.lights;
    for (const q of lm.spots) { const m = new THREE.Mesh(q.name === 'florian' ? statue(sculpts.florian, L.stone, 8, [.115, .078, .050], 1.7, q.s) : statue(sculpts.soldier, L.stone, 7, [1.42, 1.32, 1.12], .35, q.s), this.mat); m.position.set(q.x, q.y, q.z); m.rotation.y = q.r; m.castShadow = m.receiveShadow = true; g.add(m); }
    for (const m of B.meshes(this.mat)) g.add(m); for (const m of B.meshes(this.fineMat, false, B.fch)) { m.layers.set(1); this.fine.push(m); g.add(m); }
    this.lamps(); this.floaters(); const f = new Flora(g, sim, this.mat, flora, ground, vn); f.creepers(vines); this.herds.push(...f.herds); Object.assign(this.counts, f.counts); this.litter();
  }
  terrain() {
    const s = this.sim, w = s.w, st = 1.4, C = 88, half = 416, g = this.group, soil = groundMaterial(); const n = Math.ceil(half * 2 / st / C);
    for (let cj = 0; cj < n; cj++) for (let ci = 0; ci < n; ci++) {
      const x0 = w.cx - half + ci * C * st, z0 = w.cz - half + cj * C * st, N = C + 1, p = new Float32Array(N * N * 3), nn = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), am = new Float32Array(N * N * 4), ac = new Float32Array(N * N * 4), aw = new Float32Array(N * N * 2), H = (x: number, z: number) => ground(s.water(x, z), x, z);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = x0 + i * st, z = z0 + j * st, h = H(x, z), e = .7, nx = H(x - e, z) - H(x + e, z), nz = H(x, z - e) - H(x, z + e), l = Math.hypot(nx, 2 * e, nz); p.set([x, h, z], k * 3); nn.set([nx / l, 2 * e / l, nz / l], k * 3); uv.set([x, z], k * 2); const park = x > -200 && x < 130 && z > -160 && z < 190; am.set([L.path, park ? L.grass : L.lawn, 2, 0], k * 4); ac.set([1, 1, 1, .8], k * 4); aw.set([s.water(x, z), 0], k * 2); }
      const ix: number[] = [], Q = 8; for (let J = 0; J < C; J += Q) for (let I = 0; I < C; I += Q) { let near = -99; for (let j = 0; j <= Q; j += 2) for (let i = 0; i <= Q; i += 2) near = Math.max(near, aw[((J + j) * N + I + i) * 2]); if (near > -4.5) { for (let j = J; j < J + Q; j++) for (let i = I; i < I + Q; i++) { const a = j * N + i; ix.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } } else { const c = (J + Q / 2) * N + I + Q / 2, rim: number[] = []; for (let i = 0; i < Q; i++) rim.push(J * N + I + i); for (let j = 0; j < Q; j++) rim.push((J + j) * N + I + Q); for (let i = Q; i > 0; i--) rim.push((J + Q) * N + I + i); for (let j = Q; j > 0; j--) rim.push((J + j) * N + I); for (let k = 0; k < rim.length; k++) ix.push(c, rim[(k + 1) % rim.length], rim[k]); } }
      const b = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', p, 3], ['normal', nn, 3], ['uv', uv, 2], ['aUv', uv, 2], ['aM', am, 4], ['aC', ac, 4], ['aW', aw, 2]] as any) b.setAttribute(k, new THREE.BufferAttribute(v, m)); b.setIndex(ix); b.computeBoundingSphere(); const m = new THREE.Mesh(b, soil); m.renderOrder = 2; m.matrixAutoUpdate = false; g.add(m); // drawn after everything that hides it
    }
  }
  lamps() {
    this.posts = new Lamps(this.group, this.sim, this.mat); this.on = new Float32Array(this.sim.nodes.length * 2); this.counts.lamps = this.sim.nodes.length; this.counts.lights = this.posts.heads;
  }
  /** Small floating lights along every street. They catch fire one after another when a link closes. */
  floaters() {
    const s = this.sim, pos: number[] = []; s.edges.forEach((e, i) => { let acc = 4, side = 1; for (let k = 1; k < e.pts.length; k++) { const a = e.pts[k - 1], b = e.pts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; let base = 0; for (let j = 1; j < k; j++) base += Math.hypot(e.pts[j][0] - e.pts[j - 1][0], e.pts[j][1] - e.pts[j - 1][1]); while (acc < l) { const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, cx = a[0] + (b[0] - a[0]) * acc / l, cz = a[1] + (b[1] - a[1]) * acc / l; let o = 1.5; while (o < 9 && s.water(cx + nx * side * (o + .5), cz + nz * side * (o + .5)) > 1.5) o += .5; pos.push(cx + nx * side * o, cz + nz * side * o, i, (base + acc) / e.len); side = -side; acc += 7; } acc -= l; } });
    const n = pos.length / 4, E = s.edges.length; this.edgeTex = new THREE.DataTexture(new Float32Array(E * 4), E, 1, THREE.RGBAFormat, THREE.FloatType); this.edgeTex.needsUpdate = true; const g = new THREE.LatheGeometry([[0, -.03], [.17, -.03], [.185, .0], [.17, .022], [.105, .026], [.115, .06], [.120, .13], [.108, .20], [.082, .232], [.086, .240], [.070, .238], [.066, .20], [0, .16]].map(q => new THREE.Vector2(q[0], q[1])), 12) as THREE.BufferGeometry; const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes = g.attributes; ig.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(pos), 4)); ig.instanceCount = n;
    const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uDawn: U.uDawn, uWater: U.uWater, uMoonDir: U.uMoonDir, uMoonCol: U.uMoonCol, uAmb: U.uAmb, uL: U.uL, uLC: U.uLC, uE: { value: this.edgeTex }, uEn: { value: E } }, vertexShader: 'attribute vec4 aF; uniform sampler2D uE; uniform float uTime,uWater,uEn; varying float vOn,vF,vY,vA; varying vec3 vN,vP; void main(){ vN=normal; vA=atan(position.x,position.z); vec4 e=texture2D(uE,vec2((aF.z+.5)/uEn,.5)); float f=e.z>.5?1.-aF.w:aF.w; vOn=e.x>.5?smoothstep(f-.01,f+.01,e.y):0.; vF=vOn*exp(-abs(e.y-f)*9.)*step(e.y,1.6); vY=position.y; vec3 p=position*(1.+vF*.8); float b=sin(uTime*.9+aF.x)*.03; vP=vec3(p.x+aF.x+sin(uTime*.3+aF.y)*.25,p.y+uWater+b,p.z+aF.y+cos(uTime*.27+aF.x)*.25); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: 'uniform float uTime,uDawn; varying float vOn,vF,vY,vA; varying vec3 vN,vP; uniform vec3 uMoonDir,uMoonCol,uAmb; uniform vec4 uL[' + NL + ']; uniform vec3 uLC[' + NL + ']; void main(){ vec3 E=uAmb+uMoonCol*max(0.,dot(vN,uMoonDir)); for(int i=0;i<' + NL + ';i++){ vec3 d=uL[i].xyz-vP; float r2=dot(d,d); if(r2<uL[i].w*uL[i].w) E+=uLC[i]*clamp(dot(vN,d*inversesqrt(r2))*.7+.3,0.,1.)/(r2+1.); } float paper=step(.027,vY)*step(vY,.236), rib=.78+.22*smoothstep(.0,.35,abs(fract(vA*1.909)-.5)); vec3 c=mix(vec3(.10,.065,.04),vec3(.46,.40,.31)*rib,paper)*E; vec3 on=mix(vec3(1.,.55,.18),vec3(1.,.26,.05),smoothstep(.05,.24,vY))*(1.15+vF*8.)*(1.-.45*smoothstep(.15,.24,vY))*rib; gl_FragColor=vec4(c+on*paper*(1.-uDawn*.8)*vOn,1.); }' });
    const mesh = new THREE.Mesh(ig, m); mesh.frustumCulled = false; this.group.add(mesh); this.counts.floaters = n;
  }
  /** Stones and grass that break up the edge between ground and water. */
  litter() {
    const s = this.sim, w = s.w, R = rng(5), B = new Build(1e6); const g0 = new THREE.IcosahedronGeometry(1, 1), P = g0.getAttribute('position'); const pr: number[][] = []; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), k = .72 + vn(v.x * 2.3 + 5, v.y * 2.3 + v.z * 3.1) * .55; pr.push([v.x * k, v.y * k * .62, v.z * k * .85]); } for (let i = 0; i < pr.length; i += 3) { const [a, b, c] = [pr[i], pr[i + 1], pr[i + 2]], n = (q: number[]) => { const l = Math.hypot(...q); return q.map(v => v / l); }; B.tri([a, b, c], [n(a), n(b), n(c)], [[a[0] + a[1], a[2]], [b[0] + b[1], b[2]], [c[0] + c[1], c[2]]], [[0, 0], [0, 0], [0, 0]], { a: L.moss, b: L.moss, tint: [.75, .75, .72] }, [.8, .8, .8]); }
    const st: any[] = []; for (let k = 0; k < 60000 && st.length < 2200; k++) { const x = w.cx + (R() - .5) * 760, z = w.cz + (R() - .5) * 760, d = s.water(x, z); if (d > .7 || d < -1.8 || R() > .5) continue; st.push({ x, y: ground(d, x, z) - .06, z, r: R() * 6.3, s: .08 + R() ** 3 * .6 }); }
    this.herds.push(new Herd(this.group, st, [[B.meshes(this.mat)[0].geometry, this.mat]], [], 1e3, 90, false)); this.counts.stones = st.length;
    const bb = new Build(1e6), wd: M = { a: L.wood, tint: [.8, .6, .42] }, iron: M = { a: L.slate, tint: [.25, .25, .27] }; bb.lathe(0, 0, [[0, -.45], [.3, -.45], [.38, -.2], [.41, 0], [.38, .2], [.3, .45], [0, .45]], 14, wd); for (const y of [-.28, .28]) bb.lathe(0, 0, [[.37, y - .04], [.395, y], [.37, y + .04]], 14, iron); const geo = bb.meshes(this.mat)[0].geometry; for (const b of s.barrels) { const m = new THREE.Mesh(geo, this.mat); m.position.set(b.x, 0, b.z); m.rotation.set(1.3, b.x, 0); m.castShadow = true; this.barrels.push(m); this.group.add(m); }
  }
  last = [1e9, 0, 0, 0];
  /** Refill the plant batches when the view has moved enough. */
  lod(p: THREE.Vector3, d: THREE.Vector3, aspect: number, fov: number, bx: number, bz: number) { const l = Math.hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l, L = this.last; if (Math.hypot(p.x - L[0], p.z - L[1]) < 1.2 && fx * L[2] + fz * L[3] > .9994) return; this.last = [p.x, p.z, fx, fz]; const h = Math.atan(Math.tan(fov * Math.PI / 360) * aspect) + .12; for (const q of this.herds) q.fill(p, fx, fz, Math.cos(h), bx, bz); for (const m of this.fine) { const b = m.geometry.boundingSphere!; m.visible = Math.hypot(b.center.x - p.x, b.center.z - p.z) < 84 + b.radius; } }
  /** Copy the state of the game onto the scene. */
  sync(time: number) {
    const s = this.sim, a = this.on; s.nodes.forEach((n, i) => { let on = n.lit ? 1 : n.igniting > 0 ? .3 + Math.sin(time * 60) * .2 : 0; if (n.lit && !n.linked) on *= .45 + .55 * Math.abs(Math.sin(time * (9 + 10 * (1 - n.grace / 32)) + i)) * Math.min(1, n.grace / 8 + .3); if (n.lit) on *= .25 + .75 * n.hp; a[i * 2] = on; a[i * 2 + 1] = n.loop ? 1 : 0; }); this.posts.set(a);
    const e = this.edgeTex.image.data as unknown as Float32Array; s.edges.forEach((x, i) => { e[i * 4] = x.lit ? 1 : 0; e[i * 4 + 1] = x.pulse; e[i * 4 + 2] = x.from; }); this.edgeTex.needsUpdate = true;
    s.barrels.forEach((b, i) => { const m = this.barrels[i]; m.visible = !b.got; m.position.y = U.uWater.value + .02 + Math.sin(time * 1.3 + i) * .05; m.rotation.z = Math.sin(time * .7 + i) * .2; });
  }
}
void NL;
