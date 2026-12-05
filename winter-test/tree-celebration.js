import * as T from 'three';
import {tree,canWalk} from './layout.js';
import {plazaTreeBase} from './town.js';
import {santaDestinations} from './santa-destinations.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';

// Movie M4: after the last letter, Piyo and the Santa land by the plaza tree. Every strawberry Santa pops
// in around it, the tree grows a size bigger and fills with ornaments, a garland and a big star, and the
// Santas thank Piyo. The grown tree stays (saved as 'tree-grown').
// The Santas around the tree share the strawberry Santa model (light since #30); with the one who flew
// with Piyo that makes every Santa.
// The bigger tree is a second copy of the same fir model around the first one (the town's tree is merged
// into one static mesh and cannot be scaled on its own).
const GROW=1.2,SANTAS=santaDestinations.length-1; // all but the one who flew in with Piyo
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const pop=t=>{t=clamp(t);return t<.7?ease(t/.7)*1.15:1.15-.15*ease((t-.7)/.3);};

function starGeometry(outer,inner,points=5){
  const shape=new T.Shape();
  for(let i=0;i<points*2;i++){
    const a=i*Math.PI/points,r=i%2?inner:outer;
    if(i===0)shape.moveTo(Math.sin(a)*r,Math.cos(a)*r);else shape.lineTo(Math.sin(a)*r,Math.cos(a)*r);
  }
  shape.closePath();
  return new T.ShapeGeometry(shape);
}
function glowTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d'),gradient=g.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#fff6d8');gradient.addColorStop(.35,'#ffe29a88');gradient.addColorStop(1,'#ffe29a00');
  g.fillStyle=gradient;g.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

