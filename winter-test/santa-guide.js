(() => {
  function create(T,actor,ground,route){
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
    const ctx=canvas.getContext('2d');
    const texture=new T.CanvasTexture(canvas);
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,opacity:0,depthWrite:false}));
    let caption='';
    function paint(text){
      if(caption===text)return;
      caption=text;
      const lines=text.split('\n');
      ctx.clearRect(0,0,384,128);
      ctx.fillStyle='#fff3e5';ctx.strokeStyle='#dcb2a4';ctx.lineWidth=4;
      ctx.beginPath();ctx.roundRect(5,6,374,96,35);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(173,99);ctx.lineTo(193,120);ctx.lineTo(211,99);ctx.fill();
      ctx.fillStyle='#57323b';ctx.font=lines.length>1?'bold 28px sans-serif':'bold 47px sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      lines.forEach((line,i)=>ctx.fillText(line,192,55+(i-(lines.length-1)/2)*32,338));
      texture.needsUpdate=true;
    }
    sprite.position.y=1.45;actor.add(sprite);sprite.visible=false;

    let index=1,phase=0,stopTime=0,visibleTime=0,reminder=0,lookout=0,clock=0,idleTime=0;
    let started=false,waitForPlayer=false,pose=null;
    actor.position.set(route[0][0],ground(...route[0]),route[0][1]);
    function speak(text,duration){
      paint(text);visibleTime=duration;captionDuration=duration;phase=.05;
    }
    let captionDuration=2.4;
    function update(dt,player,enabled,playerAtDestination=false){
      if(!enabled){sprite.visible=false;return;}
      clock+=dt;
      const p=actor.position, dx=player.x-p.x,dz=player.z-p.z,distance=Math.hypot(dx,dz);
      if(distance>5.4)waitForPlayer=true;
      if(distance<3.5)waitForPlayer=false;
      const target=route[index];
      const moving=started&&!!target&&(!waitForPlayer||playerAtDestination)&&lookout<=0;
      let heading=Math.atan2(dx,dz);
      if(moving){
        const x=target[0]-p.x,z=target[1]-p.z,length=Math.hypot(x,z);
        const step=Math.min(length,dt*2.7);
        if(length>.001){p.x+=x*step/length;p.z+=z*step/length;heading=Math.atan2(x,z);}
        if(length-step<.002){index++;if(!route[index])lookout=0;}
        phase=(phase+dt*1.7)%1;
        stopTime=0;visibleTime=0;
      }else{
        if(!started&&distance<5){
          idleTime+=dt;
          if(idleTime>=2.1){phase=.05;idleTime=0;}
        }
        if(started){
          lookout=Math.max(0,lookout-dt);
          stopTime+=dt;reminder=Math.max(0,reminder-dt);
          if(stopTime>=2.2&&reminder===0&&distance>1.9&&distance<19&&visibleTime===0){speak('こっちだよ',2.4);reminder=6.5;}
        }
        if(phase>0){phase+=dt*2.5;if(phase>=1)phase=0;}
        visibleTime=Math.max(0,visibleTime-dt);
      }
      p.y=ground(p.x,p.z)+(pose?0:Math.sin(phase*Math.PI)*.18);
      if(pose)pose(phase);
      if(moving||distance>.15){
        const turn=heading-actor.rotation.y;
        actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*10));
      }
      const opacity=Math.max(0,Math.min(1,visibleTime*4,(captionDuration-visibleTime)*5));
      sprite.visible=opacity>0;sprite.material.opacity=opacity;
      sprite.position.y=1.45+Math.sin(clock*4)*.035;
      sprite.scale.set(1.74,.58,1).multiplyScalar(.78+.22*opacity);
    }
    return {
      update,
      arrived:()=>index>=route.length,
      greet(){if(!started)speak('こっちこっち！',2);},
      greetClose(){visibleTime=0;phase=.05;},
      start(line){
        if(started)return;
        started=true;lookout=line?3:.25;reminder=lookout;
        if(line)speak(line,lookout);
      },
      usePose(fn){pose=fn;}
    };
  }
  // opts.last: label of the last button; opts.onLine(index): called as each line appears;
  // opts.pair(): a second position (Piyo) to keep in the shot as well; opts.clear(x,z): where the camera may stand.
  function encounter(T,camera,actor,title,lines,opts={}){
    const box=document.createElement('section');
    box.className='santa-meeting';box.hidden=true;
    box.setAttribute('aria-label',title);
    const speaker=document.createElement('strong');speaker.textContent=title;
    const text=document.createElement('p');text.setAttribute('aria-live','polite');
    const button=document.createElement('button');button.type='button';
    box.append(speaker,text,button);document.body.append(box);
    const original=new T.Vector3(),target=new T.Vector3(),close=new T.Vector3(),originalView=new T.Quaternion();
    let active=false,index=0,elapsed=0,heading=0,swing=.22,done=null;
    // In a scene a drag on the town turns the camera around the two (a little) and up or down.
    let orbit=0,lift=0,dragging=null;
    const canvas=document.querySelector('#view');
    canvas?.addEventListener('pointerdown',event=>{if(active)dragging={x:event.clientX,y:event.clientY,orbit,lift};});
    addEventListener('pointermove',event=>{
      if(!active||!dragging)return;
      orbit=Math.max(-1.1,Math.min(1.1,dragging.orbit-(event.clientX-dragging.x)*.006));
      lift=Math.max(-.35,Math.min(1.6,dragging.lift+(event.clientY-dragging.y)*.006));
    });
    addEventListener('pointerup',()=>{dragging=null;});
    function show(){
      text.textContent=lines[index];
      button.textContent=index===lines.length-1?(opts.last??'ついていく'):'つぎへ';
      opts.onLine?.(index);
    }
    button.onclick=()=>{
      if(++index<lines.length){show();return;}
      active=false;box.hidden=true;document.body.classList.remove('santa-meeting-open');done();
    };
    return {
      active:()=>active,
      begin(player,onDone,newLines){
        if(active)return;
        if(newLines)lines=newLines;
        active=true;index=0;elapsed=0;done=onDone;orbit=0;lift=0;dragging=null;
        original.copy(camera.position);originalView.copy(camera.quaternion);
        heading=Math.atan2(player.x-actor.position.x,player.z-actor.position.z);
        // The close-up spot sits almost on the Santa->Piyo line: turn it aside until Piyo is off the line of sight
        // (at least ~1 m to the side) and the camera is well clear of Piyo's body.
        const distance=camera.aspect<.8?2.6:2.15,gap=Math.hypot(player.x-actor.position.x,player.z-actor.position.z);
        swing=.22;
        const blocked=()=>(gap*Math.cos(swing)<distance+.6&&gap*Math.sin(swing)<1.05)||Math.hypot(Math.sin(heading+swing)*distance-Math.sin(heading)*gap,Math.cos(heading+swing)*distance-Math.cos(heading)*gap)<1.4;
        while(swing<1.4&&blocked())swing+=.04;
        document.body.classList.add('santa-meeting-open');show();box.hidden=false;button.focus();
      },
      frame(dt){
        if(!active)return;
        elapsed+=dt;
        const blend=Math.min(1,elapsed/.66);
        const ease=blend*blend*(3-2*blend);
        const position=actor.position,pair=opts.pair?.();
        if(pair){
          // Both in the shot: look at the middle from the side of the line between them.
          const mx=(position.x+pair.x)/2,mz=(position.z+pair.z)/2;
          let side=Math.atan2(pair.x-position.x,pair.z-position.z)+Math.PI/2;
          if(Math.sin(side)*(original.x-mx)+Math.cos(side)*(original.z-mz)<0)side+=Math.PI; // the side the camera is already on
          side+=orbit;
          const distance=(camera.aspect<.8?4.3:3.2)+Math.hypot(pair.x-position.x,pair.z-position.z)*.4;
          // opts.clear(x,z): false where the camera would end up in a wall, a tree or a planter; then turn to the nearest clear side.
          let reach=distance;
          const spot=a=>[mx+Math.sin(a)*reach,mz+Math.cos(a)*reach];
          // A camera spot is good when it stands clear and nothing (a planter, a wall) hides either of them.
          const sees=(x,z,to)=>[.3,.45,.6,.75,.88].every(u=>opts.clear(x+(to.x-x)*u,z+(to.z-z)*u,.05));
          const good=(x,z)=>opts.clear(x,z)&&sees(x,z,position)&&sees(x,z,pair);
          if(opts.clear&&!good(...spot(side))){
            const turns=[Math.PI,.45,-.45,Math.PI+.45,Math.PI-.45,.9,-.9,Math.PI+.9,Math.PI-.9,1.3,-1.3,Math.PI+1.3,Math.PI-1.3];
            let turn;
            for(const scale of [1,.8,.62]){
              reach=distance*scale;
              if(good(...spot(side))){turn=0;break;}
              turn=turns.find(t=>good(...spot(side+t)));
              if(turn!==undefined)break;
            }
            if(turn===undefined)reach=distance;else side+=turn;
          }
          const [cx,cz]=spot(side);
          // Nearly level with their faces (under the Santa's hat brim), raised or lowered by a vertical drag.
          close.set(cx,Math.max(position.y,pair.y)+.6+lift,cz);
          target.set(mx,(position.y+pair.y)/2+.55,mz);
          // Face each other, turned part of the way toward the camera so both faces show.
          const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),turn=Math.min(1,dt*6);
          const toPair=Math.atan2(pair.x-position.x,pair.z-position.z);
          const santaYaw=toPair+wrap(Math.atan2(close.x-position.x,close.z-position.z)-toPair)*.7;
          actor.rotation.y+=wrap(santaYaw-actor.rotation.y)*turn;
          if(opts.facePair){
            const toSanta=toPair+Math.PI;
            opts.facePair(old=>old+wrap(toSanta+wrap(Math.atan2(close.x-pair.x,close.z-pair.z)-toSanta)*.5-old)*turn);
          }
        }else{
          const distance=camera.aspect<.8?2.6:2.15;
          close.set(position.x+Math.sin(heading+swing+orbit)*distance,position.y+.8+lift,position.z+Math.cos(heading+swing+orbit)*distance);
          target.set(position.x,position.y+.6,position.z);
        }
        camera.position.lerpVectors(original,close,ease);
        camera.lookAt(target);camera.quaternion.slerp(originalView,1-ease);
        camera.updateMatrixWorld();
      }
    };
  }
  window.SantaGuide={create,encounter};
})();
