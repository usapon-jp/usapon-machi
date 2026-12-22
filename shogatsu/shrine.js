// うさぽん神社と お正月の飾り。形はコードで組み、小物は props/ の GLB（Blender 製）。
// 建物は1つの頂点カラーのメッシュに まとめる（描く回数を ふやさない）。
import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';
import {easels} from '../layout.js';

const RED=0xc8432f,DEEP=0x8f2a22,WOOD=0x8a5a3a,DARK=0x3d2a26,WHITE=0xf4eadb,STONE=0xa79d92,PALE=0xc4bbaf,
  SNOW=0xf6f4f2,GOLD=0xd9a93c,ROPE=0xd9bd80,INK=0x332a2c;
// 正面は +z。橋からの道をのぼって、城門をくぐった正面に見える
export const shrineAt={x:18,z:-126.35};
export const toriiAt={x:18.75,z:-113.55,yaw:.16};
export const spots={
  pray:{x:18,z:-123.72,r:1.75},
  omikuji:{x:14.6,z:-120.6,r:1.75},
  omamori:{x:21.6,z:-120.7,r:1.9}
};

// 形を ためて、さいごに1つのメッシュにする
function kit(){
  const parts=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();
  function add(geometry,color,x=0,y=0,z=0,{sx=1,sy=1,sz=1,rx=0,ry=0,rz=0}={}){
    const g=geometry.index?geometry.toNonIndexed():geometry.clone();
    for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal')g.deleteAttribute(name);
    g.applyMatrix4(m.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),new T.Vector3(sx,sy,sz)));
    c.set(color);
    const n=g.attributes.position.count,colors=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(g);
  }
  const box=(color,x,y,z,w,h,d,turn)=>add(BOX,color,x,y,z,{sx:w,sy:h,sz:d,...turn});
  const post=(color,x,y,z,r,h,top=1)=>add(new T.CylinderGeometry(r*top,r,h,14),color,x,y+h/2,z);
  const ball=(color,x,y,z,sx,sy=sx,sz=sx,turn)=>add(BALL,color,x,y,z,{sx,sy,sz,...turn});
  function build(){
    const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    parts.forEach(g=>g.dispose());
    return mesh;
  }
  return {add,box,post,ball,build};
}
// 角を すこし丸くした箱
function softBox(b=.035){
  const s=new T.Shape(),h=.5-b;
  s.moveTo(-h,-.5);s.lineTo(h,-.5);s.lineTo(.5,-h);s.lineTo(.5,h);s.lineTo(h,.5);s.lineTo(-h,.5);s.lineTo(-.5,h);s.lineTo(-.5,-h);
  const g=new T.ExtrudeGeometry(s,{depth:1-b*2,bevelEnabled:true,bevelThickness:b,bevelSize:0,bevelSegments:1});
  g.translate(0,0,-.5+b);return g;
}
const BOX=softBox(),BALL=new T.SphereGeometry(1,18,12);

