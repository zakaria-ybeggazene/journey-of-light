/* رحلة النور 2: المحرّك: العارض، المؤثرات، السماء، الأرض، المواد، الشخصيات، المباني */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

export { THREE };
export const A = 'assets/';
export const rnd = (() => { let s = 1234567; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export const store = {
  get(k, d) { try { const v = localStorage.getItem('nur2.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('nur2.' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------------- renderer & post ---------------- */
export const canvas = document.querySelector('#c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.2, 900);
scene.fog = new THREE.FogExp2(0xd9c4a0, 0.006);

/* الهواتف والأجهزة اللمسية الصغيرة تبدأ بالجودة الخفيفة ما لم يختر اللاعب غيرها */
export const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
export const Q = { level: store.get('quality', phone ? 'low' : 'high') };
export const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
export const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
gtao.blendIntensity = 0.85;
gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
composer.addPass(gtao);
{ const _r = gtao.render.bind(gtao); let hide = null;
  gtao.refreshHidden = () => { hide = []; scene.traverse(o => { const m = o.material; if (o.isSprite || o.isPoints || o.isLine || (m && !Array.isArray(m) && (m.transparent || m.blending === THREE.AdditiveBlending)) || o.userData.noAO) hide.push(o); }); };
  gtao.render = (...a) => { if (!hide) gtao.refreshHidden(); const h = []; for (const o of hide) if (o.visible) { o.visible = false; h.push(o); } _r(...a); for (const o of h) o.visible = true; }; }
export const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.4, 0.6, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const smaa = new SMAAPass(innerWidth, innerHeight);
composer.addPass(smaa);
export function applyQuality() {
  const hi = Q.level === 'high';
  renderer.setPixelRatio(hi ? Math.min(devicePixelRatio, phone ? 1.5 : 1.75) : Math.min(devicePixelRatio, phone ? 1.25 : 1));
  gtao.enabled = hi; smaa.enabled = true;
  const sm = hi && !phone ? 4096 : 2048; sun.shadow.mapSize.set(sm, sm);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  resize();
}
export function resize(w = innerWidth, h = innerHeight) {
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false); composer.setSize(w, h);
}

/* ---------------- lights ---------------- */
export const sun = new THREE.DirectionalLight(0xfff0dd, 3);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
scene.add(sun, sun.target);
export const fill = new THREE.HemisphereLight(0xdfe8ff, 0x8a6a48, 0.25);
scene.add(fill);

/* ---------------- loaders ---------------- */
export const manager = new THREE.LoadingManager();
/* the single-file offline build embeds every asset and maps its path to a blob URL here */
manager.setURLModifier(u => (window.__EMBED && window.__EMBED[u]) || u);
const texLoader = new THREE.TextureLoader(manager);
const gltfLoader = new GLTFLoader(manager); gltfLoader.setMeshoptDecoder(MeshoptDecoder);
const maxAniso = () => Math.min(8, renderer.capabilities.getMaxAnisotropy());
const texCache = {};
export function tex(path, srgb = true, rep = 1) {
  const k = path + srgb + rep; if (texCache[k]) return texCache[k];
  const t = texLoader.load(A + path); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = maxAniso();
  return (texCache[k] = t);
}
/* PBR set from Poly Haven: diff / nor_gl / arm */
export function pbr(name, o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 1, metalness: 0 }, o.mat || {}));
  if (!o.noDiff) m.map = tex(`texw/${name}_diff.webp`, true);
  m.normalMap = tex(`texw/${name}_nor_gl.webp`, false);
  m.roughnessMap = tex(`texw/${name}_arm.webp`, false);
  m.normalScale.setScalar(o.ns ?? 1);
  if (o.color) m.color.set(o.color);
  return m;
}
export const GLB = {};
/* yaw corrections so every animal model faces +z */
export const ORI = {};
export function loadGLB(names) {
  return Promise.all(names.map(n => new Promise(res => gltfLoader.load(A + 'gltf/' + n + '.json', g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = maxAniso(); } });
    GLB[n] = g; res();
  }, undefined, () => { console.warn('glb fail', n); res(); }))));
}
/* clone a GLB normalised to height h (or by largest side), sitting on y=0 */
export function model(name, h = 1, by = 'y') {
  const g = GLB[name]; const o = new THREE.Group(); if (!g) return o;
  const c = g.animations && g.animations.length ? skClone(g.scene) : g.scene.clone(true);
  if (ORI[name]) c.rotation.y = ORI[name];
  c.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(c), s = new THREE.Vector3(); b.getSize(s);
  const ref = by === 'max' ? Math.max(s.x, s.y, s.z) : s[by];
  const k = h / ref; c.scale.setScalar(k);
  const ctr = new THREE.Vector3(); b.getCenter(ctr);
  c.position.set(-ctr.x * k, -b.min.y * k, -ctr.z * k);
  o.add(c); o.userData.gltf = g; return o;
}
/* instanced GLB: transforms = [[x,y,z,rotY,scale], ...]: one InstancedMesh per primitive */
export function instModel(name, h, list, by = 'y') {
  const grp = new THREE.Group(); const g = GLB[name]; if (!g || !list.length) return grp;
  const base = model(name, h, by); base.updateMatrixWorld(true);
  const T = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  base.traverse(m => {
    if (!m.isMesh) return;
    const im = new THREE.InstancedMesh(m.geometry, m.material, list.length);
    list.forEach((t, i) => {
      e.set(0, t[3] || 0, 0); q.setFromEuler(e); v.set(t[0], t[1], t[2]); sc.setScalar(t[4] || 1);
      T.compose(v, q, sc).multiply(m.matrixWorld); im.setMatrixAt(i, T);
    });
    im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im);
  });
  return grp;
}

