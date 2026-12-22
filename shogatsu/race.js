// 新春ほうきレース: ツリー広場から 山の上の うさぽん神社まで、だるまさん ふたりと きょうそう。
// とびかたと 点のつけかたは クリスマスの ほうきゲーム（xmas-test/gift-flight/broom-game.js）とおなじ。
// ゴールしたら そのまま 神社に のこる。とちゅうで やめたら もとの場所へ もどる。
import * as T from 'three';
import {flightFlow,sparkField} from '../xmas-test/flight-flow.js';
import {trailFor} from '../flight-prizes.js';
import {riverZ,waterY} from '../layout.js';
import {shrineAt,shrinePoint,placeProp} from './shrine.js';
import {raceItems} from './race-items.js';
import {controls,confetti,text} from './race-ui.js';

const clamp=T.MathUtils.clamp;
const offsets=[[0,0],[-1,1],[-2,2],[1,1],[2,-1],[0,-2],[-2,-1],[-2,2],[0,1],[2,2],[2,-1],[0,-2],[-2,0],[1,2],[0,0]];
// 広場 → 川の上 → 村の屋根の上 → お城の前 → 石段の鳥居の上 → 神社
const course=[
  [8,-69.5,15],[9,-62.7,11.6],[14,riverZ(14),waterY+4.6],[23,riverZ(23),waterY+4.6],
  [31,-61,13.5],[33,-70,22],[28,-80,29],[14,-83,31],[0,-80,31],[-12,-78,31],
  [-19,-84,32],[-14,-92,33],[0,-94,33],[13,-98,31],[18,-107,28],[10,-114,27],
  [0,-108,26],[-8,-100,25.5],[-14.5,-98.8,25],[-20,-104,26.4],[-25,-108.7,24.8]
];
// 秒は level（やさしい・ふつう・ほんき）ごと
const RIVALS=[
  {id:'kotobuki',x:1.75,seconds:[60.5,58.5,56],miss:3},
  {id:'fuku',x:-1.75,seconds:[62.5,60.2,57],miss:8}
];
const sound=name=>window.WinterAudio?.sfx?.(name);

function rival(info,parent){
  const actor=new T.Group(),mount=window.VillageSeasons.whiteBroom(T);
  mount.scale.setScalar(.79);mount.rotation.x=-.34;actor.add(mount);parent.add(actor);
  const loaded=placeProp(actor,'daruma-'+info.id,{x:0,y:.035,z:0,height:.8});
  const ai={id:info.id,actor,mount,loaded};
  let boost,hold;
  ai.reset=()=>{ai.u=ai.at=0;ai.x=info.x;ai.y=0;boost=hold=0;mount.visible=true;};
  ai.place=frame=>{
    const {p,dir,right}=frame(ai.u);
    actor.position.copy(p).addScaledVector(right,ai.x);actor.position.y+=ai.y-.48;
    actor.rotation.set(0,Math.atan2(dir.x,dir.z),0);
  };
  ai.step=(dt,level,elapsed,items)=>{
    if(ai.at)return;
    const i=clamp(Math.floor(ai.u*16-.44),0,offsets.length-1),[dx,dy]=offsets[i];
    const miss=(i*7+info.miss)%15<[6,6,2][level],side=Math.sign(info.x);
    const tx=miss?(dx>0?-2.5:2.5):dx+.38*side,ty=miss?(level===0?2.45:-dy):dy;
    ai.x+=(tx-ai.x)*(1-Math.exp(-dt*2.3));ai.y+=(ty-ai.y)*(1-Math.exp(-dt*2.3));
    const prev=ai.u;
    ai.u=Math.min(1,ai.u+dt*(1+(boost>0?.5:0))/info.seconds[level]);boost=Math.max(0,boost-dt);hold=Math.max(0,hold-dt);
    if(level>0)for(const item of items){
      if(item.u<=prev||item.u>ai.u||(item.kind!=='star'&&item.kind!=='magnet'))continue;
      if(Math.hypot(ai.x-item.x,ai.y-item.y)>1.2&&!hold)continue;
      if(item.kind==='star')boost=3;else hold=5;
    }
    if(ai.u===1)ai.at=elapsed;
  };
  ai.reset();return ai;
}

