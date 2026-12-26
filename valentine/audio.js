// 音: 効果音と、曲がそろうまでの 仮の曲（ぜんぶ その場で合成）。MiniMaxの曲が入ったら songs.json の mp3 を鳴らす。
let ctx=null,out,musicG,sfxG,noise,on=true,vol=.6;
try{on=localStorage.getItem('usapon-bgm')!=='off';const v=parseFloat(localStorage.getItem('usapon-bgm-vol'));if(v>=0&&v<=1)vol=v;}catch{}
export const audio={
  get ctx(){return ctx;},get on(){return on;},get volume(){return vol;},set volume(v){vol=Math.max(0,Math.min(1,v));try{localStorage.setItem('usapon-bgm-vol',String(vol));}catch{}audio.apply();},
  wake(){
    if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ctx=new A({latencyHint:'interactive'});
      out=ctx.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;out.connect(ctx.destination);
      musicG=ctx.createGain();sfxG=ctx.createGain();musicG.connect(out);sfxG.connect(out);
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;audio.apply();}
    if(ctx.state!=='running')ctx.resume().catch(()=>{});return ctx;},
  apply(){if(!ctx)return;musicG.gain.setTargetAtTime(on?vol*.8:0,ctx.currentTime,.05);sfxG.gain.setTargetAtTime(on?Math.max(.3,vol):0,ctx.currentTime,.03);},
  toggle(){on=!on;try{localStorage.setItem('usapon-bgm',on?'on':'off');}catch{}audio.wake();audio.apply();return on;},
  duck(v=1){if(ctx)musicG.gain.setTargetAtTime(on?vol*.8*v:0,ctx.currentTime,.15);},
  music:()=>musicG
};
document.addEventListener('visibilitychange',()=>{if(ctx&&!document.hidden)ctx.resume().catch(()=>{});});
function osc(type,f,t,d,v,{to=null,dest=sfxG,a=.005,lp=0}={}){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d);
  let n=o;if(lp){const f1=ctx.createBiquadFilter();f1.type='lowpass';f1.frequency.value=lp;o.connect(f1);n=f1;}n.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.03);return o;
}
function hiss(t,d,v,type='bandpass',f=1500,to=null,q=1,dest=sfxG){
  const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+d+.02);
}
// ピヨの声: 高い正弦波を ぴょいっと すべらせる
export function piyo(t,p=1,v=.16,dest=sfxG){osc('sine',2100*p,t,.055,v,{to:2900*p,dest});osc('sine',2750*p,t+.05,.11,v*1.1,{to:1750*p,dest});osc('triangle',1380*p,t+.05,.09,v*.3,{to:900*p,dest});}
/* ---------- リズムダンスで 曲に かさねる音（高さは midi の番号、t は ctx の時刻） ---------- */
export function bell(m,t,v=.2,dest=sfxG){if(!ctx)return;t=Math.max(t,ctx.currentTime+.003);const f=hz(m);osc('sine',f,t,.5,v,{dest,a:.003});osc('sine',f*2,t,.28,v*.4,{dest,a:.002});osc('sine',f*5.4,t,.07,v*.16,{dest,a:.001});}
// おしている間 のびる音。もどり値の関数で とめる
export function hold(m,t,v=.1){if(!ctx)return ()=>{};t=Math.max(t,ctx.currentTime+.003);const g=ctx.createGain(),o=[['triangle',1,1],['sine',2,.45],['sine',3,.12]].map(([k,x,a])=>{const n=ctx.createOscillator(),q=ctx.createGain();n.type=k;n.frequency.value=hz(m)*x;q.gain.value=a;n.connect(q).connect(g);return n;}),lfo=ctx.createOscillator(),lg=ctx.createGain();
  lfo.frequency.value=5.2;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(9,t+.5);lfo.connect(lg);o.forEach(n=>lg.connect(n.detune));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.05);g.connect(sfxG);[...o,lfo].forEach(n=>n.start(t));let end=false;
  return ()=>{if(end)return;end=true;const e=Math.max(t+.06,ctx.currentTime);g.gain.setTargetAtTime(0,e,.05);[...o,lfo].forEach(n=>n.stop(e+.4));};}
