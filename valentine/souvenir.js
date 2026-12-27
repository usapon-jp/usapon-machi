// お土産づくり（チョコ工房）: ピヨを きせかえて 撮る → チョコと ならべる → 絵を 保存する。
// 本物の グッズ（SUZURI）の うけつけは goods-desk.js。OPEN が false の間は「じゅんび中」と 出す。
import {save as store,query} from './kit.js';
import {audio,sfx} from './audio.js';
import {LOOKS,owned,wearing} from './outfits.js';
import {HEAD_NAME} from './outfit-list.js';
import {createStudio,POSES,poseOf} from './studio.js';
import {W,SHAPES,COLORS,PATTERNS,PARTS,WORDS,picKey,picOf,addPic,loadParts,sizeOf,drawLayer,drawBack,SIZE,fit,backOf,SAUCES,canFlip,drawGoods,drawPrint,outline} from './goods-draw.js';
import {ITEMS,priceOf} from './goods.js';
import {OPEN,madeBefore,makeGoods,TROUBLE} from './goods-desk.js';
import {save as savePicture,send,canSend,viaShare} from '../shared/save-picture.js';

const MAX=12,PHOTOS=16,WORKS=12,copy=v=>JSON.parse(JSON.stringify(v)),limit=(v,a,b)=>Math.min(b,Math.max(a,v));
const el=(tag,cls='',html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
const ICON={back:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',cam:'<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M8.500 4 7 6.500H4A2 2 0 0 0 2 8.500v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-3L15.500 4zM12 8.500a4.300 4.300 0 1 1 0 8.600 4.300 4.300 0 0 1 0-8.600z"/></svg>',turn:'<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.500-5.400M19 3v5h-5"/></svg>'};

export default async function(){
  const css=el('link');css.rel='stylesheet';css.href=new URL('./souvenir.css',import.meta.url).href;const ready=new Promise(r=>{css.onload=css.onerror=r;});document.head.append(css);await ready;document.title='お土産づくり｜うさぽん村のバレンタイン';
  const app=el('div','',`<header><button class="back" aria-label="もどる">${ICON.back}</button><div class="steps" role="tablist"><button role="tab" data-s="shoot">① とる</button><button role="tab" data-s="arrange">② ならべる</button></div><button class="works">作品</button></header>
   <main class="shoot"><div class="stage"><canvas aria-label="きせかえた ピヨ"></canvas><div class="flash"></div></div><div class="pane"><div class="bar"><div class="side"></div><button class="shut" aria-label="しゃしんを とる">${ICON.cam}</button><div class="side r"><button class="next">ならべる ›</button></div></div><div class="tabs" role="tablist"></div><div class="tray"></div></div></main>
   <main class="arrange" hidden><div class="stage"><canvas aria-label="お土産の 見本"></canvas><div class="frame" hidden><button class="turn" aria-label="大きさと 向きを かえる">${ICON.turn}</button></div><button class="undo">もどす</button><button class="help" aria-label="うごかしかたを みる">？</button><button class="done">できあがり</button></div>
   <div class="pane"><div class="tools"><button data-t="flip">左右<br>はんてん</button><button data-t="front">いちばん<br>まえへ</button><button data-t="remove">はずす</button></div><div class="tabs" role="tablist"></div><div class="tray"></div></div></main>`);
  app.id='sv';document.body.append(app);const tip=el('div','svt');tip.setAttribute('role','status');tip.popover='manual';document.body.append(tip);
  const $=q=>app.querySelector(q),S=$('.shoot'),A=$('.arrange');let tipT;
  const toast=t=>{tip.textContent=t;tip.hidePopover?.();tip.showPopover?.();requestAnimationFrame(()=>tip.classList.add('on'));clearTimeout(tipT);tipT=setTimeout(()=>tip.classList.remove('on'),2400);};
  addEventListener('pointerdown',()=>audio.wake(),{capture:true});
  const [studio]=await Promise.all([createStudio(S.querySelector('canvas')),loadParts()]);

  /* ---- おぼえておく物 ---- */
  const has=id=>!id||(id==='tiara'?!!store.get().tiara:owned().includes(id));
  const data=()=>store.get().goods??{};const keep=p=>store.set({goods:{...data(),...p}});
  let photos=(data().photos??[]).filter(p=>has(p.c)&&has(p.h));
  const blank=(shape='round')=>({v:1,shape,bg:{color:'milk',pattern:'dot',size:1,drip:0},layers:[]});
  let design=data().draft??blank(),selected=-1,past=[],step='shoot',workId=data().workId??null;
  design.bg=backOf(design.bg);const w0=wearing(),look={c:w0.clothes,h:w0.head,p:'niko'};
  const makePic=l=>{if(!picOf(l))addPic(picKey(l),studio.shoot({clothes:l.c,head:l.h},l.p),.62);return picOf(l);};
  const needed=d=>d.layers.filter(l=>l.k==='piyo'&&!picOf(l));
  const develop=async list=>{for(const l of list){makePic(l);await new Promise(r=>setTimeout(r));}};

  /* ---- ① とる ---- */
  let tabS='clothes';const apply=()=>studio.set({clothes:look.c,head:look.h},look.p);apply();
  const cell=(html,on,go,cls='')=>{const b=el('button','cell '+cls,html);if(on!==undefined)b.setAttribute('aria-pressed',!!on);b.onclick=go;return b;};
  const tabs=(box,list,now,go)=>box.replaceChildren(...list.map(([id,name])=>{const b=el('button','',name);b.setAttribute('role','tab');b.setAttribute('aria-selected',id===now);b.onclick=()=>{sfx('tap');go(id);};return b;}));
  const where=id=>(LOOKS.find(l=>l.id===id).where??`お城で「${LOOKS.find(l=>l.id===id).theme.pair}」に かつと もらえるよ`);
  function fillS(){
    tabs(S.querySelector('.tabs'),[['clothes','お洋服'],['head','ぼうし'],['pose','ポーズ']],tabS,id=>{tabS=id;fillS();S.querySelector('.tray').scrollTop=0;});
    const tray=S.querySelector('.tray'),y=tray.scrollTop,wear=(key,id,img,name)=>{const ok=has(id);return cell(`${img?`<img class="ph" src="./assets/wear/${img}.jpg" alt="">`:'<i>なし</i>'}${ok?name:'？'}`,look[key]===id,()=>{if(!ok){sfx('miss');toast(where(id));return;}sfx('pop');look[key]=id;apply();fillS();},ok?'':'no');};
    const sort=l=>[...l].sort((a,b)=>has(b.id)-has(a.id));
    tray.replaceChildren(...(tabS==='clothes'?[wear('c',null,'','なにも きない'),...sort(LOOKS).map(l=>wear('c',l.id,l.id,l.name))]:
      tabS==='head'?[wear('h',null,'','かぶらない'),...sort([...(store.get().tiara?[{id:'tiara'}]:[]),...LOOKS]).map(l=>wear('h',l.id,l.id+'-head',l.id==='tiara'?'ハートの ティアラ':HEAD_NAME[l.id]))]:
      POSES.map(p=>{const b=cell(p.name,look.p===p.id,()=>{sfx('piyo',1.1);look.p=p.id;apply();fillS();});b.prepend(posePic(p.id));return b;})));tray.scrollTop=y;
    const last=S.querySelector('.side');last.replaceChildren();if(photos.length){const c=picOf({k:'piyo',...photos[0]});if(c){const i=el('img','last');i.alt='';i.src=small(c);last.append(i);}last.append(` ${photos.length}まい`);}else last.textContent='えらんで パシャッ！';
  }
  const thumbs=new WeakMap();function small(c){if(thumbs.has(c))return thumbs.get(c);const q=document.createElement('canvas'),k=150/Math.max(c.width,c.height);q.width=c.width*k;q.height=c.height*k;const x=q.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,q.width,q.height);const u=q.toDataURL();thumbs.set(c,u);return u;}
  // ポーズの えらぶ絵: いま着ている服で 小さく 撮っておく
  let poseKey='',poseSet={};function posePic(id){const k=look.c+'|'+look.h;if(k!==poseKey){poseKey=k;poseSet={};}return poseSet[id]??=studio.shoot({clothes:look.c,head:look.h},id,200);}
  const same=(a,b)=>a.c===b.c&&a.h===b.h&&a.p===b.p;
  $('.shut').onclick=()=>{
    const shot={...look};sfx('shutter');const f=$('.flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');const pic=makePic({k:'piyo',...shot});
    photos=[shot,...photos.filter(p=>!same(p,shot))].slice(0,PHOTOS);keep({photos});
    const i=el('img','fly');i.alt='';i.src=small(pic);const big=document.createElement('canvas');big.width=pic.width/2;big.height=pic.height/2;big.getContext('2d').drawImage(pic,0,0,big.width,big.height);i.src=big.toDataURL();S.querySelector('.stage').append(i);setTimeout(()=>i.remove(),1000);setTimeout(()=>sfx('gem'),650);
    fillS();if(!design.layers.some(l=>l.k==='piyo'))addPiyo(shot);toast('ピヨの ステッカーが できたよ！');
  };
  const addPiyo=p=>{const l={k:'piyo',...p,x:W/2,y:W/2+20,s:1,r:0};const [w,h]=sizeOf(l);l.s=+limit(Math.min(760/h,800/w),.3,2).toFixed(3);design.layers.push(l);selected=design.layers.length-1;keep({draft:design});};
  {const c=S.querySelector('canvas');let x=0,d=0,on=false;c.addEventListener('pointerdown',e=>{on=true;x=e.clientX;c.setPointerCapture(e.pointerId);});c.addEventListener('pointermove',e=>{if(on){d=(e.clientX-x)*.012;studio.turn(d);}});const off=()=>{on=false;};c.addEventListener('pointerup',off);c.addEventListener('pointercancel',off);
    let last=performance.now();const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000);last=t;if(step!=='shoot'||document.hidden)return;if(!on&&Math.abs(d)>.001){d*=Math.exp(-6*dt);studio.turn(d);}studio.frame(dt);};requestAnimationFrame(loop);new ResizeObserver(()=>{if(step==='shoot'){studio.size();studio.frame(0);}}).observe(S.querySelector('.stage'));}

  /* ---- ② ならべる ---- */
  let tabA='piyo',scale=1,left=0,top=0,wait=false;const view=A.querySelector('canvas'),frame=$('.frame'),turn=$('.turn');
  const remember=()=>{past.push(copy(design));if(past.length>40)past.shift();};
  const change=f=>{remember();f();show();};const show=()=>{draw();tools();fillA();keep({draft:design});};
  let ghost=null; // 使いかたの お手本で うごかしている物（作品は かえない）
  function draw(){if(wait)return;wait=true;requestAnimationFrame(()=>{wait=false;const b=view.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,2);if(!b.width)return;const w=Math.round(b.width*q),h=Math.round(b.height*q);if(view.width!==w||view.height!==h){view.width=w;view.height=h;}
    const now=ghost?{...design,layers:design.layers.map((l,i)=>i===selected?ghost:l)}:design,ring=design.shape!=='sticker',up=ring?190:40;scale=Math.min(b.width/(W+110),(b.height-(ring?8:64))/(W+up+50));left=(b.width-W*scale)/2;top=(b.height-(W+up)*scale)/2+up*scale+(ring?0:24);
    const x=view.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.setTransform(scale*q,0,0,scale*q,left*q,top*q);
    if(ring)drawGoods(x,now);else{x.save();x.setLineDash([18,16]);x.lineWidth=4;x.strokeStyle='#d98a9a';outline(x,'square',-6);x.stroke();x.restore();drawPrint(x,now);}
    const l=now.layers[selected];if(l&&ring){x.globalAlpha=.3;drawLayer(x,l);x.globalAlpha=1;x.save();outline(x,design.shape);x.clip();drawLayer(x,l);x.restore();}
    frame.hidden=!l;$('.undo').disabled=!past.length;if(l){const [a,c]=sizeOf(l).map(v=>v*l.s*scale);frame.style.cssText=`width:${a}px;height:${c}px;left:${left+l.x*scale-a/2}px;top:${top+l.y*scale-c/2}px;transform:rotate(${l.r}rad)`;handle(l,a,c,b);}});}
  // 矢印の つまみは かどに つく。画面の 外や 上の ボタンに かくれる時は 見えている所へ よせる
  function handle(l,a,c,b){const X=left+l.x*scale,Y=top+l.y*scale,C=Math.cos(l.r),S=Math.sin(l.r),spot=(i,j)=>{const u=i*(a/2+2),v=j*(c/2+2),x=limit(X+u*C-v*S,24,b.width-24),y=limit(Y+u*S+v*C,72,b.height-24);return {x,y,d:Math.hypot(x-X,y-Y)};};
    const all=[spot(1,1),spot(-1,1),spot(1,-1),spot(-1,-1)],o=all.find(q=>q.d>50)??all.reduce((m,q)=>q.d>m.d?q:m),x=o.x-X,y=o.y-Y;turn.style.left=a/2+x*C+y*S+'px';turn.style.top=c/2-x*S+y*C+'px';turn.style.transform=`translate(-50%,-50%) rotate(${-l.r}rad)`;}
  new ResizeObserver(draw).observe(A.querySelector('.stage'));
  const paper=e=>{const b=view.getBoundingClientRect();return {x:(e.clientX-b.left-left)/scale,y:(e.clientY-b.top-top)/scale};};
  const inside=(l,p,pad)=>{const dx=p.x-l.x,dy=p.y-l.y,c=Math.cos(-l.r),s=Math.sin(-l.r),[w,h]=sizeOf(l);return Math.abs(dx*c-dy*s)<w*l.s/2+pad&&Math.abs(dx*s+dy*c)<h*l.s/2+pad;};
  const place=(l,x,y)=>{l.x=Math.round(limit(x,20,W-20));l.y=Math.round(limit(y,20,W-20));},setS=(l,v)=>{l.s=+limit(v,.15,2.4).toFixed(3);};
  const pts=new Map();let grip=null;
  function start(){const l=design.layers[selected],[a,b]=pts.values();if(!l||!a){grip=null;return;}grip={l:copy(l),moved:grip?.moved??false,turn:grip?.turn&&pts.size===1,a:{...a},far:b&&Math.hypot(b.x-a.x,b.y-a.y),ang:b&&Math.atan2(b.y-a.y,b.x-a.x),mid:b&&{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};}
  function down(e,t=false){if(e.button>0||pts.size>1)return;if(!t&&!pts.size){const p=paper(e);if(!(design.layers[selected]&&inside(design.layers[selected],p,10)))selected=design.layers.findLastIndex(l=>inside(l,p,0));tools();fillA();draw();}
    (t?turn:view).setPointerCapture(e.pointerId);if(!pts.size)grip=t?{turn:true,moved:false}:null;pts.set(e.pointerId,paper(e));start();e.preventDefault();}
  function move(e){if(!pts.has(e.pointerId))return;pts.set(e.pointerId,paper(e));const l=design.layers[selected];if(!grip||!l)return;const [a,b]=pts.values();if(!grip.moved){if(!b&&Math.hypot(a.x-grip.a.x,a.y-grip.a.y)*scale<4)return;remember();grip.moved=true;}const f=grip.l;
    if(b){if(!grip.far)return;setS(l,f.s*Math.hypot(b.x-a.x,b.y-a.y)/grip.far);l.r=f.r+Math.atan2(b.y-a.y,b.x-a.x)-grip.ang;place(l,f.x+(a.x+b.x)/2-grip.mid.x,f.y+(a.y+b.y)/2-grip.mid.y);}
    else if(grip.turn){const o={x:grip.a.x-f.x,y:grip.a.y-f.y},n={x:a.x-f.x,y:a.y-f.y};setS(l,f.s*Math.hypot(n.x,n.y)/Math.hypot(o.x,o.y));l.r=f.r+Math.atan2(n.y,n.x)-Math.atan2(o.y,o.x);if(Math.abs(Math.atan2(Math.sin(l.r),Math.cos(l.r)))<.06)l.r=0;}
    else{place(l,f.x+a.x-grip.a.x,f.y+a.y-grip.a.y);if(Math.abs(l.x-W/2)<12)l.x=W/2;}draw();}
  function up(e){if(!pts.delete(e.pointerId))return;if(pts.size)start();else{if(grip?.moved)keep({draft:design});grip=null;}}
  view.addEventListener('pointerdown',e=>down(e));turn.addEventListener('pointerdown',e=>down(e,true));for(const t of [view,turn]){t.addEventListener('pointermove',move);t.addEventListener('pointerup',up);t.addEventListener('pointercancel',up);}
  const TOOL={flip:l=>{if(l.f)delete l.f;else l.f=true;l.r=-l.r;},front:l=>{design.layers.splice(selected,1);design.layers.push(l);selected=design.layers.length-1;},remove:()=>{design.layers.splice(selected,1);selected=-1;}};
  $('.tools').onclick=e=>{const b=e.target.closest('button'),l=design.layers[selected];if(b&&l){sfx('tap');change(()=>TOOL[b.dataset.t](l));}};
  const tools=()=>{for(const b of $('.tools').querySelectorAll('button'))b.disabled=!design.layers[selected]||b.dataset.t==='flip'&&!canFlip(design.layers[selected]);};
  $('.undo').onclick=()=>{if(!past.length)return;sfx('tap');design=past.pop();selected=-1;show();};
  addEventListener('keydown',e=>{const l=design.layers[selected];if(step!=='arrange'||!l||ghost||document.querySelector('dialog[open]'))return;const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];if(k){e.preventDefault();change(()=>place(l,l.x+k[0],l.y+k[1]));}if(e.key==='Backspace'||e.key==='Delete')change(TOOL.remove);});
  const SPOTS=[[250,745],[760,740],[770,270],[235,275],[500,850],[500,190]];
  const full=()=>{if(design.layers.length<MAX)return false;sfx('miss');toast(`のせられるのは ${MAX}こまで`);return true;};
  const addPart=(id,word)=>{if(full())return;sfx('pop',1.1);change(()=>{const [x,y]=word?[W/2,815]:SPOTS[design.layers.filter(l=>l.k==='part').length%SPOTS.length],l={k:'part',id,x,y,s:1,r:word?0:x<400?-.14:x>600?.14:0};const [w,h]=sizeOf(l);l.s=+(word?Math.min(620/w,250/h):270/Math.max(w,h)).toFixed(3);design.layers.push(l);selected=design.layers.length-1;});};
  const swatch=(paint,shape='square')=>{const c=document.createElement('canvas');c.width=c.height=124;const x=c.getContext('2d');x.scale(.112,.112);x.translate(54,54);paint(x);return c;};
  const pick=(c,name,on,go,cls)=>{const b=cell(name,on,go,cls);b.prepend(c);return b;},pic=c=>{const i=el('img');i.alt='';i.src=small(c);return i;},head=t=>el('h3','',t);
  // もようの 大きさ・チョコの たれる長さの つまみ（ボタンの 左に ならぶ）。うごかしている間は 見本だけ かきなおす
  function sizer(key,name){const b=el('label','sizer',`<b>${name}</b><input type="range" min="0" max="100" step="1">`),i=b.querySelector('input'),k=Math.log(SIZE.max/SIZE.min);
    i.value=Math.round(Math.log(fit(design.bg[key])/SIZE.min)/k*100);let on=false;i.oninput=()=>{if(!on){on=true;remember();}design.bg[key]=+(SIZE.min*Math.exp(i.value/100*k)).toFixed(3);draw();};i.onchange=()=>{on=false;keep({draft:design});};return b;}
  function sizers(){const box=$('.tools');box.querySelectorAll('.sizer').forEach(b=>b.remove());if(tabA==='back'&&design.shape!=='sticker')box.prepend(...[design.bg.pattern!=='plain'&&sizer('size','もようの大きさ'),design.bg.drip&&sizer('drip','チョコの長さ')].filter(Boolean));}
  const backSwatch=bg=>swatch(x=>{x.save();outline(x,'square');x.clip();if(design.bg.color==='none'){x.fillStyle='#fff';x.fillRect(0,0,W,W);}drawBack(x,{color:design.bg.color,...bg});x.restore();});
  function fillA(){sizers();
    tabs(A.querySelector('.tabs'),[['piyo','ピヨ'],['part','チョコ'],['word','ことば'],['back','もよう'],['shape','かたち']],tabA,id=>{tabA=id;fillA();A.querySelector('.tray').scrollTop=0;});
    const tray=A.querySelector('.tray'),y=tray.scrollTop,marker=design.shape!=='sticker';let list=[];
    if(tabA==='piyo'){list=photos.map(p=>{const l={k:'piyo',...p},c=picOf(l);return c?pick(pic(c),poseOf(p.p).name,undefined,()=>{if(full())return;sfx('piyo',1.1);change(()=>{const n=design.layers.filter(q=>q.k==='piyo').length;addPiyo(p);if(n){const q=design.layers.at(-1);q.s=+(q.s*.72).toFixed(3);q.x+=n%2?170:-170;}});}):null;}).filter(Boolean);list.push(cell('<i>＋</i>また とる',undefined,()=>{sfx('tap');go('shoot');}));}
    if(tabA==='part')list=PARTS.map(p=>pick(pic(picOf({k:'part',id:p.id})),p.name,undefined,()=>addPart(p.id)));
    if(tabA==='word')list=WORDS.map(p=>pick(pic(picOf({k:'part',id:p.id})),'',undefined,()=>addPart(p.id,true),'word'));list.forEach((b,i)=>{if(tabA==='word')b.setAttribute('aria-label',WORDS[i].name);});
    if(tabA==='back')list=marker?[head('いろ'),...COLORS.map(c=>pick(swatch(x=>{x.save();outline(x,'square');x.clip();if(!c.hex){x.fillStyle='#fff';x.fillRect(0,0,W,W);x.fillStyle='#e9d5d8';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)x.fillRect(i*125,j*125,125,125);}else drawBack(x,{color:c.id,pattern:'plain'});x.restore();}),c.name,design.bg.color===c.id,()=>{sfx('tap');change(()=>{design.bg.color=c.id;});})),head('もよう'),...PATTERNS.map(p=>pick(backSwatch({pattern:p.id,size:2}),p.name,design.bg.pattern===p.id,()=>{sfx('tap');change(()=>{design.bg.pattern=p.id;});})),head('チョコがけ（もようの 上に かけられるよ）'),...[{id:'',name:'かけない'},...SAUCES].map(c=>{const now=design.bg.drip?design.bg.sauce:'';return pick(backSwatch({pattern:design.bg.pattern,size:2,drip:c.id?2.4:0,sauce:c.id}),c.name,now===c.id,()=>{sfx('tap');if(now!==c.id)change(()=>{if(c.id){design.bg.drip||=1;design.bg.sauce=c.id;}else design.bg.drip=0;});});})]:[el('p','','ステッカーは のせた物の 形で きりぬくよ。<br>もようは マーカーの 時に えらべます。')];
    if(tabA==='shape')list=SHAPES.map(s=>pick(swatch(x=>{x.translate(120,150);x.scale(.76,.76);drawGoods(x,{shape:s.id,bg:{color:'milk',pattern:'plain'},layers:[{k:'part',id:'heart',x:W/2,y:W/2,s:s.id==='sticker'?2.6:1.9,r:0}]});}),s.name,design.shape===s.id,()=>{sfx('tap');change(()=>{design.shape=s.id;});}));
    tray.replaceChildren(...list);tray.scrollTop=y;
  }

  /* ---- うごかしかたの お手本: 本物を うごかして 見せる。おわったら もとの まま ---- */
  let stopGuide=null;
  function guide(){
    if(stopGuide||!design.layers.length)return;if(!design.layers[selected])selected=Math.max(0,design.layers.findIndex(l=>l.k==='piyo'));tools();tip.classList.remove('on');
    const l=design.layers[selected],before=document.activeElement,box=el('div','svg-guide',`<i class="dot"></i><i class="dot"></i><svg class="hand" viewBox="0 0 48 60"><path d="M17 6a5 5 0 0 1 10 0v19l12 3.500c4 1.200 6 4 5.500 8L43 49c-.6 5-4 8-9 8H24c-4 0-6.500-1.500-9-5L5 38c-3-4.500 2-8.500 6-5.500l6 5z"/></svg><div class="say" role="status"><b></b><div class="pips"><i></i><i></i><i></i></div><button>わかった！</button></div>`);
    app.append(box);const dots=box.querySelectorAll('.dot'),hand=box.querySelector('.hand'),say=box.querySelector('.say b'),pips=box.querySelectorAll('.pips i'),wave=t=>Math.sin(t*Math.PI*2),ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
    const TIME=3400,WORDS3=['ゆびで さわって うごかしてね','やじるしを ひっぱると<br>大きさと 向きが かわるよ','2本の ゆびで ひろげたり<br>まわしたりも できるよ'];
    let from=0,raf,no=-1;const end=()=>{cancelAnimationFrame(raf);stopGuide=null;ghost=null;box.remove();removeEventListener('keydown',key,true);keep({guide:1});draw();before?.focus?.({preventScroll:true});};
    const key=e=>{if(e.key==='Tab')return;e.preventDefault();e.stopPropagation();end();};stopGuide=end;addEventListener('keydown',key,true);box.onclick=()=>{sfx('tap');end();};
    const show=(t)=>{raf=requestAnimationFrame(show);if(!from)from=t;const at=Math.floor((t-from)/TIME);if(at>2){end();return;}const u=(t-from)%TIME/TIME,on=ease(u/.12)*ease((1-u)/.1),m=ease((u-.12)/.1)*ease((.92-u)/.1),v=limit((u-.12)/.8,0,1);
      if(at!==no){no=at;say.innerHTML=WORDS3[at];pips.forEach((p,i)=>p.classList.toggle('on',i===at));}
      ghost={...l};if(at===0){ghost.x=l.x+wave(v)*150*m;ghost.y=l.y+Math.sin(v*Math.PI*4)*45*m;}else{ghost.s=limit(l.s*(1-.24*m*Math.sin(v*Math.PI)),.15,2.4);ghost.r=l.r+wave(v)*.32*m;}draw();
      const s=view.getBoundingClientRect(),o=app.getBoundingClientRect(),X=s.left-o.left+left+ghost.x*scale,Y=s.top-o.top+top+ghost.y*scale,put=(e,x,y,show=1)=>{e.style.transform=`translate(${x}px,${y}px)`;e.style.opacity=on*show;};
      let x=X,y=Y;if(at===1){const q=turn.getBoundingClientRect();x=q.left+q.width/2-o.left;y=q.top+q.height/2-o.top;}
      if(at===2){const [w,h]=sizeOf(l),d=Math.min(w,h)*ghost.s*scale*.4,a=ghost.r-.7;x=X+Math.cos(a)*d;y=Y+Math.sin(a)*d;put(dots[1],X*2-x,Y*2-y);}else put(dots[1],0,0,0);put(dots[0],x,y);put(hand,x,y,at===2?0:1);};
    raf=requestAnimationFrame(show);
  }
  $('.help').onclick=()=>{sfx('tap');if(!design.layers.length){toast('さきに ピヨを のせてね');return;}guide();};

  /* ---- できあがり・作品 ---- */
  // 見本の絵: マーカーは かさの 持ち手に ぶらさげる
  function present(c,d,big=true){const w=c.width=big?1000:420,h=c.height=big?1000:420,x=c.getContext('2d'),marker=d.shape!=='sticker',k=w/1000;x.scale(k,k);const g=x.createLinearGradient(0,0,0,1000);g.addColorStop(0,'#fff4f0');g.addColorStop(1,'#ffd9df');x.fillStyle=g;x.fillRect(0,0,1000,1000);x.fillStyle='#ffffff88';for(let i=0;i<14;i++){x.beginPath();x.arc((i*377)%1000,(i*233)%1000,10+(i%4)*9,0,7);x.fill();}
    if(marker){x.lineCap='round';for(const [lw,c1] of [[78,'#a83a58'],[62,'#e8587c'],[14,'#ffb6c8']]){x.lineWidth=lw;x.strokeStyle=c1;const o=lw===14?-14:0;x.beginPath();x.moveTo(-60,120+o);x.lineTo(780,120+o);x.arc(780,250,130-o,-Math.PI/2,Math.PI/2);x.stroke();}
      x.lineCap='butt';x.lineWidth=92;x.strokeStyle='#fff3e6';x.beginPath();x.moveTo(414,120);x.lineTo(462,120);x.stroke();x.lineWidth=16;x.strokeStyle='#d9a441';x.beginPath();x.ellipse(438,172,22,66,0,0,7);x.stroke();x.save();x.translate(438,284);x.rotate(.05);x.scale(.665,.665);x.translate(-500,0);drawGoods(x,d);x.restore();}
    else{x.translate(80,80);x.scale(.84,.84);drawGoods(x,d);}}
  // 保存する絵。マーカーは 形で きりぬいた 印刷の絵、ステッカーは すきとおった絵
  const fileOf=async(d,kind)=>{const c=document.createElement('canvas');if(kind==='photo')present(c,d);else{c.width=c.height=1200;const x=c.getContext('2d');x.scale(1.2,1.2);x.imageSmoothingQuality='high';drawPrint(x,d);}const b=await new Promise(r=>c.toBlob(r,'image/png'));return new File([b],kind==='photo'?'usapon-valentine-omiyage.png':'usapon-valentine-sticker.png',{type:'image/png'});};
  const take=async(d,kind,how=savePicture)=>{sfx('tap');try{const t=await how(await fileOf(d,kind));if(typeof t==='string'&&t)toast(t);}catch(e){console.error(e);toast('絵を 出せませんでした。もういちど ためしてね');}};
  const dialog=html=>{const d=el('dialog','svd',html);document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal();return d;};
  $('.done').onclick=()=>{
    if(!design.layers.length){sfx('miss');toast('なにか ひとつ のせてね');return;}selected=-1;draw();tools();const list=data().works??[],id=workId??Date.now().toString(36);workId=id;const row={id,at:Date.now(),design:copy(design)},next=[row,...list.filter(w=>w.id!==id)].slice(0,WORKS);keep({works:next,workId});sfx('win');finish(design);
  };
  function finish(d){const name=SHAPES.find(s=>s.id===d.shape).name,q=dialog(`<h2>${name}が できたよ！</h2><canvas class="cv"></canvas><button class="b main" data-a="photo">この絵を 保存する</button>${canSend?'<button class="b" data-a="send">だれかに おくる</button>':''}<button class="b" data-a="cut">${d.shape==='sticker'?'背景なしの ステッカーで 保存':'まんなかの 絵だけ 保存'}</button>${viaShare?'<p>つぎの画面で「画像を保存」を えらぶと、写真に はいるよ。</p>':''}<div class="soon"><b>本物の グッズに するには</b><br>${OPEN?'<div class="suzuri"></div>':'SUZURIの うけつけは いま じゅんび中です。作品は この端末に しまってあるよ。'}</div><div class="two"><button class="b" data-a="more">つづける</button><button class="b" data-a="new">あたらしく つくる</button></div>`);
    present(q.querySelector('canvas'),d);if(OPEN)shop(q.querySelector('.suzuri'),d,q);q.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='photo')take(d,'photo');if(a==='cut')take(d,'print');if(a==='send')take(d,'photo',send);if(a==='more'){sfx('tap');q.close();}if(a==='new'){sfx('tap');q.close();fresh();}};}
  // SUZURIの グッズに する: ねだん → 公開の かくにん → できた
  function shop(box,d,q){const yen=v=>v.toLocaleString('ja-JP')+'円',item=ITEMS[d.shape];
    const put=(html,...acts)=>{box.innerHTML=html;box.querySelectorAll('button').forEach((b,i)=>b.onclick=e=>{e.stopPropagation();sfx('tap');acts[i]();});};
    const first=(note='')=>{const row=madeBefore(d);if(row&&!row.rehearsal)return made(row);put(`<p>${item.name}　${item.size}<br><b>約${yen(priceOf(d.shape))}</b>（送料は べつ）</p>${note?`<p class="note" role="status">${note}</p>`:''}<button class="b">SUZURIで グッズに する</button>`,ask);};
    const ask=()=>put('<p><b>うさぽんショップに 公開しても いいですか？</b><br>（他の方も 購入できます）</p><div class="two"><button class="b">やめる</button><button class="b main">いいよ</button></div>',()=>first(),send1);
    const send1=async()=>{put('<p role="status">グッズを つくっています…<br>そのまま まっていてね</p>');q.oncancel=e=>e.preventDefault();q.classList.add('wait');let row;try{row=await makeGoods(d);}catch(e){console.error(e);row={status:'error'};}q.oncancel=null;q.classList.remove('wait');if(!q.open)return;if(row.status==='done'){sfx('win');made(row);}else{sfx('miss');first(TROUBLE[row.status]??TROUBLE.error);}};
    const made=row=>{if(row.rehearsal)return put('<p role="status"><b>うけつけの れんしゅうが できました！</b><br>いまは 練習中なので、SUZURIには まだ 出ていません。</p>');put(`<p role="status"><b>グッズが できました！</b>${row.price?'<br>'+yen(row.price):''}</p><a class="b main" target="_blank" rel="noopener">SUZURIで 見る</a>`);box.querySelector('a').href=row.url;};
    first();}
  function fresh(){design=blank(design.shape);workId=null;past=[];selected=-1;keep({draft:design,workId});go('shoot');}
  $('.works').onclick=async()=>{sfx('tap');const list=data().works??[],q=dialog(`<h2>つくった お土産</h2>${list.length?'<div class="list"></div><p>あたらしい ものから 12こまで のこるよ。</p>':'<p>まだ ないよ。「できあがり」を おすと ここに しまわれるよ。</p>'}<button class="b" data-a="x">とじる</button>`);q.querySelector('[data-a=x]').onclick=()=>q.close();
    for(const w of list){await develop(needed(w.design));const b=el('div','w'),c=document.createElement('canvas');present(c,w.design,false);b.append(c);for(const [t,f] of [['みる・保存',()=>{q.close();finish(w.design);}],['なおす',()=>{q.close();design=copy(w.design);design.bg=backOf(design.bg);workId=w.id;past=[];selected=-1;keep({draft:design,workId});go('arrange');}]]){const e=el('button','',t);e.onclick=()=>{sfx('tap');f();};b.append(e);}q.querySelector('.list')?.append(b);}};

  /* ---- 行き来 ---- */
  function go(s){step=s;tip.classList.remove('on');S.hidden=s!=='shoot';A.hidden=s!=='arrange';app.querySelectorAll('.steps button').forEach(b=>b.setAttribute('aria-selected',b.dataset.s===s));if(s==='shoot'){studio.size();fillS();}else{if(!design.layers.length&&photos.length)addPiyo(photos[0]);tabA=design.layers.some(l=>l.k==='part')?tabA:photos.length?'part':'piyo';selected=design.layers.length===1?-1:selected;show();if(!data().guide&&design.layers.length)requestAnimationFrame(guide);}}
  app.querySelectorAll('.steps button').forEach(b=>b.onclick=()=>{sfx('tap');go(b.dataset.s);});$('.next').onclick=()=>{sfx('tap');if(!photos.length&&!design.layers.length){toast('さきに ピヨを 1まい とってね');return;}go('arrange');};
  $('.back').onclick=()=>{sfx('tap');location.href=query.get('back')==='castle'?'./?play=castle&in&at=shop':'./';};
  await document.fonts?.ready;studio.size();studio.frame(1);await develop([...photos.map(p=>({k:'piyo',...p})),...needed(design)].slice(0,PHOTOS+MAX));go('shoot');
  window.V={studio,get design(){return design;},get photos(){return photos;},go,look,apply,present};
}
