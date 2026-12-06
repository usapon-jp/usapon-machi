import * as T from 'three';

// The stick's spells in the winter town, after the Halloween village (magic.js there):
// hold the stick, then "キラキラ" (a ribbon of light over Piyo's head that pops into a ring of stars)
// or "花火" (a light that rises and opens into a big star). Christmas colours here.
const COLORS=[0xfff3c4,0xff5a6e,0xffffff,0x8fe3a7,0xffd36b];

function starTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d');
  const glow=g.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'rgba(255,255,255,1)');glow.addColorStop(.25,'rgba(255,255,255,.85)');glow.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=glow;g.fillRect(0,0,64,64);
  g.fillStyle='#fff';g.beginPath();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?6:24;g.lineTo(32+Math.cos(a)*r,32-Math.sin(a)*r);}
  g.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

export function createWandMagic({scene,camera,player,wandModel}){
  const map=starTexture();
  const pool=Array.from({length:220},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    sprite.visible=false;scene.add(sprite);return {sprite,live:false};
  });
  const parts=[];
  function spark(o){
    const slot=pool.find(p=>!p.live)??parts.shift();
    if(!slot)return;
    Object.assign(slot,{live:true,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:.7,size:.16,drag:1.5,g:0,delay:0,color:COLORS[0]},o);
    slot.sprite.material.color.setHex(slot.color);
    parts.push(slot);
  }
  function twinkle(p,n,r,colors=COLORS){
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,b=Math.random()*2-1,k=r*(.4+Math.random()*.6);
      spark({x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*k*2,vy:b*k*2+.3,vz:Math.sin(a)*k*2,life:.5+Math.random()*.5,
        size:.09+Math.random()*.1,color:colors[i%colors.length]});
    }
  }
  function ring(p,r){
    for(let i=0;i<26;i++){
      const a=i/26*Math.PI*2;
      spark({x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*r*3.2,vy:Math.sin(a)*r*3.2,vz:0,drag:4,life:.55,size:.13,color:COLORS[i%COLORS.length]});
    }
    twinkle(p,12,.6);
  }
  // A five-point star of light that opens in the sky, then glitter drifting down.
  function starBurst(c){
    for(let i=0;i<60;i++){
      const k=i/60,a=k*Math.PI*2,point=.55+.45*Math.cos(5*a),speed=4.2*point;
      spark({x:c.x,y:c.y,z:c.z,vx:Math.sin(a)*speed*.35,vy:Math.cos(a)*speed,vz:Math.sin(a)*speed,
        drag:1.6,g:-.8,life:1.6,size:.2,color:COLORS[Math.floor(k*5)%COLORS.length]});
    }
    for(let i=0;i<40;i++)spark({x:c.x+(Math.random()-.5)*3,y:c.y+(Math.random()-.5)*2,z:c.z+(Math.random()-.5)*3,
      vy:-.4-Math.random()*.4,drag:.4,life:2.4,delay:.4+Math.random()*.6,size:.08,color:i%2?0xffffff:0xffd36b});
  }

  // The stick in Piyo's right wing while she holds it.
  // The stick turns about the spot her wing grips (near the bottom of the handle, as in the Halloween village):
  // `wand` is that grip point, so in a swing the handle stays in her wing and the star draws the arc.
  const GRIP=.2,TILT=-.18,stick=wandModel(); // TILT: star leans out a little from her side
  stick.position.y=GRIP;
  const wand=new T.Group();wand.add(stick);wand.visible=false;wand.scale.setScalar(.95);player.add(wand);
  const rest={x:.53,y:.35,z:.1}; // at the end of her wing (wing tip is about x .55 y .34 z .05), the handle laid against it
  // game.js writes the tip of Piyo's raised right wing here (Piyo's own space) every frame while she holds
  // the stick, so the stick follows the wing like the Halloween one; the fixed spot is only the fallback.
  const hand={on:false,x:0,y:0,z:0,dx:0,dy:1,dz:0};
  const up=new T.Vector3(0,1,0),aim=new T.Vector3();
  function follow(){
    if(!hand.on)return;
    rest.x=hand.x;rest.y=hand.y;rest.z=hand.z;
    aim.set(hand.dx,hand.dy,hand.dz).normalize();
    wand.quaternion.setFromUnitVectors(up,aim);
  }
  let holding=false,swing=-1,cooldown=0,pending=null,rocket=null;
  const tip=new T.Vector3(),forward=new T.Vector3();

  function hold(on){holding=on;wand.visible=on;}
  function cast(fire){
    if(!holding||cooldown>0)return false;
    cooldown=1.2;swing=0;
    // キラキラ goes off in front of Piyo; the firework opens where the camera is looking, so it is always seen.
    if(fire){camera.getWorldDirection(forward);forward.setY(0).normalize();}
    else{const f=player.rotation.y;forward.set(Math.sin(f),0,Math.cos(f));}
    pending={fire,at:player.position.clone().addScaledVector(forward,fire?9:2.6).add(new T.Vector3(0,fire?4.2:1.5,0))};
    return true;
  }
  // 0..1 swing, after the Halloween village: the star tips back over her head (lift), flicks forward
  // past upright (the spell goes off), then eases back. Only the angle changes; the grip stays put.
  function swingPose(u){
    const ease=t=>t*t*(3-2*t);
    const s=u<.35?ease(u/.35):u<.6?1-1.6*ease((u-.35)/.25):-.6*(1-ease((u-.6)/.4));
    wand.rotation.set(-s*.9,0,TILT+Math.max(0,s)*.1);
    wand.position.set(rest.x,rest.y+Math.max(0,s)*.03,rest.z);
  }
  if(location.search.includes('inspect'))window.__wandSwing=u=>{wand.visible=true;u<0?(wand.rotation.set(0,0,TILT),wand.position.set(rest.x,rest.y,rest.z)):swingPose(u);};
  function update(dt){
    cooldown=Math.max(0,cooldown-dt);
    if(hand.on){rest.x=hand.x;rest.y=hand.y;rest.z=hand.z;}
    // swing: lift, flick forward, settle
    if(swing>=0){
      swing+=dt/.6;
      swingPose(swing);
      wand.updateWorldMatrix(true,true);
      tip.set(0,.34,0).applyMatrix4(stick.matrixWorld);
      if(swing<.7)spark({x:tip.x,y:tip.y,z:tip.z,life:.35,size:.1,drag:3,color:COLORS[Math.floor(swing*20)%COLORS.length]});
      if(pending&&swing>=.55){
        if(pending.fire)rocket={p:tip.clone(),to:pending.at,age:0};
        else ring(pending.at,.5);
        pending=null;
      }
      if(swing>=1){swing=-1;wand.rotation.set(0,0,TILT);wand.position.set(rest.x,rest.y,rest.z);}
    }else if(holding){
      if(hand.on){follow();wand.position.set(rest.x,rest.y,rest.z);}
      else{wand.rotation.set(Math.sin(performance.now()*.002)*.05,0,TILT);wand.position.set(rest.x,rest.y,rest.z);}
    }
    if(rocket){
      rocket.age+=dt;const u=Math.min(1,rocket.age/.7);
      const x=rocket.p.x+(rocket.to.x-rocket.p.x)*u,y=rocket.p.y+(rocket.to.y-rocket.p.y)*(1-(1-u)**2),z=rocket.p.z+(rocket.to.z-rocket.p.z)*u;
      spark({x,y,z,life:.4,size:.12,drag:2,color:0xffd36b});
      if(u>=1){starBurst(rocket.to);rocket=null;}
    }
    for(let i=parts.length-1;i>=0;i--){
      const p=parts[i];
      if(p.delay>0){p.delay-=dt;p.sprite.visible=false;continue;}
      p.age+=dt;
      if(p.age>=p.life){p.live=false;p.sprite.visible=false;parts.splice(i,1);continue;}
      const k=Math.exp(-p.drag*dt);p.vx*=k;p.vy=p.vy*k+p.g*dt;p.vz*=k;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      const t=p.age/p.life;
      p.sprite.position.set(p.x,p.y,p.z);
      p.sprite.material.opacity=Math.min(1,(1-t)*1.6)*(.75+.25*Math.sin(p.age*30));
      p.sprite.scale.setScalar(p.size*(1-t*.4));
      p.sprite.visible=true;
    }
  }
  return {hold,hand,holding:()=>holding,cast,update,twinkle:(p,n=14)=>twinkle(p,n,.7)};
}
