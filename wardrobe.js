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
     icon は画面の絵（cape/scarf/antlers/hood/lop、なければ cape）。hat:true なら いつものサンタ帽もかぶる。parts に file のかわりに make があれば その関数で形を作る。tint は布の色をぬりかえる（{材料の名前: 色}）。
     お正月の村では、あかいマフラーに サンタ帽を あわせない。
   - temp:true は 仮の服（いまは なし）。 */

const OWNED_KEY='usapon-winter-wardrobe-v1';
const WEAR_KEY='usapon-winter-cape';

const NEW_YEAR=window.VillageNewYear;
export const LOOKS=[
  {id:'santa',name:'サンタケープ',hat:true,swatch:'#c52636',parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'reindeer',name:'トナカイケープ',hat:true,swatch:'#9a6a43',parts:[{file:'reindeer-cape-wing-follow.glb'}]},
  // 仕立て屋さん: Codex（うーちゃん）作、assets/piyo-outfit/tailor/。5着で合計48まい
  {id:'tailor-reindeer-ribbon',name:'リボンのトナカイケープ',price:3,christmas:true,hat:true,swatch:'#b58a5e',
    parts:[{file:'tailor/reindeer-cape-light-brown-ribbon.glb'}]},
  {id:'tailor-red-scarf',name:'あかいマフラー',price:8,hat:!NEW_YEAR,icon:'scarf',swatch:'#d8282f',
    parts:[{file:'tailor/red-scarf-soft-squeeze.glb',mount:'neck'}]},
  {id:'tailor-antlers',name:'トナカイのカチューシャ',price:11,christmas:true,hat:false,icon:'antlers',swatch:'#7a4527',
    parts:[{file:'tailor/reindeer-antlers-headband-side-arms-fit.glb',mount:'head'}]},
  {id:'tailor-upright-hood',name:'うさみみフード',price:12,hat:false,icon:'hood',swatch:'#f7f3ee',
    parts:[{file:'tailor/upright-hood-longer-fit.glb',mount:'head'}]},
  {id:'tailor-lop-hood',name:'たれみみフード',price:14,hat:false,icon:'lop',swatch:'#ecd3b8',
    parts:[{file:'tailor/lop-hood.glb',mount:'head'}]}
];
// お正月の 仕立て屋さんだけで 売る品（形は shogatsu/tailor-room.js と tailor-goods.js）。うめかざりは 店員さんと おそろい
const goods=name=>async()=>(await import('./shogatsu/tailor-goods.js'))[name]();
if(NEW_YEAR)LOOKS.push(
  {id:'tailor-mochi',name:'かがみもち ぼうし',price:6,hat:false,icon:'antlers',swatch:'#f0912f',parts:[{make:goods('mochiHat'),mount:'head'}]},
  {id:'tailor-plum-scarf',name:'しろい うめマフラー',price:9,hat:false,icon:'scarf',swatch:'#fffaf0',parts:[{make:goods('plumScarf'),mount:'neck'}]},
  {id:'tailor-sheep-hood',name:'ひつじの フード',price:15,hat:false,icon:'hood',swatch:'#f6eee0',parts:[{make:goods('sheepHood'),mount:'head'}]},
  {id:'tailor-ume',name:'おそろいの うめかざり',price:5,hat:false,icon:'antlers',swatch:'#c93b36',
  parts:[{make:async()=>(await import('./shogatsu/tailor-room.js')).pairedFlower(),mount:'head'}]});
