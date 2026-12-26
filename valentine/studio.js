// お土産づくりの さつえいスタジオ。きせかえた ピヨを ポーズつきで 撮って、すきとおった絵（ステッカー）にする。
// おなじ 服・頭・ポーズなら いつも おなじ絵に なる（お店の側でも 描きなおせるように、角度と 明かりは 決めておく）。
import {T,makePiyo,softBox,heartGeo,chocoMat,mat,damp} from './kit.js';
import {putOn} from './outfits.js';
const Z={turn:.2,y:0,tilt:0,lean:0,wl:.05,wr:.05,fl:0,fr:0,ll:0,lr:0,hx:0,hy:0,hz:0,sq:0,sit:0};
export const POSES=[
  {id:'niko',name:'にっこり',turn:.24,wl:.16,wr:.16,hz:.08},
  {id:'banzai',name:'ばんざーい',turn:.12,y:.06,wl:1.05,wr:1.05,hx:-.14,ll:.12,lr:.12},
  {id:'wave',name:'やっほー',turn:.18,wl:1.1,wr:.1,hz:-.13,tilt:-.05},
  {id:'gift',name:'チョコを どうぞ',turn:.36,wl:.3,wr:.3,fl:1.15,fr:1.15,hx:-.04,hz:.08,hold:1},
  {id:'jump',name:'ジャンプ',turn:.3,y:.12,tilt:.17,wl:1,wr:.8,ll:-.75,lr:.5,hx:-.1,hz:.05},
  {id:'sit',name:'おすわり',turn:.3,ll:-1.2,lr:-1.2,sit:1,wl:.12,wr:.12,hz:.09},
  {id:'dance',name:'ダンス',turn:-.42,tilt:-.12,wl:.78,wr:.42,fr:.5,ll:.1,lr:-.55,hz:.12,hy:.2},
  {id:'back',name:'ふりむき',turn:2.2,wl:.35,wr:.35,hy:-1.3,hz:.06}
];
export const poseOf=id=>POSES.find(p=>p.id===id)??POSES[0];
export const SHOT=1000,VIEW=[-.3,1.7]; // 撮る絵の 一辺と、写る 高さ（ピヨの背が 1）
export async function createStudio(canvas){
  const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.NoToneMapping;
  const scene=new T.Scene();scene.environment=softBox(r);scene.environmentIntensity=.5;scene.add(new T.HemisphereLight(0xffffff,0xc99aa4,1.15));const sun=new T.DirectionalLight(0xfff4ea,1.55);sun.position.set(-1.6,3.6,5);scene.add(sun);
  const P=await makePiyo({height:1});scene.add(P.root);const gift=new T.Mesh(heartGeo(.17,.5,24),chocoMat({color:0x7a3c1e,roughness:.22}));gift.add(new T.Mesh(heartGeo(.085,.5,16),mat(0xff9fb8,.25)));gift.children[0].position.z=.04;gift.position.set(0,.37,.5);gift.rotation.x=-.12;scene.add(gift);P.root.add(gift);
  const mid=(VIEW[0]+VIEW[1])/2,half=(VIEW[1]-VIEW[0])/2,cam=new T.PerspectiveCamera(18,1,.1,40);
  const aim=a=>{const need=half/Math.min(1,a);cam.aspect=a;cam.position.set(0,mid+.55,need/Math.tan(9*Math.PI/180));cam.lookAt(0,mid,0);cam.updateProjectionMatrix();};
  const hips=['LeftUpLeg','RightUpLeg'],home=hips.map(n=>P.bones[n].p.clone());let now={...Z},look={clothes:null,head:null},key='',drag=0;
  function apply(o,t=0,live=0){
    const b=Math.sin(t*2.4)*live;P.rest();P.root.rotation.y=o.turn+drag;P.root.position.y=o.y+(o.sit?-.0:0);P.body.rotation.z=o.tilt;P.squash(o.sq+b*.012);
    P.wings(o.wl+b*.035,o.wr+b*.035,o.fl,o.fr);P.legs(o.ll,o.lr);P.head(o.hx,o.hy+Math.sin(t*.8)*.05*live,o.hz+b*.02);gift.visible=o.hold>.5;
    hips.forEach((n,i)=>{const {b:bone}=P.bones[n];bone.position.copy(home[i]);if(o.sit<=.01)return;P.root.updateMatrixWorld(true);const w=bone.parent.localToWorld(home[i].clone()),a=P.root.rotation.y;w.x+=Math.sin(a)*.18*o.sit;w.z+=Math.cos(a)*.18*o.sit;bone.position.copy(bone.parent.worldToLocal(w));});
  }
  const wear=w=>{const k=w.clothes+'|'+w.head;if(k===key)return;key=k;P.rest();P.root.position.set(0,0,0);P.root.rotation.set(0,0,0);P.root.updateMatrixWorld(true);putOn(P,w);P.root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});};
  const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.setSize(w,h,false);aim(w/h);};
  let pose=POSES[0],time=0;
  return {P,renderer:r,size,
    set(w,id){look={...w};pose=poseOf(id);wear(look);},
    turn(v){drag=v;},
    frame(dt){time+=dt;const to={...Z,hold:0,...pose};for(const k in Z)now[k]=damp(now[k],to[k],11,dt);now.hold=to.hold;apply(now,time,1);r.render(scene,cam);},
    // 絵を1まい。画面の中の ピヨは そのまま
    shoot(w,id,px=SHOT){
      const was=look,d=drag;drag=0;wear(w);apply({...Z,hold:0,...poseOf(id)});r.setPixelRatio(1);r.setSize(px,px,false);aim(1);r.render(scene,cam);
      const c=document.createElement('canvas');c.width=c.height=px;c.getContext('2d').drawImage(canvas,0,0);wear(was);drag=d;size();return trim(c);
    }};
}
// まわりの すきとおった所を きりとる
export function trim(q){const w=q.width,h=q.height,d=q.getContext('2d').getImageData(0,0,w,h).data;let a=w,b=h,c=0,e=0;for(let i=0;i<h;i++)for(let j=0;j<w;j++)if(d[(i*w+j)*4+3]>8){if(j<a)a=j;if(j>c)c=j;if(i<b)b=i;if(i>e)e=i;}
  const o=document.createElement('canvas');o.width=Math.max(1,c-a+1);o.height=Math.max(1,e-b+1);o.getContext('2d').drawImage(q,-a,-b);return o;}
