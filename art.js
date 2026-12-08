import {W,H,maps,avatars,kinds} from './maps.js';

function poly(c,points,fill,stroke){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function box(c,x,y,w,h,r,fill,stroke){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.stroke()}
}
function oval(c,x,y,w,h,fill){
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
export function robot(c,x,y,color,scale=1,face=1,t=0){
 c.save();c.translate(x,y);c.scale(scale,scale);
 oval(c,0,4,16,5,'#120b27a6');c.scale(face,1);
 const step=Math.sin(t)*2,bob=Math.abs(step)*.6;
 box(c,-12,-5+step,9,10,3,'#1e1738');box(c,3,-5-step,9,10,3,'#1e1738');
 c.translate(0,-bob);
 box(c,-13,-22,26,23,8,'#36264e','#19112c');box(c,-9,-20,18,18,6,color);
 box(c,-18,-19,7,13,3,color,'#1a1332');box(c,11,-19,7,13,3,color,'#1a1332');
 box(c,-3,-10,6,4,1,'#fff3d5');
 c.strokeStyle='#201633';c.lineWidth=4;c.beginPath();c.moveTo(3,-34);c.lineTo(7,-45);c.stroke();
 oval(c,7,-45,3.5,3.5,'#ffe18c');
 box(c,-16,-39,32,24,8,color,'#211337');box(c,-12,-34,25,14,5,'#252044');
 box(c,-8,-30,4,6,2,'#fff7df');box(c,3,-30,4,6,2,'#fff7df');box(c,-11,-38,20,3,1,'#ffffff64');
 c.restore();
}
export function portrait(canvas,index){
 const c=canvas.getContext('2d');robot(c,25,43,avatars[index],.88);
}

export function illustration(canvas,mapIndex=0,close=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const pal=[
  {tile:['#4f3983','#543e8d','#4a3778'],edge:'#b294ee',side:'#332056',wall:'#8e70cd',top:'#c6a4ff',wood:'#ffa586',accent:'#78e2dc'},
  {tile:['#603467','#6a3d73','#593166'],edge:'#f0a7d1',side:'#43234d',wall:'#a55b9d',top:'#efabd9',wood:'#eb9bc4',accent:'#ffe09d'},
  {tile:['#28496b','#2d5276','#274466'],edge:'#7de6ee',side:'#18304f',wall:'#4386a0',top:'#8de4ec',wood:'#84c9ea',accent:'#d69cff'}
 ][mapIndex];
 const factor=Math.min(w/1000,h/(close?470:730))*(close?1.16:1);
 c.translate(w/2,h*(close?.49:.54));c.scale(factor,factor);c.lineWidth=1.7;
 const p=(x,y,z=0)=>[(x-y)*35,(x+y-11)*19-z];
 function slab(x,y,dx,dy,z,t,top,left,right,line='#24183e'){
  const a=p(x,y,z),b=p(x+dx,y,z),d=p(x,y+dy,z),e=p(x+dx,y+dy,z);
  poly(c,[d,e,p(x+dx,y+dy,z-t),p(x,y+dy,z-t)],left,line);
  poly(c,[b,e,p(x+dx,y+dy,z-t),p(x+dx,y,z-t)],right,line);
  poly(c,[a,b,e,d],top,line);
 }
 oval(c,0,124,370,104,'#1c10394f');
 slab(0,0,11,11,0,32,pal.tile[0],pal.side,'#31255d',pal.edge);
 for(let y=0;y<11;y++)for(let x=0;x<11;x++)
  poly(c,[p(x,y),p(x+1,y),p(x+1,y+1),p(x,y+1)],pal.tile[(x*11+y*5)%3],'#bf9ef028');
 poly(c,[p(.05,.05,1),p(10.95,.05,1),p(10.95,10.95,1),p(.05,10.95,1)],null,pal.edge);
 for(let i=0;i<11;i++){
  const [x,y]=p(i+.5,11,0);box(c,x-2,y+15,8,3,1,i%3===0?pal.accent:'#ac84ea');
 }
 const scene=[];
 function put(x,y,draw){scene.push({depth:x+y,draw})}
 function wall(x,y,dx,dy){
  slab(x,y,dx,dy,69,69,pal.top,pal.wall,pal.side);
  slab(x+.02,y+.02,dx-.04,dy-.04,54,5,pal.accent,pal.wall,pal.side);
 }
 for(let i=0;i<10;i++){put(i,-.9,()=>wall(i,0,.98,.23));put(-.9,i,()=>wall(0,i,.23,.98))}
 function desk(x,y,large=false){
  const dx=large?2.1:1.45;
  slab(x+.1,y+.1,dx-.2,.63,24,24,'#a578ce','#553773','#473664');
  slab(x,y,dx,.83,33,10,pal.wood,'#9d5578','#b46a83');
  slab(x+.18,y+.1,.66,.13,60,25,'#b8a3f3','#322c63','#64548b');
  slab(x+.24,y+.24,.55,.18,36,3,pal.accent,'#73497b','#73497b');
  slab(x+dx-.34,y+.25,.15,.15,43,11,'#f9dc83','#c69158','#a76453');
  slab(x+.53,y+.93,.46,.49,15,15,'#694cbe','#3d2b6e','#513887');
  slab(x+.51,y+1.30,.5,.13,34,20,'#a58df4','#6c50bc','#604ba0');
 }
 function cabinet(x,y){
  slab(x,y,1.18,.63,51,51,'#a890e5','#6b57a9','#514185');
  for(let i=0;i<3;i++)slab(x+.08,y+.61,1.02,.06,43-i*13,10,'#c3a8ff','#9881d4','#7e6abb');
 }
 function plant(x,y){
  slab(x,y,.38,.38,20,20,'#ffc0a2','#b66a9a','#b17bae');
  const [sx,sy]=p(x+.18,y+.21,27);
  oval(c,sx,sy,12,16,'#439e97');oval(c,sx-6,sy-9,6,13,'#7bf0c4');oval(c,sx+7,sy-4,7,10,'#9cefc5');
 }
 function meeting(x,y){
  slab(x+.13,y+.12,1.72,.91,23,23,'#6d4ca5','#4c397e','#493366');
  slab(x,y,2,1.16,38,13,pal.wood,'#a15d9d','#aa6da1');
  slab(x+.75,y+.22,.48,.52,41,3,'#ffe8ca','#ddabbb','#97789c');
  for(const i of [.25,1.35])slab(x+i,y+1.25,.4,.36,18,18,pal.top,pal.wall,pal.side);
 }
 function terminal(x,y){
  slab(x,y,.67,.67,54,54,pal.wall,pal.side,'#4d326f');
  slab(x+.07,y+.07,.53,.53,58,6,pal.accent,pal.wall,pal.side);
 }
 const layout=[
  [[1,2,desk],[3.45,2,desk],[5.9,1.3,cabinet],[8.7,1.4,desk],[1.25,5.1,desk],[4,5.2,meeting],[8.5,5.4,cabinet],[2.2,8.2,cabinet],[6.7,8.45,desk],[9.4,8,terminal]],
  [[1.3,1.6,meeting],[5.1,1.6,meeting],[1.35,5,meeting],[5.9,5.1,desk],[8.6,2.5,terminal],[3,8.1,desk],[8,8,meeting]],
  [[1.3,1.4,terminal],[4.4,1.7,desk],[8.6,1.4,terminal],[2.2,4.8,cabinet],[5,5,terminal],[8.4,5.3,cabinet],[1.4,8.6,terminal],[5.2,8.1,desk],[8.7,8.2,terminal]]
 ][mapIndex];
 for(const [x,y,draw] of layout)put(x,y,()=>draw(x,y));
 for(const [x,y] of [[.7,.75],[9.8,.7],[.8,9.7],[9.9,9.7],[7.5,2.9]])put(x,y,()=>plant(x,y));
 function gem(x,y,color){
  const [gx,gy]=p(x,y,10);
  oval(c,gx,gy+10,13,6,color+'32');
  poly(c,[[gx,gy-9],[gx+7,gy],[gx,gy+10],[gx-7,gy]],color,'#f8edffd9');
  poly(c,[[gx,gy-9],[gx,gy],[gx-7,gy]],'#ffffff99');
 }
 [[1,4],[1,7],[2.5,7.3],[3.6,7.7],[4.8,8.25],[7.5,7.1],[8.7,7.2],[9.6,7.2],[7.5,5],[7.6,4],[6.2,3.9],[5.2,3.7],[3.9,3.9],[3.2,4.2],[5.4,1.1],[9,3.4],[5,9.8],[7.5,9.9],[5.7,5.75]].forEach(([x,y],i)=>put(x,y,()=>gem(x,y,[pal.accent,'#ffdd86','#ebadff'][i%3])));
 [[2.05,4.25,2],[6.7,2.9,0],[6.0,7.1,5],[3.65,8.55,1],[8.5,6.8,4]].forEach(([x,y,i])=>put(x,y,()=>{
  const [sx,sy]=p(x,y,4);robot(c,sx,sy,avatars[(i+mapIndex)%avatars.length],1.41,i%2===0?1:-1,1);
 }));
 scene.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw());
 for(const [x,y,r] of [[-397,-103,7],[335,-123,5],[-310,103,5],[356,50,5],[273,-179,7],[-220,-168,5],[218,169,8],[-140,219,7]]){
  poly(c,[[x,y-r],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r],[x-2,y+2],[x-r,y],[x-2,y-2]],pal.edge);
 }
}