/* ---------------- materials ---------------- */
export const MAT = {};
export function initMaterials() {
  MAT.plaster = pbr('clay_plaster', { color: 0xe7cfa8 });
  MAT.plasterW = pbr('clay_plaster', { color: 0xf5ece0 });
  MAT.mud = pbr('brown_mud_dry', { color: 0xd8b58c });
  MAT.sandstone = pbr('sandstone_blocks_05', { color: 0xf0dcc0 });
  MAT.blocks = pbr('large_sandstone_blocks_01');
  MAT.wood = pbr('brown_planks_09', { color: 0xc8a47c });
  MAT.linen = pbr('rough_linen', { color: 0xf3ead8 });
  MAT.hessian = pbr('hessian_230');
  MAT.goat = pbr('hessian_230', { color: 0x3a2c22, ns: 1.2 });
  MAT.cliff = pbr('cliff_side', { color: 0xc9a98a });
  MAT.rockDark = pbr('cliff_side', { color: 0x7d6a5c });
  MAT.rockRed = pbr('cliff_side', { color: 0xb07a5c });
  MAT.kiswa = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.62, sheen: 0.35, sheenColor: new THREE.Color(0x2a2a30), sheenRoughness: 0.5,
    normalMap: tex('texw/rough_linen_nor_gl.webp', false, 3), normalScale: new THREE.Vector2(0.6, 0.6) });
  MAT.gold = new THREE.MeshStandardMaterial({ color: 0xd9a646, metalness: 1, roughness: 0.28 });
  MAT.marble = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.25 });
  MAT.dark = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1 });
  MAT.leaf = new THREE.MeshStandardMaterial({ color: 0x5f7a37, roughness: 0.9, side: THREE.DoubleSide });
  MAT.frond = pbr('hessian_230', { color: 0x8a7a45 });
  MAT.water = new THREE.MeshPhysicalMaterial({ color: 0x174e5e, roughness: 0.2, metalness: 0, transmission: 0, clearcoat: 0.4, clearcoatRoughness: 0.15, envMapIntensity: 0.45,
    normalMap: waterNormals(), normalScale: new THREE.Vector2(0.35, 0.35) });
  MAT.parch = new THREE.MeshStandardMaterial({ color: 0xead7a8, roughness: 0.9, side: THREE.DoubleSide });
}
function waterNormals() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const im = g.createImageData(S, S);
  const h = (x, y) => Math.sin(x * 0.11) * 0.5 + Math.sin(y * 0.07 + x * 0.03) * 0.6 + Math.sin((x + y) * 0.19) * 0.25 + Math.sin((x - y) * 0.05) * 0.4;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = x * Math.PI * 2 / S * 8, Y = y * Math.PI * 2 / S * 8;
    const dx = (h(X + 0.5, Y) - h(X - 0.5, Y)), dy = (h(X, Y + 0.5) - h(X, Y - 0.5));
    const n = new THREE.Vector3(-dx, -dy, 1).normalize(); const i = (y * S + x) * 4;
    im.data[i] = (n.x * 0.5 + 0.5) * 255; im.data[i + 1] = (n.y * 0.5 + 0.5) * 255; im.data[i + 2] = (n.z * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t;
}
const colMat = {};
export const M = (c, o = {}) => { const k = c + JSON.stringify(o); return colMat[k] || (colMat[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o))); };

/* ---------------- geometry helpers ---------------- */
export function at(o, x, y, z) { o.position.set(x, y, z); return o; }
export function mesh(geo, mat, shadow = true) { const o = new THREE.Mesh(geo, mat); o.castShadow = shadow; o.receiveShadow = true; return o; }
/* box with UVs in world units (tile = metres per texture repeat) */
export function boxW(w, h, d, mat, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return mesh(g, mat);
}
export function cylW(rt, rb, h, mat, seg = 16, tile = 2) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg); const uv = g.attributes.uv; const c = Math.PI * (rt + rb);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * c / tile, uv.getY(i) * h / tile);
  return mesh(g, mat);
}
export function sph(r, mat, s = 16) { return mesh(new THREE.SphereGeometry(r, s, Math.max(6, s / 2)), mat); }

/* ---------------- glow / text sprites ---------------- */
export const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,244,214,.8)');
  r.addColorStop(0.55, 'rgba(255,214,140,.22)'); r.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const raysTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
  for (let i = 0; i < 24; i++) { g.rotate(Math.PI * 2 / 24); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-3 - (i % 2) * 3, 0); g.lineTo(0, 128); g.lineTo(3 + (i % 2) * 3, 0); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
export function textSprite(txt, size = 1, color = '#fff3d4', font = '"Reem Kufi"') {
  const c = document.createElement('canvas'), g = c.getContext('2d'); const fs = 72;
  const rtl = /[\u0600-\u06FF]/.test(txt); if (rtl && /^\d/.test(txt)) txt = '\u200F' + txt.replace(/^(\d+) /, '$1. ');
  const dir = rtl ? 'rtl' : 'ltr', f = rtl ? `700 ${fs}px ${font}, "Noto Naskh Arabic", sans-serif` : `600 ${fs}px "Literata", Georgia, serif`;
  g.font = f; g.direction = dir;
  const w = Math.ceil(g.measureText(txt).width) + 48; c.width = w; c.height = fs * 1.7;
  g.font = f; g.direction = dir; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 14; g.fillStyle = color; g.fillText(txt, w / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.scale.set(size * w / c.height, size, 1); s.renderOrder = 5; return s;
}

/* ---------------- LIGHT ORBS ----------------
   The Prophet ﷺ, prophets, angels, his wives, children and household, the four caliphs and the
   other companions promised paradise are NEVER modelled: they appear only as light. */
export const pulses = [], lightOrbs = [], sparkSets = [];
export function nur(size = 1, opt = {}) {
  const col = new THREE.Color(opt.color ?? 0xffe2a0);
  const g = new THREE.Group(); g.userData.kind = 'nur';
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28 * size, 32, 16), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(opt.small ? 3 : 6), fog: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.9 }));
  halo.scale.setScalar(2.6 * size);
  g.add(core, halo);
  if (!opt.small) {
    const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.55 }));
    rays.scale.setScalar(5.5 * size); g.add(rays); g.userData.rays = rays;
    const n = 40, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = 0.5 + rnd() * 1.4 * size; pos.set([Math.cos(a) * r, (rnd() - 0.3) * 1.6 * size, Math.sin(a) * r], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex, color: col.clone().multiplyScalar(2), size: 0.22 * size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    g.add(pts); sparkSets.push(pts);
  }
  if (opt.light !== false) { g.userData.light = { color: col, size: opt.small ? size * 0.6 : size }; lightOrbs.push(g); }
  g.userData.pulse = rnd() * 6; g.userData.base = 2.6 * size; pulses.push(g);
  return g;
}
/* the Prophet ﷺ */
export const prophet = (s = 1) => nur(s);
/* protected companions & household: smaller, paler light */
export const pure = (s = 0.55) => nur(s, { small: true, color: 0xe6f0ff });
/* angels: shafts of light only */
export function beam(h = 40, r = 1.2, color = 0xfff3d0) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r, h, 32, 1, true), m); o.position.y = h / 2; o.userData.beam = true; return o;
}

/* ---------------- PEOPLE (ordinary people and companions not in the protected list) ----------------
   outfits: town (robes, cloaks, turbans with tails / head cloths), battleM (Muslim fighters: light robes, white/beige
   turbans, leather vests, round wooden shields, spears), battleQ (Quraysh / Arab enemies: dark red & black, mail, iron
   helmets), battleR (Byzantine: red cloaks, silver scale & crested helmets), ihram (two white cloths, bare head),
   woman (full dark robe & veil), traveler (the player). */
