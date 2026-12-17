import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {REWARD_KEYS} from './reward-keys.js';

export const PRIZE_TEXT={
  berry:'いちごサンタのほうき',gold:'金色のほうき',trail:'星くず',hat:'いちご帽子',
  wins:n=>'しょうぶで '+n+'勝',unlock:'ごほうび',on:'使用中',off:'つかう',normal:'いつものほうき',
  note:'初勝利で いちごのほうき、3勝で 星くず、5勝で 金のほうき。ほんきで勝つと いちご帽子！',
  saveError:'この端末に 記録を 保存できませんでした',
  received:'ごほうびを もらったよ！',next:'つぎへ',close:'とじる',
  cards:{
    berry:['berry-broom','いちごいろの ほうきだよ。村の メニューの「ほうき」で えらべるよ。'],
    gold:['gold-broom','金色の ほうきだよ。村の メニューの「ほうき」で えらべるよ。'],
    trail:['stardust','とぶと うしろに 星くずが キラキラ。村の メニューの「ほうき」で オン・オフできるよ。'],
    hat:['strawberry-hat','村の「おきがえ」で いちご帽子を かぶれるよ。']
  }
};
const key=REWARD_KEYS.race;
const state={wins:0,hat:false,trail:false,style:'',wearHat:false};
function load(){
  try {
    const old=JSON.parse(localStorage.getItem(key));
    return old && !Array.isArray(old) && typeof old==='object' ? old : {};
  } catch { return {}; }
}
function sync(){
  const old=load(),wins=Number.isSafeInteger(old.wins)&&old.wins>=0?old.wins:0;
  const hat=wins>0&&old.hat===true;
  Object.assign(state,{wins,hat,trail:wins>=3&&old.trail!==false,
    style:(old.style==='berry'&&wins>=1)||(old.style==='gold'&&wins>=5)?old.style:'',
    wearHat:hat&&old.wearHat===true});
}
sync();
export const prizes=state;

export function showAwardCards(earned,signal,saved=true){
  if(!earned.length||signal?.aborted)return Promise.resolve();
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='prize-award';dialog.setAttribute('aria-labelledby','flight-award-name');
    const intro=document.createElement('p'),title=document.createElement('h2'),img=document.createElement('img'),
      copy=document.createElement('p'),button=document.createElement('button');
    intro.textContent=saved?PRIZE_TEXT.received:PRIZE_TEXT.saveError;title.id='flight-award-name';
    img.alt='';img.width=512;img.height=512;
    img.onload=()=>{img.hidden=false;};img.onerror=()=>{img.hidden=true;};
    button.type='button';button.className='xg-btn main';
    dialog.append(intro,title,img,copy,button);document.body.append(dialog);
    let at=0;
    function complete(){
      signal?.removeEventListener('abort',complete);
      if(dialog.open)dialog.close();
      dialog.remove();resolve();
    }
    function render(){
      const name=earned[at],[art,description]=PRIZE_TEXT.cards[name];
      title.textContent=PRIZE_TEXT[name];copy.textContent=description;img.hidden=true;
      img.src=new URL('../assets/prizes/'+art+'.webp',import.meta.url).href;
      button.textContent=at+1<earned.length?PRIZE_TEXT.next:PRIZE_TEXT.close;
    }
    function next(){++at<earned.length?render():complete();}
    button.onclick=next;
    dialog.oncancel=e=>{e.preventDefault();next();};
    signal?.addEventListener('abort',complete,{once:true});
    render();dialog.showModal();button.focus();
  });
}
let source;
export const santaModel=()=>source??=new GLTFLoader().loadAsync(new URL('../assets/strawberry-santa.glb',import.meta.url).href)
  .then(r=>r.scene).catch(e=>{source=null;throw e;});

export function berryCap(model){
  const cap=new T.Group();
  for(const n of ['hat','hat_seeds'])cap.add(model.getObjectByName(n).clone());
  cap.rotation.z=-.19;cap.scale.set(.435,.435,.387);cap.position.set(-.042,.31,0);
  return cap;
}
function save(changes){
  let saved=false;
  try{localStorage.setItem(key,JSON.stringify({...load(),...changes}));saved=true;}catch{}
  window.dispatchEvent(new Event('flight-prizes'));
  return saved;
}
export function useStandard(type){
  sync();
  if(type==='hat'){state.wearHat=false;save({wearHat:false});}
  if(type==='broom'){state.style='';save({style:''});}
}
export function victory(hard){
  const earned=[];
  sync();
  state.wins=Math.min(Number.MAX_SAFE_INTEGER,state.wins+1);
  if(state.wins===1){earned.push('berry');state.style='berry';}
  if(state.wins===3){earned.push('trail');state.trail=true;}
  if(state.wins===5){earned.push('gold');state.style='gold';}
  if(hard&&!state.hat){earned.push('hat');state.hat=true;}
  return {earned,saved:save(state)};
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
        // The tab may have been left open while the village or another round
        // updated the save. Preserve ownership and every other preference.
        sync();
        const property=broom?'style':prop;
        state[property]=broom?(state.style===name?'':name):!state[prop];
        const ok=save({[property]:state[property]});
        fill();if(!ok)row.append(PRIZE_TEXT.saveError);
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
