import * as THREE from 'three';
export type Item = { x: number; y: number; z: number; r: number; s: number; sy?: number; t?: number };
/** Many copies of one plant drawn as a single instanced batch. Every refill keeps only the copies a given pass can see. */
export class Herd {
  mats: Float32Array; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[]; other: THREE.InstancedMesh[];
  /** near: full detail, main view. far: light version, main view. other: light version for reflections and shadows. */
  constructor(group: THREE.Object3D, public list: Item[], hi: [THREE.BufferGeometry, THREE.Material][], lo: [THREE.BufferGeometry, THREE.Material][], public range: number, public max: number, public shadowed: boolean, reflect = true, xlo?: [THREE.BufferGeometry, THREE.Material][], public band = 0) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'); this.mats = new Float32Array(list.length * 16); list.forEach((p, i) => m4.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromEuler(eu.set(p.t ?? 0, p.r, (p.t ?? 0) * .7)), new THREE.Vector3(p.s, p.s * (p.sy ?? 1), p.s)).toArray(this.mats, i * 16));
    const mk = (g: [THREE.BufferGeometry, THREE.Material][], layer: number, cast: boolean) => { let shared: THREE.InstancedBufferAttribute | null = null; return g.map(([a, b]) => { const im = new THREE.InstancedMesh(a, b, list.length); if (shared) im.instanceMatrix = shared; else { shared = im.instanceMatrix; shared.setUsage(THREE.DynamicDrawUsage); } im.count = 0; im.frustumCulled = false; im.castShadow = cast; im.receiveShadow = true; im.layers.set(layer); group.add(im); return im; }); };
    this.near = mk(hi, 1, false); this.far = lo.length ? range < 999 ? mk(lo, 1, false) : [] : []; this.other = lo.length && reflect ? mk(xlo ?? lo, 2, shadowed) : [];
  }
  idx!: Uint32Array; key!: Float32Array;
  /** Nearest first, so hidden leaves are rejected before they are shaded. */
  order(c: THREE.Vector3) { const L = this.list; if (!this.idx) { this.idx = Uint32Array.from(L, (_, i) => i); this.key = new Float32Array(L.length); } if (L.length > 1200) return this.idx; for (let i = 0; i < L.length; i++) this.key[i] = (L[i].x - c.x) ** 2 + (L[i].z - c.z) ** 2; return this.idx.sort((a, b) => this.key[a] - this.key[b]); }
  fill(cam: THREE.Vector3, fx: number, fz: number, cos: number, bx: number, bz: number) {
    const L = this.list, M = this.mats, ord = this.order(cam), put = (ms: THREE.InstancedMesh[], f: (d: number, seen: boolean, i: number) => boolean) => { if (!ms.length) return; const a = ms[0].instanceMatrix.array as Float32Array; let n = 0; for (let k = 0; k < ord.length; k++) { const i = ord[k], p = L[i], dx = p.x - cam.x, dz = p.z - cam.z, d = Math.sqrt(dx * dx + dz * dz); if (d > this.max && this.max < 1e4) continue; const seen = d < 13 || dx * fx + dz * fz > cos * d - 9; if (f(d, seen, i)) { a.set(M.subarray(i * 16, i * 16 + 16), n * 16); n++; } } ms[0].instanceMatrix.clearUpdateRanges(); ms[0].instanceMatrix.addUpdateRange(0, n * 16); ms[0].instanceMatrix.needsUpdate = true; for (const m of ms) m.count = n; };
    put(this.near, (d, s) => s && d < this.range + this.band + 2); // both versions are drawn across the band and dissolve into each other
    put(this.far, (d, s) => s && d >= this.range - (this.band ? 2 : 0)); put(this.other, (d, s, i) => s && d < 170 || Math.hypot(L[i].x - bx, L[i].z - bz) < 38);
  }
}
