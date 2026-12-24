// ① たまごの絵つけ。絵の具の水鉄砲で ぬる → シールで デコる → お披露目。できた たまごは 自動で のこる。
import {pastelCastle} from './castle.js';
import {dressMe} from './outfits.js';
import {T,springStage,springSky,SUN,SPRING,makePiyo,bow,thing,createSparks,createPetals,mat,merge,tint,paint as vpaint,load,clamp,lerp,smooth,damp,rnd,pick,calm,coarse,save,eggs,query} from './kit.js';
import {audio,sfx,playTune,spray} from './audio.js';
import {el,root,topBar,toast,hint,floatAt,wait,HOME} from './ui.js';
import {intro} from './howto.js';
import {lens} from './lens.js';
import {eggGeo,eggMaterial,createPaint,ontoEgg,eggUV,bakeEgg,setFinish,FINISH,EH,ER,PEAR} from './egg.js';
import {STICKERS,BANDS,makeSticker,bakeScene,stickerIcon,bandIcon} from './stickers.js';
import {wind,plantMat,tuftGeo,FLOWER,BLOOM,planting,blossomTree,fence,ribbonBow} from './garden.js';
export const PAINTS=[['いちご',0xff5f95],['みかん',0xff9440],['レモン',0xffd52e],['わかば',0x74d056],['そら',0x43bff0],['ブルーベリー',0x6a84f4],['すみれ',0xb27df2],['ミルク',0xfffdf6]];
const ES=4.7,BASE=.5,GRAV=14,SPEED=30;

