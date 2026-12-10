// Live reload (plan §6.2, §6.3): per watched preset, a version counter, the newest draft and full results, and the last
// error. A file change (debounced) bumps the version and runs draft-then-full; only results of the current version are
// kept and announced, so a quick second edit hides the first one's results. Parse errors keep the last good mesh.
import fs from 'node:fs';
import type { CompileMode } from './compile';
import { JobFailed, Superseded } from './workerPool';

export interface CompileResult { message: ArrayBuffer; summary: Record<string, unknown>; cards: unknown[] }
export interface StoredResult extends CompileResult { version: number; mode: CompileMode; at: number }
export interface LiveError { kind: 'parse' | 'compile' | 'read'; message: string; line: number | null; column: number | null }
export type LiveEvent =
  | { type: 'compiling'; preset: string; version: number; mode: CompileMode }
  | { type: 'mesh'; preset: string; version: number; mode: CompileMode; compileMs: number; counts: unknown }
  | { type: 'error'; preset: string; version: number; error: LiveError };

export type Progressive = 'auto' | 'always' | 'off';

export interface LiveOptions {
  compile(req: { presetAbs: string; presetPath: string; mode: CompileMode; bytes: Uint8Array }): Promise<CompileResult>;
  emit(event: LiveEvent): void;
  progressive?: Progressive;
  debounceMs?: number;
  /** auto mode drafts when the last full compile of the preset took longer than this. */
  draftThresholdMs?: number;
}

interface Entry {
  presetAbs: string;
  presetPath: string;
  version: number;
  full: StoredResult | null;
  draft: StoredResult | null;
  error: LiveError | null;
  lastFullMs: number;
  running: { version: number; promise: Promise<StoredResult | null> } | null;
  timer: ReturnType<typeof setTimeout> | null;
}

export class LiveSession {
  private entries = new Map<string, Entry>();
  private clients = new Map<string, { key: string; draft: boolean }>();
  readonly progressive: Progressive;
  private debounceMs: number;
  private draftThresholdMs: number;

  constructor(private opts: LiveOptions) {
    this.progressive = opts.progressive ?? 'auto';
    this.debounceMs = opts.debounceMs ?? 150;
    this.draftThresholdMs = opts.draftThresholdMs ?? 1500;
  }

  private entry(presetAbs: string, presetPath: string): Entry {
    const key = presetAbs.toLowerCase();
    let e = this.entries.get(key);
    if (!e) {
      e = { presetAbs, presetPath, version: 1, full: null, draft: null, error: null, lastFullMs: 0, running: null, timer: null };
      this.entries.set(key, e);
    }
    return e;
  }

  /** A browser tab shows this preset; draft = the tab's "quick draft first" toggle. */
  subscribe(client: string, presetAbs: string, presetPath: string, draft: boolean) {
    this.entry(presetAbs, presetPath);
    this.clients.set(client, { key: presetAbs.toLowerCase(), draft });
  }
  unsubscribe(client: string) { this.clients.delete(client); }

  /** Absolute paths of every preset some tab is watching (the watcher adds these). */
  watchedPresets(): string[] {
    const keys = new Set([...this.clients.values()].map(c => c.key));
    return [...this.entries.values()].filter(e => keys.has(e.presetAbs.toLowerCase())).map(e => e.presetAbs);
  }

  isWatched(abs: string) { return this.watchedPresets().some(p => p.toLowerCase() === abs.toLowerCase()); }

  /** A watched preset file changed on disk: debounce (editors save in several writes), then recompile. */
  fileChanged(abs: string) {
    const e = this.entries.get(abs.toLowerCase());
    if (!e) return;
    if (e.timer) clearTimeout(e.timer);
    e.timer = setTimeout(() => { e.timer = null; e.version++; void this.run(e); }, this.debounceMs);
  }

  /** The compiler changed (src/v2): every cached result is stale; recompile what tabs are watching. */
  sourceChanged() {
    for (const e of this.entries.values()) { e.version++; e.full = null; e.draft = null; }
    for (const abs of this.watchedPresets()) void this.run(this.entries.get(abs.toLowerCase())!);
  }

