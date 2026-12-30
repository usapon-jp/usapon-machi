// 無料のおみくじ（1日1回）と、大吉のごほうび（記念カードと きせかえ）。
// 12/31 の手描きおみくじ発表・お正月パックとは べつもの。お金も コインも つかわない。
// 記録: usapon-newyear-omikuji-v1 = {last:'2027-01-01',result,line,miss,draws,cards:[...]}
//       usapon-newyear-outfits-v1 = ["ny-haregi", ...]
export const RULE={daikichi:.25,sureAfter:3}; // 大吉の確率。大吉なしが この日数つづいたら、つぎは かならず大吉
export const OUTFITS=[['ny-haregi','はれぎケープ'],['ny-shimenawa','しめなわの くびかざり'],['ny-hachimaki','こうはく はちまき'],['ny-ume','うめの かみかざり']];
// [id, 名前, ことば, 絵（id と ちがう時）]
const CARDS=[['usa','うさ','のんびり いこうね','hitsuji-usa'],['pon','ぽん','いっしょに わらおう','pon-hitsuji'],['piyo','ピヨちゃん','はじめの いっぽ！'],['daruma-rabbit','だるまうさぎ','ころんでも だいじょうぶ']];
// おみくじは 後日公開。READY を true にするまでは ひけず、「後日公開」と 案内する（絵が そろったら true に）。
// お正月の あいさつと お年玉は、おみくじとは べつに 元日の 0時（日本時間）から（isNewYear）。
// テストページだけは ?omikuji=open で 先に ためせる
export const OPENS=Date.parse('2027-01-01T00:00:00+09:00');
const EARLY=!!window.USAPON_TEST_AREA&&new URLSearchParams(location.search).get('omikuji')==='open';
export const READY=false;
export const isNewYear=()=>EARLY||Date.now()>=OPENS;
export const isOpen=()=>EARLY||READY&&Date.now()>=OPENS;
const OTHERS=['中吉','中吉','小吉','吉','末吉'];
const LINES={
  大吉:['とびきりの いちねんの はじまり！\nえがおが えがおを つれてくるよ','ねがいごとが すくすく そだつ とし\nだいすきな ひとにも おすそわけ'],
  中吉:['すこし まわりみちした さきに\nすてきな けしきが まっているよ','ゆっくり あるくと\nちいさな しあわせに 気づけるよ'],
  小吉:['きょうの おやつが\nいつもより おいしく なる予感','ポケットに はいるくらいの\nいいことが ころころ やってくるよ'],
  吉:['いつもの まいにちが\nいちばんの たからもの','あったかい ものを のんで\nほっと すると うまくいくよ'],
  末吉:['これから どんどん よくなるよ\nおたのしみは あとの ほうに','つぼみの とし\nはるに なったら ぽんっと ひらくよ']
};
const WORDS=[['おねがい','あせらず 大きく そだつ'],['おともだち','「やあ」で なかよし'],['さがしもの','お茶を のむと でてくる'],['おでかけ','まがりかどに いいこと'],['おべんきょう','すきな ものから'],['おなか','おもちは よく かんで']];
const pick=list=>list[Math.floor(Math.random()*list.length)];
export const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const picture=id=>CARDS.find(card=>card[0]===id)?.[3]??id;
const load=name=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=new URL(`../omamori/stamps/${name}.webp`,import.meta.url).href;});
const SERIF='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';

