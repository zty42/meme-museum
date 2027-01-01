# Meme Museum

纯静态 Meme GIF 博物馆画廊，基于 **Astro** 构建，部署于 **Cloudflare Workers（Static Assets）**，零数据库、零后端运行时。

## 特性

- **极简展墙风格**：无边框高留白 4 列沙龙网格，保持视频原始宽高比不裁切；点击进入独立详情页 `/meme/<id>/`，支持下载 GIF、复制链接与同标签推荐。
- **三态深浅色模式**：支持 `跟随系统 / 亮色 / 暗色` 三态切换（Kubai duotone 图标），无白屏闪烁并自动记忆偏好。
- **默认英文 & 双语跨语言搜索**：默认英文界面，支持 `EN / 中` 实时切换；搜索框可同时模糊检索中英文标题、中英文标签与 `keywords`（按 `/` 快捷聚焦）。
- **首屏性能与缓存优化**：首屏默认加载自动生成的轻量 `.webp` 首帧封面 + 原生 `loading="lazy"`，桌面端悬停或键盘聚焦播放，触屏首页自动播放最靠近屏幕中心的一张，开启「减少动态效果」时关闭自动预览；通过 [public/_headers](public/_headers) 为静态资源配置长效缓存。
- **零数据库管理**：通过 Astro Content Collections + Zod Schema 在构建时校验 [src/data/memes.json](src/data/memes.json)，元数据不直接暴露为网络 JSON 请求，且同时兼容本地文件与外部图床 / R2 URL。

链接中的 `lang=en` 或 `lang=zh` 优先于本机偏好。只有手动切换语言才会修改偏好。

构建时会检查 ID 唯一性、封面可读性、本地 MP4 的编码和尺寸，并给本地资源链接附加内容版本号。ID 使用小写字母、数字和单连字符，日期使用 `YYYY-MM-DD`。外部视频保留原 URL，需支持跨域读取和按范围请求。

## 快速开始

```bash
# 安装依赖
pnpm install

# 生成静态 WebP 封面（增量模式）
pnpm run posters

# 启动本地开发服务器
pnpm run dev

# 回归测试（Node.js 22.12+）
pnpm test

# 类型检查与 Schema 校验
pnpm run check

# 生成封面并构建纯静态产物（./dist）
pnpm run build

# 使用 Wrangler 本地模拟 Cloudflare Workers 静态托管
pnpm run preview
```

## 添加表情包

1. 可直接给 Agent 提供 X 推文链接、MP4 或 GIF，按[入库指南](docs/meme-import.md)查重。手动入库时，将无声 H.264（yuv420p）视频放在 `public/memes/<id>.mp4`，原始 GIF 放在站点目录之外。
2. 运行 `pnpm run preview-media public/memes/<id>.mp4` 查看九宫格，运行 `pnpm run posters` 生成 WebP 封面。封面无需提交，开发和构建时会自动补齐。
3. 更新 `src/data/memes.json` 中的 `video`、`poster`、尺寸和双语信息，再运行测试、检查和构建。

构建使用 [FFmpeg](https://github.com/kribblo/node-ffmpeg-installer) 提取首帧、[FFprobe](https://github.com/SavageCore/node-ffprobe-installer) 读取时间戳，均随开发依赖安装。将原始 GIF 转成 MP4 的入库命令另需支持 libx264 的新版 FFmpeg。

## 下载 GIF

详情页循环播放 MP4。首次点击下载时，浏览器通过 Canvas 抽帧，由 [Web Worker](https://vite.dev/guide/features.html#web-workers) 和 [gifenc](https://github.com/mattdesl/gifenc) 在本地编码。GIF 保留原尺寸和时长，最高 15 FPS，同页再次下载复用结果。GIF 的调色板和时间精度有限，生成结果可能与原始 GIF 有细微差异。大尺寸或较长视频会增加设备的编码时间和内存占用。

## 部署到 Cloudflare Workers

在 Cloudflare 控制台绑定 GitHub 仓库即可自动构建部署，无需配置额外环境变量：

- **Build command**: `pnpm run build`
- **Deploy command**: `npx wrangler deploy`
