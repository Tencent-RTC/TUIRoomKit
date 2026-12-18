import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const root = process.cwd();
const kitRoot = resolve(root, '../../roomkit/react/roomkit');

export default defineConfig({
  resolve: {
    alias: {
      // Tests resolve the kit sources (not the file: tarball) so a single
      // React copy is shared and mocks can replace the whole module.
      '@tencentcloud/roomkit-electron-react': resolve(kitRoot, 'index.ts'),
      'react/jsx-runtime': resolve(root, 'node_modules/react/jsx-runtime'),
      'react/jsx-dev-runtime': resolve(root, 'node_modules/react/jsx-dev-runtime'),
      'react-dom': resolve(root, 'node_modules/react-dom'),
      'react': resolve(root, 'node_modules/react'),
    },
    dedupe: ['react', 'react-dom'],
  },
  test: {
    // Static contract tests run in node; DOM suites opt in per file with
    // `// @vitest-environment jsdom`.
    environment: 'node',
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    // The shell phase had no demo-side suites; RK-T9 adds them, but keeping
    // this flag avoids a hard failure when a suite is temporarily moved.
    passWithNoTests: true,
    setupFiles: ['./test/setup.ts'],
  },
});
