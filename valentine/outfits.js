// 舞踏会の お洋服（5テーマ × ドレスとスーツ）と、おそろいの 小物。
// 布は ピヨの体の形を すこし ふくらませて作るので、どんなポーズでも ぴったり合う。座標は どれも ピヨの基本の立ち姿（高さ約1）。
// お城・ミニゲーム（kit.js の makePiyo）でも、村（../piyo-santa-outfit.js の build）でも 同じ物を使う。
import {T,COL,merge,tint,mat,heartGeo,berryGeo,berryMat,dress,save} from './kit.js';
const TAU=Math.PI*2,CZ=.015;
let FINE=1;const sg=n=>Math.max(5,Math.round(n*FINE)); // 遠くで踊る子の 服は 形を かるくする
import {THEMES,LOOKS,lookOf} from './outfit-list.js';
export {THEMES,LOOKS,lookOf};

/* ---------- 布 ---------- */
const CLOTH_GLSL={
suit:`
  if(vArm<.5){ if(y>.494||y<.1)discard;
    float v=(y-.285)*.66,ax=abs(x);bool f=vB.z>0.;c=c1;
    if(f&&y>.255&&ax<v+.05){c=c2;if(ax>v+.043)c*=.72;}
    if(f&&y>.285&&ax<v){c=c3;if(ax<.004)c*=.86;for(int i=0;i<3;i++){float d=length(vec2(x,y-.33-float(i)*.045));c=mix(c,c5,smoothstep(.0105,.0085,d));}}
    if(f&&y<=.285&&ax<.0035)c*=.6;
    if(f)for(int i=0;i<2;i++)for(int k=-1;k<2;k+=2){float d=length(vec2(x-float(k)*.043,y-.215-float(i)*.045));c=mix(c,vec3(.98,.66,.22),smoothstep(.0145,.0125,d));}
    if(f){vec2 h=(vec2(x-.135,y-.352))/.024;h.x=abs(h.x);float a=atan(h.x,h.y+.35)/3.1416,d=length(vec2(h.x,h.y+.35))-(13.*a-22.*a*a+10.*a*a*a)/(6.-5.*a);c=mix(c,c5,smoothstep(.12,-.05,d));}
    if(y<.172)c=c4;if(y>.166&&y<.18)c=mix(c2,vec3(.98,.66,.22),step(2.,kind));
    if(kind>2.5&&f){float s=x*.72+(y-.33);if(abs(s)<.036)c=c3;if(abs(abs(s)-.033)<.006)c=vec3(.98,.66,.22);}
  }else{ if(vAlong>.9)discard;c=c1;if(vAlong>.7)c=c2;if(vAlong>.785)c=c3;if(abs(vAlong-.7)<.012)c=vec3(.98,.66,.22);}`,
dress:`
  { float ax=abs(x),n=vB.z>0.?.462+.012*smoothstep(0.,.08,ax)-.02*smoothstep(.12,.22,ax):.445;bool st=abs(ax-.125-.35*(y-.43))<.0155;if(vArm>.5||(y>n&&!st)||y>.53||y<.2)discard;c=c1;
    if(y>n-.017)c=c2*(.93+.07*step(.5,fract(atan(vB.x,vB.z)*9.)));}`};
