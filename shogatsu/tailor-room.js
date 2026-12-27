// お正月の 仕立て屋さん: 店員さんの 紅白の装いと 梅の髪かざり、お店の中の お正月飾り。
// tailor-shop.js が お正月のときだけ よむ。クリスマスの村では つかわない。
import * as T from 'three';
import {SHIDE,kit,placeProp,twistedRope} from './shrine.js';

const RED=0xc93b36,WHITE=0xfaf4e8,PINK=0xf2a3ab,GOLD=0xe0ad45,STRAW=0xd9bd80,TAU=Math.PI*2;
export const APRON=[188,52,50],SCARF=[1.7,1.5,1.25];
const DOT=new T.SphereGeometry(1,12,8);

export function plum(k,x,y,z,r,color){
  for(let i=0;i<5;i++){const a=i*TAU/5+Math.PI/2;k.add(DOT,color,x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,z,{sx:r*.48,sy:r*.48,sz:r*.2});}
  k.add(DOT,0xf6cf5d,x,y,z+r*.16,{sx:r*.22,sy:r*.22,sz:r*.16});
}
// 頭の横につける 梅の髪かざり（モデルの座標。正面は +z）
export function hairFlower(){
  const k=kit();
  plum(k,0,0,0,.155,RED);plum(k,.15,-.13,-.03,.105,WHITE);plum(k,-.15,.09,-.02,.085,PINK);
  for(const [x,n] of [[.10,3],[.19,4]])for(let i=0;i<n;i++)k.add(DOT,i%2?WHITE:GOLD,x,-.25-i*.055,-.02,{sx:.026,sy:.026,sz:.026});
  const mesh=k.build();mesh.name='Plum hair ornament';return mesh;
}
// 仕立て屋さんで買える おそろいの 梅かざり（ピヨの座標。頭の骨につける）
export function pairedFlower(){
  const flower=hairFlower(),holder=new T.Group();
  flower.position.set(.215,.895,.215);flower.rotation.set(-.42,.60,.12);flower.scale.setScalar(.64);
  holder.add(flower);return holder;
}
// 麻の葉もよう（扉と 反物）
export function hempLeaf(g,n){
  g.fillStyle='#a8323a';g.fillRect(0,0,n,n);
  g.strokeStyle='#f4dcb8';g.lineWidth=2.2;g.beginPath();
  const line=(a,b,c,d)=>{g.moveTo(a*n,b*n);g.lineTo(c*n,d*n);};
  // 1まいの中に ひし形が ちょうど くりかえす
  for(const ox of [-.5,0,.5,1])for(const oy of [-.5,0,.5,1]){
    if((ox*2+oy*2)%2)continue;
    const cx=ox+.5,cy=oy+.5;
    for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
      line(cx,cy,cx+sx*.5,cy+sy*.5);
      line(cx+sx*.34,cy+sy*.16,cx,cy);line(cx+sx*.34,cy+sy*.16,cx+sx*.5,cy+sy*.5);line(cx+sx*.34,cy+sy*.16,cx+sx*.5,cy);
      line(cx+sx*.16,cy+sy*.34,cx,cy);line(cx+sx*.16,cy+sy*.34,cx+sx*.5,cy+sy*.5);line(cx+sx*.16,cy+sy*.34,cx,cy+sy*.5);
    }
  }
  g.stroke();
}

// walls = [入口, 左, 右, おく]。壁の飾りは壁の子にして、壁と いっしょに かくれるようにする
export function decorateRoom({scene,walls,halfW,halfD,height,stopAt}){
  const back=walls[3],left=walls[1],ok=error=>console.warn('お正月飾り',error);
  // おくの壁: 紅白の幕（壁の子の座標では 部屋のなかが -z）
  const w=kit(),n=22,step=(halfW*2-.24)/n;
  for(let i=0;i<n;i++)w.box(i%2?RED:WHITE,-halfW+.12+step*(i+.5),height-.215,-.098+.010*Math.sin(i*1.9),step+.002,.25,.022);
  w.box(0x4a3a6e,0,height-.088,-.105,halfW*2-.2,.022,.03);
  back.add(w.build());
  // 入口の扉の上: しめ縄
  const s=kit(),half=.52;
  s.add(twistedRope([-half,0,0],[half,0,0],.07,.018,.040,8),STRAW);
  for(const x of [-.30,-.02,.26])s.add(SHIDE,0xfffdf8,x,-.075,-.02,{sx:.42,sy:.42,sz:.42});
  const rope=s.build(),doorX=walls[0].userData.doorX??0;rope.position.set(doorX,walls[0].userData.doorTop,-.15);walls[0].add(rope);
  // すみの つぼに もち花
  const px=-halfW+.34,pz=-halfD+.36,m=kit();
  m.add(new T.LatheGeometry([[0,0],[.10,0],[.155,.10],[.16,.22],[.10,.36],[.075,.41],[.095,.45]].map(p=>new T.Vector2(...p)),20),0x3f5f86,px,0,pz);
  m.add(new T.TorusGeometry(.158,.012,6,24),WHITE,px,.19,pz,{rx:Math.PI/2});
  for(let i=0;i<6;i++){
    const a=-.35+i*.45,r=.34+.10*(i%2),dx=Math.sin(a+.3),dz=Math.cos(a+.3);
    const top=1.36-.10*(i%3),curve=new T.CubicBezierCurve3(new T.Vector3(px,.40,pz),new T.Vector3(px+dx*.03,top+.12,pz+dz*.03),
      new T.Vector3(px+dx*r*.8,top+.16,pz+dz*r*.8),new T.Vector3(px+dx*r,top-.42,pz+dz*r));
    m.add(new T.TubeGeometry(curve,14,.008,4),0x7a4b38);
    for(let j=0;j<8;j++){const p=curve.getPoint(.42+j*.08),size=.032+.008*((i+j)%3===0);m.add(DOT,[WHITE,PINK,WHITE,0xe26468][(i+j)%4],p.x,p.y,p.z,{sx:size,sy:size*.92,sz:size});}
  }
  scene.add(m.build());stopAt(px,pz,.36,.36);
  // たなの上に 鏡もち、カウンターに だるま、壁に 凧と 羽子板
  placeProp(scene,'kagamimochi',{x:-1.06,y:1.645,z:-1.60,height:.30}).catch(ok);
  placeProp(scene,'daruma',{x:1.42,y:.70,z:.13,height:.19,yaw:-.45}).catch(ok);
  placeProp(left,'usagi-kite',{x:-.62,y:.98,z:-.13,height:.52,yaw:Math.PI}).catch(ok);
}
