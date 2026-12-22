// 街の お正月飾り: 広場の大門松・紅白の幕、扉の門松、通りの提灯、橋の注連縄、もち花、お餅つき、野点傘、のぼり、酒樽、凧。
// 建物とおなじく 頂点カラーのメッシュに まとめる。通りごとに分けて、見えない所は描かない。
import * as T from 'three';
import {bridge,bridgeHeight,canWalk,easels,entrancesFor,groundHeight,hillGate,houses,streetLamps,tree} from '../layout.js';
import {SHIDE,board,kit,placeProp,twistedRope} from './shrine.js';

const RED=0xc93b36,WHITE=0xfaf4e8,PINK=0xf2a3ab,GOLD=0xe0ad45,STRAW=0xd9bd80,BAMBOO=0x8fae55,CUT=0xeee2b4,NODE=0x66843d,
  PINE=0x2f6242,PINE2=0x467a4e,WOOD=0x8a5a3a,DARK=0x4a3029,ORANGE=0xf09a35;
const TAU=Math.PI*2,DOT=new T.IcosahedronGeometry(1,1),PUFF=new T.SphereGeometry(1,10,7),BEAD=new T.IcosahedronGeometry(1,0),PETAL=new T.SphereGeometry(1,6,4);

// 場所と向きを きめて、その中の寸法で 置く
function place(k,x,y,z,yaw=0,scale=1){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const add=(geometry,color,u=0,h=0,v=0,{sx=1,sy=1,sz=1,rx=0,ry=0,rz=0}={})=>
    k.add(geometry,color,x+(u*c+v*s)*scale,y+h*scale,z+(v*c-u*s)*scale,{sx:sx*scale,sy:sy*scale,sz:sz*scale,rx,ry:ry+yaw,rz});
  const tube=(color,u,h,v,r,length,turn,sides=12)=>add(new T.CylinderGeometry(r,r,length,sides),color,u,h,v,turn);
  const dot=(color,u,h,v,r,turn)=>add(DOT,color,u,h,v,{sx:r,sy:r,sz:r,...turn});
  const box=(color,u,h,v,w,t,d,turn)=>add(BOX,color,u,h,v,{sx:w,sy:t,sz:d,...turn});
  return {add,tube,dot,box};
}
const BOX=new T.BoxGeometry(1,1,1),NEEDLE=new T.ConeGeometry(.034,.42,5);NEEDLE.translate(0,.21,0);

