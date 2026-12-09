import path from 'node:path';

export function resolveVaultDir(
  appDataDir: string,
  isPackaged: boolean,
  overrideDir?: string
): string {
  const custom = overrideDir?.trim();
  if (custom) {
    return path.resolve(custom);
  }
  const appFolder = isPackaged ? 'Mars' : 'Mars-Dev';
  return path.join(appDataDir, appFolder, 'vault');
}
