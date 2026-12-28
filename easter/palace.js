// お城の中「ねむる温室に 春の光を」。クリスタルで 光を とどける → たまごが ぱかっ → お花の おひめさま → すべり台 → どぼーん → ティーパーティー。
import {T,springStage,SPRING,makePiyo,merge,tint,createSparks,createPetals,petalGeo,glowTex,mat,clamp,lerp,smooth,damp,rnd,pick,coarse,calm,save,query} from './kit.js';
import {audio,sfx,playTune} from './audio.js';
import {el,root,topBar,toast,hint,wait,HOME} from './ui.js';
import {intro} from './howto.js';
import {dressMe,putOn,gain} from './outfits.js';
import {buildHall,wake,wakeOrb,resetWake,updateWake,bloomNear,bloomUpTo,resetFlowers,U,bigFlower,wall,R} from './hall.js';
import {buildSlide,at,LEN,HALF} from './slide.js';
import {buildParty} from './tea-party.js';
import {crystalEgg,gem,beam,TINTS} from './crystal.js';
import {windPetals} from './dandelion.js';
import {buildStroll} from './stroll.js';
import {buildRainbow} from './rainbow.js';
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),FLOOR=[1.15,12.2,23.2],EGG=V3(0,27.6,-7.4);
// つぼみ [向き, 高さ, 色]。3だん目は たまごへ 光を おくる クリスタル
const BUDS=[[[-.62,4.0,0xff9dc0],[.7,6.3,0xffd66e],[.02,8.7,0xc3a8ff]],[[.98,14.6,0xffb08f],[-.95,16.9,0x9fd8fb],[-.12,19.4,0xff9dc0]],[[-.86,26.4,0xff9dc8],[.86,27.6,0xffdc7a],[.0,34.2,0x9fd6ff]]];
export default async function(){
  const stage=springStage({fov:60,far:420,env:.62}),{scene,camera}=stage;
  const hemi=new T.HemisphereLight(0xf4f7ff,0xffe6dc,.6),key=new T.DirectionalLight(0xffeecf,.6),fill=new T.DirectionalLight(0xffeef6,.5);key.position.set(-6,14,8);fill.position.set(7,5,6);scene.add(hemi,key,fill);
  const H=buildHall(scene),v=V3(),v2=V3(),v3=V3(),Q=new T.Quaternion(),Y=V3(0,1,0);
  /* ---------- 花の エレベーター ---------- */
  const lift=new T.Group(),pad=bigFlower(0xffa9c8,1.75,{layers:[[10,1.05,1.38],[9,.86,1.2],[8,.62,1.05]]});pad.userData.open(1);{const c=new T.Mesh(new T.CylinderGeometry(.72,.6,.3,32),wake(mat(0xffd76a,.7),'',{glow:.18}));c.position.y=.18;lift.add(pad,c);}scene.add(lift);
  const stem=new T.Mesh(new T.CylinderGeometry(.2,.32,1,12),wake(mat(0xa3cf95,.65),'',{glow:.04}));scene.add(stem);
  const cry=gem(.46);scene.add(cry);
  /* ---------- つぼみ ---------- */
  const glow=glowTex(),halo=(c,s)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glow,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));m.scale.setScalar(s);m.renderOrder=4;scene.add(m);return m;};
  const buds=BUDS.map((row,f)=>row.map(([a,y,c])=>{const top=y>31,p=top?wall(a,y,R*.86):wall(a,y),n=wall(a,0,-1);if(top)n.y=-.35;n.normalize();const o=f<2?bigFlower(c,1.75):gem(.66,c);o.position.copy(p);if(f<2)o.quaternion.setFromUnitVectors(Y,n);scene.add(o);return {o,p,n,c,f,fill:0,on:false,k:0,v:0,h:halo(c,3.4)};}));
  // 1・2階の つぼみは、まいかい ちがう 柱の つたの 中に かくれる（さいしょの 1つだけ まんなかの 近く）
  const PIL=[-1.31,-.785,-.26,.26,.785,1.31],mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
  function hideBuds(){for(let f=0;f<2;f++){const far=mix([0,5]),mid=mix([1,4]),spot=f?[mix([2,3])[0],mid[0],far[0]]:[2,mid[0],far[0]],hs=f?mix([14.8,17,19.2]):[4.6,...mix([5.4,8.3])];buds[f].forEach((b,i)=>{const a=PIL[spot[i]]+rnd(-.09,.09);b.p.copy(wall(a,hs[i]+rnd(-.3,.3),10.95));b.n.copy(wall(a,0,-1)).normalize();b.o.position.copy(b.p);b.o.quaternion.setFromUnitVectors(Y,b.n);});}}
  const egg=crystalEgg();egg.g.position.copy(EGG);scene.add(egg.g);
  /* ---------- 光 ---------- */
  const inB=beam(.34,0xfff0c4),outB=beam(.2,0xfff3cf,1.9),cols=TINTS.map(c=>beam(.16,c,1.5));for(const b of [inB,outB,...cols])scene.add(b.m);
  const spot=halo(0xffe9ae,4.2),star=halo(0xffffff,2.4);spot.material.opacity=star.material.opacity=0;
  const sparks=createSparks(scene,{max:620}),petals=createPetals(scene,coarse?420:620),drift=windPetals(petalGeo(),coarse?110:180,26);scene.add(drift);
  /* ---------- すべり台・花びらプール・パーティー ---------- */
  const slide=buildSlide(scene);
  const pool=(()=>{const n=coarse?1700:2300,g=petalGeo();g.rotateX(-Math.PI/2);const m=new T.InstancedMesh(g,wake(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.6}),'',{glow:.22}),n),k=m.material.onBeforeCompile,u={uP:{value:new T.Vector4(0,0,0,0)}};m.material.onBeforeCompile=s=>{k(s);Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uP;uniform float wT;').replace('#include <project_vertex>',`{vec3 o=instanceMatrix[3].xyz;float d=length(o.xz-uP.xy);float w=.04*sin(wT*1.3+o.x*1.5+o.z);float a=uP.z;w+=uP.w*(.75*sin(d*2.2-a*8.)*exp(-a*1.5)*smoothstep(a*5.,a*5.-2.5,d)-1.*exp(-d*d*.9)*exp(-a*2.8));transformed.y+=w/max(.05,length(instanceMatrix[1].xyz));}\n#include <project_vertex>`);};m.material.customProgramCacheKey=()=>'pool';
    const o=new T.Object3D(),c=new T.Color();for(let i=0;i<n;i++){const a=i*2.39996,r=5.42*Math.sqrt((i+.5)/n);o.position.set(Math.cos(a)*r,.74+rnd(-.05,.09),Math.sin(a)*r);o.rotation.set(rnd(-.35,.35),rnd(7),rnd(-.35,.35));o.scale.setScalar(rnd(.25,.4));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(pick([0xffb8d0,0xffd3e0,0xffffff,0xffa6c4,0xffe6a8,0xdccbff])));}m.frustumCulled=false;scene.add(m);const base=new T.Mesh(new T.CircleGeometry(5.5,48),wake(mat(0xffc6d8,.9),'',{glow:.1}));base.rotation.x=-Math.PI/2;base.position.y=.62;scene.add(base);return u;})();
  const [me,hime]=await Promise.all([makePiyo({height:1.35}),makePiyo({height:1.3})]);dressMe(me);putOn(hime,'fairy-hime');scene.add(me.root,hime.root);hime.root.visible=false;me.root.rotation.order=hime.root.rotation.order='YXZ';
  const party=await buildParty({stage,scene,sparks,petals,lift,save});
  const bow=buildRainbow(scene);
  // すべり台の 下の 出口の お花
  const spout=bigFlower(0xffd66e,1.5,{layers:[[10,1,1.5],[9,.8,1.36]],core:false});spout.userData.open(1);{const a=at(LEN*.8);spout.position.copy(a.p).addScaledVector(a.n,.55);spout.quaternion.setFromUnitVectors(Y,a.t);}spout.visible=false;scene.add(spout);
  /* すべり台の とちゅうの 光のつぶ・花のわ */
  const drops=[],rings=[];{const st=(R0,z,c)=>{const h=new T.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,q=i%2?R0*.56:R0;h[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}h.closePath();const e=new T.ExtrudeGeometry(h,{depth:.03,bevelEnabled:true,bevelThickness:.03,bevelSize:.05,bevelSegments:2});e.translate(0,0,z);return tint(e,c);};
    const g=merge([st(.36,-.08,0xffffff),st(.27,0,0xffb300),st(.13,.06,0xffe46b)]),sm=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});for(let i=0;i<58;i++){const d=14+i*(LEN-30)/58,f=Math.sin(i*.42)*.95,m=new T.Mesh(g,sm);const a=at(d);m.position.copy(a.p).addScaledVector(a.s,Math.sin(f)*(HALF-.45)).addScaledVector(a.n,HALF-Math.cos(f)*(HALF-.45));m.visible=false;scene.add(m);drops.push({m,d,f,got:0});}
    for(let i=0;i<5;i++){const d=LEN*(.16+i*.165),a=at(d),m=new T.Group(),t=new T.Mesh(new T.TorusGeometry(1.75,.1,8,44),new T.MeshStandardMaterial({color:[0xff9fc4,0xffdc7a,0xb6e59f,0x9fdcf8,0xc9b4ff][i],emissive:0xffffff,emissiveIntensity:.2,roughness:.4}));m.add(t);for(let k=0;k<14;k++){const f=bigFlower([0xffffff,0xffb3cd,0xffe28a][k%3],.36,{layers:[[6,1,1.2]],core:true}),q=k/14*Math.PI*2;f.userData.open(1);f.position.set(Math.cos(q)*1.75,Math.sin(q)*1.75,.1);f.rotation.x=Math.PI/2;m.add(f);}m.position.copy(a.p).addScaledVector(a.n,1.05);m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a.s,a.n,a.t.clone().negate()));m.visible=false;scene.add(m);rings.push({m,d,hit:0});}}
  // たまごの うしろの 光
  const rays=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,k;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float s=pow(.5+.5*sin(a*9.+t*.5),3.)+pow(.5+.5*sin(a*14.-t*.7),4.);vec3 c=mix(vec3(1.,.72,.86),vec3(1.,.93,.66),.5+.5*sin(a*3.+t));gl_FragColor=vec4(c*(s*.45+.7*pow(max(0.,1.-r),2.))*pow(max(0.,1.-r),1.3)*k,1.);}'}));rays.scale.setScalar(19);rays.position.copy(EGG).add(V3(0,0,-1.6));rays.renderOrder=2;scene.add(rays);
  /* ---------- 画面 ---------- */
  const hud=topBar({title:'お城の 春の光'}),flash=el('div','flash'),edge=el('div','edgearrow','<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>');hud.innerHTML='<div class="meter light"><b>春の光</b><div class="lamps"></div></div><div class="meter grains"><b>ひかりの ほし</b><span>0<small> こ</small></span><div class="gauge"><s></s></div></div>';const grainE=hud.querySelector('.grains'),grainN=grainE.querySelector('span').firstChild,grainB=grainE.querySelector('s'),lamps=hud.querySelector('.lamps'),show=(e,on)=>e.classList.toggle('on',on);root.append(flash,edge);
  // 光が あたっている つぼみの まる と、さいしょの 1つを てらす スポットライト
  const marks=[0,1,2].map(()=>{const e=el('div','budmark','<i></i>');root.append(e);return e;}),stageL=el('div','budspot','<i></i><b>この つぼみに<br>光を 当ててね</b>');root.prepend(stageL);
  const boomFlash=()=>{flash.classList.remove('go');void flash.offsetWidth;flash.classList.add('go');};
  function drawLamps(){lamps.innerHTML=[0,1,2].map(i=>`<i class="${buds[floor][i].on?'on':''}" style="--c:#${BUDS[floor][i][2].toString(16)}"></i>`).join('');}
  let state='menu',floor=0,fy=FLOOR[0],T0=0,aim=0,pit=.1,aimT=0,pitT=.1,life=0,litK=0,tune=null,slow=1,d=0,vd=0,phi=0,phv=0,steer=0,boost=0,got=0,hd=0,dive=0,near=0,told=0,twinkle=0,talkBox=null;
  const C=V3(),dir=V3(),hit=V3(),camP=V3(),camT=V3(),wp=V3(),wt=V3(),sl=at(0),sl2=at(0),land=V3(1.5,.7,2.5),launch=V3();let camReady=false,camA=.25,camU=-.12,touch=null,charge=0,rush=0,teach=false,lost=0,lostT=0;const nd=new T.Vector2(),rc=new T.Raycaster();
  const cv=stage.canvas;let drag=null;
  cv.addEventListener('pointerdown',e=>{if(drag)return;drag={x:e.clientX,y:e.clientY,s:steer,id:e.pointerId};touch={x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId);}catch{}});
  cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const X=e.clientX-drag.x  ,k=1/Math.min(innerWidth,520);touch={x:e.clientX,y:e.clientY};if(state==='slide')steer=clamp(drag.s+X*k*3.4,-1.25,1.25);});
  for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(drag&&drag.id!==e.pointerId)return;drag=null;if(touch)touch.up=true;});
  addEventListener('keydown',e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!k)return;if(state==='light'){aimT=clamp(aimT+k[0]*.12,-1.6,1.6);pitT=clamp(pitT+k[1]*.09,-.5,.95);}else if(state==='slide')steer=clamp(steer+k[0]*.35,-1.25,1.25);});
  const walk=buildStroll({stage,scene,me,hime,sparks,petals,pool,actions:{slide:()=>{walk.stop();play('slide');},table:()=>{walk.stop();me.rest();state='party';T0=0;party.begin({me,hime,done:()=>finish(false)});}}});
  /* ---------- 場面 ---------- */
  function reset(){resetWake();resetFlowers();floor=0;fy=FLOOR[0];aim=aimT=.25;pit=pitT=-.12;litK=0;slow=1;slowT=0;d=vd=phi=phv=steer=0;got=0;charge=rush=0;camA=.25;camU=-.12;touch=null;teach=false;lost=0;hideBuds();bow.hide();spout.visible=false;walk.stop();buds.flat().forEach(b=>{b.fill=0;b.on=false;b.k=b.v=0;b.h.material.opacity=0;b.o.userData.open?.(0);b.o.visible=true;});egg.reset();hime.root.visible=false;slide.g.visible=false;slide.u.uR.value=0;slide.u.uE.value=1;drops.forEach(o=>{o.got=0;o.m.visible=false;});rings.forEach(r=>{r.hit=0;r.m.visible=false;});rays.material.uniforms.k.value=0;party.reset();cry.visible=true;pad.visible=true;me.root.visible=true;pool.uP.value.w=0;camReady=false;drawLamps();}
  async function play(from='light'){reset();T0=0;show(hud.firstChild,from==='light');show(grainE,false);tune?.stop();tune=playTune('palace');
    if(from==='light'){state='light';told=0;teach=true;camA=camU=0;return;}
    U.wAll.value=1;litK=1;bloomUpTo(99,stage.time,0);buds.flat().forEach(b=>{b.on=true;b.k=1;b.o.userData.open?.(1);});floor=2;fy=FLOOR[2];egg.open(1);hime.root.visible=true;if(from==='walk')return stroll();
    if(from==='slide')growSlide();else{slide.g.visible=true;slide.u.uR.value=1;hime.root.position.set(0,1,0);splashDone();}}
  function wakeBud(b){const first=teach;teach=false;lost=0;b.on=true;b.fill=1;const fl=b.f;wakeOrb(b.p,fl===2?6.5:5.4);bloomNear(b.p,5.6,stage.time);sfx('bloom');sfx('shine');stage.kick(.09);sparks.burst(b.p,46,{speed:7,size:.75});petals.pop(b.p,54,{speed:6,up:6,size:.2});drawLamps();
    const left=buds[fl].filter(x=>!x.on).length;if(left){if(first)hint('あと 2つ、つたの 中に<br>かくれているよ。さがしてね',4600);toast(pick(['さいたー！','きれい〜！','ぱあっ！']),'gold');return;}
    if(fl<2)rise();else hatch();}
  async function rise(){state='rise';toast(floor?'てっぺんまで のぼるよ！':'お花の エレベーター！','gold');sfx('gust');wakeOrb(V3(0,fy+3,0),15,.8);bloomUpTo(FLOOR[floor]+10.2,stage.time,.05);await wait(900);if(state!=='rise')return;T0=0;state='lift';sfx('whoosh');sfx('ring');}
  async function hatch(){state='hatch';T0=0;sfx('ring');hint('たまごが… うごいてる！',2600);}
  function say(name,text,go){return new Promise(done=>{const b=el('div','talk',`<b>${name}</b><p>${text}</p><button>${go}</button>`);root.append(b);requestAnimationFrame(()=>b.classList.add('on'));talkBox=b;const end=()=>{if(!talkBox)return;talkBox=null;sfx('tap');b.classList.remove('on');setTimeout(()=>b.remove(),260);done();};b.onclick=end;});}
  async function meet(){state='meet';save.set({himeMet:1});await say('お花の おひめさま','わあ… あったかい！<br>春の光を とどけて くれたのは、あなたね♪','うん！');await say('お花の おひめさま','おれいに、とっておきの すべり台で<br>いっしょに おりましょう！','すべる！');growSlide();}
  let grew=0,slowT=0,trailK=0;
  function growSlide(){state='grow';T0=0;grew=0;slide.g.visible=true;sfx('gust');sfx('fever');show(hud.firstChild,false);tune?.stop();tune=playTune('slide');}
  function startSlide(){state='slide';T0=0;d=0;vd=3;steer=phi=phv=0;boost=0;drops.forEach(o=>{o.m.visible=true;});rings.forEach(r=>r.m.visible=true);show(grainE,true);drawGrains();sfx('boing');hint('光の ほしを 10こ あつめると<br><b>にじいろダッシュ！</b>',3600);}
  function drawGrains(){grainN.textContent=got;grainB.style.transform=`scaleX(${rush>0?Math.min(1,rush/2.3):charge})`;grainE.classList.toggle('rush',rush>0);}
  function jump(){show(grainE,false);rush=0;state='dive';T0=0;launch.copy(me.root.position);sfx('whoosh');sfx('boing');}
  function splash(){slow=.3;slowT=calm?.01:.9;const p=v.copy(land);pool.uP.value.set(p.x,p.z,0,1);const big=got>=45;boomPetal(p,.75+got/58*.95);sfx('sploosh',1.5);sfx('fanfare');stage.kick(big?.42:.3);toast(big?'とくだい どぼーーん！':'どぼーーん！','gold');if(got>=30){bow.show();sfx('shine');}hint(got>=30?`光の ほし ${got}こ！<br>にじが かかったよ`:`光の ほし ${got}こ！<br>30こで 大きな にじが かかるよ`,4200);}
  function boomPetal(p,k){p=p.clone();petals.pop(p,Math.round(230*k),{speed:8,up:19,size:.34,life:5});petals.pop(p,Math.round(130*k),{speed:3,up:28,size:.3,life:5});sparks.burst(p,46,{speed:12,size:.6,up:6,life:1.4});}
  async function splashDone(){U.wAll.value=1;state='toParty';T0=0;tune?.stop();tune=playTune('tea');drops.forEach(o=>o.m.visible=false);rings.forEach(r=>r.m.visible=false);cry.visible=false;}
  async function startParty(){state='party';spout.visible=true;const first=!save.get().palaceDone;await say('お花の おひめさま','たのしかった〜！<br>みんなも よんで、ティーパーティーに しましょう♪','わーい！');party.begin({me,hime,done:()=>finish(first)});}
  async function finish(){const s=save.get(),prize=gain('fairy-hime'),coins=s.palaceDay===new Date().toDateString()?0:3;save.set({palaceDone:(s.palaceDone??0)+1,palaceDay:new Date().toDateString(),slideBest:Math.max(s.slideBest??0,got)});if(coins)try{const k='usapon-winter-coins-v1';localStorage.setItem(k,String((parseInt(localStorage.getItem(k))||0)+coins));}catch{}
    state='end';sfx('win');await wait(2300);const c=el('div','sheet result egg',`<h1>春の ティーパーティー、<br>だいせいこう！</h1><p>${got?`すべり台の ほし　<b>${got}こ</b>`:''}${coins?`${got?'<br>':''}コインを ${coins}まい もらった！`:''}${prize?'<br><b>「お花の おひめさま」の ドレスを もらった！</b>':''}</p><button class="big again">もういちど すべる</button><div class="two"><button class="sub pic">お城を あるく</button><button class="sub go">もどる</button></div>`);root.append(c);requestAnimationFrame(()=>c.classList.add('on'));
    c.querySelector('.again').onclick=()=>{sfx('tap');c.remove();play('slide');};c.querySelector('.go').onclick=()=>location.href=HOME();c.querySelector('.pic').onclick=()=>{sfx('tap');c.classList.remove('on');setTimeout(()=>c.remove(),300);stroll(true);};}
  // お城の中を あるく
  function stroll(after=false){U.wAll.value=1;state='walk';T0=0;floor=2;party.hush();cry.visible=false;slide.g.visible=true;slide.u.uR.value=1;slide.u.uE.value=.8;spout.visible=true;if(!after)fy=1.05;show(hud.firstChild,false);tune?.stop();tune=playTune('tea');walk.start();const s=save.get();if(!s.strolled){save.set({strolled:1});hint('むらさきの お花に のると<br>2階へ いけるよ',5200);}else hint('お城を ごじゆうに どうぞ♪',2200);}
  /* ---------- まいフレーム ---------- */
  let sx=0,sy=0;const pv=V3(),onScreen=b=>{pv.copy(b.p).addScaledVector(b.n,.4).project(camera);sx=(pv.x+1)/2*innerWidth;sy=(1-pv.y)/2*innerHeight;return pv.z<1&&Math.abs(pv.x)<.93&&pv.y<.8&&pv.y>-.9;};
  const facing=(o,x,z,dt,k=6)=>{const y=Math.atan2(x-o.position.x,z-o.position.z);o.rotation.y+=Math.atan2(Math.sin(y-o.rotation.y),Math.cos(y-o.rotation.y))*(1-Math.exp(-k*dt));};
  stage.start((dt0,now)=>{
    if(slowT>0&&(slowT-=dt0)<=0)slow=1;const dt=dt0*slow;T0+=dt;const P=stage.portrait;let kp=4,fov=60;
    const awake=buds.flat().filter(b=>b.on).length/9;litK=damp(litK,state==='menu'?0:Math.max(awake*.8,['hatch','meet','light','rise','lift','menu'].includes(state)?0:1),1.2,dt);H.update(now,litK);hemi.intensity=lerp(.72,1.25,litK);key.intensity=lerp(.35,1.55,litK);fill.intensity=lerp(.3,.7,litK);updateWake(dt,now);drift.userData.u.t.value=now;drift.userData.u.K.value=litK*.55;rays.material.uniforms.t.value=now;
    /* エレベーター */
    if(state==='lift'){const k=smooth(0,3.4,T0);fy=lerp(FLOOR[floor],FLOOR[floor+1],k);aimT=pitT=0;bloomUpTo(fy+6,now,.03);if(Math.random()<dt*26)petals.add(v.set(rnd(-1.6,1.6),fy-.4,rnd(-1.6,1.6)),v2.set(rnd(-1,1),rnd(-1,1.5),rnd(-1,1)),{s:.17});if(k>=1){floor++;state='light';lost=0;drawLamps();hint(floor===2?'さいごの かい！<br>クリスタルに 光を あてて':'この 階にも 3つ<br>かくれているよ',3400);}}
    if(state==='toParty'||state==='party'||state==='end'||state==='walk')fy=damp(fy,1.05,1.5,dt);
    lift.position.y=fy;lift.rotation.y=Math.sin(now*.5)*.06;stem.position.y=fy/2;stem.scale.y=fy;
    /* すばやい タップも 1回は 光を うごかしてから はなす */
    /* 光を うごかす。さわった 所へ 光が いく。つぼみの 近くなら つぼみに ぴたっと */
    if(state==='light'){const C0=C.set(0,fy+2.55,0);
      if(touch){const X=touch.x/innerWidth*2-1,Z=1-touch.y/innerHeight*2;let best=teach?70:36,b=null;for(const q of buds[floor]){if(q.on)continue;v.copy(q.p).project(camera);if(v.z>1)continue;const e=Math.hypot((v.x-X)/2*innerWidth,(v.y-Z)/2*innerHeight);if(e<best){best=e;b=q;}}
        if(b)v.copy(b.p);else{nd.set(X,Z);rc.setFromCamera(nd,camera);const o=rc.ray.origin,q=rc.ray.direction,A=q.x*q.x+q.z*q.z,B=o.x*q.x+o.z*q.z,k=(-B+Math.sqrt(Math.max(0,B*B-A*(o.x*o.x+o.z*o.z-114.5))))/Math.max(1e-4,A);v.copy(o).addScaledVector(q,Math.min(k,40));if(v.y>31){const oy=o.y-31,h=o.x*q.x+oy*q.y+o.z*q.z,z=-h+Math.sqrt(Math.max(0,h*h-(o.x*o.x+oy*oy+o.z*o.z-114.5)));v.copy(o).addScaledVector(q,z);}v.y=Math.max(v.y,fy-1);}
        v.sub(C0).normalize();aimT=clamp(Math.atan2(v.x,-v.z),-1.7,1.7);pitT=clamp(Math.asin(v.y),-.5,1);
        if(!teach){const px=Math.max(0,Math.abs(X)-.62)*Math.sign(X),pz=Math.max(0,Math.abs(Z)-.6)*Math.sign(Z);camA=clamp(camA+px*dt*3.4,-1.45,1.45);camU=clamp(camU+pz*dt*2,-.35,.8);}}
      // はなしている 間は、カメラが 光の 方へ ゆっくり ついていく（タップだけでも 見まわせる）
      const b=teach?buds[0][0]:null;if(b){camA=damp(camA,Math.atan2(b.p.x,-b.p.z)*.9,2,dt);camU=damp(camU,.05,2,dt);}else if(!touch){camA=damp(camA,clamp(aimT*.95,-1.45,1.45),1.8,dt);camU=damp(camU,clamp(pitT*.95,-.35,.8),1.8,dt);}}
    else if(state==='lift'||state==='menu'||state==='rise'){camA=damp(camA,state==='menu'?.25:0,2,dt);camU=damp(camU,-.05,2,dt);}

    if(touch?.up)touch=null;
    const lightOn=state==='light'||state==='menu';aim=damp(aim,aimT,11,dt0);pit=damp(pit,pitT,11,dt0);if(window.__auto&&state==='light'){const b=buds[floor].find(b=>!b.on);if(b){v.copy(b.p).sub(C).normalize();aimT=damp(aimT,Math.atan2(v.x,-v.z),3,dt);pitT=damp(pitT,Math.asin(v.y),3,dt);}}
    C.set(0,fy+2.55+.08*Math.sin(now*1.7),0);dir.set(Math.sin(aim)*Math.cos(pit),Math.sin(pit),-Math.cos(aim)*Math.cos(pit));
    cry.position.copy(C);v.set(-.35,.8,-.2).normalize().add(dir).normalize();Q.setFromUnitVectors(Y,v);cry.quaternion.slerp(Q,1-Math.exp(-9*dt));cry.rotateY(dt*.8);cry.userData.t(now);cry.scale.setScalar(damp(cry.scale.x,['menu','light','rise','lift'].includes(state)?1:.001,5,dt));
    {let L=(R-.5)/Math.max(.2,Math.cos(pit));const ey=C.y+dir.y*L;if(ey<.2)L=(C.y-.2)/-dir.y;if(ey>31){L=Math.min(L,(34.5-C.y)/dir.y*.98);}hit.copy(C).addScaledVector(dir,L);}
    let hot=null,best=.15;if(state==='light')for(const b of buds[floor]){if(b.on)continue;v.copy(b.p).sub(C).normalize();const q=Math.acos(clamp(v.dot(dir),-1,1));if(q<best){best=q;hot=b;}}
    if(hot)lost=0;else if(state==='light'&&!teach)lost+=dt0;
    if(hot){hit.lerp(hot.p,.75);hot.fill+=dt*1.05;twinkle-=dt;if(twinkle<0){twinkle=.09;sfx('ring',.75+hot.fill*.9);sparks.burst(v.copy(hot.p).addScaledVector(hot.n,.7),5,{speed:3,size:.5,life:.6});}if(hot.fill>=1)wakeBud(hot);}
    for(const b of buds.flat()){if(!b.on&&b!==hot)b.fill=Math.max(0,b.fill-dt*.5);const act=state==='light'&&b.f===floor&&!b.on;b.near=damp(b.near??0,act?(b.f===2?.5:0)+smooth(.62,.16,Math.acos(clamp(v.copy(b.p).sub(C).normalize().dot(dir),-1,1))):0,5,dt);const want=b.on?1:b.fill*.22+(b.f<2?b.near*.07*(1+Math.sin(now*9)):0);b.v+=((want-b.k)*70-b.v*7.5)*dt;b.k+=b.v*dt;if(b.f<2){b.o.visible=b.on||b.f<=floor&&(!teach||b===buds[0][0]);b.o.userData.open(clamp(b.k,0,1.12));b.o.scale.setScalar(1.75*(1+.05*Math.sin(now*3+b.p.y)*(act&&b.f===2?1:.2)+(b.on?0:b.fill*.1*Math.sin(now*34))));}else{b.o.userData.t(now);b.o.rotation.y=now*.7;b.o.scale.setScalar(1+.12*b.k+(b.on?0:.05*Math.sin(now*3)));b.o.position.y=b.p.y+.12*Math.sin(now*1.4+b.p.x);b.o.visible=!['toParty','party','end'].includes(state)||true;}
      if(state==='walk')b.o.scale.multiplyScalar(Math.max(.001,smooth(3,5.2,b.p.distanceTo(camera.position))));
      b.h.position.copy(b.p).addScaledVector(b.n,.55);b.h.material.opacity=damp(b.h.material.opacity,act?(teach&&b===buds[0][0]?.55:0)+Math.min(1,b.near)*(.3+.12*Math.sin(now*5))+b.fill*.45:b.on&&litK<.75?.14:0,5,dt);b.h.scale.setScalar(act?3.6+.3*Math.sin(now*3.4)+b.fill*1.8:3);}
    const bk=damp(outB.k,lightOn?1:0,5,dt);inB.set(v.set(-4.2,C.y+13,-2.6),C,lightOn||state==='rise'||state==='hatch'?.8:0,now,dt);outB.set(C,hit,lightOn?(state==='menu'?.7:1):0,now,dt);spot.position.copy(hit).addScaledVector(dir,-.35);spot.material.opacity=damp(spot.material.opacity,lightOn?.5:0,6,dt);spot.scale.setScalar(3.4+.4*Math.sin(now*9));star.position.copy(C);star.material.opacity=damp(star.material.opacity,lightOn?.45:.1,5,dt)*(cry.visible?1:0);U.wHot.value.set(hit.x,hit.y,hit.z,lightOn?1:0);
    if(state==='light'){const n=bloomNear(hit,1.35,now,.12);if(n){sfx('berry');sparks.burst(hit,3,{speed:2.4,size:.4,life:.6});}if(Math.random()<dt*22)sparks.add(v.copy(C).lerp(hit,Math.random()).add(v2.set(rnd(-.2,.2),rnd(-.2,.2),rnd(-.2,.2))),v2.set(0,.25,0),{size:.22,life:1,g:0});
      near+=dt;const b=buds[floor].filter(b=>!b.on).sort((a,b)=>Math.abs(Math.atan2(a.p.x,-a.p.z)-camA)-Math.abs(Math.atan2(b.p.x,-b.p.z)-camA))[0];if(b&&lost>12){lostT-=dt0;if(lostT<0){lostT=1.5;sfx('ring',1.5);sparks.burst(v.copy(b.p).addScaledVector(b.n,.8),7,{speed:2.6,size:.5,life:.9});}}if(b&&!teach&&lost>12){const off=!buds[floor].some(q=>!q.on&&onScreen(q)),s=Math.atan2(b.p.x,-b.p.z)>camA?1:-1;edge.className='edgearrow'+(off?' on':'')+(s<0?' left':'');}else edge.className='edgearrow';}else edge.className='edgearrow';
    buds[floor].forEach((b,i)=>{const e=marks[i],vis=state==='light'&&!b.on&&b.fill>.03&&onScreen(b);e.classList.toggle('on',vis);if(!vis)return;e.style.transform=`translate(${sx}px,${sy}px)`;e.style.setProperty('--k',clamp(b.fill));});
    {const b=buds[0][0],on=teach&&state==='light'&&T0>.5&&floor===0&&b.fill<.35;stageL.classList.toggle('on',on);if(on){onScreen(b);stageL.style.setProperty('--x',sx+'px');stageL.style.setProperty('--y',sy+'px');}}
    buds[2].forEach((b,i)=>cols[i].set(b.p,v.copy(EGG).add(v2.set(0,.3,0)),b.on&&(state==='light'||state==='hatch'&&T0<2.7)?(state==='light'?1:.55):0,now,dt));
    /* たまご */
    {const n=buds[2].filter(b=>b.on).length;let c=n*.16;if(state==='hatch'){c=.48+.6*smooth(.2,2.5,T0);if(T0<2.6){egg.g.rotation.z=Math.sin(T0*T0*13)*.035*Math.min(1.6,T0);if(Math.random()<dt*9){sfx('crack');sparks.burst(v.copy(EGG).add(v2.set(rnd(-1,1),rnd(-1,2),1.4)),7,{speed:4,size:.6});}}
        if(T0>2.6&&!egg.opened){egg.open();egg.g.rotation.z=0;boomFlash();wakeOrb(EGG,40,.9);wakeOrb(V3(0,34,0),24,.8);bloomUpTo(99,now,.06);sfx('sploosh',1.4);sfx('fanfare');sfx('shine');stage.kick(.24);toast('ぱっかーん！','gold');petals.pop(EGG,170,{speed:12,up:10,size:.24,life:6});sparks.burst(EGG,130,{speed:14,size:1.1,life:1.7});hime.root.visible=true;}
        if(T0>7.4)meet();}
      egg.update(now,dt,state==='menu'?0:c);rays.material.uniforms.k.value=damp(rays.material.uniforms.k.value,['hatch','meet'].includes(state)&&(egg.opened||T0>1.4)?.2:0,3,dt);rays.quaternion.copy(camera.quaternion);}
    /* おひめさま */
    if(state==='hatch'&&egg.opened||state==='meet'){const q=state==='meet'?9:T0-2.6,k=smooth(.1,2.6,q),g=smooth(2.5,4.4,q);v.copy(EGG).add(v2.set(0,lerp(-1.1,2.0,k),0));v.lerp(v2.set(0,fy+.95,-1.65),g);v.y+=.14*Math.sin(now*2);hime.root.position.copy(v);hime.root.rotation.set(0,(1-smooth(.2,3.2,q))*15+.45*g,0);hime.t+=dt;if(q<3.6){hime.wings(.15+.95*smooth(1,2.5,q),undefined,-.1);hime.head(-.18*smooth(1,2,q),0,0);hime.legs(.12,-.1);}else{hime.wings(.35+.12*Math.sin(now*4),undefined,-.35);hime.head(.06,Math.sin(now*.9)*.12,Math.sin(now*1.6)*.07);hime.legs(.12,-.1);}hime.squash(.02*Math.sin(now*3));if(Math.random()<dt*24)sparks.add(v3.copy(v).add(v2.set(rnd(-.7,.7),rnd(-.2,1.4),rnd(-.4,.4))),v2.set(0,-.6,0),{size:.34,life:1.2,g:-.6});if(Math.random()<dt*7)petals.add(v3.copy(v).add(v2.set(rnd(-.6,.6),.2,0)),v2.set(0,.4,.3),{s:.12});}
    /* すべり台が のびる */
    if(state==='grow'){slide.u.uR.value=smooth(0,3,T0);at(slide.u.uR.value*LEN,sl);if(Math.random()<dt*60)sparks.add(v.copy(sl.p).add(v2.set(rnd(-.8,.8),rnd(0,1.2),rnd(-.8,.8))),v2.set(0,1,0),{size:.7,life:.9});if(T0>3.4)startSlide();}
    /* ピヨ */
    if(['menu','light','rise','lift','hatch','meet','grow'].includes(state)){const g=state==='grow'?smooth(2.8,3.4,T0):0;v.set(-Math.sin(aim)*.12,fy+.33,.1);if(state==='meet'||state==='hatch')aimT=pitT=0;if(g){at(0,sl);v.lerp(sl.p,g);v.y+=Math.sin(g*Math.PI)*.8;}me.root.position.copy(v);
      if(state==='light'||state==='menu'){me.root.rotation.set(0,Math.PI-aim,0);me.t+=dt;me.wings(1.02+.06*Math.sin(now*5),undefined,.12);me.head(-.28-pit*.3,0,0);me.legs(0,0);me.squash(.015*Math.sin(now*4));me.spine(-.05,0,0);me.body.position.set(0,0,0);}
      else if(state==='rise'||state==='lift'||state==='hatch'&&T0>2.6&&T0<4.6){me.root.rotation.y=damp(me.root.rotation.y,Math.PI,5,dt);me.cheer(dt);me.body.position.y*=.6;}
      else{const h=hime.root.position;if(state==='grow')facing(me.root,sl.p.x,sl.p.z,dt);else if(hime.root.visible)facing(me.root,h.x,h.z,dt);me.idle(dt);if(state==='meet')me.wings(.4+.2*Math.sin(now*7));}
      if(state==='grow'){hime.idle(dt);at(1.2+2.6*g,sl2);hime.root.position.lerp(v.copy(sl2.p).addScaledVector(sl2.n,1.5),1-Math.exp(-3*dt));facing(hime.root,sl2.p.x+sl2.t.x*3,sl2.p.z+sl2.t.z*3,dt);hime.wings(.8+.2*Math.sin(now*14));}}
    if(state==='slide'){
      boost=Math.max(0,boost-dt);const u=d/LEN,want=(8.4+4.4*smooth(0,.35,u))*(rush>0?1.6:boost>0?1.3:1)+charge*1.6;if(rush>0){rush-=dt;if(rush<=0)rush=0;drawGrains();}vd=damp(vd,want,rush>0?3.4:1.7,dt);d+=vd*dt;at(d,sl);at(d+.8,sl2);
      if(window.__auto){const o=drops.find(o=>!o.got&&o.d>d+1.5);if(o)steer=o.f;}
      phv+=((steer-phi)*46-phv*8.5)*dt;phi=clamp(phi+phv*dt,-1.55,1.55);
      v.copy(sl.p).addScaledVector(sl.s,Math.sin(phi)*(HALF-.04)).addScaledVector(sl.n,HALF-Math.cos(phi)*(HALF-.04));v2.copy(sl.n).multiplyScalar(Math.cos(phi)).addScaledVector(sl.s,-Math.sin(phi)).normalize();v3.crossVectors(v2,sl.t).normalize();me.root.quaternion.setFromRotationMatrix(M4.makeBasis(v3,v2,v.set?sl.t.clone():sl.t));v.copy(sl.p).addScaledVector(sl.s,Math.sin(phi)*(HALF-.04)).addScaledVector(sl.n,HALF-Math.cos(phi)*(HALF-.04));me.root.position.copy(v).addScaledVector(v2,-.12);
      me.t+=dt;me.body.rotation.x=-.42;me.body.position.set(0,.12,0);me.legs(-1.15+.12*Math.sin(now*13),-1.15-.12*Math.sin(now*13));me.wings(1.05+.24*Math.sin(now*11),1.05+.24*Math.sin(now*11+1),.1);me.head(.22,-phv*.05,phv*.04);me.squash(.03*Math.sin(now*17));
      hd=d+3.7+.6*Math.sin(now*.9);at(hd,sl2);v.copy(sl2.p).addScaledVector(sl2.n,1.55+.2*Math.sin(now*2.2)).addScaledVector(sl2.s,Math.sin(now*1.3)*.4);if(hd>LEN)v.addScaledVector(sl2.t,hd-LEN);hime.root.position.lerp(v,1-Math.exp(-9*dt));hime.root.rotation.set(.75,Math.atan2(sl2.t.x,sl2.t.z),Math.sin(now*1.3)*.18);hime.wings(1.15,1.15,.3);hime.legs(.45,.3);hime.head(-.5,Math.sin(now*1.1)*.5,0);
      if(Math.random()<dt*30)petals.add(v.copy(me.root.position).addScaledVector(sl.t,-.5),v2.copy(sl.t).multiplyScalar(-1).add(v3.set(rnd(-1.5,1.5),rnd(1,3),rnd(-1.5,1.5))),{s:.15,life:2.4});
      for(const o of drops){if(o.got){if(o.got<1){o.got+=dt*6;o.m.position.lerp(me.root.position,1-Math.exp(-14*dt));o.m.scale.setScalar(Math.max(.01,1-o.got));if(o.got>=1)o.m.visible=false;}continue;}if(o.d<d-1){o.m.visible=false;continue;}o.m.quaternion.copy(camera.quaternion);o.m.rotateZ(.22*Math.sin(now*2.4+o.d));o.m.scale.setScalar(1+.1*Math.sin(now*5+o.d));if(Math.abs(o.d-d)<.75&&Math.abs(o.f-phi)<(rush>0?1.7:.66)){o.got=.01;got++;if(!(rush>0)){charge+=.1;vd+=.35;if(charge>.99){charge=0;rush=2.3;vd+=5;sfx('fever');sfx('whoosh');stage.kick(.1);toast('にじいろダッシュ！','gold');petals.pop(me.root.position,50,{speed:7,up:5,size:.2});}}drawGrains();sfx('berry',1);sfx('ring',1+got*.012);sparks.burst(o.m.position,6,{speed:4,size:.36,life:.5});}}
      for(const r of rings){r.m.rotateZ(dt*.5);if(!r.hit&&d>r.d){r.hit=1;boost=1.5;vd+=4;sfx('whoosh');sfx('ring',1.2);toast('びゅーん！','gold');petals.pop(r.m.position,60,{speed:7,up:4,size:.2});sparks.burst(r.m.position,40,{speed:8,size:.8});stage.kick(.07);}}
      if(rush>0&&Math.random()<dt*40)sparks.add(v.copy(me.root.position),v2.copy(sl.t).multiplyScalar(-2).add(v3.set(rnd(-2,2),rnd(0,2.5),rnd(-2,2))),{size:.3,life:.7});
      if(d>=LEN-.3)jump();}
    trailK=damp(trailK,state==='slide'&&rush>0?1:0,5,dt);bow.trail(d,phi,trailK,now,HALF);bow.update(dt);
    if(state==='dive'){const k=Math.min(1,T0/1.25);if(k<1){me.root.position.lerpVectors(launch,land,k);me.root.position.y+=Math.sin(k*Math.PI)*2.7;v.copy(land).sub(launch);me.root.quaternion.identity();me.root.rotation.set(k*Math.PI*2.05,Math.atan2(v.x,v.z),0);me.body.rotation.x=0;me.body.position.set(0,0,0);me.wings(1.3+.2*Math.sin(now*22));me.legs(-.5,.4);me.head(0,0,0);}
      else{if(!dive){dive=.001;splash();}dive+=dt;const q=smooth(.55,1.15,dive),b=Math.sin(clamp((dive-.55)/1)*Math.PI)*.35;me.root.position.set(land.x,lerp(-1.5,.5,q)+b,land.z);me.root.rotation.set(0,damp(me.root.rotation.y,0,4,dt),0);if(dive>.6&&dive-dt<=.6){sfx('sploosh',.8);boomPetal(land,.4);}q>.1&&me.cheer(dt);me.body.position.y*=.35;}
      v.set(-.05,lerp(4,1.0,smooth(.8,2.4,T0))+.1*Math.sin(now*2),2.2);hime.root.position.lerp(v,1-Math.exp(-2.6*dt));hime.root.rotation.set(0,damp(hime.root.rotation.y,.35,3,dt),0);hime.cheer(dt);if(dive>2.9){dive=0;splashDone();}}
    pool.uP.value.z+=dt;
    if(state==='toParty'){slide.u.uE.value=.8;party.arrange(dt,now,{me,hime},smooth(.4,2.2,T0));if(T0>2.6)startParty();}
    if(state==='party'||state==='end')party.arrange(dt,now,{me,hime},1);
    if(state==='walk'){party.arrange(dt,now,{me:null,hime:null},1);walk.frame(dt,now,true);}
    party.update(dt,now);
    sparks.update(dt);petals.update(dt,.15);
    /* カメラ */
    const wide=P?1:.86;
    if(['menu','light','rise','lift'].includes(state)){const y=camA*.74,B=9.1*wide;wp.set(-Math.sin(y)*B+Math.cos(y)*1.5,fy+4.3,Math.cos(y)*B+Math.sin(y)*1.5);wt.set(Math.sin(camA)*5,fy+3.9+Math.sin(camU)*7.5,-Math.cos(camA)*5);if(P)wt.y-=.7;kp=state==='lift'?7:4.5;fov=62;if(state==='lift'){wp.y-=.8;wt.y+=1.6;}}
    else if(state==='hatch'||state==='meet'){const g=state==='meet'?1:smooth(5.2,7,T0);wp.set(lerp(2.2,7.4,g),fy+lerp(3.6,2.3,g),lerp(P?3.4:4,.6,g));wt.set(lerp(-.1,0,g),lerp(EGG.y+.2,fy+(P?.55:1),g),lerp(-6,-.8,g));kp=2.6;fov=lerp(lerp(58,48,smooth(1.2,2.8,T0)),P?52:44,g);if(state==='hatch'&&egg.opened&&T0<5)wt.y+=.8;}
    else if(state==='grow'){const k=smooth(.2,2.9,T0);at(slide.u.uR.value*LEN,sl);wp.set(2.6,lerp(fy-2.2,8.5,k),4.2);wt.set(3.4,lerp(fy-1.5,4.5,k),-6.5);kp=6;fov=76;if(!grew){grew=1;camReady=false;}if(T0>2.75){if(grew<2){grew=2;camReady=false;}at(0,sl);wp.copy(sl.p).addScaledVector(sl.t,-4).add(v.set(0,2.6,0));wt.copy(sl.p).addScaledVector(sl.t,5);kp=5.5;}}
    else if(state==='slide'){const b=lerp(3.5,4.2,boost>0||rush>0?1:0);at(d-b,sl);wp.copy(sl.p).addScaledVector(sl.n,2.5).addScaledVector(sl.s,Math.sin(phi)*.7);if(d<b)wp.addScaledVector(sl.t,d-b);at(d+3.6,sl2);wt.copy(sl2.p).addScaledVector(sl2.n,P?.5:.8);if(d+3.6>LEN)wt.addScaledVector(sl2.t,d+3.6-LEN);wt.lerp(v.copy(me.root.position).addScaledVector(sl.n,.9),.5);wt.lerp(hime.root.position,.24);kp=13;fov=70+(rush>0?14:boost>0?8:0);}
    else if(state==='dive'){wp.set(.4,lerp(7,6,smooth(0,1.2,T0)),P?8.6:8);wt.copy(land).setY(lerp(2.2,P?1.1:1.4,smooth(.3,1.4,T0))+(got>=30?1.5*smooth(1.9,3,T0):0));wt.x*=.5;slide.u.uE.value=lerp(1,.8,smooth(0,.7,T0));kp=T0<.05?20:5;fov=P?56:52;}
    else if(state==='walk'){if(walk.camera(wp,wt,P))camReady=false;kp=9;fov=walk.hud.mode==='selfie'?(P?60:46):walk.hud.mode?(P?62:58):P?62:54;}
    else if(party.open){wp.set(P?0:1.9,P?7.2:6.2,P?5.4:4.9);wt.set(P?0:1.9,P?.1:.35,P?.95:.7);kp=3;fov=P?54:46;}
    else{const a=Math.sin(now*.16)*.12;wp.set(Math.sin(a)*8.6,P?6.3:4.8,Math.cos(a)*(P?8.6:7.4));wt.set(0,P?(state==='end'?-.5:.95):1.1,0);kp=2.4;fov=P?56:46;}
    if(!camReady){camP.copy(wp);camT.copy(wt);camReady=true;}camP.lerp(wp,1-Math.exp(-kp*dt0));camT.lerp(wt,1-Math.exp(-kp*1.1*dt0));camera.position.copy(camP);camera.lookAt(camT);if(state==='slide'){camera.rotateZ(clamp(-phi*.1-.06,-.2,.2));}stage.setFov(damp(stage.fov,fov,3.2,dt0));H.sky.position.set(0,camP.y*.6,0);camera.updateMatrixWorld();
  });
  const M4=new T.Matrix4();
  reset();state='menu';window.V={stage,play,walk,bow,stroll,cam:()=>({camA,camU}),wakeBud,buds,party,hime,me,U,get state(){return state;},get info(){return {state,floor,d,got,aim,pit,T0};},set aim(a){aimT=a[0];pitT=a[1];},skip(f){teach=false;floor=f;fy=FLOOR[f];for(let i=0;i<f;i++)buds[i].forEach(b=>{b.on=true;wakeOrb(b.p,8,9);});bloomUpTo(FLOOR[f]-1,stage.time,0);drawLamps();},jump(s){({slide:()=>play('slide'),party:()=>play('party')})[s]();}};
  if(!query.has('auto')){if(save.get().palaceDone){intro('palace',{choice:[['light','はじめから'],['slide','すべり台だけ'],['party','ティーパーティーだけ'],['walk','お城を あるく']]}).then(k=>play(k||'light'));}else intro('palace').then(()=>play());}
}
