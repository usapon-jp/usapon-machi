// 春の お洋服: 花びらの 妖精さん（すける羽つき）と、パステルの ベストと 短パン。
// 布は ピヨの体の形を すこし ふくらませて作るので、どんなポーズでも合う。座標は ピヨの基本の立ち姿（高さ約1）。胴は しぼらない。
import {T,merge,tint,mat} from './kit.js';
import {LOOKS,lookOf,owned,gain} from './outfit-list.js';
export {LOOKS,lookOf,owned,gain};
const TAU=Math.PI*2,CZ=.015,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),short=b=>b.name.replace(/^mixamorig:?/,'');
/* ---------- 布（体の 皮を ふくらませる） ---------- */
const PAINT={
bodice:`{float n=.452+.014*abs(sin(atan(x,vB.z)*4.));if(y>n||y<.27)discard;c=mix(c2,c1,smoothstep(.45,.33,y));float a=fract(atan(x,vB.z)*4./3.14159);c*=.93+.09*smoothstep(0.,.5,abs(a-.5));if(y>n-.012)c=c3;}`,
shirt:`if(vArm<.5){if(y>.487||y<.2)discard;c=c3*(.975+.025*step(.5,fract(x*22.)));}else{if(vAlong>.5)discard;c=c3;if(vAlong>.42)c=c1;if(abs(vAlong-.42)<.012)c*=.86;}`,
vest:`{float ax=abs(x);bool f=vB.z>0.;float v=max(0.,(y-.335)*.62);float ed=f&&y>.335?ax-v-.002:1.;if(y>.478||y<.236-(f?.03*smoothstep(.0,.06,ax)*smoothstep(.13,.06,ax):0.)||ed<0.)discard;
  c=c1;vec2 g=abs(fract(vec2(atan(x,vB.z)*.29,y)*19.)-.5);float ln=max(smoothstep(.41,.47,g.x),smoothstep(.41,.47,g.y));c=mix(c,vec3(1.,.99,.96),ln*.55);
  if(f&&y<=.335&&ax<.0025)c=c1*.72;if(ed<.013||y>.466||y<.248-(f?.03*smoothstep(.0,.06,ax)*smoothstep(.13,.06,ax):0.))c=c1*.8;
  if(f)for(int i=0;i<3;i++){float d=length(vec2(x-.0,y-.313+float(i)*.031));c=mix(c,c5,smoothstep(.0115,.0095,d));c=mix(c,c5*.6,smoothstep(.003,.002,length(vec2(abs(x)-.0035,y-.313+float(i)*.031))));}
  if(f){vec2 q=vec2(ax-.115,y-.287);if(abs(q.x)<.034&&abs(q.y)<.0045)c=c1*.72;}}`,
shorts:`{if(y>.262)discard;float s=fract(atan(x,vB.z)*7.);c=c2*(.96+.05*smoothstep(.42,.5,abs(s-.5)));if(y>.243)c=c2*.86;if(abs(x)<.004&&vB.z>0.)c*=.82;}`};
const armSpace=(x,y)=>((Math.abs(x)-.2)*.726-(y-.43)*.688)/.25;
function cloth(mesh,look,kind,off,bones){
  const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,J=g.attributes.skinIndex,S=g.attributes.skinWeight,names=mesh.skeleton.bones.map(short),keep=new Int32Array(P.count).fill(-1),ok=new Uint8Array(P.count);
  for(let i=0;i<P.count;i++){let k=0;for(let q=1;q<4;q++)if(S.getComponent(i,q)>S.getComponent(i,k))k=q;const b=names[J.getComponent(i,k)];ok[i]=bones.includes(b)&&P.getY(i)<.56?(b.endsWith('Arm')?2:1):0;}
  const pos=[],nor=[],sk=[],sw=[],bind=[],arm=[],along=[],index=[];let n=0;
  const take=i=>{if(keep[i]>=0)return keep[i];const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),a=ok[i]===2,t=a?armSpace(x,y):0,o=a?.014+.02*clamp(t*2.2)*(kind==='shirt'?1:0):off;pos.push(x+nx*o,y+ny*o,z+nz*o);nor.push(nx,ny,nz);bind.push(x,y,z);arm.push(a?1:0);along.push(t);for(let q=0;q<4;q++){sk.push(J.getComponent(i,q));sw.push(S.getComponent(i,q));}return keep[i]=n++;};
  const I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);if(ok[a]&&ok[a]===ok[b]&&ok[b]===ok[c])index.push(take(a),take(b),take(c));}
  const q=new T.BufferGeometry(),F=(k,v,s)=>q.setAttribute(k,new T.Float32BufferAttribute(v,s));F('position',pos,3);F('normal',nor,3);F('aBind',bind,3);F('aArm',arm,1);F('aAlong',along,1);q.setAttribute('skinIndex',new T.Uint16BufferAttribute(sk,4));F('skinWeight',sw,4);q.setIndex(index);
  const m=new T.MeshStandardMaterial({roughness:.72,side:T.DoubleSide,envMapIntensity:.7}),U=Object.fromEntries(look.colors.map((c,i)=>['c'+(i+1),{value:new T.Color(c)}]));
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aBind;attribute float aArm,aAlong;varying vec3 vB;varying float vArm,vAlong;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aBind;vArm=aArm;vAlong=aAlong;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 c1,c2,c3,c4,c5;varying vec3 vB;varying float vArm,vAlong;').replace('#include <color_fragment>',`#include <color_fragment>\n{float x=vB.x,y=vB.y;vec3 c=c1;${PAINT[kind]}diffuseColor.rgb=c;}`);};
  m.customProgramCacheKey=()=>'ea-cloth-'+kind;
  const o=new T.SkinnedMesh(q,m);o.name='easter '+look.id+' '+kind;o.position.copy(mesh.position);o.quaternion.copy(mesh.quaternion);o.scale.copy(mesh.scale);o.frustumCulled=false;o.bind(mesh.skeleton,mesh.bindMatrix.clone());return o;
}
const mount=(mesh,name,obj)=>{const i=mesh.skeleton.bones.findIndex(b=>short(b)===name),g=new T.Group();g.matrix.copy(mesh.skeleton.boneInverses[i]);g.matrixAutoUpdate=false;g.add(obj);mesh.skeleton.bones[i].add(g);return g;};
/* ---------- 部品 ---------- */
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{if(s!==1)g.scale(s,s,s);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g;};
const solid=(L,o={})=>new T.Mesh(merge(L),new T.MeshStandardMaterial({vertexColors:true,roughness:.62,side:T.DoubleSide,envMapIntensity:.75,...o}));
const flower=(c,s,n=5,core=0xffc83a)=>{const p=[];for(let i=0;i<n;i++){const g=new T.SphereGeometry(1,10,7);g.scale(s*.52,s*.4,s*.16);g.translate(s*.62,0,s*.03);g.rotateZ(i/n*TAU);p.push(tint(g,c));}const k=new T.SphereGeometry(s*.3,12,8);k.scale(1,1,.65);k.translate(0,0,s*.13);p.push(tint(k,core));return merge(p);};
const leaf=(l,c=0x86c25f)=>{const g=new T.SphereGeometry(1,10,6);g.scale(l*.5,l*.2,l*.05);g.translate(l*.5,0,0);return tint(g,c);};
const bow=(c,s,knot=c)=>{const p=[];for(const k of [-1,1]){const a=new T.SphereGeometry(.5,16,12);a.scale(.62,.46,.3);a.rotateZ(k*.3);a.translate(k*.31,.02,0);p.push(tint(a,c));}const n=new T.SphereGeometry(.15,12,8);n.translate(0,0,.07);p.push(tint(n,knot));return merge(p).scale(s,s,s);};
// 花びら 1まい: 腰から 外へ ふくらんで たれ、先が すこし そりかえる
const WAIST=.378,flare=v=>.292+.235*Math.pow(v,.72);
function petals(L,{n,len,off=0,c,c2,wide=1.2,phase=0,curl=.05,y0=WAIST,sharp=.6}){
  const U=10,V=18,A=new T.Color(c),B=new T.Color(c2??c),k=new T.Color();for(let q=0;q<n;q++){const P=[],C=[],I=[],a0=(q+phase)/n*TAU,half=TAU/n*.5*wide;
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const v=1-Math.pow(1-j/V,2.1),u=i/U*2-1,sh=v<.5?1:Math.pow(Math.max(0,1-Math.pow((v-.5)/.5,2.2)),sharp),a=a0+u*half*(.86+.14*Math.sin(v*2))*Math.max(.02,sh),dv=v*len/.3,r=flare(Math.min(1.1,dv))+off+(.05*(1-u*u)-.012)*Math.sin(Math.min(1,v*1.15)*Math.PI*.62)+curl*Math.pow(Math.max(0,v-.72)/.28,2),y=y0-len*v+curl*.55*Math.pow(Math.max(0,v-.78)/.22,2);
      P.push(Math.sin(a)*r,y,CZ+Math.cos(a)*r*.95);k.copy(A).lerp(B,Math.pow(v,1.3)).multiplyScalar(.8+.22*(1-u*u*u*u)+.04*v-.09*Math.exp(-u*u*90)*(1-v*.8));C.push(k.r,k.g,k.b);}
    for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;I.push(a,b,a+1,b,b+1,a+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();L.push(g);}}
