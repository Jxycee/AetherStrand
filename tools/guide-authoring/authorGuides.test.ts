import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {authorPreset,expandLayout,marchLock,resample,type LayoutSpec} from './authorGuides';
import {realHeadDistance} from '../../src/v2/realHead';
import {createLockGuides,guideArc} from '../../src/v2/lockGuides';

const base=JSON.parse(fs.readFileSync(new URL('../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutCenterClumpWip.json',import.meta.url),'utf8'));
const defaults={width:[0.07,0.06,0] as [number,number,number],layer:1,thickness:0.12,tip:'point' as const,strands:1};

test('a riding lock keeps its authored height above the real head and its length', () => {
  const lock={id:'a',root:{u:0.5,v:0.85},dir:[0,0,1] as [number,number,number],length:0.2,height:[0.01,0.03,0.02] as [number,number,number]};
  const pts=marchLock(lock,base.scalpSurface,base.realHead,32);
  assert.ok(Math.abs(realHeadDistance(pts[0],base.realHead)-0.01)<1e-3);
  assert.ok(Math.abs(realHeadDistance(pts[16],base.realHead)-0.03)<3e-3);
  const arc=guideArc(pts).at(-1)!;
  assert.ok(arc>0.17&&arc<0.26,`arc ${arc}`);
  // Heading forward: the tip is in front of the root.
  assert.ok(pts.at(-1)!.z>pts[0].z+0.05);
});

test('a flick bends smoothly up from the riding direction', () => {
  const lock={id:'f',root:{u:0.5,v:0.8},dir:[0,0,1] as [number,number,number],length:0.2,height:[0.01,0.03,0.03] as [number,number,number],release:0.5,tipPitch:60};
  const pts=resample(marchLock(lock,base.scalpSurface,base.realHead,32),12);
  let worst=0;
  for(let i=2;i<pts.length;i++){
    const a=[pts[i-1].x-pts[i-2].x,pts[i-1].y-pts[i-2].y,pts[i-1].z-pts[i-2].z],b=[pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y,pts[i].z-pts[i-1].z];
    const c=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/Math.hypot(...a)/Math.hypot(...b);
    worst=Math.max(worst,Math.acos(Math.min(1,c))*180/Math.PI);
  }
  assert.ok(worst<30,`largest bend between controls ${worst.toFixed(1)} deg`);
  assert.ok(realHeadDistance(pts.at(-1)!,base.realHead)>0.045,'the flicked tip lifts away from the head');
});

test('rows interpolate only between their two authored ends, and ids stay unique', () => {
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults,
    rows:[{idPrefix:'r',count:3,root:[{u:0.4,v:0.8},{u:0.6,v:0.8}],dir:[[-1,0,1],[1,0,1]],length:[0.1,0.2],height:[0.01,0.02,0.01]}]};
  const locks=expandLayout(spec);
  assert.deepEqual(locks.map(l=>l.id),['r_0','r_1','r_2']);
  assert.equal(locks[1].root.u,0.5);assert.deepEqual(locks[1].dir,[0,0,1]);assert.ok(Math.abs(locks[1].length-0.15)<1e-12);
  const preset=authorPreset(spec,base);
  assert.equal(preset.lockGuides.guides.length,3);
  assert.equal(preset.lockGuides.guides[0].points.length,6);
  const staggered=expandLayout({...spec,rows:[{...spec.rows![0],stagger:0.01}]});
  assert.deepEqual(staggered.map(l=>l.root.v),[0.8,0.81,0.8]);
  assert.throws(()=>authorPreset({...spec,locks:[{id:'r_0',root:{u:0.5,v:0.9},dir:[0,0,1],length:0.1,height:[0.01,0.01,0.01]}]},base),/Duplicate/);
});

