// お守り屋さんの画面。保存は shared/omamori-store.js を通す。作品の形は おはぎ手帳の 01_共通仕様.md の 4。
import {newId,listWorks,getWork,saveWork,removeWork} from '../shared/omamori-store.js';
import {COLORS,PATTERNS,STAMPS,WORDS,PLATES,DECOS,byId,titleOf} from './parts.js';
import {W,H,TOP,loadPictures,drawCharm,drawImage,drawLayer,sizeOf,imageBlob,giftBlob} from './draw.js';

const $=id=>document.getElementById(id),DRAFT='usapon-omamori-draft-v1',MAX=24;
const blank=()=>({base:{color:'red',pattern:'ume'},layers:[
  {kind:'word',id:'fuku',plate:'kinari',x:W/2,y:422,scale:.85,rot:0},{kind:'stamp',id:'hitsuji-futari',x:W/2,y:848,scale:1.2,rot:0}]});
const copy=value=>JSON.parse(JSON.stringify(value));
let design=blank(),workId=null,selected=-1,past=[],tab='stamp',scale=1,left=0,top=0;

let toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('on'),2200);}
function keep(){try{localStorage.setItem(DRAFT,JSON.stringify({workId,design}));}catch{/* 下書きが残らないだけ */}}
// 変える前に呼ぶ
function remember(){past.push(copy(design));if(past.length>40)past.shift();}
function change(edit){remember();edit();show();}
const show=()=>{draw();renderTools();renderTray();keep();};

/* ---- 見本 ---- */
const view=$('view');
let waiting=false;
function draw(){
  if(waiting)return;
  waiting=true;
  requestAnimationFrame(()=>{
    waiting=false;
    const box=view.getBoundingClientRect(),ratio=Math.min(devicePixelRatio,2);
    if(!box.width)return;
    if(view.width!==Math.round(box.width*ratio)||view.height!==Math.round(box.height*ratio)){view.width=Math.round(box.width*ratio);view.height=Math.round(box.height*ratio);}
    scale=Math.min(box.width/(W+90),box.height/(H+TOP+60));left=(box.width-W*scale)/2;top=(box.height-(H+TOP)*scale)/2+TOP*scale;
    const c=view.getContext('2d');
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,view.width,view.height);
    c.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);drawCharm(c,design);
    const layer=design.layers[selected];
    $('frame').hidden=!layer;$('stage-hint').hidden=design.layers.length>0;$('undo').disabled=!past.length;
    if(layer){
      const [w,h]=sizeOf(layer).map(v=>v*layer.scale*scale);
      $('frame').style.cssText=`width:${w}px;height:${h}px;left:${left+layer.x*scale-w/2}px;top:${top+layer.y*scale-h/2}px;transform:rotate(${layer.rot}rad)`;
    }
  });
}
new ResizeObserver(draw).observe($('stage'));