export function clap(t,v=.2,dest=musicG){for(const d of [0,.011,.023])hiss(t+d,d>.02?.13:.02,v,'bandpass',1500,null,.9,dest);}
export function shaker(t,v=.05,dest=musicG){hiss(t,.045,v,'highpass',6500,null,.7,dest);}
export function pad(ms,t,d,v=.05,dest=musicG){for(const m of ms){osc('sawtooth',hz(m),t,d,v,{dest,a:.02,lp:1500});osc('triangle',hz(m+12),t,d,v*.7,{dest,a:.02});}}
let chain=0,chainT=0;
export function sfx(k,x=1){
  if(!ctx||ctx.state!=='running')return;const t=ctx.currentTime+.004;
  switch(k){
    case 'berry':{chain=t-chainT<1.1?Math.min(14,chain+1):0;chainT=t;const s=[0,2,4,7,9][chain%5]+12*(chain/5|0),f=784*2**(s/12);osc('triangle',f,t,.16,.2);osc('sine',f*2,t+.03,.22,.13);break;}
    case 'pop':osc('sine',260*x,t,.11,.32,{to:880*x});break;
    case 'boing':osc('sine',170,t,.42,.4,{to:560});osc('triangle',340,t+.03,.32,.12,{to:900});break;
    case 'splat':hiss(t,.2,.42,'lowpass',1500,220,.7);osc('sine',210*x,t,.16,.42,{to:62});osc('sine',420*x,t+.05,.09,.14,{to:180});break;
    case 'drip':osc('sine',600*x,t,.07,.09,{to:1250*x});break;
    case 'hiss':hiss(t,.55,.2,'highpass',2600,5200);osc('sawtooth',500,t,.22,.05,{to:180});break;
    case 'whoosh':hiss(t,.6,.26,'bandpass',360,2400,.8);break;
    case 'tick':osc('square',880*x,t,.05,.07);break;
    case 'count':osc('triangle',659*x,t,.2,.28);osc('sine',1318*x,t,.16,.12);break;
    case 'go':[659,831,988,1319].forEach((f,i)=>osc('triangle',f,t+i*.035,.42,.2));break;
    case 'piyo':piyo(t,x);break;
    case 'jump':osc('sine',420,t,.16,.2,{to:980});break;
    case 'shutter':hiss(t,.05,.34,'highpass',2400,null,.8);hiss(t+.09,.07,.28,'bandpass',1500,null,.9);osc('square',1900,t,.02,.06);break;
    case 'tap':osc('sine',760,t,.06,.14,{to:1150});break;
    case 'miss':osc('triangle',240,t,.16,.13,{to:150});break;
    case 'note':osc('triangle',[659,784,988][x]??784,t,.13,.15);hiss(t,.05,.14,'highpass',5000);break;
    case 'win':{[523,659,784,1047,784,1047,1319].forEach((f,i)=>{const u=t+[0,.12,.24,.36,.54,.66,.78][i];osc('triangle',f,u,i>5?.9:.22,.22);osc('square',f/2,u,i>5?.7:.16,.05,{lp:1800});});piyo(t+1,1);piyo(t+1.17,1.1);piyo(t+1.34,1.2);break;}
    case 'lose':[523,494,440,392].forEach((f,i)=>osc('triangle',f,t+i*.19,.26,.17));piyo(t+.8,.74,.1);break;
    case 'door':osc('sawtooth',62,t,1.7,.16,{to:92,lp:420});hiss(t,1.6,.09,'lowpass',300,900);[1047,1319,1568,2093,2637].forEach((f,i)=>osc('sine',f,t+.9+i*.09,1.1,.1));break;
    case 'gem':[1319,1568,2093,2637].forEach((f,i)=>osc('sine',f*x,t+i*.05,.5,.1));break;
    case 'machine':osc('square',110,t,.07,.05,{lp:600});break;
  }
}