// ダンスの ステージいしょう（stage-wear.js）
CLOTH_GLSL.stage=`
  float ax=abs(x),v=(y-.285)*.66;bool f=vB.z>0.;vec3 gold=vec3(.98,.66,.22);c=c1;
  if(vArm<.5){ if(y>.494||y<.1)discard;
    if(kind<1.5){ // ゆうびんやさん: えりと ポケット、ななめがけの ひも
      if(f&&y>.4&&ax<(y-.4)*1.5)c=c3;if(f&&y>.4&&abs(ax-(y-.4)*1.5)<.008)c=c2;
      if(f&&y<=.4&&ax<.004)c*=.6;if(f&&y<=.4)for(int i=0;i<3;i++)if(length(vec2(ax-.03,y-.36+float(i)*.06))<.012)c=gold;
      if(y<.172)c=c4;if(abs(y-.176)<.008)c=gold;float s=x*.62+(y-.335);if(abs(s)<.02)c=c5;if(abs(abs(s)-.014)<.0025)c=c5*1.7;
    }else if(kind<2.5){ // ロック: 前を あけた 革ジャンと いちごシャツ
      if(f&&ax<.085+v*.25){c=c2;vec2 g=fract(vec2(x*13.,y*13.+floor(x*13.)*.5))-.5;if(length(g)<.13)c=c3;}
      else if(f&&ax<.103+v*.25)c=vec3(.75,.78,.85)*(.6+.4*step(.4,fract(y*70.)));
      else if(f&&y>.33&&ax<.15+(y-.33)*.35)c=c1*2.6;
      if(y<.18){c=c4;}if(y>.165&&y<.19){c=vec3(.03);if(fract(atan(vB.x,vB.z)*7.)<.42)c=vec3(.8,.83,.9);}
    }else if(kind<3.5){ // ディスコ: スパンコール
      vec2 q=vec2(atan(vB.x,vB.z)*15.,y*48.);vec2 i=floor(q);float h=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5);vec2 g=fract(q)-.5;
      c=mix(c1,c2,smoothstep(.2,.45,y+h*.06));float d=dot(normalize(vViewPosition),vec3(9.,13.,4.));c*=.72+.4*h;c+=vec3(1.,.95,.8)*pow(.5+.5*sin(h*40.+d*5.),14.)*1.5;c*=1.-.45*smoothstep(.36,.5,length(g));
      if(f&&y>.33&&ax<(y-.33)*.95)c=c3;if(f&&y>.33&&abs(ax-(y-.33)*.95-.02)<.02)c=c4;if(abs(y-.185)<.014)c=gold;
    }else if(kind>4.5){ // パティシエ: 白い コックコートと いちごの エプロン
      if(f&&y>.4&&ax<(y-.4)*1.1)c=c4;if(f&&y>.4&&abs(ax-(y-.4)*1.1-.006)<.006)c=c3;if(y<.125)c=c4;
      if(f)for(int i=0;i<2;i++)if(length(vec2(ax-.165,y-.4+float(i)*.055))<.012)c=gold;
      float w=.118+.02*smoothstep(.3,.24,y);if(f&&y<.385&&(ax<w||y<.24&&ax<.24)){c=c2;if(y>.26&&(ax>w-.02||y>.367))c=vec3(1.,.97,.93);
        vec2 g=fract(vec2(x*15.+.5,y*15.))-.5;if(ax<w-.026&&y<.36&&length(g)<.14)c=vec3(1.,.93,.94);}
      if(f&&y>=.385&&abs(ax-.1-(y-.385)*.45)<.013)c=c2;if(abs(y-.243)<.013)c=c3;
    }else{ // パジャマ: 星もよう
      vec2 q=vec2(atan(vB.x,vB.z)*4.6,y*15.);q.x+=.5*mod(floor(q.y),2.);vec2 g=fract(q)-.5;float a=atan(g.x,g.y);if(length(g)<.2*(.72+.28*cos(a*5.)))c=c2;
      if(f&&ax<.012)c=c3;if(f)for(int i=0;i<3;i++)if(length(vec2(x,y-.37+float(i)*.075))<.013)c=c4;
      if(f&&y>.405&&ax<(y-.405)*1.5+.02)c=c3;if(y<.125)c=c3;
    }
  }else{ if(vAlong>.9)discard;
    if(kind<1.5){if(vAlong>.76)c=c3;if(abs(vAlong-.75)<.018)c=gold;}
    else if(kind<2.5){if(abs(vAlong-.5)<.035||abs(vAlong-.6)<.02)c=c2;if(vAlong>.84)c=vec3(.75,.78,.85);}
    else if(kind<3.5){vec2 q=vec2(vB.z*45.,vAlong*13.);float h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5),d=dot(normalize(vViewPosition),vec3(9.,13.,4.));c=mix(c2,c1,vAlong)*(.72+.4*h)+vec3(1.,.95,.8)*pow(.5+.5*sin(h*40.+d*5.),14.)*1.5;if(vAlong>.72)c=c3;}
    else if(kind>4.5){if(vAlong>.72)c=c4;if(abs(vAlong-.72)<.02)c=c3;}
    else{vec2 g=fract(vec2(vB.z*13.,vAlong*4.))-.5;float a=atan(g.x,g.y);if(length(g)<.2*(.72+.28*cos(a*5.)))c=c2;if(vAlong>.78)c=c3;}
  }`;
