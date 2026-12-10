// Live hair viewer: `npm run viewer` serves web/ on 127.0.0.1 (5180, or the next free port) with the /api routes.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viewerApi } from './server/plugin';
import { loadConfig } from './server/config';

const here = path.dirname(fileURLToPath(import.meta.url));
const config = loadConfig(here);

export default defineConfig({
  root: path.join(here, 'web'),
  // The web client imports the shared codec and palette from server/; nothing else outside web/ is served.
  server: { host: '127.0.0.1', port: config.port, strictPort: false, fs: { strict: true, allow: [here] } },
  preview: { host: '127.0.0.1' },
  clearScreen: false,
  plugins: [viewerApi(config)],
});
