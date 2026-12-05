// お礼の はがき: each Santa taken home gives Piyo a picture postcard (front = the picture on that
// house's sign, back = her thank-you note and a postmark with the house name and the date).
// The album gets a "クリスマスのはがき" page with one slot per Santa; with all of them,
// "みんなの寄せ書きはがき" arrives (later it leads into the papercraft ending).
// Saved in localStorage (usapon-winter-postcards-v1: {santaId: time}); はじめからやり直す clears it.
// Test: ?postcards shows every card, ?postcards=3 the first three (only on screen, nothing is saved).
const $ = id => document.getElementById(id);
const KEY='usapon-winter-postcards-v1';
const ALL='all';

// Keyed by the Santa id in santa-destinations.js. mark = the short name on the postmark.
const NOTES={
  letter:{mark:'緑のドア',note:'いちばん さいしょに\nみつけてくれて ありがとう！\nスティック、だいじに つかってね。'},
  gift:{mark:'くまさん',note:'くまさんも おかえりって\nよろこんでくれたよ。\nいっしょに あるけて たのしかった！'},
  books:{mark:'本屋さん',note:'すてきな 絵本の においが するね。\nとどけてくれて ありがとう！\nこんど いっしょに よもうね。'},
  lanterns:{mark:'ランタン屋',note:'ランタンの あかりみたいに\nこころが ぽかぽかだよ。\nほんとうに ありがとう！'},
  'rabbit-pair-left':{mark:'青緑の玄関',note:'ふたりの お家に\nとどけてくれて ありがとう。\nとなりの 玄関の子にも よろしくね！'},
  'rabbit-pair-right':{mark:'紫の玄関',note:'むらさきの 玄関から ありがとう！\nふたりで ピヨちゃんの\nおはなしを してるよ。'},
  bell:{mark:'鐘のお家',note:'坂の上まで いっしょに\nきてくれて ありがとう！\n鐘を ならして おいわいするね。'},
  sparrow:{mark:'すずめのお家',note:'まどべの すずめさんも\n「ちゅんちゅん ありがとう」\nって いってるよ。'},
  firewood:{mark:'薪のお家',note:'薪の お家は ぽかぽか あったかいよ。\nとどけてくれて ありがとう！\nピヨちゃんも あたたまっていってね。'}
};
const noteFor=d=>NOTES[d.id]||{mark:d.name.replace(/のお家.*$/,'').slice(0,6),note:'お家まで とどけてくれて\nほんとうに ありがとう！'};
// Short words for the 寄せ書き, one per Santa.
const SHORT={letter:'さいしょの おともだち！',gift:'くまさんと まってるね',books:'また 本屋さんで あおうね',lanterns:'あかりを ありがとう',
  'rabbit-pair-left':'ふたりで ありがとう！','rabbit-pair-right':'ふたりで ありがとう！',bell:'カランコロン♪',sparrow:'ちゅんちゅん！',firewood:'ぽかぽかを ありがとう'};
const INK=['#a8323e','#2f6b4b','#6b4a8a','#b0662a','#2b6a8a','#8a3d6b','#7a5a1e','#3d6b2f','#a8323e'];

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

