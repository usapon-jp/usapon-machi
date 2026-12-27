// お城の中の 画面のボタン。村（../index.html・hud.js・photo.js・camera-rig.js・album.js）と 同じ部品を そのまま使う。
// 村の画面を なおすと、お城も いっしょに なおる。スティック（杖）と ほうき・地図は 室内では 出さない。
import {T,coarse} from './kit.js';
import {audio} from './audio.js';
const $=id=>document.getElementById(id);
const PARTS=['nav.village-chips','header','#joystick','#tbtns','#photoBtn','#camUI','#hint-box','#toast','#flash','#mPhoto','#mAlbumList','#mAlbum','#mMenu'];
const DROP=['#mission-button','#pwa-install','#albumPages','#albumPostcards','#menu-broom-style','#btnWinterReset','#btnEndingReplay'];
const ICON={
  outfit:'<path d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Zm0 0c.6 2.1 1.9 3.2 4 3.2s3.4-1.1 4-3.2"/>',
  heart:'<path d="M12 20C5 15 3 11.500 3 8.500 3 5.500 5.200 4 7.300 4 9.500 4 11.200 5.400 12 7.200 12.800 5.400 14.500 4 16.700 4 18.800 4 21 5.500 21 8.500 21 11.500 19 15 12 20z"/>',
  box:'<path d="M3.5 9h17v4h-17zM5 13h14v8H5zM12 9v12M12 9c-1.5-3.5-5.5-4.5-6-2s3.5 2 6 2c2.5 0 6.5.5 6-2s-4.5-1.5-6 2"/>'};

