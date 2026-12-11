// とびだす クリスマスカード（xmas-gift.js から使う）。
// トレカのような 額縁つきの カード。絵は 内側の まどに おさめて、まどの中で 4つの層を かさねる:
//   奥 = はがきと同じ クリーム色の 空（遠くの お城と木、ゆきの けっしょう、ガーランドの あかり）をコードで描く
//   2 = ゆっくり ふる 雪 / 3 = ブッシュ・ド・ノエルの うさぎさん（看板の絵の 背景なし版）/ 手前 = 大きな 光のつぶと キラキラ
// かたむけると 奥ほど ゆっくり、手前ほど 大きく うごいて 奥行きが 見える。額縁は 金の はくが ひかる。
// うごかし方: ゆび / マウスで なぞる、スマホを かたむける（iPhone は ボタンで 許可）。何もしないと ゆらゆら。
// うらがえすと、いちごサンタからの メリークリスマスの お手紙。

const TEXT={
  flip:'うらがえす',flipBack:'おもてに もどす',close:'とじる',
  motion:'スマホを かたむけて うごかす',motionOn:'かたむけ中',
  merry:'Merry Christmas',
  to:'ピヨちゃんへ',from:'いちごサンタより',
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
function crystal(g,x,y,r,a){g.save();g.translate(x,y);g.globalAlpha=a;g.strokeStyle='#fff';g.lineWidth=Math.max(1,r*.12);g.lineCap='round';
  for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-r);g.moveTo(0,-r*.55);g.lineTo(r*.25,-r*.78);g.moveTo(0,-r*.55);g.lineTo(-r*.25,-r*.78);g.stroke();}
  g.restore();}
