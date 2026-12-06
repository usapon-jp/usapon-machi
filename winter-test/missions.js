/* やってみよう（ミッション）: 城下町の あちこちで ためしてみる 小さな おしごと。ぜんぶ自由（やらなくてもエンディングまで行ける）。
   設計メモ flow_design_v2 ⑦（フミオ 2026-12-03）:
   - 3種類: たね系（ひかりのたね +2こ）・コイン系（コイン 3まい）・両方系（コイン 4まい＋たね 2こ）
   - 時間差で出す: 1人目のサンタ（スティックの練習）のあとは たね系だけ。2人目のサンタでコインが開いて、
     仕立て屋さんの案内が終わったら「ミッションが ふえたよ！」でコイン系・両方系がくわわる。
   - コイン: お手紙（2〜9人目）3まい×8＋コイン系 3まい×4＋両方系 4まい×3＝48まい＝仕立て屋さんの服 ぜんぶ（3+8+11+12+14）
   - たね: たね系 2こ×4＋両方系 2こ×3＝14こ（お手紙の 5+2×8=21こ に足して 最大35こ）
   保存: localStorage usapon-winter-missions-v1 = {done:[id...], seen:'seed'|'all', opened:'seed'|'all', paid:お手紙のコインを払った人数}
   「はじめからやり直す」で消える（usapon-winter- で始まるため）。
   お手紙のコイン（3人目から1人3まい。2人目の3まいは M2 のムービーで手わたし）も ここで払う。 */
import {court,front,houses,northFir,viewpoints} from './layout.js';
import {tailorLooks,owns as ownsLook} from './wardrobe.js';

const KEY='usapon-winter-missions-v1';
const LETTER_COINS=3;
const seasons=window.VillageSeasons;

const [waterWheel,cornerView,terraceView]=viewpoints;
const at=id=>houses.find(h=>h.id===id);
const lanternShop=front(at('lanterns'),1.4),lookout=front(at('lookout'),1.4);
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<=r;
// Horizontal direction the camera faces, compared with the way to (x,z) from Piyo: >0 means roughly toward it.
const facing=(camera,p,x,z)=>{
  const d=camera.getWorldDirection(camera.position.clone());d.y=0;d.normalize();
  const dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz)||1;
  return (d.x*dx+d.z*dz)/l;
};

// kind: seed（たね+2）/ coin（コイン3）/ both（コイン4＋たね2）. check: 'lit' は毎回の見回り、それ以外は できごと（magic/photo）。
export const MISSIONS=[
  {id:'north-fir',kind:'seed',title:'北門の 大きな もみの木を 光らせる',hint:'スティックを もって もみの木の そばで「ひからせる」',
    lit:l=>l.isLit('fir-'+Math.round(northFir.x*10)+'_'+Math.round(northFir.z*10))},
  {id:'bridge',kind:'seed',title:'石のアーチ橋に あかりを ともす',hint:'橋の 手すりの そばで「ひからせる」',
    lit:l=>l.isLit('bridge-w')||l.isLit('bridge-e')},
  {id:'mill-fire',kind:'seed',title:'水車の 見える 川べりで 花火を あげる',hint:'「橋から見る水車」の ところで 花火の まほう',
    magic:(e,p)=>e.kind==='fire'&&near(p,waterWheel.x,waterWheel.z,7)},
  {id:'lantern-spark',kind:'seed',title:'ランタン屋さんの 前で キラキラ',hint:'商店街の ランタン屋さんの 前で キラキラの まほう',
    magic:(e,p)=>e.kind==='spark'&&near(p,lanternShop[0],lanternShop[1],5)},
  {id:'terrace-photo',kind:'coin',title:'展望テラスから 城下町の 写真を とる',hint:'坂の上の 展望テラスで カメラモード',
    photo:(e,p,camera)=>near(p,terraceView.x,terraceView.z,4)&&(e.selfie||facing(camera,p,terraceView.look[0],terraceView.look[2])>0)},
  {id:'corner-photo',kind:'coin',title:'曲がり角から お城の 写真を とる',hint:'商店街の 曲がり角で お城の ほうを とってね',
    photo:(e,p,camera)=>near(p,cornerView.x,cornerView.z,3.5)&&(e.selfie||facing(camera,p,cornerView.look[0],cornerView.look[2])>0)},
  {id:'castle-selfie',kind:'coin',title:'お城の 前で じどりを とる',hint:'城前の 広場で カメラモード →「じどり」',
    photo:(e,p)=>e.selfie&&near(p,court.x,court.z,9)},
  {id:'telescope-selfie',kind:'coin',title:'望遠鏡の お家の 前で じどりを とる',hint:'バルコニーに 望遠鏡が ある お家（坂の とちゅう）',
    photo:(e,p)=>e.selfie&&near(p,lookout[0],lookout[1],5)},
  {id:'plaza-tree',kind:'both',title:'広場の 大きな ツリーを 光らせる',hint:'ツリー広場で「ひからせる」（たね 3こ つかうよ）',
    lit:l=>l.isLit('plaza-tree')},
  {id:'ten-lights',kind:'both',title:'町の あかりを 10か所 ともす',hint:'街灯・もみの木・お家の のき下… どこでも いいよ',
    lit:l=>l.count()>=10,progress:l=>`${Math.min(10,l.count())}/10`},
  {id:'tailor-buy',kind:'both',title:'仕立て屋さんで おようふくを こうかんする',hint:'コインで すきな おようふくと こうかん',
    lit:()=>tailorLooks().some(look=>ownsLook(look.id))}
];
const REWARD={seed:{coins:0,seeds:2},coin:{coins:3,seeds:0},both:{coins:4,seeds:2}};

