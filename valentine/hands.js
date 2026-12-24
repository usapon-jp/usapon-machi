// 手元の ごほうび: あそんでいる人は 手元しか 見られないので、わっか・道・指の下も れんぞくに あわせて 光らせる
// おすたび=光の輪と 光の柱 / 30=ピンクに かがやく / 50=きんぴか / 100・フルコンボ=にじいろ。長押しの 合図の光（dance.js の glow）とは 別に もつ
import {T,glowTex,clamp,damp,rnd,calm} from './kit.js';
const GOLD=new T.Color(0xffb01f),PINK=new T.Color(0xff5c9a),RB=new T.Color(),W=new T.Color(0xffffff),c=new T.Color(),v=new T.Vector3();
export function createHands(hw,{pads,LC,LX,HIT,hsp,U}){
  const tex=glowTex(),k=[0,0,0,0],all=[];let warm=0,wave=0;
  const add=(g,m,o)=>{const q=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,...m}));q.rotation.x=-Math.PI/2;q.renderOrder=o;q.visible=false;hw.add(q);return q;};
  pads.forEach((p,l)=>{const base=new T.Color(LC[l]),halo=add(new T.PlaneGeometry(3,3),{map:tex},1),rings=[0,1].map(()=>{const m=add(new T.RingGeometry(.8,1,48),{},3);m.t=1;return m;});halo.position.set(LX[l],.03,HIT);rings.forEach(m=>m.position.set(LX[l],.05,HIT));all.push({p,l,base,halo,rings,hit:0,col:base.clone(),n:0});});
  const ripple=(h,big)=>{const m=h.rings[h.n++%2];m.t=0;m.big=big;};
  return {
    glow:l=>all[l].hit,
    color:l=>all[l].col,
    hit(l,great,tier){const h=all[l];h.hit=great?1:.7;ripple(h,1+tier*.18);if(tier)hsp.burst(v.set(LX[l],.4,HIT),calm?4:5+tier*4,{speed:4+tier,size:.45+tier*.07,life:.6,color:tier===3?RB.setHSL(rnd(1),.95,.62).getHex():tier===2?0xffc93d:0xff7fb0,up:3+tier});},
    up(tier){wave=1;for(const h of all){h.hit=1;ripple(h,2.1);hsp.burst(v.set(LX[h.l],.4,HIT),calm?8:24,{speed:7,size:.75,life:.95,color:tier===3?RB.setHSL(h.l/3,.95,.62).getHex():tier===2?0xffc93d:0xff7fb0,up:6});}},
    update(dt,now,pu,combo,tier){
      for(let i=1;i<4;i++)k[i]=damp(k[i],tier>=i?1:0,tier>=i?5:3,dt);warm=damp(warm,clamp(combo/30),4,dt);wave=damp(wave,0,2.2,dt);U.warm.value=Math.max(warm*.55,k[1]);
      for(const h of all){
        h.hit=damp(h.hit,0,calm?7:4.6,dt);RB.setHSL((now*.28+h.l*.27)%1,1,.5);h.col.copy(h.base).lerp(PINK,k[1]*.45).lerp(GOLD,k[2]).lerp(RB,k[3]);
        const a=.1+warm*.22+k[1]*.14+k[2]*.1+pu*(.05+warm*.16)+h.hit*.55+wave*.4;h.halo.visible=a>.02;h.halo.material.opacity=Math.min(1-.35*k[3],a);h.halo.material.color.copy(h.col);h.halo.scale.setScalar(.8+warm*.18+h.hit*.3+k[2]*.12+wave*.4);
        const m=h.p.r.material;const hi=Math.max(k[2],k[3]);m.color.copy(h.base).lerp(h.col,.9).multiplyScalar(1-.6*hi);m.emissive.copy(h.col);m.emissiveIntensity=.35+h.p.k*(2-1.4*hi)+pu*(.25+warm*.3)+warm*.2+hi*.2+h.hit*(.8-.5*hi);
        h.p.d.material.color.copy(h.col);
        for(const r of h.rings){r.t+=dt*2.3;const on=r.t<1;r.visible=on;if(!on)continue;const e=1-(1-r.t)**2.4;r.scale.setScalar(.55+e*.95*r.big);r.material.color.copy(h.col).lerp(W,.35-.25*k[3]);r.material.opacity=(1-r.t)*.9;}
      }
    }};
}
