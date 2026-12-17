/* رحلة النور 2: العالم: الأرض، الطريق، البوابات، المشاهد الخمسة والثلاثون */
import { THREE, scene, MAT, M, at, mesh, boxW, cylW, sph, model, instModel, nur, prophet, pure, beam, person,
  ringList, blockList, scatterList, crowd as makeCrowd, house, kaaba, idol, tent, palisade, banner, torch, well, dhow, fort, mountain, cave,
  textSprite, terrainMaterial, rnd, GLB, flags, pbr } from './core.js?v=20';

export const SP = 48;
export const SKYOF = { arabia: 'noon', elephant: 'dawn', tents: 'noon', caravan: 'sunset', kaaba: 'noon', hira: 'night', house: 'sunset', safa: 'noon',
  rock: 'noon', sea: 'dawn', rows: 'noon', valley: 'sunset', night: 'night', garden: 'sunset', market: 'noon', sky: 'night', aqaba: 'night',
  thawr: 'night', mosque: 'dawn', badr: 'dawn', uhud: 'noon', wells: 'sunset', trench: 'dawn', camp: 'dawn', tree: 'noon', letters: 'noon',
  forts: 'dawn', mutah: 'sunset', fath: 'dawn', hunayn: 'dawn', tabuk: 'noon', wufud: 'noon', arafat: 'noon', farewell: 'sunset', virtues: 'dawn' };
/* scenes whose ground is a town plaza (packed earth) rather than open sand */
const PLAZA = { arabia: 1, kaaba: 1, house: 0.8, rock: 0.7, rows: 1, night: 0.8, market: 0.6, mosque: 1, letters: 0.9, fath: 1, wufud: 0.9, farewell: 1, virtues: 0.8, garden: 0.5, wells: 0.4 };

export const walkers = [];      // animated people walking loops
export const ticks = [];        // per-scene animation callbacks
export const mixers = [];       // GLB animation mixers

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildWorld(ST) {
  const N = ST.length;
  const P = ST.map((s, i) => new THREE.Vector3(Math.sin(i * 0.55) * 26, 0, -i * SP));
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(P[0].x, 0, 50), ...P, new THREE.Vector3(P[N - 1].x, 0, P[N - 1].z - 50)], false, 'centripetal');
  const CL = curve.getLength();
  /* path x lookup by z */
  const samp = curve.getSpacedPoints(3000);
  function pathX(z) {
    let lo = 0, hi = samp.length - 1;
    if (z >= samp[0].z) return samp[0].x; if (z <= samp[hi].z) return samp[hi].x;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (samp[m].z > z) lo = m; else hi = m; }
    const a = samp[lo], b = samp[hi], t = (z - a.z) / (b.z - a.z || 1); return a.x + (b.x - a.x) * t;
  }
  /* station params & diorama centres */
  const tOf = [], DIO = [];
  ST.forEach((s, i) => {
    let best = 0, bd = 1e9; for (let k = 0; k <= 600; k++) { const t = k / 600, p = curve.getPointAt(t); const d = (p.x - P[i].x) ** 2 + (p.z - P[i].z) ** 2; if (d < bd) { bd = d; best = t; } }
    tOf.push(best);
    const tg = curve.getTangentAt(best), side = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
    const c = P[i].clone().addScaledVector(side, (i % 2 ? 1 : -1) * 27); c.y = 0;
    DIO.push({ c, tg, side, plaza: PLAZA[s.scene] || 0, coast: s.scene === 'sea' });
  });
  function flat(x, z) {
    const d = Math.abs(x - pathX(z)); let w = 1 - sstep(4, 15, d), plaza = 0, coast = 0;
    const i0 = Math.round(-z / SP);
    for (let i = Math.max(0, i0 - 1); i <= Math.min(N - 1, i0 + 1); i++) {
      const D = DIO[i], dd = Math.hypot(x - D.c.x, z - D.c.z);
      w = Math.max(w, 1 - sstep(19, 31, dd));
      plaza = Math.max(plaza, D.plaza * (1 - sstep(11, 17, dd)));
      if (D.coast) coast = Math.max(coast, 1 - sstep(16, 24, dd));
    }
    return { w, road: Math.max(1 - sstep(1.7, 3.0, d), plaza), coast, d };
  }
  function raw(x, z, d) {
    let h = 1.7 * Math.sin(x * 0.045 + Math.sin(z * 0.013) * 2) * Math.cos(z * 0.031) + 0.9 * Math.sin(x * 0.11 + z * 0.07) + 0.45 * Math.sin(x * 0.23 - z * 0.17) + 1.8;
    const far = sstep(45, 150, d); h += far * (16 + 12 * Math.sin(z * 0.017 + x * 0.013) + 6 * Math.sin(z * 0.061 - x * 0.02));
    return h;
  }
  function hAt(x, z) { const f = flat(x, z); return raw(x, z, f.d) * (1 - f.w); }

  /* ---------- terrain mesh ---------- */
  const W = 460, z0 = 90, z1 = -(N - 1) * SP - 110, L = z0 - z1, step = 2.6;
  const sx = Math.round(W / step), sz = Math.round(L / step);
  const geo = new THREE.PlaneGeometry(W, L, sx, sz); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position, mask = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), f = flat(x, z);
    pos.setY(i, raw(x, z, f.d) * (1 - f.w)); mask[i * 2] = f.road; mask[i * 2 + 1] = f.coast;
  }
  geo.setAttribute('aMask', new THREE.BufferAttribute(mask, 2)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, terrainMaterial()); ground.receiveShadow = true; scene.add(ground);

  /* ---------- colliders (for the player) ---------- */
  const grid = new Map(), CELL = 16;
  const cellKey = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
  function addCircle(x, z, r) { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
    const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, r]); } }
  const radiusOf = {};
  function modelRadius(name, h, by) { const k = name + h + by; if (radiusOf[k] === undefined) { const o = model(name, h, by); const b = new THREE.Box3().setFromObject(o), s = new THREE.Vector3(); b.getSize(s); radiusOf[k] = Math.max(s.x, s.z) / 2 * 0.8; } return radiusOf[k]; }

  /* ---------- set dressing along the road ---------- */
  const avoid = (x, z, r = 24, rad = 0) => DIO.some(D => Math.hypot(x - D.c.x, z - D.c.z) < r + rad) || Math.abs(x - pathX(z)) < 4.5 + rad;
  const scat = (n, dmin, dmax, fn, ar = 24, rad = 0) => { const L2 = []; let tries = 0; while (L2.length < n && tries++ < n * 30) {
    const z = z0 - 30 - rnd() * (L - 60), x = pathX(z) + (rnd() < 0.5 ? -1 : 1) * (dmin + rnd() * (dmax - dmin));
    if (avoid(x, z, ar, rad)) continue; const it = fn ? fn(x, z) : [x, hAt(x, z) - 0.15, z, rnd() * 6.28, 0.6 + rnd() * 0.9]; if (it) L2.push(it); } return L2; };
  function place(name, h, by, list, solid = true) {
    if (solid) { const r = modelRadius(name, h, by); list.forEach(t => addCircle(t[0], t[2], r * (t[4] || 1))); }
    scene.add(instModel(name, h, list, by));
  }
  ['namaqualand_boulder_02', 'namaqualand_boulder_04', 'namaqualand_boulder_05'].forEach(n => place(n, 1.6, 'y', scat(55, 7, 60, null, 24, 2)));
  place('sand_rocks_small_01', 2.4, 'max', scat(60, 7, 45, null, 24, 2));
  place('shrub_01', 1.1, 'y', scat(140, 5, 55), false);
  place('wild_rooibos_bush', 0.8, 'y', scat(140, 5, 50), false);
  place('dry_branches_medium_01', 0.9, 'max', scat(50, 6, 45), false);
  place('dead_tree_trunk', 3.5, 'max', scat(14, 9, 50, null, 34, 4));
  /* palms all along the road (groves near wells in Mecca's valleys, dense orchards around Medina) */
  const medZ = -17.5 * SP;
  place('palm', 9, 'y', scat(330, 7, 60, (x, z) => (z < medZ || rnd() < 0.45) ? [x, hAt(x, z) - 0.2, z, rnd() * 6.28, 0.7 + rnd() * 0.55] : null, 24, 1));
  /* camel caravans resting by the road, with their herders */
  { const cams = [], men = [];
    for (let k = 0; k < 16; k++) { const z = z0 - 40 - rnd() * (L - 80), side = rnd() < 0.5 ? -1 : 1, x = pathX(z) + side * (9 + rnd() * 10);
      if (avoid(x, z, 26, 4)) continue;
      const n = 2 + Math.floor(rnd() * 3), ry = rnd() * 6.28;
      for (let c = 0; c < n; c++) { const cx = x + Math.cos(ry) * c * 3.2, cz = z + Math.sin(ry) * c * 3.2; cams.push([cx, hAt(cx, cz), cz, -ry + Math.PI / 2, 0.95 + rnd() * 0.1]); addCircle(cx, cz, 1.2); }
      const hx = x - Math.cos(ry) * 2.2, hz = z - Math.sin(ry) * 2.2; men.push([hx, hz, -ry + Math.PI / 2, hAt(hx, hz)]); }
    cams.forEach(t => { const c = model('camel', 2.3); c.position.set(t[0], t[1], t[2]); c.rotation.y = t[3]; scene.add(c); });
    scene.add(makeCrowd(men)); }

  /* ---------- gates ---------- */
  const archShape = (() => { const s = new THREE.Shape(); s.moveTo(-2.4, 0); s.lineTo(-2.4, 3.8); s.quadraticCurveTo(-2.4, 5.7, 0, 6.8); s.quadraticCurveTo(2.4, 5.7, 2.4, 3.8); s.lineTo(2.4, 0); s.lineTo(1.7, 0); s.lineTo(1.7, 3.7); s.quadraticCurveTo(1.7, 5.0, 0, 5.95); s.quadraticCurveTo(-1.7, 5.0, -1.7, 3.7); s.lineTo(-1.7, 0); return s; })();
  const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.7, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 18 });
  { const uv = archGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.4); }
  const gates = [], dioCol = [];
  ST.forEach((s, i) => {
    const D = DIO[i], gate = new THREE.Group();
    const arch = mesh(archGeo, MAT.sandstone); arch.position.z = -0.35; gate.add(arch);
    [-2.05, 2.05].forEach(x => { gate.add(at(boxW(1.0, 0.35, 1.1, MAT.sandstone, 1), x, 0.17, 0)); });
    const lampM = model('vintage_oil_lamp', 0.55); lampM.position.set(0, 5.2, 0); gate.add(lampM);
    const lamp = nur(0.55, { color: 0xffc46b, small: true }); lamp.position.set(0, 5.5, 0); gate.add(lamp);
    const num = textSprite(ar(i + 1), 0.95, '#fff1cf'); num.position.set(0, 7.6, 0.5); gate.add(num);
    const title = textSprite(s.title, 0.85); title.position.set(0, 8.7, 0.5); gate.add(title);
    gate.position.set(P[i].x, hAt(P[i].x, P[i].z), P[i].z); gate.lookAt(P[i].x + D.tg.x, gate.position.y, P[i].z + D.tg.z);
    scene.add(gate); gate.updateMatrixWorld(true);
    [-2.05, 2.05].forEach(x => { const w = new THREE.Vector3(x, 0, 0).applyMatrix4(gate.matrixWorld); addCircle(w.x, w.z, 0.55); });
    /* diorama: built and checked in its own frame, then moved into place */
    const g = new THREE.Group();
    const w0 = walkers.length;
    pending = [];
    try { if (window.I18N) window.I18N.station = s; (SC[s.scene] || SC.house)(g, s); } catch (e) { console.error('scene', s.scene, e); }
    let col = null;
    try { col = settle(g, w0); } catch (e) { console.error('settle', s.scene, e); }
    pending = null;
    g.position.copy(D.c); g.lookAt(P[i].x, 0, P[i].z); scene.add(g); g.updateMatrixWorld(true);
    if (col) { col.inv = g.matrixWorld.clone().invert(); col.c = D.c; dioCol.push(col); }
    gates.push({ gate, lamp, pos: P[i], dio: D.c, group: g, sky: SKYOF[s.scene] || 'noon' });
  });
  const _v = new THREE.Vector3();
  /* true if a disc of radius r at (x,z) hits a rock, building, mountain or animal */
  function collide(x, z, r = 0.35) {
    const cs = grid.get(cellKey(x, z)); if (cs) for (const c of cs) if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < (c[2] + r) ** 2) return true;
    for (const d of dioCol) { if (Math.abs(d.c.z - z) > 40 || Math.abs(d.c.x - x) > 40) continue;
      _v.set(x, 0, z).applyMatrix4(d.inv);
      for (const b of d.boxes) if (_v.x > b[0] - r && _v.x < b[1] + r && _v.z > b[2] - r && _v.z < b[3] + r) return true;
      for (const c of d.circles) if ((_v.x - c[0]) ** 2 + (_v.z - c[1]) ** 2 < (c[2] + r) ** 2) return true; }
    return false;
  }
  return { P, curve, CL, tOf, hAt, pathX, gates, ground, N, collide };
}
export const ar = n => String(n).replace(/\d/g, d => '0123456789'[d]);

