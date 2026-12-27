// node --test valentine/server/main.test.mjs （どこにも送らない）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {serve,suzuriWith} from './main.js';
import {cleanDesign,hash,CLOTHES,HEADS} from './design.js';
import {prepare,toSvg} from './picture.js';
import {PARTS,WORDS,PATTERNS,COLORS,SHAPES,W,drawPrint} from '../goods-draw.js';
import {POSES} from '../goods-poses.js';
import {buildMaterial,titleOf,priceOf} from '../goods.js';
const read=async path=>new Uint8Array(await readFile(new URL('../../'+path,import.meta.url)));
const piyo=(o={})=>({k:'piyo',c:'cupid-dress',h:'cupid-dress',p:'niko',x:500,y:500,s:1,r:0,...o}),part=(id='heart',o={})=>({k:'part',id,x:300,y:700,s:.8,r:.2,...o});
const good=(o={})=>({v:1,shape:'round',bg:{color:'milk',pattern:'dot',size:1},layers:[piyo(),part()],...o});
class Resvg{constructor(svg){this.svg=svg;}render(){return {asPng:()=>new TextEncoder().encode(this.svg.slice(0,40))};}}
function desk({mode='live',result='go',suzuri=async()=>({material_id:7,url:'https://suzuri.jp/x',image_url:null,price:1100})}={}){
  const calls=[],sent=[],claims=[];
  const handler=serve({read,salt:'s',resvg:async()=>Resvg,suzuri:async m=>{sent.push(m);return suzuri(m);},db:async(name,v)=>{calls.push([name,v.p_status]);if(name.endsWith('claim'))claims.push(v);return name.endsWith('claim')?{result,mode,url:'https://suzuri.jp/old',price:1100}:null;}});
  return {calls,sent,claims,post:(body,origin='https://usapon-jp.github.io')=>handler(new Request('https://x/',{method:'POST',headers:{origin},body:JSON.stringify(body)}))};
}
const statuses=c=>c.map(x=>x[1]).filter(Boolean),run=async(d,body)=>(await d.post(body)).json();
test('本番: トリブン300円・公開で 1つだけ 作る。かたちごとの 商品番号',async()=>{
  for(const [shape,id,variant] of [['round',1636,9375],['square',1637,9383],['sticker',11,606]]){const d=desk(),row=await run(d,{design:good({shape})});
    assert.deepEqual([row.status,row.rehearsal],['done',false]);assert.equal(d.sent.length,1);assert.equal(d.sent[0].price,300);
    assert.deepEqual(d.sent[0].products,[{itemId:id,exemplaryItemVariantId:variant,published:true,resizeMode:'contain'}]);assert.deepEqual(statuses(d.calls),['sent','done']);assert.equal(d.claims[0].p_variant,variant);}
  assert.deepEqual(['round','square','sticker'].map(priceOf),[1100,1100,842]);
});
test('練習中は SUZURI に 送らない',async()=>{const d=desk({mode:'rehearsal'}),row=await run(d,{design:good()});assert.equal(row.rehearsal,true);assert.equal(d.sent.length,0);assert.equal(row.price,1100);});
test('もうある・中止・いっぱい・じゅんび中では 作らない',async()=>{for(const result of ['done','closed','mine','month','full','busy']){const d=desk({result});assert.equal((await run(d,{design:good()})).status,result);assert.equal(d.sent.length,0);}});
test('知らない材料・はみだし・よその場所からは 通さない',async()=>{
  const bad=[d=>{d.shape='x';},d=>{d.layers[0].c='x';},d=>{d.layers[0].h='../x';},d=>{d.layers[0].p='constructor';},d=>{d.layers[1].id='"><script>';},d=>{d.layers[1].k='image';},d=>{d.layers[1].s=9;},d=>{d.layers[1].x='1';},d=>{d.layers[1].y=null;},d=>{d.layers[1].r=null;d.layers[1].s=NaN;},d=>{d.layers[0]=null;},d=>{d.layers=[];},d=>{d.layers=Array(13).fill(part());},d=>{d.bg.pattern='x';},d=>{d.bg.color='red';},d=>{d.bg.size=99;},d=>{d.bg.drip=99;},d=>{d.bg.drip='1';},d=>{d.bg.drip=1;d.bg.sauce='x';}];
  for(const spoil of bad){const d=desk(),design=good();spoil(design);assert.equal((await run(d,{design})).status,'invalid',spoil.toString());assert.equal(d.calls.length,0);}
  assert.equal((await desk().post({design:good()},'https://example.com')).status,403);
});
test('印: スマホごとに 別。そのものは 残さない',async()=>{const d=desk();for(const device of ['aaaaaaaa1','bbbbbbbb2','だめ',undefined])await d.post({design:good(),device});const [a,b,c,e]=d.claims.map(x=>x.p_device);assert.match(a,/^[0-9a-f]{64}$/);assert.notEqual(a,b);assert.equal(c,null);assert.equal(e,null);});
test('断られたら やりなおせる。返事がない時は 二重に 作らないよう 止める',async()=>{
  const no=desk({suzuri:async()=>{throw new Error('SUZURI 422');}});assert.equal((await run(no,{design:good()})).status,'error');assert.deepEqual(statuses(no.calls),['sent','failed']);
  const lost=desk({suzuri:async()=>{throw Object.assign(new Error('x'),{unsure:true});}});await run(lost,{design:good()});assert.deepEqual(statuses(lost.calls),['sent']);await assert.rejects(suzuriWith('')({}),/ひみつ suzuri/);
});
test('大きな絵が 多すぎたら 数に 入れる前に 断る',async()=>{const d=desk(),row=await run(d,{design:good({layers:Array(12).fill(piyo({s:2.4}))})});assert.equal(row.status,'heavy');assert.equal(d.calls.length,0);
  await prepare(cleanDesign(good({layers:Array.from({length:12},(_,i)=>piyo({s:.5,x:100+i*60}))})),read);});
