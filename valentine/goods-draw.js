// お土産（アンブレラマーカー・ステッカー）の 絵を かく。たて・よこ 1000 の 紙の上に ならべる。
//   design = {v:1,shape:'round'|'square'|'sticker',bg:{color,pattern},layers:[{k:'piyo',c,h,p,x,y,s,r}|{k:'part',id,x,y,s,r}]}
export const W=1000,EDGE=13;
export const SHAPES=[{id:'round',name:'まるい マーカー',note:'かさの 目じるし'},{id:'square',name:'しかくい マーカー',note:'かさの 目じるし'},{id:'sticker',name:'ステッカー',note:'ぺたっと はれる'}];
export const COLORS=[['none','とうめい',null],['milk','いちごミルク','#ffd3dd'],['rose','ローズ','#ee6f8e'],['choco','チョコ','#6d3b24'],['cream','クリーム','#fff1da'],['mint','ミント','#c5ecdd'],['lilac','ラベンダー','#dccdf7'],['lemon','レモン','#ffe58f']].map(([id,name,hex])=>({id,name,hex}));
export const PATTERNS=[['plain','むじ'],['dot','みずたま'],['heart','ハート'],['stripe','しましま'],['check','チェック'],['drip','チョコがけ']].map(([id,name])=>({id,name}));
export const PARTS=[['heart','ハートチョコ'],['berry','いちごチョコ'],['bar','いたチョコ'],['donut','ドーナツ'],['heart-pink','いちごハート'],['truffle','トリュフ'],['cupcake','カップケーキ'],['macaron','マカロン'],['macaron-mint','ふたつの マカロン'],['gift','プレゼント'],['candy','キャンディ'],['ribbon','リボン'],['goldheart','金の ハート']].map(([id,name])=>({id,name}));
export const WORDS=[['w-happy','Happy Valentine'],['w-suki','だいすき'],['w-thanks','ありがとう'],['w-piyo','ぴよっ'],['w-choco','CHOCO 2027'],['w-usapon','うさぽん村']].map(([id,name])=>({id,name}));
const pics=new Map();
export const picKey=l=>l.k==='piyo'?`piyo|${l.c??''}|${l.h??''}|${l.p}`:l.id;
export const picOf=l=>pics.get(picKey(l));
export const BASE=l=>l.k==='piyo'?.62:.55; // 絵の 1ドットが 紙の いくつぶんか
// 白い ふちを つけて おぼえる
export function addPic(key,img,k){
  const e=Math.round(EDGE/k),p=e+3,c=document.createElement('canvas');c.width=img.width+p*2;c.height=img.height+p*2;const m=document.createElement('canvas');m.width=c.width;m.height=c.height;
  const y=m.getContext('2d');y.drawImage(img,p,p);y.globalCompositeOperation='source-in';y.fillStyle='#fff';y.fillRect(0,0,m.width,m.height);
  const x=c.getContext('2d');for(let i=0;i<32;i++){const a=i/32*Math.PI*2;x.drawImage(m,Math.cos(a)*e,Math.sin(a)*e);}x.drawImage(m,0,0);x.drawImage(img,p,p);pics.set(key,c);return c;
}
export const loadParts=()=>Promise.all([...PARTS,...WORDS].map(async({id})=>{const i=new Image();i.src=new URL(`./assets/goods/${id}.webp`,import.meta.url).href;await i.decode();addPic(id,i,.55);}));
export const sizeOf=l=>{const c=picOf(l),b=BASE(l);return c?[c.width*b,c.height*b]:[200,200];};
export function drawLayer(x,l){const c=picOf(l);if(!c)return;const [w,h]=sizeOf(l);x.save();x.translate(l.x,l.y);x.rotate(l.r);x.scale(l.s,l.s);x.imageSmoothingQuality='high';x.drawImage(c,-w/2,-h/2,w,h);x.restore();}
export const outline=(x,shape,g=0)=>{x.beginPath();if(shape==='round')x.arc(W/2,W/2,W/2+g,0,Math.PI*2);else x.roundRect(-g,-g,W+g*2,W+g*2,110+g);};
const heart=(x,cx,cy,s)=>{x.moveTo(cx,cy+s*.9);x.bezierCurveTo(cx-s*1.7,cy-s*.2,cx-s*.8,cy-s*1.3,cx,cy-s*.45);x.bezierCurveTo(cx+s*.8,cy-s*1.3,cx+s*1.7,cy-s*.2,cx,cy+s*.9);};
export function drawBack(x,{color,pattern}){
  const hex=COLORS.find(c=>c.id===color)?.hex;if(hex){x.fillStyle=hex;x.fillRect(-60,-60,W+120,W+120);}
  const dark=['choco','rose'].includes(color),ink=hex?dark?'rgba(255,255,255,.26)':color==='cream'?'rgba(240,140,160,.3)':'rgba(255,255,255,.62)':'rgba(244,138,164,.5)';x.fillStyle=x.strokeStyle=ink;x.beginPath();
  if(pattern==='dot')for(let j=0;j<11;j++)for(let i=0;i<11;i++){const cx=i*100+(j%2?50:0),cy=j*100;x.moveTo(cx+19,cy);x.arc(cx,cy,19,0,7);}
  if(pattern==='heart')for(let j=0;j<9;j++)for(let i=0;i<9;i++)heart(x,i*130+(j%2?65:0),j*125+10,27);
  if(pattern==='stripe')for(let i=-10;i<22;i+=2){x.moveTo(i*62,-60);x.lineTo(i*62+62,-60);x.lineTo(i*62+62+500,W+60);x.lineTo(i*62+500,W+60);}
  if(pattern==='check'){for(let i=0;i<8;i++){x.rect(i*142,-60,71,W+120);}x.fill();x.beginPath();for(let i=0;i<8;i++)x.rect(-60,i*142,W+120,71);}
  x.fill();
  if(pattern==='drip'){x.fillStyle=color==='choco'?'#ff9fb8':'#6d3b24';x.beginPath();x.moveTo(-60,-60);x.lineTo(-60,250);const L=[330,210,390,240,300,200,360,230,340];let px=-60;const w=(W+120)/L.length;L.forEach((v,i)=>{x.bezierCurveTo(px+w*.1,v+(i%2?0:90),px+w*.9,v+(i%2?0:90),px+w,i%2?230:215);px+=w;});x.lineTo(W+60,-60);x.fill();}
}
// 印刷する 絵。マーカーは 形で きりぬく
export function drawPrint(x,d,skip=-1){x.save();if(d.shape!=='sticker'){outline(x,d.shape);x.clip();drawBack(x,d.bg);}d.layers.forEach((l,i)=>i===skip||drawLayer(x,l));x.restore();}
// 見本: アクリルの板と 金具も かく
export function drawGoods(x,d,{ring=true}={}){
  if(d.shape==='sticker'){x.save();x.shadowColor='rgba(90,30,40,.28)';x.shadowBlur=18*(x.getTransform().a||1);x.shadowOffsetY=8*(x.getTransform().a||1);const c=document.createElement('canvas');c.width=c.height=W;drawPrint(c.getContext('2d'),d);x.drawImage(c,0,0);x.restore();return;}
  const g=26;x.save();if(ring){ // 金具を とおす 耳
    x.lineWidth=20;x.strokeStyle='#d9a441';x.beginPath();x.arc(W/2,-98,66,0,Math.PI*2);x.stroke();x.lineWidth=6;x.strokeStyle='#ffe9ae';x.beginPath();x.arc(W/2-3,-101,68,2.6,4.6);x.stroke();}
  x.shadowColor='rgba(90,30,40,.25)';x.shadowBlur=26*(x.getTransform().a||1);x.shadowOffsetY=12*(x.getTransform().a||1);x.fillStyle='rgba(255,255,255,.72)';x.beginPath();if(ring){x.roundRect(W/2-72,-92,144,150,66);x.arc(W/2,-34,24,0,Math.PI*2,true);}x.fill('evenodd');outline(x,d.shape,g);x.fill();x.shadowColor='transparent';x.lineWidth=5;x.strokeStyle='rgba(214,150,166,.55)';x.stroke();drawPrint(x,d);
  if(ring){x.lineWidth=20;x.strokeStyle='#d9a441';x.beginPath();x.arc(W/2,-98,66,.95,2.2);x.stroke();}
  // つや
  x.save();outline(x,d.shape,g);x.clip();x.lineCap='round';x.lineWidth=16;x.strokeStyle='rgba(255,255,255,.75)';x.beginPath();if(d.shape==='round')x.arc(W/2,W/2,W/2+4,3.5,4.25);else{x.moveTo(8,330);x.lineTo(8,120);x.arcTo(8,8,120,8,104);x.lineTo(210,8);}x.stroke();x.restore();x.restore();
}
