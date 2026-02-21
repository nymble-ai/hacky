const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('glass', {
  captureScreen: () => ipcRenderer.invoke('capture-screen'),
  captureCleanScreen: () => ipcRenderer.invoke('capture-clean-screen'),
  getScreenSize: () => ipcRenderer.invoke('get-screen-size'),
  getApiKey: () => ipcRenderer.invoke('get-api-key'),
  setClickThrough: (passThrough) => ipcRenderer.invoke('set-click-through', passThrough),
  webSearch: (query) => ipcRenderer.invoke('web-search', query),
  openUrl: (url) => ipcRenderer.invoke('open-url', url),
  onGlassToggle: (callback) => {
    ipcRenderer.on('glass-toggle', (event, data) => callback(data));
  }
});
