const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  restore: () => ipcRenderer.invoke('restore'),
  autosave: (data) => ipcRenderer.invoke('autosave', data),
  autosaveNow: (data) => ipcRenderer.sendSync('autosave-now', data),
  keepBackup: () => ipcRenderer.invoke('keep-backup'),
  read: (file) => ipcRenderer.invoke('read', file),
  open: () => ipcRenderer.invoke('open'),
  save: (options) => ipcRenderer.invoke('save', options),
  exportFile: (options) => ipcRenderer.invoke('export', options)
});