// The far layer, painted in code: warm cream sky like the postcard, a soft light behind the rabbits,
// a string of lights, the castle and fir trees far away in pale colours, snow crystals and a snowy hill.
function paintBack(g,w,h,d,id){
  const R=seeded('back'+id);
  g.setTransform(d,0,0,d,0,0);
  let gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#f6d7b4');gr.addColorStop(.45,'#fbe7cc');gr.addColorStop(1,'#fdf1de');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  gr=g.createRadialGradient(w*.5,h*.6,0,w*.5,h*.6,w*.62);gr.addColorStop(0,'rgba(255,253,240,.95)');gr.addColorStop(.5,'rgba(255,244,214,.5)');gr.addColorStop(1,'rgba(255,240,210,0)');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  // big soft bokeh far away
  for(let i=0;i<12;i++){const px=R()*w,py=R()*h*.55,r=w*(.04+R()*.08),c=R()<.5?'255,226,170':'255,205,190';
    const b=g.createRadialGradient(px,py,0,px,py,r);b.addColorStop(0,`rgba(${c},.45)`);b.addColorStop(1,`rgba(${c},0)`);g.fillStyle=b;g.beginPath();g.arc(px,py,r,0,7);g.fill();}
  // the castle, far away and pale
  const cx=w*.5,base=h*.66,u=w/100;
  g.fillStyle='rgba(236,196,186,.55)';
  const tower=(x,tw,th,roof)=>{g.fillRect(x-tw/2,base-th,tw,th);g.beginPath();g.moveTo(x-tw*.7,base-th);g.lineTo(x,base-th-roof);g.lineTo(x+tw*.7,base-th);g.fill();};
  g.fillRect(cx-18*u,base-16*u,36*u,16*u);
  tower(cx,9*u,30*u,12*u);tower(cx-14*u,7*u,22*u,9*u);tower(cx+14*u,7*u,22*u,9*u);tower(cx-24*u,5*u,14*u,7*u);tower(cx+24*u,5*u,14*u,7*u);
  g.fillStyle='rgba(255,236,170,.75)';
  for(const [wx,wy] of [[0,22],[-14,15],[14,15],[-5,9],[5,9]]){g.beginPath();g.arc(cx+wx*u,base-wy*u,1.2*u,0,7);g.fill();}
  // fir trees on both sides
  const fir=(x,s,col)=>{g.fillStyle=col;for(let k=0;k<3;k++){const yy=base+2*u-k*s*.32;g.beginPath();g.moveTo(x-s*(.34-k*.07),yy);g.lineTo(x,yy-s*.42);g.lineTo(x+s*(.34-k*.07),yy);g.fill();}};
  fir(w*.1,w*.2,'rgba(196,214,190,.7)');fir(w*.22,w*.14,'rgba(206,222,198,.6)');fir(w*.9,w*.22,'rgba(196,214,190,.7)');fir(w*.78,w*.13,'rgba(206,222,198,.6)');
  // snowy hill
  gr=g.createLinearGradient(0,base,0,h);gr.addColorStop(0,'#fffaf1');gr.addColorStop(1,'#f6e3c8');
  g.fillStyle=gr;g.beginPath();g.moveTo(0,base+4*u);g.quadraticCurveTo(w*.3,base-3*u,w*.55,base+1*u);g.quadraticCurveTo(w*.8,base+5*u,w,base);g.lineTo(w,h);g.lineTo(0,h);g.fill();
  // garland of lights across the top
  const sag=h*.1,top=h*.06;
  g.strokeStyle='rgba(120,84,70,.45)';g.lineWidth=Math.max(1,u*.35);g.beginPath();g.moveTo(-2,top);g.quadraticCurveTo(w*.5,top+sag*2,w+2,top);g.stroke();
  const cols=['255,110,110','255,214,110','140,214,160','255,170,200','140,190,255'];
  for(let i=1;i<14;i++){const f=i/14,px=f*w,py=top+sag*2*2*f*(1-f);const c=cols[i%cols.length],r=u*1.3;
    const b=g.createRadialGradient(px,py+r,0,px,py+r,r*4);b.addColorStop(0,`rgba(${c},.55)`);b.addColorStop(1,`rgba(${c},0)`);g.fillStyle=b;g.beginPath();g.arc(px,py+r,r*4,0,7);g.fill();
    g.fillStyle=`rgb(${c})`;g.beginPath();g.arc(px,py+r,r,0,7);g.fill();}
  // snow crystals like the postcard
  for(let i=0;i<9;i++)crystal(g,R()*w,h*.15+R()*h*.75,u*(1.6+R()*2.4),.55+R()*.35);
  for(let i=0;i<14;i++)star(g,R()*w,h*.15+R()*h*.8,u*(.3+R()*.4),'rgba(255,255,255,.9)');
}