const armSpace=(x,y)=>{const u=(Math.abs(x)-.2)*.726-(y-.43)*.688;return u/.25;};
function cloth(mesh,look){
  const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,J=g.attributes.skinIndex,S=g.attributes.skinWeight,names=mesh.skeleton.bones.map(b=>b.name.replace(/^mixamorig:?/,'')),keep=new Int32Array(P.count).fill(-1);
  const part=i=>{let k=0;for(let q=1;q<4;q++)if(S.getComponent(i,q)>S.getComponent(i,k))k=q;return names[J.getComponent(i,k)];};
  const pos=[],nor=[],sk=[],sw=[],bind=[],arm=[],along=[],index=[],dress=look.kind==='dress';let n=0;
  const ok=new Uint8Array(P.count);for(let i=0;i<P.count;i++){const b=part(i);ok[i]=(b==='Spine'||b==='Hips'||!dress&&(b==='LeftArm'||b==='RightArm'))&&P.getY(i)<.56?(b.endsWith('Arm')?2:1):0;}
  const take=i=>{if(keep[i]>=0)return keep[i];const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),a=ok[i]===2,t=a?armSpace(x,y):0;
    const o=a?.016:.017;pos.push(x+nx*o,y+ny*o,z+nz*o);nor.push(nx,ny,nz);bind.push(x,y,z);arm.push(a?1:0);along.push(t);for(let q=0;q<4;q++){sk.push(J.getComponent(i,q));sw.push(S.getComponent(i,q));}return keep[i]=n++;};
  const I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);if(ok[a]&&ok[a]===ok[b]&&ok[b]===ok[c])index.push(take(a),take(b),take(c));}
  const q=new T.BufferGeometry(),F=(k,v,s)=>q.setAttribute(k,new T.Float32BufferAttribute(v,s));F('position',pos,3);F('normal',nor,3);F('aBind',bind,3);F('aArm',arm,1);F('aAlong',along,1);q.setAttribute('skinIndex',new T.Uint16BufferAttribute(sk,4));F('skinWeight',sw,4);q.setIndex(index);
  const m=new T.MeshStandardMaterial({roughness:.62,side:T.DoubleSide,envMapIntensity:.7}),U=Object.fromEntries(look.colors.map((c,i)=>['c'+(i+1),{value:new T.Color(c)}]));U.kind={value:look.stage??(look.theme.id==='royal'?3:0)};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aBind;attribute float aArm,aAlong;varying vec3 vB;varying float vArm,vAlong;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aBind;vArm=aArm;vAlong=aAlong;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 c1,c2,c3,c4,c5;uniform float kind;varying vec3 vB;varying float vArm,vAlong;').replace('#include <color_fragment>',`#include <color_fragment>\n{float x=vB.x,y=vB.y;vec3 c=c1;${CLOTH_GLSL[look.stage?'stage':look.kind]}diffuseColor.rgb=c;}`);};
  m.customProgramCacheKey=()=>'vt-cloth-'+(look.stage?'stage':look.kind);
  const o=new T.SkinnedMesh(q,m);o.name='vt cloth '+look.id;o.position.copy(mesh.position);o.quaternion.copy(mesh.quaternion);o.scale.copy(mesh.scale);o.frustumCulled=false;o.bind(mesh.skeleton,mesh.bindMatrix.clone());return o;
}
/* ---------- かたい かざり: 骨ごとに まとめて 1つの形に ---------- */
function kit(){const L={};const put=(k,g)=>{(L[k]??=[]).push(g);};
  const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{if(s!==1)g.scale(s,s,s);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g;};
  const K={at,P:(g,c,...p)=>put('paint',tint(at(g,...p),c)),G:(g,...p)=>put('gold',at(g,...p)),B:(g,...p)=>put('berry',at(g,...p)),
    ball:(c,r,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{const g=new T.SphereGeometry(r,sg(14),sg(10));g.scale(sx,sy,sz);K.P(g,c,x,y,z,0,0,rz);},
    bow:(c,x,y,z,s,rx=0,ry=0,rz=0,knot=c)=>{const p=[];for(const k of [-1,1]){const a=new T.SphereGeometry(.5,sg(14),sg(10));a.scale(.62,.44,.26);a.rotateZ(k*.34);a.translate(k*.3,.02,0);p.push(tint(a,c));const t=new T.ConeGeometry(.17,.56,8);t.scale(1,1,.35);t.rotateZ(k*.42);t.translate(k*.19,-.3,-.03);p.push(tint(t,c));}const n=new T.SphereGeometry(.14,12,8);n.translate(0,0,.07);p.push(tint(n,knot));put('paint',at(merge(p),x,y,z,rx,ry,rz,s));},
    rose:(c,d,x,y,z,r,rx=0,ry=0)=>{const p=[];const c0=new T.SphereGeometry(r*.4,8,6);c0.translate(0,0,r*.3);p.push(tint(c0,d));for(const [n,q,s,o,zz] of [[4,.4,.5,0,.16],[6,.76,.52,.4,0]])for(let i=0;i<n;i++){const t=i/n*TAU+o,g=new T.SphereGeometry(r*s,7,5);g.scale(.52,1,.6);g.rotateZ(t);g.translate(Math.cos(t)*r*q,Math.sin(t)*r*q,r*zz);p.push(tint(g,n===4?d:c));}put('paint',at(merge(p),x,y,z,rx,ry));},
    leaf:(x,y,z,a,l=.06,rx=0,c=0x5c9c58)=>{const g=new T.SphereGeometry(1,8,6);g.scale(l,l*.45,l*.2);g.translate(l*.8,0,0);g.rotateZ(a);K.P(g,c,x,y,z,rx);},
    macaron:(c,x,y,z,r,rx=0,rz=0)=>{const p=[];for(const k of [-1,1]){const g=new T.SphereGeometry(r,sg(16),sg(8),0,TAU,0,Math.PI/2);g.scale(1,.55,1);if(k<0)g.rotateX(Math.PI);g.translate(0,k*r*.16,0);p.push(tint(g,c));const f=new T.TorusGeometry(r*.93,r*.1,4,sg(18));f.rotateX(Math.PI/2);f.translate(0,k*r*.17,0);p.push(tint(f,c));}const m=new T.CylinderGeometry(r*.9,r*.9,r*.26,18);p.push(tint(m,0xfff4e6));put('paint',at(merge(p),x,y,z,rx,0,rz));},
    build(){const g=new T.Group(),M={paint:()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.5,side:T.DoubleSide,envMapIntensity:.8}),gold:()=>mat(0xffce62,.24,{metalness:.7,envMapIntensity:1.6,emissive:0x5a3206,emissiveIntensity:.35}),berry:()=>berryMat({seeds:false})};for(const k in L)g.add(new T.Mesh(merge(L[k]),M[k]()));return g;}};return K;}
