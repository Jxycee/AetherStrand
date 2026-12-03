// Instrument a disposable source copy, never the production compiler or frozen evaluator.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const [input,out]=process.argv.slice(2);
const trace=JSON.parse(fs.readFileSync(out.replace('stages','continuity'),'utf8')),worst=trace.worst;
const source=fs.readFileSync('src/v2/universalCompiler.ts','utf8');
let code=source.replace(/from (["'])\.\//g,'from $1../../src/v2/');
const stages:Record<string,unknown>={};
(globalThis as any).__curveTrace=(g:any,stage:string,points:any)=>{
  if(Math.abs(g.rootUv.x-worst.root.x)<1e-12&&Math.abs(g.rootUv.y-worst.root.y)<1e-12&&g.parentIndex===worst.parent)
    stages[stage]=JSON.parse(JSON.stringify(points));
};
const hook=(stage:string,points='g.points')=>`\n(globalThis as any).__curveTrace(g,'${stage}',${points});\n`;
const replacements=[
  ['    let shellPoints = g.points;', '    let shellPoints = g.points;'+hook('generated')],
  ['    // Count points inside SDF margin before push-out', hook('shell','shellPoints')+'    // Count points inside SDF margin before push-out'],
  ['    g.points = pushSplineOutsideHeadSdf(',hook('layers','shellPoints')+'    g.points = pushSplineOutsideHeadSdf('],
  ['    if (hemCut && !isInner) g.points = trimAtPlane',hook('push')+'    if (hemCut && !isInner) g.points = trimAtPlane'],
  ['    if (headSdf.realHead) g.points = g.points.map',hook('hem')+'    if (headSdf.realHead) g.points = g.points.map'],
  ['    // Measure post-push SDF clearance',hook('final')+'    // Measure post-push SDF clearance'],
];
for(const [needle,replacement] of replacements){if(!code.includes(needle))throw Error(`Missing instrumentation point: ${needle}`);code=code.replace(needle,replacement);}
fs.mkdirSync(path.dirname(out),{recursive:true});
const copy=path.resolve(path.dirname(out),'compiler-trace.ts');fs.writeFileSync(copy,code);
const compiler=await import(pathToFileURL(copy).href);
const preset=JSON.parse(fs.readFileSync(input,'utf8'));preset.seed=trace.seed;
compiler.compileHairPresetV2(preset);
fs.writeFileSync(out,JSON.stringify({input,sourceSha256:crypto.createHash('sha256').update(source).digest('hex'),root:worst.root,parent:worst.parent,stages},null,2)+'\n');
console.log(Object.fromEntries(Object.entries(stages).map(([k,v])=>[k,(v as unknown[]).slice(-4)])));
