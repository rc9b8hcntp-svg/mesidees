const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  restore: () => ipcRenderer.invoke('restore'),
  autosave: (data) => ipcRenderer.invoke('autosave', data),
  autosaveNow: (data) => ipcRenderer.sendSync('autosave-now', data),
  open: () => ipcRenderer.invoke('open'),
  save: (options) => ipcRenderer.invoke('save', options),
  exportFile: (options) => ipcRenderer.invoke('export', options)
});