// 斜めに そいだ竹
function bamboo(p,u,v,r,h,turn=0){
  const n=r>.2?24:10;
  const g=new T.CylinderGeometry(r,r,h,n,1,true),pos=g.attributes.position,cap=new T.CircleGeometry(r*.99,n),face=cap.attributes.position;
  const slant=(x,z)=>(x*Math.sin(turn)+z*Math.cos(turn))*-1.5;
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setY(i,h/2+slant(pos.getX(i),pos.getZ(i)));
  for(let i=0;i<face.count;i++){const x=face.getX(i),z=face.getY(i);face.setXYZ(i,x,slant(x,z)+h,z);}
  cap.computeVertexNormals();g.computeVertexNormals();
  p.add(g,BAMBOO,u,h/2,v);p.add(cap,CUT,u,0,v);
  const hole=cap.clone(),q=hole.attributes.position;
  for(let i=0;i<q.count;i++){const x=q.getX(i)*.7,z=q.getZ(i)*.7;q.setXYZ(i,x,slant(x,z)+h+r*.05,z);}
  p.add(hole,0xc3ad72,u,0,v);
  for(let y=h*.30;y<h-r*1.8;y+=h*.27)p.add(new T.TorusGeometry(r*1.01,r*.055,r>.2?5:3,n),NODE,u,y,v,{rx:Math.PI/2});
}
function pineTuft(p,u,h,v,size,color,lean=0,turn=0,n=11){
  for(let i=0;i<n;i++){
    const a=i*2.4+turn,tilt=i===0?0:.35+.75*Math.sqrt(i/n);
    p.add(NEEDLE,i%3?color:PINE2,u,h,v,{sx:size*1.25,sy:size,sz:size*1.25,ry:a,rx:tilt+(Math.cos(a-turn)*lean)});
  }
}
function plum(p,u,h,v,r,color,turn=0){
  for(let i=0;i<5;i++){const a=i*TAU/5;p.add(r>.2?DOT:PETAL,color,u+Math.cos(turn)*Math.cos(a)*r*.62,h+Math.sin(a)*r*.62,v-Math.sin(turn)*Math.cos(a)*r*.62,{sx:r*.46,sy:r*.46,sz:r*.20,ry:turn});}
  p.add(BEAD,0xf6cf5d,u+Math.sin(turn)*r*.16,h,v+Math.cos(turn)*r*.16,{sx:r*.22,sy:r*.22,sz:r*.22});
}
// 紅白の ちょうむすび。輪は ふっくら、たれは ななめ下へ
function bow(p,u,h,v,s,turn=0){
  const c=Math.cos(turn),n=Math.sin(turn),put=(geometry,color,a,b,d,o)=>p.add(geometry,color,u+(a*c+d*n)*s,h+b*s,v+(d*c-a*n)*s,{...o,sx:o.sx*s,sy:o.sy*s,sz:o.sz*s,ry:turn});
  for(const side of [-1,1]){
    put(BOX,WHITE,side*.115,-.21,-.01,{sx:.085,sy:.40,sz:.022,rz:side*.36});
    put(BOX,RED,side*.20,-.17,-.005,{sx:.085,sy:.38,sz:.022,rz:side*.72});
    put(PUFF,WHITE,side*.19,.065,-.005,{sx:.225,sy:.150,sz:.060,rz:side*.34});
    put(PUFF,RED,side*.18,.055,.03,{sx:.185,sy:.108,sz:.065,rz:side*.34});
  }
  put(PUFF,GOLD,0,.02,.07,{sx:.075,sy:.085,sz:.055});
}
// 扉の よこの 門松
function kadomatsu(k,x,y,z,yaw,scale,flip=1){
  const p=place(k,x,y,z,yaw,scale);
  p.add(new T.CylinderGeometry(.235,.215,.44,16),STRAW,0,.22);
  for(const h of [.10,.22,.34])p.add(new T.TorusGeometry(.238,.017,4,14),h===.22?RED:0x9b7a43,0,h,0,{rx:Math.PI/2});
  bamboo(p,0,-.03,.082,1.32);bamboo(p,-.125*flip,.06,.078,1.06);bamboo(p,.125*flip,.07,.078,.88);
  for(const [u,v,s,t] of [[-.19,.05,.78,.4],[.19,.05,.78,2],[-.10,-.13,1.0,1],[.11,-.13,.92,3],[0,.17,.66,4]])pineTuft(p,u,.42,v,s,PINE,.25,t);
  plum(p,-.115,.50,.23,.095,RED);plum(p,.10,.47,.25,.085,WHITE);
  for(const [u,h] of [[.20,.60],[.235,.54],[.17,.54]])p.add(BEAD,0xd9322f,u,h,.17,{sx:.036,sy:.036,sz:.036});
  bow(p,0,.27,.255,.42);
}

// 紅白の幕: まるく（広場の花だん）
function curtainRing(k,x,y,z,r,h,stripes=44){
  for(let i=0;i<stripes;i++){
    const g=new T.CylinderGeometry(r,r+.05,h,3,1,true,i*TAU/stripes,TAU/stripes);
    k.add(g,i%2?WHITE:RED,x,y+h/2,z);
  }
  k.add(new T.TorusGeometry(r+.01,.045,6,64),0x4a3a6e,x,y+h,z,{rx:Math.PI/2});
}

