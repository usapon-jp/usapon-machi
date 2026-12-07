/* ===== WinterAudio — クリスマスの城下町の BGM と効果音(christmas-music.js を鳴らす係) =====
   ハロウィン村(2026/index.html の AUDIO)と同じしくみ:
   - 最初のタップ/キー入力で AudioContext を起こして BGM を始める(iOS 対策)
   - 右上の ♪ ボタンでオン/オフ、オンの間は音量つまみが出る
   - 設定は localStorage の usapon-bgm / usapon-bgm-vol(ハロウィン村と共通)
   - タブを隠すと止まり、戻ると再開する
   ゲームからは window.WinterAudio.sfx('talk' | 'letter' | 'seed' | 'sparkle' | 'firework' | 'jump' | 'broom' | 'fanfare') で鳴らす */
(function(){
'use strict';
let ctx=null,master=null,musicG=null,sfxG=null,M=null,timer=0,started=false,nextT=0,bar=0;
let bookPass=null,bookBar=0,pingN=0,lastPing=0; // 絵本エンディング中は、場面に合わせた編曲で同じ曲を鳴らす
let on=true,vol=.5;
try{if(localStorage.getItem('usapon-bgm')==='off')on=false;const v=parseFloat(localStorage.getItem('usapon-bgm-vol'));if(v>=0&&v<=1)vol=v}catch(e){}

function init(){
  if(ctx)return true;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC||!window.ChristmasMusic)return false;
  try{ctx=new AC()}catch(e){return false}
  master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination);
  musicG=ctx.createGain();musicG.gain.value=on?vol:0;musicG.connect(master);
  sfxG=ctx.createGain();sfxG.gain.value=on?Math.max(.25,vol):0;sfxG.connect(master);
  M=ChristmasMusic.create(ctx,musicG);
  return true;
}
function tick(){
  if(!ctx||ctx.state!=='running')return;
  while(nextT<ctx.currentTime+.4){
    if(bookPass!=null){M.town(nextT,bookPass*32+(bookBar%32));bookBar++}
    else{M.town(nextT,bar);bar++}
    nextT+=M.barLen}
}
function startMusic(){
  if(!init())return;
  const go=()=>{if(started)return;started=true;nextT=ctx.currentTime+.15;bar=0;timer=setInterval(tick,90);tick()};
  if(ctx.state==='suspended')ctx.resume().then(go).catch(()=>{});else go();
}
function apply(){
  if(ctx){const t=ctx.currentTime;
    musicG.gain.cancelScheduledValues(t);musicG.gain.setTargetAtTime(on?vol:0,t,.08);
    sfxG.gain.cancelScheduledValues(t);sfxG.gain.setTargetAtTime(on?Math.max(.25,vol):0,t,.05)}
  try{localStorage.setItem('usapon-bgm',on?'on':'off');localStorage.setItem('usapon-bgm-vol',String(vol))}catch(e){}
}
function sfx(kind){
  if(!ctx||!on||ctx.state!=='running')return;
  try{M.sfx(kind,ctx.currentTime+.01,sfxG)}catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else if(started&&on)ctx.resume().catch(()=>{})});

// UI
const btn=document.getElementById('bgm-button'),rng=document.getElementById('bgm-volume'),row=document.getElementById('bgm-row'),mute=document.getElementById('bgm-mute');
let panel=false; // ♪ を押すと音量パネルが開く
function ui(){
  if(btn){btn.setAttribute('aria-pressed',on?'true':'false');btn.setAttribute('aria-expanded',panel?'true':'false');btn.classList.toggle('muted',!on)}
  if(mute){mute.textContent=on?'けす':'つける';mute.setAttribute('aria-label',on?'BGMをけす':'BGMをつける')}
  if(row)row.hidden=!panel;
  if(rng)rng.value=Math.round(vol*100);
}
ui();
const firstGesture=()=>{if(on)startMusic();else init()};
['pointerdown','keydown','touchstart'].forEach(ev=>window.addEventListener(ev,function once(){window.removeEventListener(ev,once,true);firstGesture()},true));
if(btn)btn.addEventListener('click',()=>{panel=!panel;ui()});
addEventListener('pointerdown',e=>{if(panel&&!e.target.closest('#bgm-row,#bgm-button')){panel=false;ui()}},true);
if(mute)mute.addEventListener('click',()=>{
  on=!on;ui();if(!init())return;
  if(on){if(!started)startMusic();else if(ctx.state==='suspended')ctx.resume().catch(()=>{})}
  apply();
});
if(rng){rng.addEventListener('input',()=>{vol=rng.value/100;apply();if(!started&&on)startMusic()});rng.addEventListener('change',()=>rng.blur())}

// 絵本エンディング用: book(0|1|2) = 編曲(0 オルゴール / 1 にぎやか / 2 しっとり)、book(null) = 町のBGMにもどる
function book(pass){
  if(pass==null){bookPass=null;return}
  if(bookPass==null){bookBar=0;pingN=0}
  bookPass=pass;
}
// 街灯がひとつ灯るたびの小さな音(つづけて灯ってもうるさくならないよう間引く)
function ping(){
  if(!ctx||!on||ctx.state!=='running')return;
  const now=performance.now();if(now-lastPing<120)return;lastPing=now;
  try{M.sfx('ping'+(pingN++),ctx.currentTime+.01,sfxG)}catch(e){}
}
window.WinterAudio={sfx,on:()=>on,book,ping};
})();
