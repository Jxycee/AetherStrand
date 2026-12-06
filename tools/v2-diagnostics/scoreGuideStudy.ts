// Fixed-case diagnostics through untouched evaluator functions; never a search.
import fs from 'node:fs';
import path from 'node:path';
import {createContext,prepareReferences,evaluatePreset} from '../scorer/evaluate';
import {writeOverlays} from '../scorer/overlays';
import {inventory,inventoryHash} from '../scorer/protection.mjs';

const [planFile,out]=process.argv.slice(2);
if(!planFile||!out)throw Error('Usage: scoreGuideStudy <fixed-plan.json> <fresh-output-dir>');
if(fs.existsSync(out))throw Error('Choose a fresh output folder');
const plan=JSON.parse(fs.readFileSync(planFile,'utf8')),config=JSON.parse(fs.readFileSync('tools/scorer/styles.json','utf8'));
const hash=inventoryHash(inventory(process.cwd()));if(hash!==plan.evaluatorHash)throw Error('Evaluator hash differs from the frozen study plan');
const anchor=JSON.parse(fs.readFileSync('tools/scorer/anchors.json','utf8')).styles[plan.anchorStyle];
if(!anchor)throw Error('Unknown frozen anchor style');
const context=createContext(),refs=prepareReferences(context,plan.reference),cases=[];
fs.mkdirSync(out,{recursive:true});
for(const entry of plan.cases){
  if(!/^[a-zA-Z0-9_-]+$/.test(entry.id))throw Error('Simple unique case id required');
  const p=JSON.parse(fs.readFileSync(entry.preset,'utf8'));
  const result=evaluatePreset(context,p,refs,anchor.views,anchor.shippedBySeed,config.seeds,{onView(image,ref,seed){
    const folder=path.join(out,entry.id,String(seed));fs.mkdirSync(folder,{recursive:true});writeOverlays(path.join(folder,ref.view.name),image,ref.features.image);
  }});
  const record={...entry,...result};cases.push(record);fs.writeFileSync(path.join(out,entry.id+'.json'),JSON.stringify(record,null,2)+'\n');
  console.log(JSON.stringify({case:entry.id,score:result.score,seeds:result.seeds.map(s=>({seed:s.seed,score:s.score,guards:s.guards}))}));
}
if(inventoryHash(inventory(process.cwd()))!==hash)throw Error('Frozen inputs changed during diagnostics');
fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify({evaluatorHash:hash,plan,cases,
  note:'Fixed cases, same frozen references/anchors/seed offsets. Full per-view unclampedTerms and raw flowByZone are retained. Guarded scores may be zero.'},null,2)+'\n');
