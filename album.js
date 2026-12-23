// Photo album (IndexedDB: thumbnails + full images, newest 60, favourites kept), ported from the Halloween 2026 game.
const $ = id => document.getElementById(id);
import {CARDS,albumCard,earnedCards,markImported} from './flight-prizes.js';
const MAX=60;
const isCard=m=>m.kind==='popcard'||m.type==='popcard';
const SEASON=window.VillageNewYear?window.VillageNewYear.season??'newyear':'christmas';
const SEASON_NAMES={halloween:'ハロウィン',christmas:'クリスマス',newyear:'お正月',valentine:'バレンタイン',easter:'イースター'};
const isFortune=m=>m.kind==='omikuji'; // 大吉のカード（shogatsu/omikuji.js）。写真の枚数には数えない
const seasonPhoto=m=>m.season===SEASON&&!isCard(m)&&!isFortune(m);
// iPhone / iPad only put a picture into Photos through the share sheet ("画像を保存"); others download it.
const SHARE_SAVE=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

export function createAlbum({toast,openModal,closeModal}) {
  const A={list:[]};
  const album=window.SeasonAlbumStore.create();
  let filter='all',current=null,delArmed=false;
  const ready=album.list().then(loaded=>{
    A.list=window.SeasonAlbumStore.merge(loaded,A.list);
    if($('mAlbumList').classList.contains('on'))render();
  });

  const thumb=url=>new Promise(res=>{
    const im=new Image();
    im.onload=()=>{const w=240,h=Math.round(w*im.naturalHeight/im.naturalWidth),c=document.createElement('canvas');c.width=w;c.height=h;
      c.getContext('2d').drawImage(im,0,0,w,h);res(c.toDataURL('image/jpeg',.8));};
    im.onerror=()=>res(null);im.src=url;
  });
  // Import outside add(): a card is a keepsake, never a new photo or a reason to prune photos.
  // IDB is authoritative even if a localStorage marker is missing or stale. The deterministic
  // key is also safe on browsers without Web Locks, where put() still upserts a single row.
  let importing=false,again=false;
  async function importCards(){
    if(importing){again=true;return;}
    importing=true;
    try{
      await ready;
      const incoming=earnedCards().filter(c=>!A.list.some(m=>m.id===c.albumId));
      if(!incoming.length)return;
      const commit=async()=>{
        const saved=await album.list();
        for(const c of incoming){
          const existing=saved.find(m=>m.id===c.albumId);
          if(existing){A.list=window.SeasonAlbumStore.merge([existing],A.list);continue;}
          const meta={id:c.albumId,season:'christmas',kind:'popcard',type:'popcard',ts:c.ts,thumb:c.front};
          if(!await album.put(meta,c.front))continue;
          A.list=window.SeasonAlbumStore.merge([meta],A.list);
          markImported(c);
        }
      };
      if(navigator.locks?.request)await navigator.locks.request(CARDS,commit);
      else await commit();
      if($('mAlbumList').classList.contains('on'))render();
    }catch{ /* A blocked database or unavailable lock must not break the photo album. */ }
    finally{importing=false;if(again){again=false;void importCards();}}
  }
  void importCards();
  addEventListener('pageshow',e=>{if(e.persisted)void importCards();});
  addEventListener('storage',e=>{if(e.key===CARDS)void importCards();});

  async function add(url,kind){
    await ready;
    const id=SEASON+':'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),t=await thumb(url);
    if(!t)return null;
    const meta={id,season:SEASON,kind:kind||'free',ts:Date.now(),thumb:t};
    if(!await album.put(meta,url))return null;
    A.list.unshift(meta);
    while(A.list.filter(seasonPhoto).length>MAX){ // drop the oldest picture that is not a favourite
      let k=-1;for(let i=A.list.length-1;i>=0;i--)if(seasonPhoto(A.list[i])&&!A.list[i].fav){k=i;break;}
      if(k<0)break;album.remove(A.list.splice(k,1)[0].id);
    }
    if($('mAlbumList').classList.contains('on'))render();
    return id;
  }
  // 同じ名前なら 1枚だけ のこす記念のカード（大吉のカード）
  async function keep(name,url,kind){
    await ready;
    const id=SEASON+':'+name;
    if(A.list.some(m=>m.id===id))return id;
    const t=await thumb(url);if(!t)return null;
    const meta={id,season:SEASON,kind,ts:Date.now(),thumb:t};
    if(!await album.put(meta,url))return null;
    A.list.unshift(meta);
    if($('mAlbumList').classList.contains('on'))render();
    return id;
  }
  async function replace(id,url){ // the frame was switched on/off after the shot
    const t=await thumb(url),m=A.list.find(q=>q.id===id);
    if(!t||!m||isCard(m)||!await album.put({...m,thumb:t},url))return false;
    m.thumb=t;
    if($('mAlbumList').classList.contains('on'))render();
    return true;
  }
  async function save(src){
    try{
      const b=await (await fetch(src)).blob(),f=new File([b],'usapon-winter-'+Date.now()+'.jpg',{type:'image/jpeg'});
      if(SHARE_SAVE&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return;}
      const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();
      toast('「ダウンロード」に ほぞんしたよ');setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
    }catch(e){if(e&&e.name==='AbortError')return;toast('保存できなかったよ\n画像を長押ししてね');}
  }

  function render(){
    $('albumChips').querySelectorAll('.ach').forEach(b=>{
      const selected=b.dataset.f===filter;
      b.classList.toggle('on',selected);b.setAttribute('aria-pressed',String(selected));
    });
    const vis=A.list.filter(m=>filter==='all'||(filter==='fav'?!!m.fav:m.season===filter));
    const grid=$('albumGrid');grid.textContent='';
    const tip=$('albumPhotos')?.querySelector('.small');
    if(tip&&A.list.some(isCard))tip.textContent='写真は 季節ごとに60まいまで。★と とびだすカードは のこるよ。';
    for(const m of vis){
      const b=document.createElement('button');b.type='button';b.className='at';b.dataset.id=m.id;
      const im=document.createElement('img'),card=isCard(m)&&albumCard(m.id);
      if(card){
        im.alt=card.name+'の とびだすカード';im.src=card.front;
        im.style.cssText='box-sizing:border-box;object-fit:contain;background:linear-gradient(#fffdf5,#ffe7c6);padding:4% 4% 22%';
        b.style.border='2px solid #e7b85d';
        const tag=document.createElement('span');tag.textContent='とびだすカード';
        tag.style.cssText='position:absolute;bottom:0;left:0;right:0;background:#fff1d8;color:#843744;white-space:nowrap;font-size:10.5px;font-weight:800;line-height:1.7';
        b.append(im,tag);
      }else{
        im.alt=isFortune(m)?'大吉のカード':SEASON_NAMES[m.season]+'の写真';im.src=m.thumb;b.append(im);
      }
      if(m.fav){const i=document.createElement('i');i.textContent='★';b.append(i);}
      grid.append(b);
    }
    $('albumEmpty').hidden=vis.length>0;
  }
  function setFav(on){$('btnAlbumFav').textContent=(on?'★':'☆')+' お気に入り';}
  function setDel(armed){delArmed=armed;const b=$('btnAlbumDel');b.classList.toggle('armed',armed);b.textContent=armed?'ほんとうに？':'ゴミ箱';}
  let openingCard=false;
  async function show(id){
    const m=A.list.find(q=>q.id===id);if(!m)return;
    if(isCard(m)){
      const card=albumCard(id);
      if(openingCard||!card)return;
      openingCard=true;
      try{
        // This renderer has no game bootstrap or save handling. Load only for an earned card.
        const {openPopCard}=await import('./xmas-test/pop-card.js?v=22');
        if(!$('mAlbumList').classList.contains('on'))return;
        installCardStyle();
        openPopCard(card,{onClose:()=>{openModal('mAlbumList');$('albumGrid').querySelector('[data-id="'+id+'"]')?.focus();}});
        closeModal('mAlbumList');
        document.querySelector('.xc-view .xc-flip')?.focus();
      }catch{toast('カードを よみこめなかったよ');}
      finally{openingCard=false;}
      return;
    }
    const url=await album.full(id);if(!url){toast('写真をよみこめなかったよ');return;}
    current=id;setDel(false);setFav(m.fav);
    const d=new Date(m.ts);
    $('albumCap').textContent=SEASON_NAMES[m.season]+(isFortune(m)?'の 大吉カード':m.kind==='selfie'?'の じどり':'の 写真')+'　'+d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate();
    $('albumImg').src=url;closeModal('mAlbumList');openModal('mAlbum');
  }
  const back=()=>{closeModal('mAlbum');render();openModal('mAlbumList');};
  $('album-button').addEventListener('click',()=>{render();openModal('mAlbumList');void importCards();});
  $('btnAlbumListClose').addEventListener('click',()=>closeModal('mAlbumList'));
  for(const [value,label] of window.SeasonAlbumStore.tabs){
    const button=document.createElement('button');button.type='button';button.className='ach';
    button.dataset.f=value;button.textContent=label;$('albumChips').append(button);
  }
  $('albumChips').addEventListener('click',e=>{const b=e.target.closest('.ach');if(b){filter=b.dataset.f;render();}});
  $('albumGrid').addEventListener('click',e=>{const b=e.target.closest('.at');if(b)show(b.dataset.id);});
  $('btnAlbumClose').addEventListener('click',back);
  $('btnAlbumSave').addEventListener('click',()=>save($('albumImg').src));
  $('btnAlbumFav').addEventListener('click',async event=>{
    const m=A.list.find(q=>q.id===current);if(!m)return;
    const button=event.currentTarget,fav=!m.fav;
    button.disabled=true;
    if(await album.put({...m,fav})){
      m.fav=fav;
      if(current===m.id)setFav(fav);
      if($('mAlbumList').classList.contains('on'))render();
    }else toast('お気に入りを保存できませんでした');
    button.disabled=false;
  });
  $('btnAlbumDel').addEventListener('click',()=>{
    if(!delArmed){setDel(true);return;}
    const k=A.list.findIndex(q=>q.id===current);if(k>=0)A.list.splice(k,1);
    album.remove(current);current=null;back();toast('写真をけしたよ');
  });
  return {add,keep,replace,save,count:()=>A.list.length};
}

