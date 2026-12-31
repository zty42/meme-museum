# Funny Meme

纯静态 Meme GIF 展示画廊，基于 **Astro** 构建，部署于 **Cloudflare Workers（Static Assets）**，零数据库、零后端运行时。

## 特性

- **极简展墙风格**：无边框高留白 4 列沙龙网格，保持 GIF 原始宽高比不裁切，点击进入独立详情页 `/meme/<id>/`，支持下载、复制链接和同标签推荐。
- **首屏性能优化**：首屏默认加载自动生成的轻量 `.webp` 首帧封面 + 原生 `loading="lazy"`，悬停或点击时按需加载播放 `.gif`。
- **中英双语 & 跨语言搜索**：支持 `中 / EN` 实时切换；搜索框支持同时模糊检索中英文标题、中英文标签与 `keywords`（按 `/` 快捷聚焦）。
- **零数据库管理**：通过 Astro Content Collections + Zod Schema 在构建时校验 [src/data/memes.json](src/data/memes.json)，元数据不直接暴露为网络 JSON 请求，且同时兼容本地文件与外部图床 / R2 URL。

## 快速开始

```bash
# 安装依赖
pnpm install

# 生成静态 WebP 封面（增量模式）
pnpm run posters

# 启动本地开发服务器
pnpm run dev

# 类型检查与 Schema 校验
pnpm run check

# 生成封面并构建纯静态产物（./dist）
pnpm run build

# 使用 Wrangler 本地模拟 Cloudflare Workers 静态托管
pnpm run preview
```

## 添加新的 Meme GIF

1. 将 `.gif` 文件放入 `public/memes/`（例如 `public/memes/my-meme.gif`）。
2. 运行 `pnpm run posters`，脚本会自动提取第 0 帧生成 `public/memes/posters/my-meme.webp` 并打印图片宽高。
3. 在 `src/data/memes.json` 中新增一条记录（完整字段说明见 [AGENTS.md](AGENTS.md)）。

> `public/memes/posters/` 已加入 `.gitignore`，无需提交到 Git 仓库，构建时会自动重新生成。

## 部署到 Cloudflare Workers

在 Cloudflare 控制台绑定 GitHub 仓库即可自动构建部署，无需配置额外环境变量：

- **Build command**: `pnpm run build`
- **Deploy command**: `npx wrangler deploy`
