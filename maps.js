export const W = 1000, H = 620;
export const avatars = ['#55dbed','#d282ff','#ffae65','#86e593','#fd7eaa','#ffe174'];
const rect = (x,y,w,h,type) => ({x,y,w,h,type});
export const maps = [
 {name:'Operasi Pejabat', subtitle:'Meja, kabinet dan lorong kerja', color:'#785cff', walls:[
 rect(148,112,124,55,'desk'),rect(152,242,104,52,'desk'),rect(150,385,130,55,'desk'),rect(116,515,182,37,'cabinet'),
 rect(380,108,174,42,'cabinet'),rect(397,247,169,62,'meeting'),rect(410,431,138,53,'desk'),
 rect(684,113,105,50,'desk'),rect(679,235,100,57,'desk'),rect(682,397,160,68,'pantry'),rect(874,289,45,90,'printer')]},
 {name:'Misi Bilik Mesyuarat', subtitle:'Bilik mesyuarat dan pintu automatik', color:'#f27fba', doors:[rect(477,175,20,82,'door'),rect(670,336,20,107,'door')], walls:[
 rect(143,106,224,65,'meeting'),rect(147,295,215,63,'meeting'),rect(165,466,115,48,'pantry'),
 rect(477,67,20,108,'wall'),rect(477,257,20,104,'wall'),rect(474,451,110,52,'desk'),rect(607,100,196,62,'meeting'),
 rect(626,258,134,44,'cabinet'),rect(670,443,20,87,'wall'),rect(788,411,125,66,'meeting'),rect(859,214,46,63,'printer')]},
 {name:'Menara Dasar',subtitle:'Zon bonus, laluan rahsia dan halangan bergerak',color:'#55dbed',secret:[{x:33,y:311},{x:967,y:311}],bonus:{x:500,y:306,r:95},walls:[
 rect(140,115,130,48,'desk'),rect(157,228,45,165,'cabinet'),rect(137,456,126,54,'printer'),
 rect(354,133,272,35,'wall'),rect(354,450,272,35,'wall'),rect(373,241,50,135,'wall'),rect(573,241,50,135,'wall'),
 rect(739,113,122,58,'pantry'),rect(803,234,49,148,'cabinet'),rect(724,463,129,55,'meeting')]}
];
export const kinds = {
 jd:{points:10,color:'#85f3ff',symbol:'JD',name:'JD Points biasa'},
 gold:{points:50,color:'#ffd86b',symbol:'★',name:'Golden JD Points'},
 crystal:{points:100,color:'#d09aff',symbol:'◆',name:'Kristal Dasar'},
 file:{points:150,color:'#ff9abf',symbol:'▰',name:'Fail Misteri'},
 mission:{points:200,color:'#9cf49a',symbol:'⚑',name:'Misi Khas JD'},
 trap:{points:-30,color:'#ff7679',symbol:'!',name:'Terkena perangkap'},
 speed:{points:0,color:'#85f3ff',symbol:'ϟ',name:'Pecutan'},
 shield:{points:0,color:'#b9b5ff',symbol:'⬟',name:'Perisai'}
};
export function obstacles(map, elapsed) {
 const doors = (map.doors || []).filter((_,i)=>(elapsed+i*3100)%8400>3100);
 const moving = map === maps[2] ? [rect(279,203+Math.sin(elapsed/1350)*34,34,33,'moving'),rect(665,372+Math.sin(elapsed/1440)*49,34,35,'moving')] :
 [rect(310+Math.sin(elapsed/1700)*39,343,36,30,'moving')];
 return [...map.walls,...doors,...moving];
}
export function hits(x,y,blocks,r=13) {
 return x<22+r||y<22+r||x>W-22-r||y>H-22-r||blocks.some(b=>{
  const dx=x-Math.max(b.x,Math.min(x,b.x+b.w)),dy=y-Math.max(b.y,Math.min(y,b.y+b.h));
  return dx*dx+dy*dy<r*r;
 });
}
