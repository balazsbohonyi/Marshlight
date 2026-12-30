import * as THREE from 'three';
import { U } from './mat';
/** Moon low over the rooftops, so it can be seen from the boat. */
export const moonDir = new THREE.Vector3(-.50, .335, -.80).normalize();
const N = 768, ROWS = 16;
const OCT = `vec2 octUv(vec3 r){ vec2 p=r.xz/(abs(r.x)+max(r.y,0.)+abs(r.z)); return vec2(p.x+p.y,p.x-p.y)*.5+.5; }`;
/**
 * Volumetric clouds. They are ray marched into a dome texture, a few rows per frame, so the full sky costs almost nothing.
 * Three textures take turns: two are blended on screen while the third is being drawn.
 */
export class Clouds {
  rt = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false })); row = 0; cur = 2; mat: THREE.ShaderMaterial; scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uN3: U.uN3, uMoonDir: U.uMoonDir, uMoonCol: U.uMoonCol, uDawn: U.uDawn, uVeil: U.uVeil },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp sampler3D; varying vec2 v; uniform float uT,uDawn,uVeil; uniform sampler3D uN3; uniform vec3 uMoonDir,uMoonCol;
const float H0=1.,H1=2.5;
float dens(vec3 p,float lod){ float h=(p.y-H0)/(H1-H0); if(h<0.||h>1.) return 0.; vec3 w=vec3(uT*.010,0.,uT*.006);
 float big=texture(uN3,(p*vec3(1.,.55,1.)+w)*.045).r; vec2 n=texture(uN3,(p+w*1.4)*vec3(.115,.10,.115)).rg; float base=big*.42+n.r*.13+n.g*.52;
 vec3 q=normalize(p); float near=smoothstep(.93,.995,dot(q,uMoonDir)); float cov=.50-.03*uDawn+mix(0.,mix(-.03,.13,uVeil),near);
 float d=smoothstep(cov,cov+.17,base)*smoothstep(0.,.18,h)*smoothstep(1.,.45,h); if(d<=0.||lod>.5) return d*.8; float e=texture(uN3,(p-w*2.)*.47).g*.62+texture(uN3,p*1.3+w).g*.38; return clamp(d-(1.-e)*.72*(1.-d*.5),0.,1.)*1.9; }
