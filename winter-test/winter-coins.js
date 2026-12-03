/* コイン（城下町だけで使える）。いまは数を保存するだけの最小のしくみ。
   - 保存: localStorage usapon-winter-coins-v1（数字）。「はじめからやり直す」で消える（usapon-winter- で始まるため）。
   - コインがもらえるのは 2人目のいちごサンタを送りとどけてから（設計メモ flow_design_v2）。open() がその判定。
   - 使い方: WinterCoins.total() / WinterCoins.add(2) / WinterCoins.open() */
(() => {
  const KEY='usapon-winter-coins-v1';
  const owns=key=>{try{return localStorage.getItem('usapon-village-'+key+'-v1')==='true';}catch{return false;}};
  function total(){
    try{const n=parseInt(localStorage.getItem(KEY),10);return n>0?n:0;}catch{return 0;}
  }
  function add(n){
    const next=Math.max(0,total()+n);
    try{localStorage.setItem(KEY,String(next));}catch{return false;}
    dispatchEvent(new CustomEvent('winter-coins',{detail:{total:next,added:n}}));
    return true;
  }
  // いちごサンタを何人送りとどけたか（緑の扉の家＝letter-found、ほかは santa-letter-<id>）
  function lettersHome(){
    let n=owns('letter-found')?1:0;
    try{for(const key of Object.keys(localStorage))if(/^usapon-village-santa-letter-.+-v1$/.test(key)&&localStorage.getItem(key)==='true')n++;}catch{}
    return n;
  }
  const open=()=>lettersHome()>=2;
  window.WinterCoins={total,add,open,lettersHome};
})();
