const KEY='usapon-winter-icon-tutorial-v1';

export function createIconTutorial(entries){
  const seen=new Set();
  try{
    const saved=JSON.parse(localStorage.getItem(KEY));
    if(Array.isArray(saved))saved.forEach(id=>seen.add(id));
  }catch{}
  const queue=[];
  const bubble=document.createElement('div');
  bubble.className='icon-tutorial';
  bubble.setAttribute('role','status');
  bubble.hidden=true;
  document.body.append(bubble);
  let shown=null;

  for(const entry of entries){
    const [button,,ready]=entry;
    button.addEventListener('click',()=>{
      if(!ready()&&!queue.includes(entry))return;
      seen.add(button.id);
      try{localStorage.setItem(KEY,JSON.stringify([...seen]));}catch{}
      if(shown===entry)hide();
    });
  }

  function hide(){
    shown?.[0].classList.remove('icon-tutorial-glow');
    shown=null;
    bubble.hidden=true;
  }

  return {update(blocked){
    for(const entry of entries){
      if(!seen.has(entry[0].id)&&entry[2]()&&!queue.includes(entry))queue.push(entry);
    }
    while(queue.length&&seen.has(queue[0][0].id))queue.shift();
    const next=queue[0];
    if(blocked||!next||next[0].hidden||!next[0].getClientRects().length){
      if(shown)hide();
      return;
    }
    if(shown!==next){
      hide();
      shown=next;
      next[0].classList.add('icon-tutorial-glow');
      bubble.hidden=false;
      bubble.textContent=next[1];
    }
    const {left,right,bottom}=next[0].getBoundingClientRect();
    const width=bubble.offsetWidth;
    const center=(left+right)/2;
    const x=Math.max(8,Math.min(innerWidth-width-8,center-width/2));
    bubble.style.left=x+'px';
    bubble.style.top=(bottom+9)+'px';
    bubble.style.setProperty('--tail',(center-x)+'px');
  }};
}