export default async function(){
  const stage=springStage({fov:46}),{scene,camera,renderer}=stage;scene.fog=new T.Fog(0xdff1ee,38,150);
  const sky=springSky();scene.add(sky);
  scene.add(new T.HemisphereLight(0xe4f3ff,0xb4cf92,.72));
  const key=new T.DirectionalLight(0xfff0dc,2.5);key.position.set(-9,12,9);scene.add(key);
  const back=new T.DirectionalLight(0xffdca8,2.2);back.position.copy(SUN).multiplyScalar(40);scene.add(back);
  const P0=()=>innerHeight>innerWidth;
  /* ---------- 庭 ---------- */
  const ground=(x,z)=>{const d=Math.hypot(x,z+1);return -.02*0+Math.max(0,d-9)*.0+(z<-9?Math.sin(x*.13+1)*smooth(-9,-26,z)*1.3+smooth(-12,-46,z)*4.2+Math.sin(z*.17)*smooth(-9,-26,z)*.7:0);};
  {const g=new T.PlaneGeometry(150,96,90,64);g.rotateX(-Math.PI/2);g.translate(0,0,-30);const p=g.attributes.position,c=[],k=new T.Color(),a=new T.Color(0x8fce62),b=new T.Color(0xb9e07f),d=new T.Color(0x74b94f);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,ground(x,z)-.02);const n=Math.sin(x*.35)*Math.sin(z*.31+x*.1)*.5+.5;k.copy(a).lerp(b,n).lerp(d,Math.sin(x*.9+z*1.3)*.15+.15);c.push(k.r,k.g,k.b);}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();scene.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.6})));}
  const clear=(x,z)=>Math.hypot(x,z)>3.3&&!(Math.abs(x)<3&&z>3.6&&z<8.4);
  const grass=planting(scene,tuftGeo(),plantMat({sway:1.6,lit:.8}),5200),tint3=[0xffffff,0xeaffc8,0xd2f0a6];
  for(let i=0;i<(coarse?3200:5200);i++){const z=9-Math.pow(rnd(),1.7)*42,x=rnd(-1,1)*(8+(9-z)*.75);if(clear(x,z))grass.put(x,ground(x,z),z,rnd(.7,1.6)*(z<-12?2:z<-5?1.35:1),pick(tint3));}
  const kinds=['daisy','tulip','cup','bell'],beds=Object.fromEntries(kinds.map(k=>[k,planting(scene,FLOWER[k](undefined,1),plantMat({sway:.9,lit:.55,rough:.55}),k==='daisy'?420:260)]));
  const now=()=>stage.time;
  const flower=(x,z,c,born=-99,s=rnd(.8,1.35),k=pick(kinds))=>beds[k].put(x,ground(x,z),z,s*(z<-12?1.7:1),c,born);
  for(let i=0;i<210;i++){const z=7.5-rnd()*26,x=rnd(-1,1)*(6+(8-z)*.6);if(clear(x,z)&&Math.hypot(x,z)>4.2)flower(x,z,pick(BLOOM));}
  // さく・木・小物・お城
  {const f=fence(17),m=new T.MeshStandardMaterial({color:0xfffbf2,roughness:.6}),a=new T.Mesh(f,m);a.position.set(0,0,-7.2);scene.add(a);for(const k of [-1,1]){const b=new T.Mesh(f,m);b.position.set(k*9.6,0,-4.6);b.rotation.y=-k*.52;scene.add(b);}}
  for(const [x,z,h,c,s] of [[-7.6,-10,7.6,0xffbdd2,3],[8.2,-11.5,8.6,0xffd0dd,5],[-14,-19,10,0xffe0ea,8],[15,-21,11,0xffb4cd,9],[-23,-32,13,0xffd3e0,4],[25,-34,13,0xffe3ea,7]]){const t=blossomTree(h,c,s);t.position.set(x,ground(x,z)-.1,z);scene.add(t);}
  load('../assets/castle.glb').then(s=>pastelCastle(s.clone(true))).then(c=>{const s=c,b=new T.Box3().setFromObject(c);c.scale.multiplyScalar(30/(b.max.y-b.min.y));c.position.set(P0()?10:26,1,-104);scene.add(c);});
  thing('easter-basket',2.5).then(o=>{o.position.set(-3.5,0,-2.7);o.rotation.y=.5;scene.add(o);}).catch(()=>{});
  thing('garland',1.2).then(o=>{o.position.set(0,1.05,-7);scene.add(o);}).catch(()=>{});
  /* ---------- 巣（たまごの台） ---------- */
  const nest=new T.Group();scene.add(nest);
  {const G=[];const cols=[0xe3b06f,0xd09a58,0xf0c88b,0xc68d4e];for(let i=0;i<150;i++){const a=rnd(7),len=rnd(.5,1.1),r=1.62+rnd(-.2,.28),y=.12+rnd(0,.62),pts=[];for(let j=0;j<5;j++){const q=a+(j/4-.5)*len;pts.push(new T.Vector3(Math.cos(q)*r*(1+.03*Math.sin(j*2+i)),y+Math.sin(j*1.3+i)*.05,Math.sin(q)*r));}G.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3(pts),7,rnd(.035,.075),5),pick(cols)));}
    nest.add(new T.Mesh(merge(G),new T.MeshStandardMaterial({vertexColors:true,roughness:.8})));const inn=new T.Mesh(new T.TorusGeometry(1.55,.4,10,40),mat(0xb98146,.9));inn.rotation.x=Math.PI/2;inn.position.y=.36;nest.add(inn);
    const b=ribbonBow(SPRING.ribbon,1.15);b.position.set(0,.62,2.0);b.rotation.x=-.12;nest.add(b);
    for(let i=0;i<11;i++){const a=.5+i/11*Math.PI*2,k=pick(['daisy','tulip']);if(Math.abs(Math.sin(a)-1)<.12)continue;beds[k].put(Math.cos(a)*2.05,.1,Math.sin(a)*2.05,rnd(1,1.5),pick(BLOOM));}}
  /* ---------- たまご ---------- */
  const paint=createPaint(renderer),em=eggMaterial(paint.texture),shell=new T.Mesh(eggGeo(),em),egg=new T.Group();em.userData.u.px.value.copy(paint.px);egg.add(shell);egg.scale.setScalar(ES);egg.position.y=BASE+EH*ES-.18;scene.add(egg);
  const proxy=new T.Mesh(eggGeo(28,18));proxy.visible=false;egg.add(proxy);
  // 光のすじ（お披露目）
  const rays=new T.Mesh(new T.PlaneGeometry(26,26),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,k;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float s=.5+.5*sin(a*9.+t*.35),s2=.5+.5*sin(a*14.-t*.5+1.);float v=(pow(s,3.)*.7+pow(s2,4.)*.5)*smoothstep(1.,.1,r)+smoothstep(.55,.0,r)*.5;gl_FragColor=vec4(vec3(1.,.9,.66)*v*k,1.);}'}));rays.position.set(0,egg.position.y,-3.4);rays.visible=false;scene.add(rays);
  /* ---------- 絵の具の つぶ・水たまり ---------- */
  const M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(),UP=new T.Vector3(0,1,0),C=new T.Color(),v=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3();
  const wet=new T.MeshStandardMaterial({roughness:.08,envMapIntensity:1.5,emissive:0xffffff,emissiveIntensity:0});wet.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16;');};
  const DM=640,dropM=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),wet,DM);dropM.frustumCulled=false;dropM.count=0;dropM.setColorAt(0,C);scene.add(dropM);const drops=[];
  const drop=(p,vel,r,c,id,kind=0,life=2.4)=>{if(drops.length>=DM)drops.shift();drops.push({p:p.clone(),v:vel.clone(),r,c,id,kind,t:0,life});};
  const puddle=(()=>{const N=30,P=[0,.09,0],I=[];for(let r=1;r<=3;r++)for(let i=0;i<N;i++){const a=i/N*6.2832,w=1+.17*Math.sin(a*3+1)+.1*Math.sin(a*5+.5)+.06*Math.sin(a*8+2),k=r/3*w;P.push(Math.cos(a)*k,r===3?0:.085,Math.sin(a)*k);}for(let i=0;i<N;i++){I.push(0,1+(i+1)%N,1+i);for(let r=0;r<2;r++){const a=1+r*N+i,b=1+r*N+(i+1)%N;I.push(a,b,a+N,b,b+N,a+N);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    const MX=130,m=new T.InstancedMesh(g,wet,MX);m.count=0;m.frustumCulled=false;m.setColorAt(0,C);scene.add(m);const L=[];let at=0;return {add(x,y,z,r,c){const i=at++%MX;m.count=Math.min(MX,at);L[i]={x,y,z,r,t:0,a:rnd(7)};m.setColorAt(i,C.set(c));m.instanceColor.needsUpdate=true;},update(dt){let d=false;for(let i=0;i<m.count;i++){const q=L[i];if(q.t>9)continue;q.t+=dt;d=true;const e=(1-Math.pow(1-clamp(q.t/.3),3))*(1+.14*Math.sin(clamp(q.t/.5)*Math.PI))*(1-smooth(6.5,9,q.t));M.compose(v.set(q.x,q.y+.012,q.z),Q.setFromAxisAngle(UP,q.a),S.set(q.r*e,q.r*.8*e,q.r*e));m.setMatrixAt(i,M);}if(d)m.instanceMatrix.needsUpdate=true;}};})();
  const sparks=createSparks(scene,{max:520}),petals=createPetals(scene,340);
  /* ---------- ピヨと 水鉄砲 ---------- */
  const tankM=new T.MeshPhysicalMaterial({color:PAINTS[0][1],roughness:.05,clearcoat:1,transparent:true,opacity:.92,emissive:PAINTS[0][1],emissiveIntensity:.22});
  const gun=new T.Group();{const m=mat(0xffb3c8,.28),w=mat(0xfffaf0,.32),y=mat(0xffd45e,.28),A=(g,mm,x,yy,z,rx=0,ry=0)=>{const o=new T.Mesh(g,mm);o.position.set(x,yy,z);o.rotation.set(rx,ry,0);gun.add(o);return o;};
    A(new T.CapsuleGeometry(.22,.3,10,22),tankM,0,.27,-.06,Math.PI/2);A(new T.CylinderGeometry(.1,.1,.06,18),y,0,.27,-.44,Math.PI/2);A(new T.CapsuleGeometry(.135,.56,8,18),m,0,0,.1,Math.PI/2);A(new T.CylinderGeometry(.07,.125,.28,18),w,0,0,.56,Math.PI/2);A(new T.TorusGeometry(.105,.036,8,22),y,0,0,.71);A(new T.CapsuleGeometry(.075,.18,6,12),m,0,-.18,-.12,.3);for(let i=0;i<5;i++){const a=i/5*6.2832;A(new T.SphereGeometry(.036,8,6),w,.14,.02+Math.sin(a)*.05,.08+Math.cos(a)*.05);}A(new T.SphereGeometry(.032,8,6),y,.155,.02,.08);}
  scene.add(gun);
  const me=await makePiyo({height:1.75}),worn=dressMe(me);scene.add(me.root);if(!worn){const f=new T.Group();const pt=new T.SphereGeometry(.05,8,6);for(let i=0;i<6;i++){const a=i/6*6.2832,q=new T.Mesh(pt,mat(0xffffff,.6));q.scale.set(1,1,.5);q.position.set(Math.cos(a)*.055,Math.sin(a)*.055,0);f.add(q);}const c=new T.Mesh(new T.SphereGeometry(.034,8,6),mat(0xffc93c,.5));c.position.z=.02;f.add(c);const h=new T.Group();h.scale.setScalar(1.75);h.add(f);f.position.set(-.21,.91,.1);f.rotation.set(-.3,-.7,.2);f.scale.setScalar(1.25);me.body.add(h);me.root.updateMatrixWorld(true);me.bones.Head.b.attach(h);}
  /* ---------- 絵の具ふうせん ---------- */
  const balloons=[];const balG=new T.SphereGeometry(.62,28,20);{const p=balG.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<0){const k=1-Math.pow(-y/.62,3)*.28;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);p.setY(i,y*1.16);}}balG.computeVertexNormals();}
  function balloon(){const id=Math.random()*7|0,c=PAINTS[id][1],g=new T.Group(),m=new T.Mesh(balG,new T.MeshPhysicalMaterial({color:c,roughness:.12,clearcoat:1,transparent:true,opacity:.94,emissive:c,emissiveIntensity:.2}));const k=new T.Mesh(new T.ConeGeometry(.09,.14,8),mat(c,.3));k.position.y=-.78;const s=new T.Mesh(new T.CylinderGeometry(.009,.009,.9,4),mat(0xffffff,.8));s.position.y=-1.25;g.add(m,k,s);const wg=[-1,1].map(q=>{const h=new T.Group(),w=new T.Mesh(new T.SphereGeometry(.34,14,10),mat(0xffffff,.45,{transparent:true,opacity:.86}));w.scale.set(1,.62,.1);w.position.x=q*.3;h.position.set(q*.5,.1,-.05);h.add(w);g.add(h);return h;});const side=Math.random()<.5?-1:1;scene.add(g);balloons.push({g,m,wg,id,c,side,t:0,y:rnd(3.2,6.4),dur:rnd(6.5,8.5),dead:false});}
  /* ---------- 進み具合 ---------- */
  let state='menu',cid=0,fire=false,cool=0,fever=0,heat=0,tune=null,yaw=0,yawV=0,pitch=0,nozzle=1,recoil=0,nextBal=3,shown=-1,drip=0,drag=null,sel=null,finish=0,demo=0,milestone=0,revealT=0,saved=null,zoom=1;
  const shower=spray(),aim=new T.Vector2(0,.3),aimS=new T.Vector2(0,.3),ray=new T.Raycaster(),target=new T.Vector3(0,4,2),stickers=[];
  const NOZ=[['ほそい',.6,.03,2],['ふつう',1,.42,3],['ドバッ',1.55,1.1,3]];
  /* ---------- 画面の部品 ---------- */
  const hud=topBar({title:'たまごの絵つけ'});hud.innerHTML='<div class="meter"><b>① ぬる</b><span>0<small>%</small></span><div class="gauge"><s></s></div></div>';const pct=hud.querySelector('span'),bar=hud.querySelector('.gauge s');
  const pal=el('div','pal',PAINTS.map(([n,c],i)=>`<button data-i="${i}" aria-label="${n}" style="--c:#${c.toString(16).padStart(6,'0')}"><i></i></button>`).join(''));
  const side=el('div','side','<button class="chip noz"></button><button class="chip wash">あらう</button>'),next=el('button','big nextb','つぎは シール');root.append(pal,side,next);
  const feverBar=el('div','fever','<i></i><b>にじ</b>');root.append(feverBar);
  const pickColor=i=>{cid=i;pal.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===i));tankM.color.set(PAINTS[i][1]);tankM.emissive.set(PAINTS[i][1]);};
  pal.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){pickColor(+b.dataset.i);sfx('pop',1+.05*b.dataset.i);}});
  const nz=side.querySelector('.noz'),setNoz=i=>{nozzle=i;nz.innerHTML=`<i style="--s:${[7,13,21][i]}px"></i>${NOZ[i][0]}`;};nz.onclick=()=>{setNoz((nozzle+1)%3);sfx('tap');};setNoz(1);pickColor(0);
  let washAt=0;side.querySelector('.wash').onclick=e=>{if(performance.now()-washAt>2500){washAt=performance.now();e.target.textContent='ほんとに？';setTimeout(()=>e.target.textContent='あらう',2500);return;}washAt=0;e.target.textContent='あらう';paint.clear();shown=-1;milestone=0;next.classList.remove('call');sfx('sploosh');petals.pop(egg.position,50,{colors:[0xffffff,0xd8f3ff],speed:7});};
  next.onclick=()=>{sfx('tap');toDeco();};
  const show=(e,on)=>e.classList.toggle('on',on);
  /* ---------- 撃つ ---------- */
  const inv=new T.Matrix4(),muzzle=o=>o.set(0,.02,.74).applyMatrix4(gun.matrixWorld);
  const hue=t=>C.setHSL((t%1+1)%1,.95,.62).getHex(),rainbow=()=>{const h=(now()*.9+rnd(.12))%1;return [hue(h),h*6.99|0];};
  function shoot(){const [,k,sp,n]=NOZ[nozzle];muzzle(v2);for(let i=0;i<n+(fever>0?2:0);i++){let c=PAINTS[cid][1],id=cid;if(fever>0)[c,id]=rainbow();v.copy(target).sub(v2);const t=v.length()/SPEED;v.multiplyScalar(1/t);v.y+=GRAV*t/2;const w=(sp+(fever>0?.9:0))*2.1;v.x+=rnd(-w,w);v.y+=rnd(-w,w);v.multiplyScalar(rnd(.96,1.04));v3.copy(v2).addScaledVector(v,rnd(.02));drop(v3,v,rnd(.085,.155)*k,c,id,1);}
    if(Math.random()<.4){drop(v2,v3.copy(v).multiplyScalar(.12).add(S.set(rnd(-1.4,1.4),rnd(0,2.4),rnd(-1,1))),rnd(.025,.06),fever>0?hue(now()):PAINTS[cid][1],cid,0,.6);}}
  function hit(d,q){ // たまごに あたった
    ontoEgg(q);const k=NOZ[nozzle][1],r=d.r*(d.kind===2?1.0:rnd(.55,.85));paint.splat(q,d.c,clamp(r,.022,.2),{spike:d.kind===2?1.2:.75+.35*k,force:1,id:d.id});
    v3.copy(q).applyMatrix4(egg.matrixWorld);v.copy(v3).sub(egg.position).setY(0).normalize();
    for(let i=0;i<(d.kind===2?1:2);i++)if(Math.random()<.75)drop(v3,S.set(v.x*rnd(1,5)+rnd(-3,3),rnd(.5,5),v.z*rnd(1,5)+rnd(-1,2)),rnd(.025,.075),d.c,d.id,0,1.4);
    if(d.kind===1){if(Math.random()<.3)sfx('splish',rnd(.8,1.3));heat=Math.min(1,heat+(fever>0?0:.0017));wob.v+=.05;}}
  const wob={x:0,v:0};
  function burst(b){b.dead=true;sfx('sploosh');sfx('pop',.8);stage.kick(.16);const p=b.g.position;lens([b.c,PAINTS[(b.id+2)%7][1]],10,1.15);sparks.burst(p,34,{speed:9,size:.7,life:1});petals.pop(p,34,{speed:7,up:7});
    inv.copy(egg.matrixWorld).invert();const c=v.copy(p).applyMatrix4(inv).clone();ontoEgg(c);paint.splat(c,b.c,.3,{spike:1.3,force:1.4,id:b.id});for(let i=0;i<20;i++){const q=c.clone().add(v2.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(rnd(.15,.5)));ontoEgg(q);const o=Math.random()<.28,id=o?(b.id+2)%7:b.id;later(.02+i*.012,()=>paint.splat(q,PAINTS[id][1],rnd(.05,.15),{spike:1.3,id}));}
    for(let i=0;i<70;i++)drop(p,S.set(rnd(-1,1),rnd(-.6,1.1),rnd(-1,1)).normalize().multiplyScalar(rnd(3,12)),rnd(.05,.2),b.c,b.id,2,2);if(fever<=0)heat=Math.min(1,heat+.2);wob.v+=2.4;later(1.6,()=>state==='spray'&&toast('べちゃーっ！','gold'),0);b.scr=1;}
  const later=(d,f)=>jobs.push({t:now()+d,f}),jobs=[];
  /* ---------- シール ---------- */
  const place=(d,anim=true)=>{d.o=stickers.length;const m=makeSticker(d);shell.add(m);stickers.push(m);if(anim){m.userData.anim=0;m.userData.peel=1;m.userData.pop=1.35;m.userData.shape();}return m;};
  const front=()=>{ // いま まん前に見えている 場所
    ray.setFromCamera(v2.set(0,lookY(),0),camera);return pickEgg()??{u:.5,v:.5};};
  const lookY=()=>{v.copy(egg.position).project(camera);return v.y;};
  function pickEgg(){proxy.visible=true;const h=ray.intersectObject(proxy)[0];proxy.visible=false;if(!h)return null;inv.copy(egg.matrixWorld).invert();const q=ontoEgg(h.point.clone().applyMatrix4(inv)),[u,w]=eggUV(q);return {u,v:clamp(w,.03,.97),p:h.point};}
  function pickSticker(){proxy.visible=true;const e=ray.intersectObject(proxy)[0];proxy.visible=false;const L=ray.intersectObjects(stickers.filter(m=>m.userData.d.b===undefined)).filter(h=>!e||h.distance<e.distance+.6);
    // 絵の 透明な所は つかまない（白い ふちの 少し外まで）
    const ok=L.filter(h=>{const m=h.object.userData.d,a=(h.uv.x*8%1-.5)*2,b=(h.uv.y*4%1-.5)*2;return a*a+b*b<.98;}).sort((a,b)=>stickers.indexOf(b.object)-stickers.indexOf(a.object));if(ok[0])return ok[0].object;
    if(e){inv.copy(egg.matrixWorld).invert();const y=e.point.clone().applyMatrix4(inv).y,x=e.point.clone().applyMatrix4(inv).x;return stickers.filter(m=>{const d=m.userData.d;return d.b!==undefined&&Math.abs(y-((d.v-.5)*1.9*.66+Math.sin(d.r)*.32*x))<d.s*.62;}).at(-1);}}
  const setPt=e=>v2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,0);
  const box=el('div','selbox','<button class="h rot" aria-label="大きさと向き"><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 0 1 12-5l2 2m0-5v5h-5M19 12a7 7 0 0 1-12 5l-2-2m0 5v-5h5"/></svg></button><button class="h del" aria-label="はがす"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>');root.append(box);
  const select=m=>{sel=m;show(box,!!m);};
  const lift=(m,p)=>{m.userData.peel=p;m.userData.shape();};
  function stick(m,big=false){m.userData.anim=0;m.userData.peel=Math.max(.5,m.userData.peel);sfx('stick',rnd(.9,1.2));const d=m.userData.d;m.geometry.computeBoundingSphere();v.copy(m.geometry.boundingSphere.center).applyMatrix4(egg.matrixWorld);if(d.b!==undefined)v.set(0,v.y,ER*ES);later(.16,()=>{sparks.burst(v3.copy(v),big?16:10,{speed:3.4,size:.42,life:.7});});}
  function unstick(m){const i=stickers.indexOf(m);if(i<0)return;stickers.splice(i,1);m.removeFromParent();m.geometry.dispose();select(null);sfx('peel');}
  const tray=el('div','tray',`<div class="tabs"><button data-t="0" class="on">シール</button><button data-t="1">ぐるっと おび</button><button data-t="2">しあげ</button></div><div class="row"></div>`);root.append(tray);const row=tray.querySelector('.row');
  const done=el('button','big doneb','できた！');root.append(done);done.onclick=()=>{sfx('tap');reveal();};
  function fill(t){tray.querySelectorAll('.tabs button').forEach((b,i)=>b.classList.toggle('on',i===t));row.innerHTML='';row.scrollLeft=0;
    if(t===0)STICKERS.forEach(([,n],i)=>{const b=el('button','st');b.setAttribute('aria-label',n);b.append(stickerIcon(i));b.dataset.k=i;row.append(b);});
    if(t===1)BANDS.forEach(([,n],i)=>{const b=el('button','st bd');b.setAttribute('aria-label',n);b.append(bandIcon(i));b.dataset.b=i;row.append(b);});
    if(t===2)FINISH.forEach(([n],i)=>{const b=el('button','st fi f'+i+(i===finish?' on':''),`<i></i>${n}`);b.onclick=()=>{finish=i;setFinish(em,i);sfx('shine');em.userData.u.glow.value=.5;row.querySelectorAll('.fi').forEach((q,k)=>q.classList.toggle('on',k===i));sparks.burst(v.copy(egg.position).setZ(2.6),22,{speed:5,size:.6});};row.append(b);});}
  tray.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(b){fill(+b.dataset.t);sfx('tap');}};
  let press=null;const born=b=>b.dataset.k!==undefined?{k:+b.dataset.k,s:.15,r:rnd(-.18,.18)}:{b:+b.dataset.b,s:.115,r:0,v:.5,u:0};
  row.addEventListener('pointerdown',e=>{const b=e.target.closest('.st:not(.fi)');if(b)press={b,x:e.clientX,y:e.clientY,id:e.pointerId};});
  addEventListener('pointermove',e=>{if(!press||press.id!==e.pointerId)return;if(press.y-e.clientY>16&&press.y-e.clientY>Math.abs(e.clientX-press.x)*.7){const d=born(press.b);press=null;ray.setFromCamera(setPt(e),camera);const h=pickEgg()??front();if(d.b===undefined){d.u=h.u;d.v=h.v;}else d.v=h.v;const m=place(d,false);sfx('peel');select(m);drag={m,id:e.pointerId,mode:'move',fresh:true};lift(m,.45);try{stage.canvas.setPointerCapture(e.pointerId);}catch{}}});
  addEventListener('pointerup',e=>{if(press&&press.id===e.pointerId){const d=born(press.b);press=null;const h=front();if(d.b===undefined){const n=stickers.length%7;d.u=(h.u+[0,.05,-.05,.03,-.04,.07,-.07][n]+1)%1;d.v=clamp(h.v+[0,.08,.05,-.1,-.06,-.02,.1][n],.1,.9);}else d.v=clamp(h.v+(stickers.filter(m=>m.userData.d.b!==undefined).length%3-1)*.16,.15,.85);const m=place(d);sfx('peel');select(m);later(.12,()=>stick(m));}});addEventListener('pointercancel',()=>press=null);
  box.querySelector('.del').onclick=()=>sel&&unstick(sel);
  const mid=m=>{const d=m.userData.d;if(d.b!==undefined)v.set(0,(d.v-.5)*1.9*.66*ES+egg.position.y,ER*ES);else{v.copy(m.geometry.boundingSphere.center).applyMatrix4(egg.matrixWorld);}v.project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];};
  {const r=box.querySelector('.rot');let s0=null;r.addEventListener('pointerdown',e=>{if(!sel)return;r.setPointerCapture(e.pointerId);const [x,y]=mid(sel),d=sel.userData.d;s0={x,y,l:Math.max(20,Math.hypot(e.clientX-x,e.clientY-y)),a:Math.atan2(e.clientY-y,e.clientX-x),s:d.s,r:d.r};e.stopPropagation();});r.addEventListener('pointermove',e=>{if(!s0||!sel)return;const d=sel.userData.d,a=Math.atan2(e.clientY-s0.y,e.clientX-s0.x);d.s=clamp(s0.s*Math.hypot(e.clientX-s0.x,e.clientY-s0.y)/s0.l,d.b===undefined?.055:.05,d.b===undefined?.42:.26);d.r=s0.r-(a-s0.a);sel.userData.shape();});for(const n of ['pointerup','pointercancel'])r.addEventListener(n,()=>{if(s0&&sel)stick(sel);s0=null;});}
  /* ---------- 指 ---------- */
  const cv=stage.canvas,pts=new Map();let pid=null,pinch=null;const setAim=e=>{aim.set(e.clientX/innerWidth*2-1,1-(e.clientY-(e.pointerType==='mouse'?0:58))/innerHeight*2);};
  cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId);}catch{}
    if(state==='spray'){pid=e.pointerId;fire=true;setAim(e);}
    if(state==='deco'){if(pts.size===2&&sel){const [a,b]=[...pts.values()],d=sel.userData.d;pinch={l:Math.hypot(a[0]-b[0],a[1]-b[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0]),s:d.s,r:d.r};drag=null;return;}ray.setFromCamera(setPt(e),camera);const m=pickSticker();if(m){select(m);drag={m,id:e.pointerId,mode:'move'};sfx('peel');lift(m,.35);const i=stickers.indexOf(m);stickers.push(...stickers.splice(i,1));stickers.forEach((q,k)=>{q.userData.d.o=k;});}else{select(null);drag={id:e.pointerId,mode:'turn',x:e.clientX,y:e.clientY};}}
    if(state==='reveal')drag={id:e.pointerId,mode:'turn',x:e.clientX,y:e.clientY};});
  cv.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);if(state==='spray'){if(e.pointerId===pid||e.pointerType==='mouse')setAim(e);return;}
    if(pinch&&pts.size===2&&sel){const [a,b]=[...pts.values()],d=sel.userData.d;d.s=clamp(pinch.s*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.l,.055,d.b===undefined?.42:.26);d.r=pinch.r-(Math.atan2(b[1]-a[1],b[0]-a[0])-pinch.a);sel.userData.shape();return;}
    if(!drag||drag.id!==e.pointerId)return;if(drag.mode==='turn'){const k=6.4/Math.min(innerWidth,520);yawV=(e.clientX-drag.x)*k*30*.5;yaw+=(e.clientX-drag.x)*k;pitch=clamp(pitch+(e.clientY-drag.y)*k*.6,-.85,.85);drag.x=e.clientX;drag.y=e.clientY;}
    else{const o={clientX:e.clientX,clientY:e.clientY-(e.pointerType==='mouse'?0:26)};ray.setFromCamera(setPt(o),camera);const h=pickEgg();if(h){const d=drag.m.userData.d;d.v=h.v;if(d.b===undefined)d.u=h.u;else d.v=clamp(h.v,.12,.88);drag.m.userData.shape();}
      const x=e.clientX/innerWidth;drag.edge=x<.14?1:x>.86?-1:0;drag.last=o;}});
  for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{pts.delete(e.pointerId);if(e.pointerId===pid){pid=null;fire=false;}if(pinch&&pts.size<2){pinch=null;if(sel)stick(sel);}if(drag?.id===e.pointerId){if(drag.mode==='move')stick(drag.m,drag.fresh);drag=null;}});
  cv.addEventListener('wheel',e=>{if(state==='deco'&&sel){const d=sel.userData.d;d.s=clamp(d.s*(1-e.deltaY*.001),.055,.42);sel.userData.shape();}},{passive:true});
  /* ---------- 場面 ---------- */
  function play(){state='spray';show(pal,true);show(side,true);show(hud.firstChild,true);tune?.stop();tune=playTune('paint');hint('たまごを ゆびで なぞってね！<br>はしっこを ねらうと くるっと まわるよ',4200);}
  // 100%に なったら: きらきらと、つぎの ボタンが ぽわん。画面は 止めない（ぬりつづけても よい）。文の 案内は はじめの 1回だけ
  function allDone(){next.classList.add('call');if(save.get().sawFull)return;save.set({sawFull:1});later(1.2,()=>{if(state==='spray')hint('ぜんぶ ぬれたよ！ 気に入ったら<br><b>「つぎは シール」</b>を おしてね',6500);});}
  function toDeco(){state='deco';next.classList.remove('call');root.classList.add('deco');fire=false;fever=0;show(pal,false);show(side,false);show(next,false);show(feverBar,false);show(hud.firstChild,false);tune?.stop(.8);tune=playTune('deco');shower.set(0);fill(0);show(tray,true);show(done,true);em.userData.u.glow.value=.35;sfx('shine');sparks.burst(v.copy(egg.position).setZ(3),40,{speed:7,size:.7});pitch=0;hint('シールを タップか うえに ひっぱってね<br>かざりおわったら 右上の「できた！」を おしてね',5200);}
  const tone=()=>{const t=paint.tally(),L=Object.entries(t).sort((a,b)=>b[1]-a[1]);return L;};
  function naming(){const L=tone(),used=[...new Set(stickers.filter(m=>m.userData.d.k!==undefined).map(m=>m.userData.d.k))],count={};stickers.forEach(m=>{const k=m.userData.d.k;if(k!==undefined)count[k]=(count[k]??0)+1;});const topS=Object.entries(count).sort((a,b)=>b[1]-a[1])[0]?.[0];
    const mix={'0':'いちごみるく','1':'みかんゼリー','2':'レモンケーキ','3':'わかばの はら','4':'はれた おそら','5':'ブルーベリー','6':'すみれの ゆめ','7':'ミルクの くも','0-6':'ゆうやけ すみれ','0-2':'ピーチソーダ','2-3':'なのはな ばたけ','3-4':'はるの こみち','4-6':'よあけの おそら','0-4':'わたあめ','1-2':'おひさま','4-5':'うみの ソーダ','5-6':'ほしぞら','0-7':'さくらもち','0-1':'トロピカル','0-3':'チューリップ','4-7':'わたぐも'};
    const a=L[0]?.[0],b=L[1]&&L[1][1]>L[0][1]*.45?L[1][0]:null;let n=L.length>=5&&L[4][1]>.05?pick(['レインボーフェス','にじいろ カーニバル']):b!==null?(mix[[a,b].map(Number).sort().join('-')]??mix[a]):mix[a]??'まっしろ';if(topS!==undefined&&Math.random()<.75)n+='と '+STICKERS[topS][1];return n+'の たまご';}
  async function reveal(){
    state='reveal';root.classList.remove('deco');select(null);show(tray,false);show(done,false);tune?.stop(.5);yawV=0;revealT=0;rays.visible=true;sfx('gust');stickers.forEach(m=>{m.userData.anim=undefined;lift(m,0);});
    const name=naming();const blob=await bakeEgg(renderer,paint,stickers.length?bakeScene(stickers):null),id=Date.now(),tally=paint.tally();saved={id,name,finish,tally,date:new Date().toISOString().slice(0,10),stickers:stickers.length,tex:blob};let kept=true;try{await eggs.put(saved);save.set({eggs:(save.get().eggs??0)+1,lastEgg:id});}catch(e){console.warn(e);kept=false;}
    await wait(900);sfx('win');sfx('sploosh',1.4);tune=playTune('paint');stage.kick(.12);for(const x of [-3,0,3])petals.pop(v.set(x,1.5,2.5),75,{speed:7,up:13,size:.2,life:6});sparks.burst(egg.position,110,{speed:13,size:1,life:1.5});toast(name,'gold name');for(let i=0;i<170;i++){const a=rnd(7),d=rnd(3.4,9.5);later(d*.13,()=>{const x=Math.cos(a)*d,z=Math.sin(a)*d*.8;if(z<4.5)flower(x,z,pick(BLOOM),wind.t.value,rnd(1,1.6));});}
    await wait(3000);if(state!=='reveal')return;const c=el('div','sheet result egg',`<h1>${name}</h1><p>${kept?'たまごの たなに かざったよ！':'この まどでは ほぞんが できないみたい。しゃしんで のこしてね'}</p><button class="big again">もうひとつ つくる</button><div class="two"><button class="sub pic">しゃしん</button><button class="sub go">${kept?'たなを みる':'もどる'}</button></div>`);root.append(c);requestAnimationFrame(()=>c.classList.add('on'));
    c.querySelector('.again').onclick=()=>{sfx('tap');c.remove();again();};c.querySelector('.go').onclick=()=>{location.href=kept?'./?play=shelf'+(query.has('back')?'&back='+query.get('back'):''):HOME();};c.querySelector('.pic').onclick=()=>photo(name);
  }
  function again(){tune?.stop();stickers.splice(0).forEach(m=>{m.removeFromParent();m.geometry.dispose();});paint.clear();finish=0;setFinish(em,0);shown=-1;milestone=0;heat=0;rays.visible=false;pickColor(Math.random()*7|0);play();}
  function photo(name){stage.render();const s=cv,W=1080,H=Math.min(1500,Math.round(W*s.height/s.width)),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),k=W/s.width;x.drawImage(s,0,-(s.height*k-H)*.38,W,s.height*k);x.strokeStyle='#fffaf0';x.lineWidth=44;x.strokeRect(22,22,W-44,H-44);for(let i=0;i<9;i++)for(const y of [22,H-22]){x.fillStyle=['#f79bb6','#ffd45e','#9ad3a0','#b9a2e6'][i%4];x.beginPath();x.arc(W*(i+.5)/9,y,11,0,7);x.fill();}
    let f=66;x.textAlign='center';do{x.font=`900 ${f}px "Hiragino Maru Gothic ProN",sans-serif`;f-=3;}while(x.measureText(name).width>W-130);x.lineJoin='round';x.lineWidth=16;x.strokeStyle='#e85f8b';x.strokeText(name,W/2,H-86);x.fillStyle='#fff';x.fillText(name,W/2,H-86);x.font='800 28px "Hiragino Maru Gothic ProN",sans-serif';x.lineWidth=8;x.strokeText('うさぽん村のイースター',W/2,H-46);x.fillText('うさぽん村のイースター',W/2,H-46);sfx('shine');
    c.toBlob(async b=>{const file=new File([b],'easter-egg.jpg',{type:'image/jpeg'});try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}}catch(e){if(e.name==='AbortError')return;}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);},'image/jpeg',.92);}
  /* ---------- まいフレーム ---------- */
  const camP=new T.Vector3(0,5,17),camT=new T.Vector3(0,3,0),wantP=new T.Vector3(),wantT=new T.Vector3();
  stage.start((dt,t)=>{
    wind.t.value=t;sky.userData.t.value=t;wind.gust.value=damp(wind.gust.value,state==='reveal'?1:.2,2,dt);for(let i=jobs.length-1;i>=0;i--)if(jobs[i].t<=t){const f=jobs[i].f;jobs.splice(i,1);f();}
    const P=stage.portrait,run=state==='spray',u=em.userData.u;u.glow.value=damp(u.glow.value,0,3,dt);
    if(window.__auto&&run){demo+=dt;fire=true;aim.set(Math.sin(demo*1.9)*.62,.18+Math.sin(demo*.73)*.38);if((demo*.8|0)!==(demo-dt)*.8|0)pickColor((demo*.8|0)%7);}
    aimS.x=damp(aimS.x,aim.x,26,dt);aimS.y=damp(aimS.y,aim.y,26,dt);
    // ねらい: ふうせん → たまご → 地面
    if(run){ray.setFromCamera(aimS,camera);let b=null;for(const x of balloons)if(!x.dead&&ray.ray.distanceToPoint(x.g.position)<.95)b=x;if(b)v.copy(b.g.position);else{const h=pickEgg();if(h)v.copy(h.p);else{const o=ray.ray.origin,d=ray.ray.direction,k=d.y<-.02?Math.min(46,-o.y/d.y):40;v.copy(o).addScaledVector(d,k);if(v.z>-3&&k<40)v.z=Math.min(v.z,2);}}target.lerp(v,1-Math.exp(-30*dt));}
    // たまごの まわりかた
    if(run){v.copy(egg.position).project(camera);const w=P?.72:.42,dx=clamp((aimS.x-v.x)/w,-1.2,1.2),dy=clamp((aimS.y-v.y)/.45,-1,1),s=Math.abs(dx)<.28?0:(Math.abs(dx)-.28)*Math.sign(dx);yawV=damp(yawV,fire?-s*2.3+.16:.22,5,dt);pitch=damp(pitch,fire?dy*.62:0,3,dt);}
    else if(state==='deco'){yawV=damp(yawV,0,drag?20:2.6,dt);if(drag?.mode==='move'&&drag.edge){yaw+=drag.edge*dt*1.5;ray.setFromCamera(setPt(drag.last),camera);const h=pickEgg(),d=drag.m.userData.d;if(h&&d.b===undefined){d.u=h.u;d.v=h.v;drag.m.userData.shape();}}}
    else if(state==='reveal'){yawV=damp(yawV,drag?0:revealT<2.4?5.4*Math.exp(-revealT*1.1)+.45:.45,3,dt);pitch=damp(pitch,.06*Math.sin(t*.8),2,dt);}
    else yawV=damp(yawV,.35,2,dt);
    yaw+=yawV*dt*(state==='deco'&&drag?0:1);wob.v+=(-wob.x*150-wob.v*9)*dt;wob.x+=wob.v*dt;wob.x=clamp(wob.x,-.3,.3);
    egg.rotation.set(pitch,yaw,0,'XYZ');egg.scale.set(ES*(1+wob.x*.045),ES*(1-wob.x*.045),ES*(1+wob.x*.045));if(state==='reveal'){revealT+=dt;egg.position.y=damp(egg.position.y,BASE+EH*ES+.5+.12*Math.sin(t*1.6),2,dt);}else egg.position.y=damp(egg.position.y,BASE+EH*ES-.18,4,dt);
    egg.updateMatrixWorld(true);
    // うつ
    recoil=damp(recoil,run&&fire?.6+.4*Math.sin(t*46):0,14,dt);shower.set(run&&fire?1:0,fever>0?1.4:.5+nozzle*.3);
    if(run&&fire){gun.updateMatrixWorld(true);cool-=dt;let n=0;while(cool<0&&n++<4){cool+=.03;shoot();}}else cool=0;
    if(fever>0){fever-=dt;const c=hue(t*.9);tankM.color.set(c);tankM.emissive.set(c);if(fever<=0){pickColor(cid);}heat=Math.max(0,fever/7);}else if(run&&heat>=1){fever=7;sfx('fever');toast('にじいろ フィーバー！','rain');stage.kick(.12);sparks.burst(gun.position,40,{speed:7,size:.7});lens([0xff7fa8,0xffd95e,0x7fd2f5,0xb99cf5],9);}
    feverBar.style.setProperty('--v',heat);show(feverBar,run&&(heat>.02));feverBar.classList.toggle('max',fever>0);
    // ふうせん
    if(run){nextBal-=dt;if(nextBal<0&&balloons.length<2){balloon();nextBal=rnd(5,7.5);if(!save.get().sawBalloon){save.set({sawBalloon:1});hint('絵の具ふうせんだ！ うって われたら…？');}}}
    for(let i=balloons.length-1;i>=0;i--){const b=balloons[i];b.t+=dt;const q=b.t/b.dur,w=P?4.3:7.5;if(b.dead||q>1||!run&&b.t>.1&&state!=='menu'){b.g.removeFromParent();balloons.splice(i,1);continue;}b.g.position.set(b.side*w*(1-2*q),b.y+Math.sin(b.t*1.8)*.45,3.6);b.g.rotation.z=Math.sin(b.t*1.8)*.12;b.wg.forEach((h,k)=>h.rotation.y=(k?1:-1)*Math.sin(b.t*22)*.75);}
    // つぶ
    inv.copy(egg.matrixWorld).invert();let n=0;for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;d.v.y-=GRAV*dt;d.p.addScaledVector(d.v,dt);let gone=d.t>d.life;
      if(!gone&&d.kind){if(d.kind===1)for(const b of balloons)if(!b.dead&&d.p.distanceToSquared(b.g.position)<.72){burst(b);gone=true;break;}
        if(!gone&&d.p.distanceToSquared(egg.position)<12.5){v.copy(d.p).applyMatrix4(inv);const y=v.y/EH;if(Math.abs(y)<1&&Math.hypot(v.x,v.z)<ER*Math.sqrt(1-y*y)*(1-PEAR*y)){hit(d,v.clone());gone=true;}}}
      if(!gone){const g=ground(d.p.x,d.p.z);if(d.p.y<g+d.r*.2){gone=true;const far=Math.hypot(d.p.x,d.p.z);if(d.r>.05&&Math.random()<(d.kind?.35:.22)&&d.p.z<8)puddle.add(d.p.x,g,d.p.z,d.r*rnd(1.6,3.2)*(d.p.z<-10?1.8:1),d.c);
          if(far>2.6&&d.r>.045&&Math.random()<(d.kind?.2:.08)&&d.p.z<7&&d.p.z>-40){flower(d.p.x,d.p.z,C.set(d.c).lerp(v2.set?new T.Color(1,1,1):C,.12).getHex(),wind.t.value+rnd(.1,.4));if(Math.random()<.2)sfx('bloom',rnd(.9,1.2));}}}
      if(gone)drops.splice(i,1);}
    for(const d of drops){const s=d.v.length(),k=clamp(s*.055,0,1.6);Q.setFromUnitVectors(UP,v.copy(d.v).multiplyScalar(1/(s||1)));M.compose(d.p,Q,S.set(d.r*(1-k*.24),d.r*(1+k),d.r*(1-k*.24)));dropM.setMatrixAt(n,M);dropM.setColorAt(n++,C.set(d.c));}dropM.count=n;dropM.instanceMatrix.needsUpdate=dropM.instanceColor.needsUpdate=true;
    // したたり
    if(paint.busy&&run){drip-=dt;if(drip<0){drip=.12;let i=Math.random()*48|0,c=paint.cells[(Math.random()*4|0)*48+i];if(c){const a=(i+.5)/48*Math.PI*2+yaw;v.set(Math.sin(a)*1.05,egg.position.y-2.55,Math.cos(a)*1.05);drop(v,S.set(0,-.3,0),rnd(.05,.11),PAINTS[c-1]?.[1]??0xffffff,0,0,2);}}}
    paint.update(dt,2);u.P.value=paint.texture;puddle.update(dt);sparks.update(dt);petals.update(dt,.5);if(Math.random()<dt*2.2)petals.add(v.set(rnd(-7,5),rnd(6,9),rnd(-6,4)),S.set(rnd(.2,1),-.3,rnd(-.3,.3)),{s:.13,life:8,c:pick([0xffc6d6,0xffe1ea,0xffffff])});
    if(run){const c=Math.min(100,Math.round(paint.cover()*106));if(c!==shown){shown=c;pct.firstChild.nodeValue=c;bar.style.transform=`scaleX(${c/100})`;show(next,c>=25);for(const [m,w] of [[50,'はんぶん ぬれた！'],[80,'カラフル〜！'],[100,'ぜんぶ ぬれた！！']])if(c>=m&&milestone<m){milestone=m;toast(w,m===100?'rain':'gold');sfx(m===100?'win':'gem');petals.pop(v.set(0,6.4,1.5),m===100?130:50,{speed:8,up:8});if(m===100)sparks.burst(egg.position,80,{speed:12,size:.9,life:1.3}),allDone();}}}
    // シールの うごき
    for(const m of stickers){const q=m.userData;if(q.anim===undefined)continue;q.anim+=dt;const a=clamp(q.anim/.34);q.peel=(1-a)*(1-a)*Math.max(q.peel,.0001)*(a<1?1:0);q.pop=1+(.28*(1-a)+.1*Math.sin(a*Math.PI*2)*(1-a));if(a>=1){q.anim=undefined;q.peel=0;q.pop=1;}q.shape();}
    if(sel&&state==='deco'){const [x,y]=mid(sel),d=sel.userData.d,r=clamp(d.s*ES*innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*camera.position.distanceTo(egg.position))*1.12,34,innerWidth*.42);box.style.transform=`translate(${x}px,${y}px)`;box.style.setProperty('--r',(d.b===undefined?r:Math.min(innerWidth*.4,150))+'px');}
    rays.material.uniforms.t.value=t;rays.material.uniforms.k.value=damp(rays.material.uniforms.k.value,state==='reveal'?.4:0,2,dt);rays.position.y=egg.position.y;rays.lookAt(camera.position);
    // ピヨ
    const px=P?-1.05:-2.6,pz=P?6.1:5.6;if(state==='reveal'){me.root.position.x=damp(me.root.position.x,P?-1.75:-3.4,3,dt);me.root.position.z=damp(me.root.position.z,3.5,3,dt);me.root.rotation.y=damp(me.root.rotation.y,.35,4,dt);me.cheer(dt);gun.visible=false;}
    else if(state==='deco'){me.root.position.x=damp(me.root.position.x,P?-2.55:-4,3,dt);me.root.position.z=damp(me.root.position.z,1.9,3,dt);me.root.rotation.y=damp(me.root.rotation.y,.95,4,dt);me.idle(dt);gun.visible=false;}
    else{gun.visible=true;me.root.position.set(px,0,pz);if(state==='menu'){me.root.rotation.y=.35;me.idle(dt);me.wings(.1,.55+.2*Math.sin(t*6));gun.position.set(px+.95,.55,pz+.35);gun.rotation.set(-.25,.9,0);gun.scale.setScalar(1.2);}
      else{const o=v.set(px,.9,pz),d=v2.copy(target).sub(o).normalize(),y=Math.atan2(d.x,d.z),cur=me.root.rotation.y;let e=y-cur;e-=Math.round(e/6.2832)*6.2832;me.root.rotation.y=cur+e*(1-Math.exp(-12*dt));gun.position.set(px+Math.sin(y)*.74+Math.cos(y)*-.34,.95+d.y*.25-recoil*.03,pz+Math.cos(y)*.74+.34*Math.sin(y)+recoil*.1);gun.lookAt(v3.copy(gun.position).add(d));gun.scale.setScalar(1.3+.04*recoil);me.t+=dt;me.wings(.32,.32,1.15+d.y*.4);me.head(-d.y*.3,0,Math.sin(me.t*3)*.04);me.squash(.02*Math.sin(me.t*7)+recoil*.05);}}
    // カメラ
    if(state==='menu'){wantP.set(Math.sin(t*.25)*1.2,3.1,P?15.6:13.5);wantT.set(P?0:1.4,P?1.0:2.6,0);}
    else if(run){wantP.set(aimS.x*.5,4.5+aimS.y*.3,P?15.2:13.6);wantT.set(aimS.x*.22,P?2.35:3.1,0);}
    else if(state==='deco'){wantP.set(0,4.2,P?12.9:11.6);wantT.set(0,P?2.3:2.8,0);}
    else{const a=Math.sin(revealT*.3)*.3;wantP.set(Math.sin(a)*14,P?3.4:3.7,Math.cos(a)*(P?15.6:12.6));wantT.set(0,P?1.7:3,0);}
    const k=1-Math.exp(-(state==='spray'?5:2.6)*dt);camP.lerp(wantP,k);camT.lerp(wantT,k);camera.position.copy(camP);camera.lookAt(camT);
  });
  camP.set(0,3.1,18);window.V={stage,play,toDeco,reveal,place,stick,fill,paint,stickers,egg,drops,balloon,burst,balloons,later,get state(){return state;},set nozzle(i){setNoz(i);},pickColor,set yaw(v){yaw=v;},set heat(v){heat=v;},select,setFinish:i=>{finish=i;setFinish(em,i);}};
  if(!query.has('auto'))intro('paint').then(play);
}
