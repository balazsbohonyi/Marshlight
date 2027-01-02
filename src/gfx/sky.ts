import * as THREE from 'three';
import { U } from './mat';
/** Moon low over the rooftops, so it can be seen from the boat. */
export const moonDir = new THREE.Vector3(-.50, .335, -.80).normalize();
const N = 768, ROWS = 32;
/** Wind up where the clouds are, in cloud units (their floor is at 1) per second. It blows across the moon, where it shows best. */
const WIND = new THREE.Vector2(.030, -.019);
const OCT = `vec2 octUv(vec3 r){ vec2 p=r.xz/(abs(r.x)+max(r.y,0.)+abs(r.z)); return vec2(p.x+p.y,p.x-p.y)*.5+.5; }`;
/**
 * Volumetric clouds. They are ray marched into a dome texture, a few rows per frame, so the full sky costs almost nothing.
 * Three textures take turns: two are blended on screen while the third is being drawn.
 * They are up to two seconds old, so the sky moves each along with the wind by its own age (`uCGo`). Blending them in place shows every edge twice.
 */
export class Clouds {
  rt = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false })); row = 0; cur = 2; born = [0, 0, 0]; mat: THREE.ShaderMaterial; scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  constructor() {
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uWind: { value: WIND }, uN3: U.uN3, uMoonDir: U.uSkyDir, uMoonCol: U.uMoonSky, uDawn: U.uDawn, uVeil: U.uVeil, uOver: U.uOver },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp sampler3D; varying vec2 v; uniform float uT,uDawn,uVeil,uOver; uniform vec2 uWind; uniform sampler3D uN3; uniform vec3 uMoonDir,uMoonCol;
const float H0=1.,H1=2.5;
float dens(vec3 p,float lod){ float h=(p.y-H0)/(H1-H0); if(h<0.||h>1.) return 0.; vec3 w=vec3(uT*.010,0.,uT*.006), P=p; p.xz+=uWind*uT; const mat3 RT=mat3(.8138,.4698,-.3420,-.5438,.8232,-.1632,.2049,.3188,.9254);
 float big=texture(uN3,RT*(p*vec3(1.,.55,1.))*.045).r; vec2 n=texture(uN3,RT*((p+w*.4)*vec3(.115,.10,.115))).rg; float base=big*.42+n.r*.13+n.g*.52;
 vec3 q=normalize(P); float near=smoothstep(.93,.995,dot(q,uMoonDir)); float cov=.50+.055*uDawn+mix(0.,mix(-.03,.13,uVeil)*(1.-uOver),near)-.105*uOver;
 float d=smoothstep(cov,cov+.17,base)*smoothstep(0.,.18,h)*smoothstep(1.,.45,h); if(d<=0.||lod>.5) return d*.8; float e=texture(uN3,(p-w*2.5)*.47).g*.62+texture(uN3,p*1.3-w*.3).g*.38; return clamp(d-(1.-e)*.72*(1.-d*.5),0.,1.)*(1.9-1.25*uDawn); }
