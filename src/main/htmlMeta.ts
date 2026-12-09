import path from 'node:path';

export interface HtmlMetadata {
  title?: string;
  description?: string;
}

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' '
};

function decodeBasicEntities(input: string): string {
  return input.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/gi, (match) => {
    return ENTITY_MAP[match.toLowerCase()] ?? match;
  });
}

function normalizeText(input: string): string {
  return decodeBasicEntities(input).replace(/\s+/g, ' ').trim();
}

export function extractHtmlMetadata(html: string): HtmlMetadata {
  const result: HtmlMetadata = {};

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch?.[1]) {
    const cleaned = normalizeText(titleMatch[1]);
    if (cleaned) {
      result.title = cleaned;
    }
  }

  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const nameMatch = tag.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const metaName = (nameMatch?.[1] ?? nameMatch?.[2] ?? nameMatch?.[3] ?? '').toLowerCase();
    if (metaName !== 'description') {
      continue;
    }

    const contentMatch = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawContent = contentMatch?.[1] ?? contentMatch?.[2] ?? contentMatch?.[3];
    if (rawContent) {
      const cleaned = normalizeText(rawContent);
      if (cleaned) {
        result.description = cleaned;
        break;
      }
    }
  }

  return result;
}

export function resolveSafeFilePath(
  rootDir: string,
  requestPathname: string,
  defaultEntryFile: string
): string | null {
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(requestPathname);
  } catch {
    return null;
  }

  const stripped = decodedPath.replace(/^\/+/, '');
  const relPath = stripped.length === 0 ? defaultEntryFile : stripped;

  if (path.isAbsolute(relPath)) {
    return null;
  }

  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, relPath);

  if (resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep)) {
    return resolvedTarget;
  }

  return null;
}
