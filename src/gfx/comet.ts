// Comets: about four seconds of cold light over the whole town. What stands in the dark can be seen while it lasts.
import * as THREE from 'three';
import { U } from './mat';
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Comet {
  t = -1; len = 4.4; next = 70; a = new THREE.Vector3(); b = new THREE.Vector3(); k = 0; say: (x: number, z: number) => void = () => { };
  /** Called a moment before the light comes, so the figures are already standing there. */
  before: () => void = () => { };
  reset() { this.t = -1; this.k = 0; this.next = 62 + Math.random() * 45; }
  /** yaw: where the player looks. It falls across that part of the sky, over the roofs. */
  start(yaw: number) { const s = Math.random() < .5 ? 1 : -1, y0 = yaw + s * (.40 + Math.random() * .25), y1 = yaw - s * (.25 + Math.random() * .35), e0 = .40 + Math.random() * .07, e1 = .12 + Math.random() * .05, dir = (v: THREE.Vector3, y: number, e: number) => v.set(Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)); dir(this.a, y0, e0); dir(this.b, y1, e1); this.t = 0; this.before(); }
  update(dt: number, time: number, yaw: number, live: boolean) {
    if (this.t < 0) { this.k = 0; if (live && time > this.next) { this.next = time + 75 + Math.random() * 70; this.start(yaw); } } else { this.t += dt; if (this.t > this.len + .7) { this.t = -1; } }
    const u = this.t < .5 ? 0 : (this.t - .5) / this.len; if (this.t >= .5 && this.t - dt < .5) this.say(this.a.x, this.a.z); this.k = this.t < .5 ? 0 : sm(0, .16, u) * (1 - sm(.78, 1, u)) * (.80 + .20 * Math.sin(this.t * 23) * Math.sin(this.t * 9.7)) * (1 + .55 * Math.exp(-(((u - .66) / .07) ** 2)));
    const e = u * (.62 + .38 * u), h = this.a.clone().lerp(this.b, e).normalize(), tl = this.a.clone().sub(this.b); tl.addScaledVector(h, -h.dot(tl)).normalize(); U.uCom.value.set(h.x, h.y, h.z, this.k); U.uComT.value.set(tl.x, tl.y, tl.z, .10 + .26 * sm(0, .5, u));
  }
}
