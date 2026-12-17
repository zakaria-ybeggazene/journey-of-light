// رحلة النور 2: three Arabic (RTL) decks built from ../game_v2/data.js.
// Slide art = renders of the game's 3D dioramas (img/stNN.jpg). The Prophet ﷺ, his household, the caliphs,
// the companions promised paradise and the angels appear only as light.
const fs = require('fs'), path = require('path'), vm = require('vm');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');

/* the Arabic text comes from the same editable files as the game (game_v2/content/ar) */
const Content = require('../game_v2/js/content.js');
let D, ST, ERA;
const ar = n => String(n).replace(/\d/g, d => '0123456789'[d]);
const IMG = i => path.join(__dirname, 'img', `st${String(i + 1).padStart(2, '0')}.jpg`);

const THEME = { name: 'Rihlat al-Nur 2', headFontFace: 'Sakkal Majalla', bodyFontFace: 'Arial',
  colors: { dk1: '1A1230', lt1: 'FFFFFF', dk2: '3A2A1A', lt2: 'F6EEDC', accent1: 'E8B85C', accent2: 'C8553D', accent3: '2E8B6E',
            accent4: '7A6CC4', accent5: 'D9A441', accent6: '8F6A46', hlink: 'C8553D', folHlink: '7A6CC4' } };
const HEX = { night: '1A1230', gold: 'E8B85C', pale: 'F6DCA0', sand: 'F6EEDC', ink: '2A1A10', white: 'FFFFFF', muted: '7A6A5A', card: '2A2040' };
const FOOT = 'رحلة النور: السيرة النبوية حكايةً وعِبَرًا';

const DECKS = [
  { file: '01_قبل_البعثة_والعهد_المكي.pptx', title: 'من عام الفيل إلى بيعة العقبة', sub: 'قبل البعثة والعهد المكي', from: 0, to: 16, cover: 5 },
  { file: '02_الهجرة_وبناء_الدولة.pptx', title: 'من الهجرة إلى حديث الإفك', sub: 'الهجرة والسنوات الأولى في المدينة', from: 17, to: 23, cover: 18 },
  { file: '03_من_الحديبية_إلى_الرفيق_الأعلى.pptx', title: 'من الحديبية إلى الرفيق الأعلى', sub: 'الفتح والوفود والوداع', from: 24, to: 34, cover: 28 }
];
const T = o => Object.assign({ isTextBox: true, rtlMode: true, lang: 'ar-SA', align: 'right', valign: 'top', margin: 0 }, o);

