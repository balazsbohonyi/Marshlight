import fs from 'node:fs';
const e=JSON.parse(fs.readFileSync('data/osm-raw.json')).elements,K=111320,C=Math.cos(47.6838*Math.PI/180);
const xy=p=>[(p.lon-22.4668)*K*C,-(p.lat-47.6838)*K],ok=/^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian)$/;
const segs=[];let inside=0;for(const w of e)if(w.tags?.building&&w.geometry)for(let i=1;i<w.geometry.length;i++)segs.push([...xy(w.geometry[i-1]),...xy(w.geometry[i])]);
const near=segs.filter(s=>Math.hypot(s[0],s[1])<520);
const sd=(x,z,s)=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-s[0]-t*dx,z-s[1]-t*dz)};
const D=[];for(const w of e)if(w.type=='way'&&ok.test(w.tags?.highway))for(let i=1;i<w.geometry.length;i++){const a=xy(w.geometry[i-1]),b=xy(w.geometry[i]),L=Math.hypot(a[0]-b[0],a[1]-b[1]);for(let t=0;t<L;t+=5){const x=a[0]+(b[0]-a[0])*t/L,z=a[1]+(b[1]-a[1])*t/L;if(Math.hypot(x,z)<400){let m=99;for(const s of near)m=Math.min(m,sd(x,z,s));D.push([m,Math.round(x),Math.round(z)])}}}
D.sort((a,b)=>a[0]-b[0]);const q=p=>D[Math.floor(p*(D.length-1))][0].toFixed(1);console.log('samples',D.length,'half clearance centre-line to nearest wall: min',q(0),'p1',q(.01),'p5',q(.05),'p25',q(.25),'median',q(.5),'p75',q(.75));console.log('under 3 m:',D.filter(d=>d[0]<3).length,JSON.stringify(D.slice(0,5)));
