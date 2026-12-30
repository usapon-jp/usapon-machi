// おきがえ の画面: 仕立て屋さんの品ぞろえ（コインでこうかん）と、持っている服のなかから着る服をえらぶ画面。
// 服のデータと保存は wardrobe.js、着せるのは piyo-santa-outfit.js（outfit.wear）。
import {LOOKS,tailorLooks,owns,ownedLooks,buy,FUKUBUKURO,fukubukuroOpen,buyFukubukuro} from './wardrobe.js';
import * as T from 'three';
import {prizes,saveWarning} from './flight-prizes.js';

const INK='stroke="#57323b" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"';
const ICONS={
  cape:c=>`<path fill="${c}" ${INK} d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Z"/><path fill="#fff6e8" ${INK} d="M8 4.5c.6 2.1 1.9 3.2 4 3.2s3.4-1.1 4-3.2Z"/>`,
  scarf:c=>`<path fill="${c}" ${INK} d="M4 8.5c2.4 1.6 5 2.3 8 2.3s5.6-.7 8-2.3v3.2c-2.4 1.6-5 2.3-8 2.3s-5.6-.7-8-2.3Z"/><path fill="${c}" ${INK} d="M14 13.6l1.2 7.4h3l-1.2-7.9Z"/>`,
  antlers:c=>`<path fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" d="M5 15a7 7 0 0 1 14 0"/><path fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7.5 10 6 5.5M6.6 7.4 4 6.5M6 5.5l.8-2.4M16.5 10 18 5.5M17.4 7.4 20 6.5M18 5.5l-.8-2.4"/>`,
  hood:c=>`<path fill="${c}" ${INK} d="M8.4 9.5 7 2.8c-.2-1 1.3-1.4 1.8-.5l2 6.6M15.6 9.5 17 2.8c.2-1-1.3-1.4-1.8-.5l-2 6.6"/><path fill="#f4a9b8" d="M8.4 7.6 7.8 4l1.1 3.4ZM15.6 7.6l.6-3.6-1.1 3.4Z"/><path fill="${c}" ${INK} d="M12 8.2c4.6 0 7 3.1 7 6.8 0 3.3-2.5 5.3-7 5.3s-7-2-7-5.3c0-3.7 2.4-6.8 7-6.8Z"/><path fill="#f9c74f" ${INK} d="M12 11.6c2.6 0 4 1.5 4 3.4s-1.6 3-4 3-4-1.1-4-3 1.4-3.4 4-3.4Z"/>`,
  lop:c=>`<path fill="${c}" ${INK} d="M6.8 10.5C4 10.8 2.5 14.6 3.4 18.3c.3 1 1.7.9 1.9-.1l1.9-5.6M17.2 10.5c2.8.3 4.3 4.1 3.4 7.8-.3 1-1.7.9-1.9-.1l-1.9-5.6"/><path fill="${c}" ${INK} d="M12 6.4c4.6 0 7 3.1 7 6.8 0 3.3-2.5 5.3-7 5.3s-7-2-7-5.3c0-3.7 2.4-6.8 7-6.8Z"/><path fill="#f9c74f" ${INK} d="M12 9.8c2.6 0 4 1.5 4 3.4s-1.6 3-4 3-4-1.1-4-3 1.4-3.4 4-3.4Z"/>`
};
ICONS.hat=c=>`<path fill="${c}" ${INK} d="M5 16.5c.4-6 2.8-11 7.6-12.4 2.6 3 3.6 7.4 3.4 12.4Z"/><path fill="#fff6e8" ${INK} d="M3.5 16.5h17v3.6h-17Z"/><circle cx="13.5" cy="4.4" r="2" fill="#fff6e8" ${INK}/>`;
// 福袋: 口を むすんだ ふくろ
ICONS.bag=c=>`<path fill="${c}" ${INK} d="M7.2 9.2C4.6 11.4 4 14.6 4.6 17.2c.5 2.2 3.2 3.4 7.4 3.4s6.9-1.2 7.4-3.4c.6-2.6 0-5.8-2.6-8Z"/><path fill="#f3c04e" ${INK} d="M7 9.4c1.6-.9 3.2-1.2 5-1.2s3.4.3 5 1.2l-1-1.9c-1.2-.6-2.5-.8-4-.8s-2.8.2-4 .8Z"/><path fill="${c}" ${INK} d="M9.4 6.7 8.2 3.4c1.3.5 2.5.6 3.8.6s2.5-.1 3.8-.6l-1.2 3.3"/><path fill="none" stroke="#f3c04e" stroke-width="1.6" stroke-linecap="round" d="M10 14.2h4M12 12.2v4.6"/>`;
ICONS.bare=()=>`<path fill="none" stroke="#8d6d74" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="2.4 2.6" d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Z"/>`;
const lookIcon=look=>`<svg viewBox="0 0 24 24" aria-hidden="true">${(ICONS[look.icon]??ICONS.cape)(look.swatch)}</svg>`;
// お正月は サンタ帽なしの マフラーの絵
const cardSrc=id=>`./assets/piyo-outfit/cards/${window.VillageNewYear&&id==='tailor-red-scarf'?'ny-red-scarf':id}.jpg`;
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
  // Closet mode shows Piyo live above the list (like the Halloween colour potion screen): a second, scissored render
  // of just Piyo, drawn by game.js after the main frame (renderPreview).
  const prev=document.createElement('div');
  prev.id='wd-prev';prev.setAttribute('aria-label','ピヨちゃんの プレビュー');
  prev.innerHTML='<div class="wd-prev-btns"><button type="button" id="wd-front">まえ</button><button type="button" id="wd-spin">くるくる</button></div><div class="wd-prev-hint">ドラッグで まわせるよ</div>';
  modal.prepend(prev);
  main.append(modal);
  const view={rot:0,spin:false,drag:false,lx:0,cam:null};
  prev.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;view.drag=true;view.lx=e.clientX;try{prev.setPointerCapture(e.pointerId);}catch{}e.preventDefault();});
  prev.addEventListener('pointermove',e=>{if(!view.drag)return;view.rot-=(e.clientX-view.lx)*.012;view.lx=e.clientX;});
  const endDrag=()=>{view.drag=false;};
  prev.addEventListener('pointerup',endDrag);prev.addEventListener('pointercancel',endDrag);
  const spinButton=prev.querySelector('#wd-spin');
  prev.querySelector('#wd-front').addEventListener('click',()=>{view.rot=0;view.spin=false;spinButton.classList.remove('on');});
  spinButton.addEventListener('click',()=>{view.spin=!view.spin;spinButton.classList.toggle('on',view.spin);});
  const $=selector=>modal.querySelector(selector);
  let mode=null,onClose=null,note='';

  function row(look,{price,action,label,disabled,on}){
    const item=document.createElement('div');
    item.className='wd-item'+(on?' on':'');
    item.innerHTML=`<span class="wd-swatch">${look.id&&!look.noCard?`<img class="wd-thumb" src="${cardSrc(look.id)}" alt="">`:lookIcon(look)}</span><span class="wd-name"></span>`;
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

  // カルタのカード: ピヨが着た絵を ならべる（絵は assets/piyo-outfit/cards/<id>.jpg）
  function card({id,name,on,action,label}){
    const b=document.createElement('button');
    b.type='button';b.className='wd-card'+(on?' on':'');
    b.innerHTML='<img alt=""><span class="wd-card-name"></span><span class="wd-card-tag"></span>';
    const img=b.querySelector('img');
    if(id==='strawberry-hat'){
      img.style.objectFit='contain';
      img.onerror=()=>{img.style.visibility='hidden';};
      img.src=new URL('./xmas-test/assets/prizes/strawberry-hat.webp',import.meta.url).href;
    }else img.src=cardSrc(id);
    b.querySelector('.wd-card-name').textContent=name;
    b.querySelector('.wd-card-tag').textContent=label;
    b.addEventListener('click',action);
    return b;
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
      if(window.VillageNewYear){
        const open=fukubukuroOpen();
        list.append(row(FUKUBUKURO,{price:FUKUBUKURO.price,
          label:!open?'うりきれ':coins<FUKUBUKURO.price?'たりないよ':'こうかん',
          disabled:!open||coins<FUKUBUKURO.price,
          action:()=>{
            const {result,items}=buyFukubukuro();
            if(result==='ok'){
              note=`福袋を あけたら… ${items.map(look=>look.name).join(' と ')}！ 奥の カーテンの 中で きがえてみてね。`;
              hud.toast(`お正月コーデ福袋の 中身は\n${items.map(look=>look.name).join(' と\n')}！`,4200);
            }
            else if(result==='short')note='コインが たりないみたい。';
            else if(result==='soldout')note='福袋は うりきれだよ。';
            else note='いまは こうかん できなかったよ。';
            fill();
          }}));
      }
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
      const current=outfit.current(),bare=outfit.bare();
      const grid=document.createElement('div');grid.className='wd-cards';
      for(const look of ownedLooks()){
        const on=look.id===current&&!bare;
        grid.append(card({id:look.id,name:look.name,on,label:on?'きている':'きる',
          action:async()=>{
            // The screen stays open so she can try things on while watching Piyo.
            if(!await outfit.wear(look.id,{animate:true}))hud.toast('いまは きがえられなかったよ');
            fill();
          }}));
      }
      if(outfit.hatPossible())grid.append(card({id:'hat',name:'サンタぼうし',on:outfit.hatOn(),
        label:outfit.hatOn()?'かぶってる':'かぶる',action:()=>{if(!outfit.setHat(!outfit.hatOn()))hud.toast(saveWarning);fill();}}));
      if(prizes.hat){
        const possible=outfit.hatPossible(),on=possible&&outfit.berryOn();
        const hat=card({id:'strawberry-hat',name:'いちごぼうし',on,
          label:!possible?'ぬいでから':on?'かぶってる':'かぶる',action:async()=>{
            hat.disabled=true;
            if(!await outfit.setBerryHat(!on))hud.toast('いまは きがえられなかったよ');
            if(mode==='closet')fill();
          }});
        hat.disabled=!possible;grid.append(hat);
      }
      grid.append(card({id:'bare',name:'ぬぐ',on:bare,label:bare?'ぬいでるよ':'ぬぐ',
        action:()=>{outfit.setBare(true);fill();}}));
      list.append(grid);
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
    modal.classList.toggle('wd-closet',next==='closet');
    main.classList.toggle('wd-dressing',next==='closet');
    view.rot=0;view.spin=false;spinButton.classList.remove('on');
    fill();
    hud.openModal('mWardrobe');
  }
  function close(){
    if(!modal.classList.contains('on'))return;
    hud.closeModal('mWardrobe');
    modal.classList.remove('wd-closet');main.classList.remove('wd-dressing');
    const done=onClose;onClose=null;mode=null;
    done?.();
  }
  $('#wd-x').addEventListener('click',close);
  $('#wd-close').addEventListener('click',close);
  addEventListener('winter-coins',()=>{if(mode)fill();});
  addEventListener('village-prize-change',()=>{if(mode==='closet')fill();});
  outfit.onPick(()=>open('closet'));
  // Draw only Piyo into the preview box (after the main render). Everything else in the scene is hidden for this pass.
  function renderPreview(renderer,scene,player,dt){
    if(mode!=='closet'||!modal.classList.contains('on'))return;
    const r=prev.getBoundingClientRect(),cr=renderer.domElement.getBoundingClientRect();
    const w=Math.round(r.width),h=Math.round(r.height);
    if(w<30||h<30)return;
    const x=Math.round(r.left-cr.left),y=Math.round(cr.bottom-r.bottom);
    view.cam??=new T.PerspectiveCamera(28,1,.1,60);
    const cam=view.cam;cam.aspect=w/h;cam.updateProjectionMatrix();
    if(view.spin&&!view.drag)view.rot+=dt*.9;
    const gs=player.scale.x||1,f=player.rotation.y+view.rot,d=5.2*gs;
    const px=player.position.x,py=player.position.y+.82*gs,pz=player.position.z;
    cam.position.set(px+Math.sin(f)*d,py+.2*gs,pz+Math.cos(f)*d);cam.lookAt(px,py,pz);
    const hidden=[];
    scene.children.forEach(o=>{if(o!==player&&!o.isLight&&o.visible){o.visible=false;hidden.push(o);}});
    const bg=scene.background,fog=scene.fog,color=new T.Color(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(color);scene.background=null;scene.fog=null;
    renderer.setScissorTest(true);renderer.setScissor(x,y,w,h);renderer.setViewport(x,y,w,h);
    renderer.setClearColor(window.__cardBg??0x3a2a52,1);renderer.clear();
    renderer.render(scene,cam);
    renderer.setScissorTest(false);
    const size=renderer.getSize(new T.Vector2());renderer.setViewport(0,0,size.x,size.y);
    renderer.setClearColor(color,alpha);
    scene.background=bg;scene.fog=fog;hidden.forEach(o=>{o.visible=true;});
  }
  return {
    renderPreview,
    openShop:done=>open('shop',done),
    openCloset:done=>open('closet',done),
    // もちもの（あそびかた）の1行
    summary:()=>{
      const have=ownedLooks().length,all=LOOKS.length;
      return `${have}着 もっているよ（ぜんぶで ${all}着）`;
    }
  };
}
