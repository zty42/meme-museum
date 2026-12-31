# AGENTS.md

This file provides guidance for AI coding agents working on **Meme Museum** (`funny-meme`).

## Project Overview

- **Framework**: Astro 5 (`output: 'static'`, pure SSG, zero SSR adapter).
- **Deployment**: Cloudflare Workers Static Assets (`wrangler.jsonc` serving `./dist` with `not_found_handling: "404-page"`, static cache headers in `public/_headers`).
- **Data Storage**: Zero database. All meme metadata lives in `src/data/memes.json` and is loaded at build time via Astro Content Collections (`file()` loader in `src/content.config.ts`). `memes.json` is never copied to `dist/`.
- **Assets & Posters**: Animated GIFs live in `public/memes/*.gif` (or external HTTP/HTTPS URLs such as Cloudflare R2). Static first-frame WebP posters are generated into `public/memes/posters/*.webp` by `scripts/generate-posters.mjs` (incremental; gitignored; automatically executed as part of `pnpm run build`).
- **UI & Theme**: Minimalist museum-wall aesthetic (`#f0f0f0` light / `#111111` dark canvas, borderless floating top pill, dedicated detail pages at `src/pages/meme/[id].astro`). Default locale is English (`en`) with `EN / 中` bilingual toggle and cross-language search. Three-state theme toggle (`system` / `light` / `dark`) in `src/components/ThemeToggle.astro` using Kubai duotone icons, initialized before paint in `src/layouts/BaseLayout.astro`.

## Key Commands

```bash
pnpm run dev        # Start Astro dev server
pnpm run posters    # Incrementally generate WebP posters from public/memes/*.gif (pass --force to rebuild all)
pnpm run check      # Run astro check (validates TypeScript, Astro templates, and memes.json Zod schema)
pnpm run build      # Generate missing posters + build static site to ./dist
pnpm run preview    # Preview ./dist locally with Wrangler
```

> Tip: In sandboxed environments without write access to user preferences, prefix Astro commands with `ASTRO_TELEMETRY_DISABLED=1`.

## `src/data/memes.json` Data Format

`src/data/memes.json` must be a JSON array of meme objects validated strictly by the Zod schema in `src/content.config.ts`.

### Schema Definition

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique slug identifier (non-empty, kebab-case recommended, e.g. `"friday-deploy"`). Used as the collection entry ID and DOM `data-id`. |
| `title` | `{ zh: string; en: string }` | Yes | Bilingual display title. Both `zh` and `en` must be non-empty strings. |
| `gif` | `string` | One of `gif`/`video` | Path or URL to the animated GIF. Must start with `/` (e.g. `"/memes/foo.gif"`) or `http://` / `https://`. |
| `video` | `string` | One of `gif`/`video` | Path or URL to an MP4 (e.g. an external `https://video.twimg.com/...mp4` direct link). Rendered as `<video preload="metadata" muted loop playsinline>`, hover to play on cards, autoplay on detail pages. Exactly one of `gif` or `video` is required (schema-enforced). |
| `poster` | `string` | No | Path or URL to the static preview image (typically `"/memes/posters/<id>.webp"`). Must start with `/` or `http(s)://`. If omitted, the card gracefully loads `gif` directly. |
| `width` | `number` | Yes | Natural pixel width of the GIF (positive integer). Used for aspect-ratio reservation and museum-salon proportional sizing. |
| `height` | `number` | Yes | Natural pixel height of the GIF (positive integer). |
| `tags` | `{ zh: string[]; en: string[] }` | Yes | Bilingual tags displayed in the detail sidebar and indexed for cross-language search. Each array defaults to `[]`; every tag must be a non-empty string. Do not include a leading `#` (the UI prepends `#`). |
| `keywords` | `string[]` | No | Additional hidden search aliases (e.g. pinyin, slang, synonyms). Indexed for search, never displayed in the UI. Defaults to `[]`. |
| `source` | `string` | No | Optional internal/reference source note. |
| `createdAt` | `string` | No | ISO date string (`"YYYY-MM-DD"`). Used for descending sort order (`newest first`) and shown in the detail sidebar header. |

### Example Entry

```json
{
  "id": "cat-typing-fast",
  "title": {
    "zh": "凌晨两点疯狂敲代码",
    "en": "2 AM Cat Typing Furiously"
  },
  "gif": "/memes/cat-typing-fast.gif",
  "poster": "/memes/posters/cat-typing-fast.webp",
  "width": 480,
  "height": 360,
  "tags": {
    "zh": ["程序员", "猫猫", "加班", "键盘"],
    "en": ["dev", "cat", "coding", "overtime"]
  },
  "keywords": ["typing", "keyboard", "jiaban", "maomao"],
  "createdAt": "2026-12-26"
}
```

### Adding a New Meme Checklist

1. Place the GIF in `public/memes/<id>.gif` (or use an external `https://` URL).
2. Run `pnpm run posters` to generate `public/memes/posters/<id>.webp` and read the exact `width` and `height` printed by the script.
3. Add the entry to `src/data/memes.json` following the schema above.
4. Run `pnpm run check` to verify Zod schema validation passes with zero errors.

## Architectural & UI Conventions

- **No categories**: Only flat bilingual `tags` (`tags.zh` / `tags.en`) are used. Do not reintroduce a separate category taxonomy unless requested.
- **Default language**: English (`en`) is the default locale. Keep default URLs clean (`/` and `/meme/<id>/`) and only append `?lang=zh` when Chinese is selected.
- **Design tokens & theming**: Define all light/dark colors, fonts, radii, and easing curves in `src/styles/tokens.css` (`:root` and `:root[data-theme="dark"]`). Avoid hardcoded hex colors outside `tokens.css`.
- **Cross-language search**: `MemeCard.astro` pre-computes `data-search` from `title.zh`, `title.en`, `tags.zh`, `tags.en`, and `keywords` so users can search in either language regardless of active UI locale.
- **Validation**: Always run `pnpm run check` and `pnpm run build` after editing components, styles, or `memes.json`.
- **Task tracking**: Keep `TODO.md` up to date when completing planned items or adding new backlog tasks.

## Git Commit Conventions

- **Co-author attribution**: Multiple AI agents may collaborate on this repository. Whenever an AI agent creates a git commit, it should append a `Co-authored-by` trailer using **its own agent name and email** (do not hardcode another agent's identity), separated by a blank line at the end of the commit message. For example:
  - `Co-authored-by: Antigravity <antigravity@google.com>`
  - `Co-authored-by: Codex <codex@openai.com>`
  - `Co-authored-by: Claude <noreply@anthropic.com>`
