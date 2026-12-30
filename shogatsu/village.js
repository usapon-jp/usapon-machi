// お正月の村の あそび: 初詣（おまいり）・おみくじ・お守り屋さんの入口。
// game.js が お正月のときだけ よぶ。クリスマスの村では つかわない。
import * as T from 'three';
import {buildNewYearVillage,shrineAt,shrinePoint,spots} from './shrine.js';
import {createOmikuji,today,isOpen,isNewYear,OUTFITS} from './omikuji.js';
import {owns,tailorLooks} from '../wardrobe.js';
import {createOtoshidama,giving} from './otoshidama.js';
import {decorateStreets} from './street.js';
import {createRace} from './race.js';
import {listWorks} from '../shared/omamori-store.js';

const LABEL={pray:'おまいりする',omikuji:'おみくじを ひく',omamori:'お守りを つくる',race:'だるまさんと ほうきレース'};
const WISHES=['ことしも いいことが\nたくさん ありますように','みんなが 元気で\nわらって すごせますように','だいすきな ひとたちと\nなかよく いられますように'];
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function createNewYear({scene,camera,player,body,walkHeight,hud,rig,outfit,album,pose,showHintBanner,clearHint,hintTrail,markMenuNew,free,otherAction,rideBroom}){
  const NY=window.VillageNewYear;
  const village=buildNewYearVillage({scene,walkHeight});
  const street=decorateStreets(village.root);
  const race=createRace({scene,camera,player,walkHeight,rig,village,rideBroom});
  const sfx=kind=>window.WinterAudio?.sfx(kind);
  let prayed=NY.read('omairi-v1',{last:null,count:0}),works=0;
  const omikuji=createOmikuji({hud,outfit,album,onChange:markMenuNew});
  const otoshidama=createOtoshidama({hud});
  if([...OUTFITS.map(([id])=>id),...tailorLooks().map(look=>look.id)].some(owns))outfit.show(true);
  // はじめての人が 仕立て屋さんで 買った時: かってに着せず、試着室と「おきがえ」で えらべるようにする
  addEventListener('winter-wardrobe',()=>{if(!outfit.wearing()){outfit.setBare(true);outfit.show(true);}});
  const refreshWorks=()=>listWorks().then(list=>{works=list.length;}).catch(()=>{});
  refreshWorks();addEventListener('pageshow',refreshWorks);

  const button=document.createElement('button');
  button.type='button';button.id='newyear-action';button.hidden=true;
  document.querySelector('#season-actions').append(button);
  let near=null,scenePlay=null;
  function nearest(){
    let best=null,gap=1e9;
    for(const [id,s] of Object.entries(spots)){
      const d=Math.hypot(player.position.x-s.x,player.position.z-s.z);
      if(d<s.r&&d<gap){gap=d;best=id;}
    }
    return best;
  }
  function act(){
    if(!near||scenePlay||!free())return;
    if(near==='pray')pray();
    else if(near==='omikuji'){if(!isOpen())hud.toast('おみくじは 後日公開だよ',2600);else if(omikuji.drawnToday())omikuji.show(false);else shake();}
    else if(near==='race')fly();
    else location.href='./omamori/?back=village';
  }
  // 山の上の神社まで きょうそう。ゴールしたら 神社に のこる
  function fly(){
    button.hidden=true;hud.resetStick();clearHint();greeted=true;
    race.play().then(done=>{if(done)hud.toast('神社に とうちゃく！\nおまいり していってね',3200);});
  }
  button.addEventListener('click',act);
  addEventListener('keydown',event=>{if(event.code==='KeyE'&&!event.repeat&&!otherAction())act();});

  // 場面: ピヨを place へ あるかせ、カメラを eye→look に むける。cues は [秒, すること]
  function start({place,yaw,eye,look,length,cues,frame,end}){
    scenePlay={t:0,place,yaw,eye:new T.Vector3(...eye),look:new T.Vector3(...look),length,cues:[...cues],frame,end,
      from:player.position.clone(),turn:player.rotation.y,camera:camera.position.clone(),
      sight:camera.position.clone().add(new T.Vector3(0,0,-6).applyQuaternion(camera.quaternion))};
    button.hidden=true;hud.resetStick();clearHint();
  }
  const arms=v=>{pose('RightArm',1,1.15*v);pose('LeftArm',1,-1.15*v);};
  function bow(t,at,length=1.0){const u=(t-at)/length;return u<=0||u>=1?0:smooth(Math.min(u/.35,(1-u)/.35));}
  function pray(){
    const s=spots.pray,y=walkHeight(s.x,s.z),eye=shrinePoint(1.75,6.2),look=shrinePoint(-.05,1.33);
    start({place:s,yaw:shrineAt.yaw+Math.PI,eye:[eye.x,y+1.95,eye.z],look:[look.x,y+1.35,look.z],length:8.4,
      cues:[[.9,()=>{sfx('ny-bell');village.ring();}],[4.35,()=>sfx('ny-clap')],[4.95,()=>sfx('ny-clap')]],
      frame(t){
        // 二礼・二拍手・一礼
        body.rotation.x=.46*(bow(t,1.95)+bow(t,3.05)+bow(t,7.1,1.1));
        const clap=t<4.0?0:t<4.35?smooth((t-4)/.35):t<4.65?1-.5*smooth((t-4.35)/.15)*(1-smooth((t-4.5)/.15)):t<4.95?1-.5*smooth((t-4.65)/.12)*(1-smooth((t-4.8)/.15)):t<6.7?1:1-smooth((t-6.7)/.35);
        arms(clap);
      },
      end(){
        const first=prayed.count===0,day=prayed.last!==today();
        if(day){prayed={last:today(),count:prayed.count+1};NY.write('omairi-v1',prayed);markMenuNew();}
        otoshidama.give(()=>{
          hud.toast(WISHES[Math.floor(Math.random()*WISHES.length)],3600);
          // おみくじの 案内は 公開まで 出さない（つくえで タップした時だけ「後日公開」。フミオ 2026-12-31）
          if(first&&!omikuji.drawn()&&isOpen())setTimeout(()=>{if(!scenePlay&&!hud.anyModal())showHintBanner(isOpen()?'となりの つくえで\nおみくじが ひけるよ（むりょう）':'となりの つくえの おみくじは\n後日公開！ たのしみに まっててね',spots.omikuji,8000);},3700);
        });
      }});
  }
  function shake(force=false){
    const s=spots.omikuji,o=village.om,y=walkHeight(s.x,s.z),yaw=Math.atan2(o.x-s.x,o.z-s.z);
    const dx=Math.sin(yaw),dz=Math.cos(yaw),tube=()=>village.placed.tube;
    start({place:{x:o.x-dx*1.05,z:o.z-dz*1.05},yaw,eye:[o.x-dx*3.3-dz*1.5,y+1.95,o.z-dz*3.3+dx*1.5],look:[o.x-dx*.25,y+.95,o.z-dz*.25],length:3.3,
      cues:[.9,1.12,1.34,1.56,1.78,2.0,2.22].map(t=>[t,()=>sfx('ny-shake')]),
      frame(t){
        const w=smooth((t-.7)/.2)*(1-smooth((t-2.35)/.25)),m=tube();
        if(m){m.rotation.z=Math.sin(t*28)*.26*w;m.position.y=o.y+.64+Math.abs(Math.sin(t*14))*.12*w;}
        arms(.75*w);body.rotation.x=.10*w;
      },
      end(){
        const m=tube();if(m){m.rotation.z=0;m.position.y=o.y+.64;}
        const state=omikuji.decide(force);
        sfx(state.result==='大吉'?'ny-daikichi':'ping4');
        omikuji.show(true);
      }});
  }
  omikuji.onAgain(shake);

  const raced=()=>NY.read('race-v1',null)!==null;
  // おみくじが はじまるまでは、やることの 数にも 案内の 順番にも 入れない
  const steps=()=>[prayed.count>0,...(isOpen()?[omikuji.drawn()]:[]),works>0,raced()];
  const next=()=>!prayed.count?'pray':isOpen()&&!omikuji.drawn()?'omikuji':works===0?'omamori':!raced()?'race':prayed.last!==today()?'pray':isOpen()&&!omikuji.drawnToday()?'omikuji':null;
  const GUIDE={get pray(){return '丘の上の うさぽん神社へ\n'+(giving()&&prayed.last!==today()?'おまいりで お年玉が もらえるよ':'初もうでに いこう');},omikuji:'神社の つくえで\nおみくじが ひけるよ（むりょう）',omamori:'神社の よこの お店で\nお守りを つくれるよ',race:'門松の広場から 神社まで\nだるまさんと ほうきレース！'};
  const doneText=()=>isNewYear()?'きょうの おまいりは おしまい！\nまた あした きてね':'きょうの おまいりは おしまい！\nお年玉は 1月1日から';
  function hint(){
    const id=next();
    if(!id){showHintBanner(doneText(),null,6000);return;}
    showHintBanner(GUIDE[id],spots[id],10000);
    hintTrail.show(player.position,spots[id],{duration:12,beacon:true});
  }
  // 元日からの「あけまして おめでとう！」は、31日に おまいりした人にも 1回だけ 出す（フミオ 2026-12-31）。
  // それまでの「もうすぐ お正月！」は、まだ なにも していない人にだけ
  const akeome=()=>isNewYear()&&!NY.read('akeome-v1',false);
  let greeted=akeome()?false:prayed.count>0||omikuji.drawn()||isNewYear(),quiet=0;

  return {
    seats:[{x:9.55,z:-72.6,yaw:-1.25,top:.595,u:.46}], // 赤い傘の 縁台（street.js）。よこに おだんご
    hint,counts:()=>({done:steps().filter(Boolean).length,total:steps().length}),
    note:()=>{const id=next();return (id?GUIDE[id]:doneText()).replace('\n',' ');},
    busy:()=>!!scenePlay,actionVisible:()=>!button.hidden,village,omikuji,race,
    test:{otoshidama,pray,shake,fly,skip:()=>{if(scenePlay)scenePlay.t=scenePlay.length;}},
    frameCamera(dt){
      if(!scenePlay)return false;
      const s=scenePlay,k=smooth(s.t/1.1);
      camera.position.lerpVectors(s.camera,s.eye,k);
      camera.lookAt(new T.Vector3().lerpVectors(s.sight,s.look,k));
      return true;
    },
    update(dt,t){
      village.update(dt,t,camera,player);street.update(t);
      if(!greeted&&free()){
        quiet+=dt;
        if(quiet>1.6){greeted=true;if(isNewYear())NY.write('akeome-v1',true);showHintBanner(isNewYear()?'あけまして おめでとう！\n丘の上の 神社へ 初もうでに いこう\n広場の レースでも いけるよ':'もうすぐ お正月！\n丘の上の 神社へ いってみよう\n広場の レースでも いけるよ',spots.pray,11000);hintTrail.show(player.position,spots.pray,{duration:12,beacon:true});}
      }
      if(scenePlay){
        const s=scenePlay;s.t+=dt;
        const k=smooth(s.t/.8);
        player.position.x=s.from.x+(s.place.x-s.from.x)*k;player.position.z=s.from.z+(s.place.z-s.from.z)*k;
        player.position.y=s.from.y+(walkHeight(s.place.x,s.place.z)+(s.lift??=s.from.y-walkHeight(s.from.x,s.from.z))-s.from.y)*k;
        player.rotation.y=s.turn+angle(s.yaw-s.turn)*k;
        s.frame(s.t);
        while(s.cues.length&&s.t>=s.cues[0][0])s.cues.shift()[1]();
        if(s.t>=s.length){
          scenePlay=null;body.rotation.x=0;arms(0);
          rig.yaw=Math.PI-s.yaw;rig.pitch=.22;
          s.end();
        }
        return;
      }
      near=free()&&!otherAction()?nearest():null;
      button.hidden=!near;
      const text=near!=='omikuji'?LABEL[near]:!isOpen()?'おみくじ':omikuji.drawnToday()?'きょうの おみくじを みる':LABEL[near];
      if(near&&button.textContent!==text)button.textContent=text;
    }
  };
}
