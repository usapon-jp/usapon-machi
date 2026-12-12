// 12/25 0:00（日本時間）からの クリスマスの しめくくり。
// ツリーの下に プレゼントが とどき、ひかる いちごサンタが「お空に ちらばった プレゼントを あつめよう」と さそう。
// ほうきミニゲーム（broom-game.js）で 30こ以上 あつめると、看板の絵の「とびだす カード」（pop-card.js）を
// すきなのを 1まい もらえる。10まい ぜんぶ そろうまで 何回でも あそべる。メニューの「とびだす カード」で いつでも 見られる。
// 保存: localStorage usapon-winter-popcards-v1 = {cardId: もらった時刻}、usapon-winter-broomgame-best = さいこう記録。
// テスト: ?xmas で 日付に関係なく 12/25 の町に、?xmas&broomgame で すぐミニゲーム、?popcards で カードを ぜんぶ見る（保存しない）。
import {openPopCard,buildPopCard} from './pop-card.js?v=7';

// xmas-test: own keys so trying it here never gives cards in the real game, and the 12/25 scene is open now.
const KEY='usapon-winter-popcards-test',BEST_KEY='usapon-winter-broomgame-best-test';
const OPEN_AT=Date.UTC(2026,11,24,15,0,0); // 2026-12-25 00:00 JST
const CLEAR_AT=30;
const params=new URLSearchParams(location.search);
export const giftDayOpen=()=>params.get('xmas')!=='0';

// Strings in one place (for localization later).
export const GIFT_TEXT={
  flight:{
    title:'ほうきで お城へ！',start:'しゅっぱつ！',quit:'やめる',
    how:'自動で すすむよ。なぞるか 矢印キーで 上下左右に うごこう。\n光の輪は 2こ、金の箱は 5こ。星で 5びょう すいよせて 得点2ばい！\n'+CLEAR_AT+'こで カードを 1まい えらべるよ。',
    star:'★ キラキラタイム！',chain:(n,c)=>'+'+n+'　'+c+' コンボ',
    score:n=>'🎁 '+n+' / '+CLEAR_AT,time:n=>n+' びょう',magnet:n=>'★ すいよせ ×2　'+n+' びょう',
    help:'矢印の ほうへ なぞろう　✓ で そのまま！',goal:'お城に とうちゃく！'
  },
  speaker:'いちごサンタ',
  talk:['メリークリスマス！\nサンタさんから プレゼントが とどいたよ！','でも お空に ちらばっちゃったの。\nほうきで いっしょに あつめよう！'],
  talkAgain:['また いっしょに とぶ？\nカードは あと {n}まい あるよ！'],
  talkDone:['カード ぜんぶ そろったね！\nほうきで あそんでいく？'],
  go:'あつめに いく！',
  hintBanner:'ツリーの そばで いちごサンタが\nまってるよ',
  resultTitle:'あつめた プレゼント',
  unit:'こ',
  best:'さいこう記録',
  combo:'さいだい コンボ',
  rank:s=>s>=70?'サンタさんも びっくり！':s>=45?'すごーい！ プレゼント名人！':s>=CLEAR_AT?'やったね！ いっぱい あつまった！':'あと すこし！',
  needMore:`${CLEAR_AT}こ あつめると カードが もらえるよ`,
  pick:'すきな カードを 1まい えらんでね',
  owned:'もってる',
  choose:'カードを えらぶ',
  retry:'もういちど あそぶ',
  back:'町に もどる',
  allDone:'カードは ぜんぶ そろってるよ！',
  newCard:'とびだす カード GET！',
  galleryTitle:'とびだす カード',
  galleryLead:'さわって うごかしたり、うらがえして お手紙を よんでみてね',
  galleryPlay:'ほうきで あそぶ',
  galleryLocked:'12月25日に いちごサンタから もらえるよ',
  toast:'カードは メニューの「とびだす カード」で いつでも 見られるよ',
  menuName:'とびだす カード',
  menuSub:(n,t)=>`あつめた カード ${n}/${t}まい`
};

