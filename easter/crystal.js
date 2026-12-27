// クリスタル: 光を まげる 宝石・光のすじ・おひめさまの ねむる たまご。
import {T,damp,clamp,smooth,rnd} from './kit.js';
import {EH,ER,PEAR} from './egg.js';
export const TINTS=[0xff8fc4,0xffd45e,0x8fd0ff];
const glassy=(o={})=>new T.MeshPhysicalMaterial({color:0xffffff,roughness:.04,metalness:0,flatShading:true,iridescence:1,iridescenceIOR:1.7,iridescenceThicknessRange:[160,620],envMapIntensity:1.25,clearcoat:1,transparent:true,opacity:.62,side:T.DoubleSide,...o});
export function gem(size=.6,color=0xffffff){
  const g=new T.Group(),geo=new T.CylinderGeometry(.52,.95,.42,8,1),P=[];const add=q=>{const n=q.index?q.toNonIndexed():q;P.push(...n.attributes.position.array);};
  geo.translate(0,.21,0);add(geo);const c=new T.ConeGeometry(.95,1.25,8,1);c.rotateX(Math.PI);c.translate(0,-.625,0);add(c);const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.computeVertexNormals();
  const m=new T.Mesh(b,glassy({color:new T.Color(color).lerp(new T.Color(0xffffff),.35),emissive:color,emissiveIntensity:.22})),i=new T.Mesh(new T.OctahedronGeometry(.42,0),new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),.6),transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false}));m.renderOrder=3;i.renderOrder=4;i.position.y=-.2;g.add(m,i);m.scale.setScalar(size);i.scale.setScalar(size);
  g.userData.t=t=>{i.rotation.y=-t*1.3;i.material.opacity=.5+.2*Math.sin(t*2.6);};return g;
}
// 2点を つなぐ 光。まんなかが 明るく、ふちが とける
export function beam(r=.2,color=0xffffff,flare=1){
  const u={t:{value:0},k:{value:0},c:{value:new T.Color(color)},f:{value:flare},L:{value:1}},g=new T.CylinderGeometry(1,1,1,20,24,true);g.translate(0,.5,0);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:u,vertexShader:'uniform float f;varying float y,e;varying vec3 w;void main(){y=position.y;vec3 p=position;p.xz*=mix(1.,f,y);vec4 q=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*vec3(position.x,0.,position.z));e=abs(dot(n,normalize(-q.xyz)));w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader:`uniform float t,k,L;uniform vec3 c;varying float y,e;varying vec3 w;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){float s=.82+.18*sin(y*L*2.4-t*7.)+.1*sin(y*L*6.3-t*11.);float a=pow(e,1.7);vec3 col=mix(c,vec3(1.),pow(e,6.)*.65);col+=.22*(.5+.5*cos(6.283*(e*1.2+vec3(0.,.33,.67))))*(1.-e);vec3 q=w*5.+vec3(0.,-t*.5,0.);float d=step(.965,h(floor(q)))*smoothstep(.5,.1,length(fract(q)-.5));gl_FragColor=vec4(col*(a*.24*s+d*a*.8)*k*smoothstep(0.,.03,y),1.);}`}));
  m.frustumCulled=false;m.renderOrder=5;const Y=new T.Vector3(0,1,0),v=new T.Vector3(),B={m,k:0,set(a,b,on,t,dt){B.k=damp(B.k,on,5,dt);m.visible=B.k>.01;if(!m.visible)return;v.subVectors(b,a);const l=v.length();m.position.copy(a);m.quaternion.setFromUnitVectors(Y,v.multiplyScalar(1/l));m.scale.set(r,l,r);u.t.value=t;u.k.value=B.k;u.L.value=l;}};return B;
}
/* ---------- おひめさまの たまご ---------- */
export function crystalEgg(S=2.35){
  const g=new T.Group(),src=new T.IcosahedronGeometry(1,4),p=src.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const y=v.y;p.setXYZ(i,v.x*ER*(1-PEAR*y),y*EH,v.z*ER*(1-PEAR*y));}src.computeVertexNormals();
  const u={cr:{value:0},t:{value:0},on:{value:0}};
  const half=up=>{const m=glassy({color:0xffe2f2,emissive:0xffffff,emissiveIntensity:1,opacity:.74});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>','#include <begin_vertex>\nvE=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vE;uniform float cr,t,on;vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5);}
        float vor(vec3 x){vec3 n=floor(x),f=fract(x);float a=9.,b=9.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 q=vec3(float(i),float(j),float(k));float d=length(q+h3(n+q)-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}`)
        .replace('#include <color_fragment>',`#include <color_fragment>\nfloat zg=.045*(abs(fract(atan(vE.x,vE.z)*1.7507)-.5)*4.-1.)+.07;if(${up?'vE.y<zg':'vE.y>zg'})discard;`)
        .replace('#include <emissivemap_fragment>',`{float y=vE.y*1.6;vec3 ra=.5+.5*cos(6.2832*(y*.45+t*.06+vec3(0.,.33,.67)));float ln=vor(vE*5.);float reach=smoothstep(cr*1.5,cr*1.5-.35,length(vE-vec3(.05,.1,.46)));float c=smoothstep(.055,.012,ln)*reach*step(.01,cr);float fr=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance=ra*vec3(1.,.92,1.)*(.10+.24*fr+cr*.28)*mix(.35,1.,on)+vec3(1.,.95,.75)*c*2.6;diffuseColor.a=min(1.,diffuseColor.a+.2*fr+c);}`);};m.customProgramCacheKey=()=>'cegg'+up;const o=new T.Mesh(src,m);o.scale.setScalar(S);o.renderOrder=3;return o;};
  const top=half(true),low=half(false);g.add(low,top);
  const inner=new T.Mesh(new T.SphereGeometry(.42,24,16),new T.MeshBasicMaterial({color:0xffd9ec,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));inner.scale.set(S,S*1.25,S);inner.renderOrder=2;g.add(inner);
  // 金の とりのす
  {const m=new T.MeshStandardMaterial({color:0xffe6ae,roughness:.42,metalness:.05,envMapIntensity:1,emissive:0xffc978,emissiveIntensity:.22}),b=new T.InstancedMesh(new T.TorusGeometry(1.25,.055,5,40,4.6),m,30),o=new T.Object3D();for(let i=0;i<30;i++){o.position.set(rnd(-.1,.1),-1.55+rnd(-.28,.32),rnd(-.1,.1));o.rotation.set(Math.PI/2+rnd(-.22,.22),rnd(-.22,.22),rnd(7));o.scale.setScalar(rnd(.78,1.12));o.updateMatrix();b.setMatrixAt(i,o.matrix);}g.add(b);const d=new T.Mesh(new T.LatheGeometry([[0,-2.5],[.22,-2.44],[.4,-2.25],[1.0,-1.95],[1.35,-1.7],[1.2,-1.65]].map(q=>new T.Vector2(...q)),36),m);g.add(d);
    const arm=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,-2.4,0],[0,-2.9,-1],[0,-2.9,-2.8],[0,-2.5,-4.9]].map(q=>new T.Vector3(...q))),20,.17,8),m);g.add(arm);}
  let w=0;const E={g,opened:false,open(quick){E.opened=true;w=quick?9:0;},reset(){E.opened=false;w=0;top.visible=true;top.position.set(0,0,0);top.rotation.set(0,0,0);top.material.opacity=.74;u.cr.value=0;},
    update(t,dt,c){u.t.value=t;u.cr.value=damp(u.cr.value,E.opened?.12:c,5,dt);u.on.value=damp(u.on.value,c>.1||E.opened?1:0,2,dt);inner.material.opacity=damp(inner.material.opacity,E.opened?0:c*.62,5,dt);if(E.opened){w+=dt;const k=Math.min(1,w/1.7);top.position.set(1.4*k,5.2*k-3.2*k*k,-1.6*k);top.rotation.set(-2.1*k,0,-1.9*k);top.material.opacity=.74*(1-smooth(.45,1,k));top.visible=k<1;}}};return E;
}
