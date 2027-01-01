# AGENTS.md

This file provides guidance for AI coding agents working on **Meme Museum** (`funny-meme`).

## Project Overview

- **Framework**: Astro 5 (`output: 'static'`, pure SSG, zero SSR adapter).
- **Deployment**: Cloudflare Workers Static Assets (`wrangler.jsonc` serving `./dist` with `not_found_handling: "404-page"`, static cache headers in `public/_headers`).
- **Data Storage**: Zero database. All meme metadata lives in `src/data/memes.json` and is loaded at build time via Astro Content Collections (`file()` loader in `src/content.config.ts`). `memes.json` is never copied to `dist/`.
- **Assets & Posters**: Silent H.264 MP4s live in `public/memes/*.mp4` or on a CORS-enabled remote host. WebP posters are generated incrementally by `scripts/generate-posters.mjs` during dev/build and are gitignored. GIF downloads use a lazy browser worker capped at 15 FPS. Keep source GIFs outside `public/`.
- **UI & Theme**: Minimalist museum-wall aesthetic (`#f0f0f0` light / `#111111` dark canvas, borderless floating top pill, dedicated detail pages at `src/pages/meme/[id].astro`). Default locale is English (`en`) with `EN / 中` bilingual toggle and cross-language search. Three-state theme toggle (`system` / `light` / `dark`) in `src/components/ThemeToggle.astro` using Kubai duotone icons, initialized before paint in `src/layouts/BaseLayout.astro`.

## Key Commands

```bash
pnpm run dev        # Start Astro dev server
pnpm run preview-media <file.mp4|file.gif>  # Print the temporary path of a local 3×3 PNG preview
pnpm run posters    # Incrementally generate WebP posters from public/memes/*.mp4 (pass --force to rebuild all)
pnpm run check      # Run astro check (validates TypeScript, Astro templates, and memes.json Zod schema)
pnpm run build      # Generate missing posters + build static site to ./dist
pnpm run preview    # Preview ./dist locally with Wrangler
```

> Tip: In sandboxed environments without write access to user preferences, prefix Astro commands with `ASTRO_TELEMETRY_DISABLED=1`.

## Meme imports

Before adding, importing or organizing memes, or editing `src/data/memes.json`, read and follow [the meme import guide](docs/meme-import.md).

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
