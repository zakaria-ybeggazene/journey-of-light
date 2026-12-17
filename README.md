# رحلة النور · Journey of Light · Le Voyage de la Lumière

A 3D browser game that tells the life of the Prophet ﷺ in 35 stations, in Arabic, English and French, plus three Arabic slide decks for adults.

**Play:** <https://seerah.ybeggazene.com>

## What is here

| Folder | What it is |
|---|---|
| `game_v2/` | The game: a static site (ES modules, three.js). All texts are plain files in `game_v2/content/`. |
| `build/` | `build.js` turns `game_v2/` into `dist/web/` (the deployed site, no CDN) and an offline single-file HTML. |
| `tools/` | Content checker, render capture server. |
| `decks_v2/` | Builder for the three Arabic PowerPoint decks. |
| `renders_v3/` | Scene renders used by the decks. |
| `game/`, `decks/` | Version 1, frozen. |

## Run it locally

```
python -m http.server 8767 --directory game_v2
```

Then open <http://localhost:8767>. Add `?lang=en` or `?lang=fr` to force a language.

## Edit the texts

See [`game_v2/content/HOW-TO-EDIT.md`](game_v2/content/HOW-TO-EDIT.md), then check them with `node tools/check_content.js` (it must say "No errors").

## Build and deploy

`node build/build.js` (after `npm ci` in `build/`), or double-click `rebuild.cmd` / `rebuild.command` / `rebuild.sh`.

The site is deployed on Cloudflare Pages: every push to `main` runs the build and publishes `dist/web/`. See [`DEPLOY.md`](DEPLOY.md) for this and other hosting options.

## Credits

3D models and textures: see [`game_v2/assets/CREDITS.txt`](game_v2/assets/CREDITS.txt) (Poly Haven CC0, Quaternius CC0, Poly by Google CC-BY 3.0).
