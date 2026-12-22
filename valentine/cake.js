// ① 巨大ケーキ転がり。らせんの道（とい の形）を、重さ・遠心力・ジャンプのある玉で ころがる。
import {putOn,wearing} from './outfits.js';
import {T,createStage,makePiyo,createBlobs,createSplats,createSparks,createConfetti,swirlGeo,berryGeo,berryMat,heartGeo,paint,mat,chocoMat,glowTex,load,COL,clamp,lerp,smooth,damp,rnd,seeded,calm,save,query,$} from './kit.js';
import {audio,sfx,playTune} from './audio.js';
import {topBar,versus,card,countdown,toast,result,hint,floatAt,wait} from './ui.js';
import {plate as sign} from './art.js';
import {lens} from './lens.js';

const TAU=Math.PI*2,HALF=3.6,TURN=10,DROP=12,TURNS=3.35,END=TAU*TURNS,PLATE=-5,TOP=DROP*TURNS+3.5,G=26;
const radius=a=>9+TURN*a/TAU,height=a=>TOP-DROP*a/TAU;
// 道のり(m) ⇔ 角度
const N=900,len=new Float32Array(N+1);for(let i=1;i<=N;i++){const a=(i-.5)/N*END;len[i]=len[i-1]+Math.hypot(radius(a),TURN/TAU,DROP/TAU)*END/N;}
const LENGTH=len[N];
function angleAt(s){s=clamp(s,0,LENGTH);let a=0,b=N;while(b-a>1){const m=a+b>>1;if(len[m]<=s)a=m;else b=m;}return (a+(s-len[a])/(len[b]-len[a]))/N*END;}
const dish=x=>.036*x*x-.05*x;               // といの断面。外がわ（-x）が すこし高い
function at(s,x=0,out={p:new T.Vector3(),f:new T.Vector3(),r:new T.Vector3(),n:new T.Vector3()}){ // x+ は 画面の右＝ケーキの内がわ
  const over=s<0?s:s>LENGTH?s-LENGTH:0,a=angleAt(s),R=radius(a),c=Math.cos(a),q=Math.sin(a);
  out.f.set(-q*R+c*TURN/TAU,-DROP/TAU*(over?0:1),c*R+q*TURN/TAU).normalize();out.r.set(-c,0,-q);
  out.p.set(c*(R-x),height(a)+dish(x),q*(R-x)).addScaledVector(out.f,over);
  out.n.copy(out.r).multiplyScalar(-(.072*x-.05)).add(new T.Vector3(0,1,0)).normalize();out.a=a;return out;
}