/* ================= placement checks =================
   Every scene is validated after it is built: crowd members, single figures, walkers and animals that would stand inside
   a wall, the Kaaba, a rock, a mountain or on water are moved to free ground (or dropped), and figures marked `snap`
   are set onto the slope they stand on. */
let pending = null;
const crowd = (list, opt = {}) => { const ph = new THREE.Group(); ph.userData.isCrowd = true; if (pending) pending.push({ ph, list, opt }); else ph.add(makeCrowd(list, opt)); return ph; };
function solidsOf(root, skip) {
  const out = [];
  (function rec(o) {
    if (o === skip || o.userData.kind === 'nur' || o.userData.parts || o.userData.isCrowd || o.userData.noSolid || o.isSprite || o.isPoints || o.isLine || o.userData.beam) return;
    if (o.isMesh && !o.material.transparent) out.push(o);
    o.children.forEach(rec);
  })(root);
  return out;
}
const DOWN = new THREE.Vector3(0, -1, 0), _ray = new THREE.Raycaster(), _o = new THREE.Vector3();
/* ground height under (x,z) from 'ground' meshes (hills); returns null when the first thing hit is not ground */
function probe(sol, x, z, y) {
  _o.set(x, y + 60, z); _ray.set(_o, DOWN); _ray.far = 200;
  for (const h of _ray.intersectObjects(sol, false)) {
    if (h.object.userData.open) continue;
    return { y: h.point.y, water: !!h.object.userData.water, ground: !!h.object.userData.ground };
  }
  return null;
}
function freeAt(sol, x, z, y, rad = 0.24, snap = false) {
  let gy = y;
  const pts = [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad]];
  for (const [dx, dz] of pts) {
    const h = probe(sol, x + dx, z + dz, y + (snap ? 20 : 0)); if (!h) continue;
    if (h.water) return null;
    if (h.ground && snap) { if (dx === 0 && dz === 0) gy = h.y; continue; }
    if (h.y > y + 0.2) return null;
  }
  return gy;
}
function settle(g, w0) {
  g.updateMatrixWorld(true);
  const sol = solidsOf(g);
  /* crowds */
  for (const c of pending) {
    const keep = [];
    for (const t of c.list) { const y = freeAt(sol, t[0], t[1], t[3] || 0, 0.24, c.opt.snap); if (y !== null) { const u = t.slice(); u[3] = y; keep.push(u); } }
    const o2 = Object.assign({}, c.opt); delete o2.snap;
    if (keep.length) c.ph.add(makeCrowd(keep, o2));
  }
  /* single figures and animals: nudge to the nearest free spot */
  const movers = g.children.filter(o => (o.userData.parts || o.userData.movable) && !o.userData.fixed && !walkers.slice(w0).some(w => w.p === o));
  for (const o of movers) {
    const s2 = o.userData.movable ? solidsOf(g, o) : sol, rad = o.userData.movable ? 0.9 : 0.24;
    if (freeAt(s2, o.position.x, o.position.z, o.position.y, rad) !== null) continue;
    let done = false;
    for (let d = 0.6; d < 6 && !done; d += 0.6) for (let k = 0; k < 12 && !done; k++) {
      const a = k / 12 * Math.PI * 2, x = o.position.x + Math.cos(a) * d, z = o.position.z + Math.sin(a) * d;
      if (freeAt(s2, x, z, o.position.y, rad) !== null) { o.position.x = x; o.position.z = z; done = true; }
    }
    if (!done) o.visible = false;
  }
  /* walkers: widen the loop until the whole circle is free */
  for (const w of walkers.slice(w0)) {
    for (let k = 0; k < 14; k++) {
      let ok = true; for (let a = 0; a < 36 && ok; a++) { const t = a / 36 * Math.PI * 2; if (freeAt(sol, w.cx + Math.cos(t) * w.r, w.cz + Math.sin(t) * w.r, 0, 0.3) === null) ok = false; }
      if (ok) break; w.r += 0.5;
    }
  }
  /* colliders for the player, in this scene's own frame */
  const boxes = [], circles = [], b = new THREE.Box3();
  for (const m of sol) {
    if (m.userData.open || m.userData.ground) continue;
    b.setFromObject(m); if (b.max.y < 0.35 || b.min.y > 1.7) continue;
    if (b.max.x - b.min.x < 0.12 && b.max.z - b.min.z < 0.12) continue;
    boxes.push([b.min.x, b.max.x, b.min.z, b.max.z]);
  }
  g.traverse(o => { if (o.userData.ground) { o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), c = new THREE.Vector3(); bb.getCenter(c); circles.push([c.x, c.z, (bb.max.x - bb.min.x) / 2 * 0.82]); } });
  return { boxes, circles };
}

