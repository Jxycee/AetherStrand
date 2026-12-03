// Mesh-assisted authoring: project an agent's existing control strokes onto an aligned proxy.
// This does not infer root-to-tip flow or replace card-edge/layer/visual validation.
import fs from 'node:fs';
import path from 'node:path';
import {readHeadMesh} from './headMesh';
import {TriangleSurface,type Vec3 as Tuple3} from '../../src/v2/triangleSurface';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {validateLockGuides} from '../../src/v2/lockGuides';
import {defaultWebBustHeadSdf,evalHeadSdf} from '../../src/v2/headSdf';
import {outerProxyHit} from './proxyProjection';
import {stringifyAuthoringPreset} from './presetJson';

const args=process.argv.slice(2),option=(name:string)=>{const i=args.indexOf(name);return i<0?undefined:args[i+1];};
const input=option('--preset'),proxy=option('--proxy'),output=option('--out'),space=option('--proxy-space');
if(!input||!proxy||!output||!['headFrame','headMetric'].includes(space!))throw Error('Usage: snapGuidesToProxy --preset guides.json --proxy hair.obj --proxy-space headFrame|headMetric [--fit head-fit.json] [--offset 0.001] [--winding 1|-1] --out next.json');
if(path.resolve(input)===path.resolve(output)&&!args.includes('--replace'))throw Error('Choose a separate output or explicitly pass --replace');
const preset=JSON.parse(fs.readFileSync(input,'utf8')),errors=validateLockGuides(preset.lockGuides);
if(preset.useLockGuides===false||errors.length)throw Error(errors.join('\n')||'Enable the guide block first');
const mesh=readHeadMesh(proxy),fitPath=option('--fit');
const offset=Number(option('--offset')??.001),winding=Number(option('--winding')??1);
const projection=option('--projection')??'closest';if(!['closest','outward'].includes(projection))throw Error('Projection must be closest or outward');
if(!Number.isFinite(offset)||![1,-1].includes(winding))throw Error('Finite offset and winding 1 or -1 required');
if(space==='headMetric'){
  if(!fitPath)throw Error('headMetric requires the same HeadFit JSON used to bind the proxy');
  const fit=JSON.parse(fs.readFileSync(fitPath,'utf8'));
  if(fit.scale?.length!==3||fit.offset?.length!==3||!fit.scale.every((v:number)=>Number.isFinite(v)&&v>0)||!fit.offset.every(Number.isFinite))throw Error('Invalid head fit');
  mesh.vertices=mesh.vertices.map(p=>[-(p[0]-fit.offset[0])/fit.scale[0],(p[1]-fit.offset[1])/fit.scale[1],(p[2]-fit.offset[2])/fit.scale[2]] as Tuple3);
}else if(fitPath)throw Error('A headFrame proxy is already aligned; do not also supply --fit');
const surface=new TriangleSurface(mesh.vertices,mesh.indices,winding*(space==='headMetric'?-1:1));
const before=compileHairPresetV2(preset),roots=new Map(before.guides.filter(g=>g.authoredGuide).map(g=>[g.authoredGuide!.id,g.points[0]]));
const head={...(preset.useCustomHeadSdf===false?defaultWebBustHeadSdf():preset.headSdf??defaultWebBustHeadSdf()),realHead:preset.useCustomRealHead!==false?preset.realHead:undefined};
const movements:any[]=[];
for(const guide of preset.lockGuides.guides){
  const root=roots.get(guide.id);if(!root)throw Error(`Guide did not compile: ${guide.id}`);
  const old=guide.points[0],delta={x:root.x-old.x,y:root.y-old.y,z:root.z-old.z};
  guide.points=guide.points.map((control:any,i:number)=>{
    if(i===0)return {...root}; // retain its real scalp anchor; do not translate the proxy fit on compile
    const p:Tuple3=[control.x+delta.x,control.y+delta.y,control.z+delta.z];
    const n=evalHeadSdf({x:p[0],y:p[1],z:p[2]},head,.001).gradient;
    const outward=projection==='outward'?outerProxyHit(mesh,p,[n.x,n.y,n.z],winding*(space==='headMetric'?-1:1)):undefined;
    const hit=outward??surface.closest(p);
    if(!hit)throw Error('Proxy has no usable triangles');
    const lift=offset+guide.layer*preset.lockGuides.layerThickness;
    const q=hit.point.map((v,k)=>v+hit.normal[k]*lift) as Tuple3;
    movements.push({id:guide.id,control:i,distance:Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),triangle:hit.triangle,method:outward?'outward':'closest'});
    return {x:q[0],y:q[1],z:q[2]};
  });
}
const afterErrors=validateLockGuides(preset.lockGuides);if(afterErrors.length)throw Error(afterErrors.join('\n'));
const compiled=compileHairPresetV2(preset),residuals:number[]=[];
for(const g of compiled.guides){
  if(!g.authoredGuide)continue;
  const expected=offset+g.authoredGuide.layer*preset.lockGuides.layerThickness;
  for(const p of g.points.slice(1)){
    const hit=surface.closest([p.x,p.y,p.z]);if(hit)residuals.push(Math.abs(hit.signedDistance-expected));
  }
}
residuals.sort((a,b)=>a-b);
const quantile=(q:number)=>residuals.length?residuals[Math.round((residuals.length-1)*q)]:null;
const report={input,proxy,space,fit:fitPath??null,offset,projection,method:'Proxy surface + normal offset for controls; scalp anchors retained. Outward mode uses the outermost normal-ray hit, falling back to nearest. Flow is supplied by authored guides. Card edges and layer crossings still need validation.',
  controlMovements:movements,compiledProxyResidual:{samples:residuals.length,p50:quantile(.5),p95:quantile(.95),max:quantile(1)},stats:compiled.stats};
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,stringifyAuthoringPreset(preset));fs.writeFileSync(output+'.report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,controls:movements.length,maxControlMove:Math.max(...movements.map(m=>m.distance)),proxyResidual:report.compiledProxyResidual}));
