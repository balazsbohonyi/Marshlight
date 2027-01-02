import * as THREE from 'three';
export const NL = 8; // 7 lamps from a fixed pool + the boat lantern (last). The count never changes, so shaders never recompile.
export const U: Record<string, THREE.IUniform> = {
  uTime: { value: 0 }, uWater: { value: 0 }, uDawn: { value: 0 }, uAlb: { value: null }, uNrm: { value: null }, uArm: { value: null }, uNoise: { value: null }, uN3: { value: null }, uLit: { value: null }, uSdf: { value: null },
  uGrid: { value: new THREE.Vector3() }, uSGrid: { value: new THREE.Vector3() }, uL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 1)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uMoonDir: { value: new THREE.Vector3(.4, .6, .3).normalize() }, uMoonCol: { value: new THREE.Vector3(.3, .4, .6) }, uDbg: { value: new THREE.Vector4(1, 1, 1, 1) }, uBoat: { value: new THREE.Vector4() },
  tCA: { value: null }, tCB: { value: null }, tSkN: { value: null }, tSkD: { value: null }, uCMix: { value: 0 }, /** how far the wind has carried the clouds since each of the two pictures was drawn */ uCGo: { value: new THREE.Vector4() }, uVeil: { value: 1 }, /** the drifting waves, and the light they throw on the bed */ tWave: { value: null }, tCaus: { value: null }, tWv: { value: null }, uWv: { value: new THREE.Vector3(1e6, 1e6, 1) }, uHullInv: { value: new THREE.Matrix4() }, /** the small shadow maps of near.ts: the boat against the moon, the man against the lantern, and where the lantern is */ tBm: { value: null }, tBc: { value: null }, uBm: { value: new THREE.Matrix4() }, tBl: { value: null }, uBl: { value: new THREE.Matrix4() }, uBp: { value: new THREE.Vector3() }, tSh: { value: null }, uSM: { value: new THREE.Matrix4() }, uAmb: { value: new THREE.Vector3(.06, .08, .11) }, uLite: { value: 0 }, uPix: { value: .0015 }, uRain: { value: new THREE.Vector4(0, 0, 1, 0) }, uDamp: { value: 0 }, /** squalls: how far they have travelled over the noise, and how far a drop is blown sideways per metre of fall */ uGust: { value: new THREE.Vector4() }, /** the boat from straight above, for drops that land in it */ tTop: { value: null }, uTop: { value: new THREE.Matrix4() }, uOver: { value: 0 }, /** 1 while the peat burns: red horizon, brown smoke */ uPeat: { value: 0 }, /** lightning behind the clouds: direction and strength */ uBolt: { value: new THREE.Vector4(0, 1, 0, 0) }, uCom: { value: new THREE.Vector4(0, 1, 0, 0) }, uComT: { value: new THREE.Vector4(1, 0, 0, .3) }, uMoonSky: { value: new THREE.Vector3(.37, .46, .62) }, /** where the moon or the sun really is. uMoonDir is where the strongest light comes from, and a flash of lightning takes that over */ uSkyDir: { value: new THREE.Vector3(.4, .6, .3).normalize() },
};
/** The shower: middle, radius, strength. rainAt gives how hard it rains at a place, 0 to 1. */
export const RAIN = 'uniform vec4 uRain; float rainAt(vec2 p){ return uRain.w*(1.-smoothstep(.55,1.,length(p-uRain.xy)/uRain.z)); }';
/** Rain never falls evenly: bands of it, some 30 m wide, run over the town with the wind. Multiplies rainAt. Needs uNoise. */
export const SQUALL = 'uniform vec4 uGust; float squall(vec2 p){ return .40+.95*smoothstep(.40,.64,textureLod(uNoise,p*.0075-uGust.xy,1.).a); }';
/** Air between the eye and far things: they lose colour and contrast and turn blue-grey. l is metres, mu how far the view points at the light. */
export const HAZE = 'vec3 haze(vec3 c,float l,float mu,vec3 amb,vec3 sun,float dawn,float k){ float h=1.-exp(-pow(l*k*mix(.0036,.0046,dawn),1.25)), lu=dot(c,vec3(.2126,.7152,.0722)); h*=1.-.75*smoothstep(.45,2.5,lu); vec3 air=amb*mix(vec3(.50,.54,.56),vec3(.60,.76,.98),dawn)+sun*pow(max(mu,0.),5.)*mix(.05,.16,dawn); return mix(mix(c,vec3(lu),.60*h),air,.62*h); }';
/** Moonlight behind the boat: its outline seen from the moon, blurred by reading a small mip level. One read, because water, ground, walls and fog all ask in every pixel. They lie behind the boat, so no depth is compared; a sharp edge would also let the pole draw a hard line across the canal. */
export const BOATSH = 'uniform sampler2D tBc; uniform mat4 uBm; float boatMoon(vec3 p){ vec3 c=(uBm*vec4(p,1.)).xyz; vec2 d=abs(c.xy-.5); return 1.-textureLod(tBc,c.xy,3.3).a*smoothstep(.40,.55,c.z)*step(max(d.x,d.y),.48); }';
/** Aboard the shadow is exact: is anything in the boat between this place and the moon? */
const ABOARDSH = 'precision highp sampler2DShadow; uniform sampler2DShadow tBm; uniform mat4 uBm; float boatMoon(vec3 p){ vec3 c=(uBm*vec4(p,1.)).xyz; c.z=min(c.z-.0008,.9999); float s=0.; for(int i=0;i<5;i++){ float a=float(i)*2.39996, l=.0034*sqrt((float(i)+.5)*.2); s+=textureLod(tBm,c+vec3(cos(a)*l,sin(a)*l,.0),0.); } return s*.2; }';
/** The same for the man and the lantern. */
const MANSH = 'precision highp sampler2DShadow; uniform sampler2DShadow tBl; uniform mat4 uBl; uniform vec3 uBp; float manLamp(vec3 p){ vec4 q=uBl*vec4(p,1.); if(q.w<.5) return 1.; vec3 c=q.xyz/q.w; if(c.z<0.||abs(c.x-.5)>.497||abs(c.y-.5)>.497) return 1.; c.z=min(c.z,.9999); const float e=.0016; return (textureLod(tBl,c,0.)*2.+textureLod(tBl,c+vec3(e,e*.4,0.),0.)+textureLod(tBl,c+vec3(-e*.4,e,0.),0.)+textureLod(tBl,c+vec3(-e,-e*.4,0.),0.)+textureLod(tBl,c+vec3(e*.4,-e,0.),0.))/6.; }';
/** Adds both to the lights of a standard material. If three.js renames something here it has to fail loudly, or the boat loses its shadows unnoticed. */
function nearShadows(chunk: string, P: string, N: string) { for (const [a, b] of [['getShadow( directionalShadowMap', `boatMoon(${P}+normalize(${N})*.012)*`], ['getPointShadow( pointShadowMap', `manLamp(${P}+normalize(${N})*.012+normalize(uBp-${P})*.02)*`]]) { if (!chunk.includes(a)) throw new Error('three.js changed: no ' + a); chunk = chunk.replace(a, b + a); } return chunk; }
const COMMON = /* glsl */`
uniform float uTime,uWater,uDawn,uDamp; uniform sampler2D uNoise,uLit; uniform vec3 uGrid; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}]; uniform vec3 uMoonDir,uMoonCol; uniform vec3 uAmb; uniform vec4 uDbg;`;
/** three.js works out the full light of every lamp for every pixel. Lamps out of reach add nothing, so skip them. */
const NEARLIT = THREE.ShaderChunk.lights_fragment_begin.replace(/(\n\s*)RE_Direct\(/g, '$1if ( directLight.visible ) RE_Direct('), TOWNLIT = nearShadows(NEARLIT, 'vWP', 'vWN');
/** One material for walls, roofs, ground, wood and stone. aM = layer A, layer B, kind, seed. aC = tint, baked occlusion. aW = window cells or canal distance. */
export function townMaterial(o: { side?: THREE.Side; fade?: THREE.Vector4; far?: [number, number] } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: o.side ?? THREE.FrontSide });
  m.defines = { USE_UV: '' }; if (o.fade) m.defines.FADE = ''; if (o.far) Object.assign(m.defines, { FAR: '', FAR0: o.far[0], FAR1: o.far[1] }); const uF = { value: o.fade ?? null };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); if (o.fade) s.uniforms.uFade = uF;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
