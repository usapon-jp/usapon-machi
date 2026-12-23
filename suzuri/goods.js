// グッズの決まりごと（画面とサーバーで同じ物を使う）。2026-12-22 に SUZURI の公式ページで調べた。
import {COLORS} from '../omamori/parts.js';
export const TRIBUTE=300;
export const ITEM={id:1568,name:'アクリルお守り',size:'50×80mm・厚さ3mm',price:1045,width:737,height:1162};
export const VARIANTS=COLORS.map(({variant,id,name,tint})=>({id:variant,color:id,name,tint}));
// トリブンにも消費税が かかる見こみ。はじめの1つを出した時に、本当のねだんと くらべる
export const PRICE=ITEM.price+Math.round(TRIBUTE*1.1);
// みんなの お守りを あつめた SUZURI のページ（オモイデ）。商品ができたら 受付が ここへ足す
export const ALBUM={id:290206,url:'https://suzuri.jp/usaponshop/omoide/290206'};
export const buildMaterial=({title,texture,variant})=>({
  title,texture,price:TRIBUTE,description:'うさぽん村のお守り屋さんで、村に遊びに来た人が作ったお守りです。',
  products:[{itemId:ITEM.id,exemplaryItemVariantId:variant,published:true,resizeMode:'contain'}]
});
