// 絵: ステンドグラスと、本物の絵が届くまでの「仮の肖像画」。どちらも その場で描く。
import {T,seeded} from './kit.js';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')];};
const tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
const heart=(x,cx,cy,s)=>{x.beginPath();x.moveTo(cx,cy+s);x.bezierCurveTo(cx-s*1.5,cy-s*.1,cx-s*.9,cy-s*1.15,cx,cy-s*.35);x.bezierCurveTo(cx+s*.9,cy-s*1.15,cx+s*1.5,cy-s*.1,cx,cy+s);x.closePath();};
// 平面ピヨちゃん。フミオさんの ピヨちゃん三面図（正面）を測って なぞった形: 下ぶくれの頭・小さな目とくちばし・肩から下がる手・まるい足
// draw(部品名) が 塗りを引きうける。s=1 で 高さ 約200
export function flatPiyo(x,cx,cy,s,draw,{heart:hold=true,ribbon=false,feet=true}={}){
  const X=u=>cx+u*s,Y=v=>cy+v*s,E=(u,v,a,b,r,n)=>{x.beginPath();x.ellipse(X(u),Y(v),a*s,b*s,r,0,7);draw(n);};
  const path=(n,p)=>{x.beginPath();x.moveTo(X(p[0][0]),Y(p[0][1]));for(const q of p.slice(1))x.bezierCurveTo(X(q[0]),Y(q[1]),X(q[2]),Y(q[3]),X(q[4]),Y(q[5]));x.closePath();draw(n);};
  // 約1.7頭身: 頭113・ぜんぶで192。ハートは大きく、ぷっくりした手で むぎゅっと だく
  if(feet)for(const k of [-1,1])E(k*30,81,15.5,8,0,'foot');
  if(!hold)for(const k of [-1,1])path('wing',[[k*36,4],[k*54,6,k*72,22,k*78,34],[k*83,47,k*69,54,k*59,47],[k*48,39,k*40,26,k*36,4]]);
  path('body',[[-42,2],[-53,18,-61,34,-61,50],[-61,74,-36,81,0,81],[36,81,61,74,61,50],[61,34,53,18,42,2]]);
  if(hold){heart(x,X(0),Y(42),33*s);draw('heart');for(const k of [-1,1])path('wing',[[k*47,6],[k*64,14,k*71,34,k*61,46],[k*51,57,k*31,57,k*25,46],[k*21,37,k*30,31,k*39,31],[k*44,24,k*43,14,k*47,6]]);}
  path('head',[[-72,-25],[-69,-66,-44,-104,0,-104],[44,-104,69,-66,72,-25],[73,-3,54,9,30,9],[10,9.5,-10,9.5,-30,9],[-54,9,-73,-3,-72,-25]]);
  for(const k of [-1,1])E(k*29,-31,5.9,6.7,0,'eye');E(0,-26,12.4,7,0,'beak');
  if(ribbon){for(const k of [-1,1])E(36+k*17,-91,18,11,k*.45+.35,'ribbon');E(36,-90,7,7,0,'knot');}
}
export function glass(kind=0){
  const W=512,H=1152,[c,x]=cv(W,H),R=seeded(11+kind);
  const arch=(m)=>{x.beginPath();x.moveTo(m,H-m);x.lineTo(m,W*.52);x.quadraticCurveTo(m,W*.16+m,W/2,m);x.quadraticCurveTo(W-m,W*.16+m,W-m,W*.52);x.lineTo(W-m,H-m);x.closePath();};
  x.save();arch(14);x.clip();
  const lead=(w=7)=>{x.lineWidth=w;x.strokeStyle='#1c0808';x.lineJoin='round';x.stroke();},pane=(col,w)=>{x.fillStyle=col;x.fill();lead(w);};
  // 放射のガラス
  const cx=W/2,cy=H*.5,tone=[['#ee6f98','#d94477','#f7a3b8','#f0b552'],['#9a6be0','#7a4fc8','#e07fcf','#5d92e4'],['#f7a53e','#ea7440','#ffd069','#e95a6e']][kind%3];
  for(let r=0;r<3;r++)for(let i=0;i<22;i++){const a=i/22*Math.PI*2+r*.14,b=a+Math.PI*2/22,p=[0,250,430][r],q=[250,430,900][r];x.beginPath();x.moveTo(cx+Math.cos(a)*p,cy+Math.sin(a)*p);x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q);x.lineTo(cx+Math.cos(b)*q,cy+Math.sin(b)*q);x.lineTo(cx+Math.cos(b)*p,cy+Math.sin(b)*p);x.closePath();pane(tone[(i+r+(R()*2|0))%4],5);}
  const rose=(u,v,s,col)=>{for(let k=0;k<6;k++){const a=k/6*7+.3;x.beginPath();x.ellipse(u+Math.cos(a)*s*.55,v+Math.sin(a)*s*.55,s*.56,s*.42,a,0,7);pane(k%2?col:'#ff8fa9',4);}x.beginPath();x.arc(u,v,s*.36,0,7);pane('#a90f33',4);};
  const leaf=(u,v,s,a)=>{x.save();x.translate(u,v);x.rotate(a);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(s*.6,-s*.5,s*1.3,0);x.quadraticCurveTo(s*.6,s*.5,0,0);pane('#5fae72',4);x.restore();};
  const berry=(u,v,s)=>{x.beginPath();x.moveTo(u,v+s);x.bezierCurveTo(u-s*1.2,v+s*.2,u-s,v-s*.7,u,v-s*.6);x.bezierCurveTo(u+s,v-s*.7,u+s*1.2,v+s*.2,u,v+s);pane('#ea1f42',5);x.fillStyle='#ffe19a';for(let i=0;i<9;i++){x.beginPath();x.ellipse(u+((i%3)-1)*s*.38,v+(((i/3)|0)-.8)*s*.38,3,5,0,0,7);x.fill();}leaf(u,v-s*.6,s*.6,-.5);leaf(u,v-s*.6,s*.6,-2.6);};
  // まんなかの丸
  x.beginPath();x.arc(cx,cy,196,0,7);pane(['#a884dd','#ffd98a','#ee6c92'][kind%3],10);for(let i=0;i<16;i++){const a=i/16*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*196,cy+Math.sin(a)*196);lead(3);}
  if(kind%3===1){ // チョコの お城
    x.beginPath();x.rect(cx-92,cy-20,184,140);pane('#a75a34');for(const k of [-1,0,1]){const w=k?52:70,h=k?120:180;x.beginPath();x.rect(cx+k*84-w/2,cy+120-h,w,h);pane(k?'#8b4526':'#c47a4c');x.beginPath();x.moveTo(cx+k*84-w*.68,cy+120-h);x.lineTo(cx+k*84,cy+50-h);x.lineTo(cx+k*84+w*.68,cy+120-h);x.closePath();pane('#e8305c');}
    heart(x,cx,cy+66,26);pane('#ff6d92');
  }else{ // 赤いハートを だいた ひよこ
    const c={foot:['#ff8a2a',6],body:['#ffcb1c',8],head:['#ffdd2e',8],eye:['#1c0d0a',0],beak:['#ff8a1c',4],heart:['#e3103a',8],wing:['#ffb514',7],ribbon:['#e0335f',6],knot:['#a90f33',5]};
    flatPiyo(x,cx,cy+11,1.72,n=>{x.fillStyle=c[n][0];x.fill();if(c[n][1])lead(c[n][1]);},{ribbon:kind===2});
  }
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;if(i%2)rose(cx+Math.cos(a)*222,cy+Math.sin(a)*222,30,'#e5426b');else{leaf(cx+Math.cos(a)*205,cy+Math.sin(a)*205,34,a+.6);leaf(cx+Math.cos(a)*205,cy+Math.sin(a)*205,34,a-.6);}}
  berry(cx,150,58);berry(cx-110,H-190,50);berry(cx+110,H-190,50);heart(x,cx,H-170,62);pane('#f2416e',7);heart(x,cx-140,310,34);pane('#ff6d92');heart(x,cx+140,310,34);pane('#ff6d92');rose(80,H-70,42,'#e5426b');rose(W-80,H-70,42,'#e5426b');rose(cx,H-62,36,'#e5426b');
  // ガラスの むら
  x.globalCompositeOperation='soft-light';for(let i=0;i<260;i++){const u=R()*W,v=R()*H,s=20+R()*70,g=x.createRadialGradient(u,v,0,u,v,s);const k=R()<.55;g.addColorStop(0,k?'rgba(255,255,255,.4)':'rgba(60,0,40,.35)');g.addColorStop(1,'rgba(128,128,128,0)');x.fillStyle=g;x.fillRect(u-s,v-s,s*2,s*2);}
  x.restore();arch(9);x.lineWidth=17;x.strokeStyle='#1c0808';x.stroke();return tex(c);
}
// 仮の肖像画（うさぎの かげ絵ふう油絵）。portraits.json に file が入ると、そちらを使う
export function rabbit(i){
  const W=480,H=600,[c,x]=cv(W,H),R=seeded(91+i*7);const bg=[['#5d2742','#2a1020'],['#31415f','#151c31'],['#4c5a3c','#1d2618'],['#6b4027','#2c170d'],['#4b3266','#1d1230'],['#6d2a2f','#2a0d10']][i%6],fur=[['#fffaf2','#e7d3c6'],['#b9b2b6','#8d868d'],['#b98256','#8a5a38'],['#f3dcb8','#d8b484'],['#5a4a4c','#392c30'],['#ffe9e2','#efbfb8']][(i*5+1)%6],cloth=[['#c22f4d','#f0b64a'],['#3f5f9a','#f7e2b0'],['#8a4ea0','#ffd0dd'],['#2f7a63','#f0b64a'],['#e48aa0','#fff3df'],['#7a3a20','#f7a9bd']][(i*3+2)%6],lop=i%4===3;
  const g=x.createRadialGradient(W*.42,H*.36,30,W/2,H*.5,H*.75);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let k=0;k<900;k++){x.globalAlpha=.05;x.strokeStyle=k%2?'#ffdcb0':'#000';x.lineWidth=2+R()*7;const u=R()*W,v=R()*H,a=R()*.9-.2;x.beginPath();x.moveTo(u,v);x.lineTo(u+Math.cos(a)*40,v+Math.sin(a)*40);x.stroke();}x.globalAlpha=1;
  const cx=W/2,cy=H*.43,shade=(a,b,u,v,r)=>{const q=x.createRadialGradient(u-r*.35,v-r*.4,r*.1,u,v,r*1.15);q.addColorStop(0,a);q.addColorStop(1,b);return q;},E=(u,v,a,b,r,f)=>{x.beginPath();x.ellipse(u,v,a,b,r,0,7);x.fillStyle=f;x.fill();};
  // 耳
  for(const k of [-1,1]){const a=lop?k*2.25:k*(.16+R()*.12);x.save();x.translate(cx+k*(lop?92:48),cy-(lop?66:88));x.rotate(a);E(0,-84,34,100,0,shade(fur[0],fur[1],0,-90,90));E(0,-80,17,72,0,'#eba6a8');x.restore();}
  // 服
  x.beginPath();x.moveTo(cx-190,H);x.quadraticCurveTo(cx-180,H*.71,cx-74,H*.67);x.lineTo(cx+74,H*.67);x.quadraticCurveTo(cx+180,H*.71,cx+190,H);x.closePath();x.fillStyle=shade(cloth[0],bg[1],cx,H*.8,230);x.fill();
  E(cx,H*.67,86,30,0,'#fff4e6');for(let k=-4;k<=4;k++)E(cx+k*20,H*.695,15,17,0,k%2?'#fff':'#f3dfd2');E(cx-26,H*.73,30,17,.35,cloth[1]);E(cx+26,H*.73,30,17,-.35,cloth[1]);E(cx,H*.73,11,11,0,cloth[0]);
  E(cx,cy,124,106,0,shade(fur[0],fur[1],cx,cy,124));E(cx,cy+42,54,38,0,fur[0]);
  for(const k of [-1,1]){E(cx+k*56,cy+4,14,18,0,'#2a1512');E(cx+k*56-4,cy-3,5,6,0,'#fff');E(cx+k*86,cy+38,25,15,0,'rgba(240,120,130,.42)');}
  E(cx,cy+28,11,8,0,'#dd7f86');x.strokeStyle='#6b3a34';x.lineWidth=4;x.lineCap='round';x.beginPath();x.moveTo(cx,cy+36);x.quadraticCurveTo(cx-4,cy+52,cx-20,cy+50);x.moveTo(cx,cy+36);x.quadraticCurveTo(cx+4,cy+52,cx+20,cy+50);x.stroke();
  if(i%3===0){x.fillStyle='#f0b64a';x.beginPath();x.moveTo(cx-52,cy-92);x.lineTo(cx-58,cy-142);x.lineTo(cx-26,cy-116);x.lineTo(cx,cy-154);x.lineTo(cx+26,cy-116);x.lineTo(cx+58,cy-142);x.lineTo(cx+52,cy-92);x.closePath();x.fill();E(cx,cy-112,9,9,0,'#d0203f');}
  if(i%3===1)for(const k of [-1,1])E(cx+66+k*24,cy-92,26,16,k*.4,cloth[1]);
  x.globalCompositeOperation='soft-light';for(let k=0;k<700;k++){x.globalAlpha=.16;x.strokeStyle=R()<.5?'#fff':'#402';x.lineWidth=3+R()*5;const u=R()*W,v=R()*H,a=R()*6;x.beginPath();x.moveTo(u,v);x.lineTo(u+Math.cos(a)*22,v+Math.sin(a)*22);x.stroke();}
  return tex(c);
}

