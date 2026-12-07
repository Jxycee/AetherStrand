import test from 'node:test';
import assert from 'node:assert/strict';
import {clumpDirectionFactor} from './universalCompiler';

const line=(dx:number,dy:number,dz:number)=>[{x:0,y:0,z:0},{x:dx,y:dy,z:dz}];
test('clump direction factor keeps parallel strands, drops opposed ones, and is off at power 0',()=>{
  assert.equal(clumpDirectionFactor(line(0,0,1),line(0,0,2),1),1);
  assert.equal(clumpDirectionFactor(line(0,0,1),line(0,0,-1),1),0);
  assert.equal(clumpDirectionFactor(line(0,0,1),line(1,0,0),2),0);
  assert.ok(Math.abs(clumpDirectionFactor(line(0,0,1),line(0,1,1),2)-0.5)<1e-12);
  assert.equal(clumpDirectionFactor(line(0,0,1),line(0,0,-1),0),1);
});
