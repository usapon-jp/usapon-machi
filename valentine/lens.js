// 画面のガラスに とぶ チョコ。ゆっくり たれて きえる
import {root} from './ui.js';import {rnd,calm} from './kit.js';
let c,x,drops=[],run=false;
function init(){c=document.createElement('canvas');c.style.cssText='position:absolute;inset:0;width:100%;height:100%';root.prepend(c);x=c.getContext('2d');}
export function lens(n=8,power=1){
  if(calm)return;if(!c)init();c.width=innerWidth;c.height=innerHeight;
  for(let i=0;i<n;i++){const edge=Math.random()<.75,px=edge?(Math.random()<.5?rnd(0,.2):rnd(.8,1)):rnd(.2,.8),r=(Math.random()<.3?rnd(14,25):rnd(4,12))*power;drops.push({x:px*c.width,y:rnd(.05,.85)*c.height,r,t:0,life:rnd(1,2.1),v:rnd(12,60),k:[...Array(9)].map(()=>rnd(.8,1.22)),tail:0});}
  if(!run){run=true;let last=performance.now();const f=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;x.clearRect(0,0,c.width,c.height);
    drops=drops.filter(d=>(d.t+=dt)<d.life);
    for(const d of drops){const e=Math.min(1,d.t*14),o=Math.min(1,(d.life-d.t)*2.4);d.tail+=d.v*dt;d.y+=d.v*dt*.35;x.globalAlpha=o*.93;const g=x.createRadialGradient(d.x-d.r*.3,d.y-d.r*.3,1,d.x,d.y,d.r*1.3);g.addColorStop(0,'#9a5a38');g.addColorStop(.35,'#5e2c18');g.addColorStop(1,'#3c190d');x.fillStyle=g;x.beginPath();
      const P=i=>{const a=(i%9)/9*Math.PI*2,k=d.r*e*(.86+(d.k[i%9]-1)*.7);return [d.x+Math.cos(a)*k,d.y+Math.sin(a)*k];};
      for(let i=0;i<9;i++){const p=P(i),q=P(i+1),m=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(!i){const z=P(8);x.moveTo((z[0]+p[0])/2,(z[1]+p[1])/2);}x.quadraticCurveTo(...p,...m);}
      x.fill();x.beginPath();x.ellipse(d.x,d.y+d.tail*.5,d.r*.24,d.tail*.5+d.r*.5,0,0,7);x.fill();x.globalAlpha=o*.55;x.fillStyle='#fff';x.beginPath();x.ellipse(d.x-d.r*.35,d.y-d.r*.38,d.r*.2,d.r*.11,-.7,0,7);x.fill();}
    x.globalAlpha=1;if(drops.length)requestAnimationFrame(f);else{run=false;x.clearRect(0,0,c.width,c.height);}};requestAnimationFrame(f);}
}
