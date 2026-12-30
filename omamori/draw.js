// お守りの絵。編集画面・保存する画像・カードの見本で、同じ絵を使う。座標は SUZURI の型紙と同じ 737×1162px。
import {IMAGE} from '../shared/omamori-store.js';
import {COLORS,DECOS,STAMPS,WORDS,byId} from './parts.js';
export const W=IMAGE.width,H=IMAGE.height;
export const HOLES=[[311,100],[424,100]],HOLE=22;
const TAU=Math.PI*2,FONT="'Kaisei Omamori','Hiragino Mincho ProN',serif";

export const pictures=new Map();
const load=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;});
export async function loadPictures(){
  await Promise.all([
    document.fonts.load(`700 80px ${FONT}`,'福'),
    ...STAMPS.map(async stamp=>pictures.set(stamp.id,await load(`./stamps/${stamp.id}.webp`)))
  ]);
}

// 型紙の外形（grow で内側・外側へ）
export function bodyPath(c,grow=0){
  const g=grow,k=g*.41,points=[[228-k,14-g],[509+k,14-g],[722+g,190-k],[722+g,1148+g],[14-g,1148+g],[14-g,190-k]],r=36;
  c.moveTo((points[0][0]+points[1][0])/2,points[0][1]);
  for(let i=1;i<=6;i++){const a=points[i%6],b=points[(i+1)%6];c.arcTo(a[0],a[1],b[0],b[1],r);}
  c.closePath();
}

const SHAPES={
  ume(c,color){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<5;i++){const a=i/5*TAU-Math.PI/2,x=Math.cos(a)*48,y=Math.sin(a)*48;c.moveTo(x+44,y);c.arc(x,y,44,0,TAU);}
    c.fill();
    const dark=color==='#fffaf0'?'#e0a63c':'#ffe2a8';
    c.strokeStyle=c.fillStyle=dark;c.lineWidth=5;c.lineCap='round';
    for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?30:42;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.stroke();c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r,5.5,0,TAU);c.fill();}
    c.beginPath();c.arc(0,0,11,0,TAU);c.fill();
  },
  sakura(c,color){
    c.fillStyle=color;
    for(let i=0;i<5;i++){c.save();c.rotate(i/5*TAU);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-54,-30,-44,-84,-15,-98);c.lineTo(0,-82);c.lineTo(15,-98);c.bezierCurveTo(44,-84,54,-30,0,0);c.fill();c.restore();}
    c.fillStyle='#df6f86';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();
  },
  star(c,color){
    c.fillStyle=c.strokeStyle=color;c.lineJoin='round';c.lineWidth=22;c.beginPath();
    for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=i%2?42:84;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
    c.closePath();c.fill();c.stroke();
  },
  kira(c,color){
    c.fillStyle=color;
    for(const [x,y,r] of [[-22,16,72],[56,-52,36],[60,52,22]]){c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r*.74,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r*.74,y);c.quadraticCurveTo(x,y,x,y-r);c.fill();}
  },
  heart(c,color){
    c.fillStyle=color;c.beginPath();c.moveTo(0,86);c.bezierCurveTo(-128,4,-88,-94,-34,-82);c.bezierCurveTo(-12,-78,-2,-60,0,-48);c.bezierCurveTo(2,-60,12,-78,34,-82);c.bezierCurveTo(88,-94,128,4,0,86);c.fill();
    c.fillStyle='#ffffff8c';c.beginPath();c.ellipse(-42,-44,12,19,.7,0,TAU);c.fill();
  },
  clover(c,color){
    c.strokeStyle='#5f8748';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(8,60,34,94);c.stroke();
    c.fillStyle=color;
    for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2+Math.PI/4);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-64,-24,-50,-88,-20,-82);c.quadraticCurveTo(-4,-80,0,-66);c.quadraticCurveTo(4,-80,20,-82);c.bezierCurveTo(50,-88,64,-24,0,0);c.fill();c.strokeStyle='#cfe2b6';c.lineWidth=4;c.beginPath();c.moveTo(0,-14);c.lineTo(0,-50);c.stroke();c.restore();}
  },
  kumo(c,color){
    c.fillStyle=color;c.beginPath();
    for(const [x,y,r] of [[-52,14,36],[-12,-14,48],[44,4,42]]){c.moveTo(x+r,y);c.arc(x,y,r,0,TAU);}
    c.roundRect(-88,6,174,44,22);c.fill();
  },
  mizuhiki(c,color){
    c.lineCap='round';c.lineWidth=7;
    [-9,0,9].forEach((d,i)=>{
      c.strokeStyle=i===1?'#fffaf0':color;
      for(const s of [-1,1]){c.beginPath();c.moveTo(0,0);c.bezierCurveTo(s*(50+d),-78-d,s*(112+d),-26-d,s*(74+d*.4),14+d);c.bezierCurveTo(s*50,36+d,s*20,18+d*.4,0,0);c.stroke();
        c.beginPath();c.moveTo(s*d*.5,4);c.quadraticCurveTo(s*(18+d),44,s*(54+d),82);c.stroke();}
    });
    c.fillStyle='#e6b451';c.beginPath();c.roundRect(-17,-17,34,34,12);c.fill();
  },
  hinode(c,color){
    c.fillStyle=color;c.beginPath();c.arc(0,20,56,Math.PI,0);c.closePath();c.fill();
    c.strokeStyle=color;c.lineWidth=10;c.lineCap='round';
    for(let i=0;i<7;i++){const a=Math.PI+i/6*Math.PI;c.beginPath();c.moveTo(Math.cos(a)*72,20+Math.sin(a)*72);c.lineTo(Math.cos(a)*94,20+Math.sin(a)*94);c.stroke();}
    c.fillStyle='#f6d79a';for(const [y,w] of [[36,150],[56,104]]){c.beginPath();c.roundRect(-w/2,y,w,9,5);c.fill();}
  }
};

