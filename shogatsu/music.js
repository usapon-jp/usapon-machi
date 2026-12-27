/* お正月の村の曲（音声ファイルなし。ChristmasMusic と同じ形で、効果音は もとのものを そのまま使う）。
   ニ調の民謡音階（D E G A B）・4/4・ゆったり。琴ふうの はじく音、笛、小さな鈴、遠くの太鼓。メロディはオリジナル。 */
(()=>{
  if(!window.VillageNewYear)return;
  const base=window.ChristmasMusic,BPM=92,E=60/BPM/2;
  const hz=m=>440*Math.pow(2,(m-69)/12);
  // 1小節 = 8分音符8つ。"音:長さ"
  const line=s=>{let t=0;return s.split(' ').flatMap(x=>{const [m,d]=x.split(':'),at=t;t+=+d;return m==='r'?[]:[[at,+m,+d]];});};
  const A=['74:2 76:1 79:1 81:4','83:2 81:1 79:1 76:4','79:1 81:1 83:2 86:2 83:2','81:6 r:2',
    '86:2 83:1 81:1 79:4','81:2 79:1 76:1 74:4','76:1 79:1 81:2 79:2 76:2','74:6 r:2'].map(line);
  const B=['71:2 74:2 76:4','79:2 76:2 74:2 71:2','74:1 76:1 79:2 81:2 83:2','81:6 r:2',
    '83:1 86:1 88:2 86:2 83:2','81:2 83:2 79:4','76:2 79:1 76:1 74:2 71:2','74:6 r:2'].map(line);
  const ROOT=[[50,57],[52,59],[55,62],[57,64],[55,62],[52,59],[52,57],[50,57]];
  const ORDER=[A,B,A];
  function create(ctx,dest,opt){
    const old=base.create(ctx,dest,opt);
    const room=ctx.createDelay(1),back=ctx.createGain(),wet=ctx.createGain();
    room.delayTime.value=.27;back.gain.value=.34;wet.gain.value=.22;
    room.connect(back);back.connect(room);room.connect(wet);wet.connect(dest);
    const tone=(out,type,f,t,dur,peak,attack,send=0)=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type=type;o.frequency.value=f;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
      o.connect(g);g.connect(out);
      if(send){const s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(room);}
      o.start(t);o.stop(t+dur+.05);return o;
    };
    // 琴: はじいた直後だけ少し高く、倍音は早く消える
    const koto=(out,t,m,peak,dur=1.7)=>{
      const f=hz(m);t+=(Math.random()-.5)*.012;
      for(const [type,k,a,d] of [['triangle',1,1,1],['sine',2,.42,.55],['sine',3.01,.2,.3],['sine',5.02,.07,.12]]){
        const o=tone(out,type,f*k,t,dur*d,peak*a,.003,k===1?.6:0);
        o.frequency.setValueAtTime(f*k*1.012,t);o.frequency.exponentialRampToValueAtTime(f*k,t+.05);
      }
    };
    const flute=(out,t,m,dur,peak)=>{
      const o=tone(out,'sine',hz(m),t,dur+.25,peak,.09,.7),v=ctx.createOscillator(),g=ctx.createGain();
      v.frequency.value=4.6;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(hz(m)*.007,t+.45);
      v.connect(g);g.connect(o.frequency);v.start(t);v.stop(t+dur+.3);
    };
    const drum=(out,t,peak)=>{
      const o=tone(out,'sine',95,t,.7,peak,.004);
      o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(58,t+.16);
    };
    const bell=(out,t,peak)=>[1976,2960,3951].forEach((f,i)=>tone(out,'sine',f,t+i*.004,.9-i*.2,peak/(i+1),.002,.5));
    function town(t,bar,out=dest){
      const turn=Math.floor(bar/24)%2,part=Math.floor(bar/8)%3,b=bar%8,[root,fifth]=ROOT[b];
      if(b===0)drum(out,t,.16);
      if(b===4||turn&&b%2===0)drum(out,t,.08);
      koto(out,t,root,.15,2.2);koto(out,t+E*2,fifth,.07);koto(out,t+E*4,root+12,.07);koto(out,t+E*6,fifth,.055);
      if(turn)koto(out,t+E*3,fifth+12,.035);
      for(const [at,m,d] of ORDER[part][b]){
        if(turn&&part===1)flute(out,t+at*E,m,d*E,.085);
        else{koto(out,t+at*E,m,.15);if(turn&&d>=4)koto(out,t+(at+2)*E,m+12,.03);}
      }
      // 区切りの小節に、下から上へ さらさらと
      if(b===7){[62,64,67,69,71,74,76,79].forEach((m,i)=>koto(out,t+E*(4+i*.34),m,.035+i*.004,1.2));bell(out,t+E*7,.018);}
    }
    // おまいりの音: ny-bell（すずを ならす）、ny-clap（かしわ手）、ny-shake（みくじづつ）、ny-daikichi
    function noise(out,t,dur,peak,f){
      const n=Math.ceil(ctx.sampleRate*dur),buffer=ctx.createBuffer(1,n,ctx.sampleRate),d=buffer.getChannelData(0);
      for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
      const s=ctx.createBufferSource(),p=ctx.createBiquadFilter(),g=ctx.createGain();
      s.buffer=buffer;p.type='bandpass';p.frequency.value=f;p.Q.value=1.1;g.gain.value=peak;
      s.connect(p);p.connect(g);g.connect(out);const e=ctx.createGain();e.gain.value=.5;g.connect(e);e.connect(room);s.start(t);
    }
    function sfx(kind,t,out=dest){
      if(kind==='ny-bell')[0,.16,.31,.5].forEach((d,i)=>{noise(out,t+d,.09,.16,2300);[880,1320,2110].forEach((f,k)=>tone(out,'triangle',f*(1+i*.008),t+d,.5,.05/(k+1),.002,.4));});
      else if(kind==='ny-clap'){noise(out,t,.10,.9,1500);noise(out,t+.012,.06,.5,2600);}
      else if(kind==='ny-shake')noise(out,t,.05,.42,900+Math.random()*700);
      else if(kind==='ny-daikichi'){[62,67,69,74,79,81,86,91].forEach((m,i)=>koto(out,t+i*.07,m,.12));[0,.6,.9].forEach(d=>drum(out,t+d,.22));[.6,.9,1.2].forEach(d=>bell(out,t+d,.05));}
      // お年玉: ぽち袋が 出る「ピコン」と、ひらいた時
      else if(kind==='ny-pikon'){for(const [d,f,l] of [[0,1318.5,.22],[.10,1975.5,.75]]){tone(out,'triangle',f,t+d,l,.15,.003,.5);tone(out,'sine',f*2,t+d,l*.6,.05,.002,.4);}}
      else if(kind==='ny-otoshidama'){[74,79,81,86].forEach((m,i)=>koto(out,t+i*.06,m,.11));drum(out,t,.16);}
      else old.sfx(kind,t,out);
    }
    return {town,sfx,barLen:E*8};
  }
  window.ChristmasMusic={create,BPM};
})();
