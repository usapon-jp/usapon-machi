// 届いた作品の中身を たしかめる。知っている材料と、画面で置ける 場所・大きさだけを通す。
// 絵は うけとらず、これを使って うけつけが 描きなおす。だから 知らない絵や言葉は お店に出ない。
import {W,SHAPES,COLORS,PATTERNS,PARTS,WORDS,SIZE,backOf,SAUCES,canFlip} from '../goods-draw.js';
import {POSES} from '../goods-poses.js';
import {LOOKS} from '../outfit-list.js';
export const CLOTHES=LOOKS.map(l=>l.id),HEADS=['tiara',...CLOTHES],MAX=12;
const known=(ids,id,name)=>{if(typeof id!=='string'||!ids.includes(id))throw new Error('しらない'+name);return id;};
const ids=list=>list.map(i=>i.id),orNull=(list,id,name)=>id==null?null:known(list,id,name);
const number=(v,min,max,digits)=>{if(!Number.isFinite(v)||v<min-1e-6||v>max+1e-6)throw new Error('数字が はみだしています');return +v.toFixed(digits);};
export function cleanDesign(raw){
  const layers=raw?.layers,shape=known(ids(SHAPES),raw?.shape,'かたち');
  if(!Array.isArray(layers)||!layers.length||layers.length>MAX)throw new Error('のせた物の数が ちがいます');
  // 見た目が おなじ物は おなじ作品に なるように、つかわない ところは そろえる
  const back=backOf(raw.bg??{}),pattern=shape==='sticker'?'plain':known(ids(PATTERNS),back.pattern,'もよう');
  const bg={color:shape==='sticker'?'none':known(ids(COLORS),back.color,'いろ'),pattern,size:pattern==='plain'?1:number(back.size??1,SIZE.min,SIZE.max,3),...(shape==='sticker'||!back.drip?{drip:0}:{drip:number(back.drip,SIZE.min,SIZE.max,3),sauce:known(ids(SAUCES),back.sauce,'チョコ')})};
  return {v:1,shape,bg,layers:layers.map(l=>({
    ...(l?.k==='piyo'?{k:'piyo',c:orNull(CLOTHES,l.c,'お洋服'),h:orNull(HEADS,l.h,'ぼうし'),p:known(ids(POSES),l.p,'ポーズ')}:{k:known(['part'],l?.k,'種類'),id:known(ids([...PARTS,...WORDS]),l.id,'材料')}),
    x:number(l.x,20,W-20,0),y:number(l.y,20,W-20,0),s:number(l.s,.15,2.4,3),r:number(Math.atan2(Math.sin(l.r),Math.cos(l.r)),-Math.PI,Math.PI,3),...(l.f===true&&canFlip(l)?{f:true}:{})
  }))};
}
export async function hash(value){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value))));
  return [...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
}
