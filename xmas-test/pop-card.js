import {fillBookStrip} from './house-postcard-photo.js?v=21';
// とびだす クリスマスカード（xmas-gift.js から使う）。
// トレカのような 額縁つきの カード。絵は 内側の まどに おさめて、まどの中で 層を かさねる:
//   奥 = ゲームの中の クリスマスの町（BG_LAYERS、奥から手前へ 何まいでも）
//   その前 = ふる 雪 / ブッシュ・ド・ノエルの うさぎさん（看板の絵の 背景なし版）/ いちばん手前 = 大きな 雪と キラキラ
// かたむけると 奥ほど ゆっくり、手前ほど 大きく うごいて 奥行きが 見える。額縁は 金の はくが ひかる。
// うごかし方: ゆび / マウスで なぞる、スマホを かたむける（iPhone は ボタンで 許可）。何もしないと ゆらゆら。
// うらがえすと、いちごサンタからの メリークリスマスの お手紙。

const TEXT={
  flip:'うらがえす',flipBack:'おもてに もどす',close:'とじる',
  motion:'スマホを かたむけて うごかす',motionOn:'かたむけ中',
  merry:'Merry Christmas',
  to:'ピヨちゃんへ',from:'いちごサンタより',thanks:'おてつだいしてくれて ありがとう。\nメリークリスマス！',
  hint:'なぞると うごくよ',
  village:'うさぽん村'
};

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

function seeded(str){let h=2166136261;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619);return ()=>((h=Math.imul(h^(h>>>15),2246822507)^Math.imul(h^(h>>>13),3266489909),(h>>>0)/4294967296));}
function star(g,x,y,r,col){if(r<.3)return;g.fillStyle=col;g.beginPath();g.moveTo(x,y-r*2.2);g.quadraticCurveTo(x,y,x+r*2.2,y);g.quadraticCurveTo(x,y,x,y+r*2.2);g.quadraticCurveTo(x,y,x-r*2.2,y);g.quadraticCurveTo(x,y,x,y-r*2.2);g.fill();}
// The window is a small 3D stage: each layer stands at its own depth (z, in card widths; minus = far away),
// and tilting the card turns the camera, so the far town and the near snow shift with real perspective.
const layer=(n,z,blur=0)=>({src:new URL('./assets/popcards/layer-'+n+'.webp',import.meta.url).href,z,blur,pos:'50% 0'});
const BG_LAYERS=[layer(1,-1,1),layer(2,-.75),layer(3,-.5),layer(4,-.25),layer(5,-.15)];
const FG_LAYERS=[layer(6,.3)];
const EYE=1.6;           // camera distance, in card widths
const Z={snow:-.08,pop:0,near:.22};
// a layer at depth z, scaled so it looks the same size as the window when the card is straight
const place=(z,over=1)=>`translateZ(calc(var(--w) * ${z})) scale(${((EYE-z)/EYE*over).toFixed(4)})`;

