// Turns raw OpenStreetMap data into the game board: public/world.json
import fs from 'node:fs';
import {solids,wallAt} from '../src/solids.ts';
import assert from 'node:assert/strict';
const e=JSON.parse(fs.readFileSync('data/osm-raw.json')).elements,K=111320,C=Math.cos(47.6838*Math.PI/180);
const xy=p=>[(p.lon-22.4668)*K*C,-(p.lat-47.6838)*K],CX=0,CZ=-60,R=380,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const STREET=/^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian)$/,ids={castle:175996705,tower:413313559,synagogue:413176566,church1:413176639,church2:413176822,cathedral:413138994,belltower:413138966,monument:415446334,stable:175996694};
const ways=e.filter(x=>x.type=='way'&&x.geometry),byId=new Map(ways.map(w=>[w.id,w])),poly=w=>{const g=w.geometry.map(xy);if(D(g[0],g.at(-1))<.01)g.pop();return g};
const inPoly=(p,g)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++)if((g[i][1]>p[1])!=(g[j][1]>p[1])&&p[0]<(g[j][0]-g[i][0])*(p[1]-g[i][1])/(g[j][1]-g[i][1])+g[i][0])c=!c;return c};
const area=g=>{let s=0;for(let i=0,j=g.length-1;i<g.length;j=i++)s+=g[j][0]*g[i][1]-g[i][0]*g[j][1];return s/2},cen=g=>[g.reduce((s,p)=>s+p[0],0)/g.length,g.reduce((s,p)=>s+p[1],0)/g.length];
const segD=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)};
const polyD=(p,g)=>{let m=1e9;for(let i=0;i<g.length;i++)m=Math.min(m,segD(p,g[i],g[(i+1)%g.length]));return inPoly(p,g)?-m:m};
const castle=poly(byId.get(ids.castle)),park=poly(byId.get(176001472));
// --- raw graphs: streets, and streets + park paths
const P=new Map,S=new Map,F=new Map,nm=new Map;const link=(G,a,b)=>{(G.get(a)||G.set(a,new Set).get(a)).add(b);(G.get(b)||G.set(b,new Set).get(b)).add(a)};
const inside=p=>Math.hypot(p[0]-CX,p[1]-CZ)<R;
for(const w of ways){const h=w.tags?.highway;if(!h)continue;const st=STREET.test(h),ft=/^(footway|path|service|track)$/.test(h);if(!st&&!ft)continue;
 for(let i=1;i<w.nodes.length;i++){const a=w.nodes[i-1],b=w.nodes[i],p=xy(w.geometry[i-1]),q=xy(w.geometry[i]);if(!inside(p)||!inside(q))continue;const pk=inPoly([(p[0]+q[0])/2,(p[1]+q[1])/2],park);if(!st&&!pk)continue;if(polyD([(p[0]+q[0])/2,(p[1]+q[1])/2],castle)<2)continue;P.set(a,p);P.set(b,q);link(F,a,b);if(st){link(S,a,b);nm.set(a<b?a+'_'+b:b+'_'+a,w.tags.name||'')}}}
