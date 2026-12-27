// お土産の うけつけ（server/、Supabase の valentine-goods）との やりとり。鍵は うけつけだけが 持っていて、ここには ない。
import {titleOf} from './goods.js';
const LOCAL=location.hostname==='localhost';
export const OPEN=LOCAL; // うけつけを 置いたら true にする。それまで 画面は「じゅんび中」
const DESK=LOCAL?'http://localhost:8943/':'https://gfuzmxkhhouhdrpjwajn.supabase.co/functions/v1/valentine-goods',STORE='usapon-valentine-suzuri-v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(STORE))??{};}catch{return {};}};
// 1日1こを 数えるための この端末の印（だれかは 分からない でたらめな文字）。お守り屋さんと おなじ物を つかう
const DEVICE='usapon-suzuri-device-v1';
function device(){try{let id=localStorage.getItem(DEVICE);if(!id){id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(DEVICE,id);}return id;}catch{return null;}}
const keyOf=d=>JSON.stringify([d.shape,d.shape==='sticker'?0:d.bg,d.layers]);
export const madeBefore=d=>read()[keyOf(d)]??null;
export async function makeGoods(d){
  const response=await fetch(DESK,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({design:d,device:device()}),signal:AbortSignal.timeout(90000)}),row=await response.json();
  if(row.status==='done')try{localStorage.setItem(STORE,JSON.stringify(Object.fromEntries([[keyOf(d),{url:row.url,price:row.price,rehearsal:row.rehearsal,title:titleOf(d)}],...Object.entries(read()).filter(([k])=>k!==keyOf(d))].slice(0,20))));}catch{/* おぼえられないだけ */}
  return row;
}
export const TROUBLE={
  closed:'いまは うけつけを お休みしています。絵の保存は できます。',
  mine:'グッズに できるのは、お守りと あわせて 1日1こまでです。また あした きてね。絵の保存は できます。',
  month:'今月の うけつけは いっぱいになりました。絵の保存は できます。',
  full:'今日の うけつけは いっぱいになりました。また あした きてね。',
  busy:'このお土産は いま じゅんび中です。すこし まってから もういちど おしてね。',
  heavy:'大きな絵が 多くて、グッズに できませんでした。すこし へらすか、ちいさくしてね。',
  error:'うまく いきませんでした。すこし まってから もういちど おしてね。'
};
