import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

/**
 * Fills in the list of built files in dist/sw.js after each build, so the
 * service worker can cache the whole app for offline use. The cache name is a
 * hash of the file list, so a new build replaces the old cache.
 */
function offlineCache(): Plugin {
  let outDir = 'dist';
  return {
    name: 'offline-cache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      const files = listFiles(outDir)
        .map((path) => relative(outDir, path).split('\\').join('/'))
        .filter((path) => path !== 'sw.js' && !path.endsWith('.map'))
        .sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));
      const source = readFileSync(swPath, 'utf8')
        .replace('"__FILES__"', JSON.stringify(['./', ...files.map((f) => `./${f}`)]))
        .replace('__BUILD__', hash.digest('hex').slice(0, 12));
      writeFileSync(swPath, source);
    },
  };
}

export default defineConfig({
  // Relative paths let the same build run from any folder and inside the Android app.
  base: './',
  plugins: [react(), offlineCache()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
