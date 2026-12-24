// ③ チョコリズムダンス。曲の時計ですべてが動く（音符・カメラ・ふりつけ・照明）。れんぞくが つづくほど 派手になる。
import {dressMe,wearing} from './outfits.js';
import {stageWear,STAGE} from './stage-wear.js';
import {createFever} from './fever.js';
import {createHands} from './hands.js';
import {songIcon} from './song-icons.js';
import {T,createStage,makePiyo,createBlobs,createSparks,createConfetti,berryGeo,berryMat,heartGeo,mat,chocoMat,glowTex,prop,COL,clamp,lerp,smooth,damp,rnd,pick,seeded,calm,save,query,$} from './kit.js';
import {audio,sfx,playTune,playFile,bell,hold,clap,shaker,pad} from './audio.js';
import {icing} from './art.js';
import {danceGuide} from './dance-guide.js';
import {topBar,versus,card,countdown,toast,result,hint,floatAt,wait,el,root} from './ui.js';
const LOOK=1.75,GOOD=.17,GREAT=.075,LANES=3;

// 曲がまだの時の譜面: 仮の曲の フシに合わせる
function demoChart(bpm=150){const b=60/bpm,notes=[],R=seeded(5),bars=32;let last=1;for(let i=1;i<bars;i++){const dense=i<8?[0,2]:i<16?[0,1,2]:i<20?[0,2,3]:[0,1,2,3];
  for(const k of dense){let l=(last+1+(R()*2|0))%3;if(R()<.22)l=last;last=l;notes.push([+((i*4+k)*b).toFixed(3),l]);if(i>19&&k===3&&i%2)notes.push([+((i*4+k+.5)*b).toFixed(3),(l+1)%3]);}}
  return {title:'チョコ・チョコ・しょうたいじょう（仮の曲）',bpm,offset:0,beats:4,length:bars*4*b+1,notes,sections:[[0,.3],[8*4*b,.6],[16*4*b,.45],[20*4*b,1]]};}

