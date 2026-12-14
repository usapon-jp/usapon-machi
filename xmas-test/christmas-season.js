import {installTrialEntry} from '../winter-invite.js?v=18';
import {prizes,decorate,trailFor,useStandard} from './flight-prizes.js?v=10';
import {createBroomGame} from './broom-game.js?v=scenic-stars1';
import * as T from 'three';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {installChristmasBroom} from './christmas-broom.js';
import {canWalk,houses,front} from './layout.js';
import {createWandMagic} from './wand-magic.js';
import {createLights} from './lights.js';
import {tree} from './layout.js';
import {createTreeCelebration} from './tree-celebration.js';
import {createEndingBook} from './ending-book.js';
import {createXmasGift,addTreePresents,giftDayOpen,GIFT_TEXT} from './xmas-gift.js?v=scenic-ab1';

const seasons=window.VillageSeasons;
installChristmasBroom(seasons);
const STORY_RESUME_KEY='usapon-winter-story-resume-v1';
const BROOM_STYLE_KEY='usapon-winter-broom-style';
// M5 ending strings (kept in one place for future localization).
const M5_TEXT={
  speaker:'いちごサンタたち',
  beforeBook:['ぶじ みんなの お手紙\nかいしゅう できたよ！'],
  beforeButton:'絵本を ひらく',
  afterBook:['クリスマスの プレゼント\nたのしみに しててね！！'],
  afterButton:'ありがとう！',
  returnToast:'これからも ほうきで 町を とびまわってね！'
};
export function createChristmasSeason({postcardPhoto,scene,camera,player,walkHeight,hud,outfit,canInteract,letterDoor,fir,busy=()=>false,seedTotal=()=>3,otherSantas=()=>[],tailorOpen=()=>{},closet=null,actionBlocked=()=>false,onUnlock,inTailor=()=>false}){
  const fromGate=new URLSearchParams(location.search).get('from')==='gate';
  if(!fromGate&&!seasons.owns('halloween-visited'))seasons.grant('started-christmas');
  let storyResume=null;
  try{storyResume=JSON.parse(localStorage.getItem(STORY_RESUME_KEY));}catch{}
  function saveStoryStart(movie){
    const {x,z}=player.position;
    try{localStorage.setItem(STORY_RESUME_KEY,JSON.stringify({movie,x,z,yaw:player.rotation.y}));}catch{}
  }
  function clearStoryStart(movie){
    try{
      if(JSON.parse(localStorage.getItem(STORY_RESUME_KEY))?.movie===movie)localStorage.removeItem(STORY_RESUME_KEY);
    }catch{}
  }
  const inventory=seasons.inventory();
  let delivered=seasons.owns('letter-found');
  // The lantern is lit with the stick; the broom comes later, from the last Santa Piyo takes home.
  let lit=seasons.owns('lantern-lit')||inventory.winterBroom;
  let hasBroom=inventory.winterBroom;
  let hasWand=inventory.halloweenWand||inventory.winterWand;
  let broomStyle='white';
  try{if(localStorage.getItem(BROOM_STYLE_KEY)==='halloween')broomStyle='halloween';}catch{}
  let leaving=false,flying=false,flightHeight=0,liftTime=0,level=1;
  // Broom heights: the winter broom flies higher than the Halloween one (four steps up to 9 there),
  // six steps up to about 21 m here, scaled to Piyo. From the third step she clears the roofs.
  const FLY_LEVELS=[.9,3.6,7.2,10.8,14.4,18].map(h=>h*1.18);
  const ROOF_CLEAR=7.5;
  // The stick sits a little higher with its tip slightly up, where Piyo's wings reach it as she leans forward (game.js).
  const BROOM_Y=.09,OLD_BROOM_Y=.24,BROOM_PITCH=-.08; // BROOM_PITCH: Halloween broom and the Santa's broom
  // Piyo's broom tips up at the front (handle end near her wings, straw end down behind her) so her wings reach it.
  const RIDE_BROOM={pitch:-.36,y:BROOM_Y}; // handle under Piyo's belly, feet on both sides of it
  const coarse=matchMedia('(pointer: coarse)').matches;
  const wandButton=document.querySelector('#winter-wand');
  const wandBadge=document.querySelector('#wand-seed-badge');
  const guideButton=document.querySelector('#north-guide');
  const lanternButton=document.querySelector('#letter-lantern');
  const broomButton=document.querySelector('#winter-broom');
  const fade=document.querySelector('#season-fade');
  const guide=new T.Group();
  const guideMotion=window.SantaGuide.create(T,guide,walkHeight,
    [[-1.3,-47],[2.35,-47],[4.65,-50.4],[4.8,-54],[4.8,-66],[5.8,-68.6]]);
  scene.add(guide);
  // Where a scene camera may stand: open ground, not a raised terrace behind a wall (also keeps walls and the
  // tree's planter out from between the camera and the two).
  const sceneClear=(x,z,room=.4)=>canWalk(x,z,room)&&walkHeight(x,z)<player.position.y+.35;
  const meeting=window.SantaGuide.encounter(T,camera,guide,'いちごサンタ',[
    fromGate?'来てくれたんだね！\nお手紙を取りに行きたいの。':'こんにちは！\nいちごサンタだよ。',
    fromGate?'お願いがあるの。\n橋の先の ツリー広場まで来てくれる？':'お手紙を とりに行きたいの。\n橋の先の ツリー広場まで 来てくれる？'
  ],{clear:sceneClear,pair:()=>player.position,facePair:yaw=>{player.rotation.y=yaw(player.rotation.y);}});
  let dressed=seasons.owns('santa-outfit');
  // Already dressed (a reload): the guide has done her part, so the town Santas show at once.
  let retired=dressed||delivered;
  outfit.show(dressed);
  // At the tree plaza the Santa gives Piyo her clothes in a short scene (no sudden change on the bridge).
  const gift=[
    'ツリー広場に とうちゃく！',
    'サンタの おてつだいを\nしてくれるなら、これ あげるね。',
    'ぽんっ！',
    'わあ、にあってる！\nこれで ピヨちゃんも サンタさんだね。',
    'じゃあ、さっそく\nお手紙を とりに いこう！'
  ];
  const lateGift=['まって〜！\nやっと 追いついた。',...gift.slice(1)];
  const dressing=window.SantaGuide.encounter(T,camera,guide,'いちごサンタ',gift,{
    last:'ありがとう',clear:sceneClear,
    pair:()=>player.position,facePair:yaw=>{player.rotation.y=yaw(player.rotation.y);},
    onLine:index=>{
      if(index!==2||dressed)return;
      dressed=true;outfit.show(true,true);seasons.grant('santa-outfit');
      sparkle.start(player.position);
      onUnlock?.('outfit');
    }
  });
  const sparkle=makeSparkle(T,scene);
  // A Santa comes up and stands a little in front of Piyo.
  function guideToPlayer(){
    if(guide.visible&&Math.hypot(guide.position.x-player.position.x,guide.position.z-player.position.z)<3
      &&Math.abs(guide.position.y-player.position.y)<.6&&canWalk(guide.position.x,guide.position.z,.7))return;
    const s=Math.sin(player.rotation.y),c=Math.cos(player.rotation.y);
    const spots=[[1.6,.5],[1.6,-.5],[1.2,1.1],[1.2,-1.1],[-1.4,.6]];
    // Open ground first (so the camera has room), then any spot she can stand on.
    found:for(const room of [.5,0])for(const [ahead,side] of spots){
      const x=player.position.x+s*ahead+c*side,z=player.position.z+c*ahead-s*side;
      if(Math.abs(walkHeight(x,z)-player.position.y)<.6&&(!room||canWalk(x,z,room))){guide.position.set(x,walkHeight(x,z),z);break found;}
    }
    guide.visible=true;
  }
  function startDressing(withGuide){
    saveStoryStart('m0');
    if(!withGuide)guideToPlayer();
    guide.rotation.y=Math.atan2(player.position.x-guide.position.x,player.position.z-guide.position.z);
    dressing.begin(player.position,()=>{
      if(!dressed){dressed=true;outfit.show(true);seasons.grant('santa-outfit');}
      retired=true;
      clearStoryStart('m0');
      // M0: the letter count starts here (the other Santas are told about after the first letter, M1).
      hud.toast(`おてがみ 0/${lettersTotal()}\nいちごサンタに はなしかけてね`,3600);
    },withGuide?gift:lateGift);
  }
  // Gifts: a Santa hands the stick (after the first letter) and the broom (after the last Santa) to Piyo,
  // then a card shows how to use it.
  const handOver=makeHandOver(T,scene);
  let giftScene=null,giftAfter=null;
  let nearOthers=[];
  function giveGift(lines,handAt,item,onDone,{last='ありがとう',keep=false,handSize=.9,placed=false,shot=null}={}){
    if(!placed)guideToPlayer();
    guide.rotation.y=Math.atan2(player.position.x-guide.position.x,player.position.z-guide.position.z);
    giftAfter=onDone;
    giftScene=window.SantaGuide.encounter(T,camera,guide,'いちごサンタ',lines,{
      // open ground, not a raised terrace behind a wall, and not right by another Santa waiting in the town
      last,clear:(x,z,room=.4)=>sceneClear(x,z,room)&&!nearOthers.some(([ox,,oz])=>Math.hypot(x-ox,z-oz)<.75+room),
      pair:()=>player.position,facePair:yaw=>{player.rotation.y=yaw(player.rotation.y);},shot,
      onLine:index=>{if(index===handAt&&item)handOver.start(item(),guide.position,player.position,()=>sparkle.start(player.position),handSize);}
    });
    giftScene.begin(player.position,()=>{
      const done=giftAfter;giftScene=null;giftAfter=null;if(!keep)guide.visible=false;done?.();
    });
  }
  // 1st letter (movie M1): the Santa hands over the stick, then stays while Piyo tries each spell
  // (the button to press glows), gives the 5 trial seeds, watches her light one, and tells her about the others.
  const stickLines=inventory.halloweenWand?[
    'ピヨちゃん、お手紙を\nとどけてくれて ありがとう！',
    'あっ、時計塔の スティックを\nもってるんだね！',
    'じゃあ、まほうの\nおさらいを しよう！'
  ]:[
    'ピヨちゃん、お手紙を\nとどけてくれて ありがとう！',
    'おれいに、この まほうの\nスティックを あげるね。',
    'はい、どうぞ！',
    'ふってみて！\nつかいかたを おしえるね。'
  ];
  let pendingStick=false,pendingBroom=false,broomWait=0;
  const coach=makeCoach();
  let lesson=null;
  // Each step waits for Piyo to do it; the Santa's words stay at the top, and the button to press glows.
  const practice=[
    {say:'杖の ボタンを おしてね',event:'hold',praise:'もてたね！',button:()=>wandButton,skip:()=>magic.holding()},
    {say:'キラキラを おしてね',event:'spark',praise:'じょうず！',button:()=>sparkButton},
    {say:'花火も だせるよ！\nおしてみて',event:'fire',praise:'わあ、きれい！',button:()=>fireButton},
    {say:'ランタンの そばで キラキラを\nつかうと、あかりが ともるよ',event:'lantern',praise:'ついたね！',button:()=>sparkButton,skip:()=>lit}
  ];
  const lightStep=[{say:'街灯や もみの木の そばで\n光った たねボタンを おしてね',event:'light',praise:'ひかった！',button:()=>lightButton}];
  function runSteps(steps,then){
    lesson={steps,index:-1,then,waiting:false};
    nextStep();
  }
  function nextStep(){
    if(!lesson)return;
    lesson.index++;
    const step=lesson.steps[lesson.index];
    // The next scene waits in update() until nothing else (a card, another Santa) is open.
    if(!step){lesson.ready=lesson.then;lesson.then=null;lesson.waiting=false;coach.hide();return;}
    if(step.skip?.()){nextStep();return;}
    lesson.waiting=true;coach.show(step.say);
  }
  function lessonEvent(name){
    const step=lesson?.waiting&&lesson.steps[lesson.index];
    if(!step||step.event!==name)return;
    lesson.waiting=false;coach.show(step.praise);
    setTimeout(nextStep,1300);
  }
  function lessonButton(){return lesson?.waiting?lesson.steps[lesson.index].button?.()??null:null;}
  function giveStick(){
    saveStoryStart('m1');
    hasWand=true;lanternHint=true;seasons.grant('seed-told');onUnlock?.('stick');
    lesson={steps:[],index:0,then:null,waiting:false};
    giveGift(stickLines,inventory.halloweenWand?-1:2,()=>wandModel(T,wandColor),()=>{
      // A new stick gets its own "GET！" card (what the buttons do) before the practice starts.
      if(inventory.halloweenWand)runSteps(practice,giveSeeds);else showCard('stick',()=>runSteps(practice,giveSeeds),true);
    },{last:'うん！',keep:true});
  }
  function giveSeeds(){
    giveGift([
      lit?'ランタンに あかりが\nともったね！':'まほう、じょうずだね！',
      'それから、ひかりのたねを\n5こ セットで あげるね。',
      '街灯や もみの木を\nひからせられるの。',
      'つかっても、お手紙を とどけると\nまた もらえるよ。',
      'ちかくで ためしてみて！'
    ],1,()=>seedModel(T),()=>runSteps(lightStep,sayGoodbye),{last:'うん！',keep:true});
  }
  function sayGoodbye(){
    giveGift([
      'じょうず！ これで ピヨちゃんも\nまほうつかいだね。',
      'たねを つかいきっても だいじょうぶ。\n「ミッション」を クリアすると\nまた もらえるよ。',
      'じつはね、ほかにも\n迷子の 仲間が いるの。',
      '町で みつけたら、\n声を かけてあげてね！'
    ],-1,null,endLesson,{last:'まかせて！'});
  }
  function endLesson(){
    if(!lesson)return;
    lesson=null;coach.hide();seasons.grant('stick-lesson');clearStoryStart('m1');
    if(giftScene)return;
    sparkle.start(guide.position);guide.visible=false;
    hud.toast(`おてがみ ${lettersDone()}/${lettersTotal()}\nほかの いちごサンタも さがしてみよう`,3600);
  }
  coach.onSkip(()=>{
    if(!lesson||giftScene)return;
    if(flightLesson()){startTreeMovie();return;}
    if(lesson.steps===tailorSteps){endCoins();return;}
    lesson.steps=[];endLesson();showCard('seeds');
  });
  // 2nd letter (movie M2): coins open. The Santa comes back out with coins (and the seeds), tells Piyo
  // about the tailor, hops along beside her to its door (a glowing ring marks it) and says "ここだよ！".
  // Coins only exist in the Christmas town (window.WinterCoins, winter-coins.js); without it the scene still plays.
  const COIN_GIFT=3;
  const tailor=houses.find(h=>h.id==='tailor');
  const tailorSpot=front(tailor,1.1); // just past the doorsteps, so the scene camera stands well out in the street
  let pendingCoins=false,bankCoins=0;
  // Called after each Santa is taken home: from the 2nd letter on, coins are open.
  function letterHome(){
    if(lettersDone()<2||seasons.owns('coins-told'))return;
    pendingCoins=true;
    // Login-bonus coins saved in the piggy bank come along in this scene (no separate card).
    bankCoins+=window.WinterCoins?.openBank?.()||0;
  }
  function giveCoins(){
    saveStoryStart('m2');
    lesson={steps:[],index:0,then:null,waiting:false};
    giveGift([
      'まって、ピヨちゃん！\nおれいを わすれてた！',
      'おれいに コインと\nひかりのたねを あげるね。',
      'これは この町で\nつかえる コインだよ！',
      '仕立て屋さんで かわいい\nおようふくと こうかん できるの。\nいっしょに いこ！'
    ],1,()=>coinModel(T),()=>{
      if(!seasons.owns('coin-gift')&&window.WinterCoins?.add(COIN_GIFT))seasons.grant('coin-gift');
      onUnlock?.('coins');
      showCard('coins',()=>runSteps(tailorSteps,atTailor),true);
    },{last:'いこう！',keep:true});
  }
  const tailorSteps=[{say:'仕立て屋さんへ いこう！\n窓に 糸が かざってある お店だよ',event:'tailor',praise:'ついたね！'}];
  function atTailor(){
    // Staged in front of the shop: the Santa by the spool window, Piyo on the other side of the red door
    // (clear of where the 営業中 sign will pop up), and a fixed camera out in the street facing the shop.
    const c=Math.cos(tailor.yaw),sn=Math.sin(tailor.yaw);
    const at=(u,out)=>{const v=tailor.d/2+out;return [tailor.x+u*c+v*sn,tailor.z-u*sn+v*c];};
    const [px,pz]=at(.65,1.6),[gx,gz]=at(-.95,1.6);
    let placed=false;
    if(canWalk(px,pz,.3)&&canWalk(gx,gz,.3)){
      player.position.set(px,walkHeight(px,pz),pz);
      guide.position.set(gx,walkHeight(gx,gz),gz);guide.visible=true;placed=true;
    }
    const ground=player.position.y;
    const shot=placed?aspect=>{
      const wide=aspect>=.8,[cx,cz]=at(wide?-.7:-.2,wide?5.2:6.4),[tx,tz]=at(wide?-.45:-.15,1.2); // wide: a little toward the spool window, away from the next house's wall
      return {from:[cx,Math.max(ground,walkHeight(cx,cz))+.95,cz],to:[tx,ground+.62,tz]};
    }:null;
    giveGift([
      'ここだよ！ 窓辺に\n糸が かざってあるでしょ？',
      'ここが 仕立て屋さん！ コインで\nすきな おようふくと こうかん してね。',
      'なかに はいってみてね！\nじゃあ、またね！'
    ],-1,null,endCoins,{last:'またね！',placed,shot});
  }
  function endCoins(){
    if(!lesson)return;
    lesson=null;coach.hide();tailorMark.visible=false;seasons.grant('coins-told');clearStoryStart('m2');
    tailorOpen();
    if(!seasons.owns('coin-gift')&&window.WinterCoins?.add(COIN_GIFT))seasons.grant('coin-gift');
    if(giftScene)return;
    sparkle.start(guide.position);guide.visible=false;
    hud.toast(`おてがみ ${lettersDone()}/${lettersTotal()}\nほかの いちごサンタも さがしてみよう`,3600);
  }
  // The glowing ring (and a soft beam seen from afar) at the tailor's door while the two walk there.
  const tailorMark=new T.Group();
  {
    const glow=new T.MeshBasicMaterial({color:0xffe29a,transparent:true,opacity:.85,fog:false,depthWrite:false});
    const disc=new T.Mesh(new T.TorusGeometry(.85,.09,8,48),glow);disc.rotation.x=Math.PI/2;disc.position.y=.08;
    const beam=new T.Mesh(new T.CylinderGeometry(.5,.75,7,24,1,true),new T.MeshBasicMaterial({color:0xfff1c4,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false,fog:false}));
    beam.position.y=3.5;tailorMark.add(disc,beam);tailorMark.userData={disc,beam};
    tailorMark.position.set(tailorSpot[0],walkHeight(...tailorSpot),tailorSpot[1]);tailorMark.visible=false;scene.add(tailorMark);
  }
  // Last Santa (movies M3 + M4): the broom, then the two fly to the big tree together (Piyo learns the
  // broom on the way), land in front of it, and the tree grows bigger and fancier with every Santa around it.
  function giveBroom(){
    saveStoryStart('m3');
    celebration.preload();
    giveGift([
      'これで みんなの お手紙が\nそろったよ！',
      'ピヨちゃん、ほんとうに ありがとう。\nお礼が あるんだ。',
      'はい、まほうの ほうき！',
      'いっしょに ツリーまで\nとんでいこう！'
    ],2,()=>seasons.whiteBroom(T),()=>{
      hasBroom=true;seasons.grant('winter-broom');seasons.grant('flight-told');onUnlock?.('broom');
      showCard('broom',()=>runSteps(flightSteps,startTreeMovie),true);
    },{last:'うん！',keep:true,handSize:1.7});
  }
  const jumpButton=document.querySelector('#tbJump'),downButton=document.querySelector('#tbDown');
  const flightSteps=[
    {say:coarse?'ほうきの ボタンで のってね':'ほうきの ボタン（Q）で のってね',event:'ride',praise:'のれたね！',button:()=>broomButton,skip:()=>flying},
    {say:coarse?'▲で たかく とぼう！\n屋根より 上まで':'Space で たかく とぼう！\n屋根より 上まで',event:'high',praise:'たかーい！',button:()=>coarse?jumpButton:null,skip:()=>flying&&level>=2},
    {say:'ひかる わっかの ツリーまで\nいっしょに とんでいこう！',event:'tree',praise:'ついたね！'},
    {say:coarse?'ツリーの まえで ▼で おりてね':'ツリーの まえで C で おりてね',event:'land',praise:'とうちゃく！',button:()=>coarse?downButton:null}
  ];
  const flightLesson=()=>lesson?.steps===flightSteps;
  // The glowing ring over the plaza tree that shows where to fly.
  const ring=new T.Mesh(new T.TorusGeometry(tree.radius+1.6,.22,10,72),new T.MeshBasicMaterial({color:0xffe29a,transparent:true,opacity:.85,fog:false}));
  ring.rotation.x=Math.PI/2;ring.visible=false;scene.add(ring);
  // The Santa's own broom while she flies beside Piyo.
  let santaBroom=null;
  const nearTree=(margin)=>Math.hypot(player.position.x-tree.x,player.position.z-tree.z)<tree.radius+margin;
  const celebration=createTreeCelebration({scene,camera,fir,player,guide,grown:seasons.owns('tree-grown'),walkHeight});
  let returnSpot=null,m5Active=false;
  const ending=createEndingBook({onStateChange:()=>{if(!ending.busy()&&!celebration.active())m5Active=false;}});
  const canReplayEnding=()=>seasons.owns('tree-grown')||seasons.owns('ending-seen');
  let endingWatched=false;
  function finishM5(firstTime){
    m5Active=false;endingWatched=true;
    ending.closeThanks();
    seasons.grant('tree-grown');seasons.grant('ending-seen');clearStoryStart('m5');clearStoryStart('invite');
    guide.visible=false;if(santaBroom)santaBroom.visible=false;
    // Only back to a spot she can stand on (a replay opened in flight over roofs or the river stays by the tree).
    if(returnSpot&&canWalk(returnSpot.pos.x,returnSpot.pos.z)){
      player.position.set(returnSpot.pos.x,walkHeight(returnSpot.pos.x,returnSpot.pos.z),returnSpot.pos.z);
      player.rotation.y=returnSpot.yaw;
    }
    returnSpot=null;
    if(firstTime)hud.toast(M5_TEXT.returnToast,4200);
  }
  function startM5({replay=false,bookOnly=false}={}){
    if(!replay)saveStoryStart('m5');
    ending.preload();
    retired=true;guiding=false;
    if(!dressed){dressed=true;outfit.show(true);}
    const firstTime=!replay&&!seasons.owns('ending-seen');
    if(bookOnly){
      m5Active=true;
      ending.open(()=>{
        ending.showThanks({
          onReturn:()=>finishM5(firstTime),
          onReplay:()=>{ending.closeThanks();startM5({replay:true,bookOnly:true});}
        });
      });
      return;
    }
    if(replay&&!returnSpot){
      const far=Math.hypot(player.position.x-tree.x,player.position.z-tree.z)>tree.radius+6;
      if(far)returnSpot={pos:player.position.clone(),yaw:player.rotation.y};
    }
    m5Active=true;
    ensureGuideLoaded();
    const openBook=()=>{
      ending.open(()=>{
        celebration.startGoalTalk({
          speakerName:M5_TEXT.speaker,
          lines:M5_TEXT.afterBook,
          last:M5_TEXT.afterButton,
          stage:false,
          onDone:()=>{
            ending.showThanks({
              onReturn:()=>finishM5(firstTime),
              onReplay:()=>{ending.closeThanks();startM5({replay:true,bookOnly:true});}
            });
          }
        });
      });
    };
    celebration.startGoalTalk({
      speakerName:M5_TEXT.speaker,
      lines:M5_TEXT.beforeBook,
      last:M5_TEXT.beforeButton,
      stage:replay||!celebration.isGrown(),
      onDone:openBook
    });
  }
  function replayEnding(){
    if(scenes.active())return;
    if(flying){flying=false;flightHeight=0;level=1;document.body.classList.remove('flying');}
    if(magic.holding()){magic.hold(false);wandButton.setAttribute('aria-pressed','false');}
    if(inTailor()){startM5({replay:true,bookOnly:true});return;}
    startM5({replay:true,bookOnly:false});
  }
  // Players who cleared the town before the picture book existed (tree-grown, but ending-seen missing):
  // a softly glowing strawberry Santa waits by the tree. Talking to her (or swinging the stick at the tree)
  // opens the book in the same talk box and camera as the other Santa scenes. New players never see her,
  // because their first ending grants ending-seen. Nothing is saved until the book has been watched.
  const INVITE={line:'ピヨちゃんに みせたいものが あるよ！',button:'絵本を ひらく'};
  const inviteWaiting=()=>!endingWatched&&seasons.owns('tree-grown')&&!seasons.owns('ending-seen');
  const inviteTalk=window.SantaGuide.encounter(T,camera,guide,'いちごサンタ',[INVITE.line],{
    last:INVITE.button,clear:sceneClear,pair:()=>player.position,facePair:yaw=>{player.rotation.y=yaw(player.rotation.y);}});
  // From 12/25 0:00 (JST): after the picture book she waits by the tree again with the presents that came,
  // and asks Piyo to gather the ones scattered in the sky on the broom (xmas-gift.js). She stays for races after the collection is complete.
  const previewParams=new URLSearchParams(location.search),scenic=previewParams.get('flight-view')==='scenic';
  let courseBroom;
  const walkingTrail=trailFor(scene);
  const course=createBroomGame({scene,camera,player,walkHeight,scenic,broom:()=>{
    if(!courseBroom){
      courseBroom=seasons.whiteBroom(T);
      courseBroom.position.y=RIDE_BROOM.y;courseBroom.rotation.x=RIDE_BROOM.pitch;
    }
    return courseBroom;
  }});
  const xmas=createXmasGift({hud,course,housePhoto:postcardPhoto,scenic});
  const fromTown=previewParams.has('trial')&&previewParams.get('from')==='town';
  let invited=false;
  if(fromTown){
    try{invited=sessionStorage.getItem('usapon-flight-invite-18')==='yes';}
    catch{invited=document.referrer.startsWith(new URL('../',location.href).href);}
  }
  if(scenic){
    if(isFriendsFlightAllowed())requestAnimationFrame(()=>playGift());
  }else{
    installTrialEntry(()=>{hud.closeModal('mMenu');playGift();});
    if(invited)requestAnimationFrame(()=>playGift());
    else if(previewParams.has('broomgame')&&!previewParams.has('trial'))setTimeout(playGift,1500);
  }
  const giftWaiting=()=>giftDayOpen()&&seasons.owns('ending-seen')&&!inviteWaiting();
  const waitingAny=()=>inviteWaiting()||giftWaiting();
  const giftTalk=window.SantaGuide.encounter(T,camera,guide,GIFT_TEXT.speaker,GIFT_TEXT.talk,{
    last:GIFT_TEXT.go,clear:sceneClear,pair:()=>player.position,facePair:yaw=>{player.rotation.y=yaw(player.rotation.y);}});
  let giftActive=false;
  let presentsAdded=false;
  function playGift(){
    if(giftActive)return false;
    giftActive=true;
    const held=[whiteBroom,oldBroom,wand].filter(o=>o?.visible);
    held.forEach(o=>o.visible=false);
    xmas.play(()=>{
      held.forEach(o=>o.visible=true);giftActive=false;
      if(scenic){
        const chooser=new URL('../trial-games/',location.href);
        if(document.referrer&&new URL(document.referrer).pathname===chooser.pathname&&history.length>1)history.back();
        else location.replace(chooser.href);
      }else if(invited){
        const town=new URL('../',location.href);
        if(document.referrer&&new URL(document.referrer).pathname===town.pathname&&history.length>1)history.back();
        else location.replace(town.href);
      }
    });
    return true;
  }
  // Her spot: in front of the tree on the bridge side, clear of the eight Santas who stand behind it.
  const inviteSpot=(()=>{
    const open=Math.atan2(4.4-tree.x,-62-tree.z);
    for(const turn of [.42,-.42,.62,-.62,.25,-.25,.85,-.85])for(const r of [tree.radius+2.7,tree.radius+2.2]){
      const x=tree.x+Math.sin(open+turn)*r,z=tree.z+Math.cos(open+turn)*r;
      if(canWalk(x,z,.45))return {x,z,yaw:Math.atan2(4.4-x,-62-z)};
    }
    return {x:tree.x+Math.sin(open)*(tree.radius+2),z:tree.z+Math.cos(open)*(tree.radius+2),yaw:open};
  })();
  // A soft glow around her and a ring at her feet (no light source, so it stays cheap on phones).
  const inviteGlow=new T.Group();inviteGlow.visible=false;scene.add(inviteGlow);
  {
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'rgba(255,238,200,1)');grad.addColorStop(.45,'rgba(255,214,170,.45)');grad.addColorStop(1,'rgba(255,200,160,0)');
    g.fillStyle=grad;g.fillRect(0,0,128,128);
    const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color:0xfff0d8,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
    halo.position.y=.55;halo.scale.set(2.5,2.5,1);
    const ring=new T.Mesh(new T.TorusGeometry(.62,.05,8,48),new T.MeshBasicMaterial({color:0xffe29a,transparent:true,opacity:.6,depthWrite:false,fog:false}));
    ring.rotation.x=Math.PI/2;ring.position.y=.06;
    // Little lights rising around her, so she stands out from the eight Santas behind the tree.
    const motes=[];
    for(let i=0;i<10;i++){
      const m=new T.Sprite(new T.SpriteMaterial({map:halo.material.map,color:i%2?0xfff3c4:0xffc9c9,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
      m.userData={a:i*2.4,r:.42+(i%3)*.12,off:i/10};motes.push(m);inviteGlow.add(m);
    }
    inviteGlow.add(halo,ring);inviteGlow.userData={halo,ring,motes};
  }
  let invitePlaced=false;
  function placeInvite(){
    guide.position.set(inviteSpot.x,walkHeight(inviteSpot.x,inviteSpot.z),inviteSpot.z);
    guide.rotation.y=inviteSpot.yaw;invitePlaced=true;
  }
  function updateInvite(t,interactive){
    const show=waitingAny()&&guideReady&&!m5Active&&!giftActive&&!inviteTalk.active()&&!giftTalk.active()&&!celebration.active()&&!giftScene&&!lesson;
    if(show){
      if(!invitePlaced)placeInvite();
      guide.visible=true;
      inviteGlow.visible=true;inviteGlow.position.copy(guide.position);
      const {halo,ring,motes}=inviteGlow.userData;
      halo.material.opacity=.55+.18*Math.sin(t*2.2);
      for(const m of motes){
        const u=(t*.32+m.userData.off)%1,a=m.userData.a+t*.6;
        m.position.set(Math.sin(a)*m.userData.r,.1+u*1.5,Math.cos(a)*m.userData.r);
        m.material.opacity=Math.sin(u*Math.PI)*.9;m.scale.setScalar(.13+.05*Math.sin(u*9));
      }halo.position.y=.55+Math.sin(t*1.6)*.03;
      ring.material.opacity=.6+.25*Math.sin(t*2.8);ring.scale.setScalar(1+.07*Math.sin(t*2.2));
      if(guidePose)guidePose((Math.sin(t*1.3)*.5+.5)*.12); // a small, slow sway
    }else{inviteGlow.visible=false;invitePlaced=false;}
    return show&&interactive&&Math.hypot(player.position.x-guide.position.x,player.position.z-guide.position.z)<3.3;
  }
  function startGift(){
    if(!giftWaiting()||giftActive||m5Active||scenes.active()||!guideReady||hud.anyModal()||flying)return false;
    if(magic.holding()){magic.hold(false);wandButton.setAttribute('aria-pressed','false');}
    if(!guide.visible||Math.hypot(player.position.x-guide.position.x,player.position.z-guide.position.z)>6){
      guideToPlayer();sparkle.start(guide.position);
    }
    giftActive=true;inviteGlow.visible=false;guide.visible=true;
    guide.rotation.y=Math.atan2(player.position.x-guide.position.x,player.position.z-guide.position.z);
    window.WinterAudio?.sfx('talk');
    const lines=!xmas.remaining()?GIFT_TEXT.talkDone:xmas.count()?GIFT_TEXT.talkAgain.map(l=>l.replace('{n}',xmas.remaining())):GIFT_TEXT.talk;
    giftTalk.begin(player.position,()=>{giftActive=false;playGift();},lines);
    return true;
  }
  function startInvite(){
    if(giftWaiting())return startGift();
    if(!inviteWaiting()||m5Active||scenes.active()||!guideReady||hud.anyModal())return false;
    if(flying)return false;
    if(magic.holding()){magic.hold(false);wandButton.setAttribute('aria-pressed','false');}
    // From further away (the stick), she hops over to Piyo first.
    if(!guide.visible||Math.hypot(player.position.x-guide.position.x,player.position.z-guide.position.z)>6){
      guideToPlayer();sparkle.start(guide.position);
    }
    saveStoryStart('invite');
    m5Active=true;inviteGlow.visible=false;
    guide.visible=true;
    guide.rotation.y=Math.atan2(player.position.x-guide.position.x,player.position.z-guide.position.z);
    ending.preload();
    window.WinterAudio?.sfx('talk');
    inviteTalk.begin(player.position,()=>{
      ending.open(()=>{
        ending.showThanks({
          onReturn:()=>finishM5(true),
          onReplay:()=>{ending.closeThanks();startM5({replay:true,bookOnly:true});}
        });
      });
    });
    return true;
  }
  // The stick swung toward the tree (キラキラ or 花火) while she waits.
  function wandAtTree(){
    if(!waitingAny()||flying)return;
    const p=player.position,dx=tree.x-p.x,dz=tree.z-p.z;
    if(Math.hypot(dx,dz)>tree.radius+9)return;
    const diff=Math.atan2(dx,dz)-player.rotation.y;
    if(Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))>.9)return;
    setTimeout(()=>{if(canInteract()&&!hud.anyModal())startInvite();},900);
  }
  function startTreeMovie(){
    lesson=null;coach.hide();
    flying=false;flightHeight=0;document.body.classList.remove('flying');
    if(santaBroom)santaBroom.visible=false;
    saveStoryStart('m4');
    celebration.start(celebrated);
  }
  function celebrated(){
    seasons.grant('tree-grown');lesson=null;coach.hide();
    if(santaBroom)santaBroom.visible=false;
    startM5({replay:false,bookOnly:false});
  }
  const card=document.querySelector('#mItem');
  let afterCard=null;
  // The card closes with わかった, the × in its corner, or a tap outside it.
  function closeCard(){
    if(!card.classList.contains('on'))return;
    hud.closeModal('mItem');const next=afterCard;afterCard=null;next?.();
  }
  document.querySelector('#item-close').addEventListener('click',closeCard);
  document.querySelector('#item-x').addEventListener('click',closeCard);
  card.addEventListener('click',event=>{if(event.target===card)closeCard();});
  // Escape closes it the same way (before photo.js's general Escape), so what follows the card still runs.
  addEventListener('keydown',event=>{
    if(event.code==='Escape'&&card.classList.contains('on')){event.stopImmediatePropagation();closeCard();}
  },true);
  function showCard(kind,then=null,got=false,quiet=false){
    afterCard=then;if(!quiet)window.WinterAudio?.sfx('fanfare');
    if(kind==='coins'){
      const total=window.WinterCoins?.total?.();
      card.querySelector('#item-title').textContent='コイン'+(got?' GET！':'');
      card.querySelector('#item-picture').innerHTML=coinPicture();
      // Short lines that fit a phone card (the card also breaks only at spaces, hud.css).
      card.querySelector('#item-text').textContent=[
        got&&`コインを ${COIN_GIFT}まい もらったよ！`,
        got&&bankCoins&&`ちょきんばこの コイン ${bankCoins}まいも\nいっしょに おさいふへ。`,
        total!==undefined&&`いま もっている コイン：${total}まい`,
        '',
        '仕立て屋さんで おようふくと\nこうかん できるよ。',
        'いちごサンタを 送りとどけると\nまた もらえるよ。',
        'コインは この 城下町だけで\nつかえるよ。'
      ].filter(line=>line!==false&&line!==undefined&&line!==0).join('\n').replace(/^\n/,'');
      if(got)bankCoins=0;
      hud.openModal('mItem');return;
    }
    if(kind==='seeds'){
      card.querySelector('#item-title').textContent='ひかりのたね';
      card.querySelector('#item-picture').innerHTML=seedPicture();
      card.querySelector('#item-text').textContent='スティックを もって、街灯や もみの木、橋、家の のき下、\n広場の 大きな ツリーの そばへ いくと、右下の ひかりのたね ボタンが ぽわんと 光るよ。\n光らせると たねを 1こ つかうよ（大きな ツリーは 3こ）。\nはじめは 5こ。いちごサンタを 送りとどけたり、\n「ミッション」を クリアすると ふえるよ。\nあかりを けすと たねは もどるから、すきな ところを かざってね。';
      hud.openModal('mItem');return;
    }
    const stick=kind==='stick';
    card.querySelector('#item-title').textContent=(stick?'まほうの スティック':'まほうの ほうき')+(got?' GET！':'');
    card.querySelector('#item-picture').innerHTML=stick?stickPicture():broomPicture(coarse);
    card.querySelector('#item-text').textContent=stick
      ?'杖の ボタンで スティックを もつと、\nキラキラと 花火の まほうが つかえるよ。\nランタンの そばで キラキラを つかうと、あかりが ともるよ。'
      :coarse?'ほうきの ボタンで のる・おりる\n▲で うえへ　▼で したへ'
        :'ほうきの ボタン（Q）で のる・おりる\nSpace で うえへ　C で したへ';
    hud.openModal('mItem');
  }

  let guiding=false,guideCalled=false,guideReady=false,guideLoading=false,guidePose=null;
  const guideDone=delivered;
  guide.visible=!guideDone;
  function ensureGuideLoaded(){
    if(guideLoading)return;
    guideLoading=true;
    new GLTFLoader().loadAsync(new URL('./assets/strawberry-santa.glb',import.meta.url).href).then(({scene:model,animations})=>{
      const box=new T.Box3().setFromObject(model);
      const scale=1/(box.max.y-box.min.y);
      model.scale.setScalar(scale);model.position.y=-box.min.y*scale;guide.add(model);
      const clip=T.AnimationClip.findByName(animations,'Poyon_Hop');
      if(clip){
        const mixer=new T.AnimationMixer(model);
        mixer.clipAction(clip).play();
        guidePose=phase=>mixer.setTime(phase*clip.duration);
        guideMotion.usePose(guidePose);
      }
      guideReady=true;
    }).catch(error=>{guideReady=true;console.warn('北門のいちごサンタ',error);});
  }
  if(storyResume||!guideDone||!hasBroom||!seasons.owns('tree-grown')||!seasons.owns('coins-told')||waitingAny())ensureGuideLoaded();
  else guideReady=true;

  // While Piyo practises, the Santa hops after her and keeps watching, beside her as the camera sees it
  // (never hidden behind her).
  let followPhase=0;
  const slot=new T.Vector3(),toCamera=new T.Vector3();
  function followPiyo(dt){
    guide.visible=true;
    const p=player.position,g=guide.position;
    if(Math.hypot(p.x-g.x,p.z-g.z)>9){guideToPlayer();return;}
    toCamera.set(camera.position.x-p.x,0,camera.position.z-p.z).normalize();
    // She stands on the side away from the hand with the stick, so she never hides it.
    const hx=p.x+Math.cos(player.rotation.y)*.5,hz=p.z-Math.sin(player.rotation.y)*.5;
    const sides=[1,-1].sort((a,b)=>{
      const d=side=>Math.hypot(p.x-toCamera.z*1.45*side-hx,p.z+toCamera.x*1.45*side-hz);
      return d(b)-d(a);
    });
    for(const side of sides){
      slot.set(p.x-toCamera.z*1.45*side-toCamera.x*.7,0,p.z+toCamera.x*1.45*side-toCamera.z*.7);
      if(canWalk(slot.x,slot.z,.7))break;
    }
    const dx=slot.x-g.x,dz=slot.z-g.z,distance=Math.hypot(dx,dz);
    let moving=false;
    if(distance>.35&&!(distance<.9&&followPhase===0)){
      const step=Math.min(distance,dt*(distance>3?5:2.6));
      const x=g.x+dx/distance*step,z=g.z+dz/distance*step;
      if(canWalk(x,z,.15)){g.x=x;g.z=z;g.y=walkHeight(x,z);moving=true;}
    }
    if(moving||followPhase>0)followPhase=(followPhase+dt*(moving?1.7:2.5))%1;
    if(!moving&&followPhase>.95)followPhase=0;
    guidePose?.(followPhase);
    const heading=moving&&distance>.9?Math.atan2(dx,dz):Math.atan2(p.x-g.x,p.z-g.z);
    const turn=heading-guide.rotation.y;
    guide.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*8));
  }
  // During the broom lesson the Santa rides her own broom beside Piyo, at Piyo's height.
  function flyBeside(dt){
    guide.visible=true;
    // Her broom runs just under her round body, so she sits on it.
    if(!santaBroom){santaBroom=seasons.whiteBroom(T);santaBroom.position.set(0,.03,.05);santaBroom.rotation.x=BROOM_PITCH;santaBroom.scale.setScalar(.8);guide.add(santaBroom);}
    santaBroom.visible=true;
    const p=player.position,g=guide.position;
    toCamera.set(camera.position.x-p.x,0,camera.position.z-p.z).normalize();
    slot.set(p.x-toCamera.z*1.7-toCamera.x*.4,p.y,p.z+toCamera.x*1.7-toCamera.z*.4);
    const k=1-Math.exp(-dt*3);
    const lastX=g.x,lastZ=g.z;
    g.x+=(slot.x-g.x)*k;g.z+=(slot.z-g.z)*k;
    const ground=walkHeight(g.x,g.z);
    g.y+=(Math.max(ground,slot.y)-g.y)*k;
    if(g.y<ground+.05){g.y=ground;santaBroom.visible=false;}
    guidePose?.(0);
    const moved=Math.hypot(g.x-lastX,g.z-lastZ);
    // Hovering, she points her broom the way Piyo points hers (side by side), not at Piyo.
    const heading=moved>dt*.8?Math.atan2(g.x-lastX,g.z-lastZ):player.rotation.y;
    const turn=heading-guide.rotation.y;
    guide.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*6));
  }
  const lettersTotal=()=>window.SantaLetters?.total()??9;
  const lettersDone=()=>window.SantaLetters?.done()??1;
  const lantern=letterDoor.lanternPosition();
  const wandColor=inventory.halloweenWand?0xf0b1ff:0xffdf8c;
  letterDoor.lanternColor(lit?wandColor:0xd8b26a,lit);
  const light=new T.PointLight(wandColor,lit?3:0,4);
  light.position.copy(lantern);scene.add(light);
  let whiteBroom,oldBroom;
  async function addOriginalBroom(){
    try{
      const response=await fetch(new URL('./assets/halloween-broom.json',import.meta.url));
      if(!response.ok)throw new Error('Halloween broom model unavailable');
      const data=await response.json();
      const decode=(key,Type)=>new Type(Uint8Array.from(atob(data[key]),ch=>ch.charCodeAt(0)).buffer);
      const quantized=decode('p',Uint16Array);
      const position=Float32Array.from(quantized,(n,i)=>{
        const axis=i%3;
        return data.mn[axis]+n/65535*(data.mx[axis]-data.mn[axis]);
      });
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(position,3));
      geometry.setAttribute('uv',new T.BufferAttribute(decode('u',Float32Array),2));
      geometry.setIndex(new T.BufferAttribute(decode('i',Uint16Array),1));
      geometry.computeVertexNormals();
      geometry.translate(0,-data.mn[1],-.85);
      const scale=2.6/(data.mx[2]-data.mn[2]);
      geometry.scale(scale,scale,scale);
      const map=new T.TextureLoader().load('data:image/jpeg;base64,'+data.t);
      map.flipY=false;map.colorSpace=T.SRGBColorSpace;
      oldBroom=new T.Mesh(geometry,new T.MeshStandardMaterial({map,side:T.DoubleSide}));
      oldBroom.position.y=OLD_BROOM_Y;oldBroom.rotation.x=BROOM_PITCH;oldBroom.visible=false;player.add(oldBroom);
    }catch(error){console.warn('ハロウィンのほうき',error);}
  }
  if(inventory.halloweenBroom)void addOriginalBroom();
  const wand=new T.Group();
  const wandMaterial=new T.MeshStandardMaterial({color:0xfff1da});
  const stick=new T.Mesh(new T.CylinderGeometry(.021,.028,.57,8),wandMaterial);
  wand.add(stick);
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const angle=Math.PI/2+i*Math.PI/5,r=i%2===0?.14:.061;
    if(i===0)shape.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);
    else shape.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
  }
  shape.closePath();
  const tip=new T.Mesh(new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({color:wandColor,side:T.DoubleSide}));
  tip.position.y=.34;wand.add(tip);
  wand.position.set(.49,.85,.22);wand.visible=false;player.add(wand);
  if(delivered&&!hasWand){seasons.grant('winter-wand');hasWand=true;}
  // A page closed in the middle of the stick lesson starts it again (saves from before the lesson have lit the lantern).
  if(delivered&&!seasons.owns('stick-lesson')&&!lit)pendingStick=true;

  function deliver(farewell=''){
    if(delivered)return;
    delivered=true;
    const saved=seasons.grant('letter-found');
    const gotWand=inventory.halloweenWand||seasons.grant('winter-wand');
    if(farewell)hud.toast(farewell,2600);
    pendingStick=true; // the stick is handed over in a scene once the arrival has finished
    if(!saved||!gotWand)setTimeout(()=>hud.toast('このブラウザでは道具を保存できませんでした'),4700);
  }
  // Called after each Santa is taken home; the broom comes when every Santa is home.
  // wait: seconds to let the last Santa's goodbye bubble finish before the broom talk starts.
  function allSantasHome(wait=0){if(!seasons.owns('tree-grown')){pendingBroom=true;broomWait=Math.max(broomWait,wait);}}
  guideButton.onclick=()=>{
    if(waitingAny()){startInvite();return;}
    guiding=true;guideMotion.greetClose();window.WinterAudio?.sfx('talk');
    meeting.begin(player.position,()=>guideMotion.start());
  };
  const nearLantern=()=>Math.hypot(player.position.x-lantern.x,player.position.z-lantern.z)<=4.5;
  let lanternHint=false;
  // Stick (as in the Halloween village): the ★ button holds it; then キラキラ and 花火.
  // キラキラ by the lantern lights it.
  const magic=createWandMagic({scene,camera,player,wandModel:()=>wandModel(T,wandColor)});
  const sparkButton=document.querySelector('#wand-spark'),fireButton=document.querySelector('#wand-fire');
  let magicTold=false;
  wandButton.onclick=()=>{
    if(!hasWand||!canInteract()||flying)return;
    magic.hold(!magic.holding());
    if(magic.holding())lessonEvent('hold');
    wandButton.setAttribute('aria-pressed',String(magic.holding()));
    wandButton.setAttribute('aria-label',magic.holding()?'杖をしまう':'杖を装備する');
    if(magic.holding()&&!magicTold&&!lesson&&!seasons.owns('magic-told')){
      magicTold=true;seasons.grant('magic-told');
      hud.toast('キラキラと 花火の まほうが つかえるよ\nランタンの そばで キラキラを ためしてね',3600);
    }
  };
  sparkButton.onclick=()=>{
    if(!magic.cast(false))return;
    lessonEvent('spark');
    dispatchEvent(new CustomEvent('winter-magic',{detail:{kind:'spark'}})); // やってみよう (missions.js)
    wandAtTree();
    window.WinterAudio?.sfx('sparkle');
    if(delivered&&!lit&&nearLantern()){
      lit=true;seasons.grant('lantern-lit');letterDoor.lanternColor(wandColor,true);light.intensity=3;
      setTimeout(()=>{magic.twinkle(lantern,24);window.WinterAudio?.sfx('seed');if(!lesson)hud.toast('ランタンに あかりが ともった！',3200);lessonEvent('lantern');},520);
    }
  };
  fireButton.onclick=()=>{if(magic.cast(true)){window.WinterAudio?.sfx('firework');lessonEvent('fire');dispatchEvent(new CustomEvent('winter-magic',{detail:{kind:'fire'}}));wandAtTree();}};
  // Where the stick buttons sit (as dock() in the Halloween village): the stick above the camera button,
  // with the Light Seed button beside it and the spells in a row above them (forming a 2x2 grid).
  let dockKey='';
  function dockMagic(){
    if(wandButton.hidden)return;
    const photo=document.querySelector('#photoBtn').getBoundingClientRect();
    const key=[innerWidth,innerHeight,photo.top,broomButton.hidden,sparkButton.hidden,lightButton.hidden].join();
    if(key===dockKey)return;dockKey=key;
    const obstacles=['#photoBtn','#winter-broom','#tbJump','#tbDash','#joystick'].map(s=>document.querySelector(s))
      .filter(e=>e&&e.getBoundingClientRect().width&&getComputedStyle(e).visibility!=='hidden').map(e=>e.getBoundingClientRect());
    const overlaps=(x,y,w,h)=>obstacles.some(r=>x<r.right+8&&x+w>r.left-8&&y<r.bottom+8&&y+h>r.top-8);
    const x=innerWidth-18-48,left=x-56;
    let y=Math.min(innerHeight-116,(photo.top||innerHeight-80)-60);
    while(y>120&&overlaps(lightButton.hidden?x:left,y,lightButton.hidden?48:104,48))y-=56;
    wandButton.style.left=x+'px';wandButton.style.top=y+'px';
    lightButton.style.left=left+'px';lightButton.style.top=y+'px';
    let ay=y-56;
    while(ay>70&&overlaps(left,ay,104,48))ay-=56;
    sparkButton.style.left=left+'px';sparkButton.style.top=ay+'px';
    fireButton.style.left=(left+56)+'px';fireButton.style.top=ay+'px';
  }
  // ひかりのたね: circular seed button beside the wand; glows when standing near a lightable spot (lights.js).
  const lights=createLights({scene});
  const lightButton=document.querySelector('#wand-light');
  let lightSpot=null;
  lightButton.onclick=()=>{
    if(!magic.holding())return;
    if(!lightSpot){if(!hud.anyModal())hud.toast('街灯や ツリーの そばで つかえるよ',2200);return;}
    const spot=lightSpot,result=lights.toggle(spot,seedTotal());
    if(result==='short'){
      hud.toast('ひかりのたねが たりないよ'+(spot.cost>1?`（たね${spot.cost}こ ひつよう）`:'')+'\n「ミッション」や お手紙で ふえるよ',3200);
      return;
    }
    if(wandBadge)wandBadge.textContent=String(Math.max(0,seedTotal()-lights.used()));
    magic.cast(false);
    if(result==='on'){window.WinterAudio?.sfx('seed');setTimeout(()=>{magic.twinkle({x:spot.x,y:player.position.y+2,z:spot.z},26);lessonEvent('light');},520);}
  };
  lanternButton.onclick=()=>sparkButton.onclick();
  broomButton.onclick=()=>{
    if(flying){
      if(!canWalk(player.position.x,player.position.z)){hud.toast('ここでは 下りられないよ\n道の上で 下りてね',2400);return;}
      flying=false;document.body.classList.remove('flying');return;
    }
    if(!hasBroom||!canInteract())return;
    if(!whiteBroom){
      whiteBroom=seasons.whiteBroom(T);
      whiteBroom.position.y=BROOM_Y;whiteBroom.rotation.x=BROOM_PITCH;whiteBroom.visible=false;player.add(whiteBroom);
    }
    flying=true;level=1;document.body.classList.add('flying');window.WinterAudio?.sfx('broom');
    lessonEvent('ride');
    if(magic.holding()){magic.hold(false);wandButton.setAttribute('aria-pressed','false');}
    if(!seasons.owns('flight-told')){
      seasons.grant('flight-told');
      hud.toast(coarse?'ほうきで とんでるよ！\n▲で うえへ　▼で したへ':'ほうきで とんでるよ！\nSpace で うえへ　C で したへ　Q で おりる',4200);
    }
  };
  function setBroomStyle(style){
    if(style!=='white'&&style!=='halloween')return;
    if(prizes.style)useStandard('broom');
    broomStyle=style;
    try{localStorage.setItem(BROOM_STYLE_KEY,style);}catch{}
  }
  // Jump and down while on the broom (game.js routes them here).
  function up(){if(flying){level=Math.min(FLY_LEVELS.length-1,level+1);if(level>=2)lessonEvent('high');}}
  function down(){
    if(!flying)return;
    const next=level>0?FLY_LEVELS[level-1]:0;
    if(next<ROOF_CLEAR&&!canWalk(player.position.x,player.position.z)){hud.toast('ここでは 下りられないよ\n道の上で 下りてね',2400);return;}
    if(level>0)level--;else{flying=false;document.body.classList.remove('flying');}
  }
  addEventListener('pageshow',event=>{if(event.persisted)location.reload()});

  function resumeStory(){
    const {movie,x,z,yaw}=storyResume;
    storyResume=null;
    const grown=seasons.owns('tree-grown'),seen=seasons.owns('ending-seen');
    const restart={
      m0:!delivered&&(()=>{guideToPlayer();startDressing(true);}),
      m1:delivered&&!seasons.owns('stick-lesson')&&giveStick,
      m2:!seasons.owns('coins-told')&&giveCoins,
      m3:!grown&&giveBroom,
      m4:!grown&&startTreeMovie,
      m5:!seen&&(()=>startM5()),
      invite:!seen&&startInvite
    };
    if(!Object.hasOwn(restart,movie)||!restart[movie]){clearStoryStart(movie);return false;}
    if(Number.isFinite(x)&&Number.isFinite(z)&&canWalk(x,z)){
      player.position.set(x,walkHeight(x,z),z);
      if(Number.isFinite(yaw))player.rotation.y=yaw;
    }
    if(movie==='m1')pendingStick=false;
    if(movie==='m2')pendingCoins=false;
    if(movie==='m3'||movie==='m4')pendingBroom=false;
    restart[movie]();
    return true;
  }

  function update(dt,t){
    walkingTrail(player.position,dt,prizes.trail&&flying);
    if(!presentsAdded&&giftDayOpen()){addTreePresents(T,scene,tree,walkHeight);presentsAdded=true;}
    const p=player.position;
    const nearGuide=Math.hypot(p.x-guide.position.x,p.z-guide.position.z)<3.3;
    const interactive=canInteract()&&!leaving;
    const atPlaza=p.z<-66.9&&Math.hypot(p.x-6.0,p.z+70.4)<4;
    const resumed=storyResume&&interactive&&guideReady&&!busy()&&!scenes.active()&&resumeStory();
    if(!resumed&&!retired&&!dressing.active()&&atPlaza&&(!guiding||guideMotion.arrived())&&!hud.anyModal()){
      if(dressed||guideDone)retired=true;
      else startDressing(guiding);
    }
    nearOthers=giftScene?otherSantas():[];
    outfit.update(dt);sparkle.update(dt);handOver.update(dt);celebration.update(dt);
    const calm=!resumed&&interactive&&!hud.anyModal()&&!scenes.active()&&(!lesson||lesson.ready)&&guideReady&&!busy();
    if(broomWait>0)broomWait-=dt;
    if(calm&&lesson?.ready){const next=lesson.ready;lesson.ready=null;next();}
    else if(calm&&pendingStick){pendingStick=false;giveStick();}
    else if(calm&&pendingCoins){pendingCoins=false;giveCoins();}
    else if(calm&&pendingBroom&&!pendingStick&&broomWait<=0){pendingBroom=false;giveBroom();}
    const nearInvite=updateInvite(t,interactive&&!hud.anyModal()&&!busy());
    guideButton.hidden=!nearInvite&&(!interactive||!nearGuide||guiding||guideDone||retired);
    if(interactive&&nearGuide&&!guideCalled&&!guideDone){
      guideCalled=true;guideMotion.greet();
    }
    if(!dressing.active()&&!giftScene)guideMotion.update(dt,p,(interactive||meeting.active())&&!guideDone&&!retired,atPlaza);
    if(lesson&&!giftScene&&!celebration.active()){
      if(flightLesson()&&(flying||flightHeight>.07||guide.position.y>walkHeight(guide.position.x,guide.position.z)+.1))flyBeside(dt);
      else followPiyo(dt);
      if(flightLesson()){
        ring.visible=lesson.waiting&&lesson.steps[lesson.index]?.event==='tree';
        if(ring.visible){ring.position.set(tree.x,walkHeight(tree.x+tree.radius+2,tree.z)+FLY_LEVELS[2]+Math.sin(t*2)*.15,tree.z);ring.material.opacity=.6+.25*Math.sin(t*4);}
        if(flying&&nearTree(4.5))lessonEvent('tree');
        if(!flying&&flightHeight<.15&&nearTree(9))lessonEvent('land');
      }
      tailorMark.visible=lesson.steps===tailorSteps&&lesson.waiting;
      if(tailorMark.visible){
        const {disc,beam}=tailorMark.userData;
        disc.material.opacity=.6+.25*Math.sin(t*4);disc.scale.setScalar(1+.06*Math.sin(t*3));beam.material.opacity=.18+.06*Math.sin(t*2.4);
        if(!flying&&Math.hypot(p.x-tailorSpot[0],p.z-tailorSpot[1])<1.6)lessonEvent('tailor');
      }
    }else{
      ring.visible=false;tailorMark.visible=false;
      if((delivered||retired)&&!dressing.active()&&!giftScene&&!lesson&&!celebration.active()&&!m5Active&&!giftActive&&!giftTalk.active()&&!waitingAny())guide.visible=false;
    }
    const lanternReady=delivered&&!lit&&nearLantern();
    lanternButton.hidden=true;
    wandButton.hidden=!interactive||!hasWand||flying;
    const glow=lessonButton();
    wandButton.classList.toggle('ready',glow?glow===wandButton:lanternReady&&!magic.holding());
    sparkButton.hidden=fireButton.hidden=wandButton.hidden||!magic.holding();
    sparkButton.classList.toggle('ready',glow?glow===sparkButton:lanternReady);
    fireButton.classList.toggle('ready',glow===fireButton);
    for(const button of [broomButton,jumpButton,downButton])button.classList.toggle('lesson-glow',glow===button);
    updateSpotlight(lesson&&lesson.waiting&&interactive?glow:null);
    magic.update(dt);lights.update(dt);
    const inLightLesson=lesson?.steps===lightStep;
    const seedsLeftNow=Math.max(0,seedTotal()-lights.used());
    // In the stick lesson the seeds only show once the Santa has handed them over.
    // Outside the lesson, avoid triggering seed lighting on top of the green-door lantern step or higher-priority actions.
    const seedsGiven=!lesson||inLightLesson;
    lightSpot=magic.holding()&&!sparkButton.hidden&&seedsGiven&&(inLightLesson||(!lanternReady&&!actionBlocked()))?lights.nearest(p):null;
    const showSeedButton=magic.holding()&&!sparkButton.hidden&&seedsGiven&&(seasons.owns('seed-told')||inLightLesson||!!lightSpot);
    lightButton.hidden=!showSeedButton;
    const isLit=!!lightSpot&&lights.isLit(lightSpot.id);
    const canLight=!!lightSpot&&!isLit&&seedsLeftNow>=lightSpot.cost;
    const isShort=!!lightSpot&&!isLit&&seedsLeftNow<lightSpot.cost;
    lightButton.classList.toggle('can-light',canLight);
    lightButton.classList.toggle('lit',isLit);
    lightButton.classList.toggle('idle',showSeedButton&&(!lightSpot||isShort));
    lightButton.classList.toggle('ready',glow===lightButton);
    coach.visible(!!lesson&&!giftScene&&interactive);
    if(lightSpot&&!seasons.owns('seed-told')&&!hud.anyModal()){seasons.grant('seed-told');showCard('seeds');}
    const label=isLit?'あかりを けす':lightSpot?(lightSpot.cost>1?`ひからせる（たね${lightSpot.cost}）`:'ひからせる'):'ひかりのたね';
    if(lightButton.dataset.label!==label){lightButton.dataset.label=label;lightButton.setAttribute('aria-label',label);lightButton.title=label;}
    if(wandBadge){
      wandBadge.hidden=!showSeedButton;
      if(showSeedButton){
        const badgeText=String(seedsLeftNow);
        if(wandBadge.textContent!==badgeText)wandBadge.textContent=badgeText;
      }
    }
    if(lanternReady&&interactive&&!lanternHint){lanternHint=true;hud.toast('杖の ボタンで スティックを もって\nキラキラで ランタンを ともそう',3200);}
    broomButton.hidden=!interactive||!hasBroom;
    broomButton.setAttribute('aria-label',flying?'ほうきからおりる':'ほうきにのる');
    broomButton.classList.toggle('on',flying);
    dockMagic();
    broomButton.querySelector('span').textContent=flying?'おりる':'ほうき';
    flightHeight+=((flying?FLY_LEVELS[level]:0)-flightHeight)*Math.min(1,dt*2.6);
    // Before the first ride (the broom lesson) Piyo holds the new broom upright at her side, so it shows.
    const holdBroom=flightLesson()&&!flying&&flightHeight<.07&&lesson.steps[lesson.index]?.event==='ride'&&!giftScene;
    if(holdBroom&&!whiteBroom){whiteBroom=seasons.whiteBroom(T);player.add(whiteBroom);}
    if(whiteBroom){
      if(holdBroom){whiteBroom.position.set(.64,.84,.28);whiteBroom.rotation.set(-Math.PI/2+.25,0,-.32);whiteBroom.scale.setScalar(.72);}
      else{whiteBroom.position.set(0,RIDE_BROOM.y,0);whiteBroom.rotation.set(RIDE_BROOM.pitch,0,0);whiteBroom.scale.setScalar(1);}
      decorate(whiteBroom,prizes.style);
      const useHalloween=!prizes.style&&broomStyle==='halloween'&&!!oldBroom;
      whiteBroom.visible=holdBroom||flightHeight>.07&&!useHalloween;
      if(oldBroom)oldBroom.visible=flightHeight>.07&&useHalloween;
    }
    const pulse=liftTime?Math.max(0,1-(performance.now()-liftTime)/1300):0;
    wand.visible=pulse>0;
    if(pulse>0)wand.rotation.z=-.5-Math.sin(pulse*Math.PI)*1.1;
    if(lit)light.intensity=3+pulse*12;
    if(interactive&&!meeting.active()&&!flying&&flightHeight<.05&&p.z>-39.3&&Math.abs(p.x)<1.45){
      leaving=true;seasons.grant('crossed-north-gate');
      fade.classList.add('active');
      setTimeout(()=>location.assign('../2026/?season=winter&from=gate'),220);
    }
  }
  // While Piyo tries the stick (hold, sparkle, fireworks, the lantern), the camera swings round in front of
  // her, a little to the side of the hand with the stick, so the stick and the spells show. Walking hands the
  // camera back to the normal one (game.js calls this after the walking camera has placed itself; the two blend).
  const SHOW_STICK=new Set(['hold','spark','fire','lantern']);
  const camSpot=new T.Vector3(),camAim=new T.Vector3(),camQuat=new T.Quaternion(),camFrom=new T.Quaternion(),lastSpot=new T.Vector3();
  let camBlend=0,camSide=null,stillFor=0;
  const SIGHT=Array.from({length:14},(_,i)=>.12+i*.06);
  const openAt=(x,z,room=.35)=>canWalk(x,z,room)&&walkHeight(x,z)<player.position.y+.35;
  function lessonCamera(dt){
    // The photo camera and the viewpoints keep the camera to themselves (canInteract is false in them).
    if(!canInteract()){camBlend=0;camSide=null;return;}
    const p=player.position;
    const moved=Math.hypot(p.x-lastSpot.x,p.z-lastSpot.z);lastSpot.copy(p);
    stillFor=moved>dt*.6?0:stillFor+dt;
    const step=lesson?.waiting||lesson?.index>=0?lesson?.steps[lesson.index]:null;
    const want=!!step&&(lesson.steps===practice&&SHOW_STICK.has(step.event)||lesson.steps===flightSteps&&step.event==='ride')&&!giftScene&&!flying&&stillFor>.25&&!hud.anyModal();
    camBlend=Math.max(0,Math.min(1,camBlend+(want?dt/.8:-dt/.5)));
    if(!want&&camBlend===0){camSide=null;return;}
    const heading=player.rotation.y,portrait=camera.aspect<.8,reach=portrait?3.8:3;
    const spot=a=>[p.x+Math.sin(heading+a)*reach,p.z+Math.cos(heading+a)*reach];
    const good=a=>{const [x,z]=spot(a);return openAt(x,z)&&SIGHT.every(u=>openAt(x+(p.x-x)*u,z+(p.z-z)*u,.1));};
    if(camSide===null||(want&&!good(camSide)))camSide=[.7,.45,1,-.5,1.3,-.8,.2,-1.2].find(good)??.7;
    const [x,z]=spot(camSide);
    camSpot.set(x,p.y+1.05,z);
    // Look at Piyo's middle, nudged toward the hand that holds the stick.
    camAim.set(p.x+Math.cos(heading)*.32,p.y+(portrait?.66:.74),p.z-Math.sin(heading)*.32);
    const ease=camBlend*camBlend*(3-2*camBlend);
    camFrom.copy(camera.quaternion);
    camera.position.lerp(camSpot,ease);
    camera.lookAt(camAim);camQuat.copy(camera.quaternion);
    camera.quaternion.copy(camFrom).slerp(camQuat,ease);
    camera.updateMatrixWorld();
  }
  // A soft spotlight on the button to press next: the rest of the screen dims a little and a ring pulses round it.
  const spotlight=document.createElement('div');spotlight.className='lesson-spotlight';spotlight.hidden=true;
  const spotRing=document.createElement('div');spotRing.className='lesson-spot-ring';spotlight.append(spotRing);
  document.body.append(spotlight);
  let spotKey='';
  function updateSpotlight(glow){
    const show=!!glow&&!glow.hidden&&!giftScene&&!hud.anyModal()&&getComputedStyle(glow).display!=='none';
    const r=show?glow.getBoundingClientRect():null;
    const on=!!r&&r.width>0;
    spotlight.hidden=!on;
    if(!on){spotKey='';return;}
    const cx=r.left+r.width/2,cy=r.top+r.height/2,size=Math.max(r.width,r.height)/2+14;
    const key=[cx,cy,size].map(Math.round).join();
    if(key===spotKey)return;spotKey=key;
    spotlight.style.setProperty('--x',cx+'px');spotlight.style.setProperty('--y',cy+'px');spotlight.style.setProperty('--r',size+'px');
  }
  // Movie picker (?movies, movie-picker.js): play one scene on its own, without playing up to it.
  // place() moves Piyo to the scene's spot; the scene starts once the camera has settled there.
  function movie(id,place){
    if(scenes.active()||hud.anyModal()||!guideReady)return false;
    retired=true;guiding=false;place();
    setTimeout(()=>startMovie(id),350);
    return true;
  }
  function startMovie(id){
    lesson=null;coach.hide();ring.visible=false;pendingStick=pendingBroom=pendingCoins=false;
    if(flying){flying=false;flightHeight=0;level=1;document.body.classList.remove('flying');}
    if(magic.holding()){magic.hold(false);wandButton.setAttribute('aria-pressed','false');}
    if(santaBroom)santaBroom.visible=false;
    tailorMark.visible=false;
    if(id!=='m0'&&!dressed){dressed=true;outfit.show(true);}
    if(id==='m0'){dressed=false;outfit.show(false);retired=false;guideToPlayer();startDressing(true);}
    else if(id==='m1'){delivered=true;hasWand=true;lit=false;letterDoor.lanternColor(0xd8b26a,false);light.intensity=0;giveStick();}
    else if(id==='m2'){delivered=true;hasWand=true;bankCoins=0;giveCoins();}
    else if(id==='m3'){hasBroom=false;giveBroom();}
    else if(id==='m4'){guideToPlayer();celebration.start(celebrated);}
    else if(id==='m5'){startM5({replay:true,bookOnly:false});}
  }
  const scenes={active:()=>meeting.active()||inviteTalk.active()||giftTalk.active()||giftActive||dressing.active()||!!giftScene||celebration.active()||ending.busy()||m5Active,
    frame:dt=>{meeting.frame(dt);inviteTalk.frame(dt);giftTalk.frame(dt);dressing.frame(dt);giftScene?.frame(dt);celebration.frame(dt);}};
  return {RIDE_BROOM,lights,update,deliver,wandHeld:()=>magic.holding(),wandHand:magic.hand,allSantasHome,letterHome,up,down,teaching:()=>!!lesson,sceneActive:()=>scenes.active(),celebration,ending,replayEnding,canReplayEnding,guideAt:()=>guide.position.toArray(),flying:()=>flying,overRoofs:()=>flying&&flightHeight>ROOF_CLEAR-.4&&FLY_LEVELS[level]>=ROOF_CLEAR,meeting:scenes,canMeet:()=>retired,delivered:()=>delivered,height:()=>flightHeight,movie,lessonCamera,
    land:()=>{flying=false;flightHeight=0;document.body.classList.remove('flying');},
    hasWand:()=>hasWand,hasSeeds:()=>hasWand&&seasons.owns('seed-told'),hasCoins:()=>seasons.owns('coins-told'),hasBroom:()=>hasBroom,
    hasOldBroom:()=>!!oldBroom,broomStyle:()=>prizes.style||broomStyle,setBroomStyle,
    seedsLeft:()=>Math.max(0,seedTotal()-lights.used()),seedsTotal:()=>seedTotal(),
    showItemCard:(kind,then=null)=>showCard(kind,then,false,true),
    inviteTarget:()=>waitingAny()&&!m5Active&&!giftActive?{x:inviteSpot.x,z:inviteSpot.z}:null,startInvite,
    course, giftPlaying:()=>giftActive&&xmas.active(),
    popCards:{available:()=>giftDayOpen(),count:()=>xmas.count(),total:xmas.total,
      open:then=>xmas.gallery({canPlay:giftDayOpen()&&seasons.owns('ending-seen')&&!giftActive,onPlay:playGift,onClose:then})},
    guideTarget:()=>retired?null:{x:guiding?6.0:guide.position.x,z:guiding?-70.4:guide.position.z,guiding},
    tailorLessonTarget:()=>lesson?.steps===tailorSteps&&lesson.waiting?{x:tailorSpot[0],z:tailorSpot[1]}:null,
    lightActionVisible:()=>false,guideActionVisible:()=>!guideButton.hidden};
}