export function createRace({scene,camera,player,walkHeight,rig,village,rideBroom}){
  const NY=window.VillageNewYear;
  let advance=null,snap=null,landed=false,rivals=null,stage=null;
  function play(){
    if(advance)return Promise.resolve(null);
    return new Promise(resolve=>{
      const home=player.position.clone(),rotation=player.rotation.clone(),homeYaw=rig.yaw;
      const saved=NY.read('race-v1',{wins:0,best:0});
      const path=new T.CatmullRomCurve3(course.map(([x,z,h])=>new T.Vector3(x,h,z)));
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
      const pace=calm?1:1.7;
      let zoom=0,roll=0,speed=1,yaw=0,tilt=0,pull=0;
      const upAxis=new T.Vector3(0,1,0);
      function follow(dt,center,dir,right,portrait){
        const low=smooth(.03,.12,u)*(1-smooth(.19,.32,u));
        const high=smooth(.31,.50,u)*(1-smooth(.70,.90,u));
        const rise=smooth(.11,.20,u)*(1-smooth(.22,.32,u));
        const autoPitch=calm?.39:.33-.31*low-.16*rise+.24*high;
        const view=ctl.view;
        view.min=Math.min(.04,autoPitch)-autoPitch;view.max=1.45-autoPitch;
        const blend=calm?1:1-Math.exp(-dt*18);
        yaw+=Math.atan2(Math.sin(view.yaw-yaw),Math.cos(view.yaw-yaw))*blend;
        tilt+=(view.pitch-tilt)*blend;pull+=(view.distance-pull)*blend;
        const pitch=clamp(autoPitch+tilt,Math.min(.04,autoPitch),1.45);
        const distance=pull+(portrait?10.3:7.25)+(calm?0:high*2.4-low*.9);
        const ahead=path.getPointAt(Math.min(1,u+.047)).sub(path.getPointAt(Math.max(0,u-.025)));
        ahead.y=0;ahead.normalize();
        const turn=ahead.dot(right);
        const heading=dir.clone().lerp(ahead,.69).normalize().applyAxisAngle(upAxis,-yaw);
        const anchor=center.clone().addScaledVector(right,-x*.38);
        anchor.y-=y*.36;
        camera.position.copy(anchor).addScaledVector(heading,-distance*Math.cos(pitch));
        camera.position.y+=distance*Math.sin(pitch);
        camera.position.y=Math.max(camera.position.y,walkHeight(camera.position.x,camera.position.z)+.8);
        const target=anchor.clone().addScaledVector(heading,1.8*Math.sin(pitch));
        target.y+=distance*(portrait?.145:.158)*Math.cos(pitch);
        if(!calm)target.y+=rise*.88;
        camera.lookAt(target);
        roll+=((calm?0:clamp(-turn*.36+bank*.21,-.145,.145))-roll)*(1-Math.exp(-3*dt));
        camera.rotateZ(roll);
        zoom+=((calm?0:clamp((speed-1)*1.54,0,1))-zoom)*(1-Math.exp(-4*dt));
        const desired=(portrait?65:56)+zoom*10+(calm?0:8-high*4);
        if(Math.abs(camera.fov-desired)>.01){camera.fov=desired;camera.updateProjectionMatrix();}
        return Math.asin(clamp((camera.position.y-target.y)/camera.position.distanceTo(target),-1,1));
      }
      // だるまさんたちは いちど作ったら つぎのレースでも つかう
      if(!stage){
        stage=new T.Group();stage.name='New Year race';
        rivals=RIVALS.map(info=>rival(info,stage));
      }
      rivals.forEach(ai=>{ai.reset();ai.place(frame);});
      scene.add(stage);village.racing(true);
      const world=new T.Group(),ride=window.VillageSeasons.whiteBroom(T);
      ride.position.y=rideBroom.y;ride.rotation.x=rideBroom.pitch;
      scene.add(world);player.add(ride);
      const flow=flightFlow(world,frame,length,calm),trail=trailFor(world);
      const art=raceItems(),items=[],rings=[],sparks=sparkField(world);
      function add(u,x,y,kind){
        const {p,right,dir}=frame(u),g=new T.Group();
        g.position.copy(p).addScaledVector(right,x);g.position.y+=y;
        g.lookAt(g.position.clone().sub(dir));world.add(g);
        const figure=art.create(kind);g.add(figure);
        const item={g,u,x,y,kind,figure};items.push(item);
        if(kind==='ring'){item.facing=g.quaternion.clone();rings.push(item);}
      }
      offsets.forEach(([x,y],i)=>{
        const u=(i+1)/16;
        add(u,x,y,'ring');
        add(u-.019,x,y,[1,3,6,8,11,13].includes(i)?'star':[2,7,12].includes(i)?'magnet':i%4===3?'gold':'gift');
        add(u+.018,x*.65,y*.65,'gift');
        add(u+.026,x>0?-2.6:2.6,-y,i%3?'gift':'gold');
      });
      const ui=document.createElement('div');
      ui.className='flight-ui';
      document.body.append(ui);document.body.classList.add('ny-racing');
      const q=s=>ui.querySelector(s),events=new AbortController();
      let running=false,elapsed=0,u=0,x=0,y=0,tx=0,ty=0,bank=0,level=1;
      let score=0,combo=0,boost=0,flash=0,fever=0,result=null,party=0;
      const ctl=controls(ui,m=>{level=m;running=true;sound('broom');},()=>finish(null),events.signal,saved.wins);
      const guide=q('.flight-guide'),marks=[...ui.querySelectorAll('.race-line em')];
      Promise.all(rivals.map(ai=>ai.loaded)).then(()=>{if(!events.signal.aborted)q('section .main').disabled=false;})
        .catch(()=>{if(!events.signal.aborted)q('.summary').textContent=text.loadError;});
      function finish(value){
        sparks.dispose();flow.dispose();art.dispose();
        landed=false;snap=null;advance=null;
        events.abort();ui.remove();document.body.classList.remove('ny-racing');
        player.remove(ride);scene.remove(world,stage);village.racing(false);village.clearGate(false);
        if(value){
          // 神社の前に のこって、おまいりへ
          const p=shrinePoint(0,3.5);
          player.position.set(p.x,walkHeight(p.x,p.z),p.z);player.rotation.set(0,shrineAt.yaw+Math.PI,0);
          rig.reset();rig.yaw=-shrineAt.yaw;
        }else{
          player.position.copy(home);player.rotation.copy(rotation);
          rig.reset();rig.yaw=homeYaw;
        }
        rig.update(0,true);
        camera.fov=rig.wantedFov(camera.aspect);camera.updateProjectionMatrix();
        resolve(value);
      }
      function collect(item){
        const {kind,g}=item;
        if(kind==='star')ctl.stars=Math.min(3,ctl.stars+1);
        if(kind==='magnet')ctl.magnets=Math.min(3,ctl.magnets+1);
        if(kind==='ring'){boost=.88;if(++combo%5===0)fever=5;}
        const n=kind==='ring'?2:kind==='gold'?5:kind==='gift'?(fever?5:1):0;
        score+=n;flash=.8;
        q('strong').textContent=kind==='star'?(ctl.stars===3?text.ready:text.star):kind==='magnet'?text.pull+' +1':kind==='ring'?text.chain(n,combo):'+'+n;
        sound(kind==='ring'?'sparkle':kind==='star'?'fanfare':'ping'+(score%14));
        if(kind==='ring'&&!calm){
          const {dir}=frame(u);
          for(let i=0;i<32;i++){
            const a=i*Math.PI/16,radial=new T.Vector3(Math.cos(a),Math.sin(a),0).applyQuaternion(g.quaternion);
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
          rivals.forEach(ai=>ai.step(dt*pace,level,elapsed*pace,items));
          boost=Math.max(0,boost-dt);fever=Math.max(0,fever-dt);flash-=dt;
          ctl.magnet=Math.max(0,ctl.magnet-dt);ctl.dash=Math.max(0,ctl.dash-dt);
          const thrust=1+.31*smooth(0,.68,boost)+(ctl.dash?.32+.17*(ctl.power-1):0);
          speed+=(thrust-speed)*(1-Math.exp(-dt*(thrust>speed?10:5)));
          u=Math.min(1,u+dt*pace*speed/59);
          const keys=ctl.keys;
          const vx=ctl.sx+keys.has('ArrowRight')-keys.has('ArrowLeft');
          const vy=ctl.sy+keys.has('ArrowUp')-keys.has('ArrowDown');
          tx=clamp(tx+dt*vx*5.8,-3,3);ty=clamp(ty+dt*vy*5.8,-2.6,2.6);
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
        trail(player.position,dt,running&&(!!ctl.dash||!!fever));
        for(const ai of rivals){
          ai.place(frame);
          // ピヨちゃんに かさならないよう、よこへ よける
          const near=running?1-T.MathUtils.smoothstep(Math.abs(ai.u-u)*length,1,4):0,gap=ai.x-x;
          if(near>0&&Math.abs(ai.y-y)<1.6&&Math.abs(gap)<1.7)ai.actor.position.addScaledVector(right,near*((gap<0?-1.7:1.7)-gap));
        }
        const viewPitch=follow(dt,center,dir,right,portrait);
        flow.update(u,zoom,camera.aspect,running,0);
        for(const item of items){
          const {g,kind}=item;if(item.done)continue;
          const delta=(item.u-u)*length;
          g.visible=delta<=29;
          if(!g.visible)continue;
          g.scale.setScalar(clamp((29-delta)/5,0,1));
          if(kind==='ring'){
            g.quaternion.copy(item.facing).slerp(camera.quaternion,.72*smooth(.32,1.2,viewPitch));
            if(delta<=0){
              if(Math.hypot(x-item.x,y-item.y)<1.94)collect(item);
              else{combo=0;item.done=true;g.visible=false;}
            }
            continue;
          }
          g.lookAt(camera.position);
          const phase=elapsed*2.8+item.u*47;
          if(kind==='gift'||kind==='gold'){
            const gold=kind==='gold'||fever>0;
            art.wrap(item.figure,gold);
            item.figure.rotation.set(.12,gold?elapsed*1.58+item.u*22:.5*Math.sin(phase*.7),.1*Math.sin(phase));
          }else item.figure.rotation.set(.085,.23*Math.sin(phase),kind==='magnet'?-.36+.09*Math.sin(phase):.11*Math.sin(phase));
          const d=g.position.distanceTo(center);
          if(ctl.magnet>0&&(kind==='gift'||kind==='gold')&&d<7)g.position.lerp(center,1-Math.exp(-7*dt));
          if(running&&d<(ctl.magnet?1.5:1.15)&&Math.abs(delta)<7)collect(item);
          else if(delta < -3){item.done=true;g.visible=false;}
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
        const place=1+rivals.filter(ai=>ai.u>u||ai.at&&u<1).length;
        q('.race-place').textContent=running?text.place(place):'';
        q('.flight-top output').textContent=score;
        for(const mark of marks)mark.style.left=100*(rivals.find(ai=>ai.id===mark.dataset.who)?.u??u)+'%';
        q('strong').hidden=flash<=0;
        ctl.draw();
        q('footer').textContent=[fever?text.fever:'',ctl.dash?text.boost(ctl.power):'',ctl.magnet?text.magnet(Math.ceil(ctl.magnet)):''].filter(Boolean).join('　');
        if(u===1)endRace(elapsed*pace);
      };
      function endRace(arrival){
        const ahead=rivals.filter(ai=>ai.at&&ai.at<arrival).sort((a,b)=>a.at-b.at);
        const place=ahead.length+1,win=place===1,record=score>saved.best;
        saved.best=Math.max(saved.best,score);if(win)saved.wins++;
        NY.write('race-v1',saved);
        landed=true;village.clearGate(true);result={score,place};running=false;ctl.stop();sound('fanfare');
        ui.classList.add('arrived');q('.finish').hidden=false;
        q('.finish h2').textContent=text.result[place-1];
        q('.finish p').textContent=win?text.first:text.other(ahead.map(ai=>text.names[ai.id]).join('と '));
        q('.photo-count output').textContent=text.score(score,record);
        q('.finish b').textContent=saved.wins?text.wins(saved.wins):'';
        q('.photo').onclick=()=>{
          const buttons=[q('.photo'),q('.finish .main')];
          buttons.forEach(b=>{b.disabled=true;});
          sound('talk');
          snap=canvas=>{
            const photo=document.createElement('canvas');
            photo.width=canvas.width;photo.height=canvas.height;
            const ctx=photo.getContext('2d');
            ctx.drawImage(canvas,0,0);ctx.drawImage(q('.fireworks'),0,0,photo.width,photo.height);
            photo.toBlob(blob=>{
              if(events.signal.aborted)return;
              buttons.forEach(b=>{b.disabled=false;});
              if(!blob){q('.finish b').textContent=text.failed;return;}
              const url=URL.createObjectURL(blob),dialog=document.createElement('dialog');
              dialog.className='race-photo';dialog.setAttribute('aria-label',text.preview);
              dialog.innerHTML='<h2></h2><img><div><button class="again"></button><a download="usapon-shogatsu.png"></a></div><button class="skip"></button>';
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
        sparks.hide();flow.hide();items.forEach(o=>{o.g.visible=false;});
        ride.visible=false;rivals.forEach(ai=>{ai.mount.visible=false;});
        trail(player.position,0,false);celebrate(0);
      }
      function celebrate(dt){
        party+=dt;
        const front=4.6,put=(object,side,late)=>{
          const p=shrinePoint(side,front);
          object.position.set(p.x,walkHeight(p.x,p.z)+(calm?0:Math.max(0,Math.sin(party*5-late))*.21),p.z);
          object.rotation.set(0,shrineAt.yaw-side*.17,0);
        };
        put(player,0,0);put(rivals[1].actor,-1.12,.5);put(rivals[0].actor,1.12,1);
        const portrait=camera.aspect<1,fov=portrait?65:56;
        if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
        const eye=shrinePoint(0,front+(portrait?5.6:4.2)),look=shrinePoint(0,front),ground=walkHeight(look.x,look.z);
        camera.position.set(eye.x,ground+1.04,eye.z);camera.lookAt(look.x,ground+1.16,look.z);
        confetti(q('.fireworks'),party);
      }
      advance(0);
    });
  }
  return {play,active:()=>!!advance,landed:()=>landed,
    capture(canvas){
      if(!snap)return;
      const draw=snap;snap=null;draw(canvas);
    },
    // おそい端末でも とりこぼさないよう、こまかく わけて すすめる
    frame(dt){
      const steps=landed?1:Math.max(1,Math.ceil(dt*30));
      for(let i=0;i<steps;i++)advance?.(dt/steps);
    },
    course:()=>new T.CatmullRomCurve3(course.map(([x,z,h])=>new T.Vector3(x,h,z)))};
}
