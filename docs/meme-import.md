# Meme import guide

## `src/data/memes.json` Data Format

`src/data/memes.json` must be a JSON array of meme objects validated strictly by the Zod schema in `src/content.config.ts`.

### Schema Definition

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique slug identifier (non-empty, kebab-case recommended, e.g. `"friday-deploy"`). Used as the collection entry ID and DOM `data-id`. |
| `title` | `{ zh: string; en: string }` | Yes | Bilingual display title. Both `zh` and `en` must be non-empty strings. |
| `video` | `string` | Yes | Silent H.264 MP4 (yuv420p). Use `/memes/<id>.mp4` or a CORS-enabled HTTPS URL. |
| `fps` | `number` | Remote only | Source frame rate for remote videos. Omit for local files, whose timestamps are probed during the build. |
| `poster` | `string` | No | Path or URL to the static preview image (typically `"/memes/posters/<id>.webp"`). Must start with `/` or `http(s)://`. If omitted, cards load the video itself. |
| `width` | `number` | Yes | Natural pixel width of the video (positive integer). Used for aspect-ratio reservation and museum-salon proportional sizing. |
| `height` | `number` | Yes | Natural pixel height of the video (positive integer). |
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
  "video": "/memes/cat-typing-fast.mp4",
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

## Media policy

Store one silent MP4 per meme. WebP covers are generated locally and during builds. Keep GIFs outside `public/`: the browser creates them on download, preserving the source dimensions and duration, with a 15 FPS cap. Never apply that cap to the stored MP4.

## Optional first step for X post links

1. Limit the batch to requested posts. Extract the digits after `/status/` as a **string**. Compare with X/Twitter `source` IDs ignoring the handle, query and fragment. Process each ID once per batch.
2. Request `https://api.fxtwitter.com/<handle>/status/<id>` with `curl -fsS`. Require `code: 200` and inspect `tweet.media.all`. For a single GIF attachment with a matching post ID, report the existing entry and stop before downloading media. For multiple attachments, check each GIF individually. Skip unavailable posts and posts without a GIF. Never substitute a thumbnail or an ordinary video.
3. For each remaining `type: "gif"` attachment, use a fresh temporary directory. Validate the HTTPS URL and exact host `video.twimg.com`, then run `curl -fsS -o input.mp4 "$url"`. Check the actual format. Keep compatible MP4 bytes unchanged. For a real GIF use the conversion below. Record `https://x.com/<handle>/status/<id>` as `source`.
4. Follow the workflow below using only the selected attachments. For matching post IDs with multiple GIFs, compare unmatched previews with existing entries as re-encodings can have different hashes.

## Agent workflow for “把新增的表情包入库”

Maintain `src/data/memes.json` directly. Process the requested inputs or, by default, unregistered local files under `public/memes/`. Keep original inputs safe outside the published tree until validation succeeds.

1. **Find and deduplicate.** Skip registered `video` paths. Compare SHA-256 against registered local videos and within the batch before visual review. Skip and report exact matches. For source GIFs, convert in a temporary directory, then compare the resulting MP4 hash too. If nothing remains, stop.

   For GIF inputs use [FFmpeg](https://ffmpeg.org/ffmpeg.html) with the original frame timings. This command requires a recent FFmpeg with libx264. When converting an incompatible MP4, replace `input.gif` with the source path and omit `-enc_time_base 1:100`. Check transparency, odd dimensions and rotation before conversion: H.264 yuv420p needs opaque, even-sized frames. Preserve originals and flag any required padding or compositing.

   ```bash
   ffmpeg -n -i input.gif -an -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -fps_mode passthrough -enc_time_base 1:100 -movflags +faststart output.mp4
   ```

2. **Inspect each candidate.** Run `pnpm run preview-media "<file.mp4>"` for each remaining video. The command also accepts a source GIF. If the current tool supports delegation and a subagent can view local images, use one read-only subagent per batch for visual review and metadata drafts. Respect the user's model settings. When model selection is available, prefer a low-cost vision model that can handle the task. Otherwise use the configured default if it supports images. Pass only the preview paths, relevant tag vocabulary and step 5 instructions. Request a brief action description, proposed ID, bilingual titles/tags, keywords and uncertainties per path. If no suitable subagent is available, inspect the previews directly. The main agent handles all file changes and validation.

   Read the 600×600 grid left to right, top to bottom. It samples nine evenly spaced frame indices including the first and last, repeating frames for short clips. Use this preview for visual input by default. If motion, timing or text is unclear, inspect additional frames or full-resolution crops locally. Never infer the joke from the filename or poster alone. If still unclear or unreadable, leave the file untouched, report it and continue. Keep previews in the system temp directory.
3. **Name and place the file.** Choose a unique, descriptive English kebab-case ID. Check IDs, video and poster paths for collisions, including within the batch. Copy accepted videos to `public/memes/<id>.mp4` without overwriting existing files. Preserve source files outside `public/` and report any moves. Keep unresolved inputs out of the published tree.
4. **Generate posters.** Run `pnpm run posters` once for the batch. Verify each WebP exists and record the video dimensions from the output (use `ffprobe` for cached files). Set `video` to `/memes/<id>.mp4` and `poster` to `/memes/posters/<id>.webp`. For user-supplied remote MP4s, verify the dimensions, frame rate, seek support and CORS access from the site origin. Set `fps` and use a valid preview URL if available.
5. **Write one entry per new video.** Follow the example above and preserve existing entries and formatting.
   - Write short, idiomatic Chinese and English titles that convey the same reaction or joke. Avoid literal translations that lose the meaning. Do not invent backstories, quotes or sources.
   - Reuse relevant tags from the collection in both languages. Cover the subject, action, emotion or chat situation. Reserve `keywords` for useful extra searches such as slang, synonyms and pinyin. Avoid repeating titles and tags there.
   - Use the local import date (`YYYY-MM-DD`) for `createdAt` unless the user supplies a date. Include `source` only when known.
6. **Verify and report.** Run `pnpm run test`, `pnpm run check` and `pnpm run build`. Review the diff and untracked files. Confirm each imported video maps to exactly one entry and no unrelated changes were made. Check playback and GIF download for a new entry. Summarize additions, skipped files and validation results in Chinese. Keep generated posters out of Git. Commit, push or deploy only when requested.
