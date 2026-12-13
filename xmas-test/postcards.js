import {fillBookStrip} from './house-postcard-photo.js?v=17';
// お礼の はがき: each Santa taken home gives Piyo a picture postcard (front = the picture on that
// house's sign, back = a photo of the house and her short thank-you note).
// The album gets a "クリスマスのはがき" page with one slot per Santa.
// (The papercraft ending movie, once made, is to be replayable from this page.)
// Saved in localStorage (usapon-winter-postcards-v1: {santaId: time}); はじめからやり直す clears it.
// Test: ?postcards shows every card, ?postcards=3 the first three (only on screen, nothing is saved).
const $ = id => document.getElementById(id);
const KEY='usapon-winter-postcards-v1';

const THANKS='おてつだいしてくれて ありがとう。\nメリークリスマス！';
const dateText=ts=>{const d=new Date(ts);return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate();};

function placeholder(name){
  const c=document.createElement('canvas');c.width=512;c.height=723;
  const g=c.getContext('2d');
  g.fillStyle='#fbf1df';g.fillRect(0,0,512,723);
  g.strokeStyle='#e2c7a6';g.lineWidth=7;g.setLineDash([22,16]);g.strokeRect(34,34,444,655);g.setLineDash([]);
  g.fillStyle='#f2b8c0';g.beginPath();
  for(let k=0;k<10;k++){const r=k%2?36:84,a=-Math.PI/2+k*Math.PI/5;g.lineTo(256+r*Math.cos(a),300+r*Math.sin(a));}
  g.closePath();g.fill();
  g.fillStyle='#8a5a4a';g.textAlign='center';g.font='bold 40px sans-serif';
  name.replace('のお家の','のお家の\n').split('\n').forEach((line,i)=>g.fillText(line,256,470+i*52));
  g.font='30px sans-serif';g.fillStyle='#b08876';g.fillText('え を じゅんびちゅう',256,610);
  return c.toDataURL('image/jpeg',.85);
}

