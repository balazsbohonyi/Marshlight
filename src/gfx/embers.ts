// Peat fire night: ash and a few sparks drift over from the burning marsh in the north.
import * as THREE from 'three';
import { U } from './mat';
export class Embers {
  pts: THREE.Points; u = { value: 0 };
  constructor(scene: THREE.Object3D) {
    const N = 150, P = new Float32Array(N * 3), S = new Float32Array(N), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) { P.set([Math.random(), Math.random(), Math.random()], i * 3); S[i] = Math.random(); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 1));
    // a box of 36 m that goes with the camera and wraps round, so there is always the same small number near you. No point is ever smaller than two pixels: what it lacks in size it gives up in light
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uPix: U.uPix, uAmb: U.uAmb, uWater: U.uWater, uK: this.u }, vertexShader: 'attribute float aS; uniform float uTime,uPix,uWater,uK; varying vec2 vC; void main(){ float t=uTime*(.7+.5*aS); vec3 p=position*36.+vec3(sin(uTime*.31+aS*40.)*1.1+t*.22,-t*(.16+.16*fract(aS*7.)),t*.75+cos(uTime*.27+aS*70.)*.9); p=mod(p-cameraPosition,36.)-18.+cameraPosition; float d=distance(p,cameraPosition), px=uPix*d, r=.006+.008*fract(aS*13.), w=max(r,px); float glow=step(.80,aS); vC=vec2(min(1.,r/w)*smoothstep(18.,11.,d)*smoothstep(1.2,3.,d)*smoothstep(uWater,uWater+.4,p.y)*uK, glow*(.55+.45*sin(uTime*(2.+3.*fract(aS*31.))+aS*90.))); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=2.4*w/px; }', fragmentShader: 'varying vec2 vC; uniform vec3 uAmb; void main(){ float a=smoothstep(1.,.35,length(gl_PointCoord-.5)*2.)*vC.x; if(a<.004) discard; gl_FragColor=vec4(uAmb*.55*a*.6+vec3(2.6,.62,.09)*vC.y*a,a*.6); }' }));
    this.pts.frustumCulled = false; this.pts.layers.set(1); this.pts.visible = false; scene.add(this.pts);
  }
  update(k: number) { this.u.value = k; this.pts.visible = k > .02; }
}
