# رحلة النور: Journey of Light (Seerah project)

A 3D browser game and three PowerPoint decks that tell the life of the Prophet ﷺ in 35 stations, following the order of *al-Raheeq al-Makhtoum*. The game is in Arabic, with English and French translations. The audience is children and adults; the decks are for adults.

The owner reviews each round from screenshots and play-testing. Their feedback so far is summarised under "Decisions already made". Read that section before changing anything.

## Hard rules (never break these)

1. **No faces or bodies for protected figures.**
   - The Prophet ﷺ is shown only as a golden light orb: `prophet()` in `world.js`.
   - His wives, children and household, the four caliphs and the ten promised Paradise are pale light orbs: `pure()`.
   - Angels are light beams: `beam()` in `core.js`.
   - Other companions and ordinary people may be cartoon figures, made with `person()` in `core.js`.
2. **Use the source books only.**
   - Content comes from the books in `sources/`, with citations.
   - Lessons (عِبَر) cite al-Bouti, al-Ghazali, al-Siba‘i, *Sahih al-Athar* and Ibn al-Qayyim's *Zad al-Ma‘ad*.
   - Do not invent facts or rely on unsourced web material.
3. **Never present al-Raheeq al-Makhtoum as the main source** in the player-facing text. It is the backbone and gives the order, but it is not named as "the" source.
4. **Do not use *Rijal Hawl al-Rasul* in v2.** It is reserved for a future companions game.
5. **Western digits only (0-9), never Eastern Arabic-Indic digits (٠-٩).** This applies everywhere, including the Arabic UI, the content and the decks. The content checker rejects Eastern digits.
6. **No em-dashes** (the long dash, U+2014), in any language, in the content, the code comments, the decks or these docs.
   - Use a comma, a colon, brackets or two sentences instead.
   - The checker rejects them in the content.
   - En-dashes in number ranges (p. 253–255) are fine.
7. **Leave v1 untouched.**
   - The folders `game/` and `decks/` are v1.
   - Artifact `248f9f85-ae0d-4ed2-9314-b75324294a88` is v1.
8. **Authentic translation.**
   - Do not add facts that are not in the Arabic.
   - Use standard transliteration (Isma‘il, al-Bouti, Qur’an …).
   - Keep ﷺ after the Prophet's name.
   - Verses are quoted in fixed translations of their meaning: Sahih International for English, Hamidullah for French. Don't paraphrase them.