/* ---- ゆびで動かす ---- */
const toPaper=e=>{const box=view.getBoundingClientRect();return {x:(e.clientX-box.left-left)/scale,y:(e.clientY-box.top-top)/scale};};
const inside=(layer,p,pad)=>{
  const dx=p.x-layer.x,dy=p.y-layer.y,cos=Math.cos(-layer.rot),sin=Math.sin(-layer.rot),[w,h]=sizeOf(layer);
  return Math.abs(dx*cos-dy*sin)<w*layer.scale/2+pad&&Math.abs(dx*sin+dy*cos)<h*layer.scale/2+pad;
};
const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const place=(layer,x,y)=>{layer.x=Math.round(limit(x,30,W-30));layer.y=Math.round(limit(y,30,H-30));};
const setScale=(layer,value)=>{layer.scale=+limit(value,.25,2.6).toFixed(3);};
const points=new Map();
let grip=null;
function startGrip(){
  const layer=design.layers[selected],list=[...points.values()];
  if(!layer||!list.length){grip=null;return;}
  const [a,b]=list,turn=grip?.turn&&list.length===1;
  grip={layer:copy(layer),moved:grip?.moved??false,turn,
    a:{...a},far:b&&Math.hypot(b.x-a.x,b.y-a.y),angle:b&&Math.atan2(b.y-a.y,b.x-a.x),mid:b&&{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
}
function down(e,turn=false){
  if(e.button>0||points.size>1)return;
  if(!turn&&!points.size){
    const p=toPaper(e);
    if(!(design.layers[selected]&&inside(design.layers[selected],p,14)))selected=design.layers.findLastIndex(layer=>inside(layer,p,8));
    renderTools();renderTray();draw();
  }
  (turn?$('turn'):view).setPointerCapture(e.pointerId);
  if(!points.size)grip=turn?{turn:true,moved:false}:null;
  points.set(e.pointerId,toPaper(e));startGrip();e.preventDefault();
}
function drag(e){
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,toPaper(e));
  const layer=design.layers[selected];
  if(!grip||!layer)return;
  const [a,b]=points.values();
  if(!grip.moved){if(!b&&Math.hypot(a.x-grip.a.x,a.y-grip.a.y)*scale<4)return;remember();grip.moved=true;}
  const from=grip.layer;
  if(b){
    if(!grip.far)return;
    setScale(layer,from.scale*Math.hypot(b.x-a.x,b.y-a.y)/grip.far);layer.rot=from.rot+Math.atan2(b.y-a.y,b.x-a.x)-grip.angle;
    place(layer,from.x+(a.x+b.x)/2-grip.mid.x,from.y+(a.y+b.y)/2-grip.mid.y);
  }else if(grip.turn){
    const old={x:grip.a.x-from.x,y:grip.a.y-from.y},now={x:a.x-from.x,y:a.y-from.y};
    setScale(layer,from.scale*Math.hypot(now.x,now.y)/Math.hypot(old.x,old.y));layer.rot=from.rot+Math.atan2(now.y,now.x)-Math.atan2(old.y,old.x);
    if(Math.abs(Math.atan2(Math.sin(layer.rot),Math.cos(layer.rot)))<.06)layer.rot=0;
  }else{
    place(layer,from.x+a.x-grip.a.x,from.y+a.y-grip.a.y);
    if(Math.abs(layer.x-W/2)<12)layer.x=W/2;
  }
  draw();
}
function up(e){if(!points.delete(e.pointerId))return;if(points.size)startGrip();else{if(grip?.moved)keep();grip=null;}}
view.addEventListener('pointerdown',e=>down(e));$('turn').addEventListener('pointerdown',e=>down(e,true));
for(const el of [view,$('turn')]){el.addEventListener('pointermove',drag);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);}

/* ---- 道具 ---- */
const TOOLS={
  small:layer=>setScale(layer,layer.scale/1.12),big:layer=>setScale(layer,layer.scale*1.12),
  left:layer=>{layer.rot-=Math.PI/24;},right:layer=>{layer.rot+=Math.PI/24;},
  front:layer=>{design.layers.splice(selected,1);design.layers.push(layer);selected=design.layers.length-1;},
  remove:()=>{design.layers.splice(selected,1);selected=-1;}
};
$('tools').addEventListener('click',e=>{
  const tool=TOOLS[e.target.dataset.tool],layer=design.layers[selected];
  if(tool&&layer)change(()=>tool(layer));
});
// 列は いつも出しておく（出し入れすると お守りの場所がずれて、動かしている指と合わなくなる）
function renderTools(){for(const el of $('tools').children)el.disabled=!design.layers[selected];}
function undo(){if(!past.length)return;design=past.pop();selected=-1;show();}
$('undo').onclick=undo;
addEventListener('keydown',e=>{
  const layer=design.layers[selected];
  if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo();return;}
  if(!layer||document.querySelector('dialog[open]')||e.target!==document.body)return;
  const step={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];
  if(step){e.preventDefault();change(()=>place(layer,layer.x+step[0],layer.y+step[1]));}
  if(e.key==='Backspace'||e.key==='Delete')change(()=>TOOLS.remove());
});

