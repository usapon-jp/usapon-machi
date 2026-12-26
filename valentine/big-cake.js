// 広場の 4だんケーキ。下から チョコスポンジ・いちごクリーム・ホワイトチョコ・ビターチョコ。てっぺんは ハートと ふたりの ピヨ
import {T,COL,tint,mat,paint,chocoMat,heartGeo,berryGeo,berryMat,swirlGeo,seeded,makePiyo,glowTex,clamp,lerp} from './kit.js';
import {pile,bowGeo} from './decor.js';
import {plate} from './art.js';
const TAU=Math.PI*2,CREAM=0xfff0dc,PINK=0xf58fa8,SPONGE=0xc98a4e,DARK=0x6b3219;
export const TIERS=[{r:1.98,h:1.72},{r:1.5,h:1.5},{r:1.08,h:1.28},{r:.72,h:1.02}];
export const CAKE_H=TIERS.reduce((a,t)=>a+t.h,0);
// 段の胴: bands=[[高さの割合, 色]…] を 下から
function body(r,h,bands){
  const N=54,V=20,p=[],c=[],ix=[],k=new T.Color();
  for(let j=0;j<=V;j++){const v=j/V,e=Math.min(1,Math.min(v,1-v)*h/.1),q=1-(1-Math.sqrt(1-(1-e)**2))*.07/r;let i0=0;while(i0<bands.length-1&&v>bands[i0][0])i0++;
    for(let i=0;i<=N;i++){const a=i/N*TAU,w=1+.006*Math.sin(a*5+v*7)+.004*Math.sin(a*11-v*13);p.push(Math.cos(a)*r*q*w,v*h,Math.sin(a)*r*q*w);k.set(bands[i0][1]).multiplyScalar(.95+.06*Math.sin(a*37+j*5.3));c.push(k.r,k.g,k.b);}}
  for(let j=0;j<V;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;ix.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g;}
// とろりと たれた チョコ・クリーム。上のふた＋ふちの まるみ＋たれ
function drip(r,n,min,max,R,th=.075){
  const N=n*9,D=[],p=[],ix=[];for(let i=0;i<n;i++)D.push({l:lerp(min,max,R()),w:lerp(.5,.68,R()),o:(R()-.5)*.2});
  const len=a=>{let u=a/TAU*n,m=0;for(let k=-1;k<=1;k++){const i=Math.floor(u)+k,d=D[(i+n)%n],x=(u-(i+.5+d.o))/d.w;if(Math.abs(x)<1)m+=((d.l-min*.55)*Math.pow(.5+.5*Math.cos(x*Math.PI),.62))**2.5;}return min*.55+Math.pow(m,.4);};
  const prof=l=>[[0,th],[.55,th],[.9,th],[1-.04/r,th*.92],[1+.35*th/r,th*.6],[1+.8*th/r,0],[1+th/r,-l*.3],[1+th*.86/r,-l*.62],[1+th*1.12/r,-l*.86],[1+th*.95/r,-l*.96],[1+th*.4/r,-l-.01],[1-.03/r,-l*.97]];
  const W=12;for(let i=0;i<=N;i++){const a=i/N*TAU;for(const [q,y] of prof(len(i===N?0:a)))p.push(Math.cos(a)*r*q,y,Math.sin(a)*r*q);}
  for(let i=0;i<N;i++)for(let j=0;j<W-1;j++){const a=i*W+j,b=a+W;ix.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;}
export function bigCake(){
  const root=new T.Group(),P=pile(),R=seeded(29),berries=[],swirls=[],pearls=[],truffles=[],flames=[];
  const ring=(n,r,f,o=0)=>{for(let i=0;i<n;i++){const a=(i+o)/n*TAU;f(Math.sin(a)*r,Math.cos(a)*r,a,i);}};
  const Y=[0];TIERS.forEach((t,i)=>Y.push(Y[i]+t.h));
  const B=[[[.2,DARK],[.27,CREAM],[.47,SPONGE],[.54,CREAM],[.76,DARK],[1,DARK]],[[.3,PINK],[.37,CREAM],[1,PINK]],[[1,0xfff3e2]],[[.42,0x70351c],[.52,PINK],[1,0x70351c]]];
  TIERS.forEach((t,i)=>P.L.paint.push(body(t.r,t.h,B[i]).translate(0,Y[i],0)));
  const cap=(i,g)=>g.translate(0,Y[i+1],0);
  const creamDrip=[tint(cap(0,drip(TIERS[0].r,17,.2,.5,R)),CREAM),tint(cap(2,drip(TIERS[2].r,12,.16,.42,R,.065)),0xf6829f)];P.L.paint.push(...creamDrip);
  P.L.choc.push(cap(1,drip(TIERS[1].r,14,.22,.62,R)));P.L.paint.push(tint(cap(3,drip(TIERS[3].r,9,.14,.36,R,.06)),CREAM));
  // 1だん目: リボンの かざり
  const sw=9;ring(sw,TIERS[0].r,(x,z,a,i)=>{const pts=[],r=TIERS[0].r+.05;for(const [dy,q,c] of [[0,.055,PINK],[-.09,.045,0xffb7c6]]){const l=[];for(let k=0;k<=12;k++){const u=k/12,b=a+u*TAU/sw;l.push(new T.Vector3(Math.sin(b)*r,1.02+dy-.34*Math.sin(u*Math.PI),Math.cos(b)*r));}P.add(new T.TubeGeometry(new T.CatmullRomCurve3(l),14,q,6),c);}
    bowGeo(P,COL.rose,Math.sin(a)*(r+.09),1.06,Math.cos(a)*(r+.09),a,.42);});
  // 2だん目: 金の ふちどりの ハートと 絵の プレート（正面）
  ring(10,TIERS[1].r+.03,(x,z,a,i)=>{if(i===0)return;P.add(heartGeo(.24,.4,6),i%2?0xfff4e4:COL.berry,x,Y[1]+.62,z,a);});
  // 3だん目: キルトの 金つぶ
  for(let j=0;j<3;j++)ring(16,TIERS[2].r+.012,(x,z)=>pearls.push([x,Y[2]+.26+j*.24,z,.034]),j%2?.5:0);
  for(const [i,q] of [[1,.05],[3,.045]])ring(Math.round(TIERS[i].r*TAU/.13),TIERS[i].r+.03,(x,z)=>pearls.push([x,Y[i]+.36,z,q*.8]));
  // しぼりクリーム: 段の つけ根
  [[1,20,.19],[2,17,.165],[3,14,.135]].forEach(([i,n,s])=>ring(n,TIERS[i].r+s*.55,(x,z,a,k)=>swirls.push([x,Y[i]+.05,z,s,i===2?(k%2?0xffffff:0xffc2cf):0xfff3e4,a])));
  // 段の上の ごちそう
  ring(12,(TIERS[0].r+TIERS[1].r)/2+.1,(x,z,a,i)=>{const y=Y[1]+.07;if(i%3===2){macaron(P,x,y+.13,z,a,[0xffb3c4,0xc9b0ec,0xaee0cb,0xffd98a][(i/3|0)%4]);}else{swirls.push([x,y,z,.2,0xfffaf0,a]);berries.push([x,y+.36,z,.42,a]);}},.5);
  ring(10,(TIERS[1].r+TIERS[2].r)/2+.1,(x,z,a,i)=>{const y=Y[2]+.07;if(i%2){P.L.paint.push(candle().translate(x,y,z));flames.push([x,y+.62,z]);}else{truffles.push([x,y+.13,z,.15]);pearls.push([x,y+.285,z,.035]);}},.5);
  ring(8,(TIERS[2].r+TIERS[3].r)/2+.1,(x,z,a,i)=>{const y=Y[3]+.06;swirls.push([x,y,z,.15,i%2?0xffc2cf:0xfffaf0,a]);if(i%2===0)berries.push([x,y+.27,z,.32,a]);},.5);
  const top=Y[4]+.05;ring(12,TIERS[3].r-.06,(x,z,a)=>swirls.push([x,top,z,.12,0xfffaf0,a]));
  P.build(root);
  const small=[],o=new T.Object3D(),put=(g,m,l,f)=>{const q=new T.InstancedMesh(g,m,l.length);l.forEach((e,i)=>{o.position.set(e[0],e[1],e[2]);o.rotation.set(0,0,0);o.scale.setScalar(e[3]);f?.(e,i);o.updateMatrix();q.setMatrixAt(i,o.matrix);if(e[4]!==undefined&&g!==BG)q.setColorAt(i,new T.Color(e[4]));});q.computeBoundingSphere();root.add(q);small.push(q);return q;};
  const BG=berryGeo();
  put(BG,berryMat(),berries,e=>{o.rotation.set(Math.PI+.12,e[4],.1);});
  put(swirlGeo(1,1.25,1.7,14,6),mat(0xffffff,.55),swirls,e=>{o.rotation.y=e[5];});
  put(new T.SphereGeometry(1,6,4),mat(COL.gold,.22,{metalness:.75,emissive:0x6b3d00,emissiveIntensity:.35}),pearls);
  put(new T.SphereGeometry(1,12,8),chocoMat(),truffles);
  // 正面の チョコプレート
  const pl=plate('',{w:.92,h:.72,d:.07});pl.position.set(0,Y[1]+.66,TIERS[1].r+.1);pl.rotation.x=-.05;root.add(pl);
  // てっぺん
  const heart=new T.Group();heart.add(new T.Mesh(heartGeo(.86,.62,14),mat(COL.berry,.12,{emissive:0x7a0a20,emissiveIntensity:.6})));const rim=new T.Mesh(heartGeo(.98,.24,14),mat(COL.gold,.2,{metalness:.7,emissive:0x6b3d00,emissiveIntensity:.4}));heart.add(rim);heart.position.set(0,top+1.12,-.2);root.add(heart);
  for(const k of [-1,1])makePiyo({height:.78,wear:k<0?'ribbon':'silk',lite:true}).then(p=>{p.root.position.set(k*.3,top,.2);p.root.rotation.y=-k*.3;p.wings(k<0?.2:.9,k<0?.9:.2);root.add(p.root);});
  // ろうそくの火（小さな 光のつぶ）
  const fm=[new T.SpriteMaterial({map:glowTex(),color:0xffa23c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),mat(0xffd976,.5,{emissive:0xffa020,emissiveIntensity:1.6})],fg=new T.SphereGeometry(.05,8,8);fg.scale(1,1.9,1);const fl=flames.map(([x,y,z])=>{const s=new T.Sprite(fm[0]),m=new T.Mesh(fg,fm[1]);s.scale.setScalar(.6);s.position.set(x,y+.05,z);m.position.set(x,y+.03,z);root.add(s,m);return {s,m};});
  return {root,update(t,d=0){for(const q of small)q.visible=d<42;heart.rotation.y=Math.sin(t*.8)*.5;heart.position.y=top+1.12+Math.sin(t*1.6)*.04;fl.forEach(({s,m},i)=>{const f=1+.12*Math.sin(t*9+i*2.1)+.07*Math.sin(t*17+i);m.scale.set(1,f,1);s.scale.setScalar(.6*f);});}};
}
function macaron(P,x,y,z,a,c){for(const k of [-1,1]){const g=new T.SphereGeometry(.2,16,8,0,TAU,0,Math.PI/2);g.scale(1,.62,1);if(k<0)g.rotateX(Math.PI);g.translate(0,k*.045,0);g.rotateX(1.15);P.add(g,c,x,y+.05,z,a);}const f=new T.CylinderGeometry(.185,.185,.09,16);f.rotateX(1.15);P.add(f,CREAM,x,y+.05,z,a);}
function candle(){const h=.56,a=new T.CylinderGeometry(.055,.06,h,10,12).translate(0,h/2,0),p=a.attributes.position,c=[],k=new T.Color();for(let i=0;i<p.count;i++){const u=Math.atan2(p.getZ(i),p.getX(i))/TAU+p.getY(i)*3.4;k.set(((u%1)+1)%1<.5?0xfffaf0:0xf0688a);c.push(k.r,k.g,k.b);}a.setAttribute('color',new T.Float32BufferAttribute(c,3));return a;}
