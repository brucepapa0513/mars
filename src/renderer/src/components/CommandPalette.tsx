import { useEffect, useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import { ClipboardPaste, FolderUp, Monitor, Moon, Sun } from 'lucide-react';
import { useMarsStore } from '@renderer/stores/useMarsStore';
import { Badge } from './ui/badge';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from './ui/command';

export function CommandPalette() {
  const open = useMarsStore((s) => s.commandOpen);
  const setOpen = useMarsStore((s) => s.setCommandOpen);
  const items = useMarsStore((s) => s.items);
  const openItem = useMarsStore((s) => s.openItem);
  const openImportDialog = useMarsStore((s) => s.openImportDialog);
  const setThemeMode = useMarsStore((s) => s.setThemeMode);

  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  const matchedItems = useMemo(() => {
    const q = query.trim();
    if (!q) {
      return items.slice(0, 12);
    }
    const fuse = new Fuse(items, {
      keys: ['title', 'description', 'tags'],
      threshold: 0.35
    });
    return fuse.search(q).map((r) => r.item);
  }, [items, query]);

  const showActions = !query.trim() || '导入粘贴主题浅色暗色跟随系统'.includes(query.trim());

  return (
    <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="搜索 HTML 小工具、标签或执行快捷命令..."
      />
      <CommandList>
        <CommandEmpty>没有找到匹配的工具或命令</CommandEmpty>

        {matchedItems.length > 0 && (
          <CommandGroup heading="HTML 小工具">
            {matchedItems.map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                onSelect={() => {
                  setOpen(false);
                  void openItem(item.id);
                }}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium">{item.title}</div>
                  {item.description && (
                    <div className="truncate text-[11px] text-muted-foreground">
                      {item.description}
                    </div>
                  )}
                </div>
                <Badge
                  variant={item.storageMode === 'linked' ? 'emerald' : 'outline'}
                  className="text-[10px]"
                >
                  {item.storageMode === 'linked' ? '软链' : '托管'}
                </Badge>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {showActions && (
          <CommandGroup heading="快捷操作">
            <CommandItem
              value="action-import-file"
              onSelect={() => {
                setOpen(false);
                openImportDialog('file');
              }}
            >
              <FolderUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs">导入 HTML 文件 / 文件夹</span>
            </CommandItem>
            <CommandItem
              value="action-import-paste"
              onSelect={() => {
                setOpen(false);
                openImportDialog('paste');
              }}
            >
              <ClipboardPaste className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs">粘贴 HTML 代码创建工具</span>
            </CommandItem>
            <CommandItem
              value="action-theme-light"
              onSelect={() => {
                setOpen(false);
                void setThemeMode('light');
              }}
            >
              <Sun className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs">切换到浅色模式</span>
            </CommandItem>
            <CommandItem
              value="action-theme-dark"
              onSelect={() => {
                setOpen(false);
                void setThemeMode('dark');
              }}
            >
              <Moon className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs">切换到暗色模式</span>
            </CommandItem>
            <CommandItem
              value="action-theme-system"
              onSelect={() => {
                setOpen(false);
                void setThemeMode('system');
              }}
            >
              <Monitor className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs">主题跟随系统</span>
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