const SKIN = [0x8d5a3b, 0xa86f48, 0xc68b5f, 0x6b4128, 0xb57a52, 0x5a3520, 0x9a6440];
const HAIR = [0x1c1410, 0x2a1d14, 0x3a2a1c];
const BEARD = [0x1c1410, 0x2a1d14, 0x3a2a1c, 0x5c5a58, 0xbcb8b0];
const PAL = {
  town:    { robe: [0xe9dfc8, 0xd8c7a3, 0xc9b28a, 0xb39a74, 0xa58a63, 0xd4c4a8, 0x8c7a5c], cloak: [0x3d4a32, 0x4a3a2a, 0x5a4030, 0x2e2a26, 0x6b4a2e, 0x55603f, 0x7a5a3a, 0x3b3530],
             head: [0xf1ead8, 0xe0d2b4, 0x8a8a5a, 0x6e6a48, 0x9a3b2a, 0xb59a6a, 0x5c4a36], belt: [0x7a3b2e, 0x4a3a2a, 0x8a6a3a, 0x2e2a26] },
  battleM: { robe: [0xe6dcc4, 0xd8c7a3, 0xbfae86, 0x9aa07a, 0xc9b28a], cloak: [0x8a7a55, 0x6e6a48, 0xa58a63],
             head: [0xf4efe4, 0xe9dcc4, 0xd8c9a8, 0xc9b28a], vest: [0x7a4a2a, 0x8a5a32, 0x6b3f22], shield: [0x8a6a42, 0x9a7a4a, 0x7a5a36] },
  battleQ: { robe: [0x5a1e1a, 0x3a1a16, 0x2a2220, 0x4a2a22, 0x6b2a20], cloak: [0x1e1a18, 0x2a1212, 0x3a1a16],
             head: [0x1e1a18, 0x6b1e1a, 0x2a2220], vest: [0x6e6e72, 0x5a5a60], shield: [0x5a1a16, 0x2a2220, 0x6b2a20] },
  battleR: { robe: [0x8a1e22, 0x7a1a1e, 0x6a2a2a], cloak: [0x9a2a26, 0x7a1a1e], head: [0xb0b4bc], vest: [0xa8acb4, 0x9aa0a8], shield: [0x8a1e22, 0x9a2a26] }
};
const G = {};
const lathe = (pts, seg = 20, a0, al) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, a0, al);
function initGeo() {
  if (G.thobe) return;
  G.thobe = lathe([[0.001, 0], [0.3, 0], [0.29, 0.08], [0.25, 0.55], [0.21, 0.95], [0.215, 1.18], [0.245, 1.34], [0.2, 1.44], [0.07, 1.5], [0.001, 1.5]]);
  G.cloak = lathe([[0.34, 0.08], [0.33, 0.5], [0.275, 0.95], [0.265, 1.2], [0.28, 1.35], [0.21, 1.46], [0.11, 1.5]], 20, Math.PI * 0.6, Math.PI * 1.8);
  G.vest = lathe([[0.232, 0.9], [0.226, 1.0], [0.232, 1.18], [0.262, 1.34], [0.215, 1.43]], 18);
  G.mail = lathe([[0.27, 0.62], [0.245, 0.9], [0.232, 1.18], [0.262, 1.34], [0.215, 1.43]], 18);
  G.belt = new THREE.TorusGeometry(0.214, 0.03, 6, 20); G.belt.rotateX(Math.PI / 2);
  G.izar = lathe([[0.001, 0.12], [0.27, 0.12], [0.26, 0.2], [0.24, 0.55], [0.222, 0.95], [0.222, 1.0], [0.001, 1.0]]);
  G.torso = lathe([[0.215, 0.98], [0.218, 1.18], [0.243, 1.34], [0.2, 1.44], [0.07, 1.5], [0.001, 1.5]]);
  G.rida = lathe([[0.232, 0.92], [0.234, 1.18], [0.262, 1.35], [0.215, 1.46], [0.09, 1.52]], 18, Math.PI * 0.75, Math.PI * 1.35);
  G.head = new THREE.SphereGeometry(0.15, 24, 16);
  G.eye = new THREE.SphereGeometry(0.021, 8, 6);
  G.nose = new THREE.SphereGeometry(0.03, 8, 6);
  G.beard = new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.4);
  G.hair = new THREE.SphereGeometry(0.153, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
  G.turban = new THREE.TorusGeometry(0.135, 0.06, 10, 24);
  G.turban2 = new THREE.TorusGeometry(0.115, 0.05, 10, 24);
  G.cap = new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  G.tail = new THREE.BoxGeometry(0.13, 0.5, 0.025); G.tail.translate(0, -0.25, 0);
  G.keff = lathe([[0.001, 0.24], [0.11, 0.22], [0.165, 0.12], [0.18, -0.02], [0.2, -0.16], [0.26, -0.28], [0.3, -0.34]], 20, Math.PI * 0.66, Math.PI * 1.68);
  G.agal = new THREE.TorusGeometry(0.152, 0.018, 6, 24);
  G.helm = new THREE.SphereGeometry(0.168, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  G.spike = new THREE.ConeGeometry(0.03, 0.14, 8);
  G.crest = new THREE.BoxGeometry(0.04, 0.12, 0.3);
  G.arm = new THREE.CapsuleGeometry(0.06, 0.46, 4, 10); G.arm.translate(0, -0.27, 0);
  G.sleeve = new THREE.CylinderGeometry(0.075, 0.11, 0.42, 10); G.sleeve.translate(0, -0.26, 0);
  G.hand = new THREE.SphereGeometry(0.052, 10, 8);
  G.foot = new THREE.BoxGeometry(0.09, 0.05, 0.2);
  G.veil = lathe([[0.001, 0.26], [0.13, 0.22], [0.18, 0.08], [0.2, -0.1], [0.27, -0.3], [0.31, -0.44]]);
  G.shield = new THREE.CylinderGeometry(0.33, 0.33, 0.045, 28); G.shield.rotateX(Math.PI / 2);
  G.boss = new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); G.boss.rotateX(Math.PI / 2);
  G.rim = new THREE.TorusGeometry(0.33, 0.018, 6, 28);
  G.shaft = new THREE.CylinderGeometry(0.016, 0.018, 2.5, 6);
  G.tip = new THREE.ConeGeometry(0.035, 0.22, 6);
  G.book = new THREE.BoxGeometry(0.2, 0.26, 0.05);
  G.pages = new THREE.BoxGeometry(0.185, 0.245, 0.052);
  G.brick = new THREE.BoxGeometry(0.34, 0.12, 0.2);
  /* archer's bow, held at the left hand: built along z with the string towards +y, so that the 'aim' pose (arm raised forward)
     stands it upright with the string towards the archer */
  G.bow = new THREE.TorusGeometry(0.66, 0.034, 6, 24, Math.PI); G.bow.rotateZ(Math.PI); G.bow.translate(0, 0.66, 0); G.bow.scale(1, 0.42, 1); G.bow.rotateY(Math.PI / 2);
  G.bowString = new THREE.CylinderGeometry(0.008, 0.008, 1.32, 3); G.bowString.rotateX(Math.PI / 2); G.bowString.translate(0, 0.277, 0);
  G.arrow = new THREE.CylinderGeometry(0.012, 0.012, 0.85, 4); G.arrow.translate(0, -0.15, 0);
  G.arrowTip = new THREE.ConeGeometry(0.02, 0.07, 4); G.arrowTip.rotateX(Math.PI); G.arrowTip.translate(0, -0.63, 0);
  G.quiver = new THREE.CylinderGeometry(0.07, 0.06, 0.6, 10);
  G.fletch = new THREE.ConeGeometry(0.03, 0.12, 3);
  G.riderBody = lathe([[0.001, 0.78], [0.25, 0.78], [0.22, 0.95], [0.215, 1.18], [0.245, 1.34], [0.2, 1.44], [0.07, 1.5], [0.001, 1.5]]);
  G.leg = new THREE.CylinderGeometry(0.08, 0.1, 0.62, 8); G.leg.translate(0, -0.31, 0);
}
const pick = a => a[Math.floor(rnd() * a.length)];
/* opt: {outfit, skin, robe, cloak|false, head:'turban'|'turbanCloth'|'keff'|'bare'|'helm', headColor, beard, kid, scale, pose, carry:'book'|'brick'|'bow'}
   carry 'bow' makes an archer: bow and nocked arrow in the left hand, quiver on the back, no shield or spear (use with pose 'aim') */
