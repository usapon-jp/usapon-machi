// 届いた作品の中身を たしかめる。知っている材料と、編集画面で置ける場所・大きさだけを通す。
// 絵は受けとらず、これを使って お店のサーバーが描きなおす。だから知らない絵や言葉は 棚に出ない。
import {COLORS,PATTERNS,STAMPS,WORDS,PLATES,DECOS} from '../../omamori/parts.js';
import {W,H} from '../../omamori/draw.js';
import {VARIANTS} from '../goods.js';
const LISTS={stamp:STAMPS,word:WORDS,deco:DECOS};
const known=(list,id,name)=>{if(!list.some(item=>item.id===id))throw new Error('しらない'+name);return id;};
const number=(v,min,max,digits)=>{if(!Number.isFinite(v)||v<min-1e-6||v>max+1e-6)throw new Error('数字が はみだしています');return +v.toFixed(digits);};
export function cleanDesign(raw){
  const layers=raw?.layers;
  if(!Array.isArray(layers)||!layers.length||layers.length>24)throw new Error('のせた物の数が ちがいます');
  const color=known(COLORS,raw.base?.color,'色');
  return {
    base:{color,pattern:color==='clear'?'plain':known(PATTERNS,raw.base.pattern,'もよう')},
    layers:layers.map(({kind,id,plate,x,y,scale,rot})=>({
      kind:Object.hasOwn(LISTS,kind)?kind:known([],kind,'種類'),id:known(LISTS[kind],id,'材料'),
      ...(kind==='word'&&{plate:known(PLATES,plate??'kinari','札')}),
      x:number(x,30,W-30,0),y:number(y,30,H-30,0),scale:number(scale,.25,2.6,3),
      rot:number(Math.atan2(Math.sin(rot),Math.cos(rot)),-Math.PI,Math.PI,3)
    }))
  };
}
export const cleanVariant=id=>known(VARIANTS,id,'板の色');
export async function hash(value){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(typeof value==='string'?value:JSON.stringify(value))));
  return [...bytes].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}
