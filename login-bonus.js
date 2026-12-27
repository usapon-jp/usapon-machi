// ログインボーナス：1日1回、その日はじめて城下町を開いたら コイン2まい。7日目まで（最大14まい）。
// 1日目から出る（はじめのお着替えムービーのあと）。コインがもらえるようになる（2人目のいちごサンタを送りとどける）までは
// コインは「ピヨの ちょきんばこ」にたまり、開いたら「ちょきんばこ」のカードで まとめて わたす。
// 日にちはブラウザの時計（その人の時間）で数える。休んだ日があっても 日数は へらない（スタンプカード式）。
// 「れんぞく ○日」は 続けて来た日数（休むと 1 にもどる）。
// 保存: localStorage usapon-winter-login-v1 = {days, last:'YYYY-MM-DD', streak}
// 試すとき: URL に ?loginbonus （今日のぶんを もう一度）、?loginbonus=5 （5日目のカードを見る。保存はしない。&bank をつけると ちょきんばこ版）
// お正月の村では べつの7日ぶんを はじめから 数える（usapon-newyear-login-v1）。スタンプは ひつじの ぽん。
const NEW_YEAR=!!window.VillageNewYear;
const KEY=NEW_YEAR?'usapon-newyear-login-v1':'usapon-winter-login-v1', DAYS=7, PER_DAY=2;

const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function load(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v.days==='number')return v;}catch{}
  return {days:0,last:'',streak:0};
}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true;}catch{return false;}}

// Piyo in a Santa hat: the stamp for a day already collected (フミオ のシール絵).
const PIYO=`<img src="${NEW_YEAR?'./omamori/stamps/pon-hitsuji.webp':'./assets/login-stamp-piyo.png'}" alt="" draggable="false">`;
const COIN=`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffcf3f" stroke="#d99a12" stroke-width="2"/>
  <circle cx="16" cy="16" r="9" fill="none" stroke="#f3ae1e" stroke-width="1.5"/>
  <path d="m16 9.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5z" fill="#fff4c4"/></svg>`;
