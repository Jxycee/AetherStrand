// First complete layouts after the ten-guide path proofs. These emit editable guide data;
// none of these style choices run in the universal compiler.
import fs from 'node:fs';
import {evalScalpSurface} from '../../src/v2/scalpFields';
import type {LockGuide} from '../../src/v2/lockGuides';
import {stringifyAuthoringPreset} from './presetJson';
const folder=process.argv[2]??'work/guide-authoring/layouts';fs.mkdirSync(folder,{recursive:true});
const wrap=(u:number)=>(u%1+1)%1;
for(const style of ['undercutLocks','nobleHime']){
  const p=JSON.parse(fs.readFileSync(`unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/${style}V2Preset.json`,'utf8'));
  const at=(u:number,v:number,h:number)=>{const s=evalScalpSurface(wrap(u),v,p.scalpSurface);return {x:s.position.x+s.normal.x*h,y:s.position.y+s.normal.y*h,z:s.position.z+s.normal.z*h};};
  const guides:LockGuide[]=[];
  const add=(id:string,u:number,v:number,points:LockGuide['points'],width:LockGuide['width'],layer:number,zone:string,blunt=false)=>guides.push({id,zone,root:{u:wrap(u),v},points,width,layer,thickness:style==='nobleHime'?.03:.12,tip:{shape:blunt?'blunt':'point'},strands:1});
  if(style==='undercutLocks'){
    // Ten independently staggered fringe paths, fourteen back paths, four temple paths
    // and four crown bridges. Widths are roughly 18–25 mm at this binding, not the
    // broad 40–60 mm panels used only to make the ten-guide path proof obvious.
    for(let i=0;i<10;i++){
      const u=.28+i*.44/9,v=.565+(i%3)*.015,turn=(u-.5)*.16-.02,tip=.84+(i%4)*.032;
      add(`fringe_${i}`,u,v,[at(u,v,0),at(u+turn*.15,v+.07,.025),at(u+turn*.5,v+.15,.045),at(u+turn*.8,tip-.035,.025),at(u+turn,tip,.008)],[.065,.058,0],2,'fringe');
    }
    for(let i=0;i<14;i++){
      const u=wrap(.76+i*.48/13),v=.84+(i%3)*.018,tip=.52+(i%4)*.028,turn=(i%2?1:-1)*.018;
      add(`back_${i}`,u,v,[at(u,v,0),at(u+turn*.25,v-.07,.025),at(u+turn*.6,v-.15,.03),at(u+turn,tip+.07,.018),at(u+turn,tip,.008)],[.07,.062,0],1,'back');
    }
    for(const [i,u] of [.22,.28,.72,.78].entries()){
      const tip=u<.5?u-.07:u+.07;
      add(`temple_${i}`,u,.73,[at(u,.73,0),at(u,.69,.025),at((u+tip)/2,.63,.025),at(tip,.57+(i%2)*.025,.008)],[.06,.055,0],1,'sides');
    }
    for(const [i,u] of [.05,.30,.55,.80].entries()){
      add(`crown_bridge_${i}`,u,.965,[at(u,.965,0),at(u,.90,.025),at(u+.025,.82,.03),at(u+.04,.74+(i%2)*.025,.008)],[.065,.072,0],2,'crown');
    }
  }else{
    // Distinct back endpoints span the whole hem. The proof accidentally collapsed
    // eight curtains to just two lower x positions; this layout keeps separate footprints.
    for(let i=0;i<14;i++){
      const u=wrap(.75+i*.5/13),v=.90-(i%3)*.018,a=(u-.5)*2*Math.PI;
      const x=.34*Math.sin(a),z=-.57+.02*Math.sin(a)**2;
      const neck={x:x*.91,y:.19,z:-.34-.025*Math.sin(a)**2};
      const shoulder={x,y:-.10,z:z-.015};
      const end={x,y:-.55+(i%3)*.006,z};
      add(`back_curtain_${i}`,u,v,[at(u,v,0),at(u,.66,.025),at(u,.40,.03),neck,shoulder,end],[.055,.08,.072],i%2,'back',true);
    }
    for(const [i,u] of [.30,.35,.39,.61,.65,.70].entries()){
      const side=u<.5?-1:1,x=side*(.20+(i%3)*.034);
      const neck={x,y:.19,z:.245},end={x:x+side*.008,y:-.51+(i%3)*.008,z:.27};
      add(`side_curtain_${i}`,u,.87,[at(u,.87,0),at(u,.66,.02),at(u,.42,.035),neck,{x,y:-.12,z:.26},end],[.055,.072,.062],i%2,'sides',true);
    }
    for(const [i,u] of [.10,.30,.70,.90].entries()){
      add(`crown_bridge_${i}`,u,.97,[at(u,.97,0),at(u,.90,.018),at(u,.78,.025),at(u,.65,.018)],[.075,.09,.065],2,'crown',true);
    }
    for(const [i,u] of [.43,.465,.5,.535,.57].entries()){
      add(`fringe_${i}`,u,.76,[at(u,.76,0),at(u,.67,.02),at(u,.55,.025),at(u,.46+(i%2)*.008,.032)],[.055,.068,.06],2,'fringe',true);
    }
  }
  // Hime's existing fine row lies outside this study's crown-root guide support. Keep
  // its original path until a fitted guide set provides local anchors; the attempted
  // interpolation produced a bad fringe despite passing geometry invariants.
  p.useLockGuides=true;p.lockGuides={version:1,space:'headFrame',layerThickness:.004,samplesPerSpan:4,interpolationGuides:3,interpolateHairline:style==='undercutLocks',guides};
  p.presetId=`guide_layout_${style}`;p.displayName=`Guide layout study: ${style}`;
  p.description='Experimental explicit guide layout, following the sparse path proof. Native visual acceptance is pending; original style presets are separate.';
  fs.writeFileSync(`${folder}/${style}.json`,stringifyAuthoringPreset(p));
  console.log(style,guides.length);
}
