// バレンタインの土台: 画面・ピヨ・チョコ・キラキラ・音。4つの場面（cake / shoot / dance / castle）が使う。
import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';

export {T};
export const COL={choco:0x5a2a17,chocoDeep:0x3a170c,milk:0x8f4d2b,cream:0xfff0d8,pink:0xf48aa4,rose:0xd94468,berry:0xe32642,gold:0xf5bd55,mint:0x9fdcc4,lilac:0xb99be0,lemon:0xffd95e};
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse=matchMedia('(pointer: coarse)').matches;
export const query=new URLSearchParams(location.search);
export const $=s=>document.querySelector(s);

/* ---------- 画面 ---------- */
export function createStage({fov=58,sky=null,exposure=1.06,far=400}={}){
  const canvas=$('#view');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=exposure;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(fov,1,.1,far);
  scene.environment=softBox(renderer);scene.environmentIntensity=.55;
  const steps=coarse?[1.75,1.4,1.1]:[Math.min(2,devicePixelRatio)];let step=0,slow=0;
  const stage={canvas,renderer,scene,camera,fov,portrait:true,time:0,shake:0,
    size(){
      const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,steps[step]));renderer.setSize(w,h,false);
      camera.aspect=w/h;stage.portrait=h>w;stage.applyFov();stage.onsize?.(w,h);
    },
    // たて長の画面では、横に見える広さが せまくなりすぎないように 画角を広げる
    applyFov(){camera.fov=stage.portrait?Math.min(84,stage.fov*1.17):stage.fov;camera.updateProjectionMatrix();},
    setFov(f){if(Math.abs(f-stage.fov)>.02){stage.fov=f;stage.applyFov();}},
    kick(v){if(!calm)stage.shake=Math.max(stage.shake,v);},
    render:()=>renderer.render(scene,camera),
    start(update){
      stage.update=update;try{renderer.compile(scene,camera);}catch{}let last=performance.now();
      const frame=(dt)=>{
        stage.time+=dt;update(dt,stage.time);
        if(stage.shake>.002){const s=stage.shake;camera.position.x+=rnd(-s,s);camera.position.y+=rnd(-s,s);camera.rotateZ(rnd(-s,s)*.03);stage.shake*=Math.exp(-7*dt);}
        stage.render();
      };
      const loop=now=>{
        requestAnimationFrame(loop);
        if(window.__manual)return;
        const real=(now-last)/1000;last=now;if(document.hidden)return;
        if(real<.2){slow=slow*.97+real*.03;if(slow>.027&&stage.time>4&&step<steps.length-1){step++;slow=.016;stage.size();}}
        frame(Math.min(.05,real));
      };
      requestAnimationFrame(loop);
      window.__step=(n=1,dt=1/60)=>{for(let i=0;i<n-1;i++){stage.time+=dt;update(dt,stage.time);}frame(dt);};
    }};
  if(sky)scene.add(skyDome(sky));
  addEventListener('resize',stage.size);stage.size();
  return stage;
}
// つやのもと: ふんわりした窓が うつりこむ 小さな部屋
export function softBox(renderer){
  const s=new T.Scene();
  s.add(new T.Mesh(new T.SphereGeometry(10,24,12),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;void main(){float y=normalize(d).y;vec3 c=mix(vec3(.55,.3,.27),vec3(1.05,.86,.88),smoothstep(-.6,.7,y));gl_FragColor=vec4(c,1.);}'})));
  const lamp=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  lamp(4,7,3,4,3,0xfff4e4,9);lamp(-6,4,-3,2,5,0xffc4d4,5);lamp(6,2,-5,2,4,0xffe2b0,4);
  const p=new T.PMREMGenerator(renderer),map=p.fromScene(s,.03).texture;p.dispose();return map;
}
export function skyDome([top,mid,low],r=300){
  return new T.Mesh(new T.SphereGeometry(r,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{a:{value:new T.Color(top)},b:{value:new T.Color(mid)},c:{value:new T.Color(low)}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 a,b,c;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(41.,289.)))*45758.5);}
      void main(){vec3 n=normalize(d);float y=n.y;vec3 k=mix(c,b,smoothstep(-.12,.2,y));k=mix(k,a,smoothstep(.12,.75,y));
      vec2 g=vec2(atan(n.x,n.z)*38.,n.y*46.);vec2 i=floor(g);float s=h(i);vec2 f=fract(g)-.5;
      k+=vec3(1.,.93,.86)*step(.955,s)*smoothstep(.12,.0,length(f))*smoothstep(.15,.55,y)*.9;gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }`}));
}

/* ---------- 形 ---------- */
export function heartShape(s=1){
  const h=new T.Shape();h.moveTo(0,-.92*s);
  h.bezierCurveTo(-.34*s,-.6*s,-1.02*s,-.12*s,-1*s,.38*s);h.bezierCurveTo(-.98*s,.9*s,-.28*s,1.02*s,0,.48*s);
  h.bezierCurveTo(.28*s,1.02*s,.98*s,.9*s,1*s,.38*s);h.bezierCurveTo(1.02*s,-.12*s,.34*s,-.6*s,0,-.92*s);return h;
}
export function heartGeo(size=1,depth=.42,seg=10){
  const g=new T.ExtrudeGeometry(heartShape(size*.8),{depth:depth*size*.5,bevelEnabled:true,bevelThickness:depth*size*.42,bevelSize:size*.2,bevelSegments:4,curveSegments:seg});
  g.center();g.computeVertexNormals();return g;
}
let berryG;
export function berryGeo(){ // 高さ1くらいの いちご（頂点の色つき・種のくぼみ）
  if(berryG)return berryG;
  const pts=[];for(let i=0;i<=15;i++){const t=(1-Math.cos(i/15*Math.PI))/2;pts.push(new T.Vector2(i&&i<15?.737*Math.pow(t,.62)*Math.pow(1-t,.25):0,t-.5));} // へたの がわが ふっくら・先が ほそい
  const g=new T.LatheGeometry(pts,18),p=g.attributes.position,c=new Float32Array(p.count*3),k=new T.Color(),v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);k.set(v.y>.46?0xf06a78:0xd9152f);c.set([k.r,k.g,k.b],i*3);}
  g.setAttribute('color',new T.BufferAttribute(c,3));
  // へた: 幅の ある 葉っぱが 実に そって ひろがり、先が くるんと そる（外がわ 7まい・まんなか 5まい）
  const top=r=>{let a=.72,b=1;for(let i=0;i<18;i++){const m=(a+b)/2;.737*Math.pow(m,.62)*Math.pow(1-m,.25)>r?a=m:b=m;}return a-.5;};
  const leaf=[],EDGE=new T.Color(0x1f6b1c),BODY=new T.Color(0x3f9426),VEIN=new T.Color(0x86c552),NS=6;
  const blade=(a,len,wid,curl,lift)=>{const P=[],C=[],I=[];
    for(let f=0;f<2;f++)for(let i=0;i<=NS;i++){const s=i/NS,r=.02+len*s,w=i===NS?0:wid*(.3*(1-s)+Math.pow(Math.sin(Math.PI*Math.pow(s,.8)),.75)),y=top(Math.min(r,.37))+.036+lift*s+curl*Math.pow(Math.max(0,s-.45)/.55,2);
      for(let u=-1;u<=1;u++){const x=u*w,h=y+Math.abs(u)*w*.22-f*.012;P.push(x*Math.cos(a)+r*Math.sin(a),h,-x*Math.sin(a)+r*Math.cos(a));k.copy(u?BODY:VEIN).lerp(u?EDGE:BODY,u?s*.75:s*.8);C.push(k.r,k.g,k.b);}}
    const N=(NS+1)*3;for(let i=0;i<NS;i++)for(let u=0;u<2;u++){const q=i*3+u;I.push(q,q+3,q+1,q+1,q+3,q+4);const z=q+N;I.push(z,z+1,z+3,z+1,z+4,z+3);}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('color',new T.Float32BufferAttribute(C,3));q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));q.setIndex(I);q.computeVertexNormals();leaf.push(q);};
  [.13,-.045,.07,.17,-.03,.1,-.04].forEach((c,i)=>blade(i/7*Math.PI*2+(i%2)*.12,.42+(i%3)*.03,.108,c,0));
  for(let i=0;i<5;i++)blade(i/5*Math.PI*2+.4,.21+(i%2)*.04,.06,.08,.07);
  const st=new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0,.48,0),new T.Vector3(0,.66,0),new T.Vector3(.07,.77,.02)),5,.032,6),sc=new Float32Array(st.attributes.position.count*3);k.set(0x6aa83c);for(let i=0;i<sc.length;i+=3)sc.set([k.r,k.g,k.b],i);st.setAttribute('color',new T.BufferAttribute(sc,3));leaf.push(st);
  return berryG=merge([g,...leaf]);
}
// いちごの つぶつぶ（種）を 描く材料
export function berryMat({seeds=true,...extra}={}){ // まとめて1つにした小さないちごは 位置がずれるので seeds:false
  const m=paint(.26,{envMapIntensity:.9,...extra});if(!seeds)return m;
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;').replace('#include <color_fragment>',`#include <color_fragment>
      if(vColor.r>vColor.g*2.&&vB.y<.38){float row=floor(vB.y*7.5+.5),n=max(4.,floor(length(vB.xz)*30.));vec2 c=vec2((fract(atan(vB.x,vB.z)/6.28318*n+row*.5)-.5)*6.28*length(vB.xz)/n,(vB.y*7.5-row)/7.5);
      float d=length(c*vec2(1.7,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.0,.03),smoothstep(.05,.03,d)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.3),smoothstep(.026,.018,d));}`);};
  m.customProgramCacheKey=()=>'berry';return m;
}
export function merge(list){
  let n=0,m=0;const names=['position','normal','color','uv'].filter(k=>list.every(g=>g.attributes[k]));
  for(const g of list){n+=g.attributes.position.count;m+=(g.index?.count??g.attributes.position.count);}
  const out=new T.BufferGeometry(),idx=new Uint32Array(m);
  for(const k of names){const s=list[0].attributes[k].itemSize,a=new Float32Array(n*s);let o=0;for(const g of list){const q=g.attributes[k];for(let i=0;i<q.count*s;i++)a[o+i]=q.array[i];o+=q.count*s;}out.setAttribute(k,new T.BufferAttribute(a,s));}
  let v=0,o=0;for(const g of list){const c=g.attributes.position.count;if(g.index)for(let i=0;i<g.index.count;i++)idx[o++]=g.index.array[i]+v;else for(let i=0;i<c;i++)idx[o++]=i+v;v+=c;}
  out.setIndex(new T.BufferAttribute(idx,1));return out;
}
export function tint(g,color){const n=g.attributes.position.count,c=new Float32Array(n*3),k=new T.Color(color);for(let i=0;i<n;i++)c.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(c,3));return g;}
export const mat=(color,rough=.55,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra});
export const paint=(rough=.55,extra={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:rough,...extra});
export function swirlGeo(r=1,h=1.1,turns=2.6,U=26,V=22){ // しぼりクリーム
  const pos=[],ix=[];
  for(let j=0;j<=V;j++){const t=j/V;for(let i=0;i<=U;i++){const a=i/U*Math.PI*2,rib=1+.13*Math.cos(a*7+t*turns*7);
    const rad=r*Math.pow(1-t,.72)*rib+(j===V?0:.001);pos.push(Math.cos(a)*rad,t*h-.02+Math.sin(t*Math.PI)*.06,Math.sin(a)*rad);}}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;ix.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function glowTex(kind='soft'){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  if(kind==='star'){x.translate(64,64);const g=x.createRadialGradient(0,0,0,0,0,60);g.addColorStop(0,'#fff');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;
    for(const r of [0,Math.PI/2]){x.save();x.rotate(r);x.beginPath();x.moveTo(-62,0);x.quadraticCurveTo(0,-7,62,0);x.quadraticCurveTo(0,7,-62,0);x.fill();x.restore();}x.beginPath();x.arc(0,0,20,0,7);x.fill();}
  else{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

/* ---------- チョコがかかる材料 ---------- */
const NOISE=`float cH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float cN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(cH(i),cH(i+vec3(1,0,0)),f.x),mix(cH(i+vec3(0,1,0)),cH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cH(i+vec3(0,0,1)),cH(i+vec3(1,0,1)),f.x),mix(cH(i+vec3(0,1,1)),cH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// hits: 当たった場所（その物の座標）と 広がった大きさ。round: 体が まんまるになる量（ピヨだけ）
export function chocoate(material,{hits=0,round=false,face=null,scale=1}={}){
  const u={uCover:{value:0},uTone:{value:new T.Color(COL.choco)},uHit:{value:Array.from({length:Math.max(1,hits)},()=>new T.Vector4(0,0,0,0))},
    uRound:{value:0},uC:{value:new T.Vector3(0,.5,0)},uR:{value:.52},uFace:{value:face?new T.Vector4(...face):new T.Vector4(0,0,0,0)},uWob:{value:0}};
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vRest;uniform float uRound,uR,uWob;uniform vec3 uC;`)
      .replace('#include <skinning_vertex>',`#include <skinning_vertex>
      vRest=position;
      ${round?`{vec3 d=transformed-uC;float L=max(.0001,length(d));vec3 n=d/L;
        float R=uR*(1.+uWob*(.07*sin(n.y*9.+n.x*7.)+.05*sin(n.z*11.)));
        transformed=uC+n*mix(L,R,uRound);vNormal=normalize(mix(vNormal,normalize(normalMatrix*n),uRound*.92));}`:''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vRest;uniform float uCover;uniform vec3 uTone;uniform vec4 uHit[${Math.max(1,hits)}],uFace;${NOISE}
      float cocoa(){vec3 p=vRest*${(scale*5).toFixed(2)};float n=cN(p)*.62+cN(p*2.3)*.38;
        float m=smoothstep(n-.05,n+.05,uCover*1.22-.1);
        if(uFace.w>0.){float f=1.-smoothstep(uFace.w*.72,uFace.w,length(vRest-uFace.xyz)+(n-.5)*.12);m*=1.-f*(1.-smoothstep(1.05,1.2,uCover));}
        ${hits?`for(int i=0;i<${hits};i++){vec4 h=uHit[i];if(h.w>.001){vec3 d=vRest-h.xyz;
          float below=max(0.,-d.y);float strip=.55+.45*sin(vRest.x*${(scale*17).toFixed(1)}+vRest.z*${(scale*13).toFixed(1)}+float(i)*2.);
          d.y=d.y<0.?-max(0.,below-h.w*1.5*strip*smoothstep(h.w*1.1,0.,length(d.xz))):d.y;
          m=max(m,1.-smoothstep(h.w*.93,h.w,length(d)*(1.+(n-.5)*.42)));}}`:''}
        return m;}`)
      .replace('#include <map_fragment>',`#include <map_fragment>
      float kC=cocoa();diffuseColor.rgb=mix(diffuseColor.rgb,uTone,kC);`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,uTone,kC);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.16,kC);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor*=1.-kC;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float e=smoothstep(.0,.5,kC)*(1.-smoothstep(.5,1.,kC));vec3 g=vec3(dFdx(kC),dFdy(kC),0.);normal=normalize(normal-g*1.6*step(.01,e));}`);
  };
  material.customProgramCacheKey=()=>'choco'+hits+round+!!face+scale;
  material.userData.choco=u;return u;
}
export const chocoMat=(o={})=>new T.MeshStandardMaterial({color:COL.choco,roughness:.17,envMapIntensity:1.5,...o});

/* ---------- 3D素材 ---------- */
const loader=new GLTFLoader(),cache=new Map();
export const load=url=>{url=new URL(url,import.meta.url).href;if(!cache.has(url))cache.set(url,loader.loadAsync(url).then(g=>g.scene));return cache.get(url);};
export async function prop(name,height,by='y'){ // 床に立つ・高さをそろえた Tripo の小物
  const src=await load(`./assets/${name}.glb`),o=src.clone(true),b=new T.Box3().setFromObject(o),s=height/(b.max[by]-b.min[by]),g=new T.Group();
  o.scale.multiplyScalar(s);const c=b.getCenter(new T.Vector3());o.position.set(o.position.x-c.x,o.position.y-b.min.y,o.position.z-c.z).multiplyScalar(1);
  o.position.set((o.position.x)*s,(o.position.y)*s,(o.position.z)*s);
  g.add(o);g.userData.size=b.getSize(new T.Vector3()).multiplyScalar(s);return g;
}

/* ---------- ピヨ ---------- */
// ホネの名前は村と同じ。体の前は +z
const V1=new T.Vector3(),Q1=new T.Quaternion(),E1=new T.Euler();
function cloneSkinned(src){
  const out=src.clone(true),a=[],b=[];src.traverse(o=>a.push(o));out.traverse(o=>b.push(o));const map=new Map(a.map((o,i)=>[o,b[i]]));
  out.traverse(o=>{});b.forEach((o,i)=>{if(o.isSkinnedMesh){const s=a[i].skeleton;o.skeleton=new T.Skeleton(s.bones.map(x=>map.get(x)),s.boneInverses.map(m=>m.clone()));o.bind(o.skeleton,a[i].bindMatrix);}});
  return out;
}
export async function makePiyo({height=1,wear=null,choco=false,lite=false}={}){
  const src=await load(lite?'./assets/piyo-lite.glb':'../assets/piyo.glb'),avatar=cloneSkinned(src);avatar.updateMatrixWorld(true);
  let mesh;avatar.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});mesh.frustumCulled=false;
  mesh.material=mesh.material.clone();mesh.material.envMapIntensity=.5;
  const cocoa=choco?chocoate(mesh.material,{round:true,face:[0,.62,.36,.3]}):null;
  const root=new T.Group(),body=new T.Group();const s=height/.953;avatar.scale.multiplyScalar(s);avatar.position.y=-.046*s;body.add(avatar);root.add(body);
  const bones={},bq=new T.Quaternion(),pq=new T.Quaternion();root.updateMatrixWorld(true);body.getWorldQuaternion(bq).invert();
  body.traverse(o=>{if(!o.isBone)return;o.parent.getWorldQuaternion(pq);const w=bq.clone().multiply(pq);bones[o.name.replace(/^mixamorig:?/,'')]={b:o,q:o.quaternion.clone(),p:o.position.clone(),w,wi:w.clone().invert()};});
  const P={root,body,mesh,bones,cocoa,height,t:rnd(9),
    pose(name,x=0,y=0,z=0){const o=bones[name];if(!o)return;Q1.setFromEuler(E1.set(x,y,z));o.b.quaternion.copy(o.wi).multiply(Q1).multiply(o.w).multiply(o.q);},
    // 羽: up 0=体のよこ 1=ばんざい。forward 前へ
    wings(l,r=l,fl=0,fr=fl){P.pose('LeftArm',-fl,0,l*1.5);P.pose('RightArm',-fr,0,-r*1.5);},
    legs(l,r=-l){P.pose('LeftUpLeg',l);P.pose('RightUpLeg',r);},
    head(x=0,y=0,z=0){P.pose('Head',x,y,z);},spine(x=0,y=0,z=0){P.pose('Spine',x,y,z);},
    squash(k){body.scale.set(1+k*.5,1-k,1+k*.5);},
    rest(){for(const n in bones){bones[n].b.quaternion.copy(bones[n].q);}body.position.set(0,0,0);body.rotation.set(0,0,0);body.scale.set(1,1,1);},
    idle(dt){P.t+=dt;const b=Math.sin(P.t*2.4);P.squash(b*.018);P.wings(.05+.04*b);P.head(0,Math.sin(P.t*.7)*.16,b*.03);P.legs(0,0);},
    walk(dt,v=1){P.t+=dt;P.ph=(P.ph??0)+dt*v*8.5;const s=Math.sin(P.ph);P.legs(s*.62);P.body.position.y=Math.abs(s)*.05*height;P.spine(0,-s*.06,s*.05);P.wings(.18+.16*s,.18-.16*s);P.head(0,s*.05,0);P.squash(0);},
    cheer(dt){P.t+=dt;const h=Math.abs(Math.sin(P.t*6));P.body.position.y=h*.28*height;P.squash((1-h)*.12);P.wings(.75+.25*Math.sin(P.t*17));P.head(-.12,0,Math.sin(P.t*6)*.08);P.legs(h*.4,-h*.2);},
    sad(dt){P.t+=dt;P.wings(.02);P.head(.32+Math.sin(P.t*1.6)*.03,Math.sin(P.t*2)*.05,0);P.spine(.12);P.squash(.05);P.legs(0,0);}
  };
  if(wear)dress(P,wear);
  return P;
}
// 小さな おしゃれ。頭の骨に つける
const SHINE={roughness:.38};
export function bow(color=COL.pink,s=1){
  const g=new T.Group(),m=mat(color,.45),loop=new T.SphereGeometry(.5,14,10);
  for(const k of [-1,1]){const a=new T.Mesh(loop,m);a.scale.set(.62*s,.44*s,.24*s);a.position.x=k*.27*s;a.rotation.z=k*.34;g.add(a);const t=new T.Mesh(new T.ConeGeometry(.15*s,.5*s,8),m);t.scale.z=.35;t.position.set(k*.16*s,-.28*s,-.03);t.rotation.z=k*.42;g.add(t);}
  const n=new T.Mesh(new T.SphereGeometry(.12*s,12,8),m);n.scale.z=.9;n.position.z=.06*s;g.add(n);return g;
}
function hat(kind){
  const g=new T.Group();
  if(kind==='silk'){const m=mat(0x4b2338,.4),b=new T.Mesh(new T.CylinderGeometry(.3,.3,.035,28),m),c=new T.Mesh(new T.CylinderGeometry(.2,.17,.3,28),m),r=new T.Mesh(new T.CylinderGeometry(.18,.176,.07,28),mat(COL.pink,.4));c.position.y=.15;r.position.y=.05;const h=new T.Mesh(heartGeo(.07,.4),mat(COL.gold,.25,{metalness:.7}));h.position.set(0,.055,.185);g.add(b,c,r,h);}
  if(kind==='chef'){const m=mat(0xfffaf2,.7),b=new T.Mesh(new T.CylinderGeometry(.19,.17,.15,24),m);b.position.y=.07;g.add(b);for(let i=0;i<7;i++){const a=i/6*Math.PI*2,p=new T.Mesh(new T.SphereGeometry(i===6?.16:.12,14,10),m);p.position.set(i===6?0:Math.cos(a)*.13,.2+(i===6?.05:0),i===6?0:Math.sin(a)*.13);g.add(p);}}
  if(kind==='tiara'||kind==='crown'){const m=mat(COL.gold,.2,{metalness:.85}),r=new T.Mesh(new T.TorusGeometry(.17,.018,8,32),m);r.rotation.x=Math.PI/2;g.add(r);for(let i=0;i<7;i++){const a=(i-3)*.36,p=new T.Mesh(heartGeo(i===3?.075:.045,.5),i===3?mat(COL.berry,.12,{emissive:0x5c0614}):m);p.position.set(Math.sin(a)*.17,i===3?.09:.055,Math.cos(a)*.17);p.rotation.y=a;g.add(p);}}
  return g;
}
export function dress(P,wear){
  const head=P.bones.Head.b,add=(o,x,y,z,rx=0,ry=0,rz=0)=>{ // 立ちポーズの体の座標で おく
    const holder=new T.Group();holder.add(o);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);holder.scale.setScalar(P.height);P.body.add(holder);P.root.updateMatrixWorld(true);head.attach(holder);(P.wears??=[]).push(holder);};
  if(wear==='ribbon')add(bow(COL.rose,.42),.2,.96,.02,-.2,.2,-.5);
  if(wear==='chef')add(hat('chef'),0,.955,-.02,-.12,0,.12);
  if(wear==='silk')add(hat('silk'),.05,.965,-.02,-.1,0,-.16);
  if(wear==='tiara'||wear==='crown')add(hat(wear),0,.93,.03,-.16);
  if(wear==='lilac')add(bow(COL.lilac,.42),-.2,.96,.02,-.2,-.2,.5);
  if(wear==='bowtie'||wear==='silk'){const b=bow(wear==='silk'?COL.berry:COL.choco,.26);b.position.set(0,.4,.37);b.rotation.x=-.12;const h=new T.Group();h.scale.setScalar(P.height);h.add(b);P.body.add(h);(P.wears??=[]).push(h);}
}

