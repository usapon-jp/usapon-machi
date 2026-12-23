// 春の クローゼット: お洋服を くるくる 見られる（テスト用の入口から。もらう前の服も ためしに見られる）
import {T,springStage,springSky,makePiyo,createPetals,mat,rnd,query} from './kit.js';
import {sfx,audio} from './audio.js';
import {el,root,topBar} from './ui.js';
import {LOOKS,putOn,owned} from './outfits.js';
import {planting,plantMat,wind} from './garden.js';
import {bloomGeo,blades} from './field.js';
export default async function(){
  const stage=springStage({fov:34}),{scene,camera}=stage,sky=springSky({r:380}),shot=query.has('card');scene.add(sky,new T.HemisphereLight(0xf2f8ff,0xd8d4b8,1.05));const key=new T.DirectionalLight(0xfff0dc,2.2);key.position.set(-4,6,8);scene.add(key);const back=new T.DirectionalLight(0xffe9d0,1.6);back.position.set(4,5,-7);scene.add(back);
  const g=new T.Mesh(new T.CircleGeometry(40,48),mat(0x86c257,.95));g.rotation.x=-Math.PI/2;scene.add(g);scene.fog=new T.Fog(0xdff1ee,12,40);if(!shot){const a=planting(scene,blades(8,.3,.026),plantMat({sway:1.3,lit:.4,grow:'1.'}),1500),f=['daisy','tulip','cup'].map(k=>planting(scene,bloomGeo(k),plantMat({sway:.9,lit:.5,grow:'1.'}),160));for(let i=0;i<1500;i++){const x=rnd(-7,7),z=rnd(-10,2.6);if(Math.hypot(x,z)>.9)a.put(x,-.02,z,rnd(.5,1));}for(let i=0;i<420;i++){const x=rnd(-6,6),z=rnd(-9,2.2);if(Math.hypot(x,z)>1.1&&(z<-.6||Math.abs(x)>1.1))f[i%3].put(x,-.02,z,rnd(.6,1),[0xffffff,0xff9dbb,0xffd95e,0xc9b2ff][i>>2&3]);}}
  const P=await makePiyo({height:1});scene.add(P.root);let i=+(query.get('n')??0),spin=0,drag=null,yaw=0;const pet=createPetals(scene,120),v=new T.Vector3(),w=new T.Vector3();
  topBar({title:'春の お洋服'});const box=el('div','shelfbar card');root.append(box);
  function put(){putOn(P,LOOKS[i].id);const l=LOOKS[i];box.innerHTML='';box.append(el('h1','',l.name),el('p','',owned().includes(l.id)?'もらったよ！ 村の「おきがえ」で きられるよ':l.how+'と もらえるよ'));const r=el('div','two');for(const [t,d] of [['‹ まえ',-1],['つぎ ›',1]]){const b=el('button','sub',t);b.onclick=()=>{audio.wake();sfx('peel');i=(i+d+LOOKS.length)%LOOKS.length;yaw=0;put();pet.pop(v.set(0,.6,0),26,{speed:2.4,up:3,size:.07});};r.append(b);}box.append(r);}
  put();stage.canvas.addEventListener('pointerdown',e=>drag={x:e.clientX,y:yaw});addEventListener('pointermove',e=>{if(drag)yaw=drag.y+(e.clientX-drag.x)*.012;});addEventListener('pointerup',()=>drag=null);
  stage.start((dt,t)=>{wind.t.value=t;sky.userData.t.value=t;if(!drag&&!window.__hold)yaw+=dt*.55;P.root.rotation.y=yaw+.2;const m=(t%9);window.__hold?(P.rest(),P.wings(.2)):m<5?P.idle(dt):m<7?P.cheer(dt):P.walk(dt,1);if(!window.__hold&&Math.random()<dt*4)pet.add(v.set(rnd(-2,1.5),rnd(1.6,2.6),rnd(-1.6,.6)),w.set(.3,-.1,0),{s:.06,life:8});pet.update(dt,.2);const p=stage.portrait;camera.position.set(0,shot?.72:.95,shot?2.6:p?3.7:3.4);camera.lookAt(0,shot?.6:p?.34:.5,0);});
  window.V={stage,P,put:n=>{i=n;put();},set yaw(x){yaw=x;}};
}
