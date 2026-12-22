// お城の「まねっこダンス」しょうぶ: 踊っている ふたりの 動きを見て、おなじ順番で ボタンを押す。かつと おそろいの お洋服がもらえる
import {T,clamp,lerp,smooth,rnd,pick} from './kit.js';
import {sfx} from './audio.js';
import {el,root,wait,toast} from './ui.js';
import {THEMES,owned} from './outfits.js';
const TAU=Math.PI*2,MOVES=[['ひだり','<path d="M15 5 7 12l8 7"/>','#f48aa4'],['ジャンプ','<path d="M5 15l7-8 7 8"/>','#f0b13f'],['みぎ','<path d="m9 5 8 7-8 7"/>','#7cc9ae'],['くるん','<path d="M18.500 9A7 7 0 1 0 19 14M19 4v5h-5"/>','#a98be0']];
const NOTE=[.75,1.12,.94,1.33];
// k=0→1 で 1つの動き。カメラに むいた ピヨの 左右は 画面の左右
export function pose(P,m,k,t,h){
  P.rest();const e=Math.sin(Math.PI*clamp(k)),b=Math.abs(Math.sin(t*4.4));
  if(m<0||k>=1){P.body.position.y=b*.05*h;P.squash((1-b)*.03);P.wings(.18+.1*b);P.head(0,0,Math.sin(t*2.2)*.06);return;}
  if(m===1){P.body.position.y=e*.5*h;P.wings(.3+.75*e);P.legs(e*.4,-e*.2);P.head(-.12*e);P.squash(k<.12||k>.9?.12:-.05*e);}
  else if(m===3){P.body.rotation.y=TAU*smooth(0,1,k);P.body.position.y=e*.12*h;P.wings(.25+.55*e);}
  else{const s=m===0?-1:1;P.body.position.x=s*.3*e*h;P.body.position.y=Math.abs(Math.sin(Math.PI*2*k))*.07*h;P.body.rotation.z=-s*.26*e;P.wings(.12+(s>0?.9:0)*e,.12+(s<0?.9:0)*e);P.legs(s*.3*e);P.head(0,0,-s*.12*e);}
}
export function createDuel({me,pairs,sparks,conf}){
  const D={on:false,blend:0,pair:null,t:0,them:{m:-1,t:9},mine:{m:-1,t:9},cheer:null};
  const css=document.createElement('style');css.textContent=`.duel{position:absolute;inset:auto 0 0;padding:0 14px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}.duel .say{background:var(--cream);color:var(--choco);border-radius:20px;padding:9px 22px;font-size:18px;font-weight:800;box-shadow:0 3px 0 #c98f7a;min-width:150px;text-align:center}.duel .say.me{background:var(--rose);color:#fff;box-shadow:0 3px 0 #8f2440}
  .duel .keys{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:min(430px,100%);pointer-events:auto}.duel .keys button{height:86px;border-radius:24px;background:var(--c);color:#fff;font-size:14px!important;font-weight:800!important;box-shadow:0 5px 0 #0003,inset 0 0 0 3px #fff8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .08s,filter .15s,opacity .2s;touch-action:manipulation;text-shadow:0 1px 2px #0005}.duel .keys svg{width:36px;fill:none;stroke:#fff;stroke-width:3.200;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 1px #0005)}.duel.wait .keys button{opacity:.62}.duel .keys button.lit{opacity:1;transform:scale(1.1);filter:brightness(1.18);box-shadow:0 0 0 5px #fff,0 0 26px #fff}.duel .keys button:active{transform:translateY(3px)}
  .duel .st{display:flex;gap:16px;align-items:center;background:#3d1524cc;color:#fff4e2;border-radius:18px;padding:6px 16px;font-size:14px;font-weight:800}.duel .st i{display:inline-block;width:12px;height:12px;border-radius:50%;background:#fff4;margin-left:5px;vertical-align:-1px}.duel .st i.on{background:#ffd27a}.duel .st u{text-decoration:none;color:#ff7d99;letter-spacing:2px}.duel .st s{text-decoration:none;opacity:.3}.duel .quit{background:none;pointer-events:auto;color:#fff4e2;font-size:14px!important;min-height:44px;padding:0 18px;text-shadow:0 1px 3px #000}@media(max-height:560px){.duel{gap:6px;padding-bottom:6px}.duel .keys button{height:58px;flex-direction:row}.duel .keys svg{width:26px}.duel .quit{position:fixed;left:12px;bottom:14px;min-height:44px}.duel .st{position:fixed;top:calc(64px + env(safe-area-inset-top));left:12px}.duel .say{position:fixed;top:calc(110px + env(safe-area-inset-top));left:12px;font-size:15px;padding:7px 16px;min-width:0}.duel .keys{max-width:400px}}`;document.head.append(css);
  // 相手は うしろに ならび、ほかの ふたり組は おきゃくさん
  const seat=(q)=>{if(q===D.pair)return [[-1.42,0,4.3,.14],[1.42,0,4.3,-.14]];const i=pairs.filter(o=>o!==D.pair).indexOf(q),x=[-5.4,-3.6,3.6,5.4][i],z=[2.6,.2,.2,2.6][i],r=-x*.1;return [[x-.6,0,z,r],[x+.6,0,z+.15,r]];};
  D.place=(q,dt,t)=>{const s=seat(q),w=smooth(0,1,D.blend);[q.a,q.b].forEach((P,i)=>{const [x,y,z,r]=s[i],o=P.root;o.position.set(lerp(o.position.x,x,w),y,lerp(o.position.z,z,w));o.rotation.y+=Math.atan2(Math.sin(r-o.rotation.y),Math.cos(r-o.rotation.y))*w;
    if(w>.5){if(q===D.pair){D.cheer==='them'?P.cheer(dt):pose(P,D.them.m,D.them.t,t,P.height);}else{P.t+=dt;const b=Math.abs(Math.sin(t*4.4+i));P.rest();P.body.position.y=b*.1;P.wings(.2+.3*b);}}});};
  D.frame=(dt,t,portrait,want,look)=>{D.t+=dt;D.blend=Math.min(1,D.blend+dt*1.4);D.them.t+=dt/.56;D.mine.t+=dt/.5;me.root.position.set(0,0,6.5);me.root.rotation.y=0;D.cheer==='me'?me.cheer(dt):pose(me,D.mine.m,D.mine.t,t,me.height);
    want.set(Math.sin(t*.4)*.3,portrait?2.8:2.3,portrait?13:11.6);look.set(0,portrait?.12:.62,5);};
  D.run=async pair=>{
    const th=THEMES[pair.theme],n=THEMES.filter(x=>owned().includes(x.id+'-dress')).length,lens=n<1?[2,3,3]:n<3?[2,3,4]:[3,4,5];
    Object.assign(D,{on:true,blend:0,pair,t:0,cheer:null,them:{m:-1,t:9},mine:{m:-1,t:9}});let life=3,quit=false,answer=null;
    const ui=el('div','duel wait',`<div class="st"><span>${th.pair}</span><span class="rd"></span><u></u></div><div class="say">よく みててね</div><div class="keys">${MOVES.map(([w,p,c],i)=>`<button data-i="${i}" style="--c:${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${w}</button>`).join('')}</div><button class="quit">やめる</button>`);root.append(ui);
    const say=(w,mine=false)=>{const s=ui.querySelector('.say');s.textContent=w;s.classList.toggle('me',mine);ui.classList.toggle('wait',!mine);},keys=[...ui.querySelectorAll('.keys button')];
    const state=r=>{ui.querySelector('.rd').innerHTML=lens.map((_,i)=>`<i class="${i<r?'on':''}"></i>`).join('');ui.querySelector('u').innerHTML='♥'.repeat(life)+`<s>${'♥'.repeat(3-life)}</s>`;};
    keys.forEach((b,i)=>b.addEventListener('pointerdown',()=>answer?.(i)));const onKey=e=>{const i={ArrowLeft:0,ArrowUp:1,ArrowRight:2,ArrowDown:3}[e.code];if(i!==undefined)answer?.(i);};addEventListener('keydown',onKey);ui.querySelector('.quit').onclick=()=>{quit=true;answer?.(-1);};
    const lit=(i,ms)=>{keys[i].classList.add('lit');setTimeout(()=>keys[i].classList.remove('lit'),ms);};let win=false;D.seq=null;
    state(0);await wait(1000);
    play:for(let r=0;r<lens.length;r++){const seq=[];while(seq.length<lens[r]){const m=Math.random()*4|0;if(m!==seq.at(-1)||Math.random()<.25)seq.push(m);}
      for(let ok=false;!ok;){
        say('よく みててね');await wait(500);for(const m of seq){if(quit)break play;D.them={m,t:0};lit(m,440);sfx('piyo',NOTE[m]);await wait(640);}
        if(quit)break play;say('まねして みよう！',true);D.seq=seq;ok=true;
        for(let i=0;i<seq.length;i++){const a=await new Promise(f=>{answer=f;});answer=null;if(quit||a<0)break play;D.mine={m:a,t:0};lit(a,180);
          if(a===seq[i]){sfx('gem',NOTE[a]);sparks.burst(me.root.position.clone().add(new T.Vector3(0,1.4,.3)),14,{speed:3,size:.4});await wait(170);}
          else{ok=false;life--;sfx('miss');state(r);if(life<=0){D.seq=null;break play;}say('おしい！ もういちど');await wait(1000);break;}}
        D.seq=null;}
      state(r+1);D.cheer='me';say(r===lens.length-1?'ぴったり！！':pick(['いいね！','じょうず！','そのちょうし！']));sfx('berry');conf.pop(new T.Vector3(0,2,6.5),r===lens.length-1?120:36,{speed:7,up:9,size:.13});await wait(r===lens.length-1?1500:850);D.cheer=null;if(r===lens.length-1)win=true;}
    removeEventListener('keydown',onKey);ui.remove();if(!win&&!quit){D.cheer='them';sfx('lose');await wait(1100);D.cheer=null;}
    return quit?null:win;};
  D.end=()=>{D.on=false;D.pair=null;D.cheer=null;};
  return D;
}
