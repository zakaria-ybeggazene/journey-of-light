# Deploying “Journey of Light 2” (رحلة النور 2)

The game is a plain static website: HTML, JavaScript, images and 3D models. It needs no server-side code, no database and no Python. Everything it uses (three.js, the fonts, the models and textures) is bundled, so it doesn’t depend on any outside website.

## What to share

Double-click `rebuild.cmd` (Windows), `rebuild.command` (Mac) or `rebuild.sh` (Linux) in `seerah_project/` after any change to `game_v2`. These scripts need Node.js (https://nodejs.org). They check the texts first, then write `seerah_project/dist/`:

| File | Size | What it is for |
|---|---|---|
| `Journey-of-Light-offline.zip` | 18 MB | **For anyone, no internet needed.** Contains one file, `Journey-of-Light.html`, plus a README in Arabic, English and French. Unzip it and double-click the file. |
| `Journey-of-Light-web.zip` (= the `web/` folder) | 16 MB | **For putting the game online** on your domain or a subdomain. |
| `Journey-of-Light.html` | 26 MB | The same single file as in the offline zip. |

## Current setup: seerah.ybeggazene.com (Cloudflare Pages, from GitHub)

The code is on GitHub at `zakaria-ybeggazene/journey-of-light` (public; the book texts in `sources/` are not uploaded). Cloudflare Pages rebuilds and publishes the site on every push to `main`, the same way as zakaria.ybeggazene.com.

One-time setup in the Cloudflare dashboard:
1. *Workers & Pages* → *Create* → *Pages* → *Import an existing Git repository* → pick `journey-of-light` (give the Cloudflare GitHub app access to it if asked).
2. Build settings:

   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `cd build && npm ci && node build.js` |
   | Build output directory | `dist/web` |
   | Root directory | (leave empty) |

   Node.js 22 is picked up from `.nvmrc`.
3. *Save and Deploy*. The first build takes about a minute; you get `https://journey-of-light.pages.dev` (or similar).
4. Project → *Custom domains* → *Set up a custom domain* → `seerah.ybeggazene.com`. The DNS is already on Cloudflare, so it adds the record itself. The `*` wildcard record does not get in the way: a named record wins over it.

To update the game afterwards: commit and push to `main`. If the content check fails, the build stops and the old version stays online; the error is in the deployment log.

The build also writes `_headers`, which Cloudflare reads: models, textures and fonts are cached; the texts in `content/` are always re-checked, and the game code is linked with a fingerprint of its content (`game.bundle.js?v=…`), so an update reaches every player on their next visit even though Cloudflare keeps `.js` files for 4 hours.

## Option 1: Offline file

1. Send people `Journey-of-Light-offline.zip` by email, a shared drive, a USB stick, or a download link on your site.
2. They unzip it:
   - Windows: right-click → *Extract All*.
   - Mac: double-click the zip.
   - Linux: *Extract here*.
3. They double-click `Journey-of-Light.html`. It opens in their default browser.

Notes:
- It works on Windows, macOS and Linux, in recent Chrome, Edge, Firefox, Safari, Brave and Opera.
- It needs no internet connection and nothing to install.
- It shows no security warning, because it is a web page and not a program.
- Opening takes a few seconds, because the whole world is inside the file.
- Progress (lit stations, chosen language) is saved by that browser on that computer.
- On a slow computer, press the **Quality** button to switch to the lighter mode.

### Why there is no .exe or .app

A single executable is possible, for example a small program that contains the files and opens the browser. But programs that aren’t signed with a paid developer certificate trigger warnings:
- Windows SmartScreen shows “Windows protected your PC”.
- macOS Gatekeeper says it “cannot be opened because the developer cannot be verified”.

Non-technical users usually stop at those warnings. The HTML file does the same job on every system with no warning.

If you later want a real desktop app (its own window, an icon in the Start menu or Dock), the usual route is Electron or Tauri plus a code-signing certificate:
- Apple Developer: about $99 a year.
- Windows: a code-signing certificate, about $100–300 a year.

## Option 2: On the web, at a subdomain such as `seerah.ybeggazene.com`

Upload the **contents** of `dist/web/` to any static host, then point the subdomain at it. Players then just open the link, on any device. Below are three ways; pick one.

### A. Cloudflare Pages (free; best if your domain’s DNS is at Cloudflare or you can move it there)
1. Sign in at dash.cloudflare.com → *Workers & Pages* → *Create* → *Pages* → *Upload assets*.
2. Name the project (e.g. `journey-of-light`) and drag in the contents of `dist/web/`. You get `https://journey-of-light.pages.dev`.
3. Open the project → *Custom domains* → *Set up a custom domain* → type `seerah.ybeggazene.com`.
   - If ybeggazene.com’s DNS is on Cloudflare, it creates the record for you.
   - Otherwise, add at your DNS provider a **CNAME** record: name `seerah`, value `journey-of-light.pages.dev`.
4. HTTPS is set up automatically within a few minutes.
5. To update later: *Create new deployment* and upload the new `dist/web/` contents.

### B. Netlify (free; simplest drag-and-drop)
1. Go to app.netlify.com/drop and drag the `dist/web` folder onto the page. You get `https://<random-name>.netlify.app`.
2. Create a free account to keep the site.
3. *Domain management* → *Add a domain* → `seerah.ybeggazene.com`.
4. At your DNS provider, add a **CNAME** record: name `seerah`, value `<your-site>.netlify.app`. HTTPS is automatic.

### C. Your existing web hosting (cPanel, Plesk, OVH, Hostinger…)
1. In the hosting panel, create the subdomain `seerah` (cPanel: *Domains* → *Create a New Domain*). The panel shows its folder, e.g. `public_html/seerah`.
2. Upload the **contents** of `dist/web/` (not the folder itself) into that folder:
   - with the File Manager: upload `Journey-of-Light-web.zip`, then *Extract*;
   - or with FTP (FileZilla).
3. The included `.htaccess` makes older Apache servers send the right file types (`.webp`, `.woff2`, `.json`).
4. Turn on the free SSL certificate (Let’s Encrypt / AutoSSL) for the subdomain.

### Using a new domain instead
- Buy the domain at any registrar (Cloudflare Registrar, Namecheap, OVH, Gandi…).
- With Cloudflare Pages or Netlify, add it as a custom domain as above. The host tells you which DNS records to create.

### Put it in a sub-folder instead, e.g. `ybeggazene.com/seerah/`
- Upload the contents of `dist/web/` into a `seerah` folder of your site.
- All paths in the game are relative, so no change is needed.

## Things worth knowing

- **Browsers:** recent Chrome, Edge, Firefox, Safari (15+), on Windows, macOS, Linux, Android and iPad/iPhone.
  - WebGL must be enabled; it is by default.
  - On phones it works, but it is heavy; the *Quality* button helps.
- **Size:** the first visit downloads about 20 MB; browsers cache it afterwards.
- **Languages:** players switch with the buttons (العربية / English / Français). You can also link straight to a language:
  - `…/index.html?lang=en` or `?lang=fr` (the single file accepts the same `?lang=`).
- **Updating the texts:** the stories, lessons, quizzes, verses, hadith references and signs are plain text files in `game_v2/content/`; `content/HOW-TO-EDIT.md` explains the format.
  - On a website, just upload the changed `.md` file to the same place in `content/`, then open `check.html` on the site to see if anything needs fixing.
  - For the offline file, double-click the rebuild script and re-send `dist/Journey-of-Light-offline.zip`.
- **Updating anything else:** edit `game_v2`, double-click the rebuild script, then re-upload `dist/web/` and/or re-send the offline zip.
