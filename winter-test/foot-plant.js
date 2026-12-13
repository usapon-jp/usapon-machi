// Bounded stance-foot correction for ordinary ground walking.
// Correction is bounded; fast dashing, jumping, flying and the shop keep the old pose.
export function makeFootPlant(T, player, bones) {
  const legs=['Left','Right'].map(side=>{
    const upper=bones[side+'UpLeg']?.b, foot=bones[side+'Foot']?.b;
    return {upper,foot,anchor:new T.Vector3(),locked:false};
  });
  const start=new T.Vector3(), jointPos=new T.Vector3(), from=new T.Vector3(),
        to=new T.Vector3(), target=new T.Vector3(), shift=new T.Vector3();
  const parent=new T.Quaternion(), q=new T.Quaternion(), partial=new T.Quaternion(), ankleOrientation=new T.Quaternion();
  const reset=()=>legs.forEach(l=>{l.locked=false;});
  const usable=legs.every(l=>l.upper&&l.foot);
  function adjust(joint, foot, goal) {
    joint.getWorldPosition(jointPos);
    foot.getWorldPosition(from).sub(jointPos);
    to.copy(goal).sub(jointPos);
    if(from.lengthSq()<1e-7||to.lengthSq()<1e-7)return;
    from.normalize();to.normalize();
    q.setFromUnitVectors(from,to);
    const angle=q.angleTo(partial.identity());
    if(angle<1e-4)return;
    partial.slerp(q,Math.min(.82,.31/angle));
    joint.parent.getWorldQuaternion(parent);
    joint.quaternion.premultiply(q.copy(parent).invert().multiply(partial).multiply(parent));
    joint.updateWorldMatrix(false,true);
  }
  function apply(phase,strength=1) {
    if(!usable||strength<=.02){reset();return false;}
    let changed=false;
    player.updateMatrixWorld(true);
    legs.forEach((l,i)=>{
      const u=((phase/Math.PI+i)%2+2)%2;
      l.foot.getWorldPosition(start);
      if(u>1){l.locked=false;return;}
      if(!l.locked){l.anchor.copy(start);l.locked=true;}
      // Fade at the landing and lift-off boundaries so correction cannot pop.
      const fade=Math.min(1,u/.15,(1-u)/.22)*strength;
      shift.set(l.anchor.x-start.x,0,l.anchor.z-start.z);
      const error=shift.length();
      // Rapid changes of direction can put a previous plant beyond the knee's reach.
      const reachFade=Math.max(0,Math.min(1,(.58-error)/.13));
      shift.clampLength(0,.23).multiplyScalar(fade*reachFade);
      if(shift.lengthSq()<1e-7)return;
      changed=true;
      target.copy(start).add(shift);
      l.foot.getWorldQuaternion(ankleOrientation);
      adjust(l.upper,l.foot,target);
      l.foot.parent.getWorldQuaternion(parent);
      l.foot.quaternion.slerp(parent.invert().multiply(ankleOrientation),.8*fade);
      l.foot.updateWorldMatrix(false,true);
    });
    return changed;
  }
  return {usable,apply,reset};
}