/* ---------- 仮の曲（オリジナル） ---------- */
// 「チョコ・チョコ・しょうたいじょう」の フシ。1文字=16分音符。数字は 音階（0=ド）
const SONGS={
  dance:{bpm:150,beats:4,root:64,chords:[[0,'M'],[-5,'M'],[-3,'m'],[-7,'M'],[0,'M'],[-5,'M'],[-7,'M'],[-5,'M']],
    lead:['7.7.7.7.9.7.4.2.','4.4.4.7.b...9...','7.7.7.7.9.7.4.2.','0.2.4.2.0.......','7.7.7.7.9.7.4.2.','4.4.4.7.b...c...','c.b.9.7.9.7.4.2.','4.2.0.2.0.......'],drum:'house'},
  roll:{bpm:164,beats:4,root:62,chords:[[0,'M'],[0,'M'],[5,'M'],[0,'M'],[-3,'m'],[2,'m'],[-5,'M'],[-5,'M']],
    lead:['0.4.7.4.c.7.4.7.','0.4.7.4.b.7.4.7.','5.9.c.9.e.c.9.5.','4.7.c.7.4.2.0...','9.c.9.7.9...7...','5.9.5.2.5...4...','7.b.e.b.7.b.e.g.','b...a...9...7...'],drum:'polka'},
  shoot:{bpm:138,beats:4,root:65,chords:[[0,'M'],[-3,'m'],[5,'M'],[-5,'M'],[0,'M'],[-3,'m'],[2,'m'],[-5,'M']],
    lead:['7..7..4.7..9..7.','4..4..2.4.......','9..9..7.9..c..9.','7..7..4.2.......','7..7..4.7..9..7.','4..7..9.c.......','e..c..9.c..9..7.','9.b.c.b.7.......'],drum:'surf'},
  waltz:{bpm:168,beats:3,root:60,chords:[[0,'M'],[-3,'m'],[5,'M'],[-5,'M'],[0,'M'],[4,'m'],[5,'M'],[-5,'M'],[-3,'m'],[4,'m'],[5,'M'],[0,'M'],[2,'m'],[-5,'M'],[0,'M'],[0,'M']],
    lead:['7.....4...7.','c.....9.....','e...c...9...','b.....7.....','g.....e...c.','b.....e.....','c...9...c...','b...9...7...','9.....c...e.','g...e...b...','c...9...5...','7.....4.....','5...9...e...','d...b...7...','c...........','....7...9.b.'],drum:'waltz'}
};
const hz=n=>440*2**((n-69)/12),deg=c=>'0123456789abcdefghijk'.indexOf(c);
export function playTune(name,{gain=1}={}){
  audio.wake();if(!ctx)return {stop(){},time:()=>0,bpm:SONGS[name].bpm};
  const S=SONGS[name],six=60/S.bpm/4,per=S.beats*4,g=ctx.createGain();g.gain.value=.55*gain;g.connect(musicG);const t0=ctx.currentTime+.12;let n=0,live=true;
  const kick=t=>{osc('sine',150,t,.17,.62,{to:44,dest:g});},snare=t=>{hiss(t,.12,.24,'highpass',1700,null,.7,g);osc('triangle',220,t,.08,.15,{to:140,dest:g});},hat=(t,v=.07)=>hiss(t,.035,v,'highpass',7500,null,.7,g);
  const pluck=(f,t,d,v,type='triangle',lp=3800)=>osc(type,f,t,d,v,{dest:g,lp});
  function put(i,t){
    const bar=Math.floor(i/per),s=i%per,[r,q]=S.chords[bar%S.chords.length],base=S.root+r,third=q==='m'?3:4,second=Math.floor(bar/S.chords.length)%2;
    if(S.drum==='waltz'){
      if(s===0){pluck(hz(base-24),t,.5,.34,'sine',900);pluck(hz(base-12),t,.3,.1);}if(s===4||s===8)for(const k of [0,third,7])pluck(hz(base+k),t,.2,.055,'sawtooth',1700);if(s%4===0&&second)hat(t,s?.05:.03);
    }else{
      const b=s%8;
      if(S.drum==='polka'?s%8===0:s%4===0)kick(t);if(S.drum==='polka'?s%8===4:s===4||s===12)snare(t);if(s%4===2)hat(t,.09);else if(s%2===0)hat(t,.03);
      if(S.drum==='surf'&&s===14)snare(t);
      if(s%2===0){const oct=(s%4===2)?12:0;pluck(hz(base-24+(b===6&&S.drum==='surf'?7:oct)),t,.13,.26,'square',620);}
      if(s%4===2)for(const k of [0,third,7,12])pluck(hz(base+k),t,.11,.05,'sawtooth',2600);
      if(second&&s%2===1)pluck(hz(base+[12,12+third,19,24][(s>>1)%4]),t,.07,.04,'square',4200);
    }
    const c=S.lead[bar%S.lead.length][s];if(c&&c!=='.'){const f=hz(S.root+12+deg(c));pluck(f,t,S.drum==='waltz'?.42:.17,.15,'square',2900);pluck(f*2,t,S.drum==='waltz'?.5:.2,.07,'sine',9000);}
    if(S.drum!=='waltz'?bar%2===1&&(s===10||s===12||s===14):bar%8===7&&s%4===0)piyo(t,s===14?1.18:1,.06,g);
  }
  const tick=()=>{if(!live)return;while(t0+n*six<ctx.currentTime+.25){if(t0+n*six>ctx.currentTime-.05)put(n,t0+n*six);n++;}};
  const id=setInterval(tick,60);tick();
  return {bpm:S.bpm,beats:S.beats,stop(f=.25){live=false;clearInterval(id);g.gain.setTargetAtTime(0,ctx.currentTime,f/3);setTimeout(()=>g.disconnect(),f*1000+400);},time:()=>ctx.currentTime-t0,start:t0};
}
export async function playFile(url){
  audio.wake();const buf=await fetch(url).then(r=>{if(!r.ok)throw new Error(url);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b));
  return {duration:buf.duration,buffer:buf,play(delay=.1,from=0){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;g.gain.value=.9;s.connect(g);g.connect(musicG);const at=ctx.currentTime+delay,t0=at-from;s.start(at,from); // from=とちゅうから
    return {time:()=>ctx.currentTime-t0,start:t0,stop(f=.3){g.gain.setTargetAtTime(0,ctx.currentTime,f/3);s.stop(ctx.currentTime+f+.2);}};}};
}
