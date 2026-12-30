import fs from 'node:fs';
const e=JSON.parse(fs.readFileSync('data/osm-raw.json')).elements;
const LAT=47.6838,LON=22.4668,K=111320,C=Math.cos(LAT*Math.PI/180);
const xy=p=>[(p.lon-LON)*K*C,-(p.lat-LAT)*K];
const R=+process.argv[2]||550;
const ok=/^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian|service)$/;
const inb=p=>Math.abs(p[0])<R&&Math.abs(p[1])<R;
for(const incl of [false,true]){
 const adj=new Map(),pos=new Map();let len=0;
 for(const w of e)if(w.type=='way'&&w.tags?.highway&&ok.test(w.tags.highway)&&(incl||w.tags.highway!='service')){
  for(let i=1;i<w.nodes.length;i++){const a=w.nodes[i-1],b=w.nodes[i],A=xy(w.geometry[i-1]),B=xy(w.geometry[i]);if(!inb(A)||!inb(B))continue;pos.set(a,A);pos.set(b,B);
   (adj.get(a)||adj.set(a,new Set).get(a)).add(b);(adj.get(b)||adj.set(b,new Set).get(b)).add(a);len+=Math.hypot(A[0]-B[0],A[1]-B[1]);}}
 const seen=new Set();const comps=[];for(const s of adj.keys())if(!seen.has(s)){let st=[s],n=0,ed=0;seen.add(s);while(st.length){const u=st.pop();n++;for(const v of adj.get(u)){ed++;if(!seen.has(v)){seen.add(v);st.push(v)}}}comps.push([n,ed/2,ed/2-n+1])}
 comps.sort((a,b)=>b[0]-a[0]);const j=[...adj.values()].filter(s=>s.size>=3).length,d=[...adj.values()].filter(s=>s.size==1).length;
 console.log(R,incl?'with service':'streets only','km',(len/1000).toFixed(1),'junctions',j,'dead ends',d,'comps(n,e,loops)',JSON.stringify(comps.slice(0,4)));
}
const lm=['Castelul Károlyi','Gara Carei','Sinagoga din Carei','Primăria Carei','Biserica Sf. Iosif','Biserica Reformată Maghiară','Biserica Greco-Catolică','Catedrala „Sfântul Mare Mucenic Dimitrie”','Biserica Romano-Catolică „Sfinții Arhangheli Mihail și Gavril”','Biserica „ Sfinții Arhangheli Mihail și Gavril”','Parc Dendrologic','Parcul Șomoș'];
for(const x of e){if(lm.includes(x.tags?.name)||/water_tower/.test(x.tags?.man_made||'')||x.tags?.man_made=='tower'){const g=x.geometry||x.members?.[0].geometry;const c=g?xy({lat:g.reduce((s,p)=>s+p.lat,0)/g.length,lon:g.reduce((s,p)=>s+p.lon,0)/g.length}):xy(x);console.log(x.type,x.id,x.tags.name||x.tags.man_made,c.map(Math.round).join(','),JSON.stringify(x.tags).slice(0,220))}}
let nb=0;for(const x of e)if(x.tags?.building&&x.geometry&&inb(xy(x.geometry[0])))nb++;console.log('buildings in area',nb);
