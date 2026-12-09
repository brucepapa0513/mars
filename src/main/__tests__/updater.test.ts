import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { checkForUpdates, compareVersions, parseUpdatePayload } from '../updater';
import { resolveVaultDir } from '../vaultPaths';

describe('compareVersions', () => {
  it('compares semantic version strings correctly', () => {
    expect(compareVersions('0.2.0', '0.1.0')).toBe(1);
    expect(compareVersions('0.10.0', '0.2.0')).toBe(1);
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
    expect(compareVersions('0.1.0', '0.1.1')).toBe(-1);
    expect(compareVersions('1.2.0-beta.1', '1.2.0')).toBe(0);
  });
});

describe('parseUpdatePayload', () => {
  it('parses custom latest.json payload', () => {
    const parsed = parseUpdatePayload({
      version: 'v0.2.0',
      releaseNotes: 'Added Markdown viewer',
      downloadUrl: 'https://example.com/Mars-0.2.0-arm64.dmg'
    });
    expect(parsed).toEqual({
      version: '0.2.0',
      notes: 'Added Markdown viewer',
      downloadUrl: 'https://example.com/Mars-0.2.0-arm64.dmg'
    });
  });

  it('parses GitHub Releases API payload and prefers arm64 dmg asset', () => {
    const parsed = parseUpdatePayload({
      tag_name: 'v0.3.0',
      body: 'Release notes here',
      html_url: 'https://github.com/org/mars/releases/tag/v0.3.0',
      assets: [
        {
          name: 'Mars-0.3.0-arm64.zip',
          browser_download_url: 'https://github.com/org/mars/releases/download/v0.3.0/Mars-0.3.0-arm64.zip'
        },
        {
          name: 'Mars-0.3.0-arm64.dmg',
          browser_download_url: 'https://github.com/org/mars/releases/download/v0.3.0/Mars-0.3.0-arm64.dmg'
        }
      ]
    });
    expect(parsed).toEqual({
      version: '0.3.0',
      notes: 'Release notes here',
      downloadUrl: 'https://github.com/org/mars/releases/download/v0.3.0/Mars-0.3.0-arm64.dmg'
    });
  });
});

describe('checkForUpdates', () => {
  it('returns unconfigured when feedUrl is empty', async () => {
    const result = await checkForUpdates('0.1.0', '');
    expect(result).toEqual({ status: 'unconfigured', currentVersion: '0.1.0' });
  });

  it('detects available update and up-to-date states', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        version: '0.2.0',
        notes: 'New features',
        downloadUrl: 'https://example.com/Mars-0.2.0-arm64.dmg'
      })
    }) as unknown as typeof fetch;

    const available = await checkForUpdates('0.1.0', 'https://example.com/latest.json', mockFetch);
    expect(available.status).toBe('update-available');
    expect(available.latestVersion).toBe('0.2.0');

    const upToDate = await checkForUpdates('0.2.0', 'https://example.com/latest.json', mockFetch);
    expect(upToDate.status).toBe('up-to-date');
  });

  it('handles HTTP errors cleanly', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404
    }) as unknown as typeof fetch;

    const res = await checkForUpdates('0.1.0', 'https://example.com/latest.json', mockFetch);
    expect(res.status).toBe('error');
    expect(res.message).toContain('404');
  });
});

describe('resolveVaultDir', () => {
  it('isolates packaged and dev vault directories and respects overrides', () => {
    const appData = path.resolve('/Users/demo/Library/Application Support');
    expect(resolveVaultDir(appData, true)).toBe(path.join(appData, 'Mars', 'vault'));
    expect(resolveVaultDir(appData, false)).toBe(path.join(appData, 'Mars-Dev', 'vault'));
    expect(resolveVaultDir(appData, true, '/tmp/custom-mars')).toBe(
      path.resolve('/tmp/custom-mars')
    );
  });
});
