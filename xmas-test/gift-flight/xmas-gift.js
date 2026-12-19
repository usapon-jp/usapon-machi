import {openPopCard} from '../pop-card.js?v=22';
import {REWARD_KEYS} from './reward-keys.js';

const {cards:KEY,best:BEST_KEY}=REWARD_KEYS;
const CLEAR_AT=30;
const params=new URLSearchParams(location.search);
export const giftDayOpen=()=>params.get('xmas')!=='0';

// Strings in one place (for localization later).
export const GIFT_TEXT={
  speaker:'いちごサンタ',
  talk:['メリークリスマス！\nサンタさんから プレゼントが とどいたよ！','でも お空に ちらばっちゃったの。\nほうきで いっしょに あつめよう！'],
  talkAgain:['また いっしょに とぶ？\nカードは あと {n}まい あるよ！'],
  talkDone:['カード ぜんぶ そろったね！\nほうきで あそんでいく？'],
  go:'あつめに いく！',
  hintBanner:'ツリーの そばで いちごサンタが\nまってるよ',
  resultTitle:'あつめた ポイント',
  unit:'点',
  best:'さいこう記録',
  combo:'さいだい コンボ',
  rank:s=>s>=70?'サンタさんも びっくり！':s>=45?'すごーい！ プレゼント名人！':s>=CLEAR_AT?'やったね！ いっぱい あつまった！':'あと すこし！',
  needMore:`${CLEAR_AT}点 あつめると カードが もらえるよ`,
  pick:'すきな カードを 1まい えらんでね',
  cancelPick:'えらばずに もどる',
  saveError:'この端末に 記録を 保存できませんでした',
  cardSaveError:'カードを 保存できなかったよ。もう一度 ためすか、もどってね。',
  owned:'もってる',
  choose:'カードを えらぶ',
  retry:'もう一回やる',
  back:'プレゼントへ もどる',
  allDone:'カードは ぜんぶ そろってるよ！',
  newCard:'とびだす カード GET！',
  galleryTitle:'とびだす カード',
  galleryLead:'さわって うごかしたり、うらがえして お手紙を よんでみてね',
  galleryPlay:'ほうきで あそぶ',
  galleryLocked:'30点 あつめると、すきな カードを 1まい えらべるよ。',
  albumNote:'村の「アルバム」で いつでも 見られるよ',
  menuName:'とびだす カード',
  menuSub:(n,t)=>`あつめた カード ${n}/${t}まい`
};

const pic=f=>new URL('../assets/popcards/'+f+'.webp',import.meta.url).href;
// id = the Santa id in santa-destinations.js (plus the pair's shared sign).
export const POP_CARDS=[
  {id:'letter',name:'緑のドアのお家',front:pic('green-door')},
  {id:'gift',name:'くまさんのいるお家',front:pic('bear-house')},
  {id:'books',name:'本屋さん',front:pic('bookshop')},
  {id:'lanterns',name:'ランタン屋さん',front:pic('lantern-shop')},
  {id:'rabbit-pair-left',name:'青緑の玄関のお家',front:pic('pair-left')},
  {id:'rabbit-pair-right',name:'紫の玄関のお家',front:pic('pair-right')},
  {id:'rabbit-pair-both',name:'ふたりのお家',front:pic('pair-both')},
  {id:'firewood',name:'軒下に薪のお家',front:pic('firewood-house')},
  {id:'bell',name:'真鍮の鐘のお家',front:pic('bell-house')},
  {id:'sparrow',name:'すずめのいるお家',front:pic('sorakun')}
];
POP_CARDS.forEach((c,i)=>{c.no=i+1;c.of=POP_CARDS.length;});

