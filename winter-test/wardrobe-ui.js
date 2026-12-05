// おきがえ の画面: 仕立て屋さんの品ぞろえ（コインでこうかん）と、持っている服のなかから着る服をえらぶ画面。
// 服のデータと保存は wardrobe.js、着せるのは piyo-santa-outfit.js（outfit.wear）。
import {LOOKS,tailorLooks,owns,ownedLooks,buy} from './wardrobe.js';

const capeIcon=color=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="${color}" stroke="#57323b" stroke-width="1.3" stroke-linejoin="round" d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Z"/><path fill="#fff6e8" stroke="#57323b" stroke-width="1.1" d="M8 4.5c.6 2.1 1.9 3.2 4 3.2s3.4-1.1 4-3.2Z"/></svg>`;
const coinIcon='<i class="wd-coin" aria-hidden="true"></i>';

export function createWardrobeUI({hud,outfit}){
  const main=document.querySelector('#game');
  const modal=document.createElement('div');
  modal.className='modal';modal.id='mWardrobe';
  modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','wd-title');
  modal.innerHTML=`<div class="sheet item-card wd-sheet">
    <button class="card-x" id="wd-x" type="button" aria-label="とじる">×</button>
    <h2 id="wd-title"></h2>
    <p id="wd-note"></p>
    <div id="wd-list"></div>
    <button class="btn" id="wd-close" type="button">とじる</button>
  </div>`;
  main.append(modal);
  const $=selector=>modal.querySelector(selector);
  let mode=null,onClose=null,note='';

  function row(look,{price,action,label,disabled,on}){
    const item=document.createElement('div');
    item.className='wd-item'+(on?' on':'');
    item.innerHTML=`<span class="wd-swatch">${capeIcon(look.swatch)}</span><span class="wd-name"></span>`;
    item.querySelector('.wd-name').textContent=look.name+(look.temp?'（仮）':'');
    if(price!==undefined){
      const tag=document.createElement('span');tag.className='wd-price';tag.innerHTML=`${coinIcon}${price}`;
      item.append(tag);
    }
    const button=document.createElement('button');
    button.type='button';button.className='btn'+(disabled?' sub':'');
    button.textContent=label;button.disabled=!!disabled;
    if(action)button.addEventListener('click',action);
    item.append(button);
    return item;
  }

  function fill(){
    const list=$('#wd-list');list.replaceChildren();
    if(mode==='shop'){
      const coins=window.WinterCoins?.total?.()??0;
      $('#wd-title').textContent='仕立て屋さん';
      $('#wd-note').innerHTML='';
      $('#wd-note').append(note||'コインと おようふくを こうかん できるよ。',document.createElement('br'));
      const purse=document.createElement('b');purse.className='wd-purse';purse.innerHTML=`${coinIcon}もっている コイン ${coins}まい`;
      $('#wd-note').append(purse);
      for(const look of tailorLooks()){
        const have=owns(look.id);
        list.append(row(look,{price:look.price,on:have,
          label:have?'もってる':coins<look.price?'たりないよ':'こうかん',
          disabled:have||coins<look.price,
          action:()=>{
            const result=buy(look.id);
            if(result==='ok')note=`${look.name}を てにいれた！ 奥の カーテンの 中で きがえてみてね。`;
            else if(result==='short')note='コインが たりないみたい。';
            else if(result==='error')note='いまは こうかん できなかったよ。';
            fill();
          }}));
      }
    }else{
      $('#wd-title').textContent='おきがえ';
      $('#wd-note').textContent=note||'きたい おようふくを えらんでね。';
      const current=outfit.current();
      for(const look of ownedLooks()){
        const on=look.id===current;
        list.append(row(look,{on,label:on?'きている':'きる',disabled:on,
          action:async()=>{
            // Close first, so the "ぽんっ" happens where she can see it (in the fitting room, as the curtain opens).
            close();
            if(!await outfit.wear(look.id,{animate:true}))hud.toast('いまは きがえられなかったよ');
          }}));
      }
      const others=tailorLooks().filter(look=>!owns(look.id)).length;
      if(others){
        const hint=document.createElement('p');hint.className='small';
        hint.textContent=`仕立て屋さんで あと ${others}着 こうかん できるよ。`;
        list.append(hint);
      }
    }
  }
  function open(next,done=null){
    mode=next;onClose=done;note='';
    fill();
    hud.openModal('mWardrobe');
  }
  function close(){
    if(!modal.classList.contains('on'))return;
    hud.closeModal('mWardrobe');
    const done=onClose;onClose=null;mode=null;
    done?.();
  }
  $('#wd-x').addEventListener('click',close);
  $('#wd-close').addEventListener('click',close);
  addEventListener('winter-coins',()=>{if(mode)fill();});
  outfit.onPick(()=>open('closet'));
  return {
    openShop:done=>open('shop',done),
    openCloset:done=>open('closet',done),
    // もちもの（あそびかた）の1行
    summary:()=>{
      const have=ownedLooks().length,all=LOOKS.length;
      return `${have}着 もっているよ（ぜんぶで ${all}着）。右上の ケープの ボタンで きがえられるよ。`;
    }
  };
}
