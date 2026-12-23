// たまご。絵の具は GPUの上で 本当に 流れる: 当たった所で おしのけられて まざり、厚い所から すじになって たれる。
// 絵は「緯度と経度」の1枚（色=rgb・厚さ=a）。しみは たまごの表面の 本当の距離で えがくので、つぎめも ゆがみも ない。
import {T,clamp,rnd,coarse} from './kit.js';
export const EH=.66,ER=.5,PEAR=.13; // 半分の高さ・半径・先のほそさ。たまごは 高さ1.32
const PI=Math.PI,TAU=PI*2;
export const GLSL=`
#define EPI 3.14159265
vec3 eggP(vec2 u){float t=u.y*EPI,y=-cos(t),r=${ER.toFixed(3)}*sin(t)*(1.-${PEAR.toFixed(3)}*y),p=u.x*2.*EPI;return vec3(sin(p)*r,${EH.toFixed(3)}*y,cos(p)*r);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
export function eggPoint(u,v,o=new T.Vector3()){const t=v*PI,y=-Math.cos(t),r=ER*Math.sin(t)*(1-PEAR*y),p=u*TAU;return o.set(Math.sin(p)*r,EH*y,Math.cos(p)*r);}
export function eggNormal(u,v,o=new T.Vector3()){const t=clamp(v,.004,.996)*PI,y=-Math.cos(t),s=Math.sin(t),dr=ER*(Math.cos(t)*(1-PEAR*y)-PEAR*s*s),dy=EH*s,p=u*TAU,l=Math.hypot(dr,dy);return o.set(Math.sin(p)*dy/l,-dr/l,Math.cos(p)*dy/l);}
export const eggUV=p=>{let u=Math.atan2(p.x,p.z)/TAU;if(u<0)u+=1;return [u,Math.acos(clamp(-p.y/EH,-1,1))/PI];};
// 中心から p の向きへ のばして たまごの表面にのせる
export function ontoEgg(p){let a=.2,b=1.4;const l=p.length()||1,x=p.x/l,y=p.y/l,z=p.z/l,h=Math.hypot(x,z);for(let i=0;i<22;i++){const m=(a+b)/2,yy=y*m/EH;if(Math.abs(yy)<1&&h*m<ER*Math.sqrt(1-yy*yy)*(1-PEAR*yy))a=m;else b=m;}return p.set(x*a,y*a,z*a);}
export function eggGeo(U=112,V=72){
  const p=[],n=[],uv=[],ix=[],q=new T.Vector3();for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){eggPoint(i/U,j/V,q);p.push(q.x,q.y,q.z);eggNormal(i/U,j/V,q);n.push(q.x,q.y,q.z);uv.push(i/U,j/V);}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;ix.push(a,a+1,b,b,a+1,b+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;
}
/* ---------- たまごの はだ ---------- */
export const FINISH=[['つやつや',.13,0,0],['パール',.24,1,0],['ラメ',.2,0,1],['マット',.62,0,0]];
export function eggMaterial(tex,{relief=1,flipH=false}={}){ // flipH: 保存した絵（上半分=色・下半分=厚さ）を読む
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.42,envMapIntensity:.9,clearcoat:1,clearcoatRoughness:.045}),u={P:{value:tex},px:{value:new T.Vector2(1/2048,1/1024)},rel:{value:relief},gloss:{value:.13},pearl:{value:0},glit:{value:0},time:{value:0},glow:{value:0},wet:{value:1}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 eU;varying vec3 eT,eB,eP;').replace('#include <begin_vertex>',`#include <begin_vertex>
      eU=uv;eP=position;{float p=uv.x*6.2831853;vec3 t=vec3(cos(p),0.,-sin(p));eT=normalize(normalMatrix*t);eB=normalize(normalMatrix*cross(normal,t));}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 eU;varying vec3 eT,eB,eP;uniform sampler2D P;uniform vec2 px;uniform float rel,gloss,pearl,glit,time,glow,wet;${GLSL}
      ${flipH?`vec4 pt(vec2 u){vec2 a=vec2(u.x,clamp(u.y,.004,.996)*.5);vec3 c=texture2D(P,a+vec2(0.,.5)).rgb;c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));return vec4(c,texture2D(P,a).r*2.5);}`:`vec4 pt(vec2 u){return texture2D(P,u);}`}
      float hh(float a){return smoothstep(.02,.16,a)*(.34+.66*(1.-exp(-a*1.05)));}
      float eK;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec4 pc=pt(eU);eK=smoothstep(.03,.13,pc.a);
      {float sp=n21(eU*vec2(190.,120.))*.6+n21(eU*vec2(70.,46.))*.4;vec3 shell=vec3(1.,.965,.91)*(.95+.06*sp);
       vec3 q=pc.rgb*mix(1.05,.93,smoothstep(.2,2.2,pc.a));diffuseColor.rgb=mix(shell,q,eK);}`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(.5,gloss,eK*(.75+.25*wet));`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec2 d=px*1.15;float r=max(.03,${ER.toFixed(2)}*sin(eU.y*EPI));float a=hh(pt(eU+vec2(d.x,0.)).a)-hh(pt(eU-vec2(d.x,0.)).a),b=hh(pt(eU+vec2(0.,d.y)).a)-hh(pt(eU-vec2(0.,d.y)).a);
       float fr=clamp(1.-abs(eU.y-.5)*2.1,0.,1.);vec2 g=vec2(a/(2.*d.x*6.2832*r),b/(2.*d.y*1.85))*.0125*rel*smoothstep(0.,.12,fr);g*=smoothstep(.12,.6,dot(normalize(vViewPosition),normal));g/=1.+length(g)*.45;
       float sh=(n21(eU*vec2(150.,95.))-.5)*.05*(1.-eK);normal=normalize(normal-normalize(eT)*(g.x+sh)-normalize(eB)*(g.y+sh));}`)
      .replace('#include <clearcoat_normal_fragment_maps>','clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.4));').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=eK*smoothstep(.62,.2,gloss)*(.25+.75*smoothstep(0.,.5,dot(normalize(vViewPosition),nonPerturbedNormal)));')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {diffuseColor.rgb*=mix(vec3(.70,.60,.58),vec3(1.),smoothstep(-.66,-.30,eP.y+.05));vec3 V=normalize(vViewPosition);float f=1.-max(0.,dot(V,normal));totalEmissiveRadiance+=diffuseColor.rgb*(.03+.15*f*f)+diffuseColor.rgb*glow;
       if(pearl>.001){float w=f*2.6+eP.y*1.7+dot(normal,vec3(.6,.3,.1))*1.5;vec3 ir=.5+.5*cos(6.2832*(w+vec3(0.,.33,.67)));totalEmissiveRadiance+=ir*pearl*(.09+.24*f);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8+ir*.25,pearl*.45);}
       if(glit>.001){vec2 g=eU*vec2(300.*max(.12,sin(eU.y*EPI)),185.);g.x=eU.x*floor(300.*max(.12,sin(floor(eU.y*185.)/185.*EPI)));vec2 c=floor(g),q=fract(g)-.5;float r=h21(c),k=smoothstep(.45,.2,length(q+vec2(h21(c+7.)-.5,h21(c+3.)-.5)*.4));
         vec3 gn=normalize(vec3(h21(c+11.)-.5,h21(c+17.)-.5,.55));float tw=pow(max(0.,dot(normalize(V+normalize(vec3(-.4,.7,.5))),normalize(normal+eT*gn.x*1.3+eB*gn.y*1.3))),46.);
         vec3 gc=.6+.4*cos(6.2832*(r+vec3(0.,.33,.67)));totalEmissiveRadiance+=gc*k*step(.42,r)*(tw*5.+.1)*glit;}
      }`);};
  m.customProgramCacheKey=()=>'egg'+flipH;m.userData.u=u;return m;
}
export const setFinish=(m,i=0)=>{const [,g,p,l]=FINISH[i]??FINISH[0],u=m.userData.u;u.gloss.value=g;u.pearl.value=p;u.glit.value=l;};

