# Ethan Rackleff · Workstation

Open `index.html` directly in a browser. The site works offline with no build step or runtime dependencies.

Blog opens on arrival. Blog and Notes both start in list view. Click a column heading to sort, or use the view buttons to switch between lists and icons. Use the desktop icons or the File and Go menus to switch documents. Drag the title bar, toggle the wallpaper under View, or expand a window to read.

## Desktop settings

Click **Ethan Rackleff** in the menu bar or choose **View → Settings**. The theme applies to the entire desktop, including the wallpaper and the terminal. Alpine is the default. The browser remembers the palette and both wallpaper switches when local storage is available.

Each theme has its own animated pixel landscape. Watch birds over the Alpine lake, a boat on the E Ink lake, snow at the Soft White cabin, meteors over the Midnight observatory, digital rain over the Matrix skyline or a car on the Amber highway. Click or tap the wallpaper for extra movement. In Alpine, tap the sky for birds or the lake for ripples. Turn off **Animate wallpaper** to keep the image still. The desktop also respects the device’s reduced motion setting.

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

Click the terminal icon or press the backtick key. Try `help`, `theme help`, `experience`, `blog`, `books`, `theme list` or `theme set matrix`. Use the up and down arrows for command history. Press Escape or type `exit` to return to the previous view. The terminal keeps its session when you switch between documents.

The theme names are `alpine`, `eink`, `softWhite`, `midnight`, `matrix` and `amber`. Use `theme set alpine` to return to the original palette.

## Design

`index.html`, `desktop.js` and `style.css` contain this design. `portfolio.js` and `base.css` handle the document reader and terminal. `settings.js` manages desktop preferences. `wallpaper.css` and `wallpaper.js` set the crop and draw the moving parts of the landscapes in `scenes/`. The pixel icons are in `index.html`.
