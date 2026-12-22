/* お正月の村の切りかえ。<html data-season="newyear"> のときだけ はたらき、クリスマスの村では何もしない。
   - 印は index.html の先頭（?season=newyear）か、テストページの組み立て（tools/build-test-site.mjs）がつける。
   - クリスマスの物語の途中の人も そのまま歩けるよう、物語の進み具合を「おわった」と見せる。
     本当の記録は書きかえない（window.VillageNewYear.real で本当の記録を読む）。
   - お正月の記録は usapon-newyear- で始まる名前に置く。 */
(()=>{
  if(document.documentElement.dataset.season!=='newyear')return;
  const real=window.VillageSeasons;
  const STORY=new Set(['started-christmas','letter-found','lantern-lit','winter-wand','stick-lesson','seed-told',
    'magic-told','coins-told','coin-gift','flight-told','ending-seen']);
  const told=key=>STORY.has(key)||key.startsWith('santa-letter-');
  window.VillageSeasons={...real,
    // tree-grown は「まだ」: 大きくなったツリーと まわりのサンタは クリスマスだけ
    owns:key=>key==='tree-grown'?false:told(key)||real.owns(key),
    grant:key=>told(key)||key==='tree-grown'||real.grant(key),
    inventory:()=>({...real.inventory(),winterWand:true})
  };
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('usapon-newyear-'+key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem('usapon-newyear-'+key,JSON.stringify(value));return true;}catch{return false;}};
  window.VillageNewYear={real,read,write,test:!!window.USAPON_TEST_AREA||new URLSearchParams(location.search).has('inspect')};

  document.title='うさぽん村のお正月';
  const text=(selector,value)=>{const e=document.querySelector(selector);if(e)e.textContent=value;};
  text('header h1 span','お正月');
  text('#mMenu .menu-sec h3','お正月の おさんぽ');
  // クリスマスの やり直しボタンは、お正月には出さない
  const reset=document.querySelector('#btnWinterReset');if(reset)reset.hidden=true;
  for(const name of ['village','race']){
    const style=document.createElement('link');style.rel='stylesheet';style.href=`./shogatsu/${name}.css`;
    document.head.append(style);
  }
})();
