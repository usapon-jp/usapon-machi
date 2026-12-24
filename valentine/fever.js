// れんぞくの ごほうび: 30=ハートの雨 / 50=きんぴかステージ / 100=でんせつのピヨ（にじ・花火）。ミスすると しずかに もどる
import {T,heartGeo,mat,glowTex,clamp,damp,rnd,pick,calm} from './kit.js';
import {el,root} from './ui.js';
export const TIERS=[0,30,50,100];
const TXT=[null,['30 れんぞく！','ハートの 雨！'],['50 れんぞく！！','きんぴか ステージ！'],['100 れんぞく！！！','でんせつの ピヨ！']];
const RAIN=calm?16:44;
export function createFever(scene,{U,sparks,conf}){
  let tier=0,flash=0,lastB=-1,show=0;const k=[0,0,0,0],O=new T.Object3D(),c=new T.Color(),v=new T.Vector3();
  // ハートの雨
  const rain=new T.InstancedMesh(heartGeo(.3,.4,6),mat(0xffffff,.2,{emissive:0xff4f86,emissiveIntensity:.35}),RAIN);rain.frustumCulled=false;rain.count=0;scene.add(rain);
  const hs=Array.from({length:RAIN},()=>({x:rnd(-8.5,8.5),y:rnd(0,13),z:rnd(-7,3.5),r:rnd(7),w:rnd(1,3),s:rnd(.6,1.25),v:rnd(1.6,3)}));
  // 足もとの 金の輪と、うしろの 光
  const tex=glowTex(),halo=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,color:0xffc94a,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));scene.add(halo);
  const ring=new T.Group(),RG=heartGeo(.17,.4,6),rm=mat(0xffc83d,.18,{metalness:.7,emissive:0xb06a00,emissiveIntensity:.8});for(let i=0;i<12;i++){const m=new T.Mesh(RG,rm),a=i/12*Math.PI*2;m.position.set(Math.cos(a)*1.25,0,Math.sin(a)*1.25);m.rotation.y=-a+Math.PI/2;ring.add(m);}ring.visible=false;scene.add(ring);
  // にじ
  const arc=new T.Mesh(new T.RingGeometry(8.1,11.4,72,1,0,Math.PI),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{a:{value:0},t:U.t},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float a,t;varying vec2 q;void main(){float r=(length(q)-8.1)/3.3,w=atan(q.y,q.x)/3.1416;if(w>a*1.05)discard;vec3 c=.5+.5*cos(6.283*((1.-r)*.82-vec3(0.,.333,.667)));gl_FragColor=vec4(c*(.75+.25*sin(w*26.-t*5.)),smoothstep(0.,.12,r)*smoothstep(1.,.88,r)*.88*min(1.,a*2.));
      #include <colorspace_fragment>
    }`}));arc.position.set(0,1.2,-8.4);arc.visible=false;scene.add(arc);
  const FC=[0xff5f95,0xffd25e,0x8fe3ff,0xc79bff,0x9ff0b8,0xffffff];
  function firework(x,y,z,n=46){const col=pick(FC),col2=pick(FC);v.set(x,y,z);sparks.burst(v,n,{speed:8.5,size:.85,life:1.25,color:col,up:1.2,g:-3.2});sparks.burst(v,n>>1,{speed:4,size:.6,life:1,color:col2,up:1,g:-3});}
  const rocket=()=>firework(rnd(-6.5,6.5),rnd(5.5,9.5),rnd(-6,-3));
  function banner(a,b,cls){root.querySelectorAll('.pop,.fever').forEach(e=>e.remove());const e=el('div','fever '+cls,`${a}<small>${b}</small>`);root.append(e);setTimeout(()=>e.remove(),1900);}
  return {firework,rocket,get tier(){return tier;},get show(){return show;}, // show: 段が 上がった時は しばらく 引きで ステージぜんぶを 見せる
    reset(){tier=0;show=0;},
    hit(n){ // れんぞくが のびた時。段が 上がったら true
      const i=TIERS.indexOf(n);if(i<1){if(tier===3&&n%50===0)for(let j=0;j<5;j++)setTimeout(rocket,j*170);return false;}
      tier=i;flash=1;show=3.2;banner(...TXT[i],'f'+i);conf.pop(v.set(0,1.4,2.4),70+i*50,{speed:7+i*2,up:11+i*2,size:.14+i*.02});for(let j=0;j<i*(calm?1:3);j++)setTimeout(rocket,j*190);return true;},
    miss(){tier=0;show=0;},
    full(){tier=3;banner('ぜんぶ つながった！','フルコンボ！','f3');for(let j=0;j<(calm?3:14);j++)setTimeout(rocket,j*210);conf.pop(v.set(0,1.4,2.4),200,{speed:11,up:16,size:.19});},
    scale(){return 1+.22*k[3];},
    update(dt,now,beat,pu,me,run){
      for(let i=1;i<4;i++)k[i]=damp(k[i],tier>=i?1:0,tier>=i?3:1.6,dt);flash=damp(flash,0,3,dt);show=Math.max(0,show-dt);
      U.gold.value=k[2]*(1-k[3]*.75);U.rain.value=k[3];
      const b=Math.floor(beat);if(run&&b!==lastB){lastB=b;if(b>0&&!calm){if(tier===2&&b%8===0)rocket();if(tier===3&&b%4===0){rocket();}}}
      const n=k[1]<.02?0:Math.ceil(RAIN*k[1]);rain.count=n;for(let i=0;i<n;i++){const h=hs[i];h.y-=h.v*dt*(1+k[2]*.25);if(h.y<-.3){h.y=rnd(11,14);h.x=rnd(-8.5,8.5);}O.position.set(h.x+Math.sin(now+h.r)*.35,h.y,h.z);O.rotation.set(.2*Math.sin(now*h.w),now*h.w+h.r,.25*Math.sin(now*1.3+h.r));O.scale.setScalar(h.s*clamp(h.y*1.6)*(1+pu*.16)*k[1]);O.updateMatrix();rain.setMatrixAt(i,O.matrix);
        if(k[3]>.5)c.setHSL((i/RAIN+now*.12)%1,.85,.62);else c.set(0xff6f9f).lerp(tone.set(i%3?0xffb7cf:0xffffff),i%2?.5:0).lerp(tone.set(0xffc63a),k[2]*.8);rain.setColorAt(i,c);}
      if(n){rain.instanceMatrix.needsUpdate=true;if(rain.instanceColor)rain.instanceColor.needsUpdate=true;}
      const g=Math.max(k[2],k[3]),x=me.root.position.x+me.body.position.x,z=me.root.position.z+me.body.position.z,y=1.05*me.root.scale.y+me.body.position.y;
      halo.visible=ring.visible=g>.02;if(g>.02){halo.position.set(x,y,z-.75);halo.scale.setScalar((4.6+pu*.7+flash*4)*g);halo.material.opacity=.5*g;if(k[3]>.4)halo.material.color.setHSL(now*.18%1,.75,.62);else halo.material.color.set(0xffc94a);
        ring.position.set(x,y-.1+Math.sin(now*2)*.12,z);ring.rotation.set(.16*Math.sin(now*.9),now*1.5,.12);ring.scale.setScalar(g*(1.05+pu*.08));}
      arc.visible=k[3]>.01;{const tall=innerHeight>innerWidth;arc.scale.setScalar(tall?.3:1);arc.position.set(0,tall?1.2:1.2,tall?-2.4:-8.4);}arc.material.uniforms.a.value=k[3];
    }};
}
const tone=new T.Color();
