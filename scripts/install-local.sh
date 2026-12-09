#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export ELECTRON_MIRROR="${ELECTRON_MIRROR:-https://npmmirror.com/mirrors/electron/}"
export ELECTRON_BUILDER_BINARIES_MIRROR="${ELECTRON_BUILDER_BINARIES_MIRROR:-https://npmmirror.com/mirrors/electron-builder-binaries/}"

echo "▶ Building Mars (arm64)..."
./node_modules/.bin/electron-vite build
./node_modules/.bin/electron-builder --mac --arm64 --dir

APP_SRC="$ROOT_DIR/dist/mac-arm64/Mars.app"
APP_DEST="/Applications/Mars.app"

if [ ! -d "$APP_SRC" ]; then
  echo "✕ Build artifact not found at $APP_SRC"
  exit 1
fi

if pgrep -x "Mars" >/dev/null 2>&1; then
  echo "▶ Quitting running Mars instance..."
  osascript -e 'tell application "Mars" to quit' || true
  for _ in $(seq 1 10); do
    if ! pgrep -x "Mars" >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done
  if pgrep -x "Mars" >/dev/null 2>&1; then
    pkill -x "Mars" || true
  fi
fi

echo "▶ Installing to $APP_DEST..."
rm -rf "$APP_DEST"
ditto "$APP_SRC" "$APP_DEST"

VERSION="$(node -p "require('./package.json').version")"
echo "✓ Mars v${VERSION} installed at $APP_DEST"
echo "  User data Vault: ~/Library/Application Support/Mars/vault"

if [ "${1:-}" != "--no-open" ]; then
  open -a "$APP_DEST"
fi