/* ---------- すける 羽 ---------- */
const WING={u:{t:{value:0}}};
function wingMesh(kind,c1,c2){const s=new T.Shape();if(kind){s.moveTo(0,0);s.bezierCurveTo(.05,.22,.2,.46,.42,.47);s.bezierCurveTo(.62,.46,.6,.2,.44,.07);s.bezierCurveTo(.3,-.03,.1,-.03,0,0);}else{s.moveTo(0,0);s.bezierCurveTo(.16,-.01,.36,-.02,.41,-.16);s.bezierCurveTo(.44,-.32,.27,-.38,.16,-.26);s.bezierCurveTo(.08,-.17,.02,-.07,0,0);}
  const g=new T.ShapeGeometry(s,22),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-.05*Math.sin(Math.min(1,Math.hypot(p.getX(i),p.getY(i))/.6)*Math.PI));
  const pts=s.getPoints(44).map(q=>new T.Vector3(q.x,q.y,-.05*Math.sin(Math.min(1,Math.hypot(q.x,q.y)/.6)*Math.PI))),rim=new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),90,.0065,5,true);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:WING.u.t,a:{value:new T.Color(c1)},b:{value:new T.Color(c2)}},vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=position.xy;vec4 w=modelViewMatrix*vec4(position,1.);e=-w.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*w;}',
    fragmentShader:`varying vec2 q;varying vec3 n,e;uniform float t;uniform vec3 a,b;void main(){float r=length(q)*1.7,an=atan(q.y,q.x),f=1.-abs(dot(normalize(n),normalize(e)));vec3 ir=.5+.5*cos(6.2832*(f*1.1+r*.6+vec3(0.,.33,.67)+t*.05));vec3 c=mix(b,a,smoothstep(.1,1.,r));c=mix(c,ir,.26);float v=smoothstep(.93,1.,abs(cos(an*7.+r*.7)))*smoothstep(1.05,.2,r);c=mix(c,vec3(1.),v*.75);float gl=pow(max(0.,sin(q.x*90.+t*2.)*sin(q.y*83.-t*1.7)),18.);gl_FragColor=vec4(c+gl*.9,.46+.3*smoothstep(.4,1.,r)+v*.25+gl*.5);
    #include <colorspace_fragment>
    }`}));m.renderOrder=3;const o=new T.Group();o.add(m,new T.Mesh(rim,mat(0xfffbff,.35,{emissive:c1,emissiveIntensity:.25})));return o;}
