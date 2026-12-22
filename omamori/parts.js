// お守り屋さんの材料の一覧。スタンプを足す時は stamps/ に絵を置いて、ここに1行ふやす。
// 言葉は用意したものだけ（自由入力はしない）。文字を足したら fonts/ の書体も作り直す（README.md）。
export const COLORS=[
  {id:'clear',name:'とうめい'},
  {id:'shu',name:'しゅいろ',main:'#cf4b3e',sub:'#e0695a',line:'#f6d79a'},
  {id:'momo',name:'もも',main:'#f3b3b9',sub:'#f9cdd0',line:'#ffffff'},
  {id:'kinari',name:'きなり',main:'#fbf0db',sub:'#f3dfbc',line:'#cf4b3e'},
  {id:'yuzu',name:'ゆず',main:'#f6cf69',sub:'#fbe09a',line:'#ffffff'},
  {id:'matcha',name:'まっちゃ',main:'#8fac72',sub:'#a8c08d',line:'#fdf3d3'},
  {id:'sora',name:'そら',main:'#9cc7dc',sub:'#b9d9e8',line:'#ffffff'},
  {id:'fuji',name:'ふじ',main:'#a893c9',sub:'#beadd9',line:'#fdf3d3'},
  {id:'yoru',name:'よぞら',main:'#3f4a72',sub:'#525e8a',line:'#f6d79a'}
];
export const PATTERNS=[
  {id:'plain',name:'むじ'},{id:'ichimatsu',name:'いちまつ'},{id:'seigaiha',name:'なみ'},
  {id:'asanoha',name:'あさのは'},{id:'mizutama',name:'みずたま'},{id:'yabane',name:'やばね'}
];
export const CORDS=[
  {id:'shu',name:'しゅいろ',color:'#c9483c'},{id:'kin',name:'きん',color:'#d9aa4c'},{id:'shiro',name:'しろ',color:'#fdf8ee'},
  {id:'momo',name:'もも',color:'#ec9aa6'},{id:'sora',name:'そら',color:'#7fb2cf'},{id:'fuji',name:'ふじ',color:'#9a83c0'}
];
export const STAMPS=[
  {id:'usa',name:'うさ'},{id:'pon',name:'ぽん'},{id:'piyo',name:'ピヨちゃん'},{id:'daruma-rabbit',name:'だるまのうさぎ'},
  {id:'daruma',name:'うさぎだるま'},{id:'kagamimochi',name:'かがみもち'},{id:'kadomatsu',name:'かどまつ'},
  {id:'shimekazari',name:'しめかざり'},{id:'hagoita',name:'はごいた'},{id:'hamaya',name:'はまや'},{id:'usagi-kite',name:'たこ'}
];
export const WORDS=[
  ['fuku','福'],['shiawase','しあわせ'],['egao','えがお'],['kaiun','開運'],['kenko','健康'],['nakayoshi','なかよし'],
  ['yume','ゆめ'],['kanai','家内安全'],['gokaku','合格'],['tabi','たびの安全'],['yukkuri','ゆっくり'],['oyatsu','おやつ'],
  ['yokuneru','よく寝る'],['daisuki','だいすき'],['negai','ねがいごと'],['nenga','賀正']
].map(([id,text])=>({id,text}));
export const PLATES=[{id:'kinari',name:'しろい札'},{id:'shu',name:'あかい札'},{id:'none',name:'文字だけ'}];
export const DECOS=[
  {id:'ume-shu',name:'うめ',shape:'ume',color:'#d9564b'},{id:'ume-shiro',name:'しろうめ',shape:'ume',color:'#fffaf0'},
  {id:'sakura',name:'さくら',shape:'sakura',color:'#f6b6c1'},{id:'star',name:'ほし',shape:'star',color:'#f5c64f'},
  {id:'kira',name:'きらきら',shape:'kira',color:'#f5c64f'},{id:'heart',name:'ハート',shape:'heart',color:'#e8748a'},
  {id:'clover',name:'よつば',shape:'clover',color:'#7fa764'},{id:'kumo',name:'くも',shape:'kumo',color:'#fffaf0'},
  {id:'mizuhiki',name:'みずひき',shape:'mizuhiki',color:'#d9564b'},{id:'hinode',name:'ひので',shape:'hinode',color:'#e4604e'}
];
export const byId=(list,id)=>list.find(item=>item.id===id)??list[0];
export const titleOf=design=>{
  const word=design.layers.findLast(layer=>layer.kind==='word');
  return word?`「${byId(WORDS,word.id).text}」のお守り`:'うさぽんのお守り';
};
