// うけつけ（../server/）が つかう 絵を 書き出す道具。ページからは 読まない。お洋服・ぼうし・ポーズを 足したり 直したら、もう一度 書き出す。
import {EDGE,PARTS,WORDS,pics,loadParts} from '../goods-draw.js';
import {createStudio,POSES} from '../studio.js';
import {LOOKS} from '../outfit-list.js';
export const PX=800,K=PX/1000; // 1000 で 撮った時の 大きさに なおして 一覧へ
const box=c=>{const w=c.width,h=c.height,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;let a=w,b=h,e=-1,f=-1;for(let i=0;i<h;i++)for(let j=0;j<w;j++)if(d[(i*w+j)*4+3]>8){if(j<a)a=j;if(j>e)e=j;if(i<b)b=i;if(i>f)f=i;}return e<0?null:[a,b,e-a+1,f-b+1];};
const cut=(c,[x,y,w,h],z=1)=>{const o=document.createElement('canvas');o.width=Math.ceil(w*z);o.height=Math.ceil(h*z);const q=o.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,x,y,w,h,0,0,o.width,o.height);return o.toDataURL();};
export async function start(){
  const cv=document.createElement('canvas');cv.style.cssText='width:400px;height:400px';document.body.append(cv);const studio=await createStudio(cv);
  // ポーズ1つぶん
  return id=>{const out={};
    for(const [t,w] of [...[null,...LOOKS.map(l=>l.id)].map(c=>['b',c]),...['tiara',...LOOKS.map(l=>l.id)].map(h=>['h',h])]){
      const c=studio.shoot(t==='b'?{clothes:w,head:null}:{clothes:null,head:w},id,PX,t==='b'?'body':'head'),b=box(c),e=Math.round(EDGE/.62)*K;if(!b)throw new Error('からっぽ '+t+w+id);
      const m=document.createElement('canvas');m.width=m.height=PX+80;const q=m.getContext('2d');for(let i=0;i<32;i++){const a=i/32*Math.PI*2;q.drawImage(c,40+Math.cos(a)*e,40+Math.sin(a)*e);}q.drawImage(c,40,40);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,PX+80,PX+80);
      const f=box(m),k=`${t}-${w??'none'}-${id}`;out[k]={png:cut(c,b),white:cut(m,f,.5),box:b.map(v=>v/K),whiteBox:[(f[0]-40)/K,(f[1]-40)/K,f[2]/K,f[3]/K]};}
    return out;};
}
export async function parts(){await loadParts();return Object.fromEntries([...PARTS,...WORDS].map(({id})=>[id,pics.get(id).toDataURL()]));}
export {POSES};
