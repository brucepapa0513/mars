import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VaultService } from '../vault';

describe('VaultService', () => {
  let tmpRoot: string;
  let vaultDir: string;
  let userSrcDir: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mars-vault-test-'));
    vaultDir = path.join(tmpRoot, 'vault');
    userSrcDir = path.join(tmpRoot, 'user-src');
    fs.mkdirSync(userSrcDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('seeds starter item once and does not re-seed after deletion', () => {
    const vault = new VaultService(vaultDir);
    vault.ensureInitialized();

    const items = vault.listItems();
    expect(items).toHaveLength(1);
    expect(items[0].storageMode).toBe('managed');
    expect(items[0].id).toBe(items[0].id.toLowerCase());

    vault.deleteItem(items[0].id);
    expect(vault.listItems()).toHaveLength(0);

    // Re-open vault on same directory
    const vaultReopened = new VaultService(vaultDir);
    vaultReopened.ensureInitialized();
    expect(vaultReopened.listItems()).toHaveLength(0);
  });

  it('imports pasted HTML as managed item and extracts title', () => {
    const vault = new VaultService(vaultDir);
    const created = vault.importFromPaste({
      html: '<html><head><title>Paste Calc</title></head><body>Hi</body></html>',
      tags: ['math', 'math', ' tool ']
    });

    expect(created.title).toBe('Paste Calc');
    expect(created.storageMode).toBe('managed');
    expect(created.tags).toEqual(['math', 'tool']);

    const entry = vault.getItemRootAndEntry(created.id);
    expect(entry?.exists).toBe(true);
    expect(fs.readFileSync(entry!.entryFullPath, 'utf8')).toContain('Paste Calc');
  });

  it('copies managed file/directory into vault and cleans up on delete', () => {
    const vault = new VaultService(vaultDir);
    const dirTool = path.join(userSrcDir, 'my-tool');
    fs.mkdirSync(path.join(dirTool, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(dirTool, 'index.html'), '<title>Dir Tool</title>', 'utf8');
    fs.writeFileSync(path.join(dirTool, 'assets', 'main.js'), 'console.log(1);', 'utf8');

    const item = vault.importFromPath({
      sourcePath: dirTool,
      storageMode: 'managed'
    });

    const entry = vault.getItemRootAndEntry(item.id);
    expect(entry?.exists).toBe(true);
    expect(fs.existsSync(path.join(entry!.rootDir, 'assets', 'main.js'))).toBe(true);

    const copiedRoot = entry!.rootDir;
    vault.deleteItem(item.id);
    expect(fs.existsSync(copiedRoot)).toBe(false);
    // Original folder remains intact
    expect(fs.existsSync(path.join(dirTool, 'index.html'))).toBe(true);
  });

  it('links external file/directory without copying and never deletes user files', () => {
    const vault = new VaultService(vaultDir);
    const singleFile = path.join(userSrcDir, 'live-tool.html');
    fs.writeFileSync(singleFile, '<title>Live Tool</title>', 'utf8');

    const item = vault.importFromPath({
      sourcePath: singleFile,
      storageMode: 'linked'
    });

    expect(item.storageMode).toBe('linked');
    expect(item.sourcePath).toBe(path.resolve(singleFile));
    expect(fs.existsSync(path.join(vault.itemsDir, item.id))).toBe(false);

    const entry = vault.getItemRootAndEntry(item.id);
    expect(entry?.exists).toBe(true);
    expect(entry?.entryFile).toBe('live-tool.html');
    expect(entry?.entryFullPath).toBe(path.resolve(singleFile));

    vault.deleteItem(item.id);
    expect(fs.existsSync(singleFile)).toBe(true);
  });

  it('rejects non-HTML files and folders without HTML entry', () => {
    const vault = new VaultService(vaultDir);
    const txtFile = path.join(userSrcDir, 'notes.txt');
    fs.writeFileSync(txtFile, 'hello', 'utf8');

    const emptyDir = path.join(userSrcDir, 'empty-dir');
    fs.mkdirSync(emptyDir);

    expect(vault.inspectPath(txtFile).valid).toBe(false);
    expect(vault.inspectPath(emptyDir).valid).toBe(false);

    const fallbackDir = path.join(userSrcDir, 'fallback-dir');
    fs.mkdirSync(fallbackDir);
    fs.writeFileSync(path.join(fallbackDir, 'demo.html'), '<title>Fallback</title>', 'utf8');

    const inspected = vault.inspectPath(fallbackDir);
    expect(inspected.valid).toBe(true);
    expect(inspected.entryFile).toBe('demo.html');
    expect(inspected.suggestedTitle).toBe('Fallback');
  });

  it('creates a backup when migrating older schema versions', () => {
    fs.mkdirSync(vaultDir, { recursive: true });
    const legacyIndex = {
      version: 0,
      theme: 'dark',
      welcomeSeeded: true,
      items: [
        {
          id: 'legacy-1',
          title: 'Legacy Tool',
          description: '',
          kind: 'html-tool',
          icon: '🔧',
          tags: [],
          storageMode: 'managed',
          isDirectory: false,
          entryFile: 'index.html',
          pinned: false,
          createdAt: 1000,
          updatedAt: 1000
        }
      ]
    };
    fs.writeFileSync(path.join(vaultDir, 'index.json'), JSON.stringify(legacyIndex), 'utf8');

    const vault = new VaultService(vaultDir);
    vault.ensureInitialized();

    expect(fs.existsSync(path.join(vaultDir, 'index.v0.bak.json'))).toBe(true);
    const items = vault.listItems();
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('Legacy Tool');

    const migratedRaw = JSON.parse(
      fs.readFileSync(path.join(vaultDir, 'index.json'), 'utf8')
    ) as { version: number; updateFeedUrl: string };
    expect(migratedRaw.version).toBe(1);
    expect(migratedRaw.updateFeedUrl).toBe('');
  });
});
