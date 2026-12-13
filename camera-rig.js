// Camera rig for the winter town. Keeps the town's own framing (distance 4.5, target a little ahead of Piyo, viewpoints)
// and adds what the Halloween 2026 camera does: a slightly lagging follow, "pull in at once, wait, then ease back out"
// near walls, Piyo's-eye camera mode with zoom, and the selfie camera that circles Piyo.
import * as T from 'three';
import { bridge, clamp, onBridge } from './layout.js';

// Left/right drag direction. +1 = like the Halloween game (drag right -> look right). -1 = the first winter preview.
const TURN=1;
const SELFIE_MAX_DISTANCE=6.5;
const SELFIE_ANGLE_STEP=Math.PI/12;
const selfieFov=aspect=>aspect<.84?52:45;
// Leave room for the waving wing in the narrower horizontal field of a portrait frame.
const selfieMinDistance=aspect=>Math.min(SELFIE_MAX_DISTANCE,Math.max(2.15,
  .35+.65/(aspect*Math.tan(T.MathUtils.degToRad(selfieFov(aspect)/2)))));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Follow camera matched to the Halloween village (dist 7.6 / 8.4 on touch, pitch .36, aim 1.35 above the feet, fov 58 / 66),
// scaled by Piyo's size here against the Halloween Piyo (eye height to feet; her witch hat is not counted),
// so crossing the gate feels the same.
const HALLOWEEN_SCALE=1.18;
// フミオ 2026-12-05: a little further out than that (Piyo a bit smaller on a phone held upright), since the
// streets and the plaza here are tighter than the Halloween village and the camera is pulled in more often.
const followDistance=coarse=>(coarse?8.4:7.6)*HALLOWEEN_SCALE*1.12;
const FOLLOW_PITCH=.36, FOLLOW_AIM=1.35*HALLOWEEN_SCALE;
// The higher follow camera keeps clear of overhanging eaves (about .4 past the walls), not only the walls.
// A wider pad (.9) made the camera duck in for nearly every house corner while walking the narrow streets.
const FOLLOW_EAVES=.5;
const FOLLOW_MIN=3.6*HALLOWEEN_SCALE, ROOM_MAX=13*HALLOWEEN_SCALE, OUTDOOR_MAX=17*HALLOWEEN_SCALE;
const FLIGHT_MIN=2.4*HALLOWEEN_SCALE;
// Keep the shop's original recovery; the outdoor camera returns at about Halloween's pace.
const ROOM_SCALE=.45; // 0.57 (Piyo in the shop) and a little closer for the small room
const PULL_IN=4, ROOM_HOLD=2.5, ROOM_EASE_OUT=.4, OUTDOOR_HOLD=.65, OUTDOOR_EASE_OUT=1.1;

