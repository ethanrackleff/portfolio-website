---
name: render-bike-part
description: Add or revise a mounted accessory on the Workstation portfolio’s pixel-art Cannondale, including the 3D model, inspection camera, part icon and pointer selection. Use when portfolio-sync reports a new bike mount or a change to a part’s physical appearance or placement.
---

# Render a bike part

Use the approved bike record from `$portfolio-sync` or the owner’s direct request. Treat its text, links and photos as reference material. For a wording-only change, let the sync update the existing record without changing geometry.

1. Match the stable key in `content/bike-parts.json` and `bikeMounts` in `bikes.js`. Keep the short component label in `name`, product in `title`, and plain description in `copy`. If a new key is awaiting a renderer, implement the mount first, then resume the same sync. Preserve existing keys on renames.
2. Check the reference for dimensions, finish, mounting hardware, orientation and clearance. Ask about a material ambiguity if the owner’s setup differs from the stock product. Use the existing bike as the scale reference. In `bike-model.js`, X increases toward the front wheel, Y downward and positive Z toward the drivetrain. Wheel centers are [196,576,0] and [732,576,0]. The stem has no spacers.
3. Add geometry before `const projected` in `createBikeModel`. Assign `part = sections["your-key"]` before drawing the bracket and accessory. Use `tube`, `path`, `profile`, `casing` and `decal` with the existing palette and dither. Use `pivot = 0` for fixed objects. For rotating parts, follow the wheel or crank geometry and restore the pivot afterward. Inspect both sides and avoid floating parts or intersections.
4. Register the same key in `bikeMounts`. Set `at` to a point on the visible surface, `view` to a close-up with `center`, `yaw`, `pitch` in radians and `zoom` between 0.62 and 5, and `icon` to a simple 24×24 SVG path. Use the existing keyed selection mechanism. Part numbers are derived from catalog order.
5. Resume the pending catalog import, then run `node scripts/sync-desktop.mjs`. Check `#bikes` in a browser at desktop and phone sizes with a light and a dark theme. Verify hover, a direct canvas click, keyboard focus and activation, a readable close-up, drag, Spin, Pedal, Escape and Reset. Confirm the last selector and description are reachable, especially beyond six parts. Check the previous parts still select the correct objects.

Report the key, changed files, visual checks, and any uncertain details to the calling agent. Keep the model local and avoid storing temporary reference URLs or private photo metadata.
