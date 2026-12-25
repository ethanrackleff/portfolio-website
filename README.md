# Ethan Rackleff · Workstation

Open `index.html` directly in a browser. The desktop works offline without a build step. The current temperature is the only live data request.

Blog opens on arrival. Blog and Notes start in text-only list view. Grid view shows file icons. Blog shows publication dates and Notes shows edit dates. Click a column heading to sort, or use the view buttons to switch between lists and icons. File lists individual blog posts and written notes. The X closes the window. Drag the title bar, toggle the wallpaper under View, or expand a window to read.

## Desktop settings

Click the cog in the menu bar to open **Settings**. The theme applies to the entire desktop, including the wallpaper and the terminal. Colgate is the default. The browser remembers the palette and both wallpaper switches when local storage is available.

The nine desktop icons follow the selected palette. Wide screens show two columns of five and four. Projects uses the same floppy disk in every theme. The notebook carries a crest in Blairstown and a C at Colgate.

The clock towers in Edinburgh and Stowe show the local time. Watch birds over Colgate, a small boat passing Mount Fuji, shimmering windows and bridge lights on the New York waterfront, bats over Austin, stars in Blairstown, gulls over the Golden Gate, birds above Edinburgh Castle or snow over Stowe’s church and ski trails.

Click the landscape for extra movement, or move the cursor across it to leave a short trail. Turn off **Animate wallpaper** to stop both. A local file preview starts animated. A hosted copy follows the device’s reduced motion preference until you set the switch yourself.

