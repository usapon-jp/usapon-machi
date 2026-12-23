// 絵を この端末に保存する・だれかに送る。お守り屋さんと グッズの画面で つかう。
// iPhone は ページから写真に直接しまえないので、共有の画面の「画像を保存」を つかってもらう。ほかの端末は すぐ保存できる。
export const viaShare=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const canShare=file=>!!navigator.canShare?.({files:[file]});
export const canSend=!viaShare&&matchMedia('(pointer:coarse)').matches&&canShare(new File([''],'a.png',{type:'image/png'}));
// 送れたら true、とじたら false
export async function send(file){
  try{await navigator.share({files:[file]});return true;}
  catch(error){if(error.name==='AbortError')return false;throw error;}
}
// 画面に出す ことばを返す（出さなくてよい時は 空）
export async function save(file){
  if(viaShare&&canShare(file)){await send(file);return '';}
  const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=file.name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),4000);
  return '画像を 保存しました（「ダウンロード」の中）';
}