// 広場の 大門松。竹の先は 家の屋根より たかい
function grandKadomatsu(k,yaw){
  const {x,z,radius}=tree,ground=groundHeight(x,z)+.12,p=place(k,x,ground+.42,z,yaw);
  curtainRing(k,x,ground-.02,z,radius+.10,.80);
  p.add(new T.CylinderGeometry(1.42,1.36,2.0,40),STRAW,0,1.0);
  for(let i=0;i<40;i++){const a=i*TAU/40;p.box(i%2?0xc9a865:0xe4cb92,Math.sin(a)*1.40,1.0,Math.cos(a)*1.40,.07,1.98,.05,{ry:a});}
  for(const h of [.36,1.02,1.68])for(const [d,color] of [[-.075,0xb08a4c],[0,h===1.02?RED:STRAW],[.075,0xb08a4c]])
    p.add(new T.TorusGeometry(1.44,.065,7,48),color,0,h+d,0,{rx:Math.PI/2});
  bamboo(p,0,-.18,.50,8.3);bamboo(p,-.80,.30,.47,6.9);bamboo(p,.80,.34,.47,5.7);
  for(const [h,w] of [[2.75,1.40],[3.0,1.40]])p.add(new T.TorusGeometry(1,.055,6,40),STRAW,0,h,.06,{rx:Math.PI/2,sx:w,sy:.93,sz:1});
  for(let i=0;i<15;i++){const a=i*TAU/15,r=1.12+(i%2)*.16;pineTuft(p,Math.sin(a)*r,1.92,Math.cos(a)*r,2.6+(i%3)*.5,PINE,.55,a,15);}
  for(const [u,v,s] of [[-.55,-.95,5],[.6,-.95,4.4],[-1.0,-.4,3.8],[1.05,-.35,3.6]])pineTuft(p,u,1.95,v,s,PINE,.2,u,17);
  for(let i=0;i<9;i++){
    const a=(i-4)*.33,r=1.55;
    plum(p,Math.sin(a)*r,2.20+.26*Math.sin(i*2.1),Math.cos(a)*r,.30+.04*(i%2),[RED,WHITE,PINK][i%3],a);
  }
  for(const a of [2.1,2.8,3.5,4.2])plum(p,Math.sin(a)*1.55,2.25,Math.cos(a)*1.55,.30,a>3?WHITE:RED,a);
  for(const side of [-1,1])for(let i=0;i<10;i++)p.dot(0xd9322f,side*(1.30+.18*Math.sin(i*2.3)),2.55+.05*i,.72+.17*Math.cos(i*1.9),.085);
  bow(p,0,1.12,1.52,2.6);
  // うらから 来た人にも かわいく
  bow(p,0,1.12,-1.52,2.2,Math.PI);
}

function rope(k,a,b,sag,r0,r1,shide=5,size=1){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
  const p=place(k,a[0],a[1],a[2],yaw),rise=b[1]-a[1];
  p.add(twistedRope([0,0,0],[len,rise,0],sag,r0,r1,Math.round(len*2)),STRAW);
  for(let i=0;i<shide;i++){
    const t=(i+.5)/shide,y=rise*t-sag*Math.sin(t*Math.PI)-r1*.6;
    p.add(SHIDE,0xfffdf8,len*t-.07*size,y,.02,{sx:size,sy:size,sz:size});
    if(i<shide-1)for(const d of [-.05,0,.05])p.add(NEEDLE,0xc9a865,len*(t+.5/shide)+d*size,y+.02,0,{sx:.5,sy:.62*size,sz:.5,rz:Math.PI+d*3});
  }
}
// ささ竹の 柱
function pole(k,x,z,h){
  const y=groundHeight(x,z),p=place(k,x,y,z,x*3);
  p.tube(BAMBOO,0,h/2,0,.055,h,undefined,9);
  for(let i=1;i*.62<h;i++)p.tube(NODE,0,i*.62,0,.062,.03,undefined,9);
  for(let i=0;i<9;i++){const a=i*2.4;p.add(LEAF,i%2?0x6f9a4b:0x88ad5c,Math.sin(a)*.05,h-.75+i*.085,Math.cos(a)*.05,{ry:a,rx:1.15+.1*(i%3)});}
  p.tube(RED,0,1.0,0,.066,.10,undefined,9);p.tube(WHITE,0,1.10,0,.066,.10,undefined,9);
  easels.push({id:`ny-pole${x},${z}`,x,z,yaw:0,w:.18,d:.18,shown:true});
  return y+h-.18;
}
const LEAF=new T.SphereGeometry(1,6,4);LEAF.scale(.055,.26,.012);LEAF.translate(0,.24,0);

