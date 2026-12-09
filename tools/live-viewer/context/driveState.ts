// Drive mirror bookkeeping for the Neon context pack: one Drive file per pack name, never two.
//
// The Drive tools available to agents can upload a new file and trash a file, but cannot overwrite a file's
// content. So an edited file is synced as: trash the old Drive file, then upload the new one under the same name,
// then record its new id here. `verify` checks the live Drive folder listing: every pack name exactly once, ids
// equal to the recorded ones, nothing extra. See SYNC.md for the full procedure.
//
// Usage (from the viewer worktree root):
//   node --import tsx tools/live-viewer/context/driveState.ts init <driveFolderId>
//   node --import tsx tools/live-viewer/context/driveState.ts plan
//   node --import tsx tools/live-viewer/context/driveState.ts record <name> <driveFileId>
//   node --import tsx tools/live-viewer/context/driveState.ts forget <name>
//   node --import tsx tools/live-viewer/context/driveState.ts verify <listing.json>   (array of {title, id})
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerRoot = path.resolve(here, '../../..');
const local = JSON.parse(fs.readFileSync(path.join(viewerRoot, 'tools/live-viewer/viewer.local.json'), 'utf8'));
const outDir = path.resolve(local.contextPack?.out ?? path.join(viewerRoot, 'work/live-viewer/neon-context'));
const statePath = path.resolve(local.contextPack?.driveState ?? path.join(outDir, '..', 'neon-context-drive.json'));

type State = { folderId: string | null; files: Record<string, { fileId: string; sha256: string; syncedAt: string }> };
type Manifest = { files: { name: string; sha256: string; mime: string; convertToDoc: boolean }[] };

const loadState = (): State => fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : { folderId: null, files: {} };
const saveState = (s: State) => fs.writeFileSync(statePath, JSON.stringify(s, null, 2) + '\n');
const loadManifest = (): Manifest => JSON.parse(fs.readFileSync(path.join(outDir, 'pack-manifest.json'), 'utf8'));
const fail = (msg: string): never => { console.error(msg); process.exit(1); };

const [cmd, a, b] = process.argv.slice(2);
const state = loadState();

if (cmd === 'init') {
  if (!a) fail('init needs the Drive folder id');
  if (state.folderId && state.folderId !== a) fail(`State already points at folder ${state.folderId}; refusing to switch (that would leave a second mirror).`);
  state.folderId = a; saveState(state); console.log(`state: ${statePath} -> folder ${a}`);
} else if (cmd === 'plan') {
  if (!state.folderId) fail('Run init <driveFolderId> first.');
  const manifest = loadManifest();
  const names = new Set(manifest.files.map(f => f.name));
  const actions: object[] = [];
  // Removals first, then replacements (trash old before upload), then new files: no moment with two live copies.
  for (const [name, rec] of Object.entries(state.files)) if (!names.has(name)) actions.push({ op: 'remove', name, trashFileId: rec.fileId });
  for (const f of manifest.files) {
    const rec = state.files[f.name];
    const upload = { name: f.name, mime: f.mime, convertToDoc: f.convertToDoc,
      fileRef: `sha256:${f.sha256}:${path.join(outDir, f.name).replaceAll('\\', '/')}` };
    if (!rec) actions.push({ op: 'create', ...upload });
    else if (rec.sha256 !== f.sha256) actions.push({ op: 'replace', trashFileId: rec.fileId, ...upload });
  }
  const unchanged = manifest.files.length - actions.filter((x: any) => x.op !== 'remove').length;
  console.log(JSON.stringify({ folderId: state.folderId, unchanged, actions }, null, 2));
} else if (cmd === 'record') {
  if (!a || !b) fail('record <name> <driveFileId>');
  const f = loadManifest().files.find(x => x.name === a) ?? fail(`${a} is not in the pack`);
  state.files[a] = { fileId: b, sha256: f.sha256, syncedAt: new Date().toISOString() }; saveState(state);
  console.log(`recorded ${a} -> ${b}`);
} else if (cmd === 'forget') {
  if (!a || !state.files[a]) fail(`${a} is not recorded`);
  delete state.files[a]; saveState(state); console.log(`forgot ${a}`);
} else if (cmd === 'verify') {
  if (!a) fail('verify <listing.json>');
  const listing: { title: string; id: string }[] = JSON.parse(fs.readFileSync(a, 'utf8'));
  const manifest = loadManifest();
  const problems: string[] = [];
  const count = new Map<string, number>();
  for (const f of listing) count.set(f.title, (count.get(f.title) ?? 0) + 1);
  for (const [title, n] of count) if (n > 1) problems.push(`duplicate in Drive: ${title} x${n}`);
  for (const f of manifest.files) {
    const live = listing.filter(x => x.title === f.name);
    const rec = state.files[f.name];
    if (live.length === 0) problems.push(`missing in Drive: ${f.name}`);
    else if (!rec) problems.push(`not recorded: ${f.name}`);
    else if (rec.sha256 !== f.sha256) problems.push(`out of date: ${f.name} (pack changed since sync)`);
    else if (!live.some(x => x.id === rec.fileId)) problems.push(`id mismatch: ${f.name} (Drive ${live.map(x => x.id).join(',')} vs recorded ${rec.fileId})`);
  }
  const names = new Set(manifest.files.map(f => f.name));
  for (const f of listing) if (!names.has(f.title)) problems.push(`extra file in Drive: ${f.title} (${f.id})`);
  if (problems.length) fail(`VERIFY FAIL (${problems.length})\n` + problems.join('\n'));
  console.log(`VERIFY PASS: ${manifest.files.length} files, each exactly once, all current`);
} else {
  fail('commands: init | plan | record | forget | verify');
}
