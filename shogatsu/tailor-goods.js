// お正月の 仕立て屋さんの 新しい品: ひつじの フード・しろい うめマフラー・かがみもち ぼうし。
// どれも ピヨの座標（正面は +z、頭のてっぺんは y=1）で つくり、wardrobe.js の make から よぶ。
// フードと マフラーは うーちゃんの たれみみフード・あかいマフラーの 形を もとにしている。
import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {kit} from './shrine.js';
import {plum} from './tailor-room.js';

const RED=0xc93b36,WHITE=0xfffaf0,GOLD=0xe0ad45,TAU=Math.PI*2;
const DOT=new T.SphereGeometry(1,12,8),PUFF=new T.SphereGeometry(1,14,10);
async function piece(file){
  const {scene}=await new GLTFLoader().loadAsync(new URL(`../assets/piyo-outfit/tailor/${file}.glb`,import.meta.url).href);
  scene.updateMatrixWorld(true);
  let mesh;scene.traverse(o=>{if(o.isMesh)mesh=o;});
  const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  return {geometry,material:mesh.material};
}
const group=(...items)=>{const g=new T.Group();g.add(...items);return g;};

// ひつじの フード: たれみみを とって、もこもこの毛・くるんとした つの・ちいさな耳を つける
export async function sheepHood(){
  const {geometry}=await piece('lop-hood');
  const pos=geometry.attributes.position,index=geometry.index,keep=[],used=new Set();
  const ear=i=>{const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);return Math.abs(x)>.24&&(x/.435)**2+((y-.65)/.385)**2+(z/.40)**2>1.10;};
  for(let i=0;i<index.count;i+=3){
    const t=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    if(!t.some(ear)){keep.push(...t);t.forEach(v=>used.add(v));}
  }
  geometry.setIndex(keep);
  const cloth=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xf6eee0,roughness:1,side:T.DoubleSide}));
  // 毛の もこもこ: 頭のまんなかから 四方へ見て、フードの いちばん外に 玉を おく。顔の前は あける
  const k=kit(),center=new T.Vector3(0,.68,-.02),points=[...used].filter((_,i)=>i%3===0).map(i=>new T.Vector3().fromBufferAttribute(pos,i).sub(center));
  const N=150,dir=new T.Vector3();
  for(let i=0;i<N;i++){
    const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.39996;dir.set(Math.cos(a)*r,y,Math.sin(a)*r);
    if(y<-.42||dir.z>.30&&y<.66)continue;
    let far=0;for(const p of points){const along=p.dot(dir);if(along>far&&p.lengthSq()-along*along<.0025)far=along;}
    if(far<.2)continue;
    const size=.082+.014*Math.sin(i*2.7),at=dir.clone().multiplyScalar(far-.028).add(center);
    k.add(PUFF,i%4?0xfffaf0:0xf7eddd,at.x,at.y,at.z,{sx:size,sy:size*.94,sz:size});
  }
  // 顔のまわりの もこもこ
  for(let i=0;i<19;i++){
    const a=-.62+(Math.PI+1.24)*i/18,x=Math.cos(a)*.366,y=.672+Math.sin(a)*.258,s=.070+.008*(i%2);
    k.add(PUFF,i%2?0xfffaf0:0xf9f1e4,x,y,.300-.72*x*x-.10*Math.max(0,Math.sin(a))**4,{sx:s,sy:s*.96,sz:s});
  }
  for(const side of [-1,1]){
    // つの: 外むきに ひとまき半。先へ ほそく
    const pts=[],turns=1.3;
    for(let i=0;i<=26;i++){const t=i/26,a=Math.PI*.62-t*turns*TAU,R=.112*(1-t*.62);pts.push(new T.Vector3(side*(.425+t*.030-Math.cos(a)*R*.80),.800+Math.sin(a)*R,.185+t*.055+Math.cos(a)*R*.60));}
    const curve=new T.CatmullRomCurve3(pts),horn=new T.TubeGeometry(curve,48,1,10,false),q=horn.attributes.position;
    for(let i=0;i<=48;i++){
      const t=i/48,c=curve.getPointAt(t),w=(.054*(1-t*.68))*(1+.07*Math.sin(t*66));
      for(let j=0;j<=10;j++){const n=i*11+j;q.setXYZ(n,c.x+(q.getX(n)-c.x)*w,c.y+(q.getY(n)-c.y)*w,c.z+(q.getZ(n)-c.z)*w);}
    }
    horn.computeVertexNormals();k.add(horn,0xe9b94c);
    const tip=pts.at(-1),root=pts[0];k.add(DOT,0xe9b94c,root.x,root.y,root.z,{sx:.052,sy:.052,sz:.052});k.add(DOT,0xe9b94c,tip.x,tip.y,tip.z,{sx:.018,sy:.018,sz:.018});
    // 耳: つのの下から 横へ ちょこん
    k.add(PUFF,0xf6eee0,side*.495,.625,.07,{sx:.105,sy:.050,sz:.060,rz:side*-.42});
    k.add(PUFF,0xf2b3a6,side*.502,.622,.098,{sx:.076,sy:.030,sz:.042,rz:side*-.42});
  }
  return group(cloth,k.build());
}

