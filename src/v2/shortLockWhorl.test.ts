import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { compileHairPresetV2, type HairPresetV2 } from './universalCompiler';

const read=():HairPresetV2=>JSON.parse(fs.readFileSync(new URL('../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutLocksV2Preset.json',import.meta.url),'utf8'));
test('omitted short-lock sweep inherits the base-guide whorl centre and turn exactly',()=>{
  const inherited=read(),explicit=structuredClone(inherited),cw=inherited.guideGeneration.crownWhorl!;
  delete inherited.shortLocks!.sweep;
  explicit.shortLocks!.sweep={u:cw.u,v:cw.v,turnDeg:cw.turnDeg??0};
  assert.deepEqual(compileHairPresetV2(inherited).mesh,compileHairPresetV2(explicit).mesh);
});
test('explicit zero turn remains an override while omitted centre inherits',()=>{
  const partial=read(),explicit=structuredClone(partial),cw=partial.guideGeneration.crownWhorl!;
  partial.shortLocks!.sweep={turnDeg:0};explicit.shortLocks!.sweep={u:cw.u,v:cw.v,turnDeg:0};
  const mesh=compileHairPresetV2(partial).mesh;
  assert.deepEqual(mesh,compileHairPresetV2(explicit).mesh);
  const inherited=structuredClone(partial);inherited.shortLocks!.sweep={};
  assert.notDeepEqual(mesh.positions,compileHairPresetV2(inherited).mesh.positions);
});