/* ---- 材料 ---- */
const TABS=[['stamp','スタンプ'],['word','ことば'],['deco','かざり'],['pattern','もよう'],['color','いろ']];
const button=(className,label,onclick,pressed)=>{
  const el=document.createElement('button');el.className=className;el.append(...[label].flat());el.onclick=onclick;
  if(pressed!==undefined)el.setAttribute('aria-pressed',pressed);
  return el;
};
const swatch=paint=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=92;paint(canvas.getContext('2d'));return canvas;};
function row(title,buttons,extra=''){
  const box=document.createElement('div');box.className='row '+extra;box.append(...buttons);
  if(title){const h=document.createElement('h3');h.textContent=title;$('tray').append(h);}
  $('tray').append(box);
}
function add(layer){
  if(design.layers.length>=MAX){toast('のせられるのは '+MAX+'こまで');return;}
  change(()=>{design.layers.push({scale:1,rot:0,x:W/2,y:620,...layer});selected=design.layers.length-1;});
}
// おなじ場所に重ならないよう、少しずつずらす
const scatter=()=>({x:W/2+[0,-150,150,-90,90][design.layers.length%5],y:640+[0,190,-160,250,90][design.layers.length%5]});
const TRAY={
  stamp(){
    row('',STAMPS.map(stamp=>{
      const image=new Image();image.src=`./stamps/${stamp.id}.webp`;image.alt='';
      return button('pick',[image,stamp.name],()=>add({kind:'stamp',id:stamp.id,scale:.62,...scatter()}));
    }));
  },
  word(){
    const at=design.layers[selected]?.kind==='word'?selected:design.layers.findLastIndex(layer=>layer.kind==='word'),now=design.layers[at];
    row('ことば（1つ のせられます）',WORDS.map(word=>button('pick word',word.text,()=>{
      if(now)change(()=>{now.id=word.id;selected=at;});else add({kind:'word',id:word.id,plate:'kinari',y:430,scale:.8});
    },now?.id===word.id)),'words');
    if(now)row('札',PLATES.map(plate=>button('pick word',plate.name,()=>change(()=>{now.plate=plate.id;}),(now.plate??'kinari')===plate.id)),'words');
  },
  deco(){
    row('',DECOS.map(deco=>button('pick',[swatch(c=>{c.fillStyle='#ead6b3';c.fillRect(0,0,92,92);c.scale(.4,.4);drawLayer(c,{kind:'deco',id:deco.id,x:115,y:115,scale:1,rot:0});}),deco.name],()=>add({kind:'deco',id:deco.id,scale:.7,...scatter()}))));
  },
  pattern(){
    const base=design.base,{tint}=byId(COLORS,base.color);
    row('しろい もよう（すきまは 板の色が すけます）',PATTERNS.map(pattern=>button('pick',[swatch(c=>{
      c.fillStyle=base.color==='clear'?'#e3d3b8':tint;c.fillRect(0,0,92,92);
      const k=pattern.id==='waku'?92/H:.24;c.scale(k,k);c.translate(pattern.id==='waku'?(H-W)/2:-170,pattern.id==='waku'?0:-240);drawImage(c,{base:{pattern:pattern.id},layers:[]},false);
    }),pattern.name],()=>change(()=>{base.pattern=pattern.id;}),base.pattern===pattern.id)));
  },
  color(){
    const base=design.base;
    row('板と ひもの色（SUZURIで 買う時にも えらべます）',COLORS.map(({id,name,tint,cord})=>button('pick',[swatch(c=>{
      c.lineWidth=9;c.strokeStyle=id==='clear'?'#cfc8bc':cord;c.beginPath();c.arc(46,22,15,0,Math.PI*2);c.stroke();
      c.fillStyle=tint;c.strokeStyle='#8a7a7466';c.lineWidth=2;c.beginPath();c.roundRect(20,28,52,60,9);c.fill();c.stroke();
    }),name],()=>change(()=>{base.color=id;}),byId(COLORS,base.color).id===id)));
  }
};
function renderTabs(){
  $('tabs').replaceChildren(...TABS.map(([id,name])=>{
    const el=button('',name,()=>{tab=id;renderTabs();renderTray();$('tray').scrollTop=0;});
    el.setAttribute('role','tab');el.setAttribute('aria-selected',tab===id);return el;
  }));
}
function renderTray(){const y=$('tray').scrollTop;$('tray').replaceChildren();TRAY[tab]();$('tray').scrollTop=y;}

