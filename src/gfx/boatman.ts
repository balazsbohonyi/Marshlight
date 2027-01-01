import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { U, NL, shaded } from './mat';
/** The boatman and his pole, modelled, rigged and animated in Blender. */
export const loadBoatman = () => new GLTFLoader().loadAsync('man/boatman_with_pole.glb');
const BLEND = .12, RUSH = 3, SHORT = .5, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1); // seconds out of an idle, fastest finish of a stroke when the next push is waiting, shortest stroke
type Joint = { p: THREE.Vector3; q: THREE.Quaternion }; type Arm = { up: THREE.Bone; low: THREE.Bone; hand: THREE.Bone; l1: number; l2: number };
/** Rain makes him darker and smoother, as it does the hull. Loose fibres at his edges catch the lamps, the lantern and the moon: without that his back is a flat dark shape at night. */
function weather(m: THREE.MeshStandardMaterial, rim: number, aboard: boolean) {
  m.onBeforeCompile = s => { if (aboard) shaded(s); for (const k of ['uDamp', 'uL', 'uLC', 'uMoonDir', 'uMoonCol', 'uAmb']) s.uniforms[k] = U[k]; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDamp; uniform vec3 uMoonDir,uMoonCol,uAmb; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}];`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=1.-.35*uDamp;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=1.-.40*uDamp;')
    .replace('#include <emissivemap_fragment>', `{ vec3 e=(vec4(vViewPosition,0.)*viewMatrix).xyz, p=cameraPosition-e, N=normalize((vec4(normal,0.)*viewMatrix).xyz); float k=pow(1.-clamp(dot(N,e)/max(length(e),.01),0.,1.),2.5)*${rim.toFixed(2)}; vec3 S=uMoonCol*pow(clamp(dot(N,uMoonDir)*.5+.5,0.,1.),2.)*.35+uAmb*.35; for(int i=0;i<${NL};i++){ vec3 d=uL[i].xyz-p; float r2=dot(d,d); if(r2>uL[i].w*uL[i].w) continue; S+=uLC[i]/(r2+1.)*(.5+.5*dot(N,d*inversesqrt(r2+.01))); } totalEmissiveRadiance+=S*k*(diffuseColor.rgb*2.+.008)*(1.-.5*uDamp)*texture2D(aoMap,vAoMapUv).r; }`); };
  m.customProgramCacheKey = () => 'boatman' + rim + aboard;
}
/** Gets a man in these clothes ready to be drawn, and returns his bones by name. 24 garments share one skeleton and five materials: join them, so he costs five draws a pass instead of 24. */
export function dress(g: THREE.Object3D, aboard = false) {
  const bone: Record<string, THREE.Bone> = {}, parts = new Map<THREE.Material, THREE.SkinnedMesh[]>(); g.updateMatrixWorld(true); g.traverse(o => { if ((o as THREE.Bone).isBone) bone[o.name] = o as THREE.Bone; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { const k = m.material as THREE.Material; parts.set(k, [...(parts.get(k) ?? []), m]); } });
  for (const [mat, L] of parts) { const geo = mergeGeometries(L.map(m => m.geometry)); if (!geo) throw new Error('boatman: parts do not match'); const m = new THREE.SkinnedMesh(geo, mat); m.bind(L[0].skeleton, L[0].bindMatrix); m.name = mat.name; for (const o of L) { o.removeFromParent(); o.geometry.dispose(); } g.add(m); weather(mat as THREE.MeshStandardMaterial, mat.name.includes('clothing') ? .75 : .30, aboard);
    m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7); if ((mat as THREE.MeshStandardMaterial).alphaTest > 0) m.layers.set(1); else m.castShadow = true; } // tufts of fur and hair: main view only, the solid shape under them is enough for shadows and the reflection
  return bone;
}
/**
 * Plays his four clips. A stroke starts with the pole in the water on its own side and ends ready on the other, so sides must alternate:
 * `side` is where the pole is now (+1 his left), and the next push has to come from there. Ducking and leaning are laid over the clip.
 */
export class Boatman {
  group: THREE.Object3D; pole: THREE.Object3D; mixer: THREE.AnimationMixer; act: Record<string, THREE.AnimationAction> = {}; now!: THREE.AnimationAction; side = -1; stroke = 0; rate = 1; next: { s: number; v: number } | null = null; since = 9; late = 0; duck = 0; lean = 0;
  /** Strength of the splash when the pole went into the water in this frame, else 0. */
  dip = 0; private bone: Record<string, THREE.Bone> = {}; private arms: Arm[]; private bent: THREE.Object3D[]; private clean: THREE.Quaternion[];
  constructor(gltf: GLTF) {
    const g = this.group = gltf.scene; this.bone = dress(g, true);
    this.pole = g.getObjectByName('Pole')!; this.pole.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; weather(m.material as THREE.MeshStandardMaterial, .10, true); } });
    this.arms = ['l', 'r'].map(k => { const up = this.bone['upperarm_' + k], low = this.bone['lowerarm_' + k], hand = this.bone['hand_' + k]; return { up, low, hand, l1: low.position.length(), l2: hand.position.length() }; });
    this.bent = [...['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'].map(k => this.bone[k]), ...this.arms.flatMap(a => [a.up, a.low, a.hand])]; this.clean = this.bent.map(b => b.quaternion.clone());
    this.mixer = new THREE.AnimationMixer(g); for (const c of gltf.animations) { const a = this.act[c.name] = this.mixer.clipAction(c); if (c.name.startsWith('Pole_Stroke')) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } } this.rest(-1);
  }
  /** His pictures, to be sent to the graphics chip while loading. */
  textures() { const s = new Set<THREE.Texture>(); this.group.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) for (const t of [m.map, m.normalMap, m.roughnessMap, m.aoMap]) if (t) s.add(t); }); return s; }
  /** Stand and wait with the pole on side s, at once. */
  rest(s: number) { this.side = s; this.stroke = 0; this.next = null; this.dip = this.late = 0; this.since = 9; this.go('Idle_' + (s > 0 ? 'Left' : 'Right')); }
  /** Lay the clip on the bones. What was bent by hand is put back first: the mixer leaves a bone alone when its clip has not moved. */
  private play(dt: number) { this.bent.forEach((b, i) => b.quaternion.copy(this.clean[i])); this.mixer.update(dt); this.bent.forEach((b, i) => this.clean[i].copy(b.quaternion)); }
  /** The new clip starts BEFORE the old one stops; the other way round he snaps to his rest pose for a frame. */
  private go(name: string, speed = 1, blend = 0) { const a = this.act[name], old = this.now; a.reset().play(); a.timeScale = speed; this.now = a; if (old && old !== a) { if (blend) a.crossFadeFrom(old, blend, false); else old.stop(); } for (const k in this.act) if (this.act[k] !== a && !(blend && this.act[k] === old)) this.act[k].stop(); this.play(0); }
  private start(s: number, v: number, sec: number) { const a = this.act['Pole_Stroke_' + (s > 0 ? 'Left' : 'Right')], D = a.getClip().duration; this.rate = D / Math.max(SHORT, Math.min(D, sec)); const blend = this.stroke ? 0 : Math.min(BLEND, this.idle) / this.rate; this.stroke = this.side = s; this.go(a.getClip().name, this.rate, blend); /* an idle drifts a few cm from its first frame; one that has just begun needs no blend */ this.dip = v; }
  /** A push on side s. Returns how many seconds pass until the pole is in the water: 0, unless he still has to bring it round from the last stroke. */
  push(s: number, v: number) {
    const gap = this.since; this.since = 0; this.late = 0; this.pace = gap < 1.6 ? gap * .97 : 9; // he works at the pace of the last two pushes, so the next one finds him ready
    if (!this.stroke) { this.start(s, v, this.pace); return 0; }
    this.next = { s, v }; const left = this.now.getClip().duration - this.now.time; this.rate = this.now.timeScale = Math.max(this.rate, Math.min(RUSH, left / .06)); return this.late = left / this.rate;
  }
  private pace = 9; private idle = 0;
  /** duck 0..1; roll and pitch of the boat, which he leans against to stay upright. */
  update(dt: number, duck: number, roll: number, pitch: number) {
    this.since += dt; this.duck += (duck - this.duck) * Math.min(1, dt * 9);
    if (this.stroke) { const left = (this.now.getClip().duration - this.now.time) / this.rate; if (dt >= left) { dt -= left; this.side = -this.stroke; const n = this.next; this.next = null; if (n) this.start(n.s, n.v, this.pace - this.late); else { this.stroke = this.idle = 0; this.go('Idle_' + (this.side > 0 ? 'Left' : 'Right')); } } }
    if (!this.stroke) this.idle += dt; this.play(dt); this.bend(.50 * this.duck - pitch * .75, -roll * .72, .30 * this.duck);
  }
  /** Place and turn of a bone in his own space. */
  private at(b: THREE.Object3D): Joint { const p = b.position.clone(), q = b.quaternion.clone(); for (let o = b.parent; o && o !== this.group; o = o.parent) { p.applyQuaternion(o.quaternion).add(o.position); q.premultiply(o.quaternion); } return { p, q }; }
  /** Turn a bone by r, given in his own space. */
  private turn(b: THREE.Object3D, r: THREE.Quaternion) { const q = this.at(b.parent!).q; b.quaternion.premultiply(q.clone().invert().multiply(r).multiply(q)); }
  /** Lean forward (x) and sideways (z) from the waist, nod the head, then bring both hands back to exactly where the clip had them on the pole. */
  private bend(x: number, z: number, nod: number) {
    this.lean = 0; if (Math.abs(x) + Math.abs(z) + nod < 1e-4) return; const hold = this.arms.map(a => { const s = this.at(a.up).p, hand = this.at(a.hand), d = hand.p.clone().sub(s).normalize(), n = this.at(a.low).p.sub(s); return { hand, d, n: n.addScaledVector(d, -n.dot(d)).normalize() }; }), r = new THREE.Quaternion(), spine = this.bent.slice(0, 3), W = this.bent.slice(3, 5);
    const pose = (k: number) => { spine.forEach((b, i) => { b.quaternion.copy(this.clean[i]); }); r.setFromAxisAngle(X, x * k / 3).multiply(new THREE.Quaternion().setFromAxisAngle(Z, z * k / 3)); for (const b of spine) this.turn(b, r); return this.arms.every((a, i) => this.at(a.up).p.distanceTo(hold[i].hand.p) < (a.l1 + a.l2) * .995); };
    let k = 1; if (!pose(1)) { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { k = (lo + hi) / 2; if (pose(k)) lo = k; else hi = k; } k = lo; pose(k); } this.lean = k; // as far as his arms allow
    r.setFromAxisAngle(X, nod / 2); for (const b of W) this.turn(b, r);
    this.arms.forEach((a, i) => { const S = this.at(a.up).p, T = hold[i].hand.p, d = T.clone().sub(S), L = Math.max(.01, Math.min(d.length(), (a.l1 + a.l2) * .9999)); d.normalize(); const c = (a.l1 * a.l1 - a.l2 * a.l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a.l1 * a.l1 - c * c)), n = hold[i].n.applyQuaternion(r.setFromUnitVectors(hold[i].d, d)); /* the elbow points where the clip had it, turned along with the arm; measured against the new line it can flip over */ const E = S.clone().addScaledVector(d, c).addScaledVector(n, h);
      this.turn(a.up, r.setFromUnitVectors(this.at(a.low).p.sub(S).normalize(), E.clone().sub(S).normalize())); const e = this.at(a.low).p; this.turn(a.low, r.setFromUnitVectors(this.at(a.hand).p.sub(e).normalize(), T.clone().sub(e).normalize())); a.hand.quaternion.copy(this.at(a.low).q.invert().multiply(hold[i].hand.q)); });
  }
}
