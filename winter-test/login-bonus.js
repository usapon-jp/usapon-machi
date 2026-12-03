// ログインボーナス：1日1回、その日はじめて城下町を開いたら コイン2まい。7日目まで（最大14まい）。
// コインがもらえるようになる（2人目のいちごサンタを送りとどける）までは出ない。
// 日にちはブラウザの時計（その人の時間）で数える。休んだ日があっても 日数は へらない（スタンプカード式）。
// 「れんぞく ○日」は 続けて来た日数（休むと 1 にもどる）。
// 保存: localStorage usapon-winter-login-v1 = {days, last:'YYYY-MM-DD', streak}
// 試すとき: URL に ?loginbonus （今日のぶんを もう一度）、?loginbonus=5 （5日目のカードを見る。保存はしない）
const KEY='usapon-winter-login-v1', DAYS=7, PER_DAY=2;

const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function load(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v.days==='number')return v;}catch{}
  return {days:0,last:'',streak:0};
}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true;}catch{return false;}}

// Piyo in a Santa hat: the stamp for a day already collected.
const PIYO=`<svg viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="36" r="20" fill="#ffd94a" stroke="#e0a91c" stroke-width="2"/>
  <path d="M14 30c2-13 11-20 22-19 8 1 13 6 15 12-9-3-26-2-37 7z" fill="#e23a4c" stroke="#b71f33" stroke-width="2" stroke-linejoin="round"/>
  <path d="M12 31c9-7 27-10 40-6 1.5.5 2 2.6.4 3.4-12-3-27-1-38 6-1.6 1-3.6-2-2.4-3.4z" fill="#fff" stroke="#e9dccb" stroke-width="1.4"/>
  <circle cx="48" cy="14" r="5" fill="#fff" stroke="#e9dccb" stroke-width="1.4"/>
  <circle cx="25" cy="38" r="2.6" fill="#3b2730"/><circle cx="39" cy="38" r="2.6" fill="#3b2730"/>
  <circle cx="25.8" cy="37.1" r=".9" fill="#fff"/><circle cx="39.8" cy="37.1" r=".9" fill="#fff"/>
  <path d="M28.5 42.5h7l-3.5 4z" fill="#ff9a3c" stroke="#e07a1c" stroke-width="1.2" stroke-linejoin="round"/>
  <ellipse cx="20" cy="44" rx="3.2" ry="2" fill="#ff9fa8" opacity=".75"/><ellipse cx="44" cy="44" rx="3.2" ry="2" fill="#ff9fa8" opacity=".75"/>
</svg>`;
const COIN=`<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffcf3f" stroke="#d99a12" stroke-width="2"/>
  <circle cx="16" cy="16" r="9" fill="none" stroke="#f3ae1e" stroke-width="1.5"/>
  <path d="m16 9.5 1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5z" fill="#fff4c4"/></svg>`;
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

  function show(days,streak,coins){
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
      <p class="lb-head"><b>${days}</b>日め！ コインを ${PER_DAY}まい もらったよ</p>
      ${streakText}
      <ol class="lb-grid">${cells.join('')}</ol>
      <p class="lb-total"><span class="lb-coin">${COIN}</span>コイン <b>${coins}</b>まい</p>
      <p class="lb-msg">${message}</p>
      <button class="btn lb-ok" type="button">うけとる</button>
    </div>`;
    modal.querySelector('.lb-ok').onclick=()=>hud.closeModal('mLogin');
    hud.openModal('mLogin');
    window.WinterAudio?.sfx('fanfare');
    setTimeout(()=>window.WinterAudio?.sfx('seed'),650);
  }

  function claim(){
    const v=load(),now=new Date(),today=dayKey(now);
    if(v.days>=DAYS||v.last===today)return false;
    const y=new Date(now);y.setDate(y.getDate()-1);
    v.streak=v.last===dayKey(y)?v.streak+1:1;
    v.days++;v.last=today;
    // Coins first, then the day: if either write fails, nothing is used up and it can be tried again.
    if(!window.WinterCoins.add(PER_DAY))return false;
    if(!save(v)){window.WinterCoins.add(-PER_DAY);return false;}
    show(v.days,v.streak,window.WinterCoins.total());
    return true;
  }

  function update(dt){
    if(shown)return;
    // Wait until Piyo has been free for a moment (no talk, scene or card), so the card never cuts into a story.
    quiet=calm()?quiet+dt:0;
    if(quiet<1.2)return;
    shown=true;
    if(forced){show(preview,preview,window.WinterCoins.total());return;}
    if(window.WinterCoins.open())claim();
    else shown=false,quiet=-4; // coins not open yet: look again a little later (after the 2nd Santa)
  }
  return {update};
}
