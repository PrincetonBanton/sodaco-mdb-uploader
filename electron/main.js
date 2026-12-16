import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MDBReader from 'mdb-reader';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173');
}

ipcMain.handle('mdb:select-file', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Select Production MDB File',
    filters: [{ name: 'Microsoft Access Database', extensions: ['mdb'] }],
    properties: ['openFile'],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('mdb:get-tables', async (_event, filePath) => {
  const buffer = await fs.readFile(filePath);
  const reader = new MDBReader(buffer);
  return reader.getTableNames();
});

ipcMain.handle('mdb:read-table', async (_event, filePath, tableName) => {
  const buffer = await fs.readFile(filePath);
  const reader = new MDBReader(buffer);
  const table = reader.getTable(tableName);
  return table.getData();
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});