const dijkstra=(G,src,stop)=>{const d=new Map([[src,0]]),pr=new Map,done=new Set;while(true){let u=null,m=1e9;for(const [k,v] of d)if(!done.has(k)&&v<m){m=v;u=k}if(u==null)return null;if(stop(u)){const r=[u];while(pr.has(r[0]))r.unshift(pr.get(r[0]));return {path:r,len:m,end:u}}done.add(u);for(const v of G.get(u)||[]){const n=m+D(P.get(u),P.get(v));if(n<(d.get(v)??1e9)){d.set(v,n);pr.set(v,u)}}}};
// keep the largest street component
{const seen=new Set;let best=[];for(const s of S.keys())if(!seen.has(s)){const st=[s],c=[];seen.add(s);while(st.length){const u=st.pop();c.push(u);for(const v of S.get(u))if(!seen.has(v)){seen.add(v);st.push(v)}}if(c.length>best.length)best=c}const keep=new Set(best);for(const k of [...S.keys()])if(!keep.has(k))S.delete(k)}
// --- merged junctions become lamps
const J=[...S].filter(([,s])=>s.size!=2).map(x=>x[0]),cl=new Map,groups=[];
for(const j of J){if(cl.has(j))continue;const g=[j];cl.set(j,groups.length);for(let i=0;i<g.length;i++)for(const v of J)if(!cl.has(v)&&D(P.get(g[0]),P.get(v))<34&&D(P.get(g[i]),P.get(v))<28){cl.set(v,groups.length);g.push(v)}groups.push(g)}
const rep=groups.map(g=>{const c=cen(g.map(k=>P.get(k)));return g.slice().sort((a,b)=>D(P.get(a),c)-D(P.get(b),c))[0]});
const nodes=rep.map(k=>({p:P.get(k)})),edges=[];
const pts=ks=>ks.map(k=>P.get(k));
for(const j of J)for(const f of S.get(j)){let a=j,b=f;const path=[a,b];while(S.get(b).size==2){const c=[...S.get(b)].find(v=>v!=a);a=b;b=c;path.push(b)}const u=cl.get(j),v=cl.get(b);if(u>=v)continue;
 const names={};for(let i=1;i<path.length;i++){const x=path[i-1],y=path[i],n=nm.get(x<y?x+'_'+y:y+'_'+x);if(n)names[n]=(names[n]||0)+D(P.get(x),P.get(y))}
 const h=dijkstra(S,rep[u],k=>k==j)?.path||[],t=dijkstra(S,b,k=>k==rep[v])?.path||[];
 edges.push({a:u,b:v,pts:pts([...h.slice(0,-1),...path,...t.slice(1)]),name:Object.entries(names).sort((x,y)=>y[1]-x[1])[0]?.[0]||''})}
const plen=q=>{let s=0;for(let i=1;i<q.length;i++)s+=D(q[i-1],q[i]);return s};
for(let i=edges.length-1;i>=0;i--){const x=edges[i],o=edges.findIndex((y,k)=>k<i&&y.a==x.a&&y.b==x.b);if(o>=0&&Math.abs(plen(edges[o].pts)-plen(x.pts))<40)edges.splice(i,1)}
// drop short dead-end stubs
for(let ch=true;ch;){ch=false;for(let n=0;n<nodes.length;n++){if(nodes[n].dead)continue;const inc=edges.filter(x=>x.a==n||x.b==n);if(!inc.length){nodes[n].dead=true;continue}if(inc.length==1&&plen(inc[0].pts)<55){edges.splice(edges.indexOf(inc[0]),1);nodes[n].dead=true;ch=true}}}
// --- landmarks
const lm={};const addNode=(p,o)=>{nodes.push({p,...o});return nodes.length-1};
const splitAt=(ei,q)=>{ // insert a node on the edge at the nearest point to q
 const x=edges[ei];let bi=0,bt=0,bd=1e9;for(let i=1;i<x.pts.length;i++){const a=x.pts[i-1],b=x.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(q[0]-a[0]-t*dx,q[1]-a[1]-t*dz);if(d<bd){bd=d;bi=i;bt=t}}
 const a=x.pts[bi-1],b=x.pts[bi],m=[a[0]+(b[0]-a[0])*bt,a[1]+(b[1]-a[1])*bt];
 if(D(m,nodes[x.a].p)<30)return x.a;if(D(m,nodes[x.b].p)<30)return x.b;
 const n=addNode(m,{});edges.push({a:n,b:x.b,pts:[m,...x.pts.slice(bi)],name:x.name});x.pts=[...x.pts.slice(0,bi),m];x.b=n;return n};
