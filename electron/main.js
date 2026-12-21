const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const dianClient = require('./dianClient');

const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 360,
    minHeight: 500,
    title: 'NeuroLabs ERP — Edición Ejecutiva v3.4.1 (Empresarial, DIAN & Sector Público)',
    backgroundColor: '#F3F6FA',
    ...(fs.existsSync(path.join(__dirname, '../build/icon.ico')) ? { icon: path.join(__dirname, '../build/icon.ico') } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
    autoHideMenuBar: true,
  });

  const logFile = path.join(app.getPath('userData'), 'main_debug.log');
  const log = (msg) => {
    try { fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`); } catch(e){}
  };
  log('createWindow called');

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    log(`did-fail-load: code=${errorCode}, desc=${errorDescription}, url=${validatedURL}`);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    log(`render-process-gone: ${JSON.stringify(details)}`);
  });

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    log(`renderer [${level}]: ${message} (${sourceId}:${line})`);
  });

  mainWindow.webContents.session.clearCache().catch(() => {});

  const distPath = path.join(__dirname, '../dist/index.html');
  log(`distPath is ${distPath}, exists: ${fs.existsSync(distPath)}, isPackaged: ${app.isPackaged}`);
  if (app.isPackaged || fs.existsSync(distPath)) {
    mainWindow.loadFile(distPath).catch(err => log(`loadFile error: ${err.message}`));
  } else {
    mainWindow.loadURL('http://localhost:5199').catch(err => log(`loadURL error: ${err.message}`));
  }

  mainWindow.on('closed', () => {
    log('mainWindow closed');
    mainWindow = null;
  });
}

process.on('uncaughtException', (err) => {
  try {
    const logFile = path.join(app.getPath('userData'), 'main_debug.log');
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] UNCAUGHT: ${err.stack || err}\n`);
  } catch(e){}
});

// Ensure AppData directory exists for persistent data
const getDataPath = () => {
  const dir = path.join(app.getPath('userData'), 'NeurolabsData');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};

// IPC Handlers
ipcMain.handle('get-app-info', () => {
  return {
    version: app.getVersion(),
    appName: 'Neurolabs ERP',
    dataPath: getDataPath(),
  };
});

ipcMain.handle('save-local-file', async (event, { filename, data }) => {
  try {
    const fullPath = path.join(getDataPath(), filename);
    fs.writeFileSync(fullPath, data, 'utf-8');
    return { success: true, path: fullPath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('load-local-file', async (event, { filename }) => {
  try {
    const fullPath = path.join(getDataPath(), filename);
    if (fs.existsSync(fullPath)) {
      const data = fs.readFileSync(fullPath, 'utf-8');
      return { success: true, data };
    }
    return { success: false, notFound: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('export-dialog', async (event, { defaultName, content, title, filters }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: title || 'Exportar Archivo',
    defaultPath: defaultName || 'backup-neurolabs.json',
    filters: filters || [{ name: 'Archivos JSON / SQL', extensions: ['json', 'sql', 'sqlite', 'pdf', 'xml'] }],
  });

  if (!result.canceled && result.filePath) {
    try {
      if (typeof content === 'string') {
        fs.writeFileSync(result.filePath, content, 'utf-8');
      } else {
        fs.writeFileSync(result.filePath, Buffer.from(content));
      }
      return { success: true, filePath: result.filePath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
  return { success: false, canceled: true };
});

ipcMain.handle('import-dialog', async (event, { title, filters }) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: title || 'Importar Archivo',
    properties: ['openFile'],
    filters: filters || [{ name: 'Respaldos y Documentos', extensions: ['json', 'p12', 'pfx', 'xml'] }],
  });

  if (!result.canceled && result.filePaths.length > 0) {
    try {
      const filePath = result.filePaths[0];
      const buffer = fs.readFileSync(filePath);
      return {
        success: true,
        filePath,
        fileName: path.basename(filePath),
        content: buffer.toString('utf-8'),
        base64: buffer.toString('base64'),
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
  return { success: false, canceled: true };
});

ipcMain.handle('open-external-url', async (event, url) => {
  await shell.openExternal(url);
  return true;
});

// DIAN Direct Integration IPC (XAdES-BES + PKZIP + WS-Security SOAP)
ipcMain.handle('dian-test-connection', async (event, payload) => {
  try {
    return await dianClient.testDianConnection(payload || {});
  } catch (err) {
    return { ok: false, networkError: err.message };
  }
});

ipcMain.handle('dian-sign-xml', async (event, payload) => {
  try {
    const res = dianClient.signXmlXadesBes(
      payload.xmlContent,
      payload.base64P12,
      payload.password || '',
      payload.docTagHint || 'doc'
    );
    return { exito: true, ...res };
  } catch (err) {
    return { exito: false, error: err.message, xmlFirmado: payload?.xmlContent || '' };
  }
});

ipcMain.handle('dian-send-document', async (event, payload) => {
  try {
    return await dianClient.sendDocumentToDian(payload || {});
  } catch (err) {
    return {
      esValido: false,
      codigo: 'NET_ERROR',
      descripcion: err.message || 'Error de comunicación con la DIAN',
      reglasValidacion: [err.message || 'Fallo de red o certificado'],
    };
  }
});

ipcMain.handle('dian-get-status', async (event, payload) => {
  try {
    return await dianClient.getDianStatus(payload || {});
  } catch (err) {
    return {
      esValido: false,
      codigo: 'NET_ERROR',
      descripcion: err.message || 'Error consultando TrackId en DIAN',
      reglasValidacion: [err.message || 'Fallo de red o certificado'],
    };
  }
});

ipcMain.handle('dian-get-numbering-range', async (event, payload) => {
  try {
    return await dianClient.getDianNumberingRange(payload || {});
  } catch (err) {
    return {
      ok: false,
      operationCode: 'NET_ERROR',
      operationDescription: err.message || 'Error sincronizando resoluciones desde DIAN',
      rangos: [],
    };
  }
});

ipcMain.handle('dian-get-xml-by-key', async (event, payload) => {
  try {
    return await dianClient.getDianXmlByDocumentKey(payload || {});
  } catch (err) {
    return { ok: false, code: 'NET_ERROR', message: err.message };
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
