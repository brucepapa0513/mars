import path from 'node:path';
import { app, BrowserWindow, nativeTheme, shell } from 'electron';
import { getThemeState, registerIpcHandlers } from './ipc';
import { registerMarsScheme, setupMarsProtocol } from './protocol';
import { VaultService } from './vault';
import { resolveVaultDir } from './vaultPaths';
import { LinkedWatcherService } from './watcher';

// Must be called synchronously before app.whenReady()
registerMarsScheme();

let mainWindow: BrowserWindow | null = null;
let vaultService: VaultService;
let watcherService: LinkedWatcherService;

function createWindow(): BrowserWindow {
  const isDark = nativeTheme.shouldUseDarkColors;
  const win = new BrowserWindow({
    width: 1220,
    height: 800,
    minWidth: 920,
    minHeight: 620,
    show: false,
    backgroundColor: isDark ? '#0c0d10' : '#ffffff',
    ...(process.platform === 'darwin'
      ? {
          titleBarStyle: 'hiddenInset' as const,
          trafficLightPosition: { x: 16, y: 16 }
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  return win;
}

app.whenReady().then(() => {
  const vaultDir = resolveVaultDir(
    app.getPath('appData'),
    app.isPackaged,
    process.env.MARS_VAULT_DIR
  );
  vaultService = new VaultService(vaultDir);
  vaultService.ensureInitialized();

  nativeTheme.themeSource = vaultService.getThemeMode();

  watcherService = new LinkedWatcherService((itemId, timestamp) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('mars:item-changed', { itemId, timestamp });
    }
  });

  setupMarsProtocol(vaultService);
  registerIpcHandlers(vaultService, watcherService, () => mainWindow);

  nativeTheme.on('updated', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('mars:theme-updated', getThemeState(vaultService));
    }
  });

  mainWindow = createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  watcherService?.stopAll();
});
