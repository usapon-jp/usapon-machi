// Small painted score badges, with the same strawberry cap and ribbon as the town.
const badge=body=>'<svg class="race-badge" aria-hidden="true" viewBox="0 0 48 48" stroke="#7a3740" stroke-width="1.5" stroke-linejoin="round">'+body+'</svg>';
export const giftIcon=badge(`
  <path fill="#ca374e" d="M6 19h36v19q0 5-5 5H11q-5 0-5-5Z"/>
  <path fill="#ffe59b" d="M19 18h10v25H19z"/>
  <path fill="#ffe29a" d="M24 15Q18 0 10 5Q1 16 24 17Q45 16 38 5Q30 0 24 15Z"/>
  <path fill="#e87f4c" stroke="none" d="M20 14Q10 12 13 9Q15 7 20 14M28 14Q38 12 35 9Q33 7 28 14"/>
  <rect x="3" y="15" width="42" height="10" rx="3" fill="#ff6b79"/>
  <path fill="#fff0af" d="M18 15h12v10H18Z"/><path stroke="#ffdeca" stroke-linecap="round" d="M7 18h7"/>`);
export const santaIcon=badge(`
  <rect x="4" y="30" width="40" height="14" rx="7" fill="#d6344b"/>
  <ellipse cx="25" cy="25" rx="18" ry="12" fill="#fffae8"/>
  <path fill="#f44c54" d="M5 26Q7 12 16 4Q20-1 26 4Q42 13 42 17Q25 17 5 26Z"/>
  <g fill="#ffc952" stroke="none"><ellipse cx="19" cy="9" rx="1.4" ry="2"/><ellipse cx="13" cy="17" rx="1.4" ry="2"/><ellipse cx="24" cy="14" rx="1.4" ry="2"/><ellipse cx="32" cy="13" rx="1.4" ry="2"/><circle cx="15" cy="39" r="1.5"/><circle cx="33" cy="39" r="1.5"/></g>
  <g fill="#593934" stroke="none"><circle cx="21" cy="26" r="2"/><circle cx="31" cy="25" r="2"/></g>`);
export const magnetIcon=`<svg viewBox="0 0 48 48" class="mk-ic" aria-hidden="true">
  <g transform="rotate(27 24 24)"><path class="mk-k mk-fa" d="M7 9h10v17a7 7 0 0014 0V9h10v17a17 17 0 01-34 0z"/>
  <path class="mk-k" d="M7 16h10m14 0h10M24 4v7m-4-3.5h8"/></g></svg>`;

// Draw the trails and their falling embers at a deterministic age, including in the saved picture.
export function fireworks(canvas,time){
  const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(2,devicePixelRatio||1);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
  }
  const c=canvas.getContext('2d');c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);
  const tall=w<h,size=Math.min(w,h);
  c.globalCompositeOperation='lighter';c.lineCap='round';
  const tau=Math.PI*2;
  const colors=['#ffadb6','#ffdf83','#8ceadd','#f1bcff'];
  for(let burst=0;burst<3;burst++){
    const age=(time+burst*.82+.18)%2.46;
    if(age>1.88)continue;
    const x=w*[.21,.79,.48][burst],y=h*(burst===2?.16:tall?.265:.32);
    const r=size*(burst===2?.13:.196);
    const ink=colors[(burst+Math.floor((time+burst*.82+.18)/2.46))%4];
    const halo=c.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,ink+'66');halo.addColorStop(1,ink+'00');
    c.fillStyle=halo;c.globalAlpha=Math.max(0,1-age);c.fillRect(x-r,y-r,2*r,2*r);
    for(let i=0;i<58;i++){
      const a=i*2.4+burst,scale=r*(.55+.44*(i*17%43)/43);
      const vx=Math.cos(a)*scale,vy=Math.sin(a)*scale;
      c.strokeStyle=i%3?ink:'#ffefbc';
      for(let j=0;j<6;j++){
        const t=Math.max(0,age-j*.042),d=1-Math.exp(-2.7*t);
        const px=x+vx*d,py=y+vy*d+r*.16*t*t;
        const alpha=Math.min(1,Math.max(0,(1.82-age-.32*(i%3))*.97))*(1-j/6);
        if(!alpha)continue;
        c.globalAlpha=alpha*(j===0?1:.88);c.lineWidth=(j===0?2.3:1.5)*Math.min(1.35,size/370);
        if(j===0){
          c.fillStyle=ink;c.globalAlpha=alpha*.16;c.beginPath();c.arc(px,py,4,0,tau);c.fill();
          c.globalAlpha=alpha;c.fillStyle='#fff6d4';c.beginPath();c.arc(px,py,1.18,0,tau);c.fill();
        }
        c.beginPath();c.moveTo(px,py);c.lineTo(px+vx*.11*(1-d),py+vy*.11*(1-d)+.015*r*t);c.stroke();
        if(!j&&i%4===0){
          c.fillStyle='#fff7cb';c.globalAlpha*=.6+.4*Math.sin(i+age*19);
          c.fillRect(px-3,py-.5,6,1);c.fillRect(px-.5,py-3,1,6);
        }
      }
    }
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
