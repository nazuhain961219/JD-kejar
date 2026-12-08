import express from 'express';
import {createServer} from 'node:http';
import {randomBytes,randomInt} from 'node:crypto';
import {Server} from 'socket.io';
import QRCode from 'qrcode';
import {maps,avatars,kinds,W,H,hits,obstacles} from './public/maps.js';

const app=express(), http=createServer(app), io=new Server(http,{maxHttpBufferSize:8192});
const rooms=new Map(), letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const token=()=>randomBytes(24).toString('base64url');
const codeOf=value=>typeof value==='string'?value.toUpperCase().trim():'';
app.get('/health',(_req,res)=>res.json({ok:true}));
app.get('/qr/:code',async(req,res)=>{
 const code=codeOf(req.params.code);
 if(!rooms.has(code)) return res.sendStatus(404);
 const origin=process.env.PUBLIC_ORIGIN || (req.get('x-forwarded-proto')?.split(',')[0] || req.protocol)+'://'+req.get('host');
 const qr=await QRCode.toBuffer(new URL('/?bilik='+code,origin).href,{width:240,margin:2});
 res.type('png').send(qr);
});
if(process.env.JD_HANDOFF_DIR)app.use('/persediaan',express.static(process.env.JD_HANDOFF_DIR));
app.use(express.static('public'));
const mapOf=r=>maps[r.map];
function position(r,spread=0,list=[]) {
 const m=mapOf(r);
 const blocked=[...m.walls,...(m.doors||[]),...obstacles(m,0).filter(b=>b.type==='moving')];
 for(let i=0;i<800;i++){
  const x=randomInt(46,W-46), y=randomInt(46,H-46);
  if(!hits(x,y,blocked,20)&&list.every(p=>Math.hypot(p.x-x,p.y-y)>spread))return {x,y};
 }
 return {x:52,y:52};
}
function scatter(r,type) {
 const bonus=mapOf(r).bonus;
 const where=bonus&&type==='gold'&&!r.items.some(i=>Math.hypot(i.x-bonus.x,i.y-bonus.y)<25)
  ? {x:bonus.x,y:bonus.y}:position(r,25,r.items);
 r.items.push({id:++r.serial,type,...where});
}
function state(r,now) {
 const players=[...r.players.values()].map(p=>({
  id:p.id,name:p.name,avatar:p.avatar,x:p.x,y:p.y,face:p.face,score:p.score,
  connected:!!p.socket,shield:p.shield>now,speed:p.speed>now,mission:p.mission
 }));
 players.sort((a,b)=>b.score-a.score||a.id-b.id);
 return {code:r.code,map:r.map,minutes:r.minutes,phase:r.phase,now,start:r.start,end:r.end,
  players,items:r.items,blocks:obstacles(mapOf(r),Math.max(0,Math.min(now,r.end||now)-(r.start||now)))};
}
function publish(r,now=Date.now()) {io.to(r.code).emit('state',state(r,now));}
function reset(r){
 r.items=[];r.respawns=[];r.start=0;r.end=0;
 const placed=[];
 for(const p of r.players.values()){
  Object.assign(p,position(r,43,placed),{score:0,face:1,xInput:0,yInput:0,shield:0,speed:0,hurt:0,portal:0,mission:0,lastInput:0});
  placed.push(p);
 }
}
io.on('connection',socket=>{
 let room, player, role;
 function detach(){
  if(!room)return;
  if(player?.socket===socket.id){player.socket=null;player.xInput=0;player.yInput=0;}
  socket.leave(room.code);publish(room);room=null;player=null;role=null;
 }
 function attach(r,newRole,p,credential,reply){
  detach();room=r;role=newRole;player=p;
  if(p){
   const old=io.sockets.sockets.get(p.socket);
   if(old&&old!==socket){old.emit('replaced');old.disconnect();}
   p.socket=socket.id;
  }
  socket.join(r.code);
  reply({ok:true,code:r.code,role,id:p?.id,token:credential});
  publish(r);
 }
 socket.on('create',(data,reply)=>{
  if(typeof reply!=='function')return;
  if(rooms.size>=150)return reply({error:'Pelayan penuh. Cuba sebentar lagi.'});
  let code;
  do {code=Array.from({length:6},()=>letters[randomInt(letters.length)]).join('');}while(rooms.has(code));
  const options=data||{};
  const r={code,host:token(),phase:'lobby',map:Number.isInteger(options.map)&&maps[options.map]?options.map:0,
   minutes:[3,5,10].includes(options.minutes)?options.minutes:3,players:new Map(),serial:0,created:Date.now()};
  reset(r);rooms.set(code,r);attach(r,'host',null,r.host,reply);
 });
 socket.on('join',(data,reply)=>{
  if(typeof reply!=='function')return;
  const d=data||{},r=rooms.get(codeOf(d.code));
  if(!r)return reply({error:'Kod bilik tidak ditemui.'});
  if(typeof d.token==='string'){
   if(d.token===r.host)return attach(r,'host',null,r.host,reply);
   const existing=r.players.get(d.token);
   if(existing)return attach(r,'player',existing,d.token,reply);
   return reply({error:'Sesi ini sudah tamat. Sila sertai semula.'});
  }
  if(d.projector)return attach(r,'projector',null,null,reply);
  if(r.phase!=='lobby')return reply({error:'Permainan sudah bermula.'});
  if(r.players.size>=15)return reply({error:'Bilik penuh. Maksimum 15 pemain.'});
  const name=typeof d.name==='string'?d.name.trim().replace(/[\p{Cc}\p{Cf}]/gu,'').slice(0,20):'';
  if(!name)return reply({error:'Masukkan nama panggilan anda.'});
  const key=token();
  const p={id:++r.serial,name,avatar:Number.isInteger(d.avatar)&&avatars[d.avatar]?d.avatar:0,
   ...position(r,43,[...r.players.values()]),face:1,score:0,xInput:0,yInput:0,mission:0};
  r.players.set(key,p);attach(r,'player',p,key,reply);
 });
 socket.on('launch',(_data,reply)=>{
  if(typeof reply!=='function')return;
  if(role!=='host'||room?.phase!=='lobby')return reply({error:'Hanya hos boleh memulakan sesi.'});
  if(![...room.players.values()].some(p=>p.socket))return reply({error:'Tunggu sekurang-kurangnya seorang pemain.'});
  for(const [key,p] of room.players)if(!p.socket)room.players.delete(key);
  reset(room);
  for(const [type,count] of Object.entries({jd:60,gold:8,crystal:3,file:2,mission:2,trap:9,speed:3,shield:3}))
   for(let i=0;i<count;i++)scatter(room,type);
  room.start=Date.now()+3000;
  room.end=room.start+room.minutes*60000;
  room.phase='countdown';publish(room);reply({ok:true});
 });
 socket.on('replay',()=>{
  if(role!=='host'||room?.phase!=='finished')return;
  for(const [key,p] of room.players)if(!p.socket)room.players.delete(key);
  reset(room);room.phase='lobby';publish(room);
 });
 socket.on('settings',data=>{
  if(role!=='host'||room?.phase!=='lobby'||!data)return;
  if(Number.isInteger(data.map)&&maps[data.map])room.map=data.map;
  if([3,5,10].includes(data.minutes))room.minutes=data.minutes;
  reset(room);publish(room);
 });
 socket.on('move',data=>{
  if(!player||player.socket!==socket.id||room?.phase!=='running'||!data)return;
  player.xInput=Number.isFinite(data.x)?Math.sign(data.x):0;
  player.yInput=Number.isFinite(data.y)?Math.sign(data.y):0;
  player.lastInput=Date.now();
 });
 socket.on('leave',()=>{
  if(room?.phase==='lobby'&&player){
   for(const [key,p] of room.players)if(p===player)room.players.delete(key);
  }
  detach();
 });
 socket.on('disconnect',detach);
});
let last=Date.now(),frame=0;
setInterval(()=>{
 const now=Date.now(),dt=Math.min(.075,(now-last)/1000);last=now;frame++;
 for(const r of rooms.values()){
  if(now-r.created>8*3600000&&r.phase!=='running'&&r.phase!=='countdown'){rooms.delete(r.code);continue;}
  if(r.phase==='countdown'&&now>=r.start){r.phase='running';publish(r,now);}
  if(r.phase!=='running')continue;
  if(now>=r.end){r.phase='finished';publish(r,now);continue;}
  const map=mapOf(r),blocks=obstacles(map,now-r.start);
  for(const p of r.players.values()){
   if(!p.socket)continue;
   if(hits(p.x,p.y,blocks)){
    // A closing door or moving obstacle must never pin a player.
    for(let d=5;d<=85&&hits(p.x,p.y,blocks);d+=5){
     const candidate=[[p.x+d,p.y],[p.x-d,p.y],[p.x,p.y+d],[p.x,p.y-d]].find(([x,y])=>!hits(x,y,blocks));
     if(candidate)[p.x,p.y]=candidate;
    }
    if(hits(p.x,p.y,blocks))Object.assign(p,position(r,35,[...r.players.values()]));
   }
   const norm=Math.hypot(p.xInput,p.yInput);
   if(norm&&now-p.lastInput<650){
    const factor=(p.speed>now?253:169)*dt/norm;
    const x=p.x+p.xInput*factor,y=p.y+p.yInput*factor;
    if(!hits(x,p.y,blocks))p.x=x;
    if(!hits(p.x,y,blocks))p.y=y;
    if(p.xInput)p.face=p.xInput;
   }
   const gate=map.secret?.findIndex(s=>Math.hypot(s.x-p.x,s.y-p.y)<23);
   if(gate>=0&&now>p.portal){p.x=gate===0?937:63;p.y=311;p.portal=now+1600;}
   for(let i=r.items.length-1;i>=0;i--){
    const item=r.items[i];
    if(Math.hypot(item.x-p.x,item.y-p.y)>22)continue;
    if(item.type==='trap'){
     if(p.hurt>now)continue;
     p.hurt=now+1800;
     if(p.shield>now){p.shield=0;io.to(p.socket).emit('effect',{text:'Perisai menyerap perangkap!',type:'shield'});continue;}
    }
    if(item.type==='mission'){
     if(p.mission<5)continue;
     p.mission=0;
    }
    if(item.type==='jd')p.mission=Math.min(5,p.mission+1);
    if(item.type==='speed')p.speed=now+5500;
    if(item.type==='shield')p.shield=now+9000;
    const points=kinds[item.type].points;
    p.score+=points;
    io.to(p.socket).emit('effect',{text:points?(points>0?'+':'')+points:kinds[item.type].name,type:item.type});
    r.items.splice(i,1);
    r.respawns.push({type:item.type,at:now+(item.type==='jd'?2400:6800)});
   }
  }
  r.respawns=r.respawns.filter(s=>{if(s.at>now)return true;scatter(r,s.type);return false;});
  if(frame%2===0)publish(r,now);
 }
},25).unref();
http.listen(Number(process.env.PORT)||3000,'0.0.0.0');