// 屋根の断面（z,y）を x に のばした面。front/back の先が ゆるく そり返る
function roofSheet(half,profile,thick,flare=.16,steps=14){
  const g=new T.BufferGeometry(),pos=[],index=[],n=profile.length;
  const point=(i,k,low)=>{
    const u=k/steps*2-1,[z,y]=profile[i],edge=Math.abs(u)**3*flare;
    return [u*half,y+edge-(low?thick:0),z];
  };
  for(const low of [0,1])for(let k=0;k<=steps;k++)for(let i=0;i<n;i++)pos.push(...point(i,k,low));
  const at=(low,k,i)=>low*(steps+1)*n+k*n+i;
  const quad=(a,b,c,d)=>index.push(a,b,c,a,c,d);
  for(let k=0;k<steps;k++)for(let i=0;i<n-1;i++){
    quad(at(0,k,i),at(0,k+1,i),at(0,k+1,i+1),at(0,k,i+1));
    quad(at(1,k,i+1),at(1,k+1,i+1),at(1,k+1,i),at(1,k,i));
  }
  for(let k=0;k<steps;k++)for(const i of [0,n-1])quad(at(0,k,i),at(1,k,i),at(1,k+1,i),at(0,k+1,i));
  for(let i=0;i<n-1;i++)for(const k of [0,steps])quad(at(0,k,i),at(0,k,i+1),at(1,k,i+1),at(1,k,i));
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);
  const flat=g.toNonIndexed();flat.computeVertexNormals();return flat;
}
// よった縄: 3本のひもが まん中で太く まわる
function twistedRope(from,to,sag,r0,r1,turns=9){
  const out=[];
  const a=new T.Vector3(...from),b=new T.Vector3(...to);
  for(let s=0;s<3;s++){
    const pts=[];
    for(let i=0;i<=turns*7;i++){
      const t=i/(turns*7),w=r0+(r1-r0)*Math.sin(t*Math.PI),p=a.clone().lerp(b,t),an=t*turns*Math.PI*2+s*Math.PI*2/3;
      p.y-=sag*Math.sin(t*Math.PI);p.y+=Math.sin(an)*w*.55;p.z+=Math.cos(an)*w*.55;pts.push(p);
    }
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),turns*9,1,7,false),pos=g.attributes.position,curve=new T.CatmullRomCurve3(pts);
    // 太さを 場所ごとに かえる
    const P=turns*9+1;
    for(let i=0;i<P;i++){
      const t=i/(P-1),w=(r0+(r1-r0)*Math.sin(t*Math.PI))*.62,c=curve.getPointAt(t);
      for(let j=0;j<8;j++){const k=i*8+j;pos.setXYZ(k,c.x+(pos.getX(k)-c.x)*w,c.y+(pos.getY(k)-c.y)*w,c.z+(pos.getZ(k)-c.z)*w);}
    }
    out.push(g);
  }
  return mergeGeometries(out);
}
const sheet=(points,holes)=>{const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false});};
// 紙垂（しで）
const SHIDE=sheet([[-.05,0],[.05,0],[.05,-.12],[.12,-.12],[.12,-.26],[.19,-.26],[.19,-.42],[.07,-.42],[.07,-.28],[0,-.28],[0,-.14],[-.05,-.14]]);
const TASSEL=new T.ConeGeometry(.07,.34,9,1,true);

function board(text,w,h,{vertical=false,back='#5a3423',ink='#f5d485'}={}){
  const c=document.createElement('canvas');c.width=vertical?192:640;c.height=vertical?640:192;
  const g=c.getContext('2d');
  g.fillStyle=back;g.fillRect(0,0,c.width,c.height);
  g.strokeStyle=ink;g.lineWidth=8;g.strokeRect(12,12,c.width-24,c.height-24);
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
  const list=[...text],step=(vertical?c.height-70:c.width-70)/list.length;
  g.font=`800 ${Math.min(118,step*.96)}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif`;
  list.forEach((ch,i)=>{const at=35+step*(i+.5);g.fillText(ch,vertical?c.width/2:at,vertical?at:c.height/2+4);});
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.22}));
}

function buildTorii(){
  const k=kit(),half=2.02;
  for(const side of [-1,1]){
    k.post(0x3b3336,side*half,-.25,0,.30,.62,.94);
    k.add(new T.CylinderGeometry(.185,.225,3.75,18),RED,side*(half-.06),2.15,0,{rz:side*.032});
    k.box(DEEP,side*(half-.08),3.83,0,.52,.09,.52);
  }
  k.box(RED,0,3.10,0,4.95,.26,.20);
  k.box(RED,0,3.52,0,.32,.62,.15);
  // 上の2本は 両はしが そり上がる
  const beam=(y,w,h,d,color,lift)=>{
    const g=new T.BoxGeometry(w,h,d,26,1,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const u=p.getX(i)/(w/2);p.setY(i,p.getY(i)+Math.abs(u)**2.4*lift);p.setX(i,p.getX(i)*(1+(p.getY(i)>0?.02:0)));}
    g.computeVertexNormals();k.add(g,color,0,y,0);
  };
  beam(3.98,5.45,.24,.30,RED,.22);
  beam(4.20,5.80,.20,.42,0x40353a,.25);
  beam(4.335,5.72,.09,.44,SNOW,.26);
  k.add(twistedRope([-1.86,2.86,.06],[1.86,2.86,.06],.10,.05,.115),ROPE);
  for(const x of [-1.15,-.38,.38,1.15])k.add(SHIDE,0xfffdf8,x-.07,2.74,.16);
  const g=new T.Group();g.name='New Year torii';
  g.add(k.build());
  const name=board('うさぽん',.34,.72,{vertical:true});name.position.set(0,3.53,.12);g.add(name);
  return g;
}

