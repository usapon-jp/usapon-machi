// たまごさがしの 12この もよう。1枚の絵（上半分=色・下半分=厚さ）に えがいて、絵つけの たまごと同じ はだで見せる。
import {T} from './kit.js';
import {eggGeo,eggMaterial,setFinish} from './egg.js';
const W=512,H=256,TAU=Math.PI*2;
const HEART=(g,s)=>{g.beginPath();g.moveTo(0,s*.9);g.bezierCurveTo(-s*1.3,0,-s*.9,-s,0,-s*.35);g.bezierCurveTo(s*.9,-s,s*1.3,0,0,s*.9);};
const STAR=(g,s,n=5,k=.5)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=i/n*Math.PI-Math.PI/2,r=i%2?s*k:s;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();};
export const EGGS=[
  {id:'stripe',name:'しましまの たまご',at:'水車が 見える 川べ',bg:'#fff1b8',f(P){['#ff9dbb','#ffd45e','#9adcc6','#b9a2f0','#ffb08a'].forEach((c,i)=>P.band(38+i*42,c,18));}},
  {id:'dots',name:'みずたまの たまご',at:'橋の たもと',bg:'#8fd3f5',f(P){for(let r=0;r<7;r++)for(let i=0;i<10;i++)P.at((i+(r%2)/2)*51.2,30+r*33,g=>{g.beginPath();g.arc(0,0,11,0,TAU);},'#fffdf5');}},
  {id:'daisy',name:'ひなぎくの たまご',at:'広場の ベンチ',bg:'#a9dc85',f(P){for(let r=0;r<4;r++)for(let i=0;i<7;i++){const x=(i+(r%2)/2)*73.1,y=44+r*56;for(let k=0;k<8;k++)P.at(x,y,g=>{g.beginPath();g.ellipse(0,-13,5.6,11,0,0,TAU);},'#ffffff',k/8*TAU);P.at(x,y,g=>{g.beginPath();g.arc(0,0,6.5,0,TAU);},'#ffc22e',0,.5);}}},
  {id:'berry',name:'いちごの たまご',at:'くまさんの お店の かげ',bg:'#f2506c',f(P){for(let r=0;r<8;r++)for(let i=0;i<12;i++)P.at((i+(r%2)/2)*42.7,62+r*25,g=>{g.beginPath();g.ellipse(0,0,3.6,6,0,0,TAU);},'#ffe49a');for(let i=0;i<9;i++)P.at(i*56.9,0,g=>{g.beginPath();g.moveTo(-30,0);g.quadraticCurveTo(-14,30,0,58);g.quadraticCurveTo(14,30,30,0);},'#69b34c',0,.42);}},
  {id:'rainbow',name:'にじいろの たまご',at:'お手紙の おうちの よこ',bg:'#ffffff',f(P){['#ff7f9c','#ffab6b','#ffe066','#8fdc9a','#7cc9f5','#b79cf5'].forEach((c,i)=>P.wave(34+i*37,c,37,9,4));}},
  {id:'heart',name:'ハートの たまご',at:'お茶の やたい',bg:'#ffd9e4',f(P){for(let r=0;r<5;r++)for(let i=0;i<8;i++)P.at((i+(r%2)/2)*64,40+r*44,g=>HEART(g,14),r%2?'#ff7ba0':'#ee4f7c');}},
  {id:'check',name:'ギンガムの たまご',at:'仕立て屋さんの まえ',bg:'#fffaf0',f(P){for(let i=0;i<16;i++)P.rect(i*32,0,16,H,'#8ed2c855');for(let i=0;i<8;i++)P.rect(0,i*32,W,16,'#8ed2c899');P.band(128,'#f79bb6',20);for(let i=0;i<16;i++)P.at(i*32,128,g=>{g.beginPath();g.arc(0,0,5,0,TAU);},'#fffdf5',0,.5);}},
  {id:'star',name:'ほしぞらの たまご',at:'本屋さんの ちかく',bg:'#5b63b8',f(P){for(let i=0;i<34;i++){const x=i*97%512,y=24+i*53%208,s=5+i*7%10;P.at(x,y,g=>STAR(g,s),i%3?'#ffe38a':'#ffffff',i);}P.at(120,92,g=>{g.beginPath();g.arc(0,0,26,.6,TAU-.6);g.quadraticCurveTo(2,0,26*Math.cos(.6),26*Math.sin(.6));},'#ffe38a',0,.45);}},
  {id:'scale',name:'レースの たまご',at:'えんとつの おうちの そば',bg:'#cdb6fa',f(P){for(let r=0;r<4;r++){for(let i=0;i<14;i++)P.at((i+(r%2)/2)*36.6,40+r*58,g=>{g.beginPath();g.arc(0,0,19,0,Math.PI);},'#fffdfa');for(let i=0;i<14;i++)P.at((i+(r%2)/2)*36.6,47+r*58,g=>{g.beginPath();g.arc(0,0,5,0,TAU);},'#cdb6fa',0,.1);}}},
  {id:'chick',name:'ひよこの たまご',at:'てんぼうテラス',bg:'#ffdf5e',f(P){for(const x of [128,384]){for(const k of [-1,1]){P.at(x+k*30,112,g=>{g.beginPath();g.arc(0,0,7,0,TAU);},'#4a2f28',0,.4);P.at(x+k*50,132,g=>{g.beginPath();g.ellipse(0,0,12,8,0,0,TAU);},'#ffab9a');}P.at(x,126,g=>{g.beginPath();g.ellipse(0,0,11,7,0,0,TAU);},'#ff8f3c',0,.6);}P.zig(196,'#fffdf5',64);}},
  {id:'leaf',name:'わかばの たまご',at:'とうの おうちの まえ',bg:'#fff8e6',f(P){for(let r=0;r<4;r++){P.wave(44+r*56,'#7dbb55',5,8,4);for(let i=0;i<16;i++)P.at(i*32+8,44+r*56+8*Math.sin((i*32+8)/W*TAU*4),g=>{g.beginPath();g.ellipse(0,-13,6.5,13,0,0,TAU);},i%2?'#9ccf62':'#6fb352',i%2?.5:Math.PI-.5);}}},
  {id:'gold',name:'きんの たまご',at:'お城の まえの 広場',bg:'#ffce4a',finish:2,f(P){P.band(128,'#fff3c4',52);for(let i=0;i<9;i++)P.at(i*56.9,128,g=>STAR(g,20,5,.5),'#ff8fb0',0,.55);P.band(92,'#f2a93a',7);P.band(164,'#f2a93a',7);for(let r of [48,208])for(let i=0;i<12;i++)P.at(i*42.7,r,g=>{g.beginPath();g.arc(0,0,7,0,TAU);},'#fff8e0');}}
];
const cache=new Map();
export function eggCanvas(e){if(cache.has(e.id))return cache.get(e.id);const c=document.createElement('canvas');c.width=W;c.height=H*2;const g=c.getContext('2d'),lum=v=>`rgb(${v*255|0},${v*255|0},${v*255|0})`;
  g.fillStyle=e.bg;g.fillRect(0,0,W,H);g.fillStyle=lum(.12);g.fillRect(0,H,W,H);
  const both=(f,color,h)=>{for(const [oy,s] of [[0,color],[H,lum(h)]]){g.save();g.beginPath();g.rect(0,oy,W,H);g.clip();g.translate(0,oy);g.fillStyle=s;f(g);g.restore();}};
  const P={at:(x,y,path,color,rot=0,h=.32)=>{const k=1/Math.max(.34,Math.sin(Math.PI*Math.min(.97,Math.max(.03,y/H))));for(const o of [-W,0,W])both(g=>{g.translate(x+o,y);g.scale(k*1.28,1);g.rotate(rot);path(g);g.fill();},color,h);},
    rect:(x,y,w,h,color)=>both(g=>g.fillRect(x,y,w,h),color,.16),band:(y,color,w,h=.3)=>both(g=>g.fillRect(0,y-w/2,W,w),color,h),
    wave:(y,color,w,amp,n,h=.3)=>both(g=>{g.beginPath();for(let i=0;i<=64;i++)g.lineTo(i*8,y-w/2+amp*Math.sin(i/64*TAU*n));for(let i=64;i>=0;i--)g.lineTo(i*8,y+w/2+.6+amp*Math.sin(i/64*TAU*n));g.fill();},color,h),
    zig:(y,color,w)=>both(g=>{g.beginPath();for(let i=0;i<=24;i++)g.lineTo(i*W/24,y+(i%2?-14:12));g.lineTo(W,H);g.lineTo(0,H);g.fill();},color,.4)};
  e.f(P);cache.set(e.id,c);return c;}
