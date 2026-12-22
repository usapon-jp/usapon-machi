// お守り屋さんの材料の一覧。スタンプを足す時は stamps/ に絵を置いて、ここに1行ふやす。
// 言葉は用意したものだけ（自由入力はしない）。文字を足したら fonts/ の書体も作り直す（README.md）。
// SUZURI の板の色。紐も おなじ色の物が付く。入稿する絵には入らない（買う時に えらびなおせる）。
export const COLORS=[
  {id:'red',variant:9247,name:'レッド',tint:'#fcb4b6',cord:'#cc3434'},{id:'pink',variant:9251,name:'ピンク',tint:'#fbd3e8',cord:'#ec7cbc'},
  {id:'orange',variant:9253,name:'オレンジ',tint:'#fbdf90',cord:'#e8a51c'},{id:'yellow',variant:9250,name:'イエロー',tint:'#f8f382',cord:'#ddd404'},
  {id:'green',variant:9249,name:'グリーン',tint:'#cdf7d6',cord:'#046454'},{id:'blue',variant:9248,name:'ブルー',tint:'#cdf0f9',cord:'#84cfe2'},
  {id:'purple',variant:9252,name:'パープル',tint:'#d8cef5',cord:'#5c3c94'},{id:'clear',variant:9246,name:'クリア',tint:'#f7fbfb',cord:'#fbfbfb'}
];
// 白い模様。絵のない所は 板の色が すける
export const PATTERNS=[
  {id:'plain',name:'なし'},{id:'ume',name:'うめ'},{id:'asanoha',name:'あさのは'},{id:'seigaiha',name:'なみ'},{id:'ichimatsu',name:'いちまつ'},
  {id:'mizutama',name:'みずたま'},{id:'yabane',name:'やばね'},{id:'kasumi',name:'かすみ'},{id:'waku',name:'ふちどり'}
];
export const STAMPS=[
  {id:'hitsuji-futari',name:'ひつじと ふたり'},{id:'hitsuji-pon',name:'ひつじと ぽん'},{id:'hitsuji-usa',name:'ひつじの うさ'},{id:'pon-hitsuji',name:'ひつじの ぽん'},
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