const nearestEdge=q=>{let b=-1,m=1e9;edges.forEach((x,i)=>{for(let k=1;k<x.pts.length;k++){const d=segD(q,x.pts[k-1],x.pts[k]);if(d<m){m=d;b=i}}});return [b,m]};
const hitsBuilding=(a,b,skip)=>{let n=0;for(let t=0;t<=1;t+=.05){const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];for(const s of skip)if(polyD(p,s)<1.5)n++}return n};
const site=(key,polys,label)=>{const c=cen(polys.flat());const [ei,d]=nearestEdge(c);const n0=splitAt(ei,c),q=nodes[n0].p;let t=0;while(t<1&&hitsBuilding(q,[q[0]+(c[0]-q[0])*(t+.02),q[1]+(c[1]-q[1])*(t+.02)],polys)==0)t+=.02;t=Math.max(0,t-4/D(q,c));
 const e0=[q[0]+(c[0]-q[0])*t,q[1]+(c[1]-q[1])*t];if(D(e0,q)<16){nodes[n0].lm=key;nodes[n0].label=label;lm[key]=n0;return}
 const n=addNode(e0,{lm:key,label});edges.push({a:n0,b:n,pts:[q,e0],name:label,spur:1});lm[key]=n};
site('tower',[poly(byId.get(ids.tower))],'Turnul de apă');
site('synagogue',[poly(byId.get(ids.synagogue))],'Sinagoga');
site('churches',[poly(byId.get(ids.church1)),poly(byId.get(ids.church2))],'Bisericile Sfinții Arhangheli');
site('cathedral',[poly(byId.get(ids.cathedral))],'Catedrala Sfântul Dimitrie');
const sq=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
site('monument',[poly(byId.get(ids.monument))],'Monumentul Ostașului Român');
const FL=e.find(x=>x.id==7835446623),flo=sq(...xy(FL),1.3);site('florian',[flo],'Sfântul Florian');
// castle: sits in its moat, joined to the streets by the park paths
const moat=[];{const c=cen(castle);for(let i=0;i<72;i++){const a=i/72*Math.PI*2;let r=5;while(polyD([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r],castle)<9||r<20)r+=.5;moat.push([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r])}for(let k=0;k<3;k++)for(let i=0;i<72;i++){const a=moat[(i+71)%72],b=moat[(i+1)%72];moat[i]=[(a[0]+b[0]+moat[i][0]*2)/4,(a[1]+b[1]+moat[i][1]*2)/4]}}
const tw=nodes[lm.tower].p,cp=moat.slice().sort((a,b)=>D(a,tw)-D(b,tw))[0];lm.castle=addNode(cp,{lm:'castle',label:'Castelul Károlyi'});
const ring=(a,b)=>{const at=q=>moat.reduce((m,p,i)=>D(p,q)<D(moat[m],q)?i:m,0),i=at(a),j=at(b),f=[],g=[];for(let k=i;;k=(k+1)%72){f.push(moat[k]);if(k==j)break}for(let k=i;;k=(k+71)%72){g.push(moat[k]);if(k==j)break}return plen(f)<plen(g)?f:g};
// channels follow mapped park paths only; streets are not reused
const PK=new Map;for(const [u,vs] of F)for(const v of vs)if(!S.get(u)?.has(v))link(PK,u,v);
const starts=[...PK.keys()].filter(k=>Math.min(...moat.map(m=>D(m,P.get(k))))<16);
const smooth=q=>{let r=q;for(let k=0;k<2;k++){const o=[r[0]];for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(r.at(-1));r=o}return r};
const channel=(n,maxGap)=>{const T=nodes[n].p;let best=null;for(const s0 of starts){const d=new Map([[s0,0]]),pr=new Map,done=new Set;while(true){let u=null,m=1e9;for(const [k,v] of d)if(!done.has(k)&&v<m){m=v;u=k}if(u==null)break;done.add(u);const gap=D(P.get(u),T);if(gap<maxGap&&(!best||m+gap*2.5<best.c)){const r=[u];while(pr.has(r[0]))r.unshift(pr.get(r[0]));best={c:m+gap*2.5,r}}for(const v of PK.get(u)||[]){const q=m+D(P.get(u),P.get(v));if(q<(d.get(v)??1e9)&&q<330){d.set(v,q);pr.set(v,u)}}}}return best&&smooth([...pts(best.r),T])};
const lodge=channel(lm.tower,75);
const straight=smooth([cp,[cp[0]-30,cp[1]+38],[cp[0]-52,cp[1]+95],[tw[0]+62,tw[1]-62],tw]);
const gates=[];const join=(n,q)=>{const m=moat.reduce((a,p)=>D(p,q[0])<D(a,q[0])?p:a);let g=gates.find(k=>D(nodes[k].p,m)<30);if(D(m,cp)<30)g=lm.castle;if(g==null){g=addNode(m,{});gates.push(g)}edges.push({a:g,b:n,pts:[nodes[g].p,...q.slice(D(q[0],nodes[g].p)<3?1:0)],name:'Parcul Dendrologic',park:1});return g};
console.log('tower channel from mapped path:',!!lodge);join(lm.tower,lodge&&plen(lodge)<330?lodge:straight);
const cc=cen(castle),ang=p=>Math.atan2(p[1]-cc[1],p[0]-cc[0]),dirs=[ang(tw)];
const cs=nodes.map((n,i)=>i).filter(i=>!nodes[i].dead&&!nodes[i].lm&&!gates.includes(i)).map(i=>({i,q:channel(i,60)})).filter(x=>x.q&&plen(x.q)<300).sort((a,b)=>plen(a.q)-plen(b.q));
for(const {i,q} of cs){if(dirs.length>=5)break;const a=ang(nodes[i].p);if(dirs.some(d=>Math.abs(Math.atan2(Math.sin(a-d),Math.cos(a-d)))<.85))continue;dirs.push(a);join(i,q);console.log('park channel to lamp',i,plen(q).toFixed())}
// the moat itself links castle and gates
{const all=[lm.castle,...gates].map(k=>({k,i:moat.reduce((m,p,i)=>D(p,nodes[k].p)<D(moat[m],nodes[k].p)?i:m,0)})).sort((a,b)=>a.i-b.i);if(all.length>1)for(let k=0;k<all.length;k++){if(all.length==2&&k==1)break;const u=all[k],v=all[(k+1)%all.length],q=[nodes[u.k].p];for(let i=(u.i+1)%72;i!=v.i;i=(i+1)%72)q.push(moat[i]);q.push(nodes[v.k].p);edges.push({a:u.k,b:v.k,pts:q,name:'Castelul Károlyi',park:1})}}
// the 1810 plane tree: its exact spot is not mapped, so it stands by the park channel north-west of the castle
const treeE=edges.filter(x=>x.park).sort((a,b)=>{const h=q=>{const m=q.pts[q.pts.length>>1];return D(m,[-62,-118])};return h(a)-h(b)})[0];const tq=treeE.pts.reduce((m,p)=>D(p,[-62,-118])<D(m,[-62,-118])?p:m),tn=splitAt(edges.indexOf(treeE),tq);nodes[tn].lm='tree';nodes[tn].label='Platanul din 1810';lm.tree=tn;const tree=[nodes[tn].p[0]+11,nodes[tn].p[1]-9];
// split long streets
for(let i=0;i<edges.length;i++){const x=edges[i],L=plen(x.pts);if(L>(x.park?150:160)){const n=Math.ceil(L/130);let want=L/n,acc=0;for(let k=1;k<x.pts.length;k++){const s=D(x.pts[k-1],x.pts[k]);if(acc+s>=want){const t=(want-acc)/s,m=[x.pts[k-1][0]+(x.pts[k][0]-x.pts[k-1][0])*t,x.pts[k-1][1]+(x.pts[k][1]-x.pts[k-1][1])*t];const nn=addNode(m,{});edges.push({...x,a:nn,pts:[m,...x.pts.slice(k)]});x.b=nn;x.pts=[...x.pts.slice(0,k),m];break}acc+=s}}}
// the stable canal: the real footpath along the front of the long stable (OSM way 1306316723), moved a metre towards the wall so that the water touches it. It comes after the splitting, so older streets keep their numbers.
// It gets one lamp, its own: with a lamp at both ends as well, the chain to the churches grew longer and the bots won half as often. So its two halves share the last metres of an older canal and end at that canal's lamp
{const o=poly(byId.get(ids.stable)),g=area(o)<0?o.slice().reverse():o,A=g[3],Z=g[4],L=D(A,Z),d=[(Z[0]-A[0])/L,(Z[1]-A[1])/L],n=[d[1],-d[0]],at=(s,o)=>[A[0]+d[0]*s+n[0]*o,A[1]+d[1]*s+n[1]*o],m=addNode(at(L*.5,4.6),{lm:'stable',label:'Grajdul Károlyi'}),name='Grajdul Károlyi';lm.stable=m;
 const lead=(q,back)=>{const x=edges[nearestEdge(q)[0]],t=back?x.pts.slice().reverse():x.pts,i=t.reduce((m,p,k)=>D(p,q)<D(t[m],q)?k:m,0);return {n:back?x.b:x.a,q:t.slice(0,i+1)}},u=lead([-5,-3],false),v=lead([-77,159],true),M=nodes[m].p;
 edges.push({a:u.n,b:m,pts:[...u.q,...smooth([u.q.at(-1),[-14,4],[-25,11],at(-2.5,7.6),at(6,4.6),at(L*.25,4.6),M]).slice(1)],name,park:1,r:6.4},{a:m,b:v.n,pts:[...smooth([M,at(L*.75,4.6),at(L-7,4.6),at(L+4,6.5),at(L+3,13.5),[-101,132],[-86,149],v.q.at(-1)]),...v.q.slice().reverse().slice(1)],name,park:1,r:6.4})}
