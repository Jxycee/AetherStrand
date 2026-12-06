import test from 'node:test';
import assert from 'node:assert/strict';
import {guideStrokeCamera} from './guideStrokeCamera';
import {projectStrokePoint} from './guideStrokeFit';
import fs from 'node:fs';
import {loadHead,projectHeadLandmarks} from '../scorer/raster';

test('binding, perspective division, viewport and crop inverse agree with a hand-computed point',()=>{
  const fit:any={scale:[2,3,4],offset:[1,2,3]};
  const head=[1,0,0,5,0,1,0,6,0,0,1,7,0,0,0,1];
  const view:any={width:800,height:600,worldToClip:[2,0,0,0,0,3,0,0,0,0,1,0,0,0,1,2]};
  // (1,2,3) -> bound (-1,8,15) -> world (4,14,22), clip (8,42,22,24).
  const expected:[number,number]=[((1+8/24)*400-20)/2,((1-42/24)*300+30)/2];
  const camera=guideStrokeCamera(fit,head,view,{s:2,tx:20,ty:-30});
  const actual=projectStrokePoint({x:1,y:2,z:3},camera);
  assert.ok(Math.hypot(actual[0]-expected[0],actual[1]-expected[1])<1e-12);
  const mirror=projectStrokePoint({x:1,y:2,z:3},guideStrokeCamera(fit,head,view,{s:2,tx:20,ty:-30},662));
  assert.ok(Math.abs(mirror[0]-(662-expected[0]))<1e-12);assert.equal(mirror[1],actual[1]);
});
test('composed camera reproduces the frozen independent head-landmark projection in every real rig view',()=>{
  const head=loadHead('tools/scorer/heads/tobin_rest.obj','tools/scorer/heads/tobin_render.bin');
  const rig=JSON.parse(fs.readFileSync('tools/scorer/cameras/tobin.json','utf8'));
  const p=head.landmarks.chin,canonical={x:-(p[0]-head.fit.offset[0])/head.fit.scale[0],y:(p[1]-head.fit.offset[1])/head.fit.scale[1],z:(p[2]-head.fit.offset[2])/head.fit.scale[2]};
  for(const view of rig.views){
    const expected=projectHeadLandmarks(head,view).chin;
    const actual=projectStrokePoint(canonical,guideStrokeCamera(head.fit,head.headToWorld,view,{s:1,tx:0,ty:0}));
    assert.ok(Math.hypot(actual[0]-expected.x,actual[1]-expected.y)<1e-9);
  }
});