void main(){ vec2 q=(v*2.-1.); vec2 p2=vec2(q.x+q.y,q.x-q.y)*.5; vec3 r=normalize(vec3(p2.x,1.-abs(p2.x)-abs(p2.y),p2.y)); if(r.y<=0.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
 float k=r.y+.055*exp(-r.y*9.), t0=H0/k, t1=min(H1/k,t0+16.); vec3 rr=normalize(vec3(r.x,k,r.z)); t0=H0/rr.y; t1=min(H1/rr.y,t0+14.); const float S=40.; float dt=(t1-t0)/S, Tr=1.; vec3 C=vec3(0.); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 float mu=dot(rr,uMoonDir), g=.72, ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.11+.30; vec3 amb=mix(vec3(.018,.026,.042),vec3(.42,.36,.42),uDawn);
 for(float i=0.;i<S;i++){ vec3 p=rr*(t0+(i+j)*dt); float d=dens(p,0.); if(d<.004) continue; float od=0.; float st=.09; vec3 l=p; for(int s=0;s<4;s++){ l+=uMoonDir*st; od+=dens(l,1.)*st; st*=1.75; }
  float sh=exp(-od*3.4)*.8+exp(-od*.8)*.2, pw=1.-exp(-d*5.); vec3 L=uMoonCol*2.1*ph*sh*mix(.45,1.,pw)+amb*(.35+.65*(p.y-H0)/(H1-H0)); float a=1.-exp(-d*dt*3.6); C+=Tr*a*L; Tr*=1.-a; if(Tr<.01) break; }
 float hz=smoothstep(.0,.14,r.y); gl_FragColor=vec4(C*hz,mix(1.,Tr,hz)); }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  private go(t: number) { (U.uCGo.value as THREE.Vector4).set(WIND.x, WIND.y, WIND.x, WIND.y).multiply(this.age.set(t - this.born[(this.cur + 1) % 3], t - this.born[(this.cur + 1) % 3], t - this.born[(this.cur + 2) % 3], t - this.born[(this.cur + 2) % 3])); }
  private age = new THREE.Vector4();
  bind() { U.tCA.value = this.rt[(this.cur + 1) % 3].texture; U.tCB.value = this.rt[(this.cur + 2) % 3].texture; }
  private part(r: THREE.WebGLRenderer, y: number, h: number) { const t = this.rt[this.cur]; t.scissorTest = true; t.scissor.set(0, y, N, h); const a = r.autoClear, s = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(t); r.render(this.scene, this.cam); r.autoClear = a; r.shadowMap.autoUpdate = s; }
  /** Draw the whole sky at once, for loading and for a new night. */
  fill(r: THREE.WebGLRenderer, t: number) { this.mat.uniforms.uT.value = t; this.born.fill(t); for (let i = 0; i < 3; i++) { this.part(r, 0, N); this.cur = (this.cur + 1) % 3; } this.row = 0; this.bind(); this.go(t); U.uCMix.value = 0; }
  step(r: THREE.WebGLRenderer, t: number) { if (this.row === 0) this.mat.uniforms.uT.value = this.born[this.cur] = t; this.part(r, this.row, ROWS); this.row += ROWS; if (this.row >= N) { this.row = 0; this.cur = (this.cur + 1) % 3; this.bind(); } this.go(t); U.uCMix.value = this.row / N; }
}
/** Night gradient, stars, a big moon with seas and a halo, dawn, and the clouds in front of it all. */
export function skyMesh() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: U.uTime, uDawn: U.uDawn, uNoise: U.uNoise, tCA: U.tCA, tCB: U.tCB, tSkN: U.tSkN, tSkD: U.tSkD, uCMix: U.uCMix, uCGo: U.uCGo, uVeil: U.uVeil, uOver: U.uOver, uPeat: U.uPeat, uBolt: U.uBolt, uCom: U.uCom, uComT: U.uComT, uMoonV: { value: moonDir }, uSunV: { value: new THREE.Vector3(.86, .16, .3).normalize() } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww*vec4(1.,1.,.99999,1.); }', fragmentShader: `varying vec3 d; uniform float uTime,uDawn,uCMix,uVeil,uOver,uPeat; uniform vec3 uMoonV,uSunV; uniform vec4 uCom,uComT,uBolt,uCGo; uniform sampler2D uNoise,tCA,tCB,tSkN,tSkD; ${OCT} vec3 pic(sampler2D t,vec2 q,vec2 gx,vec2 gy,float top){ vec3 c=textureGrad(t,q,gx,gy).rgb; return c*c*sqrt(c)*top; } float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
void main(){ vec3 r=normalize(d); float y=max(r.y,0.); vec3 c=mix(vec3(.066,.092,.135),vec3(.012,.021,.045),pow(y,.42)); vec2 pq=vec2(atan(r.z,r.x)*.1591549+.5,asin(clamp(y,.004,1.))*.6366198), gx=dFdx(pq), gy=dFdy(pq); gx.x-=floor(gx.x+.5); gy.x-=floor(gy.x+.5); vec3 PD=vec3(0.); float pk=smoothstep(.05,.22,y)*.88*(1.-uDawn); if(pk>.001) c=mix(c,pic(tSkN,pq,gx,gy,1.6)*1.15,pk); if(uDawn>.001) PD=pic(tSkD,pq,gx,gy,9.);
 // stars: few bright ones, many faint ones. Each is at least a pixel and a half wide, or it would flicker as the camera moves
 vec3 S=vec3(0.); for(int i=0;i<2;i++){ float N=i==0?46.:118.; vec2 sq=r.xz/(y+.42)*N, s=floor(sq); float hs=h(s+float(i)*17.), px=max(length(dFdx(sq)),length(dFdy(sq))); if(hs<(i==0?.955:.93)) continue; vec2 o=vec2(h(s+3.1),h(s+7.7))*.6-.3; float mag=fract(hs*977.), d=length(fract(sq)-.5-o), w=max(px*1.05,i==0?.040:.055); float b=exp(-d*d/(w*w))*min(1.,pow((i==0?.05:.06)/w,1.2)); b*=(i==0?.55+2.6*mag*mag*mag:.16+.42*mag*mag)*(.78+.22*sin(uTime*(1.5+4.*mag)+hs*900.)); S+=mix(vec3(.70,.83,1.),vec3(1.,.80,.58),smoothstep(.35,1.,h(s+9.)))*b; }
 float mw=exp(-pow(dot(r,normalize(vec3(.62,.38,-.30)))*3.1,2.)), md=texture2D(uNoise,r.xz/(y+.6)*.32).g*.6+texture2D(uNoise,r.xz/(y+.6)*.9+.3).a*.4; c+=(S*3.0+vec3(.050,.060,.085)*mw*smoothstep(.34,.72,md)*smoothstep(.42,.2,y))*smoothstep(.01,.11,y)*(1.-uDawn)*(1.-.85*uOver);
 float m=dot(r,uMoonV); vec3 mx=normalize(cross(vec3(0.,1.,0.),uMoonV)), my=cross(uMoonV,mx); const float R=.0285; vec2 q=vec2(dot(r,mx),dot(r,my))/R; float rr=length(q), disc=smoothstep(1.,.965,rr)*step(0.,m);
 float sea=texture2D(uNoise,q*.085+.31).a*.65+texture2D(uNoise,q*.21+.7).g*.35, mare=mix(.42,1.,smoothstep(.40,.60,sea)); mare*=.88+.24*texture2D(uNoise,q*.9).b; float ray=smoothstep(.75,.2,length(q-vec2(-.15,-.62))); mare+=ray*.25;
 vec3 halo=vec3(.46,.56,.74)*(pow(max(m,0.),900.)*.42+pow(max(m,0.),90.)*.13+pow(max(m,0.),12.)*.04); c+=halo*(1.-uDawn*.9)*(.55+.45*uVeil)*(1.-.6*uOver)*mix(vec3(1.),vec3(1.15,.42,.20),uPeat)+mix(vec3(1.,.96,.86),vec3(.62,.20,.075),uPeat)*disc*mare*sqrt(max(0.,1.-rr*rr*.55))*4.2*(1.-uDawn*.85);
 vec3 dw=mix(vec3(1.05,.50,.22),vec3(.20,.32,.52),pow(y,.42)); PD*=1.5/(1.+.42*dot(PD,vec3(.3,.6,.1))); dw=dw*.30+PD; float sm=dot(r,uSunV); dw+=vec3(1.4,.62,.22)*pow(max(sm,0.),7.)*.22+vec3(5.,3.2,1.6)*smoothstep(.9992,.9997,sm); c=mix(c,dw,uDawn);
 if(uCom.w>.001){ vec3 H=uCom.xyz, Tn=uComT.xyz; float a=dot(r,H), x=dot(r,Tn), z=dot(r,cross(H,Tn)); if(a>.5){ float l=uComT.w, u=x/l, n=texture2D(uNoise,vec2(x*2.2-uTime*.35,z*34.)).g, n2=texture2D(uNoise,vec2(x*6.-uTime*.9,z*70.)).a, w=.0016+.020*max(x,0.); float tail=step(0.,x)*exp(-pow(z/w,2.))*pow(max(0.,1.-u),2.2)*(.35+1.3*n), core=step(0.,x)*exp(-pow(z/(.0011+.0035*max(x,0.)),2.))*exp(-u*4.5), hd=length(vec2(x,z)); float spark=step(0.,x)*exp(-pow(z/(w*1.5),2.))*step(.74,n2)*max(0.,1.-u*1.5); c+=(mix(vec3(.55,.95,1.),vec3(.16,.42,.70),clamp(u*1.4,0.,1.))*tail*1.5+vec3(1.,.96,.82)*core*5.+vec3(.85,1.,.92)*(exp(-hd*hd*9.e4)*22.+exp(-hd*90.)*1.1+exp(-hd*11.)*.13)+vec3(1.,.55,.2)*spark*1.0)*uCom.w; } }
 vec2 uv=octUv(vec3(r.x,y,r.z)); float ck=(y+.055*exp(-y*9.))/1.6; vec2 ua=octUv(vec3(r.x+uCGo.x*ck,y,r.z+uCGo.y*ck)), ub=octUv(vec3(r.x+uCGo.z*ck,y,r.z+uCGo.w*ck)); vec4 cl=vec4(0.); for(int i=0;i<4;i++){ vec2 o=(i==0?vec2(.4,1.2):i==1?vec2(1.2,-.4):i==2?vec2(-.4,-1.2):vec2(-1.2,.4))*(1./768.); cl+=mix(textureLod(tCA,ua+o,0.),textureLod(tCB,ub+o,0.),uCMix)*.25; } 
 // the peat burns in the north, where the marsh was: a smoky glow low over the roofs that lights the clouds from below, and brown air everywhere
 if(uPeat>.01){ float nt=clamp(-normalize(r.xz+vec2(1e-4)).y*.5+.5,0.,1.), fl=.88+.12*sin(uTime*.23)*sin(uTime*.37+1.), sm=texture2D(uNoise,vec2(atan(r.x,-r.z)*.55+uTime*.0012,y*.55-uTime*.0008)).g*.65+texture2D(uNoise,vec2(atan(r.x,-r.z)*1.7-uTime*.002,y*1.6-uTime*.002)).a*.35, k=uPeat*(1.-uDawn); vec3 gw=mix(vec3(.60,.125,.018),vec3(.34,.055,.012),smoothstep(0.,.35,y))*(.16+.84*nt*nt*nt); c=mix(c,c*vec3(.44,.32,.27)+vec3(.009,.0065,.006),k*.85); c+=gw*k*fl*(exp(-y*11.)*.85+exp(-y*3.2)*.30)*mix(.45,1.35,smoothstep(.30,.66,sm)); cl.rgb=mix(cl.rgb,dot(cl.rgb,vec3(.33))*vec3(.80,.54,.43)+gw*(1.-cl.a)*(.10+.34*exp(-y*3.)),k); }
 c=c*cl.a+cl.rgb;
 // lightning: a light behind the clouds. Thin places and edges let most of it through, thick ones glow dully round it
 if(uBolt.w>.002){ float a=1.-dot(r,uBolt.xyz), th=pow(max(cl.a,0.),.35), lu=dot(cl.rgb,vec3(.3,.5,.2)), n=texture2D(uNoise,uv*2.3).g*.6+texture2D(uNoise,uv*6.1).a*.4; float g=exp(-a*42.)*1.5+exp(-a*9.)*.55+exp(-a*2.2)*.10; c+=vec3(.62,.70,1.)*uBolt.w*g*(.10+1.1*th+2.4*lu)*mix(.35,1.35,smoothstep(.34,.66,n))*smoothstep(-.02,.07,r.y); }
 gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}
