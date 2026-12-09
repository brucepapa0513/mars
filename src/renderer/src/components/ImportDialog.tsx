import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ClipboardPaste,
  FileCode2,
  FolderUp,
  HardDrive,
  Link2
} from 'lucide-react';
import type { InspectPathResult, StorageMode } from '@shared/types';
import { cn } from '@renderer/lib/utils';
import { useMarsStore, type ImportTab } from '@renderer/stores/useMarsStore';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from './ui/dialog';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Textarea } from './ui/textarea';

const EMOJI_PRESETS = ['⚡', '🧰', '✨', '🎨', '🔧', '📊', '🧪', '📝', '🔍', '🚀'];

function extractTitleQuick(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match?.[1]?.replace(/\s+/g, ' ').trim() ?? '';
}

function parseTagInput(raw: string): string[] {
  return raw
    .split(/[,，\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function ImportDialog() {
  const open = useMarsStore((s) => s.importDialogOpen);
  const initialTab = useMarsStore((s) => s.importDialogTab);
  const pendingDropPath = useMarsStore((s) => s.pendingDropPath);
  const closeImportDialog = useMarsStore((s) => s.closeImportDialog);
  const importFile = useMarsStore((s) => s.importFile);
  const importPaste = useMarsStore((s) => s.importPaste);
  const openItem = useMarsStore((s) => s.openItem);

  const [tab, setTab] = useState<ImportTab>(initialTab);
  const [storageMode, setStorageMode] = useState<StorageMode>('managed');
  const [inspected, setInspected] = useState<InspectPathResult | null>(null);
  const [htmlCode, setHtmlCode] = useState<string>('');

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [icon, setIcon] = useState<string>('🧰');
  const [tagsRaw, setTagsRaw] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const inspectAndPopulate = useCallback(async (targetPath: string) => {
    setErrorMsg('');
    const result = await window.marsApi.items.inspectPath(targetPath);
    setInspected(result);
    if (result.valid) {
      setTitle(result.suggestedTitle);
      setDescription(result.suggestedDescription);
    } else {
      setErrorMsg(result.error || '路径无效');
    }
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    setTab(initialTab);
    setStorageMode('managed');
    setInspected(null);
    setHtmlCode('');
    setTitle('');
    setDescription('');
    setIcon(initialTab === 'paste' ? '✨' : '🧰');
    setTagsRaw('');
    setErrorMsg('');

    if (pendingDropPath) {
      setTab('file');
      void inspectAndPopulate(pendingDropPath);
    }
  }, [open, initialTab, pendingDropPath, inspectAndPopulate]);

  const handlePick = async (mode: 'file' | 'directory') => {
    const picked = await window.marsApi.items.pickFile(mode);
    if (picked) {
      await inspectAndPopulate(picked);
    }
  };

  const handleHtmlChange = (value: string) => {
    setHtmlCode(value);
    setErrorMsg('');
    if (!title.trim()) {
      const extracted = extractTitleQuick(value);
      if (extracted) {
        setTitle(extracted);
      }
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        handleHtmlChange(text);
      }
    } catch {
      setErrorMsg('无法读取剪贴板，请直接在下方输入框内 ⌘V 粘贴。');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const tags = parseTagInput(tagsRaw);
      if (tab === 'file') {
        if (!inspected || !inspected.valid) {
          setErrorMsg('请先选择有效的 HTML 文件或包含 index.html 的文件夹');
          setSubmitting(false);
          return;
        }
        const created = await importFile({
          sourcePath: inspected.sourcePath,
          storageMode,
          title: title.trim() || undefined,
          description: description.trim(),
          icon,
          tags
        });
        closeImportDialog();
        void openItem(created.id);
      } else {
        if (!htmlCode.trim()) {
          setErrorMsg('请粘贴 HTML 代码内容');
          setSubmitting(false);
          return;
        }
        const created = await importPaste({
          html: htmlCode,
          title: title.trim() || undefined,
          description: description.trim(),
          icon,
          tags
        });
        closeImportDialog();
        void openItem(created.id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '导入失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeImportDialog()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>添加 HTML 小工具</DialogTitle>
          <DialogDescription>
            支持导入单文件、前端构建目录（托管或软链监听），或直接粘贴 AI 生成的 HTML 代码。
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as ImportTab)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="file" className="gap-1.5">
                <FolderUp className="h-3.5 w-3.5" />
                导入文件 / 文件夹
              </TabsTrigger>
              <TabsTrigger value="paste" className="gap-1.5">
                <ClipboardPaste className="h-3.5 w-3.5" />
                粘贴 HTML 代码
              </TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="space-y-4">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => void handlePick('file')}
                >
                  <FileCode2 className="h-4 w-4" />
                  选择 HTML 文件
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => void handlePick('directory')}
                >
                  <FolderUp className="h-4 w-4" />
                  选择项目文件夹
                </Button>
              </div>

              {inspected && (
                <div
                  className={cn(
                    'rounded-lg border px-3 py-2.5 text-xs',
                    inspected.valid
                      ? 'border-border bg-muted/40'
                      : 'border-destructive/40 bg-destructive/10 text-destructive'
                  )}
                >
                  <div className="font-medium break-all">{inspected.sourcePath}</div>
                  {inspected.valid ? (
                    <div className="mt-1 text-muted-foreground">
                      入口文件：{inspected.entryFile}（
                      {inspected.isDirectory ? '多文件目录' : '单文件'}）
                    </div>
                  ) : (
                    <div className="mt-1">{inspected.error}</div>
                  )}
                </div>
              )}

              {/* Storage mode selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">存储模式</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStorageMode('managed')}
                    className={cn(
                      'flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer',
                      storageMode === 'managed'
                        ? 'border-primary bg-accent/60'
                        : 'border-border hover:bg-accent/30'
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <HardDrive className="h-3.5 w-3.5" />
                      托管拷贝（默认）
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                      复制到 Mars 本地库，原文件移动或删除不影响运行。
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStorageMode('linked')}
                    className={cn(
                      'flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer',
                      storageMode === 'linked'
                        ? 'border-emerald-500/70 bg-emerald-500/10'
                        : 'border-border hover:bg-accent/30'
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Link2 className="h-3.5 w-3.5 text-emerald-500" />
                      软链监听
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                      不复制文件，IDE 中改完保存即自动热刷新预览。
                    </p>
                  </button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="paste" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">HTML 源码</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => void handlePasteClipboard()}
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  从剪贴板粘贴
                </Button>
              </div>
              <Textarea
                value={htmlCode}
                onChange={(e) => handleHtmlChange(e.target.value)}
                placeholder="<!DOCTYPE html>&#10;<html>...</html>"
                className="h-36 font-mono text-xs"
              />
            </TabsContent>
          </Tabs>

          {/* Shared metadata fields */}
          <div className="grid grid-cols-[auto_1fr] gap-3 items-end">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">图标</label>
              <div className="flex items-center gap-1">
                <Input
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="h-9 w-12 text-center text-base"
                  maxLength={4}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">名称</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="自动从 HTML <title> 提取，或手动填写"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {EMOJI_PRESETS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setIcon(emoji)}
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-md border text-sm transition-colors cursor-pointer',
                  icon === emoji
                    ? 'border-primary bg-accent'
                    : 'border-transparent hover:bg-accent/60'
                )}
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">简介（可选）</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="简短描述这个工具的用途..."
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">标签（可选，逗号或空格分隔）</label>
            <Input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="例如：AI工具, 转换器, CSS"
            />
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeImportDialog}>
              取消
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? '导入中...' : '保存并打开'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
