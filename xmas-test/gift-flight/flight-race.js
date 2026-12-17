// Christmas Present release adapter; village, friends trial, flight physics, and shared assets remain unchanged.
import {moveStick} from '../hud.js?v=10';
import {giftIcon,santaIcon,magnetIcon} from '../flight-art.js?v=13';
import {houses,groundHeight} from '../layout.js';
import * as T from 'three';
import {santaModel,decorate,prizes,prizeButtons,PRIZE_TEXT} from '../flight-prizes.js?v=10';

export const raceText={
  resetView:'視点をもどす',
  title:'ほうきで お城へ！',solo:'いっしょに あつめる',versus:'サンタと しょうぶ',
  levels:['やさしい','ふつう','ほんき'],start:'しゅっぱつ！',quit:'プレゼントへ',
  rules:'赤い箱は 1点、金の箱は 5点、輪は 2点。お城に 先につくと 勝ち！',
  card:'勝っても 負けても 30点で カードを 1まい',
  help:'あそびかた',rewardGuide:'ごほうび',ownedRewards:'もっているごほうび',pickMode:'どれであそぶ？',back:'もどる',forward:'つぎへ',done:'わかった！',
  lessons:[
  [
    "dash",
    "magic14",
    "金色のお星さま",
    "お星さまでダッシュ",
    "星を取って、右の矢印でダッシュ！",
    "星を取って、スペースキーでダッシュ！"
  ],
  [
    "magnet",
    "magic14",
    "赤い磁石",
    "プレゼントをすいよせ！",
    "磁石を取って、🧲ボタンを押そう。",
    "磁石を取って、Mキーを押そう。"
  ],
  [
    "collect",
    "view14",
    "雪の町の空にうかぶプレゼント",
    "プレゼントを集めよう",
    "赤い箱は1点、金の箱は5点！"
  ],
  [
    "card",
    "card-guide",
    "とびだすクリスマスカード",
    "30点でカードを1枚",
    "しょうぶに負けても、30点でカードがもらえるよ。"
  ],
  [
    "wins",
    "wins-guide",
    "いちごのほうき、星くず、金のほうき",
    "しょうぶの勝ち数でごほうび",
    "1勝：いちごのほうき\n3勝：星くず　5勝：金のほうき"
  ],
  [
    "hat",
    "hat-guide",
    "赤いいちご帽子",
    "ごほうびはいちご帽子！",
    "いちごサンタとの「ほんき」勝負に勝つともらえるよ。"
  ]
],
  ready:'星が 3つ！ 虹のダッシュ！',star:'星を ためたよ！',chain:(n,c)=>'+'+n+'　'+c+' コンボ',
  score:n=>n+' / 30',time:n=>n+' 秒',magnet:n=>'すいよせ　'+n+'秒',
  dash:'ダッシュ',pull:'すいよせ',fever:'フィーバー！',stick:'とぶ方向',photo:'記念写真',next:'結果を みる',
  goal:'お城に とうちゃく！',vs:n=>String(n),win:'ピヨちゃんの 勝ち！',lose:'いちごサンタの 勝ち！',tie:'ひきわけ！',
  cheer:['ピヨちゃん、すごーい！','もういっかい しょうぶする？','なかよく ゴール！'],
  matching:'「ほんき」で勝ったごほうびだよ！',lead:'ピヨちゃんが 先に ゴール',behind:'サンタが 先に ゴール',even:'',
  tally:(p,s)=>'ピヨ '+p+' 点　いちごサンタ '+s+' 点',
  boost:n=>['','ダッシュ！','キラキラダッシュ！','虹のダッシュ！'][n],guide:'つぎの輪へ',wait:'いちごサンタを 待っているよ',
  gallery:'とびだす カード',preview:'この写真を 保存する？',download:'ダウンロード',retake:'撮り直す',skip:'保存せずに 戻る',
  failed:'写真を作れなかったよ。もう一度 撮ってね。',picture:'お城の前で ピヨちゃんと いちごサンタ',
  prize:'ごほうび',close:'とじる',loadError:'いちごサンタを 読み込めません。もう一度 開いてね。'
};