const pic=f=>new URL('./assets/popcards/'+f+'.webp',import.meta.url).href;
// id = the Santa id in santa-destinations.js (plus the pair's shared sign).
export const POP_CARDS=[
  {id:'letter',name:'緑のドアのお家',front:pic('green-door'),mark:'緑のドア',letter:'メリークリスマス！\nさいしょに みつけてくれた\nピヨちゃんに、とびきりの カードを。'},
  {id:'gift',name:'くまさんのいるお家',front:pic('bear-house'),mark:'くまさん',letter:'くまさんと いっしょに\nメリークリスマス！\nプレゼント、気に入って くれたかな？'},
  {id:'books',name:'本屋さん',front:pic('bookshop'),mark:'本屋さん',letter:'本屋さんから メリークリスマス！\nこんどは この カードの\nおはなしを いっしょに よもうね。'},
  {id:'lanterns',name:'ランタン屋さん',front:pic('lantern-shop'),mark:'ランタン屋',letter:'ランタンの あかりの したで\nメリークリスマス！\nぽかぽかの 冬に なりますように。'},
  {id:'rabbit-pair-left',name:'青緑の玄関のお家',front:pic('pair-left'),mark:'青緑の玄関',letter:'青緑の 玄関から\nメリークリスマス！\nとなりの 子と いっしょに えらんだよ。'},
  {id:'rabbit-pair-right',name:'紫の玄関のお家',front:pic('pair-right'),mark:'紫の玄関',letter:'むらさきの 玄関から\nメリークリスマス！\nいちごの ケーキ、はんぶんこ しようね。'},
  {id:'rabbit-pair-both',name:'ふたりのお家',front:pic('pair-both'),mark:'ふたりのお家',letter:'ふたりの お家から\nメリークリスマス！\nふたりぶんの ありがとうを こめて。'},
  {id:'firewood',name:'軒下に薪のお家',front:pic('firewood-house'),mark:'薪のお家',letter:'薪の お家は きょうも ぽかぽか。\nメリークリスマス！\nあたたかい 冬を すごしてね。'},
  {id:'bell',name:'真鍮の鐘のお家',front:pic('bell-house'),mark:'鐘のお家',letter:'鐘を ならして おいわい するよ。\nメリークリスマス！\nピヨちゃんに いいこと いっぱい！'},
  {id:'sparrow',name:'すずめのいるお家',front:pic('sorakun'),mark:'すずめのお家',letter:'すずめさんと いっしょに\nメリークリスマス！\nお城の そばから みまもってるよ。'}
];
POP_CARDS.forEach((c,i)=>{c.no=i+1;c.of=POP_CARDS.length;});
const dateText=ts=>{const d=new Date(ts);return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate();};

