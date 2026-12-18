// This demo runs with nodeIntegration: true and contextIsolation: false, so the
// preload exposes no bridge. Production apps should expose a minimal API through
// contextBridge here and disable renderer nodeIntegration.
window.addEventListener('DOMContentLoaded', () => {
  // Marks the shell as ready for diagnostics and keeps the preload chunk
  // non-empty (Vite warns about empty chunks).
  document.body?.setAttribute('data-roomkit-shell', 'ready');
});

export {};