export function createPostcards({hud,definitions,isHome,canOpen=()=>true}){
  const pictures=new Map();
  const front=d=>{if(!pictures.has(d.id))pictures.set(d.id,d.picture?new URL(d.picture,import.meta.url).href:placeholder(d.name));return pictures.get(d.id);};
  const params=new URLSearchParams(location.search);
  const preview=params.has('postcards');
  let got={};
  if(preview){
    const n=Math.min(definitions.length,Number(params.get('postcards'))||definitions.length);
    definitions.slice(0,n).forEach((d,i)=>{got[d.id]=Date.now()-(n-i)*864e5;});
    if(n===definitions.length)got[ALL]=Date.now();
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
    if(complete()&&!got[ALL]){got[ALL]=Date.now();changed=true;}
    if(changed)save();
  }

  // ---- album page ----
  let page='photos',current=null,flipped=false,allFront=null;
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
        const s=document.createElement('i');s.textContent=noteFor(d).mark;b.append(s);
      }else{
        b.classList.add('locked');b.disabled=true;b.setAttribute('aria-label','まだ もらっていない はがき');
        const q=document.createElement('span');q.textContent='？';b.append(q);
        const n=document.createElement('small');n.textContent=String(i+1);b.append(n);
      }
      grid.append(b);
    });
    const all=$('postcardAll');all.textContent='';
    const ok=complete()&&got[ALL];
    all.classList.toggle('locked',!ok);all.disabled=!ok;
    if(ok){
      const im=document.createElement('img');im.alt='みんなの寄せ書きはがき';allCard().then(url=>{im.src=url;});all.append(im);
      const t=document.createElement('b');t.textContent='みんなの 寄せ書きはがき';all.append(t);
    }else{
      const t=document.createElement('b');t.textContent='？';all.append(t);
      const s=document.createElement('small');s.textContent=`はがきが ${definitions.length}まい そろうと…`;all.append(s);
    }
  }
  $('albumPages').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setPage(b.dataset.page);});
  $('album-button').addEventListener('click',()=>setPage(page));
  $('postcardGrid').addEventListener('click',e=>{const b=e.target.closest('.pc-slot');if(b&&!b.disabled)show(b.dataset.id);});
  $('postcardAll').addEventListener('click',()=>{if(got[ALL])show(ALL);});

  // ---- one card, front and back ----
  function back(id){
    const box=$('postcardBack');box.textContent='';box.className='pc-face pc-back';
    const stamp=document.createElement('div');stamp.className='pc-stamp';
    const im=document.createElement('img');im.alt='';stamp.append(im);
    const mark=document.createElement('div');mark.className='pc-mark';
    if(id===ALL){
      box.classList.add('pc-yose');
      im.src=front(definitions[0]);
      mark.innerHTML='<span>うさぽん村</span><b></b><span>みんな</span>';mark.querySelector('b').textContent=dateText(got[ALL]);
      const h=document.createElement('p');h.className='pc-to';h.textContent='ピヨちゃんへ';
      const notes=document.createElement('div');notes.className='pc-notes';
      definitions.forEach((d,i)=>{
        const n=document.createElement('span');n.textContent=SHORT[d.id]||'ありがとう！';
        n.style.color=INK[i%INK.length];n.style.setProperty('--r',(((i*37)%9)-4)+'deg');notes.append(n);
      });
      const f=document.createElement('p');f.className='pc-from';f.textContent='いちごサンタ みんなより';
      box.append(stamp,mark,h,notes,f);
      return;
    }
    const d=definitions.find(q=>q.id===id),info=noteFor(d);
    im.src=front(d);
    mark.innerHTML='<span>うさぽん村</span><b></b><span></span>';
    mark.querySelector('b').textContent=dateText(got[id]);mark.lastElementChild.textContent=info.mark;
    const h=document.createElement('p');h.className='pc-to';h.textContent='ピヨちゃんへ';
    const p=document.createElement('p');p.className='pc-note';p.textContent=info.note;
    const f=document.createElement('p');f.className='pc-from';f.textContent='いちごサンタより\n（'+d.name+'）';
    box.append(stamp,mark,h,p,f);
  }
  async function show(id){
    current=id;flipped=false;$('postcardCard').classList.remove('flip');
    const d=definitions.find(q=>q.id===id);
    $('postcardFront').src=id===ALL?await allCard():front(d);
    $('postcardFront').alt=id===ALL?'みんなの寄せ書きはがき':d.name+'の はがき';
    back(id);
    $('postcardCap').textContent=(id===ALL?'みんなの 寄せ書きはがき':d.name+'の はがき')+'　'+dateText(got[id]);
    hud.closeModal('mAlbumList');hud.openModal('mPostcard');
  }
  const flip=()=>{flipped=!flipped;$('postcardCard').classList.toggle('flip',flipped);};
  $('postcardCard').addEventListener('click',flip);
  $('btnPostcardFlip').addEventListener('click',flip);
  $('btnPostcardClose').addEventListener('click',()=>{hud.closeModal('mPostcard');setPage('postcards');hud.openModal('mAlbumList');});

  // The front of the 寄せ書き: every postcard picture on one card.
  function allCard(){
    if(allFront)return allFront;
    allFront=(async()=>{
      const c=document.createElement('canvas');c.width=512;c.height=723;
      const g=c.getContext('2d');
      g.fillStyle='#fdf3e4';g.fillRect(0,0,512,723);
      g.fillStyle='#a8323e';g.textAlign='center';g.font='bold 38px sans-serif';g.fillText('メリークリスマス！',256,72);
      const load=src=>new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=src;});
      const ims=await Promise.all(definitions.map(d=>load(front(d))));
      const cols=3,rows=Math.ceil(ims.length/cols),w=136,h=192,gx=18,top=100;
      const gy=Math.min(18,(723-top-70-rows*h)/Math.max(1,rows-1));
      ims.forEach((im,i)=>{
        const r=Math.floor(i/cols),k=i%cols,inRow=Math.min(cols,ims.length-r*cols);
        const x=256-(inRow*w+(inRow-1)*gx)/2+k*(w+gx),y=top+r*(h+gy);
        g.save();g.translate(x+w/2,y+h/2);g.rotate(((i*37)%9-4)*Math.PI/360);
        g.fillStyle='#fff';g.shadowColor='#0003';g.shadowBlur=8;g.fillRect(-w/2-5,-h/2-5,w+10,h+10);g.shadowBlur=0;
        if(im)g.drawImage(im,-w/2,-h/2,w,h);g.restore();
      });
      g.fillStyle='#2f6b4b';g.font='bold 26px sans-serif';g.fillText('ピヨちゃん ありがとう',256,700);
      return c.toDataURL('image/jpeg',.9);
    })();
    return allFront;
  }

  // ---- the "GET" banner after a Santa is home ----
  const banner=$('postcardGet');let bannerTimer=0;
  function announce(id,title,delay){
    setTimeout(()=>{
      const d=definitions.find(q=>q.id===id);
      banner.querySelector('b').textContent=title;
      banner.querySelector('em').textContent=id===ALL?'アルバムで 見てみよう':d.name;
      const img=banner.querySelector('img');
      if(id===ALL)allCard().then(url=>{img.src=url;});else img.src=front(d);
      banner.dataset.id=id;banner.hidden=false;
      requestAnimationFrame(()=>banner.classList.add('on'));
      window.WinterAudio?.sfx?.('letter');
      clearTimeout(bannerTimer);bannerTimer=setTimeout(hideBanner,5200);
    },delay);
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
    if(first){got[id]=Date.now();allFront=null;}
    let all=false;
    if(complete()&&!got[ALL]){got[ALL]=Date.now();all=true;}
    if((first||all)&&!save())setTimeout(()=>hud.toast('このブラウザでは はがきを保存できませんでした'),3500);
    if(first)announce(id,'「ありがとう！」の はがき GET！',900);
    if(all)announce(ALL,'みんなの 寄せ書きはがきが とどいたよ！',7000);
  }
  return {give,count,total:()=>definitions.length,complete,show:id=>{setPage('postcards');show(id);},announce};
}