/* ================= helpers for scenes ================= */
const add = (g, o, x = 0, y = 0, z = 0, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; if (s !== 1) o.scale.multiplyScalar(s); g.add(o); return o; };
function animal(name, h, by = 'y') {
  const o = model(name, h, by); o.userData.movable = true;
  const gl = GLB[name];
  if (gl && gl.animations && gl.animations.length) {
    const mx = new THREE.AnimationMixer(o.children[0]);
    const clip = gl.animations.find(a => a.name === 'Idle') || gl.animations.find(a => /^idle/i.test(a.name)) || gl.animations[0];
    mx.clipAction(clip).play(); mx.update(rnd() * 3); mixers.push(mx);
  }
  return o;
}
/* highest point of an object, in its parent's frame (camel hump, horse back) */
/* the back of an animal (camel hump, horse saddle): highest point within the middle part of the body, in the parent's frame */
function topPoint(o, frac = 0.18) {
  o.updateMatrixWorld(true); const inv = o.parent ? o.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); const v = new THREE.Vector3(), pts = [];
  o.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; const step = Math.max(1, Math.floor(p.count / 4000));
    for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i);
      if (m.isSkinnedMesh) m.applyBoneTransform(i, v);
      pts.push(v.applyMatrix4(m.matrixWorld).applyMatrix4(inv).clone()); } });
  if (!pts.length) return new THREE.Vector3(0, 2, 0);
  const b = new THREE.Box3().setFromPoints(pts), c = new THREE.Vector3(); b.getCenter(c);
  const alongX = (b.max.x - b.min.x) > (b.max.z - b.min.z), half = alongX ? (b.max.x - b.min.x) / 2 : (b.max.z - b.min.z) / 2;
  let best = null; for (const q of pts) { const d = alongX ? q.x - c.x : q.z - c.z; if (Math.abs(d) < half * frac && (!best || q.y > best.y)) best = q; }
  const r = best || c; r.userData = { alongX }; r.alongX = alongX; return r;
}
function walkLoop(g, n, r, cx = 0, cz = 0, sp = 0.35, opt = {}) {
  for (let i = 0; i < n; i++) {
    const p = person(opt); g.add(p);
    walkers.push({ p, cx, cz, r: r + rnd() * 0.8, a: i / n * Math.PI * 2, sp: sp * (0.85 + rnd() * 0.3), dir: opt.dir || 1 });
  }
}
function localHit(m, org, dir) {
  const par = m.parent, pos = m.position.clone(), rot = m.rotation.clone(); if (par) par.remove(m);
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true);
  const h = new THREE.Raycaster(org, dir).intersectObject(m.children[0], false)[0];
  m.position.copy(pos); m.rotation.copy(rot); if (par) par.add(m); m.updateMatrixWorld(true); return h ? h.point.clone() : null;
}
function surface(mtn, y, ang = 0) { return localHit(mtn, new THREE.Vector3(Math.sin(ang) * 300, y, Math.cos(ang) * 300), new THREE.Vector3(-Math.sin(ang), 0, -Math.cos(ang))) || new THREE.Vector3(0, y, 0); }
function top(mtn) { const p = localHit(mtn, new THREE.Vector3(0, 300, 0), new THREE.Vector3(0, -1, 0)) || new THREE.Vector3(); return p.add(mtn.position); }
function hill(R, H, mat, seed) { const m = mountain(R, H, mat, seed); m.children[0].userData.ground = true; return m; }
function sheep(g, n, cx, cz, r) {
  const wool = M(0xe9e2d2, { roughness: 1 }), face = M(0x2a211b);
  for (let i = 0; i < n; i++) { const s = new THREE.Group(); const b = sph(0.42, wool, 10); b.scale.set(0.95, 0.95, 1.35); b.position.y = 0.62; s.add(b);
    const hd = sph(0.17, face, 8); hd.scale.set(1, 1, 1.3); hd.position.set(0, 0.72, 0.58); s.add(hd);
    [[-0.18, -0.3], [0.18, -0.3], [-0.18, 0.3], [0.18, 0.3]].forEach(([x, z]) => s.add(at(cylW(0.045, 0.04, 0.45, face, 5, 1), x, 0.23, z)));
    const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r; s.position.set(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d); s.rotation.y = rnd() * 6.28; s.userData.noSolid = true; g.add(s); }
}
function goods(g, x, z, n = 5) {
  const items = ['jug_01', 'ceramic_pot', 'planter_pot_clay', 'brass_pot_01', 'wooden_bowl_01', 'wicker_basket_01', 'wooden_bucket_01'];
  for (let i = 0; i < n; i++) { const o = model(items[Math.floor(rnd() * items.length)], 0.35 + rnd() * 0.35); o.position.set(x + (rnd() - 0.5) * 2, 0, z + (rnd() - 0.5) * 1.2); o.rotation.y = rnd() * 6; g.add(o); }
}
function rug(g, x, z, w = 3, d = 2, c = 0x7a2e22) { const r = boxW(w, 0.03, d, pbr('fabric_pattern_05', { noDiff: true, color: c }), 1.5); r.position.set(x, 0.015, z); r.receiveShadow = true; r.castShadow = false; r.userData.noSolid = true; g.add(r); return r; }
function fire(g, x, z) { const f = new THREE.Group(); for (let i = 0; i < 6; i++) { const l = cylW(0.05, 0.06, 0.8, MAT.wood, 5, 1); l.rotation.set(1.2, i, 0); l.position.y = 0.15; f.add(l); }
  const n = nur(0.45, { color: 0xff8a30, small: true }); n.position.y = 0.45; f.add(n); f.position.set(x, 0, z); g.add(f); return f; }
/* a small bird whose wings flap (the dove model has no animation): body along +z, wings hinged at the shoulders */
let wingGeo = null;
function flyingBird(mat) {
  if (!wingGeo) { const sh = new THREE.Shape(); sh.moveTo(0, 0.08); sh.lineTo(0.22, 0.1); sh.lineTo(0.5, 0.02); sh.lineTo(0.56, -0.06); sh.lineTo(0.38, -0.1); sh.lineTo(0.2, -0.16); sh.lineTo(0, -0.14);
    wingGeo = new THREE.ShapeGeometry(sh); wingGeo.rotateX(-Math.PI / 2); }
  const b = new THREE.Group(), wm = mat.clone(); wm.side = THREE.DoubleSide;
  const body = sph(1, mat, 10); body.scale.set(0.09, 0.08, 0.22); b.add(body);
  const head = sph(0.065, mat, 8); head.position.set(0, 0.04, 0.2); b.add(head);
  const beak = mesh(new THREE.ConeGeometry(0.018, 0.06, 5), M(0x8a6a30)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.03, 0.28); b.add(beak);
  const tail = mesh(new THREE.ConeGeometry(0.07, 0.18, 3), wm); tail.rotation.x = -Math.PI / 2; tail.scale.set(1, 1, 0.25); tail.position.set(0, 0.01, -0.26); b.add(tail);
  const wR = new THREE.Group(), wL = new THREE.Group(); wR.position.set(0.06, 0.03, 0.04); wL.position.set(-0.06, 0.03, 0.04);
  const mR = new THREE.Mesh(wingGeo, wm), mL = new THREE.Mesh(wingGeo, wm); mL.scale.x = -1; mR.castShadow = mL.castShadow = true;
  wR.add(mR); wL.add(mL); b.add(wR, wL); b.userData.wings = [wL, wR];
  return b;
}
function birds(g, n, cx, cz, y, r, dark = true, drop = false) {
  const flock = new THREE.Group(); const mat = M(dark ? 0x2a2420 : 0xf2efe8); flock.userData.noSolid = true;
  for (let i = 0; i < n; i++) { const b = flyingBird(mat); b.scale.setScalar(1.15 + rnd() * 0.3);
    b.userData.f = { a: rnd() * 6.28, r: r * (0.4 + rnd() * 0.7), y: y + rnd() * 3, s: 0.5 + rnd() * 0.6, ph: rnd() * 6.28, fq: 9 + rnd() * 4 }; flock.add(b); }
  flock.position.set(cx, 0, cz); g.add(flock);
  const stones = [];
  if (drop) for (let i = 0; i < 24; i++) { const s = sph(0.07, M(0x3a2a22), 6); s.userData.t = rnd(); s.userData.b = i % n; flock.add(s); stones.push(s); }
  ticks.push((dt, T) => {
    if (!flock.parent || !flock.parent.visible) return;
    flock.children.forEach(b => { const u = b.userData.f; if (!u) return; u.a += dt * u.s;
      b.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(u.a * 3) * 0.5, Math.sin(u.a) * u.r);
      b.rotation.set(0, -u.a, -0.25 + Math.sin(u.a * 3) * 0.1); /* flies along its circle, banking a little */
      const w = Math.sin(T * u.fq + u.ph) * 0.85 + 0.15; b.userData.wings[0].rotation.z = -w; b.userData.wings[1].rotation.z = w; });
    stones.forEach(s => { s.userData.t += dt * 0.6; if (s.userData.t > 1) { s.userData.t = 0; const b = flock.children[s.userData.b]; s.userData.p = b.position.clone(); }
      if (s.userData.p) s.position.set(s.userData.p.x, s.userData.p.y * (1 - s.userData.t * s.userData.t), s.userData.p.z); });
  });
  return flock;
}
/* parchment with its text painted on it (so text and paper always line up) */
function scroll(g, x, y, z, txt, w = 2.2, h = 1.4, ry = 0) {
  txt = tr(txt);
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const k = c.getContext('2d');
  const gr = k.createRadialGradient(256, c.height / 2, 40, 256, c.height / 2, 300); gr.addColorStop(0, '#efdcae'); gr.addColorStop(1, '#c9a870');
  k.fillStyle = gr; k.fillRect(0, 0, 512, c.height); k.strokeStyle = '#8a6a3a'; k.lineWidth = 6; k.strokeRect(14, 14, 484, c.height - 28);
  const rtl = /[\u0600-\u06FF]/.test(txt); k.fillStyle = '#3a2410'; k.font = rtl ? '700 64px "Amiri", "Noto Naskh Arabic", serif' : 'italic 600 40px "Literata", Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.direction = rtl ? 'rtl' : 'ltr';
  k.fillText(txt, 256, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
  const grp = new THREE.Group(); grp.add(p);
  [-w / 2 - 0.06, w / 2 + 0.06].forEach(px => grp.add(at(cylW(0.05, 0.05, y + h / 2, MAT.wood, 6, 1), px, -(y) / 2 + h / 4 - h / 4, 0)));
  grp.children.slice(1).forEach(pole => { pole.position.y = (y + h / 2) / 2 - y; });
  grp.position.set(x, y, z); grp.rotation.y = ry; g.add(grp); return grp;
}
const tr = s => (window.I18N ? window.I18N.lbl(s) : s);
function label(g, txt, y, z = 0, s = 1.2, x = 0) { txt = tr(txt); if (window.I18N && !window.I18N.rtl) s *= 0.95; const t = textSprite(txt, s); t.position.set(x, y, z); g.add(t); return t; }
function town(g, n, r0, r1, a0 = Math.PI, spread = 2.4) {
  for (let i = 0; i < n; i++) { const a = a0 + (i / Math.max(1, n - 1) - 0.5) * spread; const r = r0 + rnd() * (r1 - r0);
    const h = house(3.5 + rnd() * 2.5, 3.5 + rnd() * 2, 2.8 + rnd() * 1.4, { mat: rnd() < 0.5 ? MAT.plaster : MAT.mud });
    h.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); h.lookAt(0, 0, 0); g.add(h); }
}
/* a camel with a saddle blanket and two bags on its hump */
function camelLoaded(g, x, z, ry, load = true) {
  const c = animal('camel', 2.3); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  if (load) { const tl = topPoint(c.children[0]), ax = tl.alongX;
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 16, 1, true, ax ? 0 : Math.PI / 2, Math.PI), M(0x8a2a22, { roughness: 0.9, side: THREE.DoubleSide }));
    if (ax) cloth.rotation.z = Math.PI / 2; else cloth.rotation.x = Math.PI / 2;
    cloth.position.set(tl.x, tl.y - 0.6, tl.z); cloth.castShadow = true; c.add(cloth);
    [-1, 1].forEach(sd => { const bag = sph(0.28, MAT.hessian, 10); bag.scale.set(0.7, 1, 0.7); bag.position.set(tl.x + (ax ? 0 : sd * 0.62), tl.y - 0.75, tl.z + (ax ? sd * 0.62 : 0)); c.add(bag); }); }
  return c;
}
function howdah(c) {
  const tl = topPoint(c.children[0]); const hw = new THREE.Group();
  hw.add(at(boxW(1.0, 0.12, 1.0, MAT.wood, 1), 0, 0, 0));
  [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([x, z]) => hw.add(at(cylW(0.03, 0.03, 0.9, MAT.wood, 5, 1), x, 0.45, z)));
  const top = mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 14, 1, true, 0, Math.PI), M(0x8a2a22, { roughness: 0.9, side: THREE.DoubleSide }));
  top.rotation.z = Math.PI / 2; top.position.y = 0.9; hw.add(top);
  const curtain = boxW(1.0, 0.75, 1.0, M(0x9a3a2a, { roughness: 1, transparent: true, opacity: 0.85 }), 1); curtain.position.y = 0.5; hw.add(curtain);
  hw.position.set(tl.x, tl.y + 0.02, tl.z); if (!tl.alongX) hw.rotation.y = Math.PI / 2; c.add(hw); return hw;
}
function rider(g, kind, x, z, ry, opt = {}) {
  const a = animal(kind, kind === 'horse' ? 1.75 : 2.3); a.position.set(x, 0, z); a.rotation.y = ry; g.add(a);
  const tp = topPoint(a.children[0], kind === 'horse' ? 0.12 : 0.18); const p = person(Object.assign({ rider: true }, opt)); p.userData.fixed = true;
  p.position.set(tp.x, tp.y - 0.8, tp.z); if (tp.alongX) p.rotation.y = Math.PI / 2; a.add(p); return a;
}
function army(list, outfit, extra = {}) { return crowd(list, Object.assign({ outfit }, extra)); }