// The Santa's words while Piyo practises (not a modal: she can move and press the buttons).
function makeCoach(){
  const box=document.createElement('section');
  box.className='santa-coach';box.hidden=true;box.setAttribute('aria-live','polite');
  const name=document.createElement('strong');name.textContent='いちごサンタ';
  const text=document.createElement('p');
  const skip=document.createElement('button');skip.type='button';skip.textContent='とばす';
  box.append(name,text,skip);document.body.append(box);
  let wanted=false,shown=false;
  return {
    show(line){wanted=true;text.textContent=line;},
    hide(){wanted=false;box.hidden=true;shown=false;},
    visible(on){const next=wanted&&on;if(next!==shown){shown=next;box.hidden=!next;}},
    onSkip(fn){skip.onclick=fn;}
  };
}

// The trial seeds handed over with the stick: a little golden star.
function seedModel(T){
  const shape=new T.Shape();
  for(let i=0;i<8;i++){
    const angle=Math.PI/2+i*Math.PI/4,r=i%2===0?.2:.07;
    if(i===0)shape.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);else shape.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
  }
  shape.closePath();
  return new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xffd36b,side:T.DoubleSide}));
}

// The coins handed over at the 2nd letter: three gold coins with a star, fanned out, and a seed star.
function coinModel(T){
  const group=new T.Group();
  const gold=new T.MeshStandardMaterial({color:0xffcf3f,metalness:.35,roughness:.35,emissive:0x5a3a00,emissiveIntensity:.35});
  const rim=new T.MeshStandardMaterial({color:0xd99a12,metalness:.35,roughness:.4});
  const star=new T.Shape();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.045:.1;if(i)star.lineTo(Math.cos(a)*r,Math.sin(a)*r);else star.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
  const starGeometry=new T.ShapeGeometry(star),face=new T.MeshBasicMaterial({color:0xfff4c4,side:T.DoubleSide});
  [[-.17,-.04,.25],[0,.04,0],[.17,-.04,-.25]].forEach(([x,y,roll])=>{
    const coin=new T.Group();
    const body=new T.Mesh(new T.CylinderGeometry(.16,.16,.035,28),[rim,gold,gold]);body.rotation.x=Math.PI/2;
    const front=new T.Mesh(starGeometry,face);front.position.z=.019;
    const back=front.clone();back.position.z=-.019;
    coin.add(body,front,back);coin.position.set(x,y,Math.abs(x)*.3);coin.rotation.z=roll;group.add(coin);
  });
  const seed=seedModel(T);seed.scale.setScalar(.7);seed.position.set(0,.27,.05);group.add(seed);
  return group;
}

