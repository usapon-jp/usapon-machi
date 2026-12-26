// テスト用の入口。3つのゲームとお城へ すぐ行ける。チョコが3つそろうと、招待状の こうかんも ためせる。
import {T,createStage,makePiyo,createSparks,createConfetti,berryGeo,berryMat,heartGeo,chocoMat,mat,prop,COL,save,rnd,query} from './kit.js';
import {audio,sfx,playTune} from './audio.js';
import {el,root,icons} from './ui.js';
import {trade} from './invite.js';
export default async function(){
  const stage=createStage({fov:42,sky:[0x6b4fa0,0xf59ab0,0xffdfb8],far:420}),{scene,camera}=stage;scene.add(new T.HemisphereLight(0xfff0f0,0xc97f78,1.3));const l=new T.DirectionalLight(0xffe6c4,2.3);l.position.set(-4,8,7);scene.add(l);
  const f=new T.Mesh(new T.CylinderGeometry(6,6.4,.6,64),chocoMat());f.position.y=-.3;scene.add(f);const [cake,fo]=await Promise.all([prop('heart-chocolate-cake',2),prop('chocolate-fountain',2.6)]);cake.position.set(-2.9,0,-2.2);fo.position.set(2.8,0,-2.4);scene.add(cake,fo);
  const team=[];for(const [w,x,z] of [['ribbon',-1.55,.2],['silk',1.55,.2],['lilac',0,-.6]]){const P=await makePiyo({height:1.4,wear:w});P.root.position.set(x,0,z);P.root.rotation.y=-x*.18;scene.add(P.root);team.push(P);}
  const hearts=[];for(let i=0;i<16;i++){const m=new T.Mesh(heartGeo(rnd(.2,.6),.4,6),mat([COL.pink,COL.berry,0xffd2dd][i%3],.25));m.position.set(rnd(-7,7),rnd(0,6),rnd(-7,-3));m.userData.a=rnd(6);scene.add(m);hearts.push(m);}
  const conf=createConfetti(scene);
  stage.start((dt,t)=>{team.forEach((P,i)=>i===((t/1.6)|0)%3?P.cheer(dt):P.idle(dt));hearts.forEach(m=>{m.rotation.y=t+m.userData.a;m.position.y+=Math.sin(t+m.userData.a)*dt*.2;});conf.update(dt);const p=stage.portrait;camera.position.set(Math.sin(t*.2)*.9,2.6,p?11.5:8.5);camera.lookAt(0,p?-1.9:-.4,0);});
  const st=document.createElement('style');st.textContent=`.lobby{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(430px,calc(100% - 28px));background:var(--cream);border-radius:28px;padding:20px;pointer-events:auto;box-shadow:0 6px 0 #c98f7a;text-align:center;max-height:calc(100% - 40px);overflow:auto}.lobby h1{margin:0;font-size:25px;color:var(--rose)}.lobby>p{margin:4px 0 12px;font-size:13px}.lobby .pips{margin-bottom:12px}
  .lobby .m{display:grid;grid-template-columns:1fr 1fr;gap:9px}.lobby .m button{min-height:54px;border-radius:20px;background:#f8d3d0;color:var(--choco);font-weight:800!important;font-size:15px!important}.lobby .m .c{background:var(--rose);color:#fff}.lobby .t{display:flex;gap:8px;margin-top:10px}.lobby .t button{flex:1;min-height:40px;border-radius:20px;background:none;border:2px solid #e3b9a6!important;color:#8a5a48;font-size:12px!important}`;document.head.append(st);
  const box=el('div','lobby');root.append(box);
  const draw=()=>{const c=save.get().choco??{},n=save.count(),inv=save.get().invite;box.innerHTML=`<h1>お城解禁</h1><p>うさぽん村のバレンタイン（テスト用の入口）</p><div class="pips">${['cake','shoot','dance'].map(k=>`<span class="${c[k]?'got':''}">${icons.choco}</span>`).join('')}</div>
    <div class="m"><button data-g="cake">巨大ケーキ転がり</button><button data-g="shoot">チョコ水鉄砲</button><button data-g="dance">チョコリズムダンス</button><button class="c" data-g="castle">${inv?'お城へ いく':n>=3?'招待状と こうかん':'お城の中を みる'}</button></div><button data-g="souvenir" style="width:100%;margin-top:9px;min-height:50px;border-radius:20px;background:#ffe3a8;color:var(--choco);font-weight:800">お土産づくり（さつえい）</button><div class="t"><button data-a="all">チョコを 3つに する</button><button data-a="zero">さいしょに もどす</button></div>`;
    box.querySelectorAll('[data-g]').forEach(b=>b.onclick=async()=>{audio.wake();sfx('tap');const g=b.dataset.g;if(g==='castle'&&n>=3&&!inv){box.hidden=true;await trade(root,sfx);save.set({invite:true});}location.href='./?play='+g;});
    box.querySelector('[data-a=all]').onclick=()=>{save.set({choco:{cake:true,shoot:true,dance:true},invite:false});audio.wake();sfx('win');conf.pop(new T.Vector3(0,2,1),90,{speed:4,up:7,size:.1});draw();};box.querySelector('[data-a=zero]').onclick=()=>{try{localStorage.removeItem('usapon-valentine-v1');}catch{}draw();};};
  draw();window.V={stage};
}
