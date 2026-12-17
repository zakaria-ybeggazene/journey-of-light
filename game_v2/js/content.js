/* Journey of Light: reads the editable text files in content/ (no code to touch when the text changes).
   Used by the game (browser), by check.html, and by the Node build, check and deck scripts.
   File format: see content/HOW-TO-EDIT.md. */
(function (root) {
  'use strict';
  const LANGS = ['ar', 'en', 'fr'];

  /* ---------- small helpers ---------- */
  const clean = t => String(t).replace(/^﻿/, '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const firstWord = h => h.trim().split(/[\s|(]/)[0].toLowerCase();
  const KEY = /^([A-Za-z][\w.-]*)\s*:\s?(.*)$/;

  /* content/stations.txt: the eras and the order of the stations */
  function parseIndex(text) {
    const eras = [], stations = []; let part = '';
    clean(text).split('\n').forEach((raw, n) => {
      const line = raw.replace(/(^|\s)#(\s.*)?$/, '').trim(); if (!line) return; /* "# note" is a comment; "#d9a441" is a colour */
      const sec = line.match(/^\[(\w+)\]$/); if (sec) { part = sec[1].toLowerCase(); return; }
      const w = line.split(/\s+/);
      if (part === 'eras') eras.push({ id: w[0], color: w[1] || '#e8b85c' });
      else if (part === 'stations') {
        const file = w[0], id = file.replace(/^\d+[-_]/, '');
        stations.push({ file, id, era: w[1], scene: w[2] || id, event: !/^(no|non|لا)$/i.test(w[3] || 'yes'), line: n + 1 });
      }
    });
    return { eras, stations };
  }

  /* content/<lang>/interface.md: buttons and messages, era names, book list */
  function parseInterface(text) {
    const ui = {}, eras = {}, sources = []; let part = 'text', cur = null;
    clean(text).split('\n').forEach(raw => {
      const line = raw.trim(); if (!line || /^#\s/.test(line)) return;
      if (/^##\s/.test(line)) { part = firstWord(line.slice(3)); return; }
      if (part === 'sources') {
        if (/^[-*]\s+/.test(line)) { cur = { t: line.replace(/^[-*]\s+/, ''), a: '' }; sources.push(cur); }
        else { const m = line.match(/^(author|by)\s*:\s*(.*)$/i); if (m && cur) cur.a = m[2]; }
        return;
      }
      const m = line.match(KEY); if (!m) return;
      if (part === 'eras') eras[m[1]] = m[2]; else ui[m[1]] = m[2];
    });
    return { ui, eras, sources };
  }

  /* content/<lang>/NN-id.md: one station */
  function parseStation(text) {
    const S = { title: '', when: '', kid: '', adult: '', quote: { t: '', s: '' }, facts: [], lessons: [], quiz: [], hadith: [], labels: {} };
    let sec = 'head', buf = [], item = null;
    const para = () => buf.join('\n').trim().split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).join('\n\n');
    const flush = () => {
      if (sec === 'kid' || sec === 'adult') S[sec] = para();
      if (sec === 'quote') { const src = []; const rest = buf.filter(l => { const m = l.trim().match(/^source\s*:\s*(.*)$/i); if (m) { src.push(m[1]); return false; } return true; });
        buf = rest; S.quote = { t: para(), s: src.join(' ') }; }
      buf = []; item = null;
    };
    clean(text).split('\n').forEach(raw => {
      const line = raw.trimEnd(), t = line.trim();
      if (/^##\s/.test(t)) { flush(); sec = firstWord(t.slice(3)); return; }
      if (/^#\s/.test(t) && sec === 'head') { S.title = t.slice(2).trim(); return; }
      if (sec === 'head') { const m = t.match(/^when\s*:\s*(.*)$/i); if (m) S.when = m[1]; return; }
      if (sec === 'kid' || sec === 'adult' || sec === 'quote') { buf.push(line); return; }
      if (!t) return;
      if (sec === 'facts') { if (/^[-*]\s+/.test(t)) { item = { t: t.replace(/^[-*]\s+/, '') }; S.facts.push(item); } else if (item) item.t += ' ' + t; return; }
      if (sec === 'lessons') {
        const m = t.match(/^source\s*:\s*(.*)$/i);
        if (m && item) { item.s = m[1]; return; }
        if (/^(\d+[.)]|[-*])\s+/.test(t)) { item = { t: t.replace(/^(\d+[.)]|[-*])\s+/, ''), s: '' }; S.lessons.push(item); } else if (item) item.t += ' ' + t;
        return;
      }
      if (sec === 'quiz') {
        const o = t.match(/^[-*]\s*\[([ xX✓]?)\]\s*(.*)$/);
        if (o && item) { if (o[1].trim()) item.right.push(item.opts.length); item.opts.push(o[2]); return; }
        if (/^\d+[.)]\s+/.test(t)) { item = { q: t.replace(/^\d+[.)]\s+/, ''), opts: [], right: [] }; S.quiz.push(item); } else if (item && !item.opts.length) item.q += ' ' + t;
        return;
      }
      if (sec === 'hadith') {
        const m = t.match(/^(ref|narrator|chain|grade)\s*:\s*(.*)$/i);
        if (m && item) { item[m[1].toLowerCase()] = m[2]; return; }
        if (/^(\d+[.)]|[-*])\s+/.test(t)) { item = { t: t.replace(/^(\d+[.)]|[-*])\s+/, ''), ref: '', narrator: '', chain: '', grade: '' }; S.hadith.push(item); } else if (item) item.t += ' ' + t;
        return;
      }
      if (sec === 'labels') { const m = t.match(KEY); if (m) S.labels[m[1]] = m[2]; }
    });
    flush();
    return S;
  }

  /* all the files of one language → the game's data (window.SEERAH shape) */
  function build(index, iface, files, lang) {
    const stations = index.stations.map(st => {
      const p = files[st.file] || {};
      return { id: st.id, era: st.era, scene: st.scene, event: st.event, title: p.title || st.id, when: p.when || '', kid: p.kid || '', adult: p.adult || '',
        facts: (p.facts || []).map(f => f.t), quote: p.quote || { t: '', s: '' }, lessons: (p.lessons || []).map(l => ({ t: l.t, s: l.s })),
        quiz: (p.quiz || []).map(z => [z.q, z.opts, z.right[0] || 0]), hadith: p.hadith || [], labels: p.labels || {} };
    });
    return { lang, eras: index.eras.map(e => ({ id: e.id, color: e.color, name: iface.eras[e.id] || e.id })), stations, sources: iface.sources, ui: iface.ui };
  }

  /* checks: what a maintainer can get wrong (counts that differ between languages, a quiz without one right answer…) */
  function validate(index, all) {
    const errors = [], warnings = [], E = (f, m) => errors.push(f + ': ' + m), Wn = (f, m) => warnings.push(f + ': ' + m);
    const EASTERN = /[\u0660-\u0669\u06F0-\u06F9]/, DASH = /[\u2014\u2015]/, ARABIC = /[\u0600-\u06FF]/;
    const near = (s, re) => { const i = s.search(re); return '«…' + s.slice(Math.max(0, i - 40), i + 40) + '…»'; };
    const textCheck = (f, s, lang) => { if (DASH.test(s)) E(f, 'em-dash (long dash): use a comma, a colon, brackets or two sentences: ' + near(s, DASH));
      if (EASTERN.test(s)) E(f, 'Eastern Arabic digits (٠-٩): use 0-9: ' + near(s, EASTERN));
      if (lang !== 'ar' && ARABIC.test(s.replace(/ﷺ/g, ''))) Wn(f, 'Arabic letters left in the ' + lang + ' text: «' + s.slice(0, 80) + '»'); };
    const ids = new Set(); index.stations.forEach(s => { if (ids.has(s.id)) E('stations.txt', 'station "' + s.id + '" is listed twice'); ids.add(s.id);
      if (!index.eras.find(e => e.id === s.era)) E('stations.txt line ' + s.line, 'unknown era "' + s.era + '"'); });
    const ar = all.ar;
    for (const lang of Object.keys(all)) {
      const L = all[lang];
      if (!L.iface) { E(lang + '/interface.md', 'missing'); continue; }
      for (const [k, v] of Object.entries(L.iface.ui)) textCheck(lang + '/interface.md (' + k + ')', v, lang);
      if (lang !== 'ar' && ar.iface) { for (const k of Object.keys(ar.iface.ui)) if (!(k in L.iface.ui)) E(lang + '/interface.md', 'line "' + k + ':" is missing');
        for (const e of index.eras) if (!L.iface.eras[e.id]) E(lang + '/interface.md', 'era "' + e.id + '" has no name');
        if (L.iface.sources.length !== ar.iface.sources.length) E(lang + '/interface.md', L.iface.sources.length + ' books in "sources", the Arabic has ' + ar.iface.sources.length); }
      index.stations.forEach(st => {
        const f = lang + '/' + st.file + '.md', S = L.files[st.file];
        if (!S) { E(f, 'file missing'); return; }
        ['title', 'kid', 'adult'].concat(st.event ? ['when'] : []).forEach(k => { if (!S[k]) E(f, '"' + k + '" is empty'); });
        if (!S.facts.length) E(f, 'no facts'); if (!S.lessons.length) E(f, 'no lessons'); if (!S.quiz.length) E(f, 'no quiz questions');
        S.lessons.forEach((l, i) => { if (!l.s) E(f, 'lesson ' + (i + 1) + ' has no "source:" line'); });
        S.hadith.forEach((x, i) => { if (!x.ref) E(f, 'hadith ' + (i + 1) + ' has no "ref:" line (book and number)'); });
        S.quiz.forEach((z, i) => { if (z.opts.length < 2) E(f, 'question ' + (i + 1) + ' has fewer than 2 answers');
          if (z.right.length !== 1) E(f, 'question ' + (i + 1) + ' must have exactly one right answer marked [x] (has ' + z.right.length + ')'); });
        const strings = [S.title, S.when, S.kid, S.adult, S.quote.t, S.quote.s, ...S.facts.map(x => x.t), ...S.lessons.flatMap(x => [x.t, x.s]), ...S.quiz.flatMap(z => [z.q, ...z.opts]), ...S.hadith.flatMap(x => [x.t, x.ref, x.narrator, x.grade]), ...Object.values(S.labels)];
        strings.forEach(s => s && textCheck(f, s, lang));
        const A = ar && ar.files[st.file]; if (lang === 'ar' || !A) return;
        if (S.facts.length !== A.facts.length) E(f, S.facts.length + ' facts, the Arabic has ' + A.facts.length);
        if (S.lessons.length !== A.lessons.length) E(f, S.lessons.length + ' lessons, the Arabic has ' + A.lessons.length + ' (keep the same order)');
        if (S.quiz.length !== A.quiz.length) E(f, S.quiz.length + ' questions, the Arabic has ' + A.quiz.length);
        S.quiz.forEach((z, i) => { const a = A.quiz[i]; if (!a) return; if (z.opts.length !== a.opts.length) E(f, 'question ' + (i + 1) + ' has ' + z.opts.length + ' answers, the Arabic has ' + a.opts.length);
          else if (z.right.length === 1 && a.right.length === 1 && z.right[0] !== a.right[0]) E(f, 'question ' + (i + 1) + ': the right answer is number ' + (z.right[0] + 1) + ', in the Arabic it is number ' + (a.right[0] + 1)); });
        if (S.hadith.length !== A.hadith.length) E(f, S.hadith.length + ' hadith references, the Arabic has ' + A.hadith.length + ' (keep the same order)');
        if (!!S.quote.t !== !!A.quote.t) E(f, 'the quote is ' + (S.quote.t ? 'filled' : 'empty') + ' but the Arabic one is not');
        for (const k of Object.keys(A.labels)) if (!(k in S.labels)) E(f, 'scene label "' + k + ':" is missing');
        for (const k of Object.keys(S.labels)) if (!(k in A.labels)) Wn(f, 'scene label "' + k + ':" is not in the Arabic file (unused)');
      });
    }
    return { errors, warnings };
  }

  /* loading: in the browser with fetch (or from window.__CONTENT in the single-file build), in Node from disk */
  async function load(readText, langs) {
    const index = parseIndex(await readText('content/stations.txt'));
    const all = {};
    for (const lang of langs) {
      const L = all[lang] = { iface: null, files: {} };
      const jobs = [readText('content/' + lang + '/interface.md').then(t => { L.iface = parseInterface(t); }, () => {})];
      index.stations.forEach(st => jobs.push(readText('content/' + lang + '/' + st.file + '.md').then(t => { L.files[st.file] = parseStation(t); }, () => {})));
      await Promise.all(jobs);
    }
    return { index, all };
  }

  const API = { LANGS, parseIndex, parseInterface, parseStation, build, validate, load };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.Content = API;
  if (root.CONTENT_CHECK_ONLY) return; /* check.html uses the functions above only */

  /* ---------- the browser side: pick the language, load it, fill the page ---------- */
  const KEYL = 'nur2.lang';
  let lang = 'ar';
  try { lang = JSON.parse(localStorage.getItem(KEYL)) || 'ar'; } catch (e) { lang = 'ar'; }
  const q = new URLSearchParams(location.search).get('lang'); if (q) lang = q;
  if (!LANGS.includes(lang)) lang = 'ar';
  const H = document.documentElement; H.lang = lang; H.dir = lang === 'ar' ? 'rtl' : 'ltr';

  const readText = p => (root.__CONTENT && p in root.__CONTENT) ? Promise.resolve(root.__CONTENT[p])
    : fetch(p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.text(); });

  root.CONTENT_READY = (async () => {
    const langs = lang === 'ar' ? ['ar'] : ['ar', lang];
    const { index, all } = await load(readText, langs);
    const ar = all.ar, L = all[lang];
    /* anything missing in a translation falls back to the Arabic, so the game still runs while a translation is being written */
    if (lang !== 'ar') { for (const st of index.stations) if (!L.files[st.file]) L.files[st.file] = ar.files[st.file];
      if (!L.iface) L.iface = ar.iface; else for (const k in ar.iface.ui) if (!(k in L.iface.ui)) L.iface.ui[k] = ar.iface.ui[k]; }
    const report = validate(index, all);
    if (report.errors.length) console.warn('Content check: ' + report.errors.length + ' problem(s). Open check.html for the list.\n' + report.errors.slice(0, 20).join('\n'));
    const D = build(index, L.iface, L.files, lang), ui = D.ui;
    root.SEERAH = D;

    const fmt = s => (...a) => String(s).replace(/\{(\d)\}/g, (m, n) => a[n - 1] !== undefined ? a[n - 1] : m);
    const t = k => { const v = ui[k] !== undefined ? ui[k] : ar.iface.ui[k]; if (v === undefined) return k; return /\{\d\}/.test(v) ? fmt(v) : v; };
    root.I18N = {
      lang, ui, rtl: lang === 'ar', t,
      /* a scene label of the station being built (world.js sets I18N.station before each scene) */
      station: null,
      lbl: k => { const s = root.I18N.station; const v = s && s.labels[k]; if (v === undefined) { if (s) console.warn('scene label "' + k + '" missing in ' + lang + '/' + s.id); return k; } return v; },
      set(l) { try { localStorage.setItem(KEYL, JSON.stringify(l)); } catch (e) { } const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); }
    };

    /* static page text */
    document.title = t('title');
    const set = (sel, k, attr) => { const e = document.querySelector(sel); if (!e) return; const v = t(k); if (attr) e.setAttribute(attr, v); else e.textContent = v; };
    set('#start h1', 'title'); set('#start .sub', 'sub'); set('#chooseTxt', 'choose'); set('#mKid', 'mKid'); set('#mAdult', 'mAdult'); set('#go', 'go'); set('#load', 'loading');
    set('#note1', 'note1'); set('#note2', 'note2'); set('#hint', 'hint'); set('#enter', 'enterSt'); set('#prev', 'prev'); set('#next', 'next'); set('#idx', 'idx');
    set('#srcBtn', 'src'); set('#close', 'close', 'aria-label'); set('#idxClose', 'closeX'); set('#index h2', 'idxTitle'); set('#order h2', 'orderTitle'); set('#orderHelp', 'orderHelp');
    set('#restart', 'restart'); set('#oCheck', 'check'); set('#oNew', 'newSet'); set('#oClose', 'close'); set('#sources h2', 'srcTitle'); set('#srcIntro', 'srcIntro'); set('#modelsH', 'models'); set('#creditsP', 'credits');
    set('#srcClose', 'close'); set('#resetView', 'resetView', 'aria-label'); set('#resetView', 'resetView', 'title');
    set('#viewBtn', 'viewScene', 'aria-label'); set('#viewBtn', 'viewScene', 'title'); set('#showUI', 'showText'); set('#grip', 'slidePanel', 'aria-label'); set('#grip', 'slidePanel', 'title');
    set('#c', 'canvas', 'aria-label'); set('#start .modes', 'modesLbl', 'aria-label');
    set('#lblStars', 'stars'); set('#lblMotes', 'motes'); set('#transNote', 'translated');
    document.querySelectorAll('#tabs button').forEach(b => { b.textContent = t({ story: 'tStory', facts: 'tFacts', lessons: 'tLessons', quiz: 'tQuiz' }[b.dataset.t]); });
    const total = document.querySelector('#sTotal'); if (total) total.textContent = String(D.stations.length);
    document.querySelectorAll('.langs').forEach(box => {
      box.innerHTML = [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français']].map(([k, n]) => `<button data-lang="${k}" aria-pressed="${k === lang}" lang="${k}">${n}</button>`).join('');
      box.setAttribute('aria-label', t('langLbl'));
      box.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.lang !== lang) root.I18N.set(b.dataset.lang); });
    });
    return D;
  })();
})(typeof window !== 'undefined' ? window : globalThis);