#ifdef FADE
uniform vec4 uFade; varying float vK;
#endif
attribute vec4 aM,aC; attribute vec2 aW,aUv; flat varying vec4 vM; centroid varying vec4 vC; varying vec2 vW,vU; varying vec3 vWP,vWN;`).replace('#include <project_vertex>', `#include <project_vertex>
vec4 wp_=vec4(transformed,1.); vec3 wn_=objectNormal;
#ifdef USE_INSTANCING
 wp_=instanceMatrix*wp_; wn_=mat3(instanceMatrix)*wn_;
#ifdef FADE
 vK=smoothstep(uFade.z,uFade.w,distance(instanceMatrix[3].xz,cameraPosition.xz));
#endif
#endif
vWP=(modelMatrix*wp_).xyz; vWN=normalize(mat3(modelMatrix)*wn_); vM=aM; vC=aC; vW=aW; vU=aUv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray uAlb,uNrm,uArm; ${COMMON} ${BOATSH} ${MANSH}
#ifdef FADE
varying float vK;
#endif
flat varying vec4 vM; centroid varying vec4 vC; varying vec2 vW,vU; varying vec3 vWP,vWN;
float gRough, gMetal; vec3 gN; float gAO; vec3 gEm; uniform float uLite; float nLod;
// A texture read that needs derivatives makes the compiler run a branch for every pixel. Inside branches the mip level is therefore given by hand.
vec4 nq(vec2 u,float s){ return textureLod(uNoise,u,nLod+log2(s)); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float lscale(float l){ return l<2.5?.38 : l<3.5?.5 : l<5.5?.42 : l<6.5?.55 : l<7.5?.45 : l<8.5?.36 : l<9.5?.6 : l<11.5?.3 : l<12.5?.24 : l<13.5?.34 : l<14.5?.55 : l<15.5?.3 : l<16.5?.4 : .5; }
mat3 frame(vec3 N,vec3 p,vec2 uv){ vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv); vec3 e=cross(b,N),f=cross(N,a); vec3 T=e*c.x+f*d.x,B=e*c.y+f*d.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); return mat3(T*m,B*m,N); }`)
      .replace('#include <map_fragment>', `
