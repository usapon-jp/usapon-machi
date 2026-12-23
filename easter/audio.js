// 音（イースター）。効果音の おおもとは バレンタインの audio.js。春の曲と、水・ぺたっ・きらきら を たす。
import {audio,sfx as base,piyo,bell} from '../valentine/audio.js';
import {SONGS,preload,playSong} from './songs.js';
export {audio,piyo,bell};
const hz=n=>440*2**((n-69)/12);let noise=null;
const out=()=>{const c=audio.ctx;if(!c)return null;if(!out.g||out.c!==c){out.c=c;out.g=c.createGain();out.g.connect(c.destination);noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}out.g.gain.value=audio.on?Math.max(.3,audio.volume):0;return out.g;};
function tone(type,f,t,d,v,{to=null,dest,a=.005,lp=0}={}){const c=audio.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d);let n=o;if(lp){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;o.connect(b);n=b;}n.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.03);}
function hiss(t,d,v,type,f,to,q,dest){const c=audio.ctx,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+d+.02);}
const MINE={
  splish(t,x,d){hiss(t,.13,.2,'bandpass',900*x,2600*x,.9,d);tone('sine',300*x,t,.1,.2,{to:820*x,dest:d});},
  sploosh(t,x,d){hiss(t,.55,.5,'lowpass',2600,240,.6,d);tone('sine',170*x,t,.3,.5,{to:52,dest:d});for(let i=0;i<7;i++)tone('sine',420+Math.random()*900,t+.05+i*.035,.08,.1,{to:1300+Math.random()*900,dest:d});},
  peel(t,x,d){hiss(t,.16,.13,'highpass',3000,6500,1.2,d);},
  stick(t,x,d){tone('sine',330*x,t,.07,.34,{to:140,dest:d});hiss(t,.05,.18,'lowpass',2200,500,.8,d);tone('triangle',1320*x,t+.05,.18,.08,{dest:d});},
  bloom(t,x,d){for(const [i,m] of [79,84,88,91].entries())tone('sine',hz(m)*x,t+i*.045,.5,.07,{dest:d});},
  shine(t,x,d){for(let i=0;i<9;i++)tone('sine',hz([84,88,91,96,98,100,103,108,112][i]),t+i*.055,.8,.06,{dest:d});hiss(t,.9,.06,'highpass',6000,9000,.6,d);},
  gust(t,x,d){hiss(t,1.1,.3*x,'bandpass',300,1500,.7,d);hiss(t+.3,1.2,.16*x,'bandpass',900,380,.7,d);},
  fever(t,x,d){for(const [i,m] of [72,76,79,84,79,84,88,91].entries())tone('square',hz(m),t+i*.055,.16,.09,{dest:d,lp:3800});},
  ring(t,x,d){tone('sine',880*x,t,.5,.17,{dest:d});tone('sine',1320*x,t+.05,.5,.12,{dest:d});tone('sine',1760*x,t+.1,.6,.09,{dest:d});},
  bump(t,x,d){tone('sine',160,t,.16,.35,{to:80,dest:d});piyo(t+.05,.8,.12);},
  crack(t,x,d){for(let i=0;i<4;i++)hiss(t+i*.05,.03,.3,'bandpass',2400+i*500,null,3,d);}
};
export function sfx(k,x=1){const c=audio.ctx;if(!c||c.state!=='running')return;if(!MINE[k])return base(k,x);MINE[k](c.currentTime+.004,x,out());}
/* 水鉄砲の シャワーの音（撃っている間ずっと） */
export function spray(){let n=null;return {set(v,p=1){const c=audio.ctx;if(!c||c.state!=='running')return;if(!n){out();const s=c.createBufferSource(),b=c.createBiquadFilter(),b2=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;s.loop=true;b.type='bandpass';b.Q.value=.7;b2.type='highpass';b2.frequency.value=500;g.gain.value=0;s.connect(b);b.connect(b2);b2.connect(g);g.connect(out());s.start();n={b,g};}
  n.g.gain.setTargetAtTime(v*.13,c.currentTime,.04);n.b.frequency.setTargetAtTime(1500+p*900+Math.random()*500,c.currentTime,.05);}};}

/* ---------- 春の曲（オリジナル）。1文字=8分音符の半分。数字は音階（0=ド） ---------- */
const TUNES={
  // たまごの絵つけ: はずむ マーチふう ポルカ
  paint:{bpm:132,root:65,ch:[[0,'M'],[-3,'m'],[5,'M'],[-5,'M'],[0,'M'],[-3,'m'],[2,'m'],[-5,'M'],[5,'M'],[4,'m'],[2,'m'],[-5,'M'],[5,'M'],[4,'m'],[2,'m'],[-5,'M']],
    lead:['4..5..7...9.7...','4..5..7...c.....','9..b..c...9.7...','b..9..7.........','4..5..7...9.7...','4..7..c...e.....','e..c..9..c..9.7.','5..4..2.........','c...9.c.e...c...','b...7.b.e.......','9...5.9.c...b.9.','b..9..7.........','c...9.c.g...e...','e...b.e.c...b...','9..5..9..c..e..c.','b...d...c.......'],style:'polka'},
  // デコる時間: オルゴールと つまびき
  deco:{bpm:96,root:67,ch:[[0,'M'],[4,'m'],[-3,'m'],[5,'M'],[2,'m'],[-5,'M'],[0,'M'],[-5,'M']],
    lead:['7...4...7...9...','b.......7.......','9...7...4...0...','5.......4.......','5...4...5...9...','b...9...7...2...','4.......7.......','2...............'],style:'box'},
  // お花畑の疾走: ひろがる 四つ打ちと アルペジオ
  run:{bpm:152,root:62,ch:[[0,'M'],[-5,'M'],[-3,'m'],[5,'M'],[0,'M'],[-5,'M'],[2,'m'],[-5,'M']],
    lead:['7...4.7...9.b...','b...9.7...2.....','4...7.9...7.4...','5...9.c...9.....','7...4.7...c.e...','e...d.b...7.....','9...5.9...c.b.9.','b.......7.......'],style:'run'},
  sky:{bpm:88,root:62,ch:[[5,'M'],[-5,'M'],[4,'m'],[-3,'m'],[5,'M'],[-5,'M'],[0,'M'],[0,'M']],
    lead:['9.......c.......','b.......7.......','b.......e.......','c...............','9.......c...e...','g.......e...d...','c...............','................'],style:'sky'}
};
const deg=c=>'0123456789abcdefghijk'.indexOf(c);
// フミオさんの 前のイースターの曲（songs/）を鳴らす。読みこめない時だけ、下の 仮の曲。
export function playTune(name,o={}){
  audio.wake();const c=audio.ctx,s=SONGS[name];if(!c||!s)return synth(name,o);let spare=null,off=false;const h=playSong(name,c,audio.music(),{gain:.62,fail:()=>{if(!off)spare=synth(name,o);}});
  return {bpm:TUNES[name]?.bpm??120,heat:v=>spare?.heat(v),stop(f=.4){off=true;h.stop(f);spare?.stop(f);},time:()=>c.currentTime};}
