import { create } from 'zustand';
import type {
  AppInfo,
  ImportFileInput,
  ImportPasteInput,
  MarsItem,
  ThemeMode,
  ThemeState,
  UpdateCheckResult,
  UpdateItemInput
} from '@shared/types';

export type NavView = 'all' | 'pinned' | 'recent' | 'linked' | 'managed';
export type ViewMode = 'grid' | 'list';
export type ImportTab = 'file' | 'paste';

interface MarsState {
  items: MarsItem[];
  loading: boolean;
  activeView: NavView;
  selectedTag: string | null;
  searchQuery: string;
  viewMode: ViewMode;
  activeItemId: string | null;
  sidebarCollapsed: boolean;
  themeMode: ThemeMode;
  isDark: boolean;

  importDialogOpen: boolean;
  importDialogTab: ImportTab;
  pendingDropPath: string | null;
  editingItem: MarsItem | null;
  deletingItem: MarsItem | null;
  commandOpen: boolean;
  appInfo: AppInfo | null;
  aboutDialogOpen: boolean;
  updateResult: UpdateCheckResult | null;

  init: () => Promise<() => void>;
  refreshItems: () => Promise<void>;
  setActiveView: (view: NavView) => void;
  setSelectedTag: (tag: string | null) => void;
  setSearchQuery: (query: string) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleSidebar: () => void;

  openItem: (id: string) => Promise<void>;
  closeItem: () => void;

  openImportDialog: (tab?: ImportTab, dropPath?: string | null) => void;
  closeImportDialog: () => void;
  setEditingItem: (item: MarsItem | null) => void;
  setDeletingItem: (item: MarsItem | null) => void;
  setCommandOpen: (open: boolean) => void;
  setAboutDialogOpen: (open: boolean) => void;
  setUpdateFeedUrl: (url: string) => Promise<void>;
  checkForUpdates: () => Promise<UpdateCheckResult>;

  importFile: (input: ImportFileInput) => Promise<MarsItem>;
  importPaste: (input: ImportPasteInput) => Promise<MarsItem>;
  updateItem: (id: string, patch: UpdateItemInput) => Promise<MarsItem>;
  deleteItem: (id: string) => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

function applyDarkClass(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark);
}

export const useMarsStore = create<MarsState>((set, get) => ({
  items: [],
  loading: true,
  activeView: 'all',
  selectedTag: null,
  searchQuery: '',
  viewMode: 'grid',
  activeItemId: null,
  sidebarCollapsed: false,
  themeMode: 'system',
  isDark: false,

  importDialogOpen: false,
  importDialogTab: 'file',
  pendingDropPath: null,
  editingItem: null,
  deletingItem: null,
  commandOpen: false,
  appInfo: null,
  aboutDialogOpen: false,
  updateResult: null,

  init: async () => {
    set({ loading: true });
    const [items, themeState, appInfo] = await Promise.all([
      window.marsApi.items.list(),
      window.marsApi.theme.get(),
      window.marsApi.app.getInfo()
    ]);
    applyDarkClass(themeState.shouldUseDarkColors);
    set({
      items,
      loading: false,
      themeMode: themeState.mode,
      isDark: themeState.shouldUseDarkColors,
      appInfo
    });

    if (appInfo.updateFeedUrl) {
      void window.marsApi.app.checkForUpdates().then((result) => {
        set({ updateResult: result });
      });
    }

    const unsubTheme = window.marsApi.theme.onUpdated((next: ThemeState) => {
      applyDarkClass(next.shouldUseDarkColors);
      set({ themeMode: next.mode, isDark: next.shouldUseDarkColors });
    });

    return () => {
      unsubTheme();
    };
  },

  refreshItems: async () => {
    const items = await window.marsApi.items.list();
    set({ items });
  },

  setActiveView: (view) => set({ activeView: view, selectedTag: null, activeItemId: null }),
  setSelectedTag: (tag) => set({ selectedTag: tag, activeItemId: null }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setViewMode: (mode) => set({ viewMode: mode }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  openItem: async (id) => {
    set({ activeItemId: id });
    try {
      const updated = await window.marsApi.items.markOpened(id);
      set((s) => ({
        items: s.items.map((it) => (it.id === id ? updated : it))
      }));
    } catch {
      // Ignore if item disappeared
    }
  },

  closeItem: () => set({ activeItemId: null }),

  openImportDialog: (tab = 'file', dropPath = null) =>
    set({
      importDialogOpen: true,
      importDialogTab: tab,
      pendingDropPath: dropPath
    }),

  closeImportDialog: () =>
    set({
      importDialogOpen: false,
      pendingDropPath: null
    }),

  setEditingItem: (item) => set({ editingItem: item }),
  setDeletingItem: (item) => set({ deletingItem: item }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setAboutDialogOpen: (open) => set({ aboutDialogOpen: open }),

  setUpdateFeedUrl: async (url) => {
    const appInfo = await window.marsApi.app.setUpdateFeedUrl(url);
    set({ appInfo });
  },

  checkForUpdates: async () => {
    const result = await window.marsApi.app.checkForUpdates();
    set({ updateResult: result });
    return result;
  },

  importFile: async (input) => {
    const created = await window.marsApi.items.importFile(input);
    await get().refreshItems();
    return created;
  },

  importPaste: async (input) => {
    const created = await window.marsApi.items.importPaste(input);
    await get().refreshItems();
    return created;
  },

  updateItem: async (id, patch) => {
    const updated = await window.marsApi.items.update(id, patch);
    await get().refreshItems();
    return updated;
  },

  deleteItem: async (id) => {
    await window.marsApi.items.delete(id);
    if (get().activeItemId === id) {
      set({ activeItemId: null });
    }
    await get().refreshItems();
  },

  setThemeMode: async (mode) => {
    const state = await window.marsApi.theme.set(mode);
    applyDarkClass(state.shouldUseDarkColors);
    set({ themeMode: state.mode, isDark: state.shouldUseDarkColors });
  }
}));
