'use strict';

const { app, BrowserWindow, ipcMain, Notification, shell } = require('electron');
const path   = require('path');
const { spawn } = require('child_process');

// Safe electron-store loading
let store;
try {
  const Store = require('electron-store');
  store = new Store();
} catch {
  const data = {};
  store = { get:(k,d)=>data[k]??d, set:(k,v)=>{data[k]=v;}, delete:(k)=>delete data[k] };
}

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
let mainWindow   = null;
let backendProc  = null;

/* ── Prevent any background throttling ─────────────────────────── */
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

/* ── Create browser window ──────────────────────────────────────── */
function createWindow() {
  mainWindow = new BrowserWindow({
    width:  1440,
    height: 900,
    minWidth:  1100,
    minHeight: 700,
    show: false,                     // Show ONLY after ready-to-show
    backgroundColor: '#f8fafc',
    webPreferences: {
      preload:          path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration:  false,
      webSecurity:      false,       // ← Allows cross-origin fetches (Claude proxy)
      backgroundThrottling: false,   // ← Keeps app alive when minimised
    },
  });

  /* Show window once DOM is ready — prevents white flash and premature close */
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
    if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
  });

  /* Auto-retry if dev server not ready yet */
  const DEV_URL  = 'http://localhost:5173';
  const PROD_URL = `file://${path.join(__dirname, '../frontend/dist/index.html')}`;

  const load = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(isDev ? DEV_URL : PROD_URL).catch(() => {});
    }
  };

  mainWindow.webContents.on('did-fail-load', (_e, code) => {
    if (isDev && code === -102) {   // -102 = connection refused (server not ready)
      console.log('[Electron] Dev server not ready, retrying in 1.5s…');
      setTimeout(load, 1500);
    }
  });

  load();

  mainWindow.on('closed', () => { mainWindow = null; });

  /* Intercept external links */
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  console.log('[Electron] Window created', isDev ? '(DEV)' : '(PROD)');
}

/* ── Start Node.js backend ──────────────────────────────────────── */
function startBackend() {
  const cwd = path.join(__dirname, '../backend');
  backendProc = spawn('node', ['server.js'], {
    cwd,
    env:   { ...process.env, NODE_ENV: isDev ? 'development' : 'production', PORT: '5000' },
    stdio: 'pipe',
  });

  backendProc.stdout.on('data', d => console.log('[Backend]', d.toString().trim()));
  backendProc.stderr.on('data', d => console.error('[Backend ERR]', d.toString().trim()));

  backendProc.on('exit', code => {
    console.log('[Backend] exited', code);
    backendProc = null;
    /* Auto-restart on crash (not intentional quit) */
    if (code !== 0 && code !== null && !app.isQuitting) {
      console.log('[Backend] restarting in 3s…');
      setTimeout(startBackend, 3000);
    }
  });
}

/* ── IPC handlers ───────────────────────────────────────────────── */
ipcMain.handle('window:minimize',    ()  => mainWindow?.minimize());
ipcMain.handle('window:maximize',    ()  => mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow?.maximize());
ipcMain.handle('window:close',       ()  => mainWindow?.close());
ipcMain.handle('window:control',     (_, action) => {
  if (action === 'minimize') mainWindow?.minimize();
  if (action === 'maximize') mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow?.maximize();
  if (action === 'close')    mainWindow?.close();
});
ipcMain.handle('store:get',          (_, key, def) => store.get(key, def));
ipcMain.handle('store:set',          (_, key, val) => store.set(key, val));
ipcMain.handle('store:delete',       (_, key)      => store.delete(key));
ipcMain.handle('shell:openExternal', (_, url)      => shell.openExternal(url));
ipcMain.handle('notification:send',  (_, {title,body}) => {
  if (Notification.isSupported()) new Notification({title,body}).show();
});

/* ── App lifecycle ──────────────────────────────────────────────── */
app.whenReady().then(() => {
  startBackend();
  /* Small delay lets backend bind to port 5000 before UI loads */
  setTimeout(createWindow, 600);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

/* ── IMPORTANT: Do NOT quit on all-windows-closed on Windows/Linux ─
   Only quit explicitly via app.quit() or window close button        */
app.on('window-all-closed', () => {
  if (process.platform === 'darwin') return; // macOS: stay running
  app.isQuitting = true;
  if (backendProc) { backendProc.kill('SIGTERM'); backendProc = null; }
  app.quit();
});

app.on('before-quit', () => {
  app.isQuitting = true;
  if (backendProc) { backendProc.kill('SIGTERM'); backendProc = null; }
});

process.on('uncaughtException', err => {
  console.error('[Electron] Uncaught exception:', err.message);
  // Don't crash the app — log and continue
});
