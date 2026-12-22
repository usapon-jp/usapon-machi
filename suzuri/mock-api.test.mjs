// node --test suzuri/mock-api.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
const box=new Map();
globalThis.localStorage={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,v)};
const {buildMaterial,check,register,registrations,setStatus,ITEM}=await import('./mock-api.js');
const good=()=>buildMaterial({title:'「福」のお守り',texture:'data:image/png;base64,AAAA',variant:9246,published:false});

test('公式の形どおり、はじめは非公開で作る',()=>{
  assert.deepEqual(check(good()),[]);
  assert.deepEqual(good().products,[{itemId:ITEM.id,exemplaryItemVariantId:9246,published:false,resizeMode:'contain'}]);
});
test('足りない物は通さない',()=>{
  assert.equal(check({...good(),title:''}).length,1);
  assert.equal(check({...good(),texture:''}).length,1);
  assert.equal(check(buildMaterial({title:'a',texture:'https://example.com/a.png',variant:1})).length,1);
});
test('同じ作品は一つだけ。かくにん待ちから始まる',async()=>{
  await register('om-1',good());const row=await register('om-1',good());
  assert.equal(registrations().length,1);assert.equal(row.status,'waiting');
  setStatus(row.id,'public');assert.equal(registrations()[0].status,'public');
});