preload(new URLSearchParams(location.search).get('play'));
function synth(name,{gain=1}={}){
  if(!TUNES[name])name='run';const c=audio.ctx,S=TUNES[name];if(!c)return {stop(){},heat(){},bpm:S.bpm,time:()=>0};out();
  const six=60/S.bpm/4,g=c.createGain();g.gain.value=.5*gain;g.connect(audio.music());const t0=c.currentTime+.1;let n=0,live=true,heat=0;
  const kick=(t,v=.5)=>tone('sine',140,t,.16,v,{to:44,dest:g}),sn=(t,v=.18)=>{hiss(t,.11,v,'highpass',1800,null,.7,g);tone('triangle',210,t,.07,v*.6,{to:140,dest:g});},hat=(t,v)=>hiss(t,.035,v,'highpass',7600,null,.7,g),pl=(m,t,d,v,type='triangle',lp=4200,to=null)=>tone(type,hz(m),t,d,v,{dest:g,lp,to});
  function put(i,t){const bar=Math.floor(i/16),s=i%16,[r,q]=S.ch[bar%S.ch.length],b=S.root+r,th=q==='m'?3:4,pass=Math.floor(bar/S.ch.length)%2,L=S.lead[bar%S.lead.length][s],k=L&&L!=='.'?S.root+12+deg(L):null;
    if(S.style==='polka'){if(s%8===0)kick(t);if(s%8===4)sn(t,.12);if(s%4===2)hat(t,.07);if(s%8===0)pl(b-24+(s?7:0),t,.2,.3,'triangle',900);if(s%4===2)for(const x of [0,th,7])pl(b+x,t,.09,.055,'square',2300);
      if(k){pl(k,t,.22,.13,'triangle',6000);pl(k+12,t,.13,.05,'sine',9000);if(heat)pl(k+th,t,.16,.06,'square',3400);}if(heat){if(s%2)hat(t,.05);pl(b+12+[0,th,7,12][i%4],t,.08,.045,'square',4200);}if(bar%4===3&&(s===12||s===14))piyo(t,s===14?1.2:1,.05,g);}
    if(S.style==='box'){if(s===0)pl(b-12,t,1.2,.17,'sine',900);if(s%4===2)pl(b+[0,th,7,th][(s-2)/4],t,.6,.07,'triangle',2400);if(k){pl(k+12,t,1.3,.09,'sine',9000);pl(k+24,t,.5,.022,'sine',9000);}if(pass&&s%8===4)hat(t,.03);}
    if(S.style==='run'){if(s%4===0)kick(t,.46);if(s%8===4)sn(t,.13);if(s%4===2)hat(t,.09);else if(s%2)hat(t,.025);pl(b-24+(s%4===2?12:0),t,.1,s%2?0.0001:.24,'square',560);pl(b+[0,th,7,12,th+12,12,7,th][i%8],t,.12,.05+heat*.03,'triangle',5200);if(s%8===0)for(const x of [0,th,7])pl(b+x,t,.5,.035,'sawtooth',1300);
      if(k){pl(k,t,.3,.12,'square',2600);pl(k+12,t,.34,.075,'sine',9000);if(heat>.5)pl(k+7,t,.2,.04,'triangle',5000);}}
    if(S.style==='sky'){if(s===0){for(const x of [-12,0,th,7,14])tone('sawtooth',hz(b+x),t,six*17,.032,{dest:g,a:.6,lp:1100});pl(b-24,t,six*15,.2,'sine',500);}pl(b+12+[0,th,7,12,th+12,12,7,th][s%8],t,.7,s%2?.022:.036,'sine',9000);if(k){pl(k,t,1.8,.11,'sine',8000);pl(k+12,t,1.2,.045,'triangle',8000);}}
  }
  const tick=()=>{if(!live)return;while(t0+n*six<c.currentTime+.25){if(t0+n*six>c.currentTime-.05)put(n,t0+n*six);n++;}},id=setInterval(tick,60);tick();
  return {bpm:S.bpm,heat(v){heat=v;},stop(f=.4){if(!live)return;live=false;clearInterval(id);g.gain.setTargetAtTime(0,c.currentTime,f/3);setTimeout(()=>g.disconnect(),f*1000+500);},time:()=>c.currentTime-t0};
}