// Piyo's piggy bank (フミオ のシール絵).
const PIGGY='<img src="./assets/login-piggy-bank.png" alt="" draggable="false">';
const GIFT=NEW_YEAR?`<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="16" y="6" width="32" height="52" rx="3" fill="#d8433f" stroke="#a8262c" stroke-width="2"/><path d="M16 9q0-3 3-3h26q3 0 3 3v9H16z" fill="#eebd55" stroke="#a8262c" stroke-width="2"/>
  <circle cx="32" cy="38" r="11" fill="#fffdf7"/><g fill="#e2606a"><circle cx="32" cy="33" r="3.4"/><circle cx="36.8" cy="36.5" r="3.4"/><circle cx="35" cy="42" r="3.4"/><circle cx="29" cy="42" r="3.4"/><circle cx="27.2" cy="36.5" r="3.4"/></g><circle cx="32" cy="38" r="2.2" fill="#ffd95e"/>
</svg>`:`<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="12" y="28" width="40" height="26" rx="4" fill="#e23a4c" stroke="#b71f33" stroke-width="2"/>
  <rect x="9" y="20" width="46" height="11" rx="3" fill="#f2566a" stroke="#b71f33" stroke-width="2"/>
  <rect x="28" y="20" width="8" height="34" fill="#3d9a5b"/>
  <path d="M32 20c-4-9-15-9-13-2 1 3 7 3 13 2zm0 0c4-9 15-9 13-2-1 3-7 3-13 2z" fill="#4cb36c" stroke="#2c7a45" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

export function createLoginBonus({hud,calm}){
  const params=new URLSearchParams(location.search);
  const preview=params.has('loginbonus')?parseInt(params.get('loginbonus'),10):NaN;
  if(params.has('loginbonus')&&!(preview>=1&&preview<=DAYS)){ // ?loginbonus: today's bonus again
    const v=load();if(v.days>0&&v.last===dayKey(new Date())){v.days--;v.last='';v.streak=Math.max(0,v.streak-1);save(v);}
  }
  const forced=preview>=1&&preview<=DAYS;
  let quiet=0,shown=false;

  const modal=document.createElement('div');
  modal.className='modal';modal.id='mLogin';
  modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','login-title');
  document.getElementById('game').appendChild(modal);

  function show(days,streak,coins,banked=false){
    const cells=[];
    for(let d=1;d<=DAYS;d++){
      const got=d<=days,today=d===days,last=d===DAYS;
      cells.push(`<li class="lb-day${got?' got':''}${today?' today':''}${last?' last':''}">
        <span class="lb-n">${d}日め</span>
        <span class="lb-pic">${last&&!got?GIFT:COIN}</span>
        <span class="lb-amt">×${PER_DAY}</span>
        ${got?`<span class="lb-stamp">${PIYO}</span>`:''}
      </li>`);
    }
    const streakText=streak>=2?`<p class="lb-streak"><b>${streak}</b>日 れんぞく！ すごい！</p>`:'';
    const message=days>=DAYS?'7日 ぜんぶ あつまったよ！ ありがとう！':'また あしたも あそびに きてね';
    modal.innerHTML=`<div class="sheet lb-card">
      <div class="lb-ribbon"><h2 id="login-title">${NEW_YEAR?'お正月ログインボーナス':'ログインボーナス'}</h2></div>
      <p class="lb-head"><b>${days}</b>日め！ コインを ${PER_DAY}まい ${banked?'ちょきんばこに いれたよ':'もらったよ'}</p>
      ${streakText}
      <ol class="lb-grid">${cells.join('')}</ol>
      <p class="lb-total${banked?' bank':''}"><span class="lb-coin">${banked?PIGGY:COIN}</span>${banked?'ちょきんばこ':'コイン'} <b>${Math.max(0,coins-PER_DAY)}</b>まい</p>
      ${banked?'<p class="lb-msg">コインは そのうち つかえるように なるよ。おたのしみに！</p>':''}
      <p class="lb-msg">${message}</p>
      <button class="btn lb-ok" type="button">うけとる</button>
    </div>`;
    open();
    celebrate(modal.querySelector('.lb-day.today'),PER_DAY,coins,true);
  }
  function open(){
    modal.querySelector('.lb-ok').onclick=()=>{timers.forEach(clearTimeout);hud.closeModal('mLogin');};
    hud.openModal('mLogin');
    window.WinterAudio?.sfx('fanfare');
    setTimeout(()=>window.WinterAudio?.sfx('seed'),650);
  }
  // The piggy bank opens: everything saved so far goes into the purse.
  function showBank(amount,coins){
    modal.innerHTML=`<div class="sheet lb-card lb-bank">
      <div class="lb-ribbon"><h2 id="login-title">ちょきんばこ</h2></div>
      <div class="lb-piggy">${PIGGY}<span class="lb-fly">${COIN}</span><span class="lb-fly b">${COIN}</span><span class="lb-fly c">${COIN}</span></div>
      <p class="lb-head">ためていた コインが<br><b>${amount}</b>まい つかえるように なったよ！</p>
      <p class="lb-total"><span class="lb-coin">${COIN}</span>コイン <b>${coins-amount}</b>まい</p>
      <button class="btn lb-ok" type="button">やったー！</button>
    </div>`;
    open();
    celebrate(modal.querySelector('.lb-piggy'),amount,coins,false);
  }

  // The happy part: the sticker slams onto today's square (the card shakes, stars burst, "ぺたっ！"),
  // then coins fly from there into the total and it counts up, and a little confetti falls.
  let timers=[];
  const later=(ms,fn)=>timers.push(setTimeout(fn,ms));
  function celebrate(from,amount,end,stamp){
    timers.forEach(clearTimeout);timers=[];
    const card=modal.querySelector('.lb-card'),total=card.querySelector('.lb-total'),number=total.querySelector('b');
    if(!from||matchMedia('(prefers-reduced-motion: reduce)').matches){number.textContent=end;return;}
    const spot=el=>{const c=card.getBoundingClientRect(),r=el.getBoundingClientRect();return {x:r.left-c.left+r.width/2,y:r.top-c.top+r.height/2};};
    const layer=document.createElement('div');layer.className='lb-fx';card.appendChild(layer);
    const add=(cls,x,y,html='')=>{const e=document.createElement('span');e.className=cls;e.style.left=x+'px';e.style.top=y+'px';e.innerHTML=html;layer.appendChild(e);return e;};
    const hit=stamp?820:500;
    later(hit,()=>{
      const p=spot(from);
      card.animate([{transform:'translate(0,0)'},{transform:'translate(-3px,4px)'},{transform:'translate(3px,-2px)'},{transform:'translate(-1px,1px)'},{transform:'translate(0,0)'}],{duration:260});
      if(stamp){
        add('lb-ring',p.x,p.y).animate([{transform:'translate(-50%,-50%) scale(.4)',opacity:.9},{transform:'translate(-50%,-50%) scale(1.9)',opacity:0}],{duration:520,easing:'ease-out',fill:'forwards'});
        const word=add('lb-word',p.x,p.y-38,'ぺたっ！');
        word.animate([{transform:'translate(-50%,0) scale(.3)',opacity:0},{transform:'translate(-50%,-6px) scale(1.15)',opacity:1,offset:.35},{transform:'translate(-50%,-14px) scale(1)',opacity:1,offset:.8},{transform:'translate(-50%,-20px) scale(1)',opacity:0}],{duration:1100,fill:'forwards'});
      }
      for(let i=0;i<12;i++){
        const a=i/12*Math.PI*2+.2,d=46+(i%3)*14;
        add('lb-star'+(i%2?' w':''),p.x,p.y,i%3?'★':'✦').animate([{transform:'translate(-50%,-50%) scale(.4)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),calc(-50% + ${Math.sin(a)*d}px)) scale(1) rotate(${i*40}deg)`,opacity:0}],{duration:600+(i%4)*80,easing:'cubic-bezier(.2,.7,.4,1)',fill:'forwards'});
      }
      window.WinterAudio?.sfx('seed');
    });
    // Coins fly into the total, one by one (at most 8 flying; the number still counts all of them).
    const flying=Math.min(amount,8),startN=end-amount;
    for(let i=0;i<flying;i++)later(hit+380+i*170,()=>{
      const a=spot(from),b=spot(total.querySelector('.lb-coin'));
      const coin=add('lb-flycoin',a.x,a.y,COIN);
      const mid={x:(a.x+b.x)/2+(i%2?40:-40),y:Math.min(a.y,b.y)-60};
      coin.animate([{transform:'translate(-50%,-50%) scale(.6)'},{transform:`translate(calc(-50% + ${mid.x-a.x}px),calc(-50% + ${mid.y-a.y}px)) scale(1.15)`},{transform:`translate(calc(-50% + ${b.x-a.x}px),calc(-50% + ${b.y-a.y}px)) scale(.8)`}],{duration:560,easing:'ease-in-out',fill:'forwards'})
        .onfinish=()=>{
          coin.remove();
          number.textContent=i===flying-1?end:startN+Math.round((i+1)*amount/flying);
          total.animate([{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:240,easing:'ease-out'});
          window.WinterAudio?.sfx('sparkle');
        };
    });
    // Confetti once the coins are in.
    later(hit+380+flying*170+420,()=>{
      const colors=['#e23a4c','#3d9a5b','#ffcf3f','#ff9fb3','#7fc4ff'],w=card.clientWidth;
      for(let i=0;i<26;i++){
        const x=w*(.08+.84*((i*37)%26)/26),c=add('lb-confetti',x,-10+((i*53)%40));
        c.style.background=colors[i%colors.length];
        c.animate([{transform:`translateY(0) rotate(0deg)`,opacity:1},{transform:`translate(${(i%5-2)*14}px,${220+(i%4)*60}px) rotate(${(i%2?1:-1)*(240+i*20)}deg)`,opacity:0}],{duration:1500+(i%5)*160,delay:(i%6)*60,easing:'cubic-bezier(.3,.4,.6,1)',fill:'forwards'});
      }
    });
    later(hit+4200,()=>layer.remove());
  }

  function claim(){
    const v=load(),now=new Date(),today=dayKey(now);
    if(v.days>=DAYS||v.last===today)return false;
    const y=new Date(now);y.setDate(y.getDate()-1);
    v.streak=v.last===dayKey(y)?v.streak+1:1;
    v.days++;v.last=today;
    // Coins first, then the day: if either write fails, nothing is used up and it can be tried again.
    // Before coins are open they go into the piggy bank instead of the purse.
    const banked=!window.WinterCoins.open();
    const put=n=>banked?window.WinterCoins.addToBank(n):window.WinterCoins.add(n);
    if(!put(PER_DAY))return false;
    if(!save(v)){put(-PER_DAY);return false;}
    show(v.days,v.streak,banked?window.WinterCoins.bank():window.WinterCoins.total(),banked);
    return true;
  }

  let bankChecked=false;
  function update(dt){
    // Wait until Piyo has been free for a moment (no talk, scene or card), so a card never cuts into a story,
    // and not before the first dressing movie (the town's opening).
    quiet=calm()&&(NEW_YEAR||window.VillageSeasons.owns('santa-outfit'))?quiet+dt:0;
    if(quiet<1.2)return;
    quiet=0;
    if(forced&&!shown){shown=true;show(preview,preview,window.WinterCoins.total(),params.get('bank')!==null);return;}
    if(window.WinterCoins.open()&&window.WinterCoins.bank()>0&&!bankChecked){
      bankChecked=true;const n=window.WinterCoins.openBank();
      if(n){showBank(n,window.WinterCoins.total());return;}
    }
    if(!shown){shown=true;claim();}
  }
  return {update};
}
