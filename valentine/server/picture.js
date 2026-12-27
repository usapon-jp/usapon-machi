// 作品 → 入稿する PNG（1000×1000px）。かき方は ../goods-draw.js を そのまま使い、SVG にして resvg で PNG にする。
// ピヨの絵は「体と お洋服」「頭の かざり」の 2まいと、それぞれの 白い ふちを かさねる（art/ は tools/server-art.js で 書き出す）。
import {drawPrint,drawBack,drawLayer,pics,picKey,sizeOf,W,EDGE} from '../goods-draw.js';
import {Pen} from '../../suzuri/server/pen.js';
const n=v=>+v.toFixed(3),SAFE=3; // SAFE は addPic の よはく（p=e+3）と おなじ
class Brush extends Pen{
  constructor(w,h){super(w,h);this.clips=0;this.open=0;this.defs=[];this.used=new Map();}
  save(){super.save();this.stack.at(-1).open=this.open;}
  restore(){const to=this.stack.at(-1).open;for(;this.open>to;this.open--)this.out.push('</g>');super.restore();}
  rect(x,y,w,h){this.path.push(`M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`);this.at=[x,y];}
  clip(){const id='c'+(++this.clips);this.defs.push(`<clipPath id="${id}"><path transform="matrix(${this.m.map(n).join(' ')})" d="${this.path.join('')}"/></clipPath>`);this.out.push(`<g clip-path="url(#${id})">`);this.open++;}
  // 絵は 何まいかの かさね。おなじ絵は 1どだけ 書く
  drawImage(pic,x,y,w,h){const k=w/pic.width;for(const p of pic.parts){let id=this.used.get(p.href);if(!id){id='i'+this.used.size;this.used.set(p.href,id);this.defs.push(`<image id="${id}" width="${p.pw}" height="${p.ph}" href="${p.href}"/>`);}
    this.put('use',`href="#${id}"`,undefined,[k*p.w/p.pw,0,0,k*p.h/p.ph,x+p.x*k,y+p.y*k]);}}
  put(tag,attributes,inside,more){const was=this.m;if(more){this.save();const [a,b,c,d,e,f]=more;this.translate(e,f);this.scale(a,d);}super.put(tag,attributes,inside);if(more)this.restore();this.m=was;}
  svg(){return super.svg().replace('>','><defs>'+this.defs.join('')+'</defs>');}
}
export const base64=bytes=>{let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);};
const files=new Map();let list=null;
const file=(read,name)=>{if(!files.has(name))files.set(name,read(`valentine/server/art/${name}.png`).then(b=>{const v=new DataView(b.buffer,b.byteOffset);return {href:'data:image/png;base64,'+base64(b),pw:v.getUint32(16),ph:v.getUint32(20)};}).catch(e=>{files.delete(name);throw e;}));return files.get(name);};
async function piyo(l,read){
  const names=[`b-${l.c??'none'}-${l.p}`,...(l.h?[`h-${l.h}-${l.p}`]:[])],row=names.map(k=>list[k]);if(row.some(r=>!r))throw new Error('絵が ありません '+names);
  const e=Math.round(EDGE/.62),p=e+SAFE,x0=Math.min(...row.map(r=>r.box[0])),y0=Math.min(...row.map(r=>r.box[1])),x1=Math.max(...row.map(r=>r.box[0]+r.box[2])),y1=Math.max(...row.map(r=>r.box[1]+r.box[3]));
  const get=(name,b)=>file(read,name).then(f=>({...f,x:b[0]-x0+p,y:b[1]-y0+p,w:b[2],h:b[3]}));
  return {width:x1-x0+p*2,height:y1-y0+p*2,parts:await Promise.all([...names.map((k,i)=>get(k+'-w',row[i].white)),...names.map((k,i)=>get(k,row[i].box))])};
}
// 使う絵を 読みこんで、かききれる重さか たしかめる
export async function prepare(design,read){
  list??=JSON.parse(new TextDecoder().decode(await read('valentine/server/art/list.json')));
  await Promise.all(design.layers.map(async l=>{const key=picKey(l);if(pics.has(key))return;
    if(l.k==='piyo')pics.set(key,await piyo(l,read));else{const f=await file(read,'p-'+l.id);pics.set(key,{width:f.pw,height:f.ph,parts:[{...f,x:0,y:0,w:f.pw,h:f.ph}]});}}));
  if(weigh(design)>LIMIT)throw Object.assign(new Error('大きな絵が 多すぎる'),{heavy:true});
}
// 受付が使える計算は 1回2秒まで。広さと まい数で 余裕をもって止める
export const LIMIT=5;
export const weigh=d=>d.layers.reduce((sum,l)=>{const [w,h]=sizeOf(l),many=pics.get(picKey(l)).parts.length;return sum+many*(Math.min(1,w*h*l.s**2/(W*W))*.5+.05);},0);
export function toSvg(design){const x=new Brush(W,W);
  // まるい マーカーは 四角く ぬっておく（お店が まるく ぬくので、ふちに すきまが できない）
  if(design.shape==='round'){drawBack(x,design.bg,'round');design.layers.forEach(l=>drawLayer(x,l));}else drawPrint(x,design);return x.svg();}
export async function toPng(design,read,Resvg){
  await prepare(design,read);const image=new Resvg(toSvg(design),{font:{loadSystemFonts:false}}).render(),png=image.asPng();image.free?.();return png;
}
