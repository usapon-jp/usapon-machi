// イースターの村: 春の 光と お花・3羽のピヨちゃん（絵つけ・お花ばたけ・たまごはこび）・村に かくれた 12この たまご。
// お正月・バレンタインの村と 同じ受け口で動く。雪と クリスマスの かざりは、town の winter / firSnow を きるだけ（元の形は かえない）。
import * as T from 'three';
import {tree,streetLamps,bridge,bridgeHeight,houses,groundHeight,pavedAt,inHouse,riverZ,riverWidth,court} from '../layout.js';
import {blossomSpots} from '../town.js';
import {makePiyo,merge,tint,mat,springSky,springBox,thing,createPetals,petalGeo,createSparks,glowTex,seeded,rnd,coarse,save,eggs,SPRING} from './kit.js';
import {savedEgg,eggGeo} from './egg.js';
import {EGGS,patternEgg,eggIcon} from './patterns.js';
import {planting,plantMat,ribbonBow,wind} from './garden.js';
import {bloomGeo,blades,blossomGeo} from './field.js';
import {windPetals} from './dandelion.js';
import {mountBook} from './book.js';
import {gain} from './outfit-list.js';
import {pastelCastle} from './castle.js';
import {tailorFront} from './tailor-front.js';
import {coinHost,coinMesh} from './coins.js';
const HOSTS=[
  {id:'paint',name:'えかきの ペイント',wear:'ribbon',x:5.9,z:-68.6,action:'たまごに 絵をつける',hint:'たまごの広場に\nえかきの ペイントが いるよ',line:'絵の具の 水鉄砲で、たまごを いろいろに ぬっちゃおう！ シールも いっぱい あるよ♪',again:'つぎは どんな たまごに する？ できた たまごは この広場に かざるよ！'},
  {id:'carry',name:'はこびやの コロン',wear:'bowtie',x:10.4,z:-80.9,action:'たまごはこびで きょうそう',hint:'商店街の 入口に\nはこびやの コロンが いるよ',line:'スプーンに たまごを のせて、おとさずに ゴールまで きょうそうだ！',again:'もう一回 きょうそう する？ こんどは まけないぞ！'},
  {id:'run',name:'お花ずきの フローラ',wear:'lilac',x:14.7,z:-119.9,action:'お花ばたけを はしる',hint:'お城の前の 広場に\nお花ずきの フローラが いるよ',line:'お城の まわりの 森はね、ピヨが 走ると お花ばたけに なるの！ さいごは わたげで 空へ…！',again:'また いっしょに お花を さかせに いこう！'}];