export function createPostcards({hud,definitions,isHome,housePhoto=()=>'',canOpen=()=>true,canAnnounce=()=>true,canReplayEnding=()=>false,onReplayEnding=null}){
  const pictures=new Map();
  const front=d=>{if(!pictures.has(d.id))pictures.set(d.id,d.picture?new URL(d.picture,import.meta.url).href:placeholder(d.name));return pictures.get(d.id);};
  const params=new URLSearchParams(location.search);
  const preview=params.has('postcards');
  let got={};
  if(preview){
    const n=Math.min(definitions.length,Number(params.get('postcards'))||definitions.length);
    definitions.slice(0,n).forEach((d,i)=>{got[d.id]=Date.now()-(n-i)*864e5;});
  }else{
    try{got=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{got={};}
  }
  const save=()=>{if(preview)return true;try{localStorage.setItem(KEY,JSON.stringify(got));return true;}catch{return false;}};
  const count=()=>definitions.filter(d=>got[d.id]).length;
  const complete=()=>definitions.length>0&&count()>=definitions.length;
  // Saves from before the postcards: Santas already home get theirs quietly.
  if(!preview){
    let changed=false;
    for(const d of definitions)if(!got[d.id]&&isHome(d.id)){got[d.id]=Date.now();changed=true;}
    if(changed)save();
  }

  // ---- album page ----
  let page='photos',current=null,flipped=false;
  function setPage(p){
    page=p;
    $('albumPhotos').hidden=p!=='photos';$('albumPostcards').hidden=p!=='postcards';
    $('albumPages').querySelectorAll('button').forEach(b=>{const on=b.dataset.page===p;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));});
    if(p==='postcards')render();
  }
  function render(){
    $('postcardCount').textContent=count()+'/'+definitions.length;
    const grid=$('postcardGrid');grid.textContent='';
    definitions.forEach((d,i)=>{
      const b=document.createElement('button');b.type='button';b.className='pc-slot';b.dataset.id=d.id;
      if(got[d.id]){
        const im=document.createElement('img');im.src=front(d);im.alt=d.name+'の はがき';b.append(im);
      }else{
        b.classList.add('locked');b.disabled=true;b.setAttribute('aria-label','まだ もらっていない はがき');
        const q=document.createElement('span');q.textContent='？';b.append(q);
        const n=document.createElement('small');n.textContent=String(i+1);b.append(n);
      }
      grid.append(b);
    });
    const replayBtn=$('btnPostcardsEnding');
    if(replayBtn)replayBtn.hidden=!(onReplayEnding&&canReplayEnding());
  }
  $('btnPostcardsEnding')?.addEventListener('click',()=>{
    if(!onReplayEnding||!canReplayEnding())return;
    hud.closeModal('mAlbumList');
    onReplayEnding();
  });
  $('albumPages').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setPage(b.dataset.page);});
  $('album-button').addEventListener('click',()=>setPage(page));
  $('postcardGrid').addEventListener('click',e=>{const b=e.target.closest('.pc-slot');if(b&&!b.disabled)show(b.dataset.id);});

  // ---- one card, front and back ----
  function back(id){
    const box=$('postcardBack');box.textContent='';box.className='pc-face pc-back';
    const d=definitions.find(q=>q.id===id);
    const stamp=document.createElement('div');stamp.className='pc-stamp';
    const im=document.createElement('img');im.alt='';im.src=front(d);stamp.append(im);
    const h=document.createElement('p');h.className='pc-to';h.textContent='ピヨちゃんへ';
    const p=document.createElement('p');p.className='pc-note';p.textContent=THANKS;
    const f=document.createElement('p');f.className='pc-from';f.textContent='いちごサンタより';
    const illustration=document.createElement('div');illustration.className='book-strip';
    illustration.innerHTML='<img class="book-strip-house" alt="" hidden><div class="book-strip-crew"><img alt="ピヨちゃん"><img alt="いちごサンタ"></div>';
    box.append(stamp,h,p,f,illustration);
    fillBookStrip(illustration,d,housePhoto);
  }
  async function show(id){
    current=id;flipped=false;$('postcardCard').classList.remove('flip');
    const d=definitions.find(q=>q.id===id);
    $('postcardFront').src=front(d);
    $('postcardFront').alt=d.name+'の はがき';
    back(id);
    $('postcardCap').textContent=d.name+'の はがき'+'　'+dateText(got[id]);
    hud.closeModal('mAlbumList');hud.openModal('mPostcard');
  }
  const flip=()=>{flipped=!flipped;$('postcardCard').classList.toggle('flip',flipped);};
  $('postcardCard').addEventListener('click',flip);
  $('btnPostcardFlip').addEventListener('click',flip);
  $('btnPostcardClose').addEventListener('click',()=>{hud.closeModal('mPostcard');setPage('postcards');hud.openModal('mAlbumList');});

  // ---- the "GET" banner after a Santa is home ----
  const banner=$('postcardGet');let bannerTimer=0,pendingBanners=0;
  function announce(id,title,delay){
    pendingBanners++;
    const tryShow=()=>{
      if(!canAnnounce()||hud.anyModal()||document.querySelector('#toast.on,#missionGet.on,#hint-box.on')){
        setTimeout(tryShow,400);return;
      }
      pendingBanners--;
      const d=definitions.find(q=>q.id===id);
      if(!d)return;
      banner.querySelector('b').textContent=title;
      banner.querySelector('em').textContent=d.name;
      const img=banner.querySelector('img');
      img.src=front(d);
      banner.dataset.id=id;banner.hidden=false;
      requestAnimationFrame(()=>banner.classList.add('on'));
      window.WinterAudio?.sfx?.('letter');
      clearTimeout(bannerTimer);bannerTimer=setTimeout(hideBanner,5200);
    };
    setTimeout(tryShow,delay);
  }
  function hideBanner(){banner.classList.remove('on');setTimeout(()=>{if(!banner.classList.contains('on'))banner.hidden=true;},400);}
  banner.addEventListener('click',()=>{
    const id=banner.dataset.id;hideBanner();
    if(hud.anyModal()||!canOpen())return;
    setPage('postcards');show(id);
  });

  function give(id){
    if(!definitions.some(d=>d.id===id))return;
    const first=!got[id];
    if(first)got[id]=Date.now();
    if(first&&!save())setTimeout(()=>hud.toast('このブラウザでは はがきを保存できませんでした'),3500);
    if(first)announce(id,'「ありがとう！」の はがき GET！',900);
  }
  return {give,count,total:()=>definitions.length,complete,announcing:()=>pendingBanners>0||!banner.hidden,show:id=>{setPage('postcards');show(id);},announce};
}
