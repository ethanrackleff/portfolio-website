# Ethan Rackleff · Workstation

Open `index.html` directly in a browser. The site works offline with no build step or runtime dependencies.

The Blog window opens on arrival. Use the desktop icons or the File and Go menus to switch documents. Drag the title bar, toggle the wallpaper under View, or expand a window to read.

## Content

The three sample essays, their dates and the five new interest notes are filler for design review. Replace or remove them before publishing. The existing Gear document is preserved.

- Edit the résumé in `script.js`. The reading view and terminal use the same text.
- Edit `content/Gear.md` or any of the other notes under `content/`.
- Add posts, notes and photos to `content/desktop.json` using paths relative to `content/`. Give each item a unique filename stem. Page URLs use that stem, such as `#bikes`. The first Markdown heading supplies the display title and the first paragraph supplies the excerpt.
- Run `node scripts/sync-desktop.mjs` after changing the catalog or Markdown. Commit the generated `content/desktop-data.js` alongside the source files.

```json
{
  "gear": "Gear.md",
  "notes": ["books.md", "bikes.md"],
  "posts": [{ "file": "posts/leaving-the-screen.md", "date": "2026-12-18" }],
  "photos": [{ "file": "photos/a-photo.jpg", "alt": "Description of the photo" }]
}
```

Markdown supports headings, paragraphs, basic ordered and unordered lists, quotes, links, images, emphasis, and inline or fenced code. Relative links and images resolve from the source file. Raw HTML appears as text.

## Terminal

Click the terminal icon or press the backtick key. Try `help`, `experience`, `blog`, `books`, `theme list` or `theme set matrix`. Use the up and down arrows for command history. Press Escape or type `exit` to return to the page.

## Design

`index.html`, `desktop.js` and `style.css` contain this design. `portfolio.js` and `base.css` handle the document reader and terminal. The desktop wallpaper is `alpine.png`. The pixel icons are in `index.html`. The local fonts (Caveat) include their SIL Open Font Licenses in `fonts/`.
