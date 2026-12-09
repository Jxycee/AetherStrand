import test from 'node:test';
import assert from 'node:assert/strict';
import {applyModifierStack,clumpDirectionFactor} from './universalCompiler';

const line=(dx:number,dy:number,dz:number)=>[{x:0,y:0,z:0},{x:dx,y:dy,z:dz}];
test('clump direction factor keeps parallel strands, drops opposed ones, and is off at power 0',()=>{
  assert.equal(clumpDirectionFactor(line(0,0,1),line(0,0,2),1),1);
  assert.equal(clumpDirectionFactor(line(0,0,1),line(0,0,-1),1),0);
  assert.equal(clumpDirectionFactor(line(0,0,1),line(1,0,0),2),0);
  assert.ok(Math.abs(clumpDirectionFactor(line(0,0,1),line(0,1,1),2)-0.5)<1e-12);
  assert.equal(clumpDirectionFactor(line(0,0,1),line(0,0,-1),0),1);
});

const strand=(x:number,n:number)=>Array.from({length:n},(_,i)=>({x,y:-i/(n-1),z:0}));
const maxTurnDeg=(p:{x:number;y:number;z:number}[])=>{
  let m=0;
  for(let i=2;i<p.length;i++){
    const a={x:p[i-1].x-p[i-2].x,y:p[i-1].y-p[i-2].y,z:p[i-1].z-p[i-2].z},b={x:p[i].x-p[i-1].x,y:p[i].y-p[i-1].y,z:p[i].z-p[i-1].z};
    const c=(a.x*b.x+a.y*b.y+a.z*b.z)/(Math.hypot(a.x,a.y,a.z)*Math.hypot(b.x,b.y,b.z));
    m=Math.max(m,Math.acos(Math.max(-1,Math.min(1,c)))*180/Math.PI);
  }
  return m;
};
const clump=(extra:object={})=>({type:'clump' as const,enabled:true,clumpCount:1,strength:1,tipTightness:1,radius:1,...extra});
const run=(counts:[number,number],mod:ReturnType<typeof clump>)=>{
  const guides:any[]=[{points:strand(0,counts[0]),clumpDensity:1},{points:strand(.05,counts[1]),clumpDensity:1}];
  applyModifierStack(guides,[mod],7);return guides;
};
test('arcPairing clumps unequal point counts along the whole strand without a kink; equal counts are unchanged',()=>{
  // Index pairing stops at the shorter count and pulls the longer strand toward the leader's far points: a fold.
  const index=run([3,7],clump());
  assert.ok(Math.max(...index.map(g=>maxTurnDeg(g.points)))>30);
  // Arc pairing pulls each point toward the leader at the same arc fraction: smooth, full length, tip at 1 - 0.95 of the gap.
  const arc=run([3,7],clump({arcPairing:true}));
  assert.ok(Math.max(...arc.map(g=>maxTurnDeg(g.points)))<1);
  assert.ok(Math.abs(Math.abs(arc[0].points.at(-1).x-arc[1].points.at(-1).x)-.0025)<1e-12);
  for(const g of arc)for(let i=1;i<g.points.length;i++)assert.ok(g.points[i].y<g.points[i-1].y);
  // Equal counts keep the index path bit for bit, with or without the flag.
  assert.deepEqual(run([4,4],clump({arcPairing:true})),run([4,4],clump()));
});
