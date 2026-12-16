const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mdbBridge', {
  selectFile: () => ipcRenderer.invoke('mdb:select-file'),
  getTables: (filePath) => ipcRenderer.invoke('mdb:get-tables', filePath),
  readTable: (filePath, tableName) =>
    ipcRenderer.invoke('mdb:read-table', filePath, tableName),
});