function guardian(k,x,z,turn){
  const s=Math.sin(turn),c=Math.cos(turn),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  k.box(STONE,x,.24,z,.74,.48,.74,{ry:turn});k.box(PALE,x,.53,z,.84,.11,.84,{ry:turn});
  const body=0xcfc7bd;
  k.ball(body,x,.90,z,.27,.33,.26);
  const [hx,hz]=at(0,.07);k.ball(body,hx,1.33,hz,.25,.225,.225);
  for(const u of [-1,1]){
    const [ex,ez]=at(u*.10,.02);k.ball(body,ex,1.68,ez,.068,.215,.05,{ry:turn,rz:-u*.12});
    const [ix,iz]=at(u*.10,.063);k.ball(0xe0b3ae,ix,1.67,iz,.036,.15,.02,{ry:turn,rz:-u*.12});
    const [yx,yz]=at(u*.095,.275);k.ball(INK,yx,1.36,yz,.024,.030,.016);
    const [cx,cz]=at(u*.155,.235);k.ball(0xe6a49c,cx,1.295,cz,.036,.022,.018);
    const [px,pz]=at(u*.13,.22);k.ball(body,px,.665,pz,.095,.08,.13,{ry:turn});
  }
  const [nx,nz]=at(0,.292);k.ball(0xb0767a,nx,1.315,nz,.021,.016,.014);
  // 赤い まえかけ
  const [bx,bz]=at(0,.085);
  k.add(new T.CylinderGeometry(.215,.315,.30,18,1,true,-Math.PI*.42,Math.PI*.84),0xd13b39,bx,1.02,bz-.0,{ry:turn});
  k.add(new T.TorusGeometry(.205,.03,8,22),0xf4e2b8,x,1.155,z,{rx:Math.PI/2});
  const [gx,gz]=at(0,.295);k.ball(GOLD,gx,1.12,gz,.045);
}

