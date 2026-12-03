import fs from 'node:fs';
import path from 'node:path';
import { option, preflight } from './protection.mjs';

export async function main(args: string[], policy: any) {
  const command = args[0] ?? 'score';
  const valued = new Set(['--out', '--held-out', '--candidate-root', '--expected-hash']);
  for (let i = 1; i < args.length; i++) {
    if (valued.has(args[i])) { option(args, args[i]); i++; }
    else if (args[i] !== '--search') throw new Error(`Unknown argument: ${args[i]}`);
  }
  if (command === 'hash' || command === 'check') {
    console.log(JSON.stringify({ evaluatorHash: policy.evaluatorHash, searchReady: policy.searchReady, heldOut: policy.inventory.heldOut, reason: policy.heldOutReason }));
    return;
  }
  if (command === 'test') {
    await import('./scorer.test');
    await import('./stop3.test.mjs');
    return;
  }
  if (command === 'bundle') {
    const { buildBundle } = await import('./bundle.mjs');
    console.log(JSON.stringify(buildBundle(policy.root, path.resolve(policy.root, option(args, '--out') ?? 'work/scorer/bundle'))));
    return;
  }
  if (command === 'history') {
    const { checkHistory } = await import('./history');
    console.log(JSON.stringify(await checkHistory(policy.root, path.resolve(policy.root, option(args, '--out') ?? 'work/scorer/stop3/history'))));
    return;
  }
  if (command !== 'score') throw new Error('Usage: node tools/scorer/run.mjs score|hash|check|bundle|history [--out directory] [--held-out preset.json] [--candidate-root directory --expected-hash hash]');
  const directory = path.resolve(policy.root, option(args, '--out') ?? 'work/scorer/score');
  if (!directory.startsWith(path.join(policy.root, 'work') + path.sep)) throw new Error('Score output must be under the evaluator workspace work/ directory');
  const privateInputs = [...policy.inventory.privateReferences.map((asset: any) => path.join(policy.root, asset.path)), policy.heldOutFile].filter(Boolean);
  if (privateInputs.some((file: string) => file.startsWith(directory + path.sep) || file === directory)) throw new Error('Score output cannot contain a private held-out input');
  fs.mkdirSync(directory, { recursive: true });
  const { createContext, prepareReferences, evaluatePreset, aggregateTotal } = await import('./evaluate');
  const { writeOverlays } = await import('./overlays');
  const config = JSON.parse(fs.readFileSync('tools/scorer/styles.json', 'utf8'));
  const anchors = JSON.parse(fs.readFileSync('tools/scorer/anchors.json', 'utf8'));
  const context = createContext();
  const perStyle: Record<string, unknown> = {}, terms: Record<string, unknown> = {}, guards: Record<string, unknown> = {};
  const timings: Record<string, unknown> = {}, scores: number[] = [];
  for (const style of config.styles) {
    const preset = JSON.parse(fs.readFileSync(path.join(policy.candidateRoot ?? policy.root, style.preset), 'utf8'));
    const references = prepareReferences(context, style.reference);
    const baseline = anchors.styles[style.name];
    const result = evaluatePreset(context, preset, references, baseline.views, baseline.shippedBySeed, config.seeds, {
      proxy: true,
      onView(image, reference, seed) {
        const folder = path.join(directory, style.name, String(seed));
        fs.mkdirSync(folder, { recursive: true });
        writeOverlays(path.join(folder, reference.view.name), image, reference.features.image);
      },
    });
    scores.push(result.score);
    perStyle[style.name] = { score: result.score, seeds: result.seeds.map(seed => ({ seed: seed.seed, score: seed.score })) };
    terms[style.name] = result.seeds.map(seed => ({ seed: seed.seed, views: Object.fromEntries(seed.views.map((view, i) => [references[i].view.name, view])) }));
    guards[style.name] = result.seeds.map(seed => ({ seed: seed.seed, ...seed.guards }));
    timings[style.name] = result.seeds.map(seed => ({ seed: seed.seed, seconds: seed.seconds }));
  }
  if (preflight(policy.root, args).evaluatorHash !== policy.evaluatorHash) throw new Error('Frozen evaluator inputs changed during evaluation');
  // Wall-clock timings are separate so the complete score JSON can repeat bit for bit.
  fs.writeFileSync(path.join(directory, 'timings.json'), JSON.stringify({ node: process.version, perStyle: timings }, null, 2) + '\n');
  const report = { total: aggregateTotal(scores), perStyle, terms, guards, evaluatorHash: policy.evaluatorHash,
    searchReady: policy.searchReady, heldOut: policy.inventory.heldOut, searchBlockedReason: policy.heldOutReason };
  const line = JSON.stringify(report);
  fs.writeFileSync(path.join(directory, 'score.json'), line + '\n');
  console.log(line);
}