function wings(look){const g=new T.Group(),W=[];for(const k of [-1,1])for(const up of [1,0]){const h=new T.Group(),w=wingMesh(up,look.colors[0],look.colors[2]);w.scale.set(k*1.05,1.05,1);h.add(w);h.position.set(k*.045,.4,-.27);g.add(h);W.push([h,k,up]);}
  W[0][0].children[0].children[0].onBeforeRender=()=>{const t=performance.now()*.001;WING.u.t.value=t;const f=Math.sin(t*9)*.5+Math.sin(t*2.1)*.5;for(const [h,k,up] of W)h.rotation.set(up?.05:-.05,k*(.42+.24*f*(up?1:.8)),0);};return g;}
/* ---------- 妖精さん・男の子 ---------- */
function fairy(mesh,look){const [c1,c2,c3,c4,c5]=look.colors,H=[],S=[];
  const deep=new T.Color(c1).lerp(new T.Color(c1).multiplyScalar(.72),.6).getHex();petals(H,{n:9,len:.29,off:-.03,c:c3,c2:c3,wide:1.6,curl:.02,sharp:.5});petals(H,{n:7,len:.268,off:-.008,c:c1,c2:c3,wide:1.3,phase:.5,curl:.055,sharp:.52});petals(H,{n:7,len:.205,off:.012,c:deep,c2:c1,wide:1.2,curl:.075,sharp:.52});petals(H,{n:7,len:.075,off:.03,c:0x77b356,c2:0xa9d67a,wide:.72,phase:.5,curl:.03,sharp:.9});
  {const r=new T.TorusGeometry(.303,.014,8,48);r.rotateX(Math.PI/2);r.scale(1,1,.95);H.push(tint(at(r,0,WAIST+.003,CZ),c4));for(let i=0;i<5;i++){const a=(i-2)*.24;H.push(at(flower(i%2?0xffffff:c1,i===2?.062:.044,5,c5),Math.sin(a)*.312,WAIST+.004,CZ+Math.cos(a)*.3,-.1,a));}for(const k of [-1,1])H.push(at(leaf(.085,c4),k*.12,WAIST-.012,.292,0,0,k>0?-.5:Math.PI+.5));}
  // 首もとの 花びらえり
  for(let i=0;i<14;i++){const a=(i+.5)/14*TAU,g=new T.SphereGeometry(1,10,7);g.scale(.052,.011,.07);g.translate(0,0,.05);g.rotateX(.62);g.rotateY(a);g.translate(Math.sin(a)*.262,.462,CZ+Math.cos(a)*.235);S.push(tint(g,i%2?c2:c1));}S.push(at(flower(0xffffff,.05,6,c5),0,.432,.315,-.15));
  const back=bow(c2,.3,c1);S.push(at(back,0,.37,-.3,0,Math.PI));
  return [cloth(mesh,look,'bodice',.017,['Spine']),['Hips',solid(H)],['Spine',solid(S)],['Spine',wings(look)]];}
