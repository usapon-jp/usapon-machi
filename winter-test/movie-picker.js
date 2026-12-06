// Test build: ?movies shows a ムービー button to watch each scene on its own, without playing up to it.
// index.html keeps the progress in memory for this URL, so the real save in the browser is untouched.
import {tree} from './layout.js';

const MOVIES=[
  {id:'m0',label:'M0　おきがえ（ぽんっ！）',spot:()=>[4.4,-69.98,Math.PI]},
  {id:'m1',label:'M1　1けんめ：スティック',spot:door=>{
    const p=door.house.localToWorld(door.house.position.clone().set(door.entry.x,0,door.frontZ+2.2));
    return [p.x,p.z];
  }},
  // M2 starts at the door of the bear house (a 2nd letter), a short walk from the tailor.
  {id:'m2',label:'M2　2けんめ：コイン',spot:()=>[-2.6,-70.06,-Math.PI/2]},
  {id:'m3',label:'M3　さいごのサンタ：ほうき',spot:()=>[-15,-83]},
  {id:'m4',label:'M4　ツリーが 大きく なる',spot:()=>[tree.x+tree.radius+4.5,tree.z]},
  {id:'m5',label:'M5　ゴールと 飛び出す絵本',spot:()=>[tree.x+1.5,tree.z+tree.radius+2.5,Math.PI]},
];

export function createMoviePicker({season,player,walkHeight,rig,door,hud}){
  const open=document.createElement('button');
  open.type='button';open.className='movie-picker-open';open.textContent='ムービー';
  const panel=document.createElement('section');
  panel.className='movie-picker';panel.hidden=true;
  const title=document.createElement('strong');title.textContent='ムービーを えらんでね';
  const note=document.createElement('p');note.textContent='テスト用です。このURLでは 進み具合は 保存されません。';
  panel.append(title,note);
  for(const m of MOVIES){
    const b=document.createElement('button');b.type='button';b.textContent=m.label;
    b.onclick=()=>{
      const [x,z,yaw]=m.spot(door);
      panel.hidden=true;
      const started=season.movie(m.id,()=>{
        season.land();
        player.position.set(x,walkHeight(x,z),z);
        if(yaw!==undefined)player.rotation.y=yaw;
        rig.update(0,true);
      });
      if(!started)hud.toast('じゅんびちゅう…\nもういちど おしてね',2000);
    };
    panel.append(b);
  }
  const close=document.createElement('button');close.type='button';close.className='movie-picker-close';close.textContent='とじる';
  close.onclick=()=>{panel.hidden=true;};
  panel.append(close);
  open.onclick=()=>{panel.hidden=!panel.hidden;};
  document.body.append(open,panel);
  (function tick(){
    const busy=season.meeting.active()||hud.anyModal();
    open.hidden=busy;if(busy)panel.hidden=true;
    requestAnimationFrame(tick);
  })();
}
