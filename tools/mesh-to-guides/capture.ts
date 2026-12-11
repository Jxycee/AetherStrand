// Live Viewer captures of an importer preset. The viewer reads from its contentRoot, which viewer.local.json points at
// another worktree, so this serves the viewer itself with this worktree as contentRoot instead of touching that file.
//
// Usage (from this worktree): node --import tsx tools/mesh-to-guides/capture.ts <viewer worktree> <preset.json> <tag> [--close]
// Output: <viewer worktree>/work/live-viewer/captures/<tag>/ (the viewer only writes under its own ignored work/).
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const [viewer,preset,tag,...flags]=process.argv.slice(2);
if(!viewer||!preset||!tag)throw Error('Usage: capture <viewer worktree> <preset.json> <tag> [--close]');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const load=(file:string)=>import(pathToFileURL(path.join(path.resolve(viewer),'tools/live-viewer',file)).href);
const {loadConfig}=await load('server/config.ts'),{runCapture}=await load('cli/capture.ts');
const {viewerApi}=await load('server/plugin.ts');
const config={...loadConfig(),contentRoot:root};
const vite=await import(pathToFileURL(path.join(path.resolve(viewer),'node_modules/vite/dist/node/index.js')).href);
const here=path.join(path.resolve(viewer),'tools/live-viewer');
const server=await vite.createServer({configFile:false,root:path.join(here,'web'),logLevel:'error',clearScreen:false,
  server:{host:'127.0.0.1',port:5290,strictPort:false,hmr:false,fs:{strict:true,allow:[here]}},plugins:[viewerApi(config)]});
await server.listen();
const result=await runCapture({config,url:`http://127.0.0.1:${server.httpServer.address().port}`,preset:path.relative(root,path.resolve(preset)).replaceAll('\\','/'),tag,
  atlas:'atlas3-hybrid',cardShading:'v3',fadeMode:'pbr',close:flags.includes('--close'),out:`work/live-viewer/captures/${tag}`,gpu:flags.includes('--gpu'),log:console.log});
console.log(result.outDir+'\n'+result.files.join('\n'));
process.exit(0);
