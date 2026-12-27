// お土産（アンブレラマーカー・ステッカー）の 絵を かく。たて・よこ 1000 の 紙の上に ならべる。
//   design = {v:1,shape:'round'|'square'|'sticker',bg:{color,pattern,size,drip,sauce},layers:[{k:'piyo',c,h,p,x,y,s,r,f}|{k:'part',id,x,y,s,r,f}]}（f は 左右 はんたい）
export const W=1000,EDGE=13;
export const SHAPES=[{id:'round',name:'まるい マーカー',note:'かさの 目じるし'},{id:'square',name:'しかくい マーカー',note:'かさの 目じるし'},{id:'sticker',name:'ステッカー',note:'ぺたっと はれる'}];
export const COLORS=[['none','とうめい',null],['milk','いちごミルク','#ffd3dd'],['rose','ローズ','#ee6f8e'],['choco','チョコ','#6d3b24'],['cream','クリーム','#fff1da'],['mint','ミント','#c5ecdd'],['lilac','ラベンダー','#dccdf7'],['lemon','レモン','#ffe58f']].map(([id,name,hex])=>({id,name,hex}));
export const PATTERNS=[['plain','むじ'],['dot','みずたま'],['heart','ハート'],['stripe','しましま'],['check','チェック']].map(([id,name])=>({id,name}));
// もようの 上に かける チョコの 色（もとの 色・つや）
export const SAUCES=[['milk','ミルクチョコ','#94583a','#bd8463'],['berry','いちごチョコ','#ff9dba','#ffd3df'],['white','ホワイトチョコ','#fff8ea','#ffffff'],['matcha','まっちゃチョコ','#a9c47c','#d3e4b0']].map(([id,name,...ink])=>({id,name,ink}));
export const PARTS=[['heart','ハートチョコ'],['berry','いちごチョコ'],['bar','いたチョコ'],['donut','ドーナツ'],['heart-pink','いちごハート'],['truffle','トリュフ'],['cupcake','カップケーキ'],['macaron','マカロン'],['macaron-mint','ふたつの マカロン'],['gift','プレゼント'],['candy','キャンディ'],['ribbon','リボン'],['goldheart','金の ハート']].map(([id,name])=>({id,name}));
export const WORDS=[['w-happy','Happy Valentine'],['w-suki','だいすき'],['w-thanks','ありがとう'],['w-piyo','ぴよっ'],['w-choco','CHOCO 2027'],['w-usapon','うさぽん村']].map(([id,name])=>({id,name}));
export const canFlip=l=>l.k==='piyo'||PARTS.some(p=>p.id===l.id); // ことばは 字が うらがえるので しない
export const pics=new Map(); // うけつけ（server/picture.js）は ここへ PNG を 入れる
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
export function drawLayer(x,l){const c=picOf(l);if(!c)return;const [w,h]=sizeOf(l);x.save();x.translate(l.x,l.y);x.rotate(l.r);x.scale(l.f?-l.s:l.s,l.s);x.imageSmoothingQuality='high';x.drawImage(c,-w/2,-h/2,w,h);x.restore();}
export const outline=(x,shape,g=0)=>{x.beginPath();if(shape==='round')x.arc(W/2,W/2,W/2+g,0,Math.PI*2);else x.roundRect(-g,-g,W+g*2,W+g*2,110+g);};
const heart=(x,cx,cy,s)=>{x.moveTo(cx,cy+s*.9);x.bezierCurveTo(cx-s*1.7,cy-s*.2,cx-s*.8,cy-s*1.3,cx,cy-s*.45);x.bezierCurveTo(cx+s*.8,cy-s*1.3,cx+s*1.7,cy-s*.2,cx,cy+s*.9);};
// もようの 大きさ（1 が ふつう）と、その上に かける チョコの たれる長さ（0 は かけない）
export const SIZE={min:.4,max:2.4};
export const fit=v=>Math.min(SIZE.max,Math.max(SIZE.min,+v||1));
// まえは チョコがけも もようの 1つだった。その ころの 作品を いまの 形に なおす
export const backOf=raw=>{const bg=raw.pattern==='drip'?{...raw,pattern:'plain',size:1,drip:raw.size??1}:raw;return bg.drip&&!bg.sauce?{...bg,sauce:bg.color==='choco'?'berry':'milk'}:bg;};
export function drawBack(x,raw,shape='square'){
  const bg=backOf(raw),{color,pattern}=bg,z=fit(bg.size),hex=COLORS.find(c=>c.id===color)?.hex;if(hex){x.fillStyle=hex;x.fillRect(-60,-60,W+120,W+120);}
  const dark=['choco','rose'].includes(color),ink=hex?dark?'rgba(255,255,255,.26)':color==='cream'?'rgba(240,140,160,.3)':'rgba(255,255,255,.62)':'rgba(244,138,164,.5)';
  // まんなかを もとに 広げたり ちぢめたり。R は まんなかから はしまで
  x.save();x.translate(W/2,W/2);x.scale(z,z);x.fillStyle=ink;x.beginPath();const R=W*.57/z,span=step=>Math.ceil(R/step)+1;
  if(pattern==='dot'){const n=span(100);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const cx=i*100+(j%2?50:0),cy=j*100;x.moveTo(cx+19,cy);x.arc(cx,cy,19,0,7);}}
  if(pattern==='heart'){const n=span(125);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)heart(x,i*130+(j%2?65:0),j*125,27);}
  if(pattern==='stripe'){const n=span(124)*2;for(let i=-n;i<=n;i++){const u=i*124-31;x.moveTo(u-R/2,-R);x.lineTo(u+62-R/2,-R);x.lineTo(u+62+R/2,R);x.lineTo(u+R/2,R);x.closePath();}}
  if(pattern==='check'){const n=span(142);for(let i=-n;i<=n;i++)x.rect(i*142-35.5,-R,71,R*2);x.fill();x.beginPath();for(let i=-n;i<=n;i++)x.rect(-R,i*142-35.5,R*2,71);}
  x.fill();x.restore();
  if(bg.drip)drip(x,(SAUCES.find(s=>s.id===bg.sauce)??SAUCES[0]).ink,fit(bg.drip),shape);
}
// ぽてっ とした チョコがけ（アイシングのような まるい波）。まるい板では ふちの 丸みに そって かかり、しずくは ま下へ たれる
const LONG=[.7,1,.72,.95,.68,.9],DROPS=[[168,62,34],[326,66,62],[494,60,36],[660,68,74],[832,60,40]]; // まるい板の しずく: よこの 場所・ふとさ・長さ
function drip(x,[base,light],z,shape){
  const round=shape==='round',n=LONG.length,k=Math.pow(z,.6),R=525,edge=px=>58+18*k+R-Math.sqrt(R*R-(px-W/2)**2);
  const raw=round?px=>{const y=edge(px),d=DROPS.find(([c,r])=>Math.abs(px-c)<r);if(!d)return y;const [c,r,l]=d,u=Math.abs(px-c)/r,t=Math.min(1,(1-u)/.72);return y+Math.max(0,edge(c)+l*k-r*.35*u*u-y)*t*t*(3-2*t);}
    :px=>{const i=Math.min(n-1,Math.max(0,Math.floor(px/W*n))),f=px/W*n-i;return 66+18*k+58*k*LONG[i]*(1-Math.pow(Math.min(1,Math.abs(f*2-1)),2.6));};
  const low=px=>{let s=0;for(let q=-6;q<=6;q++)s+=raw(Math.min(W,Math.max(0,px+q*(round?2.6:4.2))));return s/13;}; // 谷も まるく ならす
  const path=()=>{x.beginPath();for(let i=0;i<=240;i++)x.lineTo(i/240*W,low(i/240*W));x.lineTo(W,-60);x.lineTo(0,-60);x.closePath();};
  x.save();x.translate(0,8);x.fillStyle='rgba(120,60,45,.13)';path();x.fill();x.restore();x.fillStyle=base;path();x.fill();
  const line=at=>{x.beginPath();for(let q=0;q<=10;q++)x.lineTo(...at(q/10));x.stroke();};x.save();x.lineCap='round';x.lineWidth=13;x.strokeStyle=light;
  if(round)for(const [from,to] of [[-2.2,-1.86],[-1.77,-1.76]])line(t=>{const a=from+(to-from)*t;return [W/2+Math.cos(a)*458,W/2+Math.sin(a)*458];}); // つやは ふちに そって 1本
  else for(let i=0;i<n;i++)line(t=>{const px=((i+.5)/n-.045+t*.032)*W;return [px,low(px)-30];});
  x.restore();
}
// 印刷する 絵。マーカーは 形で きりぬく
export function drawPrint(x,d,skip=-1){x.save();if(d.shape!=='sticker'){outline(x,d.shape);x.clip();drawBack(x,d.bg,d.shape);}d.layers.forEach((l,i)=>i===skip||drawLayer(x,l));x.restore();}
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