// お正月の 大吉の ごほうび（shogatsu/）。お正月の村でだけ ならぶ
if(NEW_YEAR)LOOKS.push(
  {id:'ny-haregi',name:'はれぎケープ',newyear:true,hat:false,swatch:'#c8343f',parts:[{file:'newyear/haregi-cape.glb'}]},
  {id:'ny-shimenawa',name:'しめなわの くびかざり',newyear:true,hat:false,icon:'scarf',swatch:'#dcbf78',
    parts:[{file:'newyear/shimenawa.glb',mount:'neck'}]},
  {id:'ny-hachimaki',name:'こうはく はちまき',newyear:true,hat:false,icon:'antlers',swatch:'#d8343c',
    parts:[{file:'newyear/hachimaki.glb',mount:'head'}]},
  {id:'ny-ume',name:'うめの かみかざり',newyear:true,hat:false,icon:'antlers',swatch:'#ee8fa2',
    parts:[{file:'newyear/ume.glb',mount:'head'}]});
export const lookById=id=>LOOKS.find(look=>look.id===id);
// トナカイの服（christmas）は お正月には 売らない。もう持っている人は そのまま きられる
export const tailorLooks=()=>LOOKS.filter(look=>look.price!==undefined&&!(NEW_YEAR&&look.christmas)).sort((a,b)=>a.price-b.price);

const seasonOwns=key=>!!window.VillageSeasons?.owns?.(key);
function bought(){
  try{const list=JSON.parse(localStorage.getItem(OWNED_KEY)||'[]');return Array.isArray(list)?list:[];}catch{return [];}
}
export function owns(id){
  const look=lookById(id);
  if(!look)return false;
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
export function saveWorn(id){try{localStorage.setItem(WEAR_KEY,id);}catch{}}
// ぬぐ・ぼうしを とる（どちらも usapon-winter- で始まるので「はじめからやり直す」で消える。前の保存データはそのまま使える）
const BARE_KEY='usapon-winter-bare', HAT_OFF_KEY='usapon-winter-hat-off';
const flag=key=>{try{return localStorage.getItem(key)==='1';}catch{return false;}};
const setFlag=(key,on)=>{try{if(on)localStorage.setItem(key,'1');else localStorage.removeItem(key);}catch{}};
export const isBare=()=>flag(BARE_KEY);          // 服を ぜんぶ ぬいでいる（ケープ・マフラー・フード など）
export const saveBare=on=>setFlag(BARE_KEY,on);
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

// お正月コーデ福袋（お正月の村だけ）: まだ もっていない お正月の服から 2つが ランダムで 入る。
// 中身は いちばん安い組み合わせでも 11まいぶんなので、10まいで いつも おとく。2つ のこっていない時は うりきれ
export const FUKUBUKURO={id:'ny-fukubukuro',name:'お正月コーデ福袋',price:10,size:2,noCard:true,icon:'bag',swatch:'#c93b36'};
const NEW_YEAR_GOODS=['tailor-mochi','tailor-plum-scarf','tailor-sheep-hood','tailor-ume'];
export const fukubukuroLeft=()=>NEW_YEAR?NEW_YEAR_GOODS.filter(id=>lookById(id)&&!owns(id)):[];
export const fukubukuroOpen=()=>fukubukuroLeft().length>=FUKUBUKURO.size;
// {result:'ok'|'soldout'|'closed'|'short'|'error', items:[服, ...]}
export function buyFukubukuro(){
  const coins=window.WinterCoins,left=fukubukuroLeft();
  if(!NEW_YEAR||!coins)return {result:'error',items:[]};
  if(left.length<FUKUBUKURO.size)return {result:'soldout',items:[]};
  if(!coins.open())return {result:'closed',items:[]};
  if(coins.total()<FUKUBUKURO.price)return {result:'short',items:[]};
  const picked=[...left].sort(()=>Math.random()-.5).slice(0,FUKUBUKURO.size);
  const before=bought();
  try{localStorage.setItem(OWNED_KEY,JSON.stringify([...before,...picked]));}catch{return {result:'error',items:[]};}
  if(!coins.add(-FUKUBUKURO.price)){
    try{localStorage.setItem(OWNED_KEY,JSON.stringify(before));}catch{}
    return {result:'error',items:[]};
  }
  changed();
  return {result:'ok',items:picked.map(lookById)};
}