const PAPER=new T.LatheGeometry([[.10,-.24],[.17,-.20],[.215,-.10],[.225,0],[.215,.10],[.17,.20],[.10,.24]].map(([x,y])=>new T.Vector2(x,y)),14);
function lantern(caps,paper,x,y,z,red){
  paper.add(PAPER,red?0xf0584a:0xfff0d2,x,y-.36,z);
  for(const h of [-.13,.13])paper.add(new T.TorusGeometry(.212,.008,3,12),red?0xc93b36:0xe9cfa2,x,y-.36+h,z,{rx:Math.PI/2});
  for(const h of [-.245,.245])caps.add(new T.CylinderGeometry(.105,.105,.045,12),0x332a2c,x,y-.36+h,z);
  caps.add(new T.CylinderGeometry(.008,.008,.16,4),0x332a2c,x,y-.05,z);
  caps.add(new T.CylinderGeometry(.022,.032,.15,6),red?GOLD:RED,x,y-.70,z);
}
function lanterns(k,paper,a,b,n,sag=.42,first=0){
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(...a),new T.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2-sag*2,(a[2]+b[2])/2),new T.Vector3(...b));
  k.add(new T.TubeGeometry(curve,16,.014,4),DARK);
  for(let i=0;i<n;i++){const p=curve.getPoint((i+.5)/n);lantern(k,paper,p.x,p.y,p.z,(i+first)%2===0);}
}

// もち花: しだれた枝に 紅白の おもち
function mochiBranches(k,x,y,z,reach,turn,n=5,drop=.8){
  for(let i=0;i<n;i++){
    const a=turn+i*TAU/n,s=Math.sin(a),c=Math.cos(a),r=reach*(.86+.14*(i%2));
    const curve=new T.CubicBezierCurve3(new T.Vector3(x,y,z),new T.Vector3(x+s*r*.35,y+.55,z+c*r*.35),new T.Vector3(x+s*r*.95,y+.35,z+c*r*.95),new T.Vector3(x+s*r*1.1,y-drop,z+c*r*1.1));
    k.add(new T.TubeGeometry(curve,9,.013,3),0x7a4b38);
    for(let j=0;j<9;j++){
      const p=curve.getPoint(.24+j*.094),size=.062+.016*((i+j)%3===0);
      k.add(DOT,[WHITE,PINK,WHITE,0xe26468][(i+j)%4],p.x,p.y,p.z,{sx:size,sy:size*.94,sz:size});
    }
  }
}

function vertical(text,back,ink){
  const c=document.createElement('canvas');c.width=160;c.height=640;
  const g=c.getContext('2d');g.fillStyle=back;g.fillRect(0,0,160,640);
  g.fillStyle=ink;g.fillRect(0,0,160,16);g.fillRect(0,624,160,16);
  g.textAlign='center';g.textBaseline='middle';g.font='800 128px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const step=570/text.length;[...text].forEach((ch,i)=>g.fillText(ch,80,38+step*(i+.5)));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.14});
}

function seal(text,back,ink){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.fillStyle=back;g.fillRect(0,0,128,128);g.strokeStyle=ink;g.lineWidth=6;g.strokeRect(8,8,112,112);
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font='800 88px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';g.fillText(text,64,68);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(.36,.36),new T.MeshLambertMaterial({map}));
}

