// Fixed measurements using the frozen scorer functions, anchors, references and seeds verbatim.
import fs from 'node:fs';
import path from 'node:path';
import {createContext,prepareReferences,evaluatePreset} from '../scorer/evaluate';
import {styles} from './collisionAudit';
const folder=process.argv[2]??'work/guide-m1/score-before';fs.mkdirSync(folder,{recursive:true});
const context=createContext(),config=JSON.parse(fs.readFileSync('tools/scorer/styles.json','utf8'));
const anchors=JSON.parse(fs.readFileSync('tools/scorer/anchors.json','utf8')).styles;
for(const style of styles){
  const baseline=style.name==='undercutLocks'?'undercutFade':style.name;
  const anchor=anchors[baseline],input=process.argv.includes('--before')?`work/guide-m1/compatibility/${path.basename(style.preset)}`:style.preset;
  const p=JSON.parse(fs.readFileSync(input,'utf8'));
  const result=evaluatePreset(context,p,prepareReferences(context,style.reference),anchor.views,anchor.shippedBySeed,config.seeds);
  const report={preset:style.preset,baseline,note:'Fixed diagnostic; undercutLocks uses frozen undercutFade baseline, no new anchors or thresholds.',...result};
  fs.writeFileSync(`${folder}/${style.name}.json`,JSON.stringify(report,null,2)+'\n');
  console.log(style.name,result.seeds.map(s=>({seed:s.seed,guards:s.guards,score:s.score})));
}
