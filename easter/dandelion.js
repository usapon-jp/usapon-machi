// たんぽぽの わたげ。うしろから 日が さすと、細い毛が 1本ずつ 金色に すける。
import {T,rnd,coarse} from './kit.js';
import {RSUN} from './field.js';
let tex=null;
export function fluffTex(){if(tex)return tex;const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.translate(S/2,S/2);x.strokeStyle='#fff';x.lineCap='round';
  const hairs=74;for(let i=0;i<hairs;i++){const a=i/hairs*6.2832+rnd(-.03,.03),l=S*.47*rnd(.84,1);const bend=rnd(-.09,.09),P=t=>[Math.cos(a+bend*t*t)*l*t,Math.sin(a+bend*t*t)*l*t];x.globalAlpha=.95;x.lineWidth=2.3;x.beginPath();x.moveTo(0,0);for(let k=1;k<=6;k++)x.lineTo(...P(k/6));x.stroke();
    x.globalAlpha=.6;x.lineWidth=1.1;for(let k=0;k<13;k++){const t=.25+.75*k/13,[u,v]=P(t),q=a+(k%2?1:-1)*rnd(.5,.95),m=S*.045*(1.15-t*.45);x.beginPath();x.moveTo(u,v);x.lineTo(u+Math.cos(q)*m,v+Math.sin(q)*m);x.stroke();}}
  const g=x.createRadialGradient(0,0,0,0,0,S*.49);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.12,'rgba(255,255,255,.16)');g.addColorStop(.8,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=1;x.fillStyle=g;x.beginPath();x.arc(0,0,S/2,0,7);x.fill();
  x.fillStyle='#fff';x.fillRect(-S/2,-S/2,14,14);tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex;}
// 種: 足もとの実 y=0 → 茎 → かさ（y≈1）
export function seedGeo(){const P=[],U=[],K=[],I=[],n=12;const v=(x,y,z,a,b,k)=>{P.push(x,y,z);U.push(a,b);K.push(k);return P.length/3-1;};
  const c=v(0,.86,0,.5,.5,1),r=[];for(let i=0;i<=n;i++){const a=i/n*6.2832;r.push(v(Math.cos(a)*.56,1.1,Math.sin(a)*.56,.5+Math.cos(a)*.5,.5+Math.sin(a)*.5,1));}for(let i=0;i<n;i++)I.push(c,r[i],r[i+1]);
  for(const [dx,dz] of [[1,0],[0,1]]){const w=.012,a=v(-dx*w,.05,-dz*w,.01,.99,.5),b=v(dx*w,.05,dz*w,.01,.99,.5),d=v(dx*w,.87,dz*w,.01,.99,.7),e=v(-dx*w,.87,-dz*w,.01,.99,.7);I.push(a,b,d,a,d,e);const q=.035,f=v(-dx*q*.4,-.06,-dz*q*.4,.01,.99,0),g=v(dx*q*.4,-.06,dz*q*.4,.01,.99,0),h=v(dx*q,.04,dz*q,.01,.99,0),j=v(-dx*q,.04,-dz*q,.01,.99,0),l=v(0,.12,0,.01,.99,0);I.push(f,g,h,f,h,j,j,h,l);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('kk',new T.Float32BufferAttribute(K,1));g.setIndex(I);return g;}
const FS=`uniform sampler2D M;varying vec2 vU;varying float vK,vA,vL;varying vec3 vP;uniform vec3 S;void main(){float a=texture2D(M,vU).a;vec3 V=normalize(vP);float b=pow(max(0.,dot(V,S)),5.);
  vec3 c=vK<.25?vec3(.62,.42,.24):mix(vec3(.66,.74,.86),vec3(1.12,.90,.56),b)*(.72+.4*vL);c+=vec3(1.,.72,.34)*pow(max(0.,dot(V,S)),50.)*.5*step(.25,vK);a=vK<.8?.9:a*(.5+.35*b);gl_FragColor=vec4(c,min(1.,a)*vA);if(gl_FragColor.a<.01)discard;
  #include <colorspace_fragment>
}`;
const mat=(vs,u)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{M:{value:fluffTex()},S:{value:RSUN},...u},vertexShader:vs,fragmentShader:FS});
const BASIS='mat3 up2(vec3 d){vec3 a=abs(d.y)>.98?vec3(1,0,0):vec3(0,1,0);vec3 x=normalize(cross(a,d)),z=cross(d,x);return mat3(x,d,z);}';
const inst=(n,f)=>{const s=seedGeo(),g=new T.InstancedBufferGeometry();for(const k of ['position','uv','kk'])g.setAttribute(k,s.attributes[k]);g.setIndex(s.index);const a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set(f(i,n),i*4);g.setAttribute('aD',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;return g;};
/* ---------- 大きな わたげの たま ---------- */
export function giantDandelion(R=4.4){
  const g=new T.Group(),n=coarse?230:300,u={B:{value:-1},t:{value:0},R:{value:R}},geo=inst(n,(i,n)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*r,y,Math.sin(a)*r,Math.random()];});
  const m=new T.Mesh(geo,mat(`attribute vec4 aD;attribute float kk;uniform float B,t,R;varying vec2 vU;varying float vK,vA,vL;varying vec3 vP;${BASIS}
    void main(){vU=uv;vK=kk;vL=length(uv-.5)*2.;vec3 d=aD.xyz;float r=aD.w,b=B<0.?0.:max(0.,B-r*.55-(d.y+1.)*.12),e=1.-exp(-b*1.5);vec3 sway=vec3(sin(t*1.5+r*9.),sin(t*1.1+r*17.),cos(t*1.3+r*13.));
      vec3 dir=normalize(mix(d+sway*.035,normalize(vec3(0.,1.,0.)+sway*.32),smoothstep(0.,1.6,b)));vec3 q=position*R*.62;q=up2(dir)*q;
      vec3 o=d*R*.34+d*e*(7.+13.*r)+vec3(-.6,0.,-.8)*b*(.7+1.6*r)+vec3(0.,1.,0.)*b*(1.1+1.7*r)+sway*e*1.6;vA=1.-smoothstep(13.,20.,b);
      vec4 w=modelMatrix*vec4(q+o,1.);vP=w.xyz-cameraPosition;vA*=mix(1.,smoothstep(2.5,7.,length(vP)),step(0.,B));gl_Position=projectionMatrix*viewMatrix*w;}`,u));m.frustumCulled=false;m.renderOrder=4;g.add(m);
  const core=new T.Mesh(new T.IcosahedronGeometry(R*.33,3),new T.MeshStandardMaterial({color:0xd8c48e,roughness:.9}));g.add(core);g.userData={u,core,mesh:m};return g;}
