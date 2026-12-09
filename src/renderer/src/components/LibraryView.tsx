import { useMemo } from 'react';
import Fuse from 'fuse.js';
import {
  ClipboardPaste,
  FileCode2,
  LayoutGrid,
  List,
  PanelLeft,
  Plus,
  Search
} from 'lucide-react';
import { cn } from '@renderer/lib/utils';
import { useMarsStore, type NavView } from '@renderer/stores/useMarsStore';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { ToolCard } from './ToolCard';

const VIEW_TITLES: Record<NavView, string> = {
  all: '全部小工具',
  pinned: '置顶收藏',
  recent: '最近打开',
  linked: '软链监听',
  managed: '本地托管'
};

export function LibraryView() {
  const items = useMarsStore((s) => s.items);
  const loading = useMarsStore((s) => s.loading);
  const activeView = useMarsStore((s) => s.activeView);
  const selectedTag = useMarsStore((s) => s.selectedTag);
  const searchQuery = useMarsStore((s) => s.searchQuery);
  const viewMode = useMarsStore((s) => s.viewMode);
  const sidebarCollapsed = useMarsStore((s) => s.sidebarCollapsed);

  const setSearchQuery = useMarsStore((s) => s.setSearchQuery);
  const setViewMode = useMarsStore((s) => s.setViewMode);
  const toggleSidebar = useMarsStore((s) => s.toggleSidebar);
  const openImportDialog = useMarsStore((s) => s.openImportDialog);

  const scopedItems = useMemo(() => {
    let list = items;
    if (selectedTag) {
      return list.filter((i) => i.tags.includes(selectedTag));
    }
    switch (activeView) {
      case 'pinned':
        return list.filter((i) => i.pinned);
      case 'recent':
        return [...list]
          .filter((i) => i.lastOpenedAt)
          .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0));
      case 'linked':
        return list.filter((i) => i.storageMode === 'linked');
      case 'managed':
        return list.filter((i) => i.storageMode === 'managed');
      default:
        return list;
    }
  }, [items, activeView, selectedTag]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) {
      return scopedItems;
    }
    const fuse = new Fuse(scopedItems, {
      keys: ['title', 'description', 'tags'],
      threshold: 0.35
    });
    return fuse.search(q).map((r) => r.item);
  }, [scopedItems, searchQuery]);

  const heading = selectedTag ? `# ${selectedTag}` : VIEW_TITLES[activeView];

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden bg-background">
      {/* Top draggable header */}
      <header className="app-drag flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-5">
        <div
          className={cn(
            'app-no-drag flex items-center gap-2.5',
            sidebarCollapsed && 'pl-16'
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            onClick={toggleSidebar}
            aria-label="切换侧边栏"
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-sm font-semibold">{heading}</h1>
          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
            {filteredItems.length}
          </span>
        </div>

        <div className="app-no-drag flex items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="筛选名称、标签..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="网格视图"
              className={cn(
                'flex h-6 w-7 items-center justify-center rounded-md transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="列表视图"
              className={cn(
                'flex h-6 w-7 items-center justify-center rounded-md transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button size="sm" className="h-8 gap-1.5" onClick={() => openImportDialog('paste')}>
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>粘贴 HTML</span>
          </Button>
        </div>
      </header>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {loading ? (
            <div className="py-20 text-center text-xs text-muted-foreground">加载工作台...</div>
          ) : filteredItems.length === 0 ? (
            <div className="mx-auto mt-14 flex max-w-md flex-col items-center rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-muted/60">
                <FileCode2 className="h-6 w-6 text-muted-foreground" />
              </div>
              <h2 className="mt-4 text-sm font-semibold">
                {searchQuery ? '没有匹配的小工具' : '还没有添加 HTML 小工具'}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {searchQuery
                  ? '尝试更换搜索关键词，或按 ⌘K 使用全局快捷搜索。'
                  : '把 AI Coding 生成的 .html 文件或前端构建文件夹直接拖入窗口，或一键粘贴 HTML 代码落地成你的桌面微工具。'}
              </p>
              {!searchQuery && (
                <div className="mt-5 flex items-center gap-2.5">
                  <Button size="sm" onClick={() => openImportDialog('file')}>
                    <Plus className="h-3.5 w-3.5" />
                    导入文件 / 文件夹
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openImportDialog('paste')}
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    粘贴 HTML 代码
                  </Button>
                </div>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item) => (
                <ToolCard key={item.id} item={item} layout="grid" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredItems.map((item) => (
                <ToolCard key={item.id} item={item} layout="list" />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