function buildShrine(){
  const k=kit(),group=new T.Group();group.name='Usapon shrine';
  // 石だん
  k.box(STONE,0,.03,0,5.0,.62,3.7);k.box(PALE,0,.36,0,5.14,.09,3.84);
  k.box(PALE,0,.02,2.06,2.5,.36,.46);k.box(STONE,0,-.09,2.38,2.9,.24,.46);
  // 社
  const front=.55,deck=.40;
  k.box(WOOD,0,deck+.07,.15,3.9,.14,2.65);
  k.box(WHITE,0,1.55,-.45,3.0,2.1,1.85);
  k.box(DARK,0,1.42,front-.045,1.62,1.75,.08);
  for(const x of [-1.5,-.86,.86,1.5])k.box(RED,x,1.55,front-.03,.16,2.18,.18);
  for(const x of [-1.5,1.5])for(const z of [-.45,-1.38])k.box(RED,x,1.55,z,.17,2.18,.17);
  for(const [y,h] of [[.62,.13],[1.36,.09],[2.43,.18]]){
    k.box(RED,0,y,front-.01,3.26,h,.13);for(const side of [-1,1])k.box(RED,side*1.51,y,-.45,.14,h,1.98);
  }
  // こうし戸と 中の あかり
  for(const side of [-1,1]){
    for(let i=0;i<5;i++)k.box(0xa8713f,side*(.12+i*.155),1.42,front+.015,.035,1.6,.05);
    for(let i=0;i<6;i++)k.box(0xa8713f,side*.43,.72+i*.28,front+.015,.70,.03,.05);
    k.box(GOLD,side*.10,1.32,front+.05,.055,.15,.03);
  }
  for(const side of [-1,1])for(const [u,color] of [[-.12,0xe9c169],[.12,0xe9c169]])k.box(color,side*1.18+u*.0,1.86,front+.03,.34,.05,.03);
  // 向拝（こうはい）の柱
  for(const side of [-1,1]){
    k.box(STONE,side*1.42,deck+.07,1.62,.36,.18,.36);k.box(RED,side*1.42,1.42,1.62,.18,1.95,.18);
    k.box(GOLD,side*1.42,.62,1.62,.195,.12,.195);k.box(GOLD,side*1.42,2.30,1.62,.195,.09,.195);
    k.box(RED,side*1.42,2.36,1.08,.12,.16,1.1);
  }
  k.box(RED,0,2.30,1.62,3.35,.20,.18);k.box(DEEP,0,2.46,1.62,3.55,.10,.26);
  // 高欄（こうらん）
  for(const side of [-1,1]){
    k.box(RED,side*1.86,.98,.15,.07,.07,2.5);k.box(RED,side*1.86,.74,.15,.05,.05,2.5);
    for(const z of [-1.05,-.45,.15,.75,1.38]){k.box(RED,side*1.86,.74,z,.08,.55,.08);}
    k.ball(GOLD,side*1.86,1.08,1.38,.07,.085,.07);
  }
  // 屋根: 前のほうが 長くのびる
  const slope=[[2.28,2.36],[1.85,2.50],[1.35,2.72],[.80,3.06],[.25,3.52],[-.22,4.02]];
  const rear=[[-.22,4.02],[-.66,3.50],[-1.12,3.06],[-1.62,2.74],[-2.02,2.60]];
  const profile=[...slope,...rear.slice(1)];
  k.add(roofSheet(2.28,profile,.17),0x596863);
  k.add(roofSheet(2.33,profile.map(([z,y])=>[z*1.012,y-.10]),.09),RED);
  // 雪: へりを すこし のこす
  k.add(roofSheet(2.12,profile.map(([z,y])=>[z*.955-.005,y+.10]),.12,.15),SNOW);
  // 妻（つま）の かべ
  for(const side of [-1,1]){
    k.add(sheet([[-1.38,2.45],[.52,2.45],[.52,2.95],[-.22,3.80],[-1.10,2.95]]),WHITE,side*1.42,0,0,{ry:-Math.PI/2});
    k.box(RED,side*1.47,3.10,-.24,.09,1.25,.13);k.box(RED,side*1.47,2.98,-.32,.09,.11,1.35);
  }
  // 棟と 千木・かつお木
  k.box(DEEP,0,4.06,-.22,4.45,.22,.30);k.box(SNOW,0,4.20,-.22,4.36,.10,.27);
  for(const x of [-1.05,-.35,.35,1.05]){
    k.add(new T.CylinderGeometry(.085,.085,.62,12),RED,x,4.31,-.22,{rx:Math.PI/2});
    for(const d of [-1,1])k.add(new T.CylinderGeometry(.092,.092,.05,12),GOLD,x,4.31,-.22+d*.31,{rx:Math.PI/2});
  }
  for(const side of [-1,1])for(const d of [-1,1]){
    k.box(RED,side*2.05,4.36,-.22+d*.20,.10,1.12,.15,{rx:d*.62});
    k.box(GOLD,side*2.05,4.80,-.22+d*.515,.115,.13,.165,{rx:d*.62});
  }
  // しめ縄
  k.add(twistedRope([-1.55,2.10,1.76],[1.55,2.10,1.76],.13,.075,.20,8),ROPE);
  for(const x of [-.96,-.32,.32,.96]){
    k.add(SHIDE,0xfffdf8,x-.07,1.92,1.90);
    if(Math.abs(x)<.9)k.add(TASSEL,0xcaa965,x*1.02+(x>0?-.32:-.32)*0,1.80,1.78);
  }
  // さいせん箱
  k.box(0x9b6a3f,0,.66,1.38,1.16,.48,.50);k.box(0x6f452a,0,.91,1.38,1.24,.06,.58);
  for(let i=0;i<7;i++)k.box(0xb58352,-.45+i*.15,.95,1.38,.055,.05,.50);
  for(const side of [-1,1]){k.box(0x6f452a,side*.56,.66,1.38,.08,.52,.56);}
  // 石のうさぎ（こまうさぎ）
  guardian(k,-2.05,2.35,.30);guardian(k,2.05,2.35,-.30);
  // 石だんの はしの 雪
  for(let i=0;i<9;i++)for(const side of [-1,1])k.ball(SNOW,side*(2.36+.06*Math.sin(i*4)),.42,-1.6+i*.38,.20,.07+.02*(i%3),.24);
  group.add(k.build());

  const name=board('うさぽん神社',1.34,.40);name.position.set(0,2.66,2.06);name.rotation.x=-.12;group.add(name);
  const offering=board('おさいせん',.78,.235,{back:'#8a5a35',ink:'#fff0cf'});offering.position.set(0,.66,1.637);group.add(offering);
  // 中の あかり
  const glow=new T.Mesh(new T.PlaneGeometry(1.5,1.6),new T.MeshBasicMaterial({color:0xffc878}));
  glow.position.set(0,1.42,front+.002);group.add(glow);
  // ちょうちん
  const lanternGeometry=new T.LatheGeometry(Array.from({length:13},(_,i)=>{const t=i/12;return new T.Vector2(.075+.115*Math.sin(t*Math.PI)**.6+(i%2?.006:0),t*.46);}),18);
  const paper=new T.MeshBasicMaterial({color:0xffdfae}),caps=kit();
  for(const side of [-1,1]){
    const lantern=new T.Mesh(lanternGeometry,paper);lantern.position.set(side*1.02,1.62,1.68);group.add(lantern);
    for(const y of [1.60,2.09])caps.add(new T.CylinderGeometry(.085,.085,.05,14),DARK,side*1.02,y,1.68);
    caps.ball(0xd4493d,side*1.02,1.85,1.862,.055,.055,.012);
  }
  group.add(caps.build());
  // すずと 紅白の ひも（おまいりで ゆれる）
  const bell=new T.Group();bell.position.set(0,2.25,1.50);
  const b=kit();
  b.ball(GOLD,0,-.16,0,.155);b.box(INK,0,-.27,0,.02,.06,.20);b.ball(GOLD,0,.0,0,.045);
  for(let i=0;i<9;i++)b.add(new T.CylinderGeometry(.052,.052,.125,10),i%2?0xfaf3e8:0xd13b39,0,-.38-i*.118,0);
  b.add(new T.ConeGeometry(.095,.18,12),0xd13b39,0,-1.48,0);
  bell.add(b.build());group.add(bell);
  return {group,bell};
}

