import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';

export const PRIZE_TEXT={
  berry:'いちごサンタのほうき',gold:'金色のほうき',trail:'星くず',hat:'いちご帽子',
  wins:n=>'しょうぶで '+n+'勝',unlock:'ごほうび',on:'使用中',off:'つかう',normal:'いつものほうき',
  note:'初勝利で いちごのほうき、3勝で 星くず、5勝で 金のほうき。ほんきで勝つと いちご帽子！',
  saveError:'この端末に 記録を 保存できませんでした'
};
const key='usapon-winter-race-test';
let state={wins:0,hat:false,trail:false,style:'',wearHat:false};
try{
  const old=JSON.parse(localStorage.getItem(key));
  if(Number.isSafeInteger(old?.wins)&&old.wins>=0)Object.assign(state,old);
}catch{}
export const prizes=state;
let source;
export const santaModel=()=>source??=new GLTFLoader().loadAsync(new URL('./assets/strawberry-santa.glb',import.meta.url).href)
  .then(r=>r.scene).catch(e=>{source=null;throw e;});

export function berryCap(model){
  const cap=new T.Group();
  for(const n of ['hat','hat_seeds'])cap.add(model.getObjectByName(n).clone());
  cap.rotation.z=-.19;cap.scale.set(.435,.435,.387);cap.position.set(-.042,.31,0);
  return cap;
}
function save(){
  window.dispatchEvent(new Event('flight-prizes'));
  try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}
}
export function useStandard(type){
  if(type==='hat')state.wearHat=false;
  if(type==='broom')state.style='';
  save();
}
export function victory(hard){
  const earned=[];
  state.wins++;
  if(state.wins===1){earned.push('berry');state.style='berry';}
  if(state.wins===3){earned.push('trail');state.trail=true;}
  if(state.wins===5){earned.push('gold');state.style='gold';}
  if(hard&&!state.hat){earned.push('hat');state.hat=state.wearHat=true;}
  return {earned,saved:save()};
}
export function prizeButtons(row){
  if(!state.wins)return;
  const fill=()=>{
    row.replaceChildren();
    for(const [name,available] of [['berry',true],['trail',state.wins>=3],['gold',state.wins>=5],['hat',state.hat]]){
      if(!available)continue;
      const broom=name==='berry'||name==='gold',prop=name==='hat'?'wearHat':name;
      const on=broom?state.style===name:state[prop],btn=document.createElement('button');
      btn.type='button';btn.textContent=(on?'✓ ':'')+PRIZE_TEXT[name];btn.setAttribute('aria-pressed',String(on));
      btn.onclick=()=>{
        if(broom)state.style=on?'':name;else state[prop]=!on;
        const ok=save();fill();if(!ok)row.append(PRIZE_TEXT.saveError);
      };
      row.append(btn);
    }
  };
  fill();
}
// Recolour only private copies. The normal broom and guide share cached GLB materials.
export function decorate(group,style){
  if(group.userData.finish===style)return;
  const model=group.children.find(c=>c.getObjectByName('handle'));
  if(!model)return;
  group.userData.finish=style;
  model.traverse(o=>{
    if(!o.isMesh)return;
    if(!o.userData.original){o.userData.original=o.material;o.material=o.material.clone();}
    const mat=o.material,base=o.userData.original;
    mat.color.copy(base.color);
    if(style==='gold')mat.color.set(/ribbon/.test(base.name)?0xf7f0cf:/bristle/.test(base.name)?0xffcd55:0xf6a629);
    if(style==='berry')mat.color.set(/ribbon/.test(base.name)?0x56a765:/bristle/.test(base.name)?0xf83654:0xffd2a7);
  });
}
export function trailFor(scene){
  const points=new Float32Array(3*30),geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(points,3));
  const stars=new T.Points(geom,new T.PointsMaterial({size:.11,color:0xffdf77,transparent:true,opacity:.94,depthWrite:false}));
  stars.frustumCulled=false;scene.add(stars);stars.visible=false;
  let time=0;
  const draw=(pos,dt,on,rainbow=false)=>{
    if(rainbow)stars.material.color.setHSL((performance.now()/500)%1,1,.68);else stars.material.color.setHex(0xffdf77);
    if(!on){stars.visible=false;return;}
    if(!stars.visible)for(let i=0;i<90;i+=3)pos.toArray(points,i);
    stars.visible=true;time+=dt;
    if(time>.024){
      time=0;points.copyWithin(3,0,87);pos.toArray(points,0);
      points[0]+=(Math.random()-.5)*.5;points[1]+=.32+Math.random()*.38;points[2]+=(Math.random()-.5)*.5;
      for(let i=1;i<90;i+=3)points[i]+=.012;
      geom.attributes.position.needsUpdate=true;
    }
  };
  draw.dispose=()=>{geom.dispose();stars.material.dispose();scene.remove(stars);};
  return draw;
}
