// A quiet test shortcut in Settings, checked entirely on the device.
// This is a shared invitation on a static site, not an authorization boundary.
const text={
  open:'あいことば',label:'あいことばを 入れてね',submit:'決定',
  wrong:'あいことばが ちがうみたい。もう一度 入れてね。',
  retry:'もう一度 ためしてね。',again:'ほうきで あそぶ'
};
const friendsInvite='cb29707e8a46d657f08e2315a4c610309b26e5f2ee3b34e4eda4949841a3e303';
const friendsSession='usapon-friends-trial-v1';
const invitation='1db5a5e05ac6f8ae5af0f84a64423cd09f3ea75152e38b34a42abed12c31ee3d';
async function digest(word){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(word));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function matches(input){
  const word=input.normalize('NFKC').replace(/\s/g,'')
    .replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-96));
  if(!word)return false;
  return await digest(word)===invitation;
}
export function installTrialEntry(play,unlocked=false,{friends=false,menuId='mMenu',container='.mp[data-mt="help"]'}={}){
  const menu=document.getElementById(menuId);
  if(friends){
    // Going back to the village closes admission; the code never goes into a URL.
    const leave=()=>{try{sessionStorage.removeItem(friendsSession);}catch{}};
    leave();
    addEventListener('pageshow',e=>{if(e.persisted)leave();});
  }
  const root=document.createElement('div');
  root.className='trial-entry';
  root.innerHTML=`<button type="button" class="trial-open" aria-controls="trial-word" aria-expanded="false">${text.open}</button>
    <form id="trial-word" hidden autocomplete="off">
      <div><input type="text" maxlength="48" enterkeyhint="go" aria-label="${text.open}" placeholder="${text.label}" autocapitalize="off" spellcheck="false" aria-describedby="trial-note">
      <button class="btn" type="submit">${text.submit}</button></div>
      <p role="status" id="trial-note"></p>
    </form>`;
  menu.querySelector(container).append(root);
  const open=root.querySelector('.trial-open'),form=root.querySelector('form');
  let again;
  if(friends&&play){
    again=document.createElement('button');
    again.type='button';again.className='trial-open';again.textContent=text.again;
    again.hidden=!unlocked;
    again.addEventListener('click',launch);
    root.insertBefore(again,form);
  }
  const input=form.querySelector('input'),note=form.querySelector('p'),submit=form.querySelector('button');
  let revision=0;
  // Mobile keyboards can shrink the visual viewport without resizing #game.
  const viewport=window.visualViewport;
  function fitKeyboard(){
    if(form.hidden||!viewport)return;
    menu.style.top=viewport.offsetTop+'px';
    menu.style.height=viewport.height+'px';
    form.scrollIntoView({block:'nearest'});
  }
  viewport?.addEventListener('resize',fitKeyboard);
  viewport?.addEventListener('scroll',fitKeyboard);
  function clear(){
    menu.style.removeProperty('top');menu.style.removeProperty('height');
    revision++;submit.disabled=false;input.value='';note.textContent='';
    form.hidden=true;open.setAttribute('aria-expanded','false');
  }
  function launch(){
    input.blur();clear();
    unlocked=true;
    if(again)again.hidden=false;
    else{open.textContent=text.again;open.removeAttribute('aria-expanded');}
    play();
  }
  if(unlocked&&!again){open.textContent=text.again;open.removeAttribute('aria-expanded');}
  open.onclick=()=>{
    if(unlocked&&!again){launch();return;}
    if(!form.hidden){clear();return;}
    form.hidden=false;open.setAttribute('aria-expanded','true');
    input.focus();fitKeyboard();
  };
  input.oninput=()=>{note.textContent='';revision++;submit.disabled=false;};
  input.onkeydown=e=>{
    if(e.key==='Escape'&&!e.isComposing){e.preventDefault();clear();open.focus();}
    e.stopPropagation();
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    const ticket=++revision;
    const word=input.value;
    const result=await (async()=>{
      if(friends&&word.trim()&&await digest(word.trim())===friendsInvite)return 'friends';
      return play&&await matches(word)?'broom':'wrong';
    })().catch(()=>null);
    if(ticket!==revision||!menu.classList.contains('on'))return;
    if(result==='broom'){launch();return;}
    if(result==='friends'){
      try{
        sessionStorage.setItem(friendsSession,'yes');
      }catch{
        submit.disabled=false;
        note.textContent='このブラウザでは開けないみたい。別のブラウザで ためしてね。';
        return;
      }
      input.blur();clear();
      location.assign(new URL('./trial-games/',import.meta.url).href);
      return;
    }
    submit.disabled=false;
    note.textContent=result===null?text.retry:text.wrong;
    input.focus();input.select();note.scrollIntoView({block:'nearest'});
  };
  new MutationObserver(()=>{if(!menu.classList.contains('on')&&(!unlocked||friends))clear();})
    .observe(menu,{attributes:true,attributeFilter:['class']});
}
