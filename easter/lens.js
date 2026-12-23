// 画面のガラスに とぶ 絵の具。色つきの しずくが たれて きえる
import {root} from './ui.js';import {rnd,calm,pick} from './kit.js';
let c,x,drops=[],on=false;
const hex=(n,k=1)=>`rgb(${[n>>16&255,n>>8&255,n&255].map(v=>Math.min(255,Math.round(v*k+(k>1?(k-1)*70:0)))).join()})`;
export function lens(colors,n=8,power=1){
  if(calm)return;if(!c){c=document.createElement('canvas');c.style.cssText='position:absolute;inset:0;width:100%;height:100%';root.prepend(c);x=c.getContext('2d');}c.width=innerWidth;c.height=innerHeight;
  for(let i=0;i<n;i++){const edge=Math.random()<.8,px=edge?(Math.random()<.5?rnd(0,.18):rnd(.82,1)):rnd(.2,.8),r=(Math.random()<.35?rnd(15,30):rnd(4,12))*power;drops.push({x:px*c.width,y:rnd(.04,.8)*c.height,r,t:0,life:rnd(1.1,2.3),v:rnd(12,70),k:[...Array(9)].map(()=>rnd(.78,1.24)),tail:0,c:pick(colors)});}
  if(on)return;on=true;let last=performance.now();const f=now=>{const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;x.clearRect(0,0,c.width,c.height);drops=drops.filter(d=>(d.t+=dt)<d.life);
    for(const d of drops){const e=Math.min(1,d.t*15),o=Math.min(1,(d.life-d.t)*2.4);d.tail+=d.v*dt;d.y+=d.v*dt*.35;x.globalAlpha=o*.92;const g=x.createRadialGradient(d.x-d.r*.3,d.y-d.r*.35,1,d.x,d.y,d.r*1.3);g.addColorStop(0,hex(d.c,1.22));g.addColorStop(.45,hex(d.c));g.addColorStop(1,hex(d.c,.8));x.fillStyle=g;x.beginPath();
      const P=i=>{const a=(i%9)/9*Math.PI*2,k=d.r*e*(.86+(d.k[i%9]-1)*.7);return [d.x+Math.cos(a)*k,d.y+Math.sin(a)*k];};for(let i=0;i<9;i++){const p=P(i),q=P(i+1),m=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(!i){const z=P(8);x.moveTo((z[0]+p[0])/2,(z[1]+p[1])/2);}x.quadraticCurveTo(...p,...m);}x.fill();
      x.beginPath();x.ellipse(d.x,d.y+d.tail*.5,d.r*.22,d.tail*.5+d.r*.5,0,0,7);x.fill();x.globalAlpha=o*.75;x.fillStyle='#fff';x.beginPath();x.ellipse(d.x-d.r*.34,d.y-d.r*.38,d.r*.22,d.r*.12,-.7,0,7);x.fill();}
    x.globalAlpha=1;if(drops.length)requestAnimationFrame(f);else{on=false;x.clearRect(0,0,c.width,c.height);}};requestAnimationFrame(f);
}
