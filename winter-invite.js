// A quiet test shortcut in Settings, checked entirely on the device.
// This is a shared invitation on a static site, not an authorization boundary.
const text={
  open:'あいことば',label:'あいことばを 入れてね',submit:'決定',
  wrong:'あいことばが ちがうみたい。もう一度 入れてね。',
  retry:'もう一度 ためしてね。',again:'ほうきで あそぶ'
};
const invitation='1db5a5e05ac6f8ae5af0f84a64423cd09f3ea75152e38b34a42abed12c31ee3d';
async function matches(input){
  const word=input.normalize('NFKC').replace(/\s/g,'')
    .replace(/[ァ-ヶ]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-96));
  if(!word)return false;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(word));
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===invitation;
}
export function installTrialEntry(play,unlocked=false){
  const menu=document.getElementById('mMenu');
  const root=document.createElement('div');
  root.className='trial-entry';
  root.innerHTML=`<button type="button" class="trial-open" aria-controls="trial-word" aria-expanded="false">${text.open}</button>
    <form id="trial-word" hidden autocomplete="off">
      <div><input type="text" maxlength="48" enterkeyhint="go" aria-label="${text.open}" placeholder="${text.label}" autocapitalize="off" spellcheck="false" aria-describedby="trial-note">
      <button class="btn" type="submit">${text.submit}</button></div>
      <p role="status" id="trial-note"></p>
    </form>`;
  menu.querySelector('.mp[data-mt="help"]').append(root);
  const open=root.querySelector('.trial-open'),form=root.querySelector('form');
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
    unlocked=true;open.textContent=text.again;open.removeAttribute('aria-expanded');
    play();
  }
  if(unlocked){open.textContent=text.again;open.removeAttribute('aria-expanded');}
  open.onclick=()=>{
    if(unlocked){launch();return;}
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
    const ok=await matches(input.value).catch(()=>null);
    if(ticket!==revision||!menu.classList.contains('on'))return;
    if(ok){launch();return;}
    submit.disabled=false;
    note.textContent=ok===null?text.retry:text.wrong;
    input.focus();input.select();note.scrollIntoView({block:'nearest'});
  };
  new MutationObserver(()=>{if(!menu.classList.contains('on')&&!unlocked)clear();})
    .observe(menu,{attributes:true,attributeFilter:['class']});
}
