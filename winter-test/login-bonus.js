// ログインボーナス：1日1回、その日はじめて城下町を開いたら コイン2まい。7日目まで（最大14まい）。
// 1日目から出る（はじめのお着替えムービーのあと）。コインがもらえるようになる（2人目のいちごサンタを送りとどける）までは
// コインは「ピヨの ちょきんばこ」にたまり、開いたら「ちょきんばこ」のカードで まとめて わたす。
// 日にちはブラウザの時計（その人の時間）で数える。休んだ日があっても 日数は へらない（スタンプカード式）。
// 「れんぞく ○日」は 続けて来た日数（休むと 1 にもどる）。
// 保存: localStorage usapon-winter-login-v1 = {days, last:'YYYY-MM-DD', streak}
// 試すとき: URL に ?loginbonus （今日のぶんを もう一度）、?loginbonus=5 （5日目のカードを見る。保存はしない。&bank をつけると ちょきんばこ版）
const KEY='usapon-winter-login-v1', DAYS=7, PER_DAY=2;

const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function load(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v.days==='number')return v;}catch{}
  return {days:0,last:'',streak:0};
}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true;}catch{return false;}}

// Piyo in a Santa hat: the stamp for a day already collected (cut from フミオ's sample picture).
const PIYO='<img src="./assets/login-stamp-piyo.jpg" alt="" draggable="false">';
const COIN=`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffcf3f" stroke="#d99a12" stroke-width="2"/>
  <circle cx="16" cy="16" r="9" fill="none" stroke="#f3ae1e" stroke-width="1.5"/>
  <path d="m16 9.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5z" fill="#fff4c4"/></svg>`;
const PIGGY=`<svg viewBox="0 0 64 64" aria-hidden="true">
  <ellipse cx="32" cy="37" rx="22" ry="17" fill="#ffb3c3" stroke="#e0788f" stroke-width="2"/>
  <path d="M17 24l-2-9 9 5z" fill="#ffb3c3" stroke="#e0788f" stroke-width="2" stroke-linejoin="round"/>
  <rect x="25" y="20" width="14" height="3.4" rx="1.7" fill="#a8455d"/>
  <ellipse cx="11" cy="38" rx="5" ry="6" fill="#ff9fb3" stroke="#e0788f" stroke-width="2"/>
  <circle cx="9.6" cy="37" r="1" fill="#a8455d"/><circle cx="12" cy="40" r="1" fill="#a8455d"/>
  <circle cx="21" cy="31" r="2.2" fill="#3b2730"/>
  <rect x="19" y="50" width="6" height="7" rx="2" fill="#ffb3c3" stroke="#e0788f" stroke-width="2"/>
  <rect x="39" y="50" width="6" height="7" rx="2" fill="#ffb3c3" stroke="#e0788f" stroke-width="2"/>
  <path d="M54 33c4-2 5 3 2 4" fill="none" stroke="#e0788f" stroke-width="2" stroke-linecap="round"/>
</svg>`;
const GIFT=`<svg viewBox="0 0 64 64" aria-hidden="true">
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
      <div class="lb-ribbon"><h2 id="login-title">ログインボーナス</h2></div>
      <p class="lb-head"><b>${days}</b>日め！ コインを ${PER_DAY}まい ${banked?'ちょきんばこに いれたよ':'もらったよ'}</p>
      ${streakText}
      <ol class="lb-grid">${cells.join('')}</ol>
      <p class="lb-total${banked?' bank':''}"><span class="lb-coin">${banked?PIGGY:COIN}</span>${banked?'ちょきんばこ':'コイン'} <b>${coins}</b>まい</p>
      ${banked?'<p class="lb-msg">コインは そのうち つかえるように なるよ。おたのしみに！</p>':''}
      <p class="lb-msg">${message}</p>
      <button class="btn lb-ok" type="button">うけとる</button>
    </div>`;
    open();
  }
  function open(){
    modal.querySelector('.lb-ok').onclick=()=>hud.closeModal('mLogin');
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
      <p class="lb-total"><span class="lb-coin">${COIN}</span>コイン <b>${coins}</b>まい</p>
      <button class="btn lb-ok" type="button">やったー！</button>
    </div>`;
    open();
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
    quiet=calm()&&window.VillageSeasons.owns('santa-outfit')?quiet+dt:0;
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
