'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__electronAPI', {
  // Window controls
  minimize:      ()           => ipcRenderer.invoke('window:minimize'),
  maximize:      ()           => ipcRenderer.invoke('window:maximize'),
  close:         ()           => ipcRenderer.invoke('window:close'),
  windowControl: (action)     => ipcRenderer.invoke('window:control', action),

  // Persistent key-value store
  storeGet:      (key, def)   => ipcRenderer.invoke('store:get', key, def),
  storeSet:      (key, val)   => ipcRenderer.invoke('store:set', key, val),
  storeDelete:   (key)        => ipcRenderer.invoke('store:delete', key),

  // System
  openExternal:  (url)        => ipcRenderer.invoke('shell:openExternal', url),
  notify:        (title,body) => ipcRenderer.invoke('notification:send', {title,body}),

  // Environment
  isDev: process.env.NODE_ENV === 'development',
  platform: process.platform,
});
