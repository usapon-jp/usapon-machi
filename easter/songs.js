import {boxTune} from './box.js';
// フミオさんが 前に つくった イースターの曲を鳴らす係。<audio> 1つを 使いまわす（スマホの メモリを ふやさない・さわった時に 音の許可をもらう）。
const FILES={village:'fuwamoko',paint:'party',deco:'party',shelf:'fuwamoko',wear:'fuwamoko',carry:'party',run:'happy',sky:'happy'};
// at: その場面の はじまり（秒）。なければ、同じ曲が 鳴っている間は つづきから。sky は しずかになって ぐんと もりあがる所
export const SONGS={village:{},paint:{},deco:{},shelf:{},wear:{},carry:{at:70},run:{at:0},sky:{at:118}};
const blobs={};
const get=f=>blobs[f]??=fetch(new URL(`./songs/${f}.mp3`,import.meta.url)).then(r=>{if(!r.ok)throw new Error('song '+r.status);return r.blob();}).then(b=>URL.createObjectURL(b));
export const preload=n=>{if(FILES[n]&&mode==='song')get(FILES[n]).catch(()=>{});};
let el=null,node=null,gain=null,home=null,now=null,want=false,turn=0;
const SILENT=(()=>{const n=800,b=new Uint8Array(44+n),v=new DataView(b.buffer),s=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt());s(0,'RIFF');v.setUint32(4,36+n,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);s(36,'data');v.setUint32(40,n,true);b.fill(128,44);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));})();
const element=()=>{if(!el){el=new Audio();el.loop=true;el.src=SILENT;}return el;};
const go=()=>{if(el&&want&&!document.hidden&&el.paused)el.play().catch(()=>{});};
// さわった時に、音の許可をもらう（iPhone）。止まっていたら もう一度 鳴らす
let unlocked=false;const touch=()=>{element();if(want)go();else if(!unlocked)el.play().then(()=>{unlocked=true;if(!want)el.pause();}).catch(()=>{});};
for(const e of ['pointerup','touchend','keydown','click'])addEventListener(e,touch,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)el?.pause();else go();});
function playFile(name,ctx,dest,{gain:G=1,fail=()=>{}}={}){
  const id=++turn,f=FILES[name],{at}=SONGS[name];element();
  if(!node){node=ctx.createMediaElementSource(el);gain=ctx.createGain();gain.gain.value=0;node.connect(gain);}if(home!==dest){if(home)gain.disconnect();gain.connect(dest);home=dest;}
  const up=(s=.25)=>{gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(G,ctx.currentTime,s);};
  if(now===f&&at===undefined&&!el.error){want=true;go();up();}
  else get(f).then(url=>{if(id!==turn)return;if(now!==f){el.src=url;now=f;}want=true;const seek=()=>{if(id===turn&&at!==undefined)try{el.currentTime=at;}catch{}};if(el.readyState>0)seek();else el.addEventListener('loadedmetadata',seek,{once:true});go();up(at?.35:.06);}).catch(e=>{console.warn(e);if(id===turn)fail();});
  return {stop(s=.4){if(id!==turn)return;const mine=++turn;gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,s/3);want=false;setTimeout(()=>{if(turn===mine)el.pause();},s*1000+300);}};
}
export const songState=()=>({mode,now,want,paused:el?.paused,time:el?.currentTime,gain:gain?.gain.value});

/* ---------- 「うた」と「オルゴール」。どちらか 1つだけが 鳴る。えらんだ方は 村でも ゲームでも おぼえておく ---------- */
const KEY='usapon-easter-music';let mode='song',playing=null;try{if(localStorage.getItem(KEY)==='box')mode='box';}catch{}
export const musicMode=()=>mode;
export function setMusicMode(m){if(m===mode)return;mode=m;try{localStorage.setItem(KEY,m);}catch{}playing?.swap();}
export function playSong(name,ctx,dest,{gain=1,box=gain}={}){
  playing?.stop(.3);let h=null,live=true;
  const start=()=>{const m=mode;h=m==='box'?boxTune(name,ctx,dest,box):playFile(name,ctx,dest,{gain,fail:()=>{if(live&&mode===m)h=boxTune(name,ctx,dest,box);}});};
  const me={swap(){h.stop(.25);start();},stop(s){if(!live)return;live=false;h.stop(s);if(playing===me)playing=null;}};start();return playing=me;}
