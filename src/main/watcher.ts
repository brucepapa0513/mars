import fs from 'node:fs';
import path from 'node:path';
import type { MarsItem } from '../shared/types';

export type ItemChangedCallback = (itemId: string, timestamp: number) => void;

const IGNORED_SEGMENTS = new Set(['.git', 'node_modules', '.DS_Store']);

function shouldIgnorePath(filename: string | null): boolean {
  if (!filename) {
    return false;
  }
  const parts = filename.split(/[\\/]/);
  return parts.some((part) => IGNORED_SEGMENTS.has(part));
}

export class LinkedWatcherService {
  private watchers = new Map<string, fs.FSWatcher>();
  private timers = new Map<string, NodeJS.Timeout>();
  private onChanged: ItemChangedCallback;

  constructor(onChanged: ItemChangedCallback) {
    this.onChanged = onChanged;
  }

  startWatch(item: MarsItem): void {
    this.stopWatch(item.id);

    if (item.storageMode !== 'linked' || !item.sourcePath) {
      return;
    }

    const targetPath = item.sourcePath;
    if (!fs.existsSync(targetPath)) {
      return;
    }

    const scheduleNotify = () => {
      const existingTimer = this.timers.get(item.id);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      const timer = setTimeout(() => {
        this.timers.delete(item.id);
        this.onChanged(item.id, Date.now());
      }, 200);
      this.timers.set(item.id, timer);
    };

    try {
      if (item.isDirectory) {
        const watcher = fs.watch(targetPath, { recursive: true }, (_eventType, filename) => {
          const fname = filename ? filename.toString() : null;
          if (shouldIgnorePath(fname)) {
            return;
          }
          scheduleNotify();
        });
        watcher.on('error', () => {
          this.stopWatch(item.id);
        });
        this.watchers.set(item.id, watcher);
      } else {
        // Watch parent directory so atomic editor saves (write temp + rename) still fire reliably on macOS
        const parentDir = path.dirname(targetPath);
        const expectedBase = path.basename(targetPath);
        const watcher = fs.watch(parentDir, (_eventType, filename) => {
          const fname = filename ? filename.toString() : null;
          if (fname !== null && fname !== expectedBase) {
            return;
          }
          scheduleNotify();
        });
        watcher.on('error', () => {
          this.stopWatch(item.id);
        });
        this.watchers.set(item.id, watcher);
      }
    } catch {
      this.stopWatch(item.id);
    }
  }

  stopWatch(itemId: string): void {
    const timer = this.timers.get(itemId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(itemId);
    }

    const watcher = this.watchers.get(itemId);
    if (watcher) {
      try {
        watcher.close();
      } catch {
        // Ignore close error
      }
      this.watchers.delete(itemId);
    }
  }

  stopAll(): void {
    for (const id of [...this.watchers.keys()]) {
      this.stopWatch(id);
    }
  }
}
