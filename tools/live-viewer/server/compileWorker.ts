// worker_threads entry (plan §5): loads the contract and Tobin once, then compiles presets on request, so the HTTP and
// Vite server never block on a compile. A fresh worker means a fresh module cache, which is how src/v2 edits take effect.
import { parentPort, workerData } from 'node:worker_threads';
import { compilePreset, PresetParseError, type CompileMode } from './compile';
import { loadContract } from './contract';
import { loadHeadAssets } from './headAssets';

export interface WorkerInit { contentRoot: string; headObj: string; headRender: string }
export interface CompileJob {
  id: number; presetAbs: string; presetPath: string; mode: CompileMode; bytes: Uint8Array; source: Record<string, unknown>;
}
export type WorkerReply =
  | { id: number; ok: true; message: ArrayBuffer; summary: Record<string, unknown>; cards: unknown[] }
  | { id: number; ok: false; kind: 'parse' | 'compile'; error: string; line: number | null; column: number | null }
  | { id: -1; ok: true; ready: true; loadMs: number };

const init = workerData as WorkerInit;
const t0 = performance.now();
const ready = (async () => {
  const contract = await loadContract(init.contentRoot);
  const head = loadHeadAssets(contract, init.headObj, init.headRender);
  return { contract, head, layout: contract.cardAtlasLayout() };
})();

ready.then(() => parentPort!.postMessage({ id: -1, ok: true, ready: true, loadMs: Math.round(performance.now() - t0) } satisfies WorkerReply));

parentPort!.on('message', async (job: CompileJob) => {
  try {
    const { contract, head, layout } = await ready;
    const out = compilePreset({
      contract, head: head.head, atlasLayout: layout, presetPath: job.presetPath, presetAbs: job.presetAbs,
      source: job.source, mode: job.mode, bytes: job.bytes,
    });
    const reply: WorkerReply = { id: job.id, ok: true, message: out.message, summary: out.summary, cards: out.cards };
    parentPort!.postMessage(reply, [out.message]);
  } catch (err) {
    const parse = err instanceof PresetParseError;
    parentPort!.postMessage({
      id: job.id, ok: false, kind: parse ? 'parse' : 'compile', error: String((err as Error)?.message ?? err),
      line: parse ? err.line : null, column: parse ? err.column : null,
    } satisfies WorkerReply);
  }
});