// A small burst of stars around Piyo when she puts the clothes on.
function makeSparkle(T,scene){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d');g.fillStyle='#fff6c8';g.beginPath();
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?11:30;g.lineTo(32+Math.cos(a)*r,32-Math.sin(a)*r);}
  g.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const stars=Array.from({length:14},(_,i)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,color:i%3?0xffe7a3:0xffb7c4}));
    sprite.visible=false;scene.add(sprite);
    return {sprite,angle:i/14*Math.PI*2,lift:.25+(i*.37)%1*.9,speed:.9+(i*.53)%1*.6};
  });
  const center=new T.Vector3();let age=-1;
  return {
    start(at){center.copy(at);age=0;},
    update(dt){
      if(age<0)return;
      age+=dt;const t=age/1.3;
      for(const star of stars){
        const r=.35+t*star.speed*.9,a=star.angle+t*2.2;
        star.sprite.position.set(center.x+Math.cos(a)*r,center.y+star.lift+t*.5,center.z+Math.sin(a)*r);
        star.sprite.material.opacity=Math.max(0,1-t);
        star.sprite.scale.setScalar(.2*(1-t*.5));
        star.sprite.visible=t<1;
      }
      if(t>=1)age=-1;
    }
  };
}

// The stick Piyo is given (same look as the one she swings).
function wandModel(T,color){
  const wand=new T.Group();
  wand.add(new T.Mesh(new T.CylinderGeometry(.021,.028,.57,8),new T.MeshStandardMaterial({color:0xfff1da})));
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const angle=Math.PI/2+i*Math.PI/5,r=i%2===0?.14:.061;
    if(i===0)shape.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);else shape.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
  }
  shape.closePath();
  const tip=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  tip.position.y=.34;wand.add(tip);
  return wand;
}

