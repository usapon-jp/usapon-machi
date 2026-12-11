/* ===== ChristmasMusic (クリスマスの城下町) — 音声ファイルなしで、その場で鳴らすオリジナル曲と効果音 =====
   ハロウィン村(2026/index.html の AUDIO)と同じく Web Audio のオシレーターとノイズだけで作る。容量は増えない。
   - 町のBGM: ヘ長調・4/4・ご機嫌に跳ねるリズム。オルゴール(チェレスタ)のメロディ、ピチカートのベース、そりの鈴、遠くの教会の鐘。
     32小節(A A B A)を3とおりの編曲(オルゴール → 鈴とフルートでにぎやかに → ピアノでしっとり)でくり返す。メロディはオリジナル。
   - 効果音: talk / letter / seed / sparkle / firework / jump / broom / fanfare
   使い方: const M=ChristmasMusic.create(ctx,dest); M.town(t,bar) で1小節ずつ予約(M.barLen 秒)、M.sfx(kind,t,dest) */
(function(root){
'use strict';
const hz=m=>440*Math.pow(2,(m-69)/12);

/* 1/fゆらぎ(Voss-McCartney): 機械的にそろいすぎないよう、タイミングと強さを少しだけ揺らす */
function pink(rand){const R=new Array(8).fill(0).map(()=>rand()*2-1);let n=0;
  return ()=>{n++;let k=0;while(k<7&&!(n&(1<<k)))k++;R[k]=rand()*2-1;let s=0;for(let i=0;i<8;i++)s+=R[i];return s/4.5}}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- 曲のデータ ---------- */
const BPM=118,E=60/BPM/2,SWING=.6;            // 8分音符。ご機嫌に跳ねる
const CH={F:[65,69,72],Dm:[62,65,69],Gm7:[62,65,67,70],C7:[60,64,67,70],Bb:[62,65,70],Am:[60,64,69],Gm:[62,67,70],D7:[60,62,66,69],Fmaj7:[64,65,69,72]};
const BS={F:41,Dm:38,Gm7:43,C7:36,Bb:46,Am:45,Gm:43,D7:38,Fmaj7:41};
// 1小節=8分音符8つ。"A|B" は小節の後半で和音が変わる
const PA=['F','Dm','Gm7','C7','F','Bb','Gm7|C7','F'];
const PB=['Bb','F','Gm','D7','Gm7','C7','F','C7'];
const P=s=>{const o=[];let t=0;s.split(' ').forEach(x=>{const[m,d]=x.split(':');if(m!=='r')o.push([t,+m,+d]);t+=+d});return o};
const MA=['72:2 69:1 72:1 77:3 76:1','74:2 72:1 69:1 74:4','70:2 74:1 77:1 76:2 74:2','72:3 70:1 67:2 r:2',
          '69:1 72:1 77:2 79:1 77:1 72:2','74:2 77:2 70:2 74:2','67:1 70:1 74:2 72:1 76:1 79:2','77:4 r:4'].map(P);
const MA2=MA.slice(0,7).concat([P('77:2 72:1 69:1 65:4')]); // 2回目のAは下がっておさまる
const MB=['74:3 72:1 70:2 74:2','72:3 69:1 65:2 69:2','70:2 69:1 67:1 70:2 74:2','78:3 74:1 72:2 69:2',
          '79:3 77:1 74:2 70:2','76:2 79:1 82:1 79:2 76:2','77:3 76:1 77:2 81:2','79:4 76:1 74:1 72:2'].map(P);
// グロッケンの合いの手(2周目): 長い音の後ろで、高いところをちらっと
const COUNTER=['r:4 84:1 81:1 77:2','r:4 86:2 81:2','r:4 82:1 79:1 74:2','r:4 79:1 82:1 84:2',
               'r:4 89:1 84:1 81:2','r:4 86:2 82:2','r:6 88:2','r:4 84:1 81:1 77:2'].map(P);
const SECTIONS=[['A',PA,MA],['A',PA,MA2],['B',PB,MB],['A',PA,MA2]];

function create(ctx,dest,opt){
  opt=opt||{};
  const rand=opt.seed!=null?mulberry32(opt.seed):Math.random;
  const pT=pink(rand),pV=pink(rand);
  let lt=-1,lo=0,lv=1;
  const hu=(t,peak)=>{if(t!==lt){lt=t;lo=.009*pT();lv=1+.14*pV()}return[t+lo,peak*lv]};

  /* やわらかい残響(その場で作るインパルス応答) */
  const rev=ctx.createConvolver();
  {const len=Math.floor(ctx.sampleRate*2.6),b=ctx.createBuffer(2,len,ctx.sampleRate);
   for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++){const x=i/len;d[i]=(rand()*2-1)*Math.pow(1-x,2.6)*(i<ctx.sampleRate*.012?i/(ctx.sampleRate*.012):1)}}
   rev.buffer=b}
  const revLP=ctx.createBiquadFilter();revLP.type='lowpass';revLP.frequency.value=4200;
  const revG=ctx.createGain();revG.gain.value=.55;rev.connect(revLP);revLP.connect(revG);revG.connect(dest);

  /* そりの鈴: 小さな金属音をいくつも重ねたサンプルをはじめに一度だけ作る */
  const jingle=(()=>{const sr=ctx.sampleRate,len=Math.floor(sr*.32),b=ctx.createBuffer(1,len,sr),d=b.getChannelData(0);
    for(let k=0;k<7;k++){const st=Math.floor(rand()*sr*.03),f=[4100,5300,6200,7400,8300,5900,6800][k]*(1+(rand()-.5)*.04),
      f2=f*1.47,dec=18+rand()*14,a=.16+rand()*.08;
      for(let i=st;i<len;i++){const tt=(i-st)/sr;d[i]+=a*Math.exp(-tt*dec)*(Math.sin(2*Math.PI*f*tt)+.5*Math.sin(2*Math.PI*f2*tt))}}
    for(let i=0;i<len;i++){const tt=i/sr;d[i]+=(rand()*2-1)*.18*Math.exp(-tt*45)}
    return b})();
  let noiseBuf=null;
  const noiseB=()=>{if(!noiseBuf){const n=Math.floor(ctx.sampleRate*.6);noiseBuf=ctx.createBuffer(1,n,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=rand()*2-1}return noiseBuf};

  function env(g,t,peak,att,dur){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0006,t+dur)}
  function osc(out,ty,f,t,dur,peak,att,send){
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=ty;o.frequency.value=f;env(g,t,peak,att||.004,dur);
    o.connect(g);g.connect(out);if(send){const s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(rev)}
    o.start(t);o.stop(t+dur+.05);return o}
  /* 楽器 */
  const celesta=(out,t,m,dur,peak,send=.45)=>{[t,peak]=hu(t,peak);const f=hz(m);
    osc(out,'sine',f,t,dur,peak,.003,send);osc(out,'sine',f*2,t,dur*.45,peak*.22,.002,send);osc(out,'sine',f*4.02,t,dur*.18,peak*.09,.002,send)};
  const glock=(out,t,m,dur,peak)=>{[t,peak]=hu(t,peak);const f=hz(m);osc(out,'sine',f,t,dur,peak,.002,.6);osc(out,'sine',f*2.76,t,dur*.3,peak*.18,.002,.5);osc(out,'sine',f*5.4,t,dur*.12,peak*.06,.001,.4)};
  const pizz=(out,t,m,peak)=>{[t,peak]=hu(t,peak);const o=osc(out,'triangle',hz(m),t,.42,peak,.006,.12);o.frequency.setValueAtTime(hz(m)*1.004,t);o.frequency.exponentialRampToValueAtTime(hz(m),t+.06)};
  const piano=(out,t,m,dur,peak,send=.3)=>{[t,peak]=hu(t,peak);const f=hz(m),g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(5000,f*6);
    [['triangle',1,1],['sine',2,.36],['sine',3,.12],['sine',4,.05]].forEach(([ty,k,a])=>{const o=ctx.createOscillator(),og=ctx.createGain();o.type=ty;o.frequency.value=f*k;og.gain.value=a;o.connect(og);og.connect(g);o.start(t);o.stop(t+dur+.1)});
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.005);g.gain.exponentialRampToValueAtTime(peak*.35,t+.25);g.gain.exponentialRampToValueAtTime(.0006,t+dur);
    g.connect(lp);lp.connect(out);if(send){const s=ctx.createGain();s.gain.value=send;lp.connect(s);s.connect(rev)}};
  const flute=(out,t,m,dur,peak)=>{[t,peak]=hu(t,peak);const f=hz(m),o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),g2=ctx.createGain(),lf=ctx.createOscillator(),lg=ctx.createGain();
    o.type='sine';o.frequency.value=f;o2.type='sine';o2.frequency.value=f*2;g2.gain.value=.1;lf.frequency.value=5;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.006,t+Math.min(.4,dur*.7));
    lf.connect(lg);lg.connect(o.frequency);o2.connect(g2);g2.connect(g);o.connect(g);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.06);g.gain.setValueAtTime(peak*.85,t+Math.max(.07,dur-.1));g.gain.linearRampToValueAtTime(0,t+dur);
    g.connect(out);const s=ctx.createGain();s.gain.value=.45;g.connect(s);s.connect(rev);[o,o2,lf].forEach(x=>{x.start(t);x.stop(t+dur+.05)})};
  const pad=(out,t,notes,dur,peak)=>{notes.forEach((m,i)=>{[-4,4].forEach(dt=>{const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
    o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=dt;lp.type='lowpass';lp.frequency.value=900;lp.Q.value=.3;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+dur*.35);g.gain.setValueAtTime(peak,t+dur*.7);g.gain.linearRampToValueAtTime(0,t+dur);
    o.connect(lp);lp.connect(g);g.connect(out);const s=ctx.createGain();s.gain.value=.5;g.connect(s);s.connect(rev);o.start(t);o.stop(t+dur+.05)})})};
  const sleigh=(out,t,peak,rate=1)=>{[t,peak]=hu(t,peak);const s=ctx.createBufferSource(),g=ctx.createGain(),hp=ctx.createBiquadFilter();s.buffer=jingle;s.playbackRate.value=rate;
    hp.type='highpass';hp.frequency.value=2500;g.gain.value=peak*1.6;s.connect(hp);hp.connect(g);g.connect(out);const sn=ctx.createGain();sn.gain.value=.15;g.connect(sn);sn.connect(rev);s.start(t);s.stop(t+.4)};
  const churchBell=(out,t,m,peak)=>{const f=hz(m);[[.5,1,6],[1,.8,4.5],[1.19,.45,3],[1.5,.3,2.4],[2,.25,2],[2.52,.12,1.4],[3,.08,1]].forEach(([k,a,d])=>osc(out,'sine',f*k,t,d,peak*a,.004,.7))};
  const tick=(out,t,peak,freq)=>{const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseB();f.type='bandpass';f.frequency.value=freq;f.Q.value=1.4;env(g,t,peak,.003,.05);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+.08)};

  const at=(t,e)=>t+Math.floor(e/2)*E*2+(e%2?E*2*SWING:0); // 跳ねる8分音符の位置

  /* 町のBGM: 1小節ずつ予約する。B は通し番号(0〜) */
  function town(t,B,out){
    out=out||dest;
    const pass=Math.floor(B/32)%3,i=B%32,sec=SECTIONS[Math.floor(i/8)],b=i%8,prog=sec[1][b].split('|'),mel=sec[2][b];
    const chordAt=e=>CH[prog[e<4||prog.length<2?0:1]],bassAt=e=>BS[prog[e<4||prog.length<2?0:1]];
    const first=i===0,lastBar=b===7;
    // 曲の頭: 遠くの教会の鐘
    if(first)churchBell(out,t,pass===1?53:41,pass===1?.07:.09);
    // ベース(ピチカート): 1拍目に根音、3拍目に5度
    if(pass===2&&Math.floor(i/8)===0&&b<4){/* しっとり編の頭はベースなし */}
    else{pizz(out,t,bassAt(0),.34);pizz(out,at(t,4),bassAt(4)+(prog.length>1?0:7),.24);if(pass===1&&!lastBar)pizz(out,at(t,6),bassAt(4)+12,.12)}
    // 伴奏
    if(pass===0){ // オルゴール: 2拍目・4拍目に和音
      [2,6].forEach(e=>chordAt(e).forEach((m,k)=>celesta(out,at(t,e)+k*.012,m,.7,.045,.35)));
    }else if(pass===1){ // あたたかいパッド + 裏拍のピアノ
      if(b%2===0)pad(out,t,CH[prog[0]].slice(0,3).map(m=>m-12),E*16,.012);
      [2,6].forEach(e=>chordAt(e).forEach((m,k)=>piano(out,at(t,e)+k*.01,m,E*2.2,.05,.2)));
    }else{ // しっとり: ゆっくりの分散和音
      const c=chordAt(0),c2=chordAt(4);[0,1,2,3,4,5,6,7].forEach(e=>{const cc=e<4?c:c2;piano(out,at(t,e),cc[[0,1,2,1][e%4]]-12+(e%4===2?12:0),E*3,.05,.35)});
    }
    // メロディ
    mel.forEach(([e,m,d])=>{const tt=at(t,e),len=Math.max(E*d*1.15,E*1.6);
      if(pass===0)celesta(out,tt,m+12,len+.5,.13);
      else if(pass===1){flute(out,tt,m,Math.max(E*d*.95,.18),.12);if(d>=2)glock(out,tt,m+12,1,.035)}
      else piano(out,tt,m,len+.6,.16,.4)});
    if(pass===1)COUNTER[b].forEach(([e,m,d])=>glock(out,at(t,e),m,.8,.05));
    // そりの鈴
    if(pass===0){[0,2,4,6].forEach(e=>sleigh(out,at(t,e),e%4?.05:.035));if(Math.floor(i/8)>=1)[1,5].forEach(e=>sleigh(out,at(t,e),.025,1.06))}
    else if(pass===1){for(let e=0;e<8;e++)if(!(lastBar&&e>4))sleigh(out,at(t,e),e%2?.035:.07,e%4===0?1:1.06);tick(out,at(t,2),.03,1800);tick(out,at(t,6),.03,1800)}
    // フレーズの終わりの、きらきら
    if(lastBar){const top=chordAt(4);[0,1,2,3].forEach(k=>glock(out,at(t,4)+k*E*.5,top[k%top.length]+24,1.1,.03))}
  }

  /* 効果音(t=鳴らす時刻) */
  function sfx(kind,t,out){
    out=out||dest;
    if(kind==='talk'){ // サンタに話しかける: ぽろん
      [79,84,88].forEach((m,k)=>celesta(out,t+k*.06,m,.6,.16,.3));sleigh(out,t,.05,1.1)}
    else if(kind==='letter'){ // お手紙をあずかった/届けた: そりの鈴 + 上がっていく和音 + 鐘
      sleigh(out,t,.14);sleigh(out,t+.18,.1,1.06);
      [72,76,79,84,88].forEach((m,k)=>celesta(out,t+.05+k*.085,m,.9,.17,.4));
      [77,81,84,89].forEach(m=>glock(out,t+.55,m+12,1.6,.06));churchBell(out,t+.55,65,.06)}
    else if(kind==='seed'){ // ひかりのたねで光らせる: ふわっと上がるきらめき
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseB();f.type='bandpass';f.Q.value=3;
      f.frequency.setValueAtTime(1200,t);f.frequency.exponentialRampToValueAtTime(7000,t+.5);env(g,t,.05,.25,.6);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+.62);
      [77,81,84,88,93,96].forEach((m,k)=>glock(out,t+.08+k*.055,m,.9,.08-k*.006));celesta(out,t+.45,101,1.4,.08,.6)}
    else if(kind==='sparkle'){ // スティックのキラキラ: 上から下へ、ちらちら
      [100,96,93,91,88,84].forEach((m,k)=>glock(out,t+k*.05,m,.6,.07));sleigh(out,t+.02,.05,1.2)}
    else if(kind==='firework'){ // 花火: ひゅ〜 → ぽん → ぱちぱち
      const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(700,t);o.frequency.exponentialRampToValueAtTime(1900,t+.55);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.1);g.gain.linearRampToValueAtTime(0,t+.58);o.connect(g);g.connect(out);o.start(t);o.stop(t+.6);
      const bt=t+.6,s=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),g2=ctx.createGain();s.buffer=noiseB();lp.type='lowpass';lp.frequency.setValueAtTime(900,bt);lp.frequency.exponentialRampToValueAtTime(160,bt+.5);
      env(g2,bt,.35,.004,.55);s.connect(lp);lp.connect(g2);g2.connect(out);const sn=ctx.createGain();sn.gain.value=.4;g2.connect(sn);sn.connect(rev);s.start(bt);s.stop(bt+.6);
      const th=ctx.createOscillator(),tg=ctx.createGain();th.type='sine';th.frequency.setValueAtTime(110,bt);th.frequency.exponentialRampToValueAtTime(45,bt+.3);env(tg,bt,.22,.003,.35);th.connect(tg);tg.connect(out);th.start(bt);th.stop(bt+.4);
      for(let k=0;k<14;k++)tick(out,bt+.12+rand()*.7,.05+rand()*.04,3000+rand()*4000);
      [84,88,91,96].forEach((m,k)=>glock(out,bt+.05+k*.04,m,1.2,.04))}
    else if(/^ping\d+$/.test(kind)){ // 絵本: 街灯がポッと灯るたび、ペンタトニックでひとつずつ上がっていく
      const n=+kind.slice(4),sc=[77,79,81,84,86,88,91],m=sc[n%7]+12*Math.floor(n/7%2);
      glock(out,t,m,.9,.085);if(n%3===2)celesta(out,t+.03,m+12,.7,.05,.5)}
    else if(kind==='jump'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(820,t+.09);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09,t+.01);g.gain.exponentialRampToValueAtTime(.0008,t+.14);o.connect(g);g.connect(out);o.start(t);o.stop(t+.16)}
    else if(kind==='broom'){[65,69,72,77,81].forEach((m,k)=>glock(out,t+k*.05,m+12,.5,.1));sleigh(out,t,.1)}
    else if(kind==='fanfare'){[72,76,79,84,79,84,88,91,96].forEach((m,k)=>celesta(out,t+k*.11,m,.8,.2,.4));[0,.33,.66].forEach(d=>sleigh(out,t+d,.08));churchBell(out,t+1,53,.06)}
  }
  return {town,sfx,barLen:E*8};
}
root.ChristmasMusic={create,BPM};
})(typeof window!=='undefined'?window:globalThis);