The menu bar shows the selected place’s temperature in Fahrenheit and its local time. The location and clock still work offline. Hover over the time to see the date in that time zone. Japan uses Kyoto, Colgate uses Hamilton, NY, and Stowe uses Stowe, VT. [Open-Meteo](https://open-meteo.com/en/docs) supplies readings for fixed coordinates. The site never asks for the visitor’s location. Each location has its own cache. Temperatures refresh about every 15 minutes and disappear after 45 minutes without an update.

## Projects and Experience

Projects and Experience use matching pixel icons. The E Ink configuration links to [lifefiles](https://github.com/ethanrackleff/lifefiles). The guitar circuit links to its private course repository and requires access. Experience includes company and product links, plus the Colgate research abstract.

Open individual notes for technical details, or choose **Show all notes** in Projects or Experience. The terminal prints the same entries with all the notes expanded. Edit the entries in `script.js`. The work pages use `portfolio.js`, `work.css`, the small symbols in `index.html` and the SVG artwork in `illustrations/`.

**Build notes** includes three frames from the [LightOS Weather demo](https://github.com/ethanrackleff/lightWeather#readme), the [E Ink desktop screenshot](https://github.com/ethanrackleff/lifefiles/blob/6c62ebd1fbb85902b808eac683313bea348f9a64/Example.png) and an approved photo of the guitar circuit. These files live in `illustrations/builds/` so they work offline. Select an image to enlarge it. Use the arrow keys to browse a set and Escape to return.

## Desktop applications

Open **Books**, **Bike**, **Favorite Routes** or **Gear** from the desktop or terminal. All four run locally and follow the selected theme.

**Books** opens a reader when you select a spine. A ribbon marks books with entries. Turn pages with the arrows, click either side of the book or swipe. Use **← Bookshelf** or Escape to return. Books without entries open to “No notes yet”. Click the carvings, stones, vase, clock and lantern to change the scene. New rows appear automatically, with title and author search from ten books onward.

The shelf mirrors the linked Notion library on each sync. Quote blocks and ordinary paragraphs in eligible books become public reader pages in order. Put a printed page reference such as `— p. 53` on its own line after an entry to include it. Drafts and books with the **Interview Prep** tag are excluded, even if they have other tags.

**Bike** shows the SuperSix EVO 5. Drag the model or use the arrow keys to turn it. Hover over a part to identify it, or choose it for a close-up. Select Power meter pedals to follow the left Garmin Rally RS110 road pedal as the crank turns. Use the wheel or the + and − buttons to zoom. Spin turns the whole bike and Pedal turns the crank and wheels. Reset or Home returns to the starting view. The Strava link opens Ethan’s athlete profile in a new tab.

**Favorite Routes** opens an offline map of three Austin rides. Press Ride to play the route in nine seconds, drag the distance slider, or select a lettered stop to zoom in. Drag to pan, use + and − to zoom, and press Home to fit the ride. The Strava link for each ride opens the same public athlete profile.

Move over a route or its elevation profile to see the corresponding point on both. Click or drag on the profile to jump to a distance. The slider also supports arrow keys. The elevation and estimated total gain follow the terrain, which can differ from a GPS recording or the road surface on a bridge.

Southern Walnut Creek follows the [Austin-to-Manor extension](https://data.austintexas.gov/stories/s/Austin-to-Manor-Trail/98ti-bf7d) to a turnaround 13 miles from Govalle Park and retraces the route for a 26-mile ride. The other rides use a public start on Research Blvd. The northern estimate combines 1.8 miles to Balcones District Park and [4.4 miles to Oakbrook Drive](https://data.austintexas.gov/stories/s/Walnut-Creek-Trail-System/v3dz-djp9/) each way. The Mount Bonnell estimate follows the plotted loop.

The map combines simplified [City of Austin trails](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/TRANSPORTATION_urban_trails_network/FeatureServer/0) and [park boundaries](https://maps.austintexas.gov/arcgis/rest/services/MapTiled/StreetMap/MapServer/199) with streets and water from [U.S. Census TIGER/Line](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html). Road connections are approximate. Use a current cycling map for navigation.

**Gear** shows the MacBook Pro, ThinkPad Yoga, DASUNG Paperlike 103 with its folding case and cable, Light Phone III, BOOX Palma 3, reMarkable Paper Pro, Game Boy Color and a [Daylight Computer T45](https://daylightcomputer.com/labs) incandescent bulb. Use **Spin** at the bottom left to pause or resume automatic rotation. Drag a model to turn it, or use the arrow keys. Select a device to move it to the upper left and open its note. Drag the note by its heading or use the arrow buttons to switch devices. Choose **← Hardware** or press Escape to return to the shelf. Each third-level heading in `content/Gear.md` starts a device note.

## Editing from Notion

In **Side Projects → Portfolio Website → Portfolio editor**, open a row to edit its copy. Run `$portfolio-sync` in this checkout to bring changes into Workstation. Only rows set to **Draft** are skipped. Blank and **Ready** are included. The skill leaves a local diff for review. Missing rows never remove files. The deployed site reads the generated bundle and has no Notion credentials or live dependency.

| Section | What to enter |
| --- | --- |
| Blog | Title, Published date and post body |
| Notes | Title and Markdown body |
| Gear | Product name, role under Label, description and optional reference |
| Applications | Edit the linked Books library. The next sync mirrors eligible books and their quotes and notes, including removals. |
| Bike | Product name, part under Label, short description and mounting details under Render notes |
| Terminal | Lowercase command name and its response. Built-in entries describe `help name`. |
| Projects and Experience | Story and bullet notes, optional date line, public link and role |
| Favorite Routes and Places | Public route stops or weather location. Geometry and scenery require code changes. |

Keep existing keys. You can leave a new key blank. New hardware uses [the Gear skill](.agents/skills/render-gear/SKILL.md) or [the bike skill](.agents/skills/render-bike-part/SKILL.md) for geometry and interaction. [The sync skill](.agents/skills/portfolio-sync/SKILL.md) compares page edits with its tracked checkpoint, checks for conflicts and rebuilds the local content. Review and commit the checkpoint with its changes. Run `node --test scripts/*.test.mjs` to check the importer.

## Content

The three interest notes are filler for design review. The phone, pocket reader, tablet, handheld console and lighting entries in Gear also use draft copy.

- Edit Projects and Experience in `script.js`. About, Activities, Interests and Skills are Markdown files under `content/`. Notes, File and Terminal read the same entries.
- Keep `content/gear.json` in the same order as the hardware notes in `content/Gear.md`. Bike descriptions live in `content/bike-parts.json` and command responses in `content/commands.json`.
- Add posts, notes and photos to `content/desktop.json` using paths relative to `content/`. Give each item a unique filename stem. Page URLs use that stem, such as `#hiking`. The first Markdown heading supplies the display title and the first paragraph supplies the excerpt.
- Run `node scripts/sync-desktop.mjs` after changing the content catalogs or Markdown. The sync uses the latest Git edit date for each note and its local modification date for uncommitted files or copies without Git history. Commit the generated `content/desktop-data.js` alongside the source files.

```json
{
  "gear": "Gear.md",
  "notes": ["bouldering.md", "hiking.md"],
  "posts": [{ "file": "posts/about-my-portfolio-website.md", "date": "2026-12-24" }],
  "photos": [{ "file": "photos/a-photo.jpg", "alt": "Description of the photo" }]
}
```

Markdown supports headings, paragraphs, basic ordered and unordered lists, quotes, links, images, emphasis, and inline or fenced code. Relative links and images resolve from the source file. Raw HTML appears as text.

## Terminal

Click the terminal icon or press the backtick key. Type `notes` to list the files in Notes. Type a name such as `about` or `About.md` to open it. Try `help`, `bike`, `routes`, `theme help`, `experience`, `blog`, `books`, `theme list` or `theme set New York City`. Use the up and down arrows for command history. Press Escape or type `exit` to return to the previous view. The terminal keeps its session when you switch between documents.

Use the names in `theme list`, including spaces. For example, `theme set Sausalito` selects the bay and `theme set Colgate` restores the default. Older commands and saved selections still work, including `alpine`, `eink`, `matrix`, `amber`, `midnight`, `Hamilton, NY` and `Soft White`.

Typing `rm -rf .` in this website’s simulated terminal runs a drawing effect in `fire.js` and disables the desktop until reload. The local preview plays the full effect. Hosted pages show a brief still frame when reduced motion is enabled. No shell runs and no files or preferences change.

## Design

`index.html`, `desktop.js` and `style.css` contain this design. `portfolio.js` and `base.css` handle the document reader and terminal. `settings.js` manages desktop preferences. `wallpaper.css` and `wallpaper.js` set the crop and draw the moving parts of the landscapes in `scenes/`. Each SVG in `icons/` holds 32-pixel sprites for Blog, Experience, Projects, Notes and Terminal. The four other applications use symbols in `index.html`. The themed pointers in `cursors/` include the black-and-white Colgate torch, a calligraphy brush, a green New York pigeon, an Austin road bike, the Blair Academy shield, fog over the bay and crossed skis. The script `weather.js` updates the temperature.

`books.js` lays out the shelves from `content/books.json`. `book-reader.js` paginates entries for the available space. `book-trinkets.js` draws the interactive ornaments and `books.css` styles the bindings and pages.

`bike.js` handles the inspector and `bike-model.js` draws its geometry. `gear.js` renders hardware and its floating notes. `apps.css` and `gear.css` handle the layouts.

`routes.js` and `routes.css` handle the ride viewer. In `content/austin-map.js` the basemap layers use SVG path data. Each ride has a polyline, an estimated distance in miles, and labeled stops indexed into the line. Each coordinate unit represents about 10 meters, east and south from 30.47° N, 97.90° W. Each Walnut Creek ride reuses the outward path in reverse for the return trip.

Elevation comes from [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) using USGS data. The generator interpolates elevations along the plotted line, smooths small spikes and saves heights in feet roughly every 50 meters in `content/elevation.js`. The return trip reads the same samples in reverse. Only terrain regeneration needs a network connection and `pngjs`. After a path changes, run the following from the repository root.

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" --no-save pngjs@7
NODE_PATH="$deps/node_modules" node scripts/elevation.mjs
node --test scripts/elevation.test.mjs
```
