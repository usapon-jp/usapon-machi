// 作品 → 入稿する PNG（737×1162px）。絵は omamori/draw.js、筆は pen.js、PNG にするのは resvg。
// resvg は webp を読めないので、スタンプは server/stamps/ の PNG（omamori/stamps/ と同じ絵）を使う。
import {drawImage,pictures,sizeOf,W,H} from '../../omamori/draw.js';
import {STAMPS} from '../../omamori/parts.js';
import {Pen} from './pen.js';
export const base64=bytes=>{let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);};
// PNG の頭から大きさを読む
const size=b=>{const v=new DataView(b.buffer,b.byteOffset);return [v.getUint32(16),v.getUint32(20)];};
// read(path) は usapon-machi の中のファイルを読む
// スタンプを読みこんで、描ききれる重さか たしかめる
export async function prepare(design,read){
  const used=new Set(design.layers.filter(layer=>layer.kind==='stamp').map(layer=>layer.id));
  await Promise.all(STAMPS.filter(stamp=>used.has(stamp.id)&&!pictures.has(stamp.id)).map(async({id})=>{
    const bytes=await read(`suzuri/server/stamps/${id}.png`),[width,height]=size(bytes);
    pictures.set(id,{width,height,href:'data:image/png;base64,'+base64(bytes)});
  }));
  // 受付が使える計算は1回2秒まで（2026-12-23 に 広さ6.6・13こで 時間切れ）。広さと数で 余裕をもって止める。
  // お守り屋さんで のせた時の大きさ（.62）なら 24こ 全部でも通る
  const weight=design.layers.filter(layer=>layer.kind==='stamp').reduce((sum,layer)=>{const [w,h]=sizeOf(layer);return sum+Math.min(1,w*h*layer.scale**2/(W*H))+.08;},0);
  if(weight>4)throw Object.assign(new Error('大きなスタンプが多すぎる'),{heavy:true});
}
export async function toSvg(design,read){
  await prepare(design,read);
  const pen=new Pen(W,H);drawImage(pen,design);return pen.svg();
}
let font=null;
export async function toPng(design,read,Resvg){
  font??=await read('suzuri/server/kaisei-decol-omamori.ttf');
  const image=new Resvg(await toSvg(design,read),{font:{fontBuffers:[font],loadSystemFonts:false}}).render(),png=image.asPng();
  image.free?.();return png;
}
