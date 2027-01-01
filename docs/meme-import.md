# Meme import guide

## `src/data/memes.json` Data Format

`src/data/memes.json` must be a JSON array of meme objects validated strictly by the Zod schema in `src/content.config.ts`.

### Schema Definition

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique slug identifier (non-empty, kebab-case recommended, e.g. `"friday-deploy"`). Used as the collection entry ID and DOM `data-id`. |
| `title` | `{ zh: string; en: string }` | Yes | Bilingual display title. Both `zh` and `en` must be non-empty strings. |
| `gif` | `string` | Yes | Path or URL to the animated GIF. Must start with `/` (e.g. `"/memes/foo.gif"`) or `http://` / `https://`. |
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

## Optional first step for X post links

When asked to import from X, limit the batch to the requested posts. Keep downloads and conversions in a fresh temporary directory per attachment.

1. Extract the handle and numeric post ID from the link. Request `https://api.fxtwitter.com/<handle>/status/<id>` with `curl -fsS`. Require `code: 200` and select entries in `tweet.media.all` with `type: "gif"`. If unavailable, report the issue and skip the post. Do not substitute a thumbnail or an ordinary video.
2. Download each selected HTTPS `url` from `video.twimg.com` with `curl -fsS -o input.mp4 "$url"`. X often serves GIFs as MP4. If the content is already a GIF, keep its original bytes. For MP4, use an available FFmpeg executable (a verified bundled binary also works) and [generate a palette](https://ffmpeg.org/ffmpeg-filters.html#palettegen) without forcing a new size or frame rate:

   ```bash
   ffmpeg -i input.mp4 -filter_complex 'split[a][b];[a]palettegen[p];[b][p]paletteuse' -loop 0 output.gif
   ```

3. Follow the workflow below using the temporary GIFs for duplicate checks and previews. Compare existing `source` links by post ID as well as file hashes, checking individual attachments for multi-GIF posts. Move only accepted GIFs into `public/memes/` at step 3. Set `source` to `https://x.com/<handle>/status/<id>` and use the local GIF path for `gif`.

## Agent workflow for “把新增的表情包入库”

Maintain `src/data/memes.json` directly. Process all new local GIFs unless the user specifies a narrower scope.

1. **Find new files.** Compare files directly under `public/memes/` (including untracked GIFs) with existing `gif` paths. Skip registered paths. Compare file hashes against registered local GIFs and within the batch. Skip exact duplicates, leave them on disk and report the matching paths. If nothing remains, report that and stop.
2. **Inspect each GIF locally.** Run `pnpm run preview-gif "public/memes/<filename>.gif"` for each file. If the current tool supports delegation and a subagent can view local images, use one read-only subagent per batch for visual review and metadata drafts. Respect the user's model settings. When model selection is available, prefer a low-cost vision model that can handle the task. Otherwise use the configured default if it supports images. Pass only the preview paths, relevant tag vocabulary and step 5 instructions. Request a brief action description, proposed ID, bilingual titles/tags, keywords and uncertainties per path. If no suitable subagent is available, inspect the previews directly. The main agent handles all file changes and validation.

   Read the 600×600 grid left to right, top to bottom. It samples nine evenly spaced frame indices including the first and last, repeating frames for short clips. Use this preview for visual input by default. If motion, timing or text is unclear, inspect additional frames or full-resolution crops locally. Never infer the joke from the filename or poster alone. If still unclear or unreadable, leave the file untouched, report it and continue. Keep previews in the system temp directory.
3. **Name the file.** Choose a short, descriptive English kebab-case ID. Check IDs, GIF paths and poster paths for collisions, including other new files. Rename only new local files to `public/memes/<id>.gif`, preserving their bytes. Never overwrite files or rename existing entries. Report any renames.
4. **Generate posters.** Run `pnpm run posters` once after naming the batch. Record the exact GIF dimensions from its output. For cached files, read the original GIF's first-frame dimensions with [Sharp metadata](https://sharp.pixelplumbing.com/api-input/#metadata). Verify each WebP exists. Use `/memes/<id>.gif` and `/memes/posters/<id>.webp` in JSON. For user-supplied remote GIFs, retain the URL, verify dimensions separately and omit `poster` unless a real preview URL is available.
5. **Write one entry per new GIF.** Follow the example above and preserve existing entries and formatting.
   - Write short, idiomatic Chinese and English titles that convey the same reaction or joke. Avoid literal translations that lose the meaning. Do not invent backstories, quotes or sources.
   - Reuse relevant tags from the collection in both languages. Cover the subject, action, emotion or chat situation. Reserve `keywords` for useful extra searches such as slang, synonyms and pinyin. Avoid repeating titles and tags there.
   - Use the local import date (`YYYY-MM-DD`) for `createdAt` unless the user supplies a date. Include `source` only when known.
6. **Verify and report.** Run `pnpm run test`, `pnpm run check` and `pnpm run build`. Review the diff and untracked files. Confirm each imported GIF maps to exactly one entry and no unrelated changes were made. Summarize additions, skipped files and validation results in Chinese. Keep generated posters out of Git. Commit, push or deploy only when requested.
