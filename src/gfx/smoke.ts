// Ghosts made of black smoke. Soft puffs laid over the finished picture, so they can sit in front of, inside and behind the fog.
import * as THREE from 'three';
import { U, NL } from './mat';
import type { Pipeline } from './pipeline';
export const FIGS = 8; const PUFFS = 46, EYES = 2;
export class Smoke {
  scene = new THREE.Scene(); F = Array.from({ length: FIGS }, () => new THREE.Vector4(0, 0, 0, 0)); G = Array.from({ length: FIGS }, () => new THREE.Vector4(0, 2, 0, 0)); u: any; mesh: THREE.Mesh;
  constructor() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); const a: number[] = []; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let f = 0; f < FIGS; f++) { for (let i = 0; i < PUFFS; i++) a.push(f, i / PUFFS, R(), R()); for (let i = 0; i < EYES; i++) a.push(f, 2 + i, 0, 0); } g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = a.length / 4;
    this.u = { uF: { value: this.F }, uG: { value: this.G }, uTime: U.uTime, uNoise: U.uNoise, uL: U.uL, uLC: U.uLC, uMoonCol: U.uMoonCol, tD: { value: null }, tF: { value: null }, uNF: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aP; uniform vec4 uF[${FIGS}],uG[${FIGS}]; uniform float uTime; varying vec2 vQ; varying vec4 vS; varying vec3 vP;
void main(){ int f=int(aP.x+.5); vec4 F=uF[f], G=uG[f]; if(F.w<.004){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=aP.y, h=G.y, k=h/1.9, A=1., s; vec3 p; vQ=position.xy*2.;
 if(u>1.5){ p=vec3((u-2.5)*.115*k,.905*h,.17*k); s=.085*k; A=-1.; }
 else { float w=step(.66,aP.z), an=aP.w*6.283+uTime*(.25+.5*aP.z)*(1.-u*.6); float R=mix(.44,.20,smoothstep(0.,.62,u))+.15*exp(-pow((u-.72)/.09,2.)); if(u>.82) R=.05; s=u>.82?.36:mix(.95,.60,u); p=vec3(cos(an)*R,u*1.02*1.9,sin(an)*R*.65);
  if(w>.5){ float t=fract(uTime*(.10+.12*aP.w)+aP.w*7.); p+=vec3(sin(uTime*.7+aP.w*20.)*.35*t,t*(.55-u*.2),-t*1.25); s*=.65+1.6*t; A=(1.-t)*min(1.,t*5.)*.62; } else if(u<.2) p.x*=1.25; p*=k; s*=k*(.85+.4*aP.z); }
 p.z+=G.z*pow(max(p.y,0.)/h,1.6)*h; p.x+=sin(uTime*.8+p.y*1.7+aP.x*3.)*.05*p.y; float b=G.w; vec3 dir=normalize(vec3(sin(aP.w*40.),cos(aP.z*31.)*.8,cos(aP.w*40.))); p+=dir*b*2.1; s*=1.+b*2.2; if(u<1.5) A*=1.-b; else A*=step(b,.02);
 float c=cos(G.x), d=sin(G.x); vec3 W=F.xyz+vec3(p.x*c+p.z*d,p.y,-p.x*d+p.z*c); float r=aP.w*6.283+uTime*(aP.z-.5)*.5, cr=cos(r), sr=sin(r); vec2 o=u>1.5?position.xy:vec2(position.x*cr-position.y*sr,position.x*sr+position.y*cr); vec4 V=viewMatrix*vec4(W,1.); V.xy+=o*s; vP=W; vS=vec4(-V.z,A*F.w,aP.w,aP.z); gl_Position=projectionMatrix*V; }`, fragmentShader: `varying vec2 vQ; varying vec4 vS; varying vec3 vP; uniform sampler2D tD,tF,uNoise; uniform vec2 uNF,uPx; uniform float uTime; uniform vec3 uMoonCol; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}]; float lin(float d){ float z=d*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); }
void main(){ vec2 uv=gl_FragCoord.xy*uPx; float Z=lin(texture2D(tD,uv).r), d=length(vQ), near=smoothstep(.35,1.6,vS.x); vec4 fg=texture2D(tF,uv); float f=clamp(vS.x/min(Z,190.),0.,1.);
 if(vS.y<0.){ float e=smoothstep(1.,.0,d); e*=e*e; gl_FragColor=vec4(vec3(.95,1.1,1.05)*e*1.5*vS.y*vS.y*smoothstep(0.,.1,Z-vS.x+.25)*near*mix(1.,fg.a,f),0.); return; }
 vec2 q=vQ*.115+vS.zw*3.7; float n=texture2D(uNoise,q+vec2(0.,-uTime*.017)).g*.62+texture2D(uNoise,q*2.7+vec2(uTime*.021,-uTime*.03)).a*.38; float a=smoothstep(.95,.18,d+(n-.5)*1.5)*vS.y*.80*clamp((Z-vS.x)/.45,0.,1.)*near; if(a<.004) discard;
 vec3 q2=uL[${NL - 1}].xyz-vP; vec3 c=uLC[${NL - 1}]*.010/(dot(q2,q2)+3.)*(1.5-a)+uMoonCol*.006*n; gl_FragColor=vec4((c*mix(1.,fg.a,f)+fg.rgb*f*.85)*a,a); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  put(i: number, x: number, y: number, z: number, k: number, yaw = 0, h = 2, lean = 0, burst = 0) { this.F[i].set(x, y, z, k); this.G[i].set(yaw, h, lean, burst); }
  off() { for (const f of this.F) f.w = 0; }
  draw(r: THREE.WebGLRenderer, cam: THREE.Camera, p: Pipeline) { if (!this.F.some(f => f.w > .004)) return; this.u.tD.value = p.hdr.depthTexture; this.u.tF.value = p.hist[p.hk].texture; this.u.uNF.value.set((cam as any).near, (cam as any).far); this.u.uPx.value.set(1 / p.w, 1 / p.h); r.setRenderTarget(p.comp); r.render(this.scene, cam); }
}
