import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
  renderer: {
    plugins: [react()],
    resolve: {
      alias: {
        // A single React copy avoids "Invalid hook call" when the kit sources
        // and the demo resolve React from different node_modules trees.
        'react/jsx-runtime': resolve(__dirname, 'node_modules/react/jsx-runtime'),
        'react/jsx-dev-runtime': resolve(__dirname, 'node_modules/react/jsx-dev-runtime'),
        'react-dom': resolve(__dirname, 'node_modules/react-dom'),
        'react': resolve(__dirname, 'node_modules/react'),
        // Native .node addon: the shim is bundled into the renderer and loads
        // the addon through a runtime Node require. Never list this id in
        // rollupOptions.external -- an externalized bare specifier ends up as
        // `import ... from "trtc-electron-sdk"` in the packaged ESM bundle,
        // which file:// cannot resolve and leaves the app with a white screen.
        'trtc-electron-sdk': resolve(__dirname, 'src/renderer/src/shims/trtc-electron-sdk.ts'),
      },
      // The aliased kit sources must share the demo Engine store and view registry.
      dedupe: ['react', 'react-dom', 'tuikit-atomicx-react-electron'],
    },
    optimizeDeps: {
      exclude: ['trtc-electron-sdk'],
    },
  },
});
