/* バレンタインの村の切りかえ。<html data-season="valentine"> のときだけ はたらく。
   お正月（shogatsu/mode.js）と同じく、クリスマスの物語は「おわった」と見せるだけで、本当の記録は書きかえない。
   VillageNewYear は「クリスマスのあとの村」の共通のしるしで、season で どちらかを見分ける。 */
(()=>{
  if(document.documentElement.dataset.season!=='valentine')return;
  const real=window.VillageSeasons;
  const STORY=new Set(['started-christmas','letter-found','lantern-lit','winter-wand','stick-lesson','seed-told','magic-told','coins-told','coin-gift','flight-told','ending-seen']);
  const told=key=>STORY.has(key)||key.startsWith('santa-letter-');
  window.VillageSeasons={...real,owns:key=>key==='tree-grown'?false:told(key)||real.owns(key),grant:key=>told(key)||key==='tree-grown'||real.grant(key),inventory:()=>({...real.inventory(),winterWand:true})};
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('usapon-valentine-village-'+key))??fallback;}catch{return fallback;}};
  const write=(key,value)=>{try{localStorage.setItem('usapon-valentine-village-'+key,JSON.stringify(value));return true;}catch{return false;}};
  window.VillageNewYear={season:'valentine',real,read,write,test:!!window.USAPON_TEST_AREA||new URLSearchParams(location.search).has('inspect')};
  document.title='うさぽん村のバレンタイン';
  const text=(q,v)=>{const e=document.querySelector(q);if(e)e.textContent=v;};text('header h1 span','バレンタイン');text('#mMenu .menu-sec h3','あつめた チョコ');
  const reset=document.querySelector('#btnWinterReset');if(reset)reset.hidden=true;
  const theme=document.querySelector('meta[name=theme-color]');if(theme)theme.content='#5a2438';
  // 村の曲: 「チョコ・チョコ・しょうたいじょう」の フシを、オルゴールと ピチカートで ゆっくり
  const base=window.ChristmasMusic;if(!base)return;
  const E=60/104/2,hz=m=>440*2**((m-69)/12),R=[52,49,57,59,52,56,57,59],THIRD=[4,3,4,4,4,3,4,4],L=['7777974.','444.b9..','7777974.','0242....','7777974.','444.b.c.','cb979742','4202....'],deg=c=>'0123456789abcdefg'.indexOf(c);
  window.ChristmasMusic={...base,create(ctx,dest,opt){const old=base.create(ctx,dest,opt);
    const n=(out,f,t,d,v,type='sine')=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05);return o;};
    const town=(t,bar,out=dest)=>{const b=bar%8,k=Math.floor(bar/8)%3;n(out,hz(R[b]),t,.9,.13,'triangle');n(out,hz(R[b]+7),t+E*4,.7,.08,'triangle');for(const q of [2,6])for(const c of [12,12+THIRD[b],19])n(out,hz(R[b]+c),t+E*q,.28,.035,'triangle');
      if(k!==1)[...L[b]].forEach((c,i)=>{if(c==='.')return;const f=hz(76+deg(c));n(out,f,t+E*i,1.1,.075);n(out,f*3,t+E*i,.35,.014);});else for(let i=0;i<8;i++)n(out,hz(R[b]+24+[0,THIRD[b],7,12][i%4]),t+E*i,.7,.035);
      if(k&&b%4===3)for(const q of [5,6,7]){const o=n(out,1900,t+E*q,.12,.03);o.frequency.setValueAtTime(1900,t+E*q);o.frequency.exponentialRampToValueAtTime(2700,t+E*q+.05);o.frequency.exponentialRampToValueAtTime(1600,t+E*q+.12);}};
    return {...old,town,barLen:E*8};}};
})();