export function decorateStreets(root){
  // 北門・広場・商店街・お城の道 の4つに 分ける
  const areas=[-61,-77,-93,-1e9].map(()=>kit()),papers=areas.map(()=>kit());
  const zone=z=>z>-61?0:z>-77.4?1:z>-97?2:3;
  const solid=(id,x,z,yaw,w,d)=>easels.push({id:'ny-'+id,x,z,yaw,w,d,shown:true});
  const at=(h,u,v)=>{const s=Math.sin(h.yaw),c=Math.cos(h.yaw);return [h.x+u*c+v*s,h.z-u*s+v*c];};
  const find=id=>houses.find(h=>h.id===id);

  grandKadomatsu(areas[1],.36);

  // 扉の 門松
  for(const h of houses)for(const [n,entry] of entrancesFor(h).entries()){
    for(const side of [-1,1]){
      const [x,z]=at(h,entry.x+side*(entry.steps[0].width/2+.34),h.d/2+.48);
      if(!canWalk(x,z,.05))continue;
      const scale=h.id==='letter'?1:.94;
      kadomatsu(areas[zone(z)],x,groundHeight(x,z)+.06,z,h.yaw,scale,side);
      solid(`door-${h.id}${n}${side}`,x,z,h.yaw,.40,.36);
    }
  }

  // 街灯の もち花
  for(const [i,[x,z]] of streetLamps.entries())mochiBranches(areas[zone(z)],x,groundHeight(x,z)+1.95,z,.78,i*.7);

  // 通りの 紅白ちょうちん（柱から 柱へ）
  const strings=[[[7.75,-77.0],[11.35,-79.0]],[[9.55,-82.0],[13.2,-80.3]],[[12.6,-86.4],[15.9,-83.3]],[[17.2,-90.6],[19.6,-87.2]],[[22.9,-94.3],[25.2,-90.5]],[[27.6,-96.9],[31.4,-94.6]]];
  for(const [i,[a,b]] of strings.entries()){
    const k=areas[zone(a[1])],ya=pole(k,...a,4.9),yb=pole(k,...b,4.9),top=Math.max(ya,yb);
    lanterns(k,papers[zone(a[1])],[a[0],Math.max(ya,top-.5),a[1]],[b[0],Math.max(yb,top-.5),b[1]],5,.30,i);
  }
  // 橋: 入口の 注連縄と、らんかんの 縄
  for(const [z,n] of [[bridge.b+.95,0],[bridge.a-.95,1]]){
    const k=areas[n],a=bridge.x-2.72,b=bridge.x+2.72,h=n?3.55:3.75,ya=pole(k,a,z,h),yb=pole(k,b,z,h),y=Math.max(ya,yb);
    rope(k,[a,y-.1,z],[b,y-.1,z],.30,.045,.12,6,1.15);
    if(!n){
      const sign=board('謹賀新年',2.5,.72,{back:'#b5332f',ink:'#fff1cf'});sign.position.set(bridge.x,y+.42,z+.02);root.add(sign);
      const back=sign.clone();back.rotation.y=Math.PI;back.position.z=z-.02;root.add(back);
      k.box(WOOD,bridge.x,y+.42,z,2.62,.84,.03);k.box(WOOD,bridge.x,y+.03,z,5.5,.09,.09);
    }
  }
  const mid=(bridge.a+bridge.b)/2;
  for(const side of [-1,1])for(const [from,to] of [[-3.0,0],[0,3.0]]){
    const x=bridge.x+side*(bridge.halfWidth+.40);
    rope(areas[0],[x,bridgeHeight(mid+from)+.62,mid+from],[x,bridgeHeight(mid+to)+.62,mid+to],.20,.03,.075,4,.85);
  }

  // お城の門
  {
    const k=areas[3],{x,z,halfOpening:w,depth}=hillGate,y=groundHeight(x,z);
    rope(k,[x-w-.55,y+3.45,z+depth/2+.16],[x+w+.55,y+3.45,z+depth/2+.16],.36,.07,.19,5,1.5);
    for(const side of [-1,1]){const gx=x+side*(w+.62),gz=z+depth/2+.62;kadomatsu(k,gx,groundHeight(gx,gz)+.08,gz,0,1.55,side);solid('castle'+side,gx,gz,0,.7,.6);}
  }

  // のぼり: お店の角
  const cloth=new T.PlaneGeometry(.50,2.0);cloth.translate(.27,0,0);
  const flags=[];
  const banner=(x,z,yaw,text,back,ink)=>{
    if(!canWalk(x,z,.05))return;
    const y=groundHeight(x,z),k=areas[zone(z)],p=place(k,x,y,z,yaw);
    p.tube(0xf4eadb,0,1.35,0,.024,2.7,undefined,7);p.tube(0xf4eadb,.26,2.62,0,.014,.56,{rz:Math.PI/2},6);p.dot(GOLD,0,2.73,0,.05);
    p.add(new T.CylinderGeometry(.15,.19,.12,12),0x6b5a56,0,.12);
    const flag=new T.Mesh(cloth,vertical(text,back,ink));flag.position.set(x,y+1.58,z);flag.rotation.y=yaw;root.add(flag);flags.push([flag,yaw,flags.length*1.7]);
    solid('flag'+x,x,z,yaw,.3,.3);
  };
  for(const [id,u,v,text,back,ink] of [
    ['bakery',-2.75,1.05,'初売り','#c93b36','#fff6df'],['bakery',2.9,1.05,'福袋','#f3c04e','#8c2320'],
    ['gift',2.35,1.0,'迎春','#fff6e6','#b5332f'],['tea',2.75,1.0,'お汁粉','#fff6e6','#8c2f2a'],
    ['herbs',2.0,.95,'初売り','#c93b36','#fff6df'],['tailor',-2.0,1.0,'福袋','#f3c04e','#8c2320'],
    ['lanterns',-1.95,1.0,'迎春','#fff6e6','#b5332f'],['books',2.0,1.0,'初売り','#c93b36','#fff6df'],
    ['workshop',-2.2,1.0,'迎春','#c93b36','#fff6df'],['chimney',2.35,1.0,'賀正','#fff6e6','#b5332f'],['garden',2.4,1.0,'賀正','#c93b36','#fff6df']
  ]){const h=find(id),[x,z]=at(h,u,h.d/2+v);banner(x,z,h.yaw,text,back,ink);}

  // 広場: お餅つき・酒樽・野点傘
  const plaza=areas[1];
  {
    const x=-1.75,z=-73.1,y=groundHeight(x,z)+.13,p=place(plaza,x,y,z,.35);
    p.add(new T.CylinderGeometry(.44,.30,.30,20),0xa8713f,0,.15);p.add(new T.CylinderGeometry(.47,.42,.44,20),0xb98350,0,.52);
    p.add(new T.TorusGeometry(.40,.075,8,24),0xcf9c68,0,.74,0,{rx:Math.PI/2});p.dot(WHITE,0,.72,0,1,{sx:.36,sy:.14,sz:.36});p.dot(WHITE,.06,.82,.02,1,{sx:.20,sy:.10,sz:.18});
    p.tube(0xcf9c68,.62,1.02,.06,.035,1.35,{rz:1.02});p.tube(0xb98350,.12,.98,.06,.115,.52,{rz:-.10},14);
    const t=place(plaza,x+.15,y,z-1.25,.35);
    t.box(RED,0,.33,0,1.35,.66,.62);t.box(WHITE,0,.675,0,1.42,.05,.68);
    for(let i=0;i<8;i++)t.dot(i%3===1?PINK:WHITE,-.50+(i%4)*.20,.745,-.12+(i>>2)*.24,1,{sx:.09,sy:.055,sz:.09});
    t.add(new T.CylinderGeometry(.15,.15,.05,16),0x6b2622,.46,.73,0);
    solid('usu',x,z,.35,1.0,.95);solid('mochi',x+.15,z-1.25,.35,1.4,.7);
    placeProp(root,'kagamimochi',{x:x+.58,y:y+.70,z:z-1.41,height:.55,yaw:.35});
  }
  {
    const x=-.9,z=-68.15,y=groundHeight(x,z)+.13,yaw=.15,p=place(plaza,x,y,z,yaw);
    // こもだる: 3・2・1
    let n=0;
    for(const [row,count] of [[0,3],[1,2],[2,1]])for(let i=0;i<count;i++){
      const u=(i-(count-1)/2)*.70,h=.31+row*.60,color=[0xfaf4e8,0xf3e4c4,0xfaf4e8][n%3];
      p.add(new T.CylinderGeometry(.33,.33,.56,20),color,u,h);
      for(const e of [-.25,.25])p.add(new T.TorusGeometry(.325,.032,6,20),STRAW,u,h+e,0,{rx:Math.PI/2});
      for(const a of [-.75,0,.75])p.box(0xb08a4c,u+Math.sin(a)*.335,h,Math.cos(a)*.335,.02,.54,.02,{ry:a});
      const mark=seal(['福','寿','兎','梅','松','竹'][n],n%2?'#fff6e6':'#c93b36',n%2?'#b5332f':'#fff6df');
      mark.position.set(x+u*Math.cos(yaw)+.345*Math.sin(yaw),y+h,z-u*Math.sin(yaw)+.345*Math.cos(yaw));mark.rotation.y=yaw;root.add(mark);n++;
    }
    solid('barrels',x,z,yaw,2.15,.75);
  }
  {
    const x=9.55,z=-72.6,y=groundHeight(x,z)+.12,yaw=-1.25,p=place(plaza,x,y,z,yaw);
    p.box(RED,0,.44,0,1.75,.07,.74);p.box(RED,0,.32,.372,1.75,.24,.02);p.box(RED,0,.32,-.372,1.75,.24,.02);
    for(const u of [-.74,.74])for(const v of [-.28,.28])p.box(DARK,u,.20,v,.08,.40,.08);
    p.tube(0x7a4b38,.95,1.32,-.34,.035,2.64,undefined,8);
    p.add(new T.ConeGeometry(1.42,.50,16,1,true),0xcf3b34,.95,2.48,-.34);
    for(let i=0;i<16;i++){const a=i*TAU/16;p.box(0x8c2320,.95+Math.sin(a)*.71,2.475,-.34+Math.cos(a)*.71,.022,.022,1.50,{ry:a,rx:.338});}
    p.add(new T.TorusGeometry(1.41,.022,5,40),WHITE,.95,2.235,-.34,{rx:Math.PI/2});p.dot(GOLD,.95,2.76,-.34,.07);
    p.add(new T.CylinderGeometry(.16,.16,.035,16),0x6b2622,-.30,.50,.05);
    for(const [u,v] of [[-.36,.02],[-.25,.02],[-.305,.12]])p.dot(v>.1?PINK:WHITE,u,.555,v,.052);
    p.add(new T.CylinderGeometry(.06,.045,.10,12),0x57756a,.10,.53,.05);
    solid('bench',x,z,yaw,1.8,.8);
  }
  // 雪うさぎ
  for(const [i,[x,z]] of [[3.35,-48.9],[2.2,-52.4],[-3.35,-69.3],[5.0,-75.3],[8.1,-75.9],[11.6,-83.9],[20.1,-93.0],[15.6,-116.1]].entries()){
    if(!canWalk(x,z,.05))continue;
    const p=place(areas[zone(z)],x,groundHeight(x,z)+.10,z,.4+i*.9);
    p.dot(0xffffff,0,.10,0,1,{sx:.20,sy:.155,sz:.27});
    for(const s of [-1,1]){p.dot(0x5d9150,s*.075,.245,-.01,1,{sx:.038,sy:.025,sz:.125,rx:.45,ry:s*.18});p.dot(0xd9322f,s*.105,.135,.20,.024);}
  }

  for(const k of areas)root.add(k.build());
  // ちょうちんの紙は 中の あかりで ほんのり明るい
  const papersMaterial=new T.MeshLambertMaterial({vertexColors:true,emissive:0x7a4330});
  for(const k of papers){if(!k.size())continue;const mesh=k.build();mesh.material=papersMaterial;root.add(mesh);}

  // 空の 凧
  const kites=[];
  for(const [i,[x,z,up,height]] of [[-9,-61,13,2.6],[17,-66,14.5,2.4],[27,-79,13,2.7]].entries())
    placeProp(root,'usagi-kite',{x,z,y:groundHeight(x,z)+up,height,lean:-.25}).then(o=>kites.push([o,o.position.y,i*2.1])).catch(()=>{});

  return {update(t){
    for(const [flag,yaw,phase] of flags)flag.rotation.y=yaw+Math.sin(t*1.3+phase)*.10;
    for(const [kite,y,phase] of kites){kite.position.y=y+Math.sin(t*.7+phase)*.35;kite.rotation.z=Math.sin(t*.8+phase)*.14;kite.rotation.y=Math.sin(t*.45+phase)*.24;}
  }};
}