export function patternEgg(e,seg=[40,28]){const t=new T.CanvasTexture(eggCanvas(e));t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=4;const m=eggMaterial(t,{flipH:true,relief:.55});m.userData.u.px.value.set(1/W,1/H);setFinish(m,e.finish??0);return new T.Mesh(eggGeo(...seg),m);}
// 図鑑の 絵（たまごの形に きりぬき。まだなら かげ）
export function eggIcon(e,found=true,S=160){const c=document.createElement('canvas');c.width=S;c.height=S;const g=c.getContext('2d');g.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU,y=-Math.cos(a),x=Math.sin(a)*(1+.14*y)*.36;g.lineTo(S*(.5+x),S*(.5+y*.46));}g.closePath();
  if(!found){g.fillStyle='#d9cfc4';g.fill();g.fillStyle='#fffaf2';g.font=`800 ${S*.36}px "Hiragino Maru Gothic ProN",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('？',S/2,S*.54);return c;}
  g.save();g.clip();const src=eggCanvas(e),n=60;for(let i=0;i<n;i++){const a=Math.asin((i+.5)/n*2-1),u=.25+a/TAU;g.drawImage(src,((u%1)*W)|0,0,3,H,S*(.13+.74*i/n),S*.03,S*.74/n+1,S*.94);}
  const s=g.createRadialGradient(S*.38,S*.3,S*.03,S*.5,S*.5,S*.56);s.addColorStop(0,'#ffffffb8');s.addColorStop(.22,'#ffffff20');s.addColorStop(.7,'#00000000');s.addColorStop(1,'#6a305038');g.fillStyle=s;g.fillRect(0,0,S,S);g.restore();return c;}
