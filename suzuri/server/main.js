// お守りをグッズにする受付。Supabase の Edge Function（omamori-goods）で動く。README.md を先に読む。
//   POST {design,variant,device} → {status:'done',url,image,price,title,rehearsal}
//                        ／ {status:'closed'|'mine'|'month'|'full'|'busy'|'heavy'|'invalid'|'error'}
// 鍵（suzuri）は Supabase のひみつの場所にだけ置く。このファイルにも画面にも書かない。
import {titleOf} from '../../omamori/parts.js';
import {buildMaterial,PRICE,ALBUM} from '../goods.js';
import {cleanDesign,cleanVariant,hash} from './design.js';
import {base64,prepare,toPng} from './picture.js';

const HOMES=['https://usapon-jp.github.io'],LOCAL=/^http:\/\/localhost:\d+$/;
export function serve({db,read,resvg,suzuri,salt}){
  return async request=>{
    const origin=request.headers.get('origin')??'',allowed=HOMES.includes(origin)||LOCAL.test(origin);
    const headers={'access-control-allow-origin':allowed?origin:HOMES[0],'access-control-allow-headers':'content-type','access-control-allow-methods':'POST','vary':'origin'};
    const answer=(status,body={})=>Response.json({status,...body},{headers});
    if(request.method==='OPTIONS')return new Response(null,{headers});
    if(request.method!=='POST'||!allowed)return new Response('',{status:403,headers});
    let design,variant,device,key=null,mode=null,made=false;
    try{
      const text=await request.text();
      if(text.length>20000)throw new Error('大きすぎます');
      const body=JSON.parse(text);
      design=cleanDesign(body.design);variant=cleanVariant(body.variant);
      device=typeof body.device==='string'&&/^[\w-]{8,64}$/.test(body.device)?body.device:null;
    }catch(error){console.log('invalid',error.message);return answer('invalid');}
    try{
      const day=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),title=titleOf(design);
      await prepare(design,read); // 重すぎる物は、1人5この数に入れる前に断る
      const visitor=await hash(salt+day+(request.headers.get('cf-connecting-ip')??request.headers.get('x-forwarded-for')??''));
      key=await hash(design); // 色は買う人が お店で えらべるので、色ちがいは おなじ物
      // 受付は1つずつ。同じお守りが もうあれば、それを返す（二重に作らない）
      const ticket=await db('omamori_goods_claim',{p_hash:key,p_title:title,p_variant:variant,p_design:design,p_visitor:visitor,p_device:device&&await hash(salt+day+device)});
      const done=row=>answer('done',{url:row.url,image:row.image_url,price:row.price,title,rehearsal:ticket.mode!=='live'});
      if(ticket.result==='done')return done(ticket);
      if(ticket.result!=='go')return answer(ticket.result);
      mode=ticket.mode;
      const png=await toPng(design,read,await resvg());
      const material=buildMaterial({title,texture:'data:image/png;base64,'+base64(png),variant});
      await db('omamori_goods_finish',{p_hash:key,p_mode:ticket.mode,p_status:'sent'});
      const row=ticket.mode==='live'?await suzuri(material):{url:'https://suzuri.jp/',image_url:null,price:PRICE,material_id:null};
      made=true;
      await db('omamori_goods_finish',{p_hash:key,p_mode:ticket.mode,p_status:'done',p_material:row.material_id,p_url:row.url,p_image:row.image_url,p_price:row.price});
      return done(row);
    }catch(error){
      console.error('goods',error.message);
      // SUZURI が はっきり断った時だけ やりなおせる。返事が来なかった時や、できたあとの記録に失敗した時は、二重に作らないよう sent のまま止めておく
      if(mode&&!made&&!error.unsure)await db('omamori_goods_finish',{p_hash:key,p_mode:mode,p_status:'failed',p_note:error.message.slice(0,200)}).catch(()=>{});
      return answer(error.heavy?'heavy':'error');
    }
  };
}

const unsure=(message,cause)=>Object.assign(new Error(message,{cause}),{unsure:true});
// 「みんなのお守り」のページに足す。足せなくても 商品はできているので、記録だけして先へ進む
export async function addToAlbum(key,product,variant){
  try{
    const response=await fetch('https://suzuri.jp/api/v1/choices/'+ALBUM.id,{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({productId:product,itemVariantId:variant}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('SUZURI '+response.status);
    return true;
  }catch(error){console.error('album',product,error.message);return false;}
}
export const suzuriWith=key=>async material=>{
  if(!key)throw new Error('ひみつ suzuri がない');
  let response;
  try{response=await fetch('https://suzuri.jp/api/v1/materials',{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify(material),signal:AbortSignal.timeout(60000)});}
  catch(error){throw unsure('SUZURI から返事がない',error);}
  if(response.status>=500)throw unsure('SUZURI '+response.status);
  if(!response.ok)throw new Error('SUZURI '+response.status);
  const {material:made,products}=await response.json().catch(error=>{throw unsure('SUZURI の返事が読めない',error);}),product=products?.[0];
  if(!product)throw unsure('商品ができていない material '+made?.id);
  await addToAlbum(key,product.id,product.sampleItemVariant?.id??material.products[0].exemplaryItemVariantId);
  return {material_id:made.id,url:product.sampleUrl??product.url,image_url:product.sampleImageUrl??product.imageUrl,price:product.priceWithTax??null};
};
export const dbWith=(url,key)=>async(name,values)=>{
  const response=await fetch(`${url}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:key,authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify(values)});
  if(!response.ok)throw new Error(`db ${name} ${response.status} ${(await response.text()).slice(0,120)}`);
  return response.status===204?null:response.json();
};
