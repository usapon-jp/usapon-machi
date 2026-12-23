// バレンタインの村: 3羽のピヨちゃん（ケーキ転がり・水鉄砲・ダンス）と、お城の扉。お正月の村（shogatsu/village.js）と同じ受け口で動く。
import * as T from 'three';
import {tree,streetLamps,court,castle,hillGate,bridge,bridgeHeight,houses,groundHeight,easels} from '../layout.js';
import {makePiyo,prop,heartGeo,swirlGeo,berryGeo,berryMat,mat,chocoMat,bow,save,COL,createConfetti,createSparks,glowTex} from './kit.js';
import {plate} from './art.js';
import {trade} from './invite.js';
import {mountChocos} from './choco-bag.js';
const HOSTS=[
  {id:'cake',name:'リボンの ココ',wear:'ribbon',x:5.9,z:-68.6,action:'ココと しょうぶする',hint:'広場の 巨大ケーキに\nリボンの ココが いるよ',line:'この 大きなケーキの てっぺんから ころがって しょうぶ！ かったら チョコを あげる♪',again:'また ころがる？ なんどでも あそぼう！'},
  {id:'shoot',name:'シルクハットの ショコラ',wear:'silk',x:12.9,z:-79.9,action:'ショコラと しょうぶする',hint:'商店街の 入口に\nシルクハットの ショコラが いるよ',line:'ごきげんよう。チョコ水鉄砲で うでくらべは いかが？ かったら チョコを さしあげよう。',again:'うでが なるね。もう一戦 どうだい？'},
  {id:'dance',name:'うたひめ マカロン',wear:'lilac',x:14.7,z:-119.9,action:'マカロンと おどる',hint:'お城の前の 広場で\nマカロンが うたってるよ',line:'ダンスバトル、しよっ！ リズムに のれたら チョコを あげるっ♪',again:'アンコール？ いいよ、もういっかい！'}];
