/* رحلة النور: اللعبة: اللاعب، الكاميرا، الواجهة، المحطات والاختبارات */
import { THREE, scene, camera, renderer, composer, canvas, store, Q, applyQuality, resize, MAT, initMaterials, loadGLB, loadSkies,
  setSky, updateSky, person, animatePerson, nur, pulses, lightOrbs, sparkSets, flags, manager, ORI, bloom, gtao } from './core.js?v=22';
await window.CONTENT_READY; /* the texts in content/ (js/content.js) */
const I18N = window.I18N, tx = I18N.t;
import { buildWorld, walkers, ticks, mixers, ar } from './world.js?v=22';

const D = window.SEERAH, ST = D.stations, N = ST.length;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let mode = store.get('mode', 'adult');
const done = new Set(store.get('done', []));
let motes = store.get('motes', 0);
const taken = new Set(store.get('taken', []));

/* ---------- loading ---------- */
manager.onProgress = (u, a, b) => { if (!$('#go').disabled) return; $('#load').textContent = tx('loading') + ' ' + ar(Math.round(a / b * 100)) + '%'; };
const GLBS = ['camel', 'horse', 'elephant', 'palm', 'namaqualand_boulder_02', 'namaqualand_boulder_04', 'namaqualand_boulder_05',
  'sand_rocks_small_01', 'dead_tree_trunk', 'dry_branches_medium_01', 'shrub_01', 'wild_rooibos_bush',
  'jug_01', 'ceramic_pot', 'planter_pot_clay', 'brass_pot_01', 'wooden_bowl_01', 'wooden_bucket_01', 'wicker_basket_01', 'vintage_oil_lamp', 'wooden_stool_01'];
Object.assign(ORI, { camel: Number(new URLSearchParams(location.search).get('cam') || -Math.PI / 2), elephant: 0, horse: 0, dove: 0 });
const pmrem = new THREE.PMREMGenerator(renderer);
initMaterials();
await Promise.all([loadGLB(GLBS), loadSkies(pmrem), document.fonts ? document.fonts.ready : 0]);
const W = buildWorld(ST);

const { P, curve, CL, tOf, hAt, gates } = W;
gates.forEach((g, i) => { g.lamp.visible = done.has(ST[i].id); });
applyQuality();

/* ---------- light pool for the light orbs ---------- */
const pool = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xffe2a0, 0, 14, 1.6); scene.add(l); return l; });
const _wp = new THREE.Vector3();

/* ---------- motes ---------- */
const moteGeo = new THREE.OctahedronGeometry(0.22), moteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0b8).multiplyScalar(3), fog: false });
const moteList = [];
for (let k = 0; k < N * 4; k++) { const t = 0.03 + k / (N * 4) * 0.94; if (taken.has(k)) continue;
  const p = curve.getPointAt(t), tg = curve.getTangentAt(t), off = Math.sin(k * 1.7) * 1.4;
  const x = p.x - tg.z * off, z = p.z + tg.x * off;
  const m = new THREE.Mesh(moteGeo, moteMat); m.position.set(x, hAt(x, z) + 1.1, z); m.userData.k = k; scene.add(m); moteList.push(m); }

/* ---------- player: a young traveller carrying a book, the same height as everyone else ---------- */
const player = person({ robe: 0xe6dcc4, cloak: 0x3f6f73, head: 'turbanCloth', headColor: 0xf4efe4, beard: false, scale: 1, carry: 'book' });
player.userData.keepArms = true;
scene.add(player);
{ const t = store.get('t', 0.012), p = curve.getPointAt(t); player.position.set(p.x, hAt(p.x, p.z), p.z); }

/* ---------- input ---------- */
let yaw = 0, pitch = 0.32, dist = 9;
/* while a station panel is open the camera orbits the scene: drag, wheel or pinch, and W/S/A/D (Z/S/Q/D) or the arrows */
const PV = { yaw: 0, pitch: 0.34, dist: 25, moved: false };
/* framing: a free area narrower than FIT_REF (width/height of the scene area beside the desktop panel) is fitted to it; FIT_DIST caps how far the camera steps back */
const FIT_REF = 1.0, FIT_DIST = 1.6;
const sideLayout = () => innerWidth > 900 || (innerWidth > innerHeight && innerHeight <= 560);
function resetView() { PV.yaw = 0; PV.pitch = 0.34; PV.dist = 25; PV.moved = false; }
const keys = {};
/* movement uses the physical key position (e.code): W A S D on QWERTY = Z Q S D on AZERTY */
const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };
addEventListener('keydown', e => { if (typing()) return; keys[e.code] = true; keys.shift = e.shiftKey;
  if ((e.key === 'Enter' || e.code === 'KeyE') && !$('#enter').classList.contains('hidden') && !panelOpen) openPanel(near);
  if (e.key === 'Escape' && viewOnly) { setViewOnly(false); return; }
  if (e.key === 'Escape' && !$('#confirm').classList.contains('hidden')) { $('#confirm').classList.add('hidden'); return; }
  if (e.key === 'Escape') { closePanel(); ['#index', '#order', '#sources'].forEach(s => $(s).classList.add('hidden')); } });
