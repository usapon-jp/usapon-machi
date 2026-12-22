// お守りの作品の置き場（IndexedDB usapon-omamori / works）。
// お守り屋さん（omamori/）が書き、販売（suzuri/）と村が読む。形は おはぎ手帳の 01_共通仕様.md の 4。
//   { v:1, id, createdAt, updatedAt, title, design, image:Blob(image/png 737×1162), source }
export const IMAGE={width:737,height:1162,type:'image/png'};
const DB='usapon-omamori',STORE='works';
let opening=null;

function open(){
  opening??=new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB,1);
    request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'id'});
    request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();opening=null;};resolve(request.result);};
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('blocked'));
  }).catch(error=>{opening=null;throw error;});
  return opening;
}
async function run(mode,work){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(STORE,mode),request=work(tx.objectStore(STORE));
    tx.oncomplete=()=>resolve(request.result);
    tx.onerror=tx.onabort=()=>reject(tx.error);
  });
}

export const newId=()=>'om-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// 新しい順
export async function listWorks(){
  return (await run('readonly',store=>store.getAll())).sort((a,b)=>b.updatedAt-a.updatedAt);
}
export const getWork=async id=>await run('readonly',store=>store.get(id))??null;
export async function saveWork(work){
  if(!work.id||!work.title||!(work.image instanceof Blob)||work.image.type!==IMAGE.type)throw new Error('お守りの形が ちがいます');
  const now=Date.now(),row={source:'editor',createdAt:now,...work,v:1,updatedAt:now};
  await run('readwrite',store=>store.put(row));
  return row;
}
export const removeWork=id=>run('readwrite',store=>store.delete(id));
