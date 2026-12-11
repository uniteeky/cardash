'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const on = ch => cb => { const f = (_e, d) => cb(d); ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };
contextBridge.exposeInMainWorld('cardash', {
  ports: () => ipcRenderer.invoke('ports'),
  connect: opts => ipcRenderer.invoke('connect', opts),
  disconnect: () => ipcRenderer.invoke('disconnect'),
  setLive: list => ipcRenderer.invoke('setLive', list),
  pids: () => ipcRenderer.invoke('pids'),
  diagnose: () => ipcRenderer.invoke('diagnose'),
  clearDtcs: () => ipcRenderer.invoke('clearDtcs'),
  describe: (code, lang) => ipcRenderer.invoke('describe', code, lang),
  saveReport: text => ipcRenderer.invoke('saveReport', text),
  scanModules: () => ipcRenderer.invoke('scanModules'),
  misfire: () => ipcRenderer.invoke('misfire'),
  onModProgress: on('modprogress'),
  scanAll: () => ipcRenderer.invoke('scanAll'),
  recStart: gb => ipcRenderer.invoke('recStart', gb), recChunk: b => ipcRenderer.invoke('recChunk', b), recEnd: gb => ipcRenderer.invoke('recEnd', gb), recFolder: () => ipcRenderer.invoke('recFolder'),
  themeList: () => ipcRenderer.invoke('themeList'), themeGet: id => ipcRenderer.invoke('themeGet', id), themeRemove: id => ipcRenderer.invoke('themeRemove', id), themeImport: () => ipcRenderer.invoke('themeImport'),
  fullscreen: on_ => ipcRenderer.invoke('fullscreen', on_),
  onLive: on('live'), onStatus: on('status'), onLog: on('log'),
});
