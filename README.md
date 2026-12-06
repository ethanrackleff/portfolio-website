# Desktop Portfolio

Open `index.html` in a browser to preview the portfolio. Double-click a desktop icon to open it, or focus it with Tab and press Enter. The Terminal app contains the interactive résumé.

## Add or edit content

- Edit `content/Gear.md` for the Gear document.
- Add a Markdown file under `content/` for each post. List its path relative to `content/` and its publication date in `content/desktop.json`. The Blog folder lists the newest posts first.
- Put each photo under `content/` and add its relative path and alt text to the same catalog. Each entry gets its own desktop icon.

```json
{
  "gear": "Gear.md",
  "posts": [{ "file": "posts/a-first-post.md", "date": "2026-12-05" }],
  "photos": [{ "file": "photos/a-photo.jpg", "alt": "Description of the photo" }]
}
```

Run `node scripts/sync-desktop.mjs` after editing the catalog or Markdown. Commit the refreshed `content/desktop-data.js` along with the source files. Browser preview only needs the checked-in files.

Markdown supports headings, paragraphs, basic ordered and unordered lists, quotes, links, images, emphasis, and inline or fenced code. Relative links and image paths are resolved from the source Markdown file. Raw HTML appears as text.
