// おまいりの お年玉: 元日から 1日1回、おまいりのあとに ぽち袋が ピコンと 出て、コインが もらえる。
// 記録は usapon-newyear-otoshidama-v1 = {last:'YYYY-MM-DD', count}。コインは 袋が出た時に おさいふへ 入れる
// （ひらく前に とじても なくならない）。テストページでは 元日の前でも もらえる。
import {isNewYear,today} from './omikuji.js';

const GIFT=3,WINDOW=!!window.USAPON_TEST_AREA;
export const giving=()=>WINDOW||isNewYear();
const COIN='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffcf3f" stroke="#d99a12" stroke-width="2"/><circle cx="16" cy="16" r="9" fill="none" stroke="#f3ae1e" stroke-width="1.5"/><path d="m16 9.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5z" fill="#fff4c4"/></svg>';

export function createOtoshidama({hud}){
  const NY=window.VillageNewYear,sfx=kind=>window.WinterAudio?.sfx(kind);
  let state={last:null,count:0,...NY.read('otoshidama-v1',{})},done=null,opened=false,timers=[];
  const modal=document.createElement('div');
  modal.className='modal';modal.id='mOtoshidama';
  modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','od-title');
  modal.innerHTML=`<div class="od-stage">
    <p class="od-pikon" aria-hidden="true">ピコン！</p>
    <button class="od-bag" type="button" aria-label="お年玉袋を ひらく">
      <span class="od-coins" aria-hidden="true">${`<i>${COIN}</i>`.repeat(GIFT)}</span>
      <span class="od-body"><span class="od-name">お年玉</span><img src="${new URL('../omamori/stamps/hitsuji-futari.webp',import.meta.url).href}" alt=""></span>
      <span class="od-flap"></span>
    </button>
    <div class="od-text" aria-live="polite"><h2 id="od-title"></h2><p class="od-sub"></p></div>
    <button class="btn od-ok" type="button"></button>
  </div>`;
  document.querySelector('#game').append(modal);
  const $=s=>modal.querySelector(s),later=(ms,fn)=>timers.push(setTimeout(fn,ms));

  // きょうの ぶんを おさいふへ。どちらかの 保存が だめなら なかったことに する
  function claim(){
    if(!giving()||state.last===today()||!window.WinterCoins)return false;
    const before=state;
    if(!window.WinterCoins.add(GIFT))return false;
    state={last:today(),count:state.count+1};
    if(!NY.write('otoshidama-v1',state)){state=before;window.WinterCoins.add(-GIFT);return false;}
    return true;
  }
  function show(then){
    done=then;opened=false;timers.forEach(clearTimeout);timers=[];
    modal.classList.remove('open');
    $('#od-title').textContent='お年玉が とどいたよ！';
    $('.od-sub').textContent='ふくろを タップしてね';
    $('.od-ok').textContent='ひらく';
    hud.openModal('mOtoshidama');sfx('ny-pikon');
    $('.od-ok').focus({preventScroll:true});
  }
  function open(){
    if(opened)return;
    opened=true;modal.classList.add('open');sfx('ny-otoshidama');
    const total=window.WinterCoins.total();
    $('#od-title').innerHTML=`コインを <b>${GIFT}まい</b> もらったよ！`;
    $('.od-sub').textContent=`いま もっている コイン ${total}まい\n仕立て屋さんで おようふくと こうかん できるよ`;
    $('.od-ok').textContent='ありがとう！';
    for(let i=0;i<GIFT;i++)later(330+i*170,()=>sfx('sparkle'));
  }
  function close(){
    if(!modal.classList.contains('on'))return;
    timers.forEach(clearTimeout);timers=[];
    hud.closeModal('mOtoshidama');const next=done;done=null;next?.();
  }
  $('.od-bag').addEventListener('click',open);
  $('.od-ok').addEventListener('click',()=>opened?close():open());
  addEventListener('keydown',event=>{
    if(event.code==='Escape'&&modal.classList.contains('on')){event.stopImmediatePropagation();if(opened)close();else open();}
  },true);
  // もらえる日なら 袋を出して、とじたら then。もらった日は すぐ then
  return {give(then){if(claim())show(then);else then();},show};
}
