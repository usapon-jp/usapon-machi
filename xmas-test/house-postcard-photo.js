// A small in-game photo of each delivery door; never save or change the player's camera.
import {houses,easels,entrancesFor,groundHeight,inHouse} from './layout.js';

export function postcardHouseFrame(id){
  const sign=easels.find(e=>e.id===id);
  const house=sign?.house;
  if(!house)return null;
  const paired=house.id==='rabbit-pair';
  const entries=entrancesFor(house);
  const doorway=entries.find(e=>e.id===id)??entries[0];
  const singleDoor=paired&&id!=='rabbit-pair-both';
  const u=singleDoor?doorway.x:0;
  const s=Math.sin(house.yaw),c=Math.cos(house.yaw);
  const p=(u,v)=>[house.x+u*c+v*s,house.z-u*s+v*c];
  const [tx,tz]=p(u,house.d/2);
  // Prefer the furthest point with a clear line to the facade, so tight lanes
  // still frame the right door rather than the house across the street.
  const reach=singleDoor?6.0:Math.max(7.1,house.w*.99);
  let d=2.2;
  for(let v=2.45;v<=reach;v+=.25){
    const [x,z]=p(u,house.d/2+v);
    if(houses.some(h=>h!==house&&inHouse(x,z,h,.38)))break;
    d=v;
  }
  const [x,z]=p(u,house.d/2+d);
  const scale=singleDoor?2.9:Math.max(house.h+1.3,house.w/1.65);
  return {houseId:house.id,door:singleDoor?id:null,x,z,tx,tz,scale,
    y:Math.max(groundHeight(x,z)+1.65,groundHeight(house.x,house.z)+scale*.56),
    ty:groundHeight(house.x,house.z)+(singleDoor?(doorway.threshold??0)+1.12:scale*.47)};
}

export function createHousePostcardPhotos({T,renderer,scene}){
  const photos=new Map(),w=432,h=240,aspect=w/h;
  return id=>{
    if(photos.has(id))return photos.get(id);
    const f=postcardHouseFrame(id);
    if(!f||renderer.getContext().isContextLost())return '';
    const target=new T.WebGLRenderTarget(w,h);
    target.texture.colorSpace=T.SRGBColorSpace;
    const prev=renderer.getRenderTarget();
    const half=f.scale/2;
    const camera=new T.OrthographicCamera(-half*aspect,half*aspect,half,-half,.1,90);
    camera.position.set(f.x,f.y,f.z);camera.lookAt(f.tx,f.ty,f.tz);
    try{
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene,camera);
      const pixels=new Uint8Array(w*h*4);
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      if(!ctx)return '';
      const out=ctx.createImageData(w,h),stride=w*4;
      for(let row=0;row<h;row++)out.data.set(pixels.subarray(row*stride,(row+1)*stride),(h-row-1)*stride);
      ctx.putImageData(out,0,0);
      const photo=canvas.toDataURL('image/jpeg',.88);
      photos.set(id,photo);
      return photo;
    }catch{return '';}
    finally{renderer.setRenderTarget(prev);target.dispose();}
  };
}

// Reuse the actual eight ending-book houses. The three rabbit cards intentionally
// share the same two-door cottage, with the individual cards framed toward their door.
export function bookHouseId(id){
  if(id==='rabbit-pair-left'||id==='rabbit-pair-right'||id==='rabbit-pair-both')return 'rabbit-pair';
  return ['letter','gift','books','lanterns','firewood','bell','sparrow'].includes(id)?id:null;
}

export function createBookHouseIllustrations({T,renderer,scene}){
  const fallback=createHousePostcardPhotos({T,renderer,scene});
  const cache=new Map();
  let deps;
  const prepare=()=>deps??=Promise.all([
    import('./papercraft/paperkit-3d.js'),import('./ending-papercraft-assets.js'),import('./ending-village-props.js')
  ]).then(([kit,assets,props])=>({
    assets,props,paper:kit.paperTextures(renderer,{color:'#f5efe3',seed:19,size:256,unitsPerTile:8,normalStrength:1.45})
  }));
  async function build(id){
    const houseId=bookHouseId(id);
    if(!houseId)return '';
    const {assets,props,paper}=await prepare();
    if(renderer.getContext().isContextLost())return '';
    const scene=new T.Scene();
    scene.background=new T.Color(0xf8f0dd);
    const hemi=new T.HemisphereLight(0xfff7e5,0xaaa1ba,1.9);
    const key=new T.DirectionalLight(0xffe6c5,2.0);key.position.set(-4,10,8);
    scene.add(hemi,key);
    const glowTargets=[];
    const house=assets.createHousePiece(houseId,paper,{seed:100,glowTargets});
    props.attachHouseSignature3D(houseId,house,glowTargets);
    house.group.userData.follow?.(1);
    scene.add(house.group);
    const w=384,h=270,a=w/h;
    const half=Math.max(house.height*.70,house.width*.69/a);
    const camera=new T.OrthographicCamera(-half*a,half*a,half,-half,.1,90);
    const favor=id==='rabbit-pair-left'?-1:id==='rabbit-pair-right'?1:0;
    camera.position.set(6.2+2.4*favor,house.height*.95+3,20);
    camera.lookAt(favor*.75,house.height*.44,house.depth*.40);
    const target=new T.WebGLRenderTarget(w,h);
    target.texture.colorSpace=T.SRGBColorSpace;
    const prev=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      const pixels=new Uint8Array(w*h*4);
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      if(!ctx)return '';
      const image=ctx.createImageData(w,h),stride=w*4;
      for(let y=0;y<h;y++)image.data.set(pixels.subarray(y*stride,(y+1)*stride),(h-y-1)*stride);
      ctx.putImageData(image,0,0);
      return canvas.toDataURL('image/jpeg',.89);
    }finally{
      renderer.setRenderTarget(prev);target.dispose();
      const shared=new Set(Object.values(paper).filter(x=>x?.isTexture));
      const geometries=new Set(),materials=new Set(),textures=new Set();
      house.group.traverse(o=>{
        if(o.geometry)geometries.add(o.geometry);
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          if(!m)continue; materials.add(m);
          for(const x of Object.values(m))if(x?.isTexture&&!shared.has(x))textures.add(x);
        }
      });
      for(const set of [geometries,materials,textures])for(const item of set)item.dispose();
    }
  }
  return id=>{
    if(!cache.has(id))cache.set(id,build(id).catch(()=>fallback(id)).then(src=>src||fallback(id)).catch(()=> ''));
    return cache.get(id);
  };
}

// The same transparent standees used by the ending book, without redrawing them.
export function fillBookStrip(frame,{id},getHouse){
  const img=frame.querySelector('.book-strip-house');
  const chars=frame.querySelectorAll('.book-strip-crew img');
  for(const [i,file] of ['piyo.png','strawberry-santa.png'].entries()){
    const url=new URL('./assets/ending/'+file,import.meta.url);
    chars[i].src=url.href;
  }
  const useFallback=()=>Promise.resolve().then(()=>getHouse?.(id)).then(src=>{
    if(!src)return;
    img.alt='絵本のお家';img.src=src;img.hidden=false;
  }).catch(()=>{});
  if(!bookHouseId(id)){useFallback();return;}
  img.alt='絵本のお家';
  img.addEventListener('load',()=>{img.hidden=false;},{once:true});
  img.addEventListener('error',useFallback,{once:true});
  img.src=new URL('./assets/postcard-houses/'+(id==='sparrow'?'sparrow-pair':id)+'.jpg',import.meta.url).href;
}
