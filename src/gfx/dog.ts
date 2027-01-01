// The dog: waits on a floating door in a dark street, then sits in the front of the boat and hears what you cannot see. He changes no rule.
import * as THREE from 'three';
import { U, NL, shaded } from './mat';
import { aboard } from './near';
import { Build, M } from './build';
import { L } from './assets';
import type { Sculpt } from './sculpt';
import type { Sim } from '../sim';
import type { Boat } from './boat';
const COAT = [[.034, .030, .029], [.36, .32, .27], [.006, .006, .007], [.135, .078, .040], [.013, .0075, .004]], SHELLS = 9, SIZE = .92; // black, white, nose, tan, eyes
/** On the little deck at the bow, beside the lantern's crook: anywhere else the boatman hides him from you. */
const SEAT = new THREE.Vector3(.215, .492, 2.62), TILT = -.24, NECK = new THREE.Vector3(0, .548, .098);
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Fur: the body itself, and close to the eye a few thin copies around it with most of their points left out. Every hair tip catches the same lamps, lantern and moon as the boatman's coat. */
function fur(len: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, vertexColors: true });
  m.onBeforeCompile = s => { shaded(s); for (const k of ['uDamp', 'uL', 'uLC', 'uMoonDir', 'uMoonCol', 'uAmb']) s.uniforms[k] = U[k]; s.uniforms.uLen = len;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; uniform float uLen; varying float vO,vH; varying vec3 vQ;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvH=float(gl_InstanceID)/${SHELLS - 1}.; vO=aO; vQ=position; transformed+=(normal*.75+vec3(0.,-.45,-.35))*vH*uLen*step(.02,color.g);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vO,vH; varying vec3 vQ; uniform float uDamp; uniform vec3 uMoonDir,uMoonCol,uAmb; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}];
