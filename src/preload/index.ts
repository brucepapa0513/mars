import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  ImportFileInput,
  ImportPasteInput,
  ItemChangedEvent,
  MarsApi,
  ThemeMode,
  ThemeState,
  UpdateItemInput
} from '../shared/types';

const marsApi: MarsApi = {
  items: {
    list: () => ipcRenderer.invoke('items:list'),
    inspectPath: (targetPath: string) => ipcRenderer.invoke('items:inspectPath', targetPath),
    pickFile: (mode: 'file' | 'directory') => ipcRenderer.invoke('items:pickFile', mode),
    importFile: (input: ImportFileInput) => ipcRenderer.invoke('items:importFile', input),
    importPaste: (input: ImportPasteInput) => ipcRenderer.invoke('items:importPaste', input),
    update: (id: string, patch: UpdateItemInput) => ipcRenderer.invoke('items:update', id, patch),
    delete: (id: string) => ipcRenderer.invoke('items:delete', id),
    markOpened: (id: string) => ipcRenderer.invoke('items:markOpened', id),
    revealInFinder: (id: string) => ipcRenderer.invoke('items:revealInFinder', id),
    openExternal: (id: string) => ipcRenderer.invoke('items:openExternal', id),
    getEntryUrl: (id: string) => ipcRenderer.invoke('items:getEntryUrl', id)
  },
  watch: {
    start: (id: string) => ipcRenderer.invoke('watch:start', id),
    stop: (id: string) => ipcRenderer.invoke('watch:stop', id),
    onItemChanged: (cb: (event: ItemChangedEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: ItemChangedEvent) => {
        cb(payload);
      };
      ipcRenderer.on('mars:item-changed', listener);
      return () => {
        ipcRenderer.removeListener('mars:item-changed', listener);
      };
    }
  },
  theme: {
    get: () => ipcRenderer.invoke('theme:get'),
    set: (mode: ThemeMode) => ipcRenderer.invoke('theme:set', mode),
    onUpdated: (cb: (state: ThemeState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: ThemeState) => {
        cb(payload);
      };
      ipcRenderer.on('mars:theme-updated', listener);
      return () => {
        ipcRenderer.removeListener('mars:theme-updated', listener);
      };
    }
  },
  window: {
    toggleDevTools: () => ipcRenderer.invoke('window:toggleDevTools')
  },
  vault: {
    getInfo: () => ipcRenderer.invoke('vault:getInfo'),
    openDir: () => ipcRenderer.invoke('vault:openDir')
  },
  app: {
    getInfo: () => ipcRenderer.invoke('app:getInfo'),
    setUpdateFeedUrl: (url: string) => ipcRenderer.invoke('app:setUpdateFeedUrl', url),
    checkForUpdates: () => ipcRenderer.invoke('app:checkForUpdates'),
    openUrl: (url: string) => ipcRenderer.invoke('app:openUrl', url)
  },
  utils: {
    getPathForFile: (file: File) => webUtils.getPathForFile(file)
  }
};

contextBridge.exposeInMainWorld('marsApi', marsApi);
