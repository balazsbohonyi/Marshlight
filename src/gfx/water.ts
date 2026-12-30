import * as THREE from 'three';
import { U, NL } from './mat';
const NONE = new THREE.Vector4(0, 0, 1, 0), N = 320, SPAN = 44, CELL = SPAN / N;
/** A tile of open water: many sine waves whose lengths fit the tile. Red and green are the slope, blue the height. */
export function waveTile(S = 512) {
  let q = 77; const r = () => (q = q * 16807 % 2147483647) / 2147483647, W: number[][] = [];
  for (let i = 0; i < 46; i++) { const k = 2 + Math.pow(r(), 1.7) * 34, a = .6 + (r() - .5) * 2.5, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k), l = Math.hypot(x, y); if (l < 1.5) continue; W.push([x, y, r() * 6.283, Math.pow(l, -1.32)]); }
  const f = new Float32Array(S * S * 3); let ms = 0, mh = 0; const sn = new Float32Array(S), cs = new Float32Array(S); for (let i = 0; i < S; i++) { sn[i] = Math.sin(i / S * 6.283185); cs[i] = Math.cos(i / S * 6.283185); }
  for (const [x, y, p, a] of W) { const sp = Math.sin(p), cp = Math.cos(p); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const t = (((x * i + y * j) % S) + S) % S, s = sn[t] * cp + cs[t] * sp, c = cs[t] * cp - sn[t] * sp, k = (j * S + i) * 3; f[k] += a * x * c; f[k + 1] += a * y * c; f[k + 2] += a * (s + .35 * s * Math.abs(s)); } }
  for (let i = 0; i < f.length; i += 3) { ms = Math.max(ms, Math.abs(f[i]), Math.abs(f[i + 1])); mh = Math.max(mh, Math.abs(f[i + 2])); }
  const d = new Uint8Array(S * S * 4); for (let i = 0, k = 0; i < f.length; i += 3, k += 4) { d[k] = 127.5 + f[i] / ms * 127; d[k + 1] = 127.5 + f[i + 1] / ms * 127; d[k + 2] = 127.5 + f[i + 2] / mh * 127; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Foam: joined bubbles of three sizes. Red is lace (thin walls between cells), green is soft clumps. */
export function foamTile(S = 512) {
  let q = 4711; const r = () => (q = q * 16807 % 2147483647) / 2147483647, L = [[9, .5], [21, .32], [47, .18]].map(([n, a]) => ({ n, a, p: Float32Array.from({ length: n * n * 2 }, r) })), d = new Uint8Array(S * S * 4);
  for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k += 4) { let lace = 0, cl = 0; for (const { n, a, p } of L) { const x = i / S * n, y = j / S * n, X = x | 0, Y = y | 0; let m = 9, m2 = 9; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const o = (((Y + b + n) % n) * n + (X + c + n) % n) * 2, u = X + c + p[o] - x, v = Y + b + p[o + 1] - y, e = u * u + v * v; if (e < m) { m2 = m; m = e; } else if (e < m2) m2 = e; } m = Math.sqrt(m); m2 = Math.sqrt(m2); lace += a * Math.exp(-(m2 - m) * 5); cl += a * (1 - Math.min(1, m)); } d[k] = Math.min(255, lace * 300); d[k + 1] = Math.min(255, cl * 255); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Half width of the hull. Shared by the boat model, the wave maker and the dry inside of the boat. */
export const HULL = 'float hullW(float z){ float u=abs(z)/3.3; return .66*pow(max(0.,1.-pow(u,2.6)),.62)+.015; }';
/**
 * Live waves in a 44 m window that follows the boat. Red height, green speed, blue foam, alpha slow scum.
 * The hull pushes water aside as it moves, so bow wave, wake and pole rings are all the same water.
 */
export class Waves {
  a = this.rt(); b = this.rt(); ox = 1e9; oz = 0; acc = 0; drops: THREE.Vector4[] = []; px = 0; pz = 0; pa = 0; mat: THREE.ShaderMaterial; scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fresh = true;
  rt() { return new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); }
  constructor() {
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uSh: { value: new THREE.Vector2() }, uO: { value: new THREE.Vector3() }, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4() }, uD: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uSdf: U.uSdf, uSGrid: U.uSGrid, uNoise: U.uNoise, uTime: U.uTime, uFresh: { value: 1 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D t,uSdf,uNoise; uniform vec2 uSh; uniform vec3 uO,uSGrid; uniform vec4 uP,uQ,uD[4]; uniform float uFresh,uTime; ${HULL}
float hull(vec2 p,vec4 b){ vec2 q=p-b.xy, f=vec2(sin(b.z),cos(b.z)); float z=dot(q,f), x=dot(q,vec2(f.y,-f.x)); return smoothstep(.12,-.30,abs(x)-hullW(clamp(z,-3.3,3.3))*.9)*smoothstep(3.35,2.7,abs(z)); }
void main(){ if(uFresh>.5){ gl_FragColor=vec4(0.); return; } const float e=1./${N}.; vec2 u=v+uSh; vec2 p=uO.xy+v*uO.z; float sd=texture2D(uSdf,(p-uSGrid.xy)/uSGrid.z).r*25.5-12.; vec4 c=texture2D(t,u); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) c=vec4(0.);
 vec4 A=texture2D(t,u+vec2(e,0.)),B=texture2D(t,u-vec2(e,0.)),C=texture2D(t,u+vec2(0.,e)),D=texture2D(t,u-vec2(0.,e)); vec4 E=texture2D(t,u+e),F=texture2D(t,u-e),G=texture2D(t,u+vec2(e,-e)),H=texture2D(t,u+vec2(-e,e)); vec4 av=(A+B+C+D)*.2+(E+F+G+H)*.05;
 float h=c.r, w=c.g; w+=(av.r-h)*.40; w*=.9960; h+=w; h*=.9985; h=mix(h,av.r,.035);
 float now=hull(p,uP), was=hull(p,uQ); h+=(was-now)*.105*uP.w; h=mix(h,h*.6,now*.25);
 float fo=mix(c.b,av.b,.10), sc=mix(c.a,av.a,.05);
 for(int i=0;i<4;i++){ if(uD[i].w==0.) continue; float r=length(p-uD[i].xy)/uD[i].z; float g=exp(-r*r); h-=uD[i].w*g*(1.-r*r); fo+=abs(uD[i].w)*g*2.4; }
 float sp=clamp(uQ.w,0.,1.); vec2 q=p-uP.xy, f=vec2(sin(uP.z),cos(uP.z)); float z=dot(q,f), x=dot(q,vec2(f.y,-f.x)); float n=texture2D(uNoise,p*.9+uTime*.21).b, n2=texture2D(uNoise,p*.33-uTime*.13).g;
 float edge=exp(-pow((abs(x)-hullW(clamp(z,-3.3,3.3)))*7.,2.))*smoothstep(3.5,2.6,abs(z))*(.35+.65*smoothstep(1.5,3.2,z)); float stern=exp(-pow((z+3.45)*1.9,2.))*exp(-x*x*7.); fo+=(edge*.034+stern*.17)*sp*sp*smoothstep(.34,.60,n)*(.5+n2); fo+=smoothstep(.0035,.014,abs(w))*.017*smoothstep(.38,.60,n)*(1.-now);
 fo*=.9915-.007*smoothstep(.5,.35,n2); fo=min(fo,1.1); sc=max(sc*.9990,min(fo*.7,.6));
 float shore=smoothstep(-1.3,-.2,sd); h*=mix(.86,1.,shore); w*=mix(.80,1.,shore); vec2 b=min(v,1.-v); float rim=smoothstep(0.,.07,min(b.x,b.y)); h*=mix(.93,1.,rim); w*=mix(.9,1.,rim); gl_FragColor=vec4(clamp(h,-.5,.5),clamp(w,-.3,.3),fo,sc); }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  reset() { this.fresh = true; this.drops.length = 0; this.ox = 1e9; }
  drop(x: number, z: number, r: number, a: number) { if (this.drops.length < 12) this.drops.push(new THREE.Vector4(x, z, r, a)); }
  step(r: THREE.WebGLRenderer, dt: number, x: number, z: number, a: number, speed: number) {
    const u = this.mat.uniforms, sn = (v: number) => Math.round(v / CELL) * CELL - SPAN / 2; if (this.fresh) { this.px = x; this.pz = z; this.pa = a; } this.acc = Math.min(this.acc + dt, 4 / 60); const n = Math.floor(this.acc * 60 + 1e-4); if (!n && !this.fresh) return; this.acc -= n / 60; const au = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false;
    const jump = Math.hypot(x - this.px, z - this.pz) > 3; let da = a - this.pa; da = Math.atan2(Math.sin(da), Math.cos(da)); const m = Math.max(1, n), sx = this.px, sz = this.pz, sa = this.pa;
    for (let i = 1; i <= m; i++) { const k0 = (i - 1) / m, k1 = i / m, X = sx + (x - sx) * k1, Z = sz + (z - sz) * k1, ox = sn(X), oz = sn(Z); u.uFresh.value = this.fresh || Math.abs(ox - this.ox) > SPAN ? 1 : 0; u.uSh.value.set((ox - this.ox) / SPAN, (oz - this.oz) / SPAN); this.ox = ox; this.oz = oz; u.uO.value.set(ox, oz, SPAN); u.uP.value.set(X, Z, sa + da * k1, jump ? 0 : 1); u.uQ.value.set(sx + (x - sx) * k0, sz + (z - sz) * k0, sa + da * k0, Math.min(1.15, speed / 5.5)); for (let d = 0; d < 4; d++) { const q = this.drops.shift(); u.uD.value[d].copy(q ?? NONE); } u.t.value = this.a.texture; r.setRenderTarget(this.b); r.render(this.scene, this.cam); const t = this.a; this.a = this.b; this.b = t; this.fresh = false; }
    this.px = x; this.pz = z; this.pa = a; r.autoClear = au; r.shadowMap.autoUpdate = sh; U.tWv.value = this.a.texture; U.uWv.value.set(this.ox, this.oz, SPAN);
  }
}
/** Mirrored scene, murk, moon glitter, foam and algae. The space inside the hull stays dry. */
export function waterMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, tR: { value: null }, tRD: { value: null }, uVP: { value: new THREE.Matrix4() }, uRRow: { value: new THREE.Vector4() }, uRInv: { value: new THREE.Vector2() }, uRon: { value: 1 }, tWave: { value: waveTile() }, tFoam: { value: foamTile() } } as any,
    vertexShader: 'varying vec3 vP; uniform float uWater; void main(){ vec4 w=modelMatrix*vec4(position,1.); w.y=uWater; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `precision highp sampler2DShadow; varying vec3 vP; uniform float uTime,uWater,uDawn,uRon; uniform sampler2D tR,tRD,uNoise,uLit,uSdf,tWave,tWv,tFoam; uniform sampler2DShadow tSh; uniform mat4 uVP,uSM,uHullInv; uniform vec4 uL[${NL}],uRRow; uniform vec3 uLC[${NL}],uGrid,uSGrid,uMoonDir,uMoonCol,uAmb,uWv; uniform vec2 uRInv; ${HULL}