// GLB の小物。height で大きさを決め、足もとの まん中を 原点にする
const loader=new GLTFLoader(),models=new Map();
function prop(name){
  if(!models.has(name))models.set(name,loader.loadAsync(new URL(`./props/${name}.glb`,import.meta.url).href).then(({scene})=>{
    scene.traverse(o=>{if(o.isMesh){const m=o.material;o.material=new T.MeshLambertMaterial({map:m.map,color:m.map?0xffffff:m.color,vertexColors:m.vertexColors,side:T.DoubleSide,emissive:0x695452,emissiveMap:m.map,emissiveIntensity:.24});}});
    scene.updateMatrixWorld(true);
    return {scene,box:new T.Box3().setFromObject(scene)};
  }));
  return models.get(name);
}
export async function placeProp(parent,name,{x,y,z,height,yaw=0,lean=0}){
  const {scene,box}=await prop(name),holder=new T.Group(),model=scene.clone();
  const s=height/(box.max.y-box.min.y),c=box.getCenter(new T.Vector3());
  model.position.set(-c.x,-box.min.y,-c.z);
  holder.add(model);holder.scale.setScalar(s);holder.position.set(x,y,z);holder.rotation.set(lean,yaw,0,'YXZ');
  holder.name='New Year '+name;parent.add(holder);
  return holder;
}

function table(parent,{x,y,z,yaw,w,d,h,cloth}){
  const k=kit();
  k.box(cloth,0,h/2,0,w,h,d);k.box(WHITE,0,h+.015,0,w+.10,.06,d+.10);
  k.box(0xf3d58d,0,h*.86,d/2+.012,w*.98,.05,.02);
  for(let i=0;i<4;i++)k.ball(WHITE,(-.375+i*.25)*w,h*.45,d/2+.006,.10,.10,.012);
  const mesh=k.build();mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);
}