const letters=layer=>[...byId(WORDS,layer.id).text];
const letterSize=n=>n<=1?230:n===2?168:n===3?138:n===4?116:92;
// 100% のときの大きさ
export function sizeOf(layer){
  if(layer.kind==='stamp'){const image=pictures.get(layer.id);return image?[image.width*.72,image.height*.72]:[300,400];}
  if(layer.kind==='deco')return [200,200];
  const n=letters(layer).length,s=letterSize(n);
  return [s*1.5,s*1.08*n+s*.62];
}
function drawWord(c,layer){
  const text=letters(layer),s=letterSize(text.length),[w,h]=sizeOf(layer),plate=layer.plate??'kinari';
  if(plate!=='none'){
    const red=plate==='shu';
    c.fillStyle=red?'#c9483c':'#fffaf0';c.beginPath();c.roundRect(-w/2,-h/2,w,h,s*.16);c.fill();
    c.strokeStyle=red?'#f6d79a':'#d9aa4c';c.lineWidth=5;c.beginPath();c.roundRect(-w/2+13,-h/2+13,w-26,h-26,s*.1);c.stroke();
  }
  c.font=`700 ${s}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
  text.forEach((letter,i)=>{
    const small='ゃゅょっ'.includes(letter),x=small?s*.12:0,y=(i-(text.length-1)/2)*s*1.08+(small?-s*.1:0);
    if(plate==='none'){c.strokeStyle='#fffaf0';c.lineJoin='round';c.lineWidth=s*.2;c.strokeText(letter,x,y);}
    c.fillStyle=plate==='shu'?'#fff3d6':'#5b2f2c';c.fillText(letter,x,y);
  });
}
export function drawLayer(c,layer){
  c.save();c.translate(layer.x,layer.y);c.rotate(layer.rot);c.scale(layer.scale,layer.scale);
  if(layer.kind==='stamp'){
    const image=pictures.get(layer.id),[w,h]=sizeOf(layer);
    if(image)c.drawImage(image,-w/2,-h/2,w,h);
  }else if(layer.kind==='deco'){const deco=byId(DECOS,layer.id);SHAPES[deco.shape](c,deco.color);}
  else drawWord(c,layer);
  c.restore();
}

const PAPER={
  ichimatsu(c){const s=92;for(let y=0;y*s<H;y++)for(let x=0;x*s<W;x++)if((x+y)%2)c.fillRect(x*s,y*s,s,s);},
  mizutama(c){for(let y=0;y<16;y++)for(let x=0;x<9;x++){c.beginPath();c.arc(x*96+(y%2?48:0),y*80+10,17,0,TAU);c.fill();}},
  // 下の波に かくれる所は かかない（すけて見えてしまうため）
  seigaiha(c){
    const r=78;c.lineWidth=8;c.lineCap='butt';
    const arcs=[.95,.66,.37].map(k=>{
      let a=0;const seen=v=>{const x=k*Math.sin(v),y=-k*Math.cos(v);return Math.hypot(x-1,y-.5)>1&&Math.hypot(x,y-1)>1;};
      while(a<Math.PI&&seen(a+.01))a+=.01;
      return [k,a];
    });
    for(let y=0;y<34;y++)for(let x=-1;x<6;x++)for(const [k,a] of arcs){c.beginPath();c.arc(x*r*2+(y%2?r:0),y*r/2+20,r*k,-Math.PI/2-a,-Math.PI/2+a);c.stroke();}
  },
  ume(c){
    for(let y=0;y<9;y++)for(let x=0;x<5;x++){
      const cx=x*176+(y%2?98:10),cy=y*142+22,r=(x+y*2)%3?1:.62,turn=(x*2+y)*.7;
      for(let i=0;i<5;i++){const a=i/5*TAU+turn;c.beginPath();c.arc(cx+Math.cos(a)*25*r,cy+Math.sin(a)*25*r,13.5*r,0,TAU);c.fill();}
      c.beginPath();c.arc(cx,cy,6*r,0,TAU);c.fill();
    }
  },
  kasumi(c){
    for(const [x,y,w] of [[-60,214,250],[-60,260,360],[70,306,190],[540,430,260],[430,476,360],[520,522,160],[-60,700,210],[-60,746,330],[560,850,260],[450,896,360],[-60,1010,380],[-60,1056,560],[-60,1102,860],[-60,1140,860]]){c.beginPath();c.roundRect(x,y,w,48,24);c.fill();}
  },
  waku(c){
    c.lineWidth=12;c.beginPath();bodyPath(c,-30);c.stroke();
    c.lineWidth=5;c.beginPath();bodyPath(c,-52);c.stroke();
  },
  asanoha(c){
    const a=96,h=a*Math.sqrt(3)/2;c.lineWidth=5;c.beginPath();
    for(let row=-1;row<16;row++)for(let col=-1;col<10;col++){
      const x=col*a+(row%2?a/2:0),y=row*h,p=[[x,y],[x+a,y],[x+a/2,y+h]],q=[[x+a/2,y+h],[x+a*1.5,y+h],[x+a,y]];
      for(const t of [p,q]){
        const mx=(t[0][0]+t[1][0]+t[2][0])/3,my=(t[0][1]+t[1][1]+t[2][1])/3;
        c.moveTo(...t[0]);c.lineTo(...t[1]);c.lineTo(...t[2]);c.closePath();
        for(const v of t){c.moveTo(mx,my);c.lineTo(...v);}
      }
    }
    c.stroke();
  },
  yabane(c){
    const w=74,h=184;
    for(let x=0;x*w<W;x++)for(let y=-1;y*h<H;y++){
      const X=x*w,Y=y*h+(x%2?h/2:0);
      c.beginPath();c.moveTo(X+4,Y);c.lineTo(X+w/2,Y+34);c.lineTo(X+w-4,Y);c.lineTo(X+w-4,Y+h/2);c.lineTo(X+w/2,Y+h/2+34);c.lineTo(X+4,Y+h/2);c.fill();
    }
  }
};
// 入稿する絵そのもの。白い模様と のせた物だけで、あとは すける。板の色・紐・穴・影は入らない（商品に付いてくる）。
export function drawImage(c,design,clear=true){
  if(clear)c.clearRect(0,0,W,H);
  c.fillStyle=c.strokeStyle='#ffffff';PAPER[design.base.pattern]?.(c);
  for(const layer of design.layers)drawLayer(c,layer);
}

// 紐つきの見本。TOP は絵の上にあける高さ。紐は そのまま上へ のびて、画面の外から つられている。
export const TOP=190;
// SUZURI の商品写真に合わせた形と位置: ちょうむすびは板の上にのって、絵の 横180〜550・上35〜245 をかくす
export function drawCord(c,color){
  const cord=(width,path)=>{
    c.lineCap='round';c.lineJoin='round';
    const line=(style,w,dash=[])=>{c.strokeStyle=style;c.lineWidth=w;c.setLineDash(dash);c.beginPath();path();c.stroke();};
    line(color,width);line('#2a18203d',width);line(color,width-5);line('#2a182026',width-7,[2.5,6.5]);line('#ffffff40',width*.26);
    c.setLineDash([]);
  };
  c.save();
  // 上へのびる2本
  cord(26,()=>{c.moveTo(347,96);c.bezierCurveTo(302,-50,312,-170,352,-262);c.lineTo(356,-1400);});
  cord(26,()=>{c.moveTo(388,96);c.bezierCurveTo(412,-60,398,-170,378,-262);c.lineTo(381,-1400);});
  c.shadowColor='#4a2c2640';c.shadowBlur=12;c.shadowOffsetY=7;
  // 下の 小さな輪
  cord(24,()=>{c.moveTo(352,160);c.bezierCurveTo(330,214,350,234,374,232);c.bezierCurveTo(402,230,404,196,384,160);});
  // 左の輪は すこし低く、右の輪は すこし高い。どちらも 紐が二重
  cord(25,()=>{c.moveTo(352,106);c.bezierCurveTo(300,52,186,84,194,160);c.bezierCurveTo(202,240,316,232,352,164);});
  c.shadowColor='transparent';
  cord(25,()=>{c.moveTo(350,128);c.bezierCurveTo(300,82,212,108,218,160);c.bezierCurveTo(226,212,304,206,346,152);});
  c.shadowColor='#4a2c2640';
  cord(25,()=>{c.moveTo(386,104);c.bezierCurveTo(424,26,538,30,538,112);c.bezierCurveTo(537,196,434,216,388,152);});
  c.shadowColor='transparent';
  cord(25,()=>{c.moveTo(390,120);c.bezierCurveTo(428,56,512,56,513,112);c.bezierCurveTo(512,170,436,184,392,138);});
  // むすび目
  c.shadowColor='#4a2c2640';c.shadowBlur=8;c.shadowOffsetY=4;
  cord(27,()=>{c.moveTo(338,92);c.quadraticCurveTo(366,80,398,94);});
  cord(27,()=>{c.moveTo(330,164);c.quadraticCurveTo(366,186,406,158);});
  cord(29,()=>{c.moveTo(326,114);c.quadraticCurveTo(372,112,410,142);});
  cord(29,()=>{c.moveTo(328,142);c.quadraticCurveTo(362,136,404,112);});
  c.restore();
}
const sheet=()=>{const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;return canvas;};
let work=null;
const plate=c=>{bodyPath(c);for(const [x,y] of HOLES){c.moveTo(x+HOLE,y);c.arc(x,y,HOLE,0,TAU,true);}};
// c の原点は絵の左上。picture をわたすと design の模様と のせた物のかわりに その絵を使う
export function drawCharm(c,design,picture=null){
  work??=sheet();
  const w=work.getContext('2d'),{id,tint,cord}=byId(COLORS,design.base.color);
  if(picture){w.clearRect(0,0,W,H);w.drawImage(picture,0,0,W,H);}else drawImage(w,design);
  // 影は板の外にだけ。中は うしろが すける
  c.save();c.beginPath();c.rect(-W,-H,W*3,H*3);plate(c);c.clip('evenodd');
  c.shadowColor='#5a34264d';c.shadowBlur=34;c.shadowOffsetY=16;c.fillStyle=tint;c.beginPath();plate(c);c.fill();c.restore();
  c.save();c.beginPath();plate(c);c.clip();
  c.globalAlpha=id==='clear'?.42:.82;c.fillStyle=tint;c.fillRect(0,0,W,H);c.globalAlpha=1;
  c.drawImage(work,0,0);
  const shine=c.createLinearGradient(0,0,W,H);shine.addColorStop(.1,'#ffffff00');shine.addColorStop(.2,'#ffffff4d');shine.addColorStop(.3,'#ffffff00');
  c.fillStyle=shine;c.fillRect(0,0,W,H);
  c.strokeStyle='#ffffffb0';c.lineWidth=16;c.beginPath();bodyPath(c,-4);c.stroke();
  c.restore();
  c.strokeStyle='#8a7a7455';c.lineWidth=3;c.beginPath();bodyPath(c);c.stroke();
  for(const [x,y] of HOLES){c.beginPath();c.arc(x,y,HOLE,0,TAU);c.stroke();}
  drawCord(c,cord);
}
const toBlob=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('画像を作れませんでした')),'image/png'));
export function imageBlob(design){const canvas=sheet();drawImage(canvas.getContext('2d'),design);return toBlob(canvas);}
// もらう画像：紐つき、まわりは生成り
export function giftBlob(design){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1620;
  const c=canvas.getContext('2d');c.fillStyle='#fbf0db';c.fillRect(0,0,1080,1620);
  c.translate((1080-W)/2,310);drawCharm(c,design);
  return toBlob(canvas);
}
