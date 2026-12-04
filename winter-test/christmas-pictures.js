import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {easels,groundHeight,houses} from './layout.js';

// Pictures by the doors the strawberry Santas go home to: a chalkboard sign on the right of each
// door (the Santa waits on the left in the arrival scene). A door without its picture yet shows a
// paper placeholder; set `picture` in santa-destinations.js to hang the real one.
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
const signScale=.6,signLift=.57;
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

export function createChristmasPictures({scene,definitions,walkHeight}){
  const loader=new T.TextureLoader();
  const shown=new Map();
  for(const definition of definitions){
    const spot=easels.find(e=>e.id===definition.id);if(!spot)continue;
    const {house:h,u,v}=spot;
    const map=placeholderTexture(definition.name.replace('のお家の','のお家の\n'));
    const {group,picture}=easel(map);
    // Stand on the lowest ground under the legs so none floats.
    const feet=[[-.3,.25],[.3,.25],[-.3,-.25],[.3,-.25]].map(([a,b])=>{const [px,pz]=toWorld(h,u+a,v+b);return walkHeight(px,pz);});
    group.position.set(spot.x,Math.min(...feet),spot.z);
    group.rotation.y=spot.yaw;
    scene.add(group);
    shown.set(definition.id,{group,picture});
    if(definition.picture){
      loader.load(new URL(definition.picture,import.meta.url).href,texture=>{
        texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
        picture.material.map=texture;picture.material.emissiveMap=texture;picture.material.needsUpdate=true;
        map.dispose();
      });
    }
  }
  addSparrow(scene);
  return {easels:shown};
}

// The sparrow plush sits on a little shelf in the left ground-floor window of the sparrow house.
// It is Piyo's model with sparrow colours: brown cap and wings, white face and front, pink cheeks.
function addSparrow(scene){
  const h=houses.find(house=>house.id==='shelter');if(!h)return;
  new GLTFLoader().load(new URL('./assets/piyo.glb',import.meta.url).href,({scene:model})=>{
    let source;model.traverse(o=>{if(o.isSkinnedMesh||o.isMesh)source??=o;});
    if(!source)return;
    const geometry=source.geometry.clone();
    const position=geometry.attributes.position,color=geometry.attributes.color;
    const brown=new T.Color('#9a6a45').convertSRGBToLinear(),dark=new T.Color('#5c3a26').convertSRGBToLinear();
    const cream=new T.Color('#fbf3e6').convertSRGBToLinear(),pink=new T.Color('#f4a3ad').convertSRGBToLinear();
    const beak=new T.Color('#4a3a33').convertSRGBToLinear(),feet=new T.Color('#b07a5c').convertSRGBToLinear();
    const c=new T.Color();
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      c.setRGB(color.getX(i),color.getY(i),color.getZ(i));
      let out=null;
      if(c.r>.9&&c.g>.35){ // yellow body
        const head=y>.5;
        if(head)out=(y>.8||z<.12||Math.abs(x)>.3&&z<.2)?brown:cream;
        else if(Math.abs(x)>.3)out=((Math.floor(y*22)+Math.floor(z*14))%3===0)?dark:brown; // wings
        else out=z>-.02?cream:brown;
      }else if(c.r>.9&&c.g<.3)out=beak;
      else if(c.r>.6&&c.g<.2)out=y<.2?feet:pink; // feet and cheeks
      if(out)color.setXYZ(i,out.r,out.g,out.b);
    }
    color.needsUpdate=true;
    const sparrow=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
    const size=.40;geometry.computeBoundingBox();
    const bounds=geometry.boundingBox;sparrow.scale.setScalar(size/(bounds.max.y-bounds.min.y));
    const face=h.d/2+.09,windowX=-1.15,sill=.86;
    const holder=new T.Group();
    const [x,z]=toWorld(h,windowX,face+.17);
    holder.position.set(x,groundHeight(h.x,h.z)+sill,z);holder.rotation.y=h.yaw+.18;
    const shelf=new T.Mesh(new T.BoxGeometry(.62,.05,.30),matte(0x80523b));shelf.position.set(0,-.025,-.02);
    const snow=new T.Mesh(new T.BoxGeometry(.6,.02,.26),matte(0xf6f8fb));snow.position.set(0,.002,-.02);snow.scale.x=.4;snow.position.x=.2;
    sparrow.position.set(-.04,-bounds.min.y*sparrow.scale.y,0);
    holder.add(shelf,snow,sparrow);scene.add(holder);
  });
}
