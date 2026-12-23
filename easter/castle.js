// お城の 春の色: 紫の やね→ラベンダー、赤い やね→さくら色、石→クリーム色。形は そのまま、絵（テクスチャ）だけ とりかえる。
// 絵は tools/pastel-castle.mjs で assets/castle.glb から つくった。
import {TextureLoader,SRGBColorSpace} from 'three';
let tex;const pastel=()=>tex??=new TextureLoader().loadAsync(new URL('./assets/castle-pastel.jpg',import.meta.url).href).then(t=>{t.flipY=false;t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t;});
export async function pastelCastle(root){const map=await pastel().catch(()=>null);if(map)root.traverse(o=>{if(!o.isMesh||!o.material.map)return;const old=o.material,m=old.clone();m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;m.map=map;if(m.emissiveMap)m.emissiveMap=map;o.material=m;});return root;}