test('見た目が おなじなら おなじ作品（ステッカーの 背景・むじの 大きさは 数えない）',async()=>{const h=d=>hash(cleanDesign(d));
  assert.equal(await h(good({shape:'sticker'})),await h(good({shape:'sticker',bg:{color:'rose',pattern:'heart',size:2}})));assert.equal(await h(good({bg:{color:'milk',pattern:'plain',size:1}})),await h(good({bg:{color:'milk',pattern:'plain',size:2}})));assert.notEqual(await h(good()),await h(good({shape:'square'})));});
test('絵が ぜんぶ そろっている',async()=>{const files=new Set(await readdir(new URL('./art/',import.meta.url))),list=JSON.parse(await readFile(new URL('./art/list.json',import.meta.url),'utf8'));
  for(const {id} of POSES)for(const k of [...[null,...CLOTHES].map(c=>`b-${c??'none'}-${id}`),...HEADS.map(h=>`h-${h}-${id}`)]){assert.ok(list[k],k);assert.ok(files.has(k+'.png')&&files.has(k+'-w.png'),k);}for(const {id} of [...PARTS,...WORDS])assert.ok(files.has(`p-${id}.png`),id);});
test('ぜんぶの かたち・いろ・もようが かける',async()=>{const base=good();await prepare(cleanDesign(base),read);for(const s of SHAPES)for(const c of COLORS)for(const p of PATTERNS)for(const drip of [0,1]){const svg=toSvg(cleanDesign(good({shape:s.id,bg:{color:c.id,pattern:p.id,size:.4,drip}})));assert.doesNotMatch(svg,/NaN|undefined|Infinity/);assert.equal(svg.match(/<g /g)?.length??0,svg.match(/<\/g>/g)?.length??0);}});
test('チョコがけは もようと いっしょに かけられる。まえの 作品も おなじに なる',async()=>{const bg=b=>cleanDesign(good({bg:{color:'milk',...b}})).bg;
  assert.deepEqual(bg({pattern:'stripe',size:2,drip:1.5}),{color:'milk',pattern:'stripe',size:2,drip:1.5,sauce:'milk'});assert.equal(bg({color:'choco',pattern:'drip'}).sauce,'berry');assert.equal(new Set(['milk','berry','white','matcha'].map(sauce=>JSON.stringify(bg({pattern:'dot',drip:1,sauce})))).size,4);assert.deepEqual(bg({pattern:'dot',sauce:'white'}),bg({pattern:'dot'}));assert.deepEqual(bg({pattern:'drip',size:1.5}),bg({pattern:'plain',drip:1.5}));assert.equal(bg({pattern:'dot'}).drip,0);
  await prepare(cleanDesign(good()),read);const svg=b=>toSvg(cleanDesign(good({bg:{color:'milk',size:1,...b}})));assert.ok(svg({pattern:'stripe',drip:1}).length>svg({pattern:'stripe'}).length);});
test('左右 はんたい: ピヨと チョコだけ。ことばは うらがえさない',async()=>{const f=(l)=>cleanDesign(good({layers:[l]})).layers[0].f;assert.equal(f(piyo({f:true})),true);assert.equal(f(part('heart',{f:true})),true);assert.equal(f(part('w-suki',{f:true})),undefined);assert.equal(f(piyo({f:'x'})),undefined);
  await prepare(cleanDesign(good()),read);assert.notEqual(toSvg(cleanDesign(good({layers:[piyo({f:true})]}))),toSvg(cleanDesign(good({layers:[piyo()]}))));});
test('題名',()=>{assert.equal(titleOf(good()),'恋のキューピッドのピヨちゃん アンブレラマーカー');assert.equal(titleOf(good({shape:'sticker',layers:[part('w-suki')]})),'「だいすき」のステッカー');assert.equal(titleOf(good({layers:[part()]})),'うさぽん村のチョコのアンブレラマーカー');});