// A gift floats from the Santa's hands to Piyo in a little arc, turning, then pops into sparkles.
function makeHandOver(T,scene){
  let item=null,age=0,done=null,fit=.9;
  const from=new T.Vector3(),to=new T.Vector3();
  return {
    start(object,giver,receiver,onArrive,fitTo=.9){
      if(item)scene.remove(item);
      item=object;age=0;done=onArrive;fit=fitTo;
      from.set(giver.x,giver.y+.75,giver.z);to.set(receiver.x,receiver.y+.85,receiver.z);
      const size=new T.Box3().setFromObject(item).getSize(new T.Vector3());
      item.scale.multiplyScalar(Math.min(1,fit/Math.max(size.x,size.y,size.z,.01)));
      item.position.copy(from);scene.add(item);
    },
    update(dt){
      if(!item)return;
      age+=dt;
      const hold=.8,fly=1.1,u=Math.max(0,Math.min(1,(age-hold)/fly)),e=u*u*(3-2*u);
      item.position.lerpVectors(from,to,e);
      item.position.y+=Math.sin(e*Math.PI)*.55+(age<hold?Math.sin(age*9)*.03:0);
      item.rotation.y+=dt*3.2;item.rotation.z=Math.sin(age*2.4)*.35;
      if(u>=1){scene.remove(item);item=null;done?.();done=null;}
    }
  };
}

