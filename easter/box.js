// オルゴール版の 春の曲（オリジナル。音声ファイルなし、その場で 合成）。
// やくそく: 主役は やわらかい鈴 1つ、うたと 同じ場面で 使える明るさ、音の数は ゆっくり 波のように ふえたり へったり。
// lead・ch は 1小節ずつ。lead は 1文字=16分音符、数字と英字は 根音からの 半音（0=ド c=1オクターブ上）
const M=(...a)=>a.map(x=>typeof x==='number'?[x,4]:[parseInt(x),3]);
const TUNES={
  village:{bpm:100,root:60,ch:M(0,5,7,0,'9m',5,7,0,5,7,'4m','9m',5,7,0,0),
    lead:['4...4.7.....c.9.','9...7.5.4.......','7...7.9.....b.e.','c...9.7.........','9...9.b.....9.7.','4...5.4.....7.9.','b...9.7.....5.7.','c...............','9...c...g...c...','b...e...b.......','b...7...g...e...','c.......9.......','9...c...e...c...','b...9...7...b...','c...7...4...7...','c...............']},
  paint:{bpm:116,root:65,ch:M(0,'-3m',5,-5,0,'-3m','2m',-5,5,'4m','2m',-5,5,'4m','2m',-5),
    lead:['4..5..7...9.7...','4..5..7...c.....','9..b..c...9.7...','b..9..7.........','4..5..7...9.7...','4..7..c...e.....','e..c..9..c..9.7.','5..4..2.........','c...9.c.e...c...','b...7.b.e.......','9...5.9.c...b.9.','b..9..7.........','c...9.c.g...e...','e...b.e.c...b...','9..5..9..c..e..c.','b...d...c.......']},
  deco:{bpm:92,root:67,ch:M(0,'4m','-3m',5,'2m',-5,0,-5),
    lead:['7...4...7...9...','b.......7.......','9...7...4...0...','5.......4.......','5...4...5...9...','b...9...7...2...','4.......7.......','2...............']},
  run:{bpm:126,root:62,ch:M(0,-5,'-3m',5,0,-5,'2m',-5),
    lead:['7...4.7...9.b...','b...9.7...2.....','4...7.9...7.4...','5...9.c...9.....','7...4.7...c.e...','e...d.b...7.....','9...5.9...c.b.9.','b.......7.......']},
  sky:{bpm:84,root:62,ch:M(5,-5,'4m','-3m',5,-5,0,0),
    lead:['9.......c.......','b.......7.......','b.......e.......','c...............','9.......c...e...','g.......e...d...','c...............','................']}
};
const SAME={shelf:'village',wear:'village',carry:'paint',palace:'deco',slide:'run',tea:'village'},hz=m=>440*2**((m-69)/12),hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x);};
export function boxTune(name,c,dest,gain=1){
  const S=TUNES[SAME[name]??name],six=60/S.bpm/4,g=c.createGain(),soft=c.createBiquadFilter(),room=c.createDelay(1),back=c.createGain(),wet=c.createGain();
  g.gain.value=gain;soft.type='lowpass';soft.frequency.value=5200;room.delayTime.value=.19;back.gain.value=.3;wet.gain.value=.15;soft.connect(g);soft.connect(room);room.connect(back);back.connect(room);room.connect(wet);wet.connect(g);g.connect(dest);
  const sine=(f,t,d,v,a)=>{const o=c.createOscillator(),e=c.createGain();o.frequency.value=f;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(e);e.connect(soft);o.start(t);o.stop(t+d+.03);},
    bell=(m,t,d,v)=>{const f=hz(m);sine(f,t,d,v,.009);sine(f*2,t,d*.45,v*.24,.007);sine(f*4.02,t,d*.14,v*.07,.005);};
  const t0=c.currentTime+.12;let n=0,live=true;
  function put(i,t){const bar=Math.floor(i/16),s=i%16,k=bar%S.lead.length,[r,th]=S.ch[k%S.ch.length],b=S.root+r,full=.5-.5*Math.cos(bar/40*Math.PI*2),h=hash(i%4096);t+=(h-.5)*.003;const v=.97+h*.06,x=S.lead[k][s];
    if(s===0)bell(b-12,t,1.5,.15*v);if(s===8)bell(b-5,t,1.1,.075*v);
    if(s%4===2)bell(b+[0,th,7,th][s>>2],t,.8,(.03+.022*full)*v);else if(s%4===0&&s&&full>.45)bell(b+[0,7,12,7][s>>2],t,.7,.026*full*v);
    if(x&&x!=='.'){const m=S.root+12+parseInt(x,36);bell(m,t,1.5,.13*v);if(full>.7&&s%8===0)bell(m-(th===3?3:4),t+.012,1,.028*v);}
    if(s===12&&k%8===7)for(const [j,q] of [12,12+th,19,24].entries())bell(b+q+12,t+j*six*.8,1,.022*v);}
  const tick=()=>{while(live&&t0+n*six<c.currentTime+.4){if(t0+n*six>c.currentTime-.05)put(n,t0+n*six);n++;}},id=setInterval(tick,80);tick();
  return {stop(f=.4){if(!live)return;live=false;clearInterval(id);g.gain.cancelScheduledValues(c.currentTime);g.gain.setTargetAtTime(0,c.currentTime,f/3);setTimeout(()=>g.disconnect(),f*1000+900);}};
}
