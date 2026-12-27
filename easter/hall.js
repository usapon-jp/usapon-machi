// お花の温室のお城。ひとつながりの 高い 温室で、はじめは 冬のねむりの中（青じろい）。
// 光が あたった所から 丸く 色が もどり、お花が 咲く。色の もどりは「めざめの玉」（中心と大きさ）を みんなの材料が 見て きめる。
import {T,merge,tint,clamp,lerp,smooth,rnd,seeded,coarse,SPRING,springSky} from './kit.js';
import {blossomGeo,bloomGeo} from './field.js';
import {eggGeo} from './egg.js';
export const R=12,LEVEL=11,TOP=31; // かべの半径・1階の高さ・ドームの つけね
const MAX=12,TAU=Math.PI*2,V=(x,y,z)=>new T.Vector3(x,y,z);
export const wall=(a,y,r=10.7)=>V(Math.sin(a)*r,y,-Math.cos(a)*r); // a=0 が 正面のおく
/* ---------- めざめ ---------- */
export const U={wT:{value:0},wK:{value:Array.from({length:MAX},()=>new T.Vector4(0,-99,0,0))},wE:{value:new Float32Array(MAX)},wHot:{value:new T.Vector4(0,-99,0,0)},wAll:{value:0}};
const orbs=[];
export function wakeOrb(p,size=8,speed=1){if(orbs.length>=MAX)return;const i=orbs.length;orbs.push({t:0,size,speed});U.wK.value[i].set(p.x,p.y,p.z,0);}
export function resetWake(){orbs.length=0;U.wK.value.forEach(v=>v.set(0,-99,0,0));U.wE.value.fill(0);U.wAll.value=0;U.wHot.value.w=0;}
export function updateWake(dt,t){U.wT.value=t;orbs.forEach((o,i)=>{o.t+=dt*o.speed;const k=1-Math.pow(1-clamp(o.t/2.4),3);U.wK.value[i].w=o.size*k;U.wE.value[i]=1-smooth(1.2,2.6,o.t);});}
const GL=`varying vec3 vWk;uniform float wT,wAll;uniform vec4 wK[${MAX}],wHot;uniform float wE[${MAX}];float wEdge,wOn;
float wh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
void wakeNow(){wOn=wAll;wEdge=0.;float w=.35*sin(vWk.x*2.1+vWk.y*1.7)+.3*sin(vWk.z*2.7-vWk.y*2.3);for(int i=0;i<${MAX};i++){vec4 k=wK[i];if(k.w<.01)continue;float d=distance(vWk,k.xyz)+w;wOn=max(wOn,smoothstep(k.w,k.w-1.5,d));wEdge=max(wEdge,wE[i]*smoothstep(k.w-1.3,k.w-.35,d)*smoothstep(k.w+.15,k.w-.3,d));}}
vec3 sleepy(vec3 c){float g=dot(c,vec3(.3,.59,.11));return mix(mix(vec3(g),c,.22)*vec3(.36,.44,.72)+vec3(.016,.022,.05),c,wOn);}`;
export function wake(m,paintSrc='',{glow=0}={}){
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWk;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWk=(modelMatrix*q).xyz;}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL).replace('#include <color_fragment>',`#include <color_fragment>\nwakeNow();{vec3 c=diffuseColor.rgb;${paintSrc}diffuseColor.rgb=sleepy(c);}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance*=wOn;totalEmissiveRadiance+=diffuseColor.rgb*wOn*${glow.toFixed(2)}+vec3(1.,.78,.38)*wEdge*1.1+(diffuseColor.rgb+.12)*vec3(1.,.88,.58)*wHot.w*smoothstep(3.4,.0,distance(vWk,wHot.xyz))*1.3;`);};
  m.customProgramCacheKey=()=>'wake'+glow+paintSrc.length+paintSrc.slice(0,24);return m;
}
const vc=(rough=.6,o={},src='',g={})=>wake(new T.MeshStandardMaterial({vertexColors:true,roughness:rough,...o}),src,g);
/* ---------- たくさんの お花。光が くると ぽんっと 咲く ---------- */
const raw=(P,C,D,I)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('dye',new T.Float32BufferAttribute(D,1));g.setIndex(I);g.computeVertexNormals();return g;};
function rosette(n=5,core=0xffc83a,wide=1,cup=.3){ // y が おもて。半径 1
  const P=[],C=[],D=[],I=[],k=new T.Color(core);for(let q=0;q<n;q++){const a0=q/n*TAU,b=P.length/3;for(let j=0;j<=3;j++)for(let i=-1;i<=1;i++){const v=j/3,w=[.12,.42,.46,.2][j]*wide*i,r=.1+v*(i?.84:.92),x=Math.cos(a0)*r-Math.sin(a0)*w,z=Math.sin(a0)*r+Math.cos(a0)*w,l=.7+.3*v+(i?.0:-.07);P.push(x,cup*v*v+(i?.07:0)*Math.sin(v*3)+q*.004,z);C.push(l,l,l);D.push(1);}for(let j=0;j<3;j++)for(let i=0;i<2;i++){const a=b+j*3+i;I.push(a,a+1,a+3,a+1,a+4,a+3);}}
  const b=P.length/3;P.push(0,.24,0);C.push(k.r,k.g,k.b);D.push(0);for(let i=0;i<7;i++){const a=i/7*TAU;P.push(Math.cos(a)*.24,.07,Math.sin(a)*.24);C.push(k.r*.85,k.g*.7,k.b*.6);D.push(0);}for(let i=0;i<7;i++)I.push(b,b+1+(i+1)%7,b+1+i);return raw(P,C,D,I);}
