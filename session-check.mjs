import assert from 'node:assert/strict';
import {io} from 'socket.io-client';
import {maps,obstacles,hits,kinds,W,H} from '../public/maps.js';
const root='http://127.0.0.1:3000',clients=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function connect(){
 const c=io(root,{forceNew:true,reconnection:false});clients.push(c);
 c.on('state',s=>c.state=s);
 await new Promise((resolve,reject)=>{c.once('connect',resolve);c.once('connect_error',reject)});
 return c;
}
const call=(c,name,data)=>c.timeout(3000).emitWithAck(name,data);
async function until(check,ms=5000){
 const end=Date.now()+ms;
 while(Date.now()<end){const v=check();if(v)return v;await wait(30)}
 assert.fail('Keadaan yang dijangka tidak diterima');
}
function path(s,p,target){
 const queue=[{x:p.x,y:p.y}], seen=new Set();
 for(let i=0;i<queue.length;i++){
  const n=queue[i],d=Math.hypot(n.x-target.x,n.y-target.y);
  if(d<13)return n.first;
  for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=n.x+x*11,ny=n.y+y*11,k=Math.round(nx)+','+Math.round(ny);
   if(seen.has(k)||hits(nx,ny,s.blocks,14))continue;
   seen.add(k);queue.push({x:nx,y:ny,first:n.first||{x,y}});
  }
 }
}
try{
 for(const m of maps){
  for(let elapsed=0;elapsed<9000;elapsed+=300){
   const b=obstacles(m,elapsed),free=new Set();
   for(let y=38;y<H-35;y+=8)for(let x=38;x<W-35;x+=8)if(!hits(x,y,b))free.add(x+','+y);
   const queue=[[38,38]];free.delete('38,38');
   for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    for(const [nx,ny] of [[x-8,y],[x+8,y],[x,y-8],[x,y+8]])if(free.delete(nx+','+ny))queue.push([nx,ny]);
   }
   assert.equal(free.size,0,m.name+' disconnected at '+elapsed+' '+[...free]);
  }
 }
 console.log('Laluan 3 peta bersambung pada 30 keadaan halangan setiap peta.');
 const host=await connect(), room=await call(host,'create',{map:0,minutes:3});
 assert.match(room.code,/^[A-Z0-9]{6}$/);
 const qr=await fetch(root+'/qr/'+room.code);
 assert.equal(qr.headers.get('content-type'),'image/png');assert.ok((await qr.arrayBuffer()).byteLength>300);
 const proj=await connect();assert.equal((await call(proj,'join',{code:room.code,projector:true})).role,'projector');
 assert.ok((await call(proj,'launch',{})).error);
 const team=await Promise.all(Array.from({length:15},connect));
 const credentials=await Promise.all(team.map((c,i)=>call(c,'join',{code:room.code,name:'Pemain '+(i+1),avatar:i%6})));
 assert.ok(credentials.every(c=>c.ok));
 const extra=await connect();assert.match((await call(extra,'join',{code:room.code,name:'Lebihan'})).error,/penuh/);
 await until(()=>host.state?.players.length===15&&proj.state?.players.length===15);
 console.log('15 peserta, hos dan projektor aktif serentak. Pemain ke-16 ditolak.');
 assert.ok((await call(host,'launch',{})).ok);
 await until(()=>team.every(c=>c.state.phase==='countdown'));
 assert.ok(team.every(c=>c.state.start===host.state.start&&c.state.end===host.state.end));
 assert.equal(host.state.end-host.state.start,180000);
 await until(()=>team.every(c=>c.state.phase==='running'));
 const c=team[0],id=credentials[0].id;
 const started=c.state.players.find(p=>p.id===id);
 let p=started;
 for(let i=0;i<180&&p.score===0;i++){
  const target=c.state.items.filter(o=>['jd','gold','crystal','file'].includes(o.type)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  c.emit('move',path(c.state,p,target)||{x:Math.sign(target.x-p.x),y:Math.sign(target.y-p.y)});
  await wait(55);p=c.state.players.find(p=>p.id===id);
 }
 assert.ok(p.score>0);assert.ok(Math.hypot(started.x-p.x,started.y-p.y)>4);
 c.disconnect();
 await until(()=>host.state.players.find(o=>o.id===id&&!o.connected));
 const expected=host.state.players.find(o=>o.id===id).score;
 const resumed=await connect(),ret=await call(resumed,'join',{code:room.code,token:credentials[0].token});
 assert.equal(ret.id,id);
 await until(()=>resumed.state?.players.some(o=>o.id===id&&o.connected&&o.score===expected));
 console.log('Kiraan detik dengan cap masa yang sama, pergerakan, kutipan mata dan pemulihan '+expected+' mata disahkan.');
 await until(()=>host.state.phase==='finished'&&resumed.state.phase==='finished'&&proj.state.phase==='finished',190000);
 assert.ok(host.state.players[0].score>=expected);
 assert.deepEqual(host.state.players,proj.state.players);
 host.emit('replay');await until(()=>host.state.phase==='lobby'&&proj.state.phase==='lobby'&&resumed.state.phase==='lobby');
 assert.ok(host.state.players.every(p=>p.score===0));
 console.log('Sesi 3 minit tamat, keputusan sepadan dan bilik boleh digunakan semula.');
}finally{for(const c of clients)c.disconnect()}
