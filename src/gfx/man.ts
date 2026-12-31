import * as THREE from 'three';
import { U, NL } from './mat';
import type { Sculpt } from './sculpt';
import type { Scans } from './skiff';
type V = THREE.Vector3; const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, UP = v(0, 1, 0);
const IDS = 14, SHELLS = 12, FUR = { value: SHELLS };
/**
 * Wool, knit, linen, leather, skin and eyes on one skinned mesh. The cloth is scanned and laid on from the rest pose, so it moves with him.
 * With `fur` the same material draws thin shells above the skin, each keeping only its strands: lambskin, fleece and beard.
 */
function cloth(S: Scans, pal: number[][], fur: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uFur: FUR, tCd: { value: S.d }, tCn: { value: S.n }, uPal: { value: pal.map(c => new THREE.Vector3(...c)) } }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aK; varying vec3 vK,vB,vN0,vWP; varying mat3 vR; varying float vS,vL; flat varying float vId; uniform sampler2D uNoise; uniform float uFur;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; vB=position; vN0=normal; vK=aK; vId=aK.z; vS=0.; vL=0.;${fur ? `
 { vS=1.-float(gl_InstanceID)/uFur; // outermost first, so what it hides is never shaded
  float hat=1.-step(.5,abs(aK.z-5.)), brd=1.-step(.5,abs(aK.z-8.)), up=smoothstep(1.4,1.55,position.y); float cl=texture2D(uNoise,vec2(atan(position.x,position.z)*.9,position.y*4.)).g; vL=mix(mix(.0145,.0115,up),.0130,hat)*(.65+.7*cl); if(brd>.5) vL=mix(.006,.024,smoothstep(1.62,1.54,position.y))*(.6+.8*cl); vec3 dr=vec3((cl-.5)*.5,mix(-.35,-1.05,brd)-.1*hat,brd*.25); transformed+=(normal*vS+dr*vS*vS*.55)*vL; }` : ''}`)
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvR=normalMatrix*mat3(skinMatrix);').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;
varying vec3 vK,vB,vN0,vWP; varying mat3 vR; varying float vS,vL; flat varying float vId; uniform sampler2D uNoise; uniform sampler2DArray tCd,tCn; uniform vec3 uPal[${IDS}],uMoonDir,uMoonCol,uAmb; uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}]; float gR,gM,gA; vec3 gN;
float is(float k){ return 1.-step(.5,abs(vId-k)); }
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }`)
      .replace('#include <color_fragment>', `
 vec3 N0=normalize(vN0), gr=vec3(0.); float skin=is(4.), eye=is(10.), iron=is(13.), hide=is(3.)+is(7.)+is(9.), wool=is(0.)+is(1.)+is(11.)+is(2.)+is(12.), furry=is(5.)+is(6.)+is(8.), dirt=texture2D(uNoise,vec2(atan(vB.x,vB.z)*.35,vB.y*.8)).g, fine=texture2D(uNoise,vB.xy*9.+vB.z*5.).b; vec3 A=uPal[int(vId+.5)]; gM=0.;
 ${fur ? `
 { if(furry<.5) discard; float D=mix(mix(330.,350.,is(5.)),410.,is(8.)); vec3 st=vec3(1.); if(vId>7.5) st=vec3(1.,.36,1.); vec3 q=vB*D*st, c=floor(q), r=h3(c+vId*17.), f=q-c-.5-(r-.5)*.55; f-=N0*dot(f,N0); float h=.35+.65*r.x; if(vS>h||length(f)>mix(.70,.26,vS/h)) discard;
   A*=(.38+.80*vS)*(.80+.40*r.y)*(.72+.56*dirt); if(vId>7.5) A=mix(A,A*vec3(.45,.40,.36),step(.66,r.z)); gr=(r-.5)*.7+vec3(0.,-.25,0.); gR=.78; gA=(.35+.65*vS)*vK.x; }` : `
 { vec2 la=vec2(0.,3.1); float am=1.; if(is(1.)+is(11.)>.5) la=vec2(4.,6.5); else if(is(2.)>.5) la=vec2(3.,4.); else if(is(12.)>.5) la=vec2(3.,7.); else if(hide>.5) la=vec2(2.,5.); else if(skin>.5){ la=vec2(2.,17.); am=.35; } else if(furry>.5) la=vec2(1.,5.);
   vec3 w=pow(abs(N0),vec3(6.)); w/=w.x+w.y+w.z; vec3 q=vB*la.y; vec3 u1=vec3(q.zy,la.x), u2=vec3(q.xz,la.x), u3=vec3(q.xy,la.x);
   float d=texture(tCd,u1).g*w.x+texture(tCd,u2).g*w.y+texture(tCd,u3).g*w.z; vec4 n1=texture(tCn,u1), n2=texture(tCn,u2), n3=texture(tCn,u3); vec2 s1=(n1.xy*2.-1.)*w.x, s2=(n2.xy*2.-1.)*w.y, s3=(n3.xy*2.-1.)*w.z; gr=(vec3(0.,s1.y,s1.x)+vec3(s2.x,0.,s2.y)+vec3(s3.x,s3.y,0.))*am*1.5; vec2 ra=n1.zw*w.x+n2.zw*w.y+n3.zw*w.z;
   A*=mix(1.,pow(clamp(d/.216,.2,2.2),1.5),mix(1.,.25,skin+eye+iron)); gR=mix(.80,1.,ra.x); gA=ra.y;
   float ed=max(0.,vK.y-.5)*2.; A*=(.45+.75*vK.x)*(.55+.90*dirt)*mix(.86+.28*fine,1.,skin); A=mix(A,A*1.7+.010,ed*(wool+hide)*.8); // rubbed pale on every fold and edge
   // tailoring: a seam down the back, a yoke across the shoulders, a double row of stitches
   if(vId<.5){ float back=step(vB.z,0.), yk=1.335-abs(vB.x)*.22; float sm=min(mix(1.,abs(vB.x),back*step(1.055,vB.y)*step(vB.y,yk)),mix(1.,abs(vB.y-yk),back*step(abs(vB.x),.19))), l=smoothstep(.0045,.0012,sm); A*=1.-.55*l; float s2=smoothstep(.0016,.0006,abs(sm-.0085))*step(.45,fract((vB.x+vB.y)*95.)); A=mix(A,vec3(.30,.24,.16),s2*.55); gr.y+=l*.3;
     float mud=smoothstep(.72,.42,vB.y+dirt*.22); A=mix(A,vec3(.040,.032,.020),mud*.55); gR=mix(gR,.62,mud*.5); }
   if(hide>.5){ gR=mix(.34,.60,ra.x)+.15*dirt; A*=.75+.5*fine; if(vId<3.5){ float wt=smoothstep(.20,.05,vB.y); A*=1.-.45*wt; gR=mix(gR,.22,wt); } }
   if(skin>.5){ float face=smoothstep(1.55,1.60,vB.y); vec3 p=vB; float red=smoothstep(.022,.006,length(p-vec3(0.,1.632,.127)))*.9+smoothstep(.030,.010,length(vec3(abs(p.x)-.047,p.y-1.634,p.z-.085)))*.6+(1.-face)*.35*fine; A=mix(A,A*vec3(1.18,.70,.62),red); float soc=smoothstep(.024,.010,length(vec3(abs(p.x)-.031,(p.y-1.655)*1.3,p.z-.098))); A*=mix(vec3(1.),vec3(.58,.48,.50),soc*.7); A*=.80+.40*fine;
     float cr=sin((p.y-1.66)*900.+sin(abs(p.x)*90.)*2.)*smoothstep(.045,.058,abs(p.x))*smoothstep(.078,.066,abs(p.x))*smoothstep(.022,.0,abs(p.y-1.664))+sin((p.y+p.x*p.x*6.)*640.)*smoothstep(1.690,1.700,p.y); gr.y+=cr*.14*face; A*=1.-.10*max(0.,-cr)*face; A=mix(A,A*vec3(.55,.52,.52),smoothstep(1.625,1.60,p.y)*face*.6); gR=.46+.2*fine; gA=1.; }
   if(eye>.5){ vec2 e=vec2(abs(vB.x)-.031,vB.y-1.6595); float r=length(e); A=mix(A,vec3(.075,.042,.020)*(.6+.8*fine),smoothstep(.0068,.0060,r)); A*=1.-smoothstep(.0030,.0024,r)*.98; A*=mix(.45,1.,smoothstep(.013,.006,r)); gR=.08; gr=vec3(0.); gA=1.; }
   if(iron>.5){ gM=.85; gR=.38+.3*fine; }
   if(furry>.5){ A*=.42; gA*=.6; } gA*=vK.x; }`}
 diffuseColor.rgb=A; gN=normalize(vR*normalize(N0+gr-N0*dot(gr,N0)));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;').replace('#include <normal_fragment_maps>', 'normal=gN;')
      // light caught by loose fibres at the edges, and a little blood under the skin
      .replace('#include <emissivemap_fragment>', `{ vec3 V=normalize(cameraPosition-vWP), N=normalize((vec4(normal,0.)*viewMatrix).xyz); float rim=pow(1.-clamp(dot(N,V),0.,1.),3.); vec3 S=uMoonCol*pow(clamp(dot(N,uMoonDir)*.5+.5,0.,1.),2.)*.35+uAmb*.25, W=vec3(0.); for(int i=0;i<${NL};i++){ vec3 d=uL[i].xyz-vWP; float r2=dot(d,d); if(r2>uL[i].w*uL[i].w) continue; vec3 l=d*inversesqrt(r2+.01); vec3 c=uLC[i]/(r2+1.); S+=c*(.5+.5*dot(N,l)); W+=c*max(0.,dot(N,l)*.6+.4)*(1.-max(0.,dot(N,l))); } totalEmissiveRadiance+=(S*rim*(wool*.40+furry*.35+.05)*(diffuseColor.rgb*2.+.008)+W*skin*diffuseColor.rgb*vec3(.42,.13,.08))*vK.x; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gA; reflectedLight.indirectSpecular*=gA*.6; reflectedLight.directDiffuse*=mix(1.,gA,.45); reflectedLight.directSpecular*=mix(1.,gA,.7);'); };
  m.customProgramCacheKey = () => fur ? 'manfur' : 'man'; return m;
}
type Bone = { p: V; d: V; h: V };
/** The boatman. Bones are placed straight from the pose: feet stay on the boards, hands stay on the pole, and the body goes wherever the work takes it. */
export class Man {
  mesh: THREE.SkinnedMesh; fur: THREE.SkinnedMesh; bones: THREE.Bone[] = []; rest: Bone[] = []; J: any; hip = v(0, .9, 0); lean = v(); face = 0; duck = 0; look = 0; lookT = 0; blink = 0; up!: number; fore!: number; thigh!: number; shin!: number;
  constructor(s: Sculpt, scans: Scans) {
    const g = new THREE.BufferGeometry(), n = s.n, K = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), pal = s.meta.pal as number[][]; for (let i = 0; i < n; i++) { K.set([s.C[i * 3] / 255, s.C[i * 3 + 1] / 255, s.C[i * 3 + 2]], i * 3); for (let k = 0; k < 4; k++) { si[i * 4 + k] = s.X![i * 8 + k]; sw[i * 4 + k] = s.X![i * 8 + 4 + k] / 255; } } g.setAttribute('position', new THREE.BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.N, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(Array.from(s.I));
    // the furry triangles once more, for the strands
    const f = new THREE.InstancedBufferGeometry(), fi = s.meta.fur as number[]; for (const k of ['position', 'normal', 'aK', 'skinIndex', 'skinWeight']) f.setAttribute(k, g.getAttribute(k)); f.setIndex(fi); f.instanceCount = SHELLS;
    const J = this.J = s.meta.J, a = (q: number[], k = 1) => v(q[0] * k, q[1], q[2]), add = (p: V, to: V, h: V) => { this.rest.push({ p, d: to.clone().sub(p).normalize(), h }); }; add(a(J.hip), a(J.spine), v(0, 0, 1)); add(a(J.spine), a(J.chest), v(0, 0, 1)); add(a(J.chest), a(J.neck), v(0, 0, 1)); add(a(J.neck), v(0, 1.8, .01), v(0, 0, 1)); for (const k of [1, -1]) { add(a(J.sh, k), a(J.el, k), v(0, 0, 1)); add(a(J.el, k), a(J.wr, k), v(0, 0, 1)); add(a(J.wr, k), v(.66 * k, .95, .03), v(0, 0, 1)); } for (const k of [1, -1]) { add(a(J.hj, k), a(J.kn, k), v(0, 0, 1)); add(a(J.kn, k), a(J.an, k), v(0, 0, 1)); add(a(J.an, k), a(J.toe, k), v(0, 1, 0)); }
    this.up = a(J.sh).distanceTo(a(J.el)); this.fore = a(J.el).distanceTo(a(J.wr)); this.thigh = a(J.hj).distanceTo(a(J.kn)); this.shin = a(J.kn).distanceTo(a(J.an)); this.mesh = new THREE.SkinnedMesh(g, cloth(scans, pal, false)); this.bones = this.rest.map(() => new THREE.Bone()); for (const b of this.bones) { b.matrixAutoUpdate = false; this.mesh.add(b); } this.mesh.bind(new THREE.Skeleton(this.bones, this.rest.map(r => new THREE.Matrix4().makeTranslation(-r.p.x, -r.p.y, -r.p.z))), new THREE.Matrix4()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; g.computeBoundingSphere();
    this.fur = new THREE.SkinnedMesh(f, cloth(scans, pal, true)); this.fur.bind(this.mesh.skeleton, new THREE.Matrix4()); this.fur.receiveShadow = true; this.fur.frustumCulled = false; this.fur.layers.set(1); this.mesh.add(this.fur); // main view only: no reflection, no shadow
    const lg = new THREE.BufferGeometry(); for (const k in g.attributes) lg.setAttribute(k, g.attributes[k]); lg.setIndex(s.meta.low as number[]); const low = new THREE.SkinnedMesh(lg, this.mesh.material); low.bind(this.mesh.skeleton, new THREE.Matrix4()); low.castShadow = true; low.frustumCulled = false; low.layers.set(2); this.mesh.add(low); this.mesh.castShadow = false; this.mesh.layers.set(1); // a light double for shadows and reflections
  }
  /** Fewer layers of fur when he is only a few dozen pixels tall. */
  near(px: number) { const n = Math.round(Math.max(5, Math.min(SHELLS, px * SHELLS / 800))); FUR.value = n; (this.fur.geometry as THREE.InstancedBufferGeometry).instanceCount = n; }
  private basis(d: V, h: V) { const x = h.clone().cross(d).normalize(), z = d.clone().cross(x); return new THREE.Matrix4().makeBasis(x, d.clone().normalize(), z.negate().negate()); }
  /** Put bone i at p, pointing along d, with its front turned to h. */
  private set(i: number, p: V, d: V, h: V, len = 1) { const r = this.rest[i], q = this.basis(d.clone().normalize(), h).multiply(this.basis(r.d, r.h).transpose()); if (len !== 1) { const s = new THREE.Matrix4().makeBasis(v(1 + (len - 1) * r.d.x * r.d.x, (len - 1) * r.d.x * r.d.y, (len - 1) * r.d.x * r.d.z), v((len - 1) * r.d.x * r.d.y, 1 + (len - 1) * r.d.y * r.d.y, (len - 1) * r.d.y * r.d.z), v((len - 1) * r.d.x * r.d.z, (len - 1) * r.d.y * r.d.z, 1 + (len - 1) * r.d.z * r.d.z)); q.multiply(s); } q.setPosition(p); this.bones[i].matrix.copy(q); this.bones[i].matrixWorldNeedsUpdate = true; }
  /** Two bones from a to b, bending towards the hint. Returns the joint in the middle and how far the limb had to stretch. */
  private ik(a: V, b: V, l1: number, l2: number, hint: V): [V, number] { const d = b.clone().sub(a), L = d.length(), k = Math.max(1, L / ((l1 + l2) * .995)); d.divideScalar(L || 1); const q = Math.min(L, (l1 + l2) * .995), x = (l1 * l1 - l2 * l2 + q * q) / (2 * q), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = hint.clone().addScaledVector(d, -hint.dot(d)).normalize(); return [a.clone().addScaledVector(d, x * k).addScaledVector(n, h), k]; }
  /**
   * p: 0..1 through the stroke. s: side of the pole. top/dir: the pole in the boatman's space. roll/pitch: how the boat is tipping under him.
   */
  pose(dt: number, t: number, p: number, s: number, bot: V, dir: V, grip: [number, number], roll: number, pitch: number, turn: number, speed: number) {
    const drive = sm(.02, .30, p) * (1 - sm(.55, .98, p)), reach = sm(0, .14, p) * (1 - sm(.16, .42, p)), draw = sm(.62, .82, p) * (1 - sm(.88, 1, p)), idle = sm(.86, 1, p), br = Math.sin(t * 1.35), k = 1 - Math.exp(-dt * 11), sway = Math.sin(t * .47) * .6 + Math.sin(t * .81 + 1) * .4;
    // hips drop and travel back as he walks his weight down the pole, then rise again
    const H = v(s * (.055 * drive + .03 * reach) + sway * .022 * idle - roll * .16, .905 - .115 * drive - .02 * reach + .012 * draw + br * .003 - Math.abs(roll) * .05, .055 * reach - .125 * drive + .03 * draw + pitch * .22 + Math.sin(t * .62) * .008 * idle); H.y -= .20 * this.duck; H.z -= .05 * this.duck; this.hip.lerp(H, k);
    const L = v(.10 + .36 * drive + .16 * reach - .05 * draw - pitch * .75 + Math.min(.05, speed * .008) + br * .008, s * (.40 * drive + .26 * reach - .20 * draw) + s * .10 + sway * .05 * idle + turn * .18, -s * (.20 * drive + .10 * reach - .06 * draw) - roll * .72 + sway * .018 * idle); L.x += .62 * this.duck; L.z += Math.sin(t * 7) * .06 * this.duck; this.lean.lerp(L, k);
    if ((this.lookT -= dt) < 0) { this.lookT = 2.5 + Math.random() * 5; this.look = Math.random() < .45 ? (Math.random() - .5) * 1.5 : 0; } this.face += (this.look * (.35 + .65 * idle) + turn * .5 - this.face) * (1 - Math.exp(-dt * 2.6));
    const e = (f: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(this.lean.x * f, this.lean.y * f, this.lean.z * f, 'YXZ')), J = this.J, Q0 = e(.18), Q1 = e(.58), Q2 = e(1), hip = this.hip, sp = hip.clone().add(v(0, J.spine[1] - J.hip[1], 0).applyQuaternion(Q0)), ch = sp.clone().add(v(0, J.chest[1] - J.spine[1], 0).applyQuaternion(Q1)), nk = ch.clone().add(v(0, J.neck[1] - J.chest[1], .01).applyQuaternion(Q2));
    const F = (q: THREE.Quaternion) => v(0, 0, 1).applyQuaternion(q), D = (q: THREE.Quaternion) => UP.clone().applyQuaternion(q); this.set(0, hip, D(Q0), F(Q0)); this.set(1, sp, D(Q1), F(Q1)); this.set(2, ch, D(Q2), F(Q2)); const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.lean.x * .30 + .45 * this.duck + .04 * drive + Math.sin(t * .33) * .03, this.lean.y * .35 + this.face * .75, this.lean.z * .25, 'YXZ')); this.set(3, nk, D(hq), F(hq));
    // hands wrap the pole. The far shoulder gives way so both can reach
    const side = [1, -1] as const, hi = s > 0 ? 0 : 1; side.forEach((q, i) => { const sh = ch.clone().add(v(J.sh[0] * q, J.sh[1] - J.chest[1], J.sh[2]).applyQuaternion(Q2)), g = bot.clone().addScaledVector(dir, i === hi ? grip[0] : grip[1]), o = g.clone().sub(sh).normalize(); const wr = g.clone().addScaledVector(o, -.065), out = v(q * .75, -.62, -.42 + .3 * drive).applyQuaternion(Q2); const pull = Math.max(0, sh.distanceTo(wr) - (this.up + this.fore) * .97); if (pull > 0) sh.addScaledVector(o, Math.min(pull, .10)); const [el, st] = this.ik(sh, wr, this.up, this.fore, out); const b = 4 + i * 3; this.set(b, sh, el.clone().sub(sh), F(Q2), st); this.set(b + 1, el, wr.clone().sub(el), out.clone().negate().add(v(0, .6, 0)), st); this.set(b + 2, wr, g.clone().sub(wr), dir); });
    // boots stay planted, one forward, one back; the knees take the rest
    side.forEach((q, i) => { const Qh = e(.12), hj = hip.clone().add(v(J.hj[0] * q, J.hj[1] - J.hip[1], 0).applyQuaternion(Qh)), an = v(q * .165, .085 + (q > 0 ? -.008 : .046), q > 0 ? .17 : -.20), yaw = q > 0 ? .18 : -.42; const f = v(Math.sin(yaw), 0, Math.cos(yaw)), [kn, st] = this.ik(hj, an, this.thigh, this.shin, f.clone().add(v(q * .12, 0, 0))); const b = 10 + i * 3; this.set(b, hj, kn.clone().sub(hj), f, st); this.set(b + 1, kn, an.clone().sub(kn), f, st); this.set(b + 2, an, f.clone().multiplyScalar(.17).add(v(0, -.055, 0)), UP); });
  }
}
