// 村の案内板: お正月の村から クリスマスを振り返る・振り返りから お正月に戻る。
// いつもの クリスマスの村（振り返りではない時）では 何もしない。
import * as T from 'three';
import {easels} from '../layout.js';
import {board,kit} from './shrine.js';

const at={x:4.05,z:-50.2,yaw:-.5};
const NEW_YEAR=document.documentElement.dataset.season==='newyear';
const TRIP=NEW_YEAR?
  {sign:'クリスマスを振り返る',ask:'クリスマスを振り返る？',note:'クリスマスの つづきから あそべるよ。\nお正月の記録も のこります。',go:'振り返る',menu:'クリスマスを振り返る',url:'./?season=christmas&from=board'}:
  {sign:'お正月の村へ',ask:'お正月の村に戻る？',note:'クリスマスの記録は のこります。\nまた いつでも 振り返れるよ。',go:'戻る',menu:'お正月の村に戻る',url:'./?season=newyear&from=board'};

export function createLookBack({scene,player,walkHeight,hud,free,otherAction}){
  if(!NEW_YEAR&&document.documentElement.dataset.lookBack!=='christmas')return null;
  const y=walkHeight(at.x,at.z),group=new T.Group(),posts=kit();
  group.name='Village look-back board';group.position.set(at.x,y,at.z);group.rotation.y=at.yaw;scene.add(group);
  for(const side of [-1,1])posts.post(0x8a5637,side*.72,0,-.05,.045,1.62);
  group.add(posts.build());
  const title=board('村の案内板',.98,.27,{back:'#8a5637',ink:'#fff0cf'}),sign=board(TRIP.sign,1.62,.46,{back:'#fff6e2',ink:'#8c2f3a'});
  title.position.set(0,1.42,.01);sign.position.set(0,.98,.01);group.add(title,sign);
  easels.push({id:'look-back',x:at.x,z:at.z,yaw:at.yaw,w:1.7,d:.3,shown:true});

  const modal=document.createElement('div');
  modal.className='modal';modal.id='mLookBack';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','look-back-title');
  modal.innerHTML='<div class="sheet"><h2 id="look-back-title"></h2><p style="white-space:pre-line"></p><div class="actions"><button class="btn" type="button"></button><button class="btn sub" type="button">やめておく</button></div></div>';
  modal.querySelector('h2').textContent=TRIP.ask;modal.querySelector('p').textContent=TRIP.note;
  document.querySelector('#game').append(modal);
  const [go,stay]=modal.querySelectorAll('button');
  go.textContent=TRIP.go;
  go.addEventListener('click',()=>{go.disabled=true;location.assign(TRIP.url);});
  stay.addEventListener('click',()=>hud.closeModal('mLookBack'));
  modal.addEventListener('click',event=>{if(event.target===modal)hud.closeModal('mLookBack');});
  addEventListener('pageshow',()=>{go.disabled=false;});
  const ask=()=>{hud.resetStick();hud.openModal('mLookBack');};

  // 遠くにいても 行き来できるよう、メニューにも おく
  const menu=document.createElement('div');menu.className='actions';
  menu.innerHTML='<button class="btn sub" id="btnLookBack" type="button"></button>';
  menu.firstChild.textContent=TRIP.menu;
  menu.firstChild.addEventListener('click',()=>{hud.closeModal('mMenu');ask();});
  document.querySelector('.mp[data-mt="bag"]').append(menu);

  const button=document.createElement('button');
  button.type='button';button.id='look-back-action';button.textContent='村の案内板を みる';button.hidden=true;
  document.querySelector('#season-actions').append(button);
  button.addEventListener('click',()=>{if(!button.hidden&&free())ask();});
  addEventListener('keydown',event=>{if(event.code==='KeyE'&&!event.repeat&&!button.hidden&&free())ask();});
  return {
    at,actionVisible:()=>!button.hidden,
    update(){button.hidden=!free()||otherAction()||Math.hypot(player.position.x-at.x,player.position.z-at.z)>1.9;}
  };
}
