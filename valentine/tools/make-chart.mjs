// 曲(mp3)から リズムダンスの譜面を作る: node make-chart.mjs 曲.mp3 出力.json だいたいのBPM 拍子(4か3) "曲名" [むずかしさ0-1] [ここらで おわる秒]
// 音の立ち上がりを調べて拍をたどり、強い音だけを 8分音符の ます目に合わせて おく。人が あとから json を直してもよい。
import {execFileSync} from 'node:child_process';import {writeFileSync} from 'node:fs';
const [,,src,dst,guess='150',meter='4',title='',hard='.5',cut='0']=process.argv,SR=22050,N=1024,HOP=256;
const raw=execFileSync('ffmpeg',['-v','error','-i',src,'-ac','1','-ar',''+SR,'-f','f32le','-'],{maxBuffer:1<<29}),x=new Float32Array(raw.buffer,raw.byteOffset,raw.length>>2),F=Math.floor((x.length-N)/HOP),fps=SR/HOP;
const win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let c=1,s=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,u=re[q]*c-im[q]*s,v=re[q]*s+im[q]*c;re[q]=re[p]-u;im[q]=im[p]-v;re[p]+=u;im[p]+=v;const t=c*wr-s*wi;s=c*wi+s*wr;c=t;}}}}
const low=new Float32Array(F),mid=new Float32Array(F),all=new Float32Array(F),rms=new Float32Array(F),tone=new Float32Array(F);let prev=new Float32Array(N/2);const hz=k=>k*SR/N;
for(let f=0;f<F;f++){const re=new Float32Array(N),im=new Float32Array(N);let e=0;for(let i=0;i<N;i++){const v=x[f*HOP+i];re[i]=v*win[i];e+=v*v;}rms[f]=Math.sqrt(e/N);fft(re,im);const m=new Float32Array(N/2);let num=0,den=0;for(let k=1;k<N/2;k++){m[k]=Math.log1p(40*Math.hypot(re[k],im[k]));const d=Math.max(0,m[k]-prev[k]),h=hz(k);if(h<150)low[f]+=d*2.2;else if(h<4000)mid[f]+=d;all[f]+=d*(h<150?2.2:1);if(h>280&&h<2200){const w=Math.hypot(re[k],im[k])**2;num+=w*Math.log2(h);den+=w;}}tone[f]=den?num/den:9;prev=m;}
const on=new Float32Array(F);for(let f=0;f<F;f++){let a=0,n=0;for(let i=Math.max(0,f-16);i<Math.min(F,f+16);i++){a+=all[i];n++;}on[f]=Math.max(0,all[f]-a/n);}const sd=Math.sqrt(on.reduce((s,v)=>s+v*v,0)/F)||1;for(let f=0;f<F;f++)on[f]/=sd;
// 速さ: 目安の±13%で いちばん合うもの
const corr=lag=>{let s=0;for(const k of [1,2,4,8])for(let f=0;f+lag*k+1<F;f++){const p=f+lag*k,i=p|0;s+=on[f]*(on[i]+(on[i+1]-on[i])*(p-i))/k;}return s;};let bpm=+guess,bs=-1;for(let b=guess*.87;b<=guess*1.13;b+=.1){const s=corr(60/b*fps);if(s>bs){bs=s;bpm=b;}}
// 拍: 動的計画法
const P=60/bpm*fps,score=new Float32Array(F),from=new Int32Array(F).fill(-1);for(let f=0;f<F;f++){let best=0,at=-1;for(let q=Math.max(0,Math.round(f-P*1.25));q<=f-P*.8;q++){const l=Math.log((f-q)/P),s=score[q]-520*l*l;if(s>best||at<0){best=s;at=q;}}score[f]=on[f]+(f<P?0:.98*best);from[f]=at;}
let end=F-1;for(let f=Math.max(0,F-Math.round(P*1.5));f<F;f++)if(score[f]>score[end])end=f;const beats=[];for(let f=end;f>=0;f=from[f]){beats.unshift(f);if(from[f]<0)break;}
let bt=beats.map(f=>(f*HOP+N*.5)/SR);while(bt[0]>60/bpm*.8)bt.unshift(bt[0]-60/bpm);const sm=bt.map((_,i)=>{const a=Math.max(0,i-4),b=Math.min(bt.length-1,i+4);let sx=0,sy=0,sxx=0,sxy=0,n=0;for(let k=a;k<=b;k++){sx+=k;sy+=bt[k];sxx+=k*k;sxy+=k*bt[k];n++;}const m=(n*sxy-sx*sy)/(n*sxx-sx*sx);return sy/n+m*(i-sx/n);});bt=sm;
const peak=(a,t,w=.045)=>{let v=0;for(let f=Math.max(0,Math.round((t-w)*fps-1));f<=Math.min(F-1,(t+w)*fps-1);f++)v=Math.max(v,a[f]);return v;};
// 小節の頭: 低い音が いちばん強い拍
const M=+meter;let shift=0,sb=-1;for(let k=0;k<M;k++){let s=0,n=0;for(let i=k;i<bt.length;i+=M){s+=peak(low,bt[i]);n++;}if(s/n>sb){sb=s/n;shift=k;}}bt=bt.slice(shift);const interval=(bt.at(-1)-bt[0])/(bt.length-1);bpm=60/interval;
const avg=(a,t0,t1)=>{let s=0,n=0;for(let f=Math.max(0,t0*fps|0);f<Math.min(F,t1*fps);f++){s+=a[f];n++;}return n?s/n:0;};
const bars=[];for(let i=0;i+M<bt.length;i+=M*2)bars.push([bt[i],avg(rms,bt[i],bt[Math.min(bt.length-1,i+M*2)])]);const mx=Math.max(...bars.map(b=>b[1])),mn=Math.min(...bars.map(b=>b[1]));const sections=bars.map(([t,v])=>[+t.toFixed(3),+(.25+.75*((v-mn)/(mx-mn||1))).toFixed(2)]);
const en=t=>sections.filter(s=>s[0]<=t+.05).at(-1)?.[1]??.4,cand=[];const length=x.length/SR;let stop=length;while(stop>1&&avg(rms,stop-.5,stop)<mx*.12)stop-=.25;
for(let i=0;i+1<bt.length;i++)for(const h of [0,.5]){const t=bt[i]+(bt[i+1]-bt[i])*h;if(t<2.2||t>stop-1)continue;cand.push({t,i,h,s:peak(on,t),v:peak(mid,t),c:tone[Math.min(F-1,Math.round((t+.05)*fps))]});}
// ゲーム用の長さ: 指定の秒より あとの 小節の頭で おわる
if(+cut){const c=sections.find(s=>s[0]>=+cut);if(c&&c[0]+1<stop){stop=c[0]+1;while(cand.length&&cand.at(-1).t>c[0]+.05)cand.pop();}}
const med=[...cand].map(c=>c.s).sort((a,b)=>a-b)[cand.length>>1]||1;const notes=[];let last=1,lt=-9,run=0,lc=9;
for(const c of cand){const e=en(c.t),g=c.i%M,strong=c.h===0,need=strong?(g===0?.25:g===2||M===3?.55:.8):(1.75-.75*e);if(!strong&&e<.62)continue;if(M===3&&!strong)continue;if(M===4&&e<.45&&g%2)continue;if(c.s<med*need*(1.25-.5*hard))continue;if(c.t-lt<(+hard>.6?.19:.27))continue;
  let l=Math.abs(c.c-lc)<.06?last:c.c>lc?last+1:last-1;if(l>2)l=0;if(l<0)l=2;if(l===last&&++run>2){l=(l+1)%3;run=0;}else if(l!==last)run=0;notes.push([+c.t.toFixed(3),l]);last=l;lt=c.t;lc=c.c;}
writeFileSync(dst,JSON.stringify({title,bpm:+bpm.toFixed(2),beats:M,offset:+bt[0].toFixed(3),length:+Math.min(length,stop+.4).toFixed(2),sections,beatTimes:bt.map(t=>+t.toFixed(3)),notes}));
const err=bt.map((t,i)=>Math.abs(t-(bt[0]+i*interval)));console.log(title||src,'bpm',bpm.toFixed(2),'拍',bt.length,'音符',notes.length,'長さ',length.toFixed(1),'いちばんの ゆれ(ms)',Math.round(Math.max(...err)*1000),'拍での音の強さ',(bt.reduce((s,t)=>s+peak(on,t),0)/bt.length).toFixed(2),'裏',(bt.slice(0,-1).reduce((s,t,i)=>s+peak(on,(t+bt[i+1])/2),0)/bt.length).toFixed(2),'1/4ずれ',(bt.slice(0,-1).reduce((s,t,i)=>s+peak(on,t+(bt[i+1]-t)*.25),0)/bt.length).toFixed(2));