void main(){ { vec3 q=(uHullInv*vec4(vP,1.)).xyz; if(abs(q.z)<3.27){ float lift=pow(abs(q.z)/3.3,3.2)*.42, k=clamp((q.y-(-.17+lift))/(.47+lift*.15),0.,1.); if(abs(q.x)<hullW(q.z)*mix(.78,1.,k)-.012) discard; } }
 vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 p=vP.xz; float sd=texture2D(uSdf,(p-uSGrid.xy)/uSGrid.z).r*25.5-12.; if(sd<-3.2) discard;
 // slopes: three layers of drifting waves, a light wind that comes and goes, then the live waves near the boat
 vec3 w1=texture2D(tWave,p*.090+uTime*vec2(.0105,.0060)).rgb-.5, w2=texture2D(tWave,p.yx*.215+uTime*vec2(-.017,.021)).rgb-.5, w3=texture2D(tWave,p*.61+uTime*vec2(.047,-.031)).rgb-.5; float gust=smoothstep(.36,.66,texture2D(uNoise,p*.012+uTime*vec2(.006,.003)).a), calm=mix(.55,1.15,gust)*smoothstep(-1.2,1.5,sd);
 vec2 g=(w1.rg*.34+w2.gr*.24+w3.rg*(.10+.20*gust))*calm; float cr=w1.b*.6+w2.b*.4; vec2 wu=(p-uWv.xy)/uWv.z; vec4 wv=vec4(0.); vec2 wg=vec2(0.); { vec2 b=min(wu,1.-wu); float rim=smoothstep(0.,.06,min(b.x,b.y)); if(rim>0.){ const float e=1./${N}.; wv=texture2D(tWv,wu)*rim; wg=vec2(texture2D(tWv,wu+vec2(e,0.)).r-texture2D(tWv,wu-vec2(e,0.)).r,texture2D(tWv,wu+vec2(0.,e)).r-texture2D(tWv,wu-vec2(0.,e)).r)*rim/${(CELL * 2).toFixed(5)}; } } g+=wg*1.9;
 float fade=1./(1.+dist*.020); vec3 N=normalize(vec3(-g.x*fade,1.,-g.y*fade)); float nv=clamp(dot(N,V),0.,1.), F=.022+.978*pow(1.-nv,5.);
 float sh=1.; { vec4 sc=uSM*vec4(vP+vec3(0.,.05,0.),1.); if(all(lessThan(abs(sc.xyz-.5),vec3(.495)))) sh=(texture(tSh,vec3(sc.xy,sc.z-.001))+texture(tSh,vec3(sc.xy+vec2(.0009,.0006),sc.z-.001))+texture(tSh,vec3(sc.xy-vec2(.0006,.0010),sc.z-.001)))/3.; } vec3 M=uMoonCol*sh;
 vec4 c=uVP*vec4(p.x,uWater,p.y,1.); vec2 uv=c.xy/c.w*.5+.5; uv+=vec2(N.x,N.z*1.6)*.40*(.35+1./(1.+dist*.12)); uv=clamp(uv,.002,.998); vec3 R=vec3(0.); float ws=0.; for(int i=0;i<3;i++){ float k=float(i); R+=min(texture2D(tR,uv+vec2(0.,(k-.6)*.0050*(1.+dist*.05))).rgb,vec3(9.))*(1.-k*.2); ws+=1.-k*.2; } R/=ws;
 float rz=texture2D(tRD,uv).r*2.-1.; vec2 rq=(uv*2.-1.)*uRInv; float rd=uRRow.w/min(-1e-5,rz-dot(uRRow.xy,rq)+uRRow.z); rd=rd<0.?400.:rd; vec4 lg=texture2D(uLit,(p-uGrid.xy)/uGrid.z); vec3 RD=reflect(-V,vec3(0.,1.,0.)); float fg=exp(-min(max(rd-dist,0.),11./max(RD.y,.05))*(.0025+.030*pow(lg.r,1.25)*(1.-uDawn))); R=mix(uMoonCol*.10+uAmb*.35,R,fg)*uRon;
 // murky green water: light scatters back out of it, more through the thin crests
 float depth=max(0.,(sd+1.0)*.62), op=1.-exp(-depth*2.3); vec3 E=uAmb*1.1+M*max(uMoonDir.y,0.)*2.2, sp=vec3(0.); for(int i=0;i<${NL};i++){ vec3 d=uL[i].xyz-vP; float r2=dot(d,d), Rr=uL[i].w; if(r2>Rr*Rr) continue; float at=pow(1.-r2/(Rr*Rr),2.)/(r2+1.); vec3 l=d*inversesqrt(r2); E+=uLC[i]*at*max(l.y+.15,0.); vec3 H=normalize(l+V); float nh=max(dot(N,H),0.); sp+=uLC[i]*at*(pow(nh,900.)*9.+pow(nh,140.)*.55)*(.2+F); }
 float silt=texture2D(uNoise,p*.028+vec2(uTime*.002,0.)).a, back=pow(clamp(dot(V,-normalize(uMoonDir*vec3(1.,.2,1.))),0.,1.),4.); vec3 tint=mix(vec3(.050,.098,.088),vec3(.105,.128,.078),smoothstep(.40,.62,silt)); tint=mix(tint,vec3(.17,.16,.105),smoothstep(1.4,-.6,sd)*.6); float crest=smoothstep(.02,.30,cr*calm+wv.r*3.); vec3 body=tint*E*(.95+1.0*crest+clamp(wv.r*9.,-.4,1.2))+M*vec3(.05,.13,.105)*crest*(back*1.4+.12);
 vec3 mh=normalize(uMoonDir+V); float md=max(dot(N,mh),0.); sp+=M*(pow(md,1100.)*7.+pow(md,190.)*.55);
 // foam: churned by the boat, washed up at the banks, and long rafts drifting with the current
 vec4 F1=texture2D(tFoam,p*.33+N.xz*.10+uTime*.004), F2=texture2D(tFoam,p.yx*.87-uTime*.006); float lace=max(F1.r,F2.r*.8)*.62+F1.g*.38, big=texture2D(uNoise,p*.30-uTime*.01).g; float web=1.-smoothstep(.0,.17,abs(texture2D(uNoise,p*.52+N.xz*.1).g-texture2D(uNoise,p*.47+.37+uTime*.004).g)); float f0=wv.b*1.25+wv.a*.30*web;
 float lap=sin(uTime*.8+big*9.)*.12, wash=exp(-pow((sd+.62+lap)*3.4,2.))*.85+exp(-pow((sd+.05+lap*2.)*2.2,2.))*.38*web; float dr=texture2D(uNoise,p*vec2(.021,.017)+uTime*vec2(.0035,.0015)+w1.rg*.02).a, raft=smoothstep(.60,.70,dr)*web*.60; float fm=max(f0,max(wash*smoothstep(.36,.60,big+lace*.2),raft)); float foam=smoothstep(.78-fm*.70,1.02-fm*.55,lace)*smoothstep(.02,.20,fm); foam=max(foam*(.35+.65*big),fm*fm*.12); foam=clamp(foam,0.,.72)*mix(1.,.55,smoothstep(20.,70.,dist)); vec3 fc=vec3(.44,.49,.45)*(E*.62+M*.62);
 // thin algae in still corners, broken up by the boat
 float still=smoothstep(3.4,-.4,sd)*(1.-gust*.5), al=texture2D(uNoise,p*.045+.2).a*.62+texture2D(uNoise,p*.21+w1.rg*.05).a*.38, W=smoothstep(.60,.72,al+still*.17-wv.b*.6-wv.a*.35-abs(wv.r)*2.)*(.55+.45*smoothstep(.35,.62,texture2D(uNoise,p*2.1).b)); vec3 weed=mix(vec3(.10,.15,.035),vec3(.20,.24,.07),texture2D(uNoise,p*1.1).g)*E*.75;
 vec3 col=R*F*1.08+sp+body*(1.-F)*op; float a=max(F,op); col=mix(col,weed+R*F*.35,W*.8); a=mix(a,1.,W*.8); col=mix(col,fc,foam*.84); a=mix(a,1.,foam*.84); float s=smoothstep(-2.4,-1.,sd); gl_FragColor=vec4(col*s,a*s); }` });
}