function personParts(opt = {}) {
  initGeo();
  const of = opt.woman ? 'woman' : (opt.outfit || 'town'), pal = PAL[of] || PAL.town;
  const skin = opt.skin ?? pick(SKIN), bc = opt.beardColor ?? pick(BEARD), hairC = pick(HAIR);
  const P = [], add = (geo, color, m4, tag, metal) => P.push({ geo, color, m4, tag, metal });
  const T = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
  const S = (x, y, z, sx, sy, sz) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeScale(sx, sy, sz));
  let sleeveC = null, handC = skin, leftSleeve = null;
  const face = () => {
    add(G.head, skin, T(0, 1.64, 0), 'head');
    add(G.eye, 0x120c08, T(-0.052, 1.665, 0.132), 'head'); add(G.eye, 0x120c08, T(0.052, 1.665, 0.132), 'head');
    add(G.nose, skin, S(0, 1.635, 0.148, 1, 1.2, 1), 'head');
    if (opt.beard !== false && !opt.kid) add(G.beard, bc, S(0, 1.645, 0.018, 1.0, 1.05, 1.02), 'head');
  };
  const headwear = (kind, hc, tailC) => {
    if (kind === 'turban' || kind === 'turbanCloth') {
      if (kind === 'turbanCloth') add(G.keff, tailC ?? hc, T(0, 1.64, -0.01), 'head');
      add(G.turban, hc, T(0, 1.735, 0, Math.PI / 2 - 0.08), 'head'); add(G.turban2, hc, T(0, 1.79, -0.01, Math.PI / 2 - 0.1), 'head');
      add(G.cap, hc, S(0, 1.77, -0.01, 0.92, 0.75, 0.92), 'head');
      if (kind === 'turban') add(G.tail, tailC ?? hc, T(0.05, 1.76, -0.16, 0.18, 0, 0.05), 'head');
    } else if (kind === 'keff') { add(G.keff, hc, T(0, 1.64, -0.005), 'head'); add(G.agal, 0x141210, T(0, 1.79, -0.01, Math.PI / 2 - 0.12), 'head'); add(G.cap, hc, S(0, 1.78, -0.01, 1.02, 0.55, 1.02), 'head'); }
    else if (kind === 'helm') { add(G.keff, opt.mailC ?? 0x5a5a60, T(0, 1.62, -0.005, 0, 0, 0, 0.98), 'head', true); add(G.helm, hc, S(0, 1.69, 0, 1, 1.15, 1), 'head', true); add(G.spike, hc, T(0, 1.9, 0), 'head', true);
      if (of === 'battleR') add(G.crest, 0xb01e22, T(0, 1.9, -0.02), 'head'); }
    else if (kind === 'bare') add(G.hair, hairC, T(0, 1.665, -0.005), 'head');
    else if (kind === 'cap') add(G.cap, hc, S(0, 1.7, -0.005, 1.03, 0.7, 1.03), 'head');
  };
  if (of === 'woman') {
    const rc = opt.robe ?? pick([0x2a2420, 0x3b3028, 0x4a3a30, 0x2e2a2a]);
    add(G.thobe, rc, T(0, 0, 0), 'body'); add(G.veil, rc, T(0, 1.62, 0), 'head'); add(G.head, 0x14100c, S(0, 1.62, 0.02, 0.93, 0.95, 0.93), 'head');
    sleeveC = rc; handC = rc;
  } else if (of === 'ihram') {
    add(G.izar, 0xf7f5ef, T(0, 0, 0), 'body'); add(G.torso, skin, T(0, 0, 0), 'body'); add(G.rida, 0xf7f5ef, T(0, 0, 0), 'body');
    face(); headwear('bare'); leftSleeve = 0xf7f5ef;
  } else {
    const robe = opt.robe ?? pick(pal.robe);
    const cloak = opt.cloak === undefined ? (of === 'town' ? (rnd() < 0.75 ? pick(pal.cloak) : false) : (rnd() < 0.5 ? pick(pal.cloak) : false)) : opt.cloak;
    add(opt.rider ? G.riderBody : G.thobe, robe, T(0, 0, 0), 'body');
    if (opt.rider) { add(G.leg, robe, T(-0.2, 0.85, 0.1, 0.5, 0, 0.5), 'body'); add(G.leg, robe, T(0.2, 0.85, 0.1, 0.5, 0, -0.5), 'body'); }
    if (of === 'battleQ' || of === 'battleR') add(G.mail, opt.vest ?? pick(pal.vest), T(0, 0, 0), 'body', true);
    if (cloak && !opt.rider) add(G.cloak, cloak, T(0, 0, 0), 'body');
    if (of === 'battleM') add(G.vest, opt.vest ?? pick(pal.vest), T(0, 0, 0), 'body');
    if (of === 'town' && rnd() < 0.6) add(G.belt, pick(pal.belt), T(0, 0.95, 0), 'body');
    if (of !== 'town') add(G.belt, 0x3a2416, T(0, 0.95, 0), 'body');
    face();
    let kind = opt.head;
    if (!kind) kind = of === 'battleR' ? 'helm' : of === 'battleQ' ? (rnd() < 0.6 ? 'helm' : 'turbanCloth') : of === 'battleM' ? (rnd() < 0.2 ? 'helm' : 'turbanCloth') : pick(['turban', 'turban', 'turbanCloth', 'keff']);
    const hc = opt.headColor ?? (kind === 'helm' ? (of === 'battleR' ? 0xb8bcc4 : 0x55555c) : pick(pal.head));
    headwear(kind, hc, opt.headColor ? undefined : (rnd() < 0.5 ? hc : pick(pal.head)));
    sleeveC = cloak || robe;
  }
  const sl = sleeveC ?? skin;
  if (of === 'ihram') { add(G.arm, skin, T(0.24, 1.36, 0, 0, 0, -0.12), 'armR'); add(G.arm, leftSleeve, T(-0.24, 1.36, 0, 0, 0, 0.12), 'armL'); }
  else { add(G.arm, sl, T(-0.24, 1.36, 0, 0, 0, 0.12), 'armL'); add(G.arm, sl, T(0.24, 1.36, 0, 0, 0, -0.12), 'armR');
    if (of === 'town' || of === 'traveler') { add(G.sleeve, sl, T(-0.245, 1.34, 0, 0, 0, 0.12), 'armL'); add(G.sleeve, sl, T(0.245, 1.34, 0, 0, 0, -0.12), 'armR'); } }
  add(G.hand, handC, T(-0.305, 0.84, 0.02), 'armL'); add(G.hand, handC, T(0.305, 0.84, 0.02), 'armR');
  if (!opt.rider) { add(G.foot, 0x3a281a, T(-0.09, 0.025, 0.06), 'footL'); add(G.foot, 0x3a281a, T(0.09, 0.025, 0.06), 'footR'); }
  /* gear */
  if (opt.carry === 'bow') {
    add(G.bow, 0x3a2412, T(-0.305, 0.84, 0.02), 'armL'); add(G.bowString, 0xe8e0cc, T(-0.305, 0.84, 0.02), 'armL');
    add(G.arrow, 0x8a6a40, T(-0.305, 1.02, 0.02), 'armL'); add(G.arrowTip, 0x9a9ea6, T(-0.305, 1.02, 0.02), 'armL', true);
    add(G.quiver, 0x4a2e1a, T(0.13, 1.22, -0.2, 0.15, 0, -0.35), 'body');
    for (let k = 0; k < 3; k++) add(G.fletch, 0xe8e2d0, T(0.2 + k * 0.035, 1.55 - k * 0.01, -0.23 + k * 0.02, 0.15, 0, -0.35), 'body');
  } else if (of.startsWith('battle') && !opt.noGear && !opt.rider) {
    const sc = opt.shield ?? pick(pal.shield), bossC = of === 'battleR' ? 0xd9a646 : 0x8a8a90;
    add(G.shield, sc, T(-0.34, 1.02, 0.16, 0, -0.5, 0), 'armL'); add(G.boss, bossC, T(-0.36, 1.02, 0.19, 0, -0.5, 0), 'armL', true); add(G.rim, 0x6a6a70, T(-0.34, 1.02, 0.16, 0, -0.5, 0), 'armL', true);
    add(G.shaft, 0x6b4a2a, T(0.31, 1.25, 0.06), 'armR'); add(G.tip, 0xb0b4bc, T(0.31, 2.6, 0.06), 'armR', true);
  }
  if (opt.carry === 'book') { add(G.book, 0x5a2a1a, T(0.0, 1.12, 0.3, -0.5, 0, 0), 'book'); add(G.pages, 0xf1e8d0, T(0.0, 1.122, 0.296, -0.5, 0, 0), 'book'); }
  if (opt.carry === 'brick') add(G.brick, 0x9a7a55, T(0, 1.42, 0.32), 'book');
  const kidS = opt.kid ? 0.68 : 1;
  return { P, scale: kidS * (opt.scale ?? (0.95 + rnd() * 0.1)) };
}
/* animated single figure */
const pMat = {};
const pm = (c, metal) => { const k = c + (metal ? 'm' : ''); return pMat[k] || (pMat[k] = new THREE.MeshStandardMaterial({ color: c, roughness: metal ? 0.4 : 0.85, metalness: metal ? 0.75 : 0,
  normalMap: !metal && c > 0x202020 ? tex('texw/rough_linen_nor_gl.webp', false, 2) : null, normalScale: new THREE.Vector2(0.5, 0.5) })); };
