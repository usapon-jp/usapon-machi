import assert from 'node:assert/strict';
import {test} from 'node:test';
import {canWalk,easels,houses,hillGate} from '../layout.js';
import {moveOnGround} from '../ground-movement.js';

function frames(p,dx,dz,n){
  for(let frame=0;frame<n;frame++)moveOnGround(p,dx,dz);
  return p;
}

test('a newly revealed rabbit-house easel does not pin Piyo in place',()=>{
  const sign=easels.find(e=>e.id==='rabbit-pair-both');
  const p={x:sign.x,z:sign.z};
  assert.equal(canWalk(p.x,p.z),true);
  try{
    sign.shown=true;
    assert.equal(canWalk(p.x,p.z),false,'the pictured sign is still solid');
    assert.equal(canWalk(p.x,p.z,undefined,p.x,p.z+.3),true,'an overlapping player can take either exit');
    assert.equal(canWalk(p.x,p.z,undefined,p.x,p.z+1.1),false,'the escape cannot start from outside');
    p.z-=.0015; // same slightly off-center overlap produced in the browser
    const alone={...p};
    moveOnGround(alone,0,0);
    assert.deepEqual(alone,p,'recovery never moves a stationary player');
    frames(p,0,.12,12);
    assert.equal(canWalk(p.x,p.z),true);
    assert.ok(p.z-sign.z>1);
    const returning={x:p.x,z:p.z};
    frames(returning,0,-.37,8);
    assert.ok(returning.z>sign.z+.50,'returning into the sign must still fail');
  } finally { sign.shown=false; }
});

test('Piyo slides along the angled bakery without crossing its walls',()=>{
  const h=houses.find(h=>h.id==='bakery');
  const front=h.d/2+.291;
  const p={x:h.x+Math.sin(h.yaw)*front,z:h.z+Math.cos(h.yaw)*front},start={...p};
  for(let i=0;i<12;i++){
    moveOnGround(p,0,-.17);
    assert.equal(canWalk(p.x,p.z),true);
  }
  assert.ok(start.z-p.z>.5);
  assert.ok(start.x-p.x>.15);
});

test('slow-frame dash still respects bridge rails, both sets of gate posts, and the bounds',()=>{
  for(const [x,z,limit,dz] of [
    [-5,-38.8,-39.7,-.403],
    [hillGate.x+2.4,-115.9,-116.83,-.403],
    [7.3,-53.7,-54,-.403],
    [48.8,-92,49.71,0]
  ]){
    const p=frames({x,z},dz===0?.403:0,dz,30);
    assert.equal(canWalk(p.x,p.z),true);
    assert.ok(dz===0?p.x<=limit:p.z>=limit);
  }
});

test('gate openings, the bridge, and open movement keep accepting inputs',()=>{
  assert.ok(frames({x:0,z:-38.8},0,-.22,24).z<-43);
  assert.ok(frames({x:hillGate.x,z:-115.9},0,-.22,18).z<-119);
  assert.ok(frames({x:4.8,z:-53.7},0,-.403,35).z<-66);
  const p={x:1.2,z:-45.5};
  moveOnGround(p,.16,-.20);
  assert.ok(Math.abs(p.x-1.36)<1e-9&&Math.abs(p.z+45.7)<1e-9);
});