// One card. card: {id,name,front}. Returns {el,destroy,setFlip}.
export function buildPopCard(card,{interactive=true,housePhoto=()=>''}={}){
  const el=document.createElement('div');el.className='xc-card';
  el.innerHTML=`<div class="xc-inner">
    <div class="xc-face xc-front">
      <div class="xc-panel"></div>
      <div class="xc-window">
        <div class="xc-scene">
          <div class="xc-bgl"></div>
          <canvas class="xc-snow"></canvas>
          <div class="xc-pop"><div class="xc-shadow"></div><img alt="" draggable="false"></div>
          <canvas class="xc-near"></canvas>
          <div class="xc-fgl"></div>
        </div>
        <div class="xc-holo"></div>
      </div>
      <div class="xc-plate"><b>${TEXT.merry}</b><span></span></div>
      <div class="xc-shine"></div>
    </div>
    <div class="xc-face xc-back">
      <div class="xc-stamp"><img alt="" draggable="false"></div>
      <p class="xc-to">${TEXT.to}</p><p class="xc-note"></p><p class="xc-from"></p>
      <div class="book-strip"><img class="book-strip-house" alt="" draggable="false" hidden>
        <div class="book-strip-crew"><img alt="ピヨちゃん" draggable="false"><img alt="いちごサンタ" draggable="false"></div></div>
    </div></div>`;
  const q=s=>el.querySelector(s);
  const addLayers=(list,box,over)=>{for(const l of list){const im=document.createElement('img');im.alt='';im.draggable=false;im.src=l.src;
    im.style.objectPosition=l.pos||'50% 50%';im.style.transform=place(l.z,over);if(l.blur)im.style.filter=`blur(${l.blur}px)`;
    im.onerror=()=>{im.hidden=true;};q(box).append(im);}};
  addLayers(BG_LAYERS,'.xc-bgl',1.13);addLayers(FG_LAYERS,'.xc-fgl',1.04);
  q('.xc-pop img').src=card.front;q('.xc-pop img').alt='クリスマスカード';
  q('.xc-plate span').textContent=TEXT.village+(card.no?'　★ '+card.no+' / '+card.of:'');
  q('.xc-stamp img').src=card.front;
  q('.xc-note').textContent=TEXT.thanks;
  q('.xc-from').textContent=TEXT.from;
  let photoTried=false;
  function showHouse(){
    if(photoTried)return;
    photoTried=true;
    fillBookStrip(q('.book-strip'),card,housePhoto);
  }
  // ---- motion ----
  let tx=0,ty=0,x=0,y=0,drag=null,lastInput=-1e9,raf=0,t0=performance.now(),flipped=false,alive=true,fa=0;
  const front=q('.xc-front'),back=q('.xc-back'),inner=q('.xc-inner'),win=q('.xc-window'),pop=q('.xc-pop'),holo=q('.xc-holo'),shine=q('.xc-shine');
  const scene=q('.xc-scene'),snowC=q('.xc-snow'),nearC=q('.xc-near');
  snowC.style.transform=place(Z.snow,1.1);pop.style.transform=place(Z.pop);nearC.style.transform=place(Z.near,1.2);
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
  const R=seeded(card.id||card.name||'x');
  const flakes=Array.from({length:30},()=>({x:R(),y:R(),r:.7+R()*1.5,v:.025+R()*.04,s:R()*6}));
  const near=Array.from({length:10},()=>({x:R(),y:R(),r:.01+R()*.018,v:.05+R()*.06,s:R()*6}));
  const twinkles=Array.from({length:10},()=>({x:.08+R()*.84,y:.08+R()*.7,t:R()*6,r:2.5+R()*3.5}));
  const fit=(c,w,h,d)=>{const W=Math.round(w*d),H=Math.round(h*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H;return true;}return false;};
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
    if(!showBack){
      // the window's camera turns with the tilt: far layers slide one way, near snow the other
      scene.style.transform=`rotateY(${x*7}deg) rotateX(${-y*5}deg)`;
      holo.style.backgroundPosition=`${50+x*50}% ${50+y*50}%`;
      front.style.backgroundPosition=`${50-x*40}% ${50-y*40}%`;
      shine.style.background=`radial-gradient(circle at ${50+x*45}% ${30+y*40}%,rgba(255,255,255,.42),rgba(255,255,255,0) 42%)`;
      const w=win.clientWidth,h=win.clientHeight,d=Math.min(2,devicePixelRatio||1);
      if(w){
        fit(snowC,w,h,d);
        const sg=snowC.getContext('2d');sg.setTransform(d,0,0,d,0,0);sg.clearRect(0,0,w,h);
        sg.fillStyle='#fff';
        for(const f of flakes){f.y+=f.v/60;if(f.y>1.04)f.y=-.04;f.s+=.02;
          const px=(f.x+Math.sin(f.s)*.02-x*.02)*w,py=(f.y-y*.015)*h;
          sg.globalAlpha=.85;sg.beginPath();sg.arc(px,py,f.r*w/300,0,7);sg.fill();}
        const nw=w,nh=h;fit(nearC,nw,nh,d);
        const ng=nearC.getContext('2d');ng.setTransform(d,0,0,d,0,0);ng.clearRect(0,0,nw,nh);
        // near snow: big soft flakes falling in front of everything
        for(const b of near){b.y+=b.v/60;if(b.y>1.08)b.y=-.08;b.s+=.015;
          const px=(b.x+Math.sin(b.s)*.04)*nw,py=b.y*nh,r=b.r*w;
          // fade out over the middle of the window, where the rabbits' faces are
          const fx=(px/nw-.5)/.26,fy=(py/nh-.4)/.22,face=Math.min(1,Math.max(0,(Math.hypot(fx,fy)-.7)/.5));
          if(face<.02)continue;ng.globalAlpha=face;
          const g=ng.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.45,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');
          ng.fillStyle=g;ng.beginPath();ng.arc(px,py,r,0,7);ng.fill();}
        ng.globalAlpha=1;
        ng.globalAlpha=1;
        for(const s of twinkles){const a=Math.max(0,Math.sin(t*2.2+s.t));if(a<.05)continue;
          star(ng,(s.x+.08)*w,(s.y+.08)*h,s.r*a*w/300,'rgba(255,250,215,'+a.toFixed(2)+')');}
      }
    }
    raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
  return {el,
    setFlip(v){if(v)showHouse();flipped=v;el.classList.toggle('flipped',v);},
    flipped:()=>flipped,
    destroy(){alive=false;cancelAnimationFrame(raf);listeners.delete(orient);}};
}

