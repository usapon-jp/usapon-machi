// node --test suzuri/server/main.test.mjs （どこにも送らない）
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {serve,suzuriWith} from './main.js';
import {cleanDesign} from './design.js';
import {toSvg} from './picture.js';
import {STAMPS,WORDS,DECOS,PATTERNS,PLATES} from '../../omamori/parts.js';

const read=async path=>new Uint8Array(await readFile(new URL('../../'+path,import.meta.url)));
const good=()=>({base:{color:'red',pattern:'ichimatsu'},layers:[{kind:'word',id:'fuku',plate:'kinari',x:368.5,y:380,scale:.9,rot:0},{kind:'stamp',id:'hitsuji-usa',x:368.5,y:830,scale:1,rot:7}]});
class Resvg{constructor(svg){this.svg=svg;}render(){return {asPng:()=>new TextEncoder().encode(this.svg.slice(0,40))};}}
function desk({mode='live',result='go',suzuri=async()=>({material_id:7,url:'https://suzuri.jp/x',image_url:null,price:1375}),finish=()=>null}={}){
  const calls=[],sent=[],claims=[];
  const handler=serve({read,salt:'s',resvg:async()=>Resvg,suzuri:async m=>{sent.push(m);return suzuri(m);},
    db:async(name,values)=>{calls.push([name,values.p_status]);if(name.endsWith('claim'))claims.push(values);return name.endsWith('claim')?{result,mode,url:'https://suzuri.jp/old',price:1375}:finish(values);}});
  const post=(body,origin='https://usapon-jp.github.io')=>handler(new Request('https://x/',{method:'POST',headers:{origin},body:JSON.stringify(body)}));
  return {post,calls,sent,claims};
}
const statuses=calls=>calls.map(call=>call[1]).filter(Boolean);