/* ---------- 飛び散り ---------- */
const M1=new T.Matrix4(),S1=new T.Vector3(),UP=new T.Vector3(0,1,0),C1=new T.Color();
export function createBlobs(scene,{max=420,material=chocoMat(),floor=()=>-1e3,onLand=null,g=22}={}){
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),material,max);mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
  const list=[];
  return {mesh,list,
    add(p,v,r=.12,life=2.4,color=null){if(list.length>=max)list.shift();list.push({p:p.clone(),v:v.clone(),r,life,t:0,color});},
    burst(p,n=26,{speed=8,up=5,r=[.05,.2],spread=1,dir=null}={}){for(let i=0;i<n;i++){const a=rnd(Math.PI*2),k=Math.sqrt(rnd())*speed*spread;V1.set(Math.cos(a)*k,rnd(.25,1)*up,Math.sin(a)*k);if(dir)V1.addScaledVector(dir,speed*rnd(.3,.9));this.add(p,V1,rnd(...r),rnd(.7,1.7));}},
    update(dt){
      let k=0;
      for(let i=list.length-1;i>=0;i--){const b=list[i];b.t+=dt;b.v.y-=g*dt;b.p.addScaledVector(b.v,dt);const f=floor(b.p.x,b.p.z,b.p.y);
        if(b.p.y<f+b.r*.3){onLand?.(b,f);list.splice(i,1);continue;}if(b.t>b.life)list.splice(i,1);}
      for(const b of list){const s=b.v.length(),st=clamp(s*.05,0,1.3);Q1.setFromUnitVectors(UP,V1.copy(b.v).multiplyScalar(1/(s||1)));const fade=Math.min(1,(b.life-b.t)*5);
        M1.compose(b.p,Q1,S1.set(b.r*(1-st*.28),b.r*(1+st),b.r*(1-st*.28)).multiplyScalar(fade));mesh.setMatrixAt(k++,M1);}
      mesh.count=k;mesh.instanceMatrix.needsUpdate=true;
    }};
}
// 床や壁に のこる チョコ。ぴちゃっと広がって、しずくが たれる
export function createSplats(scene,{max=130,material=chocoMat({side:T.DoubleSide})}={}){
  const pos=[],ix=[],N=40;pos.push(0,.11,0);for(let r=1;r<=4;r++)for(let i=0;i<N;i++){const a=i/N*Math.PI*2,w=1+.17*Math.sin(a*3+1)+.1*Math.sin(a*5+.5)+.05*Math.sin(a*8+2),k=r/4*w;pos.push(Math.cos(a)*k,r===4?-.004:.1*Math.sqrt(1-Math.pow(r/4,3)),Math.sin(a)*k);}
  for(let i=0;i<N;i++){ix.push(0,1+(i+1)%N,1+i);for(let r=0;r<3;r++){const a=1+r*N+i,b=1+r*N+(i+1)%N;ix.push(a,b,a+N,b,b+N,a+N);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
  const mesh=new T.InstancedMesh(g,material,max);mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);const list=[];let at=0;const live=new Set();
  const put=(p,q,r,drip,thin)=>{const i=at%max;at++;mesh.count=Math.min(max,at);list[i]={p:p.clone(),q,r,drip,thin,t:0};live.add(i);};
  return {mesh,add(p,n,r=.4,drip=0){const base=new T.Quaternion().setFromUnitVectors(UP,n);put(p,base.clone().multiply(new T.Quaternion().setFromAxisAngle(UP,rnd(7))),r,0,0);
      if(drip)for(let k=0;k<2;k++)put(V1.copy(p).add(new T.Vector3(rnd(-.45,.45)*r,-r*.3,.012)).clone(),base,r,drip*rnd(.7,1.5),rnd(.11,.19));},
    clear(){at=0;mesh.count=0;live.clear();},
    update(dt){if(!live.size)return;for(const i of live){const s=list[i];s.t+=dt;const e=1-Math.pow(1-clamp(s.t/.28),3),o=1+.16*Math.sin(clamp(s.t/.5)*Math.PI),len=.4+s.drip*(1-Math.exp(-s.t*.8));
      V1.copy(s.p);if(s.thin){V1.y-=s.r*len;S1.set(s.r*s.thin*e,s.r*1.1,s.r*len*e);}else S1.set(s.r*e*o,Math.min(1,s.r*1.7),s.r*e*o);M1.compose(V1,s.q,S1);mesh.setMatrixAt(i,M1);if(s.t>(s.drip?5:.6))live.delete(i);}
      mesh.instanceMatrix.needsUpdate=true;}};
}
export function createSparks(scene,{max=700}={}){
  const g=new T.BufferGeometry(),p=new Float32Array(max*3),c=new Float32Array(max*3),z=new Float32Array(max);
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('size',new T.BufferAttribute(z,1));
  const tex=glowTex('star'),m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{m:{value:tex},h:{value:900}},
    vertexShader:'attribute float size;attribute vec3 color;varying vec3 vc;uniform float h;void main(){vc=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(160.,size*h/-q.z);gl_Position=projectionMatrix*q;}',
    fragmentShader:'uniform sampler2D m;varying vec3 vc;void main(){float a=texture2D(m,gl_PointCoord).a;gl_FragColor=vec4(vc*a*1.5,a);}'});
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);const list=[];
  const tones=[0xffe9a8,0xffb3c9,0xffffff,0xffd0f0,0xffc36e];
  return {points:pts,
    add(q,v,{size=.35,life=.9,g=-3,color=null}={}){if(list.length>=max)list.shift();C1.set(color??pick(tones));list.push({p:q.clone(),v:v.clone(),size,life,g,t:0,r:C1.r,gg:C1.g,b:C1.b,s:rnd(9)});},
    burst(q,n=18,{speed=4,size=.4,life=.9,color=null,up=1,g=-4}={}){for(let i=0;i<n;i++){V1.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(speed*rnd(.3,1));V1.y+=up;this.add(q,V1,{size:size*rnd(.5,1.3),life:life*rnd(.6,1.3),color,g});}},
    update(dt){m.uniforms.h.value=innerHeight*Math.min(devicePixelRatio||1,1.6)*.9;let k=0;for(let i=list.length-1;i>=0;i--){const s=list[i];s.t+=dt;if(s.t>s.life){list.splice(i,1);continue;}s.v.y+=s.g*dt;s.v.multiplyScalar(1-1.4*dt);s.p.addScaledVector(s.v,dt);}
      for(const s of list){const e=Math.sin(Math.PI*Math.pow(s.t/s.life,.6)),w=.7+.3*Math.sin(s.t*24+s.s);p.set([s.p.x,s.p.y,s.p.z],k*3);c.set([s.r*w,s.gg*w,s.b*w],k*3);z[k]=s.size*e;k++;}
      g.setDrawRange(0,k);for(const n of ['position','color','size'])g.attributes[n].needsUpdate=true;}};
}
// ひらひら舞う ハートの紙ふぶき
export function createConfetti(scene,max=260){
  const g=new T.ShapeGeometry(heartShape(1),5),mesh=new T.InstancedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.5,emissiveIntensity:.2}),max);mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);const list=[];const cols=[COL.pink,COL.berry,COL.gold,0xffffff,COL.lilac,COL.mint];
  return {pop(p,n=60,{speed=9,up=9,size=.13,spread=1}={}){for(let i=0;i<n;i++){if(list.length>=max)list.shift();const a=rnd(7),k=rnd(speed)*spread;list.push({p:p.clone(),v:new T.Vector3(Math.cos(a)*k,rnd(.3,1)*up,Math.sin(a)*k),s:size*rnd(.6,1.5),r:rnd(7),w:rnd(3,9),t:0,life:rnd(2.4,4.6),c:pick(cols),a:rnd(7)});}},
    update(dt){let k=0;for(let i=list.length-1;i>=0;i--){const c=list[i];c.t+=dt;if(c.t>c.life){list.splice(i,1);continue;}c.v.y-=9*dt;c.v.multiplyScalar(1-2.2*dt);c.v.y=Math.max(-1.5,c.v.y);c.p.addScaledVector(c.v,dt);c.p.x+=Math.sin(c.t*3+c.a)*dt*.8;}
      for(const c of list){Q1.setFromEuler(E1.set(c.t*c.w,c.r,c.t*c.w*.6));M1.compose(c.p,Q1,S1.setScalar(c.s*Math.min(1,(c.life-c.t)*2)));mesh.setMatrixAt(k,M1);mesh.setColorAt(k++,C1.set(c.c));}
      mesh.count=k;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}};
}

/* ---------- 記録 ---------- */
const KEY='usapon-valentine-v1';
export const save={get(){try{return JSON.parse(localStorage.getItem(KEY))??{};}catch{return {};}},
  set(patch){const s={...save.get(),...patch};try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}return s;},
  choco(id){const c={...save.get().choco};const first=!c[id];c[id]=true;save.set({choco:c});return first;},count(){return Object.values(save.get().choco??{}).filter(Boolean).length;}};