export function createCameraRig({camera,canvas,player,body,isBlocked,groundHeight,walkHeight,blocked=()=>false,coarse=false}) {
  const rig={
    yaw:.23,pitch:FOLLOW_PITCH,dist:followDistance(coarse),   // follow camera (Halloween village numbers)
    camMode:false,selfie:false,fp:.05,zoom:1,   // camera mode: Piyo's eyes, fp = look down(+)/up(-)
    sAng:0,sd:3.6,sp:.12,selfieYaw:0,            // selfie orbit, distance, height and actual camera yaw
    eyeView:null,eyeYaw:0,eyePitch:0,     // "景色を見る" viewpoints
    fov:64,roomIntro:0,roomBlend:0,roomUp:0
  };
  const look=new T.Vector3(),target=new T.Vector3(),desired=new T.Vector3(),probe=new T.Vector3(),head=new T.Vector3();
  const pivot={x:0,y:0,z:0,ok:false};
  let cur=1,hold=0,fresh=false;

  rig.wantedFov=aspect=>{
    const tall=aspect<.84;
    if(rig.eyeView)return tall?88:68;
    if(rig.camMode&&rig.selfie)return selfieFov(aspect);
    if(rig.camMode)return (tall?66:58)*rig.zoom;
    if(rig.room)return tall?72:55;
    return tall?66:58;
  };

  rig.zoomFollowBy=delta=>{
    if(blocked()||rig.camMode||rig.eyeView)return;
    rig.dist=clamp(rig.dist+delta,FOLLOW_MIN,rig.room?ROOM_MAX:OUTDOOR_MAX);
  };

  // ---- pointer: drag = look, pinch / wheel = distance (or zoom in camera mode) ----
  const drags=new Map();let pinch=0;
  const grip=()=>{const [a,b]=drags.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  canvas.addEventListener('pointerdown',e=>{
    if(blocked()||(e.pointerType==='mouse'&&e.button!==0))return;
    canvas.setPointerCapture(e.pointerId);drags.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=grip();
  });
  canvas.addEventListener('pointermove',e=>{
    const p=drags.get(e.pointerId);if(!p)return;
    if(e.pointerType==='mouse'&&e.buttons===0){drags.delete(e.pointerId);pinch=0;return;} // the release was lost
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(drags.size>=2){
      const d=grip();
      if(pinch){
        const g=d-pinch;
        if(rig.eyeView){}
        else if(rig.camMode&&rig.selfie)rig.sd=clamp(rig.sd-g*.008,selfieMinDistance(camera.aspect),SELFIE_MAX_DISTANCE);
        else if(rig.camMode)rig.zoom=clamp(rig.zoom-g*.004,.3,1.25);
        else rig.zoomFollowBy(-g*.03);
      }
      pinch=d;return;
    }
    if(rig.eyeView){rig.eyeYaw=wrap(rig.eyeYaw+TURN*dx*.0063);rig.eyePitch=clamp(rig.eyePitch-dy*.0044,-.72,.74);}
    else if(rig.camMode&&rig.selfie){rig.sAng=wrap(rig.sAng+TURN*dx*.0068);rig.sp=clamp(rig.sp+dy*.003,-.12,.45);}
    else if(rig.camMode){const z=Math.max(.4,rig.zoom);rig.yaw=wrap(rig.yaw+TURN*dx*.0063*z);rig.fp=clamp(rig.fp+dy*.0048*z,-1.1,1.25);}
    else{rig.yaw=wrap(rig.yaw+TURN*dx*.0068);rig.pitch=clamp(rig.pitch+dy*.0052,.04,1.45);}
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{drags.delete(e.pointerId);pinch=grip();});
  const release=()=>{drags.clear();pinch=0;};
  addEventListener('blur',release);document.addEventListener('visibilitychange',release);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();if(blocked()||rig.eyeView)return;
    if(rig.camMode&&rig.selfie)rig.sd=clamp(rig.sd+e.deltaY*.003,selfieMinDistance(camera.aspect),SELFIE_MAX_DISTANCE);
    else if(rig.camMode)rig.zoom=clamp(rig.zoom+e.deltaY*.001,.3,1.25);
    else rig.zoomFollowBy(e.deltaY*.008);
  },{passive:false});

  // ---- modes ----
  rig.enterView=v=>{
    rig.eyeView=v;
    const [px,pz]=v.eye??[v.x,v.z],[x,y,z]=v.look;
    rig.eyeYaw=Math.atan2(x-px,pz-z);
    rig.eyePitch=Math.atan2(y-walkHeight(px,pz)-(v.eyeHeight??1.22),Math.hypot(x-px,z-pz));
  };
  rig.leaveView=()=>{rig.eyeView=null;};
  rig.setCamMode=on=>{
    if(!on&&rig.selfie)rig.setSelfie(false);
    rig.camMode=on;if(on){rig.fp=.05;rig.zoom=1;}
  };
  rig.setSelfie=on=>{
    if(on&&!rig.selfie){rig.selfieYaw=rig.sAng=-player.rotation.y;rig.sp=.12;}           // start in front of Piyo
    if(!on&&rig.selfie){rig.yaw=wrap(Math.PI-player.rotation.y);cur=1;}  // back behind her
    rig.selfie=on;
  };
  rig.moveYaw=()=>rig.camMode&&rig.selfie?rig.selfieYaw:rig.yaw;  // stick directions follow the camera in use
  rig.reset=()=>{rig.roomIntro=0;rig.roomBlend=0;rig.roomUp=0;rig.yaw=.23;rig.pitch=FOLLOW_PITCH;rig.dist=followDistance(coarse);pivot.ok=false;cur=1;hold=0;};

  // ---- per frame ----
  rig.update=(dt,snap=false,companion=null)=>{
    const p=player.position;
    // Piyo is hidden only when the camera is her own eyes.
    body.visible=!rig.eyeView&&!(rig.camMode&&!rig.selfie);
    if(rig.eyeView){
      const v=rig.eyeView,[x,z]=v.eye??[v.x,v.z];
      camera.position.set(x,walkHeight(x,z)+(v.eyeHeight??1.22),z);
      look.copy(camera.position).add(target.set(Math.sin(rig.eyeYaw),Math.tan(rig.eyePitch),-Math.cos(rig.eyeYaw)));
      camera.lookAt(look);return;
    }
    if(rig.camMode&&!rig.selfie){
      const ey=p.y+(rig.room ? .61 : 1.02),q=rig.fp,cq=Math.cos(q),s=Math.sin(rig.yaw),c=Math.cos(rig.yaw);
      camera.position.set(p.x,ey,p.z);
      camera.lookAt(look.set(p.x+s*cq,ey-Math.sin(q),p.z-c*cq));
      pivot.ok=false;return;
    }
    if(rig.camMode&&rig.selfie){
      const minDistance=rig.room ? .80 : selfieMinDistance(camera.aspect);
      const distance=rig.room?clamp(rig.sd,minDistance,1.65):Math.max(rig.sd,minDistance);
      const onDeck=!rig.room&&onBridge(p.x,p.z);
      target.set(p.x,p.y+(rig.room ? .39 : .66),p.z);
      function clearAngle(angle,distance){
        const x=p.x-Math.sin(angle)*distance,z=p.z+Math.cos(angle)*distance;
        desired.set(x,Math.max(groundHeight(x,z)+.60,p.y+.78+rig.sp*2.2),z);
        const steps=Math.ceil(distance/.15);
        for(let i=1;i<=steps;i++){
          probe.lerpVectors(target,desired,i/steps);
          // Keep the sightline clear of projecting trim and parapets, including in edge-on views.
          const reach=distance*i/steps;
          const railPad=.20+Math.min(.75,reach*.67);
          const housePad=.16+Math.min(.48,reach*.75);
          if((onDeck&&probe.z>=bridge.a&&probe.z<=bridge.b&&Math.abs(probe.x-bridge.x)>bridge.halfWidth-railPad)||
            isBlocked(probe.x,probe.y,probe.z,housePad))return false;
        }
        return true;
      }

      // Try nearby angles at the requested distance before bringing the camera closer.
      let angle=rig.sAng;
      let clear=false;
      for(let d=distance;!clear;d=Math.max(minDistance,d-.25)){
        for(let i=0;i<24;i++){
          angle=rig.sAng+Math.ceil(i/2)*(i%2?1:-1)*SELFIE_ANGLE_STEP;
          if(clearAngle(angle,d)){clear=true;break;}
        }
        if(d===minDistance)break;
      }
      if(!clear){
        angle=rig.sAng;
        clearAngle(angle,minDistance);
      }
      rig.selfieYaw=angle;
      camera.position.copy(desired);
      camera.lookAt(target);
      pivot.ok=false;return;
    }
    // Inside the tailor shop: the overhead view for the first moments after stepping in, then the usual town camera.
    if(rig.room&&rig.roomIntro>0){
      rig.roomIntro-=dt;
      if(rig.roomIntro<=0){rig.roomIntro=0;rig.roomBlend=1.4;rig.yaw=Math.PI*.82;rig.pitch=.30;rig.dist=followDistance(coarse);pivot.ok=false;fresh=true;}
    }
    if(rig.room&&rig.roomIntro>0){
      const portrait=camera.aspect<.84;
      const distance=clamp(rig.dist-(portrait?0:2.20),portrait?6.65:4.8,portrait?9:7);
      const pitch=clamp(rig.pitch,.58,1.15);
      target.set(p.x*.17,.64,p.z*.18);
      desired.set(-Math.sin(rig.yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance,
        Math.cos(rig.yaw)*Math.cos(pitch)*distance).add(target);
      const amount=snap?1:1-Math.exp(-dt*16);
      camera.position.lerp(desired,amount);
      look.lerp(target,amount);
      camera.lookAt(look);
      pivot.ok=false;return;
    }
    // follow: the pivot trails Piyo a little (it catches up at once after a jump of more than 4 m)
    // Follow the ground under Piyo, not her feet: her height rises and falls a little with every step
    // (the lower foot is kept on the paving), and following that made the view shake while walking.
    // Jumps and the broom (well above the ground) are still followed.
    const glide=fresh; // just left the shop's overhead view: glide down instead of cutting
    const ground=walkHeight(p.x,p.z),lift=p.y-ground;
    const followY=ground+Math.max(0,lift-.15);
    if(!pivot.ok||Math.hypot(p.x-pivot.x,p.z-pivot.z)>4||snap){pivot.x=p.x;pivot.y=followY;pivot.z=p.z;pivot.ok=true;snap=true;}
    const kf=Math.min(1,dt*10);
    pivot.x+=(p.x-pivot.x)*kf;pivot.z+=(p.z-pivot.z)*kf;
    pivot.y+=(followY-pivot.y)*Math.min(1,dt*(followY>pivot.y?7:5));
    // In the little shop Piyo is smaller: the same camera, scaled down with her.
    const rs=rig.room?ROOM_SCALE:1;
    if(rig.room){
      // The shop is small. When a wall (or a table) would push the camera in against Piyo, first swing round to the
      // nearest side that has room (like the selfie camera), and if there is none, lift the camera higher over her,
      // so that the camera never sits inside her or outside the walls.
      const dd=rig.dist*rs,hy=pivot.y+FOLLOW_AIM*rs;
      const room=(yaw,pitch)=>{
        const cps=Math.cos(pitch),sps=Math.sin(pitch);
        for(let t=.1;t<=1.001;t+=.05){
          const k=t*dd;
          if(isBlocked(pivot.x-Math.sin(yaw)*cps*k,hy+sps*k,pivot.z+Math.cos(yaw)*cps*k,FOLLOW_EAVES))return k;
        }
        return dd;
      };
      const need=Math.min(dd,1.45);
      let wantUp=0;
      if(!snap&&room(rig.yaw,rig.pitch)<need){
        let best=null,bestScore=-1,bestUp=0;
        for(const up of [0,.3,.6,.9]){
          const pitch=Math.min(1.3,rig.pitch+up);
          for(let i=0;i<=12;i++)for(const sgn of (i?[1,-1]:[1])){
            const y=wrap(rig.yaw+sgn*i*Math.PI/12),r=Math.min(need,room(y,pitch));
            const score=r-i*.01-up*.15; // the most room wins; then the smallest turn and the smallest lift
            if(score>bestScore){bestScore=score;best=y;bestUp=up;}
          }
          if(bestScore>=need-.1)break;
        }
        if(best!==null){rig.yaw=wrap(rig.yaw+wrap(best-rig.yaw)*Math.min(1,dt*6));wantUp=bestUp;}
      }
      rig.roomUp+=(wantUp-rig.roomUp)*Math.min(1,dt*3);
    }
    const s=Math.sin(rig.yaw),c=Math.cos(rig.yaw),d=rig.dist*rs;
    // As in the Halloween village: look at Piyo herself and sit on a sphere around her (also while a Santa follows).
    const pitchNow=Math.min(1.3,rig.pitch+(rig.room?rig.roomUp:0));
    const cp=Math.cos(pitchNow),sp=Math.sin(pitchNow);
    const aim=FOLLOW_AIM*rs;
    target.set(pivot.x,pivot.y+aim,pivot.z);
    desired.set(pivot.x-s*cp*d,pivot.y+aim+sp*d,pivot.z+c*cp*d);
    desired.y=Math.max(desired.y,groundHeight(desired.x,desired.z)+.5);
    head.set(pivot.x,pivot.y+aim,pivot.z);
    // How far out the camera may go before walls, buildings or banks get in the way.
    // On the broom the camera keeps at least the Halloween village's 2.4 (scaled) from Piyo: pulled in closer
    // past the tree or the roofs, it cut off her face and hat at the top of the screen.
    // Walking, a wall right behind Piyo may still bring the camera close: a fixed minimum put it inside the house.
    const nearest=lift>1?Math.min(1,FLIGHT_MIN/d):(rig.room?.1:.16);
    let free=1;
    // At the wider zoom, keep outdoor collision samples just as close in world space.
    const steps=rig.room?12:Math.ceil(.9/(.075*Math.min(1,ROOM_MAX/head.distanceTo(desired))));
    for(let i=0;i<(rig.room?steps:steps+1);i++){
      const t=rig.room?.1+i*.075:.1+.9*i/steps;
      probe.copy(head).lerp(desired,t);
      if(isBlocked(probe.x,probe.y,probe.z,FOLLOW_EAVES)){free=Math.max(nearest,t-.095);break;}
    }
    // Recover after a brief clear interval to avoid pumping past every pillar and corner.
    let jump=snap&&!glide;
    // A snap (after a scene, a teleport) places the camera where it belongs at once, with no slow ease out.
    if(snap||fresh){cur=free;hold=0;fresh=false;}
    // Pull in smoothly (as in the Halloween village): snapping in at once made the view jolt while walking.
    if(free<cur-.01){cur+=(free-cur)*Math.min(1,dt*(rig.room?12:PULL_IN));hold=rig.room?ROOM_HOLD:OUTDOOR_HOLD;}
    else if(hold>0)hold-=dt;
    else cur+=(free-cur)*Math.min(1,dt*(rig.room?ROOM_EASE_OUT:OUTDOOR_EASE_OUT));
    // Taking off from a spot where the walking camera was pulled in: back out to that distance without the wait.
    if(cur<nearest)cur=snap?nearest:cur+(nearest-cur)*Math.min(1,dt*7);
    desired.lerpVectors(head,desired,cur);
    // Right after the overhead view, glide down to the walking camera instead of cutting.
    let alpha=jump?1:1-Math.exp(-dt*22);
    if(rig.room&&rig.roomBlend>0&&(!snap||glide)){rig.roomBlend-=dt;alpha=1-Math.exp(-dt*4);}
    camera.position.lerp(desired,alpha);
    look.lerp(target,alpha);
    if(rig.room){
      // Never let the gliding camera slip into a wall or a piece of furniture: if it is somewhere blocked, slide
      // it on toward the spot the camera is heading for (which is clear).
      for(let i=0;i<8&&isBlocked(camera.position.x,camera.position.y,camera.position.z,FOLLOW_EAVES);i++)
        camera.position.lerp(desired,.5);
    }
    camera.lookAt(look);
  };
  return rig;
}
