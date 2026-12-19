// Christmas Present release adapter; village, friends trial, flight physics, and shared assets remain unchanged.
import {flightFlow,sparkField} from '../flight-flow.js?v=scenic-ab1';
import {treasures} from '../flight-treasures.js?v=13';
import {fireworks} from '../flight-art.js?v=13';
import {prizes,decorate,trailFor,victory,showAwardCards,PRIZE_TEXT} from '../flight-prizes.js?v=10';
import {controls,racer,night,raceText as text} from './flight-race.js?v=2';
import * as T from 'three';
import {tree,castle,riverZ,waterY} from '../layout.js';

const clamp=T.MathUtils.clamp;
const offsets=[[0,0],[-1,1],[-2,2],[1,1],[2,-1],[0,-2],[-2,-1],[-2,2],[0,1],[2,2],[2,-1],[0,-2],[-2,0],[1,2],[0,0]];
const sound=name=>window.WinterAudio?.sfx?.(name);
// The first overlook after the river climb. Reserve this gap for looking at the lit village.
const scenicFrom=.315,scenicUntil=.410;

// Follow the town's terraces, then approach the castle from the south.
// Offsets are in the moving plane perpendicular to the course.
export function createBroomGame({scene,camera,player,walkHeight,broom,scenic=false,rewards=false,openGallery}){
  let advance=null,snap=null,landed=false;
  function play(){
    if(advance)return Promise.resolve(null);
    return new Promise(resolve=>{
      const home=player.position.clone(),rotation=player.rotation.clone();
      const eye=camera.position.clone(),look=camera.quaternion.clone(),fov=camera.fov;
      // Start alongside the plaza tree, skim the river east of the bridge, then
      // climb above the houses. Use world heights so water and rooftops stay clear.
      const path=new T.CatmullRomCurve3([
        [tree.x+5.8,tree.z+1.5,15],[9,-62.7,11.6],[14,riverZ(14),waterY+4.6],
        [23,riverZ(23),waterY+4.6],[31,-61,13.5],[33,-70,22],
        [28,-81,30],[15,-87,32],[0,-83,31],[-13,-81,32],
        [-20,-91,34],[-13,-101,33],[1,-104,28],[13,-108,23.8],
        [castle.x,-117,23],[castle.x,castle.z+9,21.8]
      ].map(([x,z,h])=>new T.Vector3(x,h,z)));
      path.arcLengthDivisions=900;
      const length=path.getLength();
      function frame(u){
        const p=path.getPointAt(u);
        const dir=path.getPointAt(Math.min(1,u+.015)).sub(path.getPointAt(Math.max(0,u-.015)));
        dir.y=0;dir.normalize();
        return {p,dir,right:new T.Vector3(-dir.z,0,dir.x)};
      }
      const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const smooth=(a,b,v)=>T.MathUtils.smootherstep(v,a,b);
      // Keep the rival and its pickup windows on the same scaled clock.
      const pace=calm?1:1.7,limit=Math.ceil(60/pace);
      let zoom=0,roll=0,speed=1;
      const resetSmall=n=>Math.abs(n)<.0001;
      const upAxis=new T.Vector3(0,1,0);
      let yaw=0,tilt=0,pull=0;
      function follow(dt,center,dir,right,portrait){
        const low=smooth(.03,.12,u)*(1-smooth(.19,.32,u));
        const high=smooth(.31,.56,u)*(1-smooth(.70,.92,u));
        const above=smooth(.54,.71,u)*(1-smooth(.72,.86,u));
        const rise=smooth(.11,.20,u)*(1-smooth(.22,.32,u));
        const autoPitch=calm?.39:.33-.31*low-.16*rise+.29*high+.66*above;
        const view=ctl.view;
        view.min=Math.min(.04,autoPitch)-autoPitch;
        view.max=1.45-autoPitch;
        const blend=calm?1:1-Math.exp(-dt*18);
        yaw+=Math.atan2(Math.sin(view.yaw-yaw),Math.cos(view.yaw-yaw))*blend;
        tilt+=(view.pitch-tilt)*blend;
        pull+=(view.distance-pull)*blend;
        if(resetSmall(Math.sin(yaw/2)))yaw=0;
        if(resetSmall(tilt))tilt=0;
        if(resetSmall(pull))pull=0;
        const pitch=clamp(autoPitch+tilt,Math.min(.04,autoPitch),1.45);
        const distance=pull+(portrait?10.3:7.25)+(calm?0:high*2.4+above*2.7-low*.9);
        const ahead=path.getPointAt(Math.min(1,u+.047)).sub(path.getPointAt(Math.max(0,u-.025)));
        ahead.y=0;ahead.normalize();
        const turn=ahead.dot(right);
        // Drift beside the two riders at the crest. The look target always follows
        // the rider, so a sharp curve cannot fling them outside a narrow screen.
        const drift=calm?0:Math.sin((u-.30)*Math.PI*4)*high*.42;
        const heading=dir.clone().lerp(ahead,.69).addScaledVector(right,drift).normalize();
        heading.applyAxisAngle(upAxis,-yaw);
        const anchor=center.clone().addScaledVector(right,-x*.38);
        anchor.y-=y*.36;
        camera.position.copy(anchor).addScaledVector(heading,-distance*Math.cos(pitch));
        camera.position.y+=distance*Math.sin(pitch);
        if(yaw||tilt||pull){
          const eye=camera.position;
          eye.y=Math.max(eye.y,walkHeight(eye.x,eye.z)+.8);
        }
        const target=anchor.clone().addScaledVector(heading,1.8*Math.sin(pitch));
        target.y+=distance*(portrait?.145:.158)*Math.cos(pitch);
        // Look up into the climb before Piyo reaches it.
        if(!calm)target.y+=rise*.88;
        camera.lookAt(target);
        roll+=((calm?0:clamp(-turn*.36+bank*.21,-.145,.145))-roll)*(1-Math.exp(-3*dt));
        camera.rotateZ(roll);
        zoom+=((calm?0:clamp((speed-1)*1.54,0,1))-zoom)*(1-Math.exp(-4*dt));
        const desired=(portrait?65:56)+zoom*10+(calm?0:8-high*4);
        if(Math.abs(camera.fov-desired)>.01){camera.fov=desired;camera.updateProjectionMatrix();}
        return Math.asin(clamp((camera.position.y-target.y)/camera.position.distanceTo(target),-1,1));
      }
      const world=new T.Group(),ride=broom();
      // The reused ride was hidden at the previous finish for the celebration photo.
      ride.visible=true;
      scene.add(world);player.add(ride);
      const flow=flightFlow(world,frame,length,calm);
      const sky=night(scene,world,scenic),trail=trailFor(world);
      const art=treasures();
      const items=[],rings=[],sparks=sparkField(world);
      function add(u,x,y,kind,scenicStar=false){
        if(scenic&&!scenicStar&&u>=scenicFrom&&u<scenicUntil)return;
        const {p,right,dir}=frame(u),g=new T.Group();
        if(scenicStar)g.name='scenic-dash-star';
        g.position.copy(p).addScaledVector(right,x);g.position.y+=y;
        g.lookAt(g.position.clone().sub(dir));world.add(g);
        const figure=art.create(kind);
        g.add(figure);
        const item={g,u,x,y,kind,figure,scenicStar};items.push(item);
        if(kind==='ring'){
          item.facing=g.quaternion.clone();
          rings.push(item);
        }
      }
      offsets.forEach(([x,y],i)=>{
        const u=(i+1)/16;
        add(u,x,y,'ring');
        add(u-.019,x,y,[1,3,6,8,11,13].includes(i)?'star':[2,7,12].includes(i)?'magnet':i%4===3?'gold':'gift');
        add(u+.018,x*.65,y*.65,'gift');
        add(u+.026,x>0?-2.6:2.6,-y,i%3?'gift':'gold');
      });
      // The straight line picks this charge up without steering. Place it below
      // the rider's eye line and leave dash timing to the existing button.
      if(scenic)add(.350,.16,-.64,'star',true);
      const ui=document.createElement('div');
      ui.className='flight-ui';
      document.body.append(ui);document.body.classList.add('gift-flight');
      const q=s=>ui.querySelector(s),events=new AbortController();
      let running=false,elapsed=0,u=0,x=0,y=0,tx=0,ty=0,bank=0,level=-1;
      let score=0,combo=0,bestCombo=0,boost=0,flash=0,fever=0,arrival=0,result=null,party=0;
      const ctl=controls(ui,m=>{level=m;running=true;sound('broom');},()=>finish(null),events.signal,{rewards,openGallery});
      const guide=q('.flight-guide'),ai=racer(frame,scenic?items.filter(item=>!item.scenicStar):items,offsets,world);
      const viewWeight=()=>scenic?smooth(scenicFrom,scenicFrom+.018,u)*
        (1-smooth(scenicUntil-.019,scenicUntil,u)):0;
      ai.loaded.then(()=>{if(!events.signal.aborted)q('section .main').disabled=false;})
        .catch(()=>{q('.summary').textContent=text.loadError;});
      function finish(result){

        sparks.dispose();flow.dispose();sky.dispose();trail.dispose();landed=false;snap=null;advance=null;
        ai.actor.traverse(o=>{if(o.userData.original)o.material.dispose();});events.abort();ui.remove();
        player.remove(ride);scene.remove(world);
        art.dispose();
        player.position.copy(home);player.rotation.copy(rotation);
        camera.position.copy(eye);camera.quaternion.copy(look);camera.fov=fov;camera.updateProjectionMatrix();
        resolve(result);
      }
      function collect(item){
        const {kind,g}=item;
        if(kind==='star')ctl.stars=Math.min(3,ctl.stars+1);
        if(kind==='magnet')ctl.magnets=Math.min(3,ctl.magnets+1);
        if(kind==='ring'){boost=.88;bestCombo=Math.max(bestCombo,++combo);}
        if(kind==='ring'&&combo%5===0)fever=5;
        const n=kind==='ring'?2:kind==='gold'?5:kind==='gift'?(fever?5:1):0;
        score+=n;flash=.8;
        q('strong').textContent=kind==='star'?(ctl.stars===3?text.ready:text.star):kind==='magnet'?text.pull+' +1':kind==='ring'?text.chain(n,combo):'+'+n;
        sound(kind==='ring'?'sparkle':kind==='star'?'fanfare':'ping'+(score%14));
        if(kind==='ring'&&!calm){
          // Leave an expanding arc of sparks as the wreath passes the rider.
          const {dir}=frame(u);
          for(let i=0;i<32;i++){
            const a=i*Math.PI/16;
            const radial=new T.Vector3(Math.cos(a),Math.sin(a),0).applyQuaternion(g.quaternion);
            const p=g.position.clone().addScaledVector(radial,1.8);
            sparks.add(p,radial.multiplyScalar(6).addScaledVector(dir,-8),.49,i%4?.43:.78);
          }
        }
        for(let i=0;i<14;i++){
          const v=new T.Vector3(Math.random()-.5,Math.random()-.35,Math.random()-.5).multiplyScalar(8);
          sparks.add(g.position.clone(),v,.58,i%3?.37:.72);
        }
        item.done=true;g.visible=false;
      }
      advance=dt=>{
        if(result){celebrate(dt);return;}
        if(running){
          elapsed+=dt;
          ai.step(dt*pace,level,u,elapsed*pace);
          boost=Math.max(0,boost-dt);fever=Math.max(0,fever-dt);flash-=dt;
          ctl.magnet=Math.max(0,ctl.magnet-dt);ctl.dash=Math.max(0,ctl.dash-dt);
          const thrust=1+.31*smooth(0,.68,boost)+(ctl.dash?.32+.17*(ctl.power-1):0);
          speed+=(thrust-speed)*(1-Math.exp(-dt*(thrust>speed?10:5)));
          u=Math.min(1,u+dt*pace*speed/59);
          const keys=ctl.keys;
          const vx=ctl.sx+keys.has('ArrowRight')-keys.has('ArrowLeft');
          const vy=ctl.sy+keys.has('ArrowUp')-keys.has('ArrowDown');
          const sideLimit=3+.9*viewWeight();
          tx=clamp(tx+dt*vx*5.8,-sideLimit,sideLimit);ty=clamp(ty+dt*vy*5.8,-2.6,2.6);
          const target=rings.find(o=>!o.done);
          if(target&&target.u-u<.021&&Math.hypot(tx-target.x,ty-target.y)<1.26&&!vx&&!vy){
            tx+=(target.x-tx)*Math.min(1,dt*3.4);ty+=(target.y-ty)*Math.min(1,dt*3.4);
          }
          x+=(tx-x)*(1-Math.exp(-14*dt));y+=(ty-y)*(1-Math.exp(-14*dt));
          bank+=(-vx*.27-bank)*(1-Math.exp(-7*dt));
        }
        const {p,dir,right}=frame(u),portrait=camera.aspect<1;
        const center=p.clone().addScaledVector(right,x);center.y+=y;
        player.position.copy(center);player.position.y-=.8;
        player.rotation.set(calm?0:.06+.22*zoom,Math.atan2(dir.x,dir.z),bank,'YXZ');
        sky.light.position.copy(center);sky.light.position.y+=2;
        decorate(ride,prizes.style);
        trail(player.position,dt,running&&(prizes.trail||!!ctl.dash||!!fever),ctl.dash>0&&ctl.power===3);
        if(running){
          const near=1-T.MathUtils.smoothstep(Math.abs(ai.u-u)*length,1,4);
          if(near>0&&Math.abs(ai.y-y)<1.6){
            const gap=ai.x-x;
            if(Math.abs(gap)<1.7)ai.actor.position.addScaledVector(right,near*(1.7-gap));
          }
        }
        const viewPitch=follow(dt,center,dir,right,portrait);
        const scenery=running&&scenic&&u>=scenicFrom&&u<scenicUntil,weight=viewWeight();
        if(scenic)ui.toggleAttribute('data-scenic-window',scenery);
        flow.update(u,zoom,camera.aspect,running,weight);
        if(scenic)sky.windowGlow(weight);
        for(const item of items){
          const {g,kind}=item;if(item.done)continue;
          const delta=(item.u-u)*length;
          g.visible=item.scenicStar?scenery&&delta<=11&&delta>=-3:
            delta<=29&&!(scenic&&(scenery||(u<scenicUntil&&item.u>=scenicUntil)));
          if(!g.visible)continue;
          const wake=scenic&&u>=scenicUntil?smooth(scenicUntil,scenicUntil+.016,u):1;
          g.scale.setScalar(item.scenicStar?.86*clamp((11-delta)/2,0,1):
            wake*clamp((29-delta)/5,0,1));
          if(kind!=='ring'){
            g.lookAt(camera.position);
            const phase=elapsed*2.8+item.u*47;
            if(kind==='gift'||kind==='gold'){
              art.wrap(item.figure,kind==='gold'||fever>0);
              item.figure.rotation.set(.27,elapsed*1.58+item.u*22,.056*Math.sin(phase));
            }else{
              item.figure.rotation.set(.085,.23*Math.sin(phase),kind==='magnet'?-.36+.09*Math.sin(phase):.11*Math.sin(phase));
            }
          }
          if(kind==='ring'){
            // Keep the wreath opening legible from overhead. Hit tests stay in course space.
            g.quaternion.copy(item.facing).slerp(camera.quaternion,.72*smooth(.32,1.2,viewPitch));
            if(delta<=0){
              if(Math.hypot(x-item.x,y-item.y)<1.94)collect(item);
              else{combo=0;item.done=true;g.visible=false;}
            }
          }else{
            const d=g.position.distanceTo(center);
            if(ctl.magnet>0&&(kind==='gift'||kind==='gold')&&d<7)g.position.lerp(center,1-Math.exp(-7*dt));
            if(running&&d<(ctl.magnet?1.5:1.15)&&Math.abs(delta)<7)collect(item);
            else if(delta < -3){item.done=true;g.visible=false;}
          }
        }
        sparks.step(dt);
        const next=rings.find(r=>r.g.visible);
        guide.hidden=!next||!running;
        if(next){

          next.figure.scale.setScalar(1+.036*Math.sin(elapsed*6));
          const dx=next.x-x,dy=next.y-y,ok=Math.hypot(dx,dy)<1.8;
          guide.textContent=ok?'✓':'➤';
          guide.style.transform='translateX(-50%) rotate('+(ok?0:Math.atan2(-dy,dx))+'rad)';
        }
        q('progress').value=u;q('.flight-top b output').textContent=scenic?score+' 点':text.score(score);
        q('.flight-top i output').textContent=text.vs(ai.score);
        q('span').textContent=text.time(Math.max(0,Math.ceil(limit-elapsed)));
        q('strong').hidden=flash<=0||scenery;
        ctl.draw();
        const status=[fever?text.fever:'',ctl.dash?text.boost(ctl.power):'',ctl.magnet?text.magnet(Math.ceil(ctl.magnet)):''].filter(Boolean);
        q('footer').textContent=status.join('　');
        if(u===1||elapsed>=limit){
          arrival=elapsed*pace;
          // Finish the other rider's independent simulation, without holding the player at the gate.
          if(level>=0)for(let t=arrival;t<60&&!ai.at;t+=1/60)ai.step(1/60,level,1,t+1/60);
          endRace();
        }
      };
      function endRace(){
        landed=true;result={score,bestCombo};ctl.stop();sound('fanfare');
        ui.classList.add('arrived');q('.finish').hidden=false;
        const first=u===1&&(!ai.at||arrival<ai.at);
        const outcome=first?0:ai.at&&(u!==1||arrival>ai.at)?1:2;
        const win=level>=0&&first;
        const award=win&&rewards?victory(level===2):null;
        const line=level<0?text.goal:[text.win,text.lose,text.tie][outcome];
        const order=[text.lead,text.behind,text.even][outcome];
        const tally=level<0?'':text.tally(score,ai.score)+(order?'　'+order:'');
        result.match=level<0?'':[line,text.tally(score,ai.score),order].filter(Boolean).join('\n');
        q('.finish h2').textContent=line;
        q('.finish p').textContent=tally;
        q('.photo-count output').textContent=scenic?score+' 点':text.score(score);
        q('.finish b').textContent=award?.earned.length?
          (award.earned.includes('hat')?text.matching+'\n':'')+award.earned.map(k=>PRIZE_TEXT[k]).join(' ＋ '):
          level<0?text.cheer[2]:text.cheer[outcome];
        if(award?.earned.length)void showAwardCards(award.earned,events.signal,award.saved);
        if(award&&!award.saved)q('.finish b').textContent+='\n'+PRIZE_TEXT.saveError;
        q('.photo').onclick=()=>{
          const button=q('.photo');
          button.disabled=true;q('.finish .main').disabled=true;
          sound('talk');
          snap=canvas=>{
            const photo=document.createElement('canvas');
            photo.width=canvas.width;photo.height=canvas.height;
            const ctx=photo.getContext('2d');
            ctx.drawImage(canvas,0,0);
            ctx.drawImage(q('.fireworks'),0,0,photo.width,photo.height);
            photo.toBlob(blob=>{
              if(events.signal.aborted)return;
              button.disabled=false;q('.finish .main').disabled=false;
              if(!blob){q('.finish b').textContent=text.failed;return;}
              const url=URL.createObjectURL(blob);
              const dialog=document.createElement('dialog');dialog.className='race-photo';
              dialog.setAttribute('aria-label',text.preview);
              dialog.innerHTML='<h2></h2><img><div><button class="again"></button><a download="usapon-christmas.png"></a></div><button class="skip"></button>';
              const get=s=>dialog.querySelector(s);
              get('h2').textContent=text.preview;
              get('img').alt=text.picture;get('img').src=url;
              get('a').href=url;get('a').textContent=text.download;
              get('.again').textContent=text.retake;get('.skip').textContent=text.skip;
              get('.again').onclick=()=>dialog.close();
              get('.skip').onclick=()=>{dialog.close();q('.finish .main').focus();};
              dialog.onclose=()=>{URL.revokeObjectURL(url);dialog.remove();};
              document.body.append(dialog);dialog.showModal();
            },'image/png');
          };
        };
        q('.finish .main').onclick=()=>finish(result);
        sparks.hide();flow.hide();if(scenic)sky.windowGlow(0);items.forEach(o=>o.g.visible=false);
        ride.visible=false;ai.actor.children[0].visible=false;
        celebrate(0);
      }
      function celebrate(dt){
        party+=dt;
        const z=-121,ground=walkHeight(castle.x,z),jump=Math.max(0,Math.sin(party*5))*.21;
        player.position.set(castle.x-.78,ground+jump,z);player.rotation.set(0,.19,0);
        ai.actor.position.set(castle.x+.78,ground+Math.max(0,Math.sin(party*5-.5))*.21,z);
        ai.actor.rotation.set(0,-.19,0);
        const dist=camera.aspect<1?5.6:4.2;
        if(camera.fov!==(camera.aspect<1?65:56)){camera.fov=camera.aspect<1?65:56;camera.updateProjectionMatrix();}
        camera.position.set(castle.x,ground+1.04,z+dist);
        camera.lookAt(castle.x,ground+1.16,z);
        // Low, camera-side fill reaches Piyo's eyes beneath the brim.
        sky.light.intensity=0;
        if(!world.userData.fill){
          const fill=new T.SpotLight(0xfff1dc,32,5.4,.57,.47);
          fill.position.set(castle.x-.18,ground+1.19,z+3.06);
          fill.target.position.set(castle.x,ground+.87,z);
          world.add(fill,fill.target,new T.HemisphereLight(0xfff4dd,0xffdfc9,.2));
          world.userData.fill=fill;
        }
        fireworks(q('.fireworks'),party);
        trail(player.position,dt,false);

      }
      advance(0);

    });
  }
  return {play,landed:()=>landed,capture(canvas){
    if(!snap)return;
    const draw=snap;snap=null;draw(canvas);
  },frame(dt){
    // Sample pickups between rendered frames on slower devices.
    const steps=landed?1:Math.max(1,Math.ceil(dt*30));
    for(let i=0;i<steps;i++)advance?.(dt/steps);
  },active:()=>!!advance};
}
