// チョコリズムダンスの ステージいしょう。曲ごとに 1着。ピヨは ぜんぶ、うしろの2羽は おそろいの 頭かざりだけ
import {T,berryGeo,heartGeo} from './kit.js';
import {buildCustom,skirt,flare,hemPoint,WAIST,LONG,CZ,TOP,TAU} from './outfits.js';
const star=(r,d=.35,k=.5)=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*TAU,q=i%2?r*k:r;s[i?'lineTo':'moveTo'](Math.sin(a)*q,Math.cos(a)*q);}s.closePath();const g=new T.ExtrudeGeometry(s,{depth:r*d,bevelEnabled:true,bevelThickness:r*.12,bevelSize:r*.12,bevelSegments:2});g.center();g.computeVertexNormals();return g;};
const moon=(r)=>{const s=new T.Shape();s.absarc(0,0,r,Math.PI*.32,Math.PI*1.68,false);s.absarc(r*.42,0,r*.84,Math.PI*1.60,Math.PI*.40,true);const g=new T.ExtrudeGeometry(s,{depth:r*.28,bevelEnabled:true,bevelThickness:r*.1,bevelSize:r*.06,bevelSegments:2,curveSegments:18});g.center();g.computeVertexNormals();return g;};
const box=(w,h,d)=>{const s=new T.Shape(),r=Math.min(w,h)*.2,x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);const g=new T.ExtrudeGeometry(s,{depth:d*.7,bevelEnabled:true,bevelThickness:d*.15,bevelSize:d*.12,bevelSegments:2});g.center();g.computeVertexNormals();return g;};
const cyl=(r,h,n=14,r2=r)=>new T.CylinderGeometry(r,r2,h,n);
const ring=(n,f)=>{for(let i=0;i<n;i++)f((i+.5)/n*TAU,i);};
const on=(a,y,o=.014)=>hemPoint(a,flare(y,o)*(1+.055*(WAIST-y)/LONG*Math.cos(a*12)),y);
const waist=(H,c)=>{const p=Array.from({length:60},(_,i)=>{const a=i/60*TAU,r=.3+(i%2?.006:-.003);return new T.Vector3(Math.sin(a)*r,WAIST+(i%2?.006:-.006),CZ+Math.cos(a)*r*.95);});H.P(new T.TubeGeometry(new T.CatmullRomCurve3(p,true),120,.0125,5,true),c);};

