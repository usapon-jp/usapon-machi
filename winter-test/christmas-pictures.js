import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {easels,groundHeight,houses} from './layout.js';

// Pictures by the doors the strawberry Santas go home to: a small wooden easel on the right of each
// door (the Santa waits on the left in the arrival scene). A door without its picture yet shows a
// paper placeholder; set `picture` in santa-destinations.js to hang the real one.
// Also the sparrow plush in the window of the sparrow house (Piyo's model, sparrow colours).

const PICTURE_W=.56,PICTURE_H=PICTURE_W*2000/1417;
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

function easel(map){
  const group=new T.Group();
  const wood=matte(0x7a5038),frameWood=matte(0x9a6a43);
  const box=(w,h,d,material,x,y,z,rx=0,rz=0)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);mesh.rotation.set(rx,0,rz);group.add(mesh);return mesh;
  };
  const lean=.13,legH=1.62;
  for(const side of [-1,1])box(.05,legH,.05,wood,side*.25,legH/2-.02,0,-lean,-side*.07);
  box(.045,legH*.96,.045,wood,0,legH*.46,-.36,.30,0);
  const tilt=new T.Group();tilt.position.set(0,0,0);tilt.rotation.x=-lean;group.add(tilt);
  const base=.56;
  const ledge=new T.Mesh(new T.BoxGeometry(PICTURE_W+.16,.05,.12),wood);ledge.position.set(0,base-.03,.06);tilt.add(ledge);
  const border=.045;
  for(const [w,h,x,y] of [[PICTURE_W+2*border,border,0,base+PICTURE_H+border/2],[PICTURE_W+2*border,border,0,base-border/2],
    [border,PICTURE_H,-(PICTURE_W+border)/2,base+PICTURE_H/2],[border,PICTURE_H,(PICTURE_W+border)/2,base+PICTURE_H/2]]){
    const piece=new T.Mesh(new T.BoxGeometry(w,h,.05),frameWood);piece.position.set(x,y,.07);tilt.add(piece);
  }
  const back=new T.Mesh(new T.BoxGeometry(PICTURE_W,PICTURE_H,.02),matte(0xe8dcc8));back.position.set(0,base+PICTURE_H/2,.05);tilt.add(back);
  const picture=new T.Mesh(new T.PlaneGeometry(PICTURE_W,PICTURE_H),
    new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.16}));
  picture.position.set(0,base+PICTURE_H/2,.062);tilt.add(picture);
  // Snow on the top of the frame.
  const snow=new T.Mesh(new T.BoxGeometry(PICTURE_W+.1,.03,.07),matte(0xf6f8fb));snow.position.set(0,base+PICTURE_H+border+.012,.07);tilt.add(snow);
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
    const feet=[[-.26,.1],[.26,.1],[0,-.4]].map(([a,b])=>{const [px,pz]=toWorld(h,u+a,v+b);return walkHeight(px,pz);});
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
