// レースの画面: はじめる前の えらぶところ、スティックとボタン、ゴールの紙ふぶき。
// もとは xmas-test/gift-flight/flight-race.js（クリスマスの ほうきゲーム）。
import * as T from 'three';
import {magnetIcon} from '../xmas-test/flight-art.js';

const badge=body=>'<svg class="race-badge" aria-hidden="true" viewBox="0 0 48 48" stroke="#6b3036" stroke-width="1.6" stroke-linejoin="round">'+body+'</svg>';
export const kobanIcon=badge('<ellipse cx="24" cy="24" rx="15" ry="21" fill="#ffc83a"/><ellipse cx="24" cy="24" rx="10.5" ry="16" fill="#ffe08a" stroke="#c98a2e"/><path stroke="#c98a2e" stroke-width="2" d="M17 16h14M17 32h14"/><circle cx="24" cy="24" r="4" fill="none" stroke="#c98a2e" stroke-width="2"/>');
const daruma=color=>badge(`<path fill="${color}" d="M14 19Q9 3 15 3Q20 4 20 16h8Q28 4 33 3Q39 3 34 19Q43 25 42 35Q40 45 24 45Q8 45 6 35Q5 25 14 19Z"/>
  <ellipse cx="24" cy="27" rx="12.5" ry="8.5" fill="#fff8ec"/><g fill="#4b2b2b" stroke="none"><circle cx="19.5" cy="27" r="1.9"/><circle cx="28.500" cy="27" r="1.9"/></g><path stroke="#e0a53a" stroke-width="2.4" fill="none" d="M20 40h8"/>`);
const piyo=badge('<circle cx="24" cy="24" r="19" fill="#ffd13f"/><g fill="#4b2b2b" stroke="none"><circle cx="17" cy="22" r="2.300"/><circle cx="31" cy="22" r="2.3"/></g><path fill="#f58a2e" d="M19 27h10l-5 6Z"/>');
export const faces={piyo,kotobuki:daruma('#d6353c'),fuku:daruma('#fffaf0')};

export const text={
  title:'だるまさんと ほうきレース',goal:'山の上の うさぽん神社へ！',
  levels:['やさしい','ふつう','ほんき'],start:'しゅっぱつ！',quit:'やめる',
  rules:'神社に いちばん先に ついたら 勝ち！\nしめなわの輪を くぐると はやくなるよ。',
  help:'あそびかた',back:'もどる',forward:'つぎへ',done:'わかった！',close:'とじる',resetView:'視点をもどす',
  lessons:[
    ['ring','./shogatsu/race-guide.webp','しめなわの輪を くぐる ピヨちゃん','輪をくぐって スピードアップ','スティックで うごいて、輪を くぐろう！','矢印キーで うごいて、輪を くぐろう！'],
    ['dash','./xmas-test/assets/flight/magic14.webp','金色のお星さま','お星さまでダッシュ','星を取って、右の矢印でダッシュ！\nためるほど はやいよ。','星を取って、スペースキーでダッシュ！\nためるほど はやいよ。'],
    ['magnet','./xmas-test/assets/flight/magic14.webp','赤い磁石','ぽち袋を すいよせ！','ぽち袋は 1点、小判は 5点。\n磁石のボタンで あつめよう。','ぽち袋は 1点、小判は 5点。\nMキーで あつめよう。']
  ],
  ready:'星が 3つ！ 虹のダッシュ！',star:'星を ためたよ！',chain:(n,c)=>c>1?c+' コンボ！':'スピードアップ！',
  dash:'ダッシュ',pull:'すいよせ',fever:'小判フィーバー！',magnet:n=>'すいよせ　'+n+'秒',boost:n=>['','ダッシュ！','キラキラダッシュ！','虹のダッシュ！'][n],
  stick:'とぶ方向',place:n=>n+'い',
  result:['いちばん！ おめでとう！','2ばん！ おしかったね','3ばん！ また ちょうせんしてね'],
  names:{piyo:'ピヨちゃん',kotobuki:'赤いだるまさん',fuku:'白いだるまさん'},
  first:'みんなより先に 神社へ とうちゃく！',other:n=>n+'が 先に つきました',
  score:(n,best)=>n+' 点'+(best?'　じぶんの さいこう！':''),wins:n=>'これまでに '+n+'回 いちばん',
  photo:'記念写真',next:'おまいりへ',preview:'この写真を 保存する？',download:'ダウンロード',retake:'撮り直す',skip:'保存せずに 戻る',
  failed:'写真を作れなかったよ。もう一度 撮ってね。',picture:'山の上の神社で ピヨちゃんと だるまさんたち',
  loadError:'だるまさんを 読み込めません。もう一度 開いてね。'
};