// compact ids
const map=new Map;let c=0;nodes.forEach((n,i)=>{if(!n.dead&&edges.some(x=>x.a==i||x.b==i))map.set(i,c++)});const N=nodes.filter((n,i)=>map.has(i));for(const x of edges){x.a=map.get(x.a);x.b=map.get(x.b);x.len=plen(x.pts)}for(const k in lm)lm[k]=map.get(lm[k]);
{const s=new Set([0]),q=[0];while(q.length){const u=q.pop();for(const x of edges)for(const [a,b] of [[x.a,x.b],[x.b,x.a]])if(a==u&&!s.has(b)){s.add(b);q.push(b)}}assert.equal(s.size,N.length,'board is one connected network')}
assert.deepEqual(Object.keys(lm).sort(),['castle','cathedral','churches','florian','monument','stable','synagogue','tower','tree']);for(const k in lm)assert(lm[k]>=0,k);
// --- canals as a signed distance grid (positive = open water), 2 m cells
const G=420,CELL=2,OX=CX-G,OZ=CZ-G,sdf=new Float32Array(G*G).fill(-99);
const LMP=[...Object.entries(ids).map(([k,id])=>[k,poly(byId.get(id))]),['florian',flo],['tree',sq(...tree,1.5)]];
const bl=ways.filter(w=>w.tags?.building&&!Object.values(ids).includes(w.id)).map(w=>({g:poly(w),t:w.tags,id:w.id})).filter(b=>b.g.length>2&&D(cen(b.g),[CX,CZ])<R+25);
const bseg=[];for(const b of bl)for(let i=0;i<b.g.length;i++)bseg.push([b.g[i],b.g[(i+1)%b.g.length]]);
const clear=p=>{let m=99;for(const s of bseg)if(Math.abs(s[0][0]-p[0])<60&&Math.abs(s[0][1]-p[1])<60)m=Math.min(m,segD(p,s[0],s[1]));return m};
const brush=(p,r)=>{const x0=Math.max(0,Math.floor((p[0]-r-12-OX)/CELL)),x1=Math.min(G-1,Math.ceil((p[0]+r+12-OX)/CELL)),z0=Math.max(0,Math.floor((p[1]-r-12-OZ)/CELL)),z1=Math.min(G-1,Math.ceil((p[1]+r+12-OZ)/CELL));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const d=r-Math.hypot(OX+x*CELL-p[0],OZ+z*CELL-p[1]),i=z*G+x;if(d>sdf[i])sdf[i]=d}};
const stroke=(q,lo,hi)=>{let pr=null;for(let i=1;i<q.length;i++){const L=D(q[i-1],q[i]),n=Math.max(1,Math.ceil(L/1.5));for(let k=0;k<=n;k++){const p=[q[i-1][0]+(q[i][0]-q[i-1][0])*k/n,q[i-1][1]+(q[i][1]-q[i-1][1])*k/n];let r=lo==hi?lo:Math.max(lo,Math.min(hi,clear(p)-1.2));pr=pr==null?r:pr+(r-pr)*.15;brush(p,pr)}}};
for(const x of edges)stroke(x.pts,x.r??4.5,x.r??(x.park?4.5:8.5));
stroke([...moat,moat[0]],5.5,5.5);for(const n of N)brush(n.p,n.lm?9:7.5);
// buildings: push walls out of the canals, drop what cannot be saved
const S2=(p)=>{const x=(p[0]-OX)/CELL,z=(p[1]-OZ)/CELL,i=Math.floor(x),j=Math.floor(z);if(i<0||j<0||i>G-2||j>G-2)return -99;const u=x-i,v=z-j,a=sdf[j*G+i],b=sdf[j*G+i+1],d=sdf[j*G+G+i],f=sdf[j*G+G+i+1];return (a*(1-u)+b*u)*(1-v)+(d*(1-u)+f*u)*v};
let moved=0,dropped=0;const out=[];
for(const b of bl){const g=b.g.map(p=>p.slice());let mv=false;for(const p of g)for(let k=0;k<40&&S2(p)>-.9;k++){const gx=S2([p[0]+1,p[1]])-S2([p[0]-1,p[1]]),gz=S2([p[0],p[1]+1])-S2([p[0],p[1]-1]),l=Math.hypot(gx,gz)||1;p[0]-=gx/l*.5;p[1]-=gz/l*.5;mv=true}
 let bad=Math.abs(area(g))<14||Math.sign(area(g))!=Math.sign(area(b.g))||Math.abs(area(g))<Math.abs(area(b.g))*.35;for(let i=0;i<g.length&&!bad;i++){const a=g[i],q=g[(i+1)%g.length];for(let t=0;t<=1;t+=.1)if(S2([a[0]+(q[0]-a[0])*t,a[1]+(q[1]-a[1])*t])>.2)bad=true}
 if(bad){dropped++;continue}if(mv)moved++;if(area(g)<0)g.reverse();const A=Math.abs(area(g)),lv=+b.t['building:levels'],h=lv?lv*3.1+1:/apartments/.test(b.t.building)?15.5:A<60?3.4:A<160?4.6:A<420?6.8:A<900?8.6:10.5;
 out.push({g:g.map(p=>p.map(v=>+v.toFixed(2))),h:+(h+(b.id%7)*.13).toFixed(2),k:/apartments/.test(b.t.building)||lv>3?'block':'house',s:b.id%1000})}