#ifdef FAR
if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<smoothstep(float(FAR0),float(FAR1),distance(vWP.xz,cameraPosition.xz))) discard;
#endif
#ifdef FADE
if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<vK) discard;
#endif
vec3 V_=normalize(cameraPosition-vWP), NG=normalize(vWN); if(!gl_FrontFacing) NG=-NG; vec2 U0=vU; gMetal=0.; vec3 px_=dFdx(vWP), py_=dFdy(vWP), lp=vec3(vU,vW.x), ln=abs(cross(dFdx(lp),dFdy(lp))); vec2 dW=fwidth(vW); nLod=log2(sqrt(length(px_)*length(py_))*float(textureSize(uNoise,0).x)+1e-6); if(vM.z>6.5&&vM.z<8.5){ U0=ln.y>max(ln.x,ln.z)?lp.xz:ln.x>ln.z?lp.zy:lp.xy; } mat3 TB=frame(NG,vWP,U0);
vec2 nuv=abs(NG.y)>.6?vWP.xz:vec2(vWP.x*.8+vWP.z*.9,vWP.y); vec4 nz=texture2D(uNoise,nuv*.045), nf=texture2D(uNoise,nuv*.21);
float la=vM.x, lb=vM.y, kind=vM.z, wr=fract(vM.w), seed=floor(vM.w); if(wr<.005) wr=1.; vec2 ua=U0*lscale(la), ub=U0*lscale(lb); gEm=vec3(0.); vec2 gx_=dFdx(U0), gy_=dFdy(U0);
vec3 A=texture(uAlb,vec3(ua,la)).rgb, An=texture(uNrm,vec3(ua,la)).xyz*2.-1., Ar=texture(uArm,vec3(ua,la)).rgb;
float over=vWP.y-uWater, w, wallK=step(la,2.5)*step(abs(NG.y),.6), age=(.6+.4*h21(vec2(seed,3.7)))*mix(.16,1.,wr); vec3 tint=vC.rgb; if(la<2.5){ vec3 flat_=textureLod(uAlb,vec3(ua,la),9.).rgb, mac=textureGrad(uAlb,vec3(ua*.23+.37,la),gx_*.0874,gy_*.0874).rgb; A=flat_*mix(vec3(1.),A/flat_,mix(.10,.80,wr*wr))*mix(vec3(1.),mac/flat_,mix(.26,.55,wr))*mix(1.,.74+.52*nz.a,mix(.35,1.,wr))*1.55; An.xy*=1.05; }
{ // painted surface over the material underneath: worn low down, at edges and in patches
  w=nz.a*.8+nf.g*.3+(nf.b-.5)*.06-.777-.15*(1.-wr)+.055*age*wallK+.17*exp(-max(over,0.)*.6); float rim=0.;
  if(lb!=la&&w>-.156&&uLite<.5){ float sb=lscale(lb); vec2 bx=gx_*sb,by=gy_*sb; vec3 Bc=textureGrad(uAlb,vec3(ub,lb),bx,by).rgb, Bn=textureGrad(uNrm,vec3(ub,lb),bx,by).xyz*2.-1., Br=textureGrad(uArm,vec3(ub,lb),bx,by).rgb; w+=dot(Bc,vec3(.33))*.12; rim=wallK*smoothstep(-.035,.0,w)*smoothstep(.055,.012,w); w=smoothstep(.0,mix(.16,.045,wallK*wr),w); w*=uDbg.w*mix(.5,1.,wr); rim*=wr; A=mix(A*tint,Bc,w)*(1.-.45*rim); An=mix(An,Bn,w); Ar=mix(Ar,Br,w); } else { A*=tint; w=0.; }
  if(wallK>.5){ // rain streaks, hairline cracks, rising damp
   float along=vU.x+seed*3.1, st=nq(vec2(along*.19,vU.y*.010+.3),.12).g*.6+nq(vec2(along*.61,vU.y*.021),.4).b*.4; st=smoothstep(.47,.74,st)*(.35+.65*nz.g)*age; A=mix(A,A*vec3(.42,.39,.33),st*.85);
   if(uLite<.5){ vec2 cu=nuv*vec2(.10,.055)+(nf.rg-.5)*.075+(nz.bg-.5)*.05; float ck=abs(nq(cu,.08).g-.5), c2=abs(nq(cu*1.9+.31,.15).g-.52); float cr=max(smoothstep(.008,.001,ck)*smoothstep(.57,.66,nz.a),smoothstep(.008,.001,c2)*smoothstep(.62,.72,nz.r)*.8)*(1.-w); cr*=smoothstep(.35,.95,wr); A*=1.-.62*cr*age; Ar.r*=1.-.4*cr; }
   float dl=over+(nz.r-.5)*2.6+(nf.g-.5)*.9, damp=smoothstep(2.7,.5,dl)*age; A=mix(A,A*vec3(.46,.50,.40),damp*.9); A*=1.+.22*smoothstep(.35,.0,abs(dl-2.75))*age; Ar.g=mix(Ar.g,.55,damp*.6); }
  if(kind>1.5&&kind<2.5){ // rubble: rough stones of every size, set in wide mortar
   vec2 q=vU*vec2(1.55,1.75)+(nf.rg-.5)*.5, ip=floor(q), fp=fract(q), mr=vec2(0.), mg=vec2(0.); float md=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), o=vec2(h21(ip+g+seed),h21(ip+g+seed+17.3))*.8+.1, r=g+o-fp; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
   float ed=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(i,j), o=vec2(h21(ip+g+seed),h21(ip+g+seed+17.3))*.8+.1, r=g+o-fp; if(dot(mr-r,mr-r)>1e-5) ed=min(ed,dot(.5*(mr+r),normalize(r-mr))); }
   float id=h21(ip+mg+3.1), jt=smoothstep(.015,.07,ed+(nf.b-.5)*.05); vec3 st=A*mix(mix(vec3(.62,.60,.58),vec3(1.12,1.0,.84),id),vec3(.98,.70,.52),step(.80,h21(ip+mg+9.7))*.7); A=mix(vec3(.30,.27,.23)*(.6+.6*nf.g),st,jt); An.xy+=-normalize(mr+1e-4)*smoothstep(.22,.03,ed)*jt*.75; Ar.r*=mix(.45,1.,jt); }
  if(kind>3.5&&kind<4.5){ // clean metal. lb: 0 brass, 1 bright tin sheet, 2 black sheet, 3 rusty iron. Sheets are laid in strips with folded seams
   float sheet=step(.5,lb)*step(lb,2.5), gr=nq(vU*vec2(.35,.05)+seed*.1,.35).g*.6+nf.g*.4, dirt=smoothstep(.50,.78,gr)*(.35+.65*wr); vec2 f=vec2(fract(vU.x/.62),fract(vU.y/1.7+.5*mod(floor(vU.x/.62),2.))); float dx=min(f.x,1.-f.x)*.62, dy=min(f.y,1.-f.y)*1.7, fw=length(gx_)+length(gy_), sx=smoothstep(.030+fw,.008,dx)*sheet, sy=smoothstep(.022+fw,.006,dy)*sheet, id=h21(vec2(floor(vU.x/.62),floor(vU.y/1.7+.5*mod(floor(vU.x/.62),2.)))+seed);
   A=tint*(.92+.16*mix(.5,id,sheet))*(1.-.45*dirt)*(1.-.30*max(sx,sy)); An=normalize(vec3((nz.xy-.5)*.16+(nf.xy-.5)*.10+vec2((f.x<.5?-1.:1.)*sx*.55+(id-.5)*(lb<1.5?.018:.05)*sheet,(f.y<.5?-1.:1.)*sy*.35),1.)); float rust=lb>2.5?.10+.62*smoothstep(.44,.70,nf.a*.6+nz.g*.5):smoothstep(.70,.80,nf.a*.55+nz.r*.5)*wr*.8*step(1.5,lb); A=mix(A,vec3(.125,.062,.034)*(.6+.8*nf.b),rust); Ar=vec3(1.,lb<.5?.24+.22*nf.b:lb<1.5?.30+.26*nf.b*nz.g*2.:.42+.2*nf.b,0.); Ar.g=mix(Ar.g+dirt*.22,.88,rust); gMetal=(lb>1.5&&lb<2.5?.55:.92)*(1.-rust*.9)*(1.-dirt*.35); }
  if(uLite<.5){ // close to the eye: grain, fine scratches and dust, so no surface is ever smooth plastic
   float nr=smoothstep(17.,4.,distance(vWP,cameraPosition)); if(nr>.01){ vec2 q=U0; float g0=nq(q*2.7,2.7).b, g1=nq(q*2.7+vec2(.0045,0.),2.7).b, g2=nq(q*2.7+vec2(0.,.0045),2.7).b; An.xy+=vec2(g0-g1,g0-g2)*nr*(gMetal>.3?1.6:4.2); A*=mix(1.,.84+.32*g0,nr);
    float sc=0., pw=length(gx_)+length(gy_); for(int i=0;i<2;i++){ vec2 c=q*(i==0?2.9:5.3)+float(i)*7.7, ci=floor(c), cf=fract(c)-.5; float r1=h21(ci+seed), an=(r1-.5)*(i==0?1.1:3.1)+(la>5.5&&la<6.5?0.:.8); vec2 dr=vec2(sin(an),cos(an)); cf-=(vec2(h21(ci+5.1),h21(ci+9.3))-.5)*.35; float al=dot(cf,dr), ac=dot(cf,vec2(dr.y,-dr.x)), ln_=.10+.26*h21(ci+2.2), wd=max(.0016,pw*.55)*(i==0?2.9:5.3); sc=max(sc,step(.45,h21(ci+13.7))*smoothstep(wd,wd*.3,abs(ac+al*al*(r1-.5)*.5))*smoothstep(ln_,ln_*.5,abs(al))*min(1.,.0022/max(pw,.0016)+.25)); } sc*=nr*mix(.45,1.,wr); bool hard=gMetal>.3; A=hard?mix(A,A*1.5+.03,sc*.7):la>5.5&&la<6.5?mix(A,A*1.35+.012,sc*.6):A*(1.-.32*sc); Ar.g=clamp(Ar.g+(hard?-.12:.06)*sc+(g0-.5)*.16*nr,.06,1.); } }
  if(kind>9.5){ float cy=fract(vU.y/.46), gv=smoothstep(.0,.045,min(cy,1.-cy)); A*=mix(.62,1.,gv)*mix(.93,1.08,step(1.,mod(vU.y/.46,2.))); An.y+=(1.-gv)*(cy<.5?-.7:.7); }
  if(kind>5.5&&kind<6.5){ vec2 b=vU/vec2(.86,.44); b.x+=step(1.,mod(floor(b.y),2.))*.5; vec2 f=fract(b), e=min(f,1.-f)*vec2(.86,.44); float ed=min(e.x,e.y), jt=smoothstep(.012,.028,ed), fc=smoothstep(.045,.085,ed), id=h21(floor(b)); float worm=nq(vU*1.5+id*3.,1.5).b, w2=nq(vU*2.7+id,2.7).g; A*=(.72+.5*id)*mix(.28,1.,jt)*mix(1.12,.62+.75*smoothstep(.38,.62,worm*.6+w2*.4),fc); vec2 gr=vec2(nq(vU*1.5+id*3.+vec2(.004,0.),1.5).b-worm,nq(vU*1.5+id*3.+vec2(0.,.004),1.5).b-worm); An.xy-=gr*fc*5.; vec2 sg=(step(.5,f)*2.-1.)*(e.x<e.y?vec2(1.,0.):vec2(0.,1.)); An.xy+=sg*(smoothstep(.085,.045,ed)*smoothstep(.02,.045,ed)*.8); Ar.r*=mix(.35,1.,jt); }
  if(kind>6.5&&kind<7.5){ vec2 b=U0/vec2(1.55,.92); b.x+=step(1.,mod(floor(b.y),2.))*.42; vec2 f=fract(b), e=min(f,1.-f)*vec2(1.55,.92); float ed=min(e.x,e.y)+(nf.b-.5)*.010, jt=mix(.62,1.,smoothstep(.002,.016,ed)); float str=nq(vec2(U0.x*.55,U0.y*.035),.4).g, pit=nq(U0*1.9,1.9).b; A*=mix(vec3(.80,.80,.72),vec3(1.12,1.08,.98),smoothstep(.34,.62,str*.6+nz.g*.4))*(.93+.14*h21(floor(b)+3.))*jt*mix(.72,1.,smoothstep(.26,.40,pit)); Ar.r*=mix(.4,1.,jt)*mix(.7,1.,smoothstep(.26,.40,pit)); }
  if(kind>7.5&&kind<8.5){ float g=dot(Ar,vec3(.33)); vec3 br=tint*(.75+.5*nf.g); float pat=smoothstep(.52,.72,nz.a+nf.r*.25-.1)*smoothstep(.35,.95,1.-vC.a+.25*nf.g); A=mix(br,vec3(.17,.27,.21),pat*.45); An=normalize(vec3((nf.xy-.5)*.7,1.)); Ar=vec3(1.,mix(.36,.62,nf.b)+pat*.25,0.); gMetal=.85*(1.-pat*.8); }
  if(kind>8.5&&kind<9.5){ A=tint*(.6+.8*nf.g); An=normalize(vec3((nf.xy-.5)*.10,1.)); vec2 q=abs(fract(vec2(vU.x+vU.y*.6,vU.x-vU.y*.6)*2.6)-.5); float lead=smoothstep(.46,.485,max(q.x,q.y)); A=mix(A,vec3(.03),lead); Ar=vec3(1.,mix(.09,.7,lead),0.); float lw=textureLod(uLit,(vWP.xz-uGrid.xy)/uGrid.z,0.).g; gEm+=mix(vec3(1.,.42,.12),vec3(.9,.62,.30),nf.r)*(1.-lead)*smoothstep(.15,.9,lw)*(.25+.5*nz.g)*(1.-uDawn); }
}
float AOv=vC.a;
// moss and the tide line left by the marsh
float band=over+(nz.g-.5)*.9+(nf.b-.5)*.25, moss=uDbg.w*smoothstep(1.35,.35,band)*smoothstep(.36,.62,nf.a+nz.r*.25); A=mix(A,vec3(.045,.075,.018)*(.6+nf.b),moss*.8); An=normalize(mix(An,vec3((nf.xy-.5)*1.6,1.),moss*.7));
if((la>3.5&&la<5.5)&&NG.y>.25&&NG.y<.985){ float ms=smoothstep(.50,.68,nz.a*.7+nf.a*.45-.04); A=mix(A*(.62+.6*nz.g),vec3(.050,.062,.026)*(.6+nf.b*.9),ms*.75); An.xy*=1.5; } float wet=smoothstep(.95,.0,band)*.9; wet=max(wet,(over>3.?.1:.3)*(1.-uDawn*.8)*smoothstep(.5,.9,NG.y)); if(uDamp>.01&&over>.0){ float run=wallK*smoothstep(.40,.66,nq(vec2(vU.x*.55,vU.y*.028),.4).g*.7+nf.g*.35); wet=max(wet,uDamp*mix(.16+.55*run,.64,smoothstep(.05,.45,NG.y))*(.75+.5*nz.g)); } A*=mix(1.,.42,wet); gRough=mix(Ar.g,.13,wet*.85); gRough=mix(gRough,.75,moss*(1.-wet*.6)); gAO=Ar.r*AOv;
vec3 tn=normalize(vec3(An.xy*1.25*uDbg.x,An.z));
if(kind>.5&&kind<1.5||kind>2.5&&kind<3.5){ // windows: glass set back in the wall, seen with parallax
  bool goth=kind>2.; vec3 vt=vec3(dot(V_,TB[0]),dot(V_,TB[1]),dot(V_,TB[2])); vec2 cell=floor(vW), f=fract(vW)-.5;
  vec2 hs=goth?vec2(.17,.34):vec2(.2,.29); float up=smoothstep(.0,.1,vW.y)*step(vW.y,floor(vW.y)+1.); vec2 q=f-vec2(0.,goth?-.02:.02);
  float ex=q.y>hs.y*.35&&goth?hs.x*sqrt(max(0.,1.-pow((q.y-hs.y*.35)/(hs.y*.65),2.))):hs.x; float dx=ex-abs(q.x), dy=hs.y-abs(q.y), in_=min(dx*2.7,dy*3.1); float px=(dx*2.7<dy*3.1?dW.x*2.7:dW.y*3.1)+1e-4, open=smoothstep(-px,px,in_);
  float frameOut=smoothstep(-px,px,in_+.16)*(1.-open); float drip=wallK*step(q.y,-hs.y)*smoothstep(hs.x*1.4,hs.x*.9,abs(q.x))*exp((q.y+hs.y)*7.)*(.3+1.1*nq(vec2(vU.x*.9,vU.y*.03),.6).g); A*=1.-.60*drip*age; A=mix(A,A*.72+vec3(.08,.075,.065),frameOut*.8); tn=mix(tn,normalize(vec3(sign(q.x)*step(dy*3.1,dx*2.7+9.)*0.,.35,1.)),frameOut*.4);
  vec2 par=vt.xy/max(vt.z,.25)*vec2(.055,.05); vec2 g=q-par; float gin=min((hs.x-abs(g.x))*2.7,(hs.y-abs(g.y))*3.1), deep=smoothstep(-.02,.02,gin); // deep=0 on the reveal
  float bars=1.-smoothstep(.012,.02,abs(g.x))*smoothstep(.01,.018,abs(g.y-.06)); bars=max(bars,1.-smoothstep(.05,.075,gin));
  float hh=h21(cell+seed*7.13); vec2 lu=(vWP.xz-uGrid.xy)/uGrid.z; vec4 lg=textureLod(uLit,lu,0.); float wake=smoothstep(hh*.85+.08,hh*.85+.3,lg.g)*step(.22,hh); wake=max(wake,step(.965,hh)*.8);
  vec3 room=mix(vec3(1.,.52,.17),vec3(1.,.72,.38),h21(cell+3.7+seed)); float cur=.55+.45*smoothstep(.0,.13,abs(g.x))*(.6+.4*sin(g.x*160.+seed)); float lampv=exp(-6.*length(g-vec2(.05*(hh-.5),.1)));
  float who=0., gap=0.; if(!goth&&wake>.04&&uLite<.5){ // somebody is at home: a shape behind the curtain that shifts its weight and now and then walks off, or a hand that draws the curtain a little. All of it hangs on wake, so it goes with the lamp
   float hp=h21(cell*1.7+seed*3.31+11.3), hq=h21(cell+seed+29.1), sf=max(.045,dW.x*2.6); vec2 pm=g*vec2(2.6,3.1); if(hp<.28){ float away=smoothstep(.55,.95,sin(uTime*(.045+.03*hq)+hq*40.)), px=(hq-.5)*.42+.035*sin(uTime*.31+hq*20.)+away*(hq<.5?-1.1:1.1), tall=.22+.20*h21(cell+seed+5.5); vec2 hd=(pm-vec2(px+.02*sin(uTime*.23+hq*9.),tall))/vec2(.095,.125); float bd=abs(pm.x-px)-mix(.235,.070,smoothstep(tall-.27,tall-.13,pm.y)); who=max(smoothstep(1.+sf*7.,1.-sf*3.,length(hd)),smoothstep(sf,-sf*.6,bd)*smoothstep(tall-.05,tall-.13,pm.y)); } else if(hp<.38){ float w=.02+.17*smoothstep(.35,.9,sin(uTime*(.09+.05*hq)+hq*50.)), x=pm.x-(hq<.5?-.42+w:.42-w); gap=smoothstep(sf,-sf*.5,abs(x)-w); } }
  vec3 glass=vec3(.012,.016,.02); vec3 lit=room*(.35*cur+1.1*lampv)*wake*(1.-uDawn)*1.5*(1.-.80*who)*(1.+.55*gap);
  vec3 inC=mix(A*.35,mix(glass,vec3(.085,.075,.06)*(.7+nf.g*.6),bars),deep); A=mix(A,inC,open*uDbg.w); gEm+=lit*(1.-bars*.93)*deep*open; gRough=mix(gRough,mix(.85,mix(.07,.6,bars),deep),open); tn=mix(tn,mix(vec3(0.,0.,1.),normalize(vec3((nf.xy-.5)*.05,1.)),deep),open); gAO*=mix(1.,.5+.5*smoothstep(0.,.3,gin),open*deep); gEm+=room*.05*wake*frameOut;
}
if(uDamp>.05&&wallK>.5&&uLite<.5&&over>.1){ // rain runs down plaster and glass in thin threads, each at its own pace, and goes on for a while after the shower
  float nr=smoothstep(21.,7.,distance(vWP,cameraPosition)); if(nr>.01){ float pw=abs(gx_.x)+abs(gy_.x), tr=0., tx=0.; for(int i=0;i<2;i++){ float W=i==0?.15:.27, y=vWP.y, u=vU.x+float(i)*.09+sin(y*(i==0?4.7:2.9)+seed)*.014+sin(y*13.+seed*3.)*.004, c=floor(u/W), r=h21(vec2(c,seed+float(i)*7.)); if(r>.15+.60*uDamp) continue; float L=2.4+2.2*fract(r*31.1), q=fract((y+uTime*(.22+.45*fract(r*17.3)))/L+r*9.)*L, w=max(.0085,pw*.8)*(1.+.9*exp(-q*26.)), x=(fract(u/W)-.25-.5*fract(r*53.7))*W/w; if(abs(x)>1.) continue; float k=(1.-x*x)*min(1.,.0085/max(pw*.8,.0085)*1.4)*exp(-q*1.1)*smoothstep(0.,.02,q)*smoothstep(L,L*.8,q); if(k>tr){ tr=k; tx=x; } }
  tr*=nr*smoothstep(.05,.45,uDamp); A*=1.-.55*min(1.,tr*1.2); gRough=mix(gRough,.10,min(1.,tr*1.6)); tn=normalize(tn+vec3(tx*tr*1.7,0.,0.)); gEm*=1.-.45*tr*(.5+.5*tx)+.20*tr*(.5-.5*tx); } }
{ // caustics: light mirrored by the water onto walls, and focused onto the bed below it
  vec3 cs=vec3(0.); vec2 hit=vec2(0.); float ws=0.; bool under=over<.02;
  if(over<7.&&uLite<.5){ for(int i=0;i<${NL};i++){ vec3 lp=uL[i].xyz; float R=uL[i].w; if(!under) lp.y=2.*uWater-lp.y; vec3 d=lp-vWP; float r2=dot(d,d); if(r2>R*R) continue; float k=pow(1.-r2/(R*R),2.)/(r2+2.)*max(0.,dot(NG,d)*inversesqrt(r2)); if(k<=0.) continue; vec3 c=uLC[i]*k; float q=c.r+c.g; cs+=c; hit+=q*(under?vWP.xz:vWP.xz+d.xz*clamp((vWP.y-uWater)/max(vWP.y-lp.y,.01),0.,1.)); ws+=q; }
  if(ws>1e-5){ hit/=ws; float a=nq(hit*.075+vec2(uTime*.011,-uTime*.008),.075).g, b=nq(hit*.083-vec2(uTime*.009,uTime*.012)+.37,.083).g; float c1=pow(clamp(1.-abs(a-b)*7.,0.,1.),5.); a=nq(hit*.17-vec2(uTime*.017,0.),.17).g; b=nq(hit*.15+vec2(0.,uTime*.019)+.6,.15).g; float c2=pow(clamp(1.-abs(a-b)*6.,0.,1.),4.); float ca=c1*1.5+c2*.7; gEm+=A*cs*ca*uDbg.y*(under?1.1*exp(over*.9):.85*exp(-max(over,0.)*.32)); } }
  if(under){ float m=pow(clamp(1.-abs(nq(vWP.xz*.09+uTime*.01,.09).g-nq(vWP.xz*.08-uTime*.008,.08).g)*7.,0.,1.),4.); gEm+=A*uMoonCol*m*.5*exp(over*1.2); A*=exp(vec3(.85,.34,.30)*over); }
}
if(kind>4.5&&kind<5.5) gEm+=tint*2.4*(1.-uDawn*.9);
float far_=smoothstep(.05,.18,max(length(px_),length(py_))); gRough=mix(gRough,max(gRough,.62),far_); // far off one pixel holds many seams and dents, so metal and glass shine dully there. Kept smooth, they flash as the boat moves
gN=normalize(TB*tn); if(uDbg.z<.5) gAO=1.; diffuseColor.rgb=A;`)
      .replace('#include <lights_fragment_begin>', TOWNLIT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO*gAO; reflectedLight.directDiffuse*=mix(1.,gAO,.60); { vec3 cap=vec3(mix(60.,.9,far_)); reflectedLight.directSpecular=min(reflectedLight.directSpecular,cap); reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,cap); }');
  };
  m.customProgramCacheKey = () => o.far ? 'townN' : o.fade ? 'townF' : 'town'; return m;
}
/** Ground: grass and leaf litter, a pale gravel and mud shore, pebbles at the waterline, cobbles on the deep street bed. It fills half the screen, so each point reads only the layers it shows. aW.x = canal distance. */
export function groundMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { ...U } as any, vertexShader: `attribute vec4 aM; attribute vec2 aW; flat varying vec2 vL; varying float vD; varying vec3 vQ,vN; void main(){ vL=aM.xy; vD=aW.x; vQ=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp sampler2DArray; precision highp sampler2DShadow; uniform sampler2DArray uAlb,uNrm,uArm; uniform sampler2DShadow tSh; uniform mat4 uSM; ${COMMON} ${BOATSH}
uniform sampler2D tWave,tWv,tCaus; uniform vec3 uWv; flat varying vec2 vL; varying float vD; varying vec3 vQ,vN; vec2 gx,gy; vec3 vP;
void lay(float l,float s,out vec3 a,out vec3 n,out vec3 r){ vec3 u=vec3(vP.xz*s,l); vec2 x=gx*s,y=gy*s; a=textureGrad(uAlb,u,x,y).rgb; n=textureGrad(uNrm,u,x,y).xyz*2.-1.; r=textureGrad(uArm,u,x,y).rgb; }
void main(){ vP=vQ; gx=dFdx(vQ.xz); gy=dFdy(vQ.xz); vec3 N0=normalize(vN), V=cameraPosition-vQ; float dist=length(V); V/=dist; float over=vQ.y-uWater;
 if(over<-.02&&dist<45.){ // under water the look bends at the surface, by its slope there: the bed sways and seems shallower than it is. Slopes as in waterMaterial
  vec2 s=vQ.xz-V.xz*over/max(V.y,.12), g=((textureLod(tWave,s*.215*vec2(1.)+uTime*vec2(.021,-.017),1.).rg-.5)*.24+(textureLod(tWave,s*.61+uTime*vec2(.047,-.031),1.).rg-.5)*.18)*.55; vec2 w=(s-uWv.xy)/uWv.z, e=vec2(1.5/320.,0.); if(max(abs(w.x-.5),abs(w.y-.5))<.47) g+=vec2(textureLod(tWv,w+e,0.).r-textureLod(tWv,w-e,0.).r,textureLod(tWv,w+e.yx,0.).r-textureLod(tWv,w-e.yx,0.).r)*4.; g=clamp(g,-.5,.5);
  vP.xz=s+(V.xz*.752+g*.30)/sqrt(1.-(1.-V.y*V.y)*.565)*over; }
 vec4 nz=texture2D(uNoise,vP.xz*.045), nf=texture2D(uNoise,vP.xz*.21);
 float sd=vD+(nf.g-.5)*1.1+(nz.g-.5)*.9, sh0=smoothstep(-2.3,-.7,sd), stones=smoothstep(-.55,.25,sd), lit=smoothstep(.54,.70,nz.a+(nf.r-.5)*.35)*.8; vec3 A=vec3(.2),An=vec3(0.,0.,1.),Ar=vec3(1.,.9,0.), Uc=vec3(.1),Un=vec3(0.,0.,1.),Ur=vec3(1.,.9,0.), a,n,r;
 if(sh0<.999&&stones<.999){ lay(vL.y,vL.y>14.?.3:.55,Uc,Un,Ur); Uc*=vec3(1.85,2.35,1.35); if(lit>.002){ lay(15.,.3,a,n,r); Uc=mix(Uc,a*1.05,lit); Un=mix(Un,n,lit); Ur=mix(Ur,r,lit); } }
 float shore=sh0; if(sh0>.001&&stones<.999){ lay(vL.x,.24,A,An,Ar); A*=1.3; shore=smoothstep(.25,.75,sh0+(dot(A,vec3(.33))-dot(Uc,vec3(.33)))*.8); }
 A=mix(Uc,A*mix(vec3(.80,.86,.80),vec3(1.0,.98,.86),nz.r),shore); An=mix(Un,An,shore); Ar=mix(Ur,Ar,shore);
 if(stones>.001){ float X=sd>.9?8.:14.; lay(X,X>10.?.55:.36,a,n,r); stones=smoothstep(.35,.65,stones+(dot(a,vec3(.33))-.3)*.5); A=mix(A,a*(X>10.?mix(vec3(.80,.92,.88),vec3(1.1,1.12,1.02),nf.g):vec3(.8)),stones); An=mix(An,n*vec3(1.4,1.4,1.),stones); Ar=mix(Ar,r,stones); } A*=.80+.45*nz.b*nf.a+.15*nz.r;
 float wet=smoothstep(.17,.03,over+(nf.g-.5)*.10)*.85, pud=smoothstep(.60,.70,nz.g+(nf.r-.5)*.25)*smoothstep(-1.2,-3.,vD)*(1.-uDawn)*.22; wet=max(wet,pud); if(uDamp>.01){ float pl=smoothstep(.62-.16*uDamp,.70-.12*uDamp,nz.g+(nf.r-.5)*.25)*smoothstep(-1.,-2.4,vD)*uDamp; wet=max(wet,max(uDamp*.58,pl*.95)); pud=max(pud,pl); } if(pud>.3) An.xy*=mix(1.,.25,smoothstep(.25,.7,pud)); A*=mix(1.,.55,wet); float ro=mix(Ar.g,.16,wet), ao=Ar.r*.8;
 vec3 N=normalize(vec3(N0.x+An.x*1.25,N0.y*max(An.z,.3),N0.z-An.y*1.25)); 
 float sh=1.; vec4 sc=uSM*vec4(vP+N0*.12+uMoonDir*.10,1.); if(all(lessThan(abs(sc.xyz-.5),vec3(.495)))) sh=(texture(tSh,vec3(sc.xy,sc.z-.0008))+texture(tSh,vec3(sc.xy+vec2(.0007,.0004),sc.z-.0008))+texture(tSh,vec3(sc.xy+vec2(-.0005,.0007),sc.z-.0008))+texture(tSh,vec3(sc.xy+vec2(-.0003,-.0008),sc.z-.0008)))*.25; sh*=boatMoon(vP);
 float e2=exp2(10.-9.*ro), F=.04+.5*pow(1.-clamp(dot(N,V),0.,1.),5.)*(1.-ro); vec3 M=uMoonCol*sh, H=normalize(V+uMoonDir), E=M*max(dot(N,uMoonDir),0.)*1.06+uAmb*(1.05+.45*N.y)*ao, Sp=M*pow(max(dot(N,H),0.),e2)*(e2+8.)*.018*wet+uAmb*F*2.2*wet, cs=vec3(0.);
 for(int i=0;i<${NL};i++){ vec3 d=uL[i].xyz-vP; float R=uL[i].w, r2=dot(d,d); if(r2>R*R) continue; float iv=inversesqrt(r2), n0=dot(N,d)*iv; if(n0<=0.) continue; vec3 c=uLC[i]*pow(1.-r2/(R*R),2.)/(r2+.6); E+=c*n0*mix(1.,ao,.45)*1.05; if(wet>.03){ vec3 h=normalize(V+d*iv); Sp+=c*pow(max(dot(N,h),0.),e2)*(e2+8.)*.018*wet; } if(over<.02) cs+=c*n0; }
 vec3 col=A*E+Sp*smoothstep(-.12,.0,over); // the shine of a wet stone belongs to the air, not under water
 if(over<.02){ // the waves gather every light into a slow net on the bed. Two nets that drift apart, so it never repeats
  vec2 u=vP.xz*.17; float ca=texture2D(tCaus,u+uTime*vec2(.0085,.0052)).r*texture2D(tCaus,u.yx*1.27+uTime*vec2(-.0071,.0090)+.37).r*8., k=smoothstep(.02,-.45,over)*uDbg.y; col+=A*(cs*max(ca*3.0-1.25,-.85)+M*max(uMoonDir.y,0.)*max(ca*1.6-.7,-.6))*k; col*=exp(vec3(.85,.34,.30)*over); }
 gl_FragColor=vec4(col,1.); }` });
}
/**
 * Blades and stems thinner than a pixel break up into dots that sparkle when the wind moves them. So none is ever drawn thinner than a pixel and a bit:
 * what it lacks in width it gives up in opacity, and far away there are fewer of them. aO = way from the middle of the blade, aT = its direction and a random number (over 2: a round stalk).
 */
const RIB = `{ vec3 of=mat3(instanceMatrix)*aO, tg=normalize(mat3(instanceMatrix)*aT.xyz+vec3(0.,1e-4,0.)), ce=w.xyz-of, vv=cameraPosition-ce; float dd=length(vv); vv/=dd; float mn=uPix*dd*.62*(1.+uLite), hw=length(of); bool tube=aT.w>1.5;
#ifdef THIN
 vL=vec4(0.,0.,.55,-(viewMatrix*vec4(ce,1.)).z); // a leaf tip has no width, but it still needs an edge
#endif
#ifndef THIN
 #ifdef REED
 float s=mix(2.3,3.5,fract(id*7.13)), k=smoothstep(s,s+2.5,dd);
 #else
 float s=mix(1.2,2.4,fract(id*7.13)), k=smoothstep(s,s+1.4,dd);
 #endif
 if(hw>1e-6){ of*=k; hw*=k; w.xyz=ce+of; } // right in front of the eye a blade or a stem grows thin and is gone. One rule for the whole plant, or a seed head would float without its stalk
#endif
 if(hw>1e-6){ vec3 bb=cross(tg,vv); float bl=length(bb); bb=bl>.05?bb/bl:normalize(cross(vec3(0.,1.,0.),vv)); float app=tube?hw:abs(dot(of,bb));
#ifdef THIN
 float px=uPix*dd, zz=-(viewMatrix*vec4(ce,1.)).z, q=clamp(1.-uZ.x/zz,0.,1.), sg=dot(of,bb)<0.?-1.:1.; vL.y=app/px; vL.z=.55+q*q*(3.-2.*q)*uZ.z*.6; vL.x=sg*(vL.y+vL.z); vL.w=zz; w.xyz=ce+bb*vL.x*px;
#else
 if(app<mn){ w.xyz=ce+bb*(dot(of,bb)<0.?-1.:1.)*mn; float cv=app/mn, keep=min(1.,cv/.55), r=fract(aT.w+id*7.13); vA=cv/keep*smoothstep(keep+.06,keep-.06,r*.94+.03); }
#endif
 }
#if defined(REED)&&!defined(THIN)
 vA*=smoothstep(.02,.10,k); // the small bits have points without a width, and those have to go too
#endif
 }`;
/** Trees, reeds and grass. Light is worked out per vertex, because thousands of overlapping leaves are too many pixels to light one by one. It is passed on as centroid: otherwise a leaf smaller than a pixel gets a value from beyond its own edge, black or far too bright, and the far trees flash. aA = sky seen through the crown, random number per spray (2 bark, 3 white bark). */
export function foliageMaterial(o: { map?: THREE.Texture; wind: number; sss: number; reed?: boolean; float?: boolean; grass?: boolean; fade?: number[]; tint?: number[]; rib?: boolean; swap?: boolean; thin?: boolean }) {
  const def: Record<string, string> = {}; if (o.map) def.LEAF = ''; if (o.reed) def.REED = ''; if (o.float) def.FLOAT = ''; if (o.grass) def.GRASS = ''; if (o.rib) def.RIB = ''; if (o.swap) def.SWAP = ''; if (o.thin) def.THIN = ''; if (o.tint) def.TINT = `vec3(${o.tint.map(v => v.toFixed(3))})`;
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...(o.thin ? { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : { alphaToCoverage: true }), defines: def, uniforms: { ...U, ...(o.thin ? { tD: { value: null }, tF: { value: null }, tG: { value: null }, uNF: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() }, uZ: { value: new THREE.Vector3() } } : {}), map: { value: o.map ?? null }, uFade: { value: new THREE.Vector4(...(o.fade ?? [-2, -1, 1e6, 2e6])) } } as any, vertexShader: `precision highp sampler2DShadow; ${COMMON} uniform vec4 uFade; varying vec2 vK; varying float vA; uniform float uPix,uLite; uniform vec4 uBoat;
#ifdef RIB
attribute vec3 aO; attribute vec4 aT;
#endif
#ifdef THIN
varying vec4 vL; varying vec3 vQ; uniform vec3 uZ;
#endif
 uniform sampler2DShadow tSh; uniform mat4 uSM; ${BOATSH} centroid varying vec3 vC; varying vec4 vU; varying vec3 vT;
#ifdef LEAF
attribute vec2 aA;
#else
attribute vec3 color;
#endif
float h1(float n){ return fract(sin(n)*43758.55); }
void main(){ vA=1.; vec4 o_=instanceMatrix*vec4(0.,0.,0.,1.); { float d=distance(o_.xz,cameraPosition.xz); vK=vec2(smoothstep(uFade.x,uFade.y,d),smoothstep(uFade.z,uFade.w,d)); } vec3 p=position; float hh=max(p.y,0.), ph=o_.x*.21+o_.z*.17, id=h1(o_.x*12.9+o_.z*78.2), gust=.55+.75*sin(uTime*.31+o_.x*.02+o_.z*.03)*sin(uTime*.19+o_.z*.05); float a=(sin(uTime*1.1+ph)+.5*sin(uTime*2.7+ph*2.3+p.x*2.))*${o.wind.toFixed(4)}*(.6+gust)*hh; p.x+=a; p.z+=a*.6;
#if defined(LEAF)&&!defined(GRASS)&&!defined(FLOAT)
 if(aA.y<1.5){ float k=length(p.xz)*.012+.02; { float d=distance(o_.xz,cameraPosition.xz); k*=mix(1.,.12,smoothstep(7.,34.,d)); }
#ifdef TINT
 k*=.5;
#endif
 p+=vec3(sin(uTime*1.7+p.y*2.+aA.y*20.),sin(uTime*2.3+p.x*3.+aA.y*30.)*.8,cos(uTime*1.9+p.x*2.+aA.y*9.))*k*(.6+gust); }
#endif
 vec4 w=instanceMatrix*vec4(p,1.);
#if defined(REED)||defined(GRASS)
 { vec2 d=o_.xz-uBoat.xy; float l=length(d); if(l<4.){ vec2 b=d/max(l,.1)*(1.-l/4.)*hh*.55; w.xz+=b; w.y-=length(b)*.3; } }
#endif
#ifdef FLOAT
 { vec2 f=vec2(sin(uBoat.z),cos(uBoat.z)), d=w.xz-uBoat.xy; float al=dot(d,f), ac=dot(d,vec2(f.y,-f.x)), k=smoothstep(5.2,2.6,abs(al)); w.xz+=vec2(f.y,-f.x)*sign(ac)*max(0.,1.15-abs(ac))*k; w.xz+=vec2(sin(uTime*.23+ph),cos(uTime*.19+ph))*.07; w.y+=uWater+sin(uTime*1.1+w.x*1.7+w.z*1.3)*.007; }
#endif
#ifdef RIB
 ${RIB}
#endif
 vec3 P=w.xyz, V=cameraPosition-P; float dist=length(V); V/=dist; vec3 N=normalize(mat3(instanceMatrix)*normal); vec3 E=vec3(0.), S=vec3(0.); vT=vec3(1.); float bark=0., sky=1.;
#ifdef LEAF
 bark=step(1.5,aA.y); sky=aA.x;
 #ifndef FLOAT
 { float r=h1(id*91.7), r2=h1(id*37.1), v=fract(aA.y*7.31); vec3 c=mix(vec3(.92,1.02,.90),vec3(1.18,1.0,.62),r2); c=mix(c,vec3(.66,.86,.86),step(.72,r)*.8); c=mix(c,vec3(1.75,1.02,.34),step(.86,r)*.75); c=mix(c,vec3(1.70,.56,.26),step(.945,r)*.8); vT=c*(.72+.5*aA.y)*mix(vec3(1.),vec3(1.22,1.02,.7),v*.55); }
 #endif
 if(bark>.5) vT=aA.y>2.5?vec3(.50,.49,.46):vec3(.115,.095,.075);
#else
 vT=color*2.*(.8+.4*id);
#endif
 for(int i=0;i<${NL};i++){ vec3 q=uL[i].xyz-P; float r2=dot(q,q), R=uL[i].w; if(r2>R*R) continue; vec3 l=q*inversesqrt(r2+.01); float at=pow(1.-r2/(R*R),2.)/(r2+1.); float n=dot(N,l), oc=mix(sky,1.,.35); E+=uLC[i]*at*clamp((n+.45)/1.45,0.,1.)*oc; S+=uLC[i]*at*(pow(clamp(dot(V,-normalize(l+N*.25)),0.,1.),2.5)*1.6+clamp((.4-n)/1.4,0.,1.)*.45)*oc; }
 float mn=dot(N,uMoonDir), mb=pow(clamp(dot(V,-uMoonDir),0.,1.),2.5), sh=mix(.35,1.,sky); { vec4 sc=uSM*vec4(P+uMoonDir*.55,1.); if(all(lessThan(abs(sc.xyz-.5),vec3(.495)))){ sh=(texture(tSh,vec3(sc.xy,sc.z-.001))+texture(tSh,vec3(sc.xy+vec2(.0016,.0011),sc.z-.001))+texture(tSh,vec3(sc.xy-vec2(.0012,.0017),sc.z-.001)))/3.*boatMoon(P); sh=mix(.10*sky,1.,sh); } }
 vec3 M=uMoonCol*sh; E+=M*clamp((mn+.30)/1.30,0.,1.)*.92+uAmb*(.80+.45*N.y)*mix(.16,1.,sky*sky); S+=M*(mb*.95+.03);
 
#ifdef GRASS
 vT=vT*.45+vec3(dot(vT,vec3(.33)))*vec3(.50,.56,.40);
#endif
#ifdef TINT
 if(bark<.5) vT=mix(vT,vec3(dot(vT,vec3(.4))),.55)*TINT;
#endif
 vC=vT*mix(1.,.58,uDawn)*(E+S*vec3(1.05,1.2,.55)*(1.-bark)*${o.sss.toFixed(2)}*uDbg.y); vU=vec4(0.,0.,bark,dist);
#ifdef LEAF
 if(bark<.5) vU.z=fract(aA.y*7.7+id*5.3)*.45;
#endif
#ifdef THIN
 vQ=-V;
#endif

#ifdef LEAF
 vU.xy=uv;
#endif
 gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `${o.thin ? `varying vec4 vL; varying vec3 vQ; uniform sampler2D tD,tF,tG; uniform vec2 uNF,uPx; uniform vec3 uAmb,uMoonCol,uMoonDir; uniform float uDawn; float lin(float d){ float z=d*2.-1.; return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); } ${HAZE}` : ''} centroid varying vec3 vC; varying vec3 vT; varying vec4 vU; varying vec2 vK; varying float vA; uniform float uLite; uniform sampler2D map; void main(){ float di=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))), al=vA;
#ifdef SWAP
 if(di>=vK.x||di<vK.y) discard;
#else
 al*=vK.x*(1.-vK.y);
#endif
 vec3 col;
#ifdef LEAF
 if(vU.z>.5) col=vC; else { vec2 U=vU.xy;
#ifndef FLOAT
 // a spray that hangs right in front of the eye draws back into its own stem, each at its own distance. Fading it out instead left a pattern of dots
 { float s=2.3+vU.z*4.2, k=max(smoothstep(s,s+1.3,vU.w),.02); vec2 c=floor(U*4.), q=(U*4.-c-vec2(.5,.008))/k+vec2(.5,.008); if(k<.05||abs(q.x-.5)>.494||q.y>.994) al=0.; U=(c+clamp(q,.004,.996))*.25; }
#endif
 vec4 t=texture2D(map,U); vec2 dx=dFdx(U)*2048., dy=dFdy(U)*2048.; float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))), a=t.a*(1.+mip*.24); al*=clamp((a-.42)/max(fwidth(a),.02)+.5,0.,1.); 
#ifdef TINT
 t=texture2D(map,U,1.6*smoothstep(-.2,1.6,.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1e-6))));
#endif
 col=t.rgb/max(t.a,.05)*vC; } // the mask is black or white, so filtered colour falls in step with coverage
#else
 col=vC*.5;
#endif
#ifdef THIN
 // laid over the finished picture: its own soft edge, its own share of the fog in front of it, and out of focus by its own distance
 al*=clamp(vL.y+vL.z-abs(vL.x),0.,2.*min(vL.y,vL.z))/(2.*max(vL.z,.1)); vec2 uv=gl_FragCoord.xy*uPx; float Z=lin(texture2D(tD,uv).r); al*=smoothstep(-.35,-.05,Z-vL.w); if(al<.004) discard;
 // the fog is not even: the lantern's glow is all in the first metres. So: the measured fog of the first 12 m, then an even share of the rest
 vec4 fg=texture2D(tF,uv), g=texture2D(tG,uv); float l=vU.w, L=min(Z*l/max(vL.w,.1),190.), T, a=clamp(g.a,.001,1.); vec3 F;
 if(l<12.||L<12.5){ T=pow(a,clamp(l/min(L,12.),0.,1.)); F=g.rgb*(1.-T)/max(1.-a,.02); } else { float r=clamp(fg.a/a,.001,1.), t=pow(r,clamp((l-12.)/(L-12.),0.,1.)); F=g.rgb+max(fg.rgb-g.rgb,0.)*(1.-t)/max(1.-r,.02); T=a*t; }
 col=haze(col,l,dot(normalize(vQ),uMoonDir),uAmb,uMoonCol,uDawn,1.)*T+F; gl_FragColor=vec4(col*al,al); return;
#endif
 // the edge of a leaf covers part of a pixel. The reflection has one sample per pixel, so there it is all or nothing
 if(uLite>.5?al<max(.02,di):al<.02) discard; gl_FragColor=vec4(col,clamp(al+(di-.5)*.12*step(al,.98),0.,1.)); }` });
}
/** For the boat, the man and the dog: the same small shadow maps. */
export function shaded(s: { uniforms: any; vertexShader: string; fragmentShader: string }) {
  for (const k of ['tBm', 'uBm', 'tBl', 'uBl', 'uBp']) s.uniforms[k] = U[k];
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAP,vAN;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vAP=(modelMatrix*q).xyz; vAN=(vec4(transformedNormal,0.)*viewMatrix).xyz; }');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAP,vAN; ${ABOARDSH} ${MANSH}`).replace('#include <lights_fragment_begin>', nearShadows(THREE.ShaderChunk.lights_fragment_begin, 'vAP', 'vAN'));
}