// どの段も 同じ形の曲面にのせ、off だけ外へ重ねる（めりこまない）。cape は まっすぐな布
const WAIST=.375,LONG=.3; // ドレスは 高い位置から 長く ひろがる
const flare=(y,off=0)=>.288+.225*Math.pow(Math.max(0,(WAIST-y)/LONG),.74)+off;
function skirt(K,{y0=WAIST,y1,off=0,r0,r1,c,c2,hem,ruf=12,amp=.055,petal=0,from=0,to=TAU}){ // すそ広がり
  const U=ruf*(FINE<1?4:6),V=FINE<1?5:9,p=[],ix=[],col=[],A=new T.Color(c),B=new T.Color(c2??c),ring=[];
  for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const v=j/V,a=from+(to-from)*i/U,w=Math.cos(a*ruf),d=r0?v:v*(y0-y1)/LONG,r=(r0?r0+(r1-r0)*Math.pow(v,.72):flare(y0+(y1-y0)*v,off*(.3+.7*v)))*(1+amp*d*w),q=(w*.5+.5)*.16*v,k=A.clone().lerp(B,v*v*.75).multiplyScalar(1-q*.9+.06);const X=Math.sin(a)*r,Y=y0+(y1-y0)*v+.006*w*v+petal*v*v*v*(1-Math.abs(Math.cos(a*ruf/2))),Z=CZ+Math.cos(a)*r*.95;p.push(X,Y,Z);col.push(k.r,k.g,k.b);if(j===V)ring.push(new T.Vector3(X,Y,Z));}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;ix.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();K.raw(g);
  if(hem!==undefined){const shut=to-from>6;if(shut)ring.pop();const h=new T.TubeGeometry(new T.CatmullRomCurve3(ring,shut),U,.0125,FINE<1?4:5,shut);K.P(h,hem);}
}
const hemPoint=(a,r,y)=>[Math.sin(a)*r,y,CZ+Math.cos(a)*r*.95];
const cap=(K,c,r,h,x,y,z,rx=0,rz=0,brim=0,bc=c)=>{const g=new T.SphereGeometry(r,22,10,0,TAU,0,Math.PI/2);g.scale(1,h/r,1);K.P(g,c,x,y,z,rx,0,rz);if(brim){const b=new T.TorusGeometry(r*.98,brim,8,26);b.rotateX(Math.PI/2);K.P(b,bc,x,y,z,rx,0,rz);}};
const topHat=(K,c,band,x,y,z,s,rz)=>{const p=[new T.CylinderGeometry(.27,.27,.03,26),new T.CylinderGeometry(.185,.155,.25,26),new T.TorusGeometry(.265,.018,6,28),new T.CylinderGeometry(.166,.16,.06,26)];p[1].translate(0,.135,0);p[2].rotateX(Math.PI/2);p[3].translate(0,.045,0);K.L(K.at(merge(p.map((g,i)=>tint(g,i===3?band:c))),x,y,z,-.1,0,rz,s));};
const TOP=.958;
const HEADS={
  'cupid-dress'(K){halo(K,.02,TOP+.17,-.02);for(let i=0;i<9;i++){const a=(i-4)*.36,x=Math.sin(a)*.235,z=-.02+Math.cos(a)*.22,y=TOP-.045;if(i%2)K.ball(0xffffff,.03,x,y+.006,z);else K.P(heartGeo(i===4?.07:.05,.5,8),i===4?0xf0506e:0xffa6bb,x,y+.01,z,-.3,a);}},
  'berry-dress'(K){const p=[],R=.238,Hh=.215,cp=new T.SphereGeometry(R,24,12,0,TAU,0,Math.PI/2);cp.scale(1,Hh/R,1);p.push(tint(cp,0xe32a49));const br=new T.TorusGeometry(R*.985,.024,8,28);br.rotateX(Math.PI/2);p.push(tint(br,0xfff1e2));
    for(let i=0;i<30;i++){const a=i*2.4,v=(.3+.6*i/30)*1.57,g=new T.SphereGeometry(.0105,6,5);g.scale(.75,1.15,.75);g.translate(Math.sin(a)*R*Math.sin(v),Hh*Math.cos(v),Math.cos(a)*R*Math.sin(v));p.push(tint(g,0xffe3a0));}
    for(let i=0;i<6;i++){const g=new T.SphereGeometry(1,8,6);g.scale(.075,.013,.032);g.translate(.062,0,0);g.rotateZ(-.4);g.rotateY(i/6*TAU);g.translate(0,Hh+.008,0);p.push(tint(g,0x5fa845));}const st=new T.CylinderGeometry(.013,.018,.075,8);st.translate(0,Hh+.035,0);p.push(tint(st,0x5fa845));
    K.L(K.at(merge(p),.02,TOP-.05,-.015,-.1,0,-.1));K.bow(0xffffff,.19,TOP-.02,.13,.2,-.2,.5,-.45,0xf0506e);},
  'berry-suit'(K){topHat(K,0xc4213f,0xfff1e2,.05,TOP-.01,-.02,.9,-.16);K.B(berryGeo().clone(),.115,TOP+.075,.145,.2,.3,-.25,.13);},
  'choco-dress'(K){K.bow(0x6a3620,.03,TOP+.015,.03,.44,-.25,.1,-.12,0xf6b9c4);const h=heartGeo(.11,.5,8);K.P(h,0xf6b9c4,.03,TOP+.03,.115,-.25,0,-.1);for(let i=0;i<8;i++)K.ball([0xffe6cc,0xf0506e,0x9fdcc8,0xffd27a][i%4],.011,-.16+i*.052,TOP+.035+.03*Math.sin(i*2),.1-.008*i,1.6,.7,.7,i);},
  'choco-suit'(K){topHat(K,0x4a2416,0xf2b7c2,.05,TOP-.01,-.02,.98,-.16);for(let i=0;i<9;i++){const a=i/9*TAU;const l=.035+.03*((i*7)%3)/2;const g=new T.CapsuleGeometry(.024,l,3,8);K.P(g,0xfff0dc,.05+.2*.98*0+Math.sin(a)*.176+.04,TOP+.235-l*.5,-.045+Math.cos(a)*.176,0,0,-.16);}const t=new T.CylinderGeometry(.186,.19,.03,24);K.P(t,0xfff0dc,.092,TOP+.255,-.045,-.1,0,-.16);K.B(berryGeo().clone(),.1,TOP+.32,-.045,0,0,-.16,.1);},
  'rose-dress'(K){for(let i=0;i<9;i++){const a=(i-4)*.36,q=[Math.sin(a)*.245,TOP-.045+Math.cos(a)*.012,-.03+Math.cos(a)*.225];K.rose(i%2?0xf7a8bc:0xc3264f,i%2?0xe8587c:0x8d1236,q[0],q[1],q[2],i===4?.082:.066,-.7,a);K.leaf(q[0]*1.05,q[1]-.045,q[2]*1.05+.01,i%2?.35:2.8,.042);}},
  'rose-suit'(K){cap(K,0x30263a,.165,.13,.1,TOP-.005,-.01,-.1,-.3);const b=new T.CylinderGeometry(.255,.255,.02,26);K.P(b,0x30263a,.1,TOP-.005,-.01,-.1,0,-.3);const r=new T.CylinderGeometry(.168,.17,.045,24);K.P(r,0xb8204a,.105,TOP+.02,-.01,-.1,0,-.3);K.rose(0xd63a62,0x9a1840,.055,TOP+.055,.17,.06,-.2);K.leaf(.0,TOP+.03,.17,3,.05);},
  'macaron-dress'(K){for(const k of [-1,1]){K.macaron(k<0?0xc3a5ee:0xffb9cc,k*.225,TOP-.03,-.01,.118,0,-k*.72);K.bow(k<0?0xffd0de:0xbfeadb,k*.17,TOP-.085,.12,.16,-.2,k*.5,-k*.5);}},
  'macaron-suit'(K){const g=new T.SphereGeometry(.24,24,12);g.scale(1,.42,1);K.P(g,0xc3a5ee,.05,TOP+.01,-.02,-.12,0,-.2);const t=new T.TorusGeometry(.19,.024,8,26);t.rotateX(Math.PI/2);K.P(t,0x9a78d2,.035,TOP-.045,-.01,-.12,0,-.2);K.macaron(0xffb9cc,.09,TOP+.125,-.03,.066,-.2,-.25);},
  'royal-dress'(K){const r=.19,b=new T.TorusGeometry(r,.016,8,40);b.rotateX(Math.PI/2);K.G(b,0,TOP-.03,.01,-.16);for(let i=0;i<9;i++){const a=(i-4)*.32,m=i===4,h=heartGeo(m?.1:i%2?.05:.066,.5,7);K[m||i%2?'P':'G'](...(m?[h,0xe32642]:i%2?[h,0xffb3c4]:[h]),Math.sin(a)*r,TOP+(m?.05:i%2?.005:.022)-Math.cos(a)*r*-.16,.01+Math.cos(a)*r,-.16,a);}for(let i=0;i<13;i++){const a=(i-6)*.24;K.ball(0xffffff,.0115,Math.sin(a)*(r+.012),TOP-.03+Math.cos(a)*r*.16,.012+Math.cos(a)*(r+.012));}},
  'chef-suit'(K){const T0=TOP-.02,tilt=-.12;K.P(new T.CylinderGeometry(.212,.2,.13,30),0xfffdf8,.03,T0+.03,-.015,-.08,0,tilt);K.P(new T.CylinderGeometry(.215,.206,.045,30),0xf0506e,.024,T0-.012,-.012,-.08,0,tilt); // ふっくら コックぼうし
    for(let i=0;i<9;i++){const a=i/9*TAU;K.ball(i%2?0xfffdf8:0xfff3ec,.112,.052+Math.sin(a)*.165,T0+.155-Math.sin(a)*.02,-.03+Math.cos(a)*.165,1,.95,1);}K.ball(0xfffdf8,.19,.06,T0+.2,-.035,1,.72,1);
    K.B(berryGeo().clone(),.06,T0+.015,.212,Math.PI+.25,0,-.15,.1);K.P(heartGeo(.045,.5,7),0xffc2cf,-.045,T0-.0,.2,-.08,-.3,tilt);K.P(heartGeo(.045,.5,7),0xffc2cf,.15,T0-.01,.165,-.08,.65,tilt);},
  'royal-suit'(K){const g=new T.SphereGeometry(.155,20,10,0,TAU,0,Math.PI/2);g.scale(1,.9,1);K.P(g,0xc42a4c,.03,TOP,-.01,-.1,0,-.12);for(let i=0;i<8;i++){const a=i/8*TAU,s=new T.ConeGeometry(.036,.15,4);K.G(s,.03+Math.sin(a)*.172+.012,TOP+.085-Math.sin(a)*.02,-.015+Math.cos(a)*.172,0,a,0);K.ball(i%2?0xffffff:0xe32642,.019,.042+Math.sin(a)*.172,TOP+.165-Math.sin(a)*.02,-.02+Math.cos(a)*.172);}const b=new T.CylinderGeometry(.18,.172,.055,28,1,true);K.G(b,.03,TOP+.01,-.01,-.1,0,-.12);const f=new T.TorusGeometry(.176,.024,8,28);f.rotateX(Math.PI/2);K.P(f,0xfffaf0,.027,TOP-.02,-.01,-.1,0,-.12);}
};
// 天使の はね（k=左右、s=大きさ）。みじかい羽を 3だんに かさねる
function wing(K,k,s,x,y,z){
  for(const [n,len,wid,from,to,off,c] of [[6,.4,.075,-.62,.92,0,0xffffff],[5,.27,.068,-.42,.95,.022,0xffeef2],[4,.16,.06,-.2,.95,.042,0xffffff]])for(let i=0;i<n;i++){const u=i/(n-1),a=from+(to-from)*u,l=len*(.72+.28*Math.sin(u*2.4))*s,g=new T.SphereGeometry(1,10,8);g.scale(l*.5,wid*s*.62,.024*s);g.translate(l*.5,0,0);g.rotateZ(a);if(k<0)g.scale(-1,1,1);
    const q=g.index.array;if(k<0)for(let j=0;j<q.length;j+=3)[q[j],q[j+1]]=[q[j+1],q[j]];g.computeVertexNormals();g.rotateY(k*.24);K.P(g,c,x+k*.03*s,y,z-off*s*-1);}
  K.ball(0xffffff,.055*s,x+k*.035*s,y+.02*s,z+.01,1,1.2,.8);}
