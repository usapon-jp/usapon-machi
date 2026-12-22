// お守りをグッズにする画面。使うのは作品の design・image・title（おはぎ手帳の 01_共通仕様.md の 4）。
import {getWork} from '../shared/omamori-store.js';
import {ITEM,PRICE,VARIANTS} from './goods.js';
import {madeBefore,makeGoods} from './desk.js';
const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get('work');
let work=null,picture=null,variant=VARIANTS[0],making=false;

// 型紙（737×1162px）の外形と穴
function outline(c){
  const p=[[228,14],[509,14],[722,190],[722,1148],[14,1148],[14,190]];
  c.beginPath();c.moveTo(368,14);
  for(let i=1;i<=6;i++)c.arcTo(...p[i%6],...p[(i+1)%6],36);
  c.closePath();for(const x of [311,424]){c.moveTo(x+22,100);c.arc(x,100,22,0,Math.PI*2,true);}
}
function paint(canvas,image,tint){
  const c=canvas.getContext('2d'),k=canvas.height/1480;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
  c.setTransform(k,0,0,k,(canvas.width-737*k)/2,240*k);
  c.strokeStyle='#c9483c';c.lineWidth=13;c.lineCap='round';
  c.beginPath();c.moveTo(311,100);c.bezierCurveTo(330,20,350,0,368,-20);c.bezierCurveTo(280,-150,330,-215,368,-215);c.bezierCurveTo(406,-215,456,-150,368,-20);c.bezierCurveTo(386,0,406,20,424,100);c.stroke();
  c.save();c.shadowColor='#5a34264d';c.shadowBlur=26;c.shadowOffsetY=12;c.fillStyle=tint;outline(c);c.fill();c.restore();
  c.save();outline(c);c.clip();c.drawImage(image,0,0,737,1162);
  const shine=c.createLinearGradient(0,0,737,1162);shine.addColorStop(.1,'#ffffff00');shine.addColorStop(.2,'#ffffff59');shine.addColorStop(.3,'#ffffff00');c.fillStyle=shine;c.fillRect(0,0,737,1162);c.restore();
  c.strokeStyle='#ffffffd0';c.lineWidth=7;outline(c);c.stroke();
}
const yen=price=>price.toLocaleString('ja-JP')+'円';
const TROUBLE={
  closed:'いまは うけつけを お休みしています。画像の保存は できます。',
  full:'今日の うけつけは いっぱいになりました。また あした きてね。',
  busy:'このお守りは いま じゅんび中です。すこし まってから もういちど おしてね。',
  heavy:'大きなスタンプが多くて、商品に できませんでした。お守り屋さんで すこし へらしてね。',
  error:'うまく いきませんでした。すこし まってから もういちど おしてね。'
};
function render(){
  paint($('view'),picture,variant.tint);
  $('variants').replaceChildren(...VARIANTS.map(v=>{
    const button=document.createElement('button'),dot=document.createElement('i');dot.style.background=v.tint;button.append(dot,v.name);
    button.setAttribute('aria-pressed',v===variant);button.disabled=making;button.onclick=()=>{variant=v;$('status').textContent='';render();};return button;
  }));
  const row=madeBefore(work,variant.id);
  $('price').textContent=row?.price?yen(row.price):'約'+yen(PRICE);
  $('buy').hidden=!!row;$('buy').disabled=making;$('shop').hidden=!row;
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
$('keep').onclick=async()=>{
  const file=new File([work.image],'usapon-omamori-print.png',{type:'image/png'});
  try{
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}
    const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
  }catch(error){if(error.name!=='AbortError')console.error(error);}
};
try{
  work=id&&await getWork(id);if(!work)throw new Error('作品がありません');
  picture=await createImageBitmap(work.image);
  if(picture.width!==ITEM.width||picture.height!==ITEM.height)throw new Error('画像の大きさがちがいます');
  $('title').textContent=work.title;render();
}catch(error){
  console.error(error);
  $('product').hidden=true;$('problem').hidden=false;
  $('problem').textContent='お守りが 見つかりませんでした。お守り屋さんで「できあがり」を おしてから 来てね。';
}
