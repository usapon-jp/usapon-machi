// 春の庭の部品: 風にゆれて、うしろからの日ざしに すける 草と花。まとめて えがくので かるい。
import {T,merge,tint,rnd,SUN,seeded} from './kit.js';
export const wind={t:{value:0},gust:{value:0}};
const LIT=new T.Vector3();
// lit: 日ざしが すける量。grow: 'born'（生まれた時刻 aT から ぽんっと 咲く） / 式（GLSL）
export function plantMat({rough=.7,lit=.9,grow='born',sway=1,uniforms={},head='',...o}={}){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,side:T.DoubleSide,envMapIntensity:.75,...o}),u={wT:wind.t,wG:wind.gust,uSun:{value:SUN.clone()},...uniforms};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute float dye;${grow==='born'?'attribute float aT;':''}uniform float wT,wG;uniform vec3 uSun;varying vec3 vSun;varying float vH;${head}
      float pop(float t){t=clamp(t,0.,1.);return 1.-exp(-6.*t)*cos(t*11.);}`)
      .replace('#include <color_vertex>',`vColor=color;
      #ifdef USE_INSTANCING_COLOR
        vColor=mix(color,color*instanceColor.xyz,dye);
      #endif`)
      .replace('#include <begin_vertex>',`vec3 transformed=position;vH=position.y;vSun=(viewMatrix*vec4(uSun,0.)).xyz;
      {vec3 ip=vec3(instanceMatrix[3]);float grow=${grow==='born'?'pop((wT-aT)*1.7)*step(aT,wT)':grow};transformed*=grow;
       float a=sin(wT*1.7+ip.x*.55+ip.z*.4)+.5*sin(wT*3.1+ip.x*1.3-ip.z*.8),b=smoothstep(.2,1.,sin(ip.x*.16+ip.z*.22-wT*1.15)*.5+.5);float k=transformed.y*transformed.y*${sway.toFixed(2)};
       transformed.x+=(a*.07+b*(.22+wG*.5))*k;transformed.z+=(a*.04-b*.06)*k;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSun;varying float vH;')
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 V=normalize(vViewPosition);float b=pow(max(0.,dot(-V,normalize(vSun))),2.4);totalEmissiveRadiance+=diffuseColor.rgb*(b*${lit.toFixed(2)}+.05)*vec3(1.12,1.04,.82);}`);};
  m.customProgramCacheKey=()=>'plant'+grow+lit+sway+head.length;return m;
}
const dyed=(g,c,d=0)=>{tint(g,c);g.setAttribute('dye',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(d),1));return g;};
const join=l=>{const g=merge(l),n=g.attributes.position.count,a=new Float32Array(n);let o=0;for(const q of l){a.set(q.attributes.dye.array,o);o+=q.attributes.position.count;}g.setAttribute('dye',new T.BufferAttribute(a,1));return g;};
const shade=(g,f)=>{const p=g.attributes.position,c=g.attributes.color,v=new T.Vector3();for(let i=0;i<p.count;i++){const k=f(v.fromBufferAttribute(p,i));c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k);}return g;};
export function tuftGeo(n=9,h=.27,w=.026,c=0x9bd668,seed=3){ // 草の ひとかたまり
  const R=seeded(seed),P=[],C=[],N=[],I=[],k=new T.Color(c),k0=k.clone().multiplyScalar(.72),k1=k.clone().lerp(new T.Color(0xe6f29a),.4);
  for(let i=0;i<n;i++){const a=R()*7,d=R()*.16,H=h*(.6+.6*R()),W=w*(.8+.5*R()),lx=(R()-.5)*.3,lz=(R()-.5)*.3,cx=Math.cos(a)*d,cz=Math.sin(a)*d,sx=Math.cos(a*3)*W,sz=Math.sin(a*3)*W,b=P.length/3;
    for(const [t,q] of [[0,1],[.55,.8],[1,0]])for(const s of q?[-1,1]:[0]){P.push(cx+lx*t*t+sx*s*q,H*t,cz+lz*t*t+sz*s*q);N.push(0,1,0);const col=t<.5?k0:t<1?k:k1;C.push(col.r,col.g,col.b);}I.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('dye',new T.Float32BufferAttribute(new Float32Array(P.length/3).fill(.6),1));g.setIndex(I);return g;
}
const stem=(h,r=.012,c=0x6fae52)=>{const s=new T.CylinderGeometry(r*.8,r*1.2,h,4,2,true);s.translate(0,h/2,0);return dyed(s,c);};
const blade=(l,w,a,up,c=0x7dbf5c,y=0)=>{const g=new T.SphereGeometry(1,6,4);g.scale(l/2,.012,w);g.translate(l/2,0,0);g.rotateZ(up);g.rotateY(a);g.translate(0,y,0);return dyed(g,c);};
const petal=(l,w,a,tilt,y,th=.02,curl=0)=>{const g=new T.SphereGeometry(1,7,5);g.scale(l/2,th,w);const p=g.attributes.position;g.translate(l/2,0,0);for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+curl*(p.getX(i)/l)**2*l);g.computeVertexNormals();g.rotateZ(tilt);g.rotateY(a);g.translate(0,y,0);return shade(dyed(g,0xffffff,1),v=>.82+.2*Math.min(1,Math.hypot(v.x,v.z)/l));};
export const FLOWER={
  daisy(h=.46,lod=0){const l=[stem(h),blade(.2,.035,.4,.5),blade(.17,.03,3.3,.6)],n=lod?6:9;for(let i=0;i<n;i++)l.push(petal(.15,lod?.055:.04,i/n*6.283,.12,h));const c=new T.SphereGeometry(.052,8,5);c.scale(1,.6,1);c.translate(0,h+.015,0);l.push(dyed(c,0xffc22e));const g=join(l);return tip(g,h,.55);},
  tulip(h=.5){const l=[stem(h,.017),blade(.36,.05,.6,1.05),blade(.32,.05,3.6,1.1)];for(let i=0;i<6;i++){const g=new T.SphereGeometry(.07,7,6);g.scale(1,1.5,.4);const p=g.attributes.position;for(let q=0;q<p.count;q++){const y=p.getY(q);p.setZ(q,p.getZ(q)+.055-Math.max(0,y)*.22);}g.translate(0,.08,0);g.computeVertexNormals();g.rotateY(i/6*6.283);g.translate(0,h,0);l.push(shade(dyed(g,0xffffff,1),v=>.8+.28*Math.min(1,Math.max(0,(v.y-h)/.17))));}return join(l);},
  cup(h=.34){const l=[stem(h,.011),blade(.16,.03,1,.5)];for(let i=0;i<5;i++)l.push(petal(.12,.06,i/5*6.283,.55,h,.016,.25));const c=new T.SphereGeometry(.03,6,4);c.translate(0,h+.03,0);l.push(dyed(c,0xffe9a0));return tip(join(l),h,.25);},
  bell(h=.52){const l=[stem(h,.012),blade(.24,.04,.3,.7),blade(.22,.04,3.1,.8)];for(let i=0;i<7;i++){const y=h*(.42+.09*i),a=i*2.4,s=.05-.004*i,g=new T.SphereGeometry(s,7,5);g.scale(.9,1.15,.9);g.translate(Math.cos(a)*.05,y,Math.sin(a)*.05);l.push(shade(dyed(g,0xffffff,1),v=>.85+.03*i));}return join(l);}
};
function tip(g,h,a){const p=g.attributes.position,v=new T.Vector3(),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a),n=g.attributes.normal;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.y>h-.05&&Math.hypot(v.x,v.z)>-1){v.y-=h;v.applyQuaternion(q);v.y+=h;p.setXYZ(i,v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyQuaternion(q);n.setXYZ(i,v.x,v.y,v.z);}}return g;}
export const BLOOM=[0xffffff,0xffb3cb,0xff86aa,0xffd95e,0xcdb6ff,0xffc49a,0x9fd8ff];
// たくさん 植える。put で 1本ずつ 足せる（咲く時刻つき）
export function planting(scene,geo,material,max){
  const m=new T.InstancedMesh(geo,material,max),t=new T.InstancedBufferAttribute(new Float32Array(max).fill(-99),1);t.setUsage(T.DynamicDrawUsage);geo.setAttribute('aT',t);m.count=0;m.frustumCulled=false;m.setColorAt(0,new T.Color(1,1,1));scene.add(m);const o=new T.Object3D(),c=new T.Color();let at=0;
  return {mesh:m,put(x,y,z,s,color=0xffffff,born=-99,yaw=rnd(7)){const i=at++%max;m.count=Math.min(max,at);o.position.set(x,y,z);o.rotation.set(0,yaw,0);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(color));t.setX(i,born);m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=t.needsUpdate=true;return i;}};
}
// 花ざかりの木（ねんど風の まるい かたまり）
export function blossomTree(h=5,c=0xffbfd2,seed=1){
  const R=seeded(seed),g=new T.Group(),bark=new T.MeshStandardMaterial({color:0xb98a62,roughness:.8}),t=new T.Mesh(new T.CylinderGeometry(h*.045,h*.075,h*.5,9),bark);t.position.y=h*.25;g.add(t);
  for(const k of [-1,1]){const b=new T.Mesh(new T.CylinderGeometry(h*.02,h*.035,h*.3,7),bark);b.position.set(k*h*.09,h*.5,0);b.rotation.z=-k*.65;g.add(b);}
  const l=[],K=new T.Color(c);for(let i=0;i<15;i++){const a=R()*7,d=Math.sqrt(R())*h*.27,y=h*(.55+.34*R()),r=h*(.12+.08*R())*(1-.3*d/(h*.3)),s=new T.IcosahedronGeometry(r,3),p=s.attributes.position,v=new T.Vector3();for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j);const n=v.clone().normalize();v.addScaledVector(n,r*.09*(Math.sin(n.x*13+i)*Math.sin(n.y*12)*Math.sin(n.z*14+i)));p.setXYZ(j,v.x,v.y,v.z);}{const m=s.attributes.normal;for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).normalize();m.setXYZ(j,v.x,v.y,v.z);}}s.translate(Math.cos(a)*d,y,Math.sin(a)*d);l.push(shade(tint(s,K.clone().lerp(new T.Color(0xffffff),R()*.35)),v=>.84+.24*Math.min(1,Math.max(0,(v.y/h-.45)*2))));}
  const m=new T.Mesh(merge(l),new T.MeshStandardMaterial({vertexColors:true,roughness:.75,emissive:c,emissiveIntensity:.12}));g.add(m);return g;
}
// 白い さく
export function fence(n,gap=.62,h=1.1){const b=[],s=new T.Shape();s.moveTo(-.15,0);s.lineTo(-.15,h*.78);s.quadraticCurveTo(-.14,h,0,h);s.quadraticCurveTo(.14,h,.15,h*.78);s.lineTo(.15,0);const e={depth:.06,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:5};for(let i=0;i<n;i++){const g=new T.ExtrudeGeometry(s,e);g.translate((i-(n-1)/2)*gap,0,0);b.push(g);}for(const y of [.32,.72]){const r=new T.BoxGeometry(n*gap,.11,.05);r.translate(0,h*y,-.03);b.push(r);}return merge(b);}