export function person(opt = {}) {
  const { P, scale } = personParts(opt);
  const g = new THREE.Group(), parts = { armL: new THREE.Group(), armR: new THREE.Group(), footL: new THREE.Group(), footR: new THREE.Group(), book: new THREE.Group() };
  parts.armL.position.set(-0.24, 1.36, 0); parts.armR.position.set(0.24, 1.36, 0);
  g.add(parts.armL, parts.armR, parts.footL, parts.footR, parts.book);
  for (const p of P) {
    const m = new THREE.Mesh(p.geo, pm(p.color, p.metal)); m.castShadow = true; m.receiveShadow = true;
    m.applyMatrix4(p.m4);
    if (p.tag === 'armL' || p.tag === 'armR') { m.position.sub(parts[p.tag].position); parts[p.tag].add(m); }
    else if (parts[p.tag]) parts[p.tag].add(m);
    else g.add(m);
  }
  g.scale.setScalar(scale); g.userData.parts = parts; g.userData.walk = 0; g.userData.pose = opt.pose;
  if (opt.carry && opt.carry !== 'bow') { parts.armR.rotation.set(-0.75, 0, 0.35); parts.armL.rotation.set(-0.75, 0, -0.35); }
  if (opt.pose === 'aim') { parts.armL.rotation.set(-1.5, 0, 0); parts.armR.rotation.set(-1.35, 0, 0.65); }
  if (opt.pose === 'raise') { parts.armR.rotation.x = -2.6; parts.armL.rotation.x = -2.6; }
  if (opt.pose === 'pray') { parts.armR.rotation.set(-0.9, 0, 0.55); parts.armL.rotation.set(-0.9, 0, -0.55); }
  if (opt.pose === 'hold') { parts.armR.rotation.x = -0.9; parts.armL.rotation.x = -0.9; }
  if (opt.pose === 'point') { parts.armR.rotation.x = -1.5; }
  return g;
}
export function animatePerson(p, speed, dt) {
  const u = p.userData; if (!u.parts) return;
  if (speed > 0.01) u.walk += dt * speed * 7; else u.walk *= 0.9;
  const s = Math.sin(u.walk), a = speed > 0.01 ? 0.45 : 0;
  if (!u.pose && !u.keepArms) { u.parts.armL.rotation.x = s * a; u.parts.armR.rotation.x = -s * a; }
  u.parts.footL.position.z = s * 0.14 * (a > 0); u.parts.footR.position.z = -s * 0.14 * (a > 0);
}
/* crowds: merged figure variants drawn with instancing; arms posed per crowd */
const variants = {};
function variantGeo(opt) {
  const { P } = personParts(opt); const geos = [];
  const armM = { armL: new THREE.Matrix4(), armR: new THREE.Matrix4() };
  const pose = opt.pose;
  const rot = (side, rx, rz) => new THREE.Matrix4().makeTranslation(side * 0.24, 1.36, 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))).multiply(new THREE.Matrix4().makeTranslation(-side * 0.24, -1.36, 0));
  if (pose === 'pray') { armM.armR = rot(1, -0.9, 0.55); armM.armL = rot(-1, -0.9, -0.55); }
  else if (pose === 'raise') { armM.armR = rot(1, -2.6, 0); armM.armL = rot(-1, -2.6, 0); }
  else if (pose === 'dig') { armM.armR = rot(1, -0.6, 0.3); armM.armL = rot(-1, -0.6, -0.3); }
  else if (pose === 'aim') { armM.armL = rot(-1, -1.5, 0); armM.armR = rot(1, -1.35, 0.65); }
  for (const p of P) {
    const g = p.geo.clone().toNonIndexed(); g.applyMatrix4(p.m4); if (armM[p.tag]) g.applyMatrix4(armM[p.tag]);
    const c = new THREE.Color(p.color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    const cm = p.metal ? c.clone().multiplyScalar(1.15) : c;
    for (let i = 0; i < n; i++) col.set([cm.r, cm.g, cm.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    geos.push(g);
  }
  return mergeGeometries(geos);
}
let crowdMat;
export function crowd(list, opt = {}) {
  /* list: [[x,z,rotY,y,scale], ...] */
  if (!crowdMat) crowdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, normalMap: tex('texw/rough_linen_nor_gl.webp', false, 2), normalScale: new THREE.Vector2(0.4, 0.4) });
  const key = JSON.stringify(opt);
  if (!variants[key]) variants[key] = Array.from({ length: 7 }, () => variantGeo(opt));
  const V = variants[key], grp = new THREE.Group(), buckets = V.map(() => []);
  list.forEach((t, i) => buckets[i % V.length].push(t));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  V.forEach((geo, k) => {
    const b = buckets[k]; if (!b.length) return;
    const im = new THREE.InstancedMesh(geo, crowdMat, b.length);
    b.forEach((t, i) => { e.set(0, t[2] || 0, 0); q.setFromEuler(e); v.set(t[0], t[3] || 0, t[1]); s.setScalar((t[4] || 1) * (0.94 + rnd() * 0.1)); im.setMatrixAt(i, m4.compose(v, q, s)); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.list = b; im.userData.isCrowd = true; grp.add(im);
  });
  grp.userData.isCrowd = true;
  return grp;
}

/* helpers to make lists */
export const ringList = (n, r, cx = 0, cz = 0, face = 'in') => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return [x, z, Math.atan2(cx - x, cz - z) + (face === 'out' ? Math.PI : 0)]; });
export const blockList = (cols, rows, dx, dz, x0, z0, rot = Math.PI) => { const L = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) L.push([x0 + i * dx + (rnd() - 0.5) * 0.2, z0 + j * dz + (rnd() - 0.5) * 0.2, rot + (rnd() - 0.5) * 0.3]); return L; };
export const scatterList = (n, r, cx = 0, cz = 0, lookX = null, lookZ = null) => Array.from({ length: n }, () => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; return [x, z, lookX === null ? rnd() * 6.28 : Math.atan2(lookX - x, lookZ - z)]; });

