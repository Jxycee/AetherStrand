import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';

export const protectedDirectories = ['tools/scorer', 'tools/hair-blocks/refs'];
export const protectedHelpers = [
  'tools/cards/png.ts', 'tools/parity/outline-gate.ts', 'tools/parity/lockTips.ts', 'tools/preview/outline.ts',
  'unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas.png',
];
// These are loaded from the frozen evaluator, independently of candidate compiler dependencies.
const evaluatorDependencies = ['src/v2/meshSchema.ts', 'src/v2/scalpFields.ts', 'src/v2/cardAtlas.ts'];
export function option(args, name) {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Missing value for ${name}`);
  return args[i + 1];
}
export function filesUnder(root, relative) {
  const directory = path.join(root, relative);
  if (!fs.existsSync(directory)) return [];
  if (fs.lstatSync(directory).isSymbolicLink()) throw new Error(`Evaluator/candidate inputs cannot be symlinks: ${relative}`);
  const result = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const name = `${relative}/${entry.name}`;
    if (entry.isSymbolicLink()) throw new Error(`Evaluator/candidate inputs cannot be symlinks: ${name}`);
    if (entry.isDirectory()) result.push(...filesUnder(root, name));
    else if (entry.isFile()) result.push(name);
  }
  return result.sort();
}
export const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
export function inventory(root, heldOutFile) {
  root = path.resolve(root);
  const inputs = [...new Set([...protectedDirectories.flatMap(dir => filesUnder(root, dir)), ...protectedHelpers, ...evaluatorDependencies])].sort();
  const files = inputs.map(name => ({ path: name, sha256: sha256(fs.readFileSync(path.join(root, name))) }));
  const heldOut = heldOutFile ? { sha256: sha256(fs.readFileSync(heldOutFile)), path: heldOutFile.startsWith(root + path.sep) && !heldOutFile.startsWith(path.join(root, 'work') + path.sep) ? path.relative(root, heldOutFile).replaceAll('\\', '/') : '@external/held-out.json' } : null;
  const privateReferences = JSON.parse(fs.readFileSync(path.join(root, 'tools/scorer/reference-roles.json'), 'utf8')).heldOut.assets;
  for (const asset of privateReferences) {
    const file = path.join(root, asset.path);
    if (fs.existsSync(file) && (!fs.lstatSync(file).isFile() || sha256(fs.readFileSync(file)) !== asset.sha256)) throw new Error(`Held-out reference differs from its frozen hash: ${asset.path}`);
  }
  // Only the digests travel with the search bundle, never the private reference pixels.
  return { version: 1, files, heldOut, privateReferences };
}
export const inventoryHash = value => sha256(JSON.stringify(value));

function withoutComments(source) {
  let output = '', quote = null;
  for (let i = 0; i < source.length; i++) {
    const c = source[i], next = source[i + 1];
    if (quote) {
      output += c;
      if (c === '\\') output += source[++i] ?? '';
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') { quote = c; output += c; }
    else if (c === '/' && next === '/') { while (i < source.length && source[i] !== '\n') i++; output += '\n'; }
    else if (c === '/' && next === '*') { i += 2; while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++; i++; output += ' '; }
    else output += c;
  }
  return output;
}

// Tokens suffice for this deliberately conservative ban on runtime identity reads and style literals.
// Type declarations are erased first, so ordinary preset schema fields remain legal.
export function compilerIssues(source, styleNames) {
  const code = stripTypeScriptTypes(source, { mode: 'transform' });
  const clean = withoutComments(code).replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\x([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const issues = [];
  if (/\b(?:presetId|displayName)\b/.test(clean)) {
    issues.push('compiler reads presetId/displayName at runtime');
  }
  const names = new Set(styleNames.map(name => name.toLowerCase()));
  for (const match of clean.matchAll(/(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1/g)) {
    const value = match[2].replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\x([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    if (names.has(value.toLowerCase())) issues.push(`compiler contains a style identity literal: ${value}`);
  }
  return [...new Set(issues)];
}

export function preflight(root, args) {
  root = path.resolve(root);
  const command = args[0] ?? 'score';
  const heldOutOption = option(args, '--held-out');
  const heldOutFile = heldOutOption ? path.resolve(root, heldOutOption) : undefined;
  const config = JSON.parse(fs.readFileSync(path.join(root, 'tools/scorer/styles.json'), 'utf8'));
  let heldOutPreset;
  if (heldOutFile) {
    const preset = JSON.parse(fs.readFileSync(heldOutFile, 'utf8'));
    heldOutPreset = preset;
    if (!preset || typeof preset !== 'object' || !Number.isFinite(preset.seed)) throw new Error('Held-out input must be a V2 preset JSON with a finite seed');
    if (config.styles.some(style => path.resolve(root, style.preset) === heldOutFile)) throw new Error('A training preset cannot also be the held-out preset');
    const heldOutBytes = fs.readFileSync(heldOutFile);
    if (config.styles.some(style => fs.readFileSync(path.join(root, style.preset)).equals(heldOutBytes))) throw new Error('A copy of a training preset cannot be the held-out preset');
  }
  const frozen = inventory(root, heldOutFile), evaluatorHash = inventoryHash(frozen);
  const expected = option(args, '--expected-hash');
  if (expected && expected !== evaluatorHash) throw new Error('Frozen evaluator hash differs from --expected-hash');
  const candidateOption = option(args, '--candidate-root');
  const candidateRoot = candidateOption ? path.resolve(candidateOption) : undefined;
  if ((candidateRoot || args.includes('--search')) && !heldOutFile) throw new Error('Search requires a supplied frozen held-out preset (--held-out); none has been designated');
  const missingPrivate = frozen.privateReferences.filter(asset => !fs.existsSync(path.join(root, asset.path)));
  if ((candidateRoot || args.includes('--search')) && missingPrivate.length) throw new Error('Search requires the private held-out references in the frozen evaluator workspace; they are intentionally absent from the search bundle');
  if ((candidateRoot || args.includes('--search')) && !expected) throw new Error('Candidate/search scoring requires the externally pinned --expected-hash');
  if (candidateRoot) {
    const protectedPaths = new Set([...protectedDirectories.flatMap(dir => filesUnder(root, dir)), ...protectedHelpers]);
    if (heldOutFile.startsWith(root + path.sep) && !heldOutFile.startsWith(path.join(root, 'work') + path.sep)) protectedPaths.add(path.relative(root, heldOutFile).replaceAll('\\', '/'));
    for (const name of protectedDirectories.flatMap(dir => filesUnder(candidateRoot, dir))) protectedPaths.add(name);
    for (const name of protectedPaths) {
      const a = path.join(root, name), b = path.join(candidateRoot, name);
      if (!fs.existsSync(a) || !fs.existsSync(b) || !fs.lstatSync(a).isFile() || !fs.lstatSync(b).isFile() || !fs.readFileSync(a).equals(fs.readFileSync(b))) throw new Error(`Candidate diff touches a frozen evaluator input: ${name}`);
    }
    for (const asset of frozen.privateReferences) {
      const file = path.join(candidateRoot, asset.path);
      if (fs.existsSync(file) && (!fs.lstatSync(file).isFile() || sha256(fs.readFileSync(file)) !== asset.sha256)) throw new Error(`Candidate diff touches a held-out reference: ${asset.path}`);
    }
  }
  if (command === 'score' || command === 'check' || candidateRoot) {
    const compilerRoot = candidateRoot ?? root;
    if (!fs.existsSync(path.join(compilerRoot, 'src/v2/universalCompiler.ts'))) throw new Error('Candidate compiler entry is missing');
    const names = config.styles.flatMap(style => {
      const preset = JSON.parse(fs.readFileSync(path.join(root, style.preset), 'utf8'));
      return [style.name, preset.presetId, preset.displayName].filter(Boolean);
    });
    if (heldOutPreset) names.push(...[heldOutPreset.presetId, heldOutPreset.displayName].filter(Boolean));
    for (const name of filesUnder(compilerRoot, 'src/v2').filter(name => /\.(?:ts|js|mjs|cjs)$/.test(name) && !/\.test\.(?:ts|js|mjs|cjs)$/.test(name))) {
      const issues = compilerIssues(fs.readFileSync(path.join(compilerRoot, name), 'utf8'), names);
      if (issues.length) throw new Error(`${name}: ${issues.join('; ')}`);
    }
  }
  return { root, candidateRoot, evaluatorHash, inventory: frozen, searchReady: Boolean(heldOutFile && !missingPrivate.length), heldOutFile,
    heldOutReason: !heldOutFile ? 'A supplied frozen held-out preset is required before any search run.' : missingPrivate.length ? 'Private held-out references must be supplied to the frozen evaluator.' : null };
}
