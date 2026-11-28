const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

let win = null;
const autosaveFile = () => path.join(app.getPath('userData'), 'autosave.json');
// Seuls les fichiers choisis par l'utilisateur dans une boîte de dialogue peuvent être réécrits.
const allowed = new Set();

// Écriture en deux temps : un arrêt brutal ne laisse jamais un fichier à moitié écrit.
function writeSafe(file, data) {
  const tmp = `${file}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

function autosave(data) {
  try {
    writeSafe(autosaveFile(), String(data));
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 420,
    minHeight: 420,
    title: 'Mes Idées',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.on('closed', () => { win = null; });
}

ipcMain.handle('restore', () => {
  try {
    const data = fs.readFileSync(autosaveFile(), 'utf8');
    const saved = JSON.parse(data);
    if (saved.filePath) allowed.add(saved.filePath);
    return data;
  } catch {
    return null;
  }
});
ipcMain.handle('autosave', (_e, data) => autosave(data));
ipcMain.on('autosave-now', (e, data) => { e.returnValue = autosave(data); });

ipcMain.handle('open', async () => {
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Carte Mes Idées', extensions: ['idees', 'json'] }]
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  if (fs.statSync(file).size > 20 * 1024 * 1024) throw new Error('fichier trop gros');
  allowed.add(file);
  return { path: file, content: fs.readFileSync(file, 'utf8') };
});

ipcMain.handle('save', async (_e, { content, path: current, name }) => {
  let file = current && allowed.has(current) ? current : null;
  if (!file) {
    const r = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath('documents'), path.basename(name)),
      filters: [{ name: 'Carte Mes Idées', extensions: ['idees'] }]
    });
    if (r.canceled || !r.filePath) return null;
    file = r.filePath;
    allowed.add(file);
  }
  writeSafe(file, String(content));
  return file;
});

ipcMain.handle('export', async (_e, { name, ext, data }) => {
  if (!['png', 'svg', 'md'].includes(ext)) return false;
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), path.basename(name)),
    filters: [{ name: ext.toUpperCase(), extensions: [ext] }]
  });
  if (r.canceled || !r.filePath) return false;
  writeSafe(r.filePath, Buffer.from(data));
  return true;
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
      : null);
    createWindow();
    app.on('activate', () => { if (!win) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