function moveStick(pad,knob,dx,dy,ring){
  const m=Math.hypot(dx,dy),out=ring+22,mm=Math.min(m,out);
  if(m>out){dx=dx/m*out;dy=dy/m*out;}
  knob.style.transform=`translate(${dx}px,${dy}px)`;
  pad.classList.toggle('act',m>8);pad.classList.toggle('fast',mm>ring+4);
  const f=mm<=ring?.5*mm/ring:.5+.5*Math.min(1,(mm-ring)/22);
  return mm>0?[dx/mm*f,-dy/mm*f]:[0,0];
}

export function controls(ui,start,quit,signal,wins){
  const t=text,q=s=>ui.querySelector(s);
  ui.innerHTML=`<div class="flight-top"><b class="race-place"></b><i>${kobanIcon}<output>0</output></i><button>${t.quit}</button></div>
    <div class="race-line" aria-hidden="true"><span></span>${Object.entries(faces).map(([id,face])=>`<em data-who="${id}">${face}</em>`).join('')}</div>
    <strong hidden></strong><div class="flight-guide" hidden>➤</div>
    <section><div class="flight-menu">
      <div class="race-faces">${faces.kotobuki}${faces.piyo}${faces.fuku}</div>
      <p class="flight-kicker">${t.title}</p><h2>${t.goal}</h2>
      <div class="levels">${t.levels.map(s=>'<button>'+s+'</button>').join('')}</div>
      <p class="summary">${t.rules}</p>
      <button class="xg-btn main" disabled>${t.start}</button>
      <button class="flight-help"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>${t.help}</button>
      ${wins?'<p class="race-wins">'+t.wins(wins)+'</p>':''}</div>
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
    <footer></footer><div class="finish" hidden><canvas class="fireworks" aria-hidden="true"></canvas><h2></h2><p></p><div class="photo-count">${kobanIcon}<output></output></div><b></b><button class="xg-btn photo">${t.photo}</button><button class="xg-btn main">${t.next}</button></div>`;
  let level=1,active=false,stickId=null;
  const ctl={sx:0,sy:0,stars:1,magnets:1,dash:0,magnet:0,power:0,keys:new Set()};
  const book=q('.flight-lessons'),menu=q('.flight-menu'),open=q('.flight-help');
  let page=0,swipe=null;
  const surface=q('.lesson-swipe'),isTouch=matchMedia('(pointer: coarse)');
  function lesson(i){
    if(i<0||i>=t.lessons.length)return;
    const [id,image,alt,title,touch,desktop]=t.lessons[i];
    page=i;book.dataset.lesson=id;
    const art=q('.flight-lessons img');art.alt=alt;art.src=image;
    q('.flight-lessons h2').textContent=title;
    q('.lesson-count').textContent=(i+1)+' / '+t.lessons.length;
    q('.lesson-copy').textContent=isTouch.matches?touch:desktop;
    q('.lesson-prev').disabled=i===0;
    q('.lesson-next').textContent=i===t.lessons.length-1?t.done:t.forward;
    q('section').scrollTop=0;
  }
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    swipe={pointer:e.pointerId,x:e.clientX,y:e.clientY};surface.setPointerCapture?.(e.pointerId);
  });
  surface.addEventListener('pointerup',e=>{
    if(swipe?.pointer!==e.pointerId)return;
    const x=e.clientX-swipe.x,y=e.clientY-swipe.y;swipe=null;
    if(Math.abs(x)>=45&&Math.abs(x)>Math.abs(y)*1.4)lesson(page+(x<0?1:-1));
  });
  for(const action of ['pointercancel','lostpointercapture'])surface.addEventListener(action,()=>{swipe=null;});
  function closeBook(){swipe=null;book.hidden=true;menu.hidden=false;open.focus();}
  open.onclick=()=>{menu.hidden=true;book.hidden=false;lesson(0);q('.lesson-next').focus();};
  q('.lesson-close').onclick=closeBook;
  q('.lesson-next').onclick=()=>page===t.lessons.length-1?closeBook():lesson(page+1);
  q('.lesson-prev').onclick=()=>lesson(page-1);
  const levels=[...ui.querySelectorAll('.levels button')];
  const choose=i=>{level=i;levels.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));};
  levels.forEach((b,i)=>b.onclick=()=>choose(i));choose(1);
  q('.flight-top button').onclick=quit;
  q('section .main').onclick=()=>{active=true;q('section').hidden=true;q('.piloting').hidden=false;ui.classList.add('flying');start(level);};
  const use=type=>{
    if(!active)return;
    if(type==='dash'&&ctl.stars&&!ctl.dash){ctl.power=ctl.stars;ctl.stars=0;ctl.dash=3;}
    else if(type==='pull'&&ctl.magnets&&!ctl.magnet){ctl.magnets--;ctl.magnet=5;}
    else return;
    window.WinterAudio?.sfx?.('broom');
  };
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal,capture:true});
  // 右がわの けしきを なぞる指だけが カメラを うごかす
  const fingers=new Map(),reset=q('.flight-reset');
  const view=ctl.view={yaw:0,pitch:0,distance:0,min:-.3,max:1.12};
  const span=()=>{const [a,b]=fingers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  const rightSide=e=>active&&e.clientX>=innerWidth/2&&!e.target.closest('button,.steer,.flight-top');
  const adjustDistance=delta=>{view.distance=T.MathUtils.clamp(view.distance+delta,-2.3,4);reset.hidden=false;};
  listen(ui,'pointerdown',e=>{
    if(!rightSide(e)||e.button!==0||fingers.size>=2)return;
    ui.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  listen(ui,'pointermove',e=>{
    const p=fingers.get(e.pointerId);
    if(!p||!active)return;
    if(e.pointerType==='mouse'&&!e.buttons){fingers.delete(e.pointerId);return;}
    const before=span(),dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(fingers.size===2){adjustDistance((before-span())*.03);return;}
    if(!dx&&!dy)return;
    view.yaw+=dx*.0068;view.pitch=T.MathUtils.clamp(view.pitch+dy*.0052,view.min,view.max);
    reset.hidden=false;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(ui,type,e=>fingers.delete(e.pointerId));
  listen(window,'blur',()=>fingers.clear());
  listen(document,'visibilitychange',()=>fingers.clear());
  listen(ui,'wheel',e=>{if(!rightSide(e))return;e.preventDefault();adjustDistance(e.deltaY*.008);});
  reset.onclick=()=>{fingers.clear();view.yaw=view.pitch=view.distance=0;reset.hidden=true;};
  for(const type of ['dash','pull']){
    const b=q('.'+type);
    listen(b,'pointerdown',e=>{e.preventDefault();use(type);});
    b.onclick=e=>{if(!e.detail)use(type);};
  }
  const pad=q('.steer'),knob=q('.stick-knob');
  function steer(e){
    if(stickId!==e.pointerId)return;
    const r=pad.getBoundingClientRect();
    [ctl.sx,ctl.sy]=moveStick(pad,knob,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width/2);
  }
  function clear(){stickId=null;ctl.sx=ctl.sy=0;knob.style.transform='';pad.classList.remove('act','fast');}
  listen(pad,'pointerdown',e=>{if(stickId!==null)return;stickId=e.pointerId;pad.setPointerCapture(stickId);steer(e);});
  listen(pad,'pointermove',steer);
  for(const n of ['pointercancel','pointerup','lostpointercapture'])listen(pad,n,e=>{if(e.pointerId===stickId)clear();});
  // 村の キー操作には わたさない
  listen(window,'keydown',e=>{
    if(document.querySelector('.race-photo[open]'))return;
    e.stopImmediatePropagation();
    if(!book.hidden){
      if(e.key==='Escape')closeBook();
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();lesson(page+(e.key==='ArrowRight'?1:-1));}
      return;
    }
    if(!q('.finish').hidden)return;
    if(e.key==='Escape'){quit();return;}
    if(!active){if(e.key==='Enter'&&!e.target.closest?.('button')&&!q('section .main').disabled)q('section .main').click();return;}
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyM'].includes(e.code))return;
    e.preventDefault();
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

// 紅白と金の 紙ふぶき。時間から きまるので、写真にも おなじ形で のこる
export function confetti(canvas,time){
  const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);}
  const c=canvas.getContext('2d'),colors=['#e2413f','#fffdf6','#ffc83a','#ff9fae','#fffdf6','#e2413f'];
  c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);
  const n=Math.round(Math.min(120,w*h/5200));
  for(let i=0;i<n;i++){
    const a=i*.61803%1,b=i*.41421%1,speed=.12+.10*b,fall=time*speed+b*1.3-.35;
    if(fall<0)continue;
    const y=(fall%1.15-.08)*h,x=((a+.03*Math.sin(time*1.4+i))%1)*w,s=5+6*b;
    c.save();c.translate(x,y);c.rotate(time*(1+b)+i);c.scale(1,Math.cos(time*(3+2*a)+i));
    c.fillStyle=colors[i%6];c.fillRect(-s/2,-s*.32,s,s*.64);c.restore();
  }
}
