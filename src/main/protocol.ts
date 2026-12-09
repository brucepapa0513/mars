import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { net, protocol } from 'electron';
import { resolveSafeFilePath } from './htmlMeta';
import type { VaultService } from './vault';

export function registerMarsScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'mars-app',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true
      }
    }
  ]);
}

export function setupMarsProtocol(vault: VaultService): void {
  protocol.handle('mars-app', async (request) => {
    let url: URL;
    try {
      url = new URL(request.url);
    } catch {
      return new Response('Bad Request', { status: 400 });
    }

    const itemId = url.hostname.toLowerCase();
    const resolvedItem = vault.getItemRootAndEntry(itemId);
    if (!resolvedItem || !resolvedItem.rootDir) {
      return new Response('Tool Not Found', { status: 404 });
    }

    const safeFilePath = resolveSafeFilePath(
      resolvedItem.rootDir,
      url.pathname,
      resolvedItem.entryFile
    );

    if (!safeFilePath) {
      return new Response('Forbidden', { status: 403 });
    }

    if (!fs.existsSync(safeFilePath)) {
      return new Response('File Not Found', { status: 404 });
    }

    try {
      const stat = fs.statSync(safeFilePath);
      if (stat.isDirectory()) {
        const indexInDir = resolveSafeFilePath(
          safeFilePath,
          '/',
          resolvedItem.entryFile
        );
        if (!indexInDir || !fs.existsSync(indexInDir)) {
          return new Response('Not Found', { status: 404 });
        }
        const response = await net.fetch(pathToFileURL(indexInDir).toString());
        return withNoStoreHeader(response);
      }

      const response = await net.fetch(pathToFileURL(safeFilePath).toString());
      return withNoStoreHeader(response);
    } catch {
      return new Response('Internal Server Error', { status: 500 });
    }
  });
}

function withNoStoreHeader(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
