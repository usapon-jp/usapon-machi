/* テスト用ページの「別のセーブ」。テストページだけが、どのスクリプトよりも先に読む（tools/build-test-site.mjs が入れる）。
   usapon-jp.github.io のページは どれも同じ保存場所を使うので、名前の頭に印をつけて 本番の記録と分ける。
   本番のページには読みこまない。 */
(()=>{
'use strict';
const MARK='test-shogatsu:';
function separate(name){
  let real=null;
  try{real=window[name];real.getItem(MARK);}catch{return;}
  const keys=()=>{const out=[];for(let i=0;i<real.length;i++){const k=real.key(i);if(k.startsWith(MARK))out.push(k.slice(MARK.length));}return out;};
  const api={
    getItem:k=>real.getItem(MARK+k),setItem:(k,v)=>real.setItem(MARK+k,v),removeItem:k=>real.removeItem(MARK+k),
    clear:()=>keys().forEach(k=>real.removeItem(MARK+k)),key:i=>keys()[i]??null
  };
  // Object.keys(localStorage) や localStorage.foo でも 印つきの中だけが見えるように
  const view=new Proxy(api,{
    get:(o,k)=>k==='length'?keys().length:k in o?o[k]:typeof k==='string'?o.getItem(k)??undefined:undefined,
    set:(o,k,v)=>{o.setItem(k,v);return true;},
    has:(o,k)=>k==='length'||k in o||o.getItem(k)!==null,
    deleteProperty:(o,k)=>{o.removeItem(k);return true;},
    ownKeys:()=>keys(),
    getOwnPropertyDescriptor:(o,k)=>{
      const value=o.getItem(k);
      return value===null?undefined:{value,writable:true,enumerable:true,configurable:true};
    }
  });
  Object.defineProperty(window,name,{configurable:true,value:view});
}
separate('localStorage');separate('sessionStorage');

if(window.IDBFactory){
  const {open,deleteDatabase,databases}=IDBFactory.prototype;
  IDBFactory.prototype.open=function(name,...rest){return open.call(this,MARK+name,...rest);};
  IDBFactory.prototype.deleteDatabase=function(name){return deleteDatabase.call(this,MARK+name);};
  if(databases)IDBFactory.prototype.databases=async function(){
    return (await databases.call(this)).filter(d=>d.name.startsWith(MARK)).map(d=>({...d,name:d.name.slice(MARK.length)}));
  };
}
// ほかのタブでの変更も、印を外した名前で伝える
addEventListener('storage',event=>{
  if(!event.isTrusted)return;
  event.stopImmediatePropagation();
  if(!event.key?.startsWith(MARK))return;
  const copy=new Event('storage');
  for(const [k,v] of Object.entries({key:event.key.slice(MARK.length),oldValue:event.oldValue,newValue:event.newValue,url:event.url}))
    Object.defineProperty(copy,k,{value:v});
  dispatchEvent(copy);
},true);
// サービスワーカーと そのキャッシュは 本番と まざるので、テスト版では登録しない
if('serviceWorker' in navigator)navigator.serviceWorker.register=()=>Promise.reject(new Error('test area'));
window.USAPON_TEST_AREA=MARK;

addEventListener('DOMContentLoaded',()=>{
  const tag=document.createElement('div');
  tag.textContent='テスト版';
  tag.style.cssText='position:fixed;z-index:2147483000;left:50%;top:env(safe-area-inset-top,0);transform:translateX(-50%);padding:1px 10px 2px;border-radius:0 0 8px 8px;background:#5b3a63;color:#fff;font:700 10px/1.5 sans-serif;pointer-events:none;opacity:.8';
  document.body.append(tag);
});
})();