// Snow falling behind the card in the viewer: three depths of flakes, the near ones big and soft.
function snowfall(c){
  const g=c.getContext('2d'),R=seeded('fall');
  const flakes=Array.from({length:110},()=>{const z=R();return {x:R(),y:R(),z,r:.6+z*z*4.2,v:.03+z*.09,s:R()*6,a:.35+z*.6};});
  const lights=Array.from({length:16},()=>({x:R(),y:R()*.8,r:.03+R()*.06,t:R()*6,c:['255,214,140','255,170,190','170,210,255','255,240,200'][Math.floor(R()*4)]}));
  let raf=0,last=performance.now(),alive=true;
  function f(now){
    if(!alive)return;const dt=Math.min(.05,(now-last)/1000);last=now;
    const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
    const m=Math.max(w,h);
    for(const l of lights){const a=.35+.25*Math.sin(now/900+l.t),px=l.x*w,py=l.y*h,r=l.r*m;
      const gr=g.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,`rgba(${l.c},${a*.5})`);gr.addColorStop(1,`rgba(${l.c},0)`);g.fillStyle=gr;g.beginPath();g.arc(px,py,r,0,7);g.fill();}
    for(const s of flakes){s.y+=s.v*dt;s.s+=dt*(.6+s.z);if(s.y>1.05){s.y=-.05;s.x=R();}
      const px=(s.x+Math.sin(s.s)*.015*(1+s.z))*w,py=s.y*h,r=s.r*(m/900+.4);
      if(s.z>.75){const gr=g.createRadialGradient(px,py,0,px,py,r*1.6);gr.addColorStop(0,`rgba(255,255,255,${s.a})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(px,py,r*1.6,0,7);g.fill();}
      else{g.globalAlpha=s.a;g.fillStyle='#fff';g.beginPath();g.arc(px,py,r,0,7);g.fill();g.globalAlpha=1;}}
    raf=requestAnimationFrame(f);
  }
  raf=requestAnimationFrame(f);
  return ()=>{alive=false;cancelAnimationFrame(raf);};
}

// Full screen viewer with flip / motion / close.
export function openPopCard(card,{housePhoto,fresh=false,onClose,onReplay,replayLabel}={}){
  const root=document.createElement('div');root.className='modal on xc-view'+(fresh?' fresh':'');root.setAttribute('role','dialog');root.setAttribute('aria-label','クリスマスカード');
  root.innerHTML=`<canvas class="xc-fall"></canvas><div class="xc-glow"></div><div class="xc-stage"></div><p class="xc-hint">${TEXT.hint}</p>
    <div class="xc-btns"><button type="button" class="xc-flip">${TEXT.flip}</button><button type="button" class="xc-motion" hidden>${TEXT.motion}</button><button type="button" class="xc-close">${TEXT.close}</button></div>`;
  const pc=buildPopCard(card,{housePhoto});
  root.querySelector('.xc-stage').append(pc.el);
  const flipBtn=root.querySelector('.xc-flip'),motionBtn=root.querySelector('.xc-motion');
  flipBtn.onclick=()=>{pc.setFlip(!pc.flipped());flipBtn.textContent=pc.flipped()?TEXT.flipBack:TEXT.flip;window.WinterAudio?.sfx?.('talk');};
  if(motionNeedsButton()){motionBtn.hidden=false;if(motionGranted)motionBtn.textContent=TEXT.motionOn;}
  motionBtn.onclick=async()=>{if(await askMotion())motionBtn.textContent=TEXT.motionOn;};
  const stopFall=snowfall(root.querySelector('.xc-fall'));
  let closed=false;
  const dismiss=next=>{
    if(closed)return;
    closed=true;stopFall();pc.destroy();root.remove();removeEventListener('keydown',key,true);next?.();
  };
  const close=()=>dismiss(onClose);
  if(typeof onReplay==='function'&&replayLabel){
    const replay=document.createElement('button');
    replay.type='button';replay.className='xc-replay';replay.textContent=replayLabel;
    replay.addEventListener('click',()=>dismiss(onReplay));
    root.querySelector('.xc-close').before(replay);
  }
  const key=e=>{if(e.code==='Escape'){e.stopPropagation();close();}};
  addEventListener('keydown',key,true);
  root.querySelector('.xc-close').onclick=close;
  document.body.append(root);
  return {close};
}
export {askMotion};
