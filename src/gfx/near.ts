// Shadows of the boat and of the man in it. The big shadow maps hold the whole town and are not redrawn in every frame, so whatever moves would jump in them. These two small ones hold only what is aboard, travel with the boat and are drawn in every frame.
import * as THREE from 'three';
import { U } from './mat';
const HALF = 3.7, HIGH = 4.2;
const ABOARD = 3, MAN = 4, FIT = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const target = (SIZE: number, soft = false) => { const d = new THREE.DepthTexture(SIZE, SIZE); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture: d, generateMipmaps: soft, minFilter: soft ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter }); };
/** Stand-ins that draw nothing: with these a thing is missing from the moon's big map, or from the lantern's. */
const noMoon = new THREE.MeshDepthMaterial({ depthWrite: false, colorWrite: false }), noLamp = new THREE.MeshDistanceMaterial({ depthWrite: false, colorWrite: false });
/** Moves a thing that casts shadows from the big maps to the small ones, or back. man: he is out of the lantern's big map too. The hull stays in that one, because it turns with the boat. */
export function aboard(o: THREE.Object3D, on = true, man = false) { o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh || !m.castShadow) return; (m as any).customDepthMaterial = on ? noMoon : undefined; if (on) m.layers.enable(ABOARD); else m.layers.disable(ABOARD); if (man) { (m as any).customDistanceMaterial = noLamp; m.layers.enable(MAN); } }); }
export class Near {
  moon = target(512, true); lamp = target(1024); mc = new THREE.OrthographicCamera(-4.3, 4.3, 4.3, -4.3, .1, 16); lc = new THREE.PerspectiveCamera(78, 1, .8, 12); mat = new THREE.MeshDepthMaterial({ side: THREE.BackSide }); /** and from straight above, only while it rains: where a drop lands on hat, shoulder, seat or dog */ top = new THREE.WebGLRenderTarget(96, 384, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); tc = new THREE.OrthographicCamera(-HALF / 4, HALF / 4, HALF, -HALF, 0, HIGH + .5); tmat = new THREE.MeshDepthMaterial(); n = 0;
  /** Lights have to be seen by these cameras too: a different set of lights would make three.js look up every material again in every frame. */
  constructor(scene: THREE.Scene, private body: THREE.Object3D, private light: THREE.Object3D) { U.tBm.value = this.moon.depthTexture; U.tBc.value = this.moon.texture; U.tBl.value = this.lamp.depthTexture; U.tTop.value = this.top.texture; this.tc.layers.set(ABOARD); this.mc.layers.set(ABOARD); this.lc.layers.set(MAN); scene.traverse(o => { if ((o as THREE.Light).isLight) { o.layers.enable(ABOARD); o.layers.enable(MAN); } }); }
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene) {
    const B = this.body, c = this.mc, l = this.lc, auto = r.shadowMap.autoUpdate, old = scene.overrideMaterial; B.updateWorldMatrix(true, true);
    c.up.set(0, 0, 1).transformDirection(B.matrixWorld); const at = new THREE.Vector3(0, 1.1, -.3).applyMatrix4(B.matrixWorld); c.position.copy(at).addScaledVector(U.uMoonDir.value, 8); c.lookAt(at);
    l.up.set(0, 1, 0).transformDirection(B.matrixWorld); l.position.setFromMatrixPosition(this.light.matrixWorld); U.uBp.value.copy(l.position); l.lookAt(new THREE.Vector3(0, .95, -2.05).applyMatrix4(B.matrixWorld));
    const d = this.tc; if (U.uRain.value.w > .004 || this.n++ < 2) { d.up.set(0, 0, 1).transformDirection(B.matrixWorld); d.position.set(0, HIGH, 0).applyMatrix4(B.matrixWorld); d.lookAt(new THREE.Vector3().applyMatrix4(B.matrixWorld)); d.updateMatrixWorld(); r.shadowMap.autoUpdate = false; scene.overrideMaterial = this.tmat; r.setRenderTarget(this.top); r.setClearColor(0, 0); r.clear(); r.render(scene, d); U.uTop.value.multiplyMatrices(FIT, d.projectionMatrix).multiply(d.matrixWorldInverse); }
    r.shadowMap.autoUpdate = false; scene.overrideMaterial = this.mat; for (const [t, q, u] of [[this.moon, c, U.uBm], [this.lamp, l, U.uBl]] as const) { q.updateMatrixWorld(); r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(scene, q); u.value.multiplyMatrices(FIT, q.projectionMatrix).multiply(q.matrixWorldInverse); } scene.overrideMaterial = old; r.shadowMap.autoUpdate = auto;
  }
}
