// とびだす クリスマスカード（xmas-gift.js から使う）。
// 3まいの絵を かさねた 2.5D のカード: 奥 = お空とお城、まんなか = 町とツリー（ゲームの中で撮影した絵）、
// 手前 = ブッシュ・ド・ノエルの うさぎさん（看板の絵の 背景なし版）。そのあいだに 雪とキラキラを コードで描く。
// かたむけると 奥ほど ゆっくり、手前ほど 大きく うごいて とびだして見える。うさぎさんの ふちは ひかる。
// うごかし方: ゆび / マウスで なぞる、スマホを かたむける（iPhone は ボタンで 許可）。何もしないと ゆらゆら。
// うらがえすと、いちごサンタからの メリークリスマスの お手紙。

const TEXT={
  flip:'うらがえす',flipBack:'おもてに もどす',close:'とじる',
  motion:'スマホを かたむけて うごかす',motionOn:'かたむけ中',
  merry:'Merry Christmas',
  to:'ピヨちゃんへ',from:'いちごサンタより',
  hint:'なぞると うごくよ'
};
const SKY=new URL('./assets/popcards/bg-sky.webp',import.meta.url).href;
const TOWN=new URL('./assets/popcards/bg-town.webp',import.meta.url).href;

let motionGranted=false;
const listeners=new Set();
let orientation=null;
function onOrient(e){
  if(e.beta==null||e.gamma==null)return;
  orientation??={b0:e.beta,g0:e.gamma};
  const x=Math.max(-1,Math.min(1,(e.gamma-orientation.g0)/22)),y=Math.max(-1,Math.min(1,(e.beta-orientation.b0)/22));
  for(const fn of listeners)fn(x,y);
}
async function askMotion(){
  try{
    if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){
      const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')return false;
    }
    if(!motionGranted){addEventListener('deviceorientation',onOrient);motionGranted=true;}
    orientation=null;return true;
  }catch{return false;}
}
const motionNeedsButton=()=>matchMedia('(pointer:coarse)').matches&&typeof DeviceOrientationEvent!=='undefined';

