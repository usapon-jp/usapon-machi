import * as T from 'three';
import {makeFootPlant} from './foot-plant.js?v=short-steps-1';
import { buildPlayer, buildTown } from './town.js';
import { createHud } from './hud.js';
import { moveOnGround } from './ground-movement.js';
import { createCameraRig } from './camera-rig.js?v=winter-camera-20261213';
import { createAlbum } from './album.js?v=christmas-present-2';
import {prizes,choosePrize,saveWarning} from './flight-prizes.js';
import { createPostcards } from './postcards.js';
import { createPhoto } from './photo.js';
import { createCamEffects } from './cam-effects.js';
import {createSantaOutfit} from './piyo-santa-outfit.js?v=christmas-present-2';
import {createWardrobeUI} from './wardrobe-ui.js?v=christmas-present-3';
import {createChristmasSeason,GIFT_URL} from './christmas-season.js?v=christmas-present-3';
import {createIconTutorial} from './icon-tutorial.js';
import {createMissions} from './missions.js';
import {createSantaParty} from './strawberry-event.js';
import {santaDestinations} from './santa-destinations.js';
import {createHintTrail} from './hint-trail.js';
import {buildTailorShop, nearTailorDoor, tailorExit, tailorHouse} from './tailor-shop.js';
import {createChristmasPictures} from './christmas-pictures.js?v=christmas-present-2';
import {createLoginBonus} from './login-bonus.js';
import {createTreePresents} from './tree-presents.js?v=christmas-present-6';
import {createNewYear} from './shogatsu/village.js';
import {createValentine} from './valentine/village.js';
import {createBenchSit} from './bench-sit.js';
import {createLookBack} from './shogatsu/look-back.js';
import {
  bounds, bridge, canWalk, castle, clamp, court, groundHeight, houses, inHouse, northFir,
  paths, riverZ, shrineHill, spawn, squares, tree, upperTerrace, viewpoints
} from './layout.js';

const $ = selector => document.querySelector(selector);
const canvas=$('#view'), status=$('#status'), place=$('#place'), help=$('#help');
const coarse=matchMedia('(pointer: coarse)').matches;
// Piyo here against the Halloween village Piyo, measured eye height to feet (the witch hat makes hers look taller,
// but her body is smaller): walking speeds and the hop are scaled by this so both villages look the same on screen.
const HALLOWEEN_SCALE=1.18;
const TAILOR_PLAYER_SCALE=.57;
// お正月の村（shogatsu/mode.js）。クリスマスの村では undefined
const NEW_YEAR=window.VillageNewYear;
// バレンタインの村（valentine/mode.js）も、クリスマスのあとの村として お正月と同じ道を とおる
const VALENTINE=NEW_YEAR?.season==='valentine';