test('本番：トリブン300円・公開で1つだけ作る',async()=>{
  const d=desk(),row=await (await d.post({design:good(),variant:9246})).json();
  assert.deepEqual([row.status,row.url,row.rehearsal],['done','https://suzuri.jp/x',false]);
  assert.equal(d.sent.length,1);assert.equal(d.sent[0].price,300);assert.equal(d.sent[0].title,'「福」のお守り');
  assert.deepEqual(d.sent[0].products,[{itemId:1568,exemplaryItemVariantId:9246,published:true,resizeMode:'contain'}]);
  assert.deepEqual(statuses(d.calls),['sent','done']);
});
test('スマホごとに 別の印になる。印そのものは 残さない',async()=>{
  const d=desk();
  for(const device of ['aaaaaaaa1','bbbbbbbb2','だめ',undefined])await d.post({design:good(),variant:9246,device});
  const [a,b,c,none]=d.claims.map(claim=>claim.p_device);
  assert.match(a,/^[0-9a-f]{64}$/);assert.notEqual(a,b);assert.equal(c,null);assert.equal(none,null);
  assert.equal(new Set(d.claims.map(claim=>claim.p_visitor)).size,1);
});
test('練習中は SUZURI に送らない',async()=>{
  const d=desk({mode:'rehearsal'}),row=await (await d.post({design:good(),variant:9246})).json();
  assert.equal(row.rehearsal,true);assert.equal(d.sent.length,0);
});
test('もうある物・受付中止・いっぱい・じゅんび中では作らない',async()=>{
  for(const result of ['done','closed','mine','month','full','busy']){
    const d=desk({result}),row=await (await d.post({design:good(),variant:9246})).json();
    assert.equal(row.status,result);assert.equal(d.sent.length,0);
  }
});
test('知らない材料・はみだし・よその場所からは通さない',async()=>{
  const bad=[d=>{d.layers[0].id='x';},d=>{d.layers[0].kind='image';},d=>{d.layers[0].kind='constructor';},d=>{d.layers[1].scale=9;},d=>{d.layers[1].x='1';},d=>{d.layers[1].rot=null;d.layers[1].y=NaN;},d=>{d.layers=[];},d=>{d.base.pattern='"><script>';},d=>{d.layers=Array(25).fill(d.layers[0]);}];
  for(const spoil of bad){const d=desk(),design=good();spoil(design);assert.equal((await (await d.post({design,variant:9246})).json()).status,'invalid');assert.equal(d.calls.length,0);}
  assert.equal((await (await desk().post({design:good(),variant:1})).json()).status,'invalid');
  assert.equal((await desk().post({design:good(),variant:9246},'https://example.com')).status,403);
});
test('断られたら やりなおせる。返事がない時は 二重に作らないよう止める',async()=>{
  const no=desk({suzuri:async()=>{throw new Error('SUZURI 422');}});
  assert.equal((await (await no.post({design:good(),variant:9246})).json()).status,'error');assert.deepEqual(statuses(no.calls),['sent','failed']);
  const lost=desk({suzuri:async()=>{throw Object.assign(new Error('x'),{unsure:true});}});
  await lost.post({design:good(),variant:9246});assert.deepEqual(statuses(lost.calls),['sent']);
  await assert.rejects(suzuriWith('')({}),/ひみつ suzuri/);
});
test('商品ができたあとの 記録に失敗しても、やりなおせる印にしない（二重に作らない）',async()=>{
  const calls=[],d=desk({finish:values=>{calls.push(values.p_status);if(values.p_status==='done')throw new Error('db 500');}});
  assert.equal((await (await d.post({design:good(),variant:9246})).json()).status,'error');
  assert.equal(d.sent.length,1);assert.deepEqual(calls,['sent','done']);
});
test('商品ができたら「みんなのお守り」に足す。足せなくても 商品は渡す',async t=>{
  for(const ok of [true,false]){
    const calls=[];
    t.mock.method(globalThis,'fetch',async(url,{body})=>{
      calls.push([url,JSON.parse(body)]);
      return url.endsWith('/materials')?Response.json({material:{id:7},products:[{id:70,sampleUrl:'https://suzuri.jp/x',sampleItemVariant:{id:9247},priceWithTax:1375}]}):Response.json({},{status:ok?200:500});
    });
    assert.equal((await suzuriWith('k')({products:[{exemplaryItemVariantId:9247}]})).url,'https://suzuri.jp/x');
    assert.deepEqual(calls[1],['https://suzuri.jp/api/v1/choices/290206',{productId:70,itemVariantId:9247}]);
  }
});
test('大きなスタンプだらけは 時間が足りないので断る',async()=>{
  const d=desk(),design=good();design.layers=Array.from({length:24},()=>({kind:'stamp',id:'hitsuji-pon',x:368,y:600,scale:2.6,rot:0}));
  assert.equal((await (await d.post({design,variant:9246})).json()).status,'heavy');assert.equal(d.calls.length,0);
  design.layers.forEach(layer=>{layer.scale=.62;});assert.equal((await (await d.post({design,variant:9246})).json()).status,'done');
});
test('同じ見た目は同じ物になる（板の色と、余分な回転は数えない）',()=>{
  const a=good(),b=good();b.base.color='blue';b.layers[1].rot-=Math.PI*2;
  assert.deepEqual(cleanDesign(a),cleanDesign(b));
});
test('ことばの字が ぜんぶ 書体に入っている（ないと 印刷で字が消える）',async()=>{
  const bytes=await read('suzuri/server/kaisei-decol-omamori.ttf'),v=new DataView(bytes.buffer,bytes.byteOffset),has=new Set();
  const tables=Array.from({length:v.getUint16(4)},(_,i)=>12+i*16),cmap=v.getUint32(tables.find(at=>v.getUint32(at)===0x636d6170)+8);
  for(let i=0;i<v.getUint16(cmap+2);i++){
    const at=cmap+v.getUint32(cmap+8+i*8);
    if(v.getUint16(at)!==4)continue;
    const n=v.getUint16(at+6);
    for(let k=0;k<n;k+=2)for(let c=v.getUint16(at+16+n+k);c<=v.getUint16(at+14+k)&&c<0xffff;c++)has.add(String.fromCharCode(c));
  }
  assert.ok(has.size>50);assert.deepEqual([...new Set(WORDS.map(word=>word.text).join(''))].filter(letter=>!has.has(letter)),[]);
});
test('全部の材料を SVG にできる。スタンプは編集画面と同じ大きさ',async()=>{
  const all=[...STAMPS.map(s=>({kind:'stamp',id:s.id})),...WORDS.map(w=>({kind:'word',id:w.id,plate:'none'})),...PLATES.map(p=>({kind:'word',id:'fuku',plate:p.id})),...DECOS.map(d=>({kind:'deco',id:d.id}))];
  for(const {id:pattern} of PATTERNS)for(let i=0;i<all.length;i+=20){
    const svg=await toSvg(cleanDesign({base:{pattern},layers:all.slice(i,i+20).map(l=>({x:300,y:300,scale:1,rot:0,...l}))}),read);
    assert.ok(!/NaN|undefined/.test(svg.replace(/base64,[^"]+/g,"")));
  }
});
