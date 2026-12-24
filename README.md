# Ethan Rackleff · Workstation

Open `index.html` directly in a browser. The desktop works offline without a build step. The current temperature is the only live data request.

Blog opens on arrival. Blog and Notes both start in list view. Click a column heading to sort, or use the view buttons to switch between lists and icons. File lists individual blog posts and notes. Use Go to open Blog, Notes, Terminal or a résumé section. Drag the title bar, toggle the wallpaper under View, or expand a window to read.

## Desktop settings

Click **Ethan Rackleff** in the menu bar or choose **View → Settings**. The theme applies to the entire desktop, including the wallpaper and the terminal. Colgate is the default. The browser remembers the palette and both wallpaper switches when local storage is available.

The wallpaper and all five desktop icons are drawn for each place. Watch birds over Colgate, a small boat passing Mount Fuji, lights on the New York waterfront, bats over Austin, stars in Blairstown, gulls over the Golden Gate, birds above Edinburgh Castle or snow over Stowe’s church and ski trails.

Click the landscape for extra movement, or move the cursor across it to leave a short trail. Turn off **Animate wallpaper** to stop both. A local file preview starts animated. A hosted copy follows the device’s reduced motion preference until you set the switch yourself.

The menu bar shows the selected place’s temperature in Fahrenheit next to the visitor’s local time. Japan uses Kyoto, Sausalito / SF uses Sausalito, Colgate uses Hamilton, NY, and Stowe uses Stowe, VT. [Open-Meteo](https://open-meteo.com/en/docs) supplies readings for fixed coordinates. The site never asks for the visitor’s location. Each location has its own cache. Temperatures refresh about every 15 minutes and disappear after 45 minutes without an update.

## Applications in Notes

Open **Bikes** or **Gear** from Notes, the File menu or the terminal. Both apps run locally and follow the selected theme.

**Bikes** shows the SuperSix EVO 5. Drag the model or use the arrow keys to turn it. Hover over a part to identify it, or choose it for a close-up. Use the wheel or the + and − buttons to zoom. Spin turns the whole bike and Pedal turns the crank and wheels. Reset or Home returns to the starting view. Ride notes opens the text from `content/bikes.md`. The Strava link opens Ethan’s athlete profile in a new tab.

**Gear** shows three spinning devices. Drag a model to turn it, or use the arrow keys. Select one to open its note. Drag the note by its title bar, use the previous and next buttons to switch devices, or press Escape to return to the shelf. Each third-level heading in `content/Gear.md` starts a device note.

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

Click the terminal icon or press the backtick key. Try `help`, `theme help`, `experience`, `blog`, `books`, `theme list` or `theme set New York City`. Use the up and down arrows for command history. Press Escape or type `exit` to return to the previous view. The terminal keeps its session when you switch between documents.

Use the names in `theme list`, including spaces. For example, `theme set Sausalito / SF` selects the bay and `theme set Colgate` restores the default. Older commands and saved selections still work, including `alpine`, `eink`, `matrix`, `amber`, `midnight`, `Hamilton, NY` and `Soft White`.

Typing `rm -rf .` in this website’s simulated terminal runs a drawing effect in `fire.js` and disables the desktop until reload. The local preview plays the full effect. Hosted pages show a brief still frame when reduced motion is enabled. No shell runs and no files or preferences change.

## Design

`index.html`, `desktop.js` and `style.css` contain this design. `portfolio.js` and `base.css` handle the document reader and terminal. `settings.js` manages desktop preferences. `wallpaper.css` and `wallpaper.js` set the crop and draw the moving parts of the landscapes in `scenes/`. Each SVG in `icons/` holds five 32-pixel icons in desktop order. The themed pointers are in `cursors/` and `weather.js` updates the temperature.

`bikes.js` handles the inspector and `bike-model.js` draws its geometry. `gear.js` renders hardware and its floating notes. `apps.css` and `gear.css` handle the layouts.