addEventListener('keyup', e => { keys[e.code] = false; keys.shift = e.shiftKey; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let drag = null, moved = 0; const touches = new Map(); let pinch = 0;
function turn(dx, dy) { if (panelOpen) { PV.yaw -= dx * 0.006; PV.pitch = Math.min(1.25, Math.max(0.05, PV.pitch + dy * 0.004)); PV.moved = true; }
  else { yaw -= dx * 0.006; pitch = Math.min(1.2, Math.max(0.06, pitch + dy * 0.004)); } }
function zoom(d) { if (panelOpen) { PV.dist = Math.min(60, Math.max(7, PV.dist + d * 2.5)); PV.moved = true; } else dist = Math.min(28, Math.max(4, dist + d)); }
canvas.addEventListener('pointerdown', e => { touches.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY }; moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom((pinch - d) * 0.02); pinch = d; moved = 99; return; }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); turn(dx, dy); drag = { x: e.clientX, y: e.clientY }; });
const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = 0; if (touches.size) { const [x, y] = [...touches.values()][0]; drag = { x, y }; } };
canvas.addEventListener('pointerup', e => { if (drag && moved < 8 && !panelOpen) clickMove(e); lift(e); if (!touches.size) drag = null; });
canvas.addEventListener('pointercancel', e => { lift(e); if (!touches.size) drag = null; });
canvas.addEventListener('wheel', e => { zoom(e.deltaY * 0.01); }, { passive: true });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), camRay = new THREE.Raycaster();
let goal = null, follow = null;
function clickMove(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(W.ground)[0]; if (hit) { goal = hit.point.clone(); follow = null; } }
function nearestT() { let best = 0, bd = 1e9; for (let k = 0; k <= 800; k++) { const t = k / 800, p = curve.getPointAt(t); const d = (p.x - player.position.x) ** 2 + (p.z - player.position.z) ** 2; if (d < bd) { bd = d; best = t; } } return best; }
function walkTo(i) { i = Math.max(0, Math.min(N - 1, i)); follow = { t: nearestT(), target: tOf[i], i }; goal = null; closePanel(); }

/* ---------- audio ---------- */
let AC = null, windGain = null, soundOn = store.get('sound', true);
function initAudio() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)();
  const len = AC.sampleRate * 3, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
  windGain = AC.createGain(); windGain.gain.value = soundOn ? 0.16 : 0; src.connect(f).connect(windGain).connect(AC.destination); src.start();
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg).connect(f.frequency); lfo.start();
} catch (e) { AC = null; } }
function chime(freqs = [880, 1320], vol = 0.08) { if (!AC || !soundOn) return; const t = AC.currentTime;
  freqs.forEach((fq, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = fq;
    g.gain.setValueAtTime(0, t + i * 0.08); g.gain.linearRampToValueAtTime(vol, t + i * 0.08 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 1.2);
    o.connect(g).connect(AC.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 1.3); }); }

/* ---------- UI ---------- */
let near = -1, panelOpen = false, curSt = 0, curTab = 'story';
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2400); };
function setMode(m) { mode = m; store.set('mode', m); $('#mKid').setAttribute('aria-pressed', m === 'kid'); $('#mAdult').setAttribute('aria-pressed', m === 'adult');
  $('#modeBtn').textContent = m === 'kid' ? tx('kid') : tx('adult'); if (panelOpen) renderTab(curTab); }
