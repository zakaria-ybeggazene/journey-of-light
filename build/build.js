// Builds two packages of رحلة النور from ../game_v2, with no internet or CDN dependency:
//   dist/web/                    a folder to upload to any static host (subdomain, new domain, GitHub Pages, Netlify…)
//   dist/Journey-of-Light.html   one self-contained file: double-click to play offline in any modern browser
// Usage:  node build.js      (or double-click rebuild.cmd / rebuild.command / rebuild.sh in the project folder)
// The texts come from game_v2/content/ and are checked first: the build stops if the check finds errors.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), esbuild = require('esbuild');
const SRC = path.join(__dirname, '../game_v2'), OUT = path.join(__dirname, '../dist'), TMP = path.join(__dirname, 'tmp');
const rd = (p, enc = 'utf8') => fs.readFileSync(p, enc);
const mk = p => fs.mkdirSync(p, { recursive: true });
(async () => {
const check = await require('../tools/check_content.js')(true);
if (check.errors.length) { console.log('\nNothing was built: fix the errors above, then run the build again.'); process.exit(1); }
mk(OUT); for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true }); fs.rmSync(TMP, { recursive: true, force: true }); mk(TMP); mk(OUT + '/web');

/* 1. bundle the game modules with three.js (cache-busting ?v= queries removed) */
for (const f of fs.readdirSync(SRC + '/js')) fs.writeFileSync(TMP + '/' + f, rd(SRC + '/js/' + f).replace(/(\.js)\?v=\d+'/g, "$1'"));
esbuild.buildSync({ entryPoints: [TMP + '/game.js'], bundle: true, format: 'esm', target: 'es2022', minify: true, outfile: TMP + '/game.bundle.js',
  nodePaths: [path.join(__dirname, 'node_modules')], legalComments: 'eof', logLevel: 'warning' });
const bundle = rd(TMP + '/game.bundle.js');

/* 2. assets the game actually loads */
const game = rd(SRC + '/js/game.js');
const glbs = JSON.parse('[' + game.match(/const GLBS = \[([\s\S]*?)\];/)[1].replace(/'/g, '"') + ']');
const assets = [
  ...glbs.map(n => 'assets/gltf/' + n + '.json'),
  ...fs.readdirSync(SRC + '/assets/texw').filter(f => f.endsWith('.webp')).map(f => 'assets/texw/' + f),
  ...['dawn', 'noon', 'sunset'].map(k => 'assets/sky/sky_' + k + '.jpg'),
  'assets/CREDITS.txt'
];
const scripts = ['js/content.js'];
const content = [];
(function walk(d) { for (const f of fs.readdirSync(SRC + '/' + d)) { const p = d + '/' + f; if (fs.statSync(SRC + '/' + p).isDirectory()) walk(p); else if (/\.(md|txt)$/.test(f)) content.push(p); } })('content');

/* 3. the page, without Google Fonts, import map or CDN */
let page = rd(SRC + '/index.html')
  .replace(/<link rel="preconnect"[^>]*>\s*/g, '')
  .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<!--FONTS-->')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\s*/, '')
  .replace(/<script src="js\/content\.js\?v=\d+"><\/script>\s*/g, '')
  .replace(/<script type="module" src="js\/game\.js\?v=\d+"><\/script>/, '<!--SCRIPTS-->');
if (!page.includes('<!--FONTS-->') || !page.includes('<!--SCRIPTS-->')) throw new Error('index.html layout changed');
const fontsCss = rd(path.join(__dirname, 'fonts/fonts.css'));

/* 3a. web folder */
const W = OUT + '/web';
/* each script URL carries a fingerprint of its content, so a new version is fetched at once even where a CDN caches .js for hours */
const fp = t => require('crypto').createHash('sha256').update(t).digest('hex').slice(0, 10);
fs.writeFileSync(W + '/index.html', page.replace('<!--FONTS-->', '<link rel="stylesheet" href="fonts/fonts.css">')
  .replace('<!--SCRIPTS-->', scripts.map(s => `<script src="${s}?v=${fp(rd(SRC + '/' + s))}"></script>`).join('\n') + `\n<script type="module" src="game.bundle.js?v=${fp(bundle)}"></script>`));
fs.writeFileSync(W + '/game.bundle.js', bundle);
for (const s of scripts) { mk(path.dirname(W + '/' + s)); fs.copyFileSync(SRC + '/' + s, W + '/' + s); }
mk(W + '/fonts'); fs.writeFileSync(W + '/fonts/fonts.css', fontsCss.replace(/url\(fonts\//g, 'url('));
for (const f of fs.readdirSync(path.join(__dirname, 'fonts'))) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(__dirname, 'fonts', f), W + '/fonts/' + f);
const icons = ['favicon.ico', 'favicon.svg', 'favicon-96x96.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'site.webmanifest', 'og-image.jpg'];
for (const a of [...assets, ...content, ...icons, 'check.html']) { mk(path.dirname(W + '/' + a)); fs.copyFileSync(SRC + '/' + a, W + '/' + a); }

/* 3b. single file: fonts as data URLs, assets as base64 turned into blob URLs at start-up */
const esc = s => s.replace(/<\/script/gi, '<\\/script');
const MIME = { '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.txt': 'text/plain' };
const css = fontsCss.replace(/url\((fonts\/[^)]+\.woff2)\)/g, (m, f) => `url(data:font/woff2;base64,${rd(path.join(__dirname, f), null).toString('base64')})`);
const raw = {}; for (const a of assets) if (!a.endsWith('.txt')) raw[a] = [MIME[path.extname(a)], rd(SRC + '/' + a, null).toString('base64')];
const embed = `window.__EMBED={};(function(R){for(var k in R){var b=atob(R[k][1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);window.__EMBED[k]=URL.createObjectURL(new Blob([u],{type:R[k][0]}));}})(${JSON.stringify(raw)});`;
const single = page.replace(/<!--icons-->[\s\S]*?<!--\/icons-->/, () => `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${rd(SRC + '/favicon.svg', null).toString('base64')}">`).replace('<!--FONTS-->', () => `<style>\n${css}\n</style>`)
  .replace('<!--SCRIPTS-->', () => `<script>${embed}</script>\n<script>window.__CONTENT=${esc(JSON.stringify(Object.fromEntries(content.map(c => [c, rd(SRC + '/' + c)]))))};</script>\n` + scripts.map(s => `<script>\n${esc(rd(SRC + '/' + s))}\n</script>`).join('\n') + `\n<script type="module">\n${esc(bundle)}\n</script>`);
fs.writeFileSync(OUT + '/Journey-of-Light.html', single);

const mb = p => (fs.statSync(p).size / 1048576).toFixed(1) + ' MB';
console.log('web folder:', assets.length, 'assets,', content.length, 'content files, bundle', mb(W + '/game.bundle.js'));
console.log('single file:', mb(OUT + '/Journey-of-Light.html'));
fs.rmSync(TMP, { recursive: true, force: true });

/* 4. extras: MIME types for older Apache hosts, a README, and the two zip files */
fs.writeFileSync(W + '/.htaccess', `AddType image/webp .webp
AddType font/woff2 .woff2
AddType application/json .json
AddType application/manifest+json .webmanifest
AddType image/x-icon .ico
AddType image/svg+xml .svg
AddType text/markdown;charset=utf-8 .md
AddDefaultCharset utf-8
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType image/jpeg "access plus 30 days"
  ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
`);
/* Cloudflare Pages / Netlify: cache the heavy files, always revalidate the editable texts (the code has fingerprinted URLs, see fp) */
fs.writeFileSync(W + '/_headers', `/assets/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/content/*
  Cache-Control: no-cache
`);
const readme = `رحلة النور | Journey of Light | Le Voyage de la Lumière
==========================================================

العربية
  1. فكّ ضغط الملف (Extract All).
  2. انقر مرتين على Journey-of-Light.html فيفتح في المتصفح.
  لا يحتاج إلى إنترنت ولا إلى تثبيت أي برنامج. يعمل على ويندوز وماك ولينكس
  في Chrome وEdge وFirefox وSafari الحديثة. إن كان الجهاز بطيئًا فاضغط زر «الجودة».

English
  1. Unzip the file (right-click > Extract All on Windows; double-click on Mac).
  2. Double-click Journey-of-Light.html; it opens in your web browser.
  No internet and no installation needed. Works on Windows, macOS and Linux in recent
  Chrome, Edge, Firefox and Safari. On a slow computer, press the "Quality" button.

Français
  1. Décompressez le fichier (clic droit > Extraire tout sous Windows ; double-clic sur Mac).
  2. Double-cliquez sur Journey-of-Light.html : il s'ouvre dans votre navigateur.
  Ni internet ni installation nécessaires. Fonctionne sous Windows, macOS et Linux avec
  Chrome, Edge, Firefox et Safari récents. Sur un ordinateur lent, appuyez sur « Qualité ».
`;
fs.writeFileSync(OUT + '/README.txt', readme.replace(/\n/g, '\r\n'));
/* zip files, written with Node only (no Python or other tool needed) */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(out, entries) {
  const local = [], central = []; let off = 0;
  for (const [name, file] of entries) {
    const data = fs.readFileSync(file), comp = zlib.deflateRawSync(data, { level: 9 }), crc = crc32(data), nm = Buffer.from(name.replace(/\\/g, '/'), 'utf8');
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    local.push(h, nm, comp); central.push(c, nm); off += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10);
  e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16); fs.writeFileSync(out, Buffer.concat([...local, cd, e]));
}
zip(OUT + '/Journey-of-Light-offline.zip', [['Journey-of-Light/Journey-of-Light.html', OUT + '/Journey-of-Light.html'], ['Journey-of-Light/README.txt', OUT + '/README.txt']]);
const webFiles = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else webFiles.push([path.relative(W, p), p]); } })(W);
zip(OUT + '/Journey-of-Light-web.zip', webFiles);
console.log('zips:', mb(OUT + '/Journey-of-Light-offline.zip'), mb(OUT + '/Journey-of-Light-web.zip'));
})().catch(e => { console.error(e); process.exit(2); });