/* ================= the 35 scenes (local +z faces the road; scene radius ≈ 18 m) ================= */
const SC = {
  /* 1. Arabia before Islam: the Kaaba alone in the middle, idols around it, pilgrims circling, Mecca's houses at a distance */
  arabia(g) {
    add(g, kaaba(), 0, 0, 0);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; add(g, idol(1.3 + rnd() * 0.9), Math.cos(a) * 9.2, 0, Math.sin(a) * 9.2, -a); }
    walkLoop(g, 14, 6.3, 0, 0, 0.28, { dir: -1 });
    g.add(crowd(scatterList(16, 3.5, 11, 10, 0, 0)));
    camelLoaded(g, 13, 8, -0.8); camelLoaded(g, 15.5, 5, -1.1);
    town(g, 9, 17, 21);
    label(g, 'title', 9.5, 0, 1.1);
  },
  /* 2. Year of the Elephant: Abraha's army and its elephant kneel before reaching the Kaaba; birds pelt them with stones */
  elephant(g) {
    add(g, kaaba(), 0, 0, 0);
    town(g, 6, 18, 22);
    const e = animal('elephant', 3.6); e.position.set(9, 0, 5); e.rotation.set(0.1, -Math.PI / 2 - 0.4, 0); g.add(e);
    g.add(army(blockList(6, 5, 1.1, 1.1, 11.5, 6.5, -Math.PI / 2 - 0.4), 'battleR', { head: 'helm' }));
    birds(g, 30, 13.5, 9, 9, 5, true, true);
    add(g, banner(0x6b2e2e), 12, 0, 5.2); add(g, banner(0x6b2e2e), 14.5, 0, 11);
    label(g, 'title', 9.5, 0, 1.1, 2);
  },
  /* 3. Childhood among Banu Sa'd: Bedouin tents, flocks, Halima with the child (a small light) */
  tents(g) {
    add(g, tent(5, 3.5, 2), -6, 0, -3, 0.3); add(g, tent(4.2, 3, 1.8), 4, 0, -6, -0.3); add(g, tent(3.6, 3, 1.7), 10, 0, 0, -0.9);
    sheep(g, 18, -3, 7, 5);
    const hal = person({ woman: true, robe: 0x4a3a30, pose: 'hold' }); hal.position.set(1.5, 0, 2.6); hal.rotation.y = 0.3; g.add(hal);
    add(g, prophet(0.45), 1.55, 1.25, 3.1);
    fire(g, -2, 0.5); add(g, model('brass_pot_01', 0.45), -2, 0, -0.5);
    g.add(crowd([[-5, 2, 0.6], [-6, 1, 0.9], [6, 3, -0.8]]));
    add(g, animal('camel', 2.2), 7, 0, 5, -2.2);
    label(g, 'title', 6.5, 2, 1.1);
  },
  /* 4. Trade to Syria with Khadija's money: a caravan leaving Mecca; Maysara walks beside */
  caravan(g) {
    for (let i = 0; i < 5; i++) camelLoaded(g, -9 + i * 3.8, 1.5 + Math.sin(i) * 0.8, -Math.PI / 2);
    add(g, prophet(0.8), -12.5, 1.3, 1.6);
    add(g, person({ cloak: 0x5a4030, head: 'keff' }), -12, 0, 3.2, -Math.PI / 2);
    g.add(crowd([[-4, 4.2, -1.5], [4, 4.4, -1.5], [9, 3.6, -1.6]]));
    add(g, house(7, 6, 3.6), 5, 0, -9, 0.1); add(g, pure(0.5), 5, 1.2, -5.4);
    goods(g, 0, -4.5); rug(g, 0, -4.5, 5, 2.2);
    label(g, 'title', 6.5, 0, 1.1);
  },
  /* 5. Rebuilding the Kaaba: an open stone chamber being raised; the chiefs lift the Black Stone together on a cloth */
  kaaba(g) {
    add(g, kaaba({ rebuild: true, h: 2.6 }), 0, 0, -1.5);
    const sc = new THREE.Group(); [[-3, -3.7], [3, -3.7], [-3, 0.7], [3, 0.7]].forEach(([x, z]) => sc.add(at(cylW(0.06, 0.07, 4.2, MAT.wood, 6, 1), x, 2.1, z)));
    [-3.7, 0.7].forEach(z => { const b = cylW(0.05, 0.05, 6.2, MAT.wood, 6, 1); b.rotation.z = Math.PI / 2; b.position.set(0, 3.3, z); sc.add(b); }); sc.userData.open = true; g.add(sc);
    const cloth = mesh(new THREE.PlaneGeometry(2.6, 2.6), M(0xb9a682, { roughness: 1, side: THREE.DoubleSide })); cloth.rotation.x = -Math.PI / 2; cloth.position.set(0, 0.95, 4); cloth.userData.noSolid = true; g.add(cloth);
    const st = sph(0.3, M(0x16110e, { roughness: 0.25 }), 16); st.position.set(0, 1.1, 4); st.userData.noSolid = true; g.add(st);
    [[-1.3, 2.3], [1.3, 2.3], [-1.3, 5.7], [1.3, 5.7], [-2.1, 4]].forEach(([x, z]) => { const p = person({ pose: 'hold', cloak: 0x3b3530 }); p.position.set(x, 0, z); p.lookAt(0, 0, 4); g.add(p); });
    add(g, prophet(0.6), 2.05, 1.1, 4);
    g.add(crowd(ringList(20, 8.5, 0, 2)));
    town(g, 6, 17, 21);
    label(g, 'title', 7, 2, 1.1);
  },
  /* 6. Cave of Hira: the first revelation (Jibril shown only as a column of light) */
  hira(g) {
    const m = hill(12, 13, MAT.rockDark, 2); add(g, m, 0, 0, -9);
    const s = surface(m, 5.5, 0); s.z -= 0.2;
    const c = cave(1.6, 1.4); c.position.copy(s); c.position.z -= 0.6; c.rotation.x = -0.3; m.add(c);
    const o = prophet(0.9); o.position.copy(s).add(new THREE.Vector3(0, 0.6, 0.6)); m.add(o);
    const b = beam(60, 2.6, 0xfff1c8); b.position.set(s.x, s.y, s.z + 0.8); m.add(b);
    label(g, 'verse', 14, 0, 1.6);
  },
  /* 7. The secret call: a few believers gather in Dar al-Arqam's courtyard */
  house(g) {
    add(g, house(9, 5, 3.6), 0, 0, -6);
    [[-6, 0, 0.4, 12], [6, 0, 0.4, 12]].forEach(([x, , w, d]) => add(g, boxW(w, 2.2, d, MAT.mud, 2), x, 1.1, 0));
    add(g, boxW(4.5, 2.2, 0.4, MAT.mud, 2), -3.8, 1.1, 6); add(g, boxW(4.5, 2.2, 0.4, MAT.mud, 2), 3.8, 1.1, 6);
    rug(g, 0, 0, 6, 4.5, 0x6b2b22);
    add(g, prophet(0.8), 0, 1.15, -1.4);
    [[-1.8, -0.2], [1.8, -0.2], [0, 1.6]].forEach(([x, z]) => add(g, pure(0.5), x, 1.0, z));
    g.add(crowd(ringList(9, 3.1, 0, 0.2).filter((_, i) => i % 3)));
    [[-4.5, -2.5], [4.5, -2.5]].forEach(([x, z]) => add(g, torch(), x, 0, z));
    town(g, 5, 16, 21);
    label(g, 'title', 6.5, 0, 1.1);
  },
  /* 8. Calling openly from as-Safa */
  safa(g) {
    const m = hill(8, 5, MAT.cliff, 4); add(g, m, 0, 0, -6);
    const t = top(m); add(g, prophet(1.0), t.x, t.y + 1.4, t.z);
    g.add(crowd(scatterList(44, 7, 0, 6, 0, -6)));
    town(g, 6, 18, 22);
    label(g, 'title', t.y + 4.5, -6, 1.1);
  },
  /* 9. Persecution: Bilal under the rock says «Ahad, Ahad» */
  rock(g) {
    const b = person({ skin: 0x3d2416, robe: 0xd7c9ae, cloak: false, head: 'bare' }); b.rotation.set(0, 0, Math.PI / 2); b.position.set(0.9, 0.2, 1.2); b.userData.fixed = true; g.add(b);
    const r = model('namaqualand_boulder_04', 0.9); r.scale.set(1, 1, 1); r.position.set(0.1, 0.25, 1.2); r.userData.noSolid = true; g.add(r);
    const u = person({ cloak: 0x2a1212, robe: 0x5a1e1a, head: 'turban', headColor: 0x1e1a18, pose: 'raise' }); u.position.set(2.4, 0, 1); u.rotation.y = -Math.PI / 2; g.add(u);
    g.add(crowd(scatterList(10, 3, -5, -1, 0, 1)));
    label(g, 'cry', 4, 1.4, 1.7);
    town(g, 7, 15, 20);
  },
  /* 10. Emigration to Abyssinia: believers board the boats on the Red Sea shore */
  sea(g) {
    const w = mesh(new THREE.PlaneGeometry(60, 26), MAT.water, false); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.12, -14); w.userData.water = true; g.add(w);
    ticks.push((dt) => { MAT.water.normalMap.offset.x += dt * 0.01; MAT.water.normalMap.offset.y += dt * 0.006; });
    const d1 = dhow(8); add(g, d1, -5, 0.2, -6.5, 0.2); d1.userData.fixed = true; const d2 = dhow(7); add(g, d2, 8, 0.2, -12, -0.3);
    ticks.push((dt, T) => { d1.position.y = 0.2 + Math.sin(T * 1.2) * 0.1; d1.rotation.z = Math.sin(T * 0.9) * 0.03; d2.position.y = 0.2 + Math.sin(T * 1.1 + 1) * 0.1; });
    const pier = boxW(1.4, 0.2, 5, MAT.wood, 1); pier.position.set(-5, 0.25, -2.5); pier.userData.noSolid = true; g.add(pier);
    g.add(crowd(scatterList(12, 3.5, 0, 3, -5, -6)));
    g.add(crowd([[1.5, 4, Math.PI], [2.3, 4.4, Math.PI]], { woman: true }));
    add(g, pure(0.5), -1.4, 1.1, 1.6); add(g, pure(0.5), 0.4, 1.1, 1.4);
    label(g, 'title', 7, -6, 1.4);
  },
  /* 11. Hamza and Umar embrace Islam: the believers walk to the Kaaba openly in two rows led by them */
  rows(g) {
    add(g, kaaba(), 0, 0, 0);
    for (let r = 0; r < 2; r++) g.add(crowd(Array.from({ length: 9 }, (_, k) => [r ? 2 : -2, 16 - k * 1.1, Math.PI])));
    add(g, pure(0.6), -2, 1.2, 7.3); add(g, pure(0.6), 2, 1.2, 7.3);
    add(g, prophet(0.9), 0, 1.3, 7.6);
    g.add(crowd(scatterList(10, 3, -9, -4, 0, 0))); g.add(crowd(scatterList(10, 3, 9, -4, 0, 0)));
    town(g, 6, 18, 22);
    label(g, 'title', 9.5, 0, 1.0);
  },
  /* 12. The boycott in Shi'b Abi Talib */
  valley(g) {
    const a = hill(11, 13, MAT.cliff, 3), b = hill(11, 14, MAT.cliff, 5); add(g, a, -14, 0, -4); add(g, b, 14, 0, -6);
    add(g, tent(4, 3, 1.8), -3, 0, -3, 0.3); add(g, tent(4, 3, 1.8), 4, 0, -5, -0.3); add(g, tent(3.4, 3, 1.6), 0, 0, -10);
    g.add(crowd(scatterList(14, 4, 0, 2, 0, -2)));
    g.add(crowd([[-1.5, 3.5, Math.PI], [2, 4, Math.PI]], { woman: true }));
    add(g, prophet(0.8), 0, 1.3, 0.5);
    scroll(g, 0, 1.9, 7, 'document', 2.4, 1.3);
    label(g, 'title', 7, 0, 1.1);
  },
  /* 13. Year of sorrow */
  night(g) {
    add(g, house(7, 6, 3.4), 0, 0, -6);
    for (let i = 0; i < 6; i++) { const l = model('vintage_oil_lamp', 0.4); l.position.set(-2.6 + i * 1.05, 0, -2.6); g.add(l); const n = nur(0.25, { color: 0xffa64d, small: true, light: i % 3 === 0 }); n.position.set(-2.6 + i * 1.05, 0.45, -2.6); g.add(n); }
    add(g, prophet(0.85), 0, 1.3, 1.5);
    [[-6, 4], [-3.6, 5.5]].forEach(([x, z]) => { const m = sph(1, MAT.mud, 10); m.scale.set(0.8, 0.28, 1.7); m.position.set(x, 0, z); g.add(m); add(g, boxW(0.25, 0.5, 0.12, MAT.blocks, 1), x, 0.25, z - 1.8); });
    label(g, 'title', 6.5, 0, 1.1);
    town(g, 5, 17, 21);
  },
  /* 14. Ta'if: rejected and pelted, he rests in a garden; Addas brings grapes */
  garden(g) {
    for (let r = 0; r < 3; r++) { for (let i = 0; i < 6; i++) add(g, cylW(0.06, 0.07, 2.2, MAT.wood, 5, 1), -6 + i * 2.4, 1.1, -3 - r * 3);
      const tp = boxW(13, 0.1, 1.6, MAT.leaf, 2); tp.position.set(0, 2.25, -3 - r * 3); tp.userData.open = true; g.add(tp);
      for (let k = 0; k < 18; k++) { const gr = sph(0.17, M(0x5b2a55, { roughness: 0.4 }), 8); gr.scale.y = 1.4; gr.position.set(-6 + k * 0.72, 1.95, -3 - r * 3 + (rnd() - 0.5)); gr.userData.open = true; g.add(gr); } }
    add(g, boxW(18, 2.2, 0.5, MAT.mud, 2), 0, 1.1, -12);
    add(g, prophet(0.85), -1, 1.0, 3);
    add(g, person({ head: 'turban', cloak: 0x5a4030 }), 1, 0, 3.6, -1.6);
    const ad = person({ pose: 'hold', robe: 0xb9a07c, cloak: false, head: 'cap' }); ad.position.set(-2.8, 0, 3.8); ad.rotation.y = 1.4; g.add(ad);
    add(g, model('wicker_basket_01', 0.4), -2.3, 0, 4.4);
    g.add(crowd(scatterList(8, 2.5, 11, 7, 0, 3), { outfit: 'battleQ', noGear: true, head: 'turban' }));
    label(g, 'title', 6, 2, 1.1);
  },
  /* 15. Offering Islam to the tribes at the seasonal fairs */
  market(g) {
    const cols = [0x8f6a46, 0x7a3b2e, 0x4d5a6b, 0xb98a5a];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const t = tent(3.6, 2.6, 1.8, i % 2 ? MAT.goat : M(cols[i % 4], { roughness: 0.95 })); t.position.set(Math.cos(a) * 12, 0, Math.sin(a) * 12); t.lookAt(0, 0, 0); g.add(t);
      goods(g, Math.cos(a) * 9, Math.sin(a) * 9); }
    walkLoop(g, 10, 6.5, 0, 0, 0.3);
    for (let i = 0; i < 3; i++) camelLoaded(g, -6 + i * 3.6, -16, 0.2);
    add(g, prophet(0.85), 0, 1.3, 0); g.add(crowd(ringList(7, 2.4, 0, 0)));
    label(g, 'title', 5.5, 0, 1.0);
  },
  /* 16. Isra and Mi'raj: by night from al-Masjid al-Haram to al-Masjid al-Aqsa, then up through the heavens */
  sky(g) {
    const K = new THREE.Vector3(-10, 0, 3), Q = new THREE.Vector3(9, 0, -5);
    const k = kaaba({ hijr: false }); k.scale.setScalar(0.6); add(g, k, K.x, 0, K.z);
    label(g, 'makkah', 5, K.z, 0.9, K.x);
    const aq = new THREE.Group();
    aq.add(at(boxW(11, 0.4, 7, MAT.blocks, 2), 0, 0.2, 0));
    aq.add(at(boxW(11, 3.2, 0.5, MAT.sandstone, 2), 0, 2, -3.2), at(boxW(0.5, 3.2, 7, MAT.sandstone, 2), -5.3, 2, 0), at(boxW(0.5, 3.2, 7, MAT.sandstone, 2), 5.3, 2, 0));
    for (let i = 0; i < 6; i++) aq.add(at(cylW(0.28, 0.32, 3, MAT.marble, 12), -4.2 + i * 1.7, 1.9, 3.1));
    const lint = boxW(11, 0.5, 0.7, MAT.sandstone, 2); lint.position.set(0, 3.6, 3.1); aq.add(lint);
    const roof = boxW(11, 0.2, 7, MAT.sandstone, 2); roof.position.set(0, 3.7, 0); roof.userData.open = true; aq.add(roof);
    add(g, aq, Q.x, 0, Q.z);
    for (let i = 0; i < 10; i++) { const n = nur(0.18, { color: 0xe6f0ff, small: true, light: false }); n.position.set(Q.x - 3 + (i % 5) * 1.5, 1.1, Q.z + 0.5 + Math.floor(i / 5) * 1.2); g.add(n); }
    label(g, 'aqsa', 6, Q.z + 3, 1.0, Q.x);
    /* the route of the night journey */
    const curve = new THREE.QuadraticBezierCurve3(K.clone().setY(2), new THREE.Vector3((K.x + Q.x) / 2, 9, (K.z + Q.z) / 2), Q.clone().setY(1.8).add(new THREE.Vector3(0, 0, 2.5)));
    curve.getSpacedPoints(26).forEach(p => { const d = nur(0.12, { color: 0xfff2c4, small: true, light: false }); d.position.copy(p); g.add(d); });
    add(g, beam(90, 1.4, 0xcfe3ff), Q.x, 3.8, Q.z + 1);
    for (let i = 0; i < 7; i++) { const r = mesh(new THREE.TorusGeometry(2.6 + i * 0.4, 0.05, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2c4).multiplyScalar(2), fog: false }), false);
      r.rotation.x = Math.PI / 2; r.position.set(Q.x, 12 + i * 7, Q.z + 1); r.userData.noSolid = true; g.add(r); ticks.push(dt => r.rotation.z += dt * (0.15 + i * 0.04)); }
    const o = prophet(0.8); g.add(o);
    ticks.push((dt, T) => { const t = T % 18;
      if (t < 7) o.position.copy(curve.getPoint(t / 7));
      else if (t < 10) o.position.copy(curve.getPoint(1));
      else if (t < 16) o.position.set(Q.x, 1.8 + (t - 10) / 6 * 55, Q.z + 1);
      else o.position.copy(curve.getPoint(0)); });
    label(g, 'step1', 11, -1, 0.95, -1);
    label(g, 'step2', 15, Q.z + 1, 0.95, Q.x);
  },
  /* 17. The pledges of al-Aqaba at night */
  aqaba(g) {
    add(g, hill(12, 9, MAT.rockDark, 6), 0, 0, -14);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(g, torch(i % 3 === 0), Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5); }
    g.add(crowd(Array.from({ length: 73 }, (_, i) => { const a = i / 73 * Math.PI * 2 * 2.4, r = 3.2 + (i % 3) * 1.1; const x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, z, Math.atan2(-x, -z)]; })));
    g.add(crowd([[1.6, 6.2, Math.PI], [2.4, 6.4, Math.PI]], { woman: true }));
    add(g, prophet(0.9), 0, 1.3, 0); add(g, pure(0.5), 1.2, 1.1, -0.6);
    label(g, 'title', 6, 0, 1.0);
  },
  /* 18. The Hijra: hiding in the cave of Thawr; Quraysh's trackers search below */
  thawr(g) {
    const m = hill(11, 11, MAT.rockDark, 9); add(g, m, 0, 0, -8);
    const s = surface(m, 3.5, 0); const c = cave(1.8, 1.4); c.position.copy(s); c.position.z -= 0.6; m.add(c);
    const o = prophet(0.7); o.position.copy(s).add(new THREE.Vector3(-0.5, 0.1, -0.3)); m.add(o);
    const ab = pure(0.45); ab.position.copy(s).add(new THREE.Vector3(0.5, 0, -0.3)); m.add(ab);
    g.add(crowd(scatterList(6, 3, 2, 7, 0, -3), { outfit: 'battleQ', noGear: true, head: 'turban' }));
    label(g, 'verse', 10, 1, 1.3);
  },
  /* 19. Building the Prophet's mosque: everyone carries bricks */
  mosque(g) {
    const Wd = 16, Dp = 12;
    add(g, boxW(Wd, 2.3, 0.5, MAT.mud, 2), 0, 1.15, -Dp / 2);
    add(g, boxW(0.5, 2.3, Dp, MAT.mud, 2), -Wd / 2, 1.15, 0); add(g, boxW(0.5, 2.3, Dp, MAT.mud, 2), Wd / 2, 1.15, 0);
    add(g, boxW(5.5, 1.2, 0.5, MAT.mud, 2), -5.25, 0.6, Dp / 2); add(g, boxW(5.5, 1.2, 0.5, MAT.mud, 2), 5.25, 0.6, Dp / 2);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) add(g, cylW(0.2, 0.24, 3, MAT.wood, 8, 1), -6 + i * 2, 1.5, -4.6 + j * 2);
    const roof = boxW(Wd, 0.2, 3.6, MAT.frond, 2); roof.position.set(0, 3.1, -3.9); roof.userData.open = true; g.add(roof);
    add(g, prophet(0.9), -5, 1.3, 2.5);
    walkLoop(g, 7, 2.3, 1.5, 2.8, 0.3, { carry: 'brick' });
    for (let i = 0; i < 10; i++) { const b = boxW(0.35, 0.12, 0.2, MAT.mud, 0.5); b.position.set(-4 + (i % 5) * 0.4, 0.06 + Math.floor(i / 5) * 0.12, 4.4); g.add(b); }
    for (let i = 0; i < 6; i++) add(g, model('palm', 8 + rnd() * 3), -15 + i * 6, 0, -12 - rnd() * 3, rnd() * 6);
    label(g, 'title', 6.5, 0, 1.2);
  },
  /* 20. Badr: the small Muslim army by the wells, the larger Quraysh army opposite; angels as light */
  badr(g) {
    for (let i = 0; i < 4; i++) add(g, well(), -9 + i * 3.6, 0, 8, rnd());
    const sh = new THREE.Group(); [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([x, z]) => sh.add(at(cylW(0.09, 0.1, 2.6, MAT.wood, 6, 1), x, 1.3, z)));
    const rf = boxW(3.4, 0.15, 3.4, MAT.frond, 1.5); rf.position.y = 2.65; rf.userData.open = true; sh.add(rf); add(g, sh, 8, 0, 5);
    add(g, prophet(0.85), 8, 1.2, 5);
    g.add(army(blockList(16, 3, 0.95, 1.0, -8, 1, Math.PI), 'battleM'));
    g.add(army(blockList(22, 5, 0.95, 1.0, -10, -15, 0), 'battleQ'));
    [-8, -3, 2, 7].forEach(x => add(g, banner(0x2a1212), x, 0, -10.5));
    add(g, banner(0xf6f1e4), -9, 0, 0); add(g, banner(0x1e1a18), 6, 0, 0.2);
    for (let i = 0; i < 5; i++) add(g, beam(40, 0.8, 0xe8f2ff), -6 + i * 3, 0, -4);
    label(g, 'title', 8, 0, 1.3);
  },
  /* 21. Uhud: the Muslims with Mount Uhud behind them, the archers on their small hill told «do not leave your places»,
     Quraysh's army in front; when the archers came down, Quraysh's horsemen rode round behind the hill into the Muslims' rear */
  /* The Muslims stand with Mount Uhud at their backs, facing Quraysh (+z). The archers' hill ('Aynayn) is on their LEFT, which is +x when facing +z.
     Quraysh's horsemen, on that same wing, ride round behind the archers' hill into the Muslims' rear. */
  uhud(g) {
    const big = hill(15, 13, MAT.rockRed, 11); add(g, big, -2, 0, -34);
    label(g, 'uhud', 11, -26, 1.3, -2);
    const h = hill(4.2, 3.4, MAT.cliff, 12); add(g, h, 10, 0, -5); const t = top(h);
    /* the fifty archers: bows drawn, facing the Quraysh (+z) */
    g.add(army(ringList(12, 1.5, t.x, t.z, 'out').map(v => (v[2] = (rnd() - 0.5) * 0.5, v[3] = t.y - 0.3, v)), 'battleM', { snap: true, carry: 'bow', pose: 'aim', head: 'turbanCloth' }));
    label(g, 'archers', t.y + 4.2, -5, 0.95, 10);
    g.add(army(blockList(14, 3, 0.95, 1.0, -9.4, -12, 0), 'battleM'));
    add(g, prophet(0.85), -3.5, 1.3, -13.5); add(g, banner(0xf6f1e4), 3.4, 0, -9.8);
    label(g, 'muslims', 4.4, -10.5, 1.3, -3.5);
    g.add(army(blockList(22, 4, 0.95, 1.0, -12, 5, Math.PI), 'battleQ'));
    [6, 0, -6, -12].forEach(x => add(g, banner(0x5a1a16), x, 0, 5.6));
    label(g, 'quraysh', 4.8, 7, 1.3, -3);
    /* the horsemen's route: from Quraysh's flank, behind the archers' hill, into the Muslims' rear */
    const route = new THREE.CatmullRomCurve3([new THREE.Vector3(13, 0, 6), new THREE.Vector3(17, 0, -2), new THREE.Vector3(15.5, 0, -10), new THREE.Vector3(9, 0, -15.5)]);
    route.getSpacedPoints(30).forEach((p, k) => { if (k % 2) return; const d = mesh(new THREE.ConeGeometry(0.22, 0.55, 3), M(0xb0281e, { emissive: 0x5a0e08 }), false);
      const q = route.getTangentAt(k / 30); d.rotation.set(Math.PI / 2, 0, -Math.atan2(q.x, q.z)); d.position.set(p.x, 0.12, p.z); d.userData.noSolid = true; g.add(d); });
    [0.18, 0.42, 0.62, 0.82].forEach(u => { const p = route.getPointAt(u), q = route.getPointAt(Math.min(1, u + 0.05));
      const r = rider(g, 'horse', p.x, p.z, 0, { outfit: 'battleQ' }); r.lookAt(q.x, 0, q.z); });
    label(g, 'cavalry', 2.6, 8.5, 0.9, 10.5);
  },
  /* 22. Al-Raji', Bi'r Ma'una and Banu al-Nadir: seventy reciters remembered as lights around the well */
  wells(g) {
    add(g, well(), 0, 0, 0);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 35; i++) { const a = i / 35 * Math.PI * 2, r = 5 + k * 1.3; const n = nur(0.17, { color: 0xffd38a, small: true, light: false }); n.position.set(Math.cos(a) * r, 0.9, Math.sin(a) * r); g.add(n); }
    label(g, 'title', 4.5, 0, 1.1);
    town(g, 4, 16, 20);
  },
  /* 23. The Trench: Medina and its palms behind; the Muslims dig and guard the trench; the Confederates are stopped on the far side */
  trench(g) {
    /* Medina was closed on every side but the north by lava fields (harra), mountains and palm groves; the trench was dug across
       the open north side only (al-Raheeq). So: houses in the middle, the trench in front (north, towards the camera) running
       from one lava field to the other, the lava fields east and west, the groves and the hill Sal' behind (south). */
    for (let i = 0; i < 9; i++) { const hs = house(3.4 + rnd() * 1.6, 3.4 + rnd(), 2.6 + rnd(), { mat: rnd() < 0.5 ? MAT.plaster : MAT.mud });
      hs.position.set(-12 + (i % 5) * 6 + (rnd() - 0.5), 0, -12 - Math.floor(i / 5) * 5); g.add(hs); }
    for (let i = 0; i < 7; i++) add(g, model('palm', 7 + rnd() * 3), -13 + i * 4.4, 0, -7.5 - (i % 2) * 1.2, rnd() * 6);
    label(g, 'medina', 10.5, -12, 1.2);
    /* south: dense palm groves */
    for (let i = 0; i < 34; i++) add(g, model('palm', 6.5 + rnd() * 3.5), -16 + (i % 12) * 2.9 + (rnd() - 0.5) * 1.2, 0, -23 - Math.floor(i / 12) * 2.8 + (rnd() - 0.5), rnd() * 6);
    label(g, 'groves', 12.5, -21, 1.5);
    add(g, hill(5, 6, MAT.cliff, 13), 9, 0, -33);
    /* east and west: lava fields of black basalt */
    const basalt = M(0x26221f, { roughness: 0.95 }), rockG = new THREE.DodecahedronGeometry(1, 0);
    [-1, 1].forEach(side => {
      const field = mesh(new THREE.CircleGeometry(1, 24), M(0x34302b, { roughness: 1 }), false); field.rotation.x = -Math.PI / 2; field.scale.set(3.6, 14, 1);
      field.position.set(side * 19, 0.12, -9); field.renderOrder = 1; field.userData.noSolid = true; g.add(field);
      const n = 260, im = new THREE.InstancedMesh(rockG, basalt, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let k = 0; k < n; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()); const x = side * 19 + Math.cos(a) * d * 3.4, z = -9 + Math.sin(a) * d * 13; const sc = 0.3 + rnd() * 0.7;
        e.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, sc * 0.25, z), q, new THREE.Vector3(sc * (1 + rnd()), sc * 0.6, sc * (1 + rnd()))); im.setMatrixAt(k, m4); }
      im.castShadow = im.receiveShadow = true; im.userData.noSolid = true; g.add(im);
      label(g, 'harra', side < 0 ? 3.6 : 5.4, side < 0 ? -1.5 : -6, 1.0, side < 0 ? -16.5 : 12.5);
    });
    /* north: the trench, from one lava field to the other */
    const tr = boxW(34, 0.9, 3, M(0x3e2c1c, { roughness: 1 }), 2); tr.position.set(0, -0.36, 1); tr.userData.noSolid = true; g.add(tr);
    for (let i = 0; i < 15; i++) { const d = sph(1, MAT.mud, 9); d.scale.set(1.2, 0.4, 0.8); d.position.set(-15.8 + i * 2.25, 0.05, -1.2); d.userData.noSolid = true; g.add(d); }
    label(g, 'trench', 2.4, 1.2, 1.0, -9);
    g.add(crowd(blockList(9, 1, 2.3, 1, -15, -3.2, Math.PI / 2), { pose: 'dig' }));
    g.add(army(blockList(8, 1, 1.6, 1, 4, -2.4, 0), 'battleM'));
    add(g, prophet(0.85), -2, 1.2, -4.8);
    label(g, 'diggers', 4, -4, 0.9, 8);
    g.add(army(blockList(24, 3, 1.25, 1.1, -14, 6.5, Math.PI), 'battleQ'));
    [-1, 1].forEach(s => rider(g, 'horse', s * 4, 3.6, 0, { outfit: 'battleQ' }).rotation.y = Math.PI);
    for (let i = 0; i < 7; i++) add(g, tent(3, 2.5, 1.5, MAT.goat), -15 + i * 5, 0, 13, Math.PI);
    label(g, 'confederates', 4.6, 9, 0.95);
  },
  /* 24. Banu al-Mustaliq and the slander: the army left at night carrying her empty howdah; she stayed behind looking for her
     lost necklace; Safwan ibn al-Mu'attal found her at dawn and led his camel back to the army. Lesson: verify what you hear */
  camp(g) {
    for (let i = 0; i < 4; i++) { const c = camelLoaded(g, -16 + i * 3.4, -8, Math.PI / 2 + Math.PI, i !== 1); if (i === 1) howdah(c); }
    g.add(crowd([[-18.5, -6.8, -Math.PI / 2], [-12, -6.6, -Math.PI / 2], [-8.5, -9.4, -Math.PI / 2]]));
    label(g, 'step1', 4.6, -8, 1.05, -11);
    const neck = new THREE.Group(); for (let i = 0; i < 18; i++) { const b = sph(0.07, M(0xd84a5b, { roughness: 0.25, emissive: 0x401018 }), 8); b.position.set(Math.cos(i / 18 * 6.28) * 0.35, 0.07, Math.sin(i / 18 * 6.28) * 0.35); neck.add(b); }
    neck.position.set(6.5, 0, 4.2); neck.userData.noSolid = true; g.add(neck);
    add(g, pure(0.45), 3, 0.7, 1.5);
    label(g, 'step2', 2.8, 4, 1.05, 5);
    [[-2, -1], [1, -2.5]].forEach(([x, z]) => { const f = sph(0.4, M(0x2a2018, { roughness: 1 }), 8); f.scale.y = 0.2; f.position.set(x, 0.02, z); f.userData.noSolid = true; g.add(f); });
    const sc = animal('camel', 2.3); sc.position.set(7.5, 0, -1); sc.rotation.y = -Math.PI / 2; g.add(sc);
    const sf = person({ head: 'turbanCloth', cloak: 0x5a4030 }); sf.position.set(9.5, 0, 0.2); sf.rotation.y = -Math.PI / 2; sf.userData.parts.armR.rotation.x = -0.9; g.add(sf);
    label(g, 'step3', 5, 0, 1.05, 8);
    label(g, 'title', 8, -2, 1.0);
  },
  /* 25. Hudaybiya: the companions, in ihram for umrah, pledge under the tree */
  tree(g) {
    const tr = new THREE.Group(); tr.add(at(cylW(0.32, 0.45, 3.2, MAT.wood, 8, 1.5), 0, 1.6, 0));
    for (let i = 0; i < 5; i++) { const b = cylW(0.1, 0.2, 2.8, MAT.wood, 6, 1.5); b.position.set(Math.cos(i * 1.3) * 0.9, 3.9, Math.sin(i * 1.3) * 0.9); b.rotation.set(Math.sin(i * 1.3) * 0.7, 0, -Math.cos(i * 1.3) * 0.7); tr.add(b); }
    for (let i = 0; i < 9; i++) { const c = sph(2.2, MAT.leaf, 10); c.scale.set(1.4, 0.35, 1.4); c.position.set(Math.cos(i) * 2.3, 4.6 + (i % 3) * 0.35, Math.sin(i) * 2.3); c.userData.open = true; tr.add(c); }
    add(g, tr, 0, 0, -1);
    add(g, prophet(0.9), 0, 1.3, 0.8);
    g.add(crowd(Array.from({ length: 110 }, (_, i) => { const a = i / 110 * Math.PI * 2 * 3, r = 4.5 + (i % 4) * 1.0; const x = Math.cos(a) * r, z = 0.8 + Math.sin(a) * r; return [x, z, Math.atan2(-x, 0.8 - z)]; }), { outfit: 'ihram' }));
    label(g, 'title', 8.5, 0, 1.2);
  },
  /* 26. Letters to the kings: messengers ride out in every direction */
  letters(g) {
    add(g, boxW(3.2, 0.9, 1.6, MAT.wood, 1), 0, 0.45, 0);
    for (let i = 0; i < 4; i++) { const s = cylW(0.08, 0.08, 0.6, MAT.parch, 8, 1); s.rotation.z = Math.PI / 2; s.position.set(-1 + i * 0.6, 0.98, 0.2); g.add(s); }
    add(g, prophet(0.85), 0, 1.4, -1.4);
    const names = ['negus', 'muqawqis', 'chosroes', 'caesar', 'mundhir', 'hawdha', 'harith', 'jayfar'];
    names.forEach((n, i) => { const a = -Math.PI * 0.92 + i / 7 * Math.PI * 0.84; const x = Math.cos(a) * 14, z = Math.sin(a) * 14 - 1;
      label(g, (window.I18N && !window.I18N.rtl ? '→ ' : '← ') + tr(n), 3.6, z, 0.85, x);
      const r = rider(g, i % 2 ? 'horse' : 'camel', x * 0.6, z * 0.6 + 0.6, 0, { cloak: 0x4a3a2a }); r.lookAt(x, 0, z); });
    label(g, 'title', 6, 0, 1.2);
  },
  /* 27. Khaybar: the forts and the banner given to Ali (a pale light) */
  forts(g) {
    [[-8, -8, 2.6, 7], [0, -13, 3, 8.5], [8, -7, 2.4, 6.5], [14, -14, 2.6, 7]].forEach(([x, z, r, h]) => add(g, fort(r, h), x, 0, z));
    add(g, boxW(30, 3.2, 0.8, MAT.blocks, 2.4), 2, 1.6, -11);
    g.add(army(blockList(14, 3, 0.95, 1, -7, 3, Math.PI), 'battleM'));
    add(g, pure(0.6), 0.8, 1.2, 1); add(g, banner(0xf6f1e4), 1.6, 0, 0.8);
    add(g, prophet(0.85), -3, 1.3, 6.5);
    label(g, 'title', 9, -8, 1.1);
  },
  /* 28. Mu'tah: three thousand facing a huge Byzantine army */
  mutah(g) {
    g.add(army(blockList(16, 4, 0.9, 0.9, -7, 3, Math.PI), 'battleM'));
    [-5, 0, 5].forEach(x => add(g, banner(0xf6f1e4, 4.6), x, 0, 1.8));
    g.add(army(blockList(40, 7, 0.85, 0.95, -17, -18, 0), 'battleR'));
    [-12, -4, 4, 12].forEach(x => add(g, banner(0x8a1e22, 5), x, 0, -11));
    label(g, 'title', 7, 2, 1.1);
  },
  /* 29. The conquest of Mecca: idols fall, Bilal calls the adhan from the Kaaba's roof */
  fath(g) {
    add(g, kaaba(), 0, 0, 0);
    for (let i = 0; i < 24; i++) { const d = idol(1.5); const a = i / 24 * Math.PI * 2; d.position.set(Math.cos(a) * 9.5, 0.3, Math.sin(a) * 9.5); d.rotation.set(0, rnd() * 6, Math.PI / 2 * (0.85 + rnd() * 0.2)); g.add(d); }
    const bil = person({ skin: 0x3d2416, head: 'turban', headColor: 0xf4efe4, robe: 0xefe7d6, cloak: false, pose: 'raise' }); bil.position.set(0, 5.7, 0); bil.userData.fixed = true; g.add(bil);
    add(g, prophet(1.0), 0, 1.4, 7.5);
    walkLoop(g, 12, 6.3, 0, 0, 0.3, { dir: -1 });
    g.add(army(scatterList(30, 5, 0, 12, 0, 0), 'battleM'));
    label(g, 'verse', 10.5, 0, 1.3);
  },
  /* 30. Hunayn: the ambush in the valley; he stands firm and the believers return */
  hunayn(g) {
    const a = hill(12, 15, MAT.cliff, 14), b = hill(12, 14, MAT.cliff, 15); add(g, a, -15, 0, -6); add(g, b, 15, 0, -8);
    add(g, prophet(1.0), 0, 1.5, 0); add(g, pure(0.5), 1.3, 1.2, 0.6);
    g.add(army(ringList(12, 2.8, 0, 0, 'out'), 'battleM'));
    g.add(army(scatterList(40, 6, 0, 9, 0, 0), 'battleM'));
    g.add(army(scatterList(16, 4, -12, -6).map(t => (t[3] = 3, t)), 'battleQ', { snap: true }));
    g.add(army(scatterList(16, 4, 12, -8).map(t => (t[3] = 3, t)), 'battleQ', { snap: true }));
    label(g, 'saying', 5.2, 0, 1.3);
  },
  /* 31. Tabuk: the "army of hardship" camps at an oasis */
  tabuk(g) {
    const w = mesh(new THREE.CircleGeometry(4.2, 40), MAT.water, false); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.08, 1); w.userData.water = true; g.add(w);
    for (let i = 0; i < 6; i++) add(g, model('palm', 6 + rnd() * 2), -6 + i * 2.4, 0, -4 - (i % 2) * 1.5, rnd() * 6);
    for (let i = 0; i < 12; i++) add(g, tent(3, 2.4, 1.5, i % 2 ? MAT.goat : MAT.hessian), -16 + i * 3, 0, -12 - (i % 3) * 2.6);
    add(g, prophet(0.9), 0, 1.3, 7);
    g.add(army(blockList(16, 3, 1, 1, -8, 9, Math.PI), 'battleM'));
    for (let i = 0; i < 3; i++) camelLoaded(g, 10 + i * 2.6, 5, -0.4);
    label(g, 'title', 7, 0, 1.2);
  },
  /* 32. Year of delegations: tribes arrive from all over Arabia */
  wufud(g) {
    const cols = [0xc8553d, 0x2e8b6e, 0x7a6cc4, 0xd9a441, 0x3f7fc4, 0x8f6a46];
    for (let i = 0; i < 10; i++) { const a = Math.PI + (i / 9 - 0.5) * 3.6; const t = tent(3.6, 2.8, 1.8, M(cols[i % 6], { roughness: 0.95 })); t.position.set(Math.sin(a) * 14, 0, Math.cos(a) * 14); t.lookAt(0, 0, 0); g.add(t);
      add(g, banner(cols[(i + 2) % 6], 3.4), Math.sin(a) * 11, 0, Math.cos(a) * 11); }
    add(g, house(8, 6, 3.2), 0, 0, -6);
    add(g, prophet(0.9), 0, 1.3, -1.4);
    g.add(crowd(scatterList(26, 5, 0, 3.5, 0, -1.4)));
    camelLoaded(g, 9, 6, -0.6);
    label(g, 'title', 6.5, 0, 1.2);
  },
  /* 33. The farewell pilgrimage at Arafat: pilgrims in white ihram; he addresses them from his camel */
  arafat(g) {
    const m = hill(7, 5, MAT.rockDark, 16); add(g, m, 0, 0, -5); const t = top(m);
    const c = animal('camel', 2.3); c.position.set(t.x, t.y - 0.25, t.z + 0.3); c.userData.fixed = true; c.userData.movable = false; g.add(c);
    const tp = topPoint(c.children[0]);
    add(g, prophet(0.9), c.position.x + tp.x, c.position.y + tp.y + 0.9, c.position.z + tp.z);
    g.add(crowd(Array.from({ length: 900 }, () => { const a = rnd() * Math.PI * 2, r = 8 + Math.sqrt(rnd()) * 16; const x = Math.cos(a) * r, z = -5 + Math.sin(a) * r; return [x, z, Math.atan2(t.x - x, t.z - z)]; }), { outfit: 'ihram' }));
    label(g, 'saying', t.y + 7, -5, 1.3);
  },
  /* 34. To the Highest Companion */
  farewell(g) {
    add(g, house(6, 5, 3.4), -6, 0, -6);
    add(g, boxW(14, 2.3, 0.5, MAT.mud, 2), 3, 1.15, -8.5);
    for (let i = 0; i < 5; i++) add(g, cylW(0.2, 0.24, 3, MAT.wood, 8, 1), -1 + i * 2.2, 1.5, -6);
    const o = prophet(1.0); o.position.set(-6, 2, -2.8); g.add(o); ticks.push((dt, T) => { o.position.y = 2 + (Math.sin(T * 0.25) * 0.5 + 0.5) * 4; });
    add(g, pure(0.6), 2, 1.1, -3.5);
    g.add(crowd(blockList(10, 3, 0.9, 1.0, -2, -1.5, Math.PI), { pose: 'pray' }));
    label(g, 'saying', 8, -3, 1.3);
  },
  /* 35. His character */
  virtues(g) {
    add(g, cylW(3, 3.2, 0.7, MAT.marble, 32, 2), 0, 0.35, 0);
    const w = mesh(new THREE.CircleGeometry(2.7, 40), MAT.water, false); w.rotation.x = -Math.PI / 2; w.position.y = 0.72; w.userData.noSolid = true; g.add(w);
    add(g, cylW(0.25, 0.35, 1.6, MAT.marble, 12), 0, 1.1, 0);
    ['truthfulness', 'trustworthiness', 'mercy', 'forbearance', 'generosity', 'humility', 'modesty', 'courage', 'justice', 'patience'].forEach((w2, i) => { const a = i / 10 * Math.PI * 2;
      const s = textSprite(tr(w2), 1.1); s.position.set(Math.cos(a) * 8, 2.6, Math.sin(a) * 8); g.add(s); ticks.push((dt, T) => { s.position.y = 2.6 + Math.sin(T * 1.4 + i) * 0.3; });
      if (Math.sin(a) < -0.3) add(g, model('palm', 7 + rnd() * 2), Math.cos(a) * 13, 0, Math.sin(a) * 13, rnd() * 6); });
    add(g, prophet(1.0), 0, 3.2, 0);
    walkLoop(g, 6, 5, 0, 0, 0.25);
  }
};
