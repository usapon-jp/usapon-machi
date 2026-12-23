/* おきがえ（ピヨの服）: 持っている服・いま着ている服と、仕立て屋さんの品ぞろえ。
   - 保存: localStorage usapon-winter-wardrobe-v1 = ["服のid", ...]（仕立て屋さんで買った服）
           usapon-winter-cape = いま着ている服のid（前からあるケープの保存先をそのまま使う）
     どちらも usapon-winter- で始まるので「はじめからやり直す」で消える（コインと一緒）。
   - サンタケープ・トナカイケープは、ツリー広場の「ぽんっ！」（santa-outfit）でもらう。
   - 仕立て屋さんの服は WinterCoins（winter-coins.js）で買う。値段は6着で合計48まい（設計メモ flow_design_v2）。
   - 服のファイルは assets/piyo-outfit/ の下。parts の1つずつが GLB で、
       mount:'skin'（ふつう）… ピヨ（assets/piyo.glb）の骨にスキンした布。ケープと同じつけ方
       mount:'head'          … ピヨの座標で作った かたい小物を 頭の骨につける（帽子と同じつけ方）
       mount:'neck'          … 同じく 体（Spine）の骨につける（マフラー）
     icon は画面の絵（cape/scarf/antlers/hood/lop、なければ cape）。hat:true なら いつものサンタ帽もかぶる。tint は布の色をぬりかえる（{材料の名前: 色}）。
   - temp:true は 仮の服（いまは なし）。 */

import {LOOKS as BALL_LOOKS} from './valentine/outfit-list.js';
import {LOOKS as SPRING_LOOKS} from './easter/outfit-list.js';
const OWNED_KEY='usapon-winter-wardrobe-v1';
// バレンタインの村では 着ている服の記録を 分ける（クリスマス・お正月の服は そのまま）
const VALENTINE=window.VillageNewYear?.season==='valentine', EASTER=window.VillageNewYear?.season==='easter', SAVE=EASTER?'usapon-easter-village-':VALENTINE?'usapon-valentine-village-':'usapon-winter-';
const WEAR_KEY=SAVE+'cape';

export const LOOKS=[
  {id:'santa',name:'サンタケープ',hat:true,swatch:'#c52636',parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'reindeer',name:'トナカイケープ',hat:true,swatch:'#9a6a43',parts:[{file:'reindeer-cape-wing-follow.glb'}]},
  // 仕立て屋さん: Codex（うーちゃん）作、assets/piyo-outfit/tailor/。5着で合計48まい
  {id:'tailor-reindeer-ribbon',name:'リボンのトナカイケープ',price:3,hat:true,swatch:'#b58a5e',
    parts:[{file:'tailor/reindeer-cape-light-brown-ribbon.glb'}]},
  {id:'tailor-red-scarf',name:'あかいマフラー',price:8,hat:true,icon:'scarf',swatch:'#d8282f',
    parts:[{file:'tailor/red-scarf-soft-squeeze.glb',mount:'neck'}]},
  {id:'tailor-antlers',name:'トナカイのカチューシャ',price:11,hat:false,icon:'antlers',swatch:'#7a4527',
    parts:[{file:'tailor/reindeer-antlers-headband-side-arms-fit.glb',mount:'head'}]},
  {id:'tailor-upright-hood',name:'うさみみフード',price:12,hat:false,icon:'hood',swatch:'#f7f3ee',
    parts:[{file:'tailor/upright-hood-longer-fit.glb',mount:'head'}]},
  {id:'tailor-lop-hood',name:'たれみみフード',price:14,hat:false,icon:'lop',swatch:'#ecd3b8',
    parts:[{file:'tailor/lop-hood.glb',mount:'head'}]}
];
// お正月の 大吉の ごほうび（shogatsu/）。お正月の村でだけ ならぶ
const NEW_YEAR=window.VillageNewYear;
if(NEW_YEAR)LOOKS.push(
  {id:'ny-haregi',name:'はれぎケープ',newyear:true,hat:false,swatch:'#c8343f',parts:[{file:'newyear/haregi-cape.glb'}]},
  {id:'ny-shimenawa',name:'しめなわの くびかざり',newyear:true,hat:false,icon:'scarf',swatch:'#dcbf78',
    parts:[{file:'newyear/shimenawa.glb',mount:'neck'}]},
  {id:'ny-hachimaki',name:'こうはく はちまき',newyear:true,hat:false,icon:'antlers',swatch:'#d8343c',
    parts:[{file:'newyear/hachimaki.glb',mount:'head'}]},
  {id:'ny-ume',name:'うめの かみかざり',newyear:true,hat:false,icon:'antlers',swatch:'#ee8fa2',
    parts:[{file:'newyear/ume.glb',mount:'head'}]});
