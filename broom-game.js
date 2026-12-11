// クリスマスの ほうきミニゲーム（xmas-gift.js から呼ぶ）。
// ピヨちゃんが ほうきで夜空をとび、いちごサンタが ばらまいた プレゼントを あつめる。
// 2D canvas だけで描く（3D の町はゲーム中とまる）。失敗はなし: 雪雲に ぶつかっても くるっと回って
// プレゼントを 少し落とすだけ。40 びょうで おわり、あつめた数を返す。
// 操作: ゆび / マウスで うえ・したに なぞる、または ↑↓ / W S キー。
// テスト: ?xmas&broomgame で 町に入ってすぐ遊べる（xmas-gift.js）。

const TEXT={
  howTouch:'ゆびで うえ・したに なぞって\nプレゼントを あつめよう！',
  howKeys:'マウス か ↑↓ キーで うごいて\nプレゼントを あつめよう！',
  start:'スタート！',
  fever:'キラキラタイム！',
  bump:'わわっ！',
  timeUp:'タイムアップ！',
  combo:n=>n+' コンボ！',
  golden:'ごうかな プレゼント！',
  star:'ながれぼし！',
  close:'やめる'
};
const DURATION=40; // seconds
const GIFT_COLORS=[
  ['#e8434f','#ffe9a8'],['#3fa36b','#ffd86b'],['#f6a5c0','#ffffff'],['#4a7fd6','#ffe08a'],
  ['#ffd25e','#e8434f'],['#9b6bd3','#f3f0ff'],['#ffffff','#e8434f']
];