$('#mKid').onclick = () => setMode('kid'); $('#mAdult').onclick = () => setMode('adult'); $('#modeBtn').onclick = () => setMode(mode === 'kid' ? 'adult' : 'kid');
setMode(mode);
function updScore() { $('#sStars').textContent = ar(done.size); $('#sMotes').textContent = ar(motes); $('#bar i').style.width = (done.size / N * 100) + '%'; }
updScore();
const sndLbl = () => { $('#snd').textContent = tx('snd') + (soundOn ? tx('on') : tx('off')); $('#snd').setAttribute('aria-pressed', soundOn); };
$('#snd').onclick = () => { soundOn = !soundOn; store.set('sound', soundOn); initAudio(); if (windGain) windGain.gain.value = soundOn ? 0.16 : 0; sndLbl(); }; sndLbl();
const qLbl = () => { $('#qual').textContent = tx('qual') + (Q.level === 'high' ? tx('high') : tx('low')); };
$('#qual').onclick = () => { Q.level = Q.level === 'high' ? 'low' : 'high'; store.set('quality', Q.level); applyQuality(); qLbl(); }; qLbl();
$('#enter').onclick = () => openPanel(near);
$('#close').onclick = closePanel;
$('#next').onclick = () => { const t = nearestT(); const i = near >= 0 ? near + 1 : tOf.findIndex(x => x > t + 0.001); walkTo(i < 0 ? N - 1 : i); };
$('#prev').onclick = () => { const t = nearestT(); let i = -1; tOf.forEach((x, k) => { if (x < t - 0.001) i = k; }); if (near >= 0) i = near - 1; walkTo(Math.max(0, i)); };
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => renderTab(b.dataset.t));
function openPanel(i) { if (i < 0) return; curSt = i; panelOpen = true; resetView(); setPeek(false); setViewOnly(false); document.body.classList.add('pOpen'); const s = ST[i];
  $('#pNum').textContent = tx('station') + ' ' + ar(i + 1) + ' ' + tx('of') + ' ' + ar(N); $('#pWhen').textContent = s.when; $('#pCount').textContent = ar(s.lessons.length) + ' ' + tx('nLessons') + (I18N.rtl ? '، ' : ', ') + ar(s.quiz.length) + ' ' + tx('nQs');
  $('#pTitle').textContent = s.title; $('#panel').classList.add('open'); renderTab('story'); chime([660, 990], 0.05);
  if (!store.get('orbitTip', false)) { store.set('orbitTip', true); setTimeout(() => toast(tx(matchMedia('(pointer:coarse)').matches ? 'orbitTipTouch' : 'orbitTip')), 900); } }
function closePanel() { panelOpen = false; setPeek(false); setViewOnly(false); document.body.classList.remove('pOpen'); $('#panel').classList.remove('open'); }
/* the bottom sheet slides down to a strip with the title (peek), or the panel and controls hide to show only the scene (viewOnly) */
let peek = false, viewOnly = false;
function setPeek(v) { peek = v; $('#panel').classList.toggle('peek', v); document.body.classList.toggle('pPeek', v); $('#grip').setAttribute('aria-expanded', !v); }
function setViewOnly(v) { viewOnly = v; document.body.classList.toggle('viewOnly', v); $('#showUI').classList.toggle('hidden', !v); if (v) $('#showUI').focus(); else if (panelOpen) $('#viewBtn').focus(); }
$('#viewBtn').onclick = () => setViewOnly(true); $('#showUI').onclick = () => setViewOnly(false);
{ const pan = $('#panel'), peekH = () => parseFloat(getComputedStyle(pan).getPropertyValue('--peek')) || 80; let gd = null;
  const down = e => { if (sideLayout() || e.target.closest('button')) return; gd = { y: e.clientY, t: performance.now(), base: peek ? pan.offsetHeight - peekH() : 0, dy: 0 };
    pan.style.transition = 'none'; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { if (!gd) return; gd.dy = e.clientY - gd.y; pan.style.transform = `translateY(${Math.max(0, Math.min(pan.offsetHeight - peekH(), gd.base + gd.dy))}px)`; };
  const up = () => { if (!gd) return; const { dy, t, base } = gd, v = dy / Math.max(1, performance.now() - t); gd = null; pan.style.transition = ''; pan.style.transform = '';
    if (Math.abs(dy) < 6) setPeek(!peek); else if (Math.abs(v) > 0.5) setPeek(v > 0); else setPeek(base + dy > (pan.offsetHeight - peekH()) / 2); };
  for (const el of [$('#grip'), $('#ph')]) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
  $('#grip').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPeek(!peek); } }); }
