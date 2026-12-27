// 春の お洋服の一覧（名前と色）。3Dの形は outfits.js。村のきせかえ（../wardrobe.js）からも読むので、ここでは ほかを読みこまない。
export const LOOKS=[
  {id:'fairy-sakura',kind:'fairy',name:'さくらの 妖精さん',how:'たまごさがしで 6こ みつける',colors:[0xffb3cb,0xffe3ec,0xfff6fa,0x9ccf7a,0xffd45e]},
  {id:'fairy-sumire',kind:'fairy',name:'すみれの 妖精さん',how:'たまごさがしで 12こ みつける',colors:[0xc3abf5,0xe6dbff,0xfaf6ff,0x9ccf7a,0xffd45e]},
  {id:'boy-mint',kind:'boy',name:'ミントの ベストと 短パン',how:'たまごはこびで ゴールする',colors:[0x9fdcc6,0xffe2a6,0xfffdf8,0xffc9a8,0xf79bb6]},
  {id:'boy-sora',kind:'boy',name:'そらいろの ベストと 短パン',how:'お花ばたけダッシュを さいごまで',colors:[0xa9d8f5,0xd9c9f7,0xfffdf8,0xd3c2fa,0xffb08a]},
  {id:'fairy-hime',kind:'hime',name:'お花の おひめさま',how:'お城の ティーパーティーを ひらく',colors:[0xffbfdc,0xdcc8ff,0xfffbff,0xffdf94,0xffe9a8]}];
export const lookOf=id=>LOOKS.find(l=>l.id===id);
const KEY='usapon-easter-v1',get=()=>{try{return JSON.parse(localStorage.getItem(KEY))??{};}catch{return {};}};
export const owned=()=>get().outfits??[];
export function gain(id){const s=get(),o=s.outfits??[];if(o.includes(id))return false;try{localStorage.setItem(KEY,JSON.stringify({...s,outfits:[...o,id]}));}catch{}return true;}
