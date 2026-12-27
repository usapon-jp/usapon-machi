// Supabase に置くのは このファイルだけ。中身は usapon-machi の 決まった版（コミット）から読む。
// 直したら：コミットして push → 下の2か所の版を その番号に替えて（__COMMIT__）→ valentine-goods を置きなおす。
import {serve,suzuriWith,dbWith} from 'https://raw.githubusercontent.com/usapon-jp/usapon-machi/__COMMIT__/valentine/server/main.js';
import {Resvg,initWasm} from 'npm:@resvg/resvg-wasm@2.6.2';
const HOME='https://raw.githubusercontent.com/usapon-jp/usapon-machi/__COMMIT__/';
const get=async(url:string)=>{const r=await fetch(url);if(!r.ok)throw new Error(`${r.status} ${url}`);return new Uint8Array(await r.arrayBuffer());};
const env=(name:string)=>Deno.env.get(name)??'';
let ready:Promise<void>|null=null;
const resvg=async()=>{ready??=get('https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm').then(initWasm).catch(error=>{ready=null;throw error;});await ready;return Resvg;};
Deno.serve(serve({
  read:(path:string)=>get(HOME+path),resvg,salt:env('SUPABASE_SERVICE_ROLE_KEY'),
  db:dbWith(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY')),suzuri:suzuriWith(env('suzuri').trim())
}));