export function controls(ui,start,quit,signal,{rewards=false,openGallery}={}){
  const t={...raceText,lessons:raceText.lessons.filter(([id])=>rewards||!['card','wins','hat'].includes(id))},q=s=>ui.querySelector(s);
  ui.innerHTML=`<div class="flight-top"><b>${giftIcon}<output></output></b><i hidden>${santaIcon}<output></output></i><span></span><button>${t.quit}</button></div>
    <progress max="1" value="0"></progress><strong hidden></strong><div class="flight-guide" hidden>➤</div>
    <section><div class="flight-menu">
    <p class="flight-kicker">${t.title}</p><h2>${t.pickMode}</h2>
    <div class="mode"><button>${giftIcon}<span>${t.solo}</span></button><button>${santaIcon}<span>${t.versus}</span></button></div>
    <div class="levels" hidden>${t.levels.map(s=>'<button>'+s+'</button>').join('')}</div>
    <p class="summary"></p>
    <button class="xg-btn main" disabled>${t.start}</button>
    <div class="flight-links">
      <button class="flight-help"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>${t.help}</button>
      <button class="flight-rewards" ${rewards?'':'hidden'}>${giftIcon}${t.rewardGuide}</button>
      <button class="flight-gallery" ${rewards?'':'hidden'}>${t.gallery}</button>
    </div>
    <details class="flight-owned" ${prizes.wins?'':'hidden'}><summary>${t.ownedRewards}　·　${PRIZE_TEXT.wins(prizes.wins)}</summary><div class="prize-row"></div></details></div>
    <div class="flight-lessons" hidden>
      <div class="lesson-top"><span class="lesson-count"></span><button class="lesson-close" aria-label="${t.close}">×</button></div>
      <div class="lesson-swipe" aria-live="polite"><h2></h2>
        <div class="lesson-art"><div class="lesson-picture"><img alt="" draggable="false"></div></div>
        <p class="lesson-copy"></p>
      </div>
      <div class="lesson-nav"><button class="lesson-prev">${t.back}</button><button class="lesson-next xg-btn">${t.forward}</button></div>
    </div></section>
    <div class="piloting" hidden><button class="flight-reset" hidden><svg class="mk-ic" aria-hidden="true"><use href="#mk-camera"/></svg>${t.resetView}</button><div class="steer" aria-label="${t.stick}"><i class="chev u"></i><i class="chev d"></i><i class="chev l"></i><i class="chev r"></i><div class="stick-knob"></div></div>
    <button class="tb magic pull" aria-label="${t.pull}">${magnetIcon}<small></small></button>
    <button class="tb magic dash" aria-label="${t.dash}"><svg class="mk-ic" aria-hidden="true"><use href="#mk-dash"/></svg><small></small></button></div>
    <footer></footer><div class="finish" hidden><h2></h2><p></p><div class="photo-count">${giftIcon}<output></output></div><b></b><div class="flight-finish-actions"><button class="xg-btn photo">${t.photo}</button><button class="xg-btn main">${t.next}</button><button class="xg-btn flight-gallery" ${rewards?'':'hidden'}>${t.gallery}</button></div></div>`;
  prizeButtons(q('.prize-row'));
  q('.finish').insertAdjacentHTML('afterbegin','<canvas class="fireworks" aria-hidden="true"></canvas>');
  let mode=-1,level=1,active=false,stickId=null;
  const ctl={sx:0,sy:0,stars:1,magnets:1,dash:0,magnet:0,power:0,keys:new Set()};
  const book=q('.flight-lessons'),menu=q('.flight-menu'),open=q('.flight-help');
  let page=0,firstPage=0,swipe=null,returnTo=open;
  const surface=q('.lesson-swipe'),isTouch=matchMedia('(pointer: coarse)');
  function lesson(i){
    if(i<firstPage||i>=t.lessons.length)return;
    const [id,image,alt,title,touch,desktop]=t.lessons[i];
    page=i;book.dataset.lesson=id;
    const art=q('.flight-lessons img');art.alt=alt;art.src='./assets/flight/'+image+'.webp';
    q('.flight-lessons h2').textContent=title;
    q('.lesson-count').textContent=(i-firstPage+1)+' / '+(t.lessons.length-firstPage);
    q('.lesson-copy').textContent=isTouch.matches?touch:(desktop||touch);
    q('.lesson-prev').disabled=i===firstPage;
    q('.lesson-next').textContent=i===t.lessons.length-1?t.done:t.forward;
    q('section').scrollTop=0;
  }
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    swipe={pointer:e.pointerId,x:e.clientX,y:e.clientY};
    surface.setPointerCapture?.(e.pointerId);
  });
  surface.addEventListener('pointerup',e=>{
    if(swipe?.pointer!==e.pointerId)return;
    const x=e.clientX-swipe.x,y=e.clientY-swipe.y;
    swipe=null;
    if(Math.abs(x)>=45&&Math.abs(x)>Math.abs(y)*1.4)lesson(page+(x<0?1:-1));
  });
  for(const action of ['pointercancel','lostpointercapture'])surface.addEventListener(action,()=>{swipe=null;});
  book.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();e.stopPropagation();
    lesson(page+(e.key==='ArrowRight'?1:-1));
  });
  function closeBook(){
    swipe=null;book.hidden=true;menu.hidden=false;returnTo.focus();
  }
  function openBook(from,first){
    returnTo=from;firstPage=first;
    menu.hidden=true;book.hidden=false;lesson(first);q('.lesson-next').focus();
  }
  open.onclick=()=>openBook(open,0);
  const reward=q('.flight-rewards');
  reward.onclick=()=>openBook(reward,t.lessons.findIndex(([id])=>id==='card'));
  for(const button of ui.querySelectorAll('.flight-gallery'))button.onclick=()=>{
    if(!openGallery)return;
    ui.classList.add('gallery-active');openGallery(button,()=>ui.classList.remove('gallery-active'));
  };
  q('.lesson-close').onclick=closeBook;
  q('.lesson-next').onclick=()=>page===t.lessons.length-1?closeBook():lesson(page+1);
  q('.lesson-prev').onclick=()=>lesson(page-1);
  const choose=m=>{
    mode=m;
    q('.levels').hidden=m<0;
    ui.querySelectorAll('.mode button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(m>=0))));
    ui.querySelectorAll('.levels button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===level)));
    q('.summary').textContent=m<0?'':t.rules;
  };
  const buttons=ui.querySelectorAll('.mode button');
  buttons[0].onclick=()=>choose(-1);buttons[1].onclick=()=>choose(level);
  ui.querySelectorAll('.levels button').forEach((b,i)=>b.onclick=()=>choose(level=i));
  choose(-1);
  q('.flight-top button').onclick=quit;
  q('section .main').onclick=()=>{
    active=true;q('section').hidden=true;q('.piloting').hidden=false;q('.flight-top i').hidden=mode<0;start(mode);
  };
  const use=type=>{
    if(!active)return;
    if(type==='dash'&&ctl.stars&&!ctl.dash){
      ctl.power=ctl.stars;ctl.stars=0;ctl.dash=3;
    }else if(type==='pull'&&ctl.magnets&&!ctl.magnet){ctl.magnets--;ctl.magnet=5;}
    else return;
    window.WinterAudio?.sfx?.('broom');
  };
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal,capture:true});
  // Only fingers starting on the right-hand scenery belong to the camera.
  // Pointer capture keeps the stick and action buttons independent.
  const fingers=new Map(),reset=q('.flight-reset');
  const view=ctl.view={yaw:0,pitch:0,distance:0,min:-.3,max:1.12};
  const span=()=>{
    const [a,b]=fingers.values();
    return b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  const rightSide=e=>active&&e.clientX>=innerWidth/2&&!e.target.closest('button,.steer,.flight-top');
  const adjustDistance=delta=>{
    view.distance=T.MathUtils.clamp(view.distance+delta,-2.3,4);
    reset.hidden=false;
  };
  listen(ui,'pointerdown',e=>{
    if(!rightSide(e)||e.button!==0||fingers.size>=2)return;
    ui.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  listen(ui,'pointermove',e=>{
    const p=fingers.get(e.pointerId);
    if(!p||!active)return;
    if(e.pointerType==='mouse'&&!e.buttons){fingers.delete(e.pointerId);return;}
    const before=span(),dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(fingers.size===2){adjustDistance((before-span())*.03);return;}
    if(!dx&&!dy)return;
    view.yaw+=dx*.0068;
    view.pitch=T.MathUtils.clamp(view.pitch+dy*.0052,view.min,view.max);
    reset.hidden=false;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    listen(ui,type,e=>fingers.delete(e.pointerId));
  listen(window,'blur',()=>fingers.clear());
  listen(document,'visibilitychange',()=>fingers.clear());
  listen(ui,'wheel',e=>{
    if(!rightSide(e))return;
    e.preventDefault();adjustDistance(e.deltaY*.008);
  });
  reset.onclick=()=>{
    fingers.clear();
    view.yaw=view.pitch=view.distance=0;
    reset.hidden=true;
  };
  for(const type of ['dash','pull']){
    const b=q('.'+type);
    listen(b,'pointerdown',e=>{e.preventDefault();use(type);});
    b.onclick=e=>{if(!e.detail)use(type);};
  }
  const pad=q('.steer'),knob=q('.steer div');
  function steer(e){
    if(stickId!==e.pointerId)return;
    const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    const axes={};
    moveStick(pad,knob,axes,dx,dy,0,0,r.width/2);
    ctl.sx=axes.x;ctl.sy=axes.y;
  }
  function clear(){stickId=null;ctl.sx=ctl.sy=0;knob.style.transform='';pad.classList.remove('act','fast');}
  listen(pad,'pointerdown',e=>{if(stickId!==null)return;stickId=e.pointerId;pad.setPointerCapture(stickId);steer(e);});
  listen(pad,'pointermove',steer);
  for(const n of ['pointercancel','pointerup','lostpointercapture'])listen(pad,n,e=>{if(e.pointerId===stickId)clear();});
  listen(window,'keydown',e=>{
    if(ui.classList.contains('gallery-active')){
      if(e.key==='Escape'&&!document.querySelector('.xc-view')){
        e.preventDefault();e.stopImmediatePropagation();
        document.querySelector('.xg-gallery .gallery-close')?.click();
      }
      return;
    }
    if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyC'].includes(e.code)){e.stopImmediatePropagation();return;}
    if(!book.hidden){
      if(e.key==='Escape'){e.stopImmediatePropagation();closeBook();}
      return;
    }
    if(e.key==='Escape'&&!q('.finish').hidden)return;
    if(e.key==='Enter'&&!active&&q('.finish').hidden&&!e.target.closest?.('button,summary')){q('section .main').click();return;}
    if(e.key==='Escape'){quit();return;}
    if(!active||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyM'].includes(e.code))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    ctl.keys.add(e.code);
    if(e.code==='Space')use('dash');if(e.code==='KeyM')use('pull');
  });
  listen(window,'keyup',e=>ctl.keys.delete(e.code));
  listen(window,'blur',()=>{clear();ctl.keys.clear();});
  ctl.stop=()=>{active=false;fingers.clear();clear();q('.piloting').hidden=true;};
  ctl.draw=()=>{
    for(const [type,n,time] of [['dash',ctl.stars,ctl.dash],['pull',ctl.magnets,ctl.magnet]]){
      const b=q('.'+type);b.disabled=!!time||!n;
      const label=time?Math.ceil(time)+'s':'×'+n;
      if(b.lastChild.textContent!==label)b.lastChild.textContent=label;
    }
  };
  return ctl;
}

// A separate flight along the same track. Pickups are per rider, so neither can empty the course.
export function racer(frame,items,offsets,world){
  const actor=new T.Group(),mount=window.VillageSeasons.whiteBroom(T);
  mount.scale.setScalar(.79);mount.rotation.x=-.34;actor.add(mount);world.add(actor);
  const loaded=santaModel().then(model=>{
    const santa=model.clone();santa.scale.setScalar(.48);santa.position.y=.035;santa.rotation.y=-.48;
    actor.add(santa);
  });
  const ai={actor,loaded,u:0,score:0,at:0,x:1.75,y:0};
  let boost=0,hold=0,chain=0,fever=0;
  function place(){
    const {p,dir,right}=frame(ai.u);
    actor.position.copy(p).addScaledVector(right,ai.x);actor.position.y+=ai.y-.48;
    actor.rotation.y=Math.atan2(dir.x,dir.z);
    decorate(mount,'berry');
  }
  ai.step=(dt,level,u,elapsed)=>{
    if(level<0){ai.u=Math.min(1,u+.012);ai.x=1.95;ai.y=.68+Math.sin(elapsed*2)*.22;place();return;}
    if(ai.at)return;
    const i=T.MathUtils.clamp(Math.floor(ai.u*16-.44),0,offsets.length-1),[dx,dy]=offsets[i];
    const miss=(i*7+3)%15<[6,6,2][level];
    const targetX=miss?(dx>0?-2.5:2.5):dx+.38,targetY=miss?(level===0?2.45:-dy):dy;
    ai.x+=(targetX-ai.x)*(1-Math.exp(-dt*2.3));ai.y+=(targetY-ai.y)*(1-Math.exp(-dt*2.3));
    const prev=ai.u;
    ai.u=Math.min(1,ai.u+dt*(1+(boost>0?.5:0))/[59.9,58.5,56][level]);boost=Math.max(0,boost-dt);
    for(const item of items){
      if(item.u<=prev||item.u>ai.u)continue;
      const d=Math.hypot(ai.x-item.x,ai.y-item.y);
      if(item.kind==='ring'&&d>1.84)chain=0;
      if(d>(item.kind==='ring'?1.84:1.2)&&!(hold>0&&item.kind!=='ring'))continue;
      if(item.kind==='star'){if(level>0)boost=3;continue;}
      if(item.kind==='magnet'){if(level>0)hold=5;continue;}
      if(item.kind==='ring'&&++chain%5===0)fever=5;
      ai.score+=item.kind==='ring'?2:item.kind==='gold'||fever?5:1;
    }
    fever=Math.max(0,fever-dt);hold=Math.max(0,hold-dt);
    if(ai.u===1)ai.at=elapsed;
    place();
  };
  place();return ai;
}

export function night(scene,world,scenic=false){
  const restore=[],oldFog=scene.fog;
  scene.fog=new T.Fog(0x534477,23,111);
  for(const o of scene.children){
    const u=o.material?.uniforms;
    if(u?.top&&u.sun&&u.horizon)for(const [k,v] of [['top',0x101338],['horizon',0x61497f],['sun',0x9773aa]]){
      const c=u[k].value,old=c.clone();restore.push(()=>c.copy(old));c.setHex(v);
    }
    if(o.isHemisphereLight||o.isDirectionalLight){
      const old=o.color.clone(),power=o.intensity;restore.push(()=>{o.color.copy(old);o.intensity=power;});
      o.color.setHex(o.isHemisphereLight?0x97a7ef:0xd4ccff);o.intensity*=.52;
    }
  }
  const windows=new Map();
  if(scenic)scene.traverse(o=>{
    const m=o.material;
    if(m?.name==='house-window-glass'&&!windows.has(m)){
      const before=m.color.clone();
      windows.set(m,before);restore.push(()=>m.color.copy(before));
    }
  });
  const light=new T.PointLight(0xffdd99,28,10);world.add(light);
  const data=[];
  for(let i=0;i<1100;i++){
    const theta=i*2.4,r=55+Math.random()*36;
    data.push(Math.sin(theta)*r,19+Math.random()*52,-88+Math.cos(theta)*r);
  }
  const points=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(data,3)),new T.PointsMaterial({size:.2,color:0xffedc4,fog:false}));
  world.add(points);
  const bulbs=[],colors=[];
  for(const h of houses){
    const c=Math.cos(h.yaw),s=Math.sin(h.yaw),edge=h.d*.5+.36;
    for(let i=0;i<=16;i++){
      const side=(i/16-.5)*h.w;
      bulbs.push(h.x+c*side+s*edge,groundHeight(h.x,h.z)+h.h-.16-.18*Math.abs(Math.sin(i*Math.PI/8)),h.z-s*side+c*edge);
      new T.Color([0xffcd5b,0xfff2bc,0xff606c,0x80f5c3][i%4]).toArray(colors,colors.length);
    }
  }
  const lights=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(bulbs,3)).setAttribute('color',new T.Float32BufferAttribute(colors,3)),new T.PointsMaterial({size:.16,vertexColors:true,fog:false}));
  world.add(lights);
  return {
    light,
    windowGlow(weight){
      for(const [m,c] of windows)m.color.setRGB(c.r*(1+.12*weight),c.g*(1+.05*weight),c.b*(1-.05*weight));
    },
    dispose(){lights.geometry.dispose();lights.material.dispose();scene.fog=oldFog;restore.forEach(fn=>fn());points.geometry.dispose();points.material.dispose();}
  };
}