// Pictures for the item cards (drawn here so they always match the buttons).
function stickPicture(){
  return `<svg viewBox="0 0 320 150" role="img">
  <rect x="0" y="0" width="320" height="150" rx="16" fill="#f7e6d3"/>
  <g transform="translate(70 26)"><rect x="-6" y="-8" width="12" height="10" fill="#6b4a3a"/><path d="M-22 4h44l-8 64h-28z" fill="#3b2e43"/>
  <rect x="-16" y="12" width="32" height="44" rx="4" fill="#ffd27a"/><circle cx="0" cy="34" r="12" fill="#fff6c8"/>
  <path d="M-30 68h60" stroke="#3b2e43" stroke-width="6" stroke-linecap="round"/></g>
  <text x="70" y="128" text-anchor="middle" font-size="14" font-weight="700" fill="#7b3e51">ランタンの そばで</text>
  <path d="M132 70h44" stroke="#c77a2b" stroke-width="4" stroke-dasharray="6 6"/><path d="M172 62l10 8-10 8" fill="none" stroke="#c77a2b" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(240 70)"><circle r="34" fill="url(#wg)" stroke="#ffe7b0" stroke-width="4"/>
  <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3b85c"/><stop offset="1" stop-color="#c77a2b"/></linearGradient></defs>
  <g transform="translate(-12 -12) scale(1.1)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 14.5 9.5"/><path d="m17 2 1 2.6 2.7.4-2 1.9.5 2.7L17 8.3l-2.2 1.3.5-2.7-2-1.9 2.7-.4z"/></g></g>
  <text x="240" y="128" text-anchor="middle" font-size="14" font-weight="700" fill="#7b3e51">杖 → キラキラ</text></svg>`;
}
function broomPicture(touch){
  const key=(x,label,sub)=>`<g transform="translate(${x} 62)"><circle r="30" fill="#ffffff" stroke="#c9b3e8" stroke-width="3"/>${label}</g>
  <text x="${x}" y="122" text-anchor="middle" font-size="13" font-weight="700" fill="#7b3e51">${sub}</text>`;
  const broom=`<g transform="translate(-13 -13) scale(1.1)" fill="none" stroke="#6741ad" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 3.5 11 13m0 0c-2.2-1-5.2.2-7 3.2L3 21l4.8-1c3-1.8 4.2-4.8 3.2-7zM6.2 17.2 8.4 15M8 19.6l2.2-2.2"/></g>`;
  const arrow=d=>`<path d="${d}" fill="none" stroke="#6741ad" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 320 150" role="img"><rect width="320" height="150" rx="16" fill="#efe6fa"/>
  ${key(60,broom,touch?'のる・おりる':'のる・おりる（Q）')}
  ${key(160,arrow('M0 14V-14M-11 -3 0-14 11-3'),touch?'うえへ':'うえへ（Space）')}
  ${key(260,arrow('M0-14V14M-11 3 0 14 11 3'),touch?'したへ':'したへ（C）')}</svg>`;
}

