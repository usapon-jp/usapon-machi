// node pastel-castle.mjs <お城の絵.jpeg> <出力.jpg> <playwrightのある node_modules/>
import {createRequire} from 'node:module';import {readFileSync,writeFileSync} from 'node:fs';const [,,src,out,mods]=process.argv,{chromium}=createRequire(mods)('playwright');
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage();
const url=await p.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const D=x.getImageData(0,0,c.width,c.height),d=D.data,s=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  const LILAC=[196,172,242],PINK=[255,160,186],CREAM=[255,244,232];
  for(let k=0;k<d.length;k+=4){const r=d[k],g=d[k+1],b=d[k+2],M=Math.max(r,g,b),m=Math.min(r,g,b),sat=M?(M-m)/M:0,l=.3*r+.55*g+.15*b;
    const pu=s(18,60,b-g)*s(-10,20,r-g)*s(.25,.5,sat),re=s(.6,.76,sat)*s(90,140,r)*s(75,50,g-b)*s(110,85,g)*(1-pu),st=s(105,170,l)*s(.5,.36,sat)*(1-pu)*(1-re);
    const put=(C,w,f)=>{for(let j=0;j<3;j++)d[k+j]+=(Math.min(255,C[j]*f)-d[k+j])*w;};
    if(pu)put(LILAC,pu,Math.min(1.12,.62+.38*l/58));if(re)put(PINK,re,Math.min(1.1,.6+.4*l/88));if(st)put(CREAM,st*.62,Math.min(1.02,.45+.55*l/190));}
  x.putImageData(D,0,0);return c.toDataURL('image/jpeg',.9);},'data:image/jpeg;base64,'+readFileSync(src).toString('base64'));
writeFileSync(out,Buffer.from(url.split(',')[1],'base64'));await b.close();
