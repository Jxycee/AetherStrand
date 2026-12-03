import type {CompiledGuideCurve,HairPresetV2} from '../../src/v2/universalCompiler';
import type {CompiledHairMesh,Vec3} from '../../src/v2/meshSchema';
import {defaultWebBustScalpSurface,evalScalpSurface,sampleScalpFields} from '../../src/v2/scalpFields';
import {defaultWebBustHeadSdf,evalHeadSdf} from '../../src/v2/headSdf';

const sub=(a:Vec3,b:Vec3):Vec3=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const cross=(a:Vec3,b:Vec3):Vec3=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const dot=(a:Vec3,b:Vec3)=>a.x*b.x+a.y*b.y+a.z*b.z;
function ray(origin:Vec3,direction:Vec3,a:Vec3,b:Vec3,c:Vec3){
  const e1=sub(b,a),e2=sub(c,a),p=cross(direction,e2),det=dot(e1,p);
  if(Math.abs(det)<1e-12)return null;
  const t=sub(origin,a),u=dot(t,p)/det;if(u<0||u>1)return null;
  const q=cross(t,e1),v=dot(direction,q)/det;if(v<0||u+v>1)return null;
  const distance=dot(e2,q)/det;return distance>=0?distance:null;
}

/** Coarse UV support, using only explicitly authored main-card geometry. It does not count
 * inner mass/paint as a successful lock footprint and it does not pretend to test atlas alpha
 * or visible-pixel coverage. Native beauty/coverage checks remain separate. */
export function guideFootprint(preset:HairPresetV2,mesh:CompiledHairMesh,emitted:CompiledGuideCurve[]){
  const surface=preset.useCustomScalpSurface===false?defaultWebBustScalpSurface():preset.scalpSurface??defaultWebBustScalpSurface();
  const base=preset.useCustomHeadSdf===false?defaultWebBustHeadSdf():preset.headSdf??defaultWebBustHeadSdf();
  const head={...base,realHead:preset.useCustomRealHead!==false?preset.realHead:undefined};
  const position=(i:number):Vec3=>({x:mesh.positions[i*3],y:mesh.positions[i*3+1],z:mesh.positions[i*3+2]});
  const triangles:{a:Vec3;b:Vec3;c:Vec3;id:string}[]=[];
  let last=-1,card=-1;
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.subarray(i,i+3);
    if(Math.min(a,b,c)>last)card++;last=Math.max(last,a,b,c);
    const g=emitted[card];if(g.authoredGuide&&g.parentIndex<0)triangles.push({a:position(a),b:position(b),c:position(c),id:g.authoredGuide.id});
  }
  const authored=emitted.filter(g=>g.authoredGuide&&g.parentIndex<0),cells:any[]=[];
  const sf=preset.scalpFields;
  for(let row=0;row<sf.height-1;row++)for(let column=0;column<sf.width-1;column++){
    const u=(column+.5)/(sf.width-1),v=(row+.5)/(sf.height-1),field=sampleScalpFields(sf,u,v);
    if(field.follicleMask<preset.guideGeneration.minFollicleMask||field.length<preset.ribbonStyle.lengthLayerThreshold)continue;
    let origin=evalScalpSurface(u,v,surface).position,converged=false;
    // Bounded diagnostic solve. Failed convergence is reported as unknown, never covered.
    for(let i=0;i<16;i++){
      const sample=evalHeadSdf(origin,head,.001);
      if(Math.abs(sample.distance)<1e-6){converged=true;break;}
      origin={x:origin.x-sample.gradient.x*sample.distance,y:origin.y-sample.gradient.y*sample.distance,z:origin.z-sample.gradient.z*sample.distance};
    }
    if(!converged){cells.push({u,v,status:'unknown',reason:'surface projection did not converge in 16 steps'});continue;}
    const normal=evalHeadSdf(origin,head,.001).gradient;
    let nearest=Infinity,hitGuide:string|null=null;
    for(const t of triangles){const d=ray(origin,normal,t.a,t.b,t.c);if(d!==null&&d<nearest){nearest=d;hitGuide=t.id;}}
    const near=authored.map(g=>({id:g.authoredGuide!.id,distance:Math.hypot(g.points[0].x-origin.x,g.points[0].y-origin.y,g.points[0].z-origin.z)})).sort((a,b)=>a.distance-b.distance);
    cells.push({u,v,status:hitGuide?'covered':'uncovered',hitGuide,rayDistance:hitGuide?nearest:null,nearestGuides:near.slice(0,3),position:origin,normal});
  }
  return {method:'Main-zone UV cell centres, outward real-head rays against authored main-card geometry only; alpha and visibility are not tested.',
    samples:cells.length,covered:cells.filter(c=>c.status==='covered').length,uncovered:cells.filter(c=>c.status==='uncovered').length,unknown:cells.filter(c=>c.status==='unknown').length,cells};
}
