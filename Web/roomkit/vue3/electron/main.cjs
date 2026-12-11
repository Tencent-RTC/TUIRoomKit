const {
  app,
  BrowserWindow,
  desktopCapturer,
  ipcMain,
  session,
  shell,
  systemPreferences,
} = require('electron');

const THUMBNAIL_SIZE = { width: 320, height: 180 };
const MAC_SCREEN_PERMISSION_URL = 'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture';
/** One choice per getDisplayMedia; a stale choice must never be replayed. */
let pendingSourceId = null;
let installed = false;

function toDataURL(image) {
  return image && !image.isEmpty() ? image.toDataURL() : '';
}

function serializeSources(sources) {
  return sources.map(source => ({
    id: source.id,
    kind: source.id.startsWith('screen:') ? 'screen' : 'window',
    name: source.name,
    thumbnail: toDataURL(source.thumbnail),
    appIcon: toDataURL(source.appIcon),
  }));
}

function installIpcHandlers() {
  ipcMain.handle('rk-electron:get-sources', async () => {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: THUMBNAIL_SIZE,
      fetchWindowIcons: true,
    });
    return serializeSources(sources);
  });

  ipcMain.handle('rk-electron:select-source', (_event, sourceId) => {
    pendingSourceId = typeof sourceId === 'string' ? sourceId : null;
  });

  ipcMain.handle('rk-electron:get-permission-status', () => {
    if (process.platform !== 'darwin') {
      return 'granted';
    }
    return systemPreferences.getMediaAccessStatus('screen') === 'granted' ? 'granted' : 'denied';
  });

  ipcMain.handle('rk-electron:open-permission-settings', () => {
    if (process.platform === 'darwin') {
      shell.openExternal(MAC_SCREEN_PERMISSION_URL);
    }
  });
}

/**
 * The display media handler: re-enumerate sources live and answer with the recorded
 * choice. Holding a DesktopCapturerSource object from an earlier call risks a stale
 * source (the window may have closed), so only the id is kept and the lookup is fresh.
 * Deny with callback(null): callback({}) throws "no video stream was provided".
 */
function installDisplayMediaHandler(targetSession) {
  targetSession.setDisplayMediaRequestHandler(async (request, callback) => {
    let source = null;
    if (pendingSourceId) {
      try {
        const sources = await desktopCapturer.getSources({
          types: ['screen', 'window'],
          thumbnailSize: THUMBNAIL_SIZE,
        });
        source = sources.find(item => item.id === pendingSourceId) || null;
      } catch (error) {
        console.error('[RoomKit.electron] Failed to enumerate share sources:', error);
      }
    }
    pendingSourceId = null;
    if (!source) {
      // Reaches the renderer as NotAllowedError, which the RoomKit flow treats as a silent cancel.
      callback(null);
      return;
    }
    // The audio request mirrors the RoomKit "share system audio" setting on every
    // platform; Electron's loopback is documented Windows-only, so what lands in
    // the stream on macOS is Electron's call.
    if (request.audioRequested) {
      callback({ video: source, audio: 'loopback' });
      return;
    }
    callback({ video: source });
  });
}

function installPermissionHandler(targetSession, onPermissionRequest) {
  if (typeof onPermissionRequest === 'function') {
    // Delegate mode: media permissions are ours, everything else goes to the host.
    // Only the request handler is wrapped; a host's own check handler stays untouched.
    targetSession.setPermissionRequestHandler((_webContents, permission, callback) => {
      if (permission === 'media' || permission === 'display-capture') {
        callback(true);
        return;
      }
      onPermissionRequest(permission, callback);
    });
    return;
  }
  // Allow-all mode mirrors Electron's default (approve permission requests) so the
  // helper never narrows a host that did not opt into delegation.
  targetSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(true));
  targetSession.setPermissionCheckHandler((_webContents, _permission) => true);
}

function setupRoomKitScreenShare(options = {}) {
  if (installed) {
    return;
  }
  installed = true;
  if (BrowserWindow.getAllWindows().length > 0) {
    console.warn('[RoomKit.electron] Call setupRoomKitScreenShare() before creating windows.');
  }
  const targetSession = options.session || session.defaultSession;
  installIpcHandlers();
  installDisplayMediaHandler(targetSession);
  installPermissionHandler(targetSession, options.onPermissionRequest);
}

module.exports = { setupRoomKitScreenShare };