export const STAGE={
  // チョコ・チョコ・しょうたいじょう: 招待状を とどける ゆうびんやさん
  A5:{name:'ゆうびんやさん',look:{id:'st-mail',kind:'suit',stage:1,colors:[0xe05a78,0xffd98a,0xfff4e6,0x5e3020,0x5a2c1a]},
    head(K){K.P(new T.SphereGeometry(.225,26,12,0,TAU,0,Math.PI/2).scale(1.06,.62,1.06),0xe05a78,0,TOP-.012,-.03,-.14);K.P(cyl(.226,.062,28,.216),0x5e3020,0,TOP-.03,-.02,-.14);
      const v=new T.CylinderGeometry(.2,.215,.018,24,1,false,-Math.PI/2,Math.PI);v.scale(1,1,.72);K.P(v,0x4a2416,0,TOP-.05,.115,.2);K.G(cyl(.231,.012,28),0,TOP-.004,-.024,-.14);
      const e=box(.12,.082,.024);K.P(e,0xfffaf0,0,TOP+.045,.197,-.42);K.P(heartGeo(.042,.6,7),0xe32642,0,TOP+.05,.214,-.42);},
    body(H,S){S.bow(0x5a2c1a,0,.44,.297,.13,-.2);
      const x=.285,y=.165,z=.16,ry=1.05;H.P(box(.2,.16,.075),0x8a4a2a,x,y,z,0,ry);H.P(box(.206,.085,.082),0x6d3620,x+.004,y+.042,z+.002,0,ry);H.G(heartGeo(.05,.5,7),x+.045,y+.008,z+.026,0,ry);
      [[-.045,0xfffaf0,.1],[.035,0xffd0dc,-.12]].forEach(([k,c,r])=>H.P(box(.115,.085,.012),c,x+k*Math.cos(ry),y+.105,z-k*Math.sin(ry),0,ry,r));}},
  // ぴよぴよハートビート: アイドル
  B1:{name:'アイドル',look:{id:'st-idol',kind:'dress',colors:[0xff9dba,0xfffaf2,0,0,0]},
    head(K){K.bow(0xff7fa6,.17,TOP-.005,.06,.36,-.2,.35,-.42,0xffe07a);K.P(heartGeo(.07,.5,8),0xffe07a,.185,TOP+.005,.125,-.2,.35,-.42);
      const c=new T.CatmullRomCurve3([[-.335,.735,.02],[-.372,.65,.1],[-.335,.57,.225],[-.15,.535,.372]].map(p=>new T.Vector3(...p)));K.P(new T.TubeGeometry(c,18,.0085,6),0xfff6ee);K.ball(0xff7fa6,.027,-.14,.535,.376);K.ball(0xfff6ee,.055,-.325,.735,.01,.7,1,1);K.ball(0xff7fa6,.034,-.352,.735,.01,.6,1,1);},
    body(H,S){skirt(H,{y1:.13,off:-.015,c:0xffffff,c2:0xffeef4,hem:0xffffff});skirt(H,{y1:.165,off:.002,c:0xffe07a,c2:0xffcf5a,hem:0xfffaf2});skirt(H,{y1:.215,off:.016,c:0xffc3d5,c2:0xff9dba,hem:0xfffaf2});skirt(H,{y1:.285,off:.028,c:0xff8fb1,c2:0xff7fa6,hem:0xfffaf2,petal:.02});
      ring(10,(a,i)=>H.P(heartGeo(.05,.5,6),i%2?0xffffff:0xff6d98,...on(a,.195,.03),-.4,a));waist(H,0xffe07a);H.bow(0xffe07a,0,WAIST-.01,-.302,.4,.15,Math.PI,0,0xff7fa6);
      S.bow(0xffe07a,0,.415,.302,.2,-.06);S.P(heartGeo(.05,.55,8),0xff5d8f,0,.417,.335);}},
  // いちごの ロックンロール: 革ジャンと いちごギター
  D5:{name:'ロックスター',look:{id:'st-rock',kind:'suit',stage:2,colors:[0x2a2028,0xe3314f,0xffe9c4,0x3b4a78,0]},
    head(K){ // リーゼント
      const c=0x4a2416,h=0x74401f;K.P(new T.SphereGeometry(.2,22,12).scale(1.05,.6,1.1),c,0,TOP-.03,-.06,-.1);K.P(new T.SphereGeometry(.15,22,14).scale(1.12,.78,1),c,0,TOP+.055,.1,-.25);K.P(new T.TorusGeometry(.085,.05,10,22).scale(1,1,1).rotateY(Math.PI/2).scale(2.3,1,1),h,0,TOP+.075,.145,-.3);
      for(const k of [-1,1])K.P(new T.SphereGeometry(.1,14,10).scale(.42,.8,1.5),c,k*.2,TOP-.075,-.04,0,0,k*.35);K.B(berryGeo().clone(),.2,TOP+.02,.1,.1,.4,-.4,.13);K.P(star(.045),0xffd76a,-.2,TOP-.005,.105,-.2,-.5,.2);},
    body(H,S){const g=[],x=.045,y=.262,z=.372,R=-.42,Z=.74;const put=(k,q,c,lx,ly,lz,s)=>{q.translate(lx,ly,lz);q.scale(Z,Z,Z);q.rotateZ(R);q.rotateX(-.05);q.translate(x,y,z);k==='G'?S.G(q):S.P(q,c);};
      const b=heartGeo(.25,.24,14);b.rotateZ(Math.PI/2);b.scale(1.05,.96,1);put('P',b,0xe3314f,0,0,0);const b2=heartGeo(.16,.12,12);b2.rotateZ(Math.PI/2);put('P',b2,0xffe9ee,-.005,0,.038);
      put('P',box(.31,.034,.026),0x7a4326,-.25,0,.02);put('P',box(.085,.07,.03),0x5a2c1a,-.435,0,.02);for(const k of [-1,1])for(let i=0;i<2;i++)put('G',new T.SphereGeometry(.011,8,6),0,-.415-i*.035,k*.045,.02);
      for(let i=0;i<5;i++)put('G',box(.004,.036,.01),0,-.14-i*.055,0,.036);for(const k of [-1,0,1])put('G',box(.42,.0028,.004),0,-.19,k*.009,.052);put('P',cyl(.026,.012).rotateX(Math.PI/2),0x3a170c,.0,0,.052);put('G',box(.016,.06,.012),0,.062,0,.054);
      for(let i=0;i<9;i++){const a=i*2.4,q=.05+.045*(i%3)/2;const s=new T.SphereGeometry(.007,6,5);put('P',s,0xffe3a0,Math.cos(a)*q*1.35,Math.sin(a)*q*1.2,.05);}
      for(const [lx,ly,a] of [[.1,.0,0],[.105,.035,.7],[.105,-.035,-.7]]){const l=new T.SphereGeometry(1,8,6);l.scale(.045,.02,.012);l.rotateZ(a);put('P',l,0x5fa845,lx+.02,ly,.02);}}},
  // マカロン・ディスコ: スパンコールと アフロ
  E1:{name:'ディスコスター',look:{id:'st-disco',kind:'suit',stage:3,colors:[0x6fd0b8,0xc3a5ee,0xfffaf2,0xffd0de,0]},
    head(K){const c=[0xb18ae6,0xbd99ec,0xa67fde];for(let i=0;i<46;i++){const t=(i+.5)/46,p=Math.acos(1-t*1.18),a=i*2.39996,q=.27;K.ball(c[i%3],.088,Math.sin(a)*Math.sin(p)*q*1.06,TOP-.035+Math.cos(p)*q*.86,-.075+Math.cos(a)*Math.sin(p)*q*.82);}K.ball(0xa67fde,.26,0,TOP-.03,-.075,1,.85,.8);
      K.macaron(0xffb9cc,.2,TOP+.13,.13,.068,.9,-.35);K.P(star(.05),0xffd76a,-.19,TOP+.1,.165,-.35,-.5,.2);},
    body(H,S){for(const k of [-1,1]){const g=new T.SphereGeometry(1,12,8);g.scale(.085,.045,.014);S.P(g,0xffd0de,k*.105,.452,.278,-.35,k*.4,k*.75);}
      for(let i=0;i<13;i++){const a=(i-6)*.16;S.G(new T.SphereGeometry(.0125,8,6),Math.sin(a)*.17,.395-Math.cos(a)*.06+.02,.318-Math.abs(a)*.03);}S.P(star(.045),0xffd76a,0,.345,.332);}},
  // まよなかの チョコレートワルツ: 夜空の ロングドレス
  C4:{name:'よぞらの ドレス',look:{id:'st-moon',kind:'dress',colors:[0x3a3f8f,0xffe2a0,0,0,0]},
    head(K){const r=.19;K.G(new T.TorusGeometry(r,.013,8,40).rotateX(Math.PI/2),0,TOP-.03,.01,-.16);K.G(moon(.078),0,TOP+.065,.185,-.2,0,.35);for(const [a,s] of [[-.95,.028],[-.55,.042],[.55,.042],[.95,.028]])K.P(star(s),0xfff0b8,Math.sin(a)*r,TOP+.0+s*.4+Math.cos(a)*.03,.01+Math.cos(a)*r,-.16,a);for(let i=0;i<13;i++){const a=(i-6)*.24;K.ball(0xffffff,.0105,Math.sin(a)*(r+.01),TOP-.03+Math.cos(a)*r*.16,.012+Math.cos(a)*(r+.01));}},
    body(H,S){skirt(H,{y1:.068,off:-.02,c:0xffffff,c2:0xe8e2ff,hem:0xffe2a0});skirt(H,{y1:.09,off:0,c:0x3a3f8f,c2:0x9a78d2,hem:0xffe2a0});skirt(H,{y1:.17,off:.014,c:0x33387f,c2:0x6a5cba,hem:0xffe2a0,petal:.035});skirt(H,{y1:.27,off:.026,c:0x2c2f70,c2:0x474aa0,hem:0xffe2a0,petal:.03});
      ring(34,(a,i)=>{const y=.115+((i*7)%11)/11*.15;H.P(star(i%3?.012:.022,.4),i%4?0xffe9a8:0xffffff,...on(a,y,.036),-.45,a,i);});waist(H,0xffe2a0);H.bow(0x8a78d8,0,WAIST-.012,-.302,.42,.15,Math.PI,0,0xffe2a0);H.G(moon(.045),0,.21,.415,-.5,0,.3);
      S.bow(0x8a78d8,0,.418,.302,.18,-.06);S.P(star(.034),0xffe08a,0,.42,.333);}},
  // おやすみホットチョコ: パジャマと ナイトキャップ
  F2:{name:'パジャマ',look:{id:'st-pajama',kind:'suit',stage:4,colors:[0xa9cdf0,0xfff3c4,0xfffaf2,0xc98a5e,0]},
    head(K){const P=[[0,0,0,.225],[.02,.1,0,.205],[.09,.185,-.01,.14],[.19,.19,-.02,.085],[.265,.15,-.01,.055],[.3,.075,.01,.034]],n=24,p=[],ix=[],col=[];const cs=[0xa9cdf0,0xfffaf2].map(c=>new T.Color(c)),V=20,cv=new T.CatmullRomCurve3(P.map(q=>new T.Vector3(q[0],q[1],q[2])));
      for(let j=0;j<=V;j++){const u=j/V,q=cv.getPoint(u),d=cv.getTangent(u),f=u*(P.length-1),i0=Math.min(P.length-2,f|0),r=P[i0][3]+(P[i0+1][3]-P[i0][3])*(f-i0),A=new T.Vector3(d.y,-d.x,0).normalize(),B=new T.Vector3(0,0,1),c=cs[(j>>1)%2];for(let i=0;i<=n;i++){const a=i/n*TAU;p.push(q.x+A.x*Math.cos(a)*r,q.y+A.y*Math.cos(a)*r,q.z+Math.sin(a)*r);col.push(c.r,c.g,c.b);}}
      for(let j=0;j<V;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();g.rotateX(-.12);g.translate(0,TOP-.03,-.02);K.raw(g);
      K.P(new T.TorusGeometry(.215,.036,10,30).rotateX(Math.PI/2),0xfffaf2,0,TOP-.035,-.018,-.12);for(let i=0;i<14;i++){const t=(i+.5)/14,h=Math.acos(1-2*t),a=i*2.4;K.ball(0xfff0c0,.03,.305+Math.sin(h)*Math.cos(a)*.032,TOP+.015+Math.cos(h)*.032,-.005+Math.sin(h)*Math.sin(a)*.032);}},
    body(H,S){S.bow(0xffe9a8,0,.44,.3,.14,-.2);S.P(heartGeo(.075,.35,8),0xfffaf2,.125,.33,.29,-.05,.4);S.P(heartGeo(.045,.4,8),0xc98a5e,.128,.332,.303,-.05,.4);}}
};
STAGE.D9=STAGE.D5;
// P に id の いしょうを きせる（id=null なら もとの服）。1度作った物は とっておいて 出し入れするだけ
export function stageWear(P,id,{headOnly=false,fine=1}={}){
  const own=[...(P.outfit??[]),...(P.wears??[])],w=STAGE[id]?id:null;P.stage??={};if(P.stageOn===w)return;P.stageOn=w;
  if(w&&!P.stage[w])P.stage[w]=buildCustom(P.mesh,headOnly?{head:STAGE[w].head}:STAGE[w],fine);
  own.forEach(o=>o.visible=!w);for(const k in P.stage)P.stage[k].forEach(o=>o.visible=k===w);
}