$('#resetView').onclick = resetView;
const LIGHT_NOTE = '<p class="light-note">' + tx('lightNote') + '</p>';
let quizState = null;
function renderTab(t) { curTab = t; const s = ST[curSt], pb = $('#pb');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  pb.className = mode === 'kid' ? 'kid' : '';
  let h = '';
  if (t === 'story') {
    h = `<div class="story">${(mode === 'kid' ? s.kid : s.adult).split(/\n\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
    if (s.quote && s.quote.t) h += `<blockquote>${esc(s.quote.t)}${s.quote.s ? `<cite>${esc(s.quote.s)}</cite>` : ''}</blockquote>`;
    if (s.hadith && s.hadith.length) h += `<details class="hadith"${mode === 'adult' ? ' open' : ''}><summary>${tx('hadithRefs')} (${ar(s.hadith.length)})</summary><ol>${s.hadith.map(x =>
      `<li><p>${esc(x.t)}</p><div class="src">${esc(x.ref)}${x.narrator ? `<br>${tx('narrator')}: ${esc(x.narrator)}` : ''}${x.grade ? `<br>${tx('grade')}: ${esc(x.grade)}` : ''}</div>${x.chain ? `<div class="chain" lang="ar" dir="rtl">${tx('chain')}: ${esc(x.chain)}</div>` : ''}</li>`).join('')}</ol></details>`;
    h += LIGHT_NOTE + `<div class="navrow"><button data-go="lessons">${tx('tLessons')} (${ar(s.lessons.length)})</button><button data-go="quiz" class="gold">${tx('toQuiz')}</button></div>`;
  } else if (t === 'facts') {
    h = `<ul class="facts">${s.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
  } else if (t === 'lessons') {
    const L = mode === 'kid' ? s.lessons.slice(0, 3) : s.lessons;
    h = `<ol class="lessons">${L.map(l => `<li><p>${esc(l.t)}</p><div class="src">${esc(l.s)}</div></li>`).join('')}</ol>`;
    if (mode === 'kid' && s.lessons.length > 3) h += `<p class="src">${tx('moreAdult')(ar(s.lessons.length - 3))}</p>`;
  } else {
    quizState = { order: shuffle(s.quiz.map((_, i) => i)), right: new Set() };
    h = quizState.order.map((qi, n) => { const q = s.quiz[qi]; return `<div class="q" data-q="${qi}"><h3>${ar(n + 1)}. ${esc(q[0])}</h3>${shuffle(q[1].map((o, oi) => [o, oi])).map(([o, oi]) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}<div class="why"></div></div>`; }).join('');
    h += `<div id="qProg" class="src">${tx('answerAll')}</div>`;
    if (done.has(s.id)) h += `<div class="won">${tx('lit')} <button data-go="next" class="gold">${tx('nextSt')}</button></div>`;
  }
  pb.innerHTML = h; pb.scrollTop = 0;
  pb.querySelectorAll('[data-go]').forEach(b => b.onclick = () => b.dataset.go === 'next' ? walkTo(curSt + 1) : renderTab(b.dataset.go));
  if (t === 'quiz') {
    pb.querySelectorAll('.q').forEach(qd => { const qi = +qd.dataset.q, q = s.quiz[qi];
      qd.querySelectorAll('button').forEach(b => b.onclick = () => { const ok = +b.dataset.o === q[2];
        b.classList.add(ok ? 'right' : 'wrong'); b.disabled = true;
        if (ok) { quizState.right.add(qi); qd.querySelectorAll('button').forEach(x => x.disabled = true); chime([880, 1320, 1760], 0.06); }
        else { chime([220], 0.05); qd.querySelector('.why').textContent = tx('tryAgain'); }
        if (ok) qd.querySelector('.why').textContent = '';
        $('#qProg').textContent = tx('answered')(ar(quizState.right.size), ar(s.quiz.length));
        if (quizState.right.size === s.quiz.length && !done.has(s.id)) win(curSt); }); }); }
}
function win(i) { const s = ST[i]; done.add(s.id); store.set('done', [...done]); gates[i].lamp.visible = true; updScore(); toast(tx('litToast') + s.title); chime([660, 880, 1320, 1760], 0.07);
  setTimeout(() => { if (panelOpen && curSt === i) { const w = document.createElement('div'); w.className = 'won'; w.innerHTML = tx('lit') + ' <button class="gold">' + tx('nextSt') + '</button>'; w.querySelector('button').onclick = () => walkTo(i + 1); $('#pb').appendChild(w); w.scrollIntoView({ behavior: 'smooth' }); } }, 400);
  if (done.size === N) setTimeout(() => { toast(tx('allDone')); openOrder(); }, 1600); }

/* index */
function renderIndex() { let h = '', lastEra = '';
  ST.forEach((s, i) => { if (s.era !== lastEra) { lastEra = s.era; const e = D.eras.find(e => e.id === s.era); h += `<div class="eh" style="color:${e.color}">${esc(e.name)}</div>`; }
    h += `<button data-i="${i}" class="${done.has(s.id) ? 'done' : ''}"><span class="num">${ar(i + 1)}</span><span>${esc(s.title)}<br><small class="src">${esc(s.when)}</small></span></button>`; });
  h += `<div class="eh">${tx('challenges')}</div><button id="ordBtn"><span class="num">⇅</span><span>${tx('orderBtn')}</span></button><button id="srcBtn2"><span class="num">📚</span><span>${tx('srcBtn')}</span></button><button id="restartBtn"><span class="num">↺</span><span>${tx('restart')}</span></button>`;
  $('#idxGrid').innerHTML = h; $('#idxGrid').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { $('#index').classList.add('hidden'); teleport(+b.dataset.i); });
  $('#ordBtn').onclick = () => { $('#index').classList.add('hidden'); openOrder(); };
  $('#srcBtn2').onclick = () => { $('#index').classList.add('hidden'); openSources(); };
  $('#restartBtn').onclick = restartJourney; }