9. **Qur'an first, and hadiths fully referenced.**
   - **The verse.** Every station's quotation block is a Qur'an verse related to the event, with surah and verse number. The youth station is the one exception: no verse fits the Alliance of the Virtuous, so it keeps the Prophet's ﷺ saying, with its source.
   - **The hadiths.** Every hadith quoted in a station (story, lessons or facts) is listed in its `## hadith` section with:
     - the narrator;
     - the chain (isnad) where the collection gives it;
     - the book and the number;
     - the grading.
   - **Where the numbers come from.**
     - For Bukhari, Muslim and the four Sunan, numbers and chains come from the open dataset `fawazahmed0/hadith-api` on jsDelivr. Bukhari uses the standard numbering; Muslim uses Fu'ad ‘Abd al-Baqi's numbering (the dataset's `arabicnumber` field).
     - Every number was found by searching the text, never by memory.
     - Reports from Ahmad, al-Hakim, Ibn Ishaq and others are cited without a number, because there was no dataset to verify one against.
   - **Weak reports.** Weak or munkar reports say so in their grade, and the story says "it is reported". The song «طلع البدر علينا» was removed from the Hijra story because it is not authentic.
10. **Kaaba.**
    - No writing on the kiswa.
    - The Kaaba always stands centred and well away from buildings.
    - During the rebuilding it is a **hollow chamber**, not a solid block: `kaaba({rebuild:true})`.
11. **Historical accuracy.**
    - Thawr cave: no spider web and no doves; they are not authentic.
    - Isra: the route goes from Mecca to al-Aqsa, and the ascent starts **from al-Aqsa**.
    - Uhud: the archers' hill is on the Muslim army's **left**, as the Raheeq describes it ("حمى ميسرته… بسد الثلمة").
    - The Trench was dug on the **north side only**. Medina was closed on the other sides by lava fields (حرّات), mountains and palm groves (al-Raheeq: "تحيط بها الحرات والجبال وبساتين من النخيل من كل جانب سوى الشمال").
      - The owner asked for a trench all around Medina. That would be inaccurate, so the scene shows the whole ring of defences instead: the trench in front (north), black lava fields east and west where the trench ends, and palm groves and the hill Sal' to the south, each with a sign.

## Layout

```
seerah_project/
  game_v2/              ← CURRENT game (static site; ES modules, three.js 0.187.0 from a CDN importmap)
    index.html          UI, CSS, start card, story panel, language buttons
    check.html          content checker for maintainers (lists every problem in content/)
    content/            ALL the text, editable without code (see content/HOW-TO-EDIT.md)
      stations.txt        eras and station order: file, era, 3D scene key, event yes/no
      ar/ en/ fr/         interface.md (UI strings, era names, books) + NN-id.md per station
      HOW-TO-EDIT.md      the maintainers' guide (English, with an Arabic summary)
    js/content.js       reader, checker and loader for content/ (browser + Node); sets window.SEERAH and window.I18N
    js/core.js          renderer, post-processing, sky, materials, loaders, person()/crowd(), kaaba(), textSprite()…
    js/world.js         buildWorld(): terrain, road, palms/camels, collision grid, settle(), SC = 35 scene builders
    js/game.js          player, camera (orbit when the panel is open), gates, panel and quiz UI, saves (localStorage "nur2.*"), #shots capture
    assets/             gltf/*.json models (NOT .glb: the artifact host won't serve .glb), texw/*.webp, sky/*.jpg, CREDITS.txt
  content/v2/           RETIRED pipeline (build_data.js, lessons_*.js); legacy/ holds the old data.js and i18n/*.js. Do not use.
  sources/              text of the books (raheeq, bouti, ghazali; extra/ sibai, athar, zad), with [[ص N]] page markers; footnotes were not extracted
  decks_v2/             build_decks.js → 3 Arabic .pptx from content/ar; images in img/stNN.jpg
  renders_v3/           latest 1600×900 scene renders (stNN.jpg, en_stNN.jpg, fr_stNN.jpg)
  build/                build.js → dist/ (checks content first; offline single file, web folder, zips written with Node only)
  dist/                 build output (do not edit by hand)
  tools/                check_content.js, shotserver.py (render capture), hdr2jpg.py, gltf-transform
  rebuild.cmd / .command / .sh   double-click: check the content, then build dist/ (needs Node.js; installs build/node_modules once)
  DEPLOY.md             deployment guide for the owner (non-technical, prefers English instructions)
  game/, decks/         v1, frozen
```

Station ids, in order: arabia elephant birth youth kaaba hira secret public persecution habasha hamza boycott sorrow taif tribes isra aqaba hijra medina badr uhud trials ahzab mustaliq hudaybiyah letters khaybar mutah fath hunayn tabuk wufud wada rafiq akhlaq. Keep the ids: saved progress (`nur2.done`) uses them.

Each station's 3D scene is the builder `SC[scene]` in `world.js`; every station has its own scene key. `akhlaq` is marked `no` (not an event), so the ordering challenge leaves it out.

## Workflows

All commands are run from `seerah_project/`.

**Run the game.**
- Use preview config `game_v2` in `C:\shamela\.claude\launch.json`: `python -m http.server 8767` on `game_v2/`.
- `?lang=en` or `?lang=fr` forces the language; the language is stored in localStorage `nur2.lang`.
- The game waits for `window.CONTENT_READY`, which loads only the chosen language plus the Arabic fallback.
- `window.__nur` exposes `{ST, gates, player, camera, scene, teleport, openPanel, setSky, W, renderer}` for debugging.
- **Cache busting:** the browser keeps old ES modules. After editing JS, bump `?v=N` everywhere it appears:
  - the `<script>` tags in `index.html`;
  - the cross-imports in `game.js` and `world.js`.
  - It is currently `v=22`.
- Content files are fetched with `cache: 'no-cache'`, so text edits show on reload.

**Change the text** (stories, lessons, quizzes, verses, hadiths, gate titles, scene signs, buttons).
1. Edit `game_v2/content/<lang>/*.md`. The format is in `content/HOW-TO-EDIT.md`.
2. Check:
   ```
   node tools/check_content.js
   ```
   or open `check.html`. It must say "No errors". It checks:
   - that counts and order match across languages;
   - that each quiz has one `[x]`, at the same position as in the Arabic;
   - that lessons have sources and hadiths have refs;
   - that the same scene labels exist in every language;
   - that there are no em-dashes and no Eastern digits.
3. **A new sign in a 3D scene:**
   - In `world.js`, call `label(g, 'key', …)`, `scroll(…, 'key', …)` or `textSprite(tr('key'))`.
   - Add `key: text` under `## labels` in all three files of that station.
   - `world.js` sets `I18N.station` before each scene builder; `tr(key)` reads that station's labels.

**Re-render the scene images** (used by the decks and for QA).
1. Start the capture server:
   ```
   python tools/shotserver.py game_v2 renders_v3
   ```
   It serves on port 8766 and saves each POST to the output folder.
2. Open `http://127.0.0.1:8766/#shots` for all stations, or `#shots=5,21,24` for selected ones. Add `?lang=en#shots=…` for language variants.
3. The page title becomes `SHOTS DONE` when it finishes.
4. Capture mode waits for the textures to finish uploading and draws the last frame right before saving. Without this the ground can come out black, or the whole image blank.
5. **Look at every image.** The owner checks every scene; past bugs only showed up visually:
   - people stuck inside walls;
   - floating tiles;
   - saddles on camels' heads;
   - the wrong animation clip;
   - labels cut off at the edge.

**Rebuild the decks.**
1. Copy the renders into `decks_v2/img/`.
2. Run, from `decks_v2/`:
   ```
   NODE_PATH=<decks_v2/node_modules> PPTX_SKILL=<pptx skill folder> node build_decks.js
   ```
   - The script reads `content/ar` through `js/content.js`.
   - A verse longer than 150 characters gets a slide of its own.
   - The hadith references go into the speaker notes.
   - The decks are Arabic only.
3. Validate the result with the skill's `scripts/office/validate.py`.
4. LibreOffice isn't installed on this machine, so slides can't be rendered for a visual check here.

**Package for distribution.**
- Double-click `rebuild.cmd` (or run `node build.js` in `build/`).
- It runs the content check and stops on errors, then writes:
  - `dist/Journey-of-Light.html`: about 27 MB, everything embedded:
    - assets as base64 blobs via `window.__EMBED` and `manager.setURLModifier`;
    - texts in `window.__CONTENT`;
  - `dist/web/`: static site with `content/`, `check.html`, local fonts, no CDN, an `.htaccess` and a Cloudflare `_headers`;
  - `README.txt` and two zips, written by a small Node zip writer (no Python needed).
- If a test server is still serving `dist/`, the build empties it rather than deleting it, to avoid EBUSY.

**Git and the live site.**
- `seerah_project/` is the git repo: public on GitHub as `zakaria-ybeggazene/journey-of-light`, branch `main`.
- `.gitignore` keeps out `sources/` and the book extracts (`content/v2/L_*.txt`, `content/notes_raheeq.md`) for copyright, plus `dist/`, `node_modules/`, the raw 3D sources the game doesn't load, `renders_v2/` and `decks_v2/img/`. Never commit book texts.
- Live at `https://seerah.ybeggazene.com`: Cloudflare Pages builds each push to `main` with `cd build && npm ci && node build.js` and serves `dist/web`. Setup steps are in `DEPLOY.md`.
- Phones and browsers: tested in Chromium (phone and desktop sizes), WebKit through Playwright (iPhone 13 portrait and landscape, iPad, desktop) and the installed Firefox through puppeteer-core. Playwright's own Firefox build can't launch on this PC ("spawn UNKNOWN"). Not tested on a real phone.
- Touch phones (`pointer:coarse` and a screen under 820 px) start in light quality with a smaller pixel ratio and shadow map (`phone` in `core.js`). Phones held sideways (landscape, 560 px tall or less) use the side panel, not the bottom sheet; the CSS media query and `wide` in `game.js` must stay in step.

**Title, icons and link previews.**
- v2 is the main game: the tab title is the interface `title` alone («رحلة النور», "Journey of Light", "Le Voyage de la Lumière"), with no "2".
- `game_v2/favicon.svg` (a golden light under a pointed arch) is the source of every icon. `node tools/make_icons.js` (after `npm install` in `tools/`; it drives the installed Edge or Chrome) regenerates `favicon.ico`, the PNG icons, `apple-touch-icon.png`, the maskable icon and `og-image.jpg` (station 29 render with the title).
- `site.webmanifest` and the `<!--icons-->` block in `index.html` link them; `build.js` copies them to `dist/web` and puts the SVG inline in the single file. The `og:` tags use absolute `https://seerah.ybeggazene.com/` URLs.

**Hosted preview.**
- Artifact: `77c79aba-f7a2-464b-b4cf-40cad8367af9`, title «رحلة النور 2», private to the owner.
- It is published from `game_v2/` files: `index.html`, `check.html`, `js/`, `content/`, `assets/` (gltf, texw, sky).
- Republish after changes. Use `list_files` first and `publish_files` in patch mode. Remove retired files (`data.js`, `i18n/*`) from it.

## Conventions and gotchas

**Code style.** The code is compact, in the existing terse style: one-line helpers and Arabic comments are fine. Keep it that way, and don't reformat files.

**Input.**
- Movement keys use `e.code` (`KeyW`/`KeyA`/`KeyS`/`KeyD`), which are physical positions: W A S D on QWERTY is Z Q S D on AZERTY. The arrow keys also work.
- With the panel open:
  - drag, the wheel, a pinch or the A/D/W/S keys orbit and zoom around the scene (state `PV` in `game.js`);
  - the arrow keys do so only when the focus isn't inside the panel;
  - ⟲ (`#resetView`) restores the framing.

**Panel layout.**
- On wide screens, the panel sits on the right and `#hud` shrinks beside it (`body.pOpen`).
- At 900 px wide or less, the panel is a bottom sheet (56vh), and the controls bar sits above it as one scrollable row, with Previous and Next first.
- The camera view offset centres the scene in the free area. `camera.aspect` must be set to the full virtual frame, or the picture stretches.
  - The offset is measured from where the panel really is (`getBoundingClientRect`), so it follows the slide, the peek and the scene-only view.
- **Framing on phones.** A free area narrower than the desktop's (`FIT_REF`, width/height of the scene area beside the desktop panel) is fitted to show the same width of scene: the camera steps back up to `FIT_DIST` (1.6×), then `camera.fov` widens for the rest. Desktop and phones held sideways keep 50° and distance 25.
- **Sliding the sheet.** Dragging the handle (`#grip`) or the title bar (`#ph`) slides the bottom sheet down to a strip with the title (`.peek`, height `--peek`), and the controls follow it down. A tap toggles; a quick flick or the halfway point decides.
- **Scene only.** The eye button (`#viewBtn`) hides the panel and every control (`body.viewOnly`); «↑ أظهر النص» (`#showUI`) or Escape brings them back. Opening or closing a station resets both states.

**Placement and collision.**
- `world.js`'s `settle()` raycasts every crowd member, figure and walker, and moves anything that lands inside a solid or on water. Meshes marked `userData.noSolid` are ignored.
- If a figure ends up somewhere odd, adjust the scene layout instead of turning `settle()` off.
- The player collides through `W.collide(x, z)`. It uses the grid circles from `place()`, plus per-scene boxes and hill circles (derived automatically from `hill()` meshes).
- Hill meshes carry `userData.ground`, so the camera is pulled in front of them.

**People.**
- `person({outfit, head, carry, rider, pose…})`.
- Outfits:
  - town;
  - battleM: Muslims: light robes, white or beige turbans, leather vests, round shields, spears;
  - battleQ: Quraysh and Arab enemies: dark red and black, mail, iron helmets;
  - battleR: Byzantines: red cloaks, silver scale armour, crested helmets;
  - ihram;
  - woman;
  - rider.
- `blockList(cols, rows, dx, dz, x0, z0, rot)` starts at a corner (x0, z0), not at the centre.
- Archers: `{ outfit: 'battleM', carry: 'bow', pose: 'aim' }` gives a bow with a nocked arrow in the left hand, a quiver on the back, and no shield or spear. This works for `person()` and for instanced `crowd()`. Used for the fifty archers at Uhud.
- The player holds a book and is the same height as everyone else.

**Labels.** `textSprite` detects right-to-left and left-to-right text and uses Literata for Latin text. Arabic labels that start with a number need an RLM; write them as `"N. "`.

**Animal models.** Use the exact clip name: horses use `'Idle'`. A regex like `/idle/` also matches "Death". Saddles are placed on the body with `topPoint()`.

**Birds.** `flyingBird()` in `world.js` is a small procedural bird with hinged wings that flap in `birds()`'s tick. The dove model had no animation and is no longer loaded.

**Restart.**
- "Start the journey again" (on the start screen when there is progress, and in the stations list) opens an in-page confirmation (`#confirm`). Don't use `confirm()`: artifact iframes can block it.
- It removes `nur2.done`, `motes`, `taken`, `t` and `orbitTip`, and keeps the language, sound, quality and story-mode settings.

**No large rock formations.** The owner removed the big background cliffs, so keep only small boulders.

**Translation helper name.** In `game.js` the translation function is `tx`, not `T`, because `T` is the elapsed time in `tick(dt, T)`. `tx(key)` returns a function when the string has `{1}` placeholders.

**Encoding.** All text files are UTF-8 with a lot of Arabic. Edit them with tools that keep UTF-8. PowerShell 5's `Set-Content` does not.

**Network.**
- dorar.net blocks automated requests (Cloudflare); don't try to get around it.
- Verses came from api.alquran.cloud (`quran-simple`, `en.sahih`, `fr.hamidullah`).

## Decisions already made (from the owner's feedback rounds)

- Every scene must clearly tell its story, using labels, layout and arrows. The owner checks scene by scene.
- **Black Stone arbitration (station 5):** the Prophet's light stands **beside the cloth, lifting it with the clan chiefs**, not above the stone.
- **Uhud:** the player cannot enter the mountain.
  - The camera looks from behind Quraysh toward the Muslims and Mount Uhud.
  - The archers' hill is on the Muslims' left (the viewer's right).
  - Khalid's cavalry rides round behind that hill, drawn as red arrows.
- **Trench (ahzab):** Medina and its palms are behind the trench, with Muslim diggers and guards. The Confederates and their tents are on the far side.
- **Slander story (station 24, mustaliq):** told in three numbered steps:
  1. the army leaves with an empty howdah;
  2. the light and the lost necklace;
  3. Safwan arrives with his camel.
- There are palms and camel caravans along the road. The Elephant Year scene keeps the elephant and the birds.
- The panel never hides the controls, the camera can be moved while reading, and AZERTY keyboards use Z Q S D.
- **Maintainers edit plain text files.** They need no code and no build for the web version: upload the changed `.md` file.
- **Deployment** is described in `DEPLOY.md`:
  - offline single HTML file, and no unsigned .exe, because of SmartScreen and Gatekeeper warnings;
  - static hosting on Cloudflare Pages, Netlify or cPanel at a subdomain such as `seerah.ybeggazene.com`.

## Done in the last round (December 2026)

All 8 of the owner's requests are done:
1. em-dashes removed;
2. Z Q S D on AZERTY keyboards;
3. verses and full hadith references;
4. Uhud mirrored;
5. camera orbit while the panel is open;
6. the panel no longer hides the controls;
7. `akhlaq` taken out of the ordering challenge;
8. content moved to editable files, with a checker and rebuild scripts.

Then:
- archers at Uhud;
- flapping birds;
- the restart button;
- Medina's defences on every side in the Trench scene.

## Not yet verified

- **The decks.** The new long-verse slides have not been looked at visually: LibreOffice isn't installed here. The files pass `validate.py`.
- **Double-click from disk.** Opening `dist/Journey-of-Light.html` by double-click has not been tested. It was tested only through a local HTTP server.
- **Mac and Linux.** `rebuild.command` and `rebuild.sh` have not been run on a Mac or Linux machine. On a Mac the first run may need right-click > Open, or `chmod +x`.
