const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('glass', {
  captureCleanScreen: () => ipcRenderer.invoke('capture-clean-screen'),
  getScreenSize: () => ipcRenderer.invoke('get-screen-size'),
  getApiKey: () => ipcRenderer.invoke('get-api-key'),
  onGlassActivate: (callback) => {
    ipcRenderer.on('glass-activate', (event, data) => callback(data));
  },
  onGlassDeactivate: (callback) => {
    ipcRenderer.on('glass-deactivate', () => callback());
  }
});
