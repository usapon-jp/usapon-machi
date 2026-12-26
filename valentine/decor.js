// お城の かざり（Geminiのデザイン画をもとに）。1部屋ぶんを まとめて1つの形にして、軽く描く
import {T,COL,merge,tint,mat,paint,chocoMat,heartGeo,berryGeo,berryMat,swirlGeo,seeded,lerp} from './kit.js';
const TAU=Math.PI*2,M=new T.Matrix4(),Eu=new T.Euler(),Qt=new T.Quaternion();
const WOOD=0x7b3a22,STONE=0xf3dcc2,PINK=0xf08fa6;
const at=(g,x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1)=>g.applyMatrix4(M.compose(new T.Vector3(x,y,z),Qt.setFromEuler(Eu.set(rx,ry,rz,'YXZ')),new T.Vector3(s,s,s)));
// 壁の位置に まとめて置くための 入れもの
export function pile(){const L={paint:[],gold:[],copper:[],choc:[],berry:[]};return {L,add:(g,color,...p)=>{L.paint.push(tint(at(g,...p),color));},metal:(kind,g,...p)=>{L[kind].push(at(g,...p));},
  build(parent){const m={paint:paint(.6,{side:T.DoubleSide}),gold:mat(COL.gold,.24,{metalness:.75}),copper:mat(0xd6774a,.22,{metalness:.8,side:T.DoubleSide}),choc:chocoMat(),berry:berryMat({seeds:false})};for(const k in L)if(L[k].length)parent.add(new T.Mesh(merge(L[k]),m[k]));}};}
function swag(w,drop=.95){ // たれた布
  const U=26,V=12,p=[],ix=[];for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const u=i/U*2-1,v=j/V,b=1-u*u,top=-.3*drop*b,low=-.22-drop*(.12+.88*b);p.push(u*w/2,lerp(top,low,v),.05+.16*b*Math.sin(v*Math.PI)+.055*Math.cos(v*Math.PI*7)*(.35+b));}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;ix.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;}
function scallop(w,r=.34,h=.4,d=.08){const n=Math.max(1,Math.round(w/(r*2))),q=w/n/2,s=new T.Shape();s.moveTo(-w/2,h);s.lineTo(-w/2,0);for(let i=0;i<n;i++)s.absarc(-w/2+q*(2*i+1),0,q,Math.PI,TAU,false);s.lineTo(w/2,h);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});}
const arch=(P,a,b,t)=>{P.moveTo(-a,b);P.lineTo(-a,t);P.absarc(0,t,a,Math.PI,0,true);P.lineTo(a,b);P.lineTo(-a,b);return P;};
let skyT;function sky(){if(skyT)return skyT;const c=document.createElement('canvas');c.width=256;c.height=384;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,384);g.addColorStop(0,'#9fd0ee');g.addColorStop(.55,'#ffe1d6');g.addColorStop(1,'#ffc6b4');x.fillStyle=g;x.fillRect(0,0,256,384);
  x.fillStyle='#fffaf3';for(const [a,b,r] of [[50,110,20],[74,102,27],[103,112,19],[176,176,17],[199,168,23],[223,177,16]]){x.beginPath();x.arc(a,b,r,0,TAU);x.fill();}
  x.fillStyle='#d99aa2';for(const [a,w,h] of [[64,34,150],[104,26,110],[186,30,128]]){x.fillRect(a-w/2,384-h,w,h);x.beginPath();x.moveTo(a-w*.72,384-h);x.lineTo(a,384-h-w*1.5);x.lineTo(a+w*.72,384-h);x.fill();}x.fillStyle='#a9c48b';x.beginPath();x.ellipse(70,392,130,54,0,0,TAU);x.ellipse(210,396,110,44,0,0,TAU);x.fill();
  skyT=new T.CanvasTexture(c);skyT.colorSpace=T.SRGBColorSpace;return skyT;}
