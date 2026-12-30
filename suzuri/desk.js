// お店の受付（suzuri/server/、Supabase の omamori-goods）とのやりとり。鍵は受付だけが持っていて、ここには ない。
const DESK='https://gfuzmxkhhouhdrpjwajn.supabase.co/functions/v1/omamori-goods',STORE='usapon-suzuri-goods-v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(STORE))??{};}catch{return {};}};
// 1日1こを 数えるための、この端末の印。だれかは 分からない、でたらめな文字
const DEVICE='usapon-suzuri-device-v1';
function device(){
  try{let id=localStorage.getItem(DEVICE);if(!id){id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(DEVICE,id);}return id;}
  catch{return null;}
}
// できたグッズを この端末でも おぼえておく。絵を変えたら 別のグッズになる（色は お店で えらべるので、おなじグッズ）
const keyOf=({design})=>JSON.stringify([design.base.pattern,design.layers]);
export const madeBefore=work=>{const row=read()[work.id];return row?.key===keyOf(work)?row:null;};
export async function makeGoods(work,variant){
  const response=await fetch(DESK,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({design:work.design,variant,device:device()}),signal:AbortSignal.timeout(90000)});
  const row=await response.json();
  if(row.status==='done'){
    row.key=keyOf(work);
    try{localStorage.setItem(STORE,JSON.stringify({...read(),[work.id]:row}));}catch{/* おぼえられないだけ。もう一度おすと 同じグッズが返ってくる */}
  }
  return row;
}