/* お花の おひめさま: 床まで ひろがる 花びらの ドレス・大きな 羽・水晶の お花の かんむり */
const glitter=m=>{m.onBeforeCompile=s=>{s.uniforms.t=WING.u.t;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vG;uniform float t;float hg(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec3 V=normalize(vViewPosition);float f=1.-max(0.,dot(V,normal));vec3 ir=.5+.5*cos(6.2832*(f*1.3+vG.y*1.8+vec3(0.,.33,.67)));totalEmissiveRadiance+=ir*(.05+.16*f)+diffuseColor.rgb*.1;vec3 q=floor(vG*62.);float r=hg(q),d=length(fract(vG*62.)-.5);totalEmissiveRadiance+=vec3(1.,.95,.85)*step(.86,r)*smoothstep(.4,.1,d)*pow(.5+.5*sin(t*3.+r*90.),6.)*1.3;}`);};m.customProgramCacheKey=()=>'ea-hime';return m;};
function hime(mesh,look){const [c1,c2,c3,c4,c5]=look.colors,H=[],S=[];
  petals(H,{n:11,len:.335,off:.0,c:c3,c2:c2,wide:1.6,curl:.05,sharp:.45});petals(H,{n:9,len:.31,off:.025,c:c1,c2:c3,wide:1.35,phase:.5,curl:.08,sharp:.5});petals(H,{n:9,len:.235,off:.045,c:c2,c2:c3,wide:1.25,curl:.09,sharp:.5});petals(H,{n:8,len:.15,off:.06,c:c1,c2:c3,wide:1.2,phase:.5,curl:.08,sharp:.55});petals(H,{n:12,len:.055,off:.045,c:c4,c2:c5,wide:.7,curl:.03,sharp:.9});
  {const r=new T.TorusGeometry(.305,.015,8,48);r.rotateX(Math.PI/2);r.scale(1,1,.95);H.push(tint(at(r,0,WAIST+.004,CZ),c4));for(let i=0;i<7;i++){const a=(i-3)*.23;H.push(at(flower([c1,0xffffff,c2][i%3],i===3?.075:.048,i===3?6:5,c5),Math.sin(a)*.32,WAIST+.004,CZ+Math.cos(a)*.305,-.1,a));}}
  for(let l=0;l<2;l++)for(let i=0;i<14;i++){const a=(i+l*.5)/14*TAU,g=new T.SphereGeometry(1,10,7);g.scale(.054,.011,.082-l*.016);g.translate(0,0,.052);g.rotateX(.62-l*.42);g.rotateY(a);g.translate(Math.sin(a)*.262,.462+l*.014,CZ+Math.cos(a)*.235);S.push(tint(g,l?0xffffff:i%2?c2:c1));}
  S.push(at(flower(0xffffff,.058,6,c5),0,.436,.325,-.15));for(const k of [-1,1])S.push(at(leaf(.07,c4),k*.05,.42,.32,0,0,k>0?-.35:Math.PI+.35));
  const b=bow(c1,.42,c4);S.push(at(b,0,.37,-.31,0,Math.PI));const g=wings(look);g.scale.setScalar(1.45);g.position.set(0,-.17,.1);
  const skirt=solid(H,{roughness:.42}),top=solid(S,{roughness:.45});glitter(skirt.material);glitter(top.material);return [cloth(mesh,look,'bodice',.017,['Spine']),['Hips',skirt],['Spine',top],['Spine',g]];}
function boy(mesh,look){const [c1,c2,c3,c4,c5]=look.colors,H=[],S=[];
  for(const k of [-1,1]){const P=[],C=[],I=[],U=30,V=5,A=new T.Color(c2),q=new T.Color();for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const v=j/V,a=i/U*TAU,rx=.122+.014*v,rz=.183+.012*v,w=1+.02*Math.cos(a*6)*v;P.push(k*.131+Math.sin(a)*rx*w,.172-.06*v,CZ+.004+Math.cos(a)*rz*w);q.copy(A).multiplyScalar(v>.7?.84:.95+.04*Math.cos(a*8));C.push(q.r,q.g,q.b);}for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;I.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();H.push(g);const r=new T.TorusGeometry(1,.075,6,30);r.rotateX(Math.PI/2);r.scale(.136,.12,.196);H.push(tint(at(r,k*.131,.112,CZ+.004),new T.Color(c2).multiplyScalar(.9).getHex()));}
  S.push(at(bow(c5,.2),0,.443,.292,-.2));for(const k of [-1,1]){const g=new T.SphereGeometry(1,14,8);g.scale(.085,.016,.05);S.push(tint(at(g,k*.082,.474,.243,.75,k*.35,k*-.28),c3));}
  S.push(at(flower(0xffffff,.036,6),.128,.325,.279,-.05,.45));S.push(at(leaf(.05),.142,.303,.283,0,.45,-1));
  return [cloth(mesh,look,'shirt',.014,['Spine','LeftArm','RightArm']),cloth(mesh,look,'vest',.03,['Spine','Hips']),cloth(mesh,look,'shorts',.02,['Hips']),['Hips',solid(H,{roughness:.75})],['Spine',solid(S)]];}
const HEAD={
  hime(look){const [c1,c2,,c4,c5]=look.colors,L=[],g=new T.Group(),r=new T.TorusGeometry(.225,.014,8,44);r.rotateX(Math.PI/2);L.push(tint(r,c4));for(let i=0;i<15;i++){const a=i/15*TAU;if(Math.cos(a)>.55)continue;L.push(at(flower([c1,0xffffff,c2][i%3],.05,5,c5),Math.sin(a)*.232,.01,Math.cos(a)*.232,-.5,a));}
    const gem=new T.MeshPhysicalMaterial({color:0xfff2fb,roughness:.05,flatShading:true,iridescence:1,iridescenceIOR:1.6,envMapIntensity:2,emissive:0xffb7dc,emissiveIntensity:.32});
    for(let i=-2;i<=2;i++){const a=i*.34,h=[.075,.105,.16][2-Math.abs(i)],q=new T.OctahedronGeometry(1,0);q.scale(h*.36,h*.62,h*.3);const m=new T.Mesh(q,gem);m.position.set(Math.sin(a)*.228,.02+h*.58,Math.cos(a)*.228);m.rotation.set(-.1,a,-i*.12);g.add(m);L.push(at(flower(i%2?c2:0xffffff,i?.044:.062,i?5:6,c5),Math.sin(a)*.24,.01,Math.cos(a)*.24,-.2,a));}
    for(const k of [-1,1]){const c=new T.CatmullRomCurve3([[k*.08,.03,.06],[k*.12,.17,.08],[k*.21,.25,.12]].map(p=>new T.Vector3(...p)));L.push(tint(new T.TubeGeometry(c,12,.007,6),c4));const q=new T.Mesh(new T.OctahedronGeometry(.036,0),gem);q.position.set(k*.215,.265,.122);g.add(q);}
    g.add(solid(L,{roughness:.4}));g.position.set(0,.905,-.02);g.rotation.x=-.12;const o=new T.Group();o.add(g);return o;},
  fairy(look){const L=[],[c1,c2,,c4,c5]=look.colors,R=.232;const r=new T.TorusGeometry(R,.017,7,40);r.rotateX(Math.PI/2);L.push(tint(r,c4));for(let i=0;i<13;i++){const a=i/13*TAU,g=flower([c1,0xffffff,c2,0xffe08a][i%4],i===0?.08:.056+.008*(i%2),5,i%4===3?0xff9e5e:c5);L.push(at(g,Math.sin(a)*(R+.012),.012,Math.cos(a)*(R+.012),-.5,a));const f=leaf(.07,i%2?0x7dbb55:0xa2d071);L.push(at(f,Math.sin(a+.24)*(R+.01),-.012,Math.cos(a+.24)*(R+.01),0,a+(i%2?-.3:2.6),-.25));}
    for(const k of [-1,1]){const c=new T.CatmullRomCurve3([[k*.07,.03,.1],[k*.1,.16,.13],[k*.17,.25,.17]].map(p=>new T.Vector3(...p)));L.push(tint(new T.TubeGeometry(c,12,.0075,6),0x9ccf7a));const b=new T.SphereGeometry(.034,16,12);L.push(tint(at(b,k*.175,.262,.172),c1));}
    const m=solid(L);m.position.set(0,.893,-.018);m.rotation.x=-.13;const g=new T.Group();g.add(m);return g;},
  boy(look){const [c1,,,,c5]=look.colors,L=[],s=new T.SphereGeometry(.262,30,16),p=s.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,y>0?y*.42:y*.2);}s.computeVertexNormals();L.push(tint(s,c1));const t=new T.TorusGeometry(.205,.026,8,34);t.rotateX(Math.PI/2);L.push(tint(at(t,0,-.045),new T.Color(c1).multiplyScalar(.8).getHex()));for(let i=0;i<8;i++){const c=new T.CatmullRomCurve3(Array.from({length:7},(_,j)=>{const v=.12+j/6*1.38,a=i/8*TAU;return new T.Vector3(Math.sin(a)*.263*Math.sin(v),.263*.42*Math.cos(v)+.001,Math.cos(a)*.263*Math.sin(v));}));L.push(tint(new T.TubeGeometry(c,10,.0045,4),new T.Color(c1).multiplyScalar(.82).getHex()));}
    const st=new T.CylinderGeometry(.009,.012,.07,7);L.push(tint(at(st,0,.135,0),0x86c25f));for(const k of [-1,1])L.push(at(leaf(.105,k>0?0x86c25f:0xa5d374),0,.165,0,0,0,k>0?.42:Math.PI-.42));L.push(at(flower(0xffffff,.058,6),-.15,.015,.2,-.35,-.62),at(flower(c5,.04,5),-.205,.01,.145,-.35,-.95));
    const m=solid(L,{roughness:.8});m.position.set(.035,.985,-.03);m.rotation.set(-.13,0,-.2);const g=new T.Group();g.add(m);return g;}};
export function buildClothes(mesh,id){const look=lookOf(id);return ({fairy,boy,hime})[look.kind](mesh,look).map(o=>{if(Array.isArray(o))return mount(mesh,...o);mesh.parent.add(o);return o;});}
export function buildHead(mesh,id){return [mount(mesh,'Head',HEAD[lookOf(id).kind](lookOf(id)))];}
export function putOn(P,id){for(const o of [...(P.outfit??[]),...(P.wears??[])])o.removeFromParent();P.wears=[];P.outfit=id?[...buildClothes(P.mesh,id),...buildHead(P.mesh,id)]:[];return P;}
// 村で いま きている 春の服を ゲームの ピヨにも
export function wearing(){try{if(localStorage.getItem('usapon-easter-village-bare')==='1')return null;const id=localStorage.getItem('usapon-easter-village-cape')?.replace(/^ea-/,'');if(id&&owned().includes(id))return id;return id?null:owned()[0]??null;}catch{return null;}}
export const dressMe=P=>{const id=wearing();if(id)putOn(P,id);return id;};
