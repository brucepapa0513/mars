import { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } from 'electron';
import type {
  AppInfo,
  ImportFileInput,
  ImportPasteInput,
  ThemeMode,
  ThemeState,
  UpdateItemInput
} from '../shared/types';
import { checkForUpdates } from './updater';
import type { VaultService } from './vault';
import type { LinkedWatcherService } from './watcher';

function buildAppInfo(vault: VaultService): AppInfo {
  return {
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    platform: process.platform,
    arch: process.arch,
    vaultDir: vault.vaultDir,
    updateFeedUrl: vault.getUpdateFeedUrl()
  };
}

export function getThemeState(vault: VaultService): ThemeState {
  return {
    mode: vault.getThemeMode(),
    shouldUseDarkColors: nativeTheme.shouldUseDarkColors
  };
}

export function registerIpcHandlers(
  vault: VaultService,
  watcher: LinkedWatcherService,
  getMainWindow: () => BrowserWindow | null
): void {
  ipcMain.handle('items:list', () => {
    return vault.listItems();
  });

  ipcMain.handle('items:inspectPath', (_event, targetPath: string) => {
    return vault.inspectPath(targetPath);
  });

  ipcMain.handle('items:pickFile', async (_event, mode: 'file' | 'directory') => {
    const win = getMainWindow();
    const properties: Array<'openFile' | 'openDirectory'> =
      mode === 'directory' ? ['openDirectory'] : ['openFile'];

    const filters =
      mode === 'file' ? [{ name: 'HTML 文件', extensions: ['html', 'htm'] }] : undefined;

    const options = {
      title: mode === 'directory' ? '选择包含 HTML 小工具的文件夹' : '选择 HTML 小工具文件',
      properties,
      filters
    };

    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('items:importFile', (_event, input: ImportFileInput) => {
    return vault.importFromPath(input);
  });

  ipcMain.handle('items:importPaste', (_event, input: ImportPasteInput) => {
    return vault.importFromPaste(input);
  });

  ipcMain.handle('items:update', (_event, id: string, patch: UpdateItemInput) => {
    return vault.updateItem(id, patch);
  });

  ipcMain.handle('items:delete', (_event, id: string) => {
    watcher.stopWatch(id);
    vault.deleteItem(id);
  });

  ipcMain.handle('items:markOpened', (_event, id: string) => {
    return vault.markOpened(id);
  });

  ipcMain.handle('items:revealInFinder', (_event, id: string) => {
    const info = vault.getItemRootAndEntry(id);
    if (!info) {
      return;
    }
    if (info.exists && info.entryFullPath) {
      shell.showItemInFolder(info.entryFullPath);
    } else if (info.rootDir) {
      void shell.openPath(info.rootDir);
    }
  });

  ipcMain.handle('items:openExternal', async (_event, id: string) => {
    const info = vault.getItemRootAndEntry(id);
    if (!info || !info.exists) {
      return;
    }
    await shell.openPath(info.entryFullPath);
  });

  ipcMain.handle('items:getEntryUrl', (_event, id: string) => {
    const info = vault.getItemRootAndEntry(id);
    if (!info) {
      return { url: '', exists: false, entryFullPath: '' };
    }
    const encodedEntry = encodeURIComponent(info.entryFile);
    return {
      url: `mars-app://${info.item.id}/${encodedEntry}`,
      exists: info.exists,
      entryFullPath: info.entryFullPath
    };
  });

  ipcMain.handle('watch:start', (_event, id: string) => {
    const item = vault.getItem(id);
    if (item && item.storageMode === 'linked') {
      watcher.startWatch(item);
    }
  });

  ipcMain.handle('watch:stop', (_event, id: string) => {
    watcher.stopWatch(id);
  });

  ipcMain.handle('theme:get', () => {
    return getThemeState(vault);
  });

  ipcMain.handle('theme:set', (_event, mode: ThemeMode) => {
    vault.setThemeMode(mode);
    nativeTheme.themeSource = mode;
    const state = getThemeState(vault);
    const win = getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('mars:theme-updated', state);
    }
    return state;
  });

  ipcMain.handle('window:toggleDevTools', () => {
    const win = getMainWindow();
    if (!win || win.isDestroyed()) {
      return;
    }
    if (win.webContents.isDevToolsOpened()) {
      win.webContents.closeDevTools();
    } else {
      win.webContents.openDevTools({ mode: 'bottom' });
    }
  });

  ipcMain.handle('vault:getInfo', () => {
    return {
      vaultDir: vault.vaultDir,
      itemCount: vault.listItems().length
    };
  });

  ipcMain.handle('vault:openDir', async () => {
    vault.ensureInitialized();
    await shell.openPath(vault.vaultDir);
  });

  ipcMain.handle('app:getInfo', () => {
    return buildAppInfo(vault);
  });

  ipcMain.handle('app:setUpdateFeedUrl', (_event, url: string) => {
    vault.setUpdateFeedUrl(url);
    return buildAppInfo(vault);
  });

  ipcMain.handle('app:checkForUpdates', () => {
    return checkForUpdates(app.getVersion(), vault.getUpdateFeedUrl());
  });

  ipcMain.handle('app:openUrl', async (_event, url: string) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      await shell.openExternal(url);
    }
  });
}