$('#idx').onclick = () => { renderIndex(); $('#index').classList.remove('hidden'); };
$('#idxClose').onclick = () => $('#index').classList.add('hidden');
function teleport(i) { closePanel(); const t = Math.max(0, tOf[i] - 0.004), p = curve.getPointAt(t); player.position.set(p.x, hAt(p.x, p.z), p.z); goal = null; follow = { t, target: tOf[i], i }; }

/* start again: erase the progress (lit stations, lights collected, position), keep the settings (language, sound, quality, story mode) */
function askConfirm(text, yes, onYes) { $('#cfText').textContent = text; $('#cfYes').textContent = yes; $('#cfNo').textContent = tx('cancel');
  $('#confirm').classList.remove('hidden'); $('#cfNo').focus();
  $('#cfYes').onclick = () => { $('#confirm').classList.add('hidden'); onYes(); }; $('#cfNo').onclick = () => $('#confirm').classList.add('hidden'); }
function restartJourney() { askConfirm(tx('restartQ'), tx('restartYes'), () => {
  ['done', 'motes', 'taken', 't', 'orbitTip'].forEach(k => { try { localStorage.removeItem('nur2.' + k); } catch (e) { } });
  const u = new URL(location.href); u.hash = ''; location.href = u.toString(); }); }
$('#restart').onclick = restartJourney;

/* sources */
function openSources() {
  $('#srcList').innerHTML = D.sources.map(s => `<li><b>${esc(s.t)}</b><br><span class="src">${esc(s.a)}</span></li>`).join('');
  $('#sources').classList.remove('hidden'); }
$('#srcBtn').onclick = openSources; $('#srcClose').onclick = () => $('#sources').classList.add('hidden');

/* order challenge */
let order = [];
const EVENTS = [...Array(N).keys()].filter(i => ST[i].event !== false);
function openOrder() { const idx = shuffle(EVENTS).slice(0, 6); order = shuffle(idx); drawOrder(); $('#oMsg').textContent = ''; $('#order').classList.remove('hidden'); }
function drawOrder(cls) { $('#olist').innerHTML = order.map((i, k) => `<li class="${cls ? cls[k] : ''}"><span>${esc(ST[i].title)}</span><button data-u="${k}" aria-label="${tx('up')}">▲</button><button data-d="${k}" aria-label="${tx('down')}">▼</button></li>`).join('');
  $('#olist').querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const k = +b.dataset.u; if (k > 0) { [order[k - 1], order[k]] = [order[k], order[k - 1]]; drawOrder(); } });
  $('#olist').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const k = +b.dataset.d; if (k < order.length - 1) { [order[k + 1], order[k]] = [order[k], order[k + 1]]; drawOrder(); } }); }
$('#oCheck').onclick = () => { const sorted = order.slice().sort((a, b) => a - b); const cls = order.map((v, k) => v === sorted[k] ? 'ok' : 'no'); drawOrder(cls);
  const ok = cls.every(c => c === 'ok'); $('#oMsg').textContent = ok ? tx('orderOk') : tx('orderNo'); if (ok) { chime([660, 880, 1320, 1760], 0.07); motes += 5; store.set('motes', motes); updScore(); } };