/* ---------------- architecture & props ---------------- */
export function house(w = 5, d = 5, h = 3.2, o = {}) {
  const g = new THREE.Group(), mat = o.mat || MAT.plaster;
  g.add(at(boxW(w, h, d, mat, 2.5), 0, h / 2, 0));
  g.add(at(boxW(w + 0.08, 0.5, d + 0.08, mat, 2.5), 0, h + 0.25, 0));       // parapet band
  const roof = at(boxW(w - 0.4, 0.15, d - 0.4, MAT.frond, 2), 0, h + 0.1, 0); g.add(roof);
  for (let i = 0; i < Math.floor(w / 0.7); i++) { const b = cylW(0.07, 0.07, 0.5, MAT.wood, 6, 1); b.rotation.x = Math.PI / 2; b.position.set(-w / 2 + 0.4 + i * 0.7, h - 0.18, d / 2 + 0.2); g.add(b); }
  const door = boxW(1.0, 1.9, 0.08, MAT.wood, 1); door.position.set(o.doorX ?? 0, 0.95, d / 2 + 0.02); g.add(door);
  const lintel = boxW(1.3, 0.14, 0.22, MAT.wood, 1); lintel.position.set(o.doorX ?? 0, 1.97, d / 2 + 0.06); g.add(lintel);
  [[-w / 3, 2.2], [w / 3, 2.2]].forEach(([x, y]) => { const win = boxW(0.45, 0.45, 0.06, MAT.dark, 1); win.position.set(x, y, d / 2 + 0.01); g.add(win); });
  return g;
}
/* the Kaaba: plain black cover, no writing. opt.rebuild: an open, half-built stone chamber, empty inside */
export function kaaba(o = {}) {
  const g = new THREE.Group(), W = 4.6, D = 3.9, H = 5.4;
  g.add(at(boxW(W + 0.6, 0.3, D + 0.6, MAT.marble, 2), 0, 0.15, 0));
  if (o.rebuild) {
    const h = o.h ?? 2.6, t = 0.55, m = MAT.blocks;
    g.add(at(boxW(W, h, t, m, 1.6), 0, 0.3 + h / 2, D / 2 - t / 2), at(boxW(W, h, t, m, 1.6), 0, 0.3 + h / 2, -D / 2 + t / 2));
    g.add(at(boxW(t, h, D - 2 * t, m, 1.6), W / 2 - t / 2, 0.3 + h / 2, 0), at(boxW(t, h, D - 2 * t, m, 1.6), -W / 2 + t / 2, 0.3 + h / 2, 0));
    const floor = boxW(W - 2 * t, 0.05, D - 2 * t, MAT.mud, 1); floor.position.y = 0.32; floor.userData.noSolid = true; g.add(floor);
    for (let k = 0; k < 9; k++) { const b = boxW(0.6, 0.32, 0.42, m, 1); b.position.set(W / 2 + 1.2 + (k % 3) * 0.65, 0.16 + Math.floor(k / 3) * 0.33, -1 + (k % 2) * 0.2); g.add(b); }
    return g;
  }
  g.add(at(mesh(new THREE.BoxGeometry(W, H, D), MAT.kiswa), 0, 0.3 + H / 2, 0));
  const door = at(boxW(1.05, 2.0, 0.08, M(0x7a5a24, { roughness: 0.55, metalness: 0.5 }), 1), 0.95, 2.4, D / 2 + 0.03); g.add(door);
  const corner = sph(0.16, M(0x221a16, { roughness: 0.25, metalness: 0.2 }), 14); corner.position.set(W / 2 + 0.02, 1.8, D / 2 + 0.02); g.add(corner);
  if (o.hijr !== false) { const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 1.1, 40, 1, true, 0, Math.PI), MAT.marble); wall.castShadow = true; wall.material.side = THREE.DoubleSide;
    wall.rotation.y = Math.PI; wall.position.set(-W / 2, 0.55, 0); wall.scale.set(0.6, 1, 0.82); g.add(wall); }
  return g;
}
export function idol(h = 1.6) {
  const g = new THREE.Group(); const m = rnd() < 0.5 ? MAT.sandstone : MAT.rockDark;
  g.add(at(cylW(0.28, 0.36, h * 0.7, m, 7, 1), 0, h * 0.35, 0)); const hd = sph(0.3, m, 7); hd.scale.set(1, 1.2, 0.9); hd.position.y = h * 0.82; g.add(hd);
  g.add(at(boxW(0.7, 0.2, 0.7, m, 1), 0, 0.1, 0)); return g;
}
export function tent(w = 4, d = 3, h = 1.8, mat = MAT.goat) {
  const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.quadraticCurveTo(-w / 2 + 0.3, h * 0.9, -w / 6, h); s.lineTo(w / 6, h); s.quadraticCurveTo(w / 2 - 0.3, h * 0.9, w / 2, 0); s.lineTo(w / 2 - 0.05, 0); s.quadraticCurveTo(w / 2 - 0.35, h * 0.85, w / 6, h - 0.05); s.lineTo(-w / 6, h - 0.05); s.quadraticCurveTo(-w / 2 + 0.35, h * 0.85, -w / 2 + 0.05, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); geo.translate(0, 0, -d / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
  const o = mesh(geo, mat); g.add(o);
  [-w / 3, 0, w / 3].forEach(x => g.add(at(cylW(0.04, 0.04, h + 0.3, MAT.wood, 5, 1), x, (h + 0.3) / 2, 0)));
  const rug = at(boxW(w * 0.6, 0.03, d * 0.4, M(0x7a2e22), 1), 0, 0.02, d / 2 + 0.6); g.add(rug);
  return g;
}
export function palisade(n, len, h, mat = MAT.wood) { const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(at(cylW(0.08, 0.1, h, mat, 6, 1), -len / 2 + i * len / (n - 1), h / 2, 0)); return g; }
export function banner(color = 0xf6f1e4, h = 4.5) {
  const g = new THREE.Group(); g.add(at(cylW(0.045, 0.05, h, MAT.wood, 6, 1), 0, h / 2, 0));
  const fg = new THREE.PlaneGeometry(1.5, 1, 12, 4); fg.translate(0.75, 0, 0);
  const f = mesh(fg, M(color, { side: THREE.DoubleSide, roughness: 0.9 })); f.position.set(0.04, h - 0.6, 0); g.add(f);
  g.userData.flag = f; flags.push(f); f.userData.base = fg.attributes.position.array.slice(); return g;
}
export const flags = [];
export function torch(lit = true) {
  const g = new THREE.Group(); g.add(at(cylW(0.04, 0.06, 1.6, MAT.wood, 6, 1), 0, 0.8, 0));
  const f = nur(0.35, { color: 0xff9a40, small: true, light: lit }); f.position.y = 1.7; g.add(f); return g;
}
export function well() {
  const g = new THREE.Group(); const r = cylW(1.1, 1.2, 0.9, MAT.sandstone, 18, 1.2); r.position.y = 0.45; g.add(r);
  const w = mesh(new THREE.CircleGeometry(0.95, 24), MAT.water); w.rotation.x = -Math.PI / 2; w.position.y = 0.6; g.add(w);
  [-1, 1].forEach(s => g.add(at(cylW(0.07, 0.08, 2.2, MAT.wood, 6, 1), s * 1.05, 1.1, 0)));
  const bar = cylW(0.06, 0.06, 2.3, MAT.wood, 6, 1); bar.rotation.z = Math.PI / 2; bar.position.y = 2.15; g.add(bar);
  const b = model('wooden_bucket_01', 0.45); b.position.set(1.4, 0, 0.6); g.add(b);
  return g;
}
export function dhow(len = 7) {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-len / 2, 0.9); s.quadraticCurveTo(-len / 2 + 0.6, -0.2, 0, -0.3); s.quadraticCurveTo(len / 2 - 0.4, -0.25, len / 2 + 0.4, 1.1); s.lineTo(-len / 2, 0.9);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.4, bevelSegments: 4, curveSegments: 16 }); geo.translate(0, 0, -0.9);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.35, uv.getY(i) * 0.35);
  g.add(mesh(geo, MAT.wood));
  const mast = at(cylW(0.07, 0.09, 6, MAT.wood, 8, 1), 0.3, 3.6, 0); g.add(mast);
  const sh = new THREE.Shape(); sh.moveTo(-2.6, 0); sh.lineTo(2.2, 4.2); sh.quadraticCurveTo(1.4, 1.6, 2.0, -0.2); sh.lineTo(-2.6, 0);
  const sail = mesh(new THREE.ShapeGeometry(sh, 12), M(0xf0e6d2, { side: THREE.DoubleSide, roughness: 0.95 })); sail.position.set(0.2, 1.6, 0.12); g.add(sail);
  return g;
}
export function fort(r = 2.4, h = 7) {
  const g = new THREE.Group(); g.add(at(cylW(r, r * 1.15, h, MAT.blocks, 12, 2.5), 0, h / 2, 0));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(at(boxW(0.55, 0.6, 0.45, MAT.blocks, 1), Math.cos(a) * (r - 0.15), h + 0.3, Math.sin(a) * (r - 0.15))); }
  g.add(at(boxW(0.9, 1.8, 0.1, MAT.dark, 1), 0, 0.9, r * 1.1)); return g;
}
/* mountain: polar heightfield dome with fbm + ridged noise */
const hsh = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
export function mountain(R = 10, H = 12, mat = MAT.cliff, seed = 1) {
  const segA = 72, segR = 30, pos = [], uv = [], idx = [], so = seed * 17.3;
  for (let j = 0; j <= segR; j++) { const rr = j / segR; for (let i = 0; i <= segA; i++) { const a = i / segA * Math.PI * 2;
    const wob = 1 + (fbm(Math.cos(a) * 1.5 + so, Math.sin(a) * 1.5) - 0.5) * 0.5;
    const r = rr * R * wob, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const base = Math.pow(Math.max(0, 1 - rr * rr), 1.05);
    const ridge = 1 - Math.abs(fbm(x * 0.12 + so, z * 0.12) * 2 - 1);
    let y = H * base * (0.62 + 0.55 * fbm(x * 0.08 + so, z * 0.08 - so)) + H * 0.12 * ridge * base + (fbm(x * 0.6, z * 0.6 + so, 3) - 0.5) * 0.9 * (0.3 + base);
    if (j === segR) y = -0.8;
    pos.push(x, y, z); uv.push(x / 5 + y / 9, z / 5 + y / 11); } }
  for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) { const a = j * (segA + 1) + i, b = a + segA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const o = mesh(geo, mat); const g = new THREE.Group(); g.add(o);
  const rocks = ['namaqualand_boulder_02', 'namaqualand_boulder_05', 'namaqualand_boulder_04'];
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + seed; const b = model(rocks[k % 3], R * (0.12 + rnd() * 0.1), 'max'); b.position.set(Math.cos(a) * R * 0.92, -0.3, Math.sin(a) * R * 0.92); b.rotation.y = rnd() * 6; g.add(b); }
  return g;
}
export function cave(w = 1.4, h = 1.2) { const m = mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), M(0x050302, { roughness: 1 })); m.scale.set(w, h, 0.5); return m; }