/* ---------- ピヨが つかまる 1本 ---------- */
export function rideSeed(s=2.6){const u={t:{value:0}},m=new T.Mesh(inst(3,i=>[0,0,0,i/3]),mat(`attribute vec4 aD;attribute float kk;uniform float t;varying vec2 vU;varying float vK,vA,vL;varying vec3 vP;void main(){vU=uv;vK=kk;vL=length(uv-.5)*2.;vA=aD.w>.1?step(.8,kk)*.8:1.;vec3 q=position;float a=aD.w*2.1,c=cos(a),z=sin(a);q.xz=mat2(c,-z,z,c)*q.xz;q.xz*=1.+aD.w*-.35;q.y+=aD.w*.16*step(.8,kk);q.y+=.02*sin(t*5.+q.x*6.)*step(.8,kk);vec4 w=modelMatrix*vec4(q,1.);vP=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,u));m.scale.setScalar(s);m.frustumCulled=false;m.renderOrder=5;m.userData.u=u;return m;}
/* ---------- あたりに ただよう わたげ（カメラの まわりを つかいまわす） ---------- */
export function drifting(n=90,box=44){const u={t:{value:0},K:{value:0}},m=new T.Mesh(inst(n,()=>[Math.random(),Math.random(),Math.random(),Math.random()]),mat(`attribute vec4 aD;attribute float kk;uniform float t,K;varying vec2 vU;varying float vK,vA,vL;varying vec3 vP;${BASIS}
    void main(){vU=uv;vK=kk;vL=length(uv-.5)*2.;float r=aD.w;vec3 p=aD.xyz*${box.toFixed(1)}+vec3(-.6,.28,-.8)*t*(1.+1.4*r)+vec3(sin(t*.8+r*20.),sin(t*.6+r*31.),cos(t*.7+r*11.))*.8;vec3 c=cameraPosition;p+=floor((c-p)/${box.toFixed(1)}+.5)*${box.toFixed(1)};float d=length(p-c);vA=K*step(r,K+.02)*smoothstep(${(box*.5).toFixed(1)},${(box*.34).toFixed(1)},d)*smoothstep(1.2,3.5,d);
      vec3 q=up2(normalize(vec3(sin(t+r*9.)*.4,1.,cos(t*.9+r*7.)*.4)))*position*(.45+.7*r);vP=p+q-c;gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);}`,u));m.frustumCulled=false;m.renderOrder=4;m.userData.u=u;return m;}
/* ---------- 風に のる 花びら（同じ しくみ） ---------- */
export function windPetals(geo,n=240,box=34){const u={t:{value:0},K:{value:0},S:{value:RSUN},v:{value:new T.Vector3()}},g=new T.InstancedBufferGeometry();g.setAttribute('position',geo.attributes.position);g.setIndex(geo.index);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('aD',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
  const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:u,vertexShader:`attribute vec4 aD;uniform float t,K;uniform vec3 v;varying vec3 vC,vP;varying float vA;mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
    void main(){float r=aD.w,box=${box.toFixed(1)};vec3 p=aD.xyz*box+vec3(-.6,.1,-.8)*t*(3.+4.*r)+v*(.55+.3*r)+vec3(sin(t*1.7+r*20.),sin(t*1.3+r*31.)*.7,cos(t*1.5+r*11.))*1.1;vec3 c=cameraPosition;p+=floor((c-p)/box+.5)*box;float d=length(p-c);vA=step(fract(r*7.7),K)*smoothstep(box*.5,box*.36,d)*smoothstep(.8,2.2,d);
      vec3 q=position*(.13+.13*fract(r*13.));q.xy=r2(t*(2.+3.*r)+r*30.)*q.xy;q.yz=r2(t*(1.5+2.*fract(r*5.))+r*9.)*q.yz;float k=fract(r*3.3);vC=k<.4?vec3(1.,.62,.76):k<.62?vec3(1.,.93,.95):k<.8?vec3(1.,.85,.45):vec3(.84,.74,1.);vP=p+q-c;gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);}`,
    fragmentShader:'varying vec3 vC,vP;varying float vA;uniform vec3 S;void main(){if(vA<.02)discard;float b=pow(max(0.,dot(normalize(vP),S)),4.);gl_FragColor=vec4(vC*(.84+b*.9),vA);\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.renderOrder=3;m.userData.u=u;return m;}
