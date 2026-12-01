import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';

const CAPES={
  santa:{label:'サンタケープ',file:'santa-cape-wing-follow.glb'},
  reindeer:{label:'トナカイケープ',file:'reindeer-cape-wing-follow.glb'}
};
const CAPE_KEY='usapon-winter-cape';
const HAT_URL=new URL('./assets/piyo-outfit/santa-hat-fitted.glb',import.meta.url);
const boneName=bone=>bone.name.replace(/^mixamorig:?/i,'');

function bindCape(scene,avatar,playerJoints,key){
  scene.updateMatrixWorld(true);
  const cape=new T.Group();
  cape.name=`Piyo cape ${key}`;
  const meshes=[];
  scene.traverse(mesh=>{if(mesh.isSkinnedMesh)meshes.push(mesh);});
  if(!meshes.length)throw new Error('Cape has no skinned mesh');
  for(const mesh of meshes){
    const joints=mesh.skeleton.bones.map(bone=>playerJoints.get(boneName(bone)));
    if(joints.some(joint=>!joint))throw new Error('Cape and Piyo use different joints');
    // Keep the authored transform in avatar space when dropping the imported rig.
    mesh.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
    cape.add(mesh);
    mesh.bind(new T.Skeleton(joints.map(joint=>joint.bone),
      joints.map(joint=>joint.inverse)),mesh.bindMatrix.clone());
    // The cloth moves outside the neutral-pose bounds when the wing is raised.
    mesh.frustumCulled=false;
  }
  cape.visible=false;
  avatar.add(cape);
  return cape;
}

export function createSantaOutfit(body){
  const avatar=body.children[0];
  const playerJoints=new Map();
  avatar.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    mesh.skeleton.bones.forEach((bone,index)=>{
      playerJoints.set(boneName(bone),{bone,inverse:mesh.skeleton.boneInverses[index].clone()});
    });
  });
  const outfit=new T.Group();
  outfit.name='Santa outfit';
  body.add(outfit);
  const red=new T.MeshStandardMaterial({color:0xc52636,roughness:.88,side:T.DoubleSide});
  const cream=new T.MeshStandardMaterial({color:0xfff6e8,roughness:.95});
  function mesh(geometry,material,parent,x,y,z){
    const item=new T.Mesh(geometry,material);
    item.position.set(x,y,z);parent.add(item);return item;
  }
  const hat=new T.Group();hat.position.set(-.035,1.19,-.035);hat.rotation.z=.24;body.add(hat);
  mesh(new T.CylinderGeometry(.29,.30,.085,32),cream,hat,0,.02,0).scale.z=.86;
  const cloth=mesh(new T.ConeGeometry(.277,.43,24),red,hat,-.06,.24,0);
  cloth.rotation.z=.30;cloth.scale.z=.82;
  mesh(new T.SphereGeometry(.073,16,10),cream,hat,-.126,.443,0);

  // Leave the front open so Piyo's chest and wings can move freely.
  const cape=mesh(new T.CylinderGeometry(.26,.49,.53,32,6,true,Math.PI*.30,Math.PI*1.40),
    red,outfit,0,.55,0);
  cape.scale.z=.79;
  const hemPoints=Array.from({length:25},(_,i)=>{
    const angle=Math.PI*(.30+1.40*i/24);
    return new T.Vector3(Math.sin(angle)*.49,.287,Math.cos(angle)*.49*.79);
  });
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hemPoints),32,.027,8,false),cream,outfit,0,0,0);
  mesh(new T.TorusGeometry(.258,.033,10,30),cream,outfit,0,.82,0).rotation.x=Math.PI/2;
  const clasp=new T.MeshStandardMaterial({color:0xffd983,roughness:.42});
  mesh(new T.SphereGeometry(.037,12,8),clasp,outfit,0,.79,.247);
  const parts=[hat,outfit].map(object=>({object,scale:object.scale.clone()}));
  const loader=new GLTFLoader(), capes=new Map();
  let fittedHat=null, hatLoading=false;
  let wearing=false;
  let active='santa', pending=false;
  let preferred=active;
  try{if(localStorage.getItem(CAPE_KEY)==='reindeer')preferred='reindeer';}catch{}
  const menu=document.querySelector('.village-chips');
  const picker=document.createElement('button');
  picker.id='winter-cape-picker';
  picker.type='button';
  picker.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Zm0 0c.6 2.1 1.9 3.2 4 3.2s3.4-1.1 4-3.2M12 10.5h.01M12 14h.01"/></svg>';
  const otherCape=()=>active==='santa'?'reindeer':'santa';
  function refresh(){
    hat.visible=wearing&&!fittedHat;
    if(fittedHat)fittedHat.visible=wearing;
    outfit.visible=wearing&&!capes.has(active);
    for(const [key,cape] of capes)cape.visible=wearing&&key===active;
    const label=`${CAPES[otherCape()].label}に着替える`;
    picker.setAttribute('aria-label',label);
    picker.title=label;
    picker.disabled=pending;
    if(wearing&&menu){if(!picker.isConnected)menu.append(picker);}
    else picker.remove();
  }
  async function loadHat(){
    const head=playerJoints.get('Head');
    if(!head||fittedHat||hatLoading)return;
    hatLoading=true;
    try{
      const {scene}=await loader.loadAsync(HAT_URL.href);
      const mount=new T.Group();
      mount.name='Piyo fitted Santa hat';
      // The hat is authored in Piyo's rest coordinates. Use the bind pose so
      // a head turn during loading cannot affect its seating.
      mount.matrix.copy(head.inverse);
      mount.matrixAutoUpdate=false;
      // Add volume above the white brim and seat it slightly lower so it
      // still cups the head after widening.
      const brimHeight=.83;
      scene.scale.set(1.065,1.17,1.06);
      scene.position.y=brimHeight*(1-scene.scale.y)-.012;
      mount.add(scene);
      head.bone.add(mount);
      fittedHat=mount;
      refresh();
    }catch(error){
      console.warn('Could not load Piyo hat',error);
    }finally{
      hatLoading=false;
    }
  }
  async function wearCape(key){
    if(pending)return;
    pending=true;refresh();
    try{
      if(!capes.has(key)){
        const url=new URL(`./assets/piyo-outfit/${CAPES[key].file}`,import.meta.url);
        const {scene}=await loader.loadAsync(url.href);
        capes.set(key,bindCape(scene,avatar,playerJoints,key));
      }
      active=preferred=key;
      try{localStorage.setItem(CAPE_KEY,key);}catch{}
    }catch(error){
      console.warn('Could not load Piyo cape',error);
    }finally{
      pending=false;refresh();
    }
  }
  picker.addEventListener('click',()=>wearCape(otherCape()));

  // A short pop when Piyo puts the clothes on.
  let pop=1;
  function show(on,animate=false){
    wearing=on;
    if(on&&animate)pop=0;
    refresh();
    if(on){
      loadHat();
      if(!capes.has(preferred))wearCape(preferred);
    }
  }
  function update(dt){
    if(pop>=1)return;
    pop=Math.min(1,pop+dt*2.2);
    const s=pop<1?Math.max(.01,1+Math.sin(pop*Math.PI)*.18-(1-pop)**2*.6):1;
    for(const {object,scale} of parts)object.scale.copy(scale).multiplyScalar(s);
  }
  show(false);
  return {show,update,wearing:()=>wearing};
}
