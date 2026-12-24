// 音楽マークを おすと ひらく 小さな えらび箱（村と ゲームで 同じもの）。うた・オルゴール・けす と 音の大きさ。
import {musicMode,setMusicMode} from './songs.js';
const CSS=`.mpick{position:fixed;z-index:60;width:min(268px,calc(100vw - 20px));box-sizing:border-box;padding:12px;border-radius:24px;background:#fffaf0;color:#5b4636;box-shadow:0 4px 0 #e7c9a4,0 14px 36px #5b463640;pointer-events:auto;font-family:"Hiragino Maru Gothic ProN","Zen Maru Gothic","Yu Gothic",sans-serif;animation:mpick .24s cubic-bezier(.2,1.5,.4,1)}
@keyframes mpick{0%{transform:translateY(-8px) scale(.94);opacity:0}}@media(prefers-reduced-motion:reduce){.mpick{animation:none}}
.mpick .c{display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:6px}.mpick .c button{all:unset;box-sizing:border-box;min-height:66px;border-radius:17px;background:#f3e9d8;display:grid;place-items:center;align-content:center;gap:4px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;touch-action:manipulation}
.mpick .c button[aria-checked=true]{background:#e85f8b;color:#fff}.mpick .c button:focus-visible{outline:3px solid #7dbb62;outline-offset:2px}.mpick svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
.mpick label{display:flex;align-items:center;gap:10px;margin:10px 4px 0;font-size:12px;font-weight:800;white-space:nowrap}.mpick input{flex:1;min-width:0;height:30px;margin:0;accent-color:#e85f8b;touch-action:none}.mpick.off label{opacity:.4}`;
const ICON={song:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.500 0 0 0 13 0M12 17.500V21M9 21h6"/>',box:'<path d="M4 11h13v9H4zM4 11l2.500-6h13L17 11M17 15h3v-3"/><path d="M8 16.500v-2l4-.8v2"/>',off:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'};
const NAME={song:'うた',box:'オルゴール',off:'けす'};
export function musicPicker(button,{on,toggle,volume}){
  if(!document.querySelector('#mpick-css'))document.head.append(Object.assign(document.createElement('style'),{id:'mpick-css',textContent:CSS}));
  let box=null;button.setAttribute('aria-label','音楽をえらぶ');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');
  const close=()=>{box?.remove();box=null;button.setAttribute('aria-expanded','false');removeEventListener('pointerdown',outside,true);removeEventListener('keydown',esc,true);};
  const outside=e=>{if(!box.contains(e.target)&&!button.contains(e.target))close();},esc=e=>{if(e.key==='Escape'){e.stopPropagation();close();button.focus();}};
  const mark=()=>{const now=on()?musicMode():'off';box.classList.toggle('off',now==='off');box.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===now));};
  button.addEventListener('click',()=>{
    if(box)return close();box=document.createElement('div');box.className='mpick';box.setAttribute('role','dialog');box.setAttribute('aria-label','音楽をえらぶ');
    box.innerHTML=`<div class="c" role="radiogroup">${Object.keys(NAME).map(m=>`<button type="button" role="radio" data-m="${m}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[m]}</svg>${NAME[m]}</button>`).join('')}</div><label>音の大きさ<input type="range" min="0" max="100" aria-label="音の大きさ"></label>`;
    const r=button.getBoundingClientRect(),w=Math.min(268,innerWidth-20);box.style.top=r.bottom+10+'px';box.style.left=Math.max(10,Math.min(innerWidth-w-10,r.right-w))+'px';
    for(const k of ['pointerdown','touchstart','mousedown','wheel'])box.addEventListener(k,e=>e.stopPropagation());
    box.querySelector('.c').onclick=e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;if((m!=='off')!==on())toggle();if(m!=='off')setMusicMode(m);mark();};
    const s=box.querySelector('input');s.value=Math.round(volume()*100);s.oninput=()=>volume(s.value/100);
    document.body.append(box);button.setAttribute('aria-expanded','true');mark();addEventListener('pointerdown',outside,true);addEventListener('keydown',esc,true);});
}
// 村: 上の ならびに 音楽マークを たす。音の大きさと けす は、せってい画面の もとの つまみを そのまま 動かす
export function villageButton(){
  const menu=document.querySelector('#menu-button'),mute=document.querySelector('#bgm-mute'),range=document.querySelector('#bgm-volume');if(!menu||!mute||!range)return;
  const b=document.createElement('button');b.type='button';b.id='music-button';b.title='音楽';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';menu.before(b);
  const on=()=>window.WinterAudio?.on?.()!==false,show=()=>{b.style.opacity=on()?'':'.55';};show();mute.addEventListener('click',show);
  musicPicker(b,{on,toggle:()=>mute.click(),volume:v=>{if(v===undefined)return range.value/100;range.value=v*100;range.dispatchEvent(new Event('input'));}});
}
