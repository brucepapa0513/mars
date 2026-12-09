import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Link2,
  Moon,
  PanelLeft,
  Pencil,
  RefreshCw,
  Star,
  Sun
} from 'lucide-react';
import type { MarsItem } from '@shared/types';
import { cn } from '@renderer/lib/utils';
import { useMarsStore } from '@renderer/stores/useMarsStore';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

interface ToolRunnerViewProps {
  item: MarsItem;
}

type CanvasBgMode = 'auto' | 'light' | 'dark';

export function ToolRunnerView({ item }: ToolRunnerViewProps) {
  const sidebarCollapsed = useMarsStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useMarsStore((s) => s.toggleSidebar);
  const closeItem = useMarsStore((s) => s.closeItem);
  const updateItem = useMarsStore((s) => s.updateItem);
  const setEditingItem = useMarsStore((s) => s.setEditingItem);
  const setDeletingItem = useMarsStore((s) => s.setDeletingItem);

  const [entryUrl, setEntryUrl] = useState<string>('');
  const [entryExists, setEntryExists] = useState<boolean>(true);
  const [entryFullPath, setEntryFullPath] = useState<string>('');
  const [reloadVersion, setReloadVersion] = useState<number>(() => Date.now());
  const [justHotReloaded, setJustHotReloaded] = useState<boolean>(false);
  const [canvasBg, setCanvasBg] = useState<CanvasBgMode>('auto');

  const fetchEntry = useCallback(async () => {
    const info = await window.marsApi.items.getEntryUrl(item.id);
    setEntryUrl(info.url);
    setEntryExists(info.exists);
    setEntryFullPath(info.entryFullPath);
  }, [item.id]);

  const handleManualReload = useCallback(() => {
    void fetchEntry();
    setReloadVersion(Date.now());
  }, [fetchEntry]);

  useEffect(() => {
    void fetchEntry();
    setReloadVersion(Date.now());
    setJustHotReloaded(false);
  }, [fetchEntry]);

  // Start linked file watching when opening a linked tool
  useEffect(() => {
    if (item.storageMode !== 'linked') {
      return;
    }

    void window.marsApi.watch.start(item.id);

    let flashTimer: ReturnType<typeof setTimeout> | null = null;
    const unsub = window.marsApi.watch.onItemChanged((event) => {
      if (event.itemId !== item.id) {
        return;
      }
      void fetchEntry();
      setReloadVersion(event.timestamp);
      setJustHotReloaded(true);
      if (flashTimer) {
        clearTimeout(flashTimer);
      }
      flashTimer = setTimeout(() => setJustHotReloaded(false), 2200);
    });

    return () => {
      if (flashTimer) {
        clearTimeout(flashTimer);
      }
      unsub();
      void window.marsApi.watch.stop(item.id);
    };
  }, [item.id, item.storageMode, fetchEntry]);

  // Keyboard shortcuts: Esc to return, Cmd/Ctrl+R to reload
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const hasModal = document.querySelector('[role="dialog"]');
        if (!hasModal) {
          closeItem();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleManualReload();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeItem, handleManualReload]);

  const cycleCanvasBg = () => {
    setCanvasBg((prev) => (prev === 'auto' ? 'light' : prev === 'light' ? 'dark' : 'auto'));
  };

  const iframeSrc = entryUrl ? `${entryUrl}?_t=${reloadVersion}` : '';
  const isLinked = item.storageMode === 'linked';

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden bg-background">
      {/* Slim runner toolbar */}
      <header className="app-drag flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4">
        <div
          className={cn(
            'app-no-drag flex min-w-0 items-center gap-2',
            sidebarCollapsed && 'pl-16'
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={toggleSidebar}
                aria-label="切换侧边栏"
              >
                <PanelLeft className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>切换侧边栏</TooltipContent>
          </Tooltip>

          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={closeItem}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回库</span>
          </Button>

          <div className="h-4 w-px bg-border" />

          <span className="text-base leading-none">{item.icon}</span>
          <h1 className="truncate text-sm font-semibold">{item.title}</h1>

          {isLinked ? (
            <Badge variant="emerald" className="shrink-0 gap-1.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              <Link2 className="h-2.5 w-2.5" />
              <span>{justHotReloaded ? '已热更新' : '监听中'}</span>
            </Badge>
          ) : (
            <Badge variant="outline" className="shrink-0">
              <HardDrive className="h-2.5 w-2.5" />
              <span>托管</span>
            </Badge>
          )}
        </div>

        <div className="app-no-drag flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                onClick={cycleCanvasBg}
              >
                {canvasBg === 'light' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                ) : canvasBg === 'dark' ? (
                  <Moon className="h-3.5 w-3.5 text-blue-400" />
                ) : (
                  <Sun className="h-3.5 w-3.5 opacity-60" />
                )}
                <span className="hidden sm:inline">
                  {canvasBg === 'auto' ? '画布: 自动' : canvasBg === 'light' ? '画布: 白底' : '画布: 暗底'}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>切换未声明背景色 HTML 的画布底色</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={handleManualReload}
                aria-label="刷新工具"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>刷新 (⌘R)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  'h-7 w-7',
                  item.pinned ? 'text-amber-500' : 'text-muted-foreground'
                )}
                onClick={() => void updateItem(item.id, { pinned: !item.pinned })}
                aria-label={item.pinned ? '取消置顶' : '置顶收藏'}
              >
                <Star className={cn('h-3.5 w-3.5', item.pinned && 'fill-current')} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{item.pinned ? '取消置顶' : '置顶收藏'}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={() => setEditingItem(item)}
                aria-label="编辑信息"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>编辑信息</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={() => void window.marsApi.items.revealInFinder(item.id)}
                aria-label="在访达中显示"
              >
                <FolderOpen className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>在访达中显示</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={() => void window.marsApi.items.openExternal(item.id)}
                aria-label="默认浏览器打开"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>默认浏览器打开</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
                onClick={() => void window.marsApi.window.toggleDevTools()}
                aria-label="调试 DevTools"
              >
                <Bug className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>打开调试面板 (DevTools)</TooltipContent>
          </Tooltip>
        </div>
      </header>

      {/* Canvas stage */}
      <div
        className={cn(
          'relative flex-1 overflow-hidden',
          canvasBg === 'light'
            ? 'bg-white'
            : canvasBg === 'dark'
              ? 'bg-[#0f1115]'
              : 'bg-background'
        )}
      >
        {!entryExists ? (
          <div className="flex h-full items-center justify-center p-6">
            <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-sm font-semibold">找不到源 HTML 文件</h2>
              <p className="mt-1.5 break-all text-xs text-muted-foreground">
                路径不存在或已被移动：{entryFullPath || item.sourcePath}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Button size="sm" variant="outline" onClick={handleManualReload}>
                  重新检测
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void window.marsApi.items.revealInFinder(item.id)}
                >
                  在访达中检查
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeletingItem(item)}
                >
                  从 Mars 移除
                </Button>
              </div>
            </div>
          </div>
        ) : iframeSrc ? (
          <iframe
            key={`${item.id}-${reloadVersion}`}
            title={item.title}
            src={iframeSrc}
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads"
            className="h-full w-full border-0"
          />
        ) : null}
      </div>
    </div>
  );
}