function halo(K,x,y,z,s=1){const r=new T.TorusGeometry(.155*s,.021*s,12,40);r.rotateX(Math.PI/2);K.G(r,x,y,z,.24,0,-.1);}
export function treasure(){const K=newKit();wing(K,1,1.9,.05,-.1,0);wing(K,-1,1.9,-.05,-.1,0);halo(K,0,.5,.05,1.5);K.P(heartGeo(.24,.55,14),0xf0506e,0,-.05,.12);return K.build();}
function decorate(look,H,S){
  const [c1,c2,c3,c4,c5]=look.colors,t=look.theme.id;
  if(t==='cupid'){ // 雲みたいな ふわふわスカート・天使の はね・ハートの矢
    skirt(H,{y1:.098,off:0,c:c5,c2:0xffd3de,hem:0xffffff,petal:.03});skirt(H,{y1:.17,off:.014,c:c1,c2:0xfff1f3,hem:c4,petal:.04});skirt(H,{y1:.25,off:.028,c:c3,c2:0xfff4f6,hem:0xffffff,petal:.03});
    for(let i=0;i<8;i++){const a=(i+.5)/8*TAU,q=hemPoint(a,flare(.2,.034),.2);H[i%2?'G':'P'](...(i%2?[heartGeo(.042,.5,6)]:[heartGeo(.052,.5,6),0xf0708c]),...q,-.4,a);}
    for(let i=0;i<22;i++){const a=i/22*TAU;H.ball(0xffffff,.03,Math.sin(a)*.302,WAIST,CZ+Math.cos(a)*.287);}
    wing(S,1,1.55,.06,.41,-.29);wing(S,-1,1.55,-.06,.41,-.29);
    S.P(heartGeo(.062,.55,10),0xf0506e,0,.418,.318,-.12);const st=new T.CylinderGeometry(.0085,.0085,.25,8);S.G(st,0,.418,.312,0,0,-1.05);S.P(heartGeo(.026,.5,6),0xf0506e,.122,.488,.306,0,0,-1.05);for(const k of [-1,1])S.P(new T.SphereGeometry(1,8,6).scale(.03,.011,.008),0xffffff,-.105+k*.004,.356+k*.012,.318,0,0,.5+k*.35);return;}
  if(t==='chef'){ // エプロンの すそは まえだけ・うしろに 大きなリボン
    skirt(H,{y0:.25,y1:.098,r0:.305,r1:.41,c:c2,c2:0xf27796,hem:0xfffaf2,ruf:11,amp:.05,from:-1.25,to:1.25});for(let i=0;i<5;i++){const a=(i-2)*.46;H.P(heartGeo(.05,.45,FINE<1?2:6),0xfffaf2,Math.sin(a)*.392,.15,CZ+Math.cos(a)*.392*.95,-.45,a);}
    H.bow(c2,0,.24,-.3,.36,.12,Math.PI,0,c3);S.bow(c3,0,.44,.297,.2,-.2,0,0,0xffd27a);S.B(berryGeo().clone(),0,.32,.345,-.1,0,0,.075);
    const sp=new T.CylinderGeometry(.0095,.0095,.15,8);S.P(sp,0xc98a4e,.105,.375,.318,-.1,0,-.2);const b=new T.SphereGeometry(.03,12,8);b.scale(1,1.3,.45);S.P(b,0xc98a4e,.122,.455,.312,-.1,0,-.2);return;}
  if(look.kind==='dress'){
    skirt(H,{y1:.068,off:-.02,c:0xffffff,c2:0xffeef0,hem:0xffffff});
    const on=(a,y,o=.012)=>hemPoint(a,flare(y,o)*(1+.055*(WAIST-y)/LONG*Math.cos(a*12)),y),ring=(n,f,from=0,to=TAU)=>{for(let i=0;i<n;i++)f(from+(to-from)*(i+.5)/n,i);};
    if(t==='berry'){skirt(H,{y1:.098,off:0,c:c1,c2:0xe23a5c,hem:c2});skirt(H,{y1:.215,off:.014,c:c3,c2:c5,hem:c2,petal:.035});ring(12,a=>{if(FINE<1)H.P(new T.SphereGeometry(.034,7,6),0xe32642,...on(a,.152,.02));else H.B(berryGeo().clone(),...on(a,.152,.036),0,a,0,.085);});}
    if(t==='choco'){skirt(H,{y1:.098,off:0,c:c1,c2:c4,hem:c2});skirt(H,{y1:.262,off:.012,c:c3});ring(24,(a,i)=>{const l=.024+.05*((i*5)%4)/3,g=new T.CapsuleGeometry(.021,l,3,8);H.P(g,c3,...on(a,.258-l*.5,.012),-.42,a);});ring(12,a=>{const h=heartGeo(.056,.5,FINE<1?2:6);H.P(h,c2,...on(a,.142,.012),-.4,a);});}
    if(t==='rose'){[[.098,0,c4],[.172,.013,c1],[.25,.026,c5]].forEach(([y1,off,c])=>skirt(H,{y1,off,c,hem:c2,petal:.04}));ring(8,(a,i)=>{H.rose(i%2?0xffc6d3:0xd63a62,i%2?0xf08aa3:0x9a1840,...on(a,.212,.035),.052,-.35,a);H.leaf(...on(a+.16,.2,.028),i%2?.5:2.6,.036);});}
    if(t==='macaron'){[[.098,0,c1],[.158,.01,0xffd0de],[.216,.02,c3],[.274,.03,0xfff0b8]].forEach(([y1,off,c])=>skirt(H,{y1,off,c,hem:0xffffff}));ring(10,(a,i)=>H.macaron([0xffb9cc,0xbfeadb,0xc3a5ee,0xffe39a][i%4],...on(a,.124,.022),.04));}
    if(t==='royal'){skirt(H,{y1:.095,off:0,c:c5,c2:0xffd6e0,hem:c2});skirt(H,{y1:.14,off:.016,c:c4,c2:0xf27f9c,hem:c2,from:.42,to:TAU-.42,petal:.03});ring(12,a=>H.bow(0xffffff,...on(a,.196,.03),.085,-.35,a,0,0xf5bd55),.5,TAU-.5);for(let i=0;i<5;i++)H.G(heartGeo(.05,.5,FINE<1?2:6),...on((i-2)*.17,.145,.014),-.4,(i-2)*.17);}
    // 切りかえの ギャザーと うしろの大きなリボン
    const N=FINE<1?18:34,fr=Array.from({length:N*2},(_,i)=>{const a=i/(N*2)*TAU,r=.3+(i%2?.006:-.003);return new T.Vector3(Math.sin(a)*r,WAIST+(i%2?.006:-.006),CZ+Math.cos(a)*r*.95);});
    H.P(new T.TubeGeometry(new T.CatmullRomCurve3(fr,true),N*(FINE<1?2:4),.0125,FINE<1?4:5,true),t==='choco'?c2:c4);H.bow(t==='royal'?0xf5bd55:t==='macaron'?c4:c2,0,WAIST-.012,-.302,.36,.15,Math.PI,0,c4);
    // 胸の リボンと、まんなかの かざり
    const bc=t==='royal'?0xf5bd55:t==='choco'?c3:c2;S.bow(bc,0,.418,.302,.18,-.06);const M=[0,.42,.33];
    if(t==='berry')S.B(berryGeo().clone(),...M,0,.3,0,.06);if(t==='choco')S.P(heartGeo(.044,.55,8),c1,...M);if(t==='rose')S.rose(0xd63a62,0x9a1840,...M,.034);if(t==='macaron')S.macaron(0xc3a5ee,...M,.03,.3);if(t==='royal')S.P(heartGeo(.046,.55,8),0xe32642,...M);
  }else{
    const b=t==='royal'?null:{berry:0xfff1e2,choco:0xf2b7c2,rose:0xb8204a,macaron:0xffb9cc}[t];if(b)S.bow(b,0,.432,.297,.2,-.22,0,0,c2);
    if(t==='royal'){S.G(heartGeo(.07,.5,8),0,.43,.3,-.2);for(let i=0;i<4;i++)S.ball(0xffffff,.03-.002*i,0,.4-i*.022,.302+i*.001,1.3+.2*(i%2),.8,.5);
      skirt(S,{y0:.478,y1:.09,r0:.25,r1:.445,c:0xc42a4c,c2:0x9c1838,hem:0xfffaf0,ruf:9,amp:.05,from:Math.PI*.56,to:Math.PI*1.44});}
    else for(const k of [-1,1]){const g=new T.SphereGeometry(1,12,10);g.scale(.082,.15,.016);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1+p.getY(i)*2.2));H.P(g,c1,k*.082,.165,-.272,.2,k*.3,k*-.1);} // えんびの すそ
    if(t==='rose')S.rose(0xe8587c,0xb8204a,-.135,.4,.245,.036,-.1,-.5);
    if(t==='berry')S.B(berryGeo().clone(),-.135,.395,.255,0,-.5,.2,.07);
  }
}
const mount=(mesh,name,obj)=>{const i=mesh.skeleton.bones.findIndex(b=>b.name.replace(/^mixamorig:?/,'')===name),g=new T.Group();g.matrix.copy(mesh.skeleton.boneInverses[i]);g.matrixAutoUpdate=false;g.add(obj);mesh.skeleton.bones[i].add(g);return g;};
function newKit(){const K=kit(),raw=[];K.L=K.raw=g=>raw.push(g);const b=K.build;K.build=()=>{const g=b();if(raw.length)g.add(new T.Mesh(merge(raw),new T.MeshStandardMaterial({vertexColors:true,roughness:.62,side:T.DoubleSide,envMapIntensity:.7})));return g;};return K;}
export function buildClothes(mesh,id,fine=1){FINE=fine; // → つけた物の一覧（はずす時は removeFromParent）
  const look=lookOf(id),H=newKit(),S=newKit();decorate(look,H,S);const c=cloth(mesh,look);mesh.parent.add(c);const out=[c,mount(mesh,'Hips',H.build()),mount(mesh,'Spine',S.build())];
  if(id==='royal-suit')for(const k of [-1,1]){const E=newKit(),g=new T.SphereGeometry(.062,14,8);g.scale(1.1,.42,1.1);E.G(g,k*.225,.473,.03,0,0,-k*.45);for(let i=0;i<7;i++){const a=-1.1+i*.37;E.G(new T.CapsuleGeometry(.008,.03,2,6),k*(.235+Math.cos(a)*.052),.442-Math.cos(a)*.012,.03+Math.sin(a)*.064);}out.push(mount(mesh,k>0?'LeftArm':'RightArm',E.build()));}
  return out;
}
export function buildHead(mesh,id,fine=1){FINE=fine;const K=newKit();HEADS[id](K);return [mount(mesh,'Head',K.build())];}

