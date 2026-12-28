// お城の中を あるく。画面と さわりごこちは 村と おなじ（village-hud.js）。花の のりもので 2階・3階へ。
import {T,clamp,lerp,smooth,damp,rnd} from './kit.js';
import {sfx} from './audio.js';
import {el} from './ui.js';
import {buildVillageHud} from './village-hud.js';
import {at} from './slide.js';
import {bigFlower,wake,TOP} from './hall.js';
const L=TOP/3,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const PA=1.15,PR=9.32; // のりものの 向きと、まんなかからの 遠さ
export function buildStroll({stage,scene,me,hime,sparks,petals,pool,actions}){
  /* 花の のりもの */
  const pad=bigFlower(0xc9b0ff,1.02,{layers:[[9,1,1.4],[8,.8,1.26]]});pad.userData.open(1);pad.visible=false;scene.add(pad);
  const stem=new T.Mesh(new T.CylinderGeometry(.09,.15,1,10),wake(new T.MeshStandardMaterial({color:0xa3cf95,roughness:.65}),'',{glow:.05}));stem.visible=false;scene.add(stem);const PX=Math.sin(PA)*PR,PZ=-Math.cos(PA)*PR;
  /* ボタン */
  const top=at(0).p,hud=buildVillageHud({stage,onJump:()=>jump(),places:[{x:PX,z:PZ,color:'#b295f0'},{x:top.x,z:top.z,color:'#f5a623',star:true,level:2}]}),acts=hud.acts;
  let on=false,level=0,ride=null,yaw=0,pitch=.34,look=null,vy=0,air=0,spd=0,padY=.3,shown='',wet=0,snap=true,selfA=0,selfP=.12;
  // じどりで おひめさまが 立つ がわ。2・3階では 手すりの むこう（まんなかの 方）
  const side=p=>level&&p.x*Math.cos(selfA)-p.z*Math.sin(selfA)>0?-1:1;
  const keys=new Set(),v=V(),w=V(),hv=V(),dir=V();
  const rest=hud.rest;
  // じどり: ピヨの まえに カメラを おく。2・3階では ろうかに そって（手すりに かくれない）
  hud.onmode=m=>{me.root.visible=m!=='eyes';snap=true;if(!m)return;const p=me.root.position;if(m==='selfie'){selfA=me.root.rotation.y;if(level){const A=Math.atan2(p.x,-p.z),k=Math.sin(selfA)*Math.cos(A)+Math.cos(selfA)*Math.sin(A)>0?1:-1;selfA=Math.atan2(k*Math.cos(A),k*Math.sin(A));}selfP=.34;}else{yaw=me.root.rotation.y;pitch=.05;}me.rest();me.body.position.set(0,0,0);};
  stage.canvas.addEventListener('pointerdown',e=>{if(on)look={id:e.pointerId,x:e.clientX,y:e.clientY};});addEventListener('pointermove',e=>{if(!look||e.pointerId!==look.id)return;const dx=e.clientX-look.x,dy=e.clientY-look.y;if(hud.mode==='selfie'){selfA-=dx*.0068;selfP=clamp(selfP+dy*.003,-.12,.6);}else{yaw-=dx*.0068;pitch=clamp(pitch+dy*.0048,hud.mode?-1.1:-.35,hud.mode?1.1:.95);}look.x=e.clientX;look.y=e.clientY;});for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(look?.id===e.pointerId)look=null;});
  const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ShiftLeft:'f',ShiftRight:'f'};addEventListener('keydown',e=>{if(!on)return;if(KEY[e.code])keys.add(KEY[e.code]);if(e.code==='Space'){e.preventDefault();jump();}});addEventListener('keyup',e=>keys.delete(KEY[e.code]));addEventListener('blur',()=>{keys.clear();rest();});
  function jump(){if(!on||ride||air||hud.mode)return;air=1;vy=7.4;sfx('boing');}
  // 床の 高さ。池の ふちは ぴょんと のりこえる
  const ground=r=>level?L*level:r<5.45?.42:r<6.5?.98:0;
  function setActs(list){const k=list.map(a=>a[0]).join();if(k===shown)return;shown=k;acts.textContent='';for(const [t,f] of list){const b=el('button','',t);b.onclick=()=>{if(!on||ride||hud.mode)return;sfx('tap');f();};acts.append(b);}}
  function go(to){ride={t:0,from:level,to,p:me.root.position.clone()};rest();sfx('whoosh');sfx('ring');}
  const S={get on(){return on;},get info(){return {level,ride:!!ride,r:Math.hypot(me.root.position.x,me.root.position.z),y:me.root.position.y,x:me.root.position.x,z:me.root.position.z,yaw};},hud,set stick(a){[hud.x,hud.y]=a;},go,jump,
    place(x,z,lv,ry){level=lv;me.root.position.set(x,L*lv,z);yaw=ry;me.root.rotation.set(0,ry,0);padY=lv?L*lv-.25:.12;snap=true;},
    start(keep){on=true;hud.show(true);pitch=.34;pad.visible=stem.visible=true;ride=null;air=0;vy=0;shown='-';snap=true;if(!keep)S.place(4.6,7.3,0,2.4);me.rest();me.body.position.set(0,0,0);me.body.rotation.x=0;hime.rest();hime.body.position.set(0,0,0);hime.root.position.copy(me.root.position).add(v.set(-1.4,1,.6));},
    stop(){on=false;hud.show(false);me.root.visible=true;pad.visible=stem.visible=false;look=null;keys.clear();rest();},
    frame(dt,t,table){
      const p=me.root.position;let x=hud.x+(keys.has('r')?1:0)-(keys.has('l')?1:0),y=hud.y+(keys.has('u')?1:0)-(keys.has('d')?1:0);if(hud.mode==='selfie'||hud.card)x=y=0;const m=Math.min(1,Math.hypot(x,y)),run=hud.dash||keys.has('f');hud.keys=keys.size>0;
      if(ride){ride.t+=dt;const {from,to}=ride,t0=.55,T1=t0+2.5,a=smooth(0,t0,ride.t),q=smooth(t0,T1,ride.t),o=smooth(T1,T1+.6,ride.t);{const A1=to?PA:PA-.26;yaw+=turn(Math.atan2(Math.cos(A1),Math.sin(A1))-yaw)*(1-Math.exp(-2.2*dt));}const y0=from?L*from-.25:.12,y1=to?L*to-.25:.12;padY=lerp(y0,y1,q);
        if(ride.t<T1){p.set(lerp(ride.p.x,PX,a),lerp(ride.p.y,padY+.12,a)+Math.sin(a*Math.PI)*1.3,lerp(ride.p.z,PZ,a));me.root.rotation.y+=turn(PA*-1+Math.PI-me.root.rotation.y)*Math.min(1,dt*4);a<1?me.wings(1.1):(me.cheer(dt),me.body.position.y*=.4);if(Math.random()<dt*22)petals.add(v.set(PX+rnd(-.8,.8),padY,PZ+rnd(-.8,.8)),w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)),{s:.13});}
        else{const r1=to?11.05:9.1,A1=to?PA:PA-.26;p.set(lerp(PX,Math.sin(A1)*r1,o),lerp(padY+.12,L*to,o)+Math.sin(o*Math.PI)*1.3,lerp(PZ,-Math.cos(A1)*r1,o));me.wings(1.1);me.body.position.y=0;if(o>=1){level=to;ride=null;me.rest();me.body.position.set(0,0,0);sfx('bloom');sparks.burst(v.copy(p),16,{speed:3,size:.4});}}
      }else{
        // カメラから 見た 向きへ 歩く。よこへ たおすと、カメラも ゆっくり ついてくる
        const h=yaw+Math.atan2(-x,y),fast=(run?7.4:4.7)*(me.dash?1.25:1);spd=damp(spd,m>.05?(run?1:m)*fast:0,8,dt);if(m>.05){me.root.rotation.y+=turn(h-me.root.rotation.y)*(1-Math.exp(-11*dt));if(!look&&!hud.mode)yaw-=x*dt*1.25*(y<-.3?.35:1);}
        const a=me.root.rotation.y;p.x+=Math.sin(a)*spd*dt;p.z+=Math.cos(a)*spd*dt;let r=Math.hypot(p.x,p.z)||.01;
        const lo=level?10.86:table?3.75:1.3,hi=level?11.2:10.35,c=clamp(r,lo,hi);p.x*=c/r;p.z*=c/r;r=c;
        // のりものの 花は よけて とおる（まん中には 乗らない）
        const g=ground(r);if(air){vy-=(me.fly?9:15)*dt;p.y+=vy*dt;if(p.y<=g){p.y=g;air=0;splashIn(p,r,9);}}else p.y=damp(p.y,g,Math.abs(p.y-g)>.03?13:30,dt);
        const inPool=!level&&r<5.45;if(inPool&&spd>1&&!air){wet-=dt*spd;if(wet<0){wet=1.5;pool.uP.value.set(p.x,p.z,0,.16);petals.pop(v.copy(p).setY(1),7,{speed:2.4,up:4.6,size:.15,life:2.6});sfx('bloom',.6);}}
        if(air){me.wings(.8+.4*Math.sin(t*28));me.legs(.5,-.25);me.body.position.y=0;}else if(spd>.5)me.walk(dt,Math.min(1.9,spd/3.3));else{me.body.position.y=0;me.spine();me.idle(dt);if(hud.mode==='selfie'){me.root.rotation.y+=turn(selfA-me.root.rotation.y)*Math.min(1,dt*9);me.wings(.35,1.25+.35*Math.sin(t*8));}}
      }
      const tx=p.x,tz=p.z,A=Math.atan2(tx,-tz);
      if(!ride)padY=damp(padY,level?L*level-.25:.12,2.4,dt);pad.position.set(PX,padY,PZ);pad.rotation.y=t*.3;stem.position.set(PX,padY/2,PZ);stem.scale.y=Math.max(.01,padY);
      /* おひめさまは となりを ふわふわ */
      hv.set(Math.cos(yaw)*1.2+Math.sin(yaw)*1.5,.75+.14*Math.sin(t*2),-Math.sin(yaw)*1.2+Math.cos(yaw)*1.5).add(p);if(level){const s=Math.sin(yaw)*Math.cos(A)+Math.cos(yaw)*Math.sin(A)>0?1:-1,q=A+s*.12;hv.set(Math.sin(q)*9.7,p.y+.7+.14*Math.sin(t*2),-Math.cos(q)*9.7);}else{const r=Math.hypot(hv.x,hv.z),hi=level?11.1:10.2,lo=level?9.7:table?3.9:0;if(r>hi||r<lo){const k=clamp(r,lo,hi)/r;hv.x*=k;hv.z*=k;}}if(hud.mode==='selfie'){const c=Math.cos(selfA),q=Math.sin(selfA);const k=side(p)*(level?1.2:1.02),b=level?0:.3;hv.set(p.x+c*k-q*b,p.y+(level?.3:.12)+.06*Math.sin(t*2),p.z-q*k-c*b);}hime.root.position.lerp(hv,1-Math.exp(-3.4*dt));hime.idle(dt);hime.body.position.y=0;hime.wings(.45+.3*Math.sin(t*9),undefined,-.2);hime.root.rotation.set(0,hime.root.rotation.y+turn((hud.mode==='selfie'?selfA:spd>.5||ride?me.root.rotation.y:Math.atan2(tx-hime.root.position.x,tz-hime.root.position.z))-hime.root.rotation.y)*Math.min(1,dt*5),0);if(Math.random()<dt*9)sparks.add(v.copy(hime.root.position).add(w.set(rnd(-.4,.4),rnd(0,.8),rnd(-.4,.4))),w.set(0,-.4,0),{size:.24,life:1,g:-.3});
      /* できること */
      const near=Math.hypot(tx-PX,tz-PZ)<(level?2.3:2.4);hud.frame(dt,p,me.root.rotation.y,ride?ride.to:level,table);setActs(ride||hud.mode?[]:[...(near?[...(level<2?[[`${level+2}階へ のぼる`,()=>go(level+1)]]:[]),...(level?[[`${level}階へ おりる`,()=>go(level-1)]]:[])]:[]),...(level===2&&!near?[['すべり台で おりる',actions.slide]]:[]),...(!level&&table&&Math.hypot(tx,tz)<5.4?[['テーブルに つく',actions.table]]:[])]);
      return {level,A};
    },
    // うしろから ついていく カメラ。すべり台と 壁の あいだを 出ない
    camera(wp,wt,P){const p=me.root.position;
      if(hud.mode==='eyes'){wp.set(p.x,p.y+1.02,p.z);const c=Math.cos(pitch);wt.copy(wp).add(dir.set(Math.sin(yaw)*c,-Math.sin(pitch),Math.cos(yaw)*c).multiplyScalar(4));return true;}
      if(hud.mode==='selfie'){const D=P?3.5:3,k=side(p)*(level?.55:.48),x=Math.cos(selfA)*k,z=-Math.sin(selfA)*k;wp.set(p.x+x+Math.sin(selfA)*D,p.y+.95+selfP*2.2,p.z+z+Math.cos(selfA)*D);const r=Math.hypot(wp.x,wp.z);if(r>11){wp.x*=11/r;wp.z*=11/r;}wt.set(p.x+x,p.y+(P?.82:.72),p.z+z);const s=snap;snap=false;return s;}
      const D=P?6.6:5.8,c=Math.cos(pitch);wp.set(p.x-Math.sin(yaw)*c*D,p.y+1.15+Math.sin(pitch)*D,p.z-Math.cos(yaw)*c*D);const r=Math.hypot(wp.x,wp.z),hi=level||ride?10.8:10.5,lo=level||ride?8.95:0;let k=1;if(r>hi)k=hi/r;else if(r<lo&&r>.01)k=lo/r;wp.x*=k;wp.z*=k;const d=Math.hypot(wp.x-p.x,wp.z-p.z);wp.y+=Math.max(0,c*D-d)*.85;wt.copy(p);wt.y+=P?1.25:1.15;const s=snap;snap=false;return s;}
  };
  function splashIn(p,r,n){if(!level&&r<5.45){pool.uP.value.set(p.x,p.z,0,.45);petals.pop(v.copy(p).setY(1),n*4,{speed:4,up:9,size:.2,life:3});sfx('sploosh',.8);}else sfx('stick',.5);}
  return S;
}
