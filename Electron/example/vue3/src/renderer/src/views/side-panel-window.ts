const VISIBILITY_EVENT = 'roomkit:side-panel-visibility';
const VISIBILITY_CHANNEL = 'roomkit:side-panel-visibility';

interface SidePanelIpcRenderer {
  send(channel: string, isOpen: boolean): void;
}

function getIpcRenderer(): SidePanelIpcRenderer {
  // Keep Electron's main-process npm entry out of Vite's browser bundle.
  const runtimeRequire = (globalThis as unknown as {
    require(id: 'electron'): { ipcRenderer: SidePanelIpcRenderer };
  }).require;
  return runtimeRequire('electron').ipcRenderer;
}

export function listenForSidePanelVisibility(): () => void {
  const ipcRenderer = getIpcRenderer();
  const handleVisibility = (event: Event) => {
    const isOpen = (event as CustomEvent<{ isOpen?: unknown }>).detail?.isOpen;
    if (typeof isOpen === 'boolean') {
      ipcRenderer.send(VISIBILITY_CHANNEL, isOpen);
    }
  };
  window.addEventListener(VISIBILITY_EVENT, handleVisibility);
  return () => {
    window.removeEventListener(VISIBILITY_EVENT, handleVisibility);
    ipcRenderer.send(VISIBILITY_CHANNEL, false);
  };
}
