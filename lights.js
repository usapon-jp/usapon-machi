import * as T from 'three';
import {bridge,canWalk,entrancesFor,groundHeight,houses,northFir,streetLamps,tree,bridgeHeight} from './layout.js';
import {plazaTreeBase,townAwnings,townFirs} from './town.js';

// "ひかりのたね": with the stick, Piyo lights up street lamps, firs, the bridge rails, house eaves
// and the big tree in the plaza. Each light uses seeds (the big tree uses 3); she has 3 at first
// and 2 more for each strawberry Santa taken home. Turning a light off gives its seeds back.
// What is lit is kept in this browser.
const KEY='usapon-village-lights-v1';
const BULBS=[0xff5a6e,0xfff3c4,0x8fe3a7,0xffd36b,0x9cc8ff];

// Radius of the fir model (assets/fir.glb, 1 m tall) at ten heights, so the bulbs sit on its branches.
const FIR_PROFILE=[.077,.219,.239,.226,.22,.21,.17,.163,.129,.054];
function firRadius(u){
  const k=Math.max(0,Math.min(9,u*10-.5)),i=Math.floor(k),f=k-i;
  return FIR_PROFILE[i]+(FIR_PROFILE[Math.min(9,i+1)]-FIR_PROFILE[i])*f;
}
// A spiral of bulbs around a fir drawn at (x,y,z) with model scale (sx,sy,sz).
function firSpiral(x,y,z,sx,sy,sz,count,turns){
  const points=[];
  for(let j=0;j<count;j++){
    const u=.13+.8*j/count,a=u*Math.PI*2*turns,r=firRadius(u)*.94;
    points.push([x+Math.cos(a)*r*sx,y+u*sy,z+Math.sin(a)*r*sz]);
  }
  return points;
}
function load(){try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v:[];}catch{return [];}}
function save(list){try{localStorage.setItem(KEY,JSON.stringify(list));return true;}catch{return false;}}

function haloTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d'),glow=g.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'rgba(255,255,255,1)');glow.addColorStop(.3,'rgba(255,255,255,.5)');glow.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=glow;g.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

