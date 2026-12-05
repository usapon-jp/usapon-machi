import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {easels,groundHeight,houses} from './layout.js';

// Pictures by the doors the strawberry Santas go home to: a chalkboard sign on the right of each
// door (the Santa waits on the left in the arrival scene). A sign stays hidden until its Santa is home:
// it pops up as she hops goodbye (strawberry-event.js onSign), big enough for a selfie with Piyo.
// A door without its picture yet shows a paper placeholder; set `picture` in santa-destinations.js.
// Also the sparrow plush in the window of the sparrow house (Piyo's model, sparrow colours).

const matte=(color,opt)=>new T.MeshLambertMaterial({color,...opt});

function placeholderTexture(name){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=362;
  const g=canvas.getContext('2d');
  g.fillStyle='#fbf1df';g.fillRect(0,0,256,362);
  g.strokeStyle='#e2c7a6';g.lineWidth=4;g.setLineDash([12,9]);g.strokeRect(18,18,220,326);g.setLineDash([]);
  g.fillStyle='#f2b8c0';
  g.beginPath();
  for(let k=0;k<10;k++){const r=k%2?18:42,a=-Math.PI/2+k*Math.PI/5;g.lineTo(128+r*Math.cos(a),150+r*Math.sin(a));}
  g.closePath();g.fill();
  g.fillStyle='#8a5a4a';g.textAlign='center';
  g.font='bold 22px sans-serif';
  name.split('\n').forEach((line,i)=>g.fillText(line,128,240+i*28));
  g.font='17px sans-serif';g.fillStyle='#b08876';g.fillText('え を じゅんびちゅう',128,306);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

// The stand is the chalkboard sign from the Halloween village shops (2026/index.html CAFE_SIGN_GLB,
// saved as assets/chalk-sign.glb), with the picture on its board, as the shops there show theirs.
let signModel=null;
const signScale=.9,signLift=.95*signScale; // 1.5 times the Halloween shop size, about Piyo's height
function loadSign(){
  signModel??=new GLTFLoader().loadAsync(new URL('./assets/chalk-sign.glb',import.meta.url).href)
    .then(({scene})=>{
      // The model has no normals: give it some, and a plain lit material like the rest of the town.
      scene.traverse(o=>{if(o.isMesh){o.geometry.computeVertexNormals();
        o.material=new T.MeshLambertMaterial({map:o.material.map,side:T.DoubleSide});}});
      return scene;
    }).catch(error=>{console.warn('黒板の看板',error);return null;});
  return signModel;
}
function easel(map){
  const group=new T.Group();
  const board=new T.Group();board.position.y=signLift;board.scale.setScalar(signScale);group.add(board);
  loadSign().then(model=>{if(model)board.add(model.clone());});
  const picture=new T.Mesh(new T.PlaneGeometry(.72,1.02),
    new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.16,side:T.DoubleSide}));
  picture.position.set(0,-.02,.28);picture.rotation.x=-.17;board.add(picture);
  return {group,picture};
}

const toWorld=(h,u,v)=>{const s=Math.sin(h.yaw),c=Math.cos(h.yaw);return [h.x+u*c+v*s,h.z-u*s+v*c];};

function starTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d');g.fillStyle='#fff3b0';g.beginPath();
  for(let k=0;k<10;k++){const r=k%2?11:30,a=-Math.PI/2+k*Math.PI/5;g.lineTo(32+r*Math.cos(a),32+r*Math.sin(a));}
  g.closePath();g.fill();
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture;
}

