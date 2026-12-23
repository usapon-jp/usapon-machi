// お花ばたけダッシュの 大地。お城の丘を まんなかに、うずまきの道が 外から内へ 約2周。
// 「どこが いつ 咲いたか」は 道のり t（0〜1）ごとに 1列の絵（H）へ 記録し、花・草・木・地面の ぜんぶが それを見て 咲く。
import {T,clamp,lerp,smooth,rnd,seeded,merge,tint,coarse} from './kit.js';
export const TURN=1.9*Math.PI*2,TH1=2.64,TH0=TH1-TURN,R0=128,R1=82,N=1024;
export const RSUN=new T.Vector3(-.44,.33,-.835).normalize();
const sin=Math.sin,cos=Math.cos;
export const wob=a=>7*sin(a*3+1)+3.5*sin(a*5);
export const Rt=t=>lerp(R0,R1,t)+wob(TH0+t*TURN);
export function near(x,z){const r=Math.hypot(x,z);let b=(Math.atan2(z,x)-TH0)%(Math.PI*2);if(b<0)b+=Math.PI*2;let bt=0,bl=1e9;for(let k=-1;k<2;k++){const t=(b+k*Math.PI*2)/TURN;if(t<-.05||t>1.05)continue;const l=r-Rt(t);if(Math.abs(l)<Math.abs(bl)){bl=l;bt=t;}}return [bt,bl];}
const roll=(x,z)=>2.1*sin(x*.055+1)*cos(z*.047)+1.5*sin(x*.021-z*.034+2)+.7*sin(x*.12+z*.09);
export function height(x,z,tl=near(x,z)){const r=Math.hypot(x,z),c=17.5*smooth(62,22,r),g=smooth(52,70,r),out=smooth(150,205,r)*(15+7*sin(Math.atan2(z,x)*7))+smooth(140,170,r)*2;const [t,l]=tl,a=TH0+t*TURN,R=Rt(t),e=roll(cos(a)*R,sin(a)*R)+hump(t);return c+lerp(roll(x,z),e,smooth(13,4.5,Math.abs(l)))*g+out;}
export const hump=t=>1.7*sin(t*62)*smooth(.03,.1,t)*smooth(1,.94,t);
export function at(t,o=0,out=new T.Vector3()){const a=TH0+t*TURN,R=Rt(t)+o,x=cos(a)*R,z=sin(a)*R;return out.set(x,height(x,z,[t,o]),z);}
export const SPEEDLEN=t=>{const e=.0005,a=at(t-e),b=at(t+e);return Math.hypot(a.x-b.x,a.z-b.z)/(2*e);};
const f=v=>v.toFixed(5);
export const GLSL=`
float s01(float a,float b,float v){float t=clamp((v-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float wobA(float a){return 7.*sin(a*3.+1.)+3.5*sin(a*5.);}
float Rt(float t){return mix(${f(R0)},${f(R1)},t)+wobA(${f(TH0)}+t*${f(TURN)});}
vec2 nearT(vec2 p){float r=length(p),b=mod(atan(p.y,p.x)-(${f(TH0)}),6.2831853);vec2 o=vec2(0.,1e5);for(int k=-1;k<2;k++){float t=(b+float(k)*6.2831853)/${f(TURN)};if(t>-.05&&t<1.05){float l=r-Rt(t);if(abs(l)<abs(o.y))o=vec2(t,l);}}return o;}
float rollH(vec2 p){return 2.1*sin(p.x*.055+1.)*cos(p.y*.047)+1.5*sin(p.x*.021-p.y*.034+2.)+.7*sin(p.x*.12+p.y*.09);}
float heightAt(vec2 p,vec2 tl){float r=length(p),t=tl.x,a=${f(TH0)}+t*${f(TURN)},R=Rt(t);vec2 c=vec2(cos(a),sin(a))*R;float e=rollH(c)+1.7*sin(t*62.)*s01(.03,.1,t)*s01(1.,.94,t);
  return 17.5*s01(62.,22.,r)+mix(rollH(p),e,s01(13.,4.5,abs(tl.y)))*s01(52.,70.,r)+s01(150.,205.,r)*(15.+7.*sin(atan(p.y,p.x)*7.))+s01(140.,170.,r)*2.;}
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
uniform sampler2D uH;uniform float uTime,uAll;uniform vec2 uEnd;
// 咲いてからの時間（まだなら 0いか）
float bloomAge(vec2 p,vec2 tl){vec4 h=texture2D(uH,vec2(clamp(tl.x,0.,.9999),.5));float l=abs(tl.y)+(ns(p*.35)-.5)*5.;float a=l<h.g?(uTime-h.r)-l*.028:-1.;float d=length(p-uEnd);return max(a,uAll>0.?(uAll-d)*.09:-1.);}
vec3 zone(vec2 p){float n=ns(p*.043+3.)*.7+ns(p*.11)*.3;float k=n*8.5;k=mod(floor(k),6.);
  return k<1.?vec3(1.,.36,.56):k<2.?vec3(1.,.74,.13):k<3.?vec3(.60,.42,1.):k<4.?vec3(1.,.93,.90):k<5.?vec3(1.,.40,.30):vec3(.38,.68,1.);}
float gustAt(vec2 p){vec2 d=normalize(vec2(-.6,-.8));float a=dot(p,d);return smoothstep(.35,1.,sin(a*.085-uTime*1.7+ns(p*.03)*5.)*.5+.5)*(.6+.4*ns(p*.08-uTime*.3));}`;
export function createField(scene){
  const data=new Float32Array(N*4);for(let i=0;i<N;i++){data[i*4]=-1e3;data[i*4+1]=-9;}
  const tex=new T.DataTexture(data,N,1,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;
  const end=at(1),U={uH:{value:tex},uTime:{value:0},uAll:{value:-1},uEnd:{value:new T.Vector2(end.x,end.z)},uC:{value:new T.Vector2()},uSun:{value:RSUN},uWind:{value:.3}};
  /* ---------- 地面 ---------- */
  const seg=coarse?150:190,ext=420,g=new T.PlaneGeometry(ext,ext,seg,seg);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)));g.computeVertexNormals();
  const gm=new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.55});gm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;'+GLSL).replace('#include <map_fragment>',`
      vec2 p=vW.xz,tl=nearT(p);float age=bloomAge(p,tl),k=smoothstep(0.,.7,age),D=length(vViewPosition),r0=length(p);float n=ns(p*.22),n2=ns(p*1.3);
      vec3 dry=mix(vec3(.30,.40,.24),vec3(.44,.49,.28),n)*(.86+.2*n2);vec3 fresh=mix(vec3(.36,.66,.20),vec3(.60,.82,.30),n)*(.9+.16*n2);
      vec3 c=mix(dry,fresh,k);
      // とおくの花: つぶつぶの 花の じゅうたん（遠いほど すきまなく）
      vec3 z=zone(p+vec2(ns(p*.5),ns(p*.5+9.))*3.);float lane=smoothstep(2.2,5.4,abs(tl.y)),in0=smoothstep(26.,44.,r0);
      vec2 q=p*1.9,ce=floor(q);vec2 o=vec2(hs(ce),hs(ce+7.7))*.6+.2;float d=length(fract(q)-o),w=fwidth(q.x)+fwidth(q.y);float dt=smoothstep(.34+w*.3,.2-w*.2,d)*step(.25,hs(ce+3.1));
      float far=smoothstep(14.,70.,D);float cov=mix(dt*.8,.44+.42*ns(p*.7),far)*mix(.45,1.,lane)*in0;vec3 zc=mix(z,vec3(1.,.97,.93),step(.86,hs(ce+5.))*(1.-far));
      c=mix(c,zc*.95,cov*k);
      c+=c*gustAt(p)*.24*(.35+.65*k);
      // 道: ふみならされた 明るい 草
      float pa=smoothstep(5.6,4.2,abs(tl.y))*step(-.02,tl.x)*step(tl.x,1.01)*(1.-smoothstep(68.,60.,r0));c=mix(c,mix(vec3(.62,.60,.40),vec3(.76,.90,.48),k)*(.93+.12*n2),pa*.42);
      float ring=smoothstep(.0,.09,age)*smoothstep(.34,.1,age);
      diffuseColor.rgb=c;`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.05+.1*k)+vec3(1.,.93,.62)*ring*.55;');};
  const ground=new T.Mesh(g,gm);ground.frustumCulled=false;scene.add(ground);
  /* ---------- 草と 花（カメラの まわりを ぐるぐる つかいまわす） ---------- */
  const HEAD=`attribute vec4 aO;attribute float dye;uniform vec2 uC;uniform vec3 uSun;uniform float uWind;varying vec3 vSun;varying float vG;`+GLSL+`
    float popp(float t){t=max(t,0.);return t>1.4?1.:1.-exp(-5.5*t)*cos(t*10.5);}`;
  function plantMaterial(kind,tile){const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <color_vertex>','').replace('#include <begin_vertex>',`
      vec2 b=aO.xy+floor((uC-aO.xy)/${tile.toFixed(1)}+.5)*${tile.toFixed(1)};vec2 tl=nearT(b);float age=bloomAge(b,tl),al=abs(tl.y),r0=length(b);float r1=aO.z,r2=aO.w;
      float edge=smoothstep(${(tile*.5).toFixed(1)},${(tile*.38).toFixed(1)},length(b-uC)),laneK=s01(1.5,5.5,al);float k=clamp(age*1.4,0.,1.);
      ${kind==='grass'?`float S=(.75+.75*r1)*mix(.7,1.15,k)*mix(.42,1.,laneK)*(1.+${tile>80?'1.1':'0.'})*edge*step(30.,r0);`:`float S=popp(age-r2*.55)*step(0.,age-r2*.55)*(.8+.65*r1)*mix(.5,1.,laneK)*${tile>80?'1.9':'1.'}*edge*step(27.,r0);`}
      float ya=r2*40.;mat2 R=mat2(cos(ya),-sin(ya),sin(ya),cos(ya));vec3 q=position*S;q.xz=R*q.xz;
      float gu=gustAt(b),sw=sin(uTime*2.1+b.x*.6+b.y*.4)+.5*sin(uTime*3.7+b.x*1.4);float bend=q.y*q.y/(.4+q.y);
      q.xz+=(vec2(-.6,-.8)*(gu*.75+uWind*.35)+vec2(sw*.07,sw*.05))*bend;
      vec3 transformed=vec3(b.x,heightAt(b,tl)-.03,b.y)+q;vSun=(viewMatrix*vec4(uSun,0.)).xyz;vG=gu;
      {vec3 z=zone(b);vec3 pc=r1>.8?vec3(1.,.96,.92):r1<.12?vec3(1.,.72,.2):z;pc=mix(pc,vec3(1.),.1+.16*r2);${kind==='grass'?'vColor=mix(mix(vec3(.62,.68,.5),vec3(1.04,1.08,.92),k)*color,color*mix(vec3(1.),pc,.2*k),.5)*(1.+gu*.22);':'vColor=mix(color,color*pc,dye)*(1.+gu*.12);'}}`)
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSun;varying float vG;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float b=pow(max(0.,dot(-normalize(vViewPosition),normalize(vSun))),3.);totalEmissiveRadiance+=diffuseColor.rgb*(b*${kind==='grass'?'.85':'1.05'}+.13)*vec3(1.12,1.02,.8);}`);};
    m.customProgramCacheKey=()=>'field'+kind+tile;return m;}
  function layer(geo,kind,tile,count,seed){const R=seeded(seed),q=new T.InstancedBufferGeometry();for(const k of ['position','normal','color','dye'])q.setAttribute(k,geo.attributes[k]);q.setIndex(geo.index);const a=new Float32Array(count*4);for(let i=0;i<count;i++)a.set([R()*tile,R()*tile,R(),R()],i*4);q.setAttribute('aO',new T.InstancedBufferAttribute(a,4));q.instanceCount=count;const m=new T.Mesh(q,plantMaterial(kind,tile));m.frustumCulled=false;scene.add(m);return m;}
  const c2=coarse?.62:1;
  layer(blades(5,.42,.04),'grass',46,Math.round(5200*c2),1);layer(blades(4,.4,.07),'grass',120,Math.round(3400*c2),2);
  layer(bloomGeo('daisy'),'flower',42,Math.round(2300*c2),3);layer(bloomGeo('tulip'),'flower',42,Math.round(1300*c2),4);layer(bloomGeo('cup'),'flower',42,Math.round(1500*c2),5);
  layer(bloomGeo('far'),'flower',128,Math.round(5200*c2),6);
  /* ---------- 森 ---------- */
  const trees=[],R=seeded(77);for(let i=0;i<6000&&trees.length<(coarse?430:620);i++){const a=R()*7,r=66+Math.sqrt(R())*112,x=cos(a)*r,z=sin(a)*r,tl=near(x,z);if(Math.abs(tl[1])<7.4)continue;if(trees.some(q=>(q[0]-x)**2+(q[1]-z)**2<19))continue;trees.push([x,z,.8+.75*R(),R(),height(x,z,tl)]);}
  const treeMat=(mode)=>{const m=new T.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aO;attribute float aY;attribute float dye;uniform vec3 uSun;varying vec3 vSun;'+GLSL).replace('#include <color_vertex>','')
      .replace('#include <beginnormal_vertex>','vec2 b=aO.xy;vec2 tl=nearT(b);float age=bloomAge(b,tl)-.12;float ya=aO.w*40.;mat2 R=mat2(cos(ya),-sin(ya),sin(ya),cos(ya));vec3 objectNormal=normal;objectNormal.xz=R*objectNormal.xz;')
      .replace('#include <begin_vertex>',`float k=clamp(age*2.6,0.,1.);${mode==='fir'?'vec3 g=vec3(mix(1.,1.25,k)*(1.-smoothstep(.55,1.,k)),mix(1.,.2,k)*(1.-smoothstep(.7,1.,k)),0.);g.z=g.x;':'float a2=max(0.,age-.22);float e=step(0.,age-.22)*(a2>1.6?1.:1.-exp(-4.2*a2)*cos(a2*8.));vec3 g=vec3(e,e*(1.+.2*exp(-a2*3.)*sin(a2*13.)),e);'}
      vec3 q=position*aO.z*g;q.xz=R*q.xz;float sw=sin(uTime*1.4+b.x*.3)*.02+gustAt(b)*.05;q.xz+=vec2(-.6,-.8)*sw*q.y;vec3 transformed=vec3(b.x,aY-.1,b.y)+q;vSun=(viewMatrix*vec4(uSun,0.)).xyz;
      {vec3 z=aO.w<.45?vec3(1.,.62,.75):aO.w<.62?vec3(1.,.86,.90):aO.w<.76?vec3(1.,.83,.38):aO.w<.9?vec3(.80,.68,1.):vec3(.66,.88,.45);vColor=mix(color,color*z,dye);}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSun;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 V=normalize(vViewPosition);float b=pow(max(0.,dot(-V,normalize(vSun))),4.),f=1.-max(0.,dot(V,normal));totalEmissiveRadiance+=diffuseColor.rgb*(${mode==='fir'?'.04':'.2'}+b*(.25+f*1.1))*vec3(1.1,1.,.86);}`);};m.customProgramCacheKey=()=>'tree'+mode;return m;};
  for(const mode of ['fir','blossom']){const geo=mode==='fir'?firGeo():blossomGeo(),q=new T.InstancedBufferGeometry();for(const k of ['position','normal','color','dye'])q.setAttribute(k,geo.attributes[k]);q.setIndex(geo.index);q.setAttribute('aO',new T.InstancedBufferAttribute(new Float32Array(trees.flatMap(t=>t.slice(0,4))),4));q.setAttribute('aY',new T.InstancedBufferAttribute(new Float32Array(trees.map(t=>t[4])),1));q.instanceCount=trees.length;const m=new T.Mesh(q,treeMat(mode));m.frustumCulled=false;scene.add(m);}
  let last=0,count=0;
  return {U,ground,trees,
    reset(){for(let i=0;i<N;i++){data[i*4]=-1e3;data[i*4+1]=-9;}tex.needsUpdate=true;last=0;count=0;U.uAll.value=-1;},
    // t0→t1 を いま 走った。w: 花が ひろがる はば
    pass(t,w,now){const a=Math.max(0,Math.floor(last*N)),b=Math.min(N-1,Math.floor(t*N));for(let i=a;i<=b;i++){if(data[i*4]<-900){data[i*4]=now;count+=w*2*1320/N*1.9;}data[i*4+1]=Math.max(data[i*4+1],w);}last=t;tex.needsUpdate=true;},
    // どーん: まえと うしろへ まとめて ひろがる
    boom(t,w,now,len=.02){const c=t*N,L=len*N;for(let i=Math.max(0,c-L|0);i<=Math.min(N-1,c+L);i++){const e=w*Math.sqrt(1-((i-c)/L)**2);if(data[i*4]<-900)data[i*4]=now+Math.abs(i-c)/L*.35;if(e>data[i*4+1]){count+=(e-Math.max(0,data[i*4+1]))*2*1320/N*1.9;data[i*4+1]=e;}}tex.needsUpdate=true;},
    get count(){return Math.round(count);}};
}
/* ---------- 形（かるい） ---------- */
const dye=(g,d)=>{g.setAttribute('dye',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(d),1));return g;};
function pack(list){const g=merge(list),a=new Float32Array(g.attributes.position.count);let o=0;for(const q of list){a.set(q.attributes.dye.array,o);o+=q.attributes.position.count;}g.setAttribute('dye',new T.BufferAttribute(a,1));return g;}
function raw(P,C,I,d=0){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return dye(g,d);}
function blades(n,h,w){const R=seeded(5),P=[],C=[],I=[],k=new T.Color(0x9bd668),a=k.clone().multiplyScalar(.62),b=k.clone().lerp(new T.Color(0xf0f8a8),.45);for(let i=0;i<n;i++){const t=R()*7,d=R()*.2,H=h*(.6+.6*R()),lx=(R()-.5)*.34,lz=(R()-.5)*.34,cx=cos(t)*d,cz=sin(t)*d,sx=cos(t*3)*w,sz=sin(t*3)*w,o=P.length/3;for(const [y,q] of [[0,1],[.55,.8],[1,0]])for(const s of q?[-1,1]:[0]){P.push(cx+lx*y*y+sx*s*q,H*y,cz+lz*y*y+sz*s*q);const c=y<.5?a:y<1?k:b;C.push(c.r,c.g,c.b);}I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4);}return raw(P,C,I);}
function bloomGeo(kind){const L=[],G=new T.Color(0x6db24c),h={daisy:.46,tulip:.5,cup:.36,far:.5}[kind];
  const quad=(p,c,d)=>{const P=p.flat(),C=c.flatMap(k=>[k.r,k.g,k.b]);L.push(raw(P,C,p.length===3?[0,1,2]:[0,1,2,0,2,3],d));};
  quad([[-.018,0,0],[.018,0,0],[.012,h,0],[-.012,h,0]],[G,G,G,G],0);if(kind!=='far'){quad([[0,0,-.018],[0,0,.018],[0,h,.012],[0,h,-.012]],[G,G,G,G],0);for(const s of [-1,1])quad([[0,.03,0],[s*.1,.15,.05],[s*.21,.2,0],[s*.1,.11,-.05]],[G,G,G,G].map(c=>c.clone().multiplyScalar(1.1)),0);}
  const W=new T.Color(1,1,1),S=new T.Color(.74,.74,.76),Y=new T.Color(0xffc22e);
  if(kind==='tulip'){for(let i=0;i<4;i++){const a=i/4*6.283,b=a+1.9,p=(t,r,y)=>[cos(t)*r,h+y,sin(t)*r],m=a+.95;quad([p(m,.02,-.02),p(b,.085,.06),p(m,.075,.2),p(a,.085,.06)],[S,W,W,W],1);}}
  else{const n=kind==='far'?5:kind==='cup'?5:8,r=kind==='far'?.17:kind==='cup'?.14:.17,up=kind==='cup'?.09:.03,wd=kind==='daisy'?.045:kind==='cup'?.085:.09;for(let i=0;i<n;i++){const a=i/n*6.283,c=cos(a),s=sin(a),px=-s*wd,pz=c*wd;const tilt=.22;const q=(x,y,z)=>[x,h+y+z*-tilt,z];if(kind==='far')quad([q(0,0,0),q(c*r+px*1.2,up,s*r+pz*1.2),q(c*r-px*1.2,up,s*r-pz*1.2)],[S,W,W],1);else quad([q(0,0,0),q(c*r*.62+px,up*.7,s*r*.62+pz),q(c*r,up,s*r),q(c*r*.62-px,up*.7,s*r*.62-pz)],[S,W,W,W],1);}
    if(kind!=='far'){const o=.045;for(let i=0;i<5;i++){const a=i/5*6.283,b=(i+1)/5*6.283;quad([[0,h+.05,0],[cos(a)*o,h+.022-sin(a)*o*.22,sin(a)*o],[cos(b)*o,h+.022-sin(b)*o*.22,sin(b)*o]],[Y,Y,Y],0);}}}
  return pack(L);}
