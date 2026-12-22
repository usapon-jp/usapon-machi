// 作品 → 入稿する PNG（737×1162px）。絵は omamori/draw.js、筆は pen.js、PNG にするのは resvg。
// resvg は webp を読めないので、スタンプは server/stamps/ の PNG（omamori/stamps/ と同じ絵）を使う。
import {drawImage,pictures,sizeOf,W,H} from '../../omamori/draw.js';
import {STAMPS} from '../../omamori/parts.js';
import {Pen} from './pen.js';
export const base64=bytes=>{let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);};
// PNG の頭から大きさを読む
const size=b=>{const v=new DataView(b.buffer,b.byteOffset);return [v.getUint32(16),v.getUint32(20)];};
// read(path) は usapon-machi の中のファイルを読む
export async function toSvg(design,read){
  const used=new Set(design.layers.filter(layer=>layer.kind==='stamp').map(layer=>layer.id));
  await Promise.all(STAMPS.filter(stamp=>used.has(stamp.id)&&!pictures.has(stamp.id)).map(async({id})=>{
    const bytes=await read(`suzuri/server/stamps/${id}.png`),[width,height]=size(bytes);
    pictures.set(id,{width,height,href:'data:image/png;base64,'+base64(bytes)});
  }));
  // 受付が使える計算は1回2秒まで。画面いっぱいのスタンプは1つ0.1秒ほど かかるので、広さで止める
  const area=design.layers.filter(layer=>layer.kind==='stamp').reduce((sum,layer)=>{const [w,h]=sizeOf(layer);return sum+Math.min(1,w*h*layer.scale**2/(W*H));},0);
  if(area>7)throw Object.assign(new Error('大きなスタンプが多すぎる'),{heavy:true});
  const pen=new Pen(W,H);drawImage(pen,design);return pen.svg();
}
let font=null;
export async function toPng(design,read,Resvg){
  font??=await read('suzuri/server/kaisei-decol-omamori.ttf');
  const image=new Resvg(await toSvg(design,read),{font:{fontBuffers:[font],loadSystemFonts:false}}).render(),png=image.asPng();
  image.free?.();return png;
}
