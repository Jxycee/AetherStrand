import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import { compileHairPresetV2Lods } from '../../src/v2/universalCompiler';
const dir='unity-plugin/com.aetherstrand.sculptedhair/Presets/V2';
const files=['undercutFadeV2Preset.json','undercutLocksV2Preset.json','nobleHimeV2Preset.json','nobleHimeSimpleV2Preset.json'];
const root='work/guide-m1/compatibility';fs.mkdirSync(root,{recursive:true});
const mode=process.argv[2]??'verify';
if(!['record','verify'].includes(mode))throw Error('Usage: node --jitless .../compatibility.ts verify');
const hashes=Object.fromEntries(files.map(file=>{
  const input=execFileSync('git',['show',`e9b37ce:${dir}/${file}`],{encoding:'utf8'});
  fs.writeFileSync(`${root}/${file}`,input);
  const p=JSON.parse(input),c=compileHairPresetV2Lods(p);
  return [file,c.lods.map(l=>{
    const h=crypto.createHash('sha256');
    for(const key of ['positions','normals','tangents','uv0','uv1','uv2','uv3','colors','indices'] as const){
      const a=l.mesh[key];h.update(key);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
    }return h.digest('hex');
  })];
}));
const expected='tools/v2-diagnostics/fixtures/legacyMeshes.json';
if(mode==='record')fs.writeFileSync(expected,JSON.stringify(hashes,null,2)+'\n');
else assert.deepEqual(hashes,JSON.parse(fs.readFileSync(expected,'utf8')));
console.log(mode,hashes);
