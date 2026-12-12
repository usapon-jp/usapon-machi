import * as T from 'three';
import {tree,castle} from './layout.js';

const clamp=T.MathUtils.clamp;
const offsets=[[0,0],[-1,1],[-2,2],[1,1],[2,-1],[0,-2],[-2,-1],[-2,2],[0,1],[2,2],[2,-1],[0,-2],[-2,0],[1,2],[0,0]];
const sound=name=>window.WinterAudio?.sfx?.(name);

// Follow the town's terraces, then approach the castle from the south.
// Offsets are in the moving plane perpendicular to the course.
export function createBroomGame({scene,camera,player,walkHeight,broom,text}){
  let advance=null;
  function play(){
    return new Promise(resolve=>{
      const home=player.position.clone(),rotation=player.rotation.clone();
      const eye=camera.position.clone(),look=camera.quaternion.clone(),fov=camera.fov;
      const path=new T.CatmullRomCurve3([
        [tree.x-4,tree.z+3,9],[11,-68,11],[26,-69,12],[29,-83,12],
        [15,-91,13],[-7,-85,12],[-20,-91,11],[-19,-104,13],
        [-4,-111,12],[12,-109,11],[castle.x,-117,11],[castle.x,castle.z+9,7]
      ].map(([x,z,h])=>new T.Vector3(x,walkHeight(x,z)+h,z)));
      const length=path.getLength();
      function frame(u){
        const p=path.getPointAt(u),dir=path.getTangentAt(u);
        dir.y=0;dir.normalize();
        return {p,dir,right:new T.Vector3(-dir.z,0,dir.x)};
      }
      const world=new T.Group(),ride=broom();
      scene.add(world);player.add(ride);
      const geo=new Set(),mats=new Map();
      function mesh(parent,g,color){
        geo.add(g);
        if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color,fog:false}));
        const m=new T.Mesh(g,mats.get(color));parent.add(m);return m;
      }
      const cube=new T.BoxGeometry(),bead=new T.OctahedronGeometry(.12);
      const hoop=new T.TorusGeometry(1.72,.078,8,56),rim=new T.TorusGeometry(1.85,.022,5,48);
      const star=new T.Shape();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,r=i%2?.34:.72;
        star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
      }
      star.closePath();
      const starShape=new T.ExtrudeGeometry(star,{depth:.12,bevelThickness:.04,bevelSize:.04,bevelSegments:2});
      const items=[],rings=[],sparks=[];
      function add(u,x,y,kind){
        const {p,right,dir}=frame(u),g=new T.Group();
        g.position.copy(p).addScaledVector(right,x);g.position.y+=y;
        g.lookAt(g.position.clone().sub(dir));world.add(g);
        const item={g,u,x,y,kind};items.push(item);
        if(kind==='ring'){
          rings.push(item);
          item.band=mesh(g,hoop,0xffdb67);mesh(g,rim,0xfff7d1);
          for(let j=0;j<12;j++)mesh(g,bead,0xfff9d8).position.set(1.73*Math.sin(j*Math.PI/6),1.73*Math.cos(j*Math.PI/6),0);
        }else if(kind==='star')mesh(g,starShape,0xffdf39);
        else{
          const gold=kind==='gold',wrap=gold?0xffb21c:0xdd3750,ribbon=gold?0xfffbd0:0xffdb7a;
          const box=(c,w,h,d,y)=>{const b=mesh(g,cube,c);b.scale.set(w,h,d);b.position.y=y;return b;};
          box(wrap,.78,.65,.78,0);box(gold?0xffd448:0xff6070,.86,.18,.86,.29);
          box(ribbon,.15,.74,.88,.04);box(ribbon,.88,.74,.15,.04);
          for(const s of [-1,1]){const bow=box(ribbon,.35,.13,.16,.49);bow.position.x=s*.15;bow.rotation.z=s*.45;}
        }
      }
      offsets.forEach(([x,y],i)=>{
        const u=(i+1)/16;
        add(u,x,y,'ring');
        add(u-.019,x,y,[2,7,11].includes(i)?'star':i%4===3?'gold':'gift');
        add(u+.018,x*.65,y*.65,'gift');
        add(u+.026,x>0?-2.6:2.6,-y,i%3?'gift':'gold');
      });
      const ui=document.createElement('div');
      ui.className='flight-ui';
      ui.innerHTML='<div class="flight-top"><b></b><span></span><button></button></div><progress max="1" value="0"></progress><strong></strong><div class="flight-guide">➤</div><section><h2></h2><p></p><button class="xg-btn main"></button></section><footer></footer>';
      document.body.append(ui);document.body.classList.add('gift-flight');
      const q=s=>ui.querySelector(s),guide=q('.flight-guide');
      q('h2').textContent=text.title;q('p').textContent=text.how;
      q('section button').textContent=text.start;q('.flight-top button').textContent=text.quit;
      let running=false,elapsed=0,u=0,x=0,y=0,tx=0,ty=0,drag=null;
      let score=0,combo=0,bestCombo=0,boost=0,magnet=0,flash=0,arrival=0;
      const keys=new Set(),events=new AbortController();
      const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal,capture:true});
      const start=()=>{running=true;q('section').hidden=true;sound('broom');};
      q('section button').onclick=start;
      q('.flight-top button').onclick=()=>finish(null);
      listen(window,'keydown',e=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Enter'].includes(e.key))return;
        e.preventDefault();e.stopImmediatePropagation();
        if(e.key==='Escape')finish(null);
        else if(e.key==='Enter'&&!running)start();
        else keys.add(e.key);
      });
      listen(window,'keyup',e=>keys.delete(e.key));
      listen(window,'blur',()=>{keys.clear();drag=null;});
      listen(ui,'pointerdown',e=>{
        if(!running||!e.isPrimary||e.target.closest('button'))return;
        ui.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,tx,ty];
      });
      listen(ui,'pointermove',e=>{
        if(!drag)return;
        const scale=9/Math.min(innerWidth,innerHeight);
        tx=drag[2]+(e.clientX-drag[0])*scale;ty=drag[3]-(e.clientY-drag[1])*scale;
      });
      for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(ui,name,()=>drag=null);
      function finish(result){
        advance=null;events.abort();ui.remove();document.body.classList.remove('gift-flight');
        player.remove(ride);scene.remove(world);
        geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
        player.position.copy(home);player.rotation.copy(rotation);
        camera.position.copy(eye);camera.quaternion.copy(look);camera.fov=fov;camera.updateProjectionMatrix();
        resolve(result);
      }
      function collect(item){
        const {kind,g}=item;
        if(kind==='star')magnet=5;
        if(kind==='ring'){boost=1.25;bestCombo=Math.max(bestCombo,++combo);}
        const n=(kind==='gold'?5:kind==='ring'?2:kind==='star'?0:1)*(magnet>0?2:1);
        score+=n;flash=.8;
        q('strong').textContent=kind==='star'?text.star:kind==='ring'?text.chain(n,combo):'+'+n;
        sound(kind==='ring'?'sparkle':kind==='star'?'fanfare':'ping'+(score%14));
        for(let i=0;i<14;i++){
          const s=mesh(world,bead,i%2?0xffdd5b:0xfffbee);
          s.position.copy(g.position);
          sparks.push({s,v:new T.Vector3(Math.random()-.5,Math.random()-.35,Math.random()-.5).multiplyScalar(8),life:.58});
        }
        item.done=true;g.visible=false;
      }
      advance=dt=>{
        if(running&&!arrival){
          elapsed+=dt;boost=Math.max(0,boost-dt);magnet=Math.max(0,magnet-dt);flash-=dt;
          u=Math.min(1,u+dt*(1+boost*.26)/59);
          tx+=dt*5*(keys.has('ArrowRight')-keys.has('ArrowLeft'));
          ty+=dt*5*(keys.has('ArrowUp')-keys.has('ArrowDown'));
          tx=clamp(tx,-3,3);ty=clamp(ty,-2.6,2.6);
          x+=(tx-x)*(1-Math.exp(-9*dt));y+=(ty-y)*(1-Math.exp(-9*dt));
        }
        const {p,dir,right}=frame(u),portrait=camera.aspect<1;
        const center=p.clone().addScaledVector(right,x);center.y+=y;
        player.position.copy(center);player.position.y-=.8;
        player.rotation.set(0,Math.atan2(dir.x,dir.z),0);
        const distance=portrait?11:7;
        camera.position.copy(p).addScaledVector(dir,-distance).addScaledVector(right,x*.45);
        camera.position.y+=distance*.42+y*.4;
        const aim=p.clone().addScaledVector(dir,5).addScaledVector(right,x*.3);
        aim.y+=.55+y*.25;camera.lookAt(aim);
        const desired=portrait?65:56;
        if(camera.fov!==desired){camera.fov=desired;camera.updateProjectionMatrix();}
        for(const item of items){
          const {g,kind}=item;if(item.done)continue;
          const delta=(item.u-u)*length;
          g.visible=delta<=29;
          if(!g.visible)continue;
          g.scale.setScalar(clamp((29-delta)/5,0,1));
          if(kind!=='ring')g.rotation.y+=dt*1.6;
          if(kind==='ring'){
            if(delta<=0){
              if(Math.hypot(x-item.x,y-item.y)<1.84)collect(item);
              else{combo=0;item.done=true;g.visible=false;}
            }
          }else{
            const d=g.position.distanceTo(center);
            if(magnet>0&&kind!=='star'&&d<7)g.position.lerp(center,1-Math.exp(-7*dt));
            if(running&&d<(magnet?1.5:1.15)&&Math.abs(delta)<7)collect(item);
            else if(delta < -3){item.done=true;g.visible=false;}
          }
        }
        for(let i=sparks.length-1;i>=0;i--){
          const a=sparks[i];a.life-=dt;a.s.position.addScaledVector(a.v,dt);a.v.y-=dt*5;
          a.s.scale.setScalar(Math.max(0,a.life*3));
          if(a.life<=0){world.remove(a.s);sparks.splice(i,1);}
        }
        const next=rings.find(r=>r.g.visible);
        guide.hidden=!next||!running;
        if(next){

          next.band.scale.setScalar(1+.036*Math.sin(elapsed*6));
          const dx=next.x-x,dy=next.y-y,ok=Math.hypot(dx,dy)<1.65;
          guide.textContent=ok?'✓':'➤';
          guide.style.transform='translateX(-50%) rotate('+(ok?0:Math.atan2(-dy,dx))+'rad)';
        }
        q('progress').value=u;q('b').textContent=text.score(score);
        q('span').textContent=text.time(Math.ceil(60-elapsed));
        q('strong').hidden=flash<=0;
        q('footer').textContent=magnet?text.magnet(Math.ceil(magnet)):running?text.help:'';
        if(u>=1||elapsed>=60){
          if(!arrival){sound('fanfare');q('footer').textContent=text.goal;}
          arrival+=dt;q('footer').textContent=text.goal;
          if(arrival>=1)finish({score,bestCombo});
        }
      };
      advance(0);
    });
  }
  return {play,frame:dt=>advance?.(dt),active:()=>!!advance};
}
