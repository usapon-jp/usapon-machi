// もちものの「チョコで ミニゲーム」。勝って もらったチョコから、いつでも そのゲームを はじめられる（村と お城で 共通）
import {save} from './kit.js';
const HEART='M24 42C10 32 4 24 5.500 15 7 6 18 4 24 13 30 4 41 6 42.500 15 44 24 38 32 24 42z';
const art=(body,edge,top)=>`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${HEART}" fill="${body}" stroke="${edge}" stroke-width="1.6"/><path d="M10.500 17c.5-5 5-6.500 8-3.500" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.400" stroke-linecap="round"/>${top}</svg>`;
export const CHOCOS=[
  {id:'cake',game:'巨大ケーキ\nころがり',from:'ココ',svg:art('#8a4526','#4f2413','<path d="M14 27c3-4 6 1 10-2 4 3 7-2 10 2-1 4-5 6-10 6s-9-2-10-6z" fill="#fff3e2"/><circle cx="24" cy="21.500" r="4.600" fill="#e32642"/><path d="M24 17c0-3 2-4.500 4-5" fill="none" stroke="#5fa845" stroke-width="1.600" stroke-linecap="round"/>')},
  {id:'shoot',game:'チョコ\n水鉄砲',from:'ショコラ',svg:art('#5a2a17','#33150a','<path d="M24 17c5 6 7 9 7 12.500a7 7 0 0 1-14 0C17 26 19 23 24 17z" fill="#f48aa4"/><path d="M20.500 29.500c0 2 1.300 3.300 3 3.600" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>')},
  {id:'dance',game:'チョコリズム\nダンス',from:'マカロン',svg:art('#e98aa6','#b84a6c','<path d="M20 31V19l11-2.500V28" fill="none" stroke="#fff8ee" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="17.500" cy="31" rx="3.200" ry="2.600" fill="#fff8ee"/><ellipse cx="28.500" cy="28.300" rx="3.200" ry="2.600" fill="#fff8ee"/>')}];
export function mountChocos({href,onLocked}){
  const css=document.createElement('style');css.textContent=`#game:has(#mMenu.on) #toast{z-index:30}.choco-row{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:8px}
  .choco-row button{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:8px 2px 7px;border-radius:14px;background:#fff4e2;color:#5a2a17;border:1px solid #fff;font-weight:800;box-shadow:0 2px 0 #c98f7a}
  .choco-row button:active{transform:translateY(2px)}.choco-row svg{width:50px;height:50px;filter:drop-shadow(0 2px 1px #5a2a1740)}.choco-row span{font-size:11.5px;line-height:1.35;white-space:pre-line;min-height:2.7em;display:grid;place-items:center}
  .choco-row i{font-style:normal;font-size:12px;line-height:1;padding:5px 13px;border-radius:12px;background:#d23f62;color:#fff}
  .choco-row .no{background:#ffffff14;color:#fff9eb;border:1px dashed #f7ded466;box-shadow:none}.choco-row .no svg{filter:brightness(0) opacity(.28)}.choco-row .no i{background:none;padding:5px 0;font-size:10.5px;opacity:.85;white-space:nowrap}`;document.head.append(css);
  const box=document.createElement('section');box.className='menu-sec';box.innerHTML='<div class="menu-head"><h3>チョコで ミニゲーム</h3><span class="menu-sub">いつでも あそべるよ</span></div><div class="choco-row"></div>';
  document.querySelector('#menuSheet .mp[data-mt=bag] .menu-sec').after(box);const row=box.lastChild;
  const fill=()=>{const got=save.get().choco??{};row.replaceChildren(...CHOCOS.map(c=>{const b=document.createElement('button'),on=!!got[c.id];b.type='button';b.dataset.game=c.id;b.className=on?'':'no';b.innerHTML=`${c.svg}<span>${on?c.game:'？？？'}</span><i>${on?'あそぶ':c.from+'に かつと'}</i>`;
    b.setAttribute('aria-label',on?c.game.replace('\n','')+'で あそぶ':c.from+'に かつと もらえるよ');b.onclick=()=>on?(location.href=href(c.id)):onLocked(`${c.from}との しょうぶに かつと\nチョコが もらえるよ`);return b;}));};
  fill();document.getElementById('bag-button').addEventListener('click',fill,true);return fill;
}
