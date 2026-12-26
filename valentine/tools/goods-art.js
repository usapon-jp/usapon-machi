// お土産の材料（チョコの ステッカー・ことば）を 3Dと書体から 絵にする道具。ページからは 読まない（できた絵が assets/goods/ にある）。
import {T,softBox,heartGeo,heartShape,berryGeo,berryMat,swirlGeo,chocoMat,mat,bow,COL,seeded} from '../kit.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const M=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);return o;};
const G=(...a)=>{const g=new T.Group();g.add(...a);return g;};
const milk=()=>chocoMat({color:0x7a3c1e,roughness:.24}),pink=()=>mat(0xff9fb8,.25),cream=()=>mat(0xfff3e2,.45),gold=()=>mat(0xf6bd4b,.25,{metalness:.45});
// ジグザグの チョコがけ（前の面 z に のせる）
const zig=(m,w,h,z,n=5,r=.035,bend=0)=>{const p=[];for(let i=0;i<=n*2;i++){const x=(i%2?1:-1)*w,y=h-(i/(n*2))*h*2;p.push(V(x,y,z-(x*x+y*y)*bend));}return M(new T.TubeGeometry(new T.CatmullRomCurve3(p,false,'catmullrom',.4),120,r,8),m);};
const sprinkle=(n,at,seed=3)=>{const R=seeded(seed),c=[0xff5f86,0xffffff,0xffd45e,0x8fdcc0,0xb99be0],g=new T.Group();for(let i=0;i<n;i++){const [x,y,z]=at(R,i);g.add(M(new T.CapsuleGeometry(.022,.075,3,8),mat(c[i%5],.35),x,y,z,R()*.5,0,R()*6));}return g;};
// ぷっくり ハート
const puff=(size=1,d=.3,seg=14)=>{const g=new T.ExtrudeGeometry(heartShape(size*.62),{depth:.02,bevelEnabled:true,bevelThickness:d*size,bevelSize:size*.36,bevelSegments:seg,curveSegments:40});g.center();g.computeVertexNormals();return g;};
const heart=(m,z)=>{const g=G(M(puff(),m)),q=zig(z,.5,.5,.345,4,.036);q.rotation.z=.5;q.position.set(-.02,.12,0);g.add(q);return g;};
const macaron=(c,d)=>{const g=new T.Group(),s=()=>{const q=new T.SphereGeometry(.62,40,16,0,TAU,0,Math.PI/2);q.scale(1,.62,1);return q;};
  g.add(M(s(),mat(c,.55),0,.1,0),M(s(),mat(c,.55),0,-.1,0,Math.PI));for(const k of [-1,1]){const R=seeded(5+k);for(let i=0;i<44;i++){const a=i/44*TAU;g.add(M(new T.SphereGeometry(.05+R()*.02,8,6),mat(d,.8),Math.cos(a)*.6,k*.1,Math.sin(a)*.6));}}
  g.add(M(new T.CylinderGeometry(.56,.56,.17,40),mat(0xfff4e4,.5)));return g;};
