// This entry has no access to the village's saves or album. If an environment
// refuses the isolated store, do not load any of the shared village scripts.
const memory = new Map();
const store = {
  getItem(key){ return memory.get(String(key)) ?? null; },
  setItem(key, value){ memory.set(String(key), String(value)); },
  removeItem(key){ memory.delete(String(key)); },
  clear(){ memory.clear(); },
  key(index){ return Array.from(memory.keys())[index] ?? null; },
  get length(){ return memory.size; }
};
const album = {
  create:() => ({
    list:async() => [], put:async() => false, remove:async() => {}, full:async() => null
  }),
  merge:(_, recent) => recent,
  tabs:[['all','すべて']]
};
function loadShared(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('../'+name,import.meta.url).href;
    script.addEventListener('load',resolve,{once:true});
    script.addEventListener('error',reject,{once:true});
    document.head.append(script);
  });
}
try {
  Object.defineProperty(window,'localStorage',{value:store});
  if(window.localStorage!==store)throw new Error('Isolated game store not available');
  window.SeasonAlbumStore = album;
  for(const name of ['christmas-music.js','winter-audio.js','santa-guide.js','season-tools.js','winter-coins.js'])await loadShared(name);
  const {startFlight}=await import('./game.js');
  await startFlight();
} catch(error) {
  console.error(error);
  document.getElementById('gift-status').textContent='ほうきを ひらけなかったよ。ページを ひらきなおすか、プレゼントに もどってね。';
}