export function buildNewYearVillage({scene,walkHeight}){
  const root=new T.Group();root.name='New Year village';scene.add(root);
  const ground=(x,z)=>walkHeight(x,z);
  const solid=(id,x,z,yaw,w,d)=>easels.push({id:'ny-'+id,x,z,yaw,w,d,shown:true});

  const {group,bell}=buildShrine();
  group.position.set(shrineAt.x,ground(shrineAt.x,-123.8)-.02,shrineAt.z);root.add(group);
  const torii=buildTorii();
  torii.position.set(toriiAt.x,ground(toriiAt.x,toriiAt.z)-.03,toriiAt.z);torii.rotation.y=toriiAt.yaw;root.add(torii);
  {
    const c=Math.cos(toriiAt.yaw),s=Math.sin(toriiAt.yaw);
    for(const side of [-1,1])solid('torii'+side,toriiAt.x+side*2.02*c,toriiAt.z-side*2.02*s,toriiAt.yaw,.42,.42);
  }
  // おみくじの つくえ
  const om={x:13.35,z:-121.35,yaw:.72};om.y=ground(om.x,om.z);
  table(root,{...om,w:1.35,d:.72,h:.62,cloth:0xb93c3a});solid('omikuji',om.x,om.z,om.yaw,1.4,.78);
  const sign=board('おみくじ',.30,.92,{vertical:true,back:'#fff6e2',ink:'#b5332f'});
  sign.position.set(om.x-.82,om.y+.98,om.z+.42);sign.rotation.y=om.yaw;root.add(sign);
  const pole=kit();pole.box(WOOD,0,.72,-.03,.07,1.5,.05);const poleMesh=pole.build();poleMesh.position.set(sign.position.x,om.y,sign.position.z);poleMesh.rotation.y=om.yaw;root.add(poleMesh);

  const stall={x:22.9,z:-121.5,yaw:-.72};stall.y=ground(stall.x,stall.z);
  solid('stall',stall.x,stall.z,stall.yaw,2.3,1.3);

  const shop=board('お守りや',1.25,.36);
  shop.position.set(stall.x+.74*Math.sin(stall.yaw),stall.y+1.93,stall.z+.74*Math.cos(stall.yaw));shop.rotation.y=stall.yaw;root.add(shop);

  const placed={};
  const ready=(async()=>{
    const put=(name,o)=>placeProp(root,name,{y:ground(o.x,o.z)-.01,...o});
    const tasks=[
      put('omikuji-tube',{...om,y:om.y+.64,height:.72}).then(o=>{placed.tube=o;}),
      put('stall',{...stall,height:2.65}),
      ...[['daruma',-.62,.42],['hagoita',-.16,.62],['hamaya',.24,.72],['usagi-kite',.68,.55]].map(([name,u,height])=>put(name,{
        x:stall.x+u*Math.cos(stall.yaw)+.36*Math.sin(stall.yaw),z:stall.z-u*Math.sin(stall.yaw)+.36*Math.cos(stall.yaw),y:stall.y+1.0,height,yaw:stall.yaw})),
      put('kadomatsu',{x:15.75,z:-117.0,height:1.45}),put('kadomatsu',{x:20.25,z:-117.0,height:1.45}),
      put('kagamimochi',{x:shrineAt.x-.96,z:shrineAt.z+1.16,y:group.position.y+.54,height:.62}),
      put('daruma',{x:shrineAt.x+.98,z:shrineAt.z+1.16,y:group.position.y+.54,height:.55,yaw:-.15}),
      put('kadomatsu',{x:-2.45,z:-44.7,height:1.35}),put('kadomatsu',{x:2.45,z:-44.7,height:1.35}),
      put('usagi-kite',{x:9.6,z:-69.6,y:ground(9.6,-69.6)+5.4,height:2.1,lean:-.25}).then(o=>{placed.kite=o;})
    ];
    for(const [i,x] of [15.75,20.25].entries())solid('kadomatsu'+i,x,-117.0,0,.7,.7);
    for(const [i,x] of [-2.45,2.45].entries())solid('gate'+i,x,-44.7,0,.6,.6);
    await Promise.allSettled(tasks);
  })();

  let swing=0;
  return {root,shrine:group,torii,placed,ready,om,stall,
    ring(){swing=1;},
    update(dt,t){
      if(swing>0){swing=Math.max(0,swing-dt*.42);bell.rotation.x=Math.sin(t*15)*.13*swing;bell.rotation.z=Math.sin(t*11)*.06*swing;}
      const kite=placed.kite;
      if(kite){kite.position.y+=Math.sin(t*1.1)*.0016;kite.rotation.z=Math.sin(t*.8)*.13;kite.rotation.y=Math.sin(t*.47)*.22;}
    }};
}
