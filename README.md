# Meme Museum

纯静态 Meme 动图博物馆画廊（GIF + MP4），基于 **Astro** 构建，部署于 **Cloudflare Workers（Static Assets）**，零数据库、零后端运行时。

## 特性

- **极简展墙风格**：无边框高留白 4 列沙龙网格，保持 GIF 原始宽高比不裁切；点击进入独立详情页 `/meme/<id>/`，支持下载 GIF、复制链接与同标签推荐。
- **三态深浅色模式**：支持 `跟随系统 / 亮色 / 暗色` 三态切换（Kubai duotone 图标），无白屏闪烁并自动记忆偏好。
- **默认英文 & 双语跨语言搜索**：默认英文界面，支持 `EN / 中` 实时切换；搜索框可同时模糊检索中英文标题、中英文标签与 `keywords`（按 `/` 快捷聚焦）。
- **首屏性能与缓存优化**：GIF 首屏默认加载自动生成的轻量 `.webp` 首帧封面 + 原生 `loading="lazy"`，悬停或点击时按需播放；MP4 条目（`video` 字段，可为外部直链）用 `<video preload="metadata" muted loop playsinline>` 悬停播放、详情页自动播放，文件体积远小于等效 GIF。通过 [public/_headers](public/_headers) 为静态资源配置长效缓存。
- **零数据库管理**：通过 Astro Content Collections + Zod Schema 在构建时校验 [src/data/memes.json](src/data/memes.json)，元数据不直接暴露为网络 JSON 请求，且同时兼容本地文件与外部图床 / R2 URL。

链接中的 `lang=en` 或 `lang=zh` 优先于本机偏好。只有手动切换语言才会修改偏好。

构建时会检查 ID 唯一性、本地图片是否可读及 GIF 格式和尺寸，并给本地图片链接附加内容版本号。ID 使用小写字母、数字和单连字符，日期使用 `YYYY-MM-DD`。外部图片保留原 URL，由图床管理缓存。

## 快速开始

```bash
# 安装依赖
pnpm install

# 生成静态 WebP 封面（增量模式）
pnpm run posters

# 启动本地开发服务器
pnpm run dev

# 回归测试（Node.js 22.6+）
pnpm test

# 类型检查与 Schema 校验
pnpm run check

# 生成封面并构建纯静态产物（./dist）
pnpm run build

# 使用 Wrangler 本地模拟 Cloudflare Workers 静态托管
pnpm run preview
```

## 添加新的 Meme 动图

1. 将 `.gif` 文件放入 `public/memes/`（例如 `public/memes/my-meme.gif`）。
2. 运行 `pnpm run posters`，脚本会自动提取第 0 帧生成 `public/memes/posters/my-meme.webp` 并打印图片宽高。
3. 在 `src/data/memes.json` 中新增一条记录（完整字段说明见 [AGENTS.md](AGENTS.md)）。MP4 条目改用 `video` 字段填本地路径或外部直链（与 `gif` 二选一），无需生成封面。

> `public/memes/posters/` 已加入 `.gitignore`，无需提交到 Git 仓库，构建时会自动重新生成。

## 部署到 Cloudflare Workers

在 Cloudflare 控制台绑定 GitHub 仓库即可自动构建部署，无需配置额外环境变量：

- **Build command**: `pnpm run build`
- **Deploy command**: `npx wrangler deploy`
