/* おきがえ（ピヨの服）: 持っている服・いま着ている服と、仕立て屋さんの品ぞろえ。
   - 保存: localStorage usapon-winter-wardrobe-v1 = ["服のid", ...]（仕立て屋さんで買った服）
           usapon-winter-cape = いま着ている服のid（前からあるケープの保存先をそのまま使う）
     どちらも usapon-winter- で始まるので「はじめからやり直す」で消える（コインと一緒）。
   - サンタケープ・トナカイケープは、ツリー広場の「ぽんっ！」（santa-outfit）でもらう。
   - 仕立て屋さんの服は WinterCoins（winter-coins.js）で買う。値段は6着で合計48まい（設計メモ flow_design_v2）。
   - 服のファイルは assets/piyo-outfit/ の下。parts の1つずつが GLB で、
       mount:'skin'（ふつう）… ピヨ（assets/piyo.glb）の骨にスキンした布。ケープと同じつけ方
       mount:'head'          … ピヨの座標で作った かたい小物を 頭の骨につける（帽子と同じつけ方）
     hat:true なら いつものサンタ帽もかぶる。tint は布の色をぬりかえる（{材料の名前: 色}）。
   - temp:true は Codex の本番データが届くまでの 仮の服（サンタケープの色ちがい）。 */

const OWNED_KEY='usapon-winter-wardrobe-v1';
const WEAR_KEY='usapon-winter-cape';

export const LOOKS=[
  {id:'santa',name:'サンタケープ',hat:true,swatch:'#c52636',parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'reindeer',name:'トナカイケープ',hat:true,swatch:'#9a6a43',parts:[{file:'reindeer-cape-wing-follow.glb'}]},
  // 仕立て屋さん（仮）: 本番の服が届いたら、ここを差しかえる
  {id:'tailor-green',name:'もみの木ケープ',price:3,temp:true,hat:true,swatch:'#2f7a4a',
    tint:{santa_red:0x2f7a4a},parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'tailor-snow',name:'ゆきのケープ',price:7,temp:true,hat:true,swatch:'#eef3f6',
    tint:{santa_red:0xdfe9ef},hatTint:0xdfe9ef,parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'tailor-night',name:'よぞらのケープ',price:8,temp:true,hat:true,swatch:'#2d3f78',
    tint:{santa_red:0x2d3f78},hatTint:0x2d3f78,parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'tailor-berry',name:'いちごミルクのケープ',price:9,temp:true,hat:true,swatch:'#f29bb0',
    tint:{santa_red:0xf29bb0},hatTint:0xf29bb0,parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'tailor-plum',name:'すみれのケープ',price:10,temp:true,hat:true,swatch:'#7b4d9c',
    tint:{santa_red:0x7b4d9c},hatTint:0x7b4d9c,parts:[{file:'santa-cape-wing-follow.glb'}]},
  {id:'tailor-gold',name:'きんいろのケープ',price:11,temp:true,hat:true,swatch:'#d9a93c',
    tint:{santa_red:0xd9a93c},hatTint:0xd9a93c,parts:[{file:'santa-cape-wing-follow.glb'}]}
];
export const lookById=id=>LOOKS.find(look=>look.id===id);
export const tailorLooks=()=>LOOKS.filter(look=>look.price!==undefined);

const seasonOwns=key=>!!window.VillageSeasons?.owns?.(key);
function bought(){
  try{const list=JSON.parse(localStorage.getItem(OWNED_KEY)||'[]');return Array.isArray(list)?list:[];}catch{return [];}
}
export function owns(id){
  const look=lookById(id);
  if(!look)return false;
  if(look.price===undefined)return seasonOwns('santa-outfit'); // サンタ・トナカイは「ぽんっ！」でもらう
  return bought().includes(id);
}
export const ownedLooks=()=>LOOKS.filter(look=>owns(look.id));
export function wornId(){
  let id=null;
  try{id=localStorage.getItem(WEAR_KEY);}catch{}
  return id&&lookById(id)&&(id==='santa'||id==='reindeer'||owns(id))?id:'santa';
}
export function saveWorn(id){try{localStorage.setItem(WEAR_KEY,id);}catch{}}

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