export function createChristmasPictures({scene,definitions,walkHeight,isHome=()=>true}){
  const loader=new T.TextureLoader();
  const shown=new Map();
  const star=starTexture();
  const popping=[];
  for(const definition of definitions){
    const spot=easels.find(e=>e.id===definition.id);if(!spot)continue;
    const {house:h,u,v}=spot;
    const map=placeholderTexture(definition.name.replace('のお家の','のお家の\n'));
    const {group,picture}=easel(map);
    // Stand on the lowest ground under the legs so none floats.
    const feet=[[-.45,.37],[.45,.37],[-.45,-.37],[.45,-.37]].map(([a,b])=>{const [px,pz]=toWorld(h,u+a,v+b);return walkHeight(px,pz);});
    group.position.set(spot.x,Math.min(...feet),spot.z);
    group.rotation.y=spot.yaw;
    scene.add(group);
    const sparks=Array.from({length:8},()=>{
      const sprite=new T.Sprite(new T.SpriteMaterial({map:star,transparent:true,depthWrite:false}));
      sprite.visible=false;scene.add(sprite);return sprite;
    });
    const entry={group,picture,spot,sparks,base:group.position.y};
    shown.set(definition.id,entry);
    spot.shown=group.visible=isHome(definition.id);
    if(definition.picture){
      loader.load(new URL(definition.picture,import.meta.url).href,texture=>{
        texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
        picture.material.map=texture;picture.material.emissiveMap=texture;picture.material.needsUpdate=true;
        map.dispose();
      });
    }
  }
  addSparrow(scene);
  // ポンッ: the sign drops in from a little above, squashes, settles, and a ring of stars flies out.
  function reveal(id,animate=true){
    const entry=shown.get(id);if(!entry||entry.spot.shown)return;
    entry.spot.shown=entry.group.visible=true;
    if(!animate)return;
    entry.age=0;popping.push(entry);
    window.WinterAudio?.sfx('sparkle');
  }
  function update(dt){
    for(let i=popping.length-1;i>=0;i--){
      const entry=popping[i],t=entry.age+=dt;
      const fall=Math.min(1,t/.32);
      const settle=t<.32?0:Math.min(1,(t-.32)/.5);
      const squash=t<.32?0:Math.sin(settle*Math.PI*2.4)*(1-settle)*.18;
      entry.group.position.y=entry.base+.9*(1-fall*fall);
      entry.group.scale.set(1+squash*.6,1-squash,1+squash*.6).multiplyScalar(Math.min(1,.35+t*3));
      entry.sparks.forEach((sprite,k)=>{
        const a=Math.max(0,(t-.3)/.7);sprite.visible=a>0&&a<1;
        if(!sprite.visible)return;
        const angle=k*Math.PI/4,r=.4+a*1.1;
        sprite.position.set(entry.spot.x+Math.cos(angle)*r,entry.base+.9+Math.sin(angle)*r*.8+a*.2,entry.spot.z+Math.sin(angle)*r*.3);
        sprite.scale.setScalar(.32*Math.sin(a*Math.PI)**.6);sprite.material.opacity=1-a*a;
      });
      if(t>1.05){entry.group.position.y=entry.base;entry.group.scale.setScalar(1);popping.splice(i,1);}
    }
  }
  function hideAll(){for(const [id,entry] of shown){entry.spot.shown=entry.group.visible=isHome(id);}}
  return {easels:shown,reveal,update,refresh:hideAll};
}

// The sparrow plush sits on a little shelf in the left ground-floor window of the sparrow house.
// A plush sparrow model (assets/sparrow-plush.glb, built from the Sorakun illustration).
function addSparrow(scene){
  const h=houses.find(house=>house.id==='shelter');if(!h)return;
  new GLTFLoader().load(new URL('./assets/sparrow-plush.glb',import.meta.url).href,({scene:model})=>{
    const sparrow=new T.Group();sparrow.add(model);
    const box=new T.Box3().setFromObject(model),size=.40;
    const k=size/(box.max.y-box.min.y);sparrow.scale.setScalar(k);
    const face=h.d/2+.09,windowX=-1.15,sill=.86;
    const holder=new T.Group();
    const [x,z]=toWorld(h,windowX,face+.17);
    holder.position.set(x,groundHeight(h.x,h.z)+sill,z);holder.rotation.y=h.yaw+.18;
    const shelf=new T.Mesh(new T.BoxGeometry(.62,.05,.30),matte(0x80523b));shelf.position.set(0,-.025,-.02);
    const snow=new T.Mesh(new T.BoxGeometry(.6,.02,.26),matte(0xf6f8fb));snow.position.set(0,.002,-.02);snow.scale.x=.4;snow.position.x=.2;
    sparrow.position.set(-.04,-box.min.y*k,0);
    holder.add(shelf,snow,sparrow);scene.add(holder);
  });
}