// Only the card/viewer rules. Never include the game stylesheet in the village.
function installCardStyle(){
  if(document.getElementById('village-card-style'))return;
  const style=document.createElement('style');style.id='village-card-style';
  style.textContent=`
.xc-card { --w:min(78vw,46vh,380px,max(120px,75vh - 138px)); width:var(--w); aspect-ratio:3/4; perspective:1100px; touch-action:none; cursor:grab; -webkit-user-select:none; user-select:none; }
.xc-card:active { cursor:grabbing; }
.xc-inner { position:relative; width:100%; height:100%; transform-style:preserve-3d; }
.xc-face { position:absolute; inset:0; border-radius:calc(var(--w)*.06); -webkit-backface-visibility:hidden; backface-visibility:hidden; transform-style:preserve-3d; }
.xc-front { box-shadow:0 18px 40px #0008, 0 0 0 1px #fff5; overflow:hidden;
  background:linear-gradient(125deg,#f8e2a6 0%,#d9a64e 18%,#fff3cc 34%,#cf9a45 52%,#f6dc9a 68%,#c28a3a 84%,#f3d48c 100%); background-size:240% 240%; }
.xc-panel { position:absolute; inset:2.6%; border-radius:calc(var(--w)*.045); box-shadow:inset 0 0 0 1px #b07a2e, 0 0 0 1px #fff6;
  background:radial-gradient(circle at 20% 15%,#fffdf6,#fbefd9 60%,#f4e0bf); }
.xc-panel::after { content:''; position:absolute; inset:2%; border-radius:calc(var(--w)*.035); border:1px dashed #d4ae6c99; }
.xc-window { position:absolute; left:6.5%; right:6.5%; top:5.4%; bottom:19.5%; border-radius:calc(var(--w)*.035); overflow:hidden; background:#fbe7cc;
  box-shadow:0 0 0 calc(var(--w)*.008) #e0b263, 0 0 0 calc(var(--w)*.014) #fff3d4, inset 0 0 calc(var(--w)*.05) #9a5a2a55; transform:translateZ(0); }
.xc-window { perspective:calc(var(--w) * 1.6); }
.xc-scene { position:absolute; inset:0; transform-style:preserve-3d; }
.xc-bgl,.xc-fgl { position:absolute; inset:0; transform-style:preserve-3d; pointer-events:none; }
.xc-bgl img,.xc-fgl img,.xc-window canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.xc-bgl img { object-fit:cover; }
.xc-fgl img { object-fit:fill; }
.xc-holo { position:absolute; inset:0; mix-blend-mode:color-dodge; opacity:.18; pointer-events:none;
  background:linear-gradient(115deg,transparent 20%,#ff8fb8 35%,#ffe08a 45%,#8fe3ff 55%,#c79bff 65%,transparent 80%); background-size:250% 250%; }
.xc-pop { position:absolute; left:4%; right:4%; bottom:5%; height:84%; display:flex; align-items:flex-end; justify-content:center; pointer-events:none; }
.xc-pop img { position:relative; max-width:100%; max-height:100%; object-fit:contain;
  filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 5px #fff6d8) drop-shadow(0 6px 6px #7a4a2a44); }
.xc-shadow { position:absolute; left:14%; right:14%; bottom:-3%; height:12%; border-radius:50%; background:radial-gradient(#8a5a3a55,#8a5a3a00 70%); }
.xc-plate { position:absolute; left:6.5%; right:6.5%; top:82.3%; bottom:4.6%; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; color:#7a4a3a; }
.xc-plate b { display:block; font-family:'Snell Roundhand','Segoe Script','Brush Script MT',Georgia,serif; font-style:italic; font-weight:700; font-size:calc(var(--w)*.066); color:#c23a46; line-height:1; text-shadow:0 1px 0 #fff; }
.xc-plate span { display:block; margin-top:2%; font-size:calc(var(--w)*.032); font-weight:800; letter-spacing:.08em; color:#a0784e; }
.xc-plate::before,.xc-plate::after { content:''; position:absolute; top:22%; width:calc(var(--w)*.09); height:calc(var(--w)*.06);
  background:radial-gradient(circle at 70% 70%,#d83a44 0 18%,transparent 19%),radial-gradient(circle at 45% 80%,#d83a44 0 16%,transparent 17%),
    radial-gradient(ellipse 40% 22% at 35% 40%,#4f8a4e 0 98%,transparent 100%),radial-gradient(ellipse 40% 22% at 70% 35%,#3f7a42 0 98%,transparent 100%); }
.xc-plate::before { left:2%; } .xc-plate::after { right:2%; transform:scaleX(-1); }
.xc-shine { position:absolute; inset:0; border-radius:inherit; pointer-events:none; mix-blend-mode:soft-light; }
.xc-back { transform:rotateY(180deg); padding:9% 9% 7%; box-sizing:border-box; display:flex; flex-direction:column; color:#5a3438; text-align:left;
  background:repeating-linear-gradient(0deg,#fff9eb 0 calc(var(--w)*.085 - 1px),#ecd9bf calc(var(--w)*.085 - 1px) calc(var(--w)*.085)), #fff9eb;
  border:calc(var(--w)*.022) solid #f3d58e; box-sizing:border-box; box-shadow:0 18px 40px #0008; }
.xc-stamp { position:absolute; right:7%; top:6%; width:18%; aspect-ratio:4/5; background:#fffef6; padding:1%; border:1px dashed #dc8b87; box-sizing:border-box; transform:rotate(4deg); }
.xc-stamp img { display:block; width:100%; height:100%; object-fit:contain; }
.xc-to { margin:4% 23% 7% 0; font-size:calc(var(--w)*.06); font-weight:900; }
.xc-note { margin:0; white-space:pre-line; font-size:calc(var(--w)*.048); line-height:1.55; font-weight:700; }
.xc-from { margin:5% 0 2%; text-align:right; font-size:calc(var(--w)*.042); font-weight:800; color:#a83d47; }
.xc-view .book-strip { box-sizing:border-box; display:grid; grid-template-columns:62% 38%; align-items:end; width:100%; aspect-ratio:1.65; margin-top:auto; padding:1.5%; border-radius:8% 8% 5% 5%; background:linear-gradient(#f8f0dd,#f8f0dd 66%,#eee2c8 67%,#f6ead1); overflow:hidden; }
.xc-view .book-strip-house { display:block; place-self:center; width:100%; height:100%; max-height:none; object-fit:contain; mix-blend-mode:multiply; grid-area:1/1; }
.xc-view .book-strip-house[hidden] { display:none; }
.xc-view .book-strip-crew { display:flex; align-items:end; justify-content:center; height:100%; grid-area:1/2; padding:0 2% 8% 0; box-sizing:border-box; }
.xc-view .book-strip-crew img { width:60%; height:78%; max-height:none; object-fit:contain; object-position:center bottom; filter:drop-shadow(1px 2px 1px #854f3b32); }
.xc-view .book-strip-crew img:first-child { z-index:1; width:50%; height:64%; margin-right:-9%; }
.xc-view { position:fixed;z-index:40;flex-direction:column;gap:10px; overflow:hidden;
  background:radial-gradient(ellipse 80% 60% at 50% 38%,#3a3f7a 0%,#232652 45%,#12132e 100%); }
.xc-fall { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.xc-glow { position:absolute; left:50%; top:42%; width:min(130vw,90vh); aspect-ratio:1; transform:translate(-50%,-50%); border-radius:50%; pointer-events:none;
  background:radial-gradient(circle,#ffe7b066 0%,#ffcf8a22 35%,#ffcf8a00 65%); }
.xc-stage { position:relative; display:grid; place-items:center; }
.xc-hint { margin:0; color:#fff9ebcc; font-size:13px; font-weight:700; letter-spacing:.06em; }
.xc-btns { position:relative;display:flex; flex-wrap:wrap; justify-content:center; gap:8px; }
.xc-btns button { min-height:44px; padding:0 18px; border-radius:22px; font-weight:800; font-size:14px; border:1px solid #ffffff55; background:#ffffff1a; color:#fff9eb; }
.xc-btns .xc-close { background:#f8ead4; color:#563a43; border-color:#fff4df; }
.xc-back { display:grid; grid-template-columns:minmax(0,1fr) 20%; grid-template-rows:auto auto auto minmax(0,1fr); column-gap:6%; row-gap:2%; align-content:stretch; }
.xc-back .xc-stamp { position:relative; inset:auto; grid-area:1/2; width:100%; padding:6%; align-self:start; }
.xc-back .xc-to { grid-area:1/1; align-self:center; margin:0; }
.xc-back .xc-note { grid-area:2/1/3/3; margin:0; font-size:calc(var(--w)*.045); }
.xc-back .xc-from { grid-area:3/1/4/3; margin:0; }
.xc-back .book-strip { grid-area:4/1/5/3; align-self:end; margin:0; min-height:0; max-height:100%; }
.xc-view .xc-btns [hidden] {display:none;}
.xc-view .xc-btns button {white-space:nowrap;}
@media(max-height:450px){.xc-view{gap:4px;padding:3px}.xc-view .xc-hint{display:none}}
`;
  document.head.append(style);
}
