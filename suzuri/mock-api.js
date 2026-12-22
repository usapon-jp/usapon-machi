// SUZURI API のまね。どこにも送らない（通信なし・鍵なし）。形は公式の POST /api/v1/materials に合わせてある。
// 本物にする時は register() の中だけを、鍵を持つサーバーへの送信に替える。鍵をこのページに置いてはいけない。
export const ITEM={id:1568,name:'アクリルお守り',size:'50×80mm・厚さ3mm',price:1045,width:737,height:1162};
export const VARIANTS=[
  {id:9246,name:'クリア',tint:'#f4f8f8'},{id:9247,name:'レッド',tint:'#e98d86'},{id:9252,name:'パープル',tint:'#b9a0d8'},{id:9251,name:'ピンク',tint:'#f4b3c6'},
  {id:9248,name:'ブルー',tint:'#92b8e4'},{id:9249,name:'グリーン',tint:'#9fd0a8'},{id:9250,name:'イエロー',tint:'#f4e08a'},{id:9253,name:'オレンジ',tint:'#f5bd84'}
];
const STORE='usapon-suzuri-mock-materials-v1';
export const buildMaterial=({title,texture,variant,published})=>({
  title,texture,price:0,description:'うさぽん村のお守り屋さんで作ったお守りです。',
  products:[{itemId:ITEM.id,exemplaryItemVariantId:variant,published,resizeMode:'contain'}]
});
export function check(material){
  const errors=[],product=material.products?.[0];
  if(!material.title)errors.push('title がない');
  if(!/^(data:image\/png|https:)/.test(material.texture??''))errors.push('texture がない');
  if((material.texture?.length??0)*.75>15e6)errors.push('画像が 15MB をこえている');
  if(product?.itemId!==ITEM.id)errors.push('itemId がちがう');
  if(!VARIANTS.some(variant=>variant.id===product?.exemplaryItemVariantId))errors.push('色がちがう');
  return errors;
}
export const registrations=()=>{try{return JSON.parse(localStorage.getItem(STORE))??[];}catch{return [];}};
const save=list=>localStorage.setItem(STORE,JSON.stringify(list));
// status：waiting（かくにん待ち）→ public（みんなのお守りに出ている）／ withdrawn（とりさげ）
export async function register(workId,material){
  const errors=check(material);
  if(errors.length)throw new Error(errors.join('・'));
  await new Promise(resolve=>setTimeout(resolve,700));
  const row={id:'mock-'+Date.now().toString(36),workId,title:material.title,variant:material.products[0].exemplaryItemVariantId,status:'waiting',at:Date.now()};
  save([row,...registrations().filter(old=>old.workId!==workId)]);
  return row;
}
export function setStatus(id,status){save(registrations().map(row=>row.id===id?{...row,status}:row));}
