const { app, BrowserWindow, Menu, dialog, ipcMain, shell, net } = require('electron');
const fs = require('fs');
const path = require('path');
const { checkForUpdate, listReleases } = require('./updater');
const { downloadFile } = require('./downloader');

const UPDATE_REPO = 'rc9b8hcntp-svg/mesidees';
// Seuls les installeurs publiés dans ce dépôt peuvent être téléchargés.
const ASSET_URL = new RegExp(`^https://github\\.com/${UPDATE_REPO}/releases/download/[^/\\s]+/[\\w.+-]+\\.(msi|dmg)$`, 'i');
let lastAsset = null;
let downloading = false;

let win = null;
const autosaveFile = () => path.join(app.getPath('userData'), 'autosave.json');
// Seuls les fichiers choisis par l'utilisateur dans une boîte de dialogue peuvent être lus ou réécrits.
// La liste est gardée par le processus principal pour que les cartes récentes restent accessibles.
const allowed = new Set();
const allowedFile = () => path.join(app.getPath('userData'), 'fichiers.json');

// Écriture en deux temps : un arrêt brutal ne laisse jamais un fichier à moitié écrit.
function writeSafe(file, data) {
  const tmp = `${file}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

function allow(file) {
  allowed.add(file);
  try {
    writeSafe(allowedFile(), JSON.stringify([...allowed].slice(-200)));
  } catch (err) {
    console.error(err);
  }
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

// Fichiers .idees demandés par le système (double-clic, « Ouvrir avec »), en attente d'être lus par la page.
const pending = [];
const isMapFile = (file) => {
  try {
    return /\.idees$/i.test(file) && fs.statSync(file).isFile();
  } catch {
    return false;
  }
};
const filesFromArgs = (argv, cwd) => argv.slice(1)
  .filter((a) => !a.startsWith('-'))
  .map((a) => path.resolve(cwd, a))
  .filter(isMapFile);

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
}

function requestOpen(files) {
  if (!files.length) return;
  pending.push(...files);
  if (win) win.webContents.send('files-pending');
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
    return fs.readFileSync(autosaveFile(), 'utf8');
  } catch {
    return null;
  }
});
ipcMain.handle('keep-backup', () => {
  try {
    fs.copyFileSync(autosaveFile(), path.join(app.getPath('userData'), 'secours.json'));
    return true;
  } catch {
    return false;
  }
});
ipcMain.handle('autosave', (_e, data) => autosave(data));
ipcMain.on('autosave-now', (e, data) => { e.returnValue = autosave(data); });

const MAX_SIZE = 20 * 1024 * 1024;
const readMap = (file, encoding = 'utf8', max = MAX_SIZE) => {
  if (fs.statSync(file).size > max) throw new Error('fichier trop gros');
  return fs.readFileSync(file, encoding);
};

ipcMain.handle('read', (_e, file) => (allowed.has(file) ? readMap(file) : null));

const openFile = (file) => {
  try {
    // Les .xmind sont seulement importés (lus en octets), jamais ajoutés aux fichiers réinscriptibles.
    if (/\.xmind$/i.test(file)) return { path: file, data: readMap(file, null, 100 * 1024 * 1024) };
    const content = readMap(file);
    allow(file);
    return { path: file, content };
  } catch (err) {
    return { path: file, error: err.message };
  }
};

ipcMain.handle('take-pending', () => pending.splice(0).map(openFile));

ipcMain.handle('open', async () => {
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Carte Mes Idées', extensions: ['idees', 'json', 'xmind'] }]
  });
  return r.canceled ? [] : r.filePaths.map(openFile);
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
  }
  writeSafe(file, String(content));
  allow(file);
  return file;
});

ipcMain.handle('export', async (_e, { name, ext, data }) => {
  if (!['png', 'svg', 'pdf', 'md', 'json'].includes(ext)) return false;
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), path.basename(name)),
    filters: [{ name: ext.toUpperCase(), extensions: [ext] }]
  });
  if (r.canceled || !r.filePath) return false;
  writeSafe(r.filePath, Buffer.from(data));
  return true;
});

ipcMain.handle('app-version', () => app.getVersion());
ipcMain.handle('update-list', () => listReleases(UPDATE_REPO));
ipcMain.handle('update-check', async (_e, tag) => {
  const r = await checkForUpdate(UPDATE_REPO, app.getVersion(), tag);
  // L'adresse du fichier reste ici : la page ne peut pas choisir quoi télécharger.
  lastAsset = r.asset || null;
  if (r.asset) r.asset = { name: r.asset.name, size: r.asset.size };
  return r;
});
// Télécharge l'installeur adapté à cet ordinateur, l'ouvre, puis ferme l'application.
ipcMain.handle('update-download', async (e) => {
  if (!lastAsset || !ASSET_URL.test(lastAsset.url)) return { ok: false, reason: 'no-asset' };
  if (downloading) return { ok: false, reason: 'busy' };
  downloading = true;
  try {
    const dir = path.join(app.getPath('temp'), 'MesIdees-update');
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Un ancien téléchargement encore ouvert ne gêne pas.
    }
    const dest = path.join(dir, path.basename(lastAsset.name));
    let lastSent = 0;
    const r = await downloadFile({
      url: lastAsset.url,
      dest,
      expectedSize: lastAsset.size,
      sha256: lastAsset.sha256,
      // Le réseau de Chromium suit les réglages de connexion de l'ordinateur et supporte les gros fichiers.
      fetchFn: (url, options) => net.fetch(url, options),
      onProgress: (p) => {
        const now = Date.now();
        if (now - lastSent < 100 && p.received !== p.total) return;
        lastSent = now;
        if (!e.sender.isDestroyed()) e.sender.send('update-progress', p);
      }
    });
    if (!r.ok) return r;
    if (await shell.openPath(dest)) return { ok: false, reason: 'launch' };
    // L'installeur doit pouvoir remplacer les fichiers de l'application.
    setTimeout(() => app.quit(), 2000);
    return { ok: true };
  } finally {
    downloading = false;
  }
});
ipcMain.handle('update-page', (_e, url) => {
  if (typeof url !== 'string' || !url.startsWith(`https://github.com/${UPDATE_REPO}/`)) return false;
  shell.openExternal(url);
  return true;
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv, cwd) => {
    showWindow();
    requestOpen(filesFromArgs(argv, cwd));
  });
  // macOS passe par cet événement, parfois avant que l'application soit prête.
  app.on('open-file', (e, file) => {
    e.preventDefault();
    if (!isMapFile(file)) return;
    requestOpen([file]);
    if (win) showWindow();
    else if (app.isReady()) createWindow();
  });
  app.whenReady().then(() => {
    try {
      JSON.parse(fs.readFileSync(allowedFile(), 'utf8')).forEach((f) => allowed.add(f));
    } catch {
      // Premier lancement : aucun fichier connu.
    }
    Menu.setApplicationMenu(process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
      : null);
    pending.push(...filesFromArgs(process.argv, process.cwd()));
    createWindow();
    app.on('activate', () => { if (!win) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