// バレンタインの 舞踏会のお洋服（valentine/outfits.js）。お城で 踊りの勝負に かつと もらえる
if(VALENTINE)LOOKS.push(...BALL_LOOKS.map(({id,name,colors})=>({id:'vt-'+id,name,ball:id,hat:false,swatch:'#'+colors[0].toString(16).padStart(6,'0'),card:`./valentine/assets/wear/${id}.jpg`,
  build:async mesh=>{const {buildClothes,buildHead}=await import('./valentine/outfits.js');return [...buildClothes(mesh,id),...buildHead(mesh,id)];}})));
// イースターの 春のお洋服（easter/outfits.js）。たまごさがしと ミニゲームの ごほうび
if(EASTER)LOOKS.push(...SPRING_LOOKS.map(({id,name,colors})=>({id:'ea-'+id,name,spring:id,hat:false,swatch:'#'+colors[0].toString(16).padStart(6,'0'),card:`./easter/assets/wear/${id}.jpg`,
  build:async mesh=>{const {buildClothes,buildHead}=await import('./easter/outfits.js');return [...buildClothes(mesh,id),...buildHead(mesh,id)];}})));
export const lookById=id=>LOOKS.find(look=>look.id===id);
export const tailorLooks=()=>LOOKS.filter(look=>look.price!==undefined);

const seasonOwns=key=>!!window.VillageSeasons?.owns?.(key);
function bought(){
  try{const list=JSON.parse(localStorage.getItem(OWNED_KEY)||'[]');return Array.isArray(list)?list:[];}catch{return [];}
}
export function owns(id){
  const look=lookById(id);
  if(!look)return false;
  if(look.ball){try{return !!JSON.parse(localStorage.getItem('usapon-valentine-v1')).outfits?.includes(look.ball);}catch{return false;}}
  if(look.spring){try{return !!JSON.parse(localStorage.getItem('usapon-easter-v1')).outfits?.includes(look.spring);}catch{return false;}}
  if(look.newyear)return NEW_YEAR.read('outfits-v1',[]).includes(id);
  if(look.price===undefined)return seasonOwns('santa-outfit'); // サンタ・トナカイは「ぽんっ！」でもらう
  return bought().includes(id);
}
export const ownedLooks=()=>LOOKS.filter(look=>owns(look.id));
export function wornId(){
  let id=null;
  try{id=localStorage.getItem(WEAR_KEY);}catch{}
  if(NEW_YEAR)return id&&owns(id)?id:ownedLooks()[0]?.id??'santa';
  return id&&lookById(id)&&(id==='santa'||id==='reindeer'||owns(id))?id:'santa';
}
export function saveWorn(id){try{localStorage.setItem(WEAR_KEY,id);}catch{}ballWear(lookById(id)?.ball);}
// バレンタイン: 村で きがえたら、お城と ミニゲームでも おなじ服にする
function ballWear(id){if(!VALENTINE||id===undefined)return;try{const s=JSON.parse(localStorage.getItem('usapon-valentine-v1'))??{};s.wear={clothes:id,head:id};localStorage.setItem('usapon-valentine-v1',JSON.stringify(s));}catch{}}
// ぬぐ・ぼうしを とる（どちらも usapon-winter- で始まるので「はじめからやり直す」で消える。前の保存データはそのまま使える）
const BARE_KEY=SAVE+'bare', HAT_OFF_KEY=SAVE+'hat-off';
const flag=key=>{try{return localStorage.getItem(key)==='1';}catch{return false;}};
const setFlag=(key,on)=>{try{if(on)localStorage.setItem(key,'1');else localStorage.removeItem(key);}catch{}};
export const isBare=()=>flag(BARE_KEY);          // 服を ぜんぶ ぬいでいる（ケープ・マフラー・フード など）
export const saveBare=on=>{setFlag(BARE_KEY,on);if(on)ballWear(null);};
export const isHatOff=()=>flag(HAT_OFF_KEY);     // サンタぼうしを とっている
export const saveHatOff=on=>setFlag(HAT_OFF_KEY,on);

const changed=()=>dispatchEvent(new CustomEvent('winter-wardrobe'));
// 'ok' | 'owned' | 'closed'（コインがまだ） | 'short'（コインがたりない） | 'error'
export function buy(id){
  const look=lookById(id),coins=window.WinterCoins;
  if(!look||look.price===undefined||!coins)return 'error';
  if(owns(id))return 'owned';
  if(!coins.open())return 'closed';
  if(coins.total()<look.price)return 'short';
  const list=bought();list.push(id);
  try{localStorage.setItem(OWNED_KEY,JSON.stringify(list));}catch{return 'error';}
  if(!coins.add(-look.price)){
    try{localStorage.setItem(OWNED_KEY,JSON.stringify(list.filter(item=>item!==id)));}catch{}
    return 'error';
  }
  changed();
  return 'ok';
}
