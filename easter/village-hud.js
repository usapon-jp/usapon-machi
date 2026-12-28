// お城を あるく時の 画面。うさぽん村（index.html・hud.css・hud.js）と おなじ 並び・形・さわりごこち。
//  左上: なまえと 地図 / 右上: 丸いボタン / 左下: スティック（2だんかい） / 右下: ジャンプ・ダッシュ・カメラ
import {sfx} from './audio.js';
import {el,root} from './ui.js';
const LINE=(d,w=24)=>`<svg viewBox="0 0 ${w} ${w}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MARK={ // 村の index.html の mk-dash・mk-jump・mk-camera と おなじ絵
  dash:'<g class="f"><path d="M13 12.4c-.8-1.1.4-2.5 1.6-1.9l16.6 9.6c1.4.8 1.4 2.8 0 3.6l-16.6 9.6c-1.2.6-2.4-.8-1.6-1.9l7.4-9.5c.4-.5.4-1.2 0-1.7z" transform="translate(5 1)"/></g><path d="M5.5 17h6M3.5 24h7M5.5 31h6"/>',
  jump:'<g class="f"><ellipse cx="24" cy="40" rx="10" ry="3.2"/><path d="M24 7.6c.9 0 1.6.4 2.1 1.1l8.3 11.3c.9 1.3 0 3.1-1.6 3.1h-4.3v6.2c0 1.3-1.1 2.4-2.4 2.4h-4.2c-1.3 0-2.4-1.1-2.4-2.4v-6.2h-4.3c-1.6 0-2.5-1.8-1.6-3.1l8.3-11.3c.5-.7 1.2-1.1 2.1-1.1z"/></g>',
  camera:'<g class="f"><path d="M7.6 17.8c0-2.7 1.6-4.1 4.3-4.1h5l2.6-3.9h8.7l2.6 3.9h5c2.7 0 4.3 1.4 4.3 4.1v15.6c0 2.8-1.7 4.3-4.3 4.3H11.9c-2.7 0-4.3-1.5-4.3-4.3z"/><circle cx="24.2" cy="26" r="7.6"/></g>'};
/* 写真は 村の アルバム（イースター）へ。入れものの 形は season-album-store.js と おなじ */
const open=()=>new Promise(ok=>{try{const r=indexedDB.open('usapon-easter-album',1);r.onupgradeneeded=()=>{for(const n of ['meta','full'])r.result.createObjectStore(n,{keyPath:'id'});};r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>ok(null);}catch{ok(null);}});
async function keep(shot,kind){const db=await open();if(!db)return false;const w=240,h=Math.round(w*shot.height/shot.width),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(shot,0,0,w,h);const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  return new Promise(ok=>{const done=v=>{db.close();ok(v);};try{const t=db.transaction(['meta','full'],'readwrite');t.objectStore('meta').put({id,kind,ts:Date.now(),thumb:c.toDataURL('image/jpeg',.8)});t.objectStore('full').put({id,url:shot.toDataURL('image/jpeg',.92)});t.oncomplete=()=>done(true);t.onabort=t.onerror=()=>done(false);}catch{done(false);}});}
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function download(url){try{const b=await(await fetch(url)).blob(),f=new File([b],`usapon-easter-${Date.now()}.jpg`,{type:'image/jpeg'});if(IOS&&navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return;}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}catch{}}

export function buildVillageHud({stage,places,onJump}){
  const H=(tag,cls,html)=>{const e=el(tag,cls,html);ui.append(e);return e;},ui=el('div','vhud');ui.hidden=true;root.append(ui);
  const head=H('div','vh-head','<b>うさぽん村 <small>イースター</small></b><span></span>'),place=head.lastChild;
  const mini=H('button','vh-mini','<canvas width="180" height="180"></canvas>'),pinB=H('button','vh-pin',LINE('<path d="M12 21s6-5.3 6-11a6 6 0 1 0-12 0c0 5.700 6 11 6 11z"/><circle cx="12" cy="10.300" r="2.500"/>'));mini.setAttribute('aria-label','地図を 大きくする');pinB.setAttribute('aria-label','地図を 出す・しまう');pinB.setAttribute('aria-pressed','true');
  mini.onclick=()=>{sfx('tap');mini.classList.toggle('wide');};pinB.onclick=()=>{sfx('tap');mini.hidden=!mini.hidden;ui.classList.toggle('nomap',mini.hidden);pinB.setAttribute('aria-pressed',String(!mini.hidden));};
  const acts=H('div','vh-acts','');
  const joy=H('div','vh-joy','<i class="u"></i><i class="d"></i><i class="l"></i><i class="r"></i><div></div>'),knob=joy.lastChild;joy.setAttribute('aria-label','移動');
  const round=(cls,label,mark)=>{const b=H('button','vh-tb '+cls,LINE(mark,48));b.setAttribute('aria-label',label);b.oncontextmenu=e=>e.preventDefault();return b;};
  const dashB=round('dash','ダッシュ',MARK.dash),jumpB=round('jump','ジャンプ',MARK.jump),camB=round('cam','カメラモード',MARK.camera);
  const camUI=H('div','vh-camui',`<button class="x" aria-label="カメラモードを おわる">${LINE('<path d="M6 6l12 12M18 6 6 18"/>')}</button><span></span><button class="shut" aria-label="シャッター"><i></i></button><button class="flip" aria-label="じどりと ふつうを きりかえ">${LINE('<path d="M20 11a8 8 0 0 0-14.900-3M4 5v3.500h3.500"/><path d="M4 13a8 8 0 0 0 14.900 3M20 19v-3.500h-3.500"/>')}</button>`),tag=camUI.querySelector('span');
  const S={x:0,y:0,dash:false,mode:null,card:false};
  /* スティック: わの 中は ゆっくり、外まで ひっぱると ふつうの はやさ */
  let sid=null,cx=0,cy=0,ring=59,idle=0;
  const dashOff=()=>{S.dash=false;dashB.classList.remove('hold');},rest=()=>{sid=null;S.x=S.y=0;knob.style.transform='';joy.classList.remove('act','fast');dashOff();};
  const set=(X,Y)=>{let x=X-cx,y=Y-cy;const m=Math.hypot(x,y),out=ring+22;if(m>out){x*=out/m;y*=out/m;}const q=Math.min(m,out);knob.style.transform=`translate(${x}px,${y}px)`;joy.classList.toggle('act',m>8);joy.classList.toggle('fast',q>ring+4);const f=q<=ring?.5*q/ring:.5+.5*Math.min(1,(q-ring)/22);S.x=q>0?x/q*f:0;S.y=q>0?-y/q*f:0;};
  joy.onpointerdown=e=>{e.preventDefault();if(sid!==null)return;sid=e.pointerId;joy.setPointerCapture(sid);const r=joy.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;ring=r.width/2;set(e.clientX,e.clientY);};
  joy.onpointermove=e=>{if(e.pointerId===sid)set(e.clientX,e.clientY);};joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(e.pointerId===sid)rest();};
  dashB.onpointerdown=e=>{e.preventDefault();if(S.dash)return dashOff();S.dash=true;idle=0;dashB.classList.add('hold');};jumpB.onpointerdown=e=>{e.preventDefault();onJump();};
  /* カメラ */
  S.setMode=m=>{S.mode=m;rest();ui.classList.toggle('shooting',!!m);ui.classList.toggle('selfie',m==='selfie');root.classList.toggle('vshoot',!!m);tag.textContent=m==='selfie'?'じどりモード':'カメラモード';S.onmode?.(m);};
  camB.onclick=()=>{sfx('tap');S.setMode('eyes');};camUI.querySelector('.x').onclick=()=>{sfx('tap');S.setMode(null);};camUI.querySelector('.flip').onclick=()=>{sfx('tap');S.setMode(S.mode==='selfie'?'eyes':'selfie');};
  camUI.querySelector('.shut').onclick=()=>{if(S.card||!S.mode)return;const {renderer:r,camera:c}=stage,wide=innerWidth>innerHeight*1.15,W=wide?1440:1080,h=wide?1080:1440,shot=document.createElement('canvas');shot.width=W;shot.height=h;
    r.setPixelRatio(1);r.setSize(W,h,false);c.aspect=W/h;c.updateProjectionMatrix();stage.render();shot.getContext('2d').drawImage(r.domElement,0,0,W,h);stage.size();stage.render();
    const url=shot.toDataURL('image/jpeg',.92),fl=el('div','vh-flash');root.append(fl);setTimeout(()=>fl.remove(),600);sfx('ring');S.card=true;
    const c2=el('div','sheet vh-photo',`<img alt="とった写真" src="${url}"><p role="status">アルバムに 保存中…</p><button class="big">つづけて とる</button><div class="two"><button class="sub dl">ダウンロード</button><button class="sub end">カメラを おわる</button></div>`);root.append(c2);requestAnimationFrame(()=>c2.classList.add('on'));
    keep(shot,S.mode==='selfie'?'selfie':'free').then(ok=>{c2.querySelector('p').textContent=ok?'村の「アルバム」に 保存しました':'アルバムに 保存できませんでした。ダウンロードは できます';});
    const close=()=>{sfx('tap');S.card=false;c2.remove();};c2.querySelector('.big').onclick=close;c2.querySelector('.dl').onclick=()=>download(url);c2.querySelector('.end').onclick=()=>{close();S.setMode(null);};S.close=close;};
  /* 地図: 上から 見た お城 */
  const g=mini.firstChild.getContext('2d'),K=6.9,at=(x,z)=>[90+x*K,90+z*K];let shown='';
  function map(p,ry,level,table){g.fillStyle='#e9f3dc';g.fillRect(0,0,180,180);const ringed=(r,f,s,w=2)=>{g.beginPath();g.arc(90,90,r*K,0,7);if(f){g.fillStyle=f;g.fill();}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke();}};
    ringed(12,'#fff6ea','#e8a9bd',5);if(level){ringed(10.45,'#dfe9ee','#f0c878',3);}ringed(6.2,level?'#f6d9e4':'#ffc6d8','#f0c878',3);if(table&&!level)ringed(2.7,'#fffdf8','#e9c98c',2);
    for(const q of places){if(q.level!==undefined&&q.level!==level)continue;const [x,y]=at(q.x,q.z);g.beginPath();if(q.star){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?5.500:12;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();}else for(let i=0;i<6;i++){const a=i/6*Math.PI*2;g.moveTo(x+Math.cos(a)*7+5.500,y+Math.sin(a)*7);g.arc(x+Math.cos(a)*7,y+Math.sin(a)*7,5.500,0,7);}g.fillStyle=q.color;g.fill();if(!q.star){g.beginPath();g.arc(x,y,4.500,0,7);g.fillStyle='#ffd35c';g.fill();}}
    const [x,y]=at(p.x,p.z);g.save();g.translate(x,y);g.rotate(Math.PI-ry);g.beginPath();g.moveTo(0,-15);g.lineTo(10,8);g.lineTo(0,3);g.lineTo(-10,8);g.closePath();g.fillStyle='#795589';g.strokeStyle='#fff7e6';g.lineWidth=3.500;g.lineJoin='round';g.stroke();g.fill();g.restore();}
  Object.assign(S,{ui,acts,rest,show(on){ui.hidden=!on;root.classList.toggle('vwalk',on);if(!on){if(S.card)S.close();S.setMode(null);}rest();},
    frame(dt,p,ry,level,table){const n=`お花の お城 ${level+1}階`;if(n!==shown){shown=n;place.textContent=n;}if(S.dash){idle=Math.hypot(S.x,S.y)>.05||S.keys?0:idle+dt;if(idle>1.8)dashOff();}if(!mini.hidden&&!S.mode)map(p,ry,level,table);}});
  return S;
}
