// りょうがえやの チャリン: 見つけた・つくった・はこんだ たまごを 見せると、仕立て屋さんの コインに かえてくれる。
// たまごは なくならない（図鑑にも たなにも のこる）。かえた ぶんだけ 記録して、同じ たまごで 2回は もらえない。
import {T,save,mat,tint,merge} from './kit.js';
const FIND=1,MAKE=3,CARRY=1,HELLO=2; // 見つけた1こ・絵をつけた1こ・はこんだ1こ・1日1回の ごあいさつ
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
export function coinMesh(){const a=new T.CylinderGeometry(.5,.5,.13,28);a.rotateX(Math.PI/2);const r=new T.TorusGeometry(.5,.07,8,32),s=new T.Shape();for(let i=0;i<10;i++){const q=i%2?.13:.3,t=i/10*6.283+Math.PI/2;s[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q);}const L=[tint(a,0xffcf3f),tint(r,0xf0aa1e)];for(const k of [0,Math.PI]){const g=new T.ShapeGeometry(s);g.translate(0,0,.075);g.rotateY(k);L.push(tint(g,0xfff6cf));}
  return new T.Mesh(merge(L),new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.25,emissive:0x7a5200,emissiveIntensity:.45}));}
export function coinHost({ask,hud,sfx,found,cheer}){
  const purse=()=>window.WinterCoins.total(),worth=()=>{const s=save.get();return found().length*FIND+(s.eggs??0)*MAKE+(s.carryEggs??0)*CARRY;},left=()=>Math.max(0,worth()-(save.get().coinPaid??0));
  function pay(n,after){if(!window.WinterCoins.add(n)){hud.toast('いまは ほぞんが できないみたい…',2600);return;}save.set(after);sfx('fanfare');cheer();hud.toast(`コインを ${n}まい もらった！　ぜんぶで ${purse()}まい`,3400);}
  function talk(s){
    const n=left(),hello=save.get().coinDay!==today()?HELLO:0;
    if(n||hello){const sum=n+hello;return ask(s.name,(n?`たまごを 見せてくれるの？ すてき！ ${n}まいの コインに かえてあげる！`:'こんにちは！ きょうも きてくれたね。')+(hello?` ごあいさつの ${hello}まいも どうぞ♪`:''),`${sum}まい もらう`,'あとでね',()=>pay(sum,{coinPaid:(save.get().coinPaid??0)+n,coinDay:today()}));}
    ask(s.name,`たまごを 見せてくれたら、コインに かえるよ！ 村で 見つける ${FIND}まい、絵を つける ${MAKE}まい、はこんだら 1こ ${CARRY}まい。コインは となりの 仕立て屋さんで つかえるよ♪`,'わかった！','',()=>{});
  }
  return {talk,left};
}
