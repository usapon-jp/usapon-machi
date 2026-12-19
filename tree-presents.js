import * as T from 'three';
import {tree,easels} from './layout.js';
import {easel} from './christmas-pictures.js?v=christmas-present-2';

// Release this module with the two protected gift pages. The village's existing
// ending/book flags unlock the signs; these notices never unlock a game or prize.
const KEY='usapon-xmas2026-tree-invite';
const OPEN_AT=Date.parse('2026-12-25T00:00:00+09:00');
const previewXmas=new URLSearchParams(location.search).get('xmas')==='1';
const openDay=()=>previewXmas||Date.now()>=OPEN_AT;
const choices=[
  {name:'ほうきであそぶ',path:'./xmas-test/gift-broom.html',lines:['ほうきで','あそぶ'],color:'#8c3542'},
  {name:'星のオルゴール',path:'./christmas-present/star.html',lines:['星の','オルゴール'],color:'#304860'}
];
// What the two Santas say when Piyo talks to them, and their button labels.
const TALK={
  start:'いちごサンタとはなす',speaker:'いちごサンタたち',next:'つぎへ',last:'わかった！',
  call:'こっちだよ',near:'プレゼントが あるよ！',
  lines:[
    'お手紙と 絵本、さいごまで\nとどけてくれて ありがとう！',
    'おれいに、サンタから\nプレゼントが あるよ',
    '「ほうきで あそぶ」は、\nピヨちゃんと 雪の村の 夜空へ',
    '「星のオルゴール」は、\n星を つないで 飛び出す絵本を ひらくよ',
    'となりの かんばんから、\nいつでも あそんでね'
  ],
  openLines:[
    'メリークリスマス！\nサンタから プレゼントが あるよ',
    '「ほうきで あそぶ」は、\nピヨちゃんと 雪の村の 夜空へ',
    '「星のオルゴール」は、\n星を つないで 飛び出す絵本を ひらくよ',
    'となりの かんばんから、\nいつでも あそんでね',
    'お手紙を ぜんぶ とどけたら、\nほかにも プレゼントが あるよ！'
  ]
};
const $=id=>document.getElementById(id);
const seenEnding=()=>window.VillageSeasons.owns('ending-seen');
function readNotice(){
  try{
    const raw=localStorage.getItem(KEY);
    if(raw===null)return {};
    const v=JSON.parse(raw);
    if(v&&typeof v==='object'&&!Array.isArray(v))return v;
  }catch{}
  return null; // Unknown or unavailable storage: never replace it.
}

function invite(hud){
  const modal=document.createElement('dialog');
  modal.id='mTreePresent';modal.className='modal';
  modal.setAttribute('aria-labelledby','tree-invite-text');
  modal.innerHTML='<div class="sheet item-card">'+
    '<button type="button" tabindex="0" class="card-x" aria-label="とじる">×</button>'+
    '<img alt="" draggable="false" src="./assets/ending/strawberry-santa.png">'+
    '<p id="tree-invite-text">サンタさんから<br>プレゼントがあるよ、<br>ツリーの前に来てね</p>'+
    '<button type="button" tabindex="0" class="btn" autofocus>わかった！</button></div>';
  $('game').append(modal);
  const back=document.activeElement,ok=modal.querySelector('.btn');
  function close(){
    hud.closeModal(modal.id);modal.close?.();modal.remove();
    if(back?.isConnected)back.focus?.({preventScroll:true});
  }
  modal.onclick=e=>{if(e.target===modal||e.target.closest('button'))close();};
  modal.oncancel=e=>{e.preventDefault();close();};
  modal.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key==='Tab'){
      e.preventDefault();
      (document.activeElement===ok?modal.querySelector('.card-x'):ok).focus();
    }
  };
  hud.openModal(modal.id);modal.showModal?.();ok.focus({preventScroll:true});
}

