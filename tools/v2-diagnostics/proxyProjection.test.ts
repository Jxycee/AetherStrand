import test from 'node:test';
import assert from 'node:assert/strict';
import {outerProxyHit} from './proxyProjection';
test('an inside stroke selects the outer clump surface rather than the nearest underside',()=>{
  const mesh={vertices:[[-1,.5,-1],[-1,.5,1],[1,.5,-1],[1,.5,1],[-1,1,-1],[-1,1,1],[1,1,-1],[1,1,1]] as [number,number,number][],indices:[0,1,2,2,1,3,4,5,6,6,5,7]};
  const hit=outerProxyHit(mesh,[.1,.6,.2],[0,1,0]);assert.ok(hit);
  assert.ok(Math.abs(hit.point[1]-1)<1e-12);assert.ok(hit.triangle>=2);
  assert.ok(hit.normal.every((v,i)=>Math.abs(v-[0,1,0][i])<1e-12));
  assert.equal(outerProxyHit(mesh,[4,.6,.2],[0,1,0]),undefined);
});
