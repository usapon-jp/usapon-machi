import * as T from 'three';
import {prizes,choosePrize,strawberryHat} from './flight-prizes.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {lookById,wornId,saveWorn,isBare,saveBare,isHatOff,saveHatOff} from './wardrobe.js';

const HAT_URL=new URL('./assets/piyo-outfit/santa-hat-fitted.glb',import.meta.url);
const boneName=bone=>bone.name.replace(/^mixamorig:?/i,'');

const smoothstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Raise the cape's collar slightly so it hugs Piyo's face line (both walking and flying),
// and bake a soft, bell-curved morph target that gently drapes the front hem along the broom handle.
function fitCapeAndBroomDrape(cape,avatar,playerJoints,key){
  avatar.updateMatrixWorld(true);
  const body=avatar.parent;
  const invBody=new T.Matrix4().copy(body?body.matrixWorld:avatar.matrixWorld).invert();
  const cLean=Math.cos(.25),sLean=Math.sin(.25),tanPitch=Math.tan(.36);
  const isReindeer=key==='reindeer';
  const v=new T.Vector3(),p=new T.Vector3(),dp=new T.Vector3();
  cape.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const geo=mesh.geometry,pos=geo.getAttribute('position');
    if(!pos)return;
    const bodyM=new T.Matrix4().multiplyMatrices(invBody,mesh.matrixWorld);
    const dirInv=new T.Matrix4().copy(bodyM).invert();
    dirInv.elements[12]=dirInv.elements[13]=dirInv.elements[14]=0;
    const delta=new Float32Array(pos.count*3);
    const wandDelta=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i);
      p.copy(v).applyMatrix4(bodyM);
      // 1. Snug collar: lift upper rim slightly and draw it in toward the face line.
      // For reindeer, keep the front bow/pom-poms (z > 0.20) gentle so they stay round.
      const collarW=smoothstep(.45,.66,p.y)*(isReindeer?1-smoothstep(.20,.36,p.z)*.7:1);
      if(collarW>0){
        const cx=-p.x*collarW*.045,cy=collarW*(isReindeer?.042:.052),cz=-p.z*collarW*.045;
        dp.set(cx,cy,cz).applyMatrix4(dirInv);
        pos.setXYZ(i,v.x+dp.x,v.y+dp.y,v.z+dp.z);
        p.x+=cx;p.y+=cy;p.z+=cz;
      }
      // 2. Soft squishy drape along the broom handle (predicted in the forward-leaning ride pose).
      const ry=.45+(p.y-.45)*cLean-p.z*sLean;
      const rz=(p.y-.45)*sLean+p.z*cLean;
      let dxRide=0,dyRide=0,dzRide=0;
      if(isReindeer){
        // Reindeer cape is open in front with two round pom-poms sitting right above the broom:
        // keep the pom-poms (ry >= 0.27) untouched and gently lift only the lower hem to hug the broom.
        const wz=smoothstep(.08,.30,rz);
        const wx=Math.exp(-Math.pow(p.x/.20,2));
        const broomTop=.09+Math.max(0,rz)*tanPitch+.045;
        const neededLift=Math.max(0,broomTop-ry);
        const wy=1-smoothstep(.18,.27,ry);
        dyRide+=neededLift*wx*wz*wy*1.1;
        // Gently puff the brown front-side cloth over the forward-tucked wings so yellow wings stay inside.
        const wingX=smoothstep(.08,.18,Math.abs(p.x))*(1-smoothstep(.30,.44,Math.abs(p.x)));
        const wingY=smoothstep(.20,.32,ry)*(1-smoothstep(.48,.58,ry));
        const wingZ=smoothstep(.12,.24,rz)*(1-smoothstep(.46,.60,rz));
        const wc=wingX*wingY*wingZ;
        if(wc>0){
          dxRide+=Math.sign(p.x)*wc*.06;
          dzRide+=wc*.075;
        }
      }else{
        // Santa cape: trace the broom handle's top contour closely and smoothly without over-lifting.
        const wz=smoothstep(.08,.30,rz);
        const wx=Math.exp(-Math.pow(p.x/.22,2));
        const broomTop=.09+Math.max(0,rz)*tanPitch+.052;
        const hemBaseY=.135;
        const neededLift=Math.max(0,broomTop-hemBaseY);
        const wy=1-smoothstep(.24,.56,ry);
        const lift=neededLift*wx*wz*wy;
        dyRide+=lift;
        dzRide+=lift*.06*smoothstep(.12,.34,ry);
      }
      if(Math.abs(dxRide)>1e-4||Math.abs(dyRide)>1e-4||Math.abs(dzRide)>1e-4){
        // Rotate displacement back from leaned ride space to bind-pose body space.
        const dyBind=dyRide*cLean+dzRide*sLean;
        const dzBind=-dyRide*sLean+dzRide*cLean;
        dp.set(dxRide,dyBind,dzBind).applyMatrix4(dirInv);
        delta[i*3]=dp.x;delta[i*3+1]=dp.y;delta[i*3+2]=dp.z;
      }
      // 3. Soft slime-like drape wrapping smoothly outside the raised right wing (p.x < 0)
      // so the wing never pokes through the cape sleeve while the hem lifts gently for the wand.
      const wxWand=smoothstep(.22,.46,-p.x);
      if(wxWand>0){
        const wzSide=Math.exp(-Math.pow((p.z-.09)/.34,2));
        const wyCloth=smoothstep(.20,.34,p.y)*(1-smoothstep(.56,.67,p.y));
        const wyHem=1-smoothstep(.25,.46,p.y);
        const dxWand=-wxWand*wzSide*wyCloth*(isReindeer?.065:.088);
        const dyWand=wxWand*wzSide*wyHem*(isReindeer?.050:.055);
        const dzWand=wxWand*wzSide*wyCloth*(isReindeer?.045:.055);
        if(Math.abs(dxWand)>1e-4||Math.abs(dyWand)>1e-4||Math.abs(dzWand)>1e-4){
          dp.set(dxWand,dyWand,dzWand).applyMatrix4(dirInv);
          wandDelta[i*3]=dp.x;wandDelta[i*3+1]=dp.y;wandDelta[i*3+2]=dp.z;
        }
      }
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
    geo.morphAttributes.position=[new T.BufferAttribute(delta,3),new T.BufferAttribute(wandDelta,3)];
    geo.morphTargetsRelative=true;
    mesh.updateMorphTargets();
    mesh.morphTargetInfluences=[0,0];
  });
  // For the reindeer cape, fill the front chest V-gap up to the collar with matching warm white fur.
  if(isReindeer){
    const spine=playerJoints.get('Spine');
    if(spine){
      const fill=new T.Group();
      fill.name='Reindeer cape chest fur fill';
      const invAvatar=new T.Matrix4().copy(avatar.matrix).invert();
      fill.matrix.multiplyMatrices(spine.inverse,invAvatar);
      fill.matrixAutoUpdate=false;
      const furMat=new T.MeshStandardMaterial({color:0xf4ead8,roughness:.95});
      const bib=new T.Mesh(new T.SphereGeometry(.22,24,18),furMat);
      bib.scale.set(.95,.74,.58);
      bib.position.set(0,.48,.25);
      fill.add(bib);
      for(const sx of [-1,1]){
        const puff=new T.Mesh(new T.SphereGeometry(.14,18,14),furMat);
        puff.scale.set(.95,.78,1.10);
        puff.position.set(.135*sx,.47,.34);
        fill.add(puff);
      }
      const neckFill=new T.Mesh(new T.CylinderGeometry(.21,.24,.14,24),furMat);
      neckFill.scale.set(.96,1,.90);
      neckFill.position.set(0,.60,.13);
      fill.add(neckFill);
      fill.visible=false;
      spine.bone.add(fill);
      cape.userData.extras=[fill];
    }
  }
}