async function play() {
  const renderer=new T.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(64,1,.12,190);
  const map=makeMap();
  const hud=createHud({coarse});
  const viewButton=$('#viewpoint');
  let nearView=null;
  // Phones start sharp (the Halloween village uses 1.6) and step down one notch at a time only when walking stays slow.
  const RES_STEPS=coarse?[1.5,1.3,1.15]:[1.75];
  let resStep=0,resCap=RES_STEPS[0],mapTimer=0,perfQuiet=0,perfAvg=1/60;
  const [town,{player,body,groundedY}]=await Promise.all([buildTown(scene,coarse),buildPlayer(scene)]);
  const {walkHeight}=town;
  const tailorButton=$('#tailor-action'), tailorFade=$('#tailor-fade');
  let tailor=null, inTailor=false, tailorTransition=false;
  const currentScene=()=>inTailor?tailor.scene:scene;
  const currentGround=(x,z)=>inTailor?0:groundHeight(x,z);
  const currentWalk=(x,z)=>inTailor?0:walkHeight(x,z);
  player.position.set(spawn.x,walkHeight(spawn.x,spawn.z),spawn.z);
  player.rotation.y=Math.PI-.18;
  const angleWrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
  const horizontal=new T.Vector2(), velocity=new T.Vector2();
  // Hand-driven pose from the Halloween village (same Meshy skeleton): bones turn about Piyo's own axes.
  const bones={};
  {
    const bodyQ=new T.Quaternion(),parentQ=new T.Quaternion();
    body.updateMatrixWorld(true);body.getWorldQuaternion(bodyQ);bodyQ.invert();
    body.traverse(o=>{
      if(!o.isBone)return;
      o.parent.getWorldQuaternion(parentQ);
      const pq=bodyQ.clone().multiply(parentQ);
      bones[o.name.replace(/^mixamorig:?/,'')]={b:o,q:o.quaternion.clone(),pq,pqi:pq.clone().invert(),p0:o.position.clone()};
    });
  }
  // Straddling the handle: a groove is pressed up into the underside of the body (a morph target that is
  // blended in while riding), so the handle passes through the crotch instead of through the belly.
  const DENT={depth:.14,half:.16,reach:.2,on:null,mesh:null};
  function buildDent(){
    let mesh=null;body.traverse(o=>{if(o.isSkinnedMesh&&o.name==='piyo')mesh=o;});
    if(!mesh)return;
    const geo=mesh.geometry,pos=geo.attributes.position,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight;
    const names=mesh.skeleton.bones.map(b=>b.name.replace(/^mixamorig:?/,''));
    const core=new Set(['Hips','Spine']);
    const isCore=i=>{let w=0;for(let k=0;k<4;k++)if(core.has(names[si.getComponent(i,k)]))w+=sw.getComponent(i,k);return w>.85;};
    let minY=1e9;for(let i=0;i<pos.count;i++)if(isCore(i)&&Math.abs(pos.getX(i))<.1)minY=Math.min(minY,pos.getY(i));
    const delta=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      if(!isCore(i))continue;
      const x=Math.abs(pos.getX(i)),y=pos.getY(i);
      if(x>=DENT.half||y>=minY+DENT.reach)continue;
      const fx=Math.cos(x/DENT.half*Math.PI/2),fy=1-(y-minY)/DENT.reach;
      delta[i*3+1]=DENT.depth*fx*fx*fy*fy;
    }
    geo.morphAttributes.position=[new T.BufferAttribute(delta,3)];
    geo.morphTargetsRelative=true;
    mesh.morphTargetInfluences=[0];mesh.morphTargetDictionary={dent:0};
    DENT.mesh=mesh;DENT.minY=minY;
  }
  buildDent();
  const turn=new T.Quaternion(),axis=new T.Vector3();
  function pose(name,ax,angle){
    const o=bones[name];if(!o)return;
    axis.set(ax===0?1:0,ax===1?1:0,ax===2?1:0);turn.setFromAxisAngle(axis,angle);
    o.b.quaternion.copy(o.pqi).multiply(turn).multiply(o.pq).multiply(o.q);
  }
  // Several axes at once (x, then y, then z about Piyo's own axes), for the broom pose.
  const euler=new T.Euler();
  const roll=new T.Quaternion(),fwd=new T.Vector3(0,0,1);
  function poseXYZ(name,x,y,z,r=0){
    const o=bones[name];if(!o)return;
    turn.setFromEuler(euler.set(x,y,z));
    if(r)turn.premultiply(roll.setFromAxisAngle(fwd,r)); // turn the whole wing about her forward axis, root fixed
    o.b.quaternion.copy(o.pqi).multiply(turn).multiply(o.pq).multiply(o.q);
  }
  // On the broom: sit almost upright with the handle in the small groove under her body (DENT), the feet
  // hanging from the body on both sides of the handle and the wings in their own shape along her sides,
  // tips turned forward and down toward the handle like the reference sheet. Only bone rotations: moving the shoulder or hip bones
  // stretched the wings and pulled the feet off the body (ride = 0..1 blends it in).
  const BROOM_POSE={hips:.1,lean:.15,head:-.15,armX:-.34,armY:-1.78,armZ:.2,armRoll:-1.05,leg:-.2,legOut:-.1};
  // wand-magic.js already offsets stick.position.y = GRIP (0.2), so `wand` origin is the wing-tip grip pivot.
  const WAND_ARM={tuck:.85,push:.06,pitch:-.45,raise:.22,len:.27,grip:.01,rest:new T.Vector3(-.85,-.45,.2).normalize(),dir:new T.Vector3(-.32,1,.35).normalize()};
  let wandArmW=0;
  // The rig has no hand bone (same as the Halloween village): the stick sits at the tip of the short right wing.
  const wq1=new T.Quaternion(),wq2=new T.Quaternion(),wq3=new T.Quaternion(),wv=new T.Vector3(),wd=new T.Vector3();
  function placeWand(){
    const hand=season.wandHand,o=bones.RightArm;
    hand.on=!!o&&wandArmW>.02&&season.wandHeld();
    if(!hand.on)return;
    player.updateMatrixWorld(true);
    wq1.copy(o.pq).multiply(o.b.quaternion).multiply(wq2.copy(o.q).invert()).multiply(o.pqi);
    body.getWorldQuaternion(wq3);
    o.b.getWorldPosition(wv);
    wd.copy(WAND_ARM.rest).applyQuaternion(wq1).applyQuaternion(wq3).multiplyScalar(WAND_ARM.len).add(wv);
    wd.addScaledVector(wv.copy(WAND_ARM.dir).applyQuaternion(wq3).normalize(),WAND_ARM.grip+(outfit.clothed()?WAND_ARM.push:0));
    player.worldToLocal(wd);
    hand.x=wd.x;hand.y=wd.y;hand.z=wd.z;
    player.getWorldQuaternion(wq1).invert();
    wv.copy(WAND_ARM.dir).applyQuaternion(wq3).applyQuaternion(wq1);
    hand.dx=wv.x;hand.dy=wv.y;hand.dz=wv.z;
  }
  // On the broom the wing roots slide forward and down along the body (body space, z is forward),
  // so the wing tips reach the handle from both sides.
  const RIDE_ARM={x:.06,y:-.03,z:.08};
  const shoulder=new T.Vector3();
  function moveShoulders(r){
    for(const [name,side] of [['LeftArm',1],['RightArm',-1]]){
      const o=bones[name];if(!o)continue;
      shoulder.set(-side*RIDE_ARM.x*r,RIDE_ARM.y*r,RIDE_ARM.z*r).applyQuaternion(o.pqi);
      o.b.position.copy(o.p0).add(shoulder);
    }
  }
  let stride=0;
  let walkPhase=Math.PI/2, walkBlend=0, walkFeetDirty=false;
  const walkFeet=makeFootPlant(T,player,bones);
  function walkPose(dt,mode,phase,t,wave,ride=0,wandArm=0){
    stride+=((mode==='walk'?1:mode==='run'?1.35:0)-stride)*Math.min(1,dt*10);
    const mv=stride*(1-ride),air=mode==='air',sp=Math.sin(phase),sp2=sp; // wings swing once per step pair (the step rhythm is quicker than in the Halloween village)
    const B=BROOM_POSE,r=ride,w=1-ride,ar=outfit.clothed()?0:r; // wings rest naturally inside the cape when dressed so they never poke through
    moveShoulders(ar);
    if(DENT.mesh)DENT.mesh.morphTargetInfluences[0]=r;
    poseXYZ('Hips',r*B.hips,0,sp*.07*mv);poseXYZ('Spine',r*B.lean,0,-sp*.05*mv);poseXYZ('Head',r*B.head,0,sp*.06*mv);
    // A cape amplifies wing motion. Keep its walking swing close to the body.
    const wingStride=mv*(outfit.clothed()?.33:1);
    const la=air?.95+Math.sin(t*14)*.25:.08+Math.sin(t*2.2)*.04+wingStride*(.35+.35*sp2);
    const ra=air?.95+Math.sin(t*14+1)*.25:.08+Math.sin(t*2.2+1.5)*.04+wingStride*(.35-.35*sp2);
    poseXYZ('LeftArm',ar*B.armX,ar*B.armY,la*w+ar*B.armZ,ar*B.armRoll);
    const rx=ar*B.armX,rz=-ra*(1-wave)*w-ar*B.armZ*(1-wave),k=wandArm*(1-wave)*(1-r);
    // holding the stick: the right wing lifts forward and out, the stick sits at its tip
    poseXYZ('RightArm',rx+(WAND_ARM.pitch-rx)*k,-ar*B.armY*(1-wave),rz+(-WAND_ARM.raise-rz)*k,-ar*B.armRoll*(1-wave));
    const swing=T.MathUtils.lerp(sp*.62*mv,-Math.cos(walkPhase)*.57*mv,walkBlend);
    poseXYZ('LeftUpLeg',(air?.5:swing)*w+r*B.leg,0,r*B.legOut);poseXYZ('RightUpLeg',(air?-.3:-swing)*w+r*B.leg,0,-r*B.legOut);
  }
  const arm=bones.RightArm?{bone:bones.RightArm.b}:null;
  let bob=0,jumpY=0,jumpV=0,wave=0,ride=0;
  let flightGround=null;
  const WAVE={axis:'z',amt:-1.25}; // RightArm: z- lifts it outwards (checked by eye)

  // camera: the town's own blockers (ground and banks, the big tree, houses, the north wall)
  const isBlocked=(x,y,z,housePad=.16)=>inTailor?y<.25||!tailor.cameraClear(x,y,z):y<groundHeight(x,z)+.55||
    treeBlocks(x,y,z)||
    houses.some(a=>inHouse(x,z,a,housePad)&&y<groundHeight(a.x,a.z)+a.h+1.8)||
    (z>-42.1&&z<-40.1&& (Math.abs(x)>1.85 || y>8.0))||
    firBlocks(x,y,z,housePad);
  // The plaza tree is a cone: as wide as its planter at the bottom, narrowing to the star. Treating it as a
  // tall cylinder pulled the walking camera right in to Piyo whenever the tree was anywhere behind her.
  // (Grown after the last Santa, it is 1.2 times bigger: tree-celebration.js.)
  let treeGrow=1,treeGrowAt=-1e9;
  function treeBlocks(x,y,z){
    const now=performance.now();
    if(now-treeGrowAt>1000){treeGrowAt=now;treeGrow=window.VillageSeasons?.owns?.('tree-grown')?1.2:1;}
    const grow=treeGrow,foot=groundHeight(tree.x,tree.z);
    const h=y-foot-tree.planterHeight,top=(tree.height-tree.sink)*grow;
    if(VALENTINE)return y>foot-.2&&h<7.4&&Math.hypot(x-tree.x,z-tree.z)<(h<0?tree.radius+.28:h<1.8?2.45:h<3.3?1.95:h<4.6?1.5:1.1); // 4だんケーキ（valentine/big-cake.js）
    if(NEW_YEAR)return y>foot-.2&&h<7.8&&Math.hypot(x-tree.x,z-tree.z)<(h<0?tree.radius+.28:1.7); // 大門松は つつ形
    if(y<foot-.2||h>top)return false;
    const r=h<0?tree.radius+.28:Math.max(.35,(tree.radius+.45)*grow*(1-h/top));
    return Math.hypot(x-tree.x,z-tree.z)<r;
  }
  // the big fir by the north gate (a cone of branches over a short trunk): keeps the cameras out of it.
  // The follow camera passes a bigger pad (its branches reach past the simple cone).
  function firBlocks(x,y,z,pad=.16){
    const h=y-groundHeight(northFir.x,northFir.z),d=Math.hypot(x-northFir.x,z-northFir.z),extra=Math.max(0,pad-.16)*1.3;
    return h<6+extra&&d<(h<1?.5:2.7*Math.max(0,1-(h-1)/5.2))+.3+extra;
  }
  const rig=createCameraRig({camera,canvas,player,body,isBlocked,groundHeight:currentGround,
    walkHeight:currentWalk,blocked:()=>hud.anyModal()||tailorTransition,coarse});

  function faceTownFromGate(){
    rig.yaw=.40;
    rig.pitch=.22;
    rig.dist=4.6;

  }

  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,resCap));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=rig.wantedFov(w/h);
    camera.updateProjectionMatrix();
  }
  function leaveView(){
    if(!rig.eyeView)return;
    rig.leaveView();
    viewButton.textContent='景色を見る';
    viewButton.removeAttribute('aria-pressed');
    size();
  }
  viewButton.addEventListener('click',()=>{
    if(rig.eyeView){leaveView();return;}
    if(!nearView)return;
    rig.enterView(nearView);
    velocity.set(0,0);
    viewButton.textContent='散策に戻る';
    viewButton.setAttribute('aria-pressed','true');
    size();
  });
  addEventListener('resize',size);
  size();

  const album=createAlbum(hud);
  const photo=createPhoto({renderer,scene,currentScene,camera,rig,hud,album,coarse,resize:size,beforeLeave:leaveView});
  const fx=createCamEffects({scene,camera,rig,player,toast:hud.toast,shoot:photo.shoot,live:()=>!hud.anyModal()});
  photo.setFx(fx);
  const outfit=createSantaOutfit(body);
  const wardrobe=createWardrobeUI({hud,outfit});
  const hintTrail=createHintTrail({scene,walkHeight});
  const hintButton=$('#hint-button'), menuButton=$('#bag-button');
  const hintBox=$('#hint-box'), hintArrow=$('#hint-arrow'), hintText=$('#hint-text');
  let hintUntil=0, hintTarget=null;
  function showHintBanner(text,target,ms=8500){
    hintText.textContent=text;
    hintTarget=target??null;
    hintBox.classList.toggle('no-arrow',!hintTarget);
    hintUntil=performance.now()+ms;
    hintBox.classList.add('on');
  }
  function clearHint(){
    hintUntil=0;hintTarget=null;
    hintBox.classList.remove('on');
    hintTrail.clear();
  }
  const markMenuNew=()=>menuButton.classList.add('has-badge');
  // ひかりのたね: 5 trial seeds with the stick (the first letter), then 2 more for each other Santa taken home,
  // and 2 for each やってみよう that gives seeds (missions.js).
  let missions=null,newYear=null,lookBack=null,benchSit=null;
  const seedTotal=()=>NEW_YEAR?35:3+2*santaDestinations.filter(definition=>town.letterDoors.has(definition.houseId??definition.id)&&
    (definition.id==='letter'?window.VillageSeasons.owns('letter-found'):window.VillageSeasons.owns('santa-letter-'+definition.id))).length+
    (missions?.seeds()??0);
  const season=createChristmasSeason({scene,camera,player,walkHeight,hud,outfit,closet:wardrobe,letterDoor:town.letterDoor,fir:town.fir,seedTotal,
    inTailor:()=>inTailor,
    tailorOpen:()=>pictures.reveal('tailor-open'), // the 営業中 sign pops up as the coin scene ends (M2)
    otherSantas:()=>santa.inspect().santas.filter(other=>other.visible).map(other=>other.actor),
    actionBlocked:()=>santa.talkVisible()||!tailorButton.hidden,
    onUnlock:markMenuNew,
    canInteract:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&!hud.anyModal()&&!santa.busy()});
  const santaPlaces=santaDestinations.filter(definition=>town.letterDoors.has(definition.houseId??definition.id));
  // お正月は 町で まつサンタは いない。もらった はがきは そのまま見られる
  const santaList=NEW_YEAR?[]:santaPlaces;
  const santaHome=NEW_YEAR?id=>NEW_YEAR.real.owns(id==='letter'?'letter-found':'santa-letter-'+id):
    id=>id==='letter'?season.delivered():window.VillageSeasons.owns('santa-letter-'+id);
  // When every Santa is home, the last one gives Piyo the broom (christmas-season.js).
  window.SantaLetters={total:()=>santaList.length,done:()=>santaList.filter(definition=>santaHome(definition.id)).length};
  const canReplayEnding=()=>NEW_YEAR?NEW_YEAR.real.owns('tree-grown')||NEW_YEAR.real.owns('ending-seen'):season.canReplayEnding();
  const checkAllHome=(wait=0)=>{if(santaList.every(definition=>santaHome(definition.id)))season.allSantasHome(wait);};
  const postcards=createPostcards({hud,definitions:santaPlaces,isHome:santaHome,
    canAnnounce:()=>!rig.camMode&&!santa.active()&&!season.meeting.active(),
    canReplayEnding,
    onReplayEnding:()=>season.replayEnding(),
    canOpen:()=>!rig.camMode&&!santa.busy()&&!season.meeting.active()&&!season.teaching()});
  const pictures=createChristmasPictures({scene,definitions:santaList,walkHeight,isHome:santaHome,
    shopOpen:()=>window.VillageSeasons.owns('coins-told')});
  const santa=createSantaParty({scene,camera,player,walkHeight,doors:town.letterDoors,hud,
    cameraClear:(x,y,z,pad=.3)=>!isBlocked(x,y,z,pad),
    definitions:santaList,
    canInteract:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&!season.meeting.active()&&!season.teaching(), // no other Santa during the stick lesson
    completed:santaHome,
    canMeet:season.canMeet,
    onSign:id=>pictures.reveal(id),
    onEscortStart:info=>{
      const text=info.isFirst?'ツリーの むこう側、\nキラキラ光る 緑のドアへ':info.hint;
      showHintBanner(text,info.doorPos,info.isFirst?7500:5000);
      if(info.isFirst)hintTrail.show(player.position,info.doorPos,{duration:10.5,beacon:true});
    },
    onDelivered:(id,farewell)=>{
      clearHint();
      pictures.reveal(id); // when the scene was skipped before the sign popped
      postcards.give(id); // お礼の はがき (postcards.js)
      if(id==='letter'){season.deliver(farewell);season.letterHome();checkAllHome();return;}
      const saved=window.VillageSeasons.grant('santa-letter-'+id);
      if(farewell)hud.toast(farewell,3200);
      if(!saved)setTimeout(()=>hud.toast('このブラウザでは進み具合を保存できませんでした'),3300);
      season.letterHome(); // the 2nd letter opens coins (movie M2)
      checkAllHome(farewell?3.4:0); // the broom talk waits until the goodbye bubble is gone
    },
    refreshCamera:yaw=>{
      if(yaw!==undefined){rig.reset();rig.yaw=yaw;}
      rig.update(0,true,santa.companion());
      camera.fov=rig.wantedFov(camera.aspect);
      camera.updateProjectionMatrix();
    }});
  if(!NEW_YEAR)season.letterHome(); // saves from before coins: the coin scene comes once
  if(!NEW_YEAR)checkAllHome(); // saves from before the broom moved to the last Santa

  // Menu (もちもの + あそびかた): tapping an owned item opens its outfit picker or illustrated how-to-use card.
  const ITEM_ICONS={
    outfit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5h8l4.5 13.3c-2.4 1.6-5.1 2.1-8.5 2.1s-6.1-.5-8.5-2.1L8 4.5Zm0 0c.6 2.1 1.9 3.2 4 3.2s3.4-1.1 4-3.2"/></svg>',
    stick:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 21 9-12m1-7 2 3 4 .5-3 2.5.6 4-3.6-2-3.5 2 .6-4L8 5.5 12 5z"/></svg>',
    seeds:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/></svg>',
    coins:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m12 7.5 1.3 2.8 3 .3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3-.3z"/></svg>',
    broom:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5 11 13m0 0c-2.2-1-5.2.2-7 3.2L3 21l4.8-1c3-1.8 4.2-4.8 3.2-7z"/></svg>',
    book:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 5.5c3-1 6-.5 9.5 1.5 3.5-2 6.5-2.5 9.5-1.5v13c-3-1-6-.5-9.5 1.5-3.5-2-6.5-2.5-9.5-1.5zM12 7v13"/></svg>',
    gift:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h17v4h-17zM5 13h14v8H5zM12 9v12M12 9c-1.5-3.5-5.5-4.5-6-2s3.5 2 6 2c2.5 0 6.5.5 6-2s-4.5-1.5-6 2"/></svg>'
  };
  function renderMenu(){
    const {done,total}=(newYear??santa).counts();
    $('#menu-santa-count').textContent=`${done} / ${total}${newYear?'':'人'}`;
    const dots=$('#menu-santa-dots');dots.textContent='';
    for(let i=0;i<total;i++){const d=document.createElement('i');if(i<done)d.className='on';dots.append(d);}
    const escort=santa.escorting();
    const note=$('#menu-santa-note');
    if(newYear)note.textContent=newYear.note();
    else if(escort)note.textContent=`いま「${escort.name}」へ 案内中（？で道が光るよ）`;
    else if(!season.canMeet())note.textContent='北門の いちごサンタに 話しかけてみよう';
    else if(done<total)note.textContent=`町の あちこちに あと ${total-done}人 まってるよ`;
    else note.textContent='みんなを 送りとどけたよ！ 冬の町を たのしもう';

    const list=$('#menu-item-list');list.textContent='';
    const coins=window.WinterCoins?.total?.()??0;
    const items=[
      {kind:'outfit',owned:outfit.wearing(),name:'おきがえ',sub:wardrobe.summary(),chev:'きがえる ›',
        action:()=>{hud.closeModal('mMenu');wardrobe.openCloset(()=>hud.openMenu('bag'));}},
      {kind:'stick',owned:season.hasWand(),name:'まほうの スティック',sub:'キラキラ・花火・ランタンの まほう',chev:'つかいかた ›',
        action:()=>{hud.closeModal('mMenu');season.showItemCard('stick',()=>hud.openMenu('bag'));}},
      {kind:'seeds',owned:season.hasSeeds(),name:'ひかりのたね',sub:`のこり ${season.seedsLeft()}こ（ぜんぶで ${season.seedsTotal()}こ）`,chev:'つかいかた ›',
        action:()=>{hud.closeModal('mMenu');season.showItemCard('seeds',()=>hud.openMenu('bag'));}},
      {kind:'coins',owned:NEW_YEAR?!!window.WinterCoins?.open?.():season.hasCoins(),name:'コイン',sub:`いま ${coins}まい（仕立て屋さんで つかえるよ）`,chev:'つかいかた ›',
        action:()=>{hud.closeModal('mMenu');season.showItemCard('coins',()=>hud.openMenu('bag'));}},
      {kind:'broom',owned:season.hasBroom(),name:'まほうの ほうき',sub:'お空から 城下町を さんぽ',chev:'つかいかた ›',
        action:()=>{hud.closeModal('mMenu');season.showItemCard('broom',()=>hud.openMenu('bag'));}},
      ...(canReplayEnding()?[{kind:'book',owned:true,name:'クリスマスの 絵本',sub:'思い出の 飛び出す絵本を もういちど 見る',chev:'ひらく ›',
        action:()=>{hud.closeModal('mMenu');season.replayEnding();}},
        {kind:'gift',owned:true,name:'クリスマスの プレゼント',sub:'星のオルゴール・ほうきであそぶ',chev:'あける ›',
        action:()=>{hud.closeModal('mMenu');location.href=GIFT_URL;}}]:[])
    ];
    for(const item of items){
      const b=document.createElement('button');b.type='button';
      b.className='menu-item'+(item.owned?'':' locked');
      b.disabled=!item.owned;
      b.innerHTML=`<span class="menu-item-ic">${ITEM_ICONS[item.kind]}</span>`+
        `<span class="menu-item-body"><span class="menu-item-name">${item.owned?item.name:'？？？'}</span>`+
        `<span class="menu-item-sub">${item.owned?item.sub:'まだ もっていないよ'}</span></span>`+
        (item.owned?`<span class="menu-item-chev">${item.chev}</span>`:'');
      if(item.owned)b.addEventListener('click',item.action);
      list.append(b);
    }

    const broomRow=$('#menu-broom-style');broomRow.textContent='';
    if(season.hasBroom()&&(season.hasOldBroom()||prizes.wins)){
      broomRow.hidden=false;
      const choice=(label,on,select)=>{
        const b=document.createElement('button');b.type='button';b.textContent=label;
        if(prizes.wins)b.style.textWrap='balance';
        b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
        b.addEventListener('click',()=>{if(!select())hud.toast(saveWarning);renderMenu();});
        broomRow.append(b);
      };
      const broom=(val,label)=>choice(label,season.broomStyle()===val,()=>season.setBroomStyle(val));
      broom('white','赤いリボンの白いほうき');
      if(season.hasOldBroom())broom('halloween','ハロウィンのほうき');
      if(prizes.wins>=1)broom('berry','いちごのほうき');
      if(prizes.wins>=5)broom('gold','金色のほうき');
      if(prizes.wins>=3)choice('星くず　'+(prizes.trail?'オン':'オフ'),prizes.trail,()=>choosePrize('trail',!prizes.trail));
    }else broomRow.hidden=true;
    const endingReplay=$('#btnEndingReplay');
    if(endingReplay)endingReplay.hidden=!canReplayEnding();
  }
  $('#btnEndingReplay')?.addEventListener('click',()=>{
    if(!canReplayEnding())return;
    hud.closeModal('mMenu');
    season.replayEnding();
  });
  hud.setMenuOpen(()=>{menuButton.classList.remove('has-badge');renderMenu();});
  addEventListener('village-prize-change',()=>{if($('#mMenu').classList.contains('on'))renderMenu();});

  // "?" hint button: shows current request/hint + glowing stardust road trail + map pin.
  hintButton.addEventListener('click',()=>{
    if(inTailor){
      hud.toast(window.WinterCoins?.open?.()?'店員さんで こうかん、奥のカーテンで お着替えできるよ':'店員さんに 話しかけてみよう',2800);
      return;
    }
    if(tailorTransition||rig.camMode||hud.anyModal()||santa.active()||season.meeting.active())return;
    if(newYear){newYear.hint();return;}
    const escort=santa.escorting();
    if(escort){
      const text=escort.isFirst?'ツリーの むこう側、\nキラキラ光る 緑のドアへ':escort.hint;
      showHintBanner(text,escort.doorPos,11000);
      hintTrail.show(player.position,escort.doorPos,{duration:12,beacon:true});
      return;
    }
    const tailorTarget=season.tailorLessonTarget();
    if(tailorTarget){
      showHintBanner('仕立て屋さんへ いこう！',tailorTarget,10000);
      hintTrail.show(player.position,tailorTarget,{duration:11,beacon:true});
      return;
    }
    const inviteTarget=season.inviteTarget();
    if(inviteTarget){
      showHintBanner('ツリーの そばで いちごサンタが\nまってるよ',inviteTarget,9000);
      hintTrail.show(player.position,inviteTarget,{duration:9.5,beacon:true});
      return;
    }
    const guideTarget=season.guideTarget();
    if(guideTarget){
      showHintBanner(guideTarget.guiding?'橋の先の ツリー広場へ いこう':'北門の いちごサンタに\nはなしかけてみよう',guideTarget,9000);
      hintTrail.show(player.position,guideTarget,{duration:9.5,beacon:true});
      return;
    }
    const near=santa.nearestWaiting(player.position);
    if(near){
      const {done,total}=santa.counts(), remain=total-done;
      const msg=(near.distance<15?'すぐそばに いちごサンタがいるよ！':'この先に いちごサンタがいるよ')+`\n（あと ${remain}人）`;
      showHintBanner(msg,near.pos,9500);
      hintTrail.show(player.position,near.pos,{duration:10,beacon:true});
      return;
    }
    showHintBanner(season.hasSeeds()?`みんなを 送りとどけたよ！\nひかりのたね のこり ${season.seedsLeft()}こ`:'みんなを 送りとどけたよ！',null,6000);
  });
  // ログインボーナス（login-bonus.js）: shown only while Piyo is free, never during a talk or a scene.
  // やってみよう（missions.js）: the banner waits for the same quiet moments as the login bonus.
  if(!NEW_YEAR)missions=createMissions({hud,lights:season.lights,player,camera,lettersDone:()=>window.SantaLetters.done(),
    calm:()=>!tailorTransition&&!rig.eyeView&&!santa.busy()&&!season.meeting.active()&&!season.teaching()});
  const iconTutorial=createIconTutorial([
    [hintButton,'まよったら ここを おしてね！',()=>season.guideTarget()?.guiding||season.delivered()],
    [$('#album-button'),'アルバムを みてみよう！',()=>postcards.count()>0],
    [$('#mission-button'),'こんな あそびも あるよ！',()=>!$('#mission-button').hidden],
    [menuButton,'リュックで おきがえ できるよ！',()=>newYear?outfit.wearing():window.VillageSeasons.owns('santa-outfit')]
  ]);
  const loginBonus=NEW_YEAR?null:createLoginBonus({hud,calm:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&!hud.anyModal()&&!santa.busy()&&!season.meeting.active()&&!season.teaching()});


  const mapButton=$('#map-button'),miniToggle=$('#mini-toggle'),mapPanel=$('#map-panel');
  const treePresents=NEW_YEAR?null:createTreePresents({scene,camera,player,walkHeight,hud,season,santa,
    free:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&mapPanel.hidden,
    quiet:(still=true)=>(!still||velocity.lengthSq()<.01)&&!postcards.announcing()&&!document.querySelector('#toast.on,#hint-box.on,#missionGet.on')});
  let showMap=true;
  try{showMap=localStorage.getItem('usapon-map-off')!=='1';}catch{}
  function mapVisibility(){
    mapButton.setAttribute('aria-pressed',String(showMap));
    miniToggle.hidden=!showMap||inTailor;
    if(!showMap){mapPanel.hidden=true;miniToggle.setAttribute('aria-expanded','false');}
  }
  mapVisibility();
  mapButton.addEventListener('click',()=>{
    showMap=!showMap;mapVisibility();
    try{localStorage.setItem('usapon-map-off',showMap?'0':'1');}catch{}
  });
  miniToggle.addEventListener('click',()=>{
    mapPanel.hidden=!mapPanel.hidden;
    miniToggle.setAttribute('aria-expanded',String(!mapPanel.hidden));
    const mapHint=hintTrail.active()?{target:hintTrail.target(),route:hintTrail.route()}:null;
    map(player.position,player.rotation.y,mapHint,performance.now()*.001);
  });
  function tailorAction(){
    if(tailorTransition||rig.camMode||rig.eyeView||hud.anyModal()||season.meeting.active()||season.teaching()||santa.busy())return null;
    const {x,z}=player.position;
    if(inTailor)return tailor.actionAt(x,z);
    if(!season.flying()&&season.height()<.10&&jumpY===0&&nearTailorDoor(x,z))return 'enter';
    return null;
  }
  function changeRoom(enter){
    tailorTransition=true;
    tailorButton.hidden=true;
    tailorFade.classList.add('active');
    hud.resetStick();
    velocity.set(0,0);
    jumpY=jumpV=0;
    const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:210;
    setTimeout(()=>{
      inTailor=enter;
      rig.reset();
      rig.room=enter;
      hud.input.keys.clear();
      hud.input.jump=hud.input.down=false;
      mapPanel.hidden=true;
      miniToggle.setAttribute('aria-expanded','false');
      if(enter){
        resumeSpot={x:tailorExit[0],z:tailorExit[1],yaw:tailorHouse.yaw,cam:-tailorHouse.yaw};saveResume();
        clearHint();
        tailor.scene.add(player);
        player.scale.setScalar(TAILOR_PLAYER_SCALE);
        player.position.set(0,0,1.25);
        player.rotation.y=Math.PI;
        rig.yaw=0;rig.pitch=canvas.clientWidth<canvas.clientHeight*.84?.98:.77;rig.dist=7.95;rig.roomIntro=2.4; // overhead for a moment, then the usual town camera
        // portrait: look down more so the room fills the tall screen
        place.textContent='仕立て屋さん';
        viewButton.hidden=true;
      }else{
        scene.add(player);
        player.scale.setScalar(1);
        const [x,z]=tailorExit;
        player.position.set(x,walkHeight(x,z),z);
        player.rotation.y=tailorHouse.yaw;
        rig.yaw=-tailorHouse.yaw;
        place.textContent='商店街';
      }
      player.position.y=groundedY(currentWalk);
      fx.moveTo(currentScene());
      document.body.classList.toggle('tailor-inside',enter);
      mapVisibility();
      rig.update(0,true);
      size();
      tailorFade.classList.remove('active');
      setTimeout(()=>{tailorTransition=false;},delay);
    },delay);
  }
  function useTailorAction(){
    const action=tailorAction();
    if(!action)return;
    if(action==='enter'){
      tailor??=buildTailorShop();
      changeRoom(true);
    }else if(action==='exit')changeRoom(false);
    else if(action==='staff'){
      // コインが開くまで（2人目のサンタを届けるまで）は お話だけ
      if(window.WinterCoins?.open?.())wardrobe.openShop();
      else hud.toast('いらっしゃい！\nコインを もってきてくれたら、\nすてきな おようふくと こうかん するよ');
    }
    else if(outfit.wearing()){
      // 試着室: カーテンを しめて おきがえ。とじたら カーテンが あく
      tailor.setPrivacy(true);
      wardrobe.openCloset(()=>tailor.setPrivacy(false));
    }
    else tailor.toggleCurtain();
  }
  tailorButton.addEventListener('click',useTailorAction);
  addEventListener('keydown',event=>{
    if(event.code==='KeyE'&&!event.repeat)useTailorAction();
  });
  $('#home').addEventListener('click',()=>{
    if(inTailor||tailorTransition)return;
    leaveView();clearHint();
    mapPanel.hidden=true;miniToggle.setAttribute('aria-expanded','false');
    season.land();
    player.position.set(spawn.x,walkHeight(spawn.x,spawn.z),spawn.z);
    player.rotation.y=Math.PI-.18;
    rig.reset();faceTownFromGate();velocity.set(0,0);jumpY=jumpV=0;santa.reset();
    rig.update(0,true);map(player.position,player.rotation.y);
  });

  function move(dt,t){
    const {x:across,y:forward,running}=hud.axes(dt);
    const frozen=hud.anyModal()||tailorTransition;
    horizontal.set(frozen?0:across,frozen?0:forward).clampLength(0,1);
    if(horizontal.lengthSq()>0)leaveView();
    const yaw=rig.moveYaw();
    const s=Math.sin(yaw),c=Math.cos(yaw),p=player.position,lastX=p.x,lastZ=p.z;
    // Same as the Halloween village (walk 4.3, dash 7.6, gentle start and stop), scaled to Piyo's height here.
    // The winter broom flies a little slower than the Halloween one (8.5 / 11), but higher (christmas-season.js).
    const flyingNow=season.flying();
    const stride=inTailor?1.8:(flyingNow?(running?8.5:6.5):(running?7.6:4.3))*HALLOWEEN_SCALE;
    const easing=Math.min(1,dt*(horizontal.lengthSq()>0?7:9));
    velocity.x+=(stride*(horizontal.x*c+horizontal.y*s)-velocity.x)*easing;
    velocity.y+=(stride*(horizontal.x*s-horizontal.y*c)-velocity.y)*easing;
    const dx=velocity.x*dt,dz=velocity.y*dt;
    // Keep the existing room and high-broom limits; only the outdoor ground rules need a slide.
    if(inTailor||season.overRoofs()){
      const x=p.x+dx,z=p.z+dz;
      const free=inTailor?tailor.canMove:(x,z)=>x>bounds.west+1&&x<bounds.east-1&&z>bounds.north+1&&z<bounds.south-1;
      if(free(x,z)){p.x=x;p.z=z;}
      else {
        if(free(x,p.z))p.x=x;
        if(free(p.x,z))p.z=z;
      }
    }else moveOnGround(p,dx,dz);
    const step=Math.hypot(p.x-lastX,p.z-lastZ);
    // jump: a small hop on top of the walking height (no new ground rules)
    // On the broom: jump = up, down = down (as in the Halloween village).
    if(hud.input.down){hud.input.down=false;if(!frozen)season.down();}
    if(hud.input.jump){hud.input.jump=false;if(season.flying()){if(!frozen)season.up();}
      else if(!inTailor&&jumpY===0&&!frozen&&!rig.eyeView){jumpV=5.4;jumpY=.0001;window.WinterAudio?.sfx('jump');}}
    if(jumpY>0){jumpV-=19*dt;jumpY=Math.max(0,jumpY+jumpV*dt);if(jumpY===0)jumpV=0;}
    if(step>.0002) {
      const facing=Math.atan2(p.x-lastX,p.z-lastZ);
      player.rotation.y+=angleWrap(facing-player.rotation.y)*Math.min(1,dt*13);
    }
    // selfie: while standing still Piyo turns to the camera and waves
    const still=step<dt*.4;
    if(rig.camMode&&rig.selfie&&still)player.rotation.y+=angleWrap(-rig.selfieYaw-player.rotation.y)*(1-Math.exp(-dt*10));
    wave+=((rig.camMode&&rig.selfie&&still&&jumpY===0?1:0)-wave)*(1-Math.exp(-dt*8));
    // Step rhythm and the little hop of the Halloween village (speed in Halloween units).
    const speed=step/Math.max(dt,.001)/HALLOWEEN_SCALE;
    // Same step rhythm as the Halloween village (phase += dt*(5+speed*1.15)). Steps tied to the distance walked
    // (step*4.5) ran 2.3x faster, so her hips and head rocked side to side far more often than there.
    // In the tailor shop she is smaller, so her steps come a little quicker.
    const gait=inTailor?speed/TAILOR_PLAYER_SCALE:speed;
    bob+=speed>.4?dt*(5+gait*1.15):dt*1.5;
    const flightHeight=season.height(),onBroom=season.flying()||flightHeight>.07;
    // Ordinary outdoor walking only; leave the broom, jump, dash and tailor's shop on the old pose.
    const plantedWalk=walkFeet.usable&&!frozen&&!inTailor&&!onBroom&&!running&&!rig.camMode&&jumpY===0&&speed<=5.5;
    if(plantedWalk){
      const strength=Math.min(1,Math.max(.36,(4.6-speed)/1.8));
      walkBlend+=(strength-walkBlend)*(1-Math.exp(-dt*12));
      // Step by distance at low speeds, but cap the pace so a fully pushed stick doesn't look like a sprint.
      if(speed>.4)walkPhase=(walkPhase+Math.min(step*Math.PI/.57,dt*(5+gait*1.15)*1.18))%(Math.PI*2);
    }else walkBlend=0;
    if(!plantedWalk||speed<=.4){
      walkFeet.reset();
      if(speed<=.4)walkPhase=Math.PI/2;
    }
    if(walkFeetDirty){
      for(const name of ['LeftFoot','RightFoot']){const foot=bones[name];if(foot)foot.b.quaternion.copy(foot.q);}
      walkFeetDirty=false;
    }
    ride+=((flightHeight>.07?1:0)-ride)*Math.min(1,dt*5);
    wandArmW+=((season.wandHeld()&&!season.flying()?1:0)-wandArmW)*Math.min(1,dt*8);
    walkPose(dt,onBroom?'idle':jumpY>0?'air':speed>5.5?'run':speed>.4?'walk':'idle',bob,t,wave,ride,wandArmW);
    if(ride>.5)outfit.tuck(1,true);else outfit.tuck(wandArmW>.05?WAND_ARM.tuck:0); // drape along Spine while riding so wings do not twist the cape
    outfit.ride(ride);
    outfit.wand(wandArmW*(1-ride));
    placeWand();
    if(arm)arm.bone.rotation[WAVE.axis]+=wave*(WAVE.amt+Math.sin(t*9)*.12);
    // Feet are placed first with the body at rest, then the hop only lifts her (never into the paving).
    body.position.y=0;
    let ground=groundedY(currentWalk);
    if(plantedWalk&&speed>.4){
      p.y=ground;
      walkFeetDirty=walkFeet.apply(walkPhase,walkBlend*Math.min(1,speed/.65));
      if(walkFeetDirty)ground=groundedY(currentWalk);
    }
    if(flightGround===null||!onBroom)flightGround=ground;
    else{
      // Smooth terrain steps in flight, with less lag near the ground so landing still meets it.
      const lag=Math.max(0,flightHeight-.15)*.65;
      flightGround+=(ground-flightGround)*(1-Math.exp(-dt*9));
      flightGround=Math.max(ground-lag,Math.min(ground+lag,flightGround));
    }
    p.y=flightGround+jumpY+flightHeight;
    const hop=jumpY===0?Math.abs(Math.sin(bob))*Math.min(.06,speed*.01):0; // half of Halloween's: without her cape the lifted feet read as floating
    const idle=speed<.4?(1+Math.sin(t*2.4))*.015:0;
    // The broom already follows the player's flight height. Ground bob would move only Piyo.
    // Restore it gradually as her riding pose relaxes after landing.
    const groundBob=onBroom?0:1-ride;
    body.position.y=(hop*(1-.74*walkBlend)+idle)*HALLOWEEN_SCALE*groundBob;
  }

  // ベンチに すわっている間の かっこう（bench-sit.js）。歩く処理は とまっている
  function sitPose(dt,t,{sit,look,selfie}){
    velocity.set(0,0);jumpY=jumpV=0;flightGround=null;bob+=dt*1.5;walkBlend=0;walkPhase=Math.PI/2;walkFeet.reset();
    if(walkFeetDirty){for(const name of ['LeftFoot','RightFoot']){const foot=bones[name];if(foot)foot.b.quaternion.copy(foot.q);}walkFeetDirty=false;}
    wave+=((selfie?1:0)-wave)*(1-Math.exp(-dt*8));ride=0;wandArmW+=((season.wandHeld()?1:0)-wandArmW)*Math.min(1,dt*8);
    walkPose(dt,'idle',bob,t,wave,0,wandArmW);outfit.tuck(wandArmW>.05?WAND_ARM.tuck:0);outfit.ride(0);outfit.wand(wandArmW);placeWand();
    if(arm)arm.bone.rotation[WAVE.axis]+=wave*(WAVE.amt+Math.sin(t*9)*.12);
    const kick=Math.sin(t*2.6)*.16;poseXYZ('LeftUpLeg',(-1.2+kick)*sit,0,0);poseXYZ('RightUpLeg',(-1.2-kick)*sit,0,0);poseXYZ('Head',0,look,Math.sin(t*1.7)*.05*sit);
    for(const name of ['LeftUpLeg','RightUpLeg']){ // まるい おなかに かくれないよう、足を ちょこんと 前へ
      const o=bones[name];if(!o)continue;o.home??=o.b.position.clone();o.b.position.copy(o.home);if(sit<=0)continue;
      o.b.parent.updateWorldMatrix(true,false);const w=o.b.parent.localToWorld(o.home.clone()),d=.2*sit;w.x+=Math.sin(player.rotation.y)*d;w.z+=Math.cos(player.rotation.y)*d;o.b.position.copy(o.b.parent.worldToLocal(w));
    }
    body.position.y=(1+Math.sin(t*2.4))*.015*HALLOWEEN_SCALE;
  }

  faceTownFromGate();
  // Where Piyo was when the game was closed, and the Santas walking with her (フミオ 2026-12-08: it always
  // started again at the bridge). Only the last calm spot on open ground is kept, so a closed movie, the
  // tailor's room or a flight over the roofs comes back to a safe spot nearby. Starting at the gate
  // (?from=...) still starts there. The key starts with usapon-winter-, so はじめからやり直す clears it.
  const RESUME_KEY=VALENTINE?'usapon-valentine-resume-v1':NEW_YEAR?'usapon-newyear-resume-v1':'usapon-winter-resume-v1';
  const introDone=()=>!!NEW_YEAR||window.VillageSeasons.owns('santa-outfit')||window.VillageSeasons.owns('letter-found');
  let resumeSpot=null,resumeTimer=0,resumeLast='';
  function noteResumeSpot(){
    if(inTailor||tailorTransition||hud.anyModal()||santa.active()||season.sceneActive()||season.meeting.active()||season.teaching()||season.flying()||season.height()>.07)return;
    const {x,z}=player.position;
    if(!canWalk(x,z))return;
    resumeSpot={x:+x.toFixed(2),z:+z.toFixed(2),yaw:+player.rotation.y.toFixed(3),cam:+rig.yaw.toFixed(3)};
  }
  function saveResume(){
    if(!resumeSpot||!introDone())return;
    const text=JSON.stringify({...resumeSpot,party:santa.partyIds()});
    if(text===resumeLast)return;
    try{localStorage.setItem(RESUME_KEY,text);resumeLast=text;}catch{}
  }
  addEventListener('pagehide',saveResume);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveResume();});
  {
    let saved=null;
    try{saved=JSON.parse(localStorage.getItem(RESUME_KEY));}catch{}
    const fromGate=new URLSearchParams(location.search).has('from');
    if(saved&&introDone()&&season.canMeet()){
      if(!fromGate&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)&&canWalk(saved.x,saved.z)){
        player.position.set(saved.x,walkHeight(saved.x,saved.z),saved.z);
        if(Number.isFinite(saved.yaw))player.rotation.y=saved.yaw;
        rig.reset();rig.yaw=Number.isFinite(saved.cam)?saved.cam:-player.rotation.y;
      }
      if(Array.isArray(saved.party))santa.resume(saved.party.filter(id=>typeof id==='string'&&!santaHome(id)));
      map(player.position,player.rotation.y);
    }
    noteResumeSpot();
  }
  if(NEW_YEAR)newYear=(VALENTINE?createValentine:createNewYear)({scene,camera,player,body,walkHeight,hud,rig,outfit,album,pose,showHintBanner,clearHint,hintTrail,markMenuNew,
    free:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&!hud.anyModal()&&!season.flying()&&season.height()<.10&&jumpY===0&&!benchSit?.active(),
    otherAction:()=>!tailorButton.hidden,rideBroom:season.RIDE_BROOM});
  lookBack=createLookBack({scene,player,walkHeight,hud,
    free:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&!hud.anyModal()&&!season.flying()&&!santa.active()&&!season.meeting.active()&&!season.teaching()&&!newYear?.busy()&&!benchSit?.active(),
    otherAction:()=>!tailorButton.hidden||santa.talkVisible()||season.guideActionVisible()||season.lightActionVisible()||!!newYear?.actionVisible()});
  if(NEW_YEAR)benchSit=createBenchSit({player,hud,rig,walkHeight,extra:newYear.seats??[],pose:sitPose,
    free:()=>!inTailor&&!tailorTransition&&!rig.camMode&&!rig.eyeView&&!hud.anyModal()&&!season.flying()&&season.height()<.10&&jumpY===0&&!newYear.busy()&&!santa.active()&&!season.meeting.active()&&!season.teaching(),
    otherAction:()=>!tailorButton.hidden||santa.talkVisible()||season.guideActionVisible()||season.lightActionVisible()||!!newYear.actionVisible()||!!lookBack?.actionVisible(),
    interrupted:()=>season.flying()||newYear.busy(),blocked:isBlocked});
  rig.update(0,true);
  status.hidden=true;
  let start=performance.now(),previous=start,perfTime=0,perfN=0;
  function update(now){
    const elapsed=(now-previous)*.001,dt=Math.min(.045,elapsed),t=(now-start)*.001;
    previous=now;
    // The New Year race flies over the village and takes the camera, so the walking village waits.
    if(!document.hidden&&newYear?.race.active()){
      velocity.set(0,0);jumpY=jumpV=0;flightGround=null;
      ride=newYear.race.landed()?0:1;
      walkPose(dt,'idle',bob,t,0,ride,0);outfit.tuck(ride,true);outfit.ride(ride);outfit.wand(0);
      outfit.update(dt);body.position.y=0;town.time.value=t;
      newYear.race.frame(Math.min(.15,elapsed));
      newYear.village.update(dt,t,camera,player);
      town.snow.update(dt,t,player.position);
      renderer.render(scene,camera);newYear.race.capture(canvas);
      requestAnimationFrame(update);return;
    }
    if(!document.hidden){
      if(santa.active()||season.meeting.active()||newYear?.busy()||benchSit?.active()){velocity.set(0,0);jumpY=jumpV=0;if(!benchSit?.active())hud.input.jump=false;}
      else move(dt,t);
      season.update(dt,t);
      santa.update(dt);pictures.update(dt);
      loginBonus?.update(dt);missions?.update(dt);newYear?.update(dt,t);lookBack?.update();benchSit?.update(dt,t);
      if(now-resumeTimer>1500){resumeTimer=now;noteResumeSpot();saveResume();}
      if(!inTailor)hintTrail.update(dt);
      const escortNow=santa.escorting(), guideNow=season.guideTarget(), tailorNow=season.tailorLessonTarget();
      hintButton.classList.toggle('has-quest',!inTailor&&(!!escortNow||!!tailorNow||(!!guideNow&&guideNow.guiding)||!!season.inviteTarget()));
      if(hintUntil){
        if(now>hintUntil){hintUntil=0;hintTarget=null;hintBox.classList.remove('on');}
        else if(hintTarget&&!inTailor){
          const dx=hintTarget.x-player.position.x, dz=hintTarget.z-player.position.z;
          const fx=Math.sin(rig.yaw), fz=-Math.cos(rig.yaw), rx=Math.cos(rig.yaw), rz=Math.sin(rig.yaw);
          const a=Math.atan2(dx*rx+dz*rz,dx*fx+dz*fz);
          hintArrow.style.transform=`rotate(${a}rad)`;
        }
      }
      if(santa.active())santa.frameCamera();
      else{
        if(newYear?.frameCamera(dt));
        else if(!window.__shotCamera){rig.update(dt,false,santa.companion());season.lessonCamera(dt);}
        const wf=rig.wantedFov(camera.aspect);
        if(Math.abs(camera.fov-wf)>.05){camera.fov+=(wf-camera.fov)*Math.min(1,dt*8);camera.updateProjectionMatrix();}
      }
      season.meeting.frame(dt);
      town.time.value=t;
      town.mill.rotation.z=t*town.wheelSpeed;
      if(inTailor)tailor.syncCamera(camera,player.position,dt);
      else town.snow.update(dt,t,player.position);
      fx.tick(dt);
      const shopAction=tailorAction();
      const shopLabel=shopAction==='enter'?'仕立て屋さんに はいる':shopAction==='exit'?'お店を でる':
        shopAction==='staff'?'店員さんと はなす':shopAction==='fitting'?(outfit.wearing()?'おきがえ する':tailor.curtainLabel()):null;
      tailorButton.hidden=!shopLabel||santa.talkVisible()||season.guideActionVisible();
      if(shopLabel&&tailorButton.textContent!==shopLabel)tailorButton.textContent=shopLabel;
      mapTimer+=dt;
      if(mapTimer>.12){
        mapTimer=0;
        const {x,z}=player.position;
        const onTerrace=Math.hypot((x-upperTerrace.x)/upperTerrace.rx,(z-upperTerrace.z)/upperTerrace.rz)<1;
        const uphill=shrineHill?Math.hypot(x-shrineHill.x,z-shrineHill.z):1e3;
        const current=uphill<8?'うさぽん神社':uphill<21?'神社への 石段':z>-49?'北門':z>-54?'川辺の店並み':z>=bridge.a&&Math.abs(x-bridge.x)<2.35?'石のアーチ橋':
          z>-64?'小川のほとり':z>-76?VALENTINE?'巨大ケーキの広場':NEW_YEAR?'門松の広場':'ツリー広場':onTerrace?'展望テラス':z>-92&&x>9.15?'商店街':
          z>court.z+5?'城へ続く小道':'城前の広場';
        nearView=inTailor||rig.camMode?null:viewpoints.find(v=>Math.hypot(v.x-x,v.z-z)<=v.radius)??null;
        const otherAction=treePresents?.linksVisible()||newYear?.actionVisible()||lookBack?.actionVisible()||benchSit?.actionVisible()||santa.talkVisible()||season.guideActionVisible()||!tailorButton.hidden||season.lightActionVisible();
        viewButton.hidden=(!nearView||otherAction)&&!rig.eyeView;
        const caption=inTailor?'仕立て屋さん':santa.locationLabel()??nearView?.name??current;
        if(place.textContent!==caption)place.textContent=caption;
        const mapHint=hintTrail.active()?{target:hintTrail.target(),route:hintTrail.route()}:null;
        if(!inTailor&&showMap&&!rig.camMode)map(player.position,player.rotation.y,mapHint,t);
      }
      treePresents?.update(dt,t);
      iconTutorial.update(rig.camMode||rig.eyeView||inTailor||tailorTransition||hud.anyModal()||
        santa.active()||season.meeting.active()||season.teaching()||
        postcards.announcing()||document.querySelector('#toast.on,#hint-box.on,#missionGet.on'));
      if(!season.ending.active()){renderer.render(currentScene(),camera);wardrobe.renderPreview(renderer,currentScene(),player,dt);}
      // Measure smoothness only during plain walking: loading a Santa or starting a scene makes one-off hitches
      // that used to drop the whole game to a blurry 1x for good.
      const calm=!(rig.camMode||rig.eyeView||inTailor||tailorTransition||hud.anyModal()||santa.active()||
        season.meeting.active()||season.teaching()||season.celebration.active()||season.ending.active()||document.hidden);
      if(calm&&elapsed>0&&elapsed<1)perfAvg+=(elapsed-perfAvg)*.05;
      if(!calm){perfQuiet=1.5;perfTime=perfN=0;}
      else if(elapsed<=0);
      else if(elapsed>.25&&elapsed>perfAvg*3)perfQuiet=Math.max(perfQuiet,.5); // skip a lone hitch and the frames right after it
      else if(perfQuiet>0)perfQuiet-=elapsed;
      else if(resStep<RES_STEPS.length-1){
        perfN++;perfTime+=elapsed;
        if(perfTime>4){if(perfTime/perfN>1/30){resCap=RES_STEPS[++resStep];size();perfQuiet=2;}perfTime=perfN=0;}
      }
    }
    requestAnimationFrame(update);
  }
  // Test build: ?movies adds a picker to watch each scene on its own (movie-picker.js).
  if(new URLSearchParams(location.search).has('movies'))
    import('./movie-picker.js').then(m=>m.createMoviePicker({season,player,walkHeight,rig,door:town.letterDoor,hud}));
  if(new URLSearchParams(location.search).has('inspect')){
    // Read-only diagnostics for the isolated preview.
    window.townDiagnostics=()=>({
      player:player.position.toArray(), draws:renderer.info.render.calls, triangles:renderer.info.render.triangles,
      houses:houses.length, pixelRatio:renderer.getPixelRatio(), interior:inTailor?'tailor':null, webgl:renderer.getContext().getParameter(renderer.getContext().VERSION),
      camera:camera.position.toArray().map(v=>+v.toFixed(2)),fov:+camera.fov.toFixed(1),
      rig:{yaw:rig.yaw,pitch:rig.pitch,dist:rig.dist,camMode:rig.camMode,selfie:rig.selfie,zoom:rig.zoom},fx:fx.inspect(),photo:photo.inspect()
    });
    window.townTest={newYear,benchSit,lookBack,wardrobe,missions,postcards,outfit,bones,RIDE_ARM,DENT,buildDent,WAVE,BROOM_POSE,WAND_ARM,rig,photo,fx,hud,player,season,ending:season.ending,m5:()=>season.replayEnding(),santa:santa.inspect,arrive:santa.testArrival,door:town.letterDoor,pictures,
      // inspect only: hold the camera at a spot to check something (pass null to let it follow again)
      shot:(from,to)=>{window.__shotCamera=!!from;if(from){camera.position.set(...from);camera.lookAt(...to);}},teleport:(x,z,yaw)=>{player.position.set(x,walkHeight(x,z),z);if(yaw!==undefined)rig.yaw=yaw;rig.update(0,true);}};
  }
  // The loading screen stays until the first frame of the town has been drawn.
  requestAnimationFrame(now=>{update(now);document.getElementById('village-loading')?.remove();});
}

