/* イースターの村の切りかえ。<html data-season="easter"> のときだけ はたらく。
   お正月・バレンタインと同じく、クリスマスの物語は「おわった」と見せるだけで、本当の記録は書きかえない。
   VillageNewYear は「クリスマスのあとの村」の共通のしるしで、season で どの村かを見分ける。 */
(()=>{
  if(document.documentElement.dataset.season!=='easter')return;
  const real=window.VillageSeasons;
  const STORY=new Set(['started-christmas','letter-found','lantern-lit','winter-wand','stick-lesson','seed-told','magic-told','coins-told','coin-gift','flight-told','ending-seen']);
  const told=key=>STORY.has(key)||key.startsWith('santa-letter-');
  window.VillageSeasons={...real,owns:key=>key==='tree-grown'?false:told(key)||real.owns(key),grant:key=>told(key)||key==='tree-grown'||real.grant(key),inventory:()=>({...real.inventory(),winterWand:true})};
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('usapon-easter-village-'+key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem('usapon-easter-village-'+key,JSON.stringify(value));return true;}catch{return false;}};
  window.VillageNewYear={season:'easter',real,read,write,test:!!window.USAPON_TEST_AREA||new URLSearchParams(location.search).has('inspect')};
  // コインは クリスマスと 同じ おさいふ。イースターでは だれでも 使える（たまごと こうかん: coins.js）
  if(window.WinterCoins)window.WinterCoins={...window.WinterCoins,open:()=>true};
  document.title='うさぽん村のイースター';
  const text=(q,v)=>{const e=document.querySelector(q);if(e)e.textContent=v;};text('header h1 span','イースター');text('#mMenu .menu-sec h3','みつけた たまご');
  const reset=document.querySelector('#btnWinterReset');if(reset)reset.hidden=true;
  const theme=document.querySelector('meta[name=theme-color]');if(theme)theme.content='#8ecdec';
  // 村の曲: 「ふわもこうさぎとひよこのイースター」か オルゴール（songs.js・box.js）。1小節ずつの 予約は 使わない
  const url=f=>new URL(f,document.currentScript.src).href,player=import(url('songs.js'));player.then(m=>m.preload('village')).catch(()=>{});
  const base=window.ChristmasMusic;if(!base)return;
  window.ChristmasMusic={...base,create(ctx,dest,opt){const old=base.create(ctx,dest,opt);let live=null;
    player.then(m=>{live=m.playSong('village',ctx,dest,{gain:.85,box:1.35});}).catch(console.warn);
    return {...old,town:(t,bar,out)=>{if(out)old.town(t,bar,out);},barLen:2};}};
  // 音楽マーク: 村の上のボタン。うた・オルゴール・けす と 音の大きさ
  import(url('music-pick.js')).then(m=>m.villageButton()).catch(console.warn);
})();
