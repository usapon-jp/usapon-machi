import {moveStick} from './hud.js?v=10';
import {giftIcon,santaIcon,magnetIcon} from './flight-art.js?v=13';
import {houses,groundHeight} from './layout.js';
import * as T from 'three';
import {santaModel,decorate,prizes,prizeButtons,PRIZE_TEXT} from './flight-prizes.js?v=10';

export const raceText={
  title:'ほうきで お城へ！',solo:'いっしょに あつめる',versus:'サンタと しょうぶ',
  levels:['やさしい','ふつう','ほんき'],start:'しゅっぱつ！',quit:'やめる',
  rules:'赤い箱は 1点、金の箱は 5点、輪は 2点。お城に 先につくと ＋10点！',
  card:'勝っても 負けても 30こで カードを 1まい',
  how:'左のスティックで 上下左右に とぼう。右の矢印で ダッシュ、磁石で すいよせ！',
  pc:'矢印キーで 移動　スペースで ダッシュ　M で すいよせ',
  star:'星を ためたよ！',chain:(n,c)=>'+'+n+'　'+c+' コンボ',
  score:n=>n+' / 30',time:n=>n+' 秒',magnet:n=>'すいよせ　'+n+'秒',
  dash:'ダッシュ',pull:'すいよせ',fever:'フィーバー！',stick:'とぶ方向',photo:'記念写真',next:'結果を みる',
  goal:'お城に とうちゃく！',vs:n=>String(n),win:'ピヨちゃんの 勝ち！',lose:'いちごサンタの 勝ち！',tie:'ひきわけ！',
  cheer:['ピヨちゃん、すごーい！','もういっかい しょうぶする？','なかよく ゴール！'],
  matching:'これ、わたしと おそろいだよ！',lead:'先着 ＋10',behind:'サンタが 先着 ＋10',
  tally:(p,s)=>'ピヨ '+p+' 点　いちごサンタ '+s+' 点',ready:'星を 3つためて 虹のダッシュ！',
  boost:n=>['','ダッシュ！','キラキラダッシュ！','虹のダッシュ！'][n],guide:'つぎの輪へ',wait:'いちごサンタを 待っているよ',
  preview:'この写真を 保存する？',download:'ダウンロード',retake:'撮り直す',skip:'保存せずに 戻る',
  failed:'写真を作れなかったよ。もう一度 撮ってね。',picture:'お城の前で ピヨちゃんと いちごサンタ',
  prize:'ごほうび',close:'とじる',loadError:'いちごサンタを 読み込めません。もう一度 開いてね。'
};

export function controls(ui,start,quit,signal){
  const t=raceText,q=s=>ui.querySelector(s);
  ui.innerHTML=`<div class="flight-top"><b>${giftIcon}<output></output></b><i hidden>${santaIcon}<output></output></i><span></span><button>${t.quit}</button></div>
    <progress max="1" value="0"></progress><strong hidden></strong><div class="flight-guide" hidden>➤</div>
    <section><h2>${t.title}</h2><div class="mode"><button>${t.solo}</button><button>${t.versus}</button></div>
    <div class="levels" hidden>${t.levels.map(s=>'<button>'+s+'</button>').join('')}</div>
    <p class="summary"></p><p>${t.how}<small>${t.pc}</small></p><b>${t.card}</b>
    <button class="xg-btn main" disabled>${t.start}</button>
    <details><summary>${t.prize}　·　${PRIZE_TEXT.wins(prizes.wins)}</summary><p>${PRIZE_TEXT.note}</p><div class="prize-row"></div></details></section>
    <div class="piloting" hidden><div class="steer" aria-label="${t.stick}"><i class="chev u"></i><i class="chev d"></i><i class="chev l"></i><i class="chev r"></i><div class="stick-knob"></div></div>
    <button class="tb magic pull" aria-label="${t.pull}">${magnetIcon}<small></small></button>
    <button class="tb magic dash" aria-label="${t.dash}"><svg class="mk-ic" aria-hidden="true"><use href="#mk-dash"/></svg><small></small></button></div>
    <footer></footer><div class="finish" hidden><h2></h2><p></p><div class="photo-count">${giftIcon}<output></output></div><b></b><button class="xg-btn photo">${t.photo}</button><button class="xg-btn main">${t.next}</button></div>`;
  prizeButtons(q('.prize-row'));
  q('.finish').insertAdjacentHTML('afterbegin','<canvas class="fireworks" aria-hidden="true"></canvas>');
  let mode=-1,level=1,active=false,stickId=null;
  const ctl={sx:0,sy:0,stars:1,magnets:1,dash:0,magnet:0,power:0,keys:new Set()};
  const choose=m=>{
    mode=m;
    q('.levels').hidden=m<0;
    ui.querySelectorAll('.mode button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(m>=0))));
    ui.querySelectorAll('.levels button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===level)));
    q('.summary').textContent=m<0?t.ready:t.rules;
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
    if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyC'].includes(e.code)){e.stopImmediatePropagation();return;}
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
  ctl.stop=()=>{active=false;clear();q('.piloting').hidden=true;};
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

export function night(scene,world){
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
  return {light,dispose(){lights.geometry.dispose();lights.material.dispose();scene.fog=oldFog;restore.forEach(fn=>fn());points.geometry.dispose();points.material.dispose();}};
}
