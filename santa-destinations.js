// Keep each id stable for saved progress. Set houseId when it differs from the Santa id.
// easel: where its easel stands when the right of the door has no room (the big tree is by the green door;
// the firewood house's right side faces a narrow lane, so its sign stands left, toward the wide street).
// picture: the illustration on the easel by the door (christmas-pictures.js); without it a placeholder shows.
// meeting: where each Santa waits. Only the first one waits at the tree plaza; the others are spread
// around the town (never in front of their own house) so Piyo finds and talks to them one by one.
// The two Santas of the two-door house wait together, side by side. Their signs stand outside the two
// doors, and a third with both of them (pairSign) goes up between the doors once both are home.
export const santaDestinations=[
  {id:'letter',name:'緑のドアのお家',hint:'キラキラ光る緑のドアへ',meeting:[6.0,-70.4],easel:{u:-1.62,v:2.42,turn:0},picture:'./assets/pictures/green-door.jpg'},
  {id:'gift',name:'くまさんのいるお家',hint:'くまさんのいるお家へ',meeting:[16.9,-70.3],picture:'./assets/pictures/bear-house.jpg'},
  {id:'books',name:'本屋さん',hint:'本屋さんへ',meeting:[-12,-73],picture:'./assets/pictures/bookshop.jpg'},
  {id:'lanterns',name:'ランタン屋さん',hint:'ランタン屋さんへ',meeting:[10.5,-82.5],picture:'./assets/pictures/lantern-shop.jpg'},
  {id:'rabbit-pair-left',name:'ふたりのお家の青緑の玄関',hint:'川沿いの小道、青緑の玄関へ',meeting:[15.75,-97.55],easel:{u:-4.15,turn:.25},picture:'./assets/pictures/pair-left.jpg'},
  {id:'rabbit-pair-right',name:'ふたりのお家の紫の玄関',hint:'川沿いの小道、紫の玄関へ',meeting:[15,-97.8],picture:'./assets/pictures/pair-right.jpg'},
  {id:'firewood',houseId:'chimney',name:'軒下に薪のお家',hint:'仕立て屋さんの先、軒下に薪が並ぶお家へ',meeting:[-4.5,-101],easel:{u:-2.0,turn:.35},picture:'./assets/pictures/firewood-house.jpg'},
  {id:'bell',houseId:'keeper',name:'真鍮の鐘のお家',hint:'坂の上、真鍮の鐘のお家へ',meeting:[22.6,-106.2],picture:'./assets/pictures/bell-house.jpg'},
  {id:'sparrow',houseId:'shelter',name:'すずめのいるお家',hint:'お城のそば、窓辺にすずめがいるお家へ',meeting:[-6,-47.3],picture:'./assets/pictures/sorakun.jpg'},
];
export const pairSign={id:'rabbit-pair-both',name:'ふたりのお家',picture:'./assets/pictures/pair-both.jpg',of:['rabbit-pair-left','rabbit-pair-right']};
