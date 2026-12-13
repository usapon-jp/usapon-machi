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
