// Fixed diagnostic control: guide profiles already author their main-lock layer heights.
// Remove only the inherited legacy arc-sink block, never a card layer or guide.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {stringifyAuthoringPreset} from './presetJson';

const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: makeGuideStackControl <guide-preset.json> <new-control.json>');
if(fs.existsSync(output)||fs.existsSync(output+'.control.json'))throw Error('Choose a fresh control output');
const original=JSON.parse(fs.readFileSync(input,'utf8'));
if(original.useLockGuides===false||!original.lockGuides)throw Error('This control requires an explicit guide profile');
const removed=original.guideGeneration?.layerStack;
if(!(removed?.perArc>0)||!(removed?.max>0))throw Error('Input has no enabled legacy stack to test');
const candidate=structuredClone(original);
delete candidate.guideGeneration.layerStack;
const restored=structuredClone(candidate);restored.guideGeneration.layerStack=removed;
assert.deepEqual(restored,original,'Only guideGeneration.layerStack may change');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,stringifyAuthoringPreset(candidate));
const hash=(p:string)=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const report={input,inputSha256:hash(input),output,outputSha256:hash(output),removed,
  unchanged:{guideCount:original.lockGuides.guides.length,guideData:true,seed:original.seed,allOtherPresetValues:true},
  hypothesis:'Legacy point-2 arc-sink still shapes retained fade curves in guide profiles. Test its absence as one fixed data control after stage tracing, without changing any card layer, guide, width, count, compiler or frozen guard.',
  prediction:'The three-seed inherited fade-child kink falls without moving authored main paths or raw interiors. Full style/coverage and second-style results remain separate gates; any remaining guard failure is retained.'};
fs.writeFileSync(output+'.control.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