export function createTreeCelebration({scene,camera,fir,player,guide,grown,walkHeight}){
  const {x,z,height}=tree,width=height*.935;
  const base=()=>plazaTreeBase.y;
  // Radius of the fir's outline at a height (as a share of the tree height), from the town's ornament rings.
  const outline=h=>width*Math.max(.02,.262-.27*(h-.2));

  const big=new T.Group();big.visible=false;scene.add(big);
  const shell=new T.Mesh(fir.geometry,fir.material);
  shell.scale.set(width,height,width);shell.rotation.y=.36+.4;big.add(shell);
  const decorations=[];
  const ball=new T.SphereGeometry(1,10,8);
  const colors=[0xe24b5b,0xffd36b,0xfff3d6,0x8fc6ff,0xff9fb6,0xffc77c];
  for(let i=0;i<70;i++){
    const h=.22+.68*(i+.5)/70,a=i*2.4;
    const r=outline(h)+.2-.12*h,size=i%5===0?.22:.15;
    const mesh=new T.Mesh(ball,new T.MeshBasicMaterial({color:colors[i%colors.length]}));
    mesh.position.set(Math.sin(a)*r,height*h,Math.cos(a)*r);mesh.userData.size=size;mesh.scale.setScalar(0);
    big.add(mesh);decorations.push({mesh,at:h});
  }
  // A golden garland of beads winding up three times.
  const bead=new T.MeshBasicMaterial({color:0xffe08a});
  for(let i=0;i<150;i++){
    const u=i/150,h=.22+.68*u,a=u*Math.PI*2*3;
    const r=outline(h)+.08;
    const mesh=new T.Mesh(ball,bead);
    mesh.position.set(Math.sin(a)*r,height*h-.25*Math.sin(u*Math.PI*6)**2,Math.cos(a)*r);
    mesh.userData.size=.055;mesh.scale.setScalar(0);
    big.add(mesh);decorations.push({mesh,at:h});
  }
  const star=new T.Mesh(starGeometry(.95,.42),new T.MeshBasicMaterial({color:0xffd970,side:T.DoubleSide}));
  star.position.y=height*.985+.55;star.scale.setScalar(0);big.add(star);
  const halo=new T.Sprite(new T.SpriteMaterial({map:glowTexture(),transparent:true,depthWrite:false,fog:false}));
  halo.position.copy(star.position);halo.scale.set(0,0,1);big.add(halo);

  // Twinkles that rise around the tree while it grows.
  const twinkleMap=glowTexture();
  const twinkles=Array.from({length:40},(_,i)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:twinkleMap,transparent:true,depthWrite:false,fog:false,color:i%3?0xfff0b8:0xffc4d2}));
    sprite.visible=false;scene.add(sprite);
    return {sprite,a:i*2.4,speed:.6+(i*.37)%1*.8,lift:(i*.61)%1};
  });

  const crowd=new T.Group();scene.add(crowd);
  const santas=[];
  let crowdModel=null;
  function loadCrowd(){
    crowdModel??=new GLTFLoader().loadAsync(new URL('./assets/strawberry-santa.glb',import.meta.url).href).then(({scene:model,animations})=>{
      const box=new T.Box3().setFromObject(model),scale=1/(box.max.y-box.min.y);
      model.scale.setScalar(scale);model.position.y=-box.min.y*scale;
      return {model,clip:T.AnimationClip.findByName(animations,'Poyon_Hop')};
    }).catch(error=>{console.warn('いちごサンタたち',error);return null;});
    return crowdModel;
  }
  // Spread around the tree, leaving the side toward `open` (Piyo and the camera) free.
  async function makeCrowd(open,shown){
    const src=await loadCrowd();
    if(!src||santas.length)return;
    for(let i=0;i<SANTAS;i++){
      const a=open+Math.PI*(.32+1.36*i/(SANTAS-1)),r=tree.radius+1.25;
      const holder=new T.Group(),model=src.model.clone();
      holder.add(model);
      const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
      holder.position.set(px,walkHeight(px,pz),pz);
      holder.rotation.y=a+(i%2?.25:-.25);holder.scale.setScalar(shown?1:0);
      const mixer=src.clip?new T.AnimationMixer(model):null;
      mixer?.clipAction(src.clip).play();
      crowd.add(holder);santas.push({holder,mixer,offset:i*.37,duration:src.clip?.duration??1});
    }
  }
  let idle=0;

  function setGrowth(g){
    big.visible=g>0;
    big.position.set(x,base(),z);
    big.scale.setScalar(1+(GROW-1)*ease(g));
  }
  function setDecorations(t){
    for(const {mesh,at} of decorations)mesh.scale.setScalar(mesh.userData.size*pop(t*1.4-at));
    const s=pop(t*1.6-1.2);
    star.scale.setScalar(s);star.rotation.y+=.01;
    halo.scale.set(3.6*s,3.6*s,1);
  }
  // After the scene the Santas stay around the grown tree, facing the bridge side of the plaza.
  if(grown){setGrowth(1);setDecorations(2);void makeCrowd(Math.atan2(4.4-x,-62-z),true);}

  // Lines at the end of the scene (in the same box as the other Santa scenes).
  const box=document.createElement('section');
  box.className='santa-meeting';box.hidden=true;
  const speaker=document.createElement('strong');speaker.textContent='いちごサンタたち';
  const text=document.createElement('p');text.setAttribute('aria-live','polite');
  const button=document.createElement('button');button.type='button';
  const skip=document.createElement('button');skip.type='button';skip.className='celebration-skip';skip.textContent='スキップ';
  box.append(speaker,text,button);document.body.append(box,skip);skip.hidden=true;
  const lines=[
    'みんな、そろったね！',
    'ピヨちゃんの おかげで、\nツリーが こんなに 大きく なったよ！',
    'ほんとうに ありがとう！'
  ];

  let active=false,time=0,lineIndex=-1,done=null,spin=0;
  const center=new T.Vector3(),eye=new T.Vector3(),fromEye=new T.Vector3();
  const ray=new T.Raycaster(),from=new T.Vector3(),to=new T.Vector3();
  ray.camera=camera;
  const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
  let fromFov=50,reach=10;
  const LINES_AT=8.4,END=99;
  function showLine(){
    text.textContent=lines[lineIndex];
    button.textContent=lineIndex===lines.length-1?'どういたしまして':'つぎへ';
  }
  button.onclick=()=>{
    if(++lineIndex<lines.length){showLine();return;}
    finish();
  };
  skip.onclick=()=>finish();
  function finish(){
    if(!active)return;
    active=false;box.hidden=true;skip.hidden=true;document.body.classList.remove('santa-meeting-open');
    setGrowth(1);setDecorations(2);
    for(const t of twinkles)t.sprite.visible=false;
    for(const s of santas)s.holder.scale.setScalar(1);
    const next=done;done=null;next?.();
  }

  return {
    active:()=>active,preload:()=>void loadCrowd(),
    seek:t=>{time=t;}, // inspect only (game.js townTest)
    start(onDone){
      if(active)return;
      active=true;time=0;lineIndex=-1;done=onDone;
      void makeCrowd(Math.atan2(player.position.x-x,player.position.z-z),false);
      // Piyo and the Santa stand in front of the tree, facing it.
      const a=Math.atan2(player.position.x-x,player.position.z-z),r=tree.radius+2.4;
      const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
      player.position.set(px,walkHeight(px,pz),pz);player.rotation.y=a+Math.PI;
      const gx=x+Math.sin(a+.38)*(r+.2),gz=z+Math.cos(a+.38)*(r+.2);
      guide.position.set(gx,walkHeight(gx,gz),gz);guide.rotation.y=a+Math.PI;guide.visible=true;
      // The camera looks from Piyo's side, turned toward open paving so no house stands in front of it.
      const narrow=camera.aspect<.8;
      const ground=(angle,d)=>[.55,.7,.85,1].every(u=>canWalk(x+Math.sin(angle)*d*u,z+Math.cos(angle)*d*u,.3));
      // Nothing (a wall, a roof, a flower box) between the camera and the two, nor the tree, all through the turn.
      const blockers=scene.children.filter(o=>o!==player&&o!==guide&&o!==crowd&&o!==big&&o.visible);
      const seen=(angle,d)=>{
        for(const sway of [-.12,0,.12])for(const lift of [0,1]){
          const at=angle+sway;
          from.set(x+Math.sin(at)*d,base()+2.2+lift*5,z+Math.cos(at)*d);
          const h=.35+.4*lift,edge=outline(h)*GROW+.4;
          const targets=[[x+Math.sin(a)*r,player.position.y+.7,z+Math.cos(a)*r],[x+Math.sin(at)*edge,base()+height*h,z+Math.cos(at)*edge]];
          for(const [tx,ty,tz] of targets){
            to.set(tx,ty,tz).sub(from);const length=to.length();
            ray.set(from,to.normalize());ray.far=length;
            if(ray.intersectObjects(blockers,true).some(hit=>hit.object.isMesh&&shown(hit.object)))return false;
          }
        }
        return true;
      };
      reach=narrow?12:10;
      spin=a;
      const turns=[0,.25,-.25,.5,-.5,.75,-.75,1,-1,1.3,-1.3,1.6,-1.6,2,-2,2.5,-2.5,Math.PI];
      found:for(const test of [(t,d)=>ground(t,d)&&seen(t,d),seen,ground])for(const d of [reach,reach*.85,reach*.7,reach*.55])for(const turn of turns){
        if(test(a+turn,d)){spin=a+turn;reach=d;break found;}
      }
      fromEye.copy(camera.position);fromFov=camera.fov;
      document.body.classList.add('santa-meeting-open');skip.hidden=false;
    },
    update(dt){
      if(!active){
        idle+=dt;
        for(const s of santas)s.mixer?.setTime(((idle+s.offset)*.9)%s.duration);
        return;
      }
      time+=dt;
      for(const [i,s] of santas.entries()){
        s.holder.scale.setScalar(pop((time-1-i*.28)/.6));
        s.mixer?.setTime(((time+s.offset)*.9)%s.duration);
      }
      if(time>=3.4&&time-dt<3.4)window.WinterAudio?.sfx('fanfare'); // as the tree starts to grow
      const grow=clamp((time-3.4)/3.6);
      setGrowth(grow);setDecorations(clamp((time-3.4)/4.4)*2);
      const live=time>3.2&&time<9;
      twinkles.forEach((t,i)=>{
        const u=((time-3.2)*t.speed*.35+t.lift)%1;
        t.sprite.visible=live;
        if(!live)return;
        const h=height*GROW*u,r=outline(u)*GROW+.6;
        t.sprite.position.set(x+Math.sin(t.a+time*.8)*r,base()+h,z+Math.cos(t.a+time*.8)*r);
        t.sprite.scale.setScalar(.5*Math.sin(u*Math.PI));
      });
      if(lineIndex<0&&time>=LINES_AT){lineIndex=0;showLine();box.hidden=false;button.focus();}
      if(time>END)finish();
    },
    // A slow turn around the tree, from far and low up to the star, then back down to the two in front.
    frame(){
      if(!active)return;
      const narrow=camera.aspect<.8;
      const look=ease(clamp((time-3)/4))*(1-ease(clamp((time-LINES_AT+.6)/1.4)));
      const angle=spin+.12*Math.sin(time*.25);
      const distance=reach;
      center.set(x,base()+height*(.35+.4*look),z);
      eye.set(x+Math.sin(angle)*distance,base()+2.2+look*5,z+Math.cos(angle)*distance);
      const blend=ease(time/1.4);
      camera.position.lerpVectors(fromEye,eye,blend);
      camera.lookAt(center);
      camera.fov=fromFov+((narrow?78:60)-fromFov)*blend;
      camera.updateProjectionMatrix();
    }
  };
}