function makeMap(){
  const canvas=$('#map'),g=canvas.getContext('2d'),base=document.createElement('canvas');
  base.width=canvas.width;base.height=canvas.height;
  const b=base.getContext('2d');
  const mini=$('#village-mini'), small=mini.getContext('2d');
  const panel=$('#map-panel');
  const north=castle.z-7, span=bounds.south-north;
  const scale=Math.min((base.width-26)/(bounds.east-bounds.west),(base.height-32)/span);
  const left=(base.width-(bounds.east-bounds.west)*scale)/2;
  const out=(x,z)=>[left+(x-bounds.west)*scale,13+(z-north)*scale];
  b.fillStyle='#fbefdc';b.fillRect(0,0,base.width,base.height);
  const verge=out(0,court.z-7)[1];
  b.fillStyle='#e6e8d3';b.fillRect(0,verge,base.width,base.height-verge);
  function line(points,color,width) {
    b.strokeStyle=color;b.lineWidth=width;b.lineCap='round';b.lineJoin='round';
    b.beginPath();points.forEach(([x,z],i)=>i?b.lineTo(...out(x,z)):b.moveTo(...out(x,z)));b.stroke();
  }
  line(Array.from({length:bounds.east-bounds.west+1},(_,i)=>[bounds.west+i,riverZ(bounds.west+i)]),'#77a5b1',5.1*scale);
  for(const a of squares){
    b.beginPath();
    if(a.outline){
      a.outline.forEach(([x,z],i)=>i?b.lineTo(...out(x,z)):b.moveTo(...out(x,z)));
      b.closePath();
    }else b.ellipse(...out(a.x,a.z),a.rx*scale,a.rz*scale,0,0,Math.PI*2);
    b.fillStyle='#ddbe98';b.fill();
  }
  for(const {points,width} of paths)line(points,'#d5b58d',width*scale);
  line([[bridge.x,bridge.a],[bridge.x,bridge.b]],'#90776c',15);
  line([[bridge.x,bridge.a],[bridge.x,bridge.b]],'#f5d5ae',11);
  for(const a of houses) {
    b.save();b.translate(...out(a.x,a.z));b.rotate(-a.yaw);
    b.fillStyle=a.style==='letter'?'#5f8160':'#b57660';
    b.fillRect(-a.w*scale/2,-a.d*scale/2,a.w*scale,a.d*scale);
    b.restore();
  }
  const label=(txt,x,z)=>{
    b.font='700 15px sans-serif';b.fillStyle='#694d43';b.fillText(txt,...out(x,z));
  };
  label('お城',castle.x-3,castle.z);label('城門',court.x-11,court.z-1);
  if(shrineHill)label('神社',shrineHill.x-4,shrineHill.z+11.5);
  label('展望テラス',upperTerrace.x+6,upperTerrace.z-2);
  label('商店街',24,-81);
  b.beginPath();b.arc(...out(tree.x,tree.z),tree.radius*scale,0,Math.PI*2);
  b.fillStyle='#507154';b.fill();
  label(VALENTINE?'ケーキの広場':NEW_YEAR?'門松の広場':'ツリー広場',-7,-65.1);label('北門',-8,-40);
  label('N ↑',bounds.west+2,castle.z);
  for(const v of viewpoints){
    b.beginPath();
    b.arc(...out(v.x,v.z),4.5,0,2*Math.PI);
    b.fillStyle='#80566c';b.strokeStyle='#fff5db';b.lineWidth=1.7;b.fill();b.stroke();
  }
  function pin(context,x,y,facing){
    context.save();context.translate(x,y);context.rotate(Math.PI-(facing??Math.PI));
    context.beginPath();context.moveTo(0,-13);context.lineTo(9,7);context.lineTo(0,2.5);context.lineTo(-9,7);context.closePath();
    context.fillStyle='#795589';context.strokeStyle='#fff7e6';context.lineWidth=3;context.lineJoin='round';context.stroke();context.fill();
    context.restore();
  }
  function drawHint(context,hintInfo,ox,oy,time){
    if(!hintInfo?.target)return;
    if(hintInfo.route?.length>1){
      context.save();
      context.strokeStyle='rgba(255,212,92,.88)';
      context.lineWidth=3;
      context.lineCap='round';context.lineJoin='round';
      context.setLineDash([4,5]);
      context.beginPath();
      hintInfo.route.forEach(([rx,rz],i)=>{
        const [px,py]=out(rx,rz);
        if(i)context.lineTo(px-ox,py-oy);else context.moveTo(px-ox,py-oy);
      });
      context.stroke();
      context.restore();
    }
    const [tx,ty]=out(hintInfo.target.x,hintInfo.target.z);
    const pulse=1+.18*Math.sin((time||0)*5);
    context.save();
    context.translate(tx-ox,ty-oy);
    context.beginPath();context.arc(0,0,10*pulse,0,Math.PI*2);
    context.fillStyle='rgba(255,212,92,.28)';context.fill();
    context.beginPath();
    for(let i=0;i<10;i++){
      const a=Math.PI/2+i*Math.PI/5, r=(i%2?3.8:8.5)*pulse;
      if(i===0)context.moveTo(Math.cos(a)*r,-Math.sin(a)*r);
      else context.lineTo(Math.cos(a)*r,-Math.sin(a)*r);
    }
    context.closePath();
    context.fillStyle='#ffd866';context.strokeStyle='#5a3444';context.lineWidth=1.8;
    context.fill();context.stroke();
    context.restore();
  }
  return (p,facing,hintInfo=null,time=0)=>{
    const [x,y]=out(p.x,p.z);
    const miniX=Math.max(0,Math.min(x-mini.width/2,base.width-mini.width));
    const miniY=Math.max(0,Math.min(y-mini.height/2,base.height-mini.height));
    small.drawImage(base,miniX,miniY,mini.width,mini.height,0,0,mini.width,mini.height);
    drawHint(small,hintInfo,miniX,miniY,time);
    pin(small,x-miniX,y-miniY,facing);
    if(!panel.hidden){
      g.drawImage(base,0,0);
      drawHint(g,hintInfo,0,0,time);
      pin(g,x,y,facing);
    }
  };
}

play().catch(error=>{
  console.error(error);
  const loading=document.getElementById('village-loading');
  if(loading)loading.innerHTML='うさぽん村を開けませんでした<small>ページを読み込み直してください</small>';
  status.textContent='城下町を開けませんでした。WebGLに対応したブラウザで、もう一度読み込んでください。';
});
