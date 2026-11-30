import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
  renderer: {
    plugins: [vue()],
    resolve: {
      alias: {
        // Share the demo Vue copy with kit sources to avoid dual instances.
        vue: resolve(__dirname, 'node_modules/vue'),
        // trtc-electron-sdk 是原生 .node 模块，不进 bundle：
        // 渲染进程开启 nodeIntegration 后，经垫片在运行时 Node require 加载。
        'trtc-electron-sdk': resolve(__dirname, 'src/renderer/src/shims/trtc-electron-sdk.ts'),
      },
      // The aliased kit sources must share the demo Engine store and view registry.
      dedupe: ['tuikit-atomicx-vue3-electron'],
    },
    optimizeDeps: {
      exclude: ['trtc-electron-sdk'],
    },
  },
});