export function createXmasGift({hud,course,housePhoto=()=>'',rewards=false}){
  function readCards(){
    try{
      const value=JSON.parse(localStorage.getItem(KEY));
      return Object.fromEntries(POP_CARDS.filter(({id})=>Number.isSafeInteger(value?.[id])&&value[id]>0)
        .map(({id})=>[id,value[id]]));
    }catch{return {};}
  }
  let got=readCards();
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(got));return true;}catch{return false;}};
  function bestRecord(){
    try{
      const value=Number(localStorage.getItem(BEST_KEY));
      return Number.isSafeInteger(value)&&value>=0?value:0;
    }catch{return 0;}
  }
  const count=()=>POP_CARDS.filter(c=>got[c.id]).length;
  const remaining=()=>POP_CARDS.length-count();
  let busy=false;

  // ---- result ----
  function overlay(cls){const r=document.createElement('div');r.className='modal on xg-root '+cls;document.body.append(r);return r;}
  function showResult({score,bestCombo,match},done,again){
    got=readCards();
    let best=bestRecord();
    const newBest=rewards&&score>best;
    let bestSaved=true;
    if(newBest){best=score;try{localStorage.setItem(BEST_KEY,String(best));}catch{bestSaved=false;}}
    const clear=rewards&&score>=CLEAR_AT,full=remaining()===0;
    const r=overlay('xg-result'+(clear?' clear':''));
    r.innerHTML=`<div class="xg-burst"></div><div class="xg-sheet">
      <p class="xg-cap">${GIFT_TEXT.resultTitle}</p>
      <p class="xg-score"><b>0</b><span>${GIFT_TEXT.unit}</span></p>
      <p class="xg-rank"></p>
      <p class="xg-sub"></p>
      <div class="xg-row"></div></div>`;
    const b=r.querySelector('.xg-score b');
    const sub=r.querySelector('.xg-sub');
    sub.textContent=rewards?
      `${GIFT_TEXT.combo} ${bestCombo}　${GIFT_TEXT.best} ${best}${GIFT_TEXT.unit}${newBest&&bestSaved?' ★NEW':''}`:'';
    if(!bestSaved)sub.textContent+='　'+GIFT_TEXT.saveError;
    if(match){
      const [head,...rest]=match.split('\n');
      const recap=document.createElement('div');recap.className='race-recap';
      const strong=document.createElement('strong');strong.textContent=head;
      recap.append(strong);
      if(rest.length){const detail=document.createElement('span');detail.textContent=rest.join('\n');recap.append(detail);}
      sub.after(recap);
    }
    const row=r.querySelector('.xg-row');
    const btn=(label,cls,fn)=>{const e=document.createElement('button');e.type='button';e.className='xg-btn '+cls;e.textContent=label;e.onclick=fn;row.append(e);return e;};
    const t0=performance.now(),dur=Math.min(1600,400+score*22);
    let lastN=-1;
    (function roll(now){
      const k=Math.min(1,(now-t0)/dur),n=Math.round(score*(1-Math.pow(1-k,3)));
      if(n!==lastN){b.textContent=n;if(n%3===0)window.WinterAudio?.sfx?.('ping'+(n%14));lastN=n;}
      if(k<1)requestAnimationFrame(roll);
      else{
        r.querySelector('.xg-rank').textContent=!rewards?'お城に とうちゃく！':
          full?GIFT_TEXT.allDone:clear?GIFT_TEXT.rank(score):GIFT_TEXT.needMore;
        r.classList.add('shown');window.WinterAudio?.sfx?.(clear?'letter':'talk');
        // Play again is always offered, also next to the card choice (Fumio, 12/19).
        if(clear&&!full){btn(GIFT_TEXT.choose,'main',()=>{r.remove();pick(done,again);}).focus();btn(GIFT_TEXT.retry,'',()=>{r.remove();again();});}
        else{btn(GIFT_TEXT.retry,'main',()=>{r.remove();again();});}
        if(rewards&&full)btn(GIFT_TEXT.galleryTitle,'',()=>{r.hidden=true;gallery({onClose:()=>{r.hidden=false;}});});
        btn(GIFT_TEXT.back,'',()=>{r.remove();done?.();});
      }
    })(t0);
  }
  // ---- choose one card ----
  function pick(done,again){
    got=readCards();
    if(remaining()===0){gallery({onClose:done});return;}
    const r=overlay('xg-pick');
    r.innerHTML=`<div class="xg-sheet wide"><p class="xg-cap big">${GIFT_TEXT.pick}</p><p class="xg-error" role="status" hidden></p><div class="xg-grid"></div><div class="xg-row"></div></div>`;
    const grid=r.querySelector('.xg-grid'), back=document.createElement('button');
    back.type='button';back.className='xg-btn';
    back.textContent=GIFT_TEXT.cancelPick;
    back.onclick=()=>{r.remove();done?.();};
    r.querySelector('.xg-row').append(back);
    POP_CARDS.forEach((c,i)=>{
      const e=document.createElement('button');e.type='button';e.className='xg-thumb';e.style.setProperty('--i',i);
      e.innerHTML=`<img alt="" src="${c.front}"><i></i>`;e.querySelector('i').textContent=`カード ${i+1}`;
      if(got[c.id]){e.disabled=true;e.classList.add('owned');const s=document.createElement('em');s.textContent=GIFT_TEXT.owned;e.append(s);}
      e.onclick=()=>{
        if(got[c.id]||r.classList.contains('chosen'))return;
        const latest=readCards();
        if(latest[c.id]){got=latest;r.remove();pick(done,again);return;}
        got={...latest,[c.id]:Date.now()};
        if(!save()){
          got=latest;
          const error=r.querySelector('.xg-error');
          error.textContent=GIFT_TEXT.cardSaveError;error.hidden=false;
          return;
        }
        r.classList.add('chosen');e.classList.add('chosen');back.disabled=true;
        window.WinterAudio?.sfx?.('fanfare');
        setTimeout(()=>{r.remove();reveal(c,done,again);},900);
      };
      grid.append(e);
    });
  }
  function reveal(c,done,again){
    const flag=document.createElement('div');flag.className='xg-get';flag.textContent=GIFT_TEXT.newCard;document.body.append(flag);
    const t=setTimeout(()=>flag.remove(),2600);
    const clearFlag=()=>{clearTimeout(t);flag.remove();};
    openPopCard(c,{housePhoto,fresh:true,
      onClose:()=>{clearFlag();done?.();},
      onReplay:()=>{clearFlag();again();},replayLabel:GIFT_TEXT.retry});
    const btns=document.querySelector('.xc-view.fresh .xc-btns');
    if(btns){
      const note=document.createElement('p');
      note.className='xg-album-note';
      note.textContent=GIFT_TEXT.albumNote;
      btns.before(note);
    }
  }
  // Keep one town session open across replays; restore it only when the player leaves.
  function play(done){
    if(busy)return;
    busy=true;
    const finish=()=>{if(!busy)return;busy=false;done?.();};
    const round=()=>Promise.resolve().then(()=>course.play()).then(res=>{
      if(!res){finish();return;}
      showResult(res,finish,round);
    }).catch(()=>{hud?.toast?.('ほうきゲームを はじめられなかったよ');finish();});
    round();
  }
  // ---- gallery (menu) ----
  function gallery({canPlay=false,onPlay,onClose}={}){
    got=readCards();
    const r=overlay('xg-gallery');
    r.innerHTML=`<div class="xg-sheet wide"><p class="xg-cap big">${GIFT_TEXT.galleryTitle} <small>${count()}/${POP_CARDS.length}</small></p>
      <p class="xg-lead"></p><div class="xg-grid"></div><div class="xg-row"></div></div>`;
    r.querySelector('.xg-lead').textContent=count()?GIFT_TEXT.galleryLead:GIFT_TEXT.galleryLocked;
    const grid=r.querySelector('.xg-grid');
    POP_CARDS.forEach((c,i)=>{
      const e=document.createElement('button');e.type='button';e.className='xg-thumb';e.style.setProperty('--i',i);
      if(got[c.id]){e.innerHTML=`<img alt="" src="${c.front}"><i></i>`;e.querySelector('i').textContent=`カード ${i+1}`;
        e.onclick=()=>{r.hidden=true;openPopCard(c,{housePhoto,onClose:()=>{r.hidden=false;}});};}
      else{e.disabled=true;e.classList.add('locked');e.innerHTML='<span>？</span>';}
      grid.append(e);
    });
    const row=r.querySelector('.xg-row');
    if(canPlay){const p=document.createElement('button');p.type='button';p.className='xg-btn main';p.textContent=GIFT_TEXT.galleryPlay;p.onclick=()=>{r.remove();onPlay?.()===false&&onClose?.();};row.append(p);}
    const x=document.createElement('button');x.type='button';x.className='xg-btn gallery-close';x.textContent='とじる';x.onclick=()=>{r.remove();onClose?.();};row.append(x);
  }
  return {play,gallery,count,remaining,total:POP_CARDS.length,active:()=>busy||!!document.querySelector('.xg-root,.xc-view,.bg-root'),owned:id=>!!got[id]};
}

