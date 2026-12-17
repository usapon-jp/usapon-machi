// クリスマスのごほうび。ゲームの採点・勝利判定と村の見た目の設定は別。
// ゲーム本体や体験版のセーブには触れず、設定の変更時だけ最新の記録に差分を重ねる。
import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';

const RACE='usapon-xmas2026-race';
export const CARDS='usapon-xmas2026-popcards';
export const saveWarning='この端末に 記録を 保存できなかったよ';
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function read(key){
  try{
    const raw=localStorage.getItem(key);
    if(raw===null)return {};
    const value=JSON.parse(raw);
    if(object(value))return value;
  }catch{}
  return null; // 不正なデータや読み取り不可のときに上書きしない
}
function owned(data){
  const wins=Number.isSafeInteger(data?.wins)&&data.wins>0?data.wins:0;
  const hat=wins>0&&data.hat===true;
  return {wins,hat,wearHat:hat&&data.wearHat===true,trail:wins>=3&&data.trail!==false,
    style:(wins>=1&&data.style==='berry')||(wins>=5&&data.style==='gold')?data.style:''};
}
export const prizes=owned(read(RACE));
function apply(data){
  const next=owned(data);
  if(Object.keys(next).every(k=>prizes[k]===next[k]))return;
  Object.assign(prizes,next);
  dispatchEvent(new Event('village-prize-change'));
}
addEventListener('pageshow',e=>{if(e.persisted)apply(read(RACE));});
addEventListener('storage',e=>{if(!e.key||e.key===RACE)apply(read(RACE));});
function write(data){
  try{localStorage.setItem(RACE,JSON.stringify(data));}catch{return false;}
  apply(data);return true;
}
export function choosePrize(key,value){
  const data=read(RACE),p=owned(data);
  if(!p.wins)return false;
  if(key==='style'){
    if(value!==''&&value!=='berry'&&!(value==='gold'&&p.wins>=5))return false;
  }else if(key==='trail'||key==='wearHat'){
    if(typeof value!=='boolean'||(key==='trail'?p.wins<3:!p.hat))return false;
  }else return false;
  return write({...data,[key]:value});
}

// サンタのモデルから帽子だけ。ケープの保存先・お店の所持品には足さない。
export async function strawberryHat(){
  const {scene}=await new GLTFLoader().loadAsync(new URL('./assets/strawberry-santa.glb',import.meta.url).href);
  const hat=new T.Group();
  for(const name of ['hat','hat_seeds'])hat.add(scene.getObjectByName(name).clone());
  hat.rotation.z=-.19;hat.scale.set(.435,.435,.387);hat.position.set(-.042,.31,0);
  return hat;
}

// 白いほうきの GLB は案内役と共有。プレイヤーの材質だけを複製し、元に戻せるようにする。
const paints=new WeakMap();
export function decorate(group,style){
  const model=group.children[0];
  if(!model)return;
  let paint=paints.get(model);
  if(!paint){
    if(!style||!model.getObjectByName('handle'))return; // GLB の到着待ち
    paint={style:'',parts:[]};
    model.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const base=mesh.material;
      paint.parts.push({mesh,base,tinted:base.clone()});
    });
    paints.set(model,paint);
  }
  if(paint.style===style)return;
  paint.style=style;
  for(const {mesh,base,tinted} of paint.parts){
    mesh.material=style?tinted:base;
    if(style==='gold')tinted.color.set(/ribbon/.test(base.name)?0xf7f0cf:/bristle/.test(base.name)?0xffcd55:0xf6a629);
    if(style==='berry')tinted.color.set(/ribbon/.test(base.name)?0x56a765:/bristle/.test(base.name)?0xf83654:0xffd2a7);
  }
}

// 飛行中だけの小さな光。移動・当たり判定・乱数列には触れない。
export function trailFor(scene){
  const points=new Float32Array(30*3),geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(points,3));
  const star=document.createElement('canvas');star.width=star.height=32;
  const g=star.getContext('2d');g.fillStyle='#fff';g.beginPath();g.moveTo(16,0);
  for(const [x,y] of [[32,16],[16,32],[0,16],[16,0]])g.quadraticCurveTo(16,16,x,y);
  g.fill();
  const stars=new T.Points(geometry,new T.PointsMaterial({map:new T.CanvasTexture(star),size:.19,
    color:0xffdf77,transparent:true,opacity:.94,depthWrite:false}));
  stars.name='Broom stardust';stars.frustumCulled=false;stars.visible=false;scene.add(stars);
  let time=0,step=0;
  return (pos,dt,on)=>{
    if(!on){stars.visible=false;return;}
    if(!stars.visible){
      for(let i=0;i<points.length;i+=3)pos.toArray(points,i);
      stars.visible=true;time=.025;
    }
    time+=dt;
    if(time<.024)return;
    time=0;step++;points.copyWithin(3,0,points.length-3);pos.toArray(points,0);
    points[0]+=.24*Math.cos(step*2.4);points[1]+=.51+.18*Math.sin(step*1.8);points[2]+=.24*Math.sin(step*2.4);
    for(let i=1;i<points.length;i+=3)points[i]+=.012;
    geometry.attributes.position.needsUpdate=true;
  };
}

// ファイル名は固定。セーブに入っている文字列を URL / HTML として使わない。
const cards=[
  ['letter','緑のドアのお家','green-door'],['gift','くまさんのいるお家','bear-house'],
  ['books','本屋さん','bookshop'],['lanterns','ランタン屋さん','lantern-shop'],
  ['rabbit-pair-left','青緑の玄関のお家','pair-left'],['rabbit-pair-right','紫の玄関のお家','pair-right'],
  ['rabbit-pair-both','ふたりのお家','pair-both'],['firewood','軒下に薪のお家','firewood-house'],
  ['bell','真鍮の鐘のお家','bell-house'],['sparrow','すずめのいるお家','sorakun']
].map(([id,name,file],i,all)=>({id,name,no:i+1,of:all.length,albumId:'christmas:popcard:'+id,
  front:new URL('./xmas-test/assets/popcards/'+file+'.webp',import.meta.url).href}));
export const albumCard=key=>cards.find(c=>c.albumId===key);
export function earnedCards(){
  const got=read(CARDS);
  return cards.filter(c=>Number.isSafeInteger(got?.[c.id])&&got[c.id]>0&&got[c.id]<=8640000000000000)
    .map(c=>({...c,ts:got[c.id]}));
}
export function markImported(card){
  const data=read(RACE);
  if(!data)return;
  const imported=object(data.albumImported)?data.albumImported:{};
  write({...data,albumImported:{...imported,[card.id]:card.ts}});
}