/* ---------- 布の リボン: わっかの中が 見える・ふくらみと しわ・切れこみの しっぽ ---------- */
export function ribbonBow(color=0xf6a3b7,s=1,mat=null){
  const P=[],I=[],C=[],K=new T.Color(color),D=K.clone().multiplyScalar(.74),L=K.clone().lerp(new T.Color(0xffffff),.22),c=new T.Color();
  const strip=(nu,nv,f,col)=>{const b=P.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const [x,y,z]=f(i/nu,j/nv*2-1);P.push(x*s,y*s,z*s);col(i/nu,j/nv*2-1);C.push(c.r,c.g,c.b);}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=b+i*(nv+1)+j,d=a+nv+1;I.push(a,a+1,d,d,a+1,d+1);}};
  for(const k of [-1,1]){
    strip(34,8,(u,v)=>{const a=u*Math.PI*2,q=Math.sin(u*Math.PI),r=Math.pow(q,.62),x=.06+.92*(1-Math.cos(a))/2*(1+.06*v*v),y=Math.sin(a)*.33*r*(1+.12*Math.cos(v*3))+.12*(1-Math.cos(a))/2,w=.09+.24*Math.pow(q,.7);return [k*(x+v*w*.12),y+v*w*.8+.02*Math.sin(v*7+u*3)*q,-v*w*.55+(u<.5?.1:-.06)*q+.03*Math.sin(a*2)];},(u,v)=>{const back=u>.5;c.copy(back?D:K).lerp(L,Math.max(0,Math.sin(u*Math.PI)*.8-.25)*(back?.2:1)).multiplyScalar(1-.12*Math.abs(Math.sin(v*5+k))*(1-Math.sin(u*Math.PI)));});
    strip(12,6,(u,v)=>{const w=.09+.17*u,x=.05+.42*u+v*w*.78,y=-.05-.82*u+v*w*.42-(1-Math.abs(v))*-.14*(u>.99?1:0);return [k*x,y,.05+.1*Math.sin(u*3.4)+.045*Math.sin(v*4+u*5)];},(u,v)=>c.copy(D).lerp(K,.35+.6*u).multiplyScalar(1-.1*Math.abs(Math.sin(v*4+u*3))));}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals();
  const n=new T.SphereGeometry(.17*s,18,14);n.scale(.95,1.12,.95);{const p=n.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),f=1+.05*Math.sin(a*9);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f);}n.computeVertexNormals();n.translate(0,.02*s,.05*s);}tint(n,K);
  return new T.Mesh(merge([g,n]),mat??new T.MeshStandardMaterial({vertexColors:true,roughness:.58,side:T.DoubleSide,envMapIntensity:.8,emissive:color,emissiveIntensity:.06}));
}