// Fit the two names and a chalk drawing onto the same wooden easels as the
// Santas' house pictures. No new textures to download.
function drawing({lines,color},i){
  const c=document.createElement('canvas');c.width=360;c.height=510;
  const g=c.getContext('2d');
  g.fillStyle=color;g.fillRect(0,0,360,510);
  g.lineWidth=5;g.strokeStyle='#efca8a';g.strokeRect(9,9,342,492);
  g.lineWidth=3;g.setLineDash([5,9]);g.strokeRect(22,22,316,466);g.setLineDash([]);
  g.fillStyle='#ffdc84';
  for(const x of [60,300]){
    g.beginPath();g.moveTo(x,95);g.lineTo(x+5,111);g.lineTo(x+18,118);g.lineTo(x+5,123);
    g.lineTo(x,140);g.lineTo(x-5,123);g.lineTo(x-18,118);g.lineTo(x-5,111);g.fill();
  }
  if(i===0){
    g.strokeStyle='#ffe4af';g.lineWidth=15;g.lineCap='round';g.beginPath();g.moveTo(156,151);g.lineTo(246,64);g.stroke();
    g.beginPath();g.moveTo(165,115);g.quadraticCurveTo(125,115,95,175);g.lineTo(155,211);
    g.quadraticCurveTo(194,178,189,139);g.fillStyle='#fff6e6';g.fill();
    g.strokeStyle='#ef7984';g.beginPath();g.moveTo(147,123);g.lineTo(181,157);g.stroke();
  }else{
    g.beginPath();
    for(let n=0;n<10;n++){const a=n*Math.PI/5,r=n%2?39:83;g.lineTo(180+Math.sin(a)*r,132-Math.cos(a)*r);}
    g.fill();
  }
  g.font='900 80px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff7dd';
  lines.forEach((line,n)=>g.fillText(line,180,294+n*104,304));
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

export function createTreePresents({scene,camera,player,walkHeight,hud,season,santa,free,quiet}){
  const box=new T.Group(),hosts=new T.Group();
  box.name='tree-presents';hosts.name='tree-hosts';box.add(hosts);scene.add(box);
  const x=tree.x+.70,z=tree.z+3.43,base=walkHeight(x,z);
  const caption=document.createElement('div'),links=document.createElement('div');
  caption.id='tree-call';caption.hidden=true;caption.setAttribute('role','status');$('game').append(caption);
  links.id='tree-games';links.hidden=true;$('season-actions').prepend(links);
  // Talking to the two Santas: the same button and speech box as the other Santas in the village.
  const talk=document.createElement('button');talk.type='button';talk.id='tree-talk';talk.hidden=true;talk.textContent=TALK.start;
  links.after(talk);
  const sheet=document.createElement('div');sheet.className='modal';sheet.id='mTreeTalk';
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','tree-speaker');
  sheet.innerHTML='<div id="tree-speech"><p id="tree-speaker"></p><p id="tree-line" aria-live="polite"></p>'+
    '<div class="tree-choices"><button class="btn" id="tree-next" type="button"></button></div></div>';
  $('game').append(sheet);
  const sayLine=sheet.querySelector('#tree-line'),next=sheet.querySelector('#tree-next');
  sheet.querySelector('#tree-speaker').textContent=TALK.speaker;
  let activeLines=TALK.lines;
  function show(){
    sayLine.textContent=activeLines[talking];
    next.textContent=talking===activeLines.length-1?TALK.last:TALK.next;
  }
  function stopTalk(){talking=-1;hud.closeModal(sheet.id);}
  talk.onclick=()=>{
    if(talking>=0||!interactive()||santa.busy()||!eligible())return;
    activeLines=cleared()?TALK.lines:TALK.openLines;
    remember('welcome');settled=true;talking=0;window.WinterAudio?.sfx?.('talk');
    hud.openModal(sheet.id);show();next.focus({preventScroll:true});
  };
  next.onclick=()=>{if(++talking>=activeLines.length)stopTalk();else show();};
  const cleared=()=>season.canReplayEnding();
  const eligible=()=>cleared()||(openDay()&&season.canMeet());
  const atStart=seenEnding();
  const atStartMid=!atStart&&!cleared()&&season.canMeet();
  let flags=readNotice()??{},popup=(atStart||atStartMid)&&flags.popup!==true,settled=flags.welcome===true;
  const inviteReady=()=>atStart||(atStartMid&&openDay());
  let enabled=eligible(),pause=0,call=0,check=0,loading=false,talking=-1;
  const boards=[],actors=[],screen=new T.Vector3(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  function remember(field){
    if(flags[field]===true)return false;
    const stored=readNotice();
    const fresh=stored?.[field]!==true;
    flags={...flags,...stored,[field]:true};
    if(fresh&&stored)try{localStorage.setItem(KEY,JSON.stringify(flags));}catch{}
    return fresh;
  }
  // A new ending already has its own thank-you page. Don't turn it into an
  // invitation to returning players just because that page links out or reloads.
  function sync(){
    enabled=eligible();
    if(!atStart&&flags.popup!==true&&seenEnding()){remember('popup');popup=false;}
  }
  addEventListener('pagehide',sync);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sync();});
  addEventListener('storage',e=>{
    if(e.key===KEY){
      flags=readNotice()??flags;
      if(flags.popup===true)popup=false;
      if(flags.welcome===true)settled=true;
    }
    sync();
  });
  function makeBoards(){
    choices.forEach((item,i)=>{
      const {group}=easel(drawing(item,i)),side=i?1:-1;
      const px=x+side*1.96,pz=z-.67;
      group.name=item.name;group.position.set(px,walkHeight(px,pz),pz);
      group.rotation.y=i ? .06 : .49;group.scale.setScalar(1.1);box.add(group);
      const obstacle={x:px,z:pz,yaw:group.rotation.y,w:1.09,d:.63,shown:false};
      easels.push(obstacle);
      const a=document.createElement('a');a.href=previewXmas?item.path+'?xmas=1':item.path;a.textContent=item.name;
      a.onclick=e=>{
        if(!interactive()||santa.busy()||!eligible()){e.preventDefault();return;}
        // A visitor going straight to a sign has also found the gift.
        remember('welcome');remember('popup');settled=true;popup=false;
      };
      links.append(a);boards.push({group,obstacle,a});
    });
  }
  async function makeActors(){
    loading=true;
    const src=await season.celebration.santaSource();
    const fallback=src?null:new T.SpriteMaterial({map:new T.TextureLoader().load('./assets/ending/strawberry-santa.png'),transparent:true});
    for(let i=0;i<2;i++){
      const body=src?src.model.clone():new T.Sprite(fallback);
      if(!src){body.material.map.colorSpace=T.SRGBColorSpace;body.position.y=.5;body.scale.set(.81,1,1);}
      const model=new T.Group();model.add(body);model.name='tree-santa-'+i;
      const mixer=src?.clip?new T.AnimationMixer(body):null;
      mixer?.clipAction(src.clip).play();
      actors.push({model,mixer,period:src?.clip?.duration||1});hosts.add(model);
    }
  }
  const gap=()=>Math.hypot(player.position.x-x,player.position.z-z);
  const interactive=()=>!document.hidden&&free()&&!hud.anyModal()&&!season.flying()&&
    !season.teaching()&&!season.sceneActive()&&!santa.active()&&gap()<8&&player.position.z>tree.z;
  // Distinguish tapping the board from dragging/pinching the game camera.
  const ray=new T.Raycaster(),view=$('view');
  function hit(e){
    if(!enabled||!interactive()||santa.busy())return null;
    const r=view.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    return boards.find(b=>b.group.visible&&ray.intersectObject(b.group).length);
  }
  let press=null;
  view.addEventListener('pointerdown',e=>{
    const board=e.isPrimary&&e.button===0&&hit(e);
    press=board?{id:e.pointerId,board,x:e.clientX,y:e.clientY}:null;
  });
  view.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)press=null;});
  view.addEventListener('pointercancel',()=>{press=null;});
  view.addEventListener('pointerup',e=>{
    const tap=press;press=null;
    if(tap&&tap.id===e.pointerId&&tap.board===hit(e))tap.board.a.click();
  });
  function speak(line){
    if(caption.textContent!==line)caption.textContent=line;
    caption.hidden=false;
    const edge=Math.min(innerWidth/2,caption.offsetWidth/2+8);
    const cx=T.MathUtils.clamp((1+screen.x)*innerWidth*.5,edge,innerWidth-edge);
    const cy=Math.max(caption.offsetHeight+11,(1-screen.y)*innerHeight*.5);
    caption.style.transform='translate('+Math.round(cx)+'px,'+Math.round(cy)+'px) translate(-50%,-100%)';
  }
  return {linksVisible:()=>!links.hidden,update(dt,t){
    if((check-=dt)<=0){sync();check=.3;}
    const distance=gap(),available=free()&&!hud.anyModal()&&!santa.busy()&&!season.teaching()&&!season.sceneActive()&&!season.flying();
    if(popup&&enabled&&inviteReady()){
      // Let the native daily login card and mission rewards take priority.
      pause=available&&quiet()?pause+dt:0;
      if(pause>=1.45){
        popup=false;
        if(remember('popup'))invite(hud);
      }
    }
    box.visible=!season.sceneActive()&&!santa.active();
    if(enabled&&!boards.length)makeBoards();
    for(const {group,obstacle} of boards){
      group.visible=enabled;obstacle.shown=enabled&&box.visible;
    }
    links.hidden=!(enabled&&distance<3.9&&interactive()&&!santa.busy());
    talk.hidden=links.hidden;
    if(talking>=0&&(!enabled||season.sceneActive()||santa.active()))stopTalk();
    const letters=!enabled&&distance<16&&season.canMeet()?santa.counts():null;
    const hint=letters&&letters.done<letters.total;
    // The two Santas stay by the tree for good once the gift is open (Fumio, 12/17).
    hosts.visible=distance<16&&(hint||enabled);
    if(hosts.visible&&!loading)void makeActors();
    if(!hosts.visible||!actors.length||!box.visible){caption.hidden=true;return;}
    const speakable=interactive()&&!popup&&quiet(false)&&!santa.talkVisible()&&(hint||!santa.busy());
    camera.updateMatrixWorld();
    screen.set(x+(hint ? .74 : 0),base+1.82,z).project(camera);
    const seen=speakable&&screen.z>-1&&screen.z<1&&Math.abs(screen.x)<.96&&Math.abs(screen.y)<.92;
    let words='';
    if(seen&&hint&&distance<3.3)words='お手紙を ぜんぶ とどけると、\nプレゼントが あるよ';
    if(seen&&enabled){
      call+=dt;
      words=distance<3.9?TALK.near:TALK.call;
    }else call=0;
    if(words)speak(words);else caption.hidden=true;
    for(const [i,{model,mixer,period}] of actors.entries()){
      model.visible=enabled||i===0;
      if(!model.visible)continue;
      const px=x+(hint||i ? .74 : -.74);
      const jump=enabled&&!reduce.matches?(t*1.43+i*.36)%1:0;
      model.position.set(px,walkHeight(px,z)+Math.sin(Math.PI*jump)*.16,z);
      model.rotation.y=Math.atan2(player.position.x-px,player.position.z-z);
      mixer?.setTime(jump*period);
    }
  }};
}
