// ② チョコ水鉄砲。指でねらって 撃ちつづける。チョコの粒は 本当に とんで、当たったところから とろっと広がる。
import {dressMe} from './outfits.js';
import {T,createStage,makePiyo,createBlobs,createSplats,createSparks,createConfetti,swirlGeo,berryGeo,berryMat,heartGeo,merge,tint,paint,mat,chocoMat,chocoate,glowTex,load,prop,bow,COL,clamp,lerp,smooth,damp,rnd,pick,seeded,calm,save,query} from './kit.js';
import {sfx,playTune} from './audio.js';
import {topBar,versus,card,countdown,toast,result,hint,floatAt,wait} from './ui.js';
import {lens} from './lens.js';
const HITS=5,TIME=45,GRAV=15,SPEED=34,WALL=-21;

export default async function(){
  const stage=createStage({fov:54,sky:[0x3f3f8f,0xc77fc0,0xffc3b0],far:420}),{scene,camera}=stage;
  scene.fog=new T.Fog(0xe7a4bd,60,210);
  scene.add(new T.HemisphereLight(0xffeef6,0xb06a72,1.25));const key=new T.DirectionalLight(0xffdcb8,2.6);key.position.set(-12,20,16);scene.add(key);const rimL=new T.DirectionalLight(0xff8fc0,1.3);rimL.position.set(14,8,-12);scene.add(rimL);
  /* お城のテラスと 射的の舞台 */
  const time={value:0};
  const tile=new T.MeshStandardMaterial({roughness:.42});tile.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <map_fragment>',`vec2 g=vW.xz/2.2;vec2 f=abs(fract(g)-.5);float c=mod(floor(g.x)+floor(g.y),2.);vec3 k=mix(vec3(.93,.76,.62),vec3(.60,.22,.20),c);k*=1.-.3*smoothstep(.465,.49,max(f.x,f.y));diffuseColor.rgb=k;`);};
  const floor=new T.Mesh(new T.PlaneGeometry(60,40),tile);floor.rotation.x=-Math.PI/2;floor.position.z=-7;scene.add(floor);
  // うしろの かべ（ここに チョコが のこる）: カーテンの劇場
  const curtain=new T.MeshStandardMaterial({color:0xffffff,roughness:.75,side:T.DoubleSide});
  {const g=new T.PlaneGeometry(34,17,170,1),p=g.attributes.position,c=[],k=new T.Color();for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(x*2.1)*.34+Math.sin(x*5.3)*.1);k.set(0xe98aa6).multiplyScalar(.82+.22*Math.sin(x*2.1));c.push(k.r,k.g,k.b);}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();curtain.vertexColors=true;const m=new T.Mesh(g,curtain);m.position.set(0,8.4,WALL);scene.add(m);}
  {const gold=mat(COL.gold,.25,{metalness:.65}),cream=mat(0xfff0dc,.5);
    for(const x of [-13.4,13.4]){const a=new T.Mesh(new T.CylinderGeometry(1.05,1.25,16,24),cream);a.position.set(x,8,WALL+1.5);scene.add(a);for(const y of [.5,15.6]){const b=new T.Mesh(new T.TorusGeometry(1.25,.3,10,28),gold);b.rotation.x=Math.PI/2;b.position.set(x,y,WALL+1.5);scene.add(b);}}
    for(let i=0;i<9;i++){const x=-12+i*3,m=new T.Mesh(new T.SphereGeometry(1.75,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2),mat(i%2?0xd23f62:0xf7a4b8,.6));m.scale.set(1,.9,.35);m.position.set(x,16.4,WALL+1.3);scene.add(m);}
    const top=new T.Mesh(new T.CapsuleGeometry(.55,27,6,16),gold);top.rotation.z=Math.PI/2;top.position.set(0,16.5,WALL+1.2);scene.add(top);
    const h=new T.Mesh(heartGeo(3.4,.4,16),mat(COL.berry,.16));h.position.set(0,18.6,WALL+1.6);scene.add(h);
    // まるい電球
    const bulbs=new T.InstancedMesh(new T.SphereGeometry(.17,10,8),new T.MeshBasicMaterial({color:0xffffff}),34),o=new T.Object3D();for(let i=0;i<34;i++){o.position.set(-13.2+i*.8,16.5+Math.sin(i*.8)*.12,WALL+1.95);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);}scene.add(bulbs);stage.bulbs=bulbs;}
  // おくの町とお城・手前の台
  load('../assets/castle.glb').then(s=>{const c=s.clone(true),b=new T.Box3().setFromObject(c),q=c.scale.x*62/(b.max.y-b.min.y);c.scale.setScalar(q);c.position.set(4,-6,-92);scene.add(c);});
  const desk=new T.Group();scene.add(desk);
  {const counter=new T.Mesh(new T.BoxGeometry(12,1.25,1.1),mat(0x6b3520,.45));counter.position.set(0,.6,3.4);desk.add(counter);const c2=new T.Mesh(new T.CapsuleGeometry(.24,12,6,14),mat(0xfff0dc,.4));c2.rotation.z=Math.PI/2;c2.position.set(0,1.28,3.4);desk.add(c2);
    const hs=heartGeo(.5,.4);for(let i=0;i<9;i++){const m=new T.Mesh(hs,mat(i%2?COL.pink:0xfff0dc,.3));m.position.set(-4.8+i*1.2,.62,2.82);m.rotation.y=Math.PI;desk.add(m);}}
  // りょうわき: 素材のワゴンと プレゼント
  Promise.all([prop('dessert-wagon',4.4),prop('gift-boxes',3.2),prop('heart-chocolate-cake',2.8)]).then(([w,g,c])=>{w.position.set(-9.6,0,-8);w.rotation.y=.7;g.position.set(9.4,0,-9);g.rotation.y=-.6;c.position.set(6.6,0,-14);scene.add(w,g,c);});

  const splats=createSplats(scene,{max:120});
  const floorAt=(x,z)=>z<-20.6?-99:0;
  const blobs=createBlobs(scene,{max:420,floor:floorAt,g:18,onLand:(b)=>{if(b.r>.1&&Math.random()<.45){splats.add(b.p.setY(.02),new T.Vector3(0,1,0),b.r*2.3);if(Math.random()<.2)sfx('drip',rnd(.8,1.2));}}});
  const shots=createBlobs(scene,{max:160,g:GRAV,floor:()=>-99,material:chocoMat({roughness:.12})}),shots2=createBlobs(scene,{max:120,g:GRAV,floor:()=>-99,material:chocoMat({color:0xe06a8b,roughness:.12})});
  const sparks=createSparks(scene),conf=createConfetti(scene);

  /* まと */
  const cook=g=>{g.computeBoundingSphere();return g;};
  const macaron=()=>{const s=new T.SphereGeometry(.62,24,10,0,Math.PI*2,0,Math.PI/2);s.scale(1,.62,1);const a=s.clone();a.translate(0,.16,0);const b=s.clone();b.rotateX(Math.PI);b.translate(0,-.16,0);const c=new T.CylinderGeometry(.55,.55,.34,24);return cook(merge([tint(a,0xffffff),tint(b,0xffffff),tint(c,0xb06038)]));};
  const donut=()=>{const a=new T.TorusGeometry(.46,.24,14,28);return cook(tint(a,0xf0b878));};
  const berry=()=>{const g=berryGeo().clone();g.scale(1.35,1.35,1.35);return cook(g);};
  const KIND={heart:{g:cook(tint(heartGeo(.95,.6,12),0xffffff)),c:[0xff6f94,0xffa3bb,0xe83a5d],hp:1,pt:1,r:.86},berry:{g:berry(),c:[0xffffff],hp:1,pt:1,r:.8},macaron:{g:macaron(),c:[0xffb3c8,0xc6a9ee,0xa8e3cb,0xffe08a],hp:1,pt:1,r:.72},gold:{g:cook(tint(heartGeo(.8,.6,12),0xffffff)),c:[0xffc53d],hp:1,pt:5,r:.85},boss:{g:cook(tint(heartGeo(4.3,.55,26),0xffffff)),c:[0xff5f8a],hp:16,pt:15,r:3.6}};
  const targets=[],wingG=new T.SphereGeometry(.5,14,10);wingG.scale(1,.55,.16);wingG.translate(.5,0,0);const wingM=mat(0xfff8ef,.6);
  function spawn(kind,path,o={}){
    const K=KIND[kind],m=kind==='berry'?paint(.3):paint(kind==='gold'?.2:.42,{color:pick(K.c),metalness:kind==='gold'?.6:0});
    const u=chocoate(m,{hits:HITS,scale:kind==='boss'?.45:1}),mesh=new T.Mesh(K.g,m),g=new T.Group();g.add(mesh);
    const t={kind,K,mesh,g,u,path,t:0,n:0,need:0,cover:0,spin:rnd(-.5,.5),dead:false,sq:0,sv:0,mine:0,owner:null,...o};
    if(kind!=='boss'){t.wings=[-1,1].map(k=>{const w=new T.Mesh(wingG,wingM),h=new T.Group();h.position.set(k*K.r*.62,.12,-.12);if(k<0)h.rotation.y=Math.PI;h.add(w);g.add(h);return h;});}
    t.big=kind==='boss'?1:stage.portrait?1.5:1.35;t.radius=K.r*t.big;t.lr=K.r;scene.add(g);targets.push(t);t.path(0,g.position,t);return t;
  }
  const paths={
    arc:(side,y,z,T0)=>(t,p)=>{const u=t/T0;p.set(side*(9-18*u),y+Math.sin(u*Math.PI)*2.4+Math.sin(t*3)*.25,z);return u<1;},
    rise:(x,z,T0)=>(t,p)=>{const u=t/T0;p.set(x+Math.sin(t*1.7)*1.1,-1+u*13.5,z);return u<1;},
    toss:(x,z,vx)=>(t,p)=>{p.set(x+vx*t,-.6+11.4*t-4.6*t*t,z);return p.y>-1.5;},
    loop:(cx,cy,z,r,T0,d)=>(t,p)=>{const u=t/T0,a=u*Math.PI*2*d+Math.PI/2,k=smooth(0,.14,u)*(1-smooth(.88,1,u));p.set(cx+Math.cos(a)*r+(1-k)*(u<.5?-d:d)*8,cy+Math.sin(a)*r*.8,z);return u<1;},
    sway:()=>(t,p,s)=>{const k=smooth(0,1.5,t);p.set(Math.sin(t*.8)*(stage.portrait?1.6:4),lerp(18,6.6,k)+Math.sin(t*2)*.4,-13);return true;}
  };
  const wide=()=>stage.portrait?.44:1;
  function wave(i){const w=wide(),z=()=>rnd(-9,-14),k=()=>pick(['heart','heart','berry','berry','macaron']);
    const L=[()=>{for(let j=0;j<5;j++)later(j*.42,()=>spawn(k(),paths.arc(1,5.6,-11,5.4)));},
      ()=>{for(let j=0;j<6;j++)later(j*.3,()=>spawn(k(),paths.rise((j%2?1:-1)*rnd(1,5.4)*w,z(),5.6)));},
      ()=>{for(let j=0;j<5;j++)later(j*.36,()=>spawn(k(),paths.toss((-6+j*3)*w,-10,rnd(-.6,.6))));},
      ()=>{for(let j=0;j<6;j++)later(j*.44,()=>spawn(k(),paths.loop(0,7,-12.5,4.4*Math.max(.55,w),6.4,1)));},
      ()=>{for(let j=0;j<4;j++){later(j*.4,()=>spawn(k(),paths.arc(1,4.4,-9.5,5.2)));later(j*.4+.2,()=>spawn(k(),paths.arc(-1,8,-13,5.2)));}}];L[i%5]();if(i%3===2)later(1.2,()=>{spawn('gold',paths.arc(i%2?1:-1,8.6,-11,3.8));sfx('gem',1);});}
  let queue=[];const later=(d,f)=>queue.push({t:T0+d,f});let T0=0;

  /* ピヨと あいて */
  const gun=(color)=>{const g=new T.Group(),m=mat(color,.25),w=mat(0xfff0dc,.35),c=chocoMat();
    const tank=new T.Mesh(new T.CapsuleGeometry(.2,.34,8,18),new T.MeshPhysicalMaterial({color:0x7a3a1e,roughness:.06,clearcoat:1,transparent:true,opacity:.93}));tank.rotation.x=Math.PI/2;tank.position.set(0,.23,-.04);const b=new T.Mesh(new T.CapsuleGeometry(.12,.55,6,16),m);b.rotation.x=Math.PI/2;b.position.z=.12;
    const n=new T.Mesh(new T.CylinderGeometry(.065,.11,.28,16),w);n.rotation.x=Math.PI/2;n.position.z=.58;const r=new T.Mesh(new T.TorusGeometry(.1,.035,8,20),mat(COL.gold,.2,{metalness:.7}));r.position.z=.72;const h=new T.Mesh(heartGeo(.13,.5),mat(COL.berry,.2));h.position.set(.13,.02,.05);h.rotation.y=Math.PI/2;const gr=new T.Mesh(new T.CapsuleGeometry(.07,.17,5,10),m);gr.position.set(0,-.17,-.1);gr.rotation.x=.3;g.add(tank,b,n,r,h,gr);return g;};
  const me=dressMe(await makePiyo({height:1.75})),you=await makePiyo({height:1.75,wear:'silk'});
  const slots=()=>stage.portrait?[-.75,1.35]:[-1.7,2.7];const guns=[gun(COL.pink),gun(0x8a5bc0)];
  [me,you].forEach((P,i)=>{P.root.position.set(slots()[i],0,4.7);P.root.rotation.y=Math.PI;scene.add(P.root);scene.add(guns[i]);});
  stage.onsize=()=>[me,you].forEach((P,i)=>P.root.position.x=slots()[i]);
  const ring=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,uniforms:{t:time,h:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float t,h;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float g=smoothstep(.1,.04,abs(r-.72))*step(.0,sin(a*4.+t*2.));g+=smoothstep(.13,.09,r);float o=smoothstep(.17,.1,abs(r-.72))*step(-.25,sin(a*4.+t*2.))+smoothstep(.2,.14,r);gl_FragColor=vec4(mix(vec3(.35,.1,.06),mix(vec3(1.),vec3(1.,.45,.6),h),g),max(g,o*.75));}`}));ring.renderOrder=9;scene.add(ring);

  const hud=topBar({title:'チョコ水鉄砲'}),vs=versus(hud,{you:'ショコラ',icon:'choco'});
  let state='menu',tune=null,score=0,rival=0,rate=1,t=0,left=TIME,waveN=0,nextWave=0,boss=null,fire=false,cool=0,cool2=0,combo=0,comboT=0,kickBack=0;
  const aim=new T.Vector2(0,.25),aimS=new T.Vector2(0,.25),ray=new T.Raycaster(),point=new T.Vector3(0,6,-12),point2=new T.Vector3(3,6,-12),v=new T.Vector3(),v2=new T.Vector3(),q=new T.Quaternion();
  const muzzle=(i,o)=>o.set(0,.02,.74).applyQuaternion(guns[i].quaternion).add(guns[i].position);
  function hold(i,P,target){ // 羽で 水鉄砲を もつ。ねらう向きへ 体も すこし向く
    const base=v.copy(P.root.position).add(v2.set(0,.86,0));const dir=v2.copy(target).sub(base).normalize();const yaw=Math.atan2(dir.x,dir.z);P.root.rotation.y=damp(P.root.rotation.y<0?P.root.rotation.y+Math.PI*2:P.root.rotation.y,(yaw<0?yaw+Math.PI*2:yaw),12,1/60);
    guns[i].position.set(P.root.position.x+Math.sin(yaw)*.72+Math.cos(yaw)*.34*(i?-1:1),.92+dir.y*.25-(i?0:kickBack*.03),P.root.position.z+Math.cos(yaw)*.72+(i?0:kickBack*.12));
    guns[i].lookAt(v.copy(guns[i].position).add(dir));guns[i].scale.setScalar(1.25);
    P.t+=1/60;P.wings(.32,.32,1.15+dir.y*.4);P.head(-dir.y*.3,0,Math.sin(P.t*3)*.04);P.squash(.02*Math.sin(P.t*7)+(i?0:kickBack*.05));
  }
  function solve(from,to,out){ // 重力の分だけ 上をねらう
    out.copy(to).sub(from);const T1=out.length()/SPEED;out.multiplyScalar(1/T1);out.y+=GRAV*T1/2;return out;
  }
  function shootOne(i,to,spread){muzzle(i,v2);const b=i?shots2:shots;for(let k=0;k<(i?1:2);k++){solve(v2,to,v);v.x+=rnd(-spread,spread);v.y+=rnd(-spread,spread);v.multiplyScalar(rnd(.97,1.03));b.add(v2,v,rnd(.1,.2),1.7);b.list.at(-1).who=i;}if(!i){blobs.add(v2,v.multiplyScalar(.12).add(new T.Vector3(rnd(-1,1),rnd(0,2),rnd(-1,1))),rnd(.03,.08),.5);}}
  const inv=new T.Matrix4();
  function strike(tg,b){
    inv.copy(tg.mesh.matrixWorld).invert();const l=b.p.clone().applyMatrix4(inv);let slot=tg.u.uHit.value.findIndex(h=>h.w<=0);
    if(slot<0){let d=1e9;tg.u.uHit.value.forEach((h,i)=>{const e=(h.x-l.x)**2+(h.y-l.y)**2+(h.z-l.z)**2;if(e<d){d=e;slot=i;}});}
    const h=tg.u.uHit.value[slot];if(h.w<=0)h.set(l.x,l.y,l.z,.04);tg.goal??=Array(HITS).fill(0);tg.goal[slot]=Math.min(tg.lr*1.5,(tg.goal[slot]||tg.lr*.3)+tg.lr*(tg.kind==='boss'?.04:.09));
    tg.n+=b.who?1.9:1;tg.sv+=5;tg.spin+=rnd(-3,3)*(tg.kind==='boss'?.05:1);tg.push=(tg.push??0)+.5;if(!b.who)tg.mine++;tg.u.uTone.value.set(b.who?0xd45578:COL.choco);
    for(let i=0;i<4;i++)blobs.add(b.p,v.set(rnd(-4,4),rnd(0,5),rnd(0,5)),rnd(.04,.12),1);
    if(!b.who&&Math.random()<.35)sfx('splat',1.25);
    const need=tg.kind==='boss'?105:tg.kind==='gold'?9:13;tg.cover=tg.n/need;if(tg.n>=need&&!tg.dead)melt(tg,tg.mine>=tg.n/2?0:1);
  }
  const scr=p=>{v.copy(p).project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];};
  function melt(tg,who){ // 全部つつまれて ぽんっ
    tg.dead=true;tg.end=0;const p=tg.g.position,big=tg.kind==='boss';
    if(who===0){score+=tg.K.pt;combo++;comboT=1.8;sfx('berry');floatAt((tg.K.pt>1?'+'+tg.K.pt:combo>2?combo+'れんぞく':'+1'),...scr(p),tg.K.pt>1?'gold':'');if(combo&&combo%8===0){toast(combo+' れんぞく！','gold');score+=2;}}else{rival+=tg.K.pt;}
    if(big)blobs.burst(p,150,{speed:14,up:13,r:[.1,.5]});sparks.burst(p,big?90:14,{speed:big?14:5,size:big?1.5:.7,life:big?1.4:.7});
    if(big){conf.pop(p,170,{speed:15,up:14,size:.3});lens(16,1.3);stage.kick(.35);sfx('splat',.5);sfx('boing');toast('だいせいこう！','gold');for(let i=0;i<14;i++)later(.05+i*.05,()=>{const m=spawn(pick(['heart','berry','macaron']),paths.toss(p.x,p.z+1,rnd(-7,7)*wide()));m.t=.35;m.gift=true;});boss=null;}
  }
  function reset(){targets.forEach(x=>x.g.removeFromParent());targets.length=0;queue=[];score=rival=0;t=T0=0;left=TIME;waveN=0;nextWave=.2;boss=null;combo=0;splats.clear();vs.set(0,0);vs.bar(1);rate=Math.max(.45,1-(save.get().shootLost??0)*.2);}
  async function play(quick){reset();state='ready';await wait(quick?200:900);await countdown();state='run';tune?.stop();tune=playTune('shoot');hint('ゆびで なぞって ねらおう。チョコは でっぱなし！');}
  async function end(){state='end';fire=false;tune?.stop(.6);const win=score>=rival,s=save.get();save.set({shootBest:Math.max(s.shootBest??0,score),shootLost:win?0:(s.shootLost??0)+1});if(win){conf.pop(new T.Vector3(.3,1.5,6.5),130,{speed:5,up:9,size:.13});}
    await wait(1300);const r=await result({win,game:'shoot',title:win?'ピヨの かち！':'おしい！',text:win?'ショコラ「みごとな うでまえ。チョコを どうぞ」':'ショコラ「金のハートが ねらいめだよ」',score:`${score}<small> てん　／　ショコラ ${rival} てん</small>`});if(r==='again')play(true);}
  /* 指: ねらいは 指の すこし上（指で かくれないように） */
  const cv=stage.canvas,set=e=>{aim.set(e.clientX/innerWidth*2-1,1-(e.clientY-(e.pointerType==='mouse'?0:74))/innerHeight*2);aim.y=clamp(aim.y,-.35,.95);};
  let id=null;cv.addEventListener('pointerdown',e=>{id=e.pointerId;cv.setPointerCapture(id);fire=true;set(e);});cv.addEventListener('pointermove',e=>{if(e.pointerId===id||e.pointerType==='mouse')set(e);});for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,()=>{id=null;fire=false;});

  let rt=null,rtT=0;
  stage.start((dt,now)=>{
    time.value=now;t+=dt;T0=t;for(let i=queue.length-1;i>=0;i--)if(queue[i].t<=t){const f=queue[i].f;queue.splice(i,1);f();}
    stage.bulbs.material.color.setHSL(.1,.9,.72+.18*Math.sin(now*6));
    const run=state==='run';desk.visible=run||state==='ready';
    if(window.__auto){const g=targets.filter(x=>!x.dead&&x.t>.4).sort((a,b)=>b.K.pt-a.K.pt||b.n-a.n)[0];fire=run;if(g){v.copy(g.g.position).project(camera);const e=1-window.__auto;aim.set(v.x+Math.sin(t*2.3)*e*.5,v.y+Math.cos(t*1.7)*e*.25);}}
    aimS.x=damp(aimS.x,aim.x,22,dt);aimS.y=damp(aimS.y,aim.y,22,dt);
    // 画面の点の おくにある まと（少し広めに すいつく）を ねらう
    ray.setFromCamera(aimS,camera);let best=null,bd=1;for(const x of targets){if(x.dead||x.gift)continue;const d=ray.ray.distanceToPoint(x.g.position)/(x.radius*1.55);if(d<bd){bd=d;best=x;}}
    if(best){const depth=best.g.position.clone().sub(camera.position).dot(ray.ray.direction);v.copy(ray.ray.origin).addScaledVector(ray.ray.direction,depth);v.lerp(best.g.position,best.kind==='boss'?.1:.55);const T1=v.distanceTo(guns[0].position)/SPEED;best.path(best.t+T1,v2,best);v.add(v2.sub(best.path&&best.g.position));point.lerp(v,1-Math.exp(-24*dt));}
    else{const k=(WALL+.6-camera.position.z)/ray.ray.direction.z;v.copy(ray.ray.origin).addScaledVector(ray.ray.direction,Math.min(k,60));if(v.y<.1){const g=(.05-camera.position.y)/ray.ray.direction.y;v.copy(ray.ray.origin).addScaledVector(ray.ray.direction,g);}point.lerp(v,1-Math.exp(-24*dt));}
    ring.material.uniforms.h.value=best?1:0;{const D=9;ring.position.copy(camera.position).addScaledVector(ray.ray.direction,D);ring.quaternion.copy(camera.quaternion);ring.scale.setScalar(D*.085*(best?1.15:1)*(1-kickBack*.12));ring.visible=run;}
    kickBack=damp(kickBack,run&&fire?.6+.4*Math.sin(now*46):0,14,dt);
    // あいて（ショコラ）は のんびり ねらう
    rtT-=dt;if(run&&(rtT<0||!rt||rt.dead)){rtT=.9/rate;const c=targets.filter(x=>!x.dead&&!x.gift&&x!==best&&x.kind!=='gold');rt=pick(c)??null;}
    if(rt&&!rt.dead){const T1=rt.g.position.distanceTo(guns[1].position)/SPEED;rt.path(rt.t+T1,v2,rt);point2.lerp(v2,1-Math.exp(-9*dt));}else point2.lerp(v.set(3+Math.sin(now)*2,6,-13),1-Math.exp(-2*dt));
    if(state==='end'){(score>=rival?me:you).cheer(dt);(score>=rival?you:me).idle(dt);guns.forEach((g,i)=>{const P=[me,you][i];g.position.set(P.root.position.x+.75,.2,4.4);});[me,you].forEach(P=>P.root.rotation.y=damp(P.root.rotation.y,Math.PI,5,dt));}
    else if(state==='menu'){[me,you].forEach((P,i)=>{P.root.rotation.y=Math.PI+(i?-.2:.2);P.idle(dt);if(i)P.wings(.06,.75+.2*Math.sin(now*7));guns[i].position.set(P.root.position.x+(i?.75:-.75),1.36,3.5);guns[i].rotation.set(0,Math.PI+(i?.6:-.6),0);});}
    else{hold(0,me,point);hold(1,you,point2);}
    if(run){left-=dt;if(fire){cool-=dt;while(cool<0){cool+=.026;shootOne(0,point,.42);}if(Math.random()<dt*7)sfx('drip',rnd(.55,.9));}
      if(rt&&!rt.dead){cool2-=dt*rate;while(cool2<0){cool2+=.058;shootOne(1,point2,.7);}}
      nextWave-=dt;if(left>13&&nextWave<0){wave(waveN++);nextWave=Math.max(2.3,3.6-waveN*.13);}
      if(left<11.5&&!boss&&!stage.bossDone){stage.bossDone=true;boss=spawn('boss',paths.sway());toast('ビッグハート！','gold');sfx('whoosh');stage.kick(.1);}
      comboT-=dt;if(comboT<0)combo=0;vs.set(score,rival);vs.bar(clamp(left/TIME));if(left<=0){stage.bossDone=false;end();}
    }
    // チョコの粒と まと の当たり
    for(const S of [shots,shots2])for(let i=S.list.length-1;i>=0;i--){const b=S.list[i];let hit=false;
      for(const x of targets){if(x.dead||x.gift)continue;const p=x.g.position;const dz=Math.abs(b.p.z-p.z);if(dz<(x.kind==='boss'?1.1:.95)&&Math.hypot(b.p.x-p.x,b.p.y-p.y)<x.radius*(x.kind==='boss'?.92:1.12)+b.r){strike(x,b);hit=true;break;}}
      if(!hit&&b.p.z<WALL+.55&&Math.abs(b.p.x)<15&&b.p.y>0&&b.p.y<16.4){if(Math.random()<(S===shots?.09:.03))splats.add(v.set(b.p.x,b.p.y,WALL+.52),new T.Vector3(0,.0001,1).normalize(),rnd(.28,.62),rnd(.3,1.6));for(let k=0;k<2;k++)blobs.add(b.p.setZ(WALL+.6),v.set(rnd(-3,3),rnd(0,4),rnd(1,5)),rnd(.04,.1),.9);hit=true;}
      if(!hit&&b.p.y<0){if(Math.random()<.2)splats.add(v.set(b.p.x,.02,b.p.z),new T.Vector3(0,1,0),rnd(.25,.5));hit=true;}
      if(hit)S.list.splice(i,1);}
    for(let i=targets.length-1;i>=0;i--){const x=targets[i];x.t+=dt;const live=x.path(x.t,x.g.position,x);x.push=damp(x.push??0,0,6,dt);x.g.position.z-=x.push*.5;
      x.sv+=(-x.sq*160-x.sv*10)*dt;x.sq+=x.sv*dt*.4;x.spin=damp(x.spin,Math.sin(now*2+i)*.35,2,dt);x.mesh.rotation.y=x.kind==='berry'?now*1.5:x.kind==='macaron'?.3:x.spin;x.mesh.rotation.z=Math.sin(now*3+i*2)*.12;if(x.kind==='macaron')x.mesh.rotation.x=.55;
      const s=x.gift?.9:Math.min(1,x.t*4+.2);let k=1;if(x.dead){x.end+=dt;const h=x.kind==='boss'?0:.38;if(x.end>h&&!x.popped){x.popped=true;if(h){blobs.burst(x.g.position,16,{speed:6,up:6,r:[.06,.2]});sparks.burst(x.g.position,12,{speed:5,size:.8});sfx('pop',1.3);}}k=x.end<h?1+Math.sin(x.end/h*Math.PI)*.16:x.end<h+.1?1+(x.end-h)*2.6:Math.max(0,1.26-(x.end-h-.1)*8);}x.g.scale.set(s*k*(1+x.sq*.12),s*k*(1-x.sq*.12),s*k).multiplyScalar(x.big);
      if(x.goal)x.goal.forEach((g,j)=>{const h=x.u.uHit.value[j];if(g)h.w=damp(h.w,g,3.4,dt);});x.u.uCover.value=damp(x.u.uCover.value,x.dead?1:clamp(x.cover-.35)*1.1,6,dt);
      if(x.goal&&Math.random()<dt*2.5*(x.kind==='boss'?4:1))blobs.add(v.copy(x.g.position).add(new T.Vector3(rnd(-.5,.5)*x.radius,-x.radius*.8,.2)),v2.set(0,-.4,0),rnd(.05,.12)*(x.kind==='boss'?2:1),2);
      x.wings?.forEach((w,j)=>w.rotation.z=Math.sin(now*19+i)*.65*(j?1:1)+.25);if(x.gift&&x.t>.4&&x.t<.46)sparks.burst(x.g.position,3);
      if(!live||(x.dead&&k<=0)||(x.kind==='boss'&&left<=0)){x.g.removeFromParent();x.mesh.material.dispose();targets.splice(i,1);}}
    blobs.update(dt);shots.update(dt);shots2.update(dt);splats.update(dt);sparks.update(dt);conf.update(dt);
    // カメラ: ふたりの肩ごし。ねらう方へ ほんの少し ついていく
    const P=stage.portrait,a=now*.25;if(state==='menu'){camera.position.set(.3+Math.sin(a)*1.6,3.5,P?-3.6:-1.6);camera.lookAt(.3,P?-.9:.4,4.7);}
    else if(state==='end'){v.set(.3,3.7,P?-2.6:-1.2);camera.position.lerp(v,1-Math.exp(-3*dt));camera.lookAt(.3,P?.1:.9,4.7);}
    else{v.set(aimS.x*.8,(P?4.1:3.5)+aimS.y*.25,P?12.4:10.4);camera.position.lerp(v,1-Math.exp(-5*dt));camera.lookAt(aimS.x*1.6,(P?4.9:4.7)+aimS.y*.7,-8);}
  });
  reset();window.V={stage,targets,play,get state(){return state;},get s(){return [score,rival,left];},set left(v){left=v;}};
  if(!query.has('auto'))card({face:COL.lilac,name:'シルクハットの ショコラ',title:'チョコ水鉄砲',text:'ハートと いちごを チョコで つつもう。<br>ぼくと どっちが おおく とれるかな？',how:'ゆびで <b>なぞって</b> ねらう<br>金のハートは 5てん・さいごに ビッグハート！'}).then(()=>play());
}
