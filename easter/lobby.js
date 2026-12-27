// テスト用の入口。どの場面へも すぐ行ける。
import {T,springStage,springSky,makePiyo,createPetals,thing,mat,rnd,pick,eggs,SPRING} from './kit.js';
import {audio,sfx} from './audio.js';
import {el,root} from './ui.js';
import {savedEgg} from './egg.js';
import {planting,plantMat,FLOWER,tuftGeo,BLOOM,wind,blossomTree} from './garden.js';
export default async function(){
  const stage=springStage({fov:42}),{scene,camera}=stage,sky=springSky();scene.add(sky,new T.HemisphereLight(0xeef6ff,0xbfd49a,.8));const key=new T.DirectionalLight(0xfff0dc,2.3);key.position.set(-6,9,8);scene.add(key);
  const g=new T.Mesh(new T.CircleGeometry(60,48),mat(0x9bd668,.95));g.rotation.x=-Math.PI/2;scene.add(g);scene.fog=new T.Fog(0xdff1ee,18,60);
  const a=planting(scene,tuftGeo(),plantMat({sway:1.6}),1600),fs=['daisy','tulip','cup','bell'].map(k=>planting(scene,FLOWER[k](undefined,1),plantMat({sway:.9,lit:.5}),140));for(let i=0;i<1600;i++)a.put(rnd(-11,11),0,rnd(-16,5),rnd(.8,2));for(let i=0;i<420;i++){const x=rnd(-9,9),z=rnd(-13,4);if(Math.hypot(x,z)>2)pick(fs).put(x,0,z,rnd(.9,1.5),pick(BLOOM));}
  for(const [x,z,h] of [[-6,-9,6],[6,-10,7],[-12,-16,8],[13,-17,8]]){const t=blossomTree(h,pick([0xffbdd2,0xffd0dd]),x+20);t.position.set(x,0,z);scene.add(t);}
  thing('easter-basket',2.2).then(o=>{o.position.set(1.75,0,-1.4);o.rotation.y=-.35;scene.add(o);});const P=await makePiyo({height:1.5});P.root.position.set(-.8,0,0);P.root.rotation.y=.15;scene.add(P.root);
  const last=(await eggs.all()).slice(-3);let row=[];last.forEach((e,i)=>savedEgg(e).then(m=>{m.scale.setScalar(.8);m.position.set(-2+i*1.7,.52,1.1);scene.add(m);row.push(m);}));
  const pet=createPetals(scene,140),v=new T.Vector3(),w=new T.Vector3();
  stage.start((dt,t)=>{wind.t.value=t;sky.userData.t.value=t;(t%6)<2.2?P.cheer(dt):P.idle(dt);row.forEach(m=>m.rotation.y+=dt*.5);if(Math.random()<dt*7)pet.add(v.set(rnd(-6,4),rnd(4,7),rnd(-5,3)),w.set(.6,-.3,0),{s:.13,life:8});pet.update(dt,.5);const p=stage.portrait;camera.position.set(Math.sin(t*.2)*.6,2.2,p?10.4:8);camera.lookAt(0,p?-1:.3,0);});
  const box=el('div','sheet lobby on',`<h1>うさぽん村の イースター</h1><p>テスト用の入口（2027）</p><div class="m"></div>`);root.append(box);
  for(const [id,t,ok] of [['palace','お城の 春の光（新しい！）',1],['paint','たまごの絵つけ',1],['run','お花ばたけダッシュ',1],['shelf','たまごの たな',1],['carry','たまごはこび競争',1],['hunt','たまごさがし（村で）',1],['wear','春の お洋服',1]]){const b=el('button',ok?'big':'sub',t+(ok?'':'（これから）'));b.disabled=!ok;b.onclick=()=>{audio.wake();sfx('tap');location.href=id==='hunt'?'../?season=easter':'./?play='+id;};box.querySelector('.m').append(b);}
  window.V={stage};
}
