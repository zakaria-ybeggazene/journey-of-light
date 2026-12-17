// Makes the site icons and the link-preview image from game_v2/favicon.svg, using the installed Microsoft Edge (or Chrome).
// Usage, from tools/:  npm install  (once), then  node make_icons.js
// Writes into game_v2/: favicon.ico (16, 32, 48), favicon-96x96.png, apple-touch-icon.png, icon-192.png, icon-512.png,
// icon-maskable-512.png and og-image.jpg (1200×630, the station 29 render (the Conquest) with the title).
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core');
const G = path.join(__dirname, '../game_v2'), svg = fs.readFileSync(G + '/favicon.svg', 'utf8');
const fileUrl = p => 'file:///' + path.resolve(p).replace(/\\/g, '/');
/* square, full-bleed variant: no rounded corners (iOS and Android crop the icon themselves); maskable also shrinks the drawing into the safe zone */
const square = (k = 1) => svg.replace(/<rect([^>]*) rx="\d+"/, '<rect$1').replace(/(<circle cx="256" cy="300")/, `<g transform="translate(256 262) scale(${k}) translate(-256 -262)">$1`).replace('</svg>', '</g></svg>');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch({ channel: 'chrome' }));
  const page = await browser.newPage();
  async function png(src, size) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${src}`);
    return page.screenshot({ omitBackground: true, type: 'png' });
  }
  const out = (f, b) => { fs.writeFileSync(G + '/' + f, b); console.log(f, b.length, 'bytes'); };
  out('favicon-96x96.png', await png(svg, 96));
  out('icon-192.png', await png(svg, 192));
  out('icon-512.png', await png(svg, 512));
  out('apple-touch-icon.png', await png(square(), 180));
  out('icon-maskable-512.png', await png(square(0.8), 512));
  /* favicon.ico holding PNG images */
  const imgs = [16, 32, 48]; const data = []; for (const s of imgs) data.push(await png(svg, s));
  const head = Buffer.alloc(6 + 16 * imgs.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4); let off = head.length;
  imgs.forEach((s, i) => { const e = 6 + 16 * i; head[e] = s; head[e + 1] = s; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(data[i].length, e + 8); head.writeUInt32LE(off, e + 12); off += data[i].length; });
  out('favicon.ico', Buffer.concat([head, ...data]));
  /* link preview */
  const css = fs.readFileSync(path.join(__dirname, '../build/fonts/fonts.css'), 'utf8').replace(/url\((fonts\/[^)]+)\)/g, (m, f) => `url(${fileUrl(path.join(__dirname, '../build', f))})`);
  const tmp = path.join(require('os').tmpdir(), 'nur-og.html');
  fs.writeFileSync(tmp, `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>${css}
    html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#120c1f}
    .bg{position:absolute;inset:0;background:url(${fileUrl(path.join(__dirname, '../renders_v3/st29.jpg'))}) -250px 0/auto 630px no-repeat}
    .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,12,31,0) 0%,rgba(18,12,31,.1) 38%,rgba(18,12,31,.88) 56%,#120c1f 70%)}
    .t{position:absolute;top:0;bottom:0;right:64px;width:560px;display:flex;flex-direction:column;justify-content:center;text-align:center;color:#fbf3e2}
    h1{margin:0;font:700 112px/1.1 'Reem Kufi';color:#f6dca0;text-shadow:0 0 40px rgba(246,220,160,.45)}
    .sub{font:400 34px/1.5 Amiri;margin:14px 0 22px;color:#f1e3c4}
    .lat{font:600 27px/1.4 Literata;direction:ltr;color:#e8b85c}
    .ic{width:96px;height:96px;margin:0 auto 18px}.ic svg{width:96px;height:96px}</style>
    <div class="bg"></div><div class="shade"></div>
    <div class="t"><div class="ic">${svg}</div><h1>رحلة النور</h1><div class="sub">السيرة النبوية في خمس وثلاثين محطة<br>حكاية، وعِبَر، واختبار</div><div class="lat">Journey of Light · Le Voyage de la Lumière</div></div></html>`);
  await page.setViewportSize({ width: 1200, height: 630 }); await page.goto(fileUrl(tmp)); await page.evaluate(() => document.fonts.ready);
  out('og-image.jpg', await page.screenshot({ type: 'jpeg', quality: 86 }));
  fs.rmSync(tmp); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