/* ---------------- SKY ---------------- */
export const SKY = { tex: {}, env: {}, info: {} };
const skyU = { a: { value: null }, b: { value: null }, mixv: { value: 0 }, starsA: { value: 0 }, starsB: { value: 0 }, gain: { value: 1.15 }, time: { value: 0 } };
export const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `uniform sampler2D a,b;uniform float mixv,starsA,starsB,gain,time;varying vec3 vD;
  vec2 eq(vec3 d){return vec2(atan(d.z,d.x)*0.15915494+0.5,asin(clamp(d.y,-1.,1.))*0.31830989+0.5);}
  float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
  void main(){vec3 d=normalize(vD);vec2 uv=eq(d);vec3 ca=texture2D(a,uv).rgb,cb=texture2D(b,uv).rgb;
  vec3 c=mix(ca,cb,mixv)*gain;float st=mix(starsA,starsB,mixv);
  vec3 q=floor(d*380.);float s=step(0.9982,h(q))*(0.6+0.4*sin(time*2.+h(q+1.)*40.))*smoothstep(0.02,0.25,d.y);
  c+=vec3(s)*st*1.6;gl_FragColor=vec4(c,1.);}`
}));
skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; scene.add(skyMesh);
function nightCanvas() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#060818'); gr.addColorStop(0.35, '#121a44'); gr.addColorStop(0.49, '#3a3a6e'); gr.addColorStop(0.52, '#2a2850'); gr.addColorStop(1, '#141428');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // moon
  const mx = W * 0.62, my = H * 0.22, mg = g.createRadialGradient(mx, my, 0, mx, my, 60); mg.addColorStop(0, 'rgba(255,255,240,1)'); mg.addColorStop(0.12, 'rgba(250,248,235,1)'); mg.addColorStop(0.16, 'rgba(200,210,255,.35)'); mg.addColorStop(1, 'rgba(120,140,220,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(mx, my, 60, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
export function loadSkies(pmrem) {
  const keys = ['dawn', 'sunset', 'noon'];
  return Promise.all(keys.map(k => new Promise(res => texLoader.load(A + 'sky/sky_' + k + '.jpg', t => {
    t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; SKY.tex[k] = t; SKY.info[k] = analyse(t.image); res();
  }, undefined, () => res())))).then(() => {
    SKY.tex.night = nightCanvas(); SKY.info.night = { sun: new THREE.Vector3(Math.cos(0.12 * 6.283 * 1) * 0.5, 0.78, 0.4).normalize(), horizon: new THREE.Color(0x1d1c3c) };
    for (const k in SKY.tex) SKY.env[k] = pmrem.fromEquirectangular(SKY.tex[k]).texture;
  });
}
function analyse(img) {
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data; let best = -1, bi = 0;
  for (let y = 0; y < H / 2; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const l = d[i] + d[i + 1] + d[i + 2]; if (l > best) { best = l; bi = y * W + x; } }
  const u = (bi % W + 0.5) / W, v = 1 - (Math.floor(bi / W) + 0.5) / H;
  const phi = (u - 0.5) * Math.PI * 2, lat = Math.max(0.35, (v - 0.5) * Math.PI);
  const sunDir = new THREE.Vector3(Math.cos(phi) * Math.cos(lat), Math.sin(lat), Math.sin(phi) * Math.cos(lat)).normalize();
  let r = 0, gg = 0, b = 0, n = 0; const y0 = Math.floor(H * 0.47);
  for (let x = 0; x < W; x++) { const i = (y0 * W + x) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
  const hz = new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
  return { sun: sunDir, horizon: hz };
}
/* looks: sky + light rig */
export const LOOKS = {
  dawn:   { sun: 0xffe0bc, si: 2.8, env: 0.95, fog: 0.0035, stars: 0, fill: 0.4 },
  sunset: { sun: 0xffb27a, si: 2.9, env: 0.85, fog: 0.0045, stars: 0.05, fill: 0.35 },
  noon:   { sun: 0xfff4e2, si: 3.2, env: 0.8, fog: 0.0035, stars: 0, fill: 0.25 },
  night:  { sun: 0xaabbff, si: 1.5, env: 1.6, fog: 0.006, stars: 1, fill: 0.55 }
};
const lk = { cur: null, next: null, t: 1, sunDir: new THREE.Vector3(0.4, 0.8, 0.3), fogC: new THREE.Color(), sunC: new THREE.Color() };
export function setSky(key, instant) {
  if (lk.next === key || (!lk.next && lk.cur === key)) return;
  if (instant || !lk.cur) { lk.cur = key; lk.next = null; lk.t = 1; skyU.a.value = SKY.tex[key]; skyU.b.value = SKY.tex[key]; skyU.mixv.value = 0; skyU.starsA.value = skyU.starsB.value = LOOKS[key].stars;
    scene.environment = SKY.env[key]; applyLook(key, 1, true); return; }
  if (lk.next) { lk.cur = lk.next; skyU.a.value = SKY.tex[lk.cur]; skyU.starsA.value = LOOKS[lk.cur].stars; }
  lk.next = key; lk.t = 0; skyU.b.value = SKY.tex[key]; skyU.starsB.value = LOOKS[key].stars;
}
function applyLook(key, f, inst) {
  const L = LOOKS[key], I = SKY.info[key];
  const k = inst ? 1 : f;
  lk.sunDir.lerp(I.sun, k).normalize();
  lk.fogC.lerp(I.horizon, k); lk.sunC.lerp(new THREE.Color(L.sun), k);
  scene.fog.color.copy(lk.fogC); scene.fog.density += (L.fog - scene.fog.density) * k;
  sun.color.copy(lk.sunC); sun.intensity += (L.si - sun.intensity) * k; fill.intensity += (L.fill - fill.intensity) * k;
  scene.environmentIntensity = (scene.environmentIntensity ?? 1) + (L.env - (scene.environmentIntensity ?? 1)) * k;
}
export function updateSky(dt, T, focus) {
  skyU.time.value = T;
  if (lk.next) { lk.t = Math.min(1, lk.t + dt * 0.5); skyU.mixv.value = lk.t; applyLook(lk.next, Math.min(1, dt * 2.2), false);
    if (lk.t > 0.5 && scene.environment !== SKY.env[lk.next]) scene.environment = SKY.env[lk.next];
    if (lk.t >= 1) { lk.cur = lk.next; lk.next = null; skyU.a.value = SKY.tex[lk.cur]; skyU.starsA.value = LOOKS[lk.cur].stars; skyU.mixv.value = 0; } }
  sun.position.copy(focus).addScaledVector(lk.sunDir, 110); sun.target.position.copy(focus);
  skyMesh.position.copy(camera.position);
}

/* ---------------- TERRAIN (sand + rock on slopes + packed earth on the road and plazas) ---------------- */
export function terrainMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0,
    map: tex('texw/aerial_sand_diff.webp', true), normalMap: tex('texw/aerial_sand_nor_gl.webp', false), roughnessMap: tex('texw/aerial_sand_arm.webp', false) });
  const R = { rD: tex('texw/dry_ground_rocks_diff.webp', true), rN: tex('texw/dry_ground_rocks_nor_gl.webp', false), pD: tex('texw/brown_mud_dry_diff.webp', true), pN: tex('texw/brown_mud_dry_nor_gl.webp', false), cD: tex('texw/coast_sand_01_diff.webp', true) };
  m.onBeforeCompile = sh => {
    sh.uniforms.rD = { value: R.rD }; sh.uniforms.rN = { value: R.rN }; sh.uniforms.pD = { value: R.pD }; sh.uniforms.pN = { value: R.pN }; sh.uniforms.cD = { value: R.cD };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMask;varying vec2 vMask;varying vec3 vWN;varying vec2 vWUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMask=aMask;vWN=normalize(mat3(modelMatrix)*normal);vWUv=(modelMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D rD,rN,pD,pN,cD;varying vec2 vMask;varying vec3 vWN;varying vec2 vWUv;float wR,wP;vec2 uvA,uvB;\nfloat hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <map_fragment>', `
        uvA=vWUv/7.;uvB=vec2(vWUv.y,-vWUv.x)/23.;
        float slope=1.-clamp(vWN.y,0.,1.);float nz=vn(vWUv*0.05)*0.6+vn(vWUv*0.17)*0.4;
        wR=smoothstep(0.18,0.42,slope+ (nz-0.5)*0.25);
        wP=clamp(vMask.x,0.,1.)*smoothstep(0.15,0.55,vMask.x+(vn(vWUv*0.6)-0.5)*0.35);
        float wC=clamp(vMask.y,0.,1.);
        vec3 sA=texture2D(map,uvA).rgb,sB=texture2D(map,uvB).rgb;vec3 sand=mix(sA,sB,0.45+0.3*(nz-0.5));
        sand*=mix(0.9,1.1,nz)*vec3(1.06,0.86,0.64);
        vec3 rock=texture2D(rD,vWUv/5.).rgb*vec3(1.0,0.9,0.78);vec3 path=texture2D(pD,vWUv/3.).rgb*vec3(1.08,1.0,0.92);vec3 coast=texture2D(cD,vWUv/5.).rgb;
        vec3 col=mix(sand,rock,wR);col=mix(col,coast,wC*0.7);col=mix(col,path,wP);
        diffuseColor.rgb*=col;`)
      .replace('#include <normal_fragment_maps>', `
        vec3 nA=texture2D(normalMap,uvA).xyz*2.-1.;vec3 nR=texture2D(rN,vWUv/5.).xyz*2.-1.;vec3 nP=texture2D(pN,vWUv/3.).xyz*2.-1.;
        vec3 mapN=normalize(mix(mix(nA,nR,wR),nP,wP));mapN.xy*=normalScale;
        normal=normalize(tbn*mapN);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(0.95,0.88,wP);');
  };
  m.customProgramCacheKey = () => 'terrain2';
  return m;
}
/* needs a tbn in normal_fragment_maps: provide via USE_TANGENT-less path: three builds tbn from derivatives when normalMap is set */