/* チョコプレート: アイシングの絵と文字。map=色、bump=ぷっくりの高さ */
export function icing(text='',{w=1024,h=640,base='#4a2012',piyo=true,face=false,ribbon=false}={}){
  const [c,x]=cv(w,h),[d,y]=cv(w,h);x.fillStyle=base;x.fillRect(0,0,w,h);y.fillStyle='#555';y.fillRect(0,0,w,h);
  const line=(q,col,l)=>{q.lineCap=q.lineJoin='round';q.strokeStyle=col;q.lineWidth=l;q.stroke();};
  // ふちの しぼり
  const m=h*.07,edge=(q,f)=>{const n=Math.round((w+h)/38);for(const [ax,ay,bx,by] of [[m,m,w-m,m],[w-m,m,w-m,h-m],[w-m,h-m,m,h-m],[m,h-m,m,m]]){const k=Math.round(Math.hypot(bx-ax,by-ay)/34);for(let i=0;i<k;i++){q.beginPath();q.arc(ax+(bx-ax)*i/k,ay+(by-ay)*i/k,h*.021,0,7);q.fillStyle=f;q.fill();}}};if(!face){edge(x,'#fff1dc');edge(y,'#fff');}
  if(piyo){const C={foot:'#ff9a45',body:'#ffd02e',head:'#ffdf45',eye:'#24100a',beak:'#ff8a35',heart:'#e8274c',wing:'#ffc22a',ribbon:'#f27a98',knot:'#d93d62'},H={foot:'#ccc',body:'#c8c8c8',head:'#e2e2e2',eye:'#fff',beak:'#fff',heart:'#fff',wing:'#f4f4f4',ribbon:'#fff',knot:'#fff'};
    const o=face?[w/2,h*.66,h*.0056]:[text?w*.225:w/2,h*.53,h*.0031];for(const [q,col,lc] of [[x,C,'#6a3018'],[y,H,'#777']])flatPiyo(q,...o,n=>{line(q,lc,n==='eye'?0.01:h*.012);q.fillStyle=col[n];q.fill();},{ribbon,heart:!face,feet:!face});}
  if(text){const L=text.split('\n'),u=piyo?w*.675:w/2,fs=Math.min(h*.22,(piyo?w*.5:w*.84)/Math.max(...L.map(t=>t.length)));for(const [q,col] of [[x,'#fff4e2'],[y,'#fff']]){q.font=`900 ${fs}px "Hiragino Maru Gothic ProN","Zen Maru Gothic",sans-serif`;q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';L.forEach((t,i)=>{const v=h/2+(i-(L.length-1)/2)*fs*1.3;q.fillStyle=q.strokeStyle=col;q.lineWidth=fs*.05;q.strokeText(t,u,v);q.fillText(t,u,v);});}}
  const [e,z]=cv(w,h);z.filter=`blur(${Math.max(2,h*.006)}px)`;z.drawImage(d,0,0);const b=new T.CanvasTexture(e);b.anisotropy=4;return {map:tex(c),bump:b};
}
const backs={};
export function plate(text,{w=3,h=1.9,d=.16,both=false,...o}={}){ // both=うらにも おなじ文字。 うらは 文字のない ピヨとハートの絵（文字が さかさまに 見えないように）
  const s=new T.Shape(),r=Math.min(w,h)*.14,a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a-r*.2,-b+r*.2,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a-r*.2,b-r*.2,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a+r*.2,b-r*.2,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a+r*.2,-b+r*.2,-a+r,-b);
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:d*.45,bevelSize:d*.4,bevelSegments:4,curveSegments:6});g.translate(0,0,-d/2);
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)<0?-1:1)*p.getX(i)/w+.5,p.getY(i)/h+.5);
  const [lid,rim]=g.groups;g.clearGroups();g.addGroup(0,lid.count/2,2);g.addGroup(lid.count/2,lid.count/2,0);g.addGroup(rim.start,rim.count,1);
  const skin=t=>new T.MeshStandardMaterial({map:t.map,bumpMap:t.bump,bumpScale:5,roughness:.24,envMapIntensity:1.3}),H=Math.round(1024*h/w),face=skin(icing(text,{w:1024,h:H,...o})),key=Math.round(h/w*20)+(o.ribbon?'r':'')+(o.base??''),back=text&&!both?backs[key]??=skin(icing('',{w:512,h:Math.round(512*h/w),...o})):face,side=new T.MeshStandardMaterial({color:0x4a2012,roughness:.22,envMapIntensity:1.4});
  return new T.Mesh(g,[face,side,back]);
}