function windowAt(P,parent,x,y,z,ry,w=2,h=3){ // 石わくの 窓。y=窓の下
  const a=w/2,t=h-a,s=arch(new T.Shape(),a+.3,-.12,t);s.holes.push(arch(new T.Path(),a,.1,t));const n=[Math.sin(ry),Math.cos(ry)];
  P.add(new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:16}),STONE,x,y,z,ry);
  P.add(new T.BoxGeometry(w+1,.2,.55),STONE,x+n[0]*.2,y-.12,z+n[1]*.2,ry);
  const off=(u,v,d)=>[x+Math.cos(ry)*u+n[0]*d,y+v,z-Math.sin(ry)*u+n[1]*d];
  P.add(new T.BoxGeometry(.09,h,.09),WOOD,...off(0,h/2,.1),ry);for(const v of [t*.5,t])P.add(new T.BoxGeometry(w,.09,.09),WOOD,...off(0,v,.1),ry);
  const g=new T.ShapeGeometry(arch(new T.Shape(),a+.05,0,t),16),q=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<q.count;i++)uv.setXY(i,q.getX(i)/(w+.1)+.5,q.getY(i)/(h+.05));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:sky(),toneMapped:false}));m.position.set(x+n[0]*.04,y,z+n[1]*.04);m.rotation.y=ry;parent.add(m);}
export function bowGeo(P,color,x,y,z,ry,s=1){for(const k of [-1,1]){const g=new T.SphereGeometry(.5,12,8);g.scale(.62,.42,.26);g.rotateZ(k*.34);g.translate(k*.28,0,0);P.add(g,color,x,y,z,ry,0,0,s);const t=new T.ConeGeometry(.15,.6,6);t.scale(1,1,.35);t.rotateZ(k*.4);t.translate(k*.17,-.34,-.03);P.add(t,color,x,y,z,ry,0,0,s);}const c=new T.SphereGeometry(.14,10,8);P.add(c,color,x,y,z,ry,0,0,s);}
const bowl=(r=.8)=>new T.LatheGeometry([[.3,0],[.34,.08],[.2,.18],[.24,.34],[.72,.55],[1,.9],[1.04,.96],[.96,.95],[.68,.62],[0,.5]].map(a=>new T.Vector2(a[0]*r,a[1]*r)),36);
function stripe(g,a,b,n=10){const p=g.attributes.position,c=new Float32Array(p.count*3),A=new T.Color(a),B=new T.Color(b);for(let i=0;i<p.count;i++){const k=Math.floor((Math.atan2(p.getX(i),p.getZ(i))/TAU+1)*n*2+.01)%2?A:B;c.set([k.r,k.g,k.b],i*3);}g.setAttribute('color',new T.BufferAttribute(c,3));return g;}
const SWEET=[0xffc3d0,0xfff0dc,0xe8456a,0xc9b0ec,0xaee0cb,0xffd98a];
function candyBowl(P,x,y,z,r,R){P.L.paint.push(at(stripe(bowl(r),0xfff2df,PINK),x,y,z));for(let i=0;i<34;i++){const a=R()*TAU,k=Math.sqrt(R())*.8*r,q=new T.SphereGeometry(.17*r,10,8);q.scale(1,.82,1);const p=[x+Math.cos(a)*k,y+r*(.86+.5*(1-(k/r)**2)*R()),z+Math.sin(a)*k];if(i%3)P.add(q,SWEET[i%6],...p);else P.metal('choc',q,...p);}}

