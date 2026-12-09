import {
  ExternalLink,
  FolderOpen,
  HardDrive,
  Link2,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2
} from 'lucide-react';
import type { MarsItem } from '@shared/types';
import { cn } from '@renderer/lib/utils';
import { useMarsStore } from '@renderer/stores/useMarsStore';
import { Badge } from './ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from './ui/dropdown-menu';

interface ToolCardProps {
  item: MarsItem;
  layout: 'grid' | 'list';
}

export function ToolCard({ item, layout }: ToolCardProps) {
  const openItem = useMarsStore((s) => s.openItem);
  const updateItem = useMarsStore((s) => s.updateItem);
  const setEditingItem = useMarsStore((s) => s.setEditingItem);
  const setDeletingItem = useMarsStore((s) => s.setDeletingItem);

  const isLinked = item.storageMode === 'linked';

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    void updateItem(item.id, { pinned: !item.pinned });
  };

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          aria-label="更多操作"
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground group-hover:opacity-100 data-[state=open]:opacity-100 cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => setEditingItem(item)}>
          <Pencil />
          <span>编辑信息</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void window.marsApi.items.revealInFinder(item.id)}>
          <FolderOpen />
          <span>在访达中显示</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void window.marsApi.items.openExternal(item.id)}>
          <ExternalLink />
          <span>默认浏览器打开</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => setDeletingItem(item)}
        >
          <Trash2 />
          <span>删除工具</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  if (layout === 'list') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => void openItem(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            void openItem(item.id);
          }
        }}
        className="group flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 transition-all hover:border-ring/50 hover:bg-accent/30 cursor-pointer"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-lg">
            {item.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-medium text-card-foreground">{item.title}</span>
              <Badge variant={isLinked ? 'emerald' : 'outline'} className="shrink-0">
                {isLinked ? <Link2 className="h-2.5 w-2.5" /> : <HardDrive className="h-2.5 w-2.5" />}
                {isLinked ? '软链监听' : '托管'}
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {item.description || item.sourcePath || item.entryFile}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          {item.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[11px]">
              {tag}
            </Badge>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleTogglePin}
            aria-label={item.pinned ? '取消置顶' : '置顶'}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md transition-all cursor-pointer',
              item.pinned
                ? 'text-amber-500 opacity-100'
                : 'text-muted-foreground opacity-0 hover:bg-accent hover:text-foreground group-hover:opacity-100'
            )}
          >
            <Star className={cn('h-3.5 w-3.5', item.pinned && 'fill-current')} />
          </button>
          {menu}
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => void openItem(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void openItem(item.id);
        }
      }}
      className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition-all hover:border-ring/60 hover:shadow-sm cursor-pointer"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/50 text-xl">
            {item.icon}
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleTogglePin}
              aria-label={item.pinned ? '取消置顶' : '置顶'}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-md transition-all cursor-pointer',
                item.pinned
                  ? 'text-amber-500 opacity-100'
                  : 'text-muted-foreground opacity-0 hover:bg-accent hover:text-foreground group-hover:opacity-100'
              )}
            >
              <Star className={cn('h-3.5 w-3.5', item.pinned && 'fill-current')} />
            </button>
            {menu}
          </div>
        </div>

        <h3 className="mt-3 line-clamp-1 text-sm font-semibold text-card-foreground">
          {item.title}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-muted-foreground">
          {item.description ||
            (isLinked && item.sourcePath ? item.sourcePath : `入口文件：${item.entryFile}`)}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-border/60">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {item.tags.slice(0, 2).map((tag) => (
            <Badge key={tag} variant="secondary" className="max-w-[90px] truncate text-[10px]">
              {tag}
            </Badge>
          ))}
        </div>

        <Badge variant={isLinked ? 'emerald' : 'outline'} className="shrink-0 text-[10px]">
          {isLinked ? <Link2 className="h-2.5 w-2.5" /> : <HardDrive className="h-2.5 w-2.5" />}
          {isLinked ? '软链' : '托管'}
        </Badge>
      </div>
    </div>
  );
}
