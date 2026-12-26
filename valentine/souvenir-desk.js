// チョコ工房の「お土産づくり」の つくえ: 見本の マーカーが ぶらさがる 台と、カメラ
import {T,mat,heartGeo,bow,chocoMat,COL} from './kit.js';
export const DESK2={x:-3.9,z:3.1};
export function souvenirDesk(K,updates){
  const g=new T.Group();g.position.set(DESK2.x,0,DESK2.z);K.add(g);const add=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  const cream=mat(0xfff0dc,.35),wood=mat(0x9a5030,.4),pink=mat(0xf6a3b6,.4),gold=mat(COL.gold,.28,{metalness:.6});
  add(new T.BoxGeometry(2.9,.18,1.5),cream,0,1.3,0);add(new T.BoxGeometry(2.6,1.22,1.2),pink,0,.61,0);add(new T.BoxGeometry(2.7,.14,1.3),wood,0,.07,0);for(let i=0;i<3;i++)add(heartGeo(.42,.3,8),i===1?mat(COL.berry,.3):cream,-.8+i*.8,.72,.64);
  // 見本を かける台
  for(const k of [-1,1])add(new T.CylinderGeometry(.045,.06,1.55,10),gold,k*1.25,2.15,-.35);add(new T.CylinderGeometry(.04,.04,2.6,10),gold,0,2.88,-.35,0,0,Math.PI/2);for(const k of [-1,1])add(new T.SphereGeometry(.09,14,10),gold,k*1.3,2.9,-.35);{const b=bow(COL.berry,.62);b.position.set(0,2.98,-.3);g.add(b);}
  const load=new T.TextureLoader(),hang=[1,2,3].map((n,i)=>{const t=load.load(new URL(`./assets/goods/sample${n}.webp`,import.meta.url).href);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const h=new T.Group(),m=new T.Mesh(new T.PlaneGeometry(.78,.936),new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.1,side:T.DoubleSide}));m.position.y=-.5;h.add(m);h.position.set((i-1)*.82,2.88,-.24);g.add(h);return h;});
  // カメラ
  const c=new T.Group(),cm=(geo,m,x,y,z,rx=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.x=rx;c.add(o);};cm(new T.BoxGeometry(.62,.4,.28),mat(0xfff6ee,.4),0,.2,0);cm(new T.BoxGeometry(.63,.14,.285),mat(0xe8587c,.4),0,.14,0);cm(new T.BoxGeometry(.24,.1,.2),mat(0xfff6ee,.4),0,.44,0);cm(new T.CylinderGeometry(.15,.17,.16,24),gold,0,.21,.2,Math.PI/2);cm(new T.CylinderGeometry(.12,.12,.18,24),chocoMat(),0,.21,.21,Math.PI/2);cm(new T.CylinderGeometry(.05,.05,.05,14),mat(COL.berry,.3),.2,.42,0);c.position.set(.85,1.39,.35);c.rotation.y=-.3;c.scale.setScalar(1.15);g.add(c);
  updates.push((dt,t)=>{if(K.visible)hang.forEach((h,i)=>{h.rotation.z=Math.sin(t*1.5+i*1.3)*.07;h.rotation.y=Math.sin(t*.9+i*2)*.22;});});
}
