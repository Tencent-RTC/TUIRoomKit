const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__roomkitElectron__', {
  platform: process.platform,
  getSources: () => ipcRenderer.invoke('rk-electron:get-sources'),
  selectSource: id => ipcRenderer.invoke('rk-electron:select-source', id),
  getPermissionStatus: () => ipcRenderer.invoke('rk-electron:get-permission-status'),
  openPermissionSettings: () => ipcRenderer.invoke('rk-electron:open-permission-settings'),
});
