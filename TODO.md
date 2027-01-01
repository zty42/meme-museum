# TODO

## 已完成（v1 静态版）

- [x] 基于 Astro 5 搭建纯静态画廊站点，配置 Cloudflare Workers Static Assets 部署
- [x] 使用 Astro Content Collections + Zod Schema 管理 `src/data/memes.json`（零数据库，兼容本地路径与外部 URL）
- [x] MP4 / GIF 入库前本地抽帧，生成临时九宫格预览（`pnpm run preview-media`）
- [x] 静态 WebP 首帧封面增量生成脚本（`pnpm run posters`）+ 悬停按需播放 MP4 + `loading="lazy"`
- [x] 美术馆展墙风格 UI（悬浮顶部胶囊、`Meme Museum` 标题、无框沙龙网格）
- [x] 三态深浅色主题切换（跟随系统 / 亮色 / 暗色，Kubai duotone 图标）
- [x] 独立表情包详情页（`/meme/[id]`），支持下载 GIF、复制链接与相关推荐
- [x] 默认英文 + 双语切换（`EN / 中`）与跨语言模糊搜索（标题 / 标签 / 关键词）
- [x] 极简黑白 SVG Favicon 与 `public/_headers` 静态资源缓存策略
- [x] 搜索和详情跳转保留链接指定的语言
- [x] 构建校验重复 ID、日期、路径和本地 MP4 编码和尺寸，按资源内容更新缓存版本
- [x] 首页封面失败时使用视频，详情视频失败时保留封面和双语提示
- [x] 全部素材使用静音 MP4，按需在浏览器后台生成 GIF（最高 15 FPS），同页复用下载结果
- [x] 触屏首页按屏幕中心自动播放单张 MP4，离开后恢复封面，尊重减少动态效果设置

## 待办 / 计划中

- [ ] 持续扩充正式 Meme GIF 图库内容（`public/memes/` + `src/data/memes.json`）
- [ ] 当图库超过 50 张后：优化首屏前 4–8 张封面为 `loading="eager"`，并考虑 `content-visibility: auto` 或分页/无限滚动
- [ ] 移动端与窄屏细节打磨（顶部胶囊响应式宽度）
- [ ] SEO 与社交分享优化（Open Graph / Twitter Card 预览图、Sitemap）
- [ ] 绑定自定义域名并在 Cloudflare 开启防盗链（Hotlink Protection / WAF）

## 远期想法（v2 动态演进）

- [ ] 大体积 MP4 迁移至 Cloudflare R2 对象存储，减轻 Git 仓库体积
- [ ] 按需引入 Cloudflare D1，支持在线投稿、点赞/收藏或后台管理
