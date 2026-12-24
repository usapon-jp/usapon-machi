// 花だん・窓辺の 花（イースター）。クリスマスローズの かわりに、チューリップ・ひなぎく・カップの花の 小さな花たば
import {T,seeded} from './kit.js';
import {bloomGeo} from './field.js';
export function springFlowers(){
  const make=(kind,cols,seed)=>{const g=bloomGeo(kind),p=g.attributes.position,c=g.attributes.color,d=g.attributes.dye,n=g.attributes.normal,ix=g.index,R=seeded(seed),P=[],C=[],N=[],v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),k=new T.Color();
    for(let f=0;f<5;f++){const a=f*1.2566+R()*.5,r=f?.16+R()*.08:0,s=1.05+R()*.45;k.set(cols[f%cols.length]);q.setFromEuler(new T.Euler(Math.sin(a)*.28*(f?1:0),R()*6,-Math.cos(a)*.28*(f?1:0)));
      for(let i=0;i<ix.count;i++){const j=ix.getX(i);v.fromBufferAttribute(p,j).multiplyScalar(s).applyQuaternion(q);P.push(v.x+Math.cos(a)*r,v.y,v.z+Math.sin(a)*r);w.fromBufferAttribute(n,j).applyQuaternion(q);N.push(w.x,Math.abs(w.y)+.35,w.z);const t=d.getX(j)>.5;C.push(c.getX(j)*(t?k.r:1),c.getY(j)*(t?k.g:1),c.getZ(j)*(t?k.b:1));}}
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));return o;};
  return {material:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0xffffff,emissiveIntensity:.04}),plants:[make('tulip',[0xff8fb0,0xffd45e,0xffffff,0xffa98a],3),make('daisy',[0xffffff,0xffc3d6,0xfff0a8],8),make('cup',[0xc3aaf5,0xff9dbb,0x9fd4ff],5)]};
}
