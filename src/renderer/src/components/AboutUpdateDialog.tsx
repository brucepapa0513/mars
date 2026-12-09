import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderOpen,
  RefreshCw,
  Terminal
} from 'lucide-react';
import { useMarsStore } from '@renderer/stores/useMarsStore';
import { MarsLogo } from './MarsLogo';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from './ui/dialog';
import { Input } from './ui/input';
import { Separator } from './ui/separator';

export function AboutUpdateDialog() {
  const open = useMarsStore((s) => s.aboutDialogOpen);
  const setOpen = useMarsStore((s) => s.setAboutDialogOpen);
  const appInfo = useMarsStore((s) => s.appInfo);
  const updateResult = useMarsStore((s) => s.updateResult);
  const setUpdateFeedUrl = useMarsStore((s) => s.setUpdateFeedUrl);
  const checkForUpdates = useMarsStore((s) => s.checkForUpdates);

  const [feedUrl, setFeedUrl] = useState('');
  const [checking, setChecking] = useState(false);
  const [savingUrl, setSavingUrl] = useState(false);

  useEffect(() => {
    if (open && appInfo) {
      setFeedUrl(appInfo.updateFeedUrl);
    }
  }, [open, appInfo]);

  const handleSaveAndCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUrl(true);
    try {
      await setUpdateFeedUrl(feedUrl);
      if (feedUrl.trim()) {
        setChecking(true);
        await checkForUpdates();
      }
    } finally {
      setSavingUrl(false);
      setChecking(false);
    }
  };

  const handleCheckOnly = async () => {
    setChecking(true);
    try {
      if (appInfo && feedUrl.trim() !== appInfo.updateFeedUrl) {
        await setUpdateFeedUrl(feedUrl);
      }
      await checkForUpdates();
    } finally {
      setChecking(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40">
              <MarsLogo size={38} />
            </div>
            <div>
              <DialogTitle className="flex items-center gap-2">
                <span>Mars</span>
                {appInfo && (
                  <Badge variant="secondary" className="font-mono text-[11px]">
                    v{appInfo.version}
                  </Badge>
                )}
                {appInfo && (
                  <Badge variant={appInfo.isPackaged ? 'emerald' : 'blue'}>
                    {appInfo.isPackaged ? '正式版' : '开发版'}
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription className="mt-1">
                轻量本地 HTML 微工具工作台 · Apple Silicon ({appInfo?.arch ?? 'arm64'})
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          {/* Vault location */}
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-foreground">本地数据目录（Vault）</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => void window.marsApi.vault.openDir()}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                打开目录
              </Button>
            </div>
            <p className="break-all font-mono text-[11px] text-muted-foreground">
              {appInfo?.vaultDir}
            </p>
            <p className="text-[11px] text-muted-foreground">
              程序本体与数据完全分离，后续覆盖安装新版 Mars.app 不会丢失任何工具与配置。
            </p>
          </div>

          <Separator />

          {/* Update checker */}
          <form onSubmit={handleSaveAndCheck} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="font-medium text-foreground">版本更新源（可选）</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                disabled={checking || savingUrl}
                onClick={() => void handleCheckOnly()}
              >
                <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
                {checking ? '检查中...' : '立即检查更新'}
              </Button>
            </div>

            <div className="flex gap-2">
              <Input
                value={feedUrl}
                onChange={(e) => setFeedUrl(e.target.value)}
                placeholder="GitHub Releases API 或自定义 latest.json 地址"
                className="h-8 text-xs font-mono"
              />
              <Button type="submit" size="sm" variant="secondary" disabled={savingUrl}>
                保存
              </Button>
            </div>

            {updateResult?.status === 'update-available' && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="min-w-0">
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                    发现新版本 v{updateResult.latestVersion}
                  </div>
                  {updateResult.releaseNotes && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                      {updateResult.releaseNotes}
                    </p>
                  )}
                </div>
                {updateResult.downloadUrl && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void window.marsApi.app.openUrl(updateResult.downloadUrl!)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    下载新版
                  </Button>
                )}
              </div>
            )}

            {updateResult?.status === 'up-to-date' && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>当前已是最新版本（v{updateResult.currentVersion}）</span>
              </div>
            )}

            {updateResult?.status === 'error' && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-destructive">
                {updateResult.message}
              </div>
            )}

            {(!updateResult || updateResult.status === 'unconfigured') && (
              <p className="text-[11px] text-muted-foreground">
                本地自用升级：在源码目录执行{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono">pnpm install:local</code>{' '}
                即可一键编译并替换本地 <code className="rounded bg-muted px-1 py-0.5 font-mono">/Applications/Mars.app</code>。
              </p>
            )}
          </form>

          {/* Sharing tip */}
          <div className="rounded-xl border border-border bg-card p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
              <span>分发给其他 macOS 用户提示</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              由于当前未使用 Apple Developer 证书公证，其他用户收到{' '}
              <code className="rounded bg-muted px-1 py-0.5 font-mono">.dmg</code> 拖入「应用程序」后，若系统提示无法打开，在终端执行一次：
              <code className="mt-1 block rounded bg-muted px-2 py-1 font-mono text-foreground select-text">
                xattr -cr /Applications/Mars.app
              </code>
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
