// 仕立て屋さんの おめかし。花のアーチ・花の鉢・大きな看板・リボンで、とおくからでも すぐ見つかる ように
import {T,mat,merge,tint,seeded} from './kit.js';
import {bloomGeo} from './field.js';
import {ribbonBow} from './garden.js';
import {houses,entrancesFor,groundHeight,entranceHeight} from '../layout.js';
const PAL=[0xff8fb3,0xffffff,0xffd45e,0xc6a9f7,0xffb08c,0xffc7d8].map(c=>new T.Color(c));
export function tailorFront(root,walkHeight){
  const h=houses.find(q=>q.id==='tailor'),e=entrancesFor(h)[0],g=new T.Group(),R=seeded(31),base=groundHeight(h.x,h.z),F=h.d/2+.09;g.position.set(h.x,base,h.z);g.rotation.y=h.yaw;root.add(g);
  const s=Math.sin(h.yaw),c=Math.cos(h.yaw),floor=(u,v)=>walkHeight(h.x+u*c+v*s,h.z-u*s+v*c)-base;
  // まるい 花（5まいの 花びら）と 葉
  const bloom=(()=>{const L=[];for(let k=0;k<5;k++){const a=k/5*6.283,p=new T.SphereGeometry(1,7,5);p.scale(.62,.5,.24);p.translate(Math.cos(a)*.62,Math.sin(a)*.62,0);L.push(tint(p,0xffffff));}const m=new T.SphereGeometry(.36,8,6);m.translate(0,0,.16);L.push(tint(m,0xffe08a));return merge(L);})(),leaf=(()=>{const p=new T.SphereGeometry(1,6,4);p.scale(1,.5,.18);p.translate(.8,0,0);return p;})();
  const B=[],V=[],o=new T.Object3D();const flower=(x,y,z,r,k=Math.floor(R()*6))=>{o.position.set(x,y,z);o.rotation.set((R()-.5)*.8,(R()-.5)*.8,R()*6);o.scale.setScalar(r);o.updateMatrix();B.push([o.matrix.clone(),PAL[k]]);if(R()<.75){o.position.z-=.05;o.rotation.z=R()*6.28;o.scale.setScalar(r*1.5);o.updateMatrix();V.push([o.matrix.clone(),new T.Color(R()<.5?0x8fcb6b:0x6db25a)]);}};
  // 花のアーチ（ドアの 前。通りぬけられる 広さ）
  const W=e.doorWidth/2+.42,Z=F+.62,foot=Math.min(floor(e.x-W,Z),floor(e.x+W,Z)),top=1.72;{const pts=[];for(let i=0;i<=40;i++){const t=i/40;if(t<.3)pts.push([e.x-W,foot+(top-foot)*t/.3]);else if(t>.7)pts.push([e.x+W,foot+(top-foot)*(1-t)/.3]);else{const a=Math.PI*(1-(t-.3)/.4);pts.push([e.x+Math.cos(a)*W,top+Math.sin(a)*W]);}}
    const path=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,Z)));g.add(new T.Mesh(new T.TubeGeometry(path,60,.05,7),mat(0xfff6e6,.6)));for(let i=0;i<120;i++){const p=path.getPointAt((i+.5)/120);flower(p.x+(R()-.5)*.26,p.y+(R()-.5)*.26,Z+(R()-.5)*.3+.05,.085+R()*.06);}
    const b=ribbonBow(0xf6a3b7,.5);b.position.set(e.x*.6,top+W+.95,Z+.3);g.add(b);}
  // 鉢うえ: まるく さいた花
  for(const [u,v,k] of [[e.x-W-.55,F+.62,1],[e.x-W-1.35,F+.5,.8],[-h.w/2+.1,F+.5,.95]]){if(u<-h.w/2-.2)continue;const y=floor(u,v),pot=new T.Mesh(new T.LatheGeometry([[0,0],[.2,0],[.27,.34],[.31,.34],[.31,.42],[.24,.42]].map(q=>new T.Vector2(...q)),20),mat([0xf7a8bd,0xa9dccb,0xc9b4f0][Math.round(k*10)%3],.5));pot.position.set(u,y,v);pot.scale.setScalar(k);g.add(pot);for(let i=0;i<46;i++){const a=i*2.4,q=1-(i+.5)/46*1.25,r=Math.sqrt(Math.max(0,1-q*q));flower(u+Math.cos(a)*r*.36*k,y+(.68+q*.32)*k,v+Math.sin(a)*r*.36*k,.1*k);}}
  // 屋根の下の 花づな
  {const y=h.h-.18;for(let j=0;j<4;j++)for(let i=0;i<15;i++){const t=i/14,x=-h.w/2+.2+(j+t)*(h.w-.4)/4;flower(x,y-Math.sin(t*Math.PI)*.32,F+.13,.075+R()*.035);}for(let j=1;j<4;j++){const b=ribbonBow([0xf6a3b7,0xffe08a,0xc6a9f7][j-1],.24);b.position.set(-h.w/2+.2+j*(h.w-.4)/4,y+.03,F+.26);g.add(b);}}
  // 大きな看板: したてやさん（アーチの 上）
  const SY=top+W+.34;
  {const q=document.createElement('canvas');q.width=1024;q.height=256;const x=q.getContext('2d');x.fillStyle='#fffaf0';x.fillRect(0,0,1024,256);x.strokeStyle='#f58fae';x.lineWidth=16;x.beginPath();x.roundRect(18,18,988,220,90);x.stroke();x.setLineDash([22,16]);x.lineWidth=5;x.strokeStyle='#f9bccd';x.beginPath();x.roundRect(40,40,944,176,72);x.stroke();x.setLineDash([]);
    x.fillStyle='#c23e6b';x.textAlign='center';x.textBaseline='middle';x.font='800 118px "Hiragino Maru Gothic ProN","Zen Maru Gothic","Yu Gothic",sans-serif';x.fillText('したてやさん',560,134);
    x.save();x.translate(136,128);x.fillStyle='#f2c078';x.fillRect(-44,-62,88,20);x.fillRect(-44,42,88,20);x.fillStyle='#f58fae';x.fillRect(-32,-42,64,84);x.strokeStyle='#ffd3df';x.lineWidth=5;for(let i=-30;i<40;i+=16){x.beginPath();x.moveTo(-32,i);x.lineTo(32,i-8);x.stroke();}x.restore();
    const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const w=2.5,H=w/4,shape=new T.Shape();shape.absarc(-w/2+H/2,0,H/2,Math.PI/2,Math.PI*1.5);shape.absarc(w/2-H/2,0,H/2,-Math.PI/2,Math.PI/2);const f=new T.ShapeGeometry(shape,16),p=f.attributes.position,uv=f.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/H+.5);
    const back=new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelSize:.035,bevelThickness:.02,bevelSegments:3,curveSegments:16}),sign=new T.Group();sign.add(new T.Mesh(back,mat(0xf7a8bd,.5)));const face=new T.Mesh(f,new T.MeshStandardMaterial({map:t,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.25}));face.position.z=.095;sign.add(face);sign.position.set(e.x*.6,SY,F+.86);sign.rotation.x=.12;g.add(sign);
    for(const k of [-1,1])for(let i=0;i<9;i++){const a=i*.7;flower(e.x*.6+k*(w/2+.02)+Math.cos(a)*.17,SY+Math.sin(a)*.2,F+1.0,.08+R()*.05);}}
  // 道に ちらした 花びら
  for(let i=0;i<60;i++){const v=F+1+R()*2.4,u=e.x+(R()-.5)*(1.1+v*.5);o.position.set(u,floor(u,v)+.03,v);o.rotation.set(-Math.PI/2+(R()-.5)*.3,0,R()*6);o.scale.set(.09,.06,.02);o.updateMatrix();V.push([o.matrix.clone(),PAL[[0,1,5,2][i%4]]]);}
  const put=(geo,m,l)=>{const q=new T.InstancedMesh(geo,m,l.length);l.forEach(([M,k],i)=>{q.setMatrixAt(i,M);q.setColorAt(i,k);});q.computeBoundingSphere();g.add(q);};
  put(bloom,new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),B);put(leaf,new T.MeshStandardMaterial({roughness:.7}),V);
  return g;
}