const DOOR={x:castle.x,z:-123.35};
export function createValentine({scene,camera,player,walkHeight,hud,outfit,hintTrail,showHintBanner,clearHint,free,otherAction}){
  if((save.get().outfits??[]).length)outfit?.show(true); // お城でもらった お洋服
  const root=new T.Group();root.name='Valentine village';scene.add(root);const N=window.VillageNewYear,sfx=k=>window.WinterAudio?.sfx?.(k);
  const conf=createConfetti(scene,160),sparks=createSparks(scene,{max:160});
  /* かざり */
  {const o=new T.Object3D(),put=(geo,m,list)=>{const i=new T.InstancedMesh(geo,m,list.length);list.forEach((l,k)=>{o.position.set(l[0],l[1],l[2]);o.rotation.set(l[4]??0,l[3]??0,l[6]??0);o.scale.setScalar(l[5]??1);o.updateMatrix();i.setMatrixAt(k,o.matrix);if(l[7])i.setColorAt(k,new T.Color(l[7]));});root.add(i);return i;};
    // 街灯の リボンとハート
    const hearts=[],cols=[COL.pink,COL.berry,0xffe1e6,COL.gold];for(const [x,z] of streetLamps){const y=walkHeight(x,z);hearts.push([x,y+1.72,z+.12,0,0,.34,0,COL.berry]);const b=bow(COL.rose,.42);b.position.set(x,y+1.95,z+.1);root.add(b);}
    // 家と家をむすぶ ハートのガーランド
    const string=(a,b,n,sag=.7)=>{const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push(new T.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*sag,a[2]+(b[2]-a[2])*t));}root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*2,.022,5),mat(0x7b3a22,.6)));const yaw=Math.atan2(b[2]-a[2],-(b[0]-a[0]));for(let i=1;i<n;i++)hearts.push([pts[i].x,pts[i].y-.2,pts[i].z,-yaw,0,.27,(i%2-.5)*.24,cols[i%4]]);};
    const g=(x,z,h)=>[x,groundHeight(x,z)+h,z];
    string(g(9.6,-66.6,5),g(-3.9,-68.2,5),16,.6);string(g(11.2,-74.6,3.8),g(6.2,-78.6,3.7),8,.5);string(g(17.2,-85.4,3.5),g(22.2,-89.3,3.6),8,.5);string(g(15.0,-117.4,5),g(21.0,-117.4,5),8,.5);string(g(-2.6,-47.6,4.7),g(6.6,-48.2,4.7),12,.5);
    for(const k of [-1,1])string([bridge.x+k*2.62,bridgeHeight(bridge.b)+1.05,bridge.b],[bridge.x+k*2.62,bridgeHeight(bridge.a)+1.05,bridge.a],14,-.95);
    put(heartGeo(.8,.4,6),mat(0xffffff,.32),hearts);
    const cream=[],R=k=>Math.sin(k*91.7)*.5;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;cream.push([tree.x+Math.cos(a)*2.15,0,tree.z+Math.sin(a)*2.15,i,0,.42]);}const top=walkHeight(tree.x+tree.radius+.4,tree.z)+tree.planterHeight;cream.forEach(c=>c[1]=top-.05);put(swirlGeo(1,1.1,1.8,16,10),mat(0xfff3e4,.6),cream);
    prop('heart-chocolate-cake',4.9).then(c=>{const s=c.userData.size,k=Math.min(1,3.9/Math.max(s.x,s.z));c.scale.set(k,1,k);c.position.set(tree.x,top-.05,tree.z);c.rotation.y=.5;root.add(c);const sw=new T.Mesh(berryGeo(),berryMat());sw.scale.setScalar(1.5);sw.position.set(tree.x,top+5.35,tree.z);root.add(sw);stageCake=sw;});
    {const t=plate('巨大ケーキ\nころがり',{w:2.1,h:1.3,d:.1,ribbon:true});t.position.set(4.55,walkHeight(4.6,-67.6)+.72,-67.7);t.rotation.set(-.14,.25,0);root.add(t);const u=plate('お城の\n舞踏会',{w:1.9,h:1.2,d:.1});u.position.set(16.2,walkHeight(16.2,-123.4)+.68,-123.5);u.rotation.set(-.14,.3,0);root.add(u);}
    prop('dessert-wagon',2).then(w=>{w.position.set(14.4,walkHeight(14.4,-80.6),-80.75);w.rotation.y=-.9;root.add(w);});prop('gift-boxes',1.5).then(w=>{w.position.set(13.0,walkHeight(13,-120.9),-121.2);w.rotation.y=.6;root.add(w);});prop('chocolate-fountain',2.3).then(w=>{w.position.set(22.3,walkHeight(22.3,-120.6),-120.9);root.add(w);});}
  let stageCake=null;
  /* お城の大きな ハートの錠 */
  const lock=new T.Group();{const h=new T.Mesh(heartGeo(1.5,.4,14),mat(COL.berry,.16,{emissive:0x6a0818}));const k=new T.Mesh(new T.CylinderGeometry(.13,.13,.12,16),mat(COL.gold,.2,{metalness:.8}));k.rotation.x=Math.PI/2;k.position.set(0,.1,.34);const k2=new T.Mesh(new T.BoxGeometry(.12,.36,.12),k.material);k2.position.set(0,-.12,.34);const b=bow(COL.gold,1.5);b.position.set(0,.92,.1);lock.add(h,k,k2,b);lock.scale.setScalar(.72);lock.position.set(DOOR.x,walkHeight(DOOR.x,DOOR.z)+2.5,-124.95);root.add(lock);}
  // みんな
  const shade=glowTex();const actors=[];
  for(const h of [...HOSTS,{id:'guard',name:'扉の番の ピヨ',wear:'crown',x:19.75,z:-123.3}])makePiyo({height:1.3,wear:h.wear,lite:true}).then(P=>{P.root.position.set(h.x,walkHeight(h.x,h.z),h.z);const s=new T.Mesh(new T.PlaneGeometry(1.4,1.4),new T.MeshBasicMaterial({map:shade,color:0x2b1020,transparent:true,opacity:.55,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.y=.04;P.root.add(s);root.add(P.root);actors.push({h,P});
    if(h.line){const m=new T.Mesh(heartGeo(.34,.5,8),mat(COL.berry,.2,{emissive:0x7a0a20}));m.position.y=1.95;P.root.add(m);h.mark=m;}});
  /* ボタンと ふきだし */
  const button=document.createElement('button');button.type='button';button.id='newyear-action';button.hidden=true;document.querySelector('#season-actions').append(button);
  const css=document.createElement('style');css.textContent=`#mValentine{align-items:end;background:#2b142055;padding:0 16px calc(24px + env(safe-area-inset-bottom))}#mValentine .vt{width:min(430px,100%);background:#fff4e2;color:#4a2114;border-radius:24px;padding:18px 20px;box-shadow:0 5px 0 #c98f7a;box-sizing:border-box;word-break:keep-all}#mValentine b{color:#d23f62;font-size:14px}#mValentine p{margin:6px 0 14px;font-size:16px;line-height:1.7;font-weight:600}#mValentine .r{display:flex;gap:10px}#mValentine button{flex:1;min-height:50px;border:0;border-radius:25px;font:inherit;font-weight:800;background:#d23f62;color:#fff}#mValentine .n{flex:.55;background:#f3d5c5;color:#4a2114}`;document.head.append(css);
  const modal=document.createElement('div');modal.className='modal';modal.id='mValentine';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.innerHTML='<div class="vt"><b></b><p></p><div class="r"><button class="n" type="button"></button><button class="y" type="button"></button></div></div>';document.querySelector('#game').append(modal);
  const [no,yes]=modal.querySelectorAll('button');let onYes=null;no.onclick=()=>{hud.closeModal('mValentine');sfx('talk');};yes.onclick=()=>{hud.closeModal('mValentine');onYes?.();};
  function ask(name,text,y,n,go){modal.querySelector('b').textContent=name;modal.querySelector('p').textContent=text;yes.textContent=y;no.textContent=n;no.hidden=!n;onYes=go;button.hidden=true;hud.resetStick();hud.openModal('mValentine');sfx('talk');}
  mountChocos({href:id=>`./valentine/?play=${id}&back=village`,onLocked:t=>hud.toast(t)});
  let near=null,busy=false,opened=false;const got=id=>!!save.get().choco?.[id],count=()=>HOSTS.filter(h=>got(h.id)).length;
  const spots=[...HOSTS,{id:'door',x:DOOR.x,z:DOOR.z+.6,r:2.4}];
  const label=s=>s.id==='door'?(save.get().invite?'お城に はいる':count()>=3?'招待状と こうかんする':'お城の扉を みる'):s.action;
  function act(){
    if(!near||busy||!free())return;const s=near;
    if(s.id!=='door'){ask(s.name,got(s.id)?s.again:s.line,'しょうぶ する！','あとでね',()=>{location.href=`./valentine/?play=${s.id}&back=village`;});return;}
    if(save.get().invite){enter();return;}
    const n=count();if(n<3){ask('扉の番の ピヨ',`今夜は チョコレートの舞踏会。チョコ3つと 招待状を こうかんだよ。いま ${n}つ、あと ${3-n}つ！`,'さがしに いく','',()=>hint());return;}
    ask('扉の番の ピヨ','チョコ3つと 舞踏会の招待状を こうかんだよ！','こうかん する','まだ',async()=>{busy=true;await trade(document.body,k=>sfx({win:'fanfare',gem:'sparkle',door:'fanfare',whoosh:'sparkle'}[k]??'talk'));save.set({invite:true});enter();});
  }
  let shut=null;function enter(){busy=true;opened=true;shut={t:0,from:camera.position.clone(),look:camera.position.clone().add(new T.Vector3(0,0,-5).applyQuaternion(camera.quaternion))};button.hidden=true;hud.resetStick();sfx('fanfare');conf.pop(lock.position.clone(),110,{speed:6,up:6,size:.13});}
  button.addEventListener('click',act);addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!otherAction())act();});
  const next=()=>HOSTS.find(h=>!got(h.id));
  function hint(){const h=next(),to=h??{x:DOOR.x,z:DOOR.z+1};showHintBanner(h?h.hint:save.get().invite?'お城の扉が あいてるよ\n舞踏会へ どうぞ！':'チョコが 3つ そろった！\nお城の扉へ いこう',to,10000);hintTrail.show(player.position,to,{duration:12,beacon:true});}
  let greeted=N.read('greeted',-1)===count(),quiet=0;
  addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  return {hint,counts:()=>({done:count(),total:3}),note:()=>{const h=next();return h?h.hint.replace('\n',' '):save.get().invite?'お城の舞踏会へ いけるよ':'チョコが そろった！ お城の扉で 招待状と こうかんしよう';},
    busy:()=>busy,actionVisible:()=>!button.hidden,village:{update(){}},race:{active:()=>false,landed:()=>true,frame(){},capture(){}},test:{actors,enter,act,spots,save},
    frameCamera(dt){if(!shut)return false;shut.t+=dt;const k=Math.min(1,shut.t/2.4),e=k*k*(3-2*k),y=lock.position.y;camera.position.lerpVectors(shut.from,new T.Vector3(DOOR.x,y-.1,-121.4-e*1.6),e);camera.lookAt(new T.Vector3().lerpVectors(shut.look,new T.Vector3(DOOR.x,y,-126),Math.min(1,e*1.4)));if(shut.t>2.5&&!shut.go){shut.go=true;location.href='./valentine/?play=castle&back=village';}return true;},
    update(dt,t){
      for(const {h,P} of actors){const d=Math.hypot(player.position.x-h.x,player.position.z-h.z);if(d>45){P.root.visible=false;continue;}P.root.visible=true;const y=Math.atan2(player.position.x-h.x,player.position.z-h.z),to=d<9?y:h.id==='guard'?-.3:0;P.root.rotation.y+=Math.atan2(Math.sin(to-P.root.rotation.y),Math.cos(to-P.root.rotation.y))*Math.min(1,dt*5);
        if(h.id==='dance'&&d>2.6){const b=t*4.2;P.rest();P.body.position.y=Math.abs(Math.sin(b))*.16;P.wings(.5+.45*Math.sin(b),.5-.45*Math.sin(b));P.body.rotation.z=Math.sin(b)*.12;P.legs(Math.sin(b)*.4);}else if(d<4&&d>2.2)P.cheer(dt);else{P.rest();P.idle(dt);if(h.line&&d<12)P.wings(.05,.75+.2*Math.sin(t*8));}
        if(h.mark){h.mark.visible=!got(h.id);h.mark.position.y=1.95+Math.sin(t*3)*.07;h.mark.rotation.y=t*2;}}
      if(stageCake)stageCake.rotation.y=t*.4;
      if(opened)lock.scale.setScalar(Math.max(0,lock.scale.x-dt*.7));else{lock.rotation.y=Math.sin(t*1.2)*.14;if(count()>=3&&Math.random()<dt*9)sparks.add(lock.position.clone().add(new T.Vector3((Math.random()-.5)*2,(Math.random()-.5)*2,.5)),new T.Vector3(0,.5,.2),{size:.35});}
      conf.update(dt);sparks.update(dt);
      if(!greeted&&free()){quiet+=dt;if(quiet>1.4){greeted=true;N.write('greeted',count());const n=count();if(!n){showHintBanner('ハッピーバレンタイン！\n3羽の ピヨちゃんと しょうぶして\nチョコを 3つ あつめよう',HOSTS[0],11000);hintTrail.show(player.position,HOSTS[0],{duration:12,beacon:true});}else hint();}}
      if(busy){button.hidden=true;return;}
      near=null;if(free()&&!otherAction()){let g=1e9;for(const s of spots){const d=Math.hypot(player.position.x-s.x,player.position.z-s.z);if(d<(s.r??2.3)&&d<g){g=d;near=s;}}}
      button.hidden=!near;if(near){const l=label(near);if(button.textContent!==l)button.textContent=l;}
    }};
}