function giftSprite(body,ribbon,size,gold=false){
  const c=document.createElement('canvas'),pad=size*.35;c.width=c.height=Math.ceil(size+pad*2);
  const g=c.getContext('2d'),s=size,o=pad;
  g.translate(o,o);
  if(gold){const glow=g.createRadialGradient(s/2,s/2,s*.2,s/2,s/2,s*.95);glow.addColorStop(0,'rgba(255,240,170,.9)');glow.addColorStop(1,'rgba(255,220,120,0)');
    g.fillStyle=glow;g.fillRect(-o,-o,c.width,c.height);}
  const r=s*.12,top=s*.3;
  // box
  g.fillStyle=body;g.strokeStyle='#5a3438';g.lineWidth=Math.max(2,s*.05);
  rr(g,s*.08,top,s*.84,s*.66,r);g.fill();g.stroke();
  // shade
  g.fillStyle='rgba(0,0,0,.12)';rr(g,s*.55,top,s*.37,s*.66,r);g.fill();
  // lid
  g.fillStyle=body;rr(g,0,top-s*.06,s,s*.2,r);g.fill();g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';rr(g,s*.05,top-s*.04,s*.5,s*.06,s*.03);g.fill();
  // ribbons
  g.fillStyle=ribbon;g.fillRect(s*.42,top-s*.06,s*.16,s*.86);
  g.strokeRect(s*.42,top-s*.06,s*.16,s*.86);
  // bow
  g.beginPath();g.ellipse(s*.32,top-s*.13,s*.2,s*.12,-.35,0,Math.PI*2);g.fill();g.stroke();
  g.beginPath();g.ellipse(s*.68,top-s*.13,s*.2,s*.12,.35,0,Math.PI*2);g.fill();g.stroke();
  g.beginPath();g.arc(s*.5,top-s*.08,s*.09,0,Math.PI*2);g.fill();g.stroke();
  if(gold){g.fillStyle='#fff8';for(let k=0;k<5;k++){g.beginPath();g.arc(s*(.2+k*.15),top+s*(.15+(k%2)*.25),s*.03,0,7);g.fill();}}
  return c;
}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function starPath(g,x,y,r,inner=.45,points=5,rot=-Math.PI/2){g.beginPath();for(let k=0;k<points*2;k++){const rr2=k%2?r*inner:r,a=rot+k*Math.PI/points;g.lineTo(x+rr2*Math.cos(a),y+rr2*Math.sin(a));}g.closePath();}
function starSprite(size){
  const c=document.createElement('canvas');c.width=c.height=size*2;const g=c.getContext('2d'),m=size;
  const glow=g.createRadialGradient(m,m,0,m,m,m);glow.addColorStop(0,'rgba(255,250,200,.95)');glow.addColorStop(.35,'rgba(255,220,120,.5)');glow.addColorStop(1,'rgba(255,200,120,0)');
  g.fillStyle=glow;g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#ffd84a';g.strokeStyle='#b8792a';g.lineWidth=size*.06;starPath(g,m,m,size*.55);g.fill();g.stroke();
  g.fillStyle='#fff6';starPath(g,m-size*.08,m-size*.08,size*.22);g.fill();
  return c;
}
function cloudSprite(w){
  const c=document.createElement('canvas');c.width=w*1.3;c.height=w*.9;const g=c.getContext('2d');
  g.fillStyle='#c9cde6';g.strokeStyle='#7d7fa6';g.lineWidth=w*.03;
  const puffs=[[.3,.55,.22],[.52,.42,.27],[.75,.55,.22],[.5,.65,.25]];
  g.beginPath();for(const [x,y,r] of puffs){g.moveTo(c.width*x+w*r,c.height*y);g.arc(c.width*x,c.height*y,w*r,0,7);}g.fill();g.stroke();
  g.fillStyle='#c9cde6';for(const [x,y,r] of puffs){g.beginPath();g.arc(c.width*x,c.height*y,w*r-w*.03,0,7);g.fill();}
  g.fillStyle='#fff8';g.beginPath();g.arc(c.width*.45,c.height*.35,w*.1,0,7);g.fill();
  // sleepy face
  g.strokeStyle='#6a6c94';g.lineWidth=w*.025;g.lineCap='round';
  g.beginPath();g.arc(c.width*.42,c.height*.58,w*.04,0,Math.PI);g.stroke();
  g.beginPath();g.arc(c.width*.6,c.height*.58,w*.04,0,Math.PI);g.stroke();
  return c;
}
// Night town strip, drawn once, tiles horizontally.
function townStrip(h,seed){
  const W=1400,c=document.createElement('canvas');c.width=W;c.height=h;const g=c.getContext('2d');
  let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  let x=-20;
  while(x<W){
    const w=70+rnd()*80,bh=h*(.32+rnd()*.3),top=h-bh,roof=28+rnd()*30;
    g.fillStyle=['#3b2f55','#43345e','#352a4c','#4a3a63'][Math.floor(rnd()*4)];
    g.fillRect(x,top,w,bh);
    g.beginPath();g.moveTo(x-6,top);g.lineTo(x+w/2,top-roof);g.lineTo(x+w+6,top);g.closePath();g.fillStyle='#2c2342';g.fill();
    g.fillStyle='#f4f1ff';g.beginPath();g.moveTo(x-6,top);g.lineTo(x+w/2,top-roof);g.lineTo(x+w+6,top);g.lineTo(x+w/2,top-roof+9);g.closePath();g.fill(); // snow on the roof
    if(rnd()<.5){g.fillStyle='#2c2342';g.fillRect(x+w*.7,top-roof*.8,10,roof*.6);}
    for(let wy=top+14;wy<h-16;wy+=26)for(let wx=x+10;wx<x+w-14;wx+=22)if(rnd()<.62){
      g.fillStyle=rnd()<.8?'#ffd987':'#ffb0a0';g.fillRect(wx,wy,10,13);
      g.fillStyle='rgba(255,220,140,.18)';g.fillRect(wx-4,wy-4,18,21);
    }
    x+=w+4+rnd()*14;
  }
  return c;
}
function castleStrip(h){
  const W=1800,c=document.createElement('canvas');c.width=W;c.height=h;const g=c.getContext('2d');
  g.fillStyle='#5a4a7a';
  const base=h*.62,cx=W*.5;
  // hills
  g.beginPath();g.moveTo(0,h);for(let x=0;x<=W;x+=30)g.lineTo(x,base+Math.sin(x*.006)*16+Math.sin(x*.017)*6);g.lineTo(W,h);g.fill();
  const tower=(x,w,ht,roofH)=>{g.fillRect(x-w/2,base-ht,w,ht+5);g.beginPath();g.moveTo(x-w/2-6,base-ht);g.lineTo(x,base-ht-roofH);g.lineTo(x+w/2+6,base-ht);g.fill();
    g.fillStyle='#ffdd99';g.fillRect(x-4,base-ht*.7,8,12);g.fillStyle='#5a4a7a';};
  g.fillRect(cx-150,base-90,300,95);
  for(let k=-150;k<150;k+=20)g.fillRect(cx+k,base-102,12,14);
  tower(cx-150,46,150,70);tower(cx+150,46,150,70);tower(cx,64,210,96);tower(cx-70,36,120,50);tower(cx+70,36,120,50);
  g.fillStyle='#ffdd99';for(let k=0;k<5;k++)g.fillRect(cx-110+k*52,base-60,9,14);
  return c;
}
function hillsStrip(h){
  const W=1200,c=document.createElement('canvas');c.width=W;c.height=h;const g=c.getContext('2d');
  g.fillStyle='#eef2ff';g.beginPath();g.moveTo(0,h);for(let x=0;x<=W;x+=20)g.lineTo(x,h*.55+Math.sin(x/W*Math.PI*4)*h*.08+Math.sin(x/W*Math.PI*10)*h*.03);g.lineTo(W,h);g.fill();
  const fir=(x,y,s)=>{g.fillStyle='#1f3b3a';for(let k=0;k<3;k++){g.beginPath();g.moveTo(x,y-s*(1.1-k*.3)-s*.3);g.lineTo(x-s*(.35+k*.12),y-s*(.45-k*.3));g.lineTo(x+s*(.35+k*.12),y-s*(.45-k*.3));g.fill();}
    g.fillStyle='#fff';g.beginPath();g.moveTo(x,y-s*1.4);g.lineTo(x-s*.12,y-s*1.15);g.lineTo(x+s*.12,y-s*1.15);g.fill();};
  for(let x=40;x<W;x+=95+((x*7)%60))fir(x,h*.62+Math.sin(x/W*Math.PI*4)*h*.08,60+(x%40));
  return c;
}