// Paint the cloth: {material name: colour}. The material is copied so the other looks keep theirs.
function tint(scene,colors){
  if(!colors)return;
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const paint=material=>{
      if(colors[material.name]===undefined)return material;
      const copy=material.clone();copy.color.set(colors[material.name]);return copy;
    };
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(paint):paint(mesh.material);
  });
}

function bindCape(scene,avatar,playerJoints,key){
  scene.updateMatrixWorld(true);
  const cape=new T.Group();
  cape.name=`Piyo look ${key}`;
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
  fitCapeAndBroomDrape(cape,avatar,playerJoints,key);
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
  const loader=new GLTFLoader(), looks=new Map(), failed=new Set();
  let fittedHat=null, hatPop=null, hatLoading=false, hatCloth=null, hatColor=null;
  let wearing=false;
  let active=wornId(), pending=false, bare=isBare(), hatOff=isHatOff();
  let pick=null;
  const menu=document.querySelector('.village-chips');
  const picker=document.createElement('button');
  picker.id='winter-cape-picker';
  picker.type='button';
  picker.setAttribute('aria-label','おきがえ');
  picker.title='おきがえ';
  picker.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Zm0 0c.6 2.1 1.9 3.2 4 3.2s3.4-1.1 4-3.2M12 10.5h.01M12 14h.01"/></svg>';
  const look=()=>lookById(active)??lookById('santa');
  // Nothing is worn until the hat and the clothes have both arrived (or failed), so the
  // fallback shapes never flash on screen while the GLBs are still loading.
  const ready=()=>(!!fittedHat||failed.has('hat'))&&(looks.has(active)||failed.has(active));
  // Reuse the same bind-pose mount as the tailor's head pieces. The prize does not
  // unequip the cape or change the saved Santa hat preference.
  let berry=null,loadingBerry=null;
  const berryOn=()=>prizes.wearHat&&!failed.has('berry');
  // お正月の村には、サンタぼうしを まだ もらっていない人も くる
  const hatPossible=()=>(bare||!!look().hat)&&(!window.VillageNewYear||window.VillageSeasons.owns('santa-outfit'));
  function loadBerry(){
    if(berry)return Promise.resolve(true);
    if(!loadingBerry)loadingBerry=strawberryHat().then(model=>{
      berry=mountOnBone(model,'Head');
      berry.mount.name='Piyo strawberry hat';
      failed.delete('berry');return true;
    }).catch(()=>{failed.add('berry');return false;})
      .finally(()=>{loadingBerry=null;refresh();});
    return loadingBerry;
  }
  async function setBerryHat(on){
    if(!prizes.hat||!hatPossible())return false;
    if(on&&!await loadBerry())return false;
    return hatPossible()&&choosePrize('wearHat',on);
  }
  addEventListener('village-prize-change',refresh);
  function refresh(){
    const on=wearing&&ready(), current=look();
    const showBerry=on&&hatPossible()&&berryOn();
    if(showBerry&&!berry)void loadBerry();
    if(berry)berry.mount.visible=showBerry;
    // The Santa hat comes with the look unless she took it off; with no clothes on it is her own choice.
    const hatOn=on&&!showBerry&&!hatOff&&hatPossible();
    hat.visible=hatOn&&!fittedHat;
    if(fittedHat)fittedHat.visible=hatOn;
    if(hatCloth)hatCloth.color.set(current.hatTint??hatColor);
    outfit.visible=on&&!bare&&!looks.has(active);
    for(const [key,parts] of looks)for(const object of parts.objects){
      const showIt=on&&!bare&&key===active;
      object.visible=showIt;
      for(const extra of object.userData.extras??[])extra.visible=showIt;
    }
    picker.disabled=pending;
    // Outfits now open from the unified Menu (もちもの) and the tailor fitting room, keeping the top bar clean.
    picker.remove();
  }
  async function loadHat(){
    const head=playerJoints.get('Head');
    if(!head){failed.add('hat');refresh();return;}
    if(fittedHat||hatLoading)return;
    hatLoading=true;
    try{
      const {scene}=await loader.loadAsync(HAT_URL.href);
      // The hat's red is shared with no one else, so the tailor's looks can recolour it.
      scene.traverse(mesh=>{if(mesh.isMesh&&mesh.material.name==='santa_red'){mesh.material=mesh.material.clone();hatCloth=mesh.material;}});
      hatColor=hatCloth?.color.clone();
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
  // A small hard piece (a headband, a hood, a scarf ...) made in Piyo's rest coordinates rides on one bone.
  function mountOnBone(scene,name){
    const head=playerJoints.get(name);
    if(!head)throw new Error(`Piyo has no ${name} bone`);
    const mount=new T.Group();
    mount.matrix.copy(head.inverse);
    mount.matrixAutoUpdate=false;
    scene.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(scene),center=box.getCenter(new T.Vector3());
    const pop=new T.Group();pop.position.set(center.x,box.min.y,center.z);
    const seat=new T.Group();seat.position.copy(pop.position).negate();
    seat.add(scene);pop.add(seat);mount.add(pop);
    mount.visible=false;
    head.bone.add(mount);
    return {mount,pop};
  }
  async function loadLook(key){
    const definition=lookById(key);
    if(!definition)throw new Error(`Unknown look ${key}`);
    const loaded={objects:[],pop:[],rigid:[]};
    if(definition.build){ // その場で形を作る服（バレンタインの舞踏会）
      let skin;avatar.traverse(o=>{if(o.isSkinnedMesh&&o.name==='piyo'||!skin&&o.isSkinnedMesh)skin=o;});
      loaded.objects.push(...await definition.build(skin));
      return loaded;
    }
    for(const part of definition.parts){
      const url=new URL(`./assets/piyo-outfit/${part.file}`,import.meta.url);
      const {scene}=await loader.loadAsync(url.href);
      tint(scene,definition.tint);
      if(part.mount==='head'||part.mount==='neck'){
        // A scarf turns with the body (Spine), not with the head.
        const {mount,pop}=mountOnBone(scene,part.mount==='head'?'Head':'Spine');
        loaded.objects.push(mount);loaded.rigid.push(pop);
        continue;
      }
      const cape=bindCape(scene,avatar,playerJoints,key);
      // A skinned cape ignores its own scale (attached bind mode), so the pop scales the
      // cloth in the bind pose instead: about the middle of its neckline.
      cape.traverse(mesh=>{
        if(!mesh.isSkinnedMesh)return;
        mesh.geometry.computeBoundingBox();
        const box=mesh.geometry.boundingBox,center=box.getCenter(new T.Vector3());
        loaded.pop.push({mesh,bind:mesh.bindMatrix.clone(),pivot:new T.Vector3(center.x,box.max.y,center.z)});
      });
      loaded.objects.push(cape);
      if(tuckApplied>0)applyTuck(cape,tuckApplied);
    }
    return loaded;
  }
  async function wear(key,{save=true,animate=false}={}){
    if(pending||!lookById(key))return false;
    pending=true;refresh();
    if(pop<1){pop=1;setPop(1,0);} // finish a pop still running on the clothes she takes off
    let ok=true;
    try{
      if(!looks.has(key)){looks.set(key,await loadLook(key));if(rideDrape>0)applyRideDrape(rideDrape);if(wandDrape>0)applyWandDrape(wandDrape);}
      failed.delete(key);
      active=key;
      // Startup preloading (save:false) keeps the saved undressed state; only choosing an outfit clears it.
      if(save){bare=false;saveWorn(key);saveBare(false);}
    }catch(error){
      console.warn('Could not load Piyo look',key,error);
      ok=false;
      failed.add(key);
      // The first look failed: fall back to the hand-made cape rather than wearing nothing.
      if(!looks.has(active))failed.add(active);
    }finally{
      pending=false;refresh();
    }
    if(ok&&animate&&wearing)popWaiting=true;
    return ok;
  }
  picker.addEventListener('click',()=>pick?.());
  // Take the clothes off (the saved look stays, so putting them on again is one tap), and the hat on its own.
  function setBare(on){
    if(bare===on)return;
    bare=on;saveBare(on);
    if(!on&&wearing)popWaiting=true;
    refresh();
  }
  function setHat(on){
    if(on&&prizes.wearHat&&!choosePrize('wearHat',false))return false;
    if(hatOff===!on)return true;
    hatOff=!on;saveHatOff(hatOff);
    refresh();return true;
  }

  // A short pop when Piyo puts the clothes on: the clothes grow out of her with a little
  // overshoot and Piyo herself bounces once. It waits until the clothes have loaded.
  const avatarScale=avatar.scale.clone();
  const popScale=new T.Matrix4();
  let pop=1, popWaiting=false;
  function setPop(s,b){
    for(const {object,scale} of parts)object.scale.copy(scale).multiplyScalar(s);
    hatPop?.scale.setScalar(s);
    berry?.pop.scale.setScalar(s);
    const current=looks.get(active);
    for(const group of current?.rigid??[])group.scale.setScalar(s);
    for(const {mesh,bind,pivot} of current?.pop??[]){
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
  // so the cloth stays out of the stick. Riding the broom: move both arms' weights to Spine and softly drape over the handle.
  let tuckGoal=0,tuck=0,tuckApplied=0,tuckBoth=false,tuckDirty=false;
  let rideGoal=0,rideDrape=0,rideVel=0;
  let wandGoal=0,wandDrape=0,wandVel=0;
  const allObjects=()=>[...looks.values()].flatMap(parts=>parts.objects);
  function applyTuck(cape,amount){
    cape.traverse(mesh=>{
      if(!mesh.isSkinnedMesh)return;
      const geo=mesh.geometry,index=geo.getAttribute('skinIndex'),weight=geo.getAttribute('skinWeight');
      if(!index||!weight)return;
      const names=mesh.skeleton.bones.map(boneName),spine=names.indexOf('Spine');
      const arms=(tuckBoth?['LeftArm','RightArm']:['RightArm']).map(n=>names.indexOf(n)).filter(i=>i>=0);
      if(!arms.length||spine<0)return;
      if(!geo.userData.tuckBase)geo.userData.tuckBase=Float32Array.from(weight.array);
      const base=geo.userData.tuckBase,keep=Math.max(0,1-amount*(tuckBoth?1:.75));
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
  function applyRideDrape(value){
    const w=Math.max(0,value);
    for(const object of allObjects())object.traverse(mesh=>{
      if(mesh.isSkinnedMesh&&mesh.morphTargetInfluences&&mesh.morphTargetInfluences.length)mesh.morphTargetInfluences[0]=w;
    });
  }
  function applyWandDrape(value){
    const w=Math.max(0,value);
    for(const object of allObjects())object.traverse(mesh=>{
      if(mesh.isSkinnedMesh&&mesh.morphTargetInfluences&&mesh.morphTargetInfluences.length>1)mesh.morphTargetInfluences[1]=w;
    });
  }
  function update(dt){
    if(tuck!==tuckGoal||tuckDirty){
      tuckDirty=false;
      tuck+=(tuckGoal-tuck)*Math.min(1,dt*8);
      if(Math.abs(tuck-tuckGoal)<.01)tuck=tuckGoal;
      if(Math.abs(tuck-tuckApplied)>.02||tuck===tuckGoal){tuckApplied=tuck;for(const object of allObjects())applyTuck(object,tuck);}
    }
    if(Math.abs(rideGoal-rideDrape)>1e-3||Math.abs(rideVel)>1e-3){
      const step=Math.min(dt,.04);
      rideVel+=((rideGoal-rideDrape)*120-rideVel*14)*step;
      rideDrape+=rideVel*step;
      if(Math.abs(rideGoal-rideDrape)<.002&&Math.abs(rideVel)<.005){rideDrape=rideGoal;rideVel=0;}
      applyRideDrape(rideDrape);
    }
    if(Math.abs(wandGoal-wandDrape)>1e-3||Math.abs(wandVel)>1e-3){
      const step=Math.min(dt,.04);
      wandVel+=((wandGoal-wandDrape)*120-wandVel*14)*step;
      wandDrape+=wandVel*step;
      if(Math.abs(wandGoal-wandDrape)<.002&&Math.abs(wandVel)<.005){wandDrape=wandGoal;wandVel=0;}
      applyWandDrape(wandDrape);
    }
    if(popWaiting&&ready()){popWaiting=false;pop=0;}
    if(pop>=1)return;
    pop=Math.min(1,pop+dt*2.2);
    if(pop>=1){setPop(1,0);return;}
    const s=Math.max(.01,1+Math.sin(pop*Math.PI)*.18-(1-pop)**2*.6);
    setPop(s,Math.sin(pop*Math.PI)*.07);
  }
  // Load the hat and the cape Piyo will wear (hidden) right away, so they are ready for the
  // "ぽんっ！" in the tree plaza. Other looks load when she first puts them on.
  loadHat();
  wear(active,{save:false});
  show(false);
  return {show,update,wearing:()=>wearing,clothed:()=>wearing&&!bare,bare:()=>bare,setBare,hatOn:()=>!hatOff&&!berryOn(),setHat,hatPossible,berryOn,setBerryHat,wear,current:()=>active,busy:()=>pending,onPick:fn=>{pick=fn;},ride:amount=>{rideGoal=amount;},wand:amount=>{wandGoal=amount;},tuck:(amount,both=false)=>{tuckGoal=amount;if(both!==tuckBoth){tuckBoth=both;tuckDirty=true;}}};
}
