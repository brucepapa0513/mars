import type { UpdateCheckResult } from '../shared/types';

export interface ParsedUpdatePayload {
  version: string;
  notes: string;
  downloadUrl: string;
}

function normalizeVersionParts(version: string): number[] {
  const cleaned = version.trim().replace(/^[vV]/, '').split('-')[0] ?? '';
  if (!cleaned) {
    return [0];
  }
  return cleaned.split('.').map((part) => {
    const num = Number.parseInt(part, 10);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  });
}

export function compareVersions(a: string, b: string): number {
  const partsA = normalizeVersionParts(a);
  const partsB = normalizeVersionParts(b);
  const maxLen = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < maxLen; i += 1) {
    const valA = partsA[i] ?? 0;
    const valB = partsB[i] ?? 0;
    if (valA > valB) {
      return 1;
    }
    if (valA < valB) {
      return -1;
    }
  }
  return 0;
}

export function parseUpdatePayload(data: unknown): ParsedUpdatePayload | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const record = data as Record<string, unknown>;

  // 1. Custom latest.json format: { version, notes?, releaseNotes?, downloadUrl }
  if (typeof record.version === 'string' && typeof record.downloadUrl === 'string') {
    return {
      version: record.version.trim().replace(/^[vV]/, ''),
      notes:
        typeof record.releaseNotes === 'string'
          ? record.releaseNotes
          : typeof record.notes === 'string'
            ? record.notes
            : '',
      downloadUrl: record.downloadUrl.trim()
    };
  }

  // 2. GitHub Releases API format: { tag_name, body?, html_url, assets? }
  if (typeof record.tag_name === 'string') {
    const assets = Array.isArray(record.assets) ? record.assets : [];
    let bestUrl = typeof record.html_url === 'string' ? record.html_url : '';

    const validAssets = assets.filter(
      (asset): asset is { name: string; browser_download_url: string } =>
        Boolean(
          asset &&
            typeof asset === 'object' &&
            typeof (asset as Record<string, unknown>).name === 'string' &&
            typeof (asset as Record<string, unknown>).browser_download_url === 'string'
        )
    );

    const arm64Dmg = validAssets.find(
      (a) => a.name.toLowerCase().includes('arm64') && a.name.toLowerCase().endsWith('.dmg')
    );
    const anyDmg = validAssets.find((a) => a.name.toLowerCase().endsWith('.dmg'));
    if (arm64Dmg) {
      bestUrl = arm64Dmg.browser_download_url;
    } else if (anyDmg) {
      bestUrl = anyDmg.browser_download_url;
    }

    if (!bestUrl) {
      return null;
    }

    return {
      version: record.tag_name.trim().replace(/^[vV]/, ''),
      notes: typeof record.body === 'string' ? record.body : '',
      downloadUrl: bestUrl
    };
  }

  return null;
}

export async function checkForUpdates(
  currentVersion: string,
  feedUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<UpdateCheckResult> {
  const trimmed = feedUrl.trim();
  if (!trimmed) {
    return {
      status: 'unconfigured',
      currentVersion
    };
  }

  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
    return {
      status: 'error',
      currentVersion,
      message: '更新源地址必须以 http:// 或 https:// 开头'
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetchImpl(trimmed, {
      headers: {
        Accept: 'application/vnd.github+json, application/json',
        'User-Agent': 'Mars-Desktop'
      },
      signal: controller.signal
    });

    if (!response.ok) {
      return {
        status: 'error',
        currentVersion,
        message: `更新检查失败（HTTP ${response.status}）`
      };
    }

    const json: unknown = await response.json();
    const parsed = parseUpdatePayload(json);
    if (!parsed) {
      return {
        status: 'error',
        currentVersion,
        message: '无法解析更新响应格式（需包含 version/downloadUrl 或 GitHub Release tag_name）'
      };
    }

    const cmp = compareVersions(parsed.version, currentVersion);
    if (cmp > 0) {
      return {
        status: 'update-available',
        currentVersion,
        latestVersion: parsed.version,
        releaseNotes: parsed.notes,
        downloadUrl: parsed.downloadUrl
      };
    }

    return {
      status: 'up-to-date',
      currentVersion,
      latestVersion: parsed.version,
      releaseNotes: parsed.notes,
      downloadUrl: parsed.downloadUrl
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion,
      message: err instanceof Error ? err.message : '网络请求失败'
    };
  } finally {
    clearTimeout(timeout);
  }
}
