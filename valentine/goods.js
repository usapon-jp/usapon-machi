// お土産を 本物の グッズにする 決まりごと（画面と うけつけで 同じ物を使う）。2026-12-27 に SUZURI の公式ページで 調べた。
import {WORDS} from './goods-draw.js';
import {LOOKS} from './outfit-list.js';
export const TRIBUTE=300;
// base は 税ぬきの もとの ねだん。variant は 見本の色（とうめい／白）。ほかの色は 買う人が お店で えらべる
export const ITEMS={
  round:{id:1636,variant:9375,name:'アンブレラマーカー（丸）',size:'30×30mm・厚さ3mm',base:700},
  square:{id:1637,variant:9383,name:'アンブレラマーカー（四角）',size:'30×30mm・厚さ3mm',base:700},
  sticker:{id:11,variant:606,name:'ステッカー',size:'いちばん長い所で 80mmまで',base:466}
};
export const priceOf=shape=>Math.floor((ITEMS[shape].base+TRIBUTE)*1.1+1e-6);
export function titleOf(d){
  const word=WORDS.find(w=>d.layers.some(l=>l.id===w.id)),piyo=d.layers.find(l=>l.k==='piyo'),look=LOOKS.find(l=>l.id===piyo?.c),kind=d.shape==='sticker'?'ステッカー':'アンブレラマーカー';
  return (word?`「${word.name}」の`:look?`${look.name.replace(/ /g,'')}のピヨちゃん `:piyo?'ピヨちゃんの':'うさぽん村のチョコの')+kind;
}
export const buildMaterial=(d,texture)=>({
  title:titleOf(d),texture,price:TRIBUTE,description:'うさぽん村のバレンタインで、チョコ工房に遊びに来た人が作ったお土産です。',
  products:[{itemId:ITEMS[d.shape].id,exemplaryItemVariantId:ITEMS[d.shape].variant,published:true,resizeMode:'contain'}]
});
