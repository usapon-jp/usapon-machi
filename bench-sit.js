// ベンチに すわる（お正月と バレンタインの村）。ちかづくと「すわる」、すわったまま カメラ・じどりが できる。
// seats: {x,z,yaw,top(地面からの高さ),u(よこ),n(まえ)}。game.js が 歩く処理の かわりに pose を よぶ。
import {benches,canWalk,groundHeight} from './layout.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,k)=>a+(b-a)*k;
export function createBenchSit({player,hud,rig,walkHeight,extra=[],pose,free,otherAction,interrupted,blocked}){
  // まえが ふさがっている ベンチは、すこし よこに すわるか、よこから のる
  const seats=[...benches.map(b=>({...b,top:.53})),...extra].map(({x,z,yaw,top,u=0,n=.05})=>{
    const s=Math.sin(yaw),c=Math.cos(yaw),at=(u,n)=>({x:x+u*c+n*s,z:z-u*s+n*c}),ok=p=>canWalk(p.x,p.z);
    let out=null,side=u;for(const v of [u,u+.42,u-.42]){out=[.85,1,1.2,.72].map(d=>at(v,d)).find(ok);if(out){side=v;break;}}
    out??=[-1.4,1.4,-1.65,1.65].map(v=>at(v,.15)).find(ok);
    return {...at(side,n),y:groundHeight(x,z)+top-.05,yaw,out};}).filter(s=>s.out);
  const button=document.createElement('button');button.type='button';button.id='sit-action';button.hidden=true;document.querySelector('#season-actions').append(button);
  let sit=null,near=null,look=0;
  // 正面から 見る。柱や 家で せまい時は、いちばん ひらけている ななめ前から
  function frontYaw(seat){let best=-seat.yaw,room=0;for(const o of [0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2,1.6,-1.6]){const a=-seat.yaw+o;let d=.8;while(d<6&&!blocked(seat.x-Math.sin(a)*d,seat.y+1+d*.28,seat.z+Math.cos(a)*d,.5))d+=.25;if(d>room+.6){room=d;best=a;}if(d>=6)break;}return wrap(best);}
  const front=()=>{rig.yaw=sit.front;rig.pitch=.24;};
  function down(seat){const p=player.position;sit={seat,k:0,to:1,cam:false,turn:player.rotation.y,from:{x:p.x,y:p.y,z:p.z},front:frontYaw(seat)};look=0;if(!rig.camMode){front();rig.update(0,true);}hud.resetStick();window.WinterAudio?.sfx('jump');}
  function stand(){if(!sit||!sit.to||sit.k<1)return;const o=sit.seat.out;sit.to=0;sit.k=0;sit.turn=sit.seat.yaw;sit.from={x:o.x,y:walkHeight(o.x,o.z),z:o.z};window.WinterAudio?.sfx('jump');}
  function finish(){const o=sit.seat.out;pose(0,0,{sit:0,look:0,selfie:false});player.position.set(o.x,walkHeight(o.x,o.z),o.z);sit=null;}
  const act=()=>{if(sit)stand();else if(near&&free()&&!otherAction())down(near);};
  button.addEventListener('click',act);addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!hud.anyModal()&&!rig.camMode&&!button.hidden)act();});
  return {seats,active:()=>!!sit,actionVisible:()=>!button.hidden,test:{down,stand},
    update(dt,t){
      if(sit&&interrupted())finish();
      if(sit){
        const {x,y,running}=hud.axes(dt),jump=hud.input.jump;hud.input.jump=false;void running;
        if(!rig.camMode&&!hud.anyModal()&&(Math.hypot(x,y)>.25||jump))stand();
        if(sit.cam!==rig.camMode){sit.cam=rig.camMode;if(!rig.selfie){if(sit.cam)rig.yaw=wrap(Math.PI-sit.seat.yaw);else front();}} // カメラは 前を むいて、とじたら 正面から
        sit.k=Math.min(1,sit.k+dt*2.4);const e=smooth(sit.k),u=sit.to?e:1-e,a=sit.from,s=sit.seat;
        player.position.set(mix(a.x,s.x,u),mix(a.y,s.y,u)+Math.sin(e*Math.PI)*.35,mix(a.z,s.z,u));player.rotation.y=sit.turn+wrap(s.yaw-sit.turn)*e;
        const selfie=rig.camMode&&rig.selfie,to=selfie?Math.max(-.75,Math.min(.75,wrap(-rig.selfieYaw-s.yaw))):0;look+=(to-look)*(1-Math.exp(-dt*8));
        pose(dt,t,{sit:u,look:look*u,selfie});
        if(!sit.to&&sit.k===1)finish();
      }
      near=!sit&&free()&&!otherAction()?seats.find(s=>Math.hypot(player.position.x-s.out.x,player.position.z-s.out.z)<1.05)??null:null;
      const show=sit?sit.to&&sit.k===1&&!rig.camMode&&!hud.anyModal():!!near;if(button.hidden===!!show)button.hidden=!show;const text=sit?'たつ':'すわる';if(show&&button.textContent!==text)button.textContent=text;
    }};
}
