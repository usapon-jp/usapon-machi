// 音（イースター）。効果音の おおもとは バレンタインの audio.js。春の曲と、水・ぺたっ・きらきら を たす。
import {audio,sfx as base,piyo,bell} from '../valentine/audio.js';
import {preload,playSong} from './songs.js';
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

/* ---------- 曲。フミオさんの歌か オルゴール（songs.js） ---------- */
export function playTune(name){audio.wake();const c=audio.ctx;return c?playSong(name,c,audio.music(),{gain:.62,box:1}):{stop(){}};}
preload(new URLSearchParams(location.search).get('play'));