export function decorShop(K,{KW,KZ,KH}){
  const C=pile(),side=[[0,-1],[-1,0],[1,0]].map(d=>({d,P:pile(),g:new T.Group()}));let P=C;const R=seeded(5),BZ=-KZ+.05;
  // 天井ぎわの レースと 布
  for(const [q,w,x,z,ry] of [[0,KW*2,0,-KZ+.03,0],[1,KZ*2,-KW+.03,0,Math.PI/2],[2,KZ*2,KW-.03,0,-Math.PI/2]]){P=side[q].P;const n=[Math.sin(ry),Math.cos(ry)];P.add(scallop(w,.42,.55),0xfff4e6,x,KH-.62,z,ry);P.add(scallop(w,.42,.5),PINK,x+n[0]*.09,KH-.44,z+n[1]*.09,ry);
    const c=Math.round(w/3.8),W=w/c;for(let i=0;i<c;i++){const u=-w/2+W*(i+.5);P.add(swag(W-.1,.62),0xf6a9b8,x+Math.cos(ry)*u+n[0]*.1,KH-1.02,z-Math.sin(ry)*u+n[1]*.1,ry);if(i)bowGeo(P,COL.rose,x+Math.cos(ry)*(u-W/2)+n[0]*.24,KH-1.08,z-Math.sin(ry)*(u-W/2)+n[1]*.24,ry,.62);}}
  for(const x of [-7.7,-1.75,1])windowAt(side[0].P,side[0].g,x,2.75,BZ,0,1.75,2.95);for(const z of [-3.6,2.9])windowAt(side[1].P,side[1].g,-KW+.05,2.75,z,Math.PI/2,2,2.95);for(const z of [.6,4.2])windowAt(side[2].P,side[2].g,KW-.05,2.75,z,-Math.PI/2,2,2.95);
  P=C;
  // 天井の はりを ささえる 木
  for(let i=-2;i<=2;i++)P.add(new T.TorusGeometry(1.5,.15,6,12,Math.PI/2),WOOD,i*3.8,KH-1.9,-KZ+1.75,Math.PI/2);
  // おくの 台: ハートの型・びん・いちご
  P.add(new T.BoxGeometry(4.6,1.1,1),0x9a5030,-.1,.56,-KZ+.6);P.add(new T.BoxGeometry(4.9,.14,1.15),0xfff0dc,-.1,1.17,-KZ+.6);for(let i=0;i<4;i++){P.add(new T.BoxGeometry(.95,.72,.06),0xb0683f,-1.75+i*1.1,.6,-KZ+1.12);P.metal('gold',new T.SphereGeometry(.06,8,6),-1.75+i*1.1,.6,-KZ+1.19);}
  P.add(new T.BoxGeometry(1.5,.09,.8),0xb9bcc6,.1,1.29,-KZ+.62);for(let i=0;i<8;i++)P.metal('choc',heartGeo(.27,.4,6),-.42+(i%4)*.35,1.37,-KZ+.45+(i>>2)*.35,0,-Math.PI/2);
  P.L.paint.push(at(stripe(bowl(.62),0xfff2df,0xe8a0b0),1.45,1.24,-KZ+.65));for(let i=0;i<9;i++){const a=i*2.4,k=i?.3:0;P.metal('berry',berryGeo().clone(),1.45+Math.cos(a)*k,1.86+(i?0:.2),-KZ+.65+Math.sin(a)*k,a,.3,0,.42);}
  const glassM=new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.26,roughness:.05,clearcoat:1,depthWrite:false}),jars=[];
  for(let j=0;j<3;j++){const x=-2.05+j*.56,h=[.9,.72,.82][j];const g=new T.CylinderGeometry(.24,.24,h,18);jars.push(at(g,x,1.24+h/2,-KZ+.55));P.add(new T.CylinderGeometry(.2,.2,.09,16),WOOD,x,1.28+h,-KZ+.55);for(let i=0;i<14;i++){const a=R()*TAU;P.add(new T.SphereGeometry(.085,8,6),SWEET[(i+j*2)%6],x+Math.cos(a)*.13*R(),1.33+i/14*h*.75,-KZ+.55+Math.sin(a)*.13);}}
  K.add(new T.Mesh(merge(jars),glassM));
  // 銅のおなべの かまど
  const BR=[0xc06a4e,0xb25c44,0xcf7d5c,0xa85540];for(let r=0;r<3;r++)for(let i=0;i<8;i++){P.add(new T.BoxGeometry(.12,.25,.6),BR[(i*3+r)%4],-6.96,.15+r*.28,.55+i*.68+(r%2?.12:-.1));}P.add(new T.BoxGeometry(1.95,.82,5.5),0x7d4338,-8,.42,2.95);P.add(new T.BoxGeometry(2.25,.12,5.75),0x5b4a4e,-7.95,.88,2.95);
  const fire=[];for(const z of [1.6,4.3]){const s=arch(new T.Shape(),.46,0,.18);P.metal('copper',new T.ExtrudeGeometry(arch(new T.Shape(),.56,0,.18),{depth:.05,bevelEnabled:false}),-6.9,.08,z,Math.PI/2);const f=new T.Mesh(new T.ShapeGeometry(s,12),new T.MeshBasicMaterial({color:0xff9a3c,toneMapped:false}));f.position.set(-6.83,.09,z);f.rotation.y=Math.PI/2;K.add(f);fire.push(f);}
  // 右の壁の おたま
  P=side[2].P;  P.metal('copper',new T.CylinderGeometry(.045,.045,2.7,8),KW-.22,5,-2.6,0,Math.PI/2);for(let i=0;i<5;i++){const z=-3.6+i*.5,l=.75+(i%3)*.14;P.metal('copper',new T.CylinderGeometry(.03,.03,l,6),KW-.25,5-l/2,z);const b=new T.SphereGeometry(.17+(i%2)*.05,14,8,0,TAU,Math.PI/2,Math.PI/2);P.metal('copper',b,KW-.32,5-l,z,0,0,.5);}
  // まるい じゅうたん
  P=C;  const rug=[[3,0xfff0df,24],[2.72,0xf6a9b8,0],[2.1,0xfff0df,0],[1.95,0xe8708a,0]];rug.forEach(([r,c,n],i)=>{const g=n?(()=>{const s=new T.Shape();for(let k=0;k<n;k++)s.absarc(Math.cos((k+.5)/n*TAU)*r,Math.sin((k+.5)/n*TAU)*r,r*Math.PI/n,(k+.5)/n*TAU-Math.PI/2,(k+.5)/n*TAU+Math.PI/2,false);return new T.ShapeGeometry(s,5);})():new T.CircleGeometry(r,48);P.add(g,c,-1.2,.012+i*.006,2.6,0,-Math.PI/2);});
  {const h=new T.ShapeGeometry((()=>{const s=new T.Shape();s.moveTo(0,-1);s.bezierCurveTo(-.4,-.6,-1.1,-.1,-1.05,.42);s.bezierCurveTo(-1,.98,-.28,1.05,0,.52);s.bezierCurveTo(.28,1.05,1,.98,1.05,.42);s.bezierCurveTo(1.1,-.1,.4,-.6,0,-1);return s;})(),14);P.add(h,0xfff0df,-1.2,.04,2.6,0,-Math.PI/2,0,1.2);}
  C.build(K);for(const q of side){q.P.build(q.g);K.add(q.g);}
  // カメラが 壁の外に出たら、その壁の かざりは かくす
  return (t,cam)=>{for(const {d,g} of side)g.visible=d[0]*cam.x<KW-.3&&d[1]*cam.z<KZ-.3;fire.forEach((f,i)=>f.material.color.setRGB(1,.2+.07*Math.sin(t*9+i*2)+.04*Math.sin(t*23+i),.02));};
}

