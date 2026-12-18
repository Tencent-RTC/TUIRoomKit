import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

const root = process.cwd();
const kitRoot = resolve(root, '../../roomkit/vue3/roomkit');

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@tencentcloud/roomkit-electron-vue3': resolve(kitRoot, 'index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    passWithNoTests: true,
  },
});