float hq(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat hr=hq(floor(vQ*vec3(260.,120.,260.)+400.)); if(vH>.01&&hr<.30+.68*vH) discard; diffuseColor.rgb*=(.62+.38*vO)*(.72+.42*hr+.25*vH)*(1.-.42*uDamp);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.45,.6*uDamp); if(vColor.g<.02) roughnessFactor=.10;')
      .replace('#include <emissivemap_fragment>', `{ vec3 e=(vec4(vViewPosition,0.)*viewMatrix).xyz, p=cameraPosition-e, N=normalize((vec4(normal,0.)*viewMatrix).xyz); float k=pow(1.-clamp(dot(N,e)/max(length(e),.01),0.,1.),2.2)*.95; vec3 S=uMoonCol*pow(clamp(dot(N,uMoonDir)*.5+.5,0.,1.),2.)*.35+uAmb*.35; for(int i=0;i<${NL};i++){ vec3 d=uL[i].xyz-p; float r2=dot(d,d); if(r2>uL[i].w*uL[i].w) continue; S+=uLC[i]/(r2+1.)*(.5+.5*dot(N,d*inversesqrt(r2+.01))); } totalEmissiveRadiance+=S*k*(diffuseColor.rgb*2.+.010)*(1.-.5*uDamp)*vO; }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=vO; reflectedLight.directDiffuse*=.45+.55*vO; reflectedLight.indirectSpecular*=vO;'); };
  m.customProgramCacheKey = () => 'dog'; return m;
}
function piece(s: Sculpt, m: THREE.Material) { const g = new THREE.BufferGeometry(), C = new Float32Array(s.n * 3), O = new Float32Array(s.n); for (let i = 0; i < s.n; i++) { C.set(COAT[s.C[i * 3 + 2]] ?? COAT[0], i * 3); O[i] = s.C[i * 3] / 255; } g.setAttribute('position', new THREE.BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aO', new THREE.BufferAttribute(O, 1)); g.setIndex(Array.from(s.I));
  const o = new THREE.InstancedMesh(g, m, SHELLS), I = new THREE.Matrix4(); for (let i = 0; i < SHELLS; i++) o.setMatrixAt(i, I); o.count = 1; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; }
export class Dog {
  group = new THREE.Group(); raft = new THREE.Group(); body: THREE.InstancedMesh; head: THREE.InstancedMesh; say: (k: string, x: number, z: number) => void = () => { }; len = { value: 0 }; private inMaps = false; mode: 'raft' | 'hop' | 'boat' = 'raft'; hop = 0; yaw = 0; nod = 0; goal = [0, 0]; next = 0; whine = 0; growl = 0; /** what he has heard: metres away, and since when */ alert = 0; from = new THREE.Vector3(); turn = 0; log: string[] = [];
  constructor(private scene: THREE.Object3D, body: Sculpt, head: Sculpt, town: THREE.Material, private boat: Boat) {
    const m = fur(this.len); this.body = piece(body, m); this.head = piece(head, m); this.head.position.copy(NECK); this.group.add(this.body, this.head); this.group.scale.setScalar(SIZE); scene.add(this.group, this.raft);
    // a house door, afloat, with its lock and hinges
    const B = new Build(1e6), wd: M = { a: L.wood, tint: [.50, .52, .46] }, dk: M = { a: L.wood, tint: [.36, .37, .33] }, iron: M = { a: L.stone, b: 3, kind: 4, tint: [.20, .17, .15] }; for (let i = 0; i < 5; i++) B.box((i - 2) * .185, -.05 + (i % 2) * .004, 0, .178, .055, 2.02, 0, wd); for (const z of [-.72, .05, .74]) B.box(0, .005, z, .92, .035, .13, 0, dk); for (const z of [-.72, .74]) B.box(-.28, .040, z, .36, .010, .05, 0, iron); B.box(.36, .010, .16, .09, .022, .17, 0, iron); B.tube([[.36, .032, .20], [.36, .075, .20], [.30, .078, .20]], .010, iron, 6); for (const q of B.meshes(town)) this.raft.add(q);
  }
  reset() { this.mode = 'raft'; this.hop = this.whine = this.growl = this.alert = this.yaw = this.nod = this.next = 0; this.log.length = 0; this.scene.add(this.group); }
  /** Nearest thing in the dark that is not in front of your eyes. Same rule as the horses in the stable, but he knows from where. */
  hear(sim: Sim, look: number) { const b = sim.boat; let best = 1e9, seen = true; const try_ = (x: number, z: number, reach: number) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d > reach || d >= best) return; best = d; this.from.set(x, 0, z); seen = Math.abs(wrap(Math.atan2(dx, dz) - look)) < .55 && d < 45 && sim.clear(b.x, b.z, x, z); }; for (const g of sim.ghosts) if (g.k > .4 && (g.st === 'drift' || g.st === 'seek')) try_(g.x, g.z, 60); for (const s of sim.surges) if (s.on && s.st !== 'recoil') try_(s.x, s.z, 85); return { d: best, seen }; }
  update(sim: Sim, dt: number, t: number, wl: number, look: number, live: boolean, eye: THREE.Vector3) {
    const q = sim.dog, b = sim.boat, on = q.x !== 0 || q.z !== 0; this.group.visible = on; this.raft.visible = on && Math.hypot(q.x - eye.x, q.z - eye.z) < 130; if (!on) return;
    const bob = Math.sin(t * 1.15 + q.x) * .022, ra = q.x * 1.7, near = Math.hypot(q.x - b.x, q.z - b.z); this.raft.position.set(q.x, wl + .075 + bob - (this.mode === 'raft' ? .015 : 0), q.z); this.raft.rotation.set(Math.sin(t * .8) * .025, ra, Math.sin(t * .67 + 1) * .035);
    if (q.got && this.mode === 'raft') { this.mode = 'hop'; this.hop = 0; if (sim.t - q.t > 2) this.hop = 1; }
    let base = 0; // which way his body points, to turn a place in the town into a turn of the head
    if (this.mode === 'raft') { const want = near < 60 ? Math.atan2(b.x - q.x, b.z - q.z) : ra; this.turn += wrap(want - this.turn) * Math.min(1, dt * (near < 60 ? 1.6 : .5)); this.group.position.set(q.x, this.raft.position.y + .035, q.z); this.group.rotation.set(0, this.turn, 0); base = this.turn; if (near < 60) { this.goal = [wrap(Math.atan2(b.x - q.x, b.z - q.z) - base), -.12]; if (live && t > this.whine) { this.whine = t + 5 + Math.random() * 6; this.say('whine', q.x, q.z); this.log.push('whine'); } } }
    else if (this.mode === 'hop') { this.hop = Math.min(1, this.hop + dt / .85); const k = this.hop, e = k * k * (3 - 2 * k), p = SEAT.clone().applyMatrix4(this.boat.body.matrixWorld); this.group.position.set(q.x + (p.x - q.x) * e, this.raft.position.y + (p.y - this.raft.position.y) * e + Math.sin(k * Math.PI) * .85, q.z + (p.z - q.z) * e); const h = Math.atan2(p.x - q.x, p.z - q.z), a = k < .7 ? h : h + wrap(b.a - h) * (k - .7) / .3; this.group.rotation.set(-.55 * Math.cos(k * Math.PI), a, 0, 'YXZ'); base = a; this.goal = [0, .1]; if (k >= 1) { this.mode = 'boat'; this.boat.body.add(this.group); this.group.rotation.set(TILT, 0, 0); this.group.position.copy(SEAT); this.boat.knock(2.2); } }
    else {
      base = b.a; const h = live && sim.phase !== 'won' ? this.hear(sim, look) : { d: 1e9, seen: true }; this.alert += ((h.d < 1e8 ? 1 : 0) - this.alert) * Math.min(1, dt * 3);
      if (h.d < 1e8) { this.goal = [wrap(Math.atan2(this.from.x - b.x, this.from.z - b.z) - base), -.06]; if (!h.seen && t > this.growl) { this.growl = t + 9 + Math.random() * 5; this.say('snarl', b.x + Math.sin(b.a) * 1.4, b.z + Math.cos(b.a) * 1.4); this.log.push('growl ' + Math.round(h.d)); } }
      else if (t > this.next) { this.next = t + 2.5 + Math.random() * 6; const r = Math.random(); this.goal = r < .18 ? [2.6 * (Math.random() < .5 ? -1 : 1), -.3] /* back at the boatman */ : r < .6 ? [0, 0] : [(Math.random() - .5) * 2, (Math.random() - .5) * .3]; }
      // he shifts his weight against the boat
      this.group.rotation.set(TILT - this.boat.pitch * .7, 0, -this.boat.roll * .75);
    }
    const lim = 1.32, gy = cl(this.goal[0], -lim, lim), sp = 1 - Math.exp(-dt * (this.alert > .5 ? 7 : 3.2)); this.yaw += (gy - this.yaw) * sp; this.nod += (this.goal[1] - this.nod) * sp; if (this.mode === 'boat') this.group.rotation.y = this.yaw * .16; const pant = Math.sin(t * (2.1 + this.alert * 2.4)), stiff = this.alert;
    this.head.rotation.set(this.nod + pant * .012 + stiff * .10, this.yaw, Math.sin(t * .31) * .05 * (1 - stiff) + this.yaw * .10, 'YXZ'); this.head.position.set(NECK.x + Math.sin(this.yaw) * .016, NECK.y + pant * .0022 - stiff * .018, NECK.z + stiff * .022); this.body.scale.set(1 + pant * .008, 1 + pant * .003, 1 + pant * .005);
    const p = new THREE.Vector3().setFromMatrixPosition(this.group.matrixWorld), d = p.distanceTo(eye), f = cl((6.5 - d) / 3); this.len.value = .016 * f; this.body.count = this.head.count = f > .02 ? SHELLS : 1; this.group.visible = d < 120; if (this.inMaps !== (this.mode === 'boat')) aboard(this.group, this.inMaps = this.mode === 'boat');
  }
}
