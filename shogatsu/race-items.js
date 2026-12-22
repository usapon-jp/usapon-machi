// レースの空に うかぶもの: しめなわの輪・ぽち袋・小判。星と磁石は クリスマスの ほうきゲームと おなじ。
import * as T from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';
import {treasures} from '../xmas-test/flight-treasures.js';

const RED=0xd8323a,WHITE=0xfff8ea,GOLD=0xffbf2e,DEEP=0xc07a16,STRAW=[0xe9c77c,0xd9b160,0xf0d594],LEAF=0x2f8a55,ORANGE=0xf58a1f;

// finish は 光りかた（treasures の材質が つかう）
function shape(build){
  const parts=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();
  build((geometry,color,[x,y,z]=[0,0,0],[sx,sy,sz]=[1,1,1],[rx,ry,rz]=[0,0,0],shine=.3)=>{
    const g=geometry.index?geometry.toNonIndexed():geometry.clone(),n=g.attributes.position.count;
    for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal')g.deleteAttribute(name);
    g.applyMatrix4(m.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),new T.Vector3(sx,sy,sz)));
    c.set(color);
    const colors=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.setAttribute('finish',new T.BufferAttribute(new Float32Array(n).fill(shine),1));
    parts.push(g);
  });
  const whole=mergeGeometries(parts);parts.forEach(g=>g.dispose());return whole;
}

class Twist extends T.Curve{
  constructor(phase){super();this.phase=phase;}
  getPoint(t,out=new T.Vector3()){
    const a=t*Math.PI*2,b=a*17+this.phase,r=1.77+Math.cos(b)*.12;
    return out.set(Math.sin(a)*r,Math.cos(a)*r,Math.sin(b)*.12);
  }
}
// ギザギザの 紙（しで）
function shide(){
  const s=new T.Shape(),w=.17,h=.2;
  s.moveTo(0,0);
  for(let i=0;i<3;i++){s.lineTo(i*w*.55,-i*h);s.lineTo(i*w*.55,-(i+1)*h);}
  s.lineTo(2*w*.55+w,-3*h);
  for(let i=2;i>=0;i--){s.lineTo(i*w*.55+w,-(i+1)*h+.0);s.lineTo(i*w*.55+w,-i*h);}
  s.closePath();
  return new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});
}
const ring=()=>shape(add=>{
  for(let i=0;i<3;i++)add(new T.TubeGeometry(new Twist(i*Math.PI*2/3),204,.115,6,true),STRAW[i],undefined,undefined,undefined,.12);
  const at=(deg,r,z=0)=>{const a=deg*Math.PI/180;return [Math.sin(a)*r,Math.cos(a)*r,z];};
  // 紅白の おび
  for(const deg of [48,132,228,312])for(const [k,color] of [[-4,RED],[0,WHITE],[4,RED]])
    add(new T.TorusGeometry(.255,.05,7,18),color,at(deg+k,1.77),undefined,[Math.PI/2,0,-(deg+k)*Math.PI/180+Math.PI/2,'ZYX'],.4);
  const paper=shide();
  for(const deg of [155,180,205])add(paper,WHITE,[at(deg,1.94)[0]-.12,at(deg,1.94)[1],.05],undefined,undefined,.35);
  // 上の かざり: 葉・だいだい・水引
  const ball=new T.SphereGeometry(1,16,11);
  for(const s of [-1,1])for(const [a,l] of [[1.15,.5],[.72,.44]])add(ball,LEAF,[s*Math.sin(a)*.42,1.86+Math.cos(a)*.34,.12],[.12,l,.05],[0,0,-s*a],.25);
  add(ball,ORANGE,[0,1.95,.26],[.27,.25,.25],undefined,.75);
  add(ball,LEAF,[0,2.2,.27],[.09,.035,.09],undefined,.2);
  for(const s of [-1,1])for(const [r,color] of [[.25,RED],[.19,WHITE]])
    add(new T.TorusGeometry(r,.032,7,26),color,[s*.30,1.67,.3],[1.2,.72,1],[0,0,s*.42],.75);
  add(ball,GOLD,[0,1.68,.33],[.085,.085,.07],undefined,.95);
});

const slab=(w,h,d,r)=>{
  const s=new T.Shape(),x=w/2,y=h/2;
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
  s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:5});
  g.translate(0,0,-d/2);return g;
};
const envelope=()=>shape(add=>{
  const ball=new T.SphereGeometry(1,16,10);
  add(slab(.72,1.02,.09,.06),RED,undefined,undefined,undefined,.45);
  add(slab(.74,.24,.12,.04),0xb8222f,[0,.41,0],undefined,undefined,.4);
  add(slab(.17,1.03,.105,.01),WHITE,[-.2,0,0],undefined,undefined,.3);
  for(const face of [-1,1]){
    // うさぎの しるしと 金の水引
    add(ball,WHITE,[.12,-.27,face*.07],[.125,.115,.02],undefined,.2);
    for(const s of [-1,1])add(ball,WHITE,[.12+s*.06,-.11,face*.07],[.036,.105,.02],[0,0,-s*.14],.2);
    for(const s of [-1,1])add(new T.TorusGeometry(.125,.024,7,22),GOLD,[s*.135,.13,face*.085],[1.2,.75,1],[0,0,s*.35],.95);
    add(ball,GOLD,[0,.13,face*.095],[.05,.05,.035],undefined,.95);
  }
});
const koban=()=>shape(add=>{
  const disc=new T.CylinderGeometry(1,1,.11,40),rim=new T.TorusGeometry(1,.045,8,44),line=new T.BoxGeometry(1,1,1);
  add(disc,GOLD,undefined,[.46,1,.64],[Math.PI/2,0,0],.95);
  for(const face of [-1,1]){
    add(rim,0xffdc6b,[0,0,face*.05],[.44,.615,.7],undefined,1.05);
    for(let i=-4;i<=4;i++){const y=i*.115,w=.8*Math.sqrt(Math.max(.05,1-(y/.62)**2));if(Math.abs(i)>1)add(line,DEEP,[0,y,face*.058],[w*.72,.018,.012],undefined,.4);}
    add(new T.TorusGeometry(.115,.02,7,24),DEEP,[0,0,face*.06],undefined,undefined,.5);
    for(const s of [-1,1])add(new T.SphereGeometry(1,10,8),DEEP,[s*.045,.025,face*.06],[.022,.055,.014],undefined,.4);
  }
});

export function raceItems(){
  const base=treasures(),shapes={ring:ring(),gift:envelope(),gold:koban()};
  const material=base.create('star').material;
  return {
    create:kind=>shapes[kind]?new T.Mesh(shapes[kind],material):base.create(kind),
    wrap(mesh,gold){mesh.geometry=gold?shapes.gold:shapes.gift;},
    dispose(){base.dispose();for(const g of Object.values(shapes))g.dispose();}
  };
}