function load(){
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v==='object')return {done:Array.isArray(v.done)?v.done:[],seen:v.seen??'',opened:v.opened??'',paid:v.paid|0};}catch{}
  return {done:[],seen:'',opened:'',paid:0};
}
function save(state){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}

const SEED_SVG='<svg viewBox="0 0 24 24" class="m-seed" aria-hidden="true"><path d="m12 2.5 2.6 6.9L21.5 12l-6.9 2.6L12 21.5l-2.6-6.9L2.5 12l6.9-2.6z"/></svg>';
const COIN_SVG='<svg viewBox="0 0 24 24" class="m-coin" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="7" class="rim"/><path class="star" d="m12 7.6 1.3 2.8 3 .3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3-.3z"/></svg>';
const icon=kind=>kind==='seed'?SEED_SVG:kind==='coin'?COIN_SVG:`<span class="m-both">${COIN_SVG}${SEED_SVG}</span>`;
const rewardText=kind=>{const r=REWARD[kind];return [r.coins&&`コイン ${r.coins}まい`,r.seeds&&`たね ${r.seeds}こ`].filter(Boolean).join('＋');};

export function createMissions({hud,lights,player,camera,calm,lettersDone}){
  const state=load();
  const $=id=>document.getElementById(id);
  const button=$('mission-button'),badge=$('mission-new'),list=$('missionList'),count=$('missionCount'),banner=$('missionGet');
  // Which kinds are open: the seed ones after the stick lesson (1st Santa), the rest once coins open (2nd Santa, after the tailor talk).
  const level=()=>seasons.owns('coins-told')?'all':seasons.owns('stick-lesson')?'seed':'';
  const open=m=>{const l=level();return l==='all'||(l==='seed'&&m.kind==='seed');};
  const isDone=id=>state.done.includes(id);

  // ---- the "clear" banner (one at a time, only when no card is open)
  const queue=[];let showing=0;
  function announce(item){queue.push(item);}
  function pump(dt){
    if(showing>0){showing-=dt;if(showing<=0){banner.classList.remove('on');setTimeout(()=>{if(showing<=0)banner.hidden=true;},350);}return;}
    if(!queue.length||hud.anyModal()||!calm()||document.querySelector('#toast.on,#postcardGet.on,#hint-box.on'))return;
    const item=queue.shift();
    banner.querySelector('.mg-icon').innerHTML=item.icon;
    banner.querySelector('b').textContent=item.title;
    banner.querySelector('em').textContent=item.text;
    banner.hidden=false;requestAnimationFrame(()=>banner.classList.add('on'));
    window.WinterAudio?.sfx(item.sound??'seed');
    showing=item.ms??3.6;
  }
  banner.addEventListener('click',()=>{showing=Math.min(showing,.01);openList();});

  function complete(m){
    if(isDone(m.id)||!open(m))return;
    // coins first, then the save; if either fails both are undone, so the mission can clear again later
    const r=REWARD[m.kind],coins=window.WinterCoins;
    if(r.coins&&coins&&!coins.add(r.coins))return;
    state.done.push(m.id);
    if(!save(state)){state.done.pop();if(r.coins)coins?.add(-r.coins);return;}
    announce({icon:icon(m.kind),title:'やってみよう クリア！',text:`${m.title}\n${rewardText(m.kind)} もらったよ`});
    refresh();
  }

  // Coins for each Santa taken home from the 3rd on (the 2nd one's 3 come in the coin scene, M2).
  // Counted, so a save from before this paid the letters it already had.
  function payLetters(){
    if(!seasons.owns('coins-told'))return;
    const owed=Math.max(0,lettersDone()-2)-state.paid;
    if(owed<=0)return;
    const coins=window.WinterCoins;
    if(coins&&!coins.add(owed*LETTER_COINS))return;
    state.paid+=owed;
    if(!save(state)){state.paid-=owed;coins?.add(-owed*LETTER_COINS);return;}
    announce({icon:icon('both'),title:'おてがみの おれい',text:`コイン ${owed*LETTER_COINS}まい＋たね ${owed*2}こ もらったよ`,sound:'seed'});
  }

  // ---- list card
  function row(m){
    const done=isDone(m.id),li=document.createElement('li');
    li.className='m-row '+m.kind+(done?' done':'');
    const progress=!done&&m.progress?` <span class="m-prog">${m.progress(lights)}</span>`:'';
    li.innerHTML=`<span class="m-icon">${icon(m.kind)}</span><span class="m-text"><b>${m.title}</b>${progress}<small>${m.hint}</small></span>`+
      `<span class="m-reward">${done?'<i class="m-check" aria-label="クリア">✓</i>':rewardText(m.kind).replace('＋','<br>')}</span>`;
    return li;
  }
  function fill(){
    const shown=MISSIONS.filter(open);
    list.innerHTML='';
    // still to do first, the cleared ones below (each group keeps its order)
    for(const m of [...shown.filter(m=>!isDone(m.id)),...shown.filter(m=>isDone(m.id))])list.append(row(m));
    const done=shown.filter(m=>isDone(m.id)).length;
    count.textContent=`${done}/${shown.length} クリア`;
    $('missionMore').hidden=level()==='all';
  }
  function openList(){
    if(!level())return;
    if(showing>0)showing=.01; // the banner gives way to the card
    fill();hud.openModal('mMissions');
    if(state.opened!==level()){state.opened=level();save(state);}
    refresh();
  }
  button.addEventListener('click',()=>{if(!hud.anyModal())openList();});
  $('btnMissionClose').addEventListener('click',()=>hud.closeModal('mMissions'));
  $('mMissions').addEventListener('click',e=>{if(e.target.id==='mMissions')hud.closeModal('mMissions');});

  function refresh(){
    const l=level();
    button.hidden=!l;
    const fresh=!!l&&state.opened!==l;
    badge.hidden=!fresh;button.classList.toggle('fresh',fresh);
    if($('mMissions').classList.contains('on'))fill();
  }
  // The first time each set opens: a banner that points at the button (the Santa already said a word).
  function unlocks(){
    const l=level();
    if(!l||state.seen===l)return;
    if(!calm()||hud.anyModal())return;
    const first=!state.seen;
    state.seen=l;save(state);
    if(l==='seed'&&first)announce({icon:icon('seed'),title:'「やってみよう」が できたよ！',text:'右上の はたの ボタンから 見てね\nクリアすると ひかりのたねが もらえるよ',ms:4.6});
    else announce({icon:icon('both'),title:'ミッションが ふえたよ！',text:'コインが もらえる「やってみよう」が\nくわわったよ。右上の はたの ボタンへ',ms:4.6});
    refresh();
  }

  // Events from the stick (christmas-season.js) and the camera (photo.js).
  addEventListener('winter-magic',e=>{for(const m of MISSIONS)if(m.magic&&!isDone(m.id)&&open(m)&&m.magic(e.detail,player.position))complete(m);});
  addEventListener('winter-photo',e=>{for(const m of MISSIONS)if(m.photo&&!isDone(m.id)&&open(m)&&m.photo(e.detail,player.position,camera))complete(m);});

  let timer=0;
  function update(dt){
    timer+=dt;
    if(timer>.5){
      timer=0;
      unlocks();
      for(const m of MISSIONS)if(m.lit&&!isDone(m.id)&&open(m)&&m.lit(lights))complete(m);
      payLetters();
      if(button.hidden!==!level())refresh();
    }
    pump(dt);
  }
  // ひかりのたね from missions (game.js adds this to the seeds from letters).
  const seeds=()=>MISSIONS.filter(m=>isDone(m.id)).reduce((n,m)=>n+REWARD[m.kind].seeds,0);
  refresh();
  return {update,seeds,openList,inspect:()=>({...state,level:level()}),complete:id=>complete(MISSIONS.find(m=>m.id===id))};
}
