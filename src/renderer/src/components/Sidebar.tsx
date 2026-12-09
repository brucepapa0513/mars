import { useMemo } from 'react';
import {
  Clock,
  FolderOpen,
  HardDrive,
  Layers,
  Link2,
  Monitor,
  Moon,
  Plus,
  Search,
  Star,
  Sun,
  Tag
} from 'lucide-react';
import { cn } from '@renderer/lib/utils';
import { useMarsStore, type NavView } from '@renderer/stores/useMarsStore';
import { MarsLogo } from './MarsLogo';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';
import type { ThemeMode } from '@shared/types';

export function Sidebar() {
  const items = useMarsStore((s) => s.items);
  const activeView = useMarsStore((s) => s.activeView);
  const selectedTag = useMarsStore((s) => s.selectedTag);
  const themeMode = useMarsStore((s) => s.themeMode);
  const setActiveView = useMarsStore((s) => s.setActiveView);
  const setSelectedTag = useMarsStore((s) => s.setSelectedTag);
  const openImportDialog = useMarsStore((s) => s.openImportDialog);
  const setCommandOpen = useMarsStore((s) => s.setCommandOpen);
  const setThemeMode = useMarsStore((s) => s.setThemeMode);
  const appInfo = useMarsStore((s) => s.appInfo);
  const updateResult = useMarsStore((s) => s.updateResult);
  const setAboutDialogOpen = useMarsStore((s) => s.setAboutDialogOpen);
  const hasUpdate = updateResult?.status === 'update-available';

  const counts = useMemo(() => {
    return {
      all: items.length,
      pinned: items.filter((i) => i.pinned).length,
      recent: items.filter((i) => i.lastOpenedAt).length,
      linked: items.filter((i) => i.storageMode === 'linked').length,
      managed: items.filter((i) => i.storageMode === 'managed').length
    };
  }, [items]);

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [items]);

  const navItems: Array<{
    id: NavView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count: number;
  }> = [
    { id: 'all', label: '全部小工具', icon: Layers, count: counts.all },
    { id: 'pinned', label: '置顶收藏', icon: Star, count: counts.pinned },
    { id: 'recent', label: '最近打开', icon: Clock, count: counts.recent },
    { id: 'linked', label: '软链监听', icon: Link2, count: counts.linked },
    { id: 'managed', label: '本地托管', icon: HardDrive, count: counts.managed }
  ];

  const themeOptions: Array<{
    mode: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { mode: 'light', label: '浅色模式', icon: Sun },
    { mode: 'dark', label: '暗色模式', icon: Moon },
    { mode: 'system', label: '跟随系统', icon: Monitor }
  ];

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground">
      {/* Draggable macOS traffic light safe area */}
      <div className="app-drag flex h-11 shrink-0 items-center justify-between px-4 pt-2">
        <div className="app-no-drag flex items-center gap-2 pl-[74px]">
          <MarsLogo size={22} />
          <span className="text-[14px] font-semibold tracking-[-0.02em]">Mars</span>
        </div>
      </div>

      {/* Quick actions */}
      <div className="space-y-2 px-3 pt-2 pb-3">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex h-8 w-full items-center justify-between rounded-lg border border-border bg-background/70 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-background hover:text-foreground cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>快捷搜索工具...</span>
          </span>
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </button>

        <Button
          size="sm"
          className="w-full justify-start gap-2"
          onClick={() => openImportDialog('file')}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>导入 HTML 小工具</span>
        </Button>
      </div>

      <Separator />

      <ScrollArea className="flex-1 px-2.5 py-3">
        <div className="space-y-0.5">
          <div className="px-2 pb-1 text-[11px] font-medium text-muted-foreground">工作台</div>
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const isActive = !selectedTag && activeView === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveView(nav.id)}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  isActive
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                )}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" />
                  <span>{nav.label}</span>
                </span>
                <span className="text-[11px] tabular-nums opacity-70">{nav.count}</span>
              </button>
            );
          })}
        </div>

        {tagCounts.length > 0 && (
          <div className="mt-5 space-y-0.5">
            <div className="px-2 pb-1 text-[11px] font-medium text-muted-foreground">标签</div>
            {tagCounts.map(([tag, count]) => {
              const isActive = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(isActive ? null : tag)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer',
                    isActive
                      ? 'bg-accent font-medium text-accent-foreground'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Tag className="h-3 w-3 shrink-0" />
                    <span className="truncate">{tag}</span>
                  </span>
                  <span className="text-[11px] tabular-nums opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <Separator />

      {/* Footer: Theme switcher + Vault folder */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center rounded-lg border border-border bg-background/60 p-0.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = themeMode === opt.mode;
            return (
              <Tooltip key={opt.mode}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={opt.label}
                    onClick={() => void setThemeMode(opt.mode)}
                    className={cn(
                      'flex h-6 w-7 items-center justify-center rounded-md transition-colors cursor-pointer',
                      active
                        ? 'bg-accent text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{opt.label}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setAboutDialogOpen(true)}
                className="relative flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-mono text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <span>v{appInfo?.version ?? '0.1.0'}</span>
                {appInfo && !appInfo.isPackaged && (
                  <span className="rounded bg-blue-500/15 px-1 py-0.2 text-[9px] font-sans font-semibold text-blue-500">
                    DEV
                  </span>
                )}
                {hasUpdate && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {hasUpdate ? '发现新版本 · 点击查看' : '关于 Mars 与检查更新'}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={() => void window.marsApi.vault.openDir()}
                aria-label="打开 Vault 数据目录"
              >
                <FolderOpen className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">打开 Vault 数据目录</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </aside>
  );
}