export const ART={
  heart:()=>heart(milk(),pink()),
  'heart-pink':()=>heart(pink(),milk()),
  berry(){const g=berryGeo().clone(),b=M(g,berryMat()),dip=[];for(let i=0;i<=20;i++){const t=.001+i/20*.6;dip.push(new T.Vector2((.737*Math.pow(t,.62)*Math.pow(1-t,.25)+.022)*(i?1:0),t-.515));}
    const L=new T.LatheGeometry(dip,64),p=L.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i));if(y>-.1)p.setY(i,y-(y+.1)*(.35+.35*Math.sin(a*6)));}L.computeVertexNormals();
    const o=G(b,M(L,chocoMat({color:0x6a3219,roughness:.22,side:T.DoubleSide})));o.add(zig(pink(),.24,.1,.41,2,.022,.35));o.children[2].position.y=-.24;return o;},
  bar(){const g=new T.Group(),m=milk(),b=new T.Group();for(let x=0;x<3;x++)for(let y=0;y<4;y++){const s=new T.Shape(),r=.19;s.moveTo(-r,-r);s.lineTo(r,-r);s.lineTo(r,r);s.lineTo(-r,r);const q=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelThickness:.07,bevelSize:.045,bevelSegments:4});b.add(M(q,m,(x-1)*.48,(y-1.5)*.48,.1));}
    b.add(M(new T.BoxGeometry(1.46,1.94,.18),m));g.add(b);const foil=M(new T.BoxGeometry(1.54,.24,.34,14,1,1),mat(0xf4e6d0,.25,{metalness:.35}),0,-.06,.02);{const p=foil.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,p.getY(i)+(Math.round((p.getX(i)+.77)/.11)%2?.07:-.04));foil.geometry.computeVertexNormals();}
    g.add(foil,M(new T.BoxGeometry(1.58,1.06,.38),mat(0xe8476c,.4),0,-.6,.02));const h=M(heartGeo(.34,.3,16),mat(0xfff1e2,.35),0,-.58,.24);g.add(h);return g;},
  macaron(){const g=macaron(0xffa9bf,0xff8fab);g.rotation.x=.42;return G(g);},
  'macaron-mint'(){const a=macaron(0xa9e2cd,0x8ad0b6),b=macaron(0xc9b0f0,0xb093e0);a.rotation.set(.42,0,.12);a.position.set(-.12,-.34,0);b.rotation.set(.42,0,-.16);b.position.set(.14,.36,0);return G(a,b);},
  donut(){const g=new T.Group(),t=new T.TorusGeometry(.56,.3,24,64),ic=new T.TorusGeometry(.56,.315,24,96),p=ic.attributes.position,ix=ic.index.array,keep=[];g.add(M(t,mat(0xd9964f,.6)));
    for(let i=0;i<ix.length;i+=3){let z=0,a=0,r=0;for(let k=0;k<3;k++){const j=ix[i+k];z+=p.getZ(j)/3;r+=Math.hypot(p.getX(j),p.getY(j))/3;a=Math.atan2(p.getY(j),p.getX(j));}if(z>-.02+.05*Math.sin(a*9))keep.push(ix[i],ix[i+1],ix[i+2]);}ic.setIndex(keep);
    g.add(M(ic,mat(0xff9dbb,.22)));g.add(sprinkle(34,(R)=>{const a=R()*TAU,q=(R()-.5)*1.5;const r=.56+Math.sin(q)*.32;return [Math.cos(a)*r,Math.sin(a)*r,Math.cos(q)*.33];}));return g;},
  truffle(){const g=G(M(new T.SphereGeometry(.66,48,32),milk()));for(let k=-3;k<=3;k++){const y=k*.15,r=Math.sqrt(.67*.67-y*y);g.add(M(new T.TorusGeometry(r,.028,8,60),cream(),0,y,0,Math.PI/2));}g.rotation.set(.5,0,.6);const cup=[];for(let i=0;i<=6;i++)cup.push(new T.Vector2(.42+i*.055,-.72+i*.085));const L=new T.LatheGeometry(cup,72),p=L.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getZ(i))*(1+.05*Math.sin(a*24));p.setX(i,Math.cos(a)*r);p.setZ(i,Math.sin(a)*r);}L.computeVertexNormals();return G(g,M(L,mat(0xf6bfcb,.5,{side:T.DoubleSide})));},
  cupcake(){const cup=[];for(let i=0;i<=8;i++)cup.push(new T.Vector2(.42+i*.028,-.85+i*.085));const L=new T.LatheGeometry(cup,96),p=L.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getZ(i))*(1+.045*Math.sin(a*22));p.setX(i,Math.cos(a)*r);p.setZ(i,Math.sin(a)*r);}L.computeVertexNormals();
    return G(M(L,mat(0x8a4a2a,.55,{side:T.DoubleSide})),M(new T.CylinderGeometry(.66,.64,.1,48),mat(0x5e3018,.7),0,-.18,0),M(swirlGeo(.72,.95,2.4,84,40),mat(0xffc3d3,.5),0,-.16,0),M(berryGeo(),berryMat(),.02,.92,.02,Math.PI-.15,0,.12,.46));},
  gift(){const w=mat(0xfff1e4,.5),r=mat(0xe23b5f,.35),g=G(M(new T.BoxGeometry(1.2,.84,1.2),w),M(new T.BoxGeometry(1.32,.26,1.32),w,0,.46,0));for(const a of [0,Math.PI/2])g.add(M(new T.BoxGeometry(.24,1.12,1.34),r,0,.045,0,0,a));
    for(const f of [0,1])for(let i=0;i<4;i++){const h=M(heartGeo(.15,.2,8),mat(0xff9db4,.4),(i%2?.38:-.38),(i>1?.12:-.2),.61);const q=G(h);if(f)q.rotation.y=Math.PI/2;g.add(q);}
    const b=bow(0xe23b5f,1.15);b.position.y=.74;g.add(b);g.rotation.set(.32,-.6,0);return G(g);},
  candy(){const m=mat(0xff6f92,.2),w=mat(0xfff5ee,.25),g=G(M(new T.SphereGeometry(.46,40,28),m));for(let i=0;i<5;i++)g.add(M(new T.TorusGeometry(.468,.042,8,48,Math.PI*.95),w,0,0,0,0,i/5*TAU,Math.PI/2));
    for(const k of [-1,1]){const c=new T.ConeGeometry(.36,.5,48,6,true),p=c.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),q=1+.16*Math.sin(a*8);p.setX(i,p.getX(i)*q);p.setZ(i,p.getZ(i)*q);}c.computeVertexNormals();g.add(M(c,mat(0xffa6bc,.3,{side:T.DoubleSide}),k*.68,0,0,0,0,k*Math.PI/2));}g.rotation.z=.35;return G(g);},
  ribbon(){const b=bow(0xe8486d,1.7);return G(b);},
  goldheart(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(60,0,196,256);[[0,'#ffe889'],[.2,'#ffcf45'],[.42,'#fbb51e'],[.62,'#ec960c'],[.74,'#b8690a'],[.82,'#e59a1c'],[.92,'#ffd75c'],[1,'#a35d08']].forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,256,256);const h=x.createRadialGradient(84,70,0,84,70,40);h.addColorStop(0,'#fffef2');h.addColorStop(1,'#fff3b000');x.fillStyle=h;x.fillRect(0,0,256,256);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const q=puff(1,.42,24),p=q.attributes.position,n=q.attributes.normal,v=new T.Vector3(),w=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(n,i);w.set(p.getX(i)*.75,p.getY(i)*.75,.7);v.multiplyScalar(.45).add(w).normalize();n.setXYZ(i,v.x,v.y,v.z);}return G(M(q,new T.MeshMatcapMaterial({matcap:t})));}
};
export function photograph(size=560){
  const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(size*2,size*2,false);r.toneMapping=T.NoToneMapping;
  const s=new T.Scene();s.environment=softBox(r);s.environmentIntensity=.6;s.add(new T.HemisphereLight(0xffffff,0xd9a49a,1.15));const d=new T.DirectionalLight(0xfff6ec,1.7);d.position.set(-2,4,5);s.add(d);const out={};
  for(const id in ART){const o=ART[id]();if(!['gift','cupcake','truffle','bar'].includes(id))o.rotation.y+=-.22;if(['bar'].includes(id))o.rotation.set(-.05,-.35,.1);if(id==='cupcake'||id==='truffle')o.rotation.x=.22;if(id==='berry')o.rotation.set(.12,-.2,.12);
    s.add(o);const b=new T.Box3().setFromObject(o,true),c=b.getCenter(V()),z=b.getSize(V()),h=Math.max(z.x,z.y)*.52,cam=new T.OrthographicCamera(-h,h,h,-h,.1,50);cam.position.set(c.x,c.y,c.z+10);r.render(s,cam);s.remove(o);
    const q=document.createElement('canvas');q.width=q.height=size;const x=q.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(r.domElement,0,0,size,size);out[id]=trim(q).toDataURL('image/webp',.93);}
  r.dispose();return out;
}
export function trim(q){const x=q.getContext('2d'),w=q.width,h=q.height,d=x.getImageData(0,0,w,h).data;let a=w,b=h,c=0,e=0;for(let i=0;i<h;i++)for(let j=0;j<w;j++)if(d[(i*w+j)*4+3]>8){if(j<a)a=j;if(j>c)c=j;if(i<b)b=i;if(i>e)e=i;}
  const o=document.createElement('canvas');o.width=c-a+1;o.height=e-b+1;o.getContext('2d').drawImage(q,-a,-b);return o;}
// ことば（M PLUS Rounded 1c Black・OFL を 'goods' の名前で 読みこんでおく）
export const WORDS={happy:['Happy','Valentine'],suki:['だいすき'],thanks:['ありがとう'],piyo:['ぴよっ♥'],choco:['CHOCO','2027'],usapon:['うさぽん村']};
const INK={happy:'#d62f58',suki:'#e8476c',thanks:'#7a3c1e',piyo:'#ef8a1d',choco:'#6a3219',usapon:'#d62f58'};
export function words(){const out={};for(const id in WORDS){const L=WORDS[id],q=document.createElement('canvas');q.width=1100;q.height=560;const x=q.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.fillStyle=INK[id];
  L.forEach((t,i)=>{const n=[...t].length;x.font=`${L.length>1?150:170}px goods`;[...t].reduce((X,ch,k)=>{const w=x.measureText(ch).width;x.save();x.translate(X+w/2,280+(i-(L.length-1)/2)*150+(k%2?-9:9)+(L.length>1?(i?18:-18):0));x.rotate((k%2?1:-1)*.05);x.fillText(ch,0,0);x.restore();return X+w;},550-x.measureText(t).width/2);});
  out['w-'+id]=trim(q).toDataURL('image/webp',.95);}return out;}
