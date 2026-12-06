// Offline diagnostic. Instrument a disposable raster copy; never edit frozen sources.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {loadHead,loadAtlas,prepareHair,topCoverage} from '../scorer/raster';
import {readCapture} from '../scorer/capture';
import {inventory,inventoryHash} from '../scorer/protection.mjs';
import {encodePng} from '../cards/png';

const [presetFile,out]=process.argv.slice(2);
if(!presetFile||!out)throw Error('Usage: diagnoseGuideCoverage <preset.json> <fresh-output>');
if(fs.existsSync(out))throw Error('Choose a fresh output directory');
const hash=(s:string|Buffer)=>crypto.createHash('sha256').update(s).digest('hex');
const evaluatorHash=inventoryHash(inventory(process.cwd()));
const sourceFile='tools/scorer/raster.ts',source=fs.readFileSync(sourceFile,'utf8');
const marker='return { coverage: denominator ? covered / denominator : null, covered, denominator };';
assert.equal(source.split(marker).length,2,'Unambiguous original coverage return required');
let copy=source.replace(marker,'return { coverage: denominator ? covered / denominator : null, covered, denominator, visible, cards, view };');
copy=copy.replace(/from (["'])(\.\.?\/[^"']+)\1/g,(_,quote,specifier)=>
  'from '+quote+pathToFileURL(path.resolve(path.dirname(sourceFile),specifier)).href+quote);
fs.mkdirSync(out,{recursive:true});
const copyFile=path.resolve(out,'coverage-raster.ts');fs.writeFileSync(copyFile,copy);
const diagnostic=await import(pathToFileURL(copyFile).href);
const context={head:loadHead('tools/scorer/heads/tobin_rest.obj','tools/scorer/heads/tobin_render.bin'),
  atlas:loadAtlas('unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas.png'),
  capture:readCapture('tools/scorer/cameras/tobin.json')};
const preset=JSON.parse(fs.readFileSync(presetFile,'utf8'));
// All-one atlas is a counterfactual upper bound on the same geometry, not a candidate.
// It does not remove layers, change the original atlas or produce a modified preset.
const opaque={...context.atlas,mips:context.atlas.mips.map(m=>({...m,texels:new Float32Array(m.texels.length).fill(1)}))};
const config=JSON.parse(fs.readFileSync('tools/scorer/styles.json','utf8'));
const results=[];
for(const offset of config.seeds){
  const seeded={...preset,seed:preset.seed+offset},hair=prepareHair(seeded,context.head),views=[];
  for(const camera of context.capture.views){
    const original=topCoverage(context.head,hair,context.atlas,camera,seeded);
    const actual=diagnostic.topCoverage(context.head,hair,context.atlas,camera,seeded);
    assert.deepEqual({coverage:actual.coverage,covered:actual.covered,denominator:actual.denominator},original);
    const solid=diagnostic.topCoverage(context.head,hair,opaque,camera,seeded);
    assert.deepEqual(solid.visible,actual.visible,'Counterfactual must use identical marker pixels');
    const n=actual.cards.length,geometry=new Uint8Array(n),alpha=new Uint8Array(n),rgba=new Uint8Array(n*4);
    let geometryMissing=0,opacityMissing=0;
    for(let i=0;i<n;i++){
      assert.ok(!actual.cards[i]||solid.cards[i],'All-one atlas must be a coverage superset');
      const v=actual.visible[i];
      geometry[i]=Number(v&&!solid.cards[i]);alpha[i]=Number(v&&solid.cards[i]&&!actual.cards[i]);
      geometryMissing+=geometry[i];opacityMissing+=alpha[i];
      const color=geometry[i]?[250,75,75]:alpha[i]?[255,203,65]:v?[80,190,135]:actual.cards[i]?[70,80,95]:[16,20,27];
      rgba.set([...color,255],i*4);
    }
    assert.equal(original.denominator-original.covered,geometryMissing+opacityMissing);
    const components=(mask:Uint8Array)=>{
      const seen=new Uint8Array(n),groups:any[]=[];
      for(let start=0;start<n;start++)if(mask[start]&&!seen[start]){
        const queue=[start];seen[start]=1;let sx=0,sy=0,minX=Infinity,minY=Infinity,maxX=-1,maxY=-1;
        for(let k=0;k<queue.length;k++){
          const i=queue[k],x=i%camera.width,y=Math.floor(i/camera.width);sx+=x+.5;sy+=y+.5;
          minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
          const next=[...(x?[i-1]:[]),...(x<camera.width-1?[i+1]:[]),...(y?[i-camera.width]:[]),...(y<camera.height-1?[i+camera.width]:[])];
          for(const j of next)if(mask[j]&&!seen[j]){seen[j]=1;queue.push(j);}
        }
        groups.push({pixels:queue.length,centroid:[sx/queue.length,sy/queue.length],bounds:[minX,minY,maxX,maxY]});
      }
      return groups.sort((a,b)=>b.pixels-a.pixels);
    };
    const prefix=String(seeded.seed)+'-'+camera.name;
    fs.writeFileSync(path.join(out,prefix+'.png'),encodePng(rgba,camera.width,camera.height,3));
    views.push({view:camera.name,...original,opaqueCoverage:solid.coverage,geometryMissing,opacityMissing,
      geometryComponents:components(geometry),opacityComponents:components(alpha),camera:actual.view});
    console.log(JSON.stringify({seed:seeded.seed,view:camera.name,...original,geometryMissing,opacityMissing}));
  }
  results.push({seed:seeded.seed,views});
}
assert.equal(hash(fs.readFileSync(sourceFile)),hash(source),'Owning raster source changed');
assert.equal(inventoryHash(inventory(process.cwd())),evaluatorHash,'Frozen inventory changed');
fs.writeFileSync(path.join(out,'coverage-diagnosis.json'),JSON.stringify({presetFile,presetSha256:hash(fs.readFileSync(presetFile)),
  evaluatorHash,rasterSourceSha256:hash(source),instrumentation:'Only return visible/cards/view; exact original count equality asserted for every seed/view.',
  legend:{red:'No alpha-tested card even with all-one atlas (geometry/occlusion gap)',yellow:'Same geometry covers with all-one atlas only (opacity/filtering gap)',green:'Original marker covered',gray:'Cards outside marker'},
  scope:'All-one atlas is a diagnostic upper bound only. No candidate/reference/atlas/layer edits; no acceptance from these maps. Components use four-neighbour pixels, with no minimum-area cutoff.',results},null,2)+'\n');