export function createXmasGift({hud,course}){
  const preview=params.has('popcards');
  let got={};
  if(preview)POP_CARDS.forEach((c,i)=>{got[c.id]=Date.now()-i*36e5;});
  else{try{got=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{got={};}}
  const save=()=>{if(preview)return true;try{localStorage.setItem(KEY,JSON.stringify(got));return true;}catch{return false;}};
  let best=0;try{best=+localStorage.getItem(BEST_KEY)||0;}catch{}
  const count=()=>POP_CARDS.filter(c=>got[c.id]).length;
  const remaining=()=>POP_CARDS.length-count();
  let busy=false;

  // ---- result ----
  function overlay(cls){const r=document.createElement('div');r.className='modal on xg-root '+cls;document.body.append(r);return r;}
  function showResult({score,bestCombo},done){
    const newBest=score>best;if(newBest){best=score;try{localStorage.setItem(BEST_KEY,String(best));}catch{}}
    const clear=score>=CLEAR_AT,full=remaining()===0;
    const r=overlay('xg-result'+(clear?' clear':''));
    r.innerHTML=`<div class="xg-burst"></div><div class="xg-sheet">
      <p class="xg-cap">${GIFT_TEXT.resultTitle}</p>
      <p class="xg-score"><b>0</b><span>${GIFT_TEXT.unit}</span></p>
      <p class="xg-rank"></p>
      <p class="xg-sub"></p>
      <div class="xg-row"></div></div>`;
    const b=r.querySelector('.xg-score b');
    const sub=r.querySelector('.xg-sub');
    sub.textContent=`${GIFT_TEXT.combo} ${bestCombo}　${GIFT_TEXT.best} ${best}${GIFT_TEXT.unit}${newBest&&score>0?' ★NEW':''}`;
    const row=r.querySelector('.xg-row');
    const btn=(label,cls,fn)=>{const e=document.createElement('button');e.type='button';e.className='xg-btn '+cls;e.textContent=label;e.onclick=fn;row.append(e);return e;};
    const t0=performance.now(),dur=Math.min(1600,400+score*22);
    let lastN=-1;
    (function roll(now){
      const k=Math.min(1,(now-t0)/dur),n=Math.round(score*(1-Math.pow(1-k,3)));
      if(n!==lastN){b.textContent=n;if(n%3===0)window.WinterAudio?.sfx?.('ping'+(n%14));lastN=n;}
      if(k<1)requestAnimationFrame(roll);
      else{
        r.querySelector('.xg-rank').textContent=full?GIFT_TEXT.allDone:clear?GIFT_TEXT.rank(score):GIFT_TEXT.needMore;
        r.classList.add('shown');window.WinterAudio?.sfx?.(clear?'letter':'talk');
        if(clear&&!full)btn(GIFT_TEXT.choose,'main',()=>{r.remove();pick(done);}).focus();
        else{btn(GIFT_TEXT.retry,'main',()=>{r.remove();play(done);});}
        btn(GIFT_TEXT.back,'',()=>{r.remove();done?.();});
      }
    })(t0);
  }
  // ---- choose one card ----
  function pick(done){
    const r=overlay('xg-pick');
    r.innerHTML=`<div class="xg-sheet wide"><p class="xg-cap big">${GIFT_TEXT.pick}</p><div class="xg-grid"></div></div>`;
    const grid=r.querySelector('.xg-grid');
    POP_CARDS.forEach((c,i)=>{
      const e=document.createElement('button');e.type='button';e.className='xg-thumb';e.style.setProperty('--i',i);
      e.innerHTML=`<img alt="" src="${c.front}"><i></i>`;e.querySelector('i').textContent=c.name;
      if(got[c.id]){e.disabled=true;e.classList.add('owned');const s=document.createElement('em');s.textContent=GIFT_TEXT.owned;e.append(s);}
      e.onclick=()=>{
        if(got[c.id]||r.classList.contains('chosen'))return;
        got[c.id]=Date.now();
        if(!save())hud?.toast?.('このブラウザでは カードを 保存できませんでした');
        r.classList.add('chosen');e.classList.add('chosen');
        window.WinterAudio?.sfx?.('fanfare');
        setTimeout(()=>{r.remove();reveal(c,done);},900);
      };
      grid.append(e);
    });
  }
  function reveal(c,done){
    openPopCard(c,{fresh:true,dateText:dateText(got[c.id]),onClose:()=>{hud?.toast?.(GIFT_TEXT.toast,4200);done?.();}});
    const flag=document.createElement('div');flag.className='xg-get';flag.textContent=GIFT_TEXT.newCard;document.body.append(flag);
    setTimeout(()=>flag.remove(),2600);
  }
  // ---- play ----
  function play(done){
    busy=true;
    course.play().then(res=>{
      if(!res){busy=false;done?.();return;}
      showResult(res,()=>{busy=false;done?.();});
    });
  }
  // ---- gallery (menu) ----
  function gallery({canPlay=false,onPlay,onClose}={}){
    const r=overlay('xg-gallery');
    r.innerHTML=`<div class="xg-sheet wide"><p class="xg-cap big">${GIFT_TEXT.galleryTitle} <small>${count()}/${POP_CARDS.length}</small></p>
      <p class="xg-lead"></p><div class="xg-grid"></div><div class="xg-row"></div></div>`;
    r.querySelector('.xg-lead').textContent=count()?GIFT_TEXT.galleryLead:GIFT_TEXT.galleryLocked;
    const grid=r.querySelector('.xg-grid');
    POP_CARDS.forEach((c,i)=>{
      const e=document.createElement('button');e.type='button';e.className='xg-thumb';e.style.setProperty('--i',i);
      if(got[c.id]){e.innerHTML=`<img alt="" src="${c.front}"><i></i>`;e.querySelector('i').textContent=c.name;
        e.onclick=()=>{r.hidden=true;openPopCard(c,{dateText:dateText(got[c.id]),onClose:()=>{r.hidden=false;}});};}
      else{e.disabled=true;e.classList.add('locked');e.innerHTML='<span>？</span>';}
      grid.append(e);
    });
    const row=r.querySelector('.xg-row');
    if(canPlay){const p=document.createElement('button');p.type='button';p.className='xg-btn main';p.textContent=GIFT_TEXT.galleryPlay;p.onclick=()=>{r.remove();onPlay?.()===false&&onClose?.();};row.append(p);}
    const x=document.createElement('button');x.type='button';x.className='xg-btn';x.textContent='とじる';x.onclick=()=>{r.remove();onClose?.();};row.append(x);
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
