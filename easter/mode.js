/* イースターの村の切りかえ。<html data-season="easter"> のときだけ はたらく。
   お正月・バレンタインと同じく、クリスマスの物語は「おわった」と見せるだけで、本当の記録は書きかえない。
   VillageNewYear は「クリスマスのあとの村」の共通のしるしで、season で どの村かを見分ける。 */
(()=>{
  if(document.documentElement.dataset.season!=='easter')return;
  const real=window.VillageSeasons;
  const STORY=new Set(['started-christmas','letter-found','lantern-lit','winter-wand','stick-lesson','seed-told','magic-told','coins-told','coin-gift','flight-told','ending-seen']);
  const told=key=>STORY.has(key)||key.startsWith('santa-letter-');
  window.VillageSeasons={...real,owns:key=>key==='tree-grown'?false:told(key)||real.owns(key),grant:key=>told(key)||key==='tree-grown'||real.grant(key),inventory:()=>({...real.inventory(),winterWand:true})};
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('usapon-easter-village-'+key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem('usapon-easter-village-'+key,JSON.stringify(value));return true;}catch{return false;}};
  window.VillageNewYear={season:'easter',real,read,write,test:!!window.USAPON_TEST_AREA||new URLSearchParams(location.search).has('inspect')};
  document.title='うさぽん村のイースター';
  const text=(q,v)=>{const e=document.querySelector(q);if(e)e.textContent=v;};text('header h1 span','イースター');text('#mMenu .menu-sec h3','みつけた たまご');
  const reset=document.querySelector('#btnWinterReset');if(reset)reset.hidden=true;
  const theme=document.querySelector('meta[name=theme-color]');if(theme)theme.content='#8ecdec';
  // 村の曲: 「ふわもこうさぎとひよこのイースター」。読みこめない時だけ、下の 仮の曲（オルゴールと ピチカート）
  const player=import(new URL('songs.js',document.currentScript.src).href);player.then(m=>m.preload('village')).catch(()=>{});
  const base=window.ChristmasMusic;if(!base)return;
  const E=60/112/2,hz=m=>440*2**((m-69)/12),R=[48,53,55,48,57,53,55,48],THIRD=[4,4,4,4,3,4,4,4],deg=c=>'0123456789abcdefg'.indexOf(c),SC=[0,2,4,5,7,9,11,12,14,16,17,19,21,23,24,26,28],MEL=['2.24 7.5','5.4342..','4.45 6.8','7.5 4...','5.56 5.4','3.23 45.','6.54 3.4','7.......'];
  window.ChristmasMusic={...base,create(ctx,dest,opt){const old=base.create(ctx,dest,opt);
    const n=(out,f,t,d,v,type='sine')=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05);return o;};
    const town=(t,bar,out=dest)=>{const b=bar%8,k=Math.floor(bar/8)%3;n(out,hz(R[b]),t,.8,.12,'triangle');n(out,hz(R[b]+7),t+E*4,.6,.075,'triangle');for(const q of [2,6])for(const c of [12,12+THIRD[b],19])n(out,hz(R[b]+c),t+E*q,.24,.034,'triangle');
      if(k!==1)[...MEL[b]].forEach((c,i)=>{const d=deg(c);if(d<0)return;const f=hz(72+SC[d]);n(out,f,t+E*i,1,.072);n(out,f*4,t+E*i,.22,.01);});else for(let i=0;i<8;i++)n(out,hz(R[b]+24+[0,7,THIRD[b],12][i%4]),t+E*i,.6,.034);
      if(k&&b%4===3)for(const q of [5,6,7]){const o=n(out,2100,t+E*q,.11,.026);o.frequency.setValueAtTime(2100,t+E*q);o.frequency.exponentialRampToValueAtTime(3000,t+E*q+.05);o.frequency.exponentialRampToValueAtTime(1800,t+E*q+.11);}};
    let spare=false;player.then(m=>m.playSong('village',ctx,dest,{gain:.85,fail:()=>{spare=true;}})).catch(()=>{spare=true;});
    return {...old,town:(t,bar,out)=>{if(spare||out)town(t,bar,out);},barLen:E*8};}};
})();
