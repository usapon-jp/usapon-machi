import {boxTune} from './box.js';
// フミオさんが 前に つくった イースターの曲を鳴らす係。<audio> 1つを 使いまわす（スマホの メモリを ふやさない・さわった時に 音の許可をもらう）。
export const SONGS=[['fuwamoko','ふわもこイースター'],['party','イースターパーティー'],['happy','Happyイースター']];
// first: その場面で さいしょに かける曲（来るたびに 1曲ずつ ずれる）。at: 曲の はじまり（秒）。cue: その曲が 鳴っていたら そこへ とぶ（空の場面の もりあがり）
const SCENES={village:{first:0},shelf:{first:0},wear:{first:0},deco:{first:1},paint:{first:1},carry:{first:1,at:{party:70}},run:{first:2,at:{happy:0}},sky:{first:2,cue:{happy:118}},palace:{first:0},slide:{first:1,at:{party:70}},tea:{first:0}};
const IDS=SONGS.map(s=>s[0]),OFF='usapon-easter-songs-off',VISIT='usapon-easter-songs-visit',load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
let off=load(OFF,[]).filter(x=>IDS.includes(x));if(off.length>=IDS.length)off=[];
const visits=load(VISIT,{});
export const songOn=id=>!off.includes(id);
// つぎに かける曲。from から 順に、オンの曲を さがす
const nextOn=from=>{for(let i=0;i<IDS.length;i++){const id=IDS[(from+i)%IDS.length];if(songOn(id))return id;}};
const opening=name=>{const list=IDS.map((_,i)=>IDS[(SCENES[name].first+i)%IDS.length]).filter(songOn);return list[(visits[name]??0)%list.length];};
const blobs={};
const get=f=>blobs[f]??=fetch(new URL(`./songs/${f}.mp3`,import.meta.url)).then(r=>{if(!r.ok)throw new Error('song '+r.status);return r.blob();}).then(b=>URL.createObjectURL(b));
export const preload=n=>{if(SCENES[n]&&mode==='song')get(opening(n)).catch(()=>{});};
let el=null,node=null,gain=null,home=null,now=null,want=false,turn=0;
const SILENT=(()=>{const n=800,b=new Uint8Array(44+n),v=new DataView(b.buffer),s=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt());s(0,'RIFF');v.setUint32(4,36+n,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);s(36,'data');v.setUint32(40,n,true);b.fill(128,44);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));})();
const element=()=>{if(!el){el=new Audio();el.src=SILENT;el.addEventListener('ended',()=>{if(want&&now)advance();});}return el;};
const go=()=>{if(el&&want&&!document.hidden&&el.paused)el.play().catch(()=>{});};
// さわった時に、音の許可をもらう（iPhone）。止まっていたら もう一度 鳴らす
let unlocked=false;const touch=()=>{element();if(want)go();else if(!unlocked)el.play().then(()=>{unlocked=true;if(!want)el.pause();}).catch(()=>{});};
for(const e of ['pointerup','touchend','keydown','click'])addEventListener(e,touch,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)el?.pause();else go();});
let put=()=>{},warm=0;
const advance=()=>put(nextOn(IDS.indexOf(now)+1),0);
function playFile(name,ctx,dest,{gain:G=1,fail=()=>{}}={}){
  const id=++turn,S=SCENES[name];element();
  if(!node){node=ctx.createMediaElementSource(el);gain=ctx.createGain();gain.gain.value=0;node.connect(gain);}if(home!==dest){if(home)gain.disconnect();gain.connect(dest);home=dest;}
  const up=(s=.25)=>{gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(G,ctx.currentTime,s);};
  // file の at 秒から。1曲だけの時は 同じ曲を はじめから
  put=(file,at)=>get(file).then(url=>{if(id!==turn||mode!=='song')return;if(now!==file){el.src=url;now=file;}want=true;
      const seek=()=>{if(id===turn&&now===file)try{el.currentTime=at;}catch{}};if(el.readyState>0&&el.src===url)seek();else el.addEventListener('loadedmetadata',seek,{once:true});go();up(at?.35:.06);changed();
      clearTimeout(warm);warm=setTimeout(()=>{if(id===turn&&want)get(nextOn(IDS.indexOf(file)+1)).catch(()=>{});},20000);}).catch(e=>{console.warn(e);if(id===turn)fail();});
  const cue=S.cue?.[now];
  if(now&&songOn(now)&&!el.error&&(S.cue||name==='deco')){if(cue===undefined){want=true;go();up();}else put(now,cue);} // 場面が つづいている時は、いまの曲の まま
  else{const f=opening(name);visits[name]=(visits[name]??0)+1;store(VISIT,visits);put(f,S.at?.[f]??0);}
  return {stop(s=.4){if(id!==turn)return;const mine=++turn;clearTimeout(warm);gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,s/3);want=false;setTimeout(()=>{if(turn===mine)el.pause();},s*1000+300);}};
}
let listener=null;const changed=()=>listener?.();export const onSong=f=>{listener=f;};export const nowSong=()=>want&&mode==='song'?now:null;
// 曲の オン・オフ。さいごの 1曲は けせない（ぜんぶ けしたい時は「けす」）。鳴っている曲を オフにしたら つぎの曲へ
export function toggleSong(id){if(songOn(id)){if(off.length>=IDS.length-1)return false;off.push(id);}else off=off.filter(x=>x!==id);store(OFF,off);if(want&&now===id&&!songOn(id))advance();return true;}
export const songState=()=>({mode,now,want,paused:el?.paused,time:el?.currentTime,gain:gain?.gain.value});

/* ---------- 「うた」と「オルゴール」。どちらか 1つだけが 鳴る。えらんだ方は 村でも ゲームでも おぼえておく ---------- */
const KEY='usapon-easter-music';let mode='song',playing=null;try{if(localStorage.getItem(KEY)==='box')mode='box';}catch{}
export const musicMode=()=>mode;
export function setMusicMode(m){if(m===mode)return;mode=m;try{localStorage.setItem(KEY,m);}catch{}playing?.swap();}
export function playSong(name,ctx,dest,{gain=1,box=gain}={}){
  playing?.stop(.3);let h=null,live=true;
  const start=()=>{const m=mode;h=m==='box'?boxTune(name,ctx,dest,box):playFile(name,ctx,dest,{gain,fail:()=>{if(live&&mode===m)h=boxTune(name,ctx,dest,box);}});};
  const me={swap(){h.stop(.25);start();},stop(s){if(!live)return;live=false;h.stop(s);if(playing===me)playing=null;}};start();return playing=me;}