async function build(deck, di) {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9'; pres.rtlMode = true;
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = 'رحلة النور: ' + deck.title; pres.author = 'رحلة النور'; pres.subject = 'السيرة النبوية: حكاية وعِبَر';
  pres.defineSlideMaster({ title: 'DARK', background: { color: HEX.night },
    objects: [{ text: { text: FOOT, options: { x: 3.5, y: 5.25, w: 6, h: 0.25, fontSize: 10, color: 'B8A98A', rtlMode: true, align: 'right', isTextBox: true, margin: 0 } } }],
    slideNumber: { x: 0.35, y: 5.22, w: 0.5, h: 0.25, fontSize: 10, color: 'B8A98A' } });
  pres.defineSlideMaster({ title: 'LIGHT', background: { color: HEX.white },
    objects: [{ text: { text: FOOT, options: { x: 3.5, y: 5.25, w: 6, h: 0.25, fontSize: 10, color: HEX.muted, rtlMode: true, align: 'right', isTextBox: true, margin: 0 } } }],
    slideNumber: { x: 0.35, y: 5.22, w: 0.5, h: 0.25, fontSize: 10, color: HEX.muted } });

  /* cover */
  pres.addSection({ title: 'الافتتاح' });
  let s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'الافتتاح' });
  s.addImage({ path: IMG(deck.cover), x: 0, y: 0, w: 10, h: 5.625, objectName: 'cover art' });
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 5.625, fill: { color: HEX.night, transparency: 35 }, line: { type: 'none' } });
  s.addText('رحلة النور', T({ x: 0.6, y: 0.9, w: 8.8, h: 0.6, fontSize: 24, color: HEX.gold, fontFace: THEME.headFontFace }));
  s.addText(deck.title, T({ x: 0.6, y: 1.5, w: 8.8, h: 1.3, fontSize: 48, bold: true, color: HEX.white, fontFace: THEME.headFontFace }));
  s.addText(`الجزء ${ar(di + 1)} من 3، ${deck.sub}، المحطات ${ar(deck.from + 1)}–${ar(deck.to + 1)}`, T({ x: 0.6, y: 2.9, w: 8.8, h: 0.45, fontSize: 18, color: HEX.pale }));
  s.addText('في كل محطة: الحكاية، ثم العِبَر مع مصدر كل عبرة وصفحتها، وأسئلة للنقاش في ملاحظات المتحدث.', T({ x: 2.6, y: 3.6, w: 6.8, h: 0.8, fontSize: 14, color: 'E9DFC8' }));
  s.addNotes('في الصور: النور الذهبي رمز للنبي ﷺ، والأنوار الصغيرة الشاحبة رمز لأزواجه وآل بيته والخلفاء الراشدين وكبار الصحابة المبشرين بالجنة، وأعمدة الضوء رمز للملائكة؛ فلا يُصوَّر أحد منهم.');

  /* roadmap */
  pres.addSection({ title: 'خريطة الجزء' });
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'خريطة الجزء' });
  s.addText('محطات هذا الجزء', T({ x: 0.5, y: 0.35, w: 9, h: 0.6, fontSize: 36, bold: true, color: HEX.ink, fontFace: THEME.headFontFace }));
  const items = ST.slice(deck.from, deck.to + 1), n = items.length, cols = n > 9 ? 2 : 1, per = Math.ceil(n / cols);
  items.forEach((st, k) => {
    const col = Math.floor(k / per), row = k % per, colW = 9 / cols, x = 9.5 - (col + 1) * colW, y = 1.15 + row * (3.85 / per);
    s.addShape(pres.shapes.OVAL, { x: x + colW - 0.42, y: y + 0.02, w: 0.34, h: 0.34, fill: { color: ERA[st.era].color.slice(1) }, line: { type: 'none' }, objectName: 'station dot' });
    s.addText(ar(deck.from + k + 1), T({ x: x + colW - 0.42, y: y + 0.02, w: 0.34, h: 0.34, fontSize: 11, bold: true, color: HEX.white, align: 'center', valign: 'middle' }));
    s.addText([{ text: st.title, options: { bold: true, color: HEX.ink } }, { text: '   ' + st.when + '   ' + ar(st.lessons.length) + ' عِبَر', options: { color: HEX.muted, fontSize: 11 } }],
      T({ x, y, w: colW - 0.55, h: 0.38, fontSize: 14, valign: 'middle' }));
  });

  /* stations */
  let lastEra = null;
  for (let i = deck.from; i <= deck.to; i++) {
    const st = ST[i], e = ERA[st.era], ec = e.color.slice(1);
    if (st.era !== lastEra) {
      lastEra = st.era; pres.addSection({ title: e.name });
      s = pres.addSlide({ masterName: 'DARK', sectionTitle: e.name });
      s.addImage({ path: IMG(i), x: 0, y: 0, w: 10, h: 5.625, objectName: 'era art' });
      s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 3.3, w: 10, h: 2.325, fill: { color: HEX.night, transparency: 15 }, line: { type: 'none' } });
      s.addText(e.name, T({ x: 0.6, y: 3.55, w: 8.8, h: 0.9, fontSize: 44, bold: true, color: HEX.white, fontFace: THEME.headFontFace }));
      s.addText(`يبدأ بالمحطة ${ar(i + 1)}: ${st.title}`, T({ x: 0.6, y: 4.45, w: 8.8, h: 0.4, fontSize: 16, color: HEX.gold }));
    }
    /* story slide */
    s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: e.name });
    s.addImage({ path: IMG(i), x: 0, y: 0, w: 4.1, h: 5.625, sizing: { type: 'cover', w: 4.1, h: 5.625 }, objectName: 'station art' });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.3, y: 0.3, w: 1.15, h: 0.42, rectRadius: 0.08, fill: { color: ec }, line: { type: 'none' } });
    s.addText('المحطة ' + ar(i + 1), T({ x: 0.3, y: 0.3, w: 1.15, h: 0.42, fontSize: 13, bold: true, color: HEX.white, align: 'center', valign: 'middle' }));
    s.addText(st.title, T({ x: 4.45, y: 0.3, w: 5.15, h: 0.62, fontSize: 30, bold: true, color: HEX.ink, fontFace: THEME.headFontFace, fit: 'shrink' }));
    s.addText(st.when, T({ x: 4.45, y: 0.95, w: 5.15, h: 0.3, fontSize: 12, color: ec }));
    const longQuote = st.quote.t.length > 150; /* a long verse gets a slide of its own */
    s.addText(st.adult, T({ x: 4.45, y: 1.38, w: 5.15, h: longQuote ? 3.85 : 2.75, fontSize: 13.5, color: HEX.ink, lineSpacingMultiple: 1.05, fit: 'shrink' }));
    if (st.quote.t && !longQuote) {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 4.45, y: 4.22, w: 5.15, h: 0.92, rectRadius: 0.08, fill: { color: HEX.sand }, line: { type: 'none' }, objectName: 'quote card' });
      s.addText([{ text: st.quote.t, options: { fontSize: 14, bold: true, color: HEX.ink, breakLine: !!st.quote.s } }, ...(st.quote.s ? [{ text: st.quote.s, options: { fontSize: 10.5, color: HEX.muted } }] : [])],
        T({ x: 4.6, y: 4.28, w: 4.85, h: 0.82, valign: 'middle', fit: 'shrink' }));
    }
    const refs = (st.hadith || []).map((x, k) => `${ar(k + 1)}. ${x.t}\n   ${x.ref}${x.narrator ? '، الراوي: ' + x.narrator : ''}${x.grade ? '، الحكم: ' + x.grade : ''}${x.chain ? '\n   السند: ' + x.chain : ''}`).join('\n');
    s.addNotes(`للصغار: ${st.kid}\n\nحقائق:\n` + st.facts.map(f => '• ' + f).join('\n') + (refs ? '\n\nتخريج الأحاديث:\n' + refs : '') + '\n\nتذكير: النور في الصورة رمز، ولا يُصوَّر النبي ﷺ.');
    if (longQuote) {
      s = pres.addSlide({ masterName: 'DARK', sectionTitle: e.name });
      s.addText([{ text: st.quote.t, options: { fontSize: 24, color: HEX.pale, breakLine: true, fontFace: THEME.headFontFace } }, { text: st.quote.s, options: { fontSize: 13, color: HEX.gold } }],
        T({ x: 0.9, y: 0.6, w: 8.2, h: 4.4, align: 'center', valign: 'middle', fit: 'shrink', paraSpaceAfter: 10 }));
      s.addNotes('آية تتصل بأحداث المحطة: ' + st.title);
    }

    /* lessons: 6 cards per slide */
    const L = st.lessons, pages = Math.ceil(L.length / 6), per = Math.ceil(L.length / pages);
    for (let p = 0; p < pages; p++) {
      s = pres.addSlide({ masterName: 'DARK', sectionTitle: e.name });
      s.addText(`${st.title}: العِبَر والدروس${pages > 1 ? ` (${ar(p + 1)}/${ar(pages)})` : ''}`, T({ x: 0.5, y: 0.28, w: 9, h: 0.6, fontSize: 28, bold: true, color: HEX.white, fontFace: THEME.headFontFace, fit: 'shrink' }));
      const part = L.slice(p * per, p * per + per), cw = 4.35, ch = 1.2, gap = 0.3;
      part.forEach((l, k) => {
        const col = k % 2, row = Math.floor(k / 2), x = 9.5 - (col + 1) * cw - col * gap, y = 1.05 + row * (ch + 0.12), num = p * per + k + 1;
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: ch, rectRadius: 0.08, fill: { color: HEX.card }, line: { type: 'none' }, objectName: 'lesson card' });
        s.addShape(pres.shapes.OVAL, { x: x + cw - 0.48, y: y + 0.14, w: 0.36, h: 0.36, fill: { color: ec }, line: { type: 'none' } });
        s.addText(ar(num), T({ x: x + cw - 0.48, y: y + 0.14, w: 0.36, h: 0.36, fontSize: 12, bold: true, color: HEX.white, align: 'center', valign: 'middle' }));
        s.addText([{ text: l.t, options: { fontSize: 13, color: 'F3EAD6', breakLine: true } }, { text: l.s, options: { fontSize: 10, color: HEX.gold } }],
          T({ x: x + 0.15, y: y + 0.1, w: cw - 0.75, h: ch - 0.2, valign: 'middle', fit: 'shrink', paraSpaceAfter: 2 }));
      });
      if (p === pages - 1) s.addNotes('أسئلة للنقاش:\n' + st.quiz.map((q, k) => `${ar(k + 1)}. ${q[0]}\n   الجواب: ${q[1][q[2]]}`).join('\n'));
      else s.addNotes('المصادر مذكورة تحت كل عبرة مع رقم الصفحة.');
    }
  }

  /* closing */
  pres.addSection({ title: 'الختام' });
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'الختام' });
  s.addImage({ path: IMG(deck.to), x: 5.4, y: 0.35, w: 4.25, h: 4.7, sizing: { type: 'cover', w: 4.25, h: 4.7 }, objectName: 'closing art' });
  s.addText(di < 2 ? 'وتستمر الرحلة…' : 'وتمّت الرحلة', T({ x: 0.5, y: 0.5, w: 4.4, h: 0.8, fontSize: 36, bold: true, color: HEX.gold, fontFace: THEME.headFontFace }));
  s.addText(di < 2 ? `في الجزء ${ar(di + 2)}: ${DECKS[di + 1].title}` : 'سيرة كاملة في خمس وثلاثين محطة، من عام الفيل إلى الرفيق الأعلى.', T({ x: 0.5, y: 1.3, w: 4.4, h: 0.6, fontSize: 15, color: HEX.white }));
  s.addText([{ text: 'المصادر', options: { bold: true, color: HEX.gold, breakLine: true } },
    ...D.sources.map((x, k) => ({ text: `${x.t}، ${x.a}`, options: { bullet: true, breakLine: k < D.sources.length - 1 } }))],
    T({ x: 0.5, y: 2.0, w: 4.4, h: 2.5, fontSize: 11.5, color: 'E9DFC8', paraSpaceAfter: 3, fit: 'shrink' }));
  s.addText('أرقام الصفحات بحسب طبعات الكتب في المكتبة الشاملة. الصور من مشاهد لعبة «رحلة النور».', T({ x: 0.5, y: 4.6, w: 4.4, h: 0.45, fontSize: 10, color: 'B8A98A' }));

  const out = path.join(__dirname, deck.file);
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log('wrote', out);
}
(async () => {
  const read = p => fs.promises.readFile(path.join(__dirname, '../game_v2', p), 'utf8');
  const { index, all } = await Content.load(read, ['ar']);
  D = Content.build(index, all.ar.iface, all.ar.files, 'ar'); ST = D.stations; ERA = Object.fromEntries(D.eras.map(e => [e.id, e]));
  for (let i = 0; i < DECKS.length; i++) await build(DECKS[i], i);
})();
