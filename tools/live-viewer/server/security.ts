// Path rules for every route (plan L12, C10): a requested path must resolve inside contentRoot (Windows paths compare
// case-insensitively), and private references are refused outright, whatever route asks for them.
import path from 'node:path';

export class Forbidden extends Error {
  readonly status = 403;
}

/** Glob to RegExp for the blocklist: "**" spans folders, "*" stays inside one path segment. Case-insensitive. */
export function globToRegExp(glob: string): RegExp {
  const escaped = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const re = escaped.replace(/\*\*\/?/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*');
  return new RegExp('^' + re + '$', 'i');
}

export interface PathGuard {
  root: string;
  /** Resolves a contentRoot-relative (or absolute) path and returns the absolute path, or throws Forbidden. */
  resolve(requested: string): string;
  /** contentRoot-relative path with forward slashes (for blocklist checks and display). */
  relative(abs: string): string;
  isBlocked(relPath: string): boolean;
}

export function createGuard(contentRoot: string, blockedPaths: readonly string[]): PathGuard {
  const root = path.resolve(contentRoot);
  const rootKey = root.toLowerCase();
  const patterns = blockedPaths.map(globToRegExp);
  const relative = (abs: string) => path.relative(root, abs).replaceAll('\\', '/');
  // A file name matches "**/x" anywhere, including at the root ("**/" may match nothing).
  const isBlocked = (rel: string) => {
    const norm = rel.replaceAll('\\', '/').replace(/^\.\//, '');
    return patterns.some(re => re.test(norm) || re.test('/' + norm));
  };
  const resolve = (requested: string) => {
    if (typeof requested !== 'string' || !requested || requested.includes('\0')) throw new Forbidden('Bad path');
    let decoded = requested;
    try { decoded = decodeURIComponent(requested); } catch { throw new Forbidden('Bad path encoding'); }
    const abs = path.resolve(root, decoded);
    const key = abs.toLowerCase();
    if (key !== rootKey && !key.startsWith(rootKey + path.sep)) throw new Forbidden('Path is outside contentRoot');
    const rel = relative(abs);
    if (isBlocked(rel)) throw new Forbidden('Private path');
    return abs;
  };
  return { root, resolve, relative, isBlocked };
}
