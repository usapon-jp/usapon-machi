// イースターの土台。画面・ピヨ・紙ふぶき などは バレンタインの kit.js を そのまま使い、ここでは 春の光・記録・色だけを たす。
import * as K from '../valentine/kit.js';
export * from '../valentine/kit.js';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
const {T}=K;
export const SPRING={pink:0xf79bb6,rose:0xee6d95,yellow:0xffd45e,leaf:0x9ccf7a,grass:0x86c46a,lilac:0xb9a2e6,sky:0x8fd3f2,cream:0xfff6e6,peach:0xffb996,mint:0x9be0c8,straw:0xdca765,ribbon:0xf6a3b7};
/* ---------- 画面: 春の光。色が くすまない トーン ---------- */
export function springStage(o={}){
  const s=K.createStage({fov:46,far:600,exposure:1.04,...o});s.camera.near=.3;s.camera.updateProjectionMatrix();s.renderer.toneMapping=T.NeutralToneMapping;
  s.scene.environment=springBox(s.renderer);s.scene.environmentIntensity=o.env??.55;return s;
}
// うつりこみ: 青空・白い雲・若草の じめん・大きな太陽の窓
export function springBox(renderer){
  const s=new T.Scene();
  s.add(new T.Mesh(new T.SphereGeometry(10,32,20),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.62,.80,.50),vec3(1.12,1.02,.92),smoothstep(-.12,.04,y));c=mix(c,vec3(.62,.86,1.14),smoothstep(.04,.75,y));float k=smoothstep(.35,.75,sin(n.x*5.+n.z*3.)*sin(n.z*6.-n.x*2.)*.5+.5)*smoothstep(.1,.3,y)*smoothstep(.9,.5,y);gl_FragColor=vec4(mix(c,vec3(1.5),k*.6),1.);}'})));
  const lamp=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  lamp(-4,7,4,3.2,2.6,0xfff6e0,11);lamp(6,3.5,3,1.4,4.4,0xffe6f0,5);lamp(-6.5,2,-3,1.2,3.6,0xe6f6ff,4);
  const p=new T.PMREMGenerator(renderer),map=p.fromScene(s,.015).texture;p.dispose();return map;
}
/* ---------- 空: やわらかい雲と 太陽の にじみ ---------- */
export const SUN=new T.Vector3(-.42,.5,-.76).normalize();
export function springSky({sun=SUN,top=0x57b4ee,mid=0xa9def6,low=0xfff1da,r=520}={}){
  const u={t:{value:0},S:{value:sun},a:{value:new T.Color(top)},b:{value:new T.Color(mid)},c:{value:new T.Color(low)}};
  const m=new T.Mesh(new T.SphereGeometry(r,48,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:u,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float t;uniform vec3 S,a,b,c;varying vec3 d;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,k=.5;for(int i=0;i<4;i++){v+=k*n(p);p=p*2.03+17.;k*=.5;}return v;}
      void main(){vec3 q=normalize(d);float y=q.y;vec3 k=mix(c,b,smoothstep(-.06,.2,y));k=mix(k,a,smoothstep(.16,.8,y));
        float s=max(0.,dot(q,S));k+=vec3(1.,.86,.62)*(pow(s,6.)*.12+pow(s,60.)*.26+smoothstep(.9988,.9994,s)*2.);
        if(y>.0){vec2 p=q.xz/(y+.22)*1.35+vec2(t*.006,0.);float e=fbm(p*1.6);float w=smoothstep(.5,.74,e);float l=smoothstep(.5,.8,fbm(p*1.6+S.xz*.16));vec3 cl=mix(vec3(1.02,1.,.98),vec3(.84,.88,.98),l*.8);cl+=vec3(.10,.03,-.06)*pow(s,5.)*(1.-l);k=mix(k,cl,w*.9*smoothstep(.02,.2,y));}
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`}));m.frustumCulled=false;m.renderOrder=-10;m.userData.t=u.t;return m;
}
/* ---------- 3D素材（イースター） ---------- */
const loader=new GLTFLoader(),cache=new Map();
export async function thing(name,height){ // 床に立つ・高さをそろえる
  const url=new URL(`./assets/${name}.glb`,import.meta.url).href;if(!cache.has(url))cache.set(url,loader.loadAsync(url).then(g=>g.scene));
  const o=(await cache.get(url)).clone(true),b=new T.Box3().setFromObject(o),s=height/(b.max.y-b.min.y),c=b.getCenter(new T.Vector3()),g=new T.Group();
  o.scale.multiplyScalar(s);o.position.set((o.position.x-c.x)*s,(o.position.y-b.min.y)*s,(o.position.z-c.z)*s);g.add(o);g.userData.size=b.getSize(new T.Vector3()).multiplyScalar(s);return g;
}
/* ---------- 春の花びらの 紙ふぶき（色を えらべる） ---------- */
const E=new T.Euler(),Q=new T.Quaternion(),M=new T.Matrix4(),S=new T.Vector3(),C=new T.Color();
export function petalGeo(){const s=new T.Shape();s.moveTo(0,-.5);s.bezierCurveTo(.62,-.25,.5,.42,.13,.5);s.lineTo(0,.36);s.lineTo(-.13,.5);s.bezierCurveTo(-.5,.42,-.62,-.25,0,-.5);const g=new T.ShapeGeometry(s,5),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,(p.getX(i)**2+p.getY(i)**2)*.5);g.computeVertexNormals();return g;}
export function createPetals(scene,max=300){
  const mesh=new T.InstancedMesh(petalGeo(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.6,envMapIntensity:.9}),max);mesh.count=0;mesh.frustumCulled=false;mesh.setColorAt(0,C.set(0xffffff));scene.add(mesh);const list=[];
  const cols=[0xffc2d4,0xffffff,0xffe08a,0xd9c8ff,0xffa9c0,0xbfeccf];
  return {mesh,list,add(p,v,{s=.16,life=4,c=null,g=2.6}={}){if(list.length>=max)list.shift();list.push({p:p.clone(),v:v.clone(),s:s*K.rnd(.7,1.4),r:K.rnd(7),w:K.rnd(2,6),t:0,life:life*K.rnd(.7,1.2),c:c??K.pick(cols),a:K.rnd(7),g});},
    pop(p,n=60,{speed=8,up=8,size=.17,colors=cols,life=4}={}){for(let i=0;i<n;i++){const a=K.rnd(7),k=K.rnd(speed);S.set(Math.cos(a)*k,K.rnd(.2,1)*up,Math.sin(a)*k);this.add(p,S.clone(),{s:size,c:K.pick(colors),life});}},
    update(dt,wind=0){let k=0;for(let i=list.length-1;i>=0;i--){const c=list[i];c.t+=dt;if(c.t>c.life){list.splice(i,1);continue;}c.v.y-=c.g*dt*2;c.v.multiplyScalar(1-1.8*dt);c.v.y=Math.max(-.9,c.v.y);c.p.addScaledVector(c.v,dt);c.p.x+=(Math.sin(c.t*2.4+c.a)*.9+wind)*dt;c.p.z+=Math.cos(c.t*1.9+c.a)*.5*dt;}
      for(const c of list){Q.setFromEuler(E.set(c.t*c.w,c.r+c.t,c.t*c.w*.5));M.compose(c.p,Q,S.setScalar(c.s*Math.min(1,(c.life-c.t)*2)));mesh.setMatrixAt(k,M);mesh.setColorAt(k++,C.set(c.c));}
      mesh.count=k;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}};
}
/* ---------- 記録（バレンタインとは べつの名前） ---------- */
const KEY='usapon-easter-v1';
export const save={get(){try{return JSON.parse(localStorage.getItem(KEY))??{};}catch{return {};}},
  set(patch){const s={...save.get(),...patch};try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}return s;}};
// できた たまご（絵ごと）は IndexedDB へ
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('usapon-easter-eggs',1);r.onupgradeneeded=()=>r.result.createObjectStore('eggs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const run=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('eggs',mode),r=f(t.objectStore('eggs'));t.oncomplete=()=>{d.close();ok(r.result);};t.onerror=t.onabort=()=>{d.close();no(t.error);};});};
export const eggs={all:async()=>{try{return (await run('readonly',s=>s.getAll())).sort((a,b)=>a.id-b.id);}catch{return [];}},put:e=>run('readwrite',s=>s.put(e)),remove:id=>run('readwrite',s=>s.delete(id))};