// audit the canals
let stuck=0,samp=0;for(const x of edges)for(let i=1;i<x.pts.length;i++)for(let t=0;t<=1;t+=.1){const p=[x.pts[i-1][0]+(x.pts[i][0]-x.pts[i-1][0])*t,x.pts[i-1][1]+(x.pts[i][1]-x.pts[i-1][1])*t];samp++;if(S2(p)<3.2){stuck++;if(stuck<12)console.log("tight",p.map(Math.round),S2(p).toFixed(1),x.name)}for(const [k,g] of LMP)if(polyD(p,g)<1)console.log('canal touches',k,p.map(Math.round))}
if(!process.env.LOOSE)assert.equal(stuck,0,'every canal centre has 3.2 m of water on both sides');
const by=new Uint8Array(G*G);for(let i=0;i<by.length;i++)by[i]=Math.max(0,Math.min(255,Math.round((sdf[i]+12)*10)));
const r1=v=>+v.toFixed(2),rp=q=>q.map(p=>p.map(r1));
const deg=N.map((_,i)=>edges.filter(x=>x.a==i||x.b==i).length);
const W={cx:CX,cz:CZ,r:R,grid:{n:G,cell:CELL,ox:OX,oz:OZ,b64:Buffer.from(by).toString('base64')},nodes:N.map((n,i)=>({x:r1(n.p[0]),z:r1(n.p[1]),lm:n.lm,label:n.label,deg:deg[i]})),edges:edges.map(x=>({a:x.a,b:x.b,name:x.name,len:r1(x.len),park:x.park,pts:rp(x.pts)})),lm,buildings:out,sites:Object.fromEntries(LMP.map(([k,g])=>[k,rp(area(g)<0?g.reverse():g)])),park:rp(park),moat:rp(moat)};
// centre lines bend around walls that stand in the water, such as the round corner towers of the castle
{const so=solids(W),wl=(x,z)=>wallAt(so,x,z);for(const e of W.edges)for(let n=0;n<6;n++){let m=1.7,k=0,q;for(let i=1;i<e.pts.length;i++){const a=e.pts[i-1],b=e.pts[i],l=D(a,b);for(let t=1;t<l;t+=.5){const x=a[0]+(b[0]-a[0])*t/l,z=a[1]+(b[1]-a[1])*t/l,d=wl(x,z);if(d<m){m=d;k=i;q=[x,z]}}}if(!q)break;const a=e.pts[k-1],b=e.pts[k],l=D(a,b),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;let best;for(let o=.5;o<9&&!best;o+=.25)for(const s of [1,-1])if(!best&&wl(q[0]+nx*o*s,q[1]+nz*o*s)>2.6)best=[q[0]+nx*o*s,q[1]+nz*o*s];if(!best)break;e.pts.splice(k,0,best.map(r1));e.len=r1(plen(e.pts));console.log('bent',e.name,best.map(Math.round))}}
fs.mkdirSync('public',{recursive:true});fs.writeFileSync('public/world.json',JSON.stringify(W));
console.log({lamps:N.length,streets:edges.length,loops:edges.length-N.length+1,deadEnds:deg.filter(d=>d==1).length,km:+(edges.reduce((s,x)=>s+x.len,0)/1000).toFixed(2),maxLen:Math.max(...edges.map(x=>x.len))|0,minLen:Math.min(...edges.map(x=>x.len))|0,buildings:out.length,moved,dropped,kb:fs.statSync('public/world.json').size>>10,lm});
// svg preview
const sv=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${OX} ${OZ} ${2*G} ${2*G}" width="1000" height="1000"><rect x="${OX}" y="${OZ}" width="999" height="999" fill="#23301f"/>`];for(let z=0;z<G;z++)for(let x=0;x<G;x++)if(sdf[z*G+x]>0)sv.push(`<rect x="${OX+x*CELL-1}" y="${OZ+z*CELL-1}" width="2.1" height="2.1" fill="#1d4a66"/>`);
for(const b of out)sv.push(`<polygon points="${b.g.map(p=>p.join()).join(' ')}" fill="#a5673f"/>`);for(const [,g] of LMP)sv.push(`<polygon points="${g.map(p=>p.join()).join(' ')}" fill="#fff"/>`);for(const x of edges)sv.push(`<polyline points="${x.pts.map(p=>p.join()).join(' ')}" fill="none" stroke="${x.park?'#6f6':'#fd8'}" stroke-width="1.2"/>`);N.forEach((n,i)=>sv.push(`<circle cx="${n.p[0]}" cy="${n.p[1]}" r="5" fill="${n.lm?'#f55':'#fc0'}"/><text x="${n.p[0]+5}" y="${n.p[1]}" font-size="11" fill="#fff">${i}${n.lm||''}</text>`));sv.push('</svg>');fs.writeFileSync(process.argv[2]||'data/board.svg',sv.join(''));
