// This tab-only invitation keeps the previews out of normal navigation.
// The files on a public static site are not private or access-controlled.
(() => {
  const key='usapon-friends-trial-v1';
  function check(){
    let invited=false;
    try{invited=sessionStorage.getItem(key)==='yes';}catch{}
    document.documentElement.hidden=!invited;
    if(!invited)location.replace('../');
  }
  check();
  addEventListener('pageshow',check);
  addEventListener('click',e=>{
    const link=e.target.closest?.('[data-trial-exit]');
    if(link){try{sessionStorage.removeItem(key);}catch{}}
  });
})();