void main(){ vec2 q=(v*2.-1.); vec2 p2=vec2(q.x+q.y,q.x-q.y)*.5; vec3 r=normalize(vec3(p2.x,1.-abs(p2.x)-abs(p2.y),p2.y)); if(r.y<=0.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
 float k=r.y+.055*exp(-r.y*9.), t0=H0/k, t1=min(H1/k,t0+16.); vec3 rr=normalize(vec3(r.x,k,r.z)); t0=H0/rr.y; t1=min(H1/rr.y,t0+14.); const float S=40.; float dt=(t1-t0)/S, Tr=1.; vec3 C=vec3(0.); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 float mu=dot(rr,uMoonDir), g=.72, ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.11+.30; vec3 amb=mix(vec3(.018,.026,.042),vec3(.42,.36,.42),uDawn);
 for(float i=0.;i<S;i++){ vec3 p=rr*(t0+(i+j)*dt); float d=dens(p,0.); if(d<.004) continue; float od=0.; float st=.09; vec3 l=p; for(int s=0;s<4;s++){ l+=uMoonDir*st; od+=dens(l,1.)*st; st*=1.75; }
  float sh=exp(-od*3.4)*.8+exp(-od*.8)*.2, pw=1.-exp(-d*5.); vec3 L=uMoonCol*2.1*ph*sh*mix(.45,1.,pw)+amb*(.35+.65*(p.y-H0)/(H1-H0)); float a=1.-exp(-d*dt*3.6); C+=Tr*a*L; Tr*=1.-a; if(Tr<.01) break; }
 float hz=smoothstep(.0,.14,r.y); gl_FragColor=vec4(C*hz,mix(1.,Tr,hz)); }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  bind() { U.tCA.value = this.rt[(this.cur + 1) % 3].texture; U.tCB.value = this.rt[(this.cur + 2) % 3].texture; }
  private part(r: THREE.WebGLRenderer, y: number, h: number) { const t = this.rt[this.cur]; t.scissorTest = true; t.scissor.set(0, y, N, h); const a = r.autoClear, s = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(t); r.render(this.scene, this.cam); r.autoClear = a; r.shadowMap.autoUpdate = s; }
  /** Draw the whole sky at once, for loading and for a new night. */
  fill(r: THREE.WebGLRenderer, t: number) { this.mat.uniforms.uT.value = t; for (let i = 0; i < 3; i++) { this.part(r, 0, N); this.cur = (this.cur + 1) % 3; } this.row = 0; this.bind(); U.uCMix.value = 0; }
  step(r: THREE.WebGLRenderer, t: number) { if (this.row === 0) this.mat.uniforms.uT.value = t; this.part(r, this.row, ROWS); this.row += ROWS; if (this.row >= N) { this.row = 0; this.cur = (this.cur + 1) % 3; this.bind(); } U.uCMix.value = this.row / N; }
}
/** Night gradient, stars, a big moon with seas and a halo, dawn, and the clouds in front of it all. */
export function skyMesh() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uDawn: U.uDawn, uNoise: U.uNoise, tCA: U.tCA, tCB: U.tCB, uCMix: U.uCMix, uVeil: U.uVeil, uMoonV: { value: moonDir }, uSunV: { value: new THREE.Vector3(.86, .16, .3).normalize() } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww*vec4(1.,1.,.99999,1.); }', fragmentShader: `varying vec3 d; uniform float uTime,uDawn,uCMix,uVeil; uniform vec3 uMoonV,uSunV; uniform sampler2D uNoise,tCA,tCB; ${OCT} float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
void main(){ vec3 r=normalize(d); float y=max(r.y,0.); vec3 c=mix(vec3(.066,.092,.135),vec3(.012,.021,.045),pow(y,.42));
 vec2 sq=r.xz/(y+.3)*240., s=floor(sq); float hs=h(s), st=step(.9955,hs)*smoothstep(.36,.05,length(fract(sq)-.5))*(.6+3.*fract(hs*977.))*(.6+.4*sin(uTime*2.+h(s+3.)*40.)); c+=mix(vec3(.75,.86,1.),vec3(1.,.86,.7),h(s+9.))*st*.45*smoothstep(.04,.25,y)*(1.-uDawn);
 float m=dot(r,uMoonV); vec3 mx=normalize(cross(vec3(0.,1.,0.),uMoonV)), my=cross(uMoonV,mx); const float R=.0285; vec2 q=vec2(dot(r,mx),dot(r,my))/R; float rr=length(q), disc=smoothstep(1.,.965,rr)*step(0.,m);
 float sea=texture2D(uNoise,q*.085+.31).a*.65+texture2D(uNoise,q*.21+.7).g*.35, mare=mix(.42,1.,smoothstep(.40,.60,sea)); mare*=.88+.24*texture2D(uNoise,q*.9).b; float ray=smoothstep(.75,.2,length(q-vec2(-.15,-.62))); mare+=ray*.25;
 vec3 halo=vec3(.46,.56,.74)*(pow(max(m,0.),900.)*.42+pow(max(m,0.),90.)*.13+pow(max(m,0.),12.)*.04); c+=halo*(1.-uDawn*.9)*(.55+.45*uVeil)+vec3(1.,.96,.86)*disc*mare*sqrt(max(0.,1.-rr*rr*.55))*4.2*(1.-uDawn*.85);
 vec3 dw=mix(vec3(1.05,.50,.22),vec3(.20,.32,.52),pow(y,.42)); float sm=dot(r,uSunV); dw+=vec3(1.4,.62,.22)*pow(max(sm,0.),7.)*.8+vec3(5.,3.2,1.6)*smoothstep(.9992,.9997,sm); c=mix(c,dw,uDawn);
 vec2 uv=octUv(vec3(r.x,y,r.z)); vec4 cl=mix(texture2D(tCA,uv),texture2D(tCB,uv),uCMix); c=c*cl.a+cl.rgb; gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}