export function createLights({scene,off=false}){
  const halo=haloTexture();
  const bulbGeometry=new T.SphereGeometry(.055,8,6);
  const bulbMaterials=BULBS.map(color=>new T.MeshBasicMaterial({color}));
  // Each lit place draws its bulbs as one instanced mesh and one set of glow points per colour, so
  // lighting many places (up to 21 seeds) only adds a few draw calls each instead of two per bulb.
  // Glow points are sized like the old sprites (world size / tan of half the 45° view).
  const haloMaterials=new Map();
  const haloMaterial=(k,size)=>{
    const key=k+'/'+size;
    if(!haloMaterials.has(key)){
      const material=new T.PointsMaterial({map:halo,color:BULBS[k],size:.42*size/Math.tan(Math.PI/8),
        sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55});
      material.userData.k=k;haloMaterials.set(key,material);
    }
    return haloMaterials.get(key);
  };
  const matrix=new T.Matrix4();
  function bulbs(points,group,size=1){
    BULBS.forEach((_,k)=>{
      const mine=points.filter((_,i)=>i%BULBS.length===k);
      if(!mine.length)return;
      const mesh=new T.InstancedMesh(bulbGeometry,bulbMaterials[k],mine.length);
      mine.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,matrix.makeScale(size,size,size).setPosition(x,y,z)));
      mesh.computeBoundingSphere();group.add(mesh);
      const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(mine.flat(),3));
      group.add(new T.Points(geometry,haloMaterial(k,size)));
    });
  }
  // Every place that can be lit: where Piyo stands to light it (x,z), its cost and how its lights look.
  const spots=[];
  streetLamps.forEach(([x,z],i)=>spots.push({id:'lamp-'+i,name:'街灯',x,z,cost:1,build(group){
    // Same placement as town.js (assets/lamp.glb is 4.1 m tall, drawn at .79-.84 scale, 2.5 cm sunk).
    const scale=.79+(i%3)*.027,base=groundHeight(x,z)-.025;
    const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffd98a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.9}));
    glow.position.set(x,base+3.33*scale,z);glow.scale.setScalar(2.2);group.add(glow); // the lantern glass (3.0-3.7 m in the model)
    // a string of bulbs wound round the post (model 1.0-2.75 m, about 7 cm thick)
    const wound=[];
    for(let j=0;j<=26;j++){const u=j/26,a=u*Math.PI*2*5,h=1.0+1.75*u,r=(h<1.3?.11:.085)*scale;wound.push([x+Math.cos(a)*r,base+h*scale,z+Math.sin(a)*r]);}
    bulbs(wound,group,.75);
  }}));
  // Same scales as town.js draws them: the north fir (5.9, 4.65, 5.1), street firs (h, h, h).
  const firs=[{x:northFir.x,z:northFir.z,y:groundHeight(northFir.x,northFir.z)-.11,sx:5.9,sy:4.65,sz:5.1}]
    .concat(townFirs.filter(f=>[[2.6,0],[-2.6,0],[0,2.6],[0,-2.6]].some(([dx,dz])=>canWalk(f.x+dx,f.z+dz,.3)))
      .map(f=>({...f,sx:f.h,sy:f.h,sz:f.h})));
  firs.forEach(f=>spots.push({id:'fir-'+Math.round(f.x*10)+'_'+Math.round(f.z*10),name:'もみの木',x:f.x,z:f.z,reach:f.sx*.24+2.2,cost:1,build(group){
    bulbs(firSpiral(f.x,f.y,f.z,f.sx,f.sy,f.sz,Math.round(16+f.sy*4),4.5),group);
  }}));
  for(const side of [-1,1])spots.push({id:'bridge-'+(side<0?'w':'e'),name:'橋の手すり',x:bridge.x+side*(bridge.halfWidth-.6),z:(bridge.a+bridge.b)/2,
    reach:(bridge.b-bridge.a)/2+1.2,cost:1,build(group){
      const points=[];for(let j=0;j<=22;j++){const z=bridge.a+(bridge.b-bridge.a)*j/22;points.push([bridge.x+side*(bridge.halfWidth-.05),bridgeHeight(z)+.95,z]);}
      bulbs(points,group);
    }});
  // Houses: bulbs under the eaves all the way round (so a lit house shows from every side),
  // under the shop awnings, and a little lantern on each side of the front door.
  const lantern=new T.MeshBasicMaterial({color:0xffe3a0});
  houses.forEach(h=>{
    const s=Math.sin(h.yaw),c=Math.cos(h.yaw),ground=groundHeight(h.x,h.z),eave=ground+.24+h.h+.12;
    const at=(lx,lz)=>[h.x+lx*c+lz*s,h.z-lx*s+lz*c];
    const [fx,fz]=at(0,h.d/2+.18);
    spots.push({id:'eave-'+h.id,name:'お家',x:fx+s*1.2,z:fz+c*1.2,reach:Math.max(3,h.w/2+1),cost:1,build(group){
      const points=[];
      const edge=(ax,az,bx,bz)=>{
        const n=Math.max(5,Math.round(Math.hypot(bx-ax,bz-az)*4));
        for(let j=0;j<n;j++){const u=j/n,[x,z]=at(ax+(bx-ax)*u,az+(bz-az)*u);points.push([x,eave-Math.sin(u*Math.PI*Math.max(2,Math.round(n/6)))**2*.14,z]);}
      };
      const W=h.w/2+.16,D=h.d/2+.18;
      edge(-W,D,W,D);edge(W,D,W,-D);edge(W,-D,-W,-D);edge(-W,-D,-W,D);
      for(const awning of townAwnings.filter(a=>a.houseId===h.id)){
        const n=Math.round(awning.width*4);
        for(let j=0;j<=n;j++){const [x,y,z]=awning.local(awning.center-awning.width/2+awning.width*j/n,awning.y-.06,awning.face+awning.depth);points.push([x,y,z]);}
      }
      bulbs(points,group,1.3);
      for(const entry of entrancesFor(h)??[]){
        for(const side of [-1,1]){
          const [x,z]=at(entry.x+side*(entry.doorWidth/2+.36),h.d/2+.14),y=entry.base+entry.threshold+1.45;
          const box=new T.Mesh(new T.BoxGeometry(.16,.24,.16),lantern);box.position.set(x,y,z);box.rotation.y=h.yaw;group.add(box);
          const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffd98a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.85}));
          glow.position.set(x,y,z);glow.scale.setScalar(1.1);group.add(glow);
        }
      }
    }});
  });
  // お正月の広場は 大門松なので、ツリーの光は つけない
  if(document.documentElement.dataset.season===undefined)spots.push({id:'plaza-tree',name:'広場の大きなツリー',x:tree.x,z:tree.z,reach:tree.radius+2.6,cost:3,build(group){
    const y0=plazaTreeBase.y,width=tree.height*.935;
    // only above the planter (the lowest branches sit inside it)
    bulbs(firSpiral(tree.x,y0,tree.z,width,tree.height,width,120,7).filter(([,y])=>y>y0+tree.sink+tree.planterHeight+.5),group,1.25);
    const star=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffe48a,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    star.position.set(tree.x,y0+tree.height*.97,tree.z);star.scale.setScalar(2.2);group.add(star);
  }});

  const lit=new Map();
  function turnOn(spot){const group=new T.Group();spot.build(group);scene.add(group);lit.set(spot.id,{spot,group});}
  if(!off)for(const id of load()){const spot=spots.find(s=>s.id===id);if(spot)turnOn(spot);}
  const used=()=>[...lit.values()].reduce((n,{spot})=>n+spot.cost,0);
  function nearest(p){
    let best=null,bd=Infinity;
    for(const spot of spots){const d=Math.hypot(p.x-spot.x,p.z-spot.z);if(d<(spot.reach??3)&&d<bd){bd=d;best=spot;}}
    return best;
  }
  function toggle(spot,total){
    if(lit.has(spot.id)){
      const {group}=lit.get(spot.id);scene.remove(group);lit.delete(spot.id);save([...lit.keys()]);return 'off';
    }
    if(used()+spot.cost>total)return 'short';
    turnOn(spot);save([...lit.keys()]);return 'on';
  }
  let time=0;
  function update(dt){
    time+=dt;
    haloMaterials.forEach(m=>{m.opacity=.4+.25*Math.sin(time*2.2+m.userData.k*1.3);});
  }
  return {nearest,toggle,used,isLit:id=>lit.has(id),count:()=>lit.size,update};
}