function wisteria(){const P=[],C=[],D=[],I=[];let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const g=new T.IcosahedronGeometry(1,0),gp=g.attributes.position;for(let i=0;i<30;i++){const t=i/30,a=i*2.4,q=.3*Math.pow(1-t,.7)*(.5+.5*r()),z=.15*(1-t*.55),b=P.length/3,l=.78+.3*t;for(let j=0;j<gp.count;j++){P.push(Math.cos(a)*q+gp.getX(j)*z,-.1-t*1.75+gp.getY(j)*z,Math.sin(a)*q+gp.getZ(j)*z);C.push(l,l,l);D.push(1);I.push(b+j);}}return raw(P,C,D,I);}
function leafGeo(){const P=[],C=[],D=[],I=[];for(let q=0;q<4;q++){const a=q*1.7+.3,b=P.length/3,l=.8+.2*(q%2);for(const [r,w,y] of [[.05,0,0],[.5,.26,.16],[.5,-.26,.16],[1,0,.05]]){P.push(Math.cos(a)*r-Math.sin(a)*w,y,Math.sin(a)*r+Math.cos(a)*w);const k=l*(.75+.3*r);C.push(.40*k,.68*k,.27*k);D.push(0);}I.push(b,b+1,b+2,b+1,b+3,b+2);}return raw(P,C,D,I);}
const flowers=[];
function bloomer(scene,geo,max,{sleep=false,sway=.03}={}){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),at=new T.InstancedBufferAttribute(new Float32Array(max).fill(1e9),1),q=new T.InstancedMesh(geo,m,max);geo.setAttribute('aT',at);q.setColorAt(0,new T.Color(1,1,1));q.count=0;q.frustumCulled=false;scene.add(q);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aT,dye;uniform float wT;varying vec3 vWk;').replace('#include <color_vertex>','vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor=mix(color,color*instanceColor.xyz,dye);\n#endif')
      .replace('#include <begin_vertex>',`float age=max(0.,(wT-aT)*1.35);float g=${sleep?'1.':'step(aT,wT)*(1.-exp(-5.*age)*cos(age*10.))'};vec3 transformed=position*g;transformed.x+=${sway.toFixed(3)}*sin(wT*1.6+instanceMatrix[3].x*1.7+instanceMatrix[3].y+position.y*1.5);`)
      .replace('#include <project_vertex>','#include <project_vertex>\nvWk=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL).replace('#include <color_fragment>',`#include <color_fragment>\nwakeNow();${sleep?'diffuseColor.rgb=sleepy(diffuseColor.rgb)+vec3(.045,.075,.115)*(1.-wOn);':''}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${sleep?'.12*wOn':'.34'}+vec3(1.,.8,.4)*wEdge*.5+diffuseColor.rgb*vec3(1.,.9,.6)*wHot.w*smoothstep(3.,.0,distance(vWk,wHot.xyz));`);};
  m.customProgramCacheKey=()=>'hallbloom'+sleep+sway;
  const o=new T.Object3D(),c=new T.Color(),Y=V(0,1,0),n=V(),tw=new T.Quaternion();
  return {mesh:q,at,put(p,nor,s,color=0xffffff){const i=q.count++;o.position.copy(p);o.quaternion.setFromUnitVectors(Y,n.copy(nor).normalize()).multiply(tw.setFromAxisAngle(Y,rnd(7)));o.scale.setScalar(s);o.updateMatrix();q.setMatrixAt(i,o.matrix);q.setColorAt(i,c.set(color));if(!sleep)flowers.push({x:p.x,y:p.y,z:p.z,at,i,on:false});}};
}
// p の まわり r の お花を おこす。いま 咲いた数を かえす
export function bloomNear(p,r,t,spread=.07){let n=0;for(const f of flowers){if(f.on)continue;const d=Math.hypot(f.x-p.x,f.y-p.y,f.z-p.z);if(d>r)continue;f.on=true;f.at.setX(f.i,t+d*spread+rnd(.08));f.at.needsUpdate=true;n++;}return n;}
export const bloomUpTo=(y,t,k=.04)=>{let n=0;for(const f of flowers){if(f.on||f.y>y)continue;f.on=true;f.at.setX(f.i,t+Math.max(0,y-f.y)*k+rnd(.5));f.at.needsUpdate=true;n++;}return n;};
export const resetFlowers=()=>{for(const f of flowers){f.on=false;f.at.setX(f.i,1e9);f.at.needsUpdate=true;}};
export const flowerCount=()=>flowers.reduce((n,f)=>n+(f.on?1:0),0);
/* ---------- お部屋 ---------- */
const PAL=[0xffffff,0xffb3cd,0xff8db0,0xffdf7a,0xcdb8ff,0xffc4a3,0xa9dcff];
export function buildHall(scene){
  const sky=springSky({r:300,top:0x5cb7ee,mid:0xb4e2f7,low:0xffeedd});scene.add(sky);
  /* 外: 花の木の 森 */
  {const g=blossomGeo(2,9),m=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),46),o=new T.Object3D(),c=new T.Color(),S=seeded(3);wake(m.material,'',{glow:.42});for(let i=0;i<46;i++){const a=i/46*TAU+S()*.1,r=27+S()*24;o.position.set(Math.sin(a)*r,-3.6+(r-27)*.12,Math.cos(a)*r);o.scale.setScalar(1.15+S()*.9);o.rotation.y=S()*7;o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set([0xffc9dc,0xffe6ee,0xffd3e2,0xfff0c4,0xd6eebb][S()*5|0]));}scene.add(m);
    const gr=new T.Mesh(new T.CircleGeometry(150,48),wake(new T.MeshLambertMaterial({color:0xb9e292}),'',{glow:.3}));gr.rotation.x=-Math.PI/2;gr.position.y=-3.4;scene.add(gr);}
  /* かべ: 3だんの 大きな まど。まどの 中は ぬける */
  const L=TOP/3;
  const WALL=`float a=atan(vWk.x,-vWk.z)*${(12/TAU).toFixed(4)}+.5;float b=(fract(a)-.5)*${(TAU*R/12).toFixed(3)},y=mod(vWk.y,${L.toFixed(3)});float hw=2.18,top=6.6;float dy=max(0.,y-top);float in1=y>top?length(vec2(abs(b)+.55,dy*.82))-(hw+.55):abs(b)-hw;in1=max(in1,1.55-y);if(in1<0.)discard;
    c=vec3(1.,.955,.895);c=mix(c,vec3(1.,.80,.86),smoothstep(.42,.36,abs(in1-.02))*.0+smoothstep(.34,.30,in1)*.85);c=mix(c,vec3(.98,.84,.52),smoothstep(.05,.03,abs(in1-.34)));
    float g=smoothstep(.055,.03,abs(abs(y-.75)-.42));c=mix(c,vec3(.93,.80,.97),step(y,1.17)*step(.33,y)*.75);c=mix(c,vec3(.98,.84,.52),g);float q=length(vec2(mod(b+.45,.9)-.45,y-.75));float pa=atan(y-.75,mod(b+.45,.9)-.45);c=mix(c,vec3(1.),smoothstep(.03,.0,q-.2-.07*cos(pa*5.)));c=mix(c,vec3(1.,.82,.4),smoothstep(.09,.07,q));`;
  const w=new T.Mesh(new T.CylinderGeometry(R,R,TOP,96,1,true),wake(new T.MeshStandardMaterial({color:0xffffff,roughness:.72,side:T.BackSide}),WALL,{glow:.12}));w.position.y=TOP/2;scene.add(w);
  // ガラス: ほそい さんと、上に パステルの ステンドグラス
  const glassM=src=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:U,vertexShader:'varying vec3 vWk;void main(){vWk=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWk,1.);}',fragmentShader:GL+`void main(){wakeNow();vec3 c;float al;${src}c=sleepy(c);c+=vec3(1.,.8,.4)*wEdge*.8;al=max(al,wEdge*.5);gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n}`});
  const gl=new T.Mesh(new T.CylinderGeometry(R+.12,R+.12,TOP,96,1,true),glassM(`float a=atan(vWk.x,-vWk.z)*${(12/TAU).toFixed(4)}+.5,id=floor(a);float b=(fract(a)-.5)*${(TAU*R/12).toFixed(3)},y=mod(vWk.y,${L.toFixed(3)});
    c=vec3(.86,.95,1.);al=.10+.05*sin(vWk.y*.9+vWk.x*2.);float ln=min(abs(abs(b)-.75),abs(mod(y,1.7)-.85));vec2 q=vec2(b,y-6.9);float r=length(q),an=atan(q.y,q.x);float pet=r-(1.0+.42*abs(cos(an*3.)));
    if(y>5.1){float k=fract(id*.37+floor(vWk.y/${L.toFixed(3)})*.21);vec3 p=k<.25?vec3(1.,.62,.77):k<.5?vec3(.80,.68,1.):k<.75?vec3(1.,.82,.42):vec3(.60,.86,.98);if(pet<0.){c=mix(p,vec3(1.),.25*r);al=.66;ln=min(abs(pet),abs(sin(an*3.))*r*.8+.02);if(r<.42){c=vec3(1.,.86,.45);al=.8;}ln=min(ln,abs(r-.42));}else{c=mix(vec3(.72,.90,.70),vec3(.90,.95,.72),fract(id*.5));al=.42;ln=min(abs(pet),abs(b)*.9);}ln=min(ln,abs(y-5.1));}
    float m=smoothstep(.055,.03,ln);c=mix(c,vec3(1.,.97,.9),m);al=mix(al,.95,m);`));gl.position.y=TOP/2;gl.renderOrder=1;scene.add(gl);
  const dome=new T.Mesh(new T.SphereGeometry(R+.05,72,24,0,TAU,0,Math.PI/2),glassM(`float a=atan(vWk.x,-vWk.z)*${(12/TAU).toFixed(4)},e=(vWk.y-${TOP.toFixed(1)})/${R.toFixed(1)};float b=abs(fract(a)-.5)*length(vWk.xz)*.52;c=vec3(.88,.96,1.);al=.12;float ln=min(b,abs(fract(e*4.)-.5)*3.);float id=floor(a)+floor(e*4.+.5)*5.;float k=fract(id*.37);if(k<.42){c=k<.14?vec3(1.,.72,.84):k<.28?vec3(.84,.76,1.):vec3(1.,.9,.6);al=.34;}float m=smoothstep(.07,.03,ln);c=mix(c,vec3(1.,.97,.9),m);al=mix(al,.95,m);`));dome.position.y=TOP;dome.renderOrder=1;scene.add(dome);
  /* 柱・わく・てすり・バルコニー（まとめて1つ） */
  const M=[],G=[],cream=0xfff4e4,rose=0xffd3de,gold=0xffd98a;
  for(let i=0;i<12;i++){const a=(i+.5)/12*TAU,p=wall(a,0,R-.25);const c=new T.CylinderGeometry(.24,.3,TOP,10);c.translate(p.x,TOP/2,p.z);M.push(tint(c,cream));for(const y of [.25,L-.2,L*2-.2,TOP-.3]){const q=new T.CylinderGeometry(.46,.34,.42,12);q.translate(p.x,y,p.z);M.push(tint(q,rose));const t=new T.TorusGeometry(.42,.06,6,16);t.rotateX(Math.PI/2);t.translate(p.x,y+.24,p.z);G.push(tint(t,gold));}
    const pts=[];for(let k=0;k<=14;k++){const e=k/14*Math.PI/2;pts.push(wall(a,TOP+Math.sin(e)*(R-.15),Math.cos(e)*(R-.15)));}const rib=new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.16,7);M.push(tint(rib,cream));
    for(let f=0;f<3;f++){const b=i/12*TAU,pt=[];for(let k=0;k<=20;k++){const e=k/20*Math.PI,x=-Math.cos(e)*2.2,y=6.6+Math.sin(e)*2.55,q=wall(b+x/R,L*f+y,R-.05);pt.push(q);}pt.unshift(wall(b-2.2/R,L*f+1.6,R-.05));pt.push(wall(b+2.2/R,L*f+1.6,R-.05));M.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3(pt,false,'catmullrom',.1),44,.13,6),rose));const s=new T.BoxGeometry(4.7,.16,.7);s.rotateY(-b);const q=wall(b,L*f+1.55,R-.3);s.translate(q.x,q.y,q.z);M.push(tint(s,cream));}}
  for(const y of [L,L*2]){const s=new T.Shape();s.moveTo(R-1.55,0);s.lineTo(R,0);s.lineTo(R,-.5);s.quadraticCurveTo(R-.7,-.5,R-1.2,-.2);s.lineTo(R-1.55,-.2);const g=new T.LatheGeometry(s.getPoints(6).map(p=>new T.Vector2(p.x,p.y)),84);g.translate(0,y,0);M.push(tint(g,cream));for(const [h,t] of [[.03,.07],[.95,.07]]){const q=new T.TorusGeometry(R-1.5,t,7,96);q.rotateX(Math.PI/2);q.translate(0,y+h,0);G.push(tint(q,gold));}for(let i=0;i<72;i++){const p=wall(i/72*TAU,y+.48,R-1.5),q=new T.TorusGeometry(.2,.03,5,12);q.scale(.8,2.1,1);q.rotateY(-i/72*TAU);q.translate(p.x,p.y,p.z);G.push(tint(q,gold));}}
  {const q=new T.TorusGeometry(R-.2,.26,8,96);q.rotateX(Math.PI/2);q.translate(0,TOP,0);M.push(tint(q,rose));const e=new T.SphereGeometry(1.1,24,14);e.scale(1,.5,1);e.translate(0,TOP+R-.5,0);G.push(tint(e,gold));}
  /* 池: 花びらの プール */
  {const s=[[5.5,.0],[5.5,.75],[5.62,.9],[5.95,.95],[6.2,.8],[6.25,.3],[6.6,.12],[6.6,0]].map(p=>new T.Vector2(...p)),g=new T.LatheGeometry(s,84);M.push(tint(g,0xffe4ea));const t=new T.TorusGeometry(5.9,.07,7,84);t.rotateX(Math.PI/2);t.translate(0,.97,0);G.push(tint(t,gold));}
  const marble=new T.Mesh(merge(M),vc(.45,{side:T.DoubleSide,envMapIntensity:.8},'',{glow:.1}));scene.add(marble);scene.add(new T.Mesh(merge(G),vc(.25,{metalness:.55,envMapIntensity:1.5},'',{glow:.18})));
  /* ゆか: 花の もざいく */
  const fl=new T.Mesh(new T.CircleGeometry(R+.1,72),wake(new T.MeshStandardMaterial({color:0xffffff,roughness:.22,envMapIntensity:.9}),`float r=length(vWk.xz),a=atan(vWk.x,-vWk.z);c=vec3(1.,.97,.93);float s=(fract(a*12./${TAU.toFixed(5)}+.5)-.5)*2.;float p=length(vec2((r-9.2)/2.35,s*(.9+.35*(r-9.2)/2.35)));vec3 k=mod(floor(a*12./${TAU.toFixed(5)}+.5),2.)<.5?vec3(1.,.77,.84):vec3(.88,.80,1.);c=mix(c,k,smoothstep(.9,.86,p));c=mix(c,vec3(1.,.97,.93),smoothstep(.62,.58,p)*.55);c=mix(c,vec3(1.,.87,.55),smoothstep(.05,.02,abs(p-.9)));c=mix(c,vec3(.80,.92,.76),smoothstep(.12,.09,abs(r-11.65)));float t=length(vec2((fract(a*24./${TAU.toFixed(5)})-.5)*r*.26,r-6.75));c=mix(c,vec3(1.,.85,.5),smoothstep(.12,.09,t));`));fl.rotation.x=-Math.PI/2;scene.add(fl);
  /* つる・葉っぱ・お花 */
  const S=seeded(11),r=(a=1,b)=>b===undefined?S()*a:a+S()*(b-a),n=coarse?.8:1,leaves=bloomer(scene,leafGeo(),2600,{sleep:true,sway:.01}),kinds=[rosette(5),rosette(6,0xff9e5e,.85,.18),rosette(5,0xfff0b0,1.15,.5)].map(g=>bloomer(scene,g,1500)),bell=bloomer(scene,wisteria(),150,{sway:.05}),bed=['daisy','tulip','cup'].map(k=>bloomer(scene,bloomGeo(k),260,{sway:.02}));
  const any=(p,nn,s)=>kinds[S()*3|0].put(p,nn,s,PAL[S()*PAL.length|0]);
  for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;for(let k=0;k<56*n;k++){const y=.6+k/(56*n)*(TOP-.8),b=y*1.5+i,q=wall(a,y,R-.27),o=V(Math.cos(b)*.36,0,Math.sin(b)*.36),nn=o.clone().add(wall(a,0,-1).multiplyScalar(.35)).setY(.15);if(o.dot(wall(a,0,1))>.12)o.multiplyScalar(-1);q.add(o);leaves.put(q,nn,r(.42,.7));any(q.clone().addScaledVector(nn,.14),nn,r(.26,.5));if(k%3===0)any(q.clone().addScaledVector(nn,.1).add(V(r(-.3,.3),r(-.3,.3),0)),nn,r(.18,.3));}}
  // まどの 下の花ばこ・バルコニーから こぼれる花
  for(const y of [1.62,L+.25,L*2+.25,L+1.7,L*2+1.7])for(let k=0;k<(y===1.62||y%L>1?170:300)*n;k++){const a=r(TAU),edge=y%L<1&&y>2,p=wall(a,y+(edge?r(-.75,.3):r(.05,.4)),edge?R-1.6+r(-.1,.12):R-r(.25,.6)),nn=wall(a,0,-1).setY(r(.3,1.2));leaves.put(p,nn,r(.36,.62));any(p.addScaledVector(nn,.1),nn,r(.22,.44));}
  // 花壇
  for(let k=0;k<620*n;k++){const a=r(TAU),d=r(10.6,11.8);bed[k%3].put(wall(a,.02,d),V(r(-.15,.15),1,r(-.15,.15)),r(1.1,1.9),PAL[S()*PAL.length|0]);if(k%2)leaves.put(wall(a+.02,.04,d),V(0,1,0),r(.4,.7));}
  // ドームから さがる 藤
  for(let i=0;i<12;i++)for(let k=0;k<(coarse?8:11);k++){const e=.12+k/11*1.12,a=(i+.5)/12*TAU+r(-.03,.03);bell.put(wall(a,TOP+Math.sin(e)*(R-.35),Math.cos(e)*(R-.35)),V(0,1,0),r(1.3,2.3),[0xc7a8ff,0xe3d2ff,0xffb7d2,0xffffff][S()*4|0]);}
  // たまごの ガーランド
  {const g=eggGeo(18,12),eg=new T.InstancedMesh(g,wake(new T.MeshStandardMaterial({roughness:.18,envMapIntensity:1.3}),'float z=vWk.y*6.;',{glow:.12}),144),o=new T.Object3D(),c=new T.Color(),st=[];let i=0;for(const y of [L*2-1.2,TOP-.9])for(let b=0;b<12;b++){const A=k=>wall((b-.5+k)/12*TAU,y-1.15*Math.sin(k*Math.PI),R-.95);st.push(new T.TubeGeometry(new T.CatmullRomCurve3([0,.17,.34,.5,.66,.83,1].map(A)),14,.02,4));for(let k=0;k<6;k++){const p=A((k+.5)/6);o.position.copy(p).add(V(0,-.36,0));o.scale.setScalar(.5);o.rotation.y=k;o.updateMatrix();eg.setMatrixAt(i,o.matrix);eg.setColorAt(i++,c.set([0xffb3cb,0xfff0c2,0xbfe9d2,0xcbb9fb,0xaeddf7,0xffd0b0][k]));}}scene.add(eg,new T.Mesh(merge(st),wake(new T.MeshStandardMaterial({color:0xfff3dc}))));}
  const cold=[0x33456f,0x5f74a3,0x93a3c6].map(c=>new T.Color(c)),warm=[0x5cb7ee,0xb4e2f7,0xffeedd].map(c=>new T.Color(c)),su=sky.material.uniforms;
  return {sky,update(t,k){sky.userData.t.value=t;[su.a,su.b,su.c].forEach((u,i)=>u.value.copy(cold[i]).lerp(warm[i],k));}};
}
/* ---------- ねむっている 大きな つぼみ ---------- */
let petalG;const bigPetal=()=>{if(petalG)return petalG;const P=[],C=[],I=[],U0=8,V0=12;for(let j=0;j<=V0;j++)for(let i=0;i<=U0;i++){const v=j/V0,u=i/U0*2-1,w=.46*Math.pow(Math.sin(Math.PI*Math.pow(v*.93+.035,.72)),.75);P.push(u*w,v,.30*Math.sin(v*2.6)-.24*u*u*w*2.+.05*Math.max(0,v-.8)*5*-1);const l=.74+.3*v-.1*Math.exp(-u*u*60);C.push(l,l*(.92+.08*v),l);}for(let j=0;j<V0;j++)for(let i=0;i<U0;i++){const a=j*(U0+1)+i,b=a+U0+1;I.push(a,a+1,b,b,a+1,b+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return petalG=g;};
export function bigFlower(color,size=1.5,{layers=[[8,1,1.28],[7,.78,.86],[5,.52,.45]],core=true}={}){ // open: 0つぼみ → 1まんかい。y が おもて
  const g=new T.Group(),P=[];layers.forEach(([n,s,o],l)=>{const m=wake(new T.MeshStandardMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),l*.24),vertexColors:true,roughness:.5,side:T.DoubleSide,envMapIntensity:.9}),'',{glow:.26});for(let i=0;i<n;i++){const y=new T.Group(),q=new T.Mesh(bigPetal(),m);y.rotation.y=(i+l*.5)/n*TAU;q.scale.setScalar(s);y.add(q);g.add(y);P.push([q,o,l]);}});
  if(core){const c=new T.Mesh(new T.SphereGeometry(.2,20,12),wake(new T.MeshStandardMaterial({color:0xffcf4a,roughness:.6}),'',{glow:.35}));c.position.y=.1;g.add(c);for(let i=0;i<5;i++){const s=new T.Mesh(bigPetal(),wake(new T.MeshStandardMaterial({color:0x8ccc66,vertexColors:true,side:T.DoubleSide}),'',{glow:.1}));const y=new T.Group();y.rotation.y=i/5*TAU+.3;s.scale.set(.5,.62,.5);s.rotation.x=1.45;y.add(s);y.position.y=-.06;g.add(y);}}
  g.scale.setScalar(size);g.userData.open=k=>{for(const [q,o,l] of P){q.rotation.x=lerp(-.13-.05*l,o,k);const s=lerp(.86,1,k)*layers[l][1];q.scale.set(s*lerp(.8,1,k),s,s);}};g.userData.open(0);return g;
}