// 村のCSSは #game の中だけに きかせる（:where なので 強さは 変わらない）
const split=s=>{const out=[];let d=0,c='';for(const ch of s){if(ch==='('||ch==='[')d++;if(ch===')'||ch===']')d--;if(ch===','&&!d){out.push(c);c='';}else c+=ch;}out.push(c);return out.map(x=>x.trim());};
const scope=list=>{for(const r of list){if(r.selectorText){
  const to=split(r.selectorText).map(q=>q===':root'?'#game':/^(html|body)$/.test(q)?null:/^(body[.:]|#game|\.santa-|\.mk-)/.test(q)?q:':where(#game) '+q).filter(Boolean);if(to.length)r.selectorText=to.join(',');}
  else if(r.cssRules&&r.media)scope(r.cssRules);}};
async function styles(){
  const css=await Promise.all(['style.css','hud.css','village-ui.css'].map(f=>fetch(new URL('../'+f,import.meta.url)).then(r=>r.text())));
  for(const text of css){const s=document.createElement('style');document.head.append(s);s.textContent=text;scope(s.sheet.cssRules);}
  const s=document.createElement('style');s.textContent=`
  #game{position:fixed;inset:0;width:auto;height:auto;background:none;pointer-events:none;isolation:isolate;color:#fff9eb}:where(#game)>*{pointer-events:auto}
  #game .modal{pointer-events:auto}#game header{left:calc(60px + env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top))}#game header p{margin-top:2px}#game header{text-shadow:0 0 3px #3d1524,0 1px 3px #3d1524,0 0 10px #3d1524}
  #castle-exit{position:absolute;top:max(12px,env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));width:38px;height:38px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;border-radius:50%;background:#0004;border:1px solid #fff6;color:#fff}
  #castle-exit svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
  #game.resting :is(nav,#joystick,#tbtns,#photoBtn,#hint-box){display:none}body.cammode #castle-exit{display:none}
  #toast,#hint-box{z-index:12}#albumChips{display:flex}`;
  document.head.append(s);
}
export async function createPad({stage,me,scene,name}){
  // アルバムは 村のバレンタインと 同じ所に しまう
  document.documentElement.dataset.season='valentine';window.VillageNewYear??={season:'valentine'};
  const [html]=await Promise.all([fetch(new URL('../index.html',import.meta.url)).then(r=>r.text()),styles(),
    new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL('../season-album-store.js',import.meta.url).href;s.onload=ok;s.onerror=no;document.head.append(s);})]);
  const town=new DOMParser().parseFromString(html,'text/html'),game=document.createElement('main');game.id='game';game.setAttribute('aria-label',name);
  game.append(document.adoptNode(town.querySelector('#mk-camera').closest('svg')));
  for(const q of PARTS){const e=town.querySelector(q);if(!e)throw new Error('村の画面に ない: '+q);game.append(document.adoptNode(e));}
  for(const q of DROP)game.querySelector(q)?.remove();
  const exit=document.createElement('button');exit.id='castle-exit';exit.type='button';exit.setAttribute('aria-label','村へ もどる');exit.innerHTML='<svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.500 7"/></svg>';game.append(exit);
  document.body.append(game);
  game.querySelector('h1').textContent=name;$('place').textContent='ようこそ';$('menu-santa-count').previousElementSibling.textContent='おそろいの お洋服';
  game.querySelectorAll('.hp p').forEach(p=>{if(/ほうき/.test(p.textContent))p.remove();else if(/どうぐ/.test(p.textContent))p.innerHTML='<b>右下のボタン</b> ダッシュ・ジャンプ・カメラ';});
  const notes=game.querySelectorAll('.menu-qa>.small');notes[0].innerHTML='右上の <b>電球</b> を押すと、つぎに できることの ヒントが出ます。肖像画は タップすると 大きく見られます。';notes[1].textContent='とった写真は「アルバム」に のこります。村の写真と いっしょに 見られます。';

  const [{createHud},{createCameraRig},{createAlbum},{createPhoto},{createCamEffects}]=await Promise.all(['hud','camera-rig','album','photo','cam-effects'].map(f=>import(`../${f}.js`)));
  const hud=createHud({coarse}),pad={hud,game,exit,lock:()=>true,blocks:()=>false,floor:()=>0,ground:()=>-99};
  const rig=pad.rig=createCameraRig({camera:stage.camera,canvas:stage.canvas,player:me.root,body:me.body,coarse,
    isBlocked:(x,y,z,p)=>pad.blocks(x,y,z,p),groundHeight:(x,z)=>pad.ground(x,z),walkHeight:()=>pad.floor(),blocked:()=>hud.anyModal()||pad.lock()});
  rig.dist=coarse?8.6:7.4;rig.pitch=.3;
  const album=createAlbum(hud),photo=pad.photo=createPhoto({renderer:stage.renderer,scene,camera:stage.camera,rig,hud,album,coarse,resize:()=>stage.size()});
  const fx=createCamEffects({scene,camera:stage.camera,rig,player:me.root,toast:hud.toast,shoot:photo.shoot,live:()=>!hud.anyModal()});photo.setFx(fx);pad.fx=fx;

  // 音: 村と同じ「せってい」の つまみ
  const range=$('bgm-volume'),mute=$('bgm-mute'),show=()=>{range.value=Math.round(audio.volume*100);mute.textContent=audio.on?'けす':'つける';mute.setAttribute('aria-label',audio.on?'BGMをけす':'BGMをつける');};show();
  range.addEventListener('input',()=>{audio.wake();audio.volume=range.value/100;});range.addEventListener('change',()=>range.blur());mute.addEventListener('click',()=>{audio.toggle();show();});

  // もちもの
  pad.setBag=read=>hud.setMenuOpen(()=>{const {done,total,note,items}=read();$('menu-santa-count').textContent=`${done} / ${total}`;$('menu-santa-note').textContent=note;
    $('menu-santa-dots').innerHTML=Array.from({length:total},(_,i)=>`<i class="${i<done?'on':''}"></i>`).join('');
    const list=$('menu-item-list');list.textContent='';for(const i of items){const b=document.createElement('button');b.type='button';b.className='menu-item'+(i.owned?'':' locked');b.disabled=!i.owned;
      b.innerHTML=`<span class="menu-item-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[i.icon]}</svg></span><span class="menu-item-body"><span class="menu-item-name">${i.owned?i.name:'？？？'}</span><span class="menu-item-sub">${i.owned?i.sub:i.where}</span></span>${i.owned?`<span class="menu-item-chev">${i.chev}</span>`:''}`;
      if(i.owned)b.onclick=()=>{hud.closeModal('mMenu');i.go();};list.append(b);}});
  let timer=0;pad.hint=(text,ms=7000)=>{const b=$('hint-box');$('hint-text').textContent=text;b.classList.add('on','no-arrow');clearTimeout(timer);timer=setTimeout(()=>b.classList.remove('on'),ms);};
  pad.place=t=>{const p=$('place');if(p.textContent!==t)p.textContent=t;};
  let rest=null;pad.rest=v=>{if(v===rest)return;rest=v;game.classList.toggle('resting',v);if(v){hud.resetStick();hud.input.keys.clear();hud.input.jump=false;if(rig.camMode)photo.setCamMode(false);me.body.visible=true;}};
  return pad;
}
