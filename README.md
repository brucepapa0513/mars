# Mars

轻量个人 HTML 微工具与本地资产工作台（Electron + React + shadcn/ui + Tailwind v4）。

## 开发启动

```bash
pnpm dev
```

开发模式数据保存在 `~/Library/Application Support/Mars-Dev/vault`，与正式安装版完全隔离，避免调试污染日常数据。

## 本地长期安装与一键升级（macOS arm64）

```bash
pnpm install:local
```

该脚本会自动编译打包 `dist/mac-arm64/Mars.app`，退出正在运行的旧版 Mars，并覆盖安装到 `/Applications/Mars.app`。

> 正式安装版的数据保存在 `~/Library/Application Support/Mars/vault`，覆盖安装或版本升级均**不会丢失**你的小工具、标签与置顶设置。

## 打包分发（生成 `.dmg` / `.zip`）

```bash
pnpm dist:mac
```

产物位于 `dist/Mars-<version>-arm64.dmg`。

### 其他 macOS 用户首次打开说明

由于当前构建未配置 Apple Developer 证书公证，其他用户收到 `.dmg` 并拖入「应用程序」后，若 macOS 提示「已损坏」或「无法验证开发者」，在终端执行一次解除隔离命令即可：

```bash
xattr -cr /Applications/Mars.app
```

## 应用内检查更新格式

点击侧边栏左下角版本号可配置更新源 URL，支持以下两种 JSON 格式：

1. **GitHub Releases API**：`https://api.github.com/repos/<owner>/<repo>/releases/latest`
2. **自定义 `latest.json`**：
   ```json
   {
     "version": "0.2.0",
     "releaseNotes": "新增 Markdown 与 PDF 阅读支持",
     "downloadUrl": "https://example.com/Mars-0.2.0-arm64.dmg"
   }
   ```
