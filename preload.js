const { contextBridge, ipcRenderer, webFrame } = require('electron');

// Ce nom ne doit exister nulle part ailleurs dans la page : Electron crée une propriété protégée,
// et une variable « const » du même nom empêcherait tout le script de la page de démarrer.
contextBridge.exposeInMainWorld('mesIdees', {
  restore: () => ipcRenderer.invoke('restore'),
  autosave: (data) => ipcRenderer.invoke('autosave', data),
  autosaveNow: (data) => ipcRenderer.sendSync('autosave-now', data),
  setScale: (factor) => webFrame.setZoomFactor(factor),
  version: () => ipcRenderer.invoke('app-version'),
  listReleases: () => ipcRenderer.invoke('update-list'),
  checkUpdate: (tag) => ipcRenderer.invoke('update-check', tag),
  downloadUpdate: () => ipcRenderer.invoke('update-download'),
  onUpdateProgress: (callback) => ipcRenderer.on('update-progress', (_e, p) => callback(p)),
  openUpdatePage: (url) => ipcRenderer.invoke('update-page', url),
  keepBackup: () => ipcRenderer.invoke('keep-backup'),
  takePending: () => ipcRenderer.invoke('take-pending'),
  onPending: (callback) => ipcRenderer.on('files-pending', () => callback()),
  read: (file) => ipcRenderer.invoke('read', file),
  open: () => ipcRenderer.invoke('open'),
  save: (options) => ipcRenderer.invoke('save', options),
  exportFile: (options) => ipcRenderer.invoke('export', options)
});
