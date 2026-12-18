import { join } from 'node:path';
import { BrowserWindow, app, ipcMain, screen, shell } from 'electron';
import { ensureMediaAccess } from './media-access';
import { classifyExternalUrl, computeAppOrigin } from './external-links';
import { DrawerWindowController } from './drawer-window';

const drawerControllers = new WeakMap<BrowserWindow, DrawerWindowController>();

ipcMain.on('roomkit:side-panel-visibility', (event, isOpen: unknown) => {
  if (typeof isOpen !== 'boolean') {
    return;
  }
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) {
    return;
  }
  let controller = drawerControllers.get(win);
  if (!controller) {
    controller = new DrawerWindowController(win, bounds => screen.getDisplayMatching(bounds).workArea);
    drawerControllers.set(win, controller);
  }
  controller.setOpen(isOpen);
});

/** Never let a renderer link create another Electron window or navigate the app
 *  window away from its own document. Only allowlisted URLs reach the system
 *  browser; everything else is denied without a side effect. */
function registerExternalLinkGuard(win: BrowserWindow, appOrigin: string): void {
  const openExternally = (url: string): void => {
    void shell.openExternal(url).catch(error => {
      console.error('[external-links] failed to open url:', error);
    });
  };

  win.webContents.setWindowOpenHandler(({ url }) => {
    const verdict = classifyExternalUrl(url, { appOrigin, platform: process.platform });
    if (verdict.kind === 'external') {
      openExternally(verdict.url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    const verdict = classifyExternalUrl(url, { appOrigin, platform: process.platform });
    if (verdict.kind === 'internal') {
      return;
    }
    event.preventDefault();
    if (verdict.kind === 'external') {
      openExternally(verdict.url);
    }
  });
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    autoHideMenuBar: true,
    webPreferences: {
      // Demo simplification: the TRTC native addon can only be loaded through
      // the renderer's Node require, and its video views draw into renderer DOM.
      // Production apps should use a preload + contextBridge bridge instead;
      // see the security notes in README.md.
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  registerExternalLinkGuard(win, computeAppOrigin(process.env.ELECTRON_RENDERER_URL));

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(async () => {
  createWindow();
  // macOS: prompt for microphone / camera access right after the window is up,
  // so the permissions are settled before the user joins a room.
  try {
    await ensureMediaAccess();
  } catch (error) {
    console.error('[media-access] failed:', error);
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
