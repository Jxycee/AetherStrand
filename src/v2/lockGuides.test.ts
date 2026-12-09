import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleLockGuide,guideWidth,interpolateGuideChildren,interpolateHairlineRows,tuckRow,validateLockGuides,type LockGuide,type LockGuidesConfig} from './lockGuides';

const guide:LockGuide={id:'sweep',root:{u:.5,v:.6},points:[{x:0,y:0,z:0},{x:.01,y:0,z:0},{x:2,y:0,z:0},{x:3,y:0,z:0}],layer:0,width:[.1,.15,0],thickness:.12,tip:{shape:'point'},strands:1};
const config:LockGuidesConfig={version:1,space:'headFrame',layerThickness:.004,guides:[guide]};
test('centripetal guides preserve endpoints and a straight unevenly spaced path',()=>{
  const samples=sampleLockGuide(guide,12);
  assert.deepEqual(samples[0],guide.points[0]);assert.deepEqual(samples.at(-1),guide.points.at(-1));
  for(let i=0;i<samples.length;i++){
    assert.equal(samples[i].y,0);assert.equal(samples[i].z,0);
    if(i)assert.ok(samples[i].x>=samples[i-1].x);
  }
});
test('width profile carries independently authored root, middle and pointed end',()=>{
  assert.equal(guideWidth(guide,0),.1);assert.equal(guideWidth(guide,.5),.15);assert.equal(guideWidth(guide,1),0);
  for(let i=0;i<=100;i++)assert.ok(guideWidth(guide,i/100)>=0&&guideWidth(guide,i/100)<=.15);
});
test('taperStart moves the middle width knot; omitted keeps the midpoint bit for bit',()=>{
  // Omitted: the original midpoint smoothstep, written out independently.
  const legacy=(t:number)=>{const x=t*2,i=x<1?0:1,f=x-i,s=f*f*(3-2*f);return guide.width[i]*(1-s)+guide.width[i+1]*s;};
  for(let i=0;i<=200;i++)assert.equal(guideWidth(guide,i/200),legacy(i/200));
  // An explicit 0.5 matches the midpoint closely (same knot, different arithmetic path).
  const half={...guide,taperStart:.5};
  for(let i=0;i<=200;i++)assert.ok(Math.abs(guideWidth(half,i/200)-legacy(i/200))<1e-12);
  // Later knot: full middle width sits at taperStart, the body holds wider for longer, the end still reaches the tip width.
  const late={...guide,taperStart:.75};
  assert.equal(guideWidth(late,0),.1);assert.equal(guideWidth(late,.75),.15);assert.equal(guideWidth(late,1),0);
  assert.ok(guideWidth(late,.6)>guideWidth(guide,.6));assert.ok(guideWidth(late,.85)>guideWidth(guide,.85));
  for(let i=0;i<=100;i++)assert.ok(guideWidth(late,i/100)>=0&&guideWidth(late,i/100)<=.15);
  assert.deepEqual(validateLockGuides({...config,guides:[late]}),[]);
  for(const bad of [0,1,-.2,1.5,Number.NaN])
    assert.match(validateLockGuides({...config,guides:[{...guide,taperStart:bad}]}).join(),/sweep: taperStart must lie strictly between 0 and 1/);
});
test('invalid guide data is rejected with its authoring id',()=>{
  assert.deepEqual(validateLockGuides(config),[]);
  assert.match(validateLockGuides({...config,guides:[guide,guide]}).join('\n'),/sweep: unique/);
  assert.match(validateLockGuides({...config,guides:[{...guide,points:[guide.points[0],guide.points[0]]}]}).join('\n'),/coincident/);
  assert.match(validateLockGuides({...config,guides:[{...guide,tip:{shape:'point'},width:[.1,.1,.1]}]}).join('\n'),/zero width/);
});
test('one-guide interpolation retains a child root and its parent path without a UV seam',()=>{
  const parent:any={rootUv:{x:.999,v:.5},points:[{x:0,y:0,z:0},{x:0,y:1,z:0},{x:0,y:2,z:0}],authoredGuide:guide};
  const child:any={parentIndex:0,rootUv:{x:.001,v:.5},points:[{x:.1,y:0,z:0},{x:.1,y:1,z:0},{x:.1,y:2,z:0}]};
  interpolateGuideChildren([child],[parent],{...config,interpolationGuides:1},0);
  assert.deepEqual(child.points,[{x:.1,y:0,z:0},{x:.1,y:1,z:0},{x:.1,y:2,z:0}]);
});
test('hairline interpolation retains fine-card identity, roots and point count',()=>{
  const parent:any={points:[{x:0,y:0,z:0},{x:0,y:1,z:0},{x:0,y:2,z:0}],authoredGuide:guide};
  const root={x:.1,y:0,z:0},uv={x:.5,y:.4};
  const row:any={parentIndex:-1,isHairlineRow:true,rootUv:uv,rootRadius:.02,points:[root,{x:.2,y:.5,z:0},{x:.3,y:1,z:0}]};
  interpolateHairlineRows([row,parent],{...config,interpolateHairline:true,interpolationGuides:1});
  assert.deepEqual(row.points[0],root);assert.equal(row.points.length,3);assert.equal(row.parentIndex,-1);
  assert.equal(row.isHairlineRow,true);assert.equal(row.rootUv,uv);assert.equal(row.rootRadius,.02);
  assert.equal(row.authoredGuide,undefined);assert.equal(row.usesGuidePath,true);
  assert.equal(row.points.at(-1).x,.1);
});
test('interpolating unequal guide lengths retains the child physical length',()=>{
  const a:any={points:[{x:0,y:0,z:0},{x:0,y:1,z:0},{x:0,y:2,z:0}],authoredGuide:guide};
  const b:any={points:[{x:.2,y:0,z:0},{x:.2,y:.5,z:0},{x:.2,y:1,z:0}],authoredGuide:{...guide,id:'short'}};
  const child:any={parentIndex:0,points:[{x:.1,y:0,z:0},{x:.1,y:.5,z:0},{x:.1,y:1,z:0}]};
  interpolateGuideChildren([child],[a,b],{...config,interpolationGuides:2},0);
  const length=child.points.slice(1).reduce((s:number,p:any,i:number)=>s+Math.hypot(p.x-child.points[i].x,p.y-child.points[i].y,p.z-child.points[i].z),0);
  assert.ok(Math.abs(length-1)<1e-12);
});
test('a long hairline row follows the long guide instead of a nearby short fringe',()=>{
  const short:any={points:[{x:0,y:0,z:0},{x:.1,y:0,z:0},{x:.2,y:0,z:0}],authoredGuide:guide};
  const long:any={points:[{x:.2,y:0,z:0},{x:.2,y:-1,z:0},{x:.2,y:-2,z:0}],authoredGuide:{...guide,id:'curtain'}};
  const row:any={parentIndex:-1,isHairlineRow:true,points:[{x:.001,y:0,z:0},{x:.001,y:-1,z:0},{x:.001,y:-2,z:0}]};
  interpolateHairlineRows([row,short,long],{...config,interpolateHairline:true,interpolationGuides:2});
  assert.ok(row.points.at(-1).y<-1.9,'a long curtain must not extrapolate a short fringe sideways');
});
test('hairline tuck ends a row just past where it passes under its guide root, keeping its point count',()=>{
  const row=[0,1,2,3,4,5,6,7,8,9,10].map(i=>({x:0,y:0,z:i*0.01}));
  // The guide root sits 4 mm above the row at 37 mm along it: the row is cut at 37 + 15 mm.
  const tucked=tuckRow(row,{x:0,y:0.004,z:0.037},0.015);
  assert.equal(tucked.length,row.length);assert.deepEqual(tucked[0],row[0]);
  assert.ok(Math.abs(tucked.at(-1)!.z-0.052)<1e-12,`tip ${tucked.at(-1)!.z}`);
  // Never lengthens; an overlap past the tip keeps the row as it was.
  assert.equal(tuckRow(row,{x:0,y:0,z:0.095},0.015),row);
  assert.match(validateLockGuides({...config,hairlineTuck:-1}).join(),/hairlineTuck/);
});
test('blendSameLayer keeps a lock child on its parent layer; hairline rows still blend every guide',()=>{
  const down=(x:number)=>[{x,y:0,z:0},{x,y:-.5,z:0},{x,y:-1,z:0}],forward=(x:number)=>[{x,y:0,z:0},{x,y:0,z:.5},{x,y:0,z:1}];
  // A hanging fringe guide (layer 3) and an equally near base lock heading forward (layer 1).
  const fringe:any={points:down(0),authoredGuide:{...guide,id:'fringe',layer:3}};
  const base:any={points:forward(.02),authoredGuide:{...guide,id:'base',layer:1}};
  const cfg={...config,interpolationGuides:2};
  const blend=(c:LockGuidesConfig,row=false)=>{const k:any={parentIndex:0,points:down(.01),...(row?{isHairlineRow:true}:{})};interpolateGuideChildren([k],[fringe,base],c,0);return k.points;};
  // Legacy: the base lock lifts the fringe child's tip. Opt-in: the child follows the fringe layer only.
  assert.ok(blend(cfg).at(-1).y>-.8,'legacy blend lifts the child toward the base lock');
  const same=blend({...cfg,blendSameLayer:true});
  for(let i=0;i<same.length;i++)for(const k of ['x','y','z'] as const)assert.ok(Math.abs(same[i][k]-down(.01)[i][k])<1e-12,`point ${i}.${k}`);
  // Omitted and false are the legacy path, bit for bit; a hairline row ignores the flag.
  assert.deepEqual(blend({...cfg,blendSameLayer:false}),blend(cfg));
  assert.deepEqual(blend({...cfg,blendSameLayer:true},true),blend(cfg,true));
});
