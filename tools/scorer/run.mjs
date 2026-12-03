#!/usr/bin/env node
// Node's built-in TypeScript transform keeps the bundle editable without npm dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { preflight, option } from './protection.mjs';

const [major, minor] = process.versions.node.split('.').map(Number);
if (!((major === 22 && minor >= 15) || major === 24)) throw new Error('Use Node 22.15+ in the Node 22 release line, or Node 24; newer lines removed the required TypeScript transform mode.');
const root = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2);
try {
  const policy = preflight(root, args);
  const cache = new Map();
  function resolveFile(specifier, parentURL) {
    if (!specifier.startsWith('.') && !specifier.startsWith('file:')) return null;
    let file = fileURLToPath(new URL(specifier, parentURL));
    if (!fs.existsSync(file) && fs.existsSync(file + '.ts')) file += '.ts';
    if (policy.candidateRoot && file === path.join(root, 'src/v2/universalCompiler.ts')) {
      file = path.join(policy.candidateRoot, 'src/v2/universalCompiler.ts');
    }
    return file;
  }
  function transform(file) {
    if (!cache.has(file)) cache.set(file, stripTypeScriptTypes(fs.readFileSync(file, 'utf8'), { mode: 'transform', sourceUrl: pathToFileURL(file).href }));
    return cache.get(file);
  }
  function runtimeExports(file) {
    const code = transform(file), names = new Set();
    for (const match of code.matchAll(/\bexport\s+(?:(?:async|default)\s+)?(?:const|let|var|function|class)\s+(\w+)/g)) names.add(match[1]);
    for (const match of code.matchAll(/\bexport\s*\{([^}]+)\}/g)) {
      for (const binding of match[1].split(',')) names.add(binding.trim().split(/\s+as\s+/).at(-1));
    }
    return names;
  }
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const file = context.parentURL && resolveFile(specifier, context.parentURL);
      return nextResolve(file ? pathToFileURL(file).href : specifier, context);
    },
    load(url, context, nextLoad) {
      if (!url.endsWith('.ts')) return nextLoad(url, context);
      const file = fileURLToPath(url);
      // The existing compiler uses pre-Node `import { Vec3 }` for erased interfaces.
      // Remove bindings whose target exports were erased, without changing compiler source.
      const source = transform(file).replace(/\bimport\s*\{([^}]+)\}\s*from\s*(['"])([^'"]+)\2\s*;?/g, (statement, bindings, quote, specifier) => {
        const target = resolveFile(specifier, url);
        if (!target?.endsWith('.ts')) return statement;
        const exported = runtimeExports(target);
        const kept = bindings.split(',').map(s => s.trim()).filter(s => s && exported.has(s.split(/\s+as\s+/)[0]));
        return kept.length ? `import { ${kept.join(', ')} } from ${quote}${specifier}${quote};` : '';
      });
      return { format: 'module', source, shortCircuit: true };
    },
  });
  process.chdir(root);
  const { main } = await import('./cli.ts');
  await main(args, policy);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
