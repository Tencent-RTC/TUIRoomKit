// Clears Vite optimizeDeps caches before the dev server starts.
//
// The engine package is a local `file:` dependency whose dist is refreshed in
// place. Vite's browserHash is derived from the lockfile, the Vite config and the
// resolved dependency paths, NOT from the engine dist contents. A stale
// .vite/deps can therefore keep serving an outdated prebundle (for example one
// missing a newly added named export) through Chromium's immutable ?v= cache.
// Removing the cache makes Vite re-optimize from scratch with a fresh session
// hash, so `npm run dev` is safe even without run.bat / run.sh.
//
// Keep the directory list in sync with .ci/scripts/clean.sh and
// zack-doc/run-and-build/build-roomkit.{bat,sh}.
import { lstatSync, rmSync, rmdirSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const demoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const roomRoot = resolve(demoRoot, '..');
const workspace = resolve(demoRoot, '../../../..');
const engineRoot = process.env.ENGINE_ROOT || resolve(workspace, 'atomic_engine');

const projects = [
  resolve(roomRoot, 'tui-room-kit-vue3-access'),
  resolve(roomRoot, 'tui-room-kit-react-access'),
  resolve(roomRoot, 'tui-room-kit-vue3'),
  resolve(roomRoot, 'tui-room-kit-react'),
  resolve(engineRoot, 'src/atomic/web/vue3-electron'),
  resolve(engineRoot, 'src/atomic/web/react-electron'),
];

let removed = 0;
for (const project of projects) {
  for (const name of ['.vite', '.vite-temp']) {
    const cache = resolve(project, 'node_modules', name);
    let stat;
    try {
      stat = lstatSync(cache);
    } catch {
      continue;
    }
    try {
      if (stat.isSymbolicLink()) {
        // Remove the link itself; never traverse into a junction target.
        if (process.platform === 'win32') rmdirSync(cache);
        else unlinkSync(cache);
      } else {
        rmSync(cache, { recursive: true, force: true });
      }
      console.log(`[vite-cache] cleared ${cache}`);
      removed += 1;
    } catch (error) {
      console.error(`[vite-cache][ERROR] cannot remove ${cache}: ${error.message}`);
      process.exit(1);
    }
  }
}
console.log(`[vite-cache] done, removed ${removed} cache dir(s).`);