export function decorTower(Q,{QR,QH}){
  const C=pile(),R=seeded(12),N=12,parts=[];
  for(let i=0;i<N;i++){const P=pile(),g=new T.Group(),a=(i+.5)/N*TAU,r=QR-.22,x=Math.sin(a)*r,z=Math.cos(a)*r;P.add(new T.CylinderGeometry(.3,.34,QH-.6,14),STONE,x,QH/2,z);for(const y of [.35,5.75,6.35,QH-.7])P.metal('gold',new T.TorusGeometry(.38,.08,8,20),x,y,z,0,Math.PI/2);P.add(new T.CylinderGeometry(.52,.36,.5,14),STONE,x,QH-.35,z);
    P.add(new T.BoxGeometry(.3,.34,7),WOOD,Math.sin(a)*4.75,QH+1.72,Math.cos(a)*4.75,a,.52);
    const b=(i+1)/N*TAU,W=2*(QR-.42)*Math.sin(Math.PI/N)-.35,c=(QR-.42)*Math.cos(Math.PI/N);for(const [y,d,col] of [[QH-.75,.95,0xf6a9b8],[6.15,.7,PINK]])P.add(swag(W,d),col,Math.sin(b)*c,y,Math.cos(b)*c,b+Math.PI);
    bowGeo(P,COL.rose,Math.sin(a)*(QR-.72),6.05,Math.cos(a)*(QR-.72),a+Math.PI,.55);
    if(i%2)windowAt(P,g,Math.sin(b)*(QR-.22),2.5,Math.cos(b)*(QR-.22),b+Math.PI,1.5,2.8);P.build(g);Q.add(g);const m=a+TAU/N/4;parts.push({g,x:Math.sin(m),z:Math.cos(m)});}
  const P=C;
  // おかしの鉢・金貨のつみ重ね・ボンボンのタワー
  candyBowl(P,-4.7,0,-1.15,.95,R);candyBowl(P,4.75,0,-1.1,.95,R);
  for(const [x,z,n] of [[-1.95,-.75,7],[-2.35,-1.25,4],[1.95,-.8,5],[2.35,-1.3,9],[1.75,-.25,2]])for(let i=0;i<n;i++)P.metal('gold',new T.CylinderGeometry(.27,.27,.075,18),x+(R()-.5)*.07,.05+i*.083,z+(R()-.5)*.07);
  for(const k of [-1,1]){const x=k*2.35,z=-3.9;P.metal('gold',new T.CylinderGeometry(.07,.12,3.1,10),x,1.55,z);[[1,1.3],[.76,2.1],[.5,2.85]].forEach(([r,y],j)=>{P.add(new T.CylinderGeometry(r,r*.94,.09,28),0xfff2e2,x,y,z);P.metal('gold',new T.TorusGeometry(r,.04,6,32),x,y,z,0,Math.PI/2);const n=Math.round(r*9);for(let i=0;i<n;i++){const a=i/n*TAU,q=[x+Math.cos(a)*r*.76,y+.19,z+Math.sin(a)*r*.76];if(i%2)P.add(swirlGeo(.17,.27,1.4,14,7),SWEET[(i+j)%6],q[0],q[1]-.13,q[2]);else P.metal('choc',new T.SphereGeometry(.17,12,8),...q);}});P.add(heartGeo(.42,.45,8),COL.rose,x,3.35,z);}
  P.build(Q);return cam=>{const out=Math.hypot(cam.x,cam.z);for(const p of parts)p.g.visible=out<QR-1.2||p.x*cam.x+p.z*cam.z<out*.35;};
}

export function decorHall(H,{W,FZ,TOPY,CEIL,BZ}){
  const P=pile(),x=W-3.36,z0=1.4,n=5,w=(FZ-.4-z0)/n;
  for(const k of [-1,1]){for(let i=0;i<n;i++){const z=z0+w*(i+.5);P.add(swag(w-.08,.95),0xf6a9b8,k*x,TOPY-.42,z,-k*Math.PI/2);if(i)bowGeo(P,COL.rose,k*(x-.2),TOPY-.5,z-w/2,-k*Math.PI/2,.85);}
    const L=FZ-BZ,m=7,q=L/m;for(let i=0;i<m;i++)P.add(swag(q-.1,1.3),0xffc4cd,k*(W-.42),CEIL-1.15,BZ+q*(i+.5),-k*Math.PI/2);}
  const m=6,q=W*2/m;for(let i=0;i<m;i++)P.add(swag(q-.1,1.3),0xffc4cd,-W+q*(i+.5),CEIL-1.15,BZ+.2,0);
  P.build(H);
}
