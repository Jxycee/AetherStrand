// Instrument a disposable source copy, never the production compiler or frozen evaluator.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {defaultWebBustHeadSdf,evalHeadSdfDistance} from '../../src/v2/headSdf';
const [input,out]=process.argv.slice(2);
if(!input||!out||!path.basename(out).includes('stages'))throw Error('Usage: traceStages <preset.json> <new-report-containing-stages.json>; generate its matching continuity report first');
if(fs.existsSync(out))throw Error('Choose a fresh stage report');
const continuity=path.join(path.dirname(out),path.basename(out).replace('stages','continuity'));
const trace=JSON.parse(fs.readFileSync(continuity,'utf8')),worst=trace.worst;
const source=fs.readFileSync('src/v2/universalCompiler.ts','utf8');
// The report can live at any nesting depth. Bind imports to the owning source,
// rather than assuming a two-level work directory or editing production imports.
let code=source.replace(/from (["'])(\.\/?[^"']+)\1/g,(_,quote,specifier)=>
  'from '+quote+pathToFileURL(path.resolve('src/v2',specifier)).href+quote);
const stages:Record<string,unknown>={};
let authoredLayer=0;
(globalThis as any).__curveTrace=(g:any,stage:string,points:any)=>{
  if(Math.abs(g.rootUv.x-worst.root.x)<1e-12&&Math.abs(g.rootUv.y-worst.root.y)<1e-12&&g.parentIndex===worst.parent){
    if(stage in stages)throw Error('Ambiguous curve identity at '+stage);
    stages[stage]=JSON.parse(JSON.stringify(points));
    authoredLayer=g.authoredGuide?.layer??0;
  }
};
const hook=(stage:string,points='g.points')=>`\n(globalThis as any).__curveTrace(g,'${stage}',${points});\n`;
const replacements=[
  ['    let shellPoints = g.points;', '    let shellPoints = g.points;'+hook('generated')],
  ['    // Count points inside SDF margin before push-out', hook('shell','shellPoints')+'    // Count points inside SDF margin before push-out'],
  ['    g.points = pushSplineOutsideHeadSdf(',hook('layers','shellPoints')+'    g.points = pushSplineOutsideHeadSdf('],
  ['    if (hemCut && !isInner && !g.authoredGuide) g.points = trimAtPlane',hook('push')+'    if (hemCut && !isInner && !g.authoredGuide) g.points = trimAtPlane'],
  ['    if (headSdf.realHead) g.points = g.points.map',hook('hem')+'    if (headSdf.realHead) g.points = g.points.map'],
  ['    // Measure post-push SDF clearance',hook('final')+'    // Measure post-push SDF clearance'],
];
for(const [needle,replacement] of replacements){if(code.split(needle).length!==2)throw Error(`Expected exactly one instrumentation point: ${needle}`);code=code.replace(needle,replacement);}
fs.mkdirSync(path.dirname(out),{recursive:true});
const copy=path.resolve(path.dirname(out),path.basename(out,'.json')+'-compiler.ts');fs.writeFileSync(copy,code);
const compiler=await import(pathToFileURL(copy).href);
const preset=JSON.parse(fs.readFileSync(input,'utf8'));preset.seed=trace.seed;
const observed=compiler.compileHairPresetV2(preset),original=compileHairPresetV2(preset);
delete (globalThis as any).__curveTrace;
const digest=(value:any):string=>{
  const hash=crypto.createHash('sha256');
  if(ArrayBuffer.isView(value))hash.update(new Uint8Array(value.buffer,value.byteOffset,value.byteLength));
  else hash.update(JSON.stringify(value));return hash.digest('hex');
};
const checks={stats:digest(original.stats)===digest(observed.stats),
  curves:digest([original.guides,original.children,original.innerMass])===digest([observed.guides,observed.children,observed.innerMass]),
  mesh:(Object.keys(original.mesh) as (keyof typeof original.mesh)[]).every(key=>digest(original.mesh[key])===digest(observed.mesh[key]))};
if(!Object.values(checks).every(Boolean))throw Error('Instrumentation changed compiler output');
if(Object.keys(stages).length!==replacements.length)throw Error('Incomplete stage trace');
const head={...(preset.useCustomHeadSdf===false?defaultWebBustHeadSdf():preset.headSdf??defaultWebBustHeadSdf()),
  realHead:preset.useCustomRealHead===false?undefined:preset.realHead};
const sub=(a:any,b:any)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const norm=(v:any)=>Math.hypot(v.x,v.y,v.z);
const angle=(a:any,b:any)=>Math.acos(Math.max(-1,Math.min(1,(a.x*b.x+a.y*b.y+a.z*b.z)/norm(a)/norm(b))))*180/Math.PI;
const summaries=Object.fromEntries(Object.entries(stages).map(([name,value])=>{
  const points=value as any[],segments=points.slice(1).map((p,i)=>sub(p,points[i]));
  const distances=points.map(p=>evalHeadSdfDistance(p,head));
  const margin=preset.guideGeneration.sdfMargin+authoredLayer*(preset.lockGuides?.layerThickness??0);
  return [name,{margin,minSdf:Math.min(...distances),belowMargin:distances.filter(d=>d<margin).length,
    maxPathTurnDeg:Math.max(0,...segments.slice(1).map((s,i)=>angle(segments[i],s))),segmentLengths:segments.map(norm),distances}];
}));
fs.writeFileSync(out,JSON.stringify({input,seed:preset.seed,sourceSha256:crypto.createHash('sha256').update(source).digest('hex'),instrumentationParity:checks,
  root:worst.root,parent:worst.parent,worstPoint:worst.point,stages,summaries},null,2)+'\n');
console.log(JSON.stringify({input,seed:preset.seed,instrumentationParity:checks,summaries}));