// One card. card: {id,name,front,letter,mark}. Returns {el,destroy,setFlip}.
export function buildPopCard(card,{interactive=true,dateText=''}={}){
  const el=document.createElement('div');el.className='xc-card';
  el.innerHTML=`<div class="xc-inner">
    <div class="xc-face xc-front">
      <div class="xc-panel"></div>
      <div class="xc-title"><i></i><span></span><em></em></div>
      <div class="xc-window">
        <canvas class="xc-back-c"></canvas>
        <canvas class="xc-snow"></canvas>
        <div class="xc-pop"><div class="xc-shadow"></div><img alt="" draggable="false"></div>
        <canvas class="xc-near"></canvas>
        <div class="xc-holo"></div>
      </div>
      <div class="xc-plate"><b>${TEXT.merry}</b><span></span></div>
      <div class="xc-shine"></div>
    </div>
    <div class="xc-face xc-back">
      <div class="xc-stamp"><img alt="" draggable="false"></div>
      <div class="xc-post"><span>うさぽん村</span><b></b><span>12.25</span></div>
      <p class="xc-to">${TEXT.to}</p><p class="xc-note"></p><p class="xc-from"></p>
    </div></div>`;
  const q=s=>el.querySelector(s);
  q('.xc-pop img').src=card.front;q('.xc-pop img').alt=card.name+'の カード';
  q('.xc-title span').textContent=card.name;
  q('.xc-title em').textContent=card.no?'No.'+String(card.no).padStart(2,'0'):'';
  q('.xc-plate span').textContent=TEXT.village+(card.no?'　★ '+card.no+' / '+card.of:'');
  q('.xc-stamp img').src=card.front;
  q('.xc-post b').textContent=card.mark;
  q('.xc-note').textContent=card.letter;
  q('.xc-from').textContent=TEXT.from+(dateText?'\n'+dateText:'');
  // ---- motion ----
  let tx=0,ty=0,x=0,y=0,drag=null,lastInput=-1e9,raf=0,t0=performance.now(),flipped=false,alive=true,fa=0;
  const front=q('.xc-front'),back=q('.xc-back'),inner=q('.xc-inner'),win=q('.xc-window'),pop=q('.xc-pop'),holo=q('.xc-holo'),shine=q('.xc-shine');
  const backC=q('.xc-back-c'),snowC=q('.xc-snow'),nearC=q('.xc-near');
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
  const near=Array.from({length:9},()=>({x:R(),y:R(),r:.05+R()*.07,v:.008+R()*.012,s:R()*6,c:R()<.5?'255,247,220':'255,214,170'}));
  const twinkles=Array.from({length:10},()=>({x:.08+R()*.84,y:.08+R()*.7,t:R()*6,r:2.5+R()*3.5}));
  let backKey='';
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
      // the window: far layer moves against the tilt, the rabbits a little with it, the near sparkles most
      backC.style.transform=`translate3d(${-x*3.5}%,${-y*2.5}%,0)`;
      pop.style.transform=`translate3d(${x*4}%,${y*2.5}%,0)`;
      nearC.style.transform=`translate3d(${x*7}%,${y*5}%,0)`;
      holo.style.backgroundPosition=`${50+x*50}% ${50+y*50}%`;
      front.style.backgroundPosition=`${50-x*40}% ${50-y*40}%`;
      shine.style.background=`radial-gradient(circle at ${50+x*45}% ${30+y*40}%,rgba(255,255,255,.42),rgba(255,255,255,0) 42%)`;
      const w=win.clientWidth,h=win.clientHeight,d=Math.min(2,devicePixelRatio||1);
      if(w){
        // far layer is painted once per size (it is 8% bigger than the window so it can slide)
        const bw=w*1.08,bh=h*1.08,key=bw+'x'+bh+'x'+d;
        if(key!==backKey){backKey=key;fit(backC,bw,bh,d);paintBack(backC.getContext('2d'),bw,bh,d,card.id||'');}
        fit(snowC,w,h,d);
        const sg=snowC.getContext('2d');sg.setTransform(d,0,0,d,0,0);sg.clearRect(0,0,w,h);
        sg.fillStyle='#fff';
        for(const f of flakes){f.y+=f.v/60;if(f.y>1.04)f.y=-.04;f.s+=.02;
          const px=(f.x+Math.sin(f.s)*.02-x*.02)*w,py=(f.y-y*.015)*h;
          sg.globalAlpha=.85;sg.beginPath();sg.arc(px,py,f.r*w/300,0,7);sg.fill();}
        const nw=w*1.16,nh=h*1.16;fit(nearC,nw,nh,d);
        const ng=nearC.getContext('2d');ng.setTransform(d,0,0,d,0,0);ng.clearRect(0,0,nw,nh);
        for(const b of near){b.y-=b.v/60;if(b.y<-.1)b.y=1.1;b.s+=.01;
          const px=(b.x+Math.sin(b.s)*.03)*nw,py=b.y*nh,r=b.r*w;
          const g=ng.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(${b.c},.55)`);g.addColorStop(.55,`rgba(${b.c},.22)`);g.addColorStop(1,`rgba(${b.c},0)`);
          ng.globalAlpha=.75+.25*Math.sin(t*1.3+b.s);ng.fillStyle=g;ng.beginPath();ng.arc(px,py,r,0,7);ng.fill();}
        ng.globalAlpha=1;
        for(const s of twinkles){const a=Math.max(0,Math.sin(t*2.2+s.t));if(a<.05)continue;
          star(ng,(s.x+.08)*w,(s.y+.08)*h,s.r*a*w/300,'rgba(255,250,215,'+a.toFixed(2)+')');}
      }
    }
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