test('a modifier patch merges into the base preset modifier of that type, and an unknown type throws', () => {
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults,
    locks:[{id:'a',root:{u:0.5,v:0.85},dir:[0,0,1],length:0.1,height:[0.01,0.01,0.01]}],modifierPatch:[{type:'clump',directionPower:1}]};
  const preset=authorPreset(spec,base);
  assert.equal(preset.modifiers.find((m:any)=>m.type==='clump').directionPower,1);
  assert.equal(base.modifiers.find((m:any)=>m.type==='clump').directionPower,undefined,'the base preset is not mutated');
  assert.throws(()=>authorPreset({...spec,modifierPatch:[{type:'nope'}]},base),/no nope modifier/);
});

test('scalpFieldsPatch and appearancePatch are opt-in, replace whole grids and check sizes', () => {
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults,
    locks:[{id:'a',root:{u:0.5,v:0.85},dir:[0,0,1],length:0.1,height:[0.01,0.01,0.01]}]};
  const plain=authorPreset(spec,base);
  assert.deepEqual(plain.scalpFields,base.scalpFields,'omitted: the base scalp fields as they are');
  assert.deepEqual(plain.appearance,base.appearance,'omitted: the base appearance as it is');
  const n=base.scalpFields.width*base.scalpFields.height;
  const length=Array.from({length:n},(_,i)=>i/n);
  const patched=authorPreset({...spec,scalpFieldsPatch:{length},appearancePatch:{scalpEdgeBreakup:0,scalpFadeStart:0.004}},base);
  assert.deepEqual(patched.scalpFields.length,length);
  assert.deepEqual(patched.scalpFields.follicleMask,base.scalpFields.follicleMask,'grids not named stay');
  assert.equal(patched.appearance.scalpEdgeBreakup,0);
  assert.equal(patched.appearance.baseColor,base.appearance.baseColor,'appearance merges over the base');
  assert.notDeepEqual(base.scalpFields.length,length,'the base preset is not mutated');
  assert.throws(()=>authorPreset({...spec,scalpFieldsPatch:{length:length.slice(1)}},base),/length must be/);
  assert.throws(()=>authorPreset({...spec,scalpFieldsPatch:{width:32,length:Array(32*base.scalpFields.height).fill(0)}},base),/needs every grid/);
  assert.throws(()=>authorPreset({...spec,scalpFieldsPatch:{bogus:[1]} as any},base),/unknown field bogus/);
});

test('row lengthScale is opt-in and scales each lock by its index',()=>{
  const row:any={idPrefix:'back',count:3,root:[{u:0,v:.8},{u:.2,v:.8}],dir:[[0,-1,0],[0,-1,0]],length:.2,height:[.01,.02,.01]};
  const lengths=(extra:object)=>expandLayout({rows:[{...row,...extra}]} as any).map(l=>l.length);
  assert.deepEqual(lengths({}),[.2,.2,.2]);
  assert.deepEqual(lengths({lengthScale:[.5,2]}),[.1,.4,.2]);
});

test('tracedLocks are opt-in, keep their given path and are only resampled', () => {
  const root={u:0.5,v:0.85},points=Array.from({length:21},(_,i):[number,number,number]=>[0.01*i,0.75+0.02*Math.sin(i/20*Math.PI),0.1]);
  const traced=[{id:'t_0',zone:'top',root,points,taperStart:0.6}];
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults:{...defaults,controls:10},
    locks:[{id:'m_0',root,dir:[0,0,1],length:0.2,height:[0.01,0.03,0.02]}]};
  const without=authorPreset(spec,base).lockGuides.guides;
  const guides=authorPreset({...spec,tracedLocks:traced},base).lockGuides.guides;
  assert.deepEqual(guides[0],without[0],'marched locks are untouched');
  const g=guides[1];
  assert.equal(g.id,'t_0');assert.equal(g.points.length,10);assert.equal(g.taperStart,0.6);assert.deepEqual(g.width,defaults.width);
  assert.deepEqual([g.points[0],g.points[9]].map((p:any)=>[p.x,p.y,p.z]),[points[0],points[20]].map(p=>p.map(x=>Math.round(x*1e6)/1e6)));
  for(const p of g.points)assert.ok(Math.abs(p.y-(0.75+0.02*Math.sin(p.x/0.2*Math.PI)))<1e-3,'stays on the traced curve');
  assert.throws(()=>authorPreset({...spec,tracedLocks:[{...traced[0],id:'m_0'}]},base),/Duplicate lock id m_0/);
  assert.throws(()=>authorPreset({...spec,tracedLocks:[{...traced[0],points:[points[0]]}]},base),/at least two finite/);
});