function coinPicture(){
  const coin=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle r="13" fill="#ffcf3f" stroke="#d99a12" stroke-width="2"/><circle r="9.5" fill="none" stroke="#e8ab1e" stroke-width="1.2"/><path d="m0-6.5 1.9 4 4.4.5-3.3 3 .9 4.3L0 3.1l-3.9 2.2.9-4.3-3.3-3 4.4-.5z" fill="#fff4c4"/></g>`;
  return `<svg viewBox="0 0 320 150" role="img"><rect width="320" height="150" rx="16" fill="#fbf0d6"/>
  ${coin(46,70,2)}${coin(82,58,2.2)}${coin(66,92,1.7)}
  <text x="70" y="136" text-anchor="middle" font-size="13" font-weight="700" fill="#7b3e51">コイン</text>
  <path d="M120 70h36" stroke="#d9a548" stroke-width="4" stroke-dasharray="6 6"/><path d="M152 62l10 8-10 8" fill="none" stroke="#d9a548" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(238 18)"><path d="M-30 30 0 8l30 22" fill="#9b5456"/><rect x="-26" y="30" width="52" height="56" rx="3" fill="#f3e2c6" stroke="#9b5456" stroke-width="3"/>
  <rect x="-18" y="40" width="36" height="22" rx="3" fill="#ffe9a8" stroke="#a67552" stroke-width="2"/>
  ${['#a14e58','#537475','#d6b884','#685281'].map((c,i)=>`<path transform="translate(${-13+i*9} 44)" d="M-3 0h6l2 4-2 1v10h-6V5l-2-1z" fill="${c}"/>`).join('')}
  <rect x="-7" y="66" width="14" height="20" rx="2" fill="#a67552"/></g>
  <text x="238" y="124" text-anchor="middle" font-size="13" font-weight="700" fill="#7b3e51">仕立て屋さんで</text>
  <text x="238" y="141" text-anchor="middle" font-size="13" font-weight="700" fill="#7b3e51">おようふくと こうかん</text></svg>`;
}

function seedPicture(){
  const star=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" d="m0-12 2.6 7.4L10-2 2.6.6 0 8-2.6.6-10-2-2.6-4.6z" fill="${c}"/>`;
  return `<svg viewBox="0 0 320 150" role="img"><rect width="320" height="150" rx="16" fill="#f3e9f7"/>
  ${star(60,62,2.4,'#ffd36b')}<text x="60" y="122" text-anchor="middle" font-size="13" font-weight="700" fill="#7b3e51">ひかりのたね</text>
  <path d="M104 62h36" stroke="#b28fc9" stroke-width="4" stroke-dasharray="6 6"/><path d="M136 54l10 8-10 8" fill="none" stroke="#b28fc9" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(210 18)"><path d="M0 92V18" stroke="#4a3b52" stroke-width="5"/><rect x="-11" y="2" width="22" height="20" rx="4" fill="#ffd98a" stroke="#4a3b52" stroke-width="3"/>
  ${[0,1,2,3,4].map(i=>`<circle cx="${i%2?7:-7}" cy="${34+i*12}" r="4" fill="${['#ff5a6e','#fff3c4','#8fe3a7','#ffd36b','#9cc8ff'][i]}"/>`).join('')}
  <path d="M-16 96h32" stroke="#4a3b52" stroke-width="5" stroke-linecap="round"/></g>
  <g transform="translate(270 22)"><path d="M0 0 30 80H-30z" fill="#5c7b62"/>${[0,1,2,3,4,5].map(i=>`<circle cx="${-14+((i*11)%28)}" cy="${18+i*11}" r="3.6" fill="${['#ff5a6e','#ffd36b','#9cc8ff','#fff3c4','#8fe3a7','#ff5a6e'][i]}"/>`).join('')}</g>
  <text x="240" y="138" text-anchor="middle" font-size="13" font-weight="700" fill="#7b3e51">ひからせる</text></svg>`;
}