// ほかの いしょう帳（stage-wear.js）から 同じ布と 道具で 作る。look={id,kind,colors,stage?}、body(H,S)=腰と胸、head(K)=頭
export function buildCustom(mesh,{look,body,head},fine=1){FINE=fine;const out=[];if(look){const H=newKit(),S=newKit(),c=cloth(mesh,{theme:{id:''},...look});mesh.parent.add(c);body?.(H,S);out.push(c,mount(mesh,'Hips',H.build()),mount(mesh,'Spine',S.build()));}
  if(head){const K=newKit();head(K);out.push(mount(mesh,'Head',K.build()));}return out;}
export {skirt,flare,hemPoint,WAIST,LONG,CZ,TOP,TAU};

/* ---------- もっている服・着ている服 ---------- */
export const owned=()=>save.get().outfits??[];
export const wearing=()=>{const {wear:w={},tiara}=save.get(),o=owned();return {clothes:o.includes(w.clothes)?w.clothes:null,head:w.head===undefined?(tiara?'tiara':null):w.head==='tiara'?(tiara?'tiara':null):o.includes(w.head)?w.head:null};};
export const setWear=p=>{save.set({wear:{...(save.get().wear??{}),...p}});
  if(p.clothes!==undefined)try{const k='usapon-valentine-village-';if(p.clothes){localStorage.setItem(k+'cape','vt-'+p.clothes);localStorage.removeItem(k+'bare');}else localStorage.setItem(k+'bare','1');}catch{}}; // 村でも おなじ服で
export function gain(theme){const o=new Set(owned()),add=['dress','suit'].map(k=>theme+'-'+k),first=add.some(a=>!o.has(a));add.forEach(a=>o.add(a));save.set({outfits:[...o]});return first;}
export function putOn(P,{clothes=null,head=null},fine=1){for(const o of [...(P.outfit??[]),...(P.wears??[])])o.removeFromParent();P.wears=[];P.outfit=[...(clothes?buildClothes(P.mesh,clothes,fine):[]),...(head&&HEADS[head]?buildHead(P.mesh,head,fine):[])];if(head==='tiara'){P.rest();dress(P,'tiara');}return P;}
// 自分のピヨに いま選んでいる物を きせる。何も着ていない時は base（ちょうネクタイ など）
export function dressMe(P,base=null){const w=wearing();putOn(P,w);if(!w.clothes&&base&&!w.head){P.rest();dress(P,base);}return P;}
