import {canWalk} from './layout.js';

const canStep=(x,z,fromX,fromZ)=>canWalk(x,z,undefined,fromX,fromZ);

// Use short steps near colliders to limit corner-skipping on a slow frame.
const MAX_STEP=.08;
const slideAngles=[Math.PI/6,Math.PI/3,Math.PI*4/9].map(a=>[Math.cos(a),Math.sin(a)]);

export function moveOnGround(position,dx,dz) {
  const steps=Math.ceil(Math.hypot(dx,dz)/MAX_STEP);
  if(!steps)return;
  const sx=dx/steps,sz=dz/steps;
  for(let i=0;i<steps;i++){
    const {x,z}=position;
    if(canStep(x+sx,z+sz,x,z)){
      position.x+=sx;position.z+=sz;continue;
    }
    let bestX=0,bestZ=0,bestProgress=0;
    const consider=(tx,tz)=>{
      const progress=tx*sx+tz*sz;
      if(progress>bestProgress&&canStep(x+tx,z+tz,x,z)){
        bestX=tx;bestZ=tz;bestProgress=progress;
      }
    };
    consider(sx,0);
    consider(0,sz);
    // A rotated facade needn't be parallel to either world axis. Keep only
    // the projection of the requested step, so glancing along it doesn't add speed.
    for(const [c,s] of slideAngles){
      const progress=(sx*sx+sz*sz)*c*c;
      if(progress<=bestProgress)break;
      consider((sx*c-sz*s)*c,(sz*c+sx*s)*c);
      if(progress>bestProgress)consider((sx*c+sz*s)*c,(sz*c-sx*s)*c);
    }
    if(!bestProgress)break;
    position.x+=bestX;position.z+=bestZ;
  }
}
