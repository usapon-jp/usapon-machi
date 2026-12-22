// グッズの決まりごと（画面とサーバーで同じ物を使う）。2026-12-22 に SUZURI の公式ページで調べた。
export const TRIBUTE=300;
export const ITEM={id:1568,name:'アクリルお守り',size:'50×80mm・厚さ3mm',price:1045,width:737,height:1162};
export const VARIANTS=[
  {id:9246,name:'クリア',tint:'#f4f8f8'},{id:9247,name:'レッド',tint:'#e98d86'},{id:9252,name:'パープル',tint:'#b9a0d8'},{id:9251,name:'ピンク',tint:'#f4b3c6'},
  {id:9248,name:'ブルー',tint:'#92b8e4'},{id:9249,name:'グリーン',tint:'#9fd0a8'},{id:9250,name:'イエロー',tint:'#f4e08a'},{id:9253,name:'オレンジ',tint:'#f5bd84'}
];
// トリブンにも消費税が かかる見こみ。はじめの1つを出した時に、本当のねだんと くらべる
export const PRICE=ITEM.price+Math.round(TRIBUTE*1.1);
export const buildMaterial=({title,texture,variant})=>({
  title,texture,price:TRIBUTE,description:'うさぽん村のお守り屋さんで、村に遊びに来た人が作ったお守りです。',
  products:[{itemId:ITEM.id,exemplaryItemVariantId:variant,published:true,resizeMode:'contain'}]
});
