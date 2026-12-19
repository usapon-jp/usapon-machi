// The adapter exposes just the three release prize keys to native storage.
import {REWARD_KEYS} from './reward-keys.js';

const persistent = new Set(Object.values(REWARD_KEYS)), memory = new Map();
let native;
try { native = window.localStorage; } catch {}
const store = {
  getItem(key) {
    key = String(key);
    return persistent.has(key) ? native?.getItem(key) ?? null : memory.get(key) ?? null;
  },
  setItem(key, value) {
    key = String(key); value = String(value);
    if (persistent.has(key)) {
      if (!native) throw new Error('Prize storage unavailable');
      native.setItem(key, value);
    } else memory.set(key, value);
  },
  removeItem(key) { memory.delete(String(key)); },
  clear() { memory.clear(); },
  key(index) { return Array.from(memory.keys())[index] ?? null; },
  get length() { return memory.size; }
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
  if (new URLSearchParams(location.search).get('xmas') === '1') {
    document.querySelector('#gift-loading a')?.setAttribute('href', '../christmas-present/?xmas=1');
  }
  const {startFlight}=await import('./game.js?v=5');
  await startFlight();
} catch(error) {
  console.error(error);
  document.getElementById('gift-status').textContent='ほうきを ひらけなかったよ。ページを ひらきなおすか、プレゼントに もどってね。';
}