// Presents under the plaza tree from 12/25 (simple boxes, cheap on phones).
export function addTreePresents(T,scene,tree,walkHeight){
  const group=new T.Group();
  const colors=[[0xe8434f,0xffe9a8],[0x3fa36b,0xffd86b],[0xf6a5c0,0xffffff],[0x4a7fd6,0xffe08a],[0xffd25e,0xe8434f],[0x9b6bd3,0xf3f0ff],[0xffffff,0xe8434f]];
  const n=14;
  for(let k=0;k<n;k++){
    const [body,ribbon]=colors[k%colors.length];
    const s=.38+((k*37)%10)/22,h=s*(.7+((k*13)%5)/10);
    const box=new T.Group();
    const m=new T.Mesh(new T.BoxGeometry(s,h,s),new T.MeshLambertMaterial({color:body}));m.position.y=h/2;box.add(m);
    const rm=new T.MeshLambertMaterial({color:ribbon});
    const r1=new T.Mesh(new T.BoxGeometry(s*1.02,h*1.02,s*.18),rm);r1.position.y=h/2;box.add(r1);
    const r2=new T.Mesh(new T.BoxGeometry(s*.18,h*1.02,s*1.02),rm);r2.position.y=h/2;box.add(r2);
    const bow=new T.Mesh(new T.TorusGeometry(s*.16,s*.05,6,12),rm);bow.position.y=h+s*.1;bow.rotation.y=k;box.add(bow);
    const bow2=bow.clone();bow2.rotation.y=k+Math.PI/2;box.add(bow2);
    const a=k/n*Math.PI*2+(k%2)*.18,rad=tree.radius*(.78+((k*7)%4)*.07);
    const x=tree.x+Math.sin(a)*rad,z=tree.z+Math.cos(a)*rad;
    box.position.set(x,walkHeight(x,z),z);box.rotation.y=a*1.7;
    group.add(box);
  }
  scene.add(group);
  return group;
}
