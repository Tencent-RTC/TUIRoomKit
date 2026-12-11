import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const fs = require('fs');
const path = require('path');

const LARGE_PACKAGES = [
  '@tencentcloud/roomkit-web-vue3',
  '@tencentcloud/tuiroom-engine-js',
  '@tencentcloud/lite-chat',
  '@tencentcloud/uikit-base-component-vue3',
  'trtc-sdk-v5',
  'tuikit-atomicx-vue3',
  'tcplayer.js',
  // Loaded on demand only, so keep it out of the eager vendor chunk
  'vconsole',
];

// Workspace packages resolve to their real path, which has no node_modules segment
const packageRoots = LARGE_PACKAGES
  .map(name => path.resolve(__dirname, 'node_modules', name))
  .filter(fs.existsSync)
  .map(dir => [`${fs.realpathSync(dir)}/`, path.relative(path.resolve(__dirname, 'node_modules'), dir)]);

function getPackageName(id) {
  if (id.includes('/node_modules/')) {
    return id.match(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1];
  }
  return packageRoots.find(([root]) => id.startsWith(root))?.[1];
}

// https://vitejs.dev/config/
export default defineConfig({
  // Static Resource Base Path base: './' || '',
  base: process.env.NODE_ENV === 'production' ? './' : '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        // The CDN only gzips files under a size limit, so keep every chunk small
        manualChunks(id) {
          // Shared by every chunk with a dynamic import; left unassigned it can land in one of them and create a cycle
          if (id.includes('vite/preload-helper')) {
            return 'vendor';
          }
          const packageName = getPackageName(id);
          if (!packageName) {
            return;
          }
          if (packageName === 'trtc-sdk-v5' && id.includes('/plugins/')) {
            return 'trtc-sdk-plugins';
          }
          if (LARGE_PACKAGES.includes(packageName)) {
            return packageName.replace(/^@tencentcloud\//, '');
          }
          return 'vendor';
        },
      },
    },
  },
  plugins: [vue()],
});
