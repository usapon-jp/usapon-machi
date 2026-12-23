// 画面の部品: はじめの説明・カウントダウン・点数・けっか・ふきだし
import {$,save} from './kit.js';
import {audio,sfx} from './audio.js';
const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
const root=$('#ui');
export const wait=ms=>new Promise(r=>setTimeout(r,window.__fast?Math.min(ms,30):ms));
const HOME=()=>({village:'../?season=valentine',castle:'./?play=castle&in&back=village'})[new URLSearchParams(location.search).get('back')]??'./';
export const icons={
  choco:'<svg viewBox="0 0 40 40"><path d="M20 35C8 27 3 20 4.500 13 6 6 15 5 20 12 25 5 34 6 35.500 13 37 20 32 27 20 35z" fill="#6b321b" stroke="#3a170c" stroke-width="1.500"/><path d="M9 14c1-4 5-5 7-3" stroke="#c98a63" stroke-width="2.600" fill="none" stroke-linecap="round"/></svg>',
  berry:'<svg viewBox="0 0 40 40"><path d="M20 37C11 31 5 22 7 14c2-5 8-6 13-5 5-1 11 0 13 5 2 8-4 17-13 23z" fill="#e32642"/><path d="M9 11c4-1 6-5 11-3 5-2 7 2 11 3-4 3-8 1-11 4-3-3-7-1-11-4z" fill="#5fa845"/><g fill="#ffe0a0"><ellipse cx="14" cy="20" rx="1" ry="1.700"/><ellipse cx="21" cy="19" rx="1" ry="1.700"/><ellipse cx="27" cy="21" rx="1" ry="1.700"/><ellipse cx="17" cy="27" rx="1" ry="1.700"/><ellipse cx="24" cy="28" rx="1" ry="1.700"/></g></svg>'};
export function topBar({title}){
  const b=el('div','top');b.innerHTML=`<button class="round" id="back" aria-label="もどる"><svg viewBox="0 0 24 24"><path d="M14.500 5 8 12l6.500 7"/></svg></button><div class="hud" id="hud"></div><button class="round" id="snd" aria-label="音"><svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15" r="2.500"/></svg></button>`;
  root.append(b);$('#back').onclick=()=>{location.href=HOME();};const s=$('#snd'),show=()=>s.classList.toggle('off',!audio.on);show();s.onclick=()=>{audio.toggle();show();};
  document.title=title+'｜うさぽん村のバレンタイン';return $('#hud');
}
// 勝負の点。自分とあいて
export function versus(hud,{me='ピヨ',you,icon='berry'}){
  hud.innerHTML=`<div class="vs"><b class="me"><i>${me}</i><span>0</span></b><em>${icons[icon]??''}</em><b class="you"><span>0</span><i>${you}</i></b></div><div class="gauge"><s></s></div>`;
  const a=hud.querySelector('.me span'),b=hud.querySelector('.you span'),g=hud.querySelector('.gauge s');let last=0;
  return {set(x,y){if(x!==last&&x>last){a.classList.remove('bump');void a.offsetWidth;a.classList.add('bump');}last=x;a.textContent=x;b.textContent=y;},bar(v){g.style.transform=`scaleX(${v})`;}};
}
export function card({face,name,title,text,how,go='しょうぶ する！',extra=''}){
  return new Promise(done=>{const c=el('div','sheet intro',`<div class="who"><i style="--c:${face}"></i>${name}</div><h1>${title}</h1><p>${text}</p><div class="how">${how}</div>${extra}<button class="big">${go}</button>`);
    root.append(c);requestAnimationFrame(()=>c.classList.add('on'));c.querySelector('.big').onclick=()=>{audio.wake();sfx('tap');c.classList.remove('on');setTimeout(()=>c.remove(),300);done(c);};});
}
export async function countdown(){
  for(const [i,w] of ['3','2','1','スタート！'].entries()){const c=el('div','count'+(i>2?' go':''),w);root.append(c);sfx(i<3?'count':'go');setTimeout(()=>c.remove(),i<3?620:900);await wait(i<3?620:260);}
}
export function toast(text,cls=''){root.querySelectorAll('.pop').forEach(e=>e.remove());const c=el('div','pop '+cls,text);root.append(c);setTimeout(()=>c.remove(),1100);}
export function floatAt(text,x,y,cls=''){const c=el('div','float '+cls,text);c.style.left=x+'px';c.style.top=y+'px';root.append(c);setTimeout(()=>c.remove(),800);}
export function result({win,title,text,score,game,line=''}){
  const first=win&&save.choco(game),n=save.count(),invited=!!save.get().invite;sfx(win?'win':'lose');
  const pips=[0,1,2].map(i=>`<span class="${i<n?'got':''} ${first&&i===n-1?'new':''}">${icons.choco}</span>`).join('');
  return new Promise(done=>{const c=el('div','sheet result '+(win?'win':'lose'),`<h1>${title}</h1><p>${text}</p><div class="score">${score}</div>${line}<div class="pips">${pips}</div><p class="note">${win?(invited?'もちものの チョコから、いつでも あそべるよ':n>=3?'チョコが 3つ そろった！<br>舞踏会の招待状と こうかんできるよ':'チョコを もらったよ。あと '+(3-n)+'つ！<br>もちものの チョコから、また あそべるよ'):'なんどでも ちょうせんできるよ'}</p>
    <div class="row">${win?`<button class="big go">${invited?'もどる':n>=3?'お城へ いく':'つぎへ'}</button><button class="sub again">もういちど</button>`:`<button class="big again">もういちど！</button><button class="sub go">もどる</button>`}</div>`);
    root.append(c);requestAnimationFrame(()=>c.classList.add('on'));
    c.querySelector('.again').onclick=()=>{sfx('tap');c.remove();done('again');};c.querySelector('.go').onclick=()=>{sfx('tap');location.href=HOME();done('go');};});
}
export function hint(text,ms=2600){const c=el('div','hintline',text);root.append(c);setTimeout(()=>c.classList.add('bye'),ms);setTimeout(()=>c.remove(),ms+400);return c;}
export function speak(name,text,button='つぎへ'){
  return new Promise(done=>{const c=el('div','talk',`<b>${name}</b><p>${text}</p>${button?`<button>${button}</button>`:''}`);root.append(c);sfx('piyo');requestAnimationFrame(()=>c.classList.add('on'));
    c.onclick=()=>{sfx('tap');c.remove();done();};});
}
export {el,root,HOME};
