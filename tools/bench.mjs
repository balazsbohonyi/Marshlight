import http from 'node:http';import fs from 'node:fs';import {spawn} from 'node:child_process';import os from 'node:os';import path from 'node:path';
const prof=fs.mkdtempSync(path.join(os.tmpdir(),'ml-'));let ch;
const s=http.createServer((q,r)=>{if(q.method=='POST'){let b='';q.on('data',c=>b+=c);q.on('end',()=>{console.log(b);r.end();ch.kill();s.close();s.closeAllConnections();setTimeout(()=>{try{fs.rmSync(prof,{recursive:true,force:true,maxRetries:9})}catch{}process.exit()},700)});return}
const u=q.url.split('?')[0];try{const f=fs.readFileSync('.'+(u=='/'?'/tools/bench.html':u));r.setHeader('content-type',u.endsWith('.js')?'text/javascript':'text/html');r.end(f)}catch{r.statusCode=404;r.end()}}).listen(0,'127.0.0.1',()=>{ch=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--user-data-dir='+prof,'http://127.0.0.1:'+s.address().port],{stdio:'ignore'})});
setTimeout(()=>{console.log('timeout');ch.kill();process.exit(1)},100000);