const PALACE={id:'palace',name:'お城の もんばんさん',wear:'silk',x:18,z:-123.4,action:'お城に はいる',hint:'お城の 門の前に\nもんばんさんが いるよ',line:'お城の 温室が まだ ねむったまま なの。春の光を とどけて くれる？',again:'お花の おひめさまが まってるよ！ また あそびに きてね♪'};
const COIN={id:'coin',name:'りょうがえやの チャリン',wear:'bowtie',x:15.0,z:-86.3,action:'たまごを コインに かえる'};
const DOC={id:'hunt',name:'たまごはかせ',wear:'silk',x:3.7,z:-47.3,action:'たまごはかせと はなす'};
const SPOTS={stripe:[-5.5,-51.9],dots:[8.7,-55.2],daisy:[-2.1,-66.75,.5],berry:[-4.5,-74.1],rainbow:[2.9,-79.3],heart:[19.7,-75.5],check:[15.5,-84.9],star:[4.8,-93.7],scale:[21.6,-90.2],chick:[25,-106.8],leaf:[32.3,-98.4],gold:[24.6,-122.7]};
export function createEaster({town,renderer,scene,camera,player,walkHeight,hud,outfit,hintTrail,showHintBanner,clearHint,free,otherAction}){
  if((save.get().outfits??[]).length)outfit?.show(true);
  const root=new T.Group();root.name='Easter village';scene.add(root);const N=window.VillageNewYear,sfx=k=>window.WinterAudio?.sfx?.(k),v=new T.Vector3(),w=new T.Vector3();
  /* ---------- 春に する ---------- */
  town.winter.visible=false;town.firSnow.value=0;town.snow.field.visible=false;town.snow.update=()=>{};
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.02;scene.fog.color.set(0xd3e9ee);scene.fog.near=42;scene.fog.far=175;
  const sun=new T.Vector3(-.5,.55,-.55).normalize(),sky=springSky({sun,r:150,top:0x55aeea,mid:0xaadcf4,low:0xfff0d8});sky.material.depthTest=false;sky.renderOrder=-100;scene.add(sky);
  scene.traverse(o=>{if(o.isHemisphereLight){o.color.set(0xf4f8ff);o.groundColor.set(0xdfe0dc);o.intensity=2.35;}else if(o.isDirectionalLight){o.color.set(0xfff6ea);o.intensity=2.2;o.position.set(-26,44,6);}
    if(o.isMesh&&o.renderOrder===-100&&o!==sky)o.visible=false;if(o.isMesh&&o.material.color?.getHex()===0x857f9f)o.material.color.set(0x9ecb8e);});
  town.fir.material.color.setRGB(1.25,1.5,1.3);
  const env=springBox(renderer),keep=scene.getObjectByName('castle');if(keep)pastelCastle(keep);
  /* ---------- 草・お花・花の木 ---------- */
  {const R=seeded(77),G=blades(9,.3,.028),FL=['daisy','tulip','cup'].map(bloomGeo),gm=plantMat({sway:1.1,lit:.35,roughness:.9,grow:'1.'}),fm=plantMat({sway:.8,lit:.5,roughness:.8,grow:'1.'}),cols=[0xffffff,0xff9dbb,0xffd95e,0xc9b2ff,0xffb08a,0x9fd8ff,0xff7ba0],zs=[[-36,-52],[-52,-68],[-68,-84],[-84,-100],[-100,-125]],k=coarse?.6:1;
    const bed=(x,z)=>Math.sin(x*.31+z*.17)+Math.sin(z*.43-x*.23+1)+.6*Math.sin(x*.9+z*.7),ok=(x,z)=>!pavedAt(x,z,.12)&&!houses.some(h=>inHouse(x,z,h,.12))&&Math.abs(z-riverZ(x))>riverWidth(x)+.25&&Math.hypot(x-tree.x,z-tree.z)>2.6;
    for(const [a,b] of zs){const chunk=[planting(root,G.clone(),gm,1700),...FL.map(g=>planting(root,g.clone(),fm,420))];let n=0,t=0;while(n<1700*k&&t++<16000){const x=-24+R()*66,z=b+R()*(a-b);if(!ok(x,z))continue;const e=bed(x,z);n++;chunk[0].put(x,groundHeight(x,z)-.03,z,.75+R()*.7,0xffffff,-99,R()*7);
        if(e>.15&&R()<.62||R()<.08){const c=cols[Math.abs(Math.floor(e*3+x*.05+z*.04))%7];for(let i=0;i<(e>.15?2:1);i++){const X=x+(R()-.5)*.7,Z=z+(R()-.5)*.7;if(ok(X,Z))chunk[1+Math.floor(R()*3)].put(X,groundHeight(X,Z)-.02,Z,.8+R()*.5,R()<.18?0xffffff:c,-99,R()*7);}}}
      for(const c of chunk){c.mesh.computeBoundingSphere();c.mesh.frustumCulled=true;}}
    // 花の木は 4つの かたまりに 分けて、見えない所は えがかない
    const tm=plantMat({sway:.004,lit:.3,roughness:.85,grow:'1.'}),NG=blossomGeo(1,coarse?6:8),FG=blossomGeo(0,4),tc=[0xff9fbe,0xffc3d4,0xffa9b8,0xffdf82,0xd8c2ff],lots={},plant=(x,y,z,s,k,c,i)=>{const id=(k?'n':'f')+(x>5?1:0)+(z>-80?1:0)+(z>-40?1:0);(lots[id]??=planting(root,(k?NG:FG).clone(),tm,160)).put(x,y,z,s,c,-99,i);};
    blossomSpots.forEach((s,i)=>plant(s.x,s.y-.2,s.z,s.h*.17,s.close,tc[i*7%5],i));for(let i=0;i<34;i++){const x=-56+i*3.6+R()*2,z=-31+R()*9;if(Math.abs(x)>5)plant(x,groundHeight(x,z)-.2,z,.75+R()*.7,1,tc[i*3%5],i);}for(const k in lots){lots[k].mesh.computeBoundingSphere();lots[k].mesh.frustumCulled=true;}}
  /* ---------- かざり ---------- */
  {const y0=(x,z)=>walkHeight(x,z),o=new T.Object3D(),put=(geo,m,list)=>{const i=new T.InstancedMesh(geo,m,list.length);list.forEach((l,k)=>{o.position.set(l[0],l[1],l[2]);o.rotation.set(0,l[3]??0,l[5]??0,'YXZ');o.scale.setScalar(l[4]??1);o.updateMatrix();i.setMatrixAt(k,o.matrix);i.setColorAt(k,new T.Color(l[6]??0xffffff));});root.add(i);};
    // しましまの 小さな たまご（ガーランド・街灯）
    const eg=eggGeo(14,12),c=new Float32Array(eg.attributes.position.count*3);for(let i=0;i<c.length/3;i++){const q=eg.attributes.uv.getY(i),k=(q>.36&&q<.45||q>.56&&q<.65)?1:0;c.set(k?[1.6,1.5,1.4]:[1,1,1],i*3);}eg.setAttribute('color',new T.BufferAttribute(c,3));const em=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,envMap:env,envMapIntensity:.7}),list=[],cols=[0xf27a9f,0xf7bf3e,0x6cc6b0,0xa58ae6,0x62b6ea,0xf79a68];
    const string=(a,b,n,sag=.7)=>{const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push(new T.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*sag,a[2]+(b[2]-a[2])*t));}root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*2,.022,5),mat(0xfff6e6,.7)));for(let i=1;i<n;i++)list.push([pts[i].x,pts[i].y-.27,pts[i].z,i,.36,(i%2-.5)*.2,cols[i%6]]);};
    const g=(x,z,h)=>[x,groundHeight(x,z)+h,z];string(g(9.6,-66.6,5),g(-3.9,-68.2,5),16,.6);string(g(11.2,-74.6,3.8),g(6.2,-78.6,3.7),8,.5);string(g(17.2,-85.4,3.5),g(22.2,-89.3,3.6),8,.5);string(g(15.0,-117.4,5),g(21.0,-117.4,5),8,.5);string(g(-2.6,-47.6,4.7),g(6.6,-48.2,4.7),12,.5);
    for(const k of [-1,1])string([bridge.x+k*2.62,bridgeHeight(bridge.b)+1.02,bridge.b],[bridge.x+k*2.62,bridgeHeight(bridge.a)+1.02,bridge.a],14,-.95);
    const b0=ribbonBow(SPRING.ribbon,.36).geometry,bows=[];for(const [i,[x,z]] of streetLamps.entries()){const y=y0(x,z);bows.push([x,y+1.78,z+.13,0,1,0,[0xf6a3b7,0xffe08a,0xb9e0f5,0xcdb6fa][i%4]]);list.push([x,y+1.42,z+.14,0,.3,.12,cols[(i+2)%6]]);}{const w0=b0.attributes.color.array,k=new T.Color(SPRING.ribbon);for(let i=0;i<w0.length;i+=3){w0[i]/=k.r;w0[i+1]/=k.g;w0[i+2]/=k.b;}}
    put(b0,new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide}),bows);put(eg,em,list);
    thing('stall',3.1).then(s=>{s.position.set(-4.5,y0(-3.9,-47),-47.2);s.rotation.y=1.35;root.add(s);});thing('easter-basket',1.35).then(s=>{s.position.set(4.35,y0(4.4,-67.4),-67.35);s.rotation.y=.5;root.add(s);});thing('easter-basket',1.1).then(s=>{s.position.set(13.1,y0(13.1,-120.8),-121);s.rotation.y=-.4;root.add(s);});}
  tailorFront(root,walkHeight);
  /* ---------- 広場の まんなか: 大きな たまご と、つくった たまごたち ---------- */
  const shiny=m=>{m.material.envMap=env;m.material.envMapIntensity=.75;return m;},top=walkHeight(tree.x+tree.radius+.4,tree.z)+tree.planterHeight-.05;let big=null;const shown=[];
  {const nest=[],R=seeded(5);for(let i=0;i<90;i++){const a=R()*6.283,r=1.25+R()*.75,g=new T.CylinderGeometry(.035,.035,1.5,5);g.rotateZ(Math.PI/2+(R()-.5)*.5);g.rotateY(-a+Math.PI/2+(R()-.5)*.7);g.translate(tree.x+Math.cos(a)*r,top+.12+R()*.42*(1-Math.abs(r-1.6)),tree.z+Math.sin(a)*r);nest.push(tint(g,[0xe8c07a,0xd9a95f,0xf2d596][i%3]));}root.add(new T.Mesh(merge(nest),new T.MeshStandardMaterial({vertexColors:true,roughness:.8})));
    const b=ribbonBow(SPRING.ribbon,1.35);b.position.set(tree.x,top+.55,tree.z+2.05);b.rotation.x=-.12;root.add(b);
    const cup=new T.LatheGeometry([[0,0],[.3,0],[.33,.05],[.14,.12],[.12,.2],[.3,.34],[.36,.46],[.33,.46],[.24,.36]].map(q=>new T.Vector2(...q)),20);
    eggs.all().then(async all=>{const last=all.at(-1);big=shiny(last?await savedEgg(last,{seg:[72,48]}):patternEgg(EGGS[2],[72,48]));big.scale.setScalar(3.3);big.position.set(tree.x,top+2.35,tree.z);root.add(big);
      const row=all.slice(0,-1).slice(-7).reverse();for(const [i,e] of row.entries()){const a=Math.PI/2+(i%2?1:-1)*(.42+.36*Math.floor(i/2)),x=tree.x+Math.cos(a)*2.98,z=tree.z+Math.sin(a)*2.98,y=walkHeight(x,z),c=new T.Mesh(cup,mat([SPRING.pink,SPRING.yellow,SPRING.mint,SPRING.lilac][i%4],.45));c.position.set(x,y,z);c.scale.setScalar(.95);root.add(c);const m=shiny(await savedEgg(e,{seg:[36,24]}));m.scale.setScalar(.72);m.position.set(x,y+.78,z);root.add(m);shown.push(m);}}).catch(()=>{});}
  /* ---------- かくれた たまご ---------- */
  const found=()=>save.get().found??[],hidden=[];const nestG=blades(9,.42,.045);
  for(const e of EGGS){const [x,z,h=0]=SPOTS[e.id],m=shiny(patternEgg(e)),y=walkHeight(x,z)+h,g=new T.Group();m.scale.setScalar(.4);m.position.y=.25;m.rotation.set(.16,x*3,.2);g.add(m);if(!h){const n=planting(g,nestG.clone(),plantMat({sway:.8,lit:.4,grow:'1.'}),5);for(let i=0;i<5;i++)n.put(Math.cos(i*1.26)*.3,-.03,Math.sin(i*1.26)*.3,.8,0xffffff,-99,i);n.mesh.computeBoundingSphere();n.mesh.frustumCulled=true;}g.position.set(x,y,z);root.add(g);hidden.push({e,g,m,x,z,y,got:found().includes(e.id)});}
  hidden.forEach(h=>h.g.visible=!h.got);
  const glow=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:0xffe9a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));glow.visible=false;root.add(glow);
  const rays=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{t:{value:0},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,k;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float s=smoothstep(.1,1.,sin(a*9.+t*1.6))+.6*smoothstep(.3,1.,sin(a*14.-t*1.1));gl_FragColor=vec4(vec3(1.,.86,.5)*(s*.55+.35)*pow(max(0.,1.-r),1.6)*k,1.);}'}));rays.visible=false;root.add(rays);
  const petals=createPetals(scene,coarse?170:260),sparks=createSparks(scene,{max:260}),drift=windPetals(petalGeo(),coarse?60:110);scene.add(drift);
  /* ---------- みんな ---------- */
  const shade=glowTex(),actors=[];
  for(const h of [...HOSTS,DOC,COIN,PALACE])makePiyo({height:1.3,wear:h.wear,lite:true}).then(P=>{P.root.position.set(h.x,walkHeight(h.x,h.z),h.z);const s=new T.Mesh(new T.PlaneGeometry(1.4,1.4),new T.MeshBasicMaterial({map:shade,color:0x33402a,transparent:true,opacity:.5,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.y=.04;P.root.add(s);root.add(P.root);actors.push({h,P});
    const m=h.id==='coin'?coinMesh():new T.Mesh(eggGeo(20,14),mat(h.id==='hunt'?0xffd45e:0xf27a9f,.25,{emissive:h.id==='hunt'?0x7a5200:0x7a1838,emissiveIntensity:.6}));m.scale.setScalar(h.id==='coin'?.42:.3);m.position.y=1.95;P.root.add(m);h.mark=m;});
  /* ---------- ボタンと ふきだし ---------- */
  const button=document.createElement('button');button.type='button';button.id='newyear-action';button.hidden=true;document.querySelector('#season-actions').append(button);
  const css=document.createElement('style');css.textContent=`#mEaster{align-items:end;background:#24403055;padding:0 16px calc(24px + env(safe-area-inset-bottom))}#mEaster .vt{width:min(430px,100%);background:#fffaf0;color:#5a4636;border-radius:24px;padding:18px 20px;box-shadow:0 5px 0 #e3cfa8;box-sizing:border-box;word-break:keep-all}#mEaster b{color:#e85f8b;font-size:14px}#mEaster p{margin:6px 0 14px;font-size:16px;line-height:1.7;font-weight:600}#mEaster .r{display:flex;gap:10px}#mEaster button{flex:1;min-height:50px;border:0;border-radius:25px;font:inherit;font-weight:800;background:#e85f8b;color:#fff}#mEaster .n{flex:.6;background:#efe4d2;color:#5a4636}
  #egFound{position:fixed;inset:0;z-index:58;display:grid;place-items:center;pointer-events:none;font-family:"Hiragino Maru Gothic ProN","Zen Maru Gothic",sans-serif;word-break:keep-all}#egFound>div{margin-top:46vh;text-align:center;color:#5a4636;background:#fffaf0;border-radius:26px;padding:14px 28px 16px;box-shadow:0 5px 0 #e3cfa8;animation:egin .55s cubic-bezier(.2,1.7,.4,1) both}#egFound.bye>div{transition:.3s;opacity:0;transform:translateY(20px)}#egFound small{display:block;font-weight:800;color:#e85f8b;font-size:15px}#egFound b{display:block;font-size:22px;margin:3px 0 2px}#egFound i{font-style:normal;font-weight:800;font-size:15px;color:#8a7360}@keyframes egin{from{transform:scale(.3) translateY(60px);opacity:0}}`;document.head.append(css);
  const modal=document.createElement('div');modal.className='modal';modal.id='mEaster';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.innerHTML='<div class="vt"><b></b><p></p><div class="r"><button class="n" type="button"></button><button class="y" type="button"></button></div></div>';document.querySelector('#game').append(modal);
  const [no,yes]=modal.querySelectorAll('button');let onYes=null,onNo=null;no.onclick=()=>{hud.closeModal('mEaster');sfx('talk');onNo?.();};yes.onclick=()=>{hud.closeModal('mEaster');onYes?.();};
  function ask(name,text,y,n,go,other=null){modal.querySelector('b').textContent=name;modal.querySelector('p').textContent=text;yes.textContent=y;no.textContent=n;no.hidden=!n;onYes=go;onNo=other;button.hidden=true;hud.resetStick();hud.openModal('mEaster');sfx('talk');}
  const coins=coinHost({ask,hud,sfx,found,cheer:()=>{const a=actors.find(a=>a.h===COIN);v.copy(a.P.root.position);v.y+=1.6;sparks.burst(v,30,{speed:5,size:.45});petals.pop(v,40,{speed:4,up:6,size:.14,colors:[0xffd45e,0xffe79a,0xffc22e]});}});
  const book=mountBook({hud,href:id=>`./easter/?play=${id}&back=village`,found});
  let near=null,catching=null,greetT=0,quiet=0;const count=()=>found().length,visited=id=>({paint:()=>save.get().eggs,run:()=>save.get().runDone,carry:()=>save.get().carryDone,palace:()=>save.get().palaceDone})[id]?.();
  const nearest=()=>hidden.filter(h=>!h.got).sort((a,b)=>Math.hypot(a.x-player.position.x,a.z-player.position.z)-Math.hypot(b.x-player.position.x,b.z-player.position.z))[0];
  function act(){if(!near||catching||!free())return;clearHint?.();const s=near;
    if(s.id==='coin')return coins.talk(s);
    if(s.id==='hunt'){const n=count();ask(s.name,n>=12?'すごい！ 12この たまごを ぜんぶ みつけたね！ 図鑑が ぴかぴかだ！':n?`いま ${n}こ みつけたね。${n<6?`あと ${6-n}こで 春の お洋服を あげよう！`:`ぜんぶ みつけたら もう1着 あげよう！`}`:'村の あちこちに、もようの ちがう たまごが 12こ かくれておる。みつけたら 図鑑に のせておくれ！',n>=12?'図鑑を みる':'さがしに いく',n>=12?'またね':'図鑑を みる',()=>n>=12?book.open():hint(true),()=>n<12&&book.open());return;}
    ask(s.name,visited(s.id)?s.again:s.line,'やってみる！','あとでね',()=>{location.href=`./easter/?play=${s.id}&back=village`;});}
  button.addEventListener('click',act);addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!otherAction())act();});
  // みつけた！
  function take(h){clearHint?.();h.got=true;catching={h,t:0,from:h.g.position.clone().add(new T.Vector3(0,.25,0)),pop:0};h.g.remove(h.m);root.add(h.m);h.m.position.copy(catching.from);save.set({found:[...found(),h.e.id]});hud.resetStick();sfx('sparkle');sparks.burst(catching.from,26,{speed:4,size:.4});petals.pop(catching.from,26,{speed:3,up:5,size:.13});h.g.visible=false;}
  function done(h){const n=count(),box=document.createElement('div');box.id='egFound';box.setAttribute('role','status');box.innerHTML=`<div><small>${n>=12?'ぜんぶ みつけた！！':'みつけた！'}</small><b>${h.e.name}</b><i>${n} / 12</i></div>`;document.body.append(box);setTimeout(()=>box.classList.add('bye'),2300);setTimeout(()=>box.remove(),2700);
    const prize=n===6?'fairy-sakura':n===12?'fairy-sumire':null;if(prize&&gain(prize))setTimeout(()=>{sfx('fanfare');outfit?.show(true);petals.pop(v.copy(player.position).setY(player.position.y+1.5),90,{speed:6,up:7});ask('たまごはかせ',n===6?'6こ みつけた ごほうびじゃ！ 妖精さんの お洋服を あげよう。リュックの「おきがえ」で きられるよ♪':'ぜんぶ みつけた ごほうびじゃ！ すみれ色の 妖精さんの お洋服を あげよう♪','やったー！','',()=>{});},2800);}
  function hint(force){const e=nearest();const to=e??HOSTS.find(h=>!visited(h.id))??HOSTS[0];showHintBanner(e?`${e.e.at}に\nたまごが かくれているみたい…`:to.hint,to,10000);hintTrail.show(player.position,{x:to.x,z:to.z},{duration:12,beacon:!e});}
  addEventListener('pageshow',e=>{if(e.persisted)location.reload();});let greeted=N.read('greeted',false);
  const spots=[...HOSTS,DOC,COIN,PALACE];
  return {hint,counts:()=>({done:count(),total:12}),note:()=>count()>=12?'12この たまごを ぜんぶ みつけたよ！':`もようの ちがう たまごが あと ${12-count()}こ かくれているよ`,
    busy:()=>!!catching,actionVisible:()=>!button.hidden,village:{update(){}},race:{active:()=>false,landed:()=>true,frame(){},capture(){}},test:{actors,hidden,take,save,book,act,spots},
    frameCamera(){return false;},
    update(dt,t){wind.t.value=t;sky.position.copy(camera.position);sky.userData.t.value=t;const du=drift.userData.u;du.t.value=t;du.K.value=.55;
      for(const {h,P} of actors){const d=Math.hypot(player.position.x-h.x,player.position.z-h.z);if(d>45){P.root.visible=false;continue;}P.root.visible=true;const y=Math.atan2(player.position.x-h.x,player.position.z-h.z),to=d<9?y:0;P.root.rotation.y+=Math.atan2(Math.sin(to-P.root.rotation.y),Math.cos(to-P.root.rotation.y))*Math.min(1,dt*5);
        if(d<4&&d>2.2)P.cheer(dt);else{P.rest();P.idle(dt);if(d<12)P.wings(.05,.75+.2*Math.sin(t*8));}h.mark.position.y=1.98+Math.sin(t*3)*.07;h.mark.rotation.y=t*2;}
      if(big)big.rotation.y=t*.28;shown.forEach((m,i)=>m.rotation.y=t*.4+i);
      let g=null;for(const h of hidden){if(h.got)continue;const d=Math.hypot(player.position.x-h.x,player.position.z-h.z);h.g.visible=d<48;if(d<11){h.m.rotation.z=.2+.12*Math.sin(t*9)*Math.max(0,Math.sin(t*1.7));if(!g||d<g.d)g={h,d};if(Math.random()<dt*2.4)sparks.add(v.set(h.x+rnd(-.35,.35),h.y+rnd(.2,.7),h.z+rnd(-.35,.35)),w.set(0,.5,0),{size:.22,life:.9});}
        if(d<1.35&&!catching&&free())take(h);}
      glow.visible=!!g&&!catching;if(g){glow.position.set(g.h.x,g.h.y+.35,g.h.z);glow.scale.setScalar(1.3+.2*Math.sin(t*4));glow.material.opacity=.35;}
      if(catching){const c=catching,m=c.h.m;c.t+=dt;const k=Math.min(1,c.t/.75),e=1-Math.pow(1-k,3);camera.getWorldDirection(w);v.copy(player.position).setY(player.position.y+2.35+.08*Math.sin(t*3));m.position.lerpVectors(c.from,v,e);m.position.y+=Math.sin(k*Math.PI)*.9;m.scale.setScalar(.4+.34*e);m.rotation.set(.1,m.rotation.y+dt*(16*(1-e)+2.2),0);
        rays.visible=true;rays.position.copy(m.position).addScaledVector(w,.6);rays.quaternion.copy(camera.quaternion);rays.material.uniforms.t.value=t;rays.material.uniforms.k.value=Math.min(1,Math.max(0,(c.t-.5)*3))*Math.min(1,Math.max(0,(3-c.t)*2));
        if(k===1&&!c.pop){c.pop=1;sfx('fanfare');sparks.burst(m.position,coarse?34:56,{speed:6,size:.55,life:1.1});petals.pop(m.position,coarse?60:100,{speed:5.5,up:5,size:.15,life:5});done(c.h);}
        if(c.t>2.9){const s=Math.max(0,1-(c.t-2.9)*3);m.scale.setScalar(.74*s);if(!s){root.remove(m);rays.visible=false;catching=null;}}}
      petals.update(dt,.4);sparks.update(dt);
      if(!greeted&&free()){quiet+=dt;if(quiet>1.4){greeted=true;N.write('greeted',true);showHintBanner('ハッピーイースター！\n村に かくれた たまごを さがそう\nたまごはかせに きいてみてね',DOC,11000);hintTrail.show(player.position,DOC,{duration:12,beacon:true});}}
      if(catching){button.hidden=true;return;}
      near=null;if(free()&&!otherAction()){let q=1e9;for(const s of spots){const d=Math.hypot(player.position.x-s.x,player.position.z-s.z);if(d<2.3&&d<q){q=d;near=s;}}}
      button.hidden=!near;if(near&&button.textContent!==near.action)button.textContent=near.action;
    }};
}