export function createOmikuji({hud,outfit,album,onChange}){
  const NY=window.VillageNewYear;
  let state={last:null,result:null,line:'',miss:0,draws:0,cards:[],...NY.read('omikuji-v1',{})};
  const save=()=>NY.write('omikuji-v1',state);
  const modal=document.createElement('div');
  modal.className='modal';modal.id='mOmikuji';
  modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','ny-fortune');
  modal.innerHTML=`<div class="ny-sheet">
    <div class="ny-paper"><p class="ny-head">うさぽん神社　おみくじ</p>
      <div class="ny-main"><h2 id="ny-fortune"></h2><p class="ny-line"></p><img class="ny-friend" alt=""></div>
      <dl class="ny-words"></dl></div>
    <div class="ny-gift" hidden><p><b>大吉の ごほうび！</b></p><div class="ny-gift-row"></div><p class="ny-gift-note"></p></div>
    <p class="ny-next"></p>
    <div class="ny-buttons"><button class="btn" type="button" data-a="wear" hidden>きてみる</button><button class="btn sub" type="button" data-a="close">とじる</button></div>
    <div class="ny-buttons ny-test" hidden><button class="btn sub" type="button" data-a="again">もういちど引く（テスト用）</button><button class="btn sub" type="button" data-a="lucky">大吉を引く（テスト用）</button></div>
  </div>`;
  document.querySelector('#game').append(modal);
  const $=s=>modal.querySelector(s);
  let gift=null,again=null;

  function decide(force){
    const lucky=force||state.miss>=RULE.sureAfter||Math.random()<RULE.daikichi;
    const result=lucky?'大吉':pick(OTHERS);
    state={...state,last:today(),result,line:pick(LINES[result]),miss:lucky?0:state.miss+1,draws:state.draws+1,friend:pick(CARDS)[0],
      words:[...WORDS].sort(()=>Math.random()-.5).slice(0,3)};
    if(lucky)state.gift=reward();else delete state.gift;
    const saved=save();
    onChange?.();
    if(!saved)setTimeout(()=>hud.toast('このブラウザでは おみくじを 保存できませんでした'),1200);
    return state;
  }
  // 大吉ごとに、まだ もっていない カードと きせかえを 1つずつ
  function reward(){
    const card=CARDS.find(([id])=>!state.cards.includes(id))??pick(CARDS);
    if(!state.cards.includes(card[0]))state.cards=[...state.cards,card[0]];
    const have=NY.read('outfits-v1',[]),next=OUTFITS.find(([id])=>!have.includes(id));
    if(next){
      NY.write('outfits-v1',[...have,next[0]]);
      // はじめての服: かってに着せず、きてみる・おきがえ で えらべるようにする
      if(!outfit.wearing()){outfit.setBare(true);outfit.show(true);}
    }
    return {card:card[0],outfit:next?.[0]??null};
  }
  function show(fresh){
    const lucky=state.result==='大吉';
    modal.classList.toggle('lucky',lucky);
    $('#ny-fortune').textContent=state.result;$('.ny-line').textContent=state.line;
    $('.ny-friend').src=new URL(`../omamori/stamps/${picture(state.gift?.card??state.friend)}.webp`,import.meta.url).href;
    $('.ny-words').replaceChildren(...(state.words??[]).flatMap(([a,b])=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;return [t,d];}));
    gift=lucky?state.gift:null;
    $('.ny-gift').hidden=!gift;
    const row=$('.ny-gift-row');row.replaceChildren();
    const wear=$('[data-a=wear]');wear.hidden=!gift?.outfit||gift.outfit===outfit.current()&&outfit.clothed();
    if(gift){
      const outfitName=OUTFITS.find(([id])=>id===gift.outfit)?.[1];
      const add=(src,text)=>{const f=document.createElement('figure'),im=document.createElement('img'),c=document.createElement('figcaption');im.alt='';im.src=src;c.textContent=text;f.append(im,c);row.append(f);};
      drawCard(gift.card).then(url=>{
        if(url){add(url,'記念カード');album.keep('omikuji-'+gift.card,url,'omikuji');}
        if(outfitName)add(`./assets/piyo-outfit/cards/${gift.outfit}.jpg`,outfitName);
      });
      $('.ny-gift-note').textContent=outfitName?'カードは アルバム、きせかえは リュックの「おきがえ」に 入ったよ':'カードは アルバムに 入ったよ';
    }
    $('.ny-next').textContent=fresh?'おみくじは 1日1回。また あした 引けるよ':'きょうの おみくじは これ。また あした 引けるよ';
    $('.ny-test').hidden=!NY.test;
    hud.openModal('mOmikuji');
  }
  modal.addEventListener('click',async event=>{
    const action=event.target.closest('button')?.dataset.a;
    if(!action)return;
    if(action==='wear'){
      hud.closeModal('mOmikuji');
      outfit.show(true);
      if(!await outfit.wear(gift.outfit,{animate:true}))hud.toast('いまは きがえられなかったよ');
      else hud.toast('にあってる！');
      return;
    }
    hud.closeModal('mOmikuji');
    if(action!=='close')again?.(action==='lucky');
  });
  return {show,decide,drawnToday:()=>state.last===today(),drawn:()=>state.draws>0,cards:()=>state.cards,onAgain:fn=>{again=fn;},drawCard};
}

