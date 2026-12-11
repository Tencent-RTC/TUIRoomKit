const { contextBridge, ipcRenderer } = require('electron');

/**
 * Package-private bridge; the renderer's RoomKit auto-registers its screen-source
 * provider when it finds this object. IPC channels (`rk-electron:*`) are private
 * to the package and not a stable surface.
 */
contextBridge.exposeInMainWorld('__roomkitElectron__', {
  platform: process.platform,
  getSources: () => ipcRenderer.invoke('rk-electron:get-sources'),
  selectSource: id => ipcRenderer.invoke('rk-electron:select-source', id),
  getPermissionStatus: () => ipcRenderer.invoke('rk-electron:get-permission-status'),
  openPermissionSettings: () => ipcRenderer.invoke('rk-electron:open-permission-settings'),
});