$('#oNew').onclick = openOrder; $('#oClose').onclick = () => $('#order').classList.add('hidden');

/* ---------- loop ---------- */
const clock = new THREE.Clock(); let capture = false, started = false, lastSave = 0, hintShown = 0, frame = 0;
let viewOff = 0, viewOffY = 0, fitCur = 1; const lookWant = new THREE.Vector3(), lookCur = new THREE.Vector3(), fwd = new THREE.Vector3(), rgt = new THREE.Vector3(), mv = new THREE.Vector3();
let curNear = 0; setSky(gates[0].sky, true);
function tick() {
  const dt = capture ? 1 / 30 : Math.min(0.05, clock.getDelta()), T = clock.elapsedTime;
  mv.set(0, 0, 0); let speed = 0;
  if (started && panelOpen && !capture) { const inPanel = $('#panel').contains(document.activeElement), arrows = !inPanel;
    const l = keys.KeyA || (arrows && keys.ArrowLeft), r = keys.KeyD || (arrows && keys.ArrowRight), u = keys.KeyW || (arrows && keys.ArrowUp), d = keys.KeyS || (arrows && keys.ArrowDown);
    if (l || r) { PV.yaw += (l ? 1 : -1) * 1.4 * dt; PV.moved = true; } if (u || d) zoom((u ? -1 : 1) * 6 * dt); }
  if (started && !panelOpen) {
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); rgt.set(-fwd.z, 0, fwd.x);
    if (keys.KeyW || keys.ArrowUp) mv.add(fwd); if (keys.KeyS || keys.ArrowDown) mv.sub(fwd);
    if (keys.KeyA || keys.ArrowLeft) mv.sub(rgt); if (keys.KeyD || keys.ArrowRight) mv.add(rgt);
    const run = keys.shift ? 1.8 : 1;
    if (mv.lengthSq() > 0) { goal = null; follow = null; mv.normalize().multiplyScalar(7 * run * dt); }
    else if (follow) { const dir = Math.sign(follow.target - follow.t); follow.t += dir * 16 * dt / CL;
      if ((dir > 0 && follow.t >= follow.target) || (dir <= 0 && follow.t <= follow.target)) { follow.t = follow.target; const i = follow.i; follow = null; if (i !== undefined) setTimeout(() => openPanel(i), 250); }
      const p = curve.getPointAt(Math.min(1, Math.max(0, follow ? follow.t : player.userData.lastT || 0))); if (follow) mv.set(p.x - player.position.x, 0, p.z - player.position.z); }
    else if (goal) { mv.set(goal.x - player.position.x, 0, goal.z - player.position.z); const d = mv.length(); if (d < 0.3) goal = null; else mv.multiplyScalar(Math.min(1, 7 * dt / d)); }
  }
  if (mv.lengthSq() > 1e-6) {
    if (follow || !W.collide) { player.position.x += mv.x; player.position.z += mv.z; }
    else { const px = player.position.x, pz = player.position.z;
      if (!W.collide(px + mv.x, pz + mv.z)) { player.position.x += mv.x; player.position.z += mv.z; }
      else if (!W.collide(px + mv.x, pz)) player.position.x += mv.x;
      else if (!W.collide(px, pz + mv.z)) player.position.z += mv.z;
      else if (W.collide(px, pz)) { player.position.x += mv.x; player.position.z += mv.z; }
      else { goal = null; mv.set(0, 0, 0); } } speed = mv.length() / dt / 4;
    const ty = Math.atan2(mv.x, mv.z); let d = ty - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d * Math.min(1, 10 * dt); }
  player.position.x = Math.min(80, Math.max(-80, player.position.x)); player.position.z = Math.min(60, Math.max(-N * SPz - 60, player.position.z));
  player.position.y = hAt(player.position.x, player.position.z);
  animatePerson(player, speed, dt);
  if (follow || goal) { const want = player.rotation.y + Math.PI; let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, 2 * dt); }
  let cy = yaw, cpi = pitch, cd = dist, base = player.position, by = 1.5; lookWant.set(player.position.x, player.position.y + 1.4, player.position.z);
  if (panelOpen) { const g = gates[curSt]; const dx = player.position.x - g.dio.x, dz = player.position.z - g.dio.z;
    cy = Math.atan2(dx, dz) + 0.3 + PV.yaw; cpi = PV.pitch; cd = PV.dist * Math.min(fitCur, FIT_DIST); base = g.dio; by = 2; lookWant.set(g.dio.x, g.dio.y + 3.5, g.dio.z); }
  lookCur.lerp(lookWant, Math.min(1, 4 * dt));
  const cp = new THREE.Vector3(base.x + Math.sin(cy) * Math.cos(cpi) * cd, base.y + by + Math.sin(cpi) * cd, base.z + Math.cos(cy) * Math.cos(cpi) * cd);
  if (!panelOpen || PV.moved || fitCur > 1.05) { /* keep the camera out of hills and mountains: pull it in front of the first slope between player and camera */
    const hills = []; gates.forEach(g => { if (!g.group.visible) return; if (!g.hills) { g.hills = []; g.group.traverse(o => { if (o.isMesh && o.userData.ground) g.hills.push(o); }); } hills.push(...g.hills); });
    if (hills.length) { const from = lookWant, dir = cp.clone().sub(from), len = dir.length(); camRay.set(from, dir.normalize()); camRay.far = len;
      const h = camRay.intersectObjects(hills, false)[0]; if (h) cp.copy(from).addScaledVector(dir, Math.max(1.5, h.distance - 0.6)); } }
  cp.y = Math.max(cp.y, hAt(cp.x, cp.z) + 1.2); camera.position.lerp(cp, Math.min(1, (panelOpen ? 3 : 6) * dt)); camera.lookAt(lookCur);
  /* the part of the panel on screen (it slides, peeks or hides), measured where it really is */
  const wide = sideLayout(), pr = $('#panel').getBoundingClientRect();
  const wantOff = !capture && panelOpen && wide ? Math.max(0, Math.min(innerWidth, innerWidth - pr.left)) / 2 : 0, wantOffY = !capture && panelOpen && !wide ? Math.max(0, Math.min(innerHeight, innerHeight - pr.top)) / 2 : 0;
  viewOff += (wantOff - viewOff) * Math.min(1, 5 * dt); viewOffY += (wantOffY - viewOffY) * Math.min(1, 5 * dt);
  /* narrow free area (a phone): show as much of the scene across as a desktop does, first by stepping back, then by widening the lens */
  const fit = !capture && panelOpen ? Math.max(1, FIT_REF * (innerHeight + 2 * wantOffY) / Math.max(1, innerWidth - 2 * wantOff)) : 1;
  fitCur += (fit - fitCur) * Math.min(1, 4 * dt);
  const fov = 2 * Math.atan(Math.tan(25 * Math.PI / 180) * fitCur / Math.min(fitCur, FIT_DIST)) * 180 / Math.PI;
  if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  /* the panel sits on the right in every language, so the scene is shifted left (or up on narrow screens) */
  if (viewOff > 0.5 || viewOffY > 0.5) { const fw = innerWidth + viewOff * 2, fh = innerHeight + viewOffY * 2; camera.aspect = fw / fh; camera.setViewOffset(fw, fh, viewOff * 2, viewOffY * 2, innerWidth, innerHeight); }
  else if (camera.view && camera.view.enabled) { camera.aspect = innerWidth / innerHeight; camera.clearViewOffset(); }
  /* nearest station, sky, culling */
  let ni = 0, nd = 1e9; gates.forEach((g, i) => { const d = Math.hypot(g.pos.x - player.position.x, g.pos.z - player.position.z); if (d < nd) { nd = d; ni = i; } });
  const focusI = panelOpen ? curSt : ni;
  if (focusI !== curNear || frame === 0) { curNear = focusI; setSky(gates[focusI].sky, capture); }
  gates.forEach((g, i) => { const vis = Math.abs(i - focusI) <= 2; g.group.visible = vis; g.gate.visible = Math.abs(i - focusI) <= 4; });
  updateSky(dt, T, panelOpen ? gates[curSt].dio : player.position);
  $('#eraName').textContent = D.eras.find(e => e.id === ST[ni].era).name + ' · ' + tx('station') + ' ' + ar(ni + 1);
  $('#stName').textContent = ST[ni].title;
  const wasNear = near; near = nd < 7.5 ? ni : -1;
  if (near !== wasNear) { $('#enter').classList.toggle('hidden', near < 0); if (near >= 0) { $('#enter').textContent = tx('enter') + ST[near].title; chime([1320], 0.03); } }
  if (started && !hintShown && T > 10) { $('#hint').style.opacity = 0; hintShown = 1; }
  /* motes */
  for (let k = moteList.length - 1; k >= 0; k--) { const m = moteList[k]; m.rotation.y += dt * 2;
    if (Math.abs(m.position.z - player.position.z) < 2 && Math.hypot(m.position.x - player.position.x, m.position.z - player.position.z) < 1.4) { scene.remove(m); moteList.splice(k, 1); taken.add(m.userData.k); motes++; store.set('motes', motes); store.set('taken', [...taken]); updScore(); chime([1760, 2349], 0.035); } }
  /* animation */
  pulses.forEach(o => { o.userData.pulse += dt; o.children[1].scale.setScalar(o.userData.base * (1 + Math.sin(o.userData.pulse * 2) * 0.07)); if (o.userData.rays) o.userData.rays.material.rotation += dt * 0.08; });
  sparkSets.forEach(p => p.rotation.y += dt * 0.3);
  walkers.forEach(w => { if (!w.p.parent.parent || !w.p.parent.visible) return; w.a += dt * w.sp / w.r * 2 * w.dir; w.p.position.set(w.cx + Math.cos(w.a) * w.r, 0, w.cz + Math.sin(w.a) * w.r);
    w.p.rotation.y = Math.atan2(-Math.sin(w.a) * w.dir, Math.cos(w.a) * w.dir); animatePerson(w.p, w.sp * 1.6, dt); });
  ticks.forEach(f => f(dt, T)); mixers.forEach(m => m.update(dt));
  flags.forEach(f => { if (!f.parent.parent.visible) return; const a = f.geometry.attributes.position, b = f.userData.base; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, Math.sin(x * 2.5 - T * 4) * 0.12 * x); } a.needsUpdate = true; });
  if ((frame++ & 7) === 0) { const fp = panelOpen ? gates[curSt].dio : player.position;
    const ranked = lightOrbs.filter(o => o.visible && o.parent && o.parent.visible !== false).map(o => { o.getWorldPosition(_wp); return [o, _wp.distanceToSquared(fp), _wp.clone()]; }).sort((a, b) => a[1] - b[1]);
    pool.forEach((l, k) => { const r = ranked[k]; if (r && r[1] < 60 * 60) { l.position.copy(r[2]); l.color.copy(r[0].userData.light.color); l.intensity = 30 * r[0].userData.light.size; l.distance = 14 * r[0].userData.light.size + 5; } else l.intensity = 0; }); }
  if (started && T - lastSave > 3) { lastSave = T; store.set('t', nearestT()); }
  composer.render(dt);
}
const SPz = 48;
gtao.refreshHidden(); renderer.setAnimationLoop(tick);
addEventListener('resize', () => resize());

