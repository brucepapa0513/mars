import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ImportFileInput,
  ImportPasteInput,
  InspectPathResult,
  MarsItem,
  ThemeMode,
  UpdateItemInput
} from '../shared/types';
import { extractHtmlMetadata } from './htmlMeta';

export const CURRENT_SCHEMA_VERSION = 1;

interface VaultIndex {
  version: number;
  theme: ThemeMode;
  welcomeSeeded: boolean;
  updateFeedUrl: string;
  items: MarsItem[];
}

const STARTER_HTML_TOOL = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>JSON 格式化与校验器</title>
  <meta name="description" content="Mars 内置示例微工具：快速格式化、压缩与校验 JSON 数据，自动适配暗色/浅色主题。" />
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f8fafc;
      --panel: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --accent: #2563eb;
      --accent-hover: #1d4ed8;
      --ok: #059669;
      --err: #dc2626;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0f1115;
        --panel: #161920;
        --border: #262b36;
        --text: #e2e8f0;
        --muted: #94a3b8;
        --accent: #3b82f6;
        --accent-hover: #60a5fa;
        --ok: #34d399;
        --err: #f87171;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif;
      background: var(--bg);
      color: var(--text);
      height: 100vh;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
    .actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    button {
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--text);
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    button.primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
    button.primary:hover { background: var(--accent-hover); }
    button:hover:not(.primary) { border-color: var(--muted); }
    .grid {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      min-height: 0;
    }
    textarea {
      width: 100%;
      height: 100%;
      resize: none;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--panel);
      color: var(--text);
      padding: 14px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 13px;
      line-height: 1.5;
      outline: none;
    }
    textarea:focus { border-color: var(--accent); }
    .status {
      font-size: 12px;
      color: var(--muted);
    }
    .status.ok { color: var(--ok); }
    .status.err { color: var(--err); }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>JSON 格式化与校验器</h1>
      <div id="status" class="status">输入或粘贴 JSON 开始校验</div>
    </div>
    <div class="actions">
      <button class="primary" onclick="formatJson(2)">格式化 (2空格)</button>
      <button onclick="formatJson(0)">压缩单行</button>
      <button onclick="copyOutput()">复制结果</button>
      <button onclick="loadSample()">示例</button>
    </div>
  </header>
  <div class="grid">
    <textarea id="input" placeholder="在此粘贴原始 JSON..."></textarea>
    <textarea id="output" readonly placeholder="格式化输出将显示在这里..."></textarea>
  </div>
  <script>
    const inputEl = document.getElementById('input');
    const outputEl = document.getElementById('output');
    const statusEl = document.getElementById('status');

    function setStatus(msg, type = '') {
      statusEl.textContent = msg;
      statusEl.className = 'status ' + type;
    }

    function formatJson(indent) {
      const raw = inputEl.value.trim();
      if (!raw) {
        outputEl.value = '';
        setStatus('请输入 JSON 内容', '');
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        outputEl.value = indent > 0 ? JSON.stringify(parsed, null, indent) : JSON.stringify(parsed);
        const keys = Array.isArray(parsed) ? \`数组 (\${parsed.length} 项)\` : \`对象 (\${Object.keys(parsed).length} 个键)\`;
        setStatus(\`✓ 校验通过 · \${keys}\`, 'ok');
      } catch (e) {
        setStatus(\`✕ 语法错误: \${e.message}\`, 'err');
      }
    }

    async function copyOutput() {
      if (!outputEl.value) return;
      await navigator.clipboard.writeText(outputEl.value);
      setStatus('✓ 已复制到剪贴板', 'ok');
    }

    function loadSample() {
      inputEl.value = JSON.stringify({
        app: 'Mars',
        mode: 'local-first',
        features: ['html-tools', 'linked-hot-reload', 'dark-mode']
      });
      formatJson(2);
    }

    inputEl.addEventListener('input', () => formatJson(2));
    loadSample();
  </script>
</body>
</html>
`;

function isHtmlFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith('.html') || lower.endsWith('.htm');
}

export class VaultService {
  readonly vaultDir: string;
  readonly itemsDir: string;
  readonly indexPath: string;
  private initialized = false;

  constructor(vaultDir: string) {
    this.vaultDir = path.resolve(vaultDir);
    this.itemsDir = path.join(this.vaultDir, 'items');
    this.indexPath = path.join(this.vaultDir, 'index.json');
  }

  ensureInitialized(): void {
    if (this.initialized && fs.existsSync(this.indexPath)) {
      return;
    }

    fs.mkdirSync(this.itemsDir, { recursive: true });

    let index = this.readIndexRaw();
    if (!index) {
      index = {
        version: CURRENT_SCHEMA_VERSION,
        theme: 'system',
        welcomeSeeded: false,
        updateFeedUrl: '',
        items: []
      };
    }

    if (!index.welcomeSeeded && index.items.length === 0) {
      const starter = this.createStarterItem();
      index.items.push(starter);
      index.welcomeSeeded = true;
      this.writeIndex(index);
    } else if (!fs.existsSync(this.indexPath)) {
      this.writeIndex(index);
    }

    this.initialized = true;
  }

  private createStarterItem(): MarsItem {
    const id = crypto.randomUUID().toLowerCase();
    const itemDir = path.join(this.itemsDir, id);
    fs.mkdirSync(itemDir, { recursive: true });
    fs.writeFileSync(path.join(itemDir, 'index.html'), STARTER_HTML_TOOL, 'utf8');
    const now = Date.now();
    return {
      id,
      title: 'JSON 格式化与校验器',
      description: 'Mars 内置示例微工具：快速格式化、压缩与校验 JSON 数据，自动适配暗色/浅色主题。',
      kind: 'html-tool',
      icon: '⚡',
      tags: ['开发效率', 'JSON', '示例'],
      storageMode: 'managed',
      isDirectory: false,
      entryFile: 'index.html',
      pinned: true,
      createdAt: now,
      updatedAt: now
    };
  }

  private readIndexRaw(): VaultIndex | null {
    if (!fs.existsSync(this.indexPath)) {
      return null;
    }
    try {
      const raw = fs.readFileSync(this.indexPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<VaultIndex>;
      const rawVersion = typeof parsed.version === 'number' ? parsed.version : 0;

      const normalized: VaultIndex = {
        version: CURRENT_SCHEMA_VERSION,
        theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : 'system',
        welcomeSeeded: Boolean(parsed.welcomeSeeded),
        updateFeedUrl: typeof parsed.updateFeedUrl === 'string' ? parsed.updateFeedUrl : '',
        items: Array.isArray(parsed.items) ? parsed.items : []
      };

      if (rawVersion < CURRENT_SCHEMA_VERSION) {
        const backupPath = path.join(this.vaultDir, `index.v${rawVersion}.bak.json`);
        if (!fs.existsSync(backupPath)) {
          fs.writeFileSync(backupPath, raw, 'utf8');
        }
        this.writeIndex(normalized);
      }

      return normalized;
    } catch {
      return null;
    }
  }

  private readIndex(): VaultIndex {
    this.ensureInitialized();
    const index = this.readIndexRaw();
    if (!index) {
      return {
        version: CURRENT_SCHEMA_VERSION,
        theme: 'system',
        welcomeSeeded: true,
        updateFeedUrl: '',
        items: []
      };
    }
    return index;
  }

  private writeIndex(index: VaultIndex): void {
    fs.mkdirSync(this.vaultDir, { recursive: true });
    const tmpPath = `${this.indexPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(index, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.indexPath);
  }

  listItems(): MarsItem[] {
    const index = this.readIndex();
    return [...index.items].sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.updatedAt - a.updatedAt;
    });
  }

  getItem(id: string): MarsItem | undefined {
    const index = this.readIndex();
    return index.items.find((item) => item.id === id);
  }

  inspectPath(targetPath: string): InspectPathResult {
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) {
      return {
        valid: false,
        error: '路径不存在，请检查文件或文件夹是否被移动。',
        isDirectory: false,
        suggestedTitle: '',
        suggestedDescription: '',
        sourcePath: resolved
      };
    }

    const stat = fs.statSync(resolved);
    if (stat.isFile()) {
      const basename = path.basename(resolved);
      if (!isHtmlFilename(basename)) {
        return {
          valid: false,
          error: 'Phase 1 仅支持导入 .html 或 .htm 文件。',
          isDirectory: false,
          suggestedTitle: basename,
          suggestedDescription: '',
          sourcePath: resolved
        };
      }
      const html = fs.readFileSync(resolved, 'utf8');
      const meta = extractHtmlMetadata(html);
      const fallbackTitle = basename.replace(/\.(html?|HTML?)$/, '');
      return {
        valid: true,
        isDirectory: false,
        entryFile: basename,
        suggestedTitle: meta.title || fallbackTitle,
        suggestedDescription: meta.description || '',
        sourcePath: resolved
      };
    }

    if (stat.isDirectory()) {
      const entries = fs.readdirSync(resolved, { withFileTypes: true });
      const htmlFiles = entries
        .filter((entry) => entry.isFile() && isHtmlFilename(entry.name))
        .map((entry) => entry.name)
        .sort();

      const indexCandidate = htmlFiles.find((name) => name.toLowerCase() === 'index.html');
      const entryFile = indexCandidate ?? htmlFiles[0];

      if (!entryFile) {
        return {
          valid: false,
          error: '所选文件夹根目录下未找到 index.html 或其他 .html 入口文件。',
          isDirectory: true,
          suggestedTitle: path.basename(resolved),
          suggestedDescription: '',
          sourcePath: resolved
        };
      }

      const html = fs.readFileSync(path.join(resolved, entryFile), 'utf8');
      const meta = extractHtmlMetadata(html);
      return {
        valid: true,
        isDirectory: true,
        entryFile,
        suggestedTitle: meta.title || path.basename(resolved),
        suggestedDescription: meta.description || '',
        sourcePath: resolved
      };
    }

    return {
      valid: false,
      error: '不支持的路径类型。',
      isDirectory: false,
      suggestedTitle: '',
      suggestedDescription: '',
      sourcePath: resolved
    };
  }

  importFromPath(input: ImportFileInput): MarsItem {
    this.ensureInitialized();
    const inspected = this.inspectPath(input.sourcePath);
    if (!inspected.valid || !inspected.entryFile) {
      throw new Error(inspected.error || '无法导入无效的 HTML 路径');
    }

    const id = crypto.randomUUID().toLowerCase();
    const now = Date.now();
    const resolvedSource = inspected.sourcePath;

    if (input.storageMode === 'managed') {
      const destDir = path.join(this.itemsDir, id);
      fs.mkdirSync(destDir, { recursive: true });
      if (inspected.isDirectory) {
        fs.cpSync(resolvedSource, destDir, { recursive: true });
      } else {
        fs.copyFileSync(resolvedSource, path.join(destDir, inspected.entryFile));
      }
    }

    const title = input.title?.trim() || inspected.suggestedTitle || '未命名小工具';
    const description = input.description?.trim() ?? inspected.suggestedDescription;
    const tags = normalizeTags(input.tags);

    const item: MarsItem = {
      id,
      title,
      description,
      kind: 'html-tool',
      icon: input.icon?.trim() || '🧰',
      tags,
      storageMode: input.storageMode,
      isDirectory: inspected.isDirectory,
      entryFile: inspected.entryFile,
      sourcePath: input.storageMode === 'linked' ? resolvedSource : undefined,
      pinned: false,
      createdAt: now,
      updatedAt: now
    };

    const index = this.readIndex();
    index.items.push(item);
    this.writeIndex(index);
    return item;
  }

  importFromPaste(input: ImportPasteInput): MarsItem {
    this.ensureInitialized();
    const html = input.html;
    if (!html || !html.trim()) {
      throw new Error('HTML 内容不能为空');
    }

    const meta = extractHtmlMetadata(html);
    const id = crypto.randomUUID().toLowerCase();
    const destDir = path.join(this.itemsDir, id);
    fs.mkdirSync(destDir, { recursive: true });
    fs.writeFileSync(path.join(destDir, 'index.html'), html, 'utf8');

    const now = Date.now();
    const item: MarsItem = {
      id,
      title: input.title?.trim() || meta.title || '粘贴的 HTML 小工具',
      description: input.description?.trim() ?? meta.description ?? '',
      kind: 'html-tool',
      icon: input.icon?.trim() || '✨',
      tags: normalizeTags(input.tags),
      storageMode: 'managed',
      isDirectory: false,
      entryFile: 'index.html',
      pinned: false,
      createdAt: now,
      updatedAt: now
    };

    const index = this.readIndex();
    index.items.push(item);
    this.writeIndex(index);
    return item;
  }

  getItemRootAndEntry(id: string): {
    item: MarsItem;
    rootDir: string;
    entryFile: string;
    entryFullPath: string;
    exists: boolean;
  } | null {
    const item = this.getItem(id);
    if (!item) {
      return null;
    }

    if (item.storageMode === 'managed') {
      const rootDir = path.join(this.itemsDir, item.id);
      const entryFullPath = path.join(rootDir, item.entryFile);
      return {
        item,
        rootDir,
        entryFile: item.entryFile,
        entryFullPath,
        exists: fs.existsSync(entryFullPath)
      };
    }

    const sourcePath = item.sourcePath;
    if (!sourcePath) {
      return {
        item,
        rootDir: '',
        entryFile: item.entryFile,
        entryFullPath: '',
        exists: false
      };
    }

    if (item.isDirectory) {
      const rootDir = sourcePath;
      const entryFullPath = path.join(rootDir, item.entryFile);
      return {
        item,
        rootDir,
        entryFile: item.entryFile,
        entryFullPath,
        exists: fs.existsSync(entryFullPath)
      };
    }

    const rootDir = path.dirname(sourcePath);
    const entryFile = path.basename(sourcePath);
    return {
      item,
      rootDir,
      entryFile,
      entryFullPath: sourcePath,
      exists: fs.existsSync(sourcePath)
    };
  }

  updateItem(id: string, patch: UpdateItemInput): MarsItem {
    const index = this.readIndex();
    const target = index.items.find((item) => item.id === id);
    if (!target) {
      throw new Error('未找到目标小工具');
    }

    if (patch.title !== undefined) {
      const trimmed = patch.title.trim();
      if (trimmed) {
        target.title = trimmed;
      }
    }
    if (patch.description !== undefined) {
      target.description = patch.description.trim();
    }
    if (patch.icon !== undefined) {
      target.icon = patch.icon.trim() || target.icon;
    }
    if (patch.tags !== undefined) {
      target.tags = normalizeTags(patch.tags);
    }
    if (patch.pinned !== undefined) {
      target.pinned = patch.pinned;
    }

    target.updatedAt = Date.now();
    this.writeIndex(index);
    return target;
  }

  markOpened(id: string): MarsItem {
    const index = this.readIndex();
    const target = index.items.find((item) => item.id === id);
    if (!target) {
      throw new Error('未找到目标小工具');
    }
    target.lastOpenedAt = Date.now();
    this.writeIndex(index);
    return target;
  }

  deleteItem(id: string): void {
    const index = this.readIndex();
    const idx = index.items.findIndex((item) => item.id === id);
    if (idx === -1) {
      return;
    }

    const [removed] = index.items.splice(idx, 1);
    this.writeIndex(index);

    // Strictly delete vault copy ONLY when managed. Never delete linked user files!
    if (removed.storageMode === 'managed') {
      const managedDir = path.join(this.itemsDir, removed.id);
      if (fs.existsSync(managedDir)) {
        fs.rmSync(managedDir, { recursive: true, force: true });
      }
    }
  }

  getThemeMode(): ThemeMode {
    return this.readIndex().theme;
  }

  setThemeMode(mode: ThemeMode): void {
    const index = this.readIndex();
    index.theme = mode;
    this.writeIndex(index);
  }

  getUpdateFeedUrl(): string {
    return this.readIndex().updateFeedUrl;
  }

  setUpdateFeedUrl(url: string): void {
    const index = this.readIndex();
    index.updateFeedUrl = url.trim();
    this.writeIndex(index);
  }
}

function normalizeTags(tags?: string[]): string[] {
  if (!tags) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    const cleaned = tag.trim();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }
  return result;
}