/* ---------- 絵の具の しくみ ---------- */
const MAX=96;
export function createPaint(renderer,{w=coarse?1536:2048,h=w/2}={}){
  const opt={type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.ClampToEdgeWrapping,colorSpace:T.NoColorSpace};
  let A=new T.WebGLRenderTarget(w,h,opt),B=new T.WebGLRenderTarget(w,h,opt);const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.PlaneGeometry(2,2),px=new T.Vector2(1/w,1/h);
  const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const push=Array.from({length:6},()=>new T.Vector4(0,9,0,0)),pushR=new Float32Array(6);
  const flowM=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{A:{value:null},px:{value:px},push:{value:push},pr:{value:pushR},g:{value:1},np:{value:0},seed:{value:0}},vertexShader:VS,fragmentShader:`varying vec2 u;uniform sampler2D A;uniform vec2 px;uniform vec4 push[6];uniform float pr[6],g,seed;uniform int np;${GLSL}
    float th(vec2 q){float a=n21(vec2(mod(q.x,1.)*64.,q.y*3.+seed))*.62+n21(vec2(mod(q.x,1.)*150.,q.y*5.+seed))*.38;return mix(.3,2.3,smoothstep(.3,.62,a));}
    float fl(float h,vec2 q){float s=sin(q.y*EPI);return clamp((h-th(q))*.55,0.,.62)*smoothstep(.02,.16,s)*g;}
    void main(){vec2 q=u;
      if(np>0){vec3 P=eggP(u);float r=max(.02,length(P.xz)),ph=u.x*2.*EPI;vec3 T1=vec3(cos(ph),0.,-sin(ph));vec3 B1=normalize(eggP(u+vec2(0.,.004))-eggP(u-vec2(0.,.004)));
        for(int i=0;i<6;i++){if(i>=np)break;vec3 d=P-push[i].xyz;float L=length(d),R=pr[i];if(L<R*2.6){float k=push[i].w*smoothstep(0.,R*.35,L)*exp(-L*L/(R*R)*1.1);d/=max(L,1e-4);q-=vec2(dot(d,T1)/(2.*EPI*r),dot(d,B1)/1.85)*k;}}}
      vec4 c=texture2D(A,q);vec2 up=q+vec2(0.,px.y);vec4 a=texture2D(A,up);
      float o=fl(c.a,q),i=q.y+px.y<1.?fl(a.a,up):0.;float k=max(0.,c.a-o),h=k+i;
      vec3 col=(c.rgb*(k+1e-3)+a.rgb*i)/(k+i+1e-3);
      h=min(h,3.2);if(u.y<.05)h=min(h,1.6);gl_FragColor=vec4(col,h);}`});
  const flowS=new T.Scene();flowS.add(new T.Mesh(quad,flowM));flowS.children[0].frustumCulled=false;
  // しみ: 1つ1つが べつの形（ふちの とげ・まわりの つぶ・ふちの もり上がり）
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',quad.attributes.position);g.setIndex(quad.index);
  const aC=new T.InstancedBufferAttribute(new Float32Array(MAX*3),3),aK=new T.InstancedBufferAttribute(new Float32Array(MAX*3),3),aD=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4),aU=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);
  for(const [n,a] of [['aC',aC],['aK',aK],['aD',aD],['aU',aU]]){a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);}
  const stampM=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`attribute vec3 aC,aK;attribute vec4 aD,aU;varying vec2 u;varying vec3 vC,vK;varying vec4 vD;void main(){vC=aC;vK=aK;vD=aD;u=aU.xy+position.xy*aU.zw;gl_Position=vec4(u*2.-1.,0.,1.);}`,
    fragmentShader:`varying vec2 u;varying vec3 vC,vK;varying vec4 vD;${GLSL}
    void main(){if(u.y<0.||u.y>1.)discard;vec3 P=eggP(u),d=P-vC;float L=length(d),r=vD.x,s=vD.y;if(L>r*1.75)discard;
      vec3 N=normalize(vC*vec3(1.75,1.,1.75)),X=normalize(cross(vec3(0.,1.,.001),N)),Y=cross(N,X);vec2 q=vec2(dot(d,X),dot(d,Y));float a=atan(q.y,q.x);
      float e=.66+.13*sin(a*3.+s*9.)+.08*sin(a*5.+s*23.)+.16*(n21(vec2(cos(a),sin(a))*2.6+s*31.)-.5);float sp=pow(n21(vec2(cos(a),sin(a))*7.+s*57.),4.);e+=sp*.95*vD.w;
      float D=L/(r*e);float w=fwidth(D)*1.1+.02;float m=1.-smoothstep(1.-w,1.+w,D);float hi=m*(.62+.5*smoothstep(.45,.9,D));
      for(int i=0;i<7;i++){float f=float(i);float b=h11(s*91.+f*7.3)*6.2832,l=r*(.95+.7*h11(s*37.+f*3.1)),z=r*mix(.045,.14,h11(s*13.+f*5.7))*vD.w;float D2=length(q-vec2(cos(b),sin(b))*l)/max(z,1e-4);float m2=1.-smoothstep(.75,1.05,D2);m=max(m,m2);hi=max(hi,m2*.55);}
      if(m<.004)discard;float mixy=n21(q/r*3.+s*9.);gl_FragColor=vec4(vK*(.965+.07*mixy),min(.97,m*.97));gl_FragColor.a=gl_FragColor.a;}`});
  // 色は かさね・厚さは たす（かさねるほど もり上がって、たれる）。CONSTANT_ALPHA で 1回ぶんの 厚さを決める
  stampM.blendSrcAlpha=T.ConstantAlphaFactor;stampM.blendAlpha=.34;
  const stampS=new T.Scene(),stamps=new T.Mesh(g,stampM);stamps.frustumCulled=false;stampS.add(stamps);
  // 白紙
  const wipeM=new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(1.,.97,.92,0.);}'}),wipeS=new T.Scene();wipeS.add(new T.Mesh(quad,wipeM));wipeS.children[0].frustumCulled=false;
  const draw=(scene,to,clear=false)=>{const o=renderer.getRenderTarget(),c=renderer.autoClear;renderer.autoClear=clear;renderer.setRenderTarget(to);renderer.render(scene,cam);renderer.setRenderTarget(o);renderer.autoClear=c;};
  let queue=[],pushes=[],hot=0;const col=new T.Color(),GX=48,GY=24,cells=new Int16Array(GX*GY),weight=new Float32Array(GY);let total=0;for(let j=0;j<GY;j++){weight[j]=Math.sin((j+.5)/GY*PI);total+=weight[j]*GX;}
  const gp=[];{const q=new T.Vector3();for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){eggPoint((i+.5)/GX,(j+.5)/GY,q);gp.push(q.x,q.y,q.z);}}
  const api={w,h,px,get texture(){return A.texture;},target:()=>A,cells,
    // p: たまごの座標の点。color: 0xRRGGBB, r: 大きさ, spike: とげ と つぶの量, force: 前の絵の具を おしのける力
    splat(p,color,r=.09,{spike=1,force=1,id=0}={}){queue.push([p.x,p.y,p.z,color,r,rnd(1),spike]);pushes.push([p.x,p.y,p.z,r*.24*force,r*1.05]);hot=Math.max(hot,7);
      for(let k=0;k<cells.length;k++){const x=gp[k*3]-p.x,y=gp[k*3+1]-p.y,z=gp[k*3+2]-p.z;if(x*x+y*y+z*z<r*r*.62)cells[k]=id+1;}},
    cover(){let n=0;for(let j=0;j<GY;j++)for(let i=0;i<GX;i++)if(cells[j*GX+i])n+=weight[j];return n/total;},
    tally(){const t={};for(let j=0;j<GY;j++)for(let i=0;i<GX;i++){const c=cells[j*GX+i];if(c)t[c-1]=(t[c-1]??0)+weight[j]/total;}return t;},
    clear(){draw(wipeS,A);draw(wipeS,B);cells.fill(0);queue=[];pushes=[];hot=0;},
    get busy(){return hot>0;},
    update(dt,steps=2){
      if(!queue.length&&hot<=0)return;hot-=dt;
      for(let s=0;s<steps;s++){const now=s===0?pushes.splice(0,6):[];flowM.uniforms.np.value=now.length;now.forEach((q,i)=>{push[i].set(q[0],q[1],q[2],q[3]);pushR[i]=q[4];});flowM.uniforms.A.value=A.texture;draw(flowS,B);[A,B]=[B,A];}
      if(pushes.length>18)pushes.length=18;
      let n=0;const put=(q,u,v,hu,hv)=>{aC.setXYZ(n,q[0],q[1],q[2]);col.setHex(q[3]);aK.setXYZ(n,col.r,col.g,col.b);aD.setXYZW(n,q[4],q[5],0,q[6]);aU.setXYZW(n,u,v,hu,hv);n++;};
      while(queue.length&&n<MAX-3){const q=queue.shift(),[u,v]=eggUV({x:q[0],y:q[1],z:q[2]}),R=q[4]*1.8,rr=Math.max(.001,Math.hypot(q[0],q[2])-R*.75),hv=Math.min(1,R/1.55),hu=v-hv<.03||v+hv>.97?.5:Math.min(.5,R/(TAU*rr)*1.1);put(q,hu>=.5?.5:u,v,hu,hv);if(hu<.5){if(u-hu<0)put(q,u+1,v,hu,hv);if(u+hu>1)put(q,u-1,v,hu,hv);}}
      if(n){g.instanceCount=n;for(const a of [aC,aK,aD,aU])a.needsUpdate=true;draw(stampS,A);}
    },
    draw};
  api.clear();return api;
}
/* ---------- 保存: 上半分=色・下半分=厚さ の1枚の絵にする ---------- */
export async function bakeEgg(renderer,paint,extra=null,W=1024){ // extra: シール（uvの座標でえがく Scene）
  const H=W/2,rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,depthBuffer:false}),out=new T.WebGLRenderTarget(W,W,{depthBuffer:false}),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.PlaneGeometry(2,2);
  const copy=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{A:{value:paint.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D A;void main(){vec4 c=texture2D(A,u);float k=smoothstep(.03,.13,c.a);gl_FragColor=vec4(mix(vec3(1.,.965,.91),c.rgb,k),c.a);}'});
  const s=new T.Scene(),m=new T.Mesh(q,copy);m.frustumCulled=false;s.add(m);paint.draw(s,rt,true);if(extra)paint.draw(extra,rt);
  m.material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{A:{value:rt.texture}},vertexShader:copy.vertexShader,fragmentShader:`varying vec2 u;uniform sampler2D A;vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));}
    void main(){vec4 c=texture2D(A,vec2(u.x,fract(u.y*2.)));gl_FragColor=u.y>.5?vec4(enc(clamp(c.rgb,0.,1.)),1.):vec4(vec3(clamp(c.a/2.5,0.,1.)),1.);}`});paint.draw(s,out,true);
  const buf=new Uint8Array(W*W*4);if(renderer.readRenderTargetPixelsAsync)await renderer.readRenderTargetPixelsAsync(out,0,0,W,W,buf);else renderer.readRenderTargetPixels(out,0,0,W,W,buf);
  rt.dispose();out.dispose();const c=document.createElement('canvas');c.width=c.height=W;const x=c.getContext('2d'),im=x.createImageData(W,W);for(let j=0;j<W;j++)im.data.set(buf.subarray((W-1-j)*W*4,(W-j)*W*4),j*W*4);x.putImageData(im,0,0);
  return new Promise(ok=>c.toBlob(ok,'image/jpeg',.9));
}
// 保存した絵から たまごを つくる（村・たな・お披露目の外）
export async function savedEgg(e,{seg=[56,36]}={}){
  const url=typeof e.tex==='string'?e.tex:URL.createObjectURL(e.tex),t=await new T.TextureLoader().loadAsync(url);if(typeof e.tex!=='string')URL.revokeObjectURL(url);t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;
  const m=eggMaterial(t,{flipH:true,relief:.8});m.userData.u.px.value.set(1/1024,1/512);setFinish(m,e.finish);return new T.Mesh(eggGeo(...seg),m);
}
