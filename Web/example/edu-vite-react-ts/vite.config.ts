import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

const LARGE_PACKAGES = [
  '@tencentcloud/roomkit-web-react',
  '@tencentcloud/tuiroom-engine-js',
  '@tencentcloud/lite-chat',
  '@tencentcloud/uikit-base-component-react',
  'trtc-sdk-v5',
  'tuikit-atomicx-react',
  'tcplayer.js',
  // Loaded on demand only, so keep it out of the eager vendor chunk
  'vconsole',
];

// Workspace packages resolve to their real path, which has no node_modules segment
const packageRoots = LARGE_PACKAGES
  .map(name => path.resolve(__dirname, 'node_modules', name))
  .filter(fs.existsSync)
  .map(dir => [`${fs.realpathSync(dir)}/`, path.relative(path.resolve(__dirname, 'node_modules'), dir)]);

function getPackageName(id: string) {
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
      // Force all packages to use the same React instance to avoid
      // "Invalid hook call" caused by multiple React copies in monorepo
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
    },
    dedupe: ['react', 'react-dom'],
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
          if (packageName === '@tencentcloud/roomkit-web-react' && id.includes('/assets/')) {
            // Inlined images total ~2MB, split them in two by file name
            return /\/assets\/[a-l][^/]*$/.test(id) ? 'roomkit-assets-1' : 'roomkit-assets-2';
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
  plugins: [react()],
});