export function createBroomGame({piyoSrc,santaSrc,coarse=matchMedia('(pointer:coarse)').matches}={}){
  const root=document.createElement('div');root.className='modal on bg-root';root.setAttribute('role','dialog');root.setAttribute('aria-label','ほうきで プレゼント あつめ');
  root.innerHTML=`<canvas class="bg-canvas"></canvas>
  <div class="bg-hud"><div class="bg-score"><i></i><b>0</b></div><div class="bg-time"><span></span></div><div class="bg-fever"><span></span><em>キラキラ</em></div></div>
  <button type="button" class="bg-close" aria-label="${TEXT.close}">×</button>
  <div class="bg-msg" aria-live="polite"></div>`;
  const canvas=root.querySelector('canvas'),g=canvas.getContext('2d');
  const scoreEl=root.querySelector('.bg-score b'),timeEl=root.querySelector('.bg-time span'),feverEl=root.querySelector('.bg-fever span'),feverBox=root.querySelector('.bg-fever');
  const msg=root.querySelector('.bg-msg');
  const piyo=new Image();piyo.src=piyoSrc;
  const santa=new Image();santa.src=santaSrc;
  const gifts=GIFT_COLORS.map(([a,b])=>giftSprite(a,b,64));
  const golden=giftSprite('#ffcf3f','#e8434f',96,true);
  const star=starSprite(56);
  const cloud=cloudSprite(130);
  let townA,townB,castle,hills;
  const H=720; // logical height
  let W=1280,scale=1,dpr=1;
  function resize(){
    dpr=Math.min(2,devicePixelRatio||1);
    const cw=root.clientWidth||innerWidth,ch=root.clientHeight||innerHeight;
    canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);
    scale=canvas.height/H;W=canvas.width/scale;
  }
  // ---- state ----
  let running=false,raf=0,last=0,time=0,left=DURATION,score=0,dist=0,speed=300;
  let combo=0,comboTimer=0,bestCombo=0,fever=0,feverTime=0,magnet=0,shake=0,flash=0;
  let spawnTimer=.6,cloudTimer=9,goldTimer=7,starTimer=12;
  const player={x:0,y:H*.5,vy:0,target:H*.5,spin:0,inv:0};
  const items=[],parts=[],texts=[],rings=[],snow=[],stars=[];
  for(let k=0;k<70;k++)snow.push({x:Math.random()*2000,y:Math.random()*H,r:1+Math.random()*2.6,v:30+Math.random()*50,s:Math.random()*6});
  for(let k=0;k<90;k++)stars.push({x:Math.random(),y:Math.random()*.55,r:.6+Math.random()*1.6,t:Math.random()*6});
  let santaToss=0;
  const keys=new Set();
  let pointerY=null;
  // ---- input ----
  function toLogical(e){const r=canvas.getBoundingClientRect();return (e.clientY-r.top)/r.height*H;}
  canvas.addEventListener('pointerdown',e=>{pointerY=toLogical(e);canvas.setPointerCapture?.(e.pointerId);e.preventDefault();});
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons||pointerY!=null)pointerY=toLogical(e);});
  const endPointer=e=>{if(e.pointerType!=='mouse')pointerY=null;};
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
  const kd=e=>{if(['ArrowUp','ArrowDown','KeyW','KeyS','Space'].includes(e.code)){keys.add(e.code);pointerY=null;e.preventDefault();e.stopPropagation();}};
  const ku=e=>{keys.delete(e.code);};
  // ---- spawning ----
  const giftAt=(x,y,delay=0)=>items.push({kind:'gift',x,y,spr:gifts[Math.floor(Math.random()*gifts.length)],r:30,t:Math.random()*6,wob:Math.random()*6,delay});
  const PATTERNS=[
    ()=>{const y=120+Math.random()*(H-240);for(let k=0;k<6;k++)giftAt(W+60+k*70,y);},
    ()=>{const y=H/2+(Math.random()-.5)*160,a=110+Math.random()*60;for(let k=0;k<8;k++)giftAt(W+60+k*64,y+Math.sin(k*.8)*a);},
    ()=>{const up=Math.random()<.5,y0=up?H-130:130;for(let k=0;k<6;k++)giftAt(W+60+k*72,y0+(up?-1:1)*k*80);},
    ()=>{const cy=170+Math.random()*(H-340);for(let k=0;k<8;k++){const a=k/8*Math.PI*2;giftAt(W+180+Math.cos(a)*110,cy+Math.sin(a)*110);}},
    ()=>{const y=140+Math.random()*(H-280);for(let k=0;k<7;k++)giftAt(W+60+k*62,y+(k%2?-45:45));},
    ()=>{const cy=H/2+(Math.random()-.5)*200;for(let k=0;k<9;k++){const t=k/8;giftAt(W+60+t*520,cy-Math.sin(t*Math.PI)*190+90);}}
  ];
  function spawn(dt){
    spawnTimer-=dt;cloudTimer-=dt;goldTimer-=dt;starTimer-=dt;
    if(spawnTimer<=0){
      PATTERNS[Math.floor(Math.random()*PATTERNS.length)]();santaToss=1;
      spawnTimer=feverTime>0?.85:1.25+Math.random()*.4;
    }
    if(cloudTimer<=0&&time>6&&feverTime<=0){
      items.push({kind:'cloud',x:W+120,y:110+Math.random()*(H-220),r:52,t:Math.random()*6,vy:(Math.random()-.5)*40});
      cloudTimer=3.6+Math.random()*2.6-Math.min(1.4,time*.03);
    }
    if(goldTimer<=0){items.push({kind:'golden',x:W+80,y:140+Math.random()*(H-280),r:46,t:0});goldTimer=8+Math.random()*4;}
    if(starTimer<=0){items.push({kind:'star',x:W+80,y:110+Math.random()*(H-220),r:40,t:0,vy:60*(Math.random()<.5?-1:1)});starTimer=10+Math.random()*5;}
    if(feverTime>0&&Math.random()<dt*9)giftAt(W+40+Math.random()*200,60+Math.random()*(H-120));
  }
  // ---- effects ----
  const PALETTE=['#ff5d6c','#ffd84a','#6fd3a0','#7fb2ff','#ffa6d0','#ffffff','#c49bff'];
  function burst(x,y,n,power=1,big=false){
    for(let k=0;k<n;k++){
      const a=Math.random()*Math.PI*2,v=(120+Math.random()*320)*power;
      parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80*power,life:.7+Math.random()*.7,max:1.4,
        kind:Math.random()<.45?'star':'confetti',c:PALETTE[k%PALETTE.length],s:(big?9:6)+Math.random()*6,rot:Math.random()*6,vr:(Math.random()-.5)*12});
    }
    rings.push({x,y,r:10,max:big?200:90,life:1});
  }
  function popText(x,y,text,color='#fff',size=34){texts.push({x,y,text,color,size,life:1});}
  function banner(text,ms=1100,cls=''){msg.textContent=text;msg.className='bg-msg on '+cls;clearTimeout(banner.t);banner.t=setTimeout(()=>{msg.className='bg-msg';},ms);}
  function sfx(k){window.WinterAudio?.sfx?.(k);}
  let lastPing=0;
  function collectGift(it,points){
    combo++;comboTimer=1.1;bestCombo=Math.max(bestCombo,combo);
    const add=points*(feverTime>0?2:1);score+=add;
    fever=Math.min(1,fever+(feverTime>0?0:.045));
    burst(it.x,it.y,feverTime>0?16:11,1,false);
    popText(it.x,it.y-30,'+'+add,feverTime>0?'#ffe66b':'#fff');
    const now=performance.now();if(now-lastPing>55){lastPing=now;sfx('ping'+Math.min(combo-1,20));}
    if(combo>0&&combo%10===0){banner(TEXT.combo(combo),900,'combo');burst(player.x+40,player.y,30,1.4,true);sfx('sparkle');}
  }
  function hit(it){
    if(it.kind==='gift'){collectGift(it,1);}
    else if(it.kind==='golden'){
      collectGift(it,5);flash=1;shake=.5;burst(it.x,it.y,60,1.8,true);burst(it.x,it.y,30,1.1,true);
      popText(it.x,it.y-60,TEXT.golden,'#ffe66b',30);sfx('firework');fever=Math.min(1,fever+.2);
    }else if(it.kind==='star'){
      magnet=5;fever=Math.min(1,fever+.35);burst(it.x,it.y,40,1.3,true);banner(TEXT.star,900);sfx('sparkle');
    }else if(it.kind==='cloud'){
      if(player.inv>0||feverTime>0)return false;
      player.spin=1;player.inv=1.6;combo=0;shake=.35;sfx('jump');popText(player.x,player.y-70,TEXT.bump,'#d6dcff',30);
      const drop=Math.min(3,score);score-=drop;
      for(let k=0;k<drop;k++)items.push({kind:'gift',x:player.x+20,y:player.y,spr:gifts[k%gifts.length],r:30,t:0,wob:0,vx:180+k*70,vy:-260+k*120,fall:true});
    }
    return true;
  }
  function startFever(){feverTime=6;fever=1;magnet=Math.max(magnet,6);banner(TEXT.fever,1500,'fever');flash=.8;sfx('seed');burst(W/2,H/2,80,2,true);}
  // ---- update ----
  function update(dt){
    time+=dt;left=Math.max(0,DURATION-time);
    speed=300+Math.min(140,time*4)+(feverTime>0?80:0);
    dist+=speed*dt;
    // player
    let dir=0;
    if(keys.has('ArrowUp')||keys.has('KeyW')||keys.has('Space'))dir-=1;
    if(keys.has('ArrowDown')||keys.has('KeyS'))dir+=1;
    if(dir)player.target=Math.max(70,Math.min(H-60,player.target+dir*560*dt));
    else if(pointerY!=null)player.target=Math.max(70,Math.min(H-60,pointerY));
    const prev=player.y;player.y+=(player.target-player.y)*Math.min(1,dt*9);player.vy=(player.y-prev)/Math.max(dt,1e-3);
    player.x=W*.24;
    player.spin=Math.max(0,player.spin-dt*1.2);player.inv=Math.max(0,player.inv-dt);
    // trail
    const trailN=feverTime>0?4:1;
    for(let k=0;k<trailN;k++)parts.push({x:player.x-60,y:player.y+26+(Math.random()-.5)*14,vx:-speed*.6-Math.random()*60,vy:(Math.random()-.5)*40,life:.6,max:.6,
      kind:feverTime>0?'rainbow':'spark',c:feverTime>0?`hsl(${(time*360+k*60)%360},90%,70%)`:'#fff3c4',s:feverTime>0?10:4+Math.random()*3,rot:0,vr:0});
    spawn(dt);
    if(fever>=1&&feverTime<=0)startFever();
    if(feverTime>0){feverTime-=dt;if(feverTime<=0){fever=0;}}
    magnet=Math.max(0,magnet-dt);
    comboTimer-=dt;if(comboTimer<=0)combo=0;
    for(let i=items.length-1;i>=0;i--){
      const it=items[i];it.t+=dt;
      if(it.fall){it.x+=it.vx*dt;it.vy+=600*dt;it.y+=it.vy*dt;if(it.y>H+60){items.splice(i,1);continue;}if(it.t<.5)continue;}
      else{
        it.x-=speed*dt*(it.kind==='cloud'?.75:1);
        if(it.kind==='star'||it.kind==='cloud'){it.y+=(it.vy||0)*dt;if(it.y<90||it.y>H-90)it.vy=-(it.vy||0);}
        if(magnet>0&&it.kind!=='cloud'){const dx=player.x-it.x,dy=player.y-it.y,d=Math.hypot(dx,dy);if(d<360){const pull=(1-d/360)*900*dt;it.x+=dx/d*pull;it.y+=dy/d*pull;}}
      }
      if(it.x<-140){items.splice(i,1);continue;}
      const dx=it.x-player.x,dy=it.y-player.y,rad=it.r+38;
      if(dx*dx+dy*dy<rad*rad){if(hit(it)!==false)items.splice(i,1);}
    }
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.kind==='confetti'||p.kind==='star'){p.vy+=420*dt;p.vx*=.985;}p.rot+=p.vr*dt;}
    for(let i=texts.length-1;i>=0;i--){const t=texts[i];t.life-=dt*1.1;t.y-=60*dt;if(t.life<=0)texts.splice(i,1);}
    for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.life-=dt*2.2;r.r+=(r.max-r.r)*Math.min(1,dt*8);if(r.life<=0)rings.splice(i,1);}
    for(const s of snow){s.x-=(speed*.35+s.v*.3)*dt;s.y+=s.v*dt;s.s+=dt;if(s.y>H+5){s.y=-5;}if(s.x<-10)s.x+=W+20;}
    santaToss=Math.max(0,santaToss-dt*2.5);
    shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt*1.8);
    scoreEl.textContent=score;
    timeEl.style.transform=`scaleX(${left/DURATION})`;
    feverEl.style.transform=`scaleX(${feverTime>0?feverTime/6:fever})`;
    feverBox.classList.toggle('on',feverTime>0);
    root.classList.toggle('hurry',left<8&&left>0);
  }
  // ---- draw ----
  function strip(img,speedK,y,alpha=1){
    if(!img)return;const w=img.width,off=-(dist*speedK)%w;g.globalAlpha=alpha;
    for(let x=off;x<W;x+=w)g.drawImage(img,x,y);g.globalAlpha=1;
  }
  function draw(){
    g.setTransform(scale,0,0,scale,0,0);
    if(shake>0)g.translate((Math.random()-.5)*shake*24,(Math.random()-.5)*shake*24);
    // sky
    const sky=g.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#1c1b45');sky.addColorStop(.55,'#3c2f6b');sky.addColorStop(1,'#7a5b8f');
    g.fillStyle=sky;g.fillRect(-30,-30,W+60,H+60);
    if(feverTime>0){ // aurora
      g.globalCompositeOperation='lighter';
      for(let k=0;k<3;k++){const y=120+k*70+Math.sin(time*1.5+k)*30;const gr=g.createLinearGradient(0,y-80,0,y+80);
        gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,`hsla(${(time*120+k*80)%360},90%,60%,.28)`);gr.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=gr;g.fillRect(0,y-80,W,160);}
      g.globalCompositeOperation='source-over';
    }
    for(const s of stars){const a=.5+.5*Math.sin(time*2+s.t);g.fillStyle=`rgba(255,250,230,${a})`;g.beginPath();g.arc(s.x*W,s.y*H,s.r,0,7);g.fill();}
    // moon
    g.fillStyle='#fff5d1';g.beginPath();g.arc(W*.82,110,46,0,7);g.fill();g.fillStyle='rgba(255,245,209,.15)';g.beginPath();g.arc(W*.82,110,80,0,7);g.fill();
    strip(castle,.12,H-castle.height-60);
    strip(townB,.3,H-townB.height-20,.8);
    strip(townA,.5,H-townA.height+20);
    strip(hills,.9,H-hills.height+40);
    // snow
    g.fillStyle='#fff';for(const s of snow){g.globalAlpha=.75;g.beginPath();g.arc(s.x+Math.sin(s.s)*8,s.y,s.r,0,7);g.fill();}g.globalAlpha=1;
    // rings
    for(const r of rings){g.strokeStyle=`rgba(255,240,180,${r.life})`;g.lineWidth=6*r.life;g.beginPath();g.arc(r.x,r.y,r.r,0,7);g.stroke();}
    // items
    for(const it of items){
      if(it.kind==='gift'){const b=Math.sin(it.t*3+it.wob)*6,sz=it.spr.width*.95;g.save();g.translate(it.x,it.y+b);g.rotate(Math.sin(it.t*2+it.wob)*.12);g.drawImage(it.spr,-sz/2,-sz/2,sz,sz);g.restore();}
      else if(it.kind==='golden'){const sz=golden.width*(1+.06*Math.sin(it.t*6));g.save();g.translate(it.x,it.y+Math.sin(it.t*3)*8);g.rotate(Math.sin(it.t*2)*.1);g.drawImage(golden,-sz/2,-sz/2,sz,sz);g.restore();
        if(Math.random()<.4)parts.push({x:it.x+(Math.random()-.5)*60,y:it.y+(Math.random()-.5)*60,vx:-40,vy:-20,life:.5,max:.5,kind:'spark',c:'#fff1a0',s:4,rot:0,vr:0});}
      else if(it.kind==='star'){const sz=star.width;g.save();g.translate(it.x,it.y);g.rotate(it.t*2);g.drawImage(star,-sz/2,-sz/2);g.restore();
        parts.push({x:it.x,y:it.y,vx:120,vy:(Math.random()-.5)*30,life:.5,max:.5,kind:'spark',c:'#fff3a0',s:5,rot:0,vr:0});}
      else if(it.kind==='cloud'){g.save();g.translate(it.x,it.y+Math.sin(it.t*2)*5);g.drawImage(cloud,-cloud.width/2,-cloud.height/2);g.restore();}
    }
    // particles
    for(const p of parts){
      const a=Math.min(1,p.life/(p.max*.5));g.globalAlpha=a;
      if(p.kind==='confetti'){g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore();}
      else if(p.kind==='star'){g.fillStyle=p.c;starPath(g,p.x,p.y,p.s*.8,.45,5,p.rot);g.fill();}
      else{g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.s*(p.life/p.max),0,7);g.fill();}
    }
    g.globalAlpha=1;
    drawSanta();drawPlayer();
    // floating texts
    for(const t of texts){g.globalAlpha=Math.min(1,t.life*2);g.font=`900 ${t.size}px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif`;g.textAlign='center';
      g.lineWidth=7;g.strokeStyle='#5a3438';g.strokeText(t.text,t.x,t.y);g.fillStyle=t.color;g.fillText(t.text,t.x,t.y);}
    g.globalAlpha=1;
    if(flash>0){g.fillStyle=`rgba(255,250,220,${flash*.55})`;g.fillRect(-30,-30,W+60,H+60);}
  }
  function drawPlayer(){
    const {x,y}=player;const tilt=Math.max(-.35,Math.min(.35,player.vy/900))+player.spin*Math.PI*2;
    g.save();g.translate(x,y);g.rotate(tilt);
    if(player.inv>0&&Math.floor(player.inv*10)%2)g.globalAlpha=.55;
    // broom
    g.strokeStyle='#8a5a3a';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(-70,34);g.lineTo(78,22);g.stroke();
    g.fillStyle='#f3d48a';g.strokeStyle='#b8862e';g.lineWidth=3;g.beginPath();g.moveTo(-64,26);g.lineTo(-118,8+Math.sin(time*20)*3);g.lineTo(-124,36);g.lineTo(-118,60+Math.sin(time*20+1)*3);g.lineTo(-64,42);g.closePath();g.fill();g.stroke();
    g.fillStyle='#e8434f';g.beginPath();g.ellipse(-62,34,9,13,0,0,7);g.fill();
    g.fillStyle='#ffd84a';g.beginPath();g.arc(-58,46,5,0,7);g.fill();
    // piyo
    if(piyo.complete&&piyo.naturalWidth){const h=128,w=h*piyo.naturalWidth/piyo.naturalHeight;g.drawImage(piyo,-w/2+4,-h+40,w,h);}
    else{g.fillStyle='#ffe066';g.beginPath();g.arc(0,-10,40,0,7);g.fill();}
    g.restore();g.globalAlpha=1;
  }
  function drawSanta(){
    if(!(santa.complete&&santa.naturalWidth))return;
    const h=120,w=h*santa.naturalWidth/santa.naturalHeight,x=W-90,y=H*.32+Math.sin(time*1.8)*40;
    g.save();g.translate(x,y);g.rotate(-.12-santaToss*.35);g.scale(-1,1); // facing Piyo
    g.fillStyle='#8a5a3a';g.fillRect(-60,40,120,8);
    g.drawImage(santa,-w/2,-h+46,w,h);g.restore();
  }
  // ---- loop ----
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000||0);last=now;
    if(running){update(dt);if(left<=0)finish();}
    draw();
    if(root.isConnected)raf=requestAnimationFrame(frame);
  }
  let resolveFn=null,phase='intro';
  function finish(){
    if(!running)return;running=false;phase='done';
    banner(TEXT.timeUp,1600,'big');sfx('fanfare');burst(W/2,H/2,90,2.2,true);
    setTimeout(()=>{cleanup();resolveFn?.({score,bestCombo});},1700);
  }
  function cleanup(){
    cancelAnimationFrame(raf);removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('resize',resize);
    document.removeEventListener('visibilitychange',vis);
    window.WinterAudio?.book?.(null);
    root.remove();
  }
  const vis=()=>{if(document.hidden&&running){running=false;phase='paused';}else if(!document.hidden&&phase==='paused'){running=true;phase='play';last=performance.now();}};
  root.querySelector('.bg-close').addEventListener('click',()=>{running=false;cleanup();resolveFn?.(null);});
  function play(){
    return new Promise(resolve=>{
      resolveFn=resolve;
      document.body.append(root);resize();
      townA=townStrip(260,7);townB=townStrip(220,19);castle=castleStrip(300);hills=hillsStrip(200);
      addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);addEventListener('resize',resize);
      document.addEventListener('visibilitychange',vis);
      window.WinterAudio?.book?.(1);
      last=performance.now();raf=requestAnimationFrame(frame);
      // intro: how to play, then 3-2-1
      msg.textContent=coarse?TEXT.howTouch:TEXT.howKeys;msg.className='bg-msg on how';
      const steps=['3','2','1',TEXT.start];
      let i=0;
      setTimeout(function count(){
        if(!root.isConnected)return;
        msg.textContent=steps[i];msg.className='bg-msg on count';sfx(i<3?'jump':'broom');
        i++;
        if(i<steps.length)setTimeout(count,620);
        else{running=true;phase='play';setTimeout(()=>{if(msg.textContent===TEXT.start)msg.className='bg-msg';},600);}
      },2200);
    });
  }
  return {play,_state:()=>({score,time,left,items:items.length,fever,feverTime,combo})};
}