const shadeY=(g,a,b,lo,hi)=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const k=lerp(a,b,clamp((p.getY(i)-lo)/(hi-lo)));c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k);}return g;};
function firGeo(){const L=[],t=new T.CylinderGeometry(.16,.22,.9,6);t.translate(0,.45,0);L.push(dye(tint(t,0x7b5a42),0));for(let i=0;i<4;i++){const c=new T.ConeGeometry(1.42-i*.31,1.7-i*.12,10,1),p=c.attributes.position;for(let j=0;j<p.count;j++)if(p.getY(j)<0){const a=Math.atan2(p.getX(j),p.getZ(j)),q=1+.09*sin(a*5+i);p.setX(j,p.getX(j)*q);p.setZ(j,p.getZ(j)*q);}c.computeVertexNormals();c.translate(0,1.5+i*.92,0);L.push(dye(shadeY(tint(c,[0x4c7157,0x557c5e,0x5f8766,0x6a9370][i]),.62,1.12,.6+i*.92,2.3+i*.92),0));}return pack(L);}
function blossomGeo(){const L=[],t=new T.CylinderGeometry(.13,.24,2.1,7);t.translate(0,1.05,0);L.push(dye(tint(t,0xb58a66),0));const R=seeded(9);for(let i=0;i<9;i++){const a=i*2.4,d=i?.95*Math.sqrt(R()+.15):0,y=3.05+(i%3)*.62-d*.35,r=i?.78+.3*R():1.25,s=new T.IcosahedronGeometry(r,2),p=s.attributes.position,v=new T.Vector3();for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j);const n=v.clone().normalize();v.addScaledVector(n,r*.1*sin(n.x*9+i)*sin(n.y*8)*sin(n.z*10));p.setXYZ(j,v.x,v.y,v.z);}s.computeVertexNormals();s.translate(cos(a)*d,y,sin(a)*d);L.push(dye(shadeY(tint(s,0xffffff),.78,1.1,2.2,4.8),1));}return pack(L);}
/* ---------- 城下町の おうち ---------- */
export function cottages(scene){
  const L=[],R=seeded(21),roof=[0xe07a5f,0x8d7bd0,0x63a9a0,0xe59a4c,0xd8697f,0x6f93cf],wall=[0xfff3df,0xfde6d8,0xf4ecd8,0xffeef0];const P=[];
  for(let i=0;i<900&&P.length<34;i++){const a=R()*7,r=31+R()*30,x=cos(a)*r,z=sin(a)*r;if(P.some(q=>(q[0]-x)**2+(q[1]-z)**2<46))continue;P.push([x,z]);
    const w=3+R()*1.2,d=2.7+R()*.8,h=2.1+R()*.9,yaw=Math.atan2(x,z)+(R()-.5)*.9,y=Math.min(height(x,z),height(x+1.6,z),height(x-1.6,z),height(x,z+1.6),height(x,z-1.6))-.25,c=roof[i%6],put=(g,k)=>{tint(g,k);g.rotateY(yaw);g.translate(x,y,z);if(!g.index){}L.push(g);};
    const b=new T.BoxGeometry(w,h+1,d);b.translate(0,h/2-.1,0);put(b,wall[i%4]);const s=new T.Shape();s.moveTo(-w/2-.42,0);s.quadraticCurveTo(-w*.2,.55,0,h*.82);s.quadraticCurveTo(w*.2,.55,w/2+.42,0);s.lineTo(w/2+.36,-.16);s.lineTo(-w/2-.36,-.16);const rf=new T.ExtrudeGeometry(s,{depth:d+.7,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1,curveSegments:5});rf.translate(0,h+.42,-(d+.7)/2);put(rf,c);
    const dr=new T.BoxGeometry(.72,1.25,.12);dr.translate(-.5,.62,d/2+.03);put(dr,0xa8744c);const kn=new T.CylinderGeometry(.36,.36,.13,12,1,false,0,Math.PI);kn.rotateX(-Math.PI/2);kn.rotateZ(Math.PI/2);for(const u of [.75])for(const v of [1.35]){const wi=new T.BoxGeometry(.72,.8,.12);wi.translate(u,v,d/2+.02);put(wi,0xffd98a);const bx=new T.BoxGeometry(.9,.18,.26);bx.translate(u,v-.5,d/2+.12);put(bx,0xb9835a);for(let q=0;q<4;q++){const f=new T.SphereGeometry(.11,6,5);f.translate(u-.33+q*.22,v-.36,d/2+.16);put(f,[0xff8fb0,0xffd45e,0xffffff,0xc3a6f5][q]);}}
    const ch=new T.BoxGeometry(.42,1.3,.42);ch.translate(w*.26,h+1.35,-d*.2);put(ch,0xd9a98a);}
  scene.add(new T.Mesh(merge(L),new T.MeshStandardMaterial({vertexColors:true,roughness:.75,envMapIntensity:.7})));return P;
}
