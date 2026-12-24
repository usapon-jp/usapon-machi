// 画面の部品（イースター）。形は バレンタインの ui.js と同じ、文と色は 春。
import {$} from './kit.js';
import {audio,sfx,playTune} from './audio.js';
import {musicPicker} from './music-pick.js';
export const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
export const root=$('#ui');
export const wait=ms=>new Promise(r=>setTimeout(r,window.__fast?Math.min(ms,30):ms));
export const HOME=()=>({village:'../?season=easter'})[new URLSearchParams(location.search).get('back')]??'./';
export function topBar({title,back=null}){
  const b=el('div','top');b.innerHTML=`<button class="round" id="back" aria-label="もどる"><svg viewBox="0 0 24 24"><path d="M14.500 5 8 12l6.500 7"/></svg></button><div class="hud" id="hud"></div><button class="round" id="snd" aria-label="音"><svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15" r="2.500"/></svg></button>`;
  root.append(b);$('#back').onclick=back??(()=>{location.href=HOME();});const s=$('#snd'),show=()=>s.classList.toggle('off',!audio.on);show();
  musicPicker(s,{on:()=>audio.on,toggle:()=>{audio.toggle();show();},volume:v=>v===undefined?audio.volume:audio.volume=v});
  const quiet=new URLSearchParams(location.search).get('play');if(['shelf','wear'].includes(quiet))addEventListener('pointerup',()=>playTune(quiet),{once:true}); // ゲームではない画面は さわったら 鳴りはじめる
  document.title=title+'｜うさぽん村のイースター';return $('#hud');
}
export function card({face='#f79bb6',name,title,text,how,go='はじめる！',extra=''}){
  return new Promise(done=>{const c=el('div','sheet intro',`${name?`<div class="who"><i style="--c:${face}"></i>${name}</div>`:''}<h1>${title}</h1><p>${text}</p>${how?`<div class="how">${how}</div>`:''}${extra}<button class="big">${go}</button>`);
    root.append(c);requestAnimationFrame(()=>c.classList.add('on'));c.querySelector('.big').onclick=()=>{audio.wake();sfx('tap');c.classList.remove('on');setTimeout(()=>c.remove(),300);done(c);};});
}
export async function countdown(){for(const [i,w] of ['3','2','1','スタート！'].entries()){const c=el('div','count'+(i>2?' go':''),w);root.append(c);sfx(i<3?'count':'go');setTimeout(()=>c.remove(),i<3?620:900);await wait(i<3?620:260);}}
export function toast(text,cls=''){root.querySelectorAll('.pop').forEach(e=>e.remove());const c=el('div','pop '+cls,text);root.append(c);setTimeout(()=>c.remove(),1300);}
export function floatAt(text,x,y,cls=''){const c=el('div','float '+cls,text);c.style.left=x+'px';c.style.top=y+'px';root.append(c);setTimeout(()=>c.remove(),800);}
export function hint(text,ms=2800){root.querySelectorAll('.hintline').forEach(e=>e.remove());const c=el('div','hintline',text);root.append(c);setTimeout(()=>c.classList.add('bye'),ms);setTimeout(()=>c.remove(),ms+400);return c;}