/* ---- できあがり・しまう ---- */
const goodsUrl=id=>`../suzuri/?work=${encodeURIComponent(id)}`;
function thumb(canvas,paint){const c=canvas.getContext('2d'),k=canvas.height/(H+TOP+70);c.clearRect(0,0,canvas.width,canvas.height);c.save();c.translate((canvas.width-W*k)/2,(TOP+20)*k);c.scale(k,k);paint(c);c.restore();}
$('done').onclick=async()=>{
  if(!design.layers.length){toast('なにか ひとつ のせてね');return;}
  $('done').disabled=true;
  try{
    const old=workId&&await getWork(workId);
    const row=await saveWork({...(old&&{createdAt:old.createdAt}),id:workId??newId(),title:titleOf(design),design:copy(design),image:await imageBlob(design)});
    workId=row.id;keep();count();
    thumb($('finish-view'),c=>drawCharm(c,design));$('finish-title').textContent=row.title;$('goods').href=goodsUrl(row.id);$('finish').showModal();
  }catch(error){console.error(error);toast('しまえませんでした。もういちど ためしてね');}
  $('done').disabled=false;
};
async function take(from){
  try{
    const file=new File([await giftBlob(from)],'usapon-omamori.png',{type:'image/png'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}
    const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
    toast('画像を ほぞんしました');
  }catch(error){if(error.name!=='AbortError'){console.error(error);toast('画像を 出せませんでした');}}
}
$('take').onclick=()=>take(design);
$('again').onclick=()=>$('finish').close();
function start(next,id=null){design=next;workId=id;selected=-1;past=[];show();}
$('fresh').onclick=()=>{$('finish').close();start(blank());};
async function count(){try{$('work-count').textContent=(await listWorks()).length||'';}catch{/* 数が出ないだけ */}}
async function renderWorks(){
  const works=await listWorks(),list=$('work-list');
  list.replaceChildren(...works.map(work=>{
    const card=document.createElement('div'),canvas=document.createElement('canvas'),side=document.createElement('div'),title=document.createElement('b'),actions=document.createElement('div');
    card.className='work';canvas.width=168;canvas.height=252;title.textContent=work.title;
    createImageBitmap(work.image).then(picture=>thumb(canvas,c=>drawCharm(c,work.design,picture)));
    const goods=document.createElement('a');goods.className='button';goods.href=goodsUrl(work.id);goods.textContent='グッズにする';
    let sure=false;
    const drop=button('','けす',async()=>{
      if(!sure){sure=true;drop.textContent='ほんとうに けす';return;}
      await removeWork(work.id);if(workId===work.id){workId=null;keep();}count();renderWorks();
    });
    if(work.design)actions.append(button('','なおす',()=>{$('works').close();start(copy(work.design),work.id);}),button('','画像でもらう',()=>take(work.design)));
    actions.append(goods,drop);side.append(title,actions);card.append(canvas,side);return card;
  }));
  if(!works.length){const p=document.createElement('p');p.className='note';p.textContent='まだ ありません。「できあがり」を おすと ここに しまわれます。';list.append(p);}
}
$('open-works').onclick=async()=>{try{await renderWorks();$('works').showModal();}catch(error){console.error(error);toast('ひらけませんでした');}};
$('close-works').onclick=()=>$('works').close();

/* ---- はじまり ---- */
try{const draft=JSON.parse(localStorage.getItem(DRAFT));if(draft?.design?.layers&&draft.design.base){
  ({workId,design}=draft);
  // もう ない スタンプは はずす
  design.layers=design.layers.filter(layer=>layer.kind!=='stamp'||STAMPS.some(stamp=>stamp.id===layer.id));
}}catch{/* 新しく始める */}
await loadPictures().catch(error=>{console.error(error);toast('絵の一部を 読みこめませんでした');});
renderTabs();show();count();