// 記念カード（900×1260）
async function drawCard(id){
  const [,name,word]=CARDS.find(c=>c[0]===id);
  const W=900,H=1260,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');
  const round=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);};
  const gold=g.createLinearGradient(0,0,W,H);
  [['#f8e2a6',0],['#d2a04a',.2],['#fff0c4',.38],['#c99243',.58],['#f5dc9c',.78],['#c08a3a',1]].forEach(([v,t])=>gold.addColorStop(t,v));
  g.fillStyle=gold;g.fillRect(0,0,W,H);
  round(30,30,W-60,H-60,34);g.save();g.clip();
  g.fillStyle='#b92f35';g.fillRect(0,0,W,H);
  // 青海波（せいがいは）
  g.lineWidth=3;
  for(let y=0,r=0;y<H+90;y+=36,r++)for(let x=(r%2)*62-62;x<W+90;x+=124)for(const k of [62,44,26]){
    g.beginPath();g.arc(x,y+30,k,Math.PI,0);g.strokeStyle='#e9b65a55';if(k===62){g.fillStyle='#b92f35';g.fill();}g.stroke();
  }
  const sun=g.createRadialGradient(450,600,60,450,600,400);sun.addColorStop(0,'#fffdf4');sun.addColorStop(1,'#ffefd0');
  g.beginPath();g.arc(450,600,372,0,7);g.fillStyle=sun;g.fill();g.lineWidth=9;g.strokeStyle='#e4b04e';g.stroke();
  // 梅と 金の つぶ
  const ume=(x,y,s,color)=>{
    g.fillStyle=color;for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;g.beginPath();g.arc(x+Math.cos(a)*s*.62,y+Math.sin(a)*s*.62,s*.52,0,7);g.fill();}
    g.fillStyle='#f3c45a';g.beginPath();g.arc(x,y,s*.24,0,7);g.fill();
  };
  [[118,300,44,'#fff4ec'],[190,226,28,'#f2a5ae'],[790,930,48,'#fff4ec'],[716,1004,30,'#f2a5ae'],[110,905,34,'#f2a5ae'],[806,330,34,'#f2a5ae'],[742,252,24,'#fff4ec']].forEach(a=>ume(...a));
  for(let i=0;i<44;i++){g.fillStyle='#f3cf7acc';g.beginPath();g.arc((i*197)%W,(i*331)%H,2+(i*7)%5,0,7);g.fill();}
  try{
    const im=await load(picture(id)),k=Math.min(560/im.width,560/im.height),w=im.width*k,h=im.height*k;
    g.save();g.shadowColor='#7a2a2055';g.shadowBlur=26;g.shadowOffsetY=16;g.imageSmoothingQuality='high';
    g.drawImage(im,450-w/2,890-h,w,h);g.restore();
  }catch{g.restore();return null;}
  g.textAlign='center';g.textBaseline='middle';
  // 上の「大吉」
  round(300,74,300,170,26);g.fillStyle='#fff6e2';g.fill();g.lineWidth=6;g.strokeStyle='#e4b04e';g.stroke();
  g.fillStyle='#b3262c';g.font=`800 122px ${SERIF}`;g.fillText('大吉',450,164);
  // 下の名札
  round(120,1010,660,170,30);g.fillStyle='#fff6e2';g.fill();g.stroke();
  g.fillStyle='#6b3038';g.font='800 50px "Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif';g.fillText(word,450,1070);
  g.fillStyle='#a0703a';g.font='700 30px "Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif';g.fillText(`うさぽん村のお正月 2027　${name}`,450,1134);
  g.restore();
  return c.toDataURL('image/jpeg',.9);
}