/* start */
const go = $('#go'); go.disabled = false; if (done.size || motes) $('#restart').classList.remove('hidden'); $('#load').textContent = done.size ? tx('resume')(ar(done.size), ar(N)) : tx('ready');
go.onclick = () => { initAudio(); $('#start').classList.add('hidden'); $('#hud').classList.remove('hidden'); started = true; window.__started = true; };
window.__nur = { ST, gates, player, camera, scene, teleport, openPanel, setSky, W, renderer };

/* capture mode (slide renders): open with #shots on the local save server */
if (location.hash.startsWith('#shots')) { (async () => {
  capture = true; started = true; renderer.setAnimationLoop(null); const only = location.hash.split('=')[1];
  Q.level = 'high'; applyQuality(); resize(1600, 900); $('#start').classList.add('hidden');
  /* let late textures finish decoding and uploading before the first shot (otherwise the ground can come out black) */
  const idle = () => new Promise(r => setTimeout(r, 50)); for (let k = 0; k < 40; k++) { composer.render(0.016); await idle(); }
  for (let i = 0; i < N; i++) { if (only && !only.split(',').includes(String(i + 1))) continue;
    const p = P[i]; player.position.set(p.x, hAt(p.x, p.z), p.z); curSt = i; panelOpen = true; frame = 0;
    camera.position.set(gates[i].dio.x, 30, gates[i].dio.z + 30); for (let k = 0; k < 150; k++) { tick(); if (k % 30 === 29) await idle(); }
    tick(); const url = canvas.toDataURL('image/jpeg', 0.9); /* drawn in the same task, before the browser clears the canvas */ await fetch('/save?name=' + (I18N.lang !== 'ar' ? I18N.lang + '_' : '') + 'st' + String(i + 1).padStart(2, '0') + '.jpg', { method: 'POST', body: url }); }
  document.title = 'SHOTS DONE'; })(); }
