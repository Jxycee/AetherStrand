import fs from 'node:fs';
import path from 'node:path';
import { filesUnder, protectedDirectories, protectedHelpers, inventory, inventoryHash, sha256 } from './protection.mjs';

export const limits = { files: 200, perFileBytes: 8 * 1024 * 1024, totalBytes: 32 * 1024 * 1024 };
export function buildBundle(root, destination) {
  if (!destination.startsWith(path.join(root, 'work') + path.sep)) throw new Error('Bundle destination must be under work/');
  if (fs.existsSync(destination) && fs.readdirSync(destination).length) throw new Error('Bundle destination must be empty; existing bundles are never overwritten');
  const styles = JSON.parse(fs.readFileSync(path.join(root, 'tools/scorer/styles.json'), 'utf8'));
  const files = [...new Set([
    ...protectedDirectories.flatMap(dir => filesUnder(root, dir)), ...protectedHelpers,
    ...filesUnder(root, 'src/v2').filter(file => file.endsWith('.ts') && !file.endsWith('.test.ts')),
    ...styles.styles.map(style => style.preset),
  ])].sort();
  const records = files.map(file => { const bytes = fs.readFileSync(path.join(root, file)); return { path: file, bytes: bytes.length, sha256: sha256(bytes) }; });
  const payloadBytes = records.reduce((sum, file) => sum + file.bytes, 0);
  const manifest = { version: 1, nodeMinimum: '22.15.0', evaluatorHash: inventoryHash(inventory(root)),
    limits, files: records, searchReady: false, heldOut: 'Supply a frozen held-out preset outside the search inputs before any search run.' };
  const text = JSON.stringify(manifest, null, 2) + '\n';
  const totalBytes = payloadBytes + Buffer.byteLength(text);
  if (records.length + 1 > limits.files || records.some(file => file.bytes > limits.perFileBytes) || totalBytes > limits.totalBytes) throw new Error('Hillclimb bundle exceeds its frozen file/byte limits');
  for (const file of files) {
    const target = path.join(destination, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, file), target);
  }
  fs.writeFileSync(path.join(destination, 'bundle-manifest.json'), text);
  return { files: records.length + 1, totalBytes, largestFileBytes: Math.max(...records.map(file => file.bytes)),
    evaluatorHash: manifest.evaluatorHash, limits, entry: 'node tools/scorer/run.mjs score', nodeMinimum: manifest.nodeMinimum, searchReady: false };
}