function cakeMesh(){
  const pos=[],uv=[],ix=[],M=640;const prof=[];
  for(let i=0;i<=14;i++){const x=HALF-i/14*HALF*2;prof.push(['t',x]);}
  for(let i=0;i<=9;i++)prof.push(['w',i/9]);
  const W=prof.length;
  for(let j=0;j<=M;j++){const a=j/M*END,R=radius(a),y=height(a),c=Math.cos(a),q=Math.sin(a),s=len[Math.min(N,Math.round(j/M*N))];
    for(const [k,v] of prof){let rr,yy,u;if(k==='t'){rr=R-v;yy=y+dish(v);u=v;}else{const y0=y+dish(-HALF),y1=a+TAU>END?PLATE:Math.max(PLATE,y-DROP+dish(HALF)),e=Math.min(1.25,(y0-y1)/DROP);rr=R+HALF+v*(TURN-HALF*2)*e;yy=lerp(y0,y1,v);u=10+(y0-yy);}
      pos.push(c*rr,yy,q*rr);uv.push(s,u);}}
  for(let j=0;j<M;j++)for(let i=0;i<W-1;i++){if(i===14)continue;const a=j*W+i,b=a+W;ix.push(a,a+1,b,b,a+1,b+1);}
  // てっぺんの丘（はじめの1周の 内がわの かべと ふた）
  const o=pos.length/3,K=150;for(let j=0;j<=K;j++){const a=j/K*TAU,R=radius(a)-HALF,c=Math.cos(a),q=Math.sin(a),s=a*9;for(let i=0;i<=5;i++){const y=lerp(TOP+.35,height(a)+dish(HALF),i/5);pos.push(c*(R-.25*(1-i/5)),y,q*(R-.25*(1-i/5)));uv.push(s,10+(TOP+.35-y));}pos.push(0,TOP+.45,0);uv.push(s,30);pos.push(c*(R-.25),TOP+.35,q*(R-.25));uv.push(s,30);}
  for(let j=0;j<K;j++){const a=o+j*8,b=a+8;for(let i=0;i<5;i++)ix.push(a+i,a+i+1,b+i,b+i,a+i+1,b+i+1);ix.push(a+6,a+7,b+7);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide}),time={value:0};
  m.onBeforeCompile=s=>{s.uniforms.uT=time;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vS;uniform float uT;float gloss;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float river(vec2 p){float w=n2(vec2(p.x*.16-uT*.5,p.y*.7))*3.+n2(vec2(p.x*.42-uT*1.3,p.y*1.3+9.))*1.2;return .5+.32*sin(p.y*2.6+w*2.4)+.18*sin(p.y*6.1-w*3.+p.x*.12-uT*.8);}`)
    .replace('#include <map_fragment>',`gloss=0.;
      vec3 cho=vec3(.075,.017,.007),cre=vec3(.98,.86,.70),spo=vec3(.90,.58,.27),pin=vec3(.93,.29,.36),dar=vec3(.27,.092,.04),col;
      if(vS.y>29.)col=mix(cre,vec3(1.,.93,.86),n2(vS*3.));
      else if(vS.y>9.){float d=vS.y-10.;float drip=1.+1.5*pow(n2(vec2(vS.x*.62,1.)),1.6)+.55*n2(vec2(vS.x*1.7,7.));
        float w=d+.09*n2(vec2(vS.x*1.4,d*2.));float k=mod(w,4.1);float pore=n2(vec2(vS.x*6.,d*8.));
        col=k<1.55?spo:k<2.05?cre:k<3.55?mix(spo,dar,.86):pin;if(k<1.55||(k>2.05&&k<3.55))col*=.84+.26*pore;
        float e=smoothstep(drip+.03,drip-.03,d);col=mix(col,cho,e);gloss=e;}
      else{float x=abs(vS.y);float edge=2.95+.18*sin(vS.x*1.7)+.16*n2(vec2(vS.x*2.,4.));float e=smoothstep(edge+.05,edge-.05,x);
        float r=river(vS);col=mix(cre,mix(cho,vec3(.17,.05,.018),smoothstep(.45,1.,r)),e);gloss=e;}
      diffuseColor.rgb=col;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.78,.2,gloss);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(vS.y<9.&&gloss>.5){float e=.12;float a=river(vS);vec2 g=vec2(river(vS+vec2(e,0.))-a,river(vS+vec2(0.,e))-a)/e;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 ux=dFdx(vS),uy=dFdy(vS);vec3 t=normalize(dx*uy.y-dy*ux.y),b=normalize(dy*ux.x-dx*uy.x);normal=normalize(normal-(t*g.x+b*g.y)*.26*sign(ux.x*uy.y-ux.y*uy.x));}`);};
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;return {mesh,time};
}
function instanced(geo,material,list,scene){const m=new T.InstancedMesh(geo,material,list.length),q=new T.Object3D();list.forEach((o,i)=>{q.position.copy(o.p);q.rotation.set(0,o.y??0,0);if(o.n)q.quaternion.setFromUnitVectors(q.up,o.n).multiply(new T.Quaternion().setFromAxisAngle(q.up,o.y??0));q.scale.setScalar(o.s??1);q.updateMatrix();m.setMatrixAt(i,q.matrix);if(o.c)m.setColorAt(i,new T.Color(o.c));});m.frustumCulled=false;scene.add(m);return m;}
export function candleGeo(h=3,r=.42){const a=new T.CylinderGeometry(r,r*1.06,h,18,14);a.translate(0,h/2,0);const p=a.attributes.position,c=new Float32Array(p.count*3),k=new T.Color();for(let i=0;i<p.count;i++){const u=Math.atan2(p.getZ(i),p.getX(i))/TAU+p.getY(i)*.32;k.set(((u%1)+1)%1<.5?0xfff2df:0xf37f9c);c.set([k.r,k.g,k.b],i*3);}a.setAttribute('color',new T.BufferAttribute(c,3));return a.toNonIndexed();}
const FLAME=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
  vertexShader:`uniform float t;varying vec2 u;varying float k;void main(){u=uv;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);k=o.x+o.z;float s=length(instanceMatrix[0].xyz);vec4 m=modelViewMatrix*o;m.xy+=vec2((uv.x-.5)*1.5,(uv.y-.12)*2.1)*s;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform float t;varying vec2 u;varying float k;void main(){vec2 p=vec2((u.x-.5)*2.,u.y);p.x+=sin(p.y*7.-t*9.+k)*.13*p.y;float w=.42*sqrt(max(0.,p.y))*(1.-p.y)*2.1;float d=smoothstep(w,w*.35,abs(p.x))*smoothstep(1.,.72,p.y);float g=exp(-dot(p-vec2(0.,.35),p-vec2(0.,.35))*5.)*.5;vec3 c=mix(vec3(1.,.28,.05),vec3(1.,.93,.55),smoothstep(.1,.9,d*(1.2-p.y)));gl_FragColor=vec4(c*d*1.9+vec3(1.,.45,.2)*g,1.);}`});

// コース: いちごの ならび・クリームの山・ろうそく・チョコの滝
function layout(){
  const R=seeded(214),berries=[],creams=[],candles=[],falls=[],B=(s,x,h=0)=>berries.push({s,x,h});let s=34,i=0;
  const plan=['line','zig','cream','fall','candle','line','cream','gate','zig','fall','candle2','cream','line','gate','fall','zig','candle2','cream','gate','candle','fall','line','cream','zig','gate'];
  for(const k of plan){const side=(i++%2?1:-1);if(s>LENGTH-24)break;
    if(k==='line'){for(let j=0;j<6;j++)B(s+j*2.3,side*1.7);s+=22;}
    if(k==='zig'){for(let j=0;j<9;j++)B(s+j*2.5,Math.sin(j*.78)*2.1*side);s+=31;}
    if(k==='cream'){creams.push({s:s+4,x:side*.9});for(let j=0;j<6;j++)B(s+8.4+j*2.7,side*.9,1.3+Math.sin((j+.6)/6.2*Math.PI)*2.1);s+=33;}
    if(k==='candle'){candles.push({s:s+6,x:side*1.6});for(let j=0;j<5;j++)B(s+2+j*2.2,-side*1.6);s+=23;}
    if(k==='candle2'){candles.push({s:s+5,x:side*2},{s:s+15,x:-side*2});for(let j=0;j<4;j++)B(s+2+j*2,-side*1.6);for(let j=0;j<4;j++)B(s+12.4+j*2,side*1.6);s+=32;}
    if(k==='gate'){candles.push({s:s+7,x:-2.65},{s:s+7,x:2.65});for(let j=0;j<6;j++)B(s+2+j*2.1,0);s+=25;}
    if(k==='fall'){falls.push({s:s+6});for(let j=0;j<4;j++)B(s+12+j*2.2,side*.8);s+=30;}
  }
  return {berries,creams,candles,falls};
}

export default async function(){
  const stage=createStage({fov:60,sky:[0x6b4fa0,0xf59ab0,0xffdfb8],far:700}),{scene,camera}=stage;
  scene.fog=new T.Fog(0xf7b0b2,90,330);
  scene.add(new T.HemisphereLight(0xfff0f0,0xc97f78,1.35));const sun=new T.DirectionalLight(0xffe6c4,2.5);sun.position.set(-50,90,40);scene.add(sun);
  const cake=cakeMesh();scene.add(cake.mesh);
  const {berries,creams,candles,falls}=layout();
  // 外がわの クリームのふち と かざり
  const lip=[],deco=[],deco2=[],lipC=[];for(let s=0,i=0;s<LENGTH;s+=1.42,i++){const o=at(s,-HALF-.12);lip.push({p:o.p.clone(),y:i,s:.86,c:i%6===0?0xffb3c4:0xfff3e2});}
  for(let s=9,i=0;s<LENGTH-6;s+=8.6,i++){const o=at(s,HALF+1.25),q=o.p.clone();q.y+=3.4+(i%3)*1.7;(i%2?deco:deco2).push({p:q,y:-o.a-Math.PI/2,s:i%2?1.3:1.05,c:[COL.pink,COL.berry,COL.gold][i%3]});}
  instanced(swirlGeo(.92,1.05,1.6,14,8),mat(0xffffff,.62),lip,scene);
  const bm=berryMat();instanced(berryGeo(),bm,deco,scene);instanced(heartGeo(1,.4,6),mat(0xffffff,.25),deco2,scene);
  // チョコプレート: てっぺんと、道のわきの かべ
  {const t=sign('ハッピー\nバレンタイン',{w:7.6,h:4.6,d:.34,ribbon:true});const o=at(2,0);t.position.set(0,TOP+2.9,0);t.rotation.set(-.12,2.2+Math.PI*0,0);t.position.x-=0;scene.add(t);const b=t.clone();b.rotation.y+=Math.PI;scene.add(b);
    const words=['ころころ\nころがれ！','もっと\nあまく！','いちごが\nいっぱい','あと\nすこし！'];words.forEach((w,i)=>{const o=at(LENGTH*(.17+i*.24),HALF+1.35),m=sign(w,{w:4.6,h:2.8,d:.22,ribbon:i%2>0});m.position.copy(o.p);m.position.y+=3.9;m.lookAt(m.position.clone().addScaledVector(o.r,-6).addScaledVector(o.f,-5.4));scene.add(m);});}
  // コースの物
  const bInst=instanced(berryGeo(),bm,berries.map(b=>({p:new T.Vector3()})),scene);
  instanced(swirlGeo(1.35,1.55,2.4,24,18),mat(0xfff4e4,.55),creams.map(c=>{const o=at(c.s,c.x);return {p:o.p.clone(),n:o.n.clone()};}),scene);
  instanced(candleGeo(),paint(.4),candles.map(c=>{const o=at(c.s,c.x);return {p:o.p.clone()};}),scene);
  const lights=[];for(let s=5,i=0;s<LENGTH;s+=15,i++){const o=at(s,-HALF-.1);lights.push({p:o.p.clone().add(new T.Vector3(0,.7,0)),s:.62});}
  instanced(candleGeo(),paint(.4),lights,scene);
  const flame=FLAME();const fm=instanced(new T.PlaneGeometry(1,1),flame,[...candles.map(c=>({p:at(c.s,c.x).p.clone().add(new T.Vector3(0,3.02,0)),s:1.15})),...lights.map(l=>({p:l.p.clone().add(new T.Vector3(0,1.86,0)),s:.72}))],scene);fm.renderOrder=4;
  // チョコの滝の門
  const fallMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;varying vec3 v;void main(){u=uv;v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float t;varying vec2 u;float h(float p){return fract(sin(p*91.7)*4375.5);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
    void main(){float c=n(u.x*13.)*.6+n(u.x*31.+4.)*.4;float w=n(u.x*22.+n(u.y*3.+t*4.)*1.2);float s=smoothstep(.62,1.,sin(u.x*70.+sin(u.y*9.+t*13.)*1.5)*.5+.5)*.5;vec3 k=mix(vec3(.12,.035,.014),vec3(.36,.14,.06),c*.7+w*.3)+vec3(1.,.75,.55)*s*(.25+.4*w);
    float a=smoothstep(.0,.06,u.y-.02-.12*n(u.x*18.+t*6.))*(.93+.07*w);gl_FragColor=vec4(k,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  const falling=[];
  for(const f of falls){const o=at(f.s,0),g=new T.Group();g.position.copy(o.p);g.rotation.y=Math.atan2(o.f.x,o.f.z);
    const beam=new T.Mesh(new T.CapsuleGeometry(.62,HALF*2+.5,6,16),chocoMat());beam.rotation.z=Math.PI/2;beam.position.y=6.6;g.add(beam);
    for(const k of [-1,1]){const p=new T.Mesh(new T.CylinderGeometry(.46,.56,7,16),mat(k<0?COL.pink:0xfff0dc,.4));p.position.set(k*(HALF+.35),3.3,0);g.add(p);}
    const h=new T.Mesh(heartGeo(2.1,.5),mat(COL.berry,.18));h.position.set(0,8.2,0);h.rotation.y=Math.PI;g.add(h);
    const w=new T.Mesh(new T.PlaneGeometry(HALF*2,6.5),fallMat);w.position.y=3.25;w.rotation.y=Math.PI;g.add(w);scene.add(g);falling.push(w);}
  // まわりの お菓子の国
  const plate=new T.Mesh(new T.CylinderGeometry(98,92,1.6,96),mat(0xffeee2,.3));plate.position.y=PLATE-.8;scene.add(plate);
  const rim=new T.Mesh(new T.TorusGeometry(97,1.5,10,120),mat(COL.pink,.3));rim.rotation.x=Math.PI/2;rim.position.y=PLATE+.3;scene.add(rim);
  const table=new T.Mesh(new T.CircleGeometry(420,64),mat(0xd96f86,.8));table.rotation.x=-Math.PI/2;table.position.y=PLATE-2;scene.add(table);
  {const R=seeded(7),shell=[],fill=[],hearts=[],big=[];const sh=new T.SphereGeometry(1,24,10,0,TAU,0,Math.PI/2);sh.scale(1,.62,1);
    for(let i=0;i<34;i++){const a=R()*TAU,d=118+R()*120,s=6+R()*9;const n=1+(R()*4|0);for(let j=0;j<n;j++){const y=PLATE-2+j*s*1.2,c=[0xffb9cb,0xfff0c9,0xc8e8d5,0xd9c4f0,0x9a5a3a][(i+j)%5];shell.push({p:new T.Vector3(Math.cos(a)*d,y+s*.68,Math.sin(a)*d),s,c});fill.push({p:new T.Vector3(Math.cos(a)*d,y+s*.42,Math.sin(a)*d),s,c});}}
    instanced(sh,mat(0xffffff,.55),shell,scene);instanced(new T.CylinderGeometry(.98,1,.84,24),mat(0xffffff,.6),fill,scene);
    for(let i=0;i<26;i++){const a=R()*TAU,d=60+R()*30;if(i%2)big.push({p:new T.Vector3(Math.cos(a)*d,PLATE+3,Math.sin(a)*d),y:R()*6,s:7+R()*4});}
    instanced(berryGeo(),bm,big,scene);
    const c=(await load('../assets/castle.glb')).clone(true),b=new T.Box3().setFromObject(c),q=c.scale.x*95/(b.max.y-b.min.y);c.scale.setScalar(q);c.position.set(-190,PLATE-14,150);c.rotation.y=2.1;scene.add(c);}
  const floaters=[];for(let i=0;i<26;i++){const m=new T.Mesh(heartGeo(rnd(1.2,3.2),.45,6),mat([COL.pink,COL.berry,0xffd2dd][i%3],.25));const a=rnd(TAU),d=rnd(46,64);m.position.set(Math.cos(a)*d,rnd(6,58),Math.sin(a)*d);m.userData={y:m.position.y,w:rnd(.4,1.2),a};scene.add(m);floaters.push(m);}
  // ゴールの 大きなチェリー
  const goal=at(LENGTH),CH=5.2,cherryAt=goal.p.clone().addScaledVector(new T.Vector3(goal.f.x,0,goal.f.z).normalize(),40);cherryAt.y=PLATE+CH*.9;
  const cherry=new T.Group(),cb=new T.Mesh(new T.SphereGeometry(CH,48,32),new T.MeshPhysicalMaterial({color:0xc90f2c,roughness:.12,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.5}));
  {const p=cb.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(x,z);if(y>0)p.setY(i,y-1.5*Math.exp(-d*d*.8));}cb.geometry.computeVertexNormals();}
  const stem=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,3.6,0],[.2,5.5,0],[1.2,7.6,.3],[3.2,9,.6]].map(v=>new T.Vector3(...v))),20,.22,8),mat(0x5b8a3c,.6));
  cherry.add(cb,stem);cherry.position.copy(cherryAt);cherry.rotation.z=.12;scene.add(cherry);
  {const ring=[];for(let i=0;i<14;i++){const a=i/14*TAU;ring.push({p:new T.Vector3(cherryAt.x+Math.cos(a)*6.6,PLATE,cherryAt.z+Math.sin(a)*6.6),y:i,s:2.6});}instanced(swirlGeo(1,1.1,1.8,20,12),mat(0xfff3e2,.6),ring,scene);}
  const ringH=[];for(let i=0;i<3;i++){const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:40},(_,k)=>{const t=k/40*TAU;return new T.Vector3(16*Math.sin(t)**3,13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t),0).multiplyScalar(.29);}),true),70,.28,8,true),new T.MeshStandardMaterial({color:COL.gold,emissive:0xff7a30,emissiveIntensity:.5,roughness:.25}));scene.add(m);ringH.push(m);}

  const floorY=(x,z,y)=>{ // その場所の すぐ下の面
    const d=Math.hypot(x,z);let a=Math.atan2(z,x);if(a<0)a+=TAU;let best=PLATE;for(let k=0;k<5;k++){const t=a+k*TAU;if(t>END)break;const u=radius(t)-d;if(Math.abs(u)<HALF+.2){const h=height(t)+dish(u);if(h<y+1.2)best=Math.max(best,h);}}return best;};
  const splats=createSplats(scene,{max:110}),blobs=createBlobs(scene,{max:460,floor:floorY,onLand:(b,f)=>{if(b.r>.13&&f<=PLATE+.01)splats.add(b.p.setY(f+.01),new T.Vector3(0,1,0),b.r*2.6);}});
  const sparks=createSparks(scene),conf=createConfetti(scene);
  const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({map:glowTex(),color:0x1c0704,transparent:true,opacity:.65,depthWrite:false}));shadow.renderOrder=1;const shadow2=shadow.clone();scene.add(shadow,shadow2);

  /* 玉（ピヨ） */
  async function makeBall(wear){
    const P=await makePiyo({height:1,wear,choco:true}),ball=new T.Group();P.root.position.y=-.5;ball.add(P.root);scene.add(ball);
    return {P,ball,s:0,x:0,v:0,vx:0,h:0,vh:0,r:.62,q:new T.Quaternion(),air:0,stuck:[],flash:0,squash:0,sv:0};
  }
  const me=await makeBall(null),you=await makeBall('ribbon');putOn(me.P,{head:wearing().head});
  const hud=topBar({title:'巨大ケーキ転がり'}),vs=versus(hud,{you:'ココ',icon:'berry'});
  let state='menu',tune=null,tx=0,score=0,rivalScore=0,goalRival=0,t=0,cam={p:new T.Vector3(),l:new T.Vector3()},hurt=0,slow=1,fly=null,combo=0,comboT=0,growth=0,starts=0;
  const o1=at(0),o2=at(0),o3=at(0),v=new T.Vector3(),q=new T.Quaternion(),dummy=new T.Object3D();

  function reset(){
    score=rivalScore=0;t=0;tx=0;hurt=0;slow=1;fly=null;combo=0;growth=0;
    for(const b of [me,you]){b.s=2.5;b.x=b===me?-1.2:1.4;b.v=0;b.vx=0;b.h=b.vh=0;b.r=.62;b.q.identity();b.stuck.forEach(m=>m.removeFromParent());b.stuck=[];b.P.rest();b.P.cocoa.uCover.value=0;b.P.cocoa.uRound.value=0;b.ball.visible=true;b.P.root.position.y=-.5;b.squash=b.sv=0;}
    tx=me.x;berries.forEach(b=>b.got=false);creams.forEach(c=>c.hit=false);candles.forEach(c=>c.hit=false);falls.forEach((f,i)=>{f.hit=false;falling[i].visible=true;});
    splats.clear();cherry.scale.set(1,1,1);cherry.userData={k:0,v:0};vs.set(0,0);vs.bar(0);
    const lost=save.get().cakeLost??0;goalRival=Math.max(15,60-lost*12);
  }
  function grow(amount,b=me){b.grow=(b.grow??0)+amount;}
  function stick(b){ // つぶつぶの いちごが 玉に くっつく
    if(b.stuck.length>30)return;const m=new T.Mesh(berryGeo(),bm);do{v.set(rnd(-1,1),rnd(-1,1),rnd(-1,1));}while(v.lengthSq()>1||v.lengthSq()<.1);v.normalize();if(v.z>.3&&v.y>-.55){v.z*=-1;}
    m.position.copy(v).multiplyScalar(.55).add(new T.Vector3(0,.5,0));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v);m.scale.setScalar(.01);m.userData.to=rnd(.17,.25);b.P.root.add(m);b.stuck.push(m);
  }
  function roll(b,dt){
    const o=at(b.s,b.x,o3);b.grow=Math.max(0,(b.grow??0));const g=Math.min(b.grow,dt*.5);b.grow-=g;b.r=Math.min(1.5,b.r+g);
    b.sv+=(-b.squash*210-b.sv*13)*dt;b.squash+=b.sv*dt;
    v.copy(o.p).addScaledVector(o.n,b.r*(1-Math.max(0,b.squash)*.5)+b.h);b.ball.position.copy(v);
    const ang=b.v*dt/b.r;q.setFromAxisAngle(o.r,-ang);b.q.premultiply(q);q.setFromAxisAngle(o.f,b.vx*dt/b.r*.9);b.q.premultiply(q).normalize();b.ball.quaternion.copy(b.q);
    const s=b.r/.52;b.ball.scale.setScalar(s);
    const k=smooth(.62,1.15,b.r);b.P.cocoa.uRound.value=damp(b.P.cocoa.uRound.value,Math.min(1,b.tuck*(.42+.58*k)),5,dt);b.P.cocoa.uCover.value=damp(b.P.cocoa.uCover.value,clamp((b.r-.62)/.62)*.98,4,dt);b.P.cocoa.uWob.value=clamp(b.squash*3,-1,1);
    b.P.wings(.25+.2*Math.sin(t*20),.25-.2*Math.sin(t*20));b.P.legs(-.7,-.7);
    for(const m of b.stuck)m.scale.setScalar(damp(m.scale.x,m.userData.to,9,dt));
  }
  function step(b,dt,target){
    const u=b.s/LENGTH,a=angleAt(b.s),R=radius(a),vmax=lerp(13.5,25,smooth(0,.85,u))*(b===me&&hurt>0?.55:1);
    const pull=G*(DROP/TAU)/R*2.1;b.v+=((b.v<vmax?pull+4:0)-Math.max(0,b.v-vmax)*2.4)*dt; // 重さで 加速
    b.v=Math.max(3,b.v);b.s+=b.v*dt;
    const grip=b.h>.05?.35:1,cent=-.13*b.v*b.v/R;      // 遠心力は 外（-x）へ
    b.vx+=((target-b.x)*62*grip-b.vx*11.5*grip-(.072*b.x-.05)*G*.6+cent)*dt;b.x+=b.vx*dt;
    const lim=HALF-.35-b.r*.5;if(Math.abs(b.x)>lim){b.x=Math.sign(b.x)*lim;if(Math.abs(b.vx)>5&&b===me){blobs.burst(b.ball.position,6,{speed:4,up:3,r:[.05,.12]});}b.vx*=-.3;}
    if(b.h>0||b.vh>0){b.vh-=G*dt;b.h+=b.vh*dt;if(b.h<=0){const hit=-b.vh;b.h=0;b.vh=hit>9?hit*.32:0;b.sv+=hit*.55;if(b===me){at(b.s,b.x,o3);blobs.burst(o3.p,Math.round(hit*2.4),{speed:7,up:5,r:[.06,.2],dir:o3.f});sfx('splat',.9);stage.kick(hit*.008);if(hit>9)lens(3,.8);grow(.03);}}}
  }
  const scr=p=>{v.copy(p).project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];};
  function touch(){
    for(let i=0;i<berries.length;i++){const b=berries[i];if(b.got||Math.abs(b.s-me.s)>2.2)continue;const reach=me.r+.62;if(Math.hypot((b.s-me.s)*.75,b.x-me.x,(b.h+.75-(me.h+me.r))*.7)<reach){b.got=true;score++;combo++;comboT=1.1;sfx('berry');stick(me);grow(.012);at(b.s,b.x,o3);o3.p.y+=1+b.h;sparks.burst(o3.p,9,{speed:5,size:.6,life:.6});if(combo%10===0){toast(combo+' れんぞく！','gold');}}}
    for(const c of creams){if(c.hit||Math.abs(c.s-me.s)>1.1||me.h>1.2)continue;if(Math.abs(c.x-me.x)<1.25+me.r*.6){c.hit=true;me.vh=12.2;me.h=.05;me.sv-=7;me.v=Math.max(me.v,15);sfx('boing');at(c.s,c.x,o3);creamBits.burst(o3.p,30,{speed:7,up:8,r:[.08,.26],dir:o3.f});floatAt('ぽよーん！',...scr(me.ball.position));}}
    for(const c of candles){if(c.hit||Math.abs(c.s-me.s)>.9||me.h>3)continue;if(Math.abs(c.x-me.x)<.42+me.r*.72){c.hit=true;hurt=.9;me.v*=.55;me.vx+=(me.x-c.x>0?1:-1)*7;sfx('hiss');stage.kick(.16);navigator.vibrate?.(40);
      const lose=Math.min(2,score);score-=lose;for(let k=0;k<lose;k++)me.stuck.pop()?.removeFromParent();me.r=Math.max(.7,me.r-.08);sparks.burst(me.ball.position,22,{speed:7,size:.7,color:0xff9a3d});blobs.burst(me.ball.position,26,{speed:8,up:7});floatAt('あちち！',...scr(me.ball.position));}}
    falls.forEach((f,i)=>{if(f.hit||me.s<f.s-.6)return;f.hit=true;falling[i].visible=false;setTimeout(()=>falling[i].visible=true,1300);sfx('splat',.7);sfx('whoosh');grow(.17);me.sv+=6;at(f.s,me.x,o3);o3.p.y+=1.6;blobs.burst(o3.p,95,{speed:13,up:10,r:[.08,.36],dir:o3.f});lens(13,1.35);stage.kick(.14);toast('チョコまみれ！','choco');});
  }
  // 白いクリームの つぶ
  const creamBits=createBlobs(scene,{max:120,material:mat(0xfff4e6,.5),floor:floorY});

  function startFly(){
    state='fly';fly={t:0,p:me.ball.position.clone(),T:2.15,hit:false};at(LENGTH,0,o3);const to=cherryAt.clone();to.y+=CH*.86+me.r*.6;const g=19;fly.g=g;fly.v=to.clone().sub(fly.p).multiplyScalar(1/fly.T);fly.v.y+=g*fly.T/2;fly.side=o3.r.clone().negate();
    for(let i=0;i<3;i++){const k=.24+i*.22,u=k*fly.T;ringH[i].position.copy(fly.p).addScaledVector(fly.v,u);ringH[i].position.y-=g*u*u/2;ringH[i].lookAt(ringH[i].position.clone().add(v.copy(fly.v).setY(fly.v.y-g*u)));ringH[i].userData={k:u};}
    sfx('whoosh');blobs.burst(me.ball.position,60,{speed:10,up:9,dir:o3.f});toast('とんでけーっ！','gold');
  }
  function land(){
    fly.hit=true;fly.land=0;sfx('boing');sfx('splat',.6);stage.kick(.4);lens(16,1.5);navigator.vibrate?.([50,30,80]);
    cherry.userData.v=-9;const p=me.ball.position;blobs.burst(p,170,{speed:17,up:16,r:[.1,.5]});conf.pop(p,150,{speed:16,up:20,size:.34});sparks.burst(p,80,{speed:14,size:1.4,life:1.5});
    // 殻がはじけて ピヨが 出てくる
    me.stuck.forEach(m=>{blobs.add(p,v.set(rnd(-9,9),rnd(6,15),rnd(-9,9)),.01);m.removeFromParent();});
    const n=me.stuck.length;rain=[];for(let i=0;i<Math.max(12,n);i++){const m=new T.Mesh(berryGeo(),bm);m.scale.setScalar(rnd(.8,1.3));m.position.copy(p);m.userData={v:new T.Vector3(rnd(-10,10),rnd(9,19),rnd(-10,10)),w:rnd(-8,8)};scene.add(m);rain.push(m);}
    me.stuck=[];me.P.cocoa.uRound.value=0;me.P.cocoa.uCover.value=.28;me.r=.9;tune?.stop(.5);
  }
  let rain=[];
  async function finish(){
    const win=score>=rivalScore;state='end';const s=save.get();save.set({cakeBest:Math.max(s.cakeBest??0,score),cakeLost:win?0:(s.cakeLost??0)+1});
    await wait(1900);
    const r=await result({win,game:'cake',title:win?'ピヨの かち！':'あとちょっと！',text:win?'ココ「まいりました〜！ とくせいチョコ、どうぞ！」':'ココ「チョコの滝と クリームの山が コツだよ！」',score:`${score}<small> こ　／　ココ ${rivalScore} こ</small>`});
    if(r==='again')play(true);
  }
  async function play(quick=false){
    rain.forEach(m=>m.removeFromParent());rain=[];reset();state='ready';stateT=0;await wait(quick?250:1100);await countdown();state='run';starts=t=0;me.vh=7;me.h=.05;you.vh=6;you.h=.05;sfx('piyo');tune?.stop();tune=playTune('roll');hint('ゆびを よこに うごかして ころがろう');
  }
  let stateT=0;
  // 指1本: 画面のどこでも よこにすべらせる
  let drag=null;const cv=stage.canvas;cv.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX};cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;tx=clamp(tx+(e.clientX-drag.x)/Math.min(innerWidth,520)*10.5,-3.1,3.1);drag.x=e.clientX;});
  for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,()=>drag=null);
  const keys={};addEventListener('keydown',e=>keys[e.code]=true);addEventListener('keyup',e=>keys[e.code]=false);

  const want=new T.Vector3(),look=new T.Vector3();
  stage.start((raw,time)=>{
    slow=damp(slow,state==='fly'&&!fly.hit&&fly.t>.35&&fly.t<1.75?.42:1,6,raw);const dt=raw*slow;t+=dt;stateT+=raw;
    cake.time.value=time;fallMat.uniforms.t.value=time;flame.uniforms.t.value=time;
    for(const f of floaters){f.position.y=f.userData.y+Math.sin(time*f.userData.w+f.userData.a)*1.6;f.rotation.y=time*f.userData.w;}
    ringH.forEach(r=>r.visible=state==='fly'||state==='end');
    for(let i=0;i<berries.length;i++){const b=berries[i];if(b.s<me.s-2.2||b.s>me.s+120){if(b.off)continue;b.off=true;dummy.scale.setScalar(0);}else{b.off=false;at(b.s,b.x,o2);dummy.position.copy(o2.p).addScaledVector(o2.n,.85+b.h+Math.sin(time*4+b.s)*.12);dummy.rotation.set(.15,time*2.4+b.s*.3,.2);dummy.scale.setScalar(b.got?0:1.02);}dummy.updateMatrix();bInst.setMatrixAt(i,dummy.matrix);}bInst.instanceMatrix.needsUpdate=true;
    if(state==='menu'||state==='ready'){
      for(const b of [me,you]){at(b.s,b.x,o1);const s=b.r/.52;b.ball.scale.setScalar(s);b.ball.position.copy(o1.p).y+=.5*s;b.ball.rotation.set(0,Math.atan2(o1.f.x,o1.f.z)+(b===me?.25:-.25)*(state==='menu'?1:0),0);b.q.copy(b.ball.quaternion);b.P.idle(dt);b.tuck=0;if(state==='menu'&&b===you)b.P.wings(.8+.2*Math.sin(time*8),.1);}
    }
    if(state==='run'){
      if(keys.ArrowLeft||keys.KeyA)tx=Math.max(-3.1,tx-9*dt);if(keys.ArrowRight||keys.KeyD)tx=Math.min(3.1,tx+9*dt);if(window.__auto){if(window.__auto<1){tx=(berries.find(b=>b.s>me.s+3)?.x??0)*window.__auto+Math.sin(t*2.1)*(1-window.__auto)*3;}else{const n=berries.find(b=>!b.got&&b.s>me.s+1);if(n)tx=n.x;}}
      hurt=Math.max(0,hurt-dt);comboT-=dt;if(comboT<0)combo=0;for(const b of [me,you])b.tuck=Math.min(1,b.tuck+dt*2.6);
      step(me,dt,tx);touch();me.r=Math.min(1.5,me.r+dt*.006);
      // ココは すこし前を ころがる（近すぎると よける）
      const lead=5.2+Math.sin(t*.55)*2.6,ys=me.s+lead,near=berries.find(b=>b.s>you.s+2);step(you,dt,clamp((near?.x??0)*-.75+Math.sin(t*1.3)*.9,-2.6,2.6));you.v=damp(you.v,me.v+(ys-you.s)*1.5,5,dt);
      const pace=Math.floor(smooth(0,.96,me.s/LENGTH)*goalRival);if(pace>rivalScore){rivalScore=pace;stick(you);grow(.02,you);}
      roll(me,dt);roll(you,dt);
      if(me.h<.02){at(me.s-me.r*.4,me.x,o3);const n=me.v*dt*2.2;for(let i=0;i<n||Math.random()<n%1;i++){v.copy(o3.r).multiplyScalar(rnd(-3.4,3.4)).addScaledVector(o3.f,me.v*rnd(.1,.55));v.y+=rnd(1.5,5.5);blobs.add(want.copy(o3.p).addScaledVector(o3.r,rnd(-.6,.6)*me.r),v,rnd(.045,.15)*(1+me.r*.4),.8);}}
      vs.set(score,rivalScore);vs.bar(me.s/LENGTH);
      if(me.s>=LENGTH){you.ball.visible=false;rivalScore=goalRival;vs.set(score,rivalScore);startFly();}
    }
    if(state==='fly'||state==='end'){
      if(!fly.hit){fly.t+=dt;me.ball.position.copy(fly.p).addScaledVector(fly.v,fly.t);me.ball.position.y-=fly.g*fly.t*fly.t/2;q.setFromAxisAngle(fly.side,dt*9);me.ball.quaternion.premultiply(q);
        for(const r of ringH)if(fly.t>r.userData.k&&!r.userData.done){r.userData.done=true;sfx('gem',1);sparks.burst(r.position,40,{speed:9,size:1,life:.9});}
        if(Math.random()<.8)blobs.add(me.ball.position,v.set(rnd(-2,2),rnd(-1,3),rnd(-2,2)),rnd(.08,.26),1.4);sparks.add(me.ball.position,v.set(rnd(-2,2),rnd(-2,2),rnd(-2,2)),{size:.9,life:.8});
        if(fly.t>=fly.T){land();finish();}}
      else{fly.land+=raw;const k=clamp(fly.land/1.15);const top=cherryAt.y+CH*.86*cherry.scale.y;const s=lerp(me.ball.scale.x,2.1,1-Math.exp(-6*raw));me.ball.scale.setScalar(s);
        {const cx=camera.position.x-cherryAt.x,cz=camera.position.z-cherryAt.z,cd=Math.hypot(cx,cz);me.ball.position.set(cherryAt.x+cx/cd*1.9*k,top+.46*s+Math.sin(k*Math.PI)*8,cherryAt.z+cz/cd*1.9*k);}at(LENGTH,0,o3);const face=Math.atan2(camera.position.x-cherryAt.x,camera.position.z-cherryAt.z);q.setFromEuler(new T.Euler(0,face+(1-k)*TAU*2,0));me.ball.quaternion.copy(q);
        if(k>=1){if(!fly.sat){fly.sat=true;cherry.userData.v=-3.4;sfx('boing');sfx('piyo');conf.pop(me.ball.position,80,{speed:9,up:13,size:.3});}(score>=rivalScore?me.P.cheer:me.P.idle)(raw);}else{me.P.wings(.95);me.P.legs(.5,-.5);}}
      const c=cherry.userData;c.v+=(-c.k*95-c.v*3.4)*raw;c.k+=c.v*raw*.24;cherry.scale.set(1-c.k*.45,1+c.k,1-c.k*.45);
      for(const m of rain){const u=m.userData;u.v.y-=22*raw;m.position.addScaledVector(u.v,raw);m.rotation.x+=u.w*raw;m.rotation.z+=u.w*raw*.7;if(m.position.y<PLATE+.5){m.position.y=PLATE+.5;u.v.y*=-.42;u.v.x*=.7;u.v.z*=.7;u.w*=.6;}}
    }
    // かげ
    [[me,shadow],[you,shadow2]].forEach(([b,m])=>{const on=(state==='run'||state==='ready'||state==='menu')&&b.ball.visible;m.visible=on;if(on){at(b.s,b.x,o3);m.position.copy(o3.p).addScaledVector(o3.n,.05);m.quaternion.setFromUnitVectors(want.set(0,0,1),o3.n);m.scale.setScalar(b.r*(1.75+b.h*.12));}});
    /* カメラ */
    let k=7;if(state==='menu'){const a=time*.11+2.2,d=stage.portrait?86:70;want.set(Math.cos(a)*d,44+Math.sin(time*.2)*7,Math.sin(a)*d);look.set(0,stage.portrait?6:14,0);k=1.6;stage.setFov(50);}
    else if(state==='ready'){at(2.5,0,o3);want.copy(o3.p).addScaledVector(o3.f,lerp(7,-7,smooth(.2,1.6,stateT))).addScaledVector(o3.r,lerp(-6,0,smooth(.2,1.6,stateT)));want.y+=4;look.copy(o3.p).addScaledVector(o3.f,4);look.y+=1;k=4.2;stage.setFov(damp(stage.fov,60,3,raw));}
    else if(state==='run'){const back=5.6+me.r*2+(stage.portrait?1.2:0);at(me.s-back,me.x*.62,o1);at(me.s+7.5,me.x*.42,o2);want.copy(o1.p);want.y+=2.7+me.r*1.25+me.h*.42;look.copy(o2.p);look.y+=1.1+me.h*.3;k=11;stage.setFov(damp(stage.fov,58+clamp((me.v-13)/12)*17+(me.h>.3?4:0),3,raw));}
    else{const c=me.ball.position;if(!fly.hit){v.copy(fly.v).setY(0).normalize();const a=clamp(fly.t/fly.T);want.copy(c).addScaledVector(v,lerp(-9,7,a)).addScaledVector(fly.side,lerp(3,13,smooth(0,.7,a)));want.y+=lerp(4,2,a);look.copy(c);k=6;stage.setFov(damp(stage.fov,62,3,raw));}
      else{const a=fly.land*.24+Math.atan2(fly.side.z,fly.side.x)-.4,d=lerp(24,stage.portrait?17:14,smooth(0,2.4,fly.land));want.set(cherryAt.x+Math.cos(a)*d,cherryAt.y+CH+4.4,cherryAt.z+Math.sin(a)*d);look.copy(cherryAt);look.y+=stage.portrait?CH*.2:CH*1.02;k=3.4;stage.setFov(damp(stage.fov,52,2,raw));}}
    if(!cam.on){cam.on=true;cam.p.copy(want);cam.l.copy(look);}const e=1-Math.exp(-k*raw);cam.p.lerp(want,e);cam.l.lerp(look,1-Math.exp(-(k+2)*raw));camera.position.copy(cam.p);camera.up.set(0,1,0);camera.lookAt(cam.l);if(state==='run'&&!calm)camera.rotateZ(clamp(-me.vx*.012+me.v*.0016,-.1,.1));
    blobs.update(dt);creamBits.update(dt);splats.update(raw);sparks.update(dt);conf.update(raw);
  });
  reset();window.V={stage,me,you,get state(){return state;},get score(){return [score,rivalScore];},play,jump:s=>{me.s=s;you.s=s+5;me.v=22;cam.on=false;},at,LENGTH,win(){score=99;}};
  const go=()=>card({face:COL.pink,name:'リボンの ココ',title:'巨大ケーキ 転がり',text:'てっぺんから ころがって、<br>わたしより いちごを あつめてみて！',how:'ゆびを <b>よこ</b>に すべらせる<br>クリームの山で ジャンプ・ろうそくは あちち'}).then(()=>play());
  if(!query.has('auto'))go();
}