  private wantsDraft(e: Entry) {
    if (this.progressive === 'off') return false;
    if (this.progressive === 'always') return true;
    const key = e.presetAbs.toLowerCase();
    const tabWants = [...this.clients.values()].some(c => c.key === key && c.draft);
    return tabWants || e.lastFullMs > this.draftThresholdMs;
  }

  /** Draft (when wanted), then full, for the entry's current version. Resolves to the full result, or null if stale. */
  private run(e: Entry): Promise<StoredResult | null> {
    const version = e.version;
    if (e.running?.version === version) return e.running.promise;
    const promise = (async (): Promise<StoredResult | null> => {
      let bytes: Uint8Array;
      try { bytes = fs.readFileSync(e.presetAbs); }
      catch (err) { return this.fail(e, version, { kind: 'read', message: String((err as Error).message), line: null, column: null }); }
      const step = async (mode: CompileMode): Promise<StoredResult | null> => {
        this.opts.emit({ type: 'compiling', preset: e.presetPath, version, mode });
        const t0 = performance.now();
        const r = await this.opts.compile({ presetAbs: e.presetAbs, presetPath: e.presetPath, mode, bytes });
        if (e.version !== version) return null; // a newer edit arrived meanwhile
        const stored: StoredResult = { ...r, version, mode, at: Date.now() };
        if (mode === 'full') { e.full = stored; e.lastFullMs = Number(r.summary.compileMs ?? performance.now() - t0); }
        else e.draft = stored;
        e.error = null;
        this.opts.emit({ type: 'mesh', preset: e.presetPath, version, mode, compileMs: Number(r.summary.compileMs ?? 0), counts: r.summary.counts });
        return stored;
      };
      try {
        if (this.wantsDraft(e)) { if ((await step('draft')) === null) return null; }
        return await step('full');
      } catch (err) {
        if (err instanceof Superseded) return null;
        if (err instanceof JobFailed) return this.fail(e, version, { kind: err.kind, message: err.message, line: err.line, column: err.column });
        return this.fail(e, version, { kind: 'compile', message: String((err as Error)?.message ?? err), line: null, column: null });
      } finally {
        if (e.running?.version === version) e.running = null;
      }
    })();
    e.running = { version, promise };
    return promise;
  }

  private fail(e: Entry, version: number, error: LiveError): null {
    if (e.version !== version) return null;
    e.error = error;
    this.opts.emit({ type: 'error', preset: e.presetPath, version, error });
    return null;
  }

  /**
   * The newest result of a mode for the HTTP API. full waits for the full compile of the current version (agents and
   * captures always get full geometry); draft returns the current draft, or compiles one.
   */
  async get(presetAbs: string, presetPath: string, mode: CompileMode = 'full'): Promise<StoredResult> {
    const e = this.entry(presetAbs, presetPath);
    for (let attempt = 0; attempt < 5; attempt++) {
      if (mode === 'draft') {
        if (e.draft?.version === e.version) return e.draft;
        if (e.full?.version === e.version && !this.wantsDraft(e) && e.draft === null) {
          // No draft for this version: compile one on request.
        }
        const version = e.version;
        try {
          const bytes = fs.readFileSync(e.presetAbs);
          const r = await this.opts.compile({ presetAbs: e.presetAbs, presetPath: e.presetPath, mode: 'draft', bytes });
          const stored: StoredResult = { ...r, version, mode: 'draft', at: Date.now() };
          if (e.version === version) e.draft = stored;
          return stored;
        } catch (err) {
          if (err instanceof Superseded) continue;
          throw err;
        }
      }
      if (e.full?.version === e.version) return e.full;
      const r = await this.run(e);
      if (r) return r;
      if (e.error && e.full) return e.full; // broken file: keep serving the last good mesh
      if (e.error) throw Object.assign(new Error(e.error.message), { status: e.error.kind === 'parse' ? 422 : 500, detail: e.error });
    }
    throw new Error('Preset kept changing; try again');
  }

  /** Current error for a preset (shown to a tab that opens while the file is broken). */
  errorFor(presetAbs: string) { return this.entries.get(presetAbs.toLowerCase())?.error ?? null; }
  versionFor(presetAbs: string) { return this.entries.get(presetAbs.toLowerCase())?.version ?? 0; }
}
