// One warm compile worker (plan §5, §6.2). Jobs run one at a time, newest per preset wins:
// - a new job for the preset that is compiling right now (draft or full) kills the worker and starts fresh;
// - a queued job for the same preset is replaced; jobs for other presets wait their turn;
// - respawn() (a src/v2 edit) kills the worker so the next job loads the compiler again.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import type { CompileMode } from './compile';
import { viewerDir, viewerRepoRoot } from './config';
import type { CompileJob, WorkerInit, WorkerReply } from './compileWorker';

export class Superseded extends Error { readonly superseded = true; }
export class JobFailed extends Error {
  constructor(readonly kind: 'parse' | 'compile', message: string, readonly line: number | null, readonly column: number | null) { super(message); }
}
export type JobResult = Extract<WorkerReply, { ok: true; message: ArrayBuffer }>;
export interface JobRequest { presetAbs: string; presetPath: string; mode: CompileMode; bytes: Uint8Array; source: Record<string, unknown> }

interface Pending extends JobRequest { id: number; resolve(r: JobResult): void; reject(e: Error): void }

/** tsx's ESM loader, so the worker can run the TypeScript entry and contentRoot's TypeScript sources. */
function tsxLoader(): string {
  const file = path.join(viewerRepoRoot, 'node_modules', 'tsx', 'dist', 'loader.mjs');
  if (!fs.existsSync(file)) throw new Error(`tsx loader not found at ${file}`);
  return pathToFileURL(file).href;
}

export class WorkerPool {
  private worker: Worker | null = null;
  private current: Pending | null = null;
  private queue: Pending[] = [];
  private nextId = 1;
  /** Milliseconds the last worker took to load the contract and Tobin (respawn cost). */
  lastLoadMs = 0;
  spawned = 0;

  constructor(private init: WorkerInit, private entry = path.join(viewerDir, 'server', 'compileWorker.ts')) {}

  compile(req: JobRequest): Promise<JobResult> {
    return new Promise((resolve, reject) => {
      const job: Pending = { ...req, id: this.nextId++, resolve, reject };
      // Keyed by preset only: an edit's draft must also cancel the previous version's full compile.
      const key = (j: Pending) => j.presetAbs.toLowerCase();
      // A newer job for the same preset replaces a queued one.
      this.queue = this.queue.filter(q => { if (key(q) === key(job)) { q.reject(new Superseded('superseded by a newer edit')); return false; } return true; });
      if (this.current && key(this.current) === key(job)) {
        this.current.reject(new Superseded('superseded by a newer edit'));
        this.current = null;
        this.kill();
      }
      this.queue.push(job);
      this.pump();
    });
  }

  /** Kill the worker (a src/v2 file changed); the running job, if any, is restarted on a fresh worker. */
  respawn() {
    const running = this.current;
    this.current = null;
    this.kill();
    if (running) this.queue.unshift(running);
    this.pump();
  }

  get busy() { return this.current !== null; }

  async close() {
    for (const q of this.queue) q.reject(new Superseded('pool closed'));
    this.queue = [];
    this.current?.reject(new Superseded('pool closed'));
    this.current = null;
    await this.worker?.terminate();
    this.worker = null;
  }

  private kill() {
    const w = this.worker;
    this.worker = null;
    if (w) { w.removeAllListeners(); void w.terminate(); }
  }

  private spawn(): Worker {
    const w = new Worker(this.entry, { workerData: this.init, execArgv: ['--import', tsxLoader()] });
    this.spawned++;
    w.on('message', (reply: WorkerReply) => {
      if (w !== this.worker) return;
      if (reply.id === -1) { this.lastLoadMs = (reply as { loadMs: number }).loadMs; return; }
      const job = this.current;
      if (!job || job.id !== reply.id) return;
      this.current = null;
      if (reply.ok) job.resolve(reply as JobResult);
      else job.reject(new JobFailed(reply.kind, reply.error, reply.line, reply.column));
      this.pump();
    });
    w.on('error', err => {
      if (w !== this.worker) return;
      const job = this.current;
      this.current = null;
      this.worker = null;
      job?.reject(new JobFailed('compile', `compile worker crashed: ${err.message}`, null, null));
      this.pump();
    });
    w.on('exit', code => {
      if (w !== this.worker) return;
      const job = this.current;
      this.current = null;
      this.worker = null;
      job?.reject(new JobFailed('compile', `compile worker exited (${code})`, null, null));
      this.pump();
    });
    return w;
  }

  private pump() {
    if (this.current || this.queue.length === 0) return;
    const job = this.queue.shift()!;
    this.current = job;
    if (!this.worker) this.worker = this.spawn();
    const msg: CompileJob = { id: job.id, presetAbs: job.presetAbs, presetPath: job.presetPath, mode: job.mode, bytes: job.bytes, source: job.source };
    this.worker.postMessage(msg);
  }
}
