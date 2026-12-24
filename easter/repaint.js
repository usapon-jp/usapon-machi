// マカロンの街: クリスマスの こい緑・えんじ・こげ茶を、春の パステルに ぬりかえる（イースターの時だけ）。
// 鎧戸・ドア・日よけの色は layout.js の trim（家ごと）。ここでは 木のわく・屋根・緑・窓の明かりを、色の しゅるいごとに かえる。
import * as T from '../vendor/three.module.js';
const hsl={h:0,s:0,l:0},SR=T.SRGBColorSpace;
const read=c=>c.getHSL(hsl,SR);
// 木目の絵は 少し茶色いので、パステルが にごらないように そのぶん 持ちあげる
const lift=c=>{c.r*=1.12;c.g*=1.3;c.b*=1.52;return c;};
function wood(c,trims){if(trims.has(c.getHex()))return lift(c);const {h,s,l}=read(c);
  if(s>.1&&h>.2&&h<.55&&l<.6)return lift(c.setHSL(.42,.42,.74,SR));                // こい緑 → ミント
  if((h<.13||h>.93)&&l<.62){if(s>.45&&(h<.03||h>.93))return lift(c.setHSL(.96,.78,.8,SR));return lift(c.setHSL(.083,.46,Math.min(.86,.66+l*.34),SR));} // えんじ → さくら、こげ茶 → ミルクティー
  return lift(c);}
function plain(c){const {h,s,l}=read(c);
  if(h>.0&&h<.085&&s>.28&&s<.62&&l>.33&&l<.68)return c.setHSL(.018+h*.25,.74,.7+(l-.5)*.5,SR); // 屋根がわら → コーラル
  if(h>.2&&h<.48&&s>.08&&l<.5)return c.setHSL(.27,.4,.42+l*.35,SR);              // 冬の 葉っぱ → 若葉
  return c;}
export function macaron(scene,tex,houses,lamp){
  // 街灯: まっ黒な 鉄 → さくらココア色（明かりの ところは そのまま）
  if(lamp)lamp.material.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float lampLum=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(vec3(.66,.42,.47)*(.62+lampLum*4.),diffuseColor.rgb,smoothstep(.12,.42,lampLum));`);};
 
  const trims=new Set(houses.flatMap(h=>[h.trim,...(h.doorways??[]).map(d=>d.trim)])),done=new Set(),c=new T.Color(),roof=[[1.42,1.72,2.05],[1.3,1.4,2.15],[1.5,1.95,2.0]];let k=0;
  scene.traverse(o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||!m.color)return;const f=m.map===tex.wood?wood:m.map===null&&m.isMeshLambertMaterial?plain:null;
    if(!done.has(m)){done.add(m);if(m.map===tex.tile){const [r,g,b]=roof[k++%3];m.color.setRGB(m.color.r*r,m.color.g*g,m.color.b*b);}
      else if(m.map===tex.plaster)m.color.setRGB(m.color.r*1.12,m.color.g*1.2,m.color.b*1.38); // 壁: 茶色っぽさを ぬいて クリームに
      else if(m.map===tex.glass)m.color.setRGB(1.06,1.22,1.5);
      else if(f&&!m.vertexColors&&m.color.getHex()!==0xffffff)f(m.color,trims);}
    if(f&&o.isInstancedMesh&&o.instanceColor&&!m.vertexColors){for(let i=0;i<o.count;i++){o.getColorAt(i,c);f(c,trims);o.setColorAt(i,c);}o.instanceColor.needsUpdate=true;}});
}
