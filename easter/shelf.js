// たまごの たな。つくった たまごが ならぶ。さわると まえに とんできて、くるくる 見られる。
import {T,springStage,springSky,SPRING,mat,merge,tint,createSparks,createPetals,clamp,damp,rnd,eggs,query,makePiyo} from './kit.js';
import {sfx,audio} from './audio.js';
import {el,root,topBar,HOME} from './ui.js';
import {savedEgg} from './egg.js';
import {ribbonBow,planting,plantMat,FLOWER,tuftGeo,BLOOM,wind} from './garden.js';
const COLS=3,ROWS=3,PER=9;
export default async function(){
  const stage=springStage({fov:40}),{scene,camera}=stage,sky=springSky();scene.add(sky,new T.HemisphereLight(0xeef6ff,0xd9cfa8,.8));const key=new T.DirectionalLight(0xfff0dc,2.3);key.position.set(-6,9,10);scene.add(key);
  const wood=mat(0xfff6e6,.55),pink=mat(SPRING.pink,.5),W=6.2,step=2.35;
  const rack=new T.Group();scene.add(rack);
  {const back=new T.Mesh(new T.PlaneGeometry(W+.2,ROWS*step+.9),new T.MeshStandardMaterial({roughness:.8}));back.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position.xy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <map_fragment>','{vec2 g=vQ/.52;float r=floor(g.y);g.x+=.5*mod(r,2.);vec2 f=fract(g)-.5;float d=length(f);vec3 k=vec3(.80,.92,.98);k=mix(k,vec3(1.,.98,.95),smoothstep(.15,.12,d));float s=step(.5,fract(vQ.x*.96));diffuseColor.rgb=k*mix(1.,.965,s);}');};back.position.set(0,ROWS*step/2+.15,-.62);rack.add(back);
    for(let r=0;r<=ROWS;r++){const b=new T.Mesh(new T.BoxGeometry(W+.5,.18,1.7),wood);b.position.set(0,r*step,0);rack.add(b);const G=[];for(let i=0;i<16;i++){const s=new T.SphereGeometry(.235,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2);s.scale(1,.95,.14);s.translate((i-7.5)*.42,r*step-.05,.87);G.push(tint(s,i%2?SPRING.pink:0xfffdf8));}rack.add(new T.Mesh(merge(G),new T.MeshStandardMaterial({vertexColors:true,roughness:.6})));}
    for(const k of [-1,1]){const p=new T.Mesh(new T.CylinderGeometry(.15,.15,ROWS*step+1,20),wood);p.position.set(k*(W/2+.2),ROWS*step/2+.2,.55);rack.add(p);const q=new T.Mesh(new T.SphereGeometry(.27,20,14),pink);q.position.set(k*(W/2+.2),ROWS*step+.85,.55);rack.add(q);}
    const b=ribbonBow(SPRING.ribbon,1.05);b.position.set(0,ROWS*step+.55,1);rack.add(b);}
  {const g=new T.Mesh(new T.PlaneGeometry(60,40),mat(0x9bd668,.95));g.rotation.x=-Math.PI/2;g.position.y=-1.3;scene.add(g);const a=planting(scene,tuftGeo(),plantMat({sway:1.6}),900),f=planting(scene,FLOWER.daisy(undefined,1),plantMat({sway:.9,lit:.5}),120),u=planting(scene,FLOWER.tulip(),plantMat({sway:.9,lit:.5}),90);for(let i=0;i<900;i++)a.put(rnd(-9,9),-1.3,rnd(-7,5),rnd(.9,2));for(let i=0;i<200;i++)(i%2?f:u).put(rnd(-7,7),-1.3,rnd(.8,4.6),rnd(1,1.7),BLOOM[i%7]);}
  const cupG=(()=>{const p=[[0,0],[.3,0],[.33,.05],[.14,.12],[.12,.2],[.3,.34],[.36,.46],[.33,.46],[.24,.36]].map(q=>new T.Vector2(...q));return new T.LatheGeometry(p,26);})(),sparks=createSparks(scene,{max:260}),petals=createPetals(scene,120);
  const list=await eggs.all();let page=0,items=[],open=null,drag=null,spin=.5,off=0,offV=0;const slot=i=>[(i%COLS-1)*2.02,(ROWS-1-(i/COLS|0))*step+.09];
  topBar({title:'たまごの たな'});const box=el('div','shelfbar');root.append(box);
  async function build(){items.forEach(x=>x.g.removeFromParent());items=[];const now=list.slice().reverse().slice(page*PER,page*PER+PER);
    for(let i=0;i<PER;i++){const [x,y]=slot(i),g=new T.Group(),c=new T.Mesh(cupG,mat([SPRING.pink,SPRING.yellow,SPRING.mint,SPRING.lilac][i%4],.4));g.position.set(x,y,.1);g.add(c);rack.add(g);const it={g,e:now[i],i};items.push(it);if(now[i])savedEgg(now[i]).then(m=>{if(items[i]!==it)return;m.scale.setScalar(1.16);m.position.y=1.06;m.rotation.y=rnd(6);g.add(m);it.m=m;it.home=m.position.clone();}).catch(()=>{});}
    draw();}
  const pages=()=>Math.max(1,Math.ceil(list.length/PER));
  function draw(){box.innerHTML='';const b=(t,c,f,o={})=>{const q=el('button',c,t);q.onclick=()=>{sfx('tap');f(q);};if(o.off)q.disabled=true;box.append(q);return q;};
    if(open){box.className='shelfbar card';box.prepend(el('h1','',open.e.name),el('p','',open.e.date.replaceAll('-','.')+(open.e.stickers?'　シール '+open.e.stickers+'まい':'')));const r=el('div','two');box.append(r);const q=(t,c,f)=>{const z=el('button',c,t);z.onclick=()=>f(z);r.append(z);};q('もどす','sub',close);let sure=0;q('さよなら する','sub',async z=>{if(!sure){sure=1;z.textContent='ほんとに？ きえちゃうよ';return;}const e=open.e;await eggs.remove(e.id);list.splice(list.indexOf(e),1);sfx('gust');petals.pop(open.m.getWorldPosition(new T.Vector3()),60,{speed:6});open=null;page=Math.min(page,pages()-1);build();});return;}
    box.className='shelfbar';if(pages()>1)b('‹','round pg',()=>{page=(page+pages()-1)%pages();build();});b(list.length?'あたらしい たまごを つくる':'さいしょの たまごを つくる！','big',()=>location.href='./?play=paint'+(query.has('back')?'&back='+query.get('back'):''));if(pages()>1)b('›','round pg',()=>{page=(page+1)%pages();build();});}
  function close(){sfx('tap');open=null;draw();}
  const ray=new T.Raycaster(),v=new T.Vector3(),q=new T.Vector3(),cv=stage.canvas;let moved=0;
  cv.addEventListener('pointerdown',e=>{audio.wake();drag={x:e.clientX,y:e.clientY};moved=0;});cv.addEventListener('pointermove',e=>{if(!drag)return;const d=e.clientX-drag.x;moved+=Math.abs(d)+Math.abs(e.clientY-drag.y);if(open?.m){open.m.rotation.y+=d*.012;open.m.rotation.x=clamp(open.m.rotation.x+(e.clientY-drag.y)*.007,-.8,.8);spin=0;}drag={x:e.clientX,y:e.clientY};});
  cv.addEventListener('pointerup',e=>{drag=null;if(moved>10)return;if(open){close();return;}ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);const h=ray.intersectObjects(items.filter(x=>x.m).map(x=>x.m))[0];if(h){open=items.find(x=>x.m===h.object);spin=.7;sfx('gem');sparks.burst(h.point,26,{speed:5,size:.5});draw();}});
  build();
  stage.start((dt,t)=>{wind.t.value=t;sky.userData.t.value=t;const P=stage.portrait;camera.position.set(Math.sin(t*.15)*.35,P?4.1:4,P?18.8:15.5);camera.lookAt(0,P?3.1:3.3,0);
    for(const x of items){if(!x.m)continue;const on=open===x;if(on){v.set(0,P?4.6:4.3,P?7:6);x.g.worldToLocal(v);x.m.position.lerp(v,1-Math.exp(-7*dt));x.m.scale.setScalar(damp(x.m.scale.x,2.1,7,dt));if(!drag)spin=damp(spin,.55,2,dt);x.m.rotation.y+=spin*dt;}else{x.m.position.lerp(x.home,1-Math.exp(-7*dt));x.m.scale.setScalar(damp(x.m.scale.x,1.16,7,dt));x.m.rotation.x=damp(x.m.rotation.x,0,5,dt);x.m.rotation.y+=dt*.25;}}
    if(Math.random()<dt*2)petals.add(q.set(rnd(-5,4),9,rnd(1,5)),v.set(.5,-.3,0),{s:.13,life:10});sparks.update(dt);petals.update(dt,.3);});
  window.V={stage,items,get open(){return open;}};
}
