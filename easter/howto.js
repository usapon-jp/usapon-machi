// あそびかたの カード。1枚に「本物の画面」と みじかい文 1つ。はじめての時だけ 出て、あとは「？」で いつでも 読める（ゲームは 一時停止）。
import {save} from './kit.js';
import {audio,sfx} from './audio.js';
import {el,root} from './ui.js';
// ring: しるしの丸 [左から%, 上から%, 大きさ%]、hand: 指の うごき
const GUIDES={
  paint:{title:'たまごの 絵つけ',go:'はじめる！',cards:[
    {text:'たまごを なぞって<br>色を ぬろう',hand:'rub'},
    {text:'シールを えらんで<br>はろう',ring:[13.5,80,25]},
    {text:'おわったら<br>「できた！」を おしてね',ring:[81,26,37]}]},
  run:{title:'お花ばたけ ダッシュ',go:'はしる！',cards:[
    {text:'ゆびを 左右に すべらせて<br>走ろう',hand:'sway'},
    {text:'この ひかりを あつめると<br>お花が ふえるよ',ring:[79,53,42]},
    {text:'大きな お花に のると<br>大ジャンプ！',ring:[44,73,58]},
    {text:'さいごは わたげで<br>お空へ！'}]},
  carry:{title:'たまごはこび競争',go:'よーい！',cards:[
    {text:'ゆびを ゆっくり 左右に。<br>きゅうに うごくと ぐらぐら！',hand:'sway'},
    {text:'この たまごを ひろうと<br>タワーが のびるよ',ring:[49,33,29]},
    {text:'おとしても だいじょうぶ。<br>ピヨが うまれるよ！',ring:[50,71,42]}]},
  palace:{title:'お城の 春の光',ver:2,go:'お城へ！',cards:[
    {text:'ねむっている つぼみを<br>ゆびで さわってね',ring:[54,49,30]},
    {text:'光が あたって、まるが<br>いっぱいに なると さくよ'},
    {text:'3つ さかせると 上の階へ。<br>てっぺんに たまごが いるよ'},
    {text:'すべり台は 光の つぶを 10こで<br>にじいろダッシュ！'}]}
};
export const HAND='<svg viewBox="0 0 48 56"><path d="M17 31V9a5 5 0 0 1 10 0v15l11 3c4 1 6 3.500 5.500 7.500L42 45c-1 6-5 9-11 9h-5c-4 0-7-1.500-9.500-5L6 36c-3-4.500 2.500-8.500 6-5z"/></svg>';
function deck(id,{go,quit}){return new Promise(done=>{
  const G=GUIDES[id],n=G.cards.length,box=el('div','sheet howto',`<h1>${G.title}</h1><div class="pic"><img alt=""><i class="ring"></i><i class="hand">${HAND}</i></div><p aria-live="polite"></p><div class="dots">${'<i></i>'.repeat(n)}</div><button class="big"></button><button class="sub quit">${quit}</button>`),q=s=>box.querySelector(s);
  G.cards.forEach((_,k)=>{new Image().src=src(k);});function src(k){return new URL(`./assets/how/${id}${k+1}.jpg`,import.meta.url).href;}
  let k=0;const show=()=>{const c=G.cards[k];q('img').src=src(k);q('p').innerHTML=`<b>${k+1}</b><span>${c.text}</span>`;const r=q('.ring');r.hidden=!c.ring;if(c.ring){r.style.cssText=`left:${c.ring[0]}%;top:${c.ring[1]}%;width:${c.ring[2]}%`;r.getAnimations().forEach(a=>{a.cancel();a.play();});}const h=q('.hand');h.hidden=!c.hand;h.className='hand '+(c.hand??'');
    box.querySelectorAll('.dots i').forEach((d,i)=>d.classList.toggle('on',i===k));q('.big').textContent=k<n-1?'つぎ':go??G.go;q('.quit').style.visibility=k<n-1?'':'hidden';};
  const end=()=>{audio.wake();sfx('tap');box.classList.remove('on');setTimeout(()=>box.remove(),300);done();},next=()=>{if(k===n-1)return end();k++;audio.wake();sfx('tap');show();};
  q('.big').onclick=next;q('.quit').onclick=end;
  // 絵を 横に すべらせても めくれる
  let x=null;const pic=q('.pic');pic.onpointerdown=e=>{x=e.clientX;};pic.onpointerup=e=>{if(x===null)return;const d=e.clientX-x;x=null;if(d>40&&k){k--;show();}else if(d<40&&k<n-1)next();};
  show();root.append(box);requestAnimationFrame(()=>box.classList.add('on'));});}
// はじめる前。はじめての人には カード、2回目からは「はじめる」だけ
export async function intro(id,{choice=null}={}){
  const G=GUIDES[id],seen=save.get().how??{},ask=el('button','round ask','？');ask.setAttribute('aria-label','あそびかた');root.append(ask);
  let open=false;ask.onclick=async()=>{if(open)return;open=true;const mine=!window.__manual;window.__manual=true;audio.duck(.4);root.classList.add('reading');await deck(id,{go:'つづける',quit:'とじる'});root.classList.remove('reading');audio.duck(1);if(mine)window.__manual=false;open=false;};
  if(!(seen[id]>=(G.ver??1))){open=true;await deck(id,{quit:'とばす'});open=false;save.set({how:{...save.get().how,[id]:G.ver??1}});return;}
  if(choice)return new Promise(done=>{const c=el('div','sheet again',`<h1>${G.title}</h1>`);choice.forEach(([k,t],i)=>{const b=el('button',i?'sub':'big',t);b.onclick=()=>{audio.wake();sfx('tap');c.classList.remove('on');setTimeout(()=>c.remove(),300);done(k);};c.append(b);});root.append(c);requestAnimationFrame(()=>c.classList.add('on'));});
  await new Promise(done=>{const c=el('div','sheet again',`<h1>${G.title}</h1><button class="big">${G.go}</button>`);root.append(c);requestAnimationFrame(()=>c.classList.add('on'));c.querySelector('.big').onclick=()=>{audio.wake();sfx('tap');c.classList.remove('on');setTimeout(()=>c.remove(),300);done();};});
}
