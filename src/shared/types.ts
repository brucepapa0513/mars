export type StorageMode = 'managed' | 'linked';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ItemKind = 'html-tool';

export interface MarsItem {
  id: string;
  title: string;
  description: string;
  kind: ItemKind;
  icon: string;
  tags: string[];
  storageMode: StorageMode;
  isDirectory: boolean;
  entryFile: string;
  sourcePath?: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt?: number;
}

export interface InspectPathResult {
  valid: boolean;
  error?: string;
  isDirectory: boolean;
  entryFile?: string;
  suggestedTitle: string;
  suggestedDescription: string;
  sourcePath: string;
}

export interface ImportFileInput {
  sourcePath: string;
  storageMode: StorageMode;
  title?: string;
  description?: string;
  icon?: string;
  tags?: string[];
}

export interface ImportPasteInput {
  html: string;
  title?: string;
  description?: string;
  icon?: string;
  tags?: string[];
}

export interface UpdateItemInput {
  title?: string;
  description?: string;
  icon?: string;
  tags?: string[];
  pinned?: boolean;
}

export interface ThemeState {
  mode: ThemeMode;
  shouldUseDarkColors: boolean;
}

export interface ItemEntryInfo {
  url: string;
  exists: boolean;
  entryFullPath: string;
}

export interface VaultInfo {
  vaultDir: string;
  itemCount: number;
}

export interface ItemChangedEvent {
  itemId: string;
  timestamp: number;
}

export interface AppInfo {
  version: string;
  isPackaged: boolean;
  platform: string;
  arch: string;
  vaultDir: string;
  updateFeedUrl: string;
}

export interface UpdateCheckResult {
  status: 'up-to-date' | 'update-available' | 'unconfigured' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseNotes?: string;
  downloadUrl?: string;
  message?: string;
}

export interface MarsApi {
  items: {
    list: () => Promise<MarsItem[]>;
    inspectPath: (targetPath: string) => Promise<InspectPathResult>;
    pickFile: (mode: 'file' | 'directory') => Promise<string | null>;
    importFile: (input: ImportFileInput) => Promise<MarsItem>;
    importPaste: (input: ImportPasteInput) => Promise<MarsItem>;
    update: (id: string, patch: UpdateItemInput) => Promise<MarsItem>;
    delete: (id: string) => Promise<void>;
    markOpened: (id: string) => Promise<MarsItem>;
    revealInFinder: (id: string) => Promise<void>;
    openExternal: (id: string) => Promise<void>;
    getEntryUrl: (id: string) => Promise<ItemEntryInfo>;
  };
  watch: {
    start: (id: string) => Promise<void>;
    stop: (id: string) => Promise<void>;
    onItemChanged: (cb: (event: ItemChangedEvent) => void) => () => void;
  };
  theme: {
    get: () => Promise<ThemeState>;
    set: (mode: ThemeMode) => Promise<ThemeState>;
    onUpdated: (cb: (state: ThemeState) => void) => () => void;
  };
  window: {
    toggleDevTools: () => Promise<void>;
  };
  vault: {
    getInfo: () => Promise<VaultInfo>;
    openDir: () => Promise<void>;
  };
  app: {
    getInfo: () => Promise<AppInfo>;
    setUpdateFeedUrl: (url: string) => Promise<AppInfo>;
    checkForUpdates: () => Promise<UpdateCheckResult>;
    openUrl: (url: string) => Promise<void>;
  };
  utils: {
    getPathForFile: (file: File) => string;
  };
}
