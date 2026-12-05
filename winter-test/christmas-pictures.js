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
function easel(map,tint=null){
  const group=new T.Group();
  const board=new T.Group();board.position.y=signLift;board.scale.setScalar(signScale);group.add(board);
  loadSign().then(model=>{
    if(!model)return;
    const sign=model.clone();
    // A coloured stand (the tailor's): its own materials, tinted over the wood.
    if(tint)sign.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(tint);}});
    board.add(sign);
  });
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

// The tailor's 営業中 board: cream paper with a strawberry-red frame, spools of thread and a little dress.
function openSignTexture(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=724;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff6e6';g.fillRect(0,0,512,724);
  g.strokeStyle='#d9485a';g.lineWidth=18;g.strokeRect(22,22,468,680);
  g.strokeStyle='#f3b3ba';g.lineWidth=5;g.setLineDash([16,12]);g.strokeRect(48,48,416,628);g.setLineDash([]);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#8a4a52';g.font='bold 52px sans-serif';g.fillText('仕立て屋さん',256,120);
  // ribbon with 営業中
  g.fillStyle='#d9485a';g.beginPath();g.moveTo(60,200);g.lineTo(452,200);g.lineTo(430,250);g.lineTo(452,300);g.lineTo(60,300);g.lineTo(82,250);g.closePath();g.fill();
  g.fillStyle='#fff6e6';g.font='bold 78px sans-serif';g.fillText('営業中',256,252);
  g.fillStyle='#c97a3a';g.font='bold 34px sans-serif';g.fillText('OPEN',256,345);
  // spools
  const spool=(x,y,color)=>{
    g.fillStyle='#d9a873';g.fillRect(x-34,y-58,68,14);g.fillRect(x-34,y+44,68,14);
    g.fillStyle=color;g.fillRect(x-26,y-44,52,88);
    g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=3;
    for(let k=-36;k<=36;k+=12){g.beginPath();g.moveTo(x-26,y+k);g.lineTo(x+26,y+k+5);g.stroke();}
  };
  spool(130,500,'#c94a5a');spool(382,500,'#3f8f8a');
  // dress
  g.fillStyle='#f0cf7a';g.beginPath();g.moveTo(232,420);g.lineTo(280,420);g.lineTo(292,455);g.lineTo(322,580);g.lineTo(190,580);g.lineTo(220,455);g.closePath();g.fill();
  g.fillStyle='#d9485a';g.fillRect(214,452,84,14);
  g.strokeStyle='#8a4a52';g.lineWidth=4;g.beginPath();g.moveTo(256,420);g.quadraticCurveTo(256,396,272,392);g.stroke();
  // thread from the red spool
  g.strokeStyle='#c94a5a';g.lineWidth=4;g.beginPath();g.moveTo(156,470);g.bezierCurveTo(200,640,320,660,356,610);g.stroke();
  g.fillStyle='#8a4a52';g.font='bold 30px sans-serif';g.fillText('おようふくと こうかん',256,640);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

export function createChristmasPictures({scene,definitions,walkHeight,isHome=()=>true,shopOpen=()=>false}){
  const loader=new T.TextureLoader();
  const shown=new Map();
  const star=starTexture();
  const popping=[];
  const upNow=id=>id==='tailor-open'?shopOpen():isHome(id);
  const signs=[...definitions,{id:'tailor-open',tint:0xf6a6ae}];
  for(const definition of signs){
    const spot=easels.find(e=>e.id===definition.id);if(!spot)continue;
    const {house:h,u,v}=spot;
    const map=definition.tint?openSignTexture():placeholderTexture(definition.name.replace('のお家の','のお家の\n'));
    const {group,picture}=easel(map,definition.tint);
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
    spot.shown=group.visible=upNow(definition.id);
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
  function hideAll(){for(const [id,entry] of shown){entry.spot.shown=entry.group.visible=upNow(id);}}
  return {easels:shown,reveal,update,refresh:hideAll};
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