export default async function(){
  const songs=await fetch('./songs/songs.json').then(r=>r.ok?r.json():[]).then(l=>{const q=query.get('song'),one=l.find(s=>s.id===q);return one?[one,...l.filter(s=>s.dance&&s!==one)]:l.filter(s=>s.dance);}).catch(()=>[]); // ?song=A7 で えらぶ画面に出していない曲も ためせる
  const stage=createStage({fov:50,sky:[0x12081f,0x2b1038,0x4a1a3a],exposure:1.1,far:420}),{scene,camera,renderer}=stage;scene.environmentIntensity=.3;scene.fog=new T.Fog(0x2a0f33,26,80);
  const U={beat:{value:0},energy:{value:.2},t:{value:0},hype:{value:0},hue:{value:0},gold:{value:0},rain:{value:0}};
  scene.add(new T.HemisphereLight(0xffc6e0,0x40183a,.75));const front=new T.SpotLight(0xffeedd,190,40,.6,.6,1.6);front.position.set(0,11,13);front.target.position.set(0,1,0);scene.add(front,front.target);
  const back1=new T.PointLight(0xff4f8e,90,26,1.7),back2=new T.PointLight(0x8a5bff,90,26,1.7);back1.position.set(-6,4,-4);back2.position.set(6,4,-4);scene.add(back1,back2);
  /* 光る床: 板チョコの ます目が 拍で光る */
  const floor=new T.Mesh(new T.CircleGeometry(9.5,72),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 w;varying vec3 vv;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vv=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float beat,energy,t,hype,hue,gold,rain;varying vec3 w,vv;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
    vec3 pal(float x){float k=-.055+.165*sin(6.283*x)+hue;vec3 c=mix(.5+.5*cos(6.283*(k-vec3(0.,.333,.667))),vec3(1.,.66+.14*sin(6.283*x),.2),gold);return mix(c,.5+.5*cos(6.283*(x*1.5+t*.12-vec3(0.,.333,.667))),rain);}
    void main(){vec2 g=w.xz/1.25;vec2 i=floor(g),f=abs(fract(g)-.5);float d=length(i+.5);float b=floor(beat),fr=fract(beat);
      float on=step(1.-.2-.5*energy,h(i+b*3.17));float ring=smoothstep(1.3,.0,abs(d-fr*9.))*step(.35,energy);float puls=exp(-fr*3.6);
      vec3 c=pal(h(i)*.35+d*.05+b*.07);float edge=smoothstep(.5,.43,max(f.x,f.y));float bev=smoothstep(.43,.33,max(f.x,f.y));
      vec3 base=mix(vec3(.06,.018,.02),vec3(.17,.06,.045),bev);vec3 k=base+c*edge*(on*(.25+puls*.95)*(.35+energy)+ring*.7*energy)*(.6+.4*bev);
      vec3 n=normalize(vv);float fz=pow(1.-n.y,3.);k+=vec3(.5,.2,.4)*fz*.35;float r=length(w.xz);k+=vec3(1.,.55,.7)*smoothstep(9.05,9.25,r)*(.7+puls);
      gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));floor.rotation.x=-Math.PI/2;floor.position.y=.01;scene.add(floor);
  const base=new T.Mesh(new T.CylinderGeometry(9.6,10.4,1.4,72),chocoMat({roughness:.25}));base.position.y=-.71;scene.add(base);
  const drip=new T.Mesh(new T.TorusGeometry(9.7,.28,12,90),mat(COL.pink,.25,{emissive:0xff3f77,emissiveIntensity:.5}));drip.rotation.x=Math.PI/2;drip.position.y=.02;scene.add(drip);
  /* うしろの 大きなハート画面 */
  const screen=new T.Mesh(new T.CircleGeometry(1,64),new T.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float beat,energy,t,hype,hue,gold,rain;varying vec2 p;
    float hrt(vec2 q){q.y+=.12;q.x=abs(q.x);float a=atan(q.x,q.y)/3.1416;float r=length(q);float d=(13.*a-22.*a*a+10.*a*a*a)/(6.-5.*a);return r-d*.86;}
    vec3 pal(float x){float k=-.055+.165*sin(6.283*x)+hue;vec3 c=mix(.5+.5*cos(6.283*(k-vec3(0.,.333,.667))),vec3(1.,.66+.14*sin(6.283*x),.2),gold);return mix(c,.5+.5*cos(6.283*(x*1.5+t*.12-vec3(0.,.333,.667))),rain);}
    void main(){float fr=fract(beat),pu=exp(-fr*4.);vec2 q=p*(1.-.08*pu*energy);float d=hrt(q*1.05);float w=fract(d*3.2-beat*.5);
      vec3 c=pal(d*.5-beat*.06)*smoothstep(.0,.12,w)*smoothstep(.62,.4,w)*(.35+energy*.9);
      float bars=0.;float x=floor((p.x+1.)*12.);float hh=.2+.75*abs(sin(x*1.7+floor(beat*2.)*2.3))*(.4+energy*.8)*(1.-.5*fract(beat*2.));bars=step(p.y+.95,hh)*step(.12,fract((p.x+1.)*12.))*step(.2,fract((p.y+1.)*16.));
      c+=pal(.1+p.y*.4)*bars*.4;float hm=smoothstep(.012,-.012,d);c=mix(c,mix(vec3(1.,.10,.26),vec3(1.,.34,.5),q.y*.5+.5)*(.75+pu*.6),hm*.95);c+=vec3(1.,.8,.85)*smoothstep(.03,.0,abs(d))*1.2;
      vec2 e=fract(p*46.)-.5;c*=.62+.5*smoothstep(.5,.2,length(e));gl_FragColor=vec4(c*(.7+.4*hype),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));screen.scale.setScalar(6.6);screen.position.set(0,6.4,-9.2);scene.add(screen);
  const frame=new T.Mesh(new T.TorusGeometry(6.75,.34,14,80),mat(COL.gold,.25,{metalness:.7,emissive:0x5a3000}));frame.position.copy(screen.position);scene.add(frame);
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.15,10,8),new T.MeshBasicMaterial(),40);{const o=new T.Object3D();for(let i=0;i<40;i++){const a=i/40*Math.PI*2;o.position.set(Math.cos(a)*6.75,6.4+Math.sin(a)*6.75,-8.85);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);bulbs.setColorAt(i,new T.Color(1,1,1));}scene.add(bulbs);}
  /* ムービングライト（光のすじ） */
  const beams=[];{const g=new T.CylinderGeometry(.1,1.5,16,20,1,true);g.translate(0,-8,0);for(let i=0;i<10;i++){const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color()},a:{value:0}},
      vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=-normalize(q.xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader:'uniform vec3 c;uniform float a;varying vec2 u;varying vec3 n,v;void main(){float f=pow(abs(dot(n,v)),1.6);gl_FragColor=vec4(c*f*pow(u.y,.55)*a,1.);}'}));m.position.set((i-4.5)*2.1,14.2,-5+Math.abs(i-4.5)*.7);scene.add(m);beams.push(m);}
    const truss=new T.Mesh(new T.CapsuleGeometry(.16,21,5,10),mat(0x5b2a3e,.3,{metalness:.5}));truss.rotation.z=Math.PI/2;truss.position.set(0,14.4,-4);scene.add(truss);}
  // レーザー
  const lasers=new T.InstancedMesh(new T.BoxGeometry(.03,.03,30),new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),12);lasers.frustumCulled=false;scene.add(lasers);
  // お客さんの ピヨ（まるい影絵）
  const crowd=[];{const b=new T.SphereGeometry(.62,18,14);b.scale(1,1.12,.95);const inst=new T.InstancedMesh(b,mat(0xf3c232,.6),46),R=seeded(3);for(let i=0;i<46;i++){const a=-.25+(i/45)*(Math.PI+.5),r=12.2+(i%3)*1.5;crowd.push({x:Math.cos(a)*r,z:Math.sin(a)*r,p:R()*6,y:-1.6-(i%3)*.12});}scene.add(inst);inst.frustumCulled=false;crowd.mesh=inst;
    const stick=new T.InstancedMesh(new T.CapsuleGeometry(.055,.55,4,8),new T.MeshBasicMaterial(),46);for(let i=0;i<46;i++)stick.setColorAt(i,new T.Color(pick([0xff6fa5,0xffd25e,0x9fe8ff,0xc79bff])));stick.frustumCulled=false;scene.add(stick);crowd.stick=stick;}
  Promise.all([prop('chandelier',4.2),prop('gift-boxes',2),prop('chocolate-fountain',3.4),prop('chocolate-fountain',3.4)]).then(([c,g,f,f2])=>{c.position.set(0,10.8,1);f.position.set(-7,0,-4.6);f2.position.set(7,0,-4.6);scene.add(c,f,f2);stage.chan=c;});
  const sparks=createSparks(scene,{max:900}),conf=createConfetti(scene,300),blobs=createBlobs(scene,{max:260,floor:()=>0}),fever=createFever(scene,{U,sparks,conf});

  /* おどる子: ピヨ・勝負相手のマカロン・うしろの2羽 */
  const me=dressMe(await makePiyo({height:2}),'bowtie'),you=await makePiyo({height:1.8,wear:'lilac'}),b1=await makePiyo({height:1.45,wear:'ribbon'}),b2=await makePiyo({height:1.45,wear:'silk'});
  // 曲ごとの ステージいしょう。うしろの2羽は おそろいの かざり。お城の服を 着ている時は、じぶんの服のままも えらべる
  const mine=()=>{const w=wearing();return !!(w.clothes||w.head);};
  function stageOutfit(){const id=song&&!(mine()&&save.get().danceOwn)?song.id:null;for(const P of [me,b1,b2])P.rest();stageWear(me,id);for(const P of [b1,b2])stageWear(P,id,{headOnly:true,fine:.6});}
  const team=[me,you,b1,b2],home=[[-1.35,1.6],[1.45,1.4],[-3.8,-1.5],[3.8,-1.5]];team.forEach((P,i)=>{P.root.position.set(home[i][0],0,home[i][1]);scene.add(P.root);});
  const shad=glowTex();const shs=team.map(P=>{const m=new T.Mesh(new T.PlaneGeometry(P.height*1.1,P.height*1.1),new T.MeshBasicMaterial({map:shad,color:0,transparent:true,opacity:.6,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.02;scene.add(m);return m;});
  // ふりつけ: b=拍（小数つき）。a=はずみ
  const GOLD=new T.Color(0xffb52e),RB=new T.Color();
  const pulse=f=>Math.exp(-f*5),TAU=Math.PI*2;
  const MOVES=[
    (P,b)=>{const f=b%1,s=Math.floor(b)%2?1:-1,e=Math.sin(Math.min(1,f*2)*Math.PI/2);P.body.position.x=s*.16*P.height*(e*2-1);P.body.rotation.z=-s*.16*(e*2-1);P.wings(.4+.45*(s>0?e:1-e),.4+.45*(s>0?1-e:e));P.legs(s*.3*Math.sin(f*Math.PI));},           // ステップ
    (P,b)=>{const f=b%1,h=Math.sin(f*Math.PI);P.body.position.y=h*.34*P.height;P.wings(.25+.75*h);P.legs(.45*h,-.45*h);P.head(-.15*h,0,Math.sin(b*Math.PI)*.12);},                                                          // ジャンプ
    (P,b)=>{const u=(b%4)/4,e=smooth(0,.62,u);P.body.rotation.y=e*TAU*2;P.body.position.y=Math.sin(e*Math.PI)*.4*P.height;P.wings(.95-.6*smooth(.6,.8,u));P.legs(.2,-.5*Math.sin(e*Math.PI));},                                     // 2回転
    (P,b)=>{const f=b%1,s=Math.floor(b/2)%2?1:-1;P.wings(s>0?1.05:.1,s>0?.1:1.05,0,0);P.body.rotation.z=s*.12;P.body.rotation.y=s*.35;P.head(-.1,-s*.3,s*.1);P.legs(0,0);P.body.position.y=pulse(f)*.06*P.height;},                    // ゆびさしポーズ
    (P,b)=>{const a=b*Math.PI;P.body.rotation.y=Math.sin(a)*.5;P.spine(0,-Math.sin(a)*.22,Math.cos(a)*.13);P.wings(.55+.3*Math.sin(a*2),.55-.3*Math.sin(a*2),.4);P.legs(.2*Math.sin(a),-.2*Math.sin(a));P.body.position.y=Math.abs(Math.sin(a))*.07;},  // おしりふりふり
    (P,b)=>{const f=b%2,h=f<1?0:Math.sin((f-1)*Math.PI);P.squash(f<1?.17*Math.sin(f*Math.PI):-.06);P.body.position.y=h*.62*P.height;P.wings(f<1?.05:1);P.legs(f<1?0:.7,f<1?0:.7);P.body.rotation.x=f<1?0:-h*.2;},                       // しゃがんで大ジャンプ
    (P,b)=>{const a=b*Math.PI*.5;P.body.position.x=Math.sin(a)*.5*P.height*.5;P.body.position.z=(1-Math.cos(a))*.2*P.height;P.body.rotation.y=Math.sin(a+.6)*.6;P.wings(.7+.2*Math.sin(b*TAU),.7-.2*Math.sin(b*TAU));P.legs(Math.sin(b*TAU)*.5);}      // まわりこみ
  ];
  const seq=[0,4,3,1,6,2,0,5,4,3,1,2,6,5,1,2];
  function choreo(P,b,energy,i,dt){P.rest();const n=Math.floor(b/8),mv=MOVES[seq[(n+(i>1?0:0))%seq.length]];const kick=pulse(b%1)*.075*(.5+energy);if(b<0)P.idle(dt);else{mv(P,b);if(!P._sq)P.body.scale.set(1+kick*.5,(1-kick)*P.body.scale.y,1+kick*.5);}
    if(P.trip>0){P.trip-=dt;P.body.rotation.z+=Math.sin(P.trip*26)*.25*P.trip;P.wings(.9,.9);}}

  /* 音符の道（手前に かさねて描く） */
  const hw=new T.Scene();hw.environment=scene.environment;hw.environmentIntensity=.8;hw.add(new T.HemisphereLight(0xffffff,0xffc0d0,1.7));const hl=new T.DirectionalLight(0xffffff,2);hl.position.set(-2,5,6);hw.add(hl);
  const hc=new T.PerspectiveCamera(40,1,.1,60);const LX=[-1.32,0,1.32],HIT=0,FAR=-17;
  const laneU={gold:U.gold,rain:U.rain,warm:{value:0},t:U.t,beat:U.beat,energy:U.energy,p:{value:new T.Vector3()}};
  const lane=new T.Mesh(new T.PlaneGeometry(4.1,21),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:laneU,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float beat,energy,gold,rain,warm,t;uniform vec3 p;varying vec2 u;void main(){float x=u.x*3.;float i=floor(x),f=abs(fract(x)-.5);float far=smoothstep(1.,.55,u.y);float pr=i<.5?p.x:i<1.5?p.y:p.z;
      vec3 c=vec3(.10,.03,.05)+vec3(.25,.07,.12)*smoothstep(.45,.5,f);float l=fract(u.y*5.25-.001+fract(beat)*.0);vec3 hc=mix(vec3(1.,.42,.6),vec3(1.,.66,.16),gold);hc=mix(hc,.5+.5*cos(6.283*(u.y*.9+i*.2-t*.35-vec3(0.,.333,.667))),rain);
      c+=hc*pr*exp(-u.y*4.)*(.95+.35*warm);float ln=max(smoothstep(.478,.5,abs(u.x-.5)),smoothstep(.47,.5,f)*.55);
      float run=pow(.5+.5*cos(6.283*(u.y*2.2+beat*.5)),7.);c+=mix(vec3(1.,.7,.8),hc,max(gold,rain))*smoothstep(.485,.5,abs(u.x-.5))*(.5+.5*exp(-fract(beat)*4.));
      c+=hc*warm*(ln*run*1.5+exp(-u.y*5.5)*(.14+.16*exp(-fract(beat)*4.)));gl_FragColor=vec4(c,min(1.,.62+.3*pr+.3*warm*ln*run)*far);
      #include <colorspace_fragment>
      }`}));lane.rotation.x=-Math.PI/2;lane.position.z=-8;hw.add(lane);
  const LC=[COL.pink,COL.berry,COL.gold],HG=0xffb52e; // HG=ながおしの 金いろ（3つの道とも おなじ）
  const NG=[heartGeo(.62,.55,10),(()=>{const g=berryGeo().clone();g.rotateX(-.7);g.scale(1.1,1.1,1.1);return g;})(),(()=>{const g=new T.BoxGeometry(.92,.3,.92,1,1,1);return g;})()];
  // 3つとも チョコ菓子: ハートチョコ・チョコいちご・板チョコ（金の星つき）
  const NM=[chocoMat({color:0x6d3018}),berryMat(),chocoMat({color:0x7a3b1c})];
  const faceMat=(base,o)=>{const t=icing('',{w:256,h:256,face:true,base});return new T.MeshStandardMaterial({map:t.map,bumpMap:t.bump,bumpScale:3,roughness:.25,...o});},FACE=faceMat('#6a3018');
  // ながおしは 金のハートチョコ・金のいちご・金の板チョコ
  // 金いろは 映りこみの絵（明るい所と こい影の 帯）を はって、金ぞくらしく 見せる
  const GT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(30,0,98,128);[[0,'#ffe27a'],[.16,'#ffc93a'],[.34,'#f9ae14'],[.55,'#f0980a'],[.68,'#a85c06'],[.76,'#c97a0c'],[.86,'#ffd04a'],[1,'#8f4c05']].forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,128,128);
    const h=x.createRadialGradient(36,30,0,36,30,13);h.addColorStop(0,'#fffef0');h.addColorStop(.4,'#fff8d0cc');h.addColorStop(1,'#fff0a000');x.fillStyle=h;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
  // vP=見た目の 位置。平らな面でも 映りこみが 流れるように 向きを 少し まげて、ときどき キラーンと 光の帯を 走らせる
  const metal=(o,col='')=>{const m=new T.MeshMatcapMaterial({matcap:GT,...o});m.onBeforeCompile=q=>{q.uniforms.gt=U.t;
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;vP=(modelViewMatrix*vec4(position,0.)).xy;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec2 vP;uniform float gt;').replace('#include <color_fragment>','#include <color_fragment>\n'+col)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(vP.x*.75,vP.y*.95-.12,0.));')
      .replace('#include <opaque_fragment>',`float gl=vP.x*.8+vP.y*.6-(fract(gt*.75)*4.-1.6);outgoingLight+=vec3(1.,.9,.6)*(smoothstep(.15,.0,abs(gl))*.75+smoothstep(.05,.0,abs(gl+.27))*.5);
      #include <opaque_fragment>`);};m.customProgramCacheKey=()=>'gold'+col.length;return m;};
  const GD=metal({}),GB=metal({vertexColors:true},`if(vColor.r>vColor.g*2.){float row=floor(vB.y*7.5+.5),n=max(4.,floor(length(vB.xz)*30.));vec2 e=vec2((fract(atan(vB.x,vB.z)/6.28318*n+row*.5)-.5)*6.28*length(vB.xz)/n,(vB.y*7.5-row)/7.5);
      diffuseColor.rgb=mix(vec3(1.),vec3(.42,.2,.05),smoothstep(.034,.022,length(e*vec2(1.7,1.)))*step(vB.y,.38));}else diffuseColor.rgb=mix(vec3(.5,.62,.16),vec3(.95,1.,.5),smoothstep(.1,.5,vColor.g));`);
  const GM=[GD,GB,GD],GF=(()=>{const t=icing('',{w:256,h:256,face:true,base:'#fff0c8'});return metal({map:t.map,bumpMap:t.bump,bumpScale:6});})();  const makePool=(num,NM,FACE,hc)=>[0,1,2].map(l=>Array.from({length:num},()=>{const g=new T.Group(),m=new T.Mesh(NG[l],NM[l]);g.add(m);if(l===0){const k=new T.Mesh(heartGeo(.36,.4,8),mat(COL.pink,.25));k.position.z=.2;g.add(k);g.rotation.x=-.95;}if(l===2){const k=new T.Mesh(new T.BoxGeometry(.8,.12,.8),[NM[2],NM[2],FACE,NM[2],NM[2],NM[2]]);k.position.y=.18;g.add(k);g.rotation.x=.55;}
    const halo=new T.Mesh(new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({map:shad,color:hc??LC[l],transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending}));halo.position.set(0,-.2,0);halo.rotation.x=-Math.PI/2-g.rotation.x;g.add(halo);g.visible=false;hw.add(g);return g;})),pool=makePool(14,NM,FACE),poolG=makePool(5,GM,GF,HG);
  // 長押しの 金いろの リボン。音符と同じ道すじを なぞる
  const zAt=u=>lerp(HIT,FAR,u),yAt=u=>.34+Math.max(0,Math.sin(clamp(u*1.1)*Math.PI))*1.1,RS=22;
  const ribbons=Array.from({length:4},()=>{const g=new T.BufferGeometry(),pos=new Float32Array((RS+1)*9),uv=[],ix=[];for(let i=0;i<=RS;i++){uv.push(0,i/RS,.5,i/RS,1,i/RS);if(i<RS)for(const k of [0,1]){const a=i*3+k;ix.push(a,a+1,a+3,a+1,a+4,a+3);}}
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{c:{value:new T.Color()},on:{value:0},near:{value:0},t:U.t},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 c;uniform float on,near,t;varying vec2 u;void main(){float x=abs(u.x-.5)*4.;vec3 hot=mix(c,vec3(1.,.93,.75),.45);
        vec3 k=mix(vec3(.55,.2,.02),c*.8,.35+.3*near+.35*on);k+=vec3(1.,.8,.65)*smoothstep(.16,.0,abs(x-.32))*.22;
        float w=pow(.5+.5*sin(u.y*20.+x*1.6+t*(on>.5?11.:6.)),4.);k+=hot*w*(.35+.4*near+.6*on)*(1.-x*.4);k=mix(k,hot*(1.+.5*on),smoothstep(.70,.82,x));
        float core=smoothstep(1.06,.98,x),g=pow(clamp(2.-x,0.,1.),2.)*(.35+.3*near+.35*on);gl_FragColor=vec4(mix(hot,k,core),max(core*.97,g));
      #include <colorspace_fragment>
      }`}));m.frustumCulled=false;m.renderOrder=1;m.visible=false;hw.add(m);const cap=new T.Mesh(heartGeo(.34,.24,8),GM[0]);cap.rotation.x=-.95;cap.visible=false;hw.add(cap);m.cap=cap;return m;});
  function drawRibbon(m,l,u0,u1,on,near){const a=m.geometry.attributes.position,w=on?.92:.76+.1*near;for(let i=0;i<=RS;i++){const u=lerp(u0,u1,i/RS),z=zAt(u),y=yAt(u)-.16;a.setXYZ(i*3,LX[l]-w,y,z);a.setXYZ(i*3+1,LX[l],y+.09,z);a.setXYZ(i*3+2,LX[l]+w,y,z);}a.needsUpdate=true;m.material.uniforms.c.value.set(HG);m.material.uniforms.on.value=on?1:0;m.material.uniforms.near.value=near;m.visible=true;m.cap.visible=u1<.99;m.cap.position.set(LX[l],yAt(u1),zAt(u1));}
  const PG=new T.CylinderGeometry(.62,.55,2.6,28,1,true).translate(0,1.3,0);
  const pads=[0,1,2].map(l=>{const g=new T.Group(),r=new T.Mesh(new T.TorusGeometry(.55,.085,12,40),mat(LC[l],.25,{emissive:LC[l],emissiveIntensity:.35})),d=new T.Mesh(new T.CircleGeometry(.5,32),new T.MeshBasicMaterial({color:LC[l],transparent:true,opacity:.22}));r.rotation.x=d.rotation.x=-Math.PI/2;g.add(r,d);g.position.set(LX[l],.02,HIT);hw.add(g);
    const pil=new T.Mesh(PG,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(LC[l])},a:{value:0},t:U.t},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec3 c;uniform float a,t;varying vec2 u;void main(){gl_FragColor=vec4(mix(c,vec3(1.,.95,.8),.35),a*pow(1.-u.y,1.7)*(.75+.25*sin(u.y*14.-t*7.)));
      #include <colorspace_fragment>
      }`}));pil.renderOrder=2;pil.visible=false;g.add(pil);return {g,r,d,pil,k:0,glow:0};});
  const hsp=createSparks(hw,{max:260});hsp.points.renderOrder=9;const hands=createHands(hw,{pads,LC,LX,HIT,hsp,U:laneU});
  // 指の ボタン（画面の下）
  const keysEl=el('div','lanes',[0,1,2].map(l=>`<button data-l="${l}" style="--c:#${LC[l].toString(16).padStart(6,'0')}" aria-label="${['ひだり','まんなか','みぎ'][l]}"></button>`).join(''));root.prepend(keysEl);
  const st=document.createElement('style');st.textContent='.lanes{position:absolute;left:0;right:0;bottom:0;height:46%;display:flex;justify-content:center}.lanes button::before{content:"";position:absolute;inset:0;border-radius:28px 28px 0 0;background:linear-gradient(to top,var(--c),transparent 92%);opacity:var(--g,0)}.lanes button{position:relative;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;flex:1;max-width:190px;background:none;border-radius:0;touch-action:none!important}.sheet.pick{padding:16px 16px 18px;max-height:calc(100% - 96px);display:flex;flex-direction:column}.sheet.pick h1{margin:2px 0 4px;font-size:22px}.sheet.pick p{margin:0 0 8px}.sheet.pick .how{order:3;margin:10px 0 12px;padding:8px 10px;font-size:13px}.sheet.pick .big{order:4;flex:none}.songs{display:grid;grid-auto-rows:max-content;gap:7px;overflow-y:auto;min-height:0;padding:3px;overscroll-behavior:contain}.songs button{display:grid;grid-template-columns:54px 1fr auto;align-items:center;gap:10px;min-height:58px;padding:6px 12px 6px 7px;border-radius:18px;background:#fff6ec;color:var(--choco);text-align:left;box-shadow:inset 0 0 0 2px #f3d8cb;touch-action:pan-y}.songs button.on{background:color-mix(in srgb,var(--c) 26%,#fff8f0);box-shadow:inset 0 0 0 3px var(--c)}.songs i{width:54px;height:54px;border-radius:14px;background:var(--c);display:grid;place-items:center}.songs i{overflow:hidden}.songs i img{width:100%;height:100%;object-fit:cover;display:block}.how .own{width:100%;min-height:44px;background:none;color:var(--choco);font-size:14px;font-weight:700}.how .own b{color:var(--rose)}.songs i svg{width:34px;height:34px}.sheet.pick .who{align-self:center}.songs b{display:block;word-break:keep-all;overflow-wrap:anywhere;font-size:14.5px;line-height:1.3}.songs small{font-size:11.5px;opacity:.75;font-weight:600}.songs em{font-style:normal;text-align:right;white-space:nowrap}.songs em small{display:block}.songs u{text-decoration:none;color:#e6cbbf;font-size:14px}.songs u.f{color:#e0446c}@media(orientation:landscape) and (max-height:520px){.sheet.pick{width:min(640px,calc(100% - 32px));max-height:calc(100% - 20px)}.songs{grid-template-columns:1fr 1fr}.sheet.pick .how{display:none}.sheet.pick .big{margin-top:8px}}.tools{display:flex;gap:8px;flex:none}@media(max-width:480px){.top{gap:8px}.vs{padding:0 11px}.vs b{gap:5px;font-size:19px}.vs i{font-size:10.5px}.vs em{width:22px;height:22px}}@media(max-width:359px){.vs i{display:none}}.round.off#help{opacity:.45}.holdcall{position:absolute;left:0;right:0;top:15%;text-align:center;font-size:min(9.5vw,42px);font-weight:900;line-height:1.25;color:#fff;-webkit-text-stroke:8px #1f7f69;paint-order:stroke fill;animation:hcin .3s cubic-bezier(.2,1.7,.4,1) both,hcb .7s .3s infinite alternate ease-in-out}.holdcall.on{-webkit-text-stroke-color:#c67a10}.holdcall small{display:block;font-size:17px;-webkit-text-stroke-width:6px}.holdkey.go{background:var(--c);color:#3a1208;box-shadow:0 0 0 4px #fff8f0,0 0 26px 8px var(--c);font-size:19px}.holdkey{position:absolute;transform:translate(-50%,0);padding:5px 13px;border-radius:16px;background:#fff8f0;color:var(--choco);box-shadow:0 0 0 4px var(--c);font-weight:900;font-size:16px;white-space:nowrap}@keyframes hcin{from{transform:scale(.3);opacity:0}}@keyframes hcb{to{transform:scale(1.06)}}@media(orientation:landscape) and (max-height:520px){.holdcall{font-size:30px;top:17%}}@media(prefers-reduced-motion:reduce){.holdcall{animation:none}}.judge{position:absolute;left:0;right:0;top:39%;text-align:center;font-weight:900;font-size:27px;color:#fff;-webkit-text-stroke:6px #8f2440;paint-order:stroke fill;animation:jd .45s both}.judge small{display:block;font-size:17px}@keyframes jd{0%{transform:scale(1.4)}30%{transform:scale(1)}80%{opacity:1}100%{opacity:0}}';document.head.append(st);
  stage.onsize=(w,h)=>{hc.aspect=w/h;hc.fov=h>w?50:34;const wide=clamp((w/h)/(390/844),.8,3);hc.position.set(0,h>w?6.4:5.4,h>w?8.1/Math.min(1.15,wide):7.4);hc.lookAt(0,h>w?2.35:.55,-4);hc.updateProjectionMatrix();};stage.onsize(innerWidth,innerHeight);
  stage.render=()=>{renderer.autoClear=true;renderer.render(scene,camera);if(state==='run'||state==='ready'){renderer.autoClear=false;renderer.clearDepth();renderer.render(hw,hc);renderer.autoClear=true;}};

  const hud=topBar({title:'チョコリズムダンス'}),vs=versus(hud,{you:'マカロン',icon:'choco'});
  const help=el('button','round','<svg viewBox="0 0 24 24"><path d="M8 9a4 4 0 1 1 5.800 3.600c-1.300.7-1.800 1.300-1.800 2.700M12 19.200v.1"/></svg>');help.id='help';help.setAttribute('aria-label','あそびかた');{const s=$('#snd'),g=el('div','tools');s.replaceWith(g);g.append(help,s);}
  let state='menu',song=null,chart=null,play_=null,notes=[],score=0,rival=0,combo=0,best=0,hype=0,energy=.2,shot=0,shotAt=-1,lastBeat=-1,cut=null,ok=0,choice=0,time0=0,hits=[0,0,0],held=[null,null,null],holds=[0,0],file=null,paused=null,call=null,taught=false;
  const songTime=()=>play_?play_.time()-(audio.ctx?.outputLatency||0):-1;
  // 曲が ほんの少し ゆれても ずれないよう、譜面に入っている拍の時刻を たどる
  function beatAt(t){const b=chart.beatTimes;if(!b?.length)return (t-(chart.offset??0))*chart.bpm/60;if(t<=b[0])return (t-b[0])*chart.bpm/60;let a=0,z=b.length-1;if(t>=b[z])return z+(t-b[z])*chart.bpm/60;while(z-a>1){const m=a+z>>1;if(b[m]<=t)a=m;else z=m;}return a+(t-b[a])/(b[z]-b[a]);}
  const now_=()=>paused??window.__songT??songTime();
  // かさねる楽器: 7れんぞくごとに 1つ増え、みのがすと 1つ減る。1=ベル 2=手びょうしと シャカシャカ 3=ふんわり和音
  let lv=0,li=0;const LV=['','ベルが くわわった♪','てびょうしが くわわった♪','ぜんぶ そろった！ ごうか！'];
  const chordAt=t=>{const c=chart.chords;if(!c?.length)return null;let k=0;while(k+1<c.length&&c[k+1][0]<=t+.03)k++;const [,r,m]=c[k];return [0,m?3:4,7].map(x=>r+x);};
  function layers(){ // 音の時計で 少し先まで 予約する（指の おくれに かかわらず ぴったり重なる）
    const b=chart.beatTimes,cx=audio.ctx;if(!b||!cx||!play_?.start)return;const a=cx.currentTime-play_.start;
    while(li+1<b.length&&b[li]<a+.12){const i=li++,t=b[i];if(t<a-.02||t>(chart.outro??chart.length-1.2)||!lv)continue;const at=play_.start+t,h=(b[i+1]-t)/2,c=chordAt(t),g=i%(chart.beats||4),w=chart.beats===3;
      if(c){const up=[c[0]+72,c[1]+72,c[2]+72,c[0]+84];bell(up[i*2%4],at,.08,audio.music());bell(up[(i*2+1)%4],at+h,.065,audio.music());}
      if(lv>1){if(w?g>0:g===1||g===3)clap(at,w?.13:.2);shaker(at,.03);shaker(at+h,.055);}
      if(lv>2&&c){if(g===0)pad(c.map(x=>x+60),at,h*(w?5.4:3.4),.03);if(!w&&g===2)pad(c.map(x=>x+60),at+h,h*2.6,.027);bell(c[i%3]+84,at+h,.03,audio.music());}}
  }
  // 指のくせ: いつも同じだけ早い・おそい人は、判定の まんなかを そっと よせる（この端末に おぼえる）
  let adj=clamp(+(save.get().tapAdj??0)||0,-.09,.09),errs=[];
  function learn(e){errs.push(e);if(errs.length>16)errs.shift();if(errs.length>=8){const m=[...errs].sort((a,b)=>a-b)[errs.length>>1];adj=clamp(adj+(m-adj)*.25,-.09,.09);}}
  function judge(text,cls,n){root.querySelectorAll('.judge').forEach(e=>e.remove());const c=el('div','judge '+cls,text+(n>2?`<small>${n} れんぞく</small>`:''));root.append(c);setTimeout(()=>c.remove(),450);}
  function press(l){
    pads[l].k=1;laneU.p.value.setComponent(l,1);if(state!=='run'||paused!==null)return;const raw=now_(),t=raw-adj;
    let b=null,bd=GOOD;for(const n of notes){if(n.t>t+GOOD)break;if(n.done||n.l!==l)continue;const d=Math.abs(n.t-t);if(d<bd){bd=d;b=n;}}
    if(!b){sfx('tap');return;}b.done=true;const great=bd<GREAT;if(b.d){held[l]=b;b.stop=b.m?hold(b.m,(play_?.start??0)+b.t,.085):null;}ok++;hits[great?0:1]++;combo++;best=Math.max(best,combo);score+=great?3:2;hype=clamp(hype+(great?.035:.022));learn(raw-b.t);
    if(b.m){const at=(play_?.start??0)+b.t,c=great?chordAt(b.t):null;bell(b.m,at,great?.24:.17);if(c){const u=c.map(x=>x+12*Math.ceil((b.m+2-x)/12)).sort((x,y)=>x-y)[0];bell(u,at,.1);}if(hype>.5)bell(b.m+12,at+.03,.06);}else sfx('note',l);
    if(combo%7===0&&lv<3){lv++;pop(LV[lv],'gold');}
    judge(great?'さいこう！':'いいね！',great?'a':'b',combo);
    const p=new T.Vector3(LX[l],.35,HIT);hsp.burst(p,great?16:9,{speed:great?5:3.5,size:great?.55:.4,life:.55,color:LC[l],up:2});
    const w=me.root.position;for(let i=0;i<(great?3:1);i++)sparks.burst(new T.Vector3(w.x+rnd(-1,1),rnd(.6,2.4),w.z+.4),3+hype*5,{speed:3+hype*3,size:.45+hype*.4});
    const step=fever.hit(combo);hands.hit(l,great,fever.tier);if(step){hands.up(fever.tier);sfx('piyo',1.2);hype=clamp(hype+.12);if(b.m){const at=(play_?.start??0)+b.t,c=chordAt(b.t);if(c)for(let i=0;i<8;i++)bell(c[i%3]+72+12*Math.floor(i/3),at+.07*i,.09);}}else if(combo%10===0){conf.pop(new T.Vector3(rnd(-2,2),1.2,2),24+combo*.6,{speed:5+hype*5,up:9+hype*4,size:.12});if(combo%20===0){pop(combo+' れんぞく！','gold');sfx('piyo',1.15);for(const x of [-6,6])for(let i=0;i<26;i++)sparks.add(new T.Vector3(x+rnd(-.3,.3),.2,-1),new T.Vector3(rnd(-1.2,1.2),rnd(9,17),rnd(-1,1)),{size:1,life:1.1,g:-12});}}
  }
  // 長押しの おわり。さいごまで のばせたら おまけ。早く はなしても れんぞくは とぎれない
  function letGo(l,full=false){const b=held[l];if(!b)return;held[l]=null;b.stop?.();const t=now_()-adj;if(!full&&t<b.t+b.d-.24)return;
    taught=true;holds[0]++;score+=2;hype=clamp(hype+.05);judge('のび〜る！','a',0);hands.hit(l,true,fever.tier);if(b.m)bell(b.m+12,(play_?.start??0)+b.t+b.d,.13);const p=new T.Vector3(LX[l],.4,HIT);hsp.burst(p,22,{speed:6,size:.65,life:.75,color:HG,up:3});const w=me.root.position;sparks.burst(new T.Vector3(w.x,2,w.z+.4),8,{speed:5,size:.7});}
  keysEl.querySelectorAll('button').forEach(b=>{for(const k of ['pointerup','pointercancel'])b.addEventListener(k,()=>letGo(+b.dataset.l));b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}press(+b.dataset.l);});b.addEventListener('contextmenu',e=>e.preventDefault());});
  const KEY={ArrowLeft:0,KeyF:0,KeyA:0,ArrowDown:1,ArrowUp:1,Space:1,KeyS:1,KeyG:1,ArrowRight:2,KeyD:2,KeyH:2,KeyJ:2};
  addEventListener('keydown',e=>{if(e.repeat)return;const l=KEY[e.code];if(l!==undefined)press(l);});addEventListener('keyup',e=>{const l=KEY[e.code];if(l!==undefined)letGo(l);});addEventListener('blur',()=>[0,1,2].forEach(l=>letGo(l)));

  // はじめての ながいチョコが 出てきたら「ながおし だよ！」。できるまで、つぎの ながいチョコでも 知らせる。わっかの 下の札は 毎回 出す
  const pop=(...a)=>call?.e||toast(...a);
  function endCall(){call?.e?.remove();call?.k.remove();call=null;}
  const SAY={wait:['ながおし だよ！<small>きんの チョコが きたら おしたまま♪</small>','ながおし'],now:['おして〜！<small>おしたままに してね</small>','おして！'],on:['そのまま〜♪<small>おわるまで はなさないでね</small>','そのまま♪']};
  function teach(t){
    if(call){const {n,e,k}=call,on=held[n.l]===n,m=on?'on':t>n.t-GOOD?'now':'wait';if(!on&&(n.done||t>n.t+n.d)){endCall();return;}
      k.hidden=m==='wait'&&notes.some(o=>o.l===n.l&&!o.done&&o.t<n.t);if(m!==call.m){call.m=m;k.textContent=SAY[m][1];k.classList.toggle('go',m!=='wait');if(e){e.classList.toggle('on',on);e.innerHTML=SAY[m][0];}}return;}
    const n=notes.find(n=>n.d&&!n.done&&n.t>t&&n.t<=t+LOOK);if(!n)return;
    let e=null;if(!taught){root.querySelectorAll('.pop').forEach(e=>e.remove());e=el('div','holdcall',SAY.wait[0]);root.append(e);}
    const p=new T.Vector3(LX[n.l],.02,HIT).project(hc),k=el('div','holdkey',SAY.wait[1]);k.style.cssText=`left:clamp(72px,${(p.x+1)*50}%,calc(100% - 72px));top:min(calc(${(1-p.y)*50}% + 34px),calc(100% - 42px));--c:#${HG.toString(16)}`;k.hidden=true;root.append(k);call={n,e,k,m:'wait'};
  }
  // 上の ？: いつでも あそびかたを 見られる。おどっている間は 曲を とめて、つづきから
  let helping=false;
  help.onclick=async()=>{
    if(helping||help.classList.contains('off'))return;helping=true;const run=state==='run';let at=0;sfx('tap');
    if(run){[0,1,2].forEach(l=>letGo(l));at=Math.max(0,play_.time());paused=now_();play_.stop(.05);}
    await danceGuide(run?{foot:'きょくは とまっているよ。つづきから おどれるよ',go:'つづける！'}:{foot:'きんの チョコを とちゅうで はなしても だいじょうぶ！',go:'わかった！'});
    if(run){help.classList.add('off');await countdown();play_=file.play(.08,at);paused=null;help.classList.remove('off');}
    helping=false;
  };

  async function play(){
    help.classList.add('off');endCall();taught=false;paused=null;file=null;
    song=songs[choice]??null;state='ready';time0=stage.time;stageOutfit();
    if(song){[chart,file]=await Promise.all([fetch('./songs/'+song.chart).then(r=>r.json()),playFile('./songs/'+song.file)]).catch(()=>[null,null]);}
    if(!chart||!song)chart=demoChart();
    notes=chart.notes.map(([t,l,m,d])=>({t,l,m,d}));held.fill(null);holds=[0,notes.filter(n=>n.d).length];score=rival=combo=best=ok=0;hits=[0,0,0];hype=0;lv=li=0;fever.reset();errs=[];lastBeat=-1;shotAt=-1;vs.set(0,0);vs.bar(0);
    await countdown();await wait(250);play_=file?file.play(.15):playTune('dance',{gain:1.15});state='run';if(file)help.classList.remove('off');hint(holds[1]?'<b>わっか</b>に かさなったら タップ！ <b>きんのチョコ</b>は おしたまま♪':'チョコが <b>わっか</b>に かさなったら タップ！',3600);
  }
  async function finish(){
    [0,1,2].forEach(l=>letGo(l));endCall();help.classList.add('off');state='end';play_?.stop(.8);save.set({tapAdj:+adj.toFixed(3)});const total=notes.length,rate=ok/total,win=score>=rival,all=total>0&&ok===total,s=save.get(),bests={...(s.songBest??{})};if(song)bests[song.id]=Math.max(bests[song.id]??0,Math.min(100,Math.round(score/(total*3+holds[1]*2)*100)));save.set({songBest:bests,danceBest:Math.max(s.danceBest??0,score),danceLost:win?0:(s.danceLost??0)+1});
    if(all){fever.full();sfx('win');}else fever.reset();
    if(win){for(let i=0;i<5;i++)setTimeout(()=>conf.pop(new T.Vector3(rnd(-4,4),1,1),60,{speed:8,up:13,size:.15}),i*260);}
    await wait(all?3400:2100);const res=result({win,game:'dance',title:win?(all?'フルコンボ！！':rate>.93?'パーフェクト ダンス！':'ピヨの かち！'):'もうちょっと！',text:win?'マカロン「すっごい ノリノリ！ チョコ、あげるっ♪」':'マカロン「サビから いっしょに とぼうよ！」',score:`${score}<small> てん　／　マカロン ${rival} てん</small>`,line:`<p>さいこう ${hits[0]}・いいね ${hits[1]}・みおくり ${total-ok}${holds[1]?`・のび〜る ${holds[0]}/${holds[1]}`:''}／さいだい ${best} れんぞく</p>`});
    if(songs.length>1){const b=el('button','sub other','ほかの きょく');b.onclick=()=>{sfx('tap');location.reload();};root.querySelector('.result .row').append(b);} // えらぶ画面へ（えらんだ曲は おぼえている）
    help.classList.remove('off');if(await res==='again')play();
  }
  /* カメラワーク: 4拍か8拍ごとに 切りかえ。p=その間の すすみ 0..1 */
  const CAMS=[
    (p,o)=>{const a=lerp(-.75,.35,p);o.p.set(Math.sin(a)*9.2,2.4+p*.8,Math.cos(a)*9.2+1);o.l.set(0,1.5,.6);},          // まわりこみ
    (p,o)=>{o.p.set(-1.35+lerp(-.8,.9,p),lerp(.55,1.1,p),lerp(6.6,5,p));o.l.set(-1.35+.3*p,1.35,1.6);},                    // ピヨの ローアングル
    (p,o)=>{o.p.set(lerp(5,-5,smooth(0,1,p)),lerp(8.5,5.5,p),lerp(9.5,10.5,p));o.l.set(0,1.2,0);},                     // クレーン
    (p,o)=>{o.p.set(lerp(3.6,2.4,p),1.5,lerp(5.4,6,p));o.l.set(.2,1.35,1.3);},                                     // 2羽より
    (p,o)=>{const a=lerp(.2,2.0,smooth(0,1,p));o.p.set(Math.sin(a)*7.2,1.1+Math.sin(p*3.14)*2.4,Math.cos(a)*7.2);o.l.set(0,1.7,0);}, // ぐるっと
    (p,o)=>{o.p.set(0,lerp(1.1,2.8,p),lerp(11,7,1-(1-p)**3));o.l.set(0,lerp(3.4,1.9,p),0);},                       // ドリーイン
    (p,o)=>{o.p.set(lerp(-6,6,p),.7,7.4);o.l.set(lerp(-1,1,p),2.2,-1);}                                                // 床すべり
  ];
  const co={p:new T.Vector3(),l:new T.Vector3()},order=[0,1,3,2,6,1,4,5,3,0,4,6,1,2,5,4],O=new T.Object3D(),tmp=new T.Color(),v=new T.Vector3();
  stage.start((dt,now)=>{
    U.t.value=now;const bpm=chart?.bpm??150,t=state==='run'?now_():0,meter=chart?.beats??4;let beat=state==='run'?beatAt(t):state==='end'?now*2.2:now*2;const step=meter===3&&state==='run'?beat/3:beat; // ワルツは 1小節で 1歩
    const secE=state==='run'?(chart.sections??[[0,.6]]).filter(s=>s[0]<=t+.2).at(-1)?.[1]??.3:state==='end'?1:.45;hype=damp(hype,state==='run'?hype:.4,.5,dt);energy=damp(energy,clamp(secE*.55+hype*.6,0,1.1),3,dt);
    U.beat.value=Math.max(0,beat);U.energy.value=energy;U.hype.value=hype;U.hue.value=.02*Math.sin(now*.3);const f=((beat%1)+1)%1,pu=Math.exp(-f*4.5);
    if(state==='run'&&paused===null){
      layers();teach(t);
      if(window.__auto)for(const n of notes)if(!n.done&&!n.skip&&n.t<=t+.02){if(Math.random()<window.__auto)press(n.l);else n.skip=true;}
      let past=0;for(const n of notes){if(n.t>t)break;past++;if(!n.done&&t>n.t+GOOD){n.done=true;n.miss=true;if(combo>4)judge('おっとと','c',0);combo=0;fever.miss();lv=Math.max(0,lv-1);hype=Math.max(0,hype-.07);me.trip=.5;}}
      const lost=save.get().danceLost??0;for(const n of notes)if(n.d&&n.t+n.d<t)past+=2/3;rival=Math.round(past*3*Math.max(.3,.6-lost*.12));vs.set(score,rival);vs.bar(clamp(t/chart.length));if(t>chart.length)finish();
      if(Math.floor(beat)!==lastBeat){lastBeat=Math.floor(beat);if(lastBeat>=0){team.forEach(P=>{});if(energy>.55&&lastBeat%2===0)for(const x of [-7,7])sparks.burst(new T.Vector3(x,3.4,-4.4),5+energy*8,{speed:5,up:4,size:.6});if(energy>.75&&lastBeat%4===0)blobs.burst(new T.Vector3(pick([-7,7]),3,-4.4),14,{speed:3,up:7,r:[.05,.15]});}}
    }
    // 音符
    const used=[0,0,0],usedG=[0,0,0],want=[0,0,0];let ri=0;if(state==='run'){
      for(let l=0;l<3;l++){const b=held[l];if(!b)continue;if(t-adj>=b.t+b.d){letGo(l,true);continue;}pads[l].k=Math.max(pads[l].k,.7);laneU.p.value.setComponent(l,.8);if(Math.random()<dt*26)hsp.burst(new T.Vector3(LX[l],.35,HIT),2,{speed:3,size:.45,life:.45,color:HG,up:2});}
      for(const n of notes){if(n.t>t+LOOK||ri>=4)break;if(!n.d||n.t+n.d<t-.3)continue;const on=held[n.l]===n;if(n.done&&!on)continue;const near=on||n.t<t?1:clamp(1-(n.t-t)/LOOK);want[n.l]=Math.max(want[n.l],on?1:n.t<t?.6+.2*Math.sin(now*9):near*.55);drawRibbon(ribbons[ri++],n.l,on?0:Math.max(0,(n.t-t)/LOOK),clamp((n.t+n.d-t)/LOOK),on,near);}
      for(const n of notes){if(n.t>t+LOOK)break;if(n.done&&!n.miss)continue;let u=(n.t-t)/LOOK;if(n.d&&!n.done)u=Math.max(0,u);if(u<-.22)continue;const g=n.d?poolG[n.l][usedG[n.l]++]:pool[n.l][used[n.l]++];if(!g)continue;g.visible=true;g.position.set(LX[n.l],.34+Math.max(0,Math.sin(clamp(u*1.1)*Math.PI))*1.1,lerp(HIT,FAR,u));const s=(n.miss?.6:n.d?1.22:1)*clamp((1-u)*6),ha=g.children.at(-1);ha.scale.setScalar(n.d?1.7:1);ha.material.opacity=n.d?1:.7;g.scale.setScalar(s*(1+.08*pu));g.rotation.y=n.l===1?now*2:Math.sin(now*3+n.t)*.3;}}
    ribbons.forEach((m,i)=>{if(i>=ri)m.visible=m.cap.visible=false;});
    for(const [q,k] of [[pool,used],[poolG,usedG]])q.forEach((a,l)=>a.forEach((g,i)=>{if(i>=k[l])g.visible=false;}));
    pads.forEach((p,l)=>{p.k=damp(p.k,0,9,dt);laneU.p.value.setComponent(l,damp(laneU.p.value.getComponent(l),0,8,dt));p.g.scale.setScalar(1+.05*pu+p.k*.22);p.d.material.opacity=.2+p.k*.6+p.glow*.3;p.glow=damp(p.glow,want[l],14,dt);const hg=hands.glow(l),pa=Math.max(p.glow*.8,hg*.62);p.pil.visible=pa>.02;p.pil.material.uniforms.a.value=pa;p.pil.material.uniforms.c.value.copy(p.glow>.3?tmp.set(HG):hands.color(l));const gv=Math.max(p.glow*.6,hg*(.4+.1*fever.tier)).toFixed(2);if(gv!==p.gv){const st=keysEl.children[l].style;st.setProperty('--g',p.gv=gv);st.setProperty('--c','#'+(p.glow>.3?tmp.set(HG):hands.color(l)).getHexString());}});hands.update(dt,now,pu,state==='run'?combo:0,state==='run'?fever.tier:0);
    // おどり
    team.forEach((P,i)=>{if(state==='end'){P.rest();const w=score>=rival;(i===0?(w?P.cheer:P.sad):i===1?(w?P.idle:P.cheer):P.cheer)(dt);}else choreo(P,state==='run'?step:beat*.5,energy,i,dt);shs[i].position.x=P.root.position.x+P.body.position.x;shs[i].position.z=P.root.position.z+P.body.position.z;shs[i].material.opacity=.6*clamp(1-P.body.position.y*.5);});
    fever.update(dt,now,beat,pu,me,state==='run'&&paused===null);me.root.scale.setScalar(fever.scale());
    // 照明
    const lit=state==='run'?Math.round(2+hype*8):8;beams.forEach((m,i)=>{const rank=Math.abs(i-4.5)|0,on=rank*2<lit?1:0,s=i%2?1:-1;m.rotation.z=Math.sin(beat*Math.PI/4+i*.7)*.5+(i-4.5)*-.05;m.rotation.x=-.45+Math.cos(beat*Math.PI/8+i)*.28;tmp.setHSL((.93+i*.035+Math.floor(beat/8)*.13)%1,.85,.6);if(U.gold.value>.01)tmp.lerp(GOLD,U.gold.value*.8);if(U.rain.value>.01)tmp.lerp(RB.setHSL((i*.1+now*.25)%1,.95,.58),U.rain.value);m.material.uniforms.c.value.lerp(tmp,.1);m.material.uniforms.a.value=damp(m.material.uniforms.a.value,on*(.3+energy*.5+pu*.4*energy),8,dt);});
    const L=hype>.45&&state==='run'?12:0;lasers.count=L;for(let i=0;i<L;i++){O.position.set((i%2?1:-1)*8,9.5,-8);O.rotation.set(-.32-.12*Math.sin(beat*.8+i),(i%2?-1:1)*(.15+.5*((i>>1)/6)+.2*Math.sin(beat*Math.PI/4)),0,'YXZ');O.scale.set(1,1,1);O.translateZ(15);O.updateMatrix();lasers.setMatrixAt(i,O.matrix);lasers.setColorAt(i,tmp.setHSL((.9+i*.03)%1,1,.32+.2*pu));}lasers.instanceMatrix.needsUpdate=true;if(lasers.instanceColor)lasers.instanceColor.needsUpdate=true;
    front.intensity=130+energy*90+pu*60*energy;back1.intensity=40+energy*150*(.5+pu);back2.intensity=40+energy*150*(.5+Math.exp(-((f+.5)%1)*4.5));tmp.setHSL((.93+Math.floor(beat/4)*.07)%1,.9,.6);back1.color.lerp(tmp,.08);tmp.setHSL((.7+Math.floor(beat/4)*.07)%1,.8,.65);back2.color.lerp(tmp,.08);
    for(let i=0;i<40;i++)bulbs.setColorAt(i,tmp.setHSL(.1+.03*Math.sin(i),1,(i+Math.floor(beat*2))%3===0?.86:.32));bulbs.instanceColor.needsUpdate=true;
    crowd.forEach((c,i)=>{const sw=meter===3?step*2:beat,j=Math.abs(Math.sin((sw+(i%2)*.5)*Math.PI*.5))*(.15+energy*.55);O.position.set(c.x,c.y+j,c.z);O.rotation.set(0,0,Math.sin(sw*Math.PI*.5+c.p)*.09);O.scale.setScalar(1);O.updateMatrix();crowd.mesh.setMatrixAt(i,O.matrix);O.position.set(c.x+.5,c.y+j+1.05,c.z);O.rotation.z=Math.sin(sw*Math.PI*.5)*.55;O.updateMatrix();crowd.stick.setMatrixAt(i,O.matrix);});crowd.mesh.instanceMatrix.needsUpdate=crowd.stick.instanceMatrix.needsUpdate=true;
    if(stage.chan){stage.chan.rotation.y=now*.3;stage.chan.position.y=10.8+pu*.12*energy;}
    if(Math.random()<dt*(3+hype*46))sparks.add(v.set(rnd(-7,7),rnd(3,9),rnd(-5,4)),new T.Vector3(0,-.6,0),{size:.25+hype*.5,life:1.6,g:-.4});
    // カメラ
    let o=co,fovT=50;const P=stage.portrait;
    if(state==='run'&&beat>=0){const len=(secE>.8?4:8)*(meter===3?.75:1),n=Math.floor(beat/len);if(n!==shotAt){shotAt=n;co.snap=true;}const p=(beat/len)%1;CAMS[order[n%order.length]](calm?.5:p,o);fovT=50-pu*2.2*energy;const wide=fever.show>0;if(calm||wide)CAMS[0](.6,o);if(wide!==co.wide){co.wide=wide;co.snap=true;}}
    else if(state==='end'){const a=now*.35;o.p.set(Math.sin(a)*2.2,1.9,P?11.5:7.4);o.l.set(0,P?0:1.1,1.4);co.snap=false;}
    else{const a=Math.sin(now*.22)*.5;o.p.set(Math.sin(a)*(P?11.5:9),3,Math.cos(a)*(P?11.5:9));o.l.set(0,P?-.6:1,0);co.snap=false;}
    if(P&&state==='run'&&beat>=0){v.copy(o.p).sub(o.l);o.p.addScaledVector(v,order[shotAt%order.length]===1?.3:.52);if(Math.hypot(o.p.x,o.p.z)>8.6)o.p.y=Math.max(o.p.y,2.3);}
    {const w=innerWidth,h=innerHeight,off=state==='run'||state==='ready'?(P?.2:.1):0;co.off=damp(co.off??0,off,4,dt);if(Math.abs(co.off-(co.was??-1))>.0005||co.w!==w){co.was=co.off;co.w=w;camera.setViewOffset(w,h,0,Math.round(co.off*h),w,h);}} // 道の 上がわに おどりが見えるように
    if(co.snap||!co.on){co.on=true;co.snap=false;camera.position.copy(o.p);co.cl=o.l.clone();}else{const k=1-Math.exp(-(state==='run'?14:3)*dt);camera.position.lerp(o.p,k);co.cl.lerp(o.l,k);}camera.lookAt(co.cl);if(state==='run'&&!calm)camera.rotateZ(Math.sin(beat*Math.PI/8)*.035*(1+energy));stage.setFov(fovT);
    sparks.update(dt);conf.update(dt);blobs.update(dt);hsp.update(dt);
  });
  window.V={stage,fever,set combo(v){combo=v;},play,press,letGo,get holds(){return holds;},get state(){return state;},get s(){return [score,rival,combo,hype,energy];},get mix(){return {lv,li,adj,t:now_()};},get notes(){return notes;},set hype(v){hype=v;}};
  /* 曲えらび: 絵・曲名・むずかしさ。まえに えらんだ曲を おぼえておく */
  const keep=save.get().danceSong,sb=save.get().songBest??{};choice=query.get('song')?0:Math.max(0,songs.findIndex(s=>s.id===keep));
  const pickSong=songs.length?`<div class="songs" role="radiogroup" aria-label="きょく">${songs.map((s,i)=>`<button data-i="${i}" role="radio" aria-checked="${i===choice}" class="${i===choice?'on':''}" style="--c:${s.color??'#f48aa4'}"><i>${STAGE[s.id]?`<img src="./assets/stage/${s.id==='D9'?'D5':s.id}.jpg" alt="">`:songIcon(s.icon)}</i><span><b>${s.title??s.name}</b><small>${s.mood??''}</small></span><em aria-label="むずかしさ ${s.level??2}">${[1,2,3].map(n=>`<u class="${n<=(s.level??2)?'f':''}">♥</u>`).join('')}${sb[s.id]?`<small>${sb[s.id]}てん</small>`:''}</em></button>`).join('')}</div>`:'';
  const c=card({face:COL.mint,name:'うたひめ マカロン',title:'チョコリズム ダンス',text:'どの きょくで おどる？',how:'わっかに かさなったら <b>タップ</b>！',go:'おどる！',extra:pickSong});
  root.querySelector('.sheet')?.classList.add('pick');{const b=root.querySelector('.songs'),o=b?.querySelector('.on');if(o)b.scrollTop=o.offsetTop-b.offsetTop-b.clientHeight+o.offsetHeight+8;}
  root.querySelectorAll('.songs button').forEach(b=>b.onclick=()=>{choice=+b.dataset.i;save.set({danceSong:songs[choice].id});root.querySelectorAll('.songs button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b);});sfx('tap');});
  if(mine()){const h=root.querySelector('.sheet .how'),b=el('button','own'),show=()=>b.innerHTML=`おようふく： <b>${save.get().danceOwn?'じぶんの ふく':'きょくの いしょう'}</b> ⇄`;show();b.onclick=()=>{save.set({danceOwn:!save.get().danceOwn});sfx('tap');show();};h.replaceChildren(b);}
  c.then(async()=>{if(!save.get().danceGuide){help.classList.add('off');await danceGuide({foot:'もういちど みたい ときは、上の <strong>？</strong> を おしてね',go:'わかった！ おどる！'});save.set({danceGuide:true});}play();});
}
