import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
// Simple Christmas broom (cream handle and straw, red bow with a gold bell).
// It replaces VillageSeasons.whiteBroom in the Christmas town only; the Halloween village is untouched.
// The plain procedural broom shows until the model has loaded.
export function installChristmasBroom(seasons){
  const procedural=seasons.whiteBroom;
  let loading=null;
  const load=()=>loading??=new GLTFLoader().loadAsync(new URL('./assets/christmas-broom.glb',import.meta.url).href).then(({scene})=>scene).catch(()=>null);
  seasons.whiteBroom=T=>{
    const group=new T.Group();
    const stand=procedural(T);
    group.add(stand);
    load().then(model=>{
      if(!model)return;
      group.remove(stand);
      group.add(model.clone(true));
    });
    return group;
  };
}
