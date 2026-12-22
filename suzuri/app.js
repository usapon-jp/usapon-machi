// 販売の見本。使うのは作品の image と title だけ（おはぎ手帳の 01_共通仕様.md の 4）。
import {getWork} from '../shared/omamori-store.js';
import {ITEM,VARIANTS,buildMaterial,register,registrations,setStatus} from './mock-api.js';
const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get('work')??'sample';
let work=null,picture=null,variant=VARIANTS[0];

const load=async key=>key==='sample'?{id:'sample',title:'「福」のお守り（見本）',image:await (await fetch('./sample.png')).blob()}:getWork(key);
const dataUrl=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});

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
const current=()=>registrations().find(row=>row.workId===id&&row.status!=='withdrawn');
const TEXT={waiting:'うさぽんの かくにん待ちです（見本）',public:'みんなのお守りに ならびました（見本）'};
const boxes=[...document.querySelectorAll('#consent input')];
function render(){
  paint($('view'),picture,variant.tint);
  $('variants').replaceChildren(...VARIANTS.map(v=>{
    const button=document.createElement('button'),dot=document.createElement('i');dot.style.background=v.tint;button.append(dot,v.name);
    button.setAttribute('aria-pressed',v===variant);button.onclick=()=>{variant=v;render();};return button;
  }));
  const row=current();
  $('status').textContent=row?TEXT[row.status]:'';$('withdraw').hidden=!row;$('approve').hidden=row?.status!=='waiting';$('consent').hidden=!!row;
  $('publish').hidden=!!row;$('publish').disabled=!boxes.every(box=>box.checked);
  $('payload').textContent='POST /api/v1/materials（送りません）\n'+JSON.stringify(buildMaterial({title:work.title,texture:`data:image/png;base64,…（${Math.round(work.image.size/1024)}KB）`,variant:variant.id,published:false}),null,2);
  shelf();
}
async function shelf(){
  const rows=registrations().filter(row=>row.status==='public'),figures=[];
  for(const row of rows){
    const item=await load(row.workId).catch(()=>null);
    if(!item)continue;
    const figure=document.createElement('figure'),canvas=document.createElement('canvas'),caption=document.createElement('figcaption');
    canvas.width=300;canvas.height=390;paint(canvas,await createImageBitmap(item.image),VARIANTS.find(v=>v.id===row.variant).tint);caption.textContent=row.title;figure.append(canvas,caption);figures.push(figure);
  }
  $('shelf-list').replaceChildren(...figures);
  if(!figures.length)$('shelf-list').textContent='まだ ありません。';
}
boxes.forEach(box=>{box.onchange=render;});
$('publish').onclick=async()=>{
  $('publish').disabled=true;$('status').textContent='じゅんびしています…';
  try{await register(id,buildMaterial({title:work.title,texture:await dataUrl(work.image),variant:variant.id,published:false}));render();}
  catch(error){console.error(error);render();$('status').textContent='うまく いきませんでした。もういちど ためしてね';}
};
$('withdraw').onclick=()=>{setStatus(current().id,'withdrawn');boxes.forEach(box=>{box.checked=false;});render();};
$('approve').onclick=()=>{setStatus(current().id,'public');render();};
$('print').onclick=async()=>{
  const file=new File([work.image],'usapon-omamori-print.png',{type:'image/png'});
  try{
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}
    const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
  }catch(error){if(error.name!=='AbortError')console.error(error);}
};
try{
  work=await load(id);if(!work)throw new Error('作品がありません');
  picture=await createImageBitmap(work.image);
  if(picture.width!==ITEM.width||picture.height!==ITEM.height)throw new Error('画像の大きさがちがいます');
  $('title').textContent=work.title;render();
}catch(error){
  $('product').hidden=$('ways').hidden=$('shelf').hidden=$('dev').hidden=true;$('problem').hidden=false;
  $('problem').textContent='お守りが 見つかりませんでした。お守り屋さんで「できあがり」を おしてから 来てね。';
}