// しろい うめマフラー: 白い毛糸に 赤いすじ、むすびめに 梅
export async function plumScarf(){
  const {geometry,material}=await piece('red-scarf-soft-squeeze');
  const image=material.map.image,canvas=document.createElement('canvas');
  canvas.width=Math.min(1024,image.width);canvas.height=Math.min(1024,image.height);
  const g=canvas.getContext('2d');g.drawImage(image,0,0,canvas.width,canvas.height);
  const data=g.getImageData(0,0,canvas.width,canvas.height),p=data.data;
  for(let i=0;i<p.length;i+=4){const v=Math.min(1,.80+p[i]/255*.24);p[i]=255*v;p[i+1]=250*v;p[i+2]=239*v;}
  g.putImageData(data,0,0);
  const map=new T.CanvasTexture(canvas);map.flipY=material.map.flipY;map.colorSpace=T.SRGBColorSpace;map.wrapS=material.map.wrapS;map.wrapT=material.map.wrapT;
  const pos=geometry.attributes.position,colors=new Float32Array(pos.count*3),c=new T.Color();
  for(let i=0;i<pos.count;i++){
    // たれの先に 赤い すじを 2本
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),h=y-(x-.2)*.28;
    c.set(z>.1&&x>.03&&(h>.205&&h<.236||h>.256&&h<.274)?RED:0xffffff).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  const cloth=new T.Mesh(geometry,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.95,normalMap:material.normalMap,side:T.DoubleSide}));
  const k=kit();
  plum(k,0,0,0,.076,RED);plum(k,-.080,.028,-.012,.050,0xf2a3ab);
  for(let i=0;i<4;i++)k.add(DOT,i%2?RED:GOLD,.062+.004*i,-.066-i*.027,.004,{sx:.014,sy:.014,sz:.014});
  const flower=k.build();flower.position.set(.150,.430,.400);flower.rotation.set(-.05,.30,0);
  return group(cloth,flower);
}

// かがみもち ぼうし: 頭の上に おもちが ふたつと みかん
export async function mochiHat(){
  const k=kit();
  const mochi=(y,r,h)=>k.add(new T.SphereGeometry(1,30,16),WHITE,0,y,0,{sx:r,sy:h,sz:r*.95});
  for(let i=0;i<24;i++){const a=i*TAU/24;k.add(DOT,i%2?RED:0xfffdf6,Math.sin(a)*.262,.985,Math.cos(a)*.252,{sx:.034,sy:.028,sz:.034});}
  mochi(1.050,.250,.098);mochi(1.175,.172,.072);
  k.add(new T.SphereGeometry(1,24,16),0xf0912f,0,1.292,0,{sx:.092,sy:.080,sz:.092});
  k.add(new T.CylinderGeometry(.007,.010,.030,6),0x6b4b2c,0,1.378,0);
  k.add(PUFF,0x4f8a45,.052,1.382,.012,{sx:.056,sy:.009,sz:.030,rz:.30,ry:-.3});
  // 紅白の 水引
  for(const [y,color] of [[1.112,RED],[1.126,0xfffdf6]])k.add(new T.TorusGeometry(.192,.010,6,40),color,0,y,0,{rx:Math.PI/2,sy:.96});
  for(const side of [-1,1]){
    k.add(new T.TorusGeometry(.036,.010,6,18),side>0?RED:0xfffdf6,side*.042,1.125,.196,{rz:side*.4,sx:1.25});
    k.add(new T.CylinderGeometry(.009,.009,.085,6),side>0?0xfffdf6:RED,side*.026,1.080,.222,{rz:side*.45,rx:.10});
  }
  k.add(DOT,GOLD,0,1.119,.204,{sx:.019,sy:.019,sz:.015});
  const hat=k.build();hat.position.set(0,.945,-.015);hat.rotation.z=-.07;hat.geometry.translate(0,-.985,0);
  return group(hat);
}
