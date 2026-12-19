const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),
  saveLocalFile: (data) => ipcRenderer.invoke('save-local-file', data),
  loadLocalFile: (data) => ipcRenderer.invoke('load-local-file', data),
  exportDialog: (options) => ipcRenderer.invoke('export-dialog', options),
  importDialog: (options) => ipcRenderer.invoke('import-dialog', options),
  openExternal: (url) => ipcRenderer.invoke('open-external-url', url),
  dian: {
    testConnection: (payload) => ipcRenderer.invoke('dian-test-connection', payload),
    signXml: (payload) => ipcRenderer.invoke('dian-sign-xml', payload),
    sendDocument: (payload) => ipcRenderer.invoke('dian-send-document', payload),
    getStatus: (payload) => ipcRenderer.invoke('dian-get-status', payload),
    getNumberingRange: (payload) => ipcRenderer.invoke('dian-get-numbering-range', payload),
    getXmlByKey: (payload) => ipcRenderer.invoke('dian-get-xml-by-key', payload),
  },
});
