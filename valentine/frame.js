// 肖像画の 額縁。kind 0=王冠とハート、1=ばらとリボン。金の彫刻と色つきの かざりを それぞれ1つの形にまとめる
import {T,COL,merge,tint,heartGeo} from './kit.js';
export const PW=1.95,PH=2.44;const TAU=Math.PI*2,A=PW/2,B=PH/2,HI=0xffd884,MID=0xe9a840,LOW=0x9a5522;
const V=(x,y,z=0)=>new T.Vector3(x,y,z);
export const frameGold=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.62,envMapIntensity:2.4,emissive:0x6b3a08,emissiveIntensity:.38});
export const framePaint=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.3,envMapIntensity:1.4});
export function frameParts(kind){
  const gold=[],col=[],G=(g,c=HI)=>gold.push(tint(g,c)),P=(g,c)=>col.push(tint(g,c));
  const rr=(S,m,r)=>{const a=A+m,b=B+m;S.moveTo(-a+r,-b);S.lineTo(a-r,-b);S.quadraticCurveTo(a,-b,a,-b+r);S.lineTo(a,b-r);S.quadraticCurveTo(a,b,a-r,b);S.lineTo(-a+r,b);S.quadraticCurveTo(-a,b,-a,b-r);S.lineTo(-a,-b+r);S.quadraticCurveTo(-a,-b,-a+r,-b);return S;};
  const ring=(m0,m1,z,d,bev,c,put=G)=>{const s=rr(new T.Shape(),m1-bev,.03+m1*.25);s.holes.push(rr(new T.Path(),m0+bev,.01+m0*.2));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4});g.translate(0,0,z);put(g,c);};
  // 木口を かさねる: 内がわの白いふち → 細い金 → くぼみ → 高い外わく → うすい外べり
  ring(-.03,.05,.09,.03,.012,0xfff1dc,P);ring(.05,.13,.05,.13,.025,HI);ring(.12,.31,.0,.08,.01,LOW);ring(.3,.43,.02,.17,.045,MID);ring(.42,.5,.0,.07,.025,HI);
  const ball=(x,y,z,r,c=HI,sx=1,sy=1,rot=0,put=G,seg=8)=>{const g=new T.SphereGeometry(r,seg,Math.max(5,seg-2));g.scale(sx,sy,.72);if(rot)g.rotateZ(rot);g.translate(x,y,z);put(g,c);};
  // くぼみに ならぶ 真珠
  const m=.215,a=A+m,b=B+m;for(const [x0,y0,x1,y1] of [[-a,-b,a,-b],[a,-b,a,b],[a,b,-a,b],[-a,b,-a,-b]]){const n=4*Math.round(Math.hypot(x1-x0,y1-y0)/.6);for(let i=0;i<n;i++){const t=i/n;ball(x0+(x1-x0)*t,y0+(y1-y0)*t,.115,i%4?.036:.05,i%4?HI:0xfff3dd,1,1,0,i%4?G:P,i%4?5:8);}}
  // うずまき と 葉
  const scroll=(x,y,r,start,dir,turn=1.55,w=.05,z=.24)=>{const p=[];for(let i=0;i<=22;i++){const t=i/22,q=r*(1-.86*Math.pow(t,.8)),n=start+dir*t*turn*TAU;p.push(V(x+Math.cos(n)*q,y+Math.sin(n)*q,z+t*.05));}G(new T.TubeGeometry(new T.CatmullRomCurve3(p),22,w,5,false),HI);ball(p[22].x,p[22].y,z+.06,w*1.5);ball(p[0].x,p[0].y,z,w*1.05);};
  const leaf=(x,y,ang,l,w,z=.22,c=HI)=>{const g=new T.SphereGeometry(1,7,5);g.scale(l,w,.055);g.translate(l*.85,0,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/(l*1.85);p.setZ(i,p.getZ(i)+Math.sin(u*Math.PI)*.05);p.setY(i,p.getY(i)*(1.25-u));}g.computeVertexNormals();g.rotateZ(ang);g.translate(x,y,z);G(g,c);};
  for(const sx of [-1,1])for(const sy of [-1,1]){const x=sx*(A+.36),y=sy*(B+.36),d=Math.atan2(sy,sx);for(let i=-3;i<=3;i++){const t=d+i*.42,l=.17-Math.abs(i)*.012;ball(x-sx*.06+Math.cos(t)*l,y-sy*.06+Math.sin(t)*l,.2-Math.abs(i%2)*.02,.13,i%2?MID:HI,1.05,.52,t);}
    scroll(x-sx*.34,y+sy*.03,.16,sx>0?0:Math.PI,sx*sy);scroll(x+sx*.03,y-sy*.34,.16,sy>0?Math.PI/2:-Math.PI/2,-sx*sy);
    leaf(x-sx*.48,y+sy*.02,sx>0?Math.PI:0,.17,.06,.23,MID);leaf(x+sx*.02,y-sy*.48,sy>0?-Math.PI/2:Math.PI/2,.17,.06,.23,MID);
    const h=heartGeo(.19,.6,7);h.translate(x-sx*.07,y-sy*.07,.33);P(h,kind?0xff8fab:COL.berry);}
  // 左右の まんなか
  for(const s of [-1,1]){const x=s*(A+.38);for(const k of [-1,1]){leaf(x,k*.06,k*Math.PI/2,.2,.075,.24);leaf(x,k*.1,k*Math.PI/2+s*k*-.55,.13,.05,.24,MID);}ball(x,0,.29,.085,kind?0xfff3dd:COL.berry,1,1.25,0,P,10);}
  // 下: なふだの 台（名前は まだ入れない）
  {const y=-B-.4,s=new T.Shape(),w=.5,h=.13;s.moveTo(-w,0);s.quadraticCurveTo(-w*.9,-h,-w*.55,-h);s.lineTo(w*.55,-h);s.quadraticCurveTo(w*.9,-h,w,0);s.quadraticCurveTo(w*.9,h,w*.55,h);s.lineTo(-w*.55,h);s.quadraticCurveTo(-w*.9,h,-w,0);const o=new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSize:.05,bevelThickness:.04,bevelSegments:2,curveSegments:8});o.translate(0,y,.18);G(o,MID);const i=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false,curveSegments:8});i.scale(.92,.8,1);i.translate(0,y,.275);P(i,0xfff1dc);const e=heartGeo(.13,.5,5);e.translate(0,y,.34);P(e,COL.berry);
    for(const k of [-1,1]){scroll(k*.68,y-.02,.13,k>0?Math.PI:0,k,1.4,.04);leaf(k*.8,y+.03,k>0?0:Math.PI,.15,.055,.23,MID);}}
  // 上の かざり
  const y=B+.42;
  for(const k of [-1,1]){scroll(k*.5,y+.04,.2,k>0?Math.PI:0,-k,1.6,.055);leaf(k*.68,y+.02,k>0?.25:Math.PI-.25,.2,.07);leaf(k*.66,y-.03,k>0?-.12:Math.PI+.12,.22,.055,.21,MID);}
  if(!kind){ // 王冠
    const band=new T.TorusGeometry(.36,.05,8,24,Math.PI);band.scale(1,.32,1);band.rotateZ(Math.PI);band.translate(0,y+.2,.27);G(band);const s=new T.Shape();s.moveTo(-.36,.2);s.lineTo(-.45,.58);s.lineTo(-.21,.4);s.lineTo(0,.7);s.lineTo(.21,.4);s.lineTo(.45,.58);s.lineTo(.36,.2);s.quadraticCurveTo(0,.02,-.36,.2);const g=new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.025,bevelThickness:.03,bevelSegments:2});g.translate(0,y,.2);G(g);
    for(const [u,v,r] of [[-.45,.62,.055],[-.21,.43,.04],[0,.76,.07],[.21,.43,.04],[.45,.62,.055]])ball(u,y+v,.25,r,0xfff3dd,1,1,0,P);const h=heartGeo(.32,.6,8);h.translate(0,y+.3,.38);P(h,COL.berry);for(const k of [-1,1])ball(k*.24,y+.27,.33,.045,0xff8fab,1,1.3,k*.3,P);
  }else{ // ばら3つ と リボン
    const rose=(u,v,r,c0,c1)=>{const z=.32;ball(u,v,z+.07*r/.2,r*.4,c1,1,1,0,P,8);for(const [n,q,s,o] of [[5,.42,.5,.0],[7,.8,.52,.4]])for(let i=0;i<n;i++){const t=i/n*TAU+o,g=new T.SphereGeometry(r*s,8,6);g.scale(.5,1,.62);g.rotateY(-.5);g.rotateZ(t);g.translate(u+Math.cos(t)*r*q,v+Math.sin(t)*r*q,z-(n===7?.045:0));P(g,n===5?c1:c0);}};
    for(const [u,v,t] of [[-.42,.1,2.7],[-.3,.36,2.2],[.42,.1,.45],[.3,.36,.95],[0,.5,1.57]]){const g=new T.SphereGeometry(1,8,6);g.scale(.17,.075,.04);g.rotateZ(t);g.translate(u,y+v,.24);P(g,0x5e9a58);}
    for(const k of [-1,1]){const l=new T.TorusGeometry(.17,.06,8,18);l.scale(1.25,.78,1);l.rotateZ(k*.45);l.translate(k*.5,y+.34,.24);P(l,0xf48aa4);
      const p=[];for(let i=0;i<=14;i++){const t=i/14;p.push(V(k*(.3+t*1.0),y+.04+Math.sin(t*9)*.045-t*t*.12,.3));}const g=new T.TubeGeometry(new T.CatmullRomCurve3(p),24,.05,5);g.scale(1,1,1);P(g,0xf48aa4);}
    rose(-.23,y+.14,.17,0xffb3c4,0xf06f8f);rose(.23,y+.14,.17,0xffb3c4,0xf06f8f);rose(0,y+.27,.23,0xec3f5f,0xb8143a);}
  return {gold:merge(gold),paint:merge(col)};
}