function obstacle(c,b){
 const [top,left,edge]=({
  desk:['#c595e7','#594477','#8e6cba'],cabinet:['#9e8de2','#4f437a','#786dae'],
  meeting:['#e29abb','#75496e','#b773a2'],pantry:['#7bbeb9','#3d6a78','#64a19e'],
  wall:['#8e76cc','#473761','#7058a6'],door:['#84d8de','#3a637f','#65b0cd'],
  printer:['#c0accf','#5f4b75','#9a87b9'],moving:['#f1bd77','#7d4c57','#ba7866']
 })[b.type];
 box(c,b.x+3,b.y+4,b.w+3,b.h+3,6,'#140e2b80');
 box(c,b.x,b.y,b.w,b.h,5,left,edge);box(c,b.x+2,b.y+1,b.w-4,b.h-8,4,top);
 box(c,b.x+4,b.y+3,b.w-8,3,1,'#ffffff44');
 if(b.type==='desk'){
  for(let x=b.x+13;x<b.x+b.w-28;x+=48){
   box(c,x,b.y+9,28,13,2,'#312749');box(c,x+3,b.y+10,22,8,1,'#84e8ed');
   box(c,x+6,b.y+25,16,4,1,'#73558f');
  }
 }else if(b.type==='cabinet'){
  if(b.w>b.h){
   for(let x=b.x+10;x<b.x+b.w-20;x+=30)box(c,x,b.y+16,17,4,1,left);
  } else for(let y=b.y+13;y<b.y+b.h-16;y+=25)box(c,b.x+9,y,b.w-18,4,1,left);
 }else if(b.type==='meeting'){
  for(let x=b.x+12;x<b.x+b.w-16;x+=30){box(c,x,b.y+6,17,5,2,left);box(c,x,b.y+b.h-15,17,5,2,left)}
  box(c,b.x+b.w/2-10,b.y+b.h/2-7,20,11,2,'#ffedda');
 }else if(b.type==='printer'){
  box(c,b.x+9,b.y+11,b.w-18,7,2,left);box(c,b.x+13,b.y+18,b.w-26,12,2,'#fff1e8');
 }else if(b.type==='pantry'){
  for(let x=b.x+15;x<b.x+b.w-13;x+=23)oval(c,x,b.y+19,7,7,left);
 }
}
const backgrounds=new Map();
function background(index){
 if(backgrounds.has(index))return backgrounds.get(index);
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d'),m=maps[index];
 c.fillStyle='#1a132e';c.fillRect(0,0,W,H);box(c,18,18,W-36,H-36,13,['#33224f','#432649','#233c55'][index],m.color);
 for(let x=22;x<W-26;x+=28)for(let y=22;y<H-26;y+=28){
  c.fillStyle=(x+y)%3===0?'#ffffff08':'#10091d12';
  c.fillRect(x,y,27,27);
 }
 if(m.bonus){
  oval(c,m.bonus.x,m.bonus.y,m.bonus.r,m.bonus.r,'#ffde7420');
  c.fillStyle='#ffdf86';c.font='700 12px sans-serif';c.textAlign='center';c.fillText('ZON BONUS',500,350);
 }
 for(const s of m.secret||[]){
  oval(c,s.x,s.y,12,28,'#a394ff55');oval(c,s.x,s.y,6,18,'#bfbaff');
 }
 for(const b of m.walls)obstacle(c,b);
 backgrounds.set(index,canvas);return canvas;
}
export function arena(c,s,you,positions,now,t){
 c.drawImage(background(s.map),0,0);
 for(const b of s.blocks)if(b.type==='door'||b.type==='moving')obstacle(c,b);
 c.textAlign='center';c.textBaseline='middle';c.font='bold 10px sans-serif';
 for(const item of s.items){
  const k=kinds[item.type],r=item.type==='jd'?8:12;
  oval(c,item.x,item.y,r+4,r+4,k.color+'29');
  oval(c,item.x,item.y+2,r,r,'#130b26');
  oval(c,item.x,item.y,r,r,k.color);
  c.fillStyle='#23183d';c.fillText(k.symbol,item.x,item.y+.4);
 }
 for(const p of [...s.players].sort((a,b)=>a.y-b.y)){
  const view=positions.get(p.id)||{x:p.x,y:p.y};
  const x=view.x,y=view.y;
  c.globalAlpha=p.connected?1:.4;
  if(p.shield)oval(c,x,y-13,23,27,'#9c9cff68');
  if(p.speed)oval(c,x,y+2,22,7,'#7cfff19a');
  if(p.id===you)oval(c,x,y+3,20,8,'#f7efff');
  robot(c,x,y,avatars[p.avatar],.82,p.face,view.moving?t/80:0);
  c.font='700 13px sans-serif';c.lineWidth=3;c.strokeStyle='#160d29';c.strokeText(p.name,x,y+17);
  c.fillStyle='#fff';c.fillText(p.name,x,y+17);c.globalAlpha=1;
 }
}
