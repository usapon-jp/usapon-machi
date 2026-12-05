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
  // The hand-made hat and cape above are only a fallback when a GLB cannot be loaded.
  const parts=[hat,outfit].map(object=>({object,scale:object.scale.clone()}));
  const loader=new GLTFLoader(), capes=new Map(), failed=new Set();
  let fittedHat=null, hatPop=null, hatLoading=false;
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
  // Nothing is worn until the hat and the first cape have both arrived (or failed), so the
  // fallback shapes never flash on screen while the GLBs are still loading.
  const ready=()=>(!!fittedHat||failed.has('hat'))&&(capes.has(active)||failed.has(active));
  function refresh(){
    const on=wearing&&ready();
    hat.visible=on&&!fittedHat;
    if(fittedHat)fittedHat.visible=on;
    outfit.visible=on&&!capes.has(active);
    for(const [key,cape] of capes)cape.visible=on&&key===active;
    const label=`${CAPES[otherCape()].label}に着替える`;
    picker.setAttribute('aria-label',label);
    picker.title=label;
    picker.disabled=pending;
    if(wearing&&menu){if(!picker.isConnected)menu.append(picker);}
    else picker.remove();
  }
  async function loadHat(){
    const head=playerJoints.get('Head');
    if(!head){failed.add('hat');refresh();return;}
    if(fittedHat||hatLoading)return;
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
      // The pop scales the hat about the middle of its brim, so it grows out of Piyo's head.
      scene.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(scene),center=box.getCenter(new T.Vector3());
      hatPop=new T.Group();
      hatPop.position.set(center.x,box.min.y,center.z);
      const seat=new T.Group();
      seat.position.copy(hatPop.position).negate();
      seat.add(scene);hatPop.add(seat);mount.add(hatPop);
      head.bone.add(mount);
      fittedHat=mount;
    }catch(error){
      console.warn('Could not load Piyo hat',error);
      failed.add('hat');
    }finally{
      hatLoading=false;refresh();
    }
  }
  async function wearCape(key,save=true){
    if(pending)return;
    pending=true;refresh();
    try{
      if(!capes.has(key)){
        const url=new URL(`./assets/piyo-outfit/${CAPES[key].file}`,import.meta.url);
        const {scene}=await loader.loadAsync(url.href);
        const cape=bindCape(scene,avatar,playerJoints,key);
        // A skinned cape ignores its own scale (attached bind mode), so the pop scales the
        // cloth in the bind pose instead: about the middle of its neckline.
        cape.userData.pop=[];
        cape.traverse(mesh=>{
          if(!mesh.isSkinnedMesh)return;
          mesh.geometry.computeBoundingBox();
          const box=mesh.geometry.boundingBox,center=box.getCenter(new T.Vector3());
          cape.userData.pop.push({mesh,bind:mesh.bindMatrix.clone(),pivot:new T.Vector3(center.x,box.max.y,center.z)});
        });
        capes.set(key,cape);
      }
      failed.delete(key);
      active=preferred=key;
      if(save)try{localStorage.setItem(CAPE_KEY,key);}catch{}
    }catch(error){
      console.warn('Could not load Piyo cape',error);
      failed.add(key);
      // The first cape failed: fall back to the hand-made one rather than wearing nothing.
      if(!capes.has(active))failed.add(active);
    }finally{
      pending=false;refresh();
    }
  }
  picker.addEventListener('click',()=>wearCape(otherCape()));

  // A short pop when Piyo puts the clothes on: the clothes grow out of her with a little
  // overshoot and Piyo herself bounces once. It waits until the clothes have loaded.
  const avatarScale=avatar.scale.clone();
  const popScale=new T.Matrix4();
  let pop=1, popWaiting=false;
  function setPop(s,b){
    for(const {object,scale} of parts)object.scale.copy(scale).multiplyScalar(s);
    hatPop?.scale.setScalar(s);
    for(const cape of capes.values())for(const {mesh,bind,pivot} of cape.userData.pop){
      // bind * translate(pivot) * scale(s) * translate(-pivot)
      popScale.makeScale(s,s,s).setPosition(pivot.x*(1-s),pivot.y*(1-s),pivot.z*(1-s));
      mesh.bindMatrix.multiplyMatrices(bind,popScale);
    }
    avatar.scale.set(avatarScale.x*(1-b*.5),avatarScale.y*(1+b),avatarScale.z*(1-b*.5));
  }
  function show(on,animate=false){
    wearing=on;
    if(!on){popWaiting=false;if(pop<1){pop=1;setPop(1,0);}}
    else if(animate)popWaiting=true;
    refresh();
  }
  // Holding the stick: roll the cape's right flap up and back by letting the right wing pull the cloth less,
  // so the cloth stays out of the stick. amount 0..1, eased in update().
  let tuckGoal=0,tuck=0,tuckApplied=0,tuckBoth=false,tuckDirty=false;
  function applyTuck(cape,amount){
    cape.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return;
      const geo=mesh.geometry,index=geo.getAttribute('skinIndex'),weight=geo.getAttribute('skinWeight');
      if(!index||!weight)return;
      const names=mesh.skeleton.bones.map(boneName),spine=names.indexOf('Spine');
      const arms=(tuckBoth?['LeftArm','RightArm']:['RightArm']).map(n=>names.indexOf(n)).filter(i=>i>=0);
      if(!arms.length||spine<0)return;
      if(!geo.userData.tuckBase)geo.userData.tuckBase=Float32Array.from(weight.array);
      const base=geo.userData.tuckBase,keep=1-amount*.75;
      for(let v=0;v<weight.count;v++){
        let moved=0,spineSlot=-1;
        for(let k=0;k<4;k++){
          const w=base[v*4+k],id=index.getComponent(v,k);
          weight.array[v*4+k]=w;
          if(id===spine)spineSlot=k;
          else if(arms.includes(id)&&w>0){weight.array[v*4+k]=w*keep;moved+=w*(1-keep);}
        }
        if(moved>0){
          if(spineSlot<0){for(let k=0;k<4;k++){if(weight.array[v*4+k]<=1e-4&&!arms.includes(index.getComponent(v,k))){spineSlot=k;index.setComponent(v,k,spine);break;}}}
          if(spineSlot>=0)weight.array[v*4+spineSlot]+=moved;
          else for(let k=0;k<4;k++)if(arms.includes(index.getComponent(v,k)))weight.array[v*4+k]+=moved;
        }
      }
      weight.needsUpdate=true;index.needsUpdate=true;
    });
  }
  function update(dt){
    if(tuck!==tuckGoal||tuckDirty){
      tuckDirty=false;
      tuck+=(tuckGoal-tuck)*Math.min(1,dt*8);
      if(Math.abs(tuck-tuckGoal)<.01)tuck=tuckGoal;
      if(Math.abs(tuck-tuckApplied)>.02||tuck===tuckGoal){tuckApplied=tuck;for(const cape of capes.values())applyTuck(cape,tuck);}
    }
    if(popWaiting&&ready()){popWaiting=false;pop=0;}
    if(pop>=1)return;
    pop=Math.min(1,pop+dt*2.2);
    if(pop>=1){setPop(1,0);return;}
    const s=Math.max(.01,1+Math.sin(pop*Math.PI)*.18-(1-pop)**2*.6);
    setPop(s,Math.sin(pop*Math.PI)*.07);
  }
  // Load the hat and the cape Piyo will wear (hidden) right away, so they are ready for the
  // "ぽんっ！" in the tree plaza. The reindeer cape still loads when she switches to it.
  loadHat();
  wearCape(preferred,false);
  show(false);
  return {show,update,wearing:()=>wearing,tuck:(amount,both=false)=>{tuckGoal=amount;if(both!==tuckBoth){tuckBoth=both;tuckDirty=true;}}};
}