test('headSdfPatch, guideGenerationPatch and ribbonStylePatch are opt-in, merge deeply and refuse unknown fields', () => {
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults,
    locks:[{id:'m_0',root:{u:0.5,v:0.85},dir:[0,0,1],length:0.2,height:[0.01,0.03,0.02]}]};
  const plain=authorPreset(spec,base);
  assert.deepEqual(plain.headSdf,base.headSdf);assert.deepEqual(plain.guideGeneration,base.guideGeneration);assert.deepEqual(plain.ribbonStyle,base.ribbonStyle);
  const out=authorPreset({...spec,headSdfPatch:{earLeft:{radius:0.001}},guideGenerationPatch:{sdfMargin:0.007},ribbonStylePatch:{baseWidth:0.031}},base);
  assert.deepEqual(out.headSdf,{...base.headSdf,earLeft:{...base.headSdf.earLeft,radius:0.001}});
  assert.deepEqual(out.guideGeneration,{...base.guideGeneration,sdfMargin:0.007});
  assert.deepEqual(out.ribbonStyle,{...base.ribbonStyle,baseWidth:0.031});
  assert.throws(()=>authorPreset({...spec,ribbonStylePatch:{baseWidht:1}},base),/ribbonStylePatch: the base preset has no baseWidht/);
  assert.throws(()=>authorPreset({...spec,headSdfPatch:{earLeft:{radiuz:1}}},base),/headSdfPatch\.earLeft: the base preset has no radiuz/);
});

test('seatTracedLocks is opt-in, zeroes createLockGuides whole-lock shift, and preserves the tip', () => {
  const root={u:0.25,v:0.38};
  const points=Array.from({length:21},(_,i):[number,number,number]=>[-0.24-0.001*i,0.42-0.01*i,-0.01-0.002*i]);
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults:{...defaults,controls:10},
    tracedLocks:[{id:'t_0',zone:'temple',root,points,layer:0}]};
  const unseated=authorPreset(spec,base);
  const seated=authorPreset({...spec,seatTracedLocks:true},base);
  assert.notDeepEqual(seated.lockGuides.guides[0].points[0],unseated.lockGuides.guides[0].points[0],'root moves to compiler anchor');
  assert.deepEqual(seated.lockGuides.guides[0].points.at(-1),unseated.lockGuides.guides[0].points.at(-1),'tip stays on authored path');
  const head={...seated.headSdf,realHead:seated.realHead};
  const [compiled]=createLockGuides(seated,seated.lockGuides,seated.scalpSurface,head);
  const a=seated.lockGuides.guides[0].points[0],q=compiled.points[0];
  assert.ok(Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z)<1e-5,'createLockGuides shift is ~0');
});

test('clearTracedLocks is opt-in and pre-clears neck-capsule plunges before compile', () => {
  const root={u:0.02,v:0.35};
  // Deliberately dip mid-path into the analytical neck capsule at z=-0.05, y=0.12.
  const points:[number,number,number][]=[
    [0.02,0.34,-0.30],[0.02,0.24,-0.28],[0.01,0.16,-0.24],[0.01,0.12,-0.12],
    [0.01,0.12,-0.04],[0.01,0.12,-0.12],[0.01,0.10,-0.22]
  ];
  const spec:LayoutSpec={basePreset:'',out:'',presetId:'t',displayName:'t',defaults:{...defaults,controls:10},
    tracedLocks:[{id:'n_0',zone:'back',root,points,layer:1}]};
  const uncleared=authorPreset({...spec,seatTracedLocks:true},base);
  const cleared=authorPreset({...spec,seatTracedLocks:true,clearTracedLocks:true},base);
  assert.notDeepEqual(cleared.lockGuides.guides[0].points,uncleared.lockGuides.guides[0].points);
  assert.equal(cleared.lockGuides.guides[0].points.length,10);
});
