// 舞踏会の お洋服の一覧（名前と色）。3Dの形は outfits.js。村のきせかえ（../wardrobe.js）からも読むので、ここでは ほかを読みこまない。
export const THEMES=[
  {id:'berry',name:'いちご',pair:'いちごの ふたり',dress:'いちごのドレス',suit:'いちごのタキシード',
    d:[0xf0506e,0xffffff,0xfff3e4,0xd42546,0xffc2cd],s:[0xd9304f,0xa81735,0xfff6ea,0xfff0e2,0xffd27a]},
  {id:'choco',name:'チョコ',pair:'チョコの ふたり',dress:'チョコのドレス',suit:'チョコのタキシード',
    d:[0x7a4128,0xffe6cc,0xf6b9c4,0x54281a,0xc98a5c],s:[0x5e3020,0x3d1c12,0xfff0dc,0x3d1c12,0xf2b7c2]},
  {id:'rose',name:'ばら',pair:'ばらの ふたり',dress:'ばらのドレス',suit:'ばらの えんびふく',
    d:[0xb8204a,0xf7a8bc,0xffdfe6,0x86123a,0xe8587c],s:[0x30263a,0xb8204a,0xfff4f0,0x30263a,0xe8587c]},
  {id:'macaron',name:'マカロン',pair:'マカロンの ふたり',dress:'マカロンのドレス',suit:'マカロンのスーツ',
    d:[0xc3a5ee,0xfff6ff,0xbfeadb,0x9a78d2,0xffd0de],s:[0x9fdcc8,0x7cc4ae,0xfffaf4,0xc3a5ee,0xffb9cc]},
  {id:'royal',name:'お城',pair:'お城の ふたり',dress:'おひめさまのドレス',suit:'おうじさまの服',
    d:[0xffe9ef,0xf5bd55,0xffffff,0xf49ab0,0xfff7fa],s:[0xfffaf0,0xf5bd55,0xd62f4f,0x3f4f94,0xf5bd55]}];
export const LOOKS=THEMES.flatMap(t=>['dress','suit'].map(kind=>({id:t.id+'-'+kind,name:t[kind],theme:t,kind,colors:kind==='dress'?t.d:t.s})));
// チョコ工房に はじめて 入ると シェフが くれる（勝負では もらえない）
LOOKS.push({id:'chef-suit',name:'いちごの パティシエ',theme:{id:'chef',name:'パティシエ'},kind:'suit',stage:5,where:'お城の 2階の チョコ工房で\nシェフが くれるよ',colors:[0xfffaf2,0xf58fa8,0xe0375a,0xffe9ee,0xf5bd55]});
// 宝物庫の 宝箱から
LOOKS.push({id:'cupid-dress',name:'恋の キューピッド',theme:{id:'cupid',name:'キューピッド'},kind:'dress',where:'お城の 宝物庫の\n宝箱に はいってるよ',colors:[0xfffdf8,0xffb3c6,0xffffff,0xf5bd55,0xffe3ea]});
export const lookOf=id=>LOOKS.find(l=>l.id===id);
// ぼうし・かみかざりの 名前
export const HEAD_NAME={'cupid-dress':'天使の わっか','chef-suit':'コックぼうし','berry-dress':'いちごぼうし','berry-suit':'いちごの シルクハット','choco-dress':'チョコの おおきなリボン','choco-suit':'チョコケーキ ハット','rose-dress':'ばらの かんむり','rose-suit':'ばらの ぼうし','macaron-dress':'マカロンの かみかざり','macaron-suit':'マカロン ベレー','royal-dress':'おひめさまの ティアラ','royal-suit':'おうじさまの かんむり'};