// One card. card: {id,name,front,letter,mark}. Returns {el,destroy,setFlip}.
export function buildPopCard(card,{interactive=true,dateText=''}={}){
  const el=document.createElement('div');el.className='xc-card';
  el.innerHTML=`<div class="xc-inner">
    <div class="xc-face xc-front">
      <div class="xc-clip">
        <img class="xc-l xc-sky" alt="" draggable="false">
        <img class="xc-l xc-town" alt="" draggable="false">
        <canvas class="xc-snow"></canvas>
        <div class="xc-holo"></div>
      </div>
      <div class="xc-pop"><img alt="" draggable="false"></div>
      <div class="xc-plate"><b>${TEXT.merry}</b><span></span></div>
      <div class="xc-frame"></div>
      <div class="xc-shine"></div>
    </div>
    <div class="xc-face xc-back">
      <div class="xc-stamp"><img alt="" draggable="false"></div>
      <div class="xc-post"><span>うさぽん村</span><b></b><span>12.25</span></div>
      <p class="xc-to">${TEXT.to}</p><p class="xc-note"></p><p class="xc-from"></p>
    </div></div>`;
  const q=s=>el.querySelector(s);
  q('.xc-sky').src=SKY;q('.xc-town').src=TOWN;
  for(const img of el.querySelectorAll('.xc-sky,.xc-town'))img.onerror=()=>{img.hidden=true;};
  q('.xc-pop img').src=card.front;q('.xc-pop img').alt=card.name+'の カード';
  q('.xc-plate span').textContent=card.name;
  q('.xc-stamp img').src=card.front;
  q('.xc-post b').textContent=card.mark;
  q('.xc-note').textContent=card.letter;
  q('.xc-from').textContent=TEXT.from+(dateText?'\n'+dateText:'');
  // ---- motion ----
  let tx=0,ty=0,x=0,y=0,drag=null,lastInput=-1e9,raf=0,t0=performance.now(),flipped=false,alive=true,fa=0;
  const front=q('.xc-front'),back=q('.xc-back'),inner=q('.xc-inner'),sky=q('.xc-sky'),town=q('.xc-town'),pop=q('.xc-pop'),holo=q('.xc-holo'),shine=q('.xc-shine'),snowC=q('.xc-snow');
  const setInput=(nx,ny)=>{tx=Math.max(-1,Math.min(1,nx));ty=Math.max(-1,Math.min(1,ny));lastInput=performance.now();};
  if(interactive){
    el.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,tx,ty};el.setPointerCapture?.(e.pointerId);});
    el.addEventListener('pointermove',e=>{
      const r=el.getBoundingClientRect();
      if(drag)setInput(drag.tx+(e.clientX-drag.x)/(r.width*.45),drag.ty+(e.clientY-drag.y)/(r.height*.45));
      else if(e.pointerType==='mouse')setInput(((e.clientX-r.left)/r.width-.5)*2,((e.clientY-r.top)/r.height-.5)*2);
    });
    const up=()=>{drag=null;};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!drag)lastInput=-1e9;});
  }
  const orient=(nx,ny)=>{if(!drag)setInput(nx,ny);};listeners.add(orient);
  // snow + sparkles
  const flakes=Array.from({length:38},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.8,v:.03+Math.random()*.05,s:Math.random()*6,z:Math.random()}));
  const twinkles=Array.from({length:14},()=>({x:.15+Math.random()*.7,y:.25+Math.random()*.55,t:Math.random()*6,r:3+Math.random()*4}));
  const sg=snowC.getContext('2d');
  function tick(now){
    if(!alive)return;
    const t=(now-t0)/1000;
    const idle=now-lastInput>2200;
    const goalX=idle?Math.sin(t*.7)*.35:tx,goalY=idle?Math.sin(t*.53+1)*.22:ty;
    x+=(goalX-x)*.12;y+=(goalY-y)*.12;
    const rotY=x*16,rotX=-y*14;
    fa+=((flipped?180:0)-fa)*.14;
    const showBack=Math.abs(((rotY+fa)%360+360)%360-180)<90;
    front.style.visibility=showBack?'hidden':'';back.style.visibility=showBack?'':'hidden';
    inner.style.transform=`rotateX(${rotX}deg) rotateY(${rotY+fa}deg) translateZ(${Math.sin(fa/180*Math.PI)*-60}px)`;
    sky.style.transform=`translate3d(${-x*3}%,${-y*2.5}%,0) scale(1.12)`;
    town.style.transform=`translate3d(${-x*7}%,${-y*5}%,0) scale(1.18)`;
    pop.style.transform=`translate3d(${x*9}%,${y*5}%,60px) scale(${1.02+Math.abs(x)*.03})`;
    holo.style.backgroundPosition=`${50+x*50}% ${50+y*50}%`;
    shine.style.background=`radial-gradient(circle at ${50+x*45}% ${35+y*40}%,rgba(255,255,255,.35),rgba(255,255,255,0) 45%)`;
    // snow
    const w=snowC.clientWidth,h=snowC.clientHeight,d=Math.min(2,devicePixelRatio||1);
    if(w&&(snowC.width!==Math.round(w*d)||snowC.height!==Math.round(h*d))){snowC.width=Math.round(w*d);snowC.height=Math.round(h*d);}
    sg.setTransform(d,0,0,d,0,0);sg.clearRect(0,0,w,h);
    for(const f of flakes){f.y+=f.v/60;if(f.y>1.05)f.y=-.05;f.s+=.02;
      const px=(f.x+Math.sin(f.s)*.02-x*.05*(f.z+.5))*w,py=(f.y-y*.03*(f.z+.5))*h;
      sg.globalAlpha=.55+f.z*.4;sg.fillStyle='#fff';sg.beginPath();sg.arc(px,py,f.r*(1+f.z),0,7);sg.fill();}
    for(const s of twinkles){const a=Math.max(0,Math.sin(t*2.2+s.t));if(a<.05)continue;const px=(s.x+x*.06)*w,py=(s.y+y*.04)*h,r=s.r*a;
      sg.globalAlpha=a;sg.fillStyle='#fff6c8';sg.beginPath();sg.moveTo(px,py-r*2);sg.lineTo(px+r*.4,py-r*.4);sg.lineTo(px+r*2,py);sg.lineTo(px+r*.4,py+r*.4);
      sg.lineTo(px,py+r*2);sg.lineTo(px-r*.4,py+r*.4);sg.lineTo(px-r*2,py);sg.lineTo(px-r*.4,py-r*.4);sg.fill();}
    sg.globalAlpha=1;
    raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
  return {el,
    setFlip(v){flipped=v;el.classList.toggle('flipped',v);},
    flipped:()=>flipped,
    destroy(){alive=false;cancelAnimationFrame(raf);listeners.delete(orient);}};
}

// Full screen viewer with flip / motion / close.
export function openPopCard(card,{dateText='',fresh=false,onClose}={}){
  const root=document.createElement('div');root.className='modal on xc-view'+(fresh?' fresh':'');root.setAttribute('role','dialog');root.setAttribute('aria-label',card.name+'の カード');
  root.innerHTML=`<div class="xc-rays"></div><div class="xc-stage"></div><p class="xc-hint">${TEXT.hint}</p>
    <div class="xc-btns"><button type="button" class="xc-flip">${TEXT.flip}</button><button type="button" class="xc-motion" hidden>${TEXT.motion}</button><button type="button" class="xc-close">${TEXT.close}</button></div>`;
  const pc=buildPopCard(card,{dateText});
  root.querySelector('.xc-stage').append(pc.el);
  const flipBtn=root.querySelector('.xc-flip'),motionBtn=root.querySelector('.xc-motion');
  flipBtn.onclick=()=>{pc.setFlip(!pc.flipped());flipBtn.textContent=pc.flipped()?TEXT.flipBack:TEXT.flip;window.WinterAudio?.sfx?.('talk');};
  if(motionNeedsButton()){motionBtn.hidden=false;if(motionGranted)motionBtn.textContent=TEXT.motionOn;}
  motionBtn.onclick=async()=>{if(await askMotion())motionBtn.textContent=TEXT.motionOn;};
  const close=()=>{pc.destroy();root.remove();removeEventListener('keydown',key,true);onClose?.();};
  const key=e=>{if(e.code==='Escape'){e.stopPropagation();close();}};
  addEventListener('keydown',key,true);
  root.querySelector('.xc-close').onclick=close;
  document.body.append(root);
  return {close};
}
export {askMotion};
