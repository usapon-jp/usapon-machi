// お守りをグッズにする画面。使うのは作品の design・image・title（おはぎ手帳の 01_共通仕様.md の 4）。
import {getWork} from '../shared/omamori-store.js';
import {W,H,TOP,drawCharm} from '../omamori/draw.js';
import {save,viaShare} from '../shared/save-picture.js';
import {ALBUM,ITEM,PRICE,VARIANTS} from './goods.js';
import {madeBefore,makeGoods} from './desk.js';
const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get('work');
let work=null,picture=null,variant=VARIANTS[0],making=false;

function paint(canvas){
  const c=canvas.getContext('2d'),k=canvas.height/(H+TOP+60);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
  c.setTransform(k,0,0,k,(canvas.width-W*k)/2,(TOP+15)*k);
  drawCharm(c,{base:{color:variant.color}},picture);
}
const yen=price=>price.toLocaleString('ja-JP')+'円';
const TROUBLE={
  closed:'いまは うけつけを お休みしています。画像の保存は できます。',
  mine:'商品に できるのは、1日 1こまでです。また あした きてね。画像の保存は できます。',
  month:'今月の うけつけは いっぱいになりました。画像の保存は できます。',
  full:'今日の うけつけは いっぱいになりました。また あした きてね。',
  busy:'このお守りは いま じゅんび中です。すこし まってから もういちど おしてね。',
  heavy:'大きなスタンプが多くて、商品に できませんでした。お守り屋さんで すこし へらしてね。',
  error:'うまく いきませんでした。すこし まってから もういちど おしてね。'
};
function render(){
  paint($('view'));
  $('variants').replaceChildren(...VARIANTS.map(v=>{
    const button=document.createElement('button'),dot=document.createElement('i');dot.style.background=v.tint;button.append(dot,v.name);
    button.setAttribute('aria-pressed',v===variant);button.disabled=making;button.onclick=()=>{variant=v;$('status').textContent='';render();};return button;
  }));
  const row=madeBefore(work);
  $('price').textContent=row?.price?yen(row.price):'約'+yen(PRICE);
  $('buy').hidden=!!row&&!row.rehearsal; // 練習で作った物は、本番でもう一度おせる
  $('buy').disabled=making;$('shop').hidden=!row;
  if(row){$('shop').href=row.url;$('status').textContent=row.rehearsal?'商品が できました！（いまは 練習中なので、SUZURIには まだ出ていません）':'商品が できました！';}
}
$('buy').onclick=()=>$('ask').showModal();
$('no').onclick=()=>$('ask').close();
$('yes').onclick=async()=>{
  $('ask').close();making=true;render();$('status').textContent='商品を つくっています…';
  let trouble=null;
  try{const {status}=await makeGoods(work,variant.id);if(status!=='done')trouble=TROUBLE[status]??TROUBLE.error;}
  catch(error){console.error(error);trouble=TROUBLE.error;}
  making=false;$('status').textContent='';render();
  if(trouble)$('status').textContent=trouble;
};
$('album').href=ALBUM.url;
$('keep-hint').hidden=!viaShare;
$('keep').onclick=async()=>{
  const file=new File([work.image],'usapon-omamori-print.png',{type:'image/png'});
  try{$('status').textContent=await save(file);}
  catch(error){console.error(error);$('status').textContent='画像を 出せませんでした。もういちど ためしてね。';}
};
try{
  work=id&&await getWork(id);if(!work)throw new Error('作品がありません');
  picture=await createImageBitmap(work.image);
  if(picture.width!==ITEM.width||picture.height!==ITEM.height)throw new Error('画像の大きさがちがいます');
  variant=VARIANTS.find(v=>v.color===work.design.base.color)??variant;
  $('title').textContent=work.title;render();
}catch(error){
  console.error(error);
  $('product').hidden=true;$('problem').hidden=false;
  $('problem').textContent='お守りが 見つかりませんでした。お守り屋さんで「できあがり」を おしてから 来てね。';
}
