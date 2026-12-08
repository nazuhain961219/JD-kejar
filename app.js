import {W,H,maps,avatars,kinds} from './maps.js';
import {arena,illustration,portrait} from './art.js';

const $=id=>document.getElementById(id),socket=io();
const session=$('session'), params=new URLSearchParams(location.search);
const pageCode=params.get('bilik')?.toUpperCase();
const projectorCode=params.get('projektor')?.toUpperCase();
const savedKey='jd-session-v1';
let identity=null, current=null, view='', rows='', serverTime=0, received=0;
let audio, soundOn=localStorage.getItem('jd-sound')==='on', effectTimeout;
let ctx, positions=new Map(), countdownLabel='', lastDraw=0;
const keys=new Set(), touches=new Map();
const options=maps.map((m,i)=>'<option value="'+i+'">'+m.name+'</option>').join('');
const durations=[3,5,10].map(n=>'<option value="'+n+'">'+n+' minit</option>').join('');
const avatarNames=['Sian','Ungu','Jingga','Hijau','Merah jambu','Kuning'];
const escape=text=>String(text).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
function show(id){
 const dialog=$(id);
 if(!dialog.open)dialog.showModal();
}
function notify(text){
 const status=$('status');
 if(status)status.textContent=text;
}
function avatarNode(index){
 const c=document.createElement('canvas');c.width=50;c.height=50;c.setAttribute('aria-hidden','true');
 portrait(c,index);return c;
}
$('create-map').innerHTML=options;
$('legend').innerHTML=Object.values(kinds).filter(k=>k.points).map(k=>'<span><i style="color:'+k.color+'">'+k.symbol+'</i>'+k.name+' <b>'+(k.points>0?'+':'')+k.points+'</b></span>').join('');
for(const [i,name] of avatarNames.entries()){
 const label=document.createElement('label');label.title=name;
 label.innerHTML='<input type="radio" name="avatar" value="'+i+'" aria-label="'+name+'" '+(i===0?'checked':'')+'>';
 label.append(avatarNode(i));$('avatar-picks').append(label);
}
maps.forEach((m,i)=>{
 const b=document.createElement('button');b.type='button';b.className='map-card';
 b.innerHTML='<canvas class="map-preview" width="560" height="174" aria-hidden="true"></canvas><span class="map-info"><b>'+m.name+'</b><small>'+m.subtitle+'</small><em aria-hidden="true">+</em></span>';
 illustration(b.querySelector('canvas'),i,true);
 b.onclick=()=>{$('create-map').value=i;show('create')};
 $('mapcards').append(b);
});
illustration($('illustration'));
document.addEventListener('click',e=>{
 const open=e.target.closest('[data-open]'),close=e.target.closest('[data-close]');
 if(open)show(open.dataset.open);
 if(close)close.closest('dialog').close();
});
for(const dialog of document.querySelectorAll('dialog')){
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
}
function soundButton(){
 $('sound').setAttribute('aria-pressed',soundOn);
 const label=soundOn?'Matikan bunyi':'Hidupkan bunyi';
 $('sound').setAttribute('aria-label',label);$('sound').title=label;
}
soundButton();
function armAudio(){
 if(!soundOn)return;
 audio ||= new (window.AudioContext || window.webkitAudioContext)();
 if(audio.state==='suspended')audio.resume().catch(()=>{});
}
document.addEventListener('pointerdown',armAudio);
document.addEventListener('keydown',armAudio);
$('sound').onclick=()=>{
 soundOn=!soundOn;localStorage.setItem('jd-sound',soundOn?'on':'off');soundButton();armAudio();tone(520,.12);
};
function tone(freq,time=.13,end=freq*1.4){
 if(!soundOn||audio?.state!=='running')return;
 const node=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 node.type='triangle';node.frequency.setValueAtTime(freq,t);node.frequency.exponentialRampToValueAtTime(end,t+time);
 gain.gain.setValueAtTime(.085,t);gain.gain.exponentialRampToValueAtTime(.001,t+time);
 node.connect(gain).connect(audio.destination);node.start(t);node.stop(t+time);
}
function submit(event,body,form){
 const button=form.querySelector('button.wide'),error=form.querySelector('.error');
 error.textContent='';button.disabled=true;
 socket.timeout(6500).emit(event,body,(err,response)=>{
  button.disabled=false;
  if(err||!response?.ok){error.textContent=response?.error||'Sambungan gagal. Cuba lagi.';return;}
  enter(response);form.closest('dialog').close();
 });
}
$('create-form').onsubmit=e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);
 submit('create',{map:+d.get('map'),minutes:+d.get('minutes')},e.currentTarget);
};
$('join-form').onsubmit=e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);
 submit('join',{code:d.get('code').trim().toUpperCase(),name:d.get('name'),avatar:+d.get('avatar')},e.currentTarget);
};
function enter(response){
 identity=response;
 if(identity.token)sessionStorage.setItem(savedKey,JSON.stringify(identity));
 session.className=identity.role;
 $('home').hidden=true;session.hidden=false;
}
function goHome(message){
 identity=null;current=null;ctx=null;view='';rows='';sessionStorage.removeItem(savedKey);
 session.hidden=true;$('home').hidden=false;
 history.replaceState(null,'','/');
 if(message){$('join-form').querySelector('.error').textContent=message;show('join')}
}
function reconnect(data){
 socket.timeout(6500).emit('join',data,(err,response)=>{
  if(err){if(socket.connected)setTimeout(()=>{if(socket.connected&&!current)reconnect(data)},2000);return;}
  if(response?.ok){enter(response);setConnecting(false);}
  else if(data.projector){
   $('home').hidden=true;session.hidden=false;session.innerHTML='<div class="panel"><h2>Paparan projektor</h2><p>'+escape(response?.error||'Sambungan gagal.')+'</p><a class="secondary" href="/">Laman utama</a></div>';
  }else goHome(response?.error||'Sesi sudah tamat.');
 });
}
function setConnecting(b){const banner=$('connection');if(banner)banner.hidden=!b}
socket.on('connect',()=>{
 if(identity?.token){reconnect({code:identity.code,token:identity.token});return;}
 if(projectorCode){reconnect({code:projectorCode,projector:true});return;}
 const stored=sessionStorage.getItem(savedKey);
 if(stored){
  const saved=JSON.parse(stored);
  if(!pageCode||pageCode===saved.code){reconnect({code:saved.code,token:saved.token});return;}
 }
 if(pageCode){$('room-code').value=pageCode;show('join')}
});
socket.on('disconnect',()=>{clearInput();setConnecting(true)});
socket.on('replaced',()=>goHome('Sesi pemain ini sudah dibuka pada tab lain.'));
socket.on('state',s=>{
 if(identity?.code!==s.code)return;
 current=s;serverTime=s.now;received=performance.now();
 const screen=s.phase==='countdown'||s.phase==='running'?'game':s.phase;
 if(screen!==view){
  view=screen;positions=new Map();rows='';ctx=null;countdownLabel='';
  clearInput();render();
 }
 if(view==='lobby'){
  $('lobby-map').textContent=maps[s.map].name;
  $('lobby-time').textContent=s.minutes+' minit';
  if($('map-setting'))$('map-setting').value=s.map;
  if($('time-setting'))$('time-setting').value=s.minutes;
  const online=s.players.filter(p=>p.connected).length;
  $('member-count').textContent=online+' / 15 peserta';
  if($('launch'))$('launch').disabled=online===0;
  roster(s.players);
 }
 if(view==='game'){
  updateRank();
  const p=s.players.find(p=>p.id===identity.id);
  if(p){$('my-score').textContent='Mata '+p.score;$('mission').textContent=p.mission===5?'⚑ Ambil bendera!':'⚑ Misi '+p.mission+'/5'}
  if(s.phase==='running'){
   for(const p of s.players){
    const old=positions.get(p.id);
    if(!old||Math.hypot(old.x-p.x,old.y-p.y)>170)positions.set(p.id,{x:p.x,y:p.y});
   }
  }
 }
});
function head(kicker,title){
 return '<div id="connection" class="connection" role="status" hidden>Menyambung semula…</div><header class="room-head"><div><div class="eyebrow"><span></span> '+kicker+'</div><h1>'+title+'</h1></div><div class="room-actions">'+
 (identity.role==='host'?'<a class="secondary" target="_blank" rel="noopener" href="/?projektor='+identity.code+'">Paparan Projektor</a>':'')+
 '<button class="secondary" id="exit">Keluar</button></div></header>';
}
function render(){
 const s=current,host=identity.role==='host',player=identity.role==='player';
 if(view==='lobby'){
  session.innerHTML=head('JD ARENA','Bilik Menunggu')+'<div class="lobby-grid"><div class="panel"><h2>Kod bilik</h2><div class="code">'+s.code+'</div>'+
   (host?'<img class="qr" alt="Imbas untuk menyertai bilik" src="/qr/'+s.code+'"><div class="invite-actions"><button class="secondary" id="copy">Salin Pautan</button></div>':'')+
   (host?'<div class="settings"><label>Peta arena<select id="map-setting">'+options+'</select></label><label>Tempoh<select id="time-setting">'+durations+'</select></label></div>':'')+
   '<p><b id="lobby-map"></b> · <span id="lobby-time"></span></p></div><div class="panel"><h2 id="member-count"></h2><div id="roster" class="roster"></div><p id="status" class="status" role="status">'+(host?'Kongsi kod bilik atau minta peserta mengimbas kod QR.':'Menunggu hos memulakan permainan…')+'</p>'+
   (host?'<button id="launch" class="primary">Mulakan Permainan</button>':'')+'</div></div>';
  if(host){
   $('copy').onclick=async()=>{
    const url=new URL('/?bilik='+s.code,location.origin).href;
    try{await navigator.clipboard.writeText(url);notify('Pautan jemputan disalin.')}
    catch{const field=document.createElement('input');field.value=url;field.readOnly=true;field.setAttribute('aria-label','Pautan jemputan');$('status').replaceChildren(field);field.select();}
   };
   $('map-setting').onchange=e=>socket.emit('settings',{map:+e.target.value});
   $('time-setting').onchange=e=>socket.emit('settings',{minutes:+e.target.value});
   $('launch').onclick=()=>{
    const button=$('launch');button.disabled=true;
    socket.timeout(5000).emit('launch',{},(err,res)=>{
     if(err||!res?.ok){button.disabled=false;notify(res?.error||'Sambungan gagal. Cuba lagi.')}
    });
   };
  }
 }else if(view==='game'){
  session.innerHTML=head('JD ARENA · '+s.code,maps[s.map].name)+'<div class="game-grid"><div><div class="hud"><span id="clock">00:00</span>'+
   (player?'<span id="my-score">Mata 0</span><span id="mission">⚑ Misi 0/5</span>':'')+
   '</div><div class="board"><canvas id="arena" width="'+W+'" height="'+H+'" aria-label="Peta permainan"></canvas><div id="count" class="screen-message"></div><div class="effect" id="effect" role="status"></div></div>'+
   (player?'<div class="controls" aria-label="Pad arah"><button data-key="ArrowUp" aria-label="Atas">↑</button><button data-key="ArrowLeft" aria-label="Kiri">←</button><button data-key="ArrowDown" aria-label="Bawah">↓</button><button data-key="ArrowRight" aria-label="Kanan">→</button></div>':'')+
   '</div><aside class="panel game-panel"><h2>Carta Jaguh JD</h2><div id="rank" class="rank"></div></aside></div>';
  ctx=$('arena').getContext('2d');
  for(const b of document.querySelectorAll('.controls button')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);b.classList.add('active');sendMove()};
   b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{touches.delete(e.pointerId);b.classList.remove('active');sendMove()};
   b.oncontextmenu=e=>e.preventDefault();
  }
 }else{
  const leaders=s.players.filter(p=>p.score===s.players[0]?.score);
  const names=leaders.map(p=>p.name).join(' & ');
  session.innerHTML=head('KEPUTUSAN · '+s.code,'Carta Jaguh JD')+'<div class="panel result"><div class="trophy" aria-hidden="true">🏆</div><div class="eyebrow"><span></span> '+(leaders.length>1?'JAGUH BERSAMA JABATAN DASAR':'JAGUH JABATAN DASAR')+'</div><h1>'+escape(names)+'</h1><p>'+(leaders[0]?.score??0)+' mata</p><div id="rank" class="rank"></div>'+
   (host?'<button id="replay" class="primary">Kembali ke Bilik Menunggu</button>':'<p>Hos boleh memulakan sesi baharu dalam bilik yang sama.</p>')+'</div>';
  updateRank();
  if(host)$('replay').onclick=()=>socket.emit('replay');
  tone(680,.37,980);
 }
 $('exit').onclick=()=>{socket.emit('leave');goHome()};
}
function roster(players){
 const hash=JSON.stringify(players.map(p=>[p.id,p.name,p.avatar,p.connected]));
 if(rows===hash)return;rows=hash;
 const target=$('roster');target.replaceChildren();
 for(const p of players){
  const row=document.createElement('div');row.className='member';row.append(avatarNode(p.avatar));
  const name=document.createElement('span');name.textContent=p.name;row.append(name);
  if(!p.connected){const off=document.createElement('small');off.textContent='Terputus';row.append(off)}
  target.append(row);
 }
 if(!players.length)target.textContent='Belum ada peserta.';
}
function updateRank(){
 const players=current.players,hash=JSON.stringify(players.map(p=>[p.id,p.name,p.avatar,p.score,p.connected]));
 if(hash===rows)return;rows=hash;
 const target=$('rank');
 target.replaceChildren();
 let rank=0,lastScore;
 for(const [i,p] of players.entries()){
  if(lastScore!==p.score)rank=i+1;lastScore=p.score;
  const el=document.createElement('div');el.className='rank-row'+(p.id===identity.id?' me':'')+(p.connected?'':' off');
  el.innerHTML='<span class="pos">'+rank+'</span><span class="name">'+escape(p.name)+'</span><b>'+p.score+'</b>';
  el.insertBefore(avatarNode(p.avatar),el.children[1]);target.append(el);
 }
}
socket.on('effect',msg=>{
 const label=$('effect');if(!label)return;
 label.textContent=msg.text;label.style.color=kinds[msg.type]?.color||'white';
 clearTimeout(effectTimeout);effectTimeout=setTimeout(()=>{label.textContent=''},800);
 tone(msg.type==='trap'?180:msg.type==='jd'?535:750,.13,msg.type==='trap'?95:900);
});
const keyMap={w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight',ArrowUp:'ArrowUp',ArrowLeft:'ArrowLeft',ArrowDown:'ArrowDown',ArrowRight:'ArrowRight'};
function sendMove(){
 if(identity?.role!=='player'||current?.phase!=='running'||!socket.connected)return;
 const inputs=new Set([...keys,...touches.values()]);
 socket.volatile.emit('move',{
  x:Number(inputs.has('ArrowRight'))-Number(inputs.has('ArrowLeft')),
  y:Number(inputs.has('ArrowDown'))-Number(inputs.has('ArrowUp'))
 });
}
function clearInput(){keys.clear();touches.clear();document.querySelectorAll('.controls .active').forEach(b=>b.classList.remove('active'));sendMove()}
addEventListener('keydown',e=>{
 const dir=keyMap[e.key]||keyMap[e.key.toLowerCase()];
 if(!dir||view!=='game'||identity?.role!=='player'||document.querySelector('dialog[open]'))return;
 e.preventDefault();keys.add(dir);sendMove();
});
addEventListener('keyup',e=>{const dir=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(dir){keys.delete(dir);sendMove()}});
addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
setInterval(()=>{if(keys.size||touches.size)sendMove()},65);
function frame(t){
 requestAnimationFrame(frame);
 if(!ctx||view!=='game'||!current)return;
 const s=current,now=serverTime+t-received;
 const dt=Math.min(45,t-lastDraw);lastDraw=t;
 for(const p of s.players){
  let v=positions.get(p.id);
  if(!v){v={x:p.x,y:p.y};positions.set(p.id,v)}
  const dx=p.x-v.x,dy=p.y-v.y;v.moving=Math.hypot(dx,dy)>1.5;
  const alpha=1-Math.exp(-dt/38);v.x+=dx*alpha;v.y+=dy*alpha;
 }
 arena(ctx,s,identity.id,positions,now,t);
 const secs=Math.ceil(Math.max(0,s.end-Math.max(now,s.start))/1000);
 const time=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
 const clock=$('clock');if(clock.textContent!==time)clock.textContent=time;
 const label=now<s.start?String(Math.ceil((s.start-now)/1000)):now<s.start+800?'MULA!':'';
 if(countdownLabel!==label){
  countdownLabel=label;$('count').textContent=label;
  if(label)tone(label==='MULA!'?740:400,label==='MULA!'?.26:.12);
 }
}
requestAnimationFrame(frame);
