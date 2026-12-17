import * as THREE from 'three';

try{ await Promise.race([Promise.all([document.fonts.load('700 64px "Reem Kufi"'), document.fonts.load('400 20px "Noto Naskh Arabic"')]), new Promise(r => setTimeout(r, 3000))]); }catch(e){}
{
const D = window.SEERAH, ST = D.stations, N = ST.length;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const store = {
  get(k, d){ try{ const v = localStorage.getItem('nur.' + k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('nur.' + k, JSON.stringify(v)); }catch(e){} }
};
let mode = store.get('mode', 'adult');
const done = new Set(store.get('done', []));
let motes = store.get('motes', 0);
const taken = new Set(store.get('taken', []));

/* ---------- renderer / scene ---------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, 0.1, 600);
scene.fog = new THREE.Fog(0xe9b87a, 60, 260);

const hemi = new THREE.HemisphereLight(0xfff1d6, 0x8a5a2c, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b0, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left:-45, right:45, top:45, bottom:-45, near:1, far:200});
scene.add(sun, sun.target);

/* sky dome with vertical gradient + stars */
const skyU = {top:{value:new THREE.Color(0x3b5a9a)}, bot:{value:new THREE.Color(0xf3c98e)}, stars:{value:0}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
  side:THREE.BackSide, depthWrite:false, fog:false, uniforms:skyU,
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,bot;uniform float stars;varying vec3 vP;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
  void main(){float t=smoothstep(-0.05,0.6,vP.y);vec3 c=mix(bot,top,t);
  vec3 q=floor(vP*220.);float s=step(0.9975,h(q))*stars*smoothstep(0.05,0.3,vP.y);
  gl_FragColor=vec4(c+vec3(s),1.);}`
}));
scene.add(sky);

/* era looks */
const LOOK = {
  pre:   {top:0x4a6fb0, bot:0xf6cf94, fog:0xeec08a, sun:0xffe3b2, si:2.6, hi:1.4, stars:0,  ground:0xd9a86a},
  mecca: {top:0x2d3e78, bot:0xf0a868, fog:0xd99a68, sun:0xffc58a, si:2.2, hi:1.2, stars:0.15, ground:0xc99560},
  hijra: {top:0x0d0f2e, bot:0x4b3a78, fog:0x2a2550, sun:0xaab8ff, si:0.9, hi:0.55, stars:1, ground:0x8d7a8f},
  medina:{top:0x3f7fc4, bot:0xf2dcae, fog:0xd8c79a, sun:0xfff0cc, si:2.8, hi:1.5, stars:0,  ground:0xd4b07a}
};
const cur = {top:new THREE.Color(), bot:new THREE.Color(), fog:new THREE.Color(), sun:new THREE.Color(), si:2.6, hi:1.4, stars:0, ground:new THREE.Color()};
function setLook(k, inst){
  const L = LOOK[k], f = inst ? 1 : 0.025;
  cur.top.lerp(new THREE.Color(L.top), f); cur.bot.lerp(new THREE.Color(L.bot), f);
  cur.fog.lerp(new THREE.Color(L.fog), f); cur.sun.lerp(new THREE.Color(L.sun), f);
  cur.ground.lerp(new THREE.Color(L.ground), f);
  cur.si += (L.si - cur.si) * f; cur.hi += (L.hi - cur.hi) * f; cur.stars += (L.stars - cur.stars) * f;
  skyU.top.value.copy(cur.top); skyU.bot.value.copy(cur.bot); skyU.stars.value = cur.stars;
  scene.fog.color.copy(cur.fog); sun.color.copy(cur.sun); sun.intensity = cur.si; hemi.intensity = cur.hi;
  groundMat.color.copy(cur.ground);
}

/* ---------- terrain ---------- */
const SP = 30;                       // spacing between stations
const P = ST.map((s, i) => new THREE.Vector3(Math.sin(i * 0.62) * 26, 0, -i * SP));
const H = (x, z) => 0.9*Math.sin(x*0.07+z*0.03) + 0.6*Math.cos(z*0.09-x*0.04) + 0.35*Math.sin((x+z)*0.21);
function pathX(z){ const i = -z / SP; return Math.sin(i * 0.62) * 26; }
function hAt(x, z){ // flatten near path & station pads
  const dx = Math.abs(x - pathX(z)); const k = Math.min(1, Math.max(0, (dx - 4) / 10));
  return H(x, z) * k + (Math.abs(x) > 60 ? (Math.abs(x) - 60) * 0.18 : 0);
}
const groundGeo = new THREE.PlaneGeometry(240, N*SP + 220, 120, 520);
groundGeo.rotateX(-Math.PI/2);
groundGeo.translate(0, 0, -N*SP/2 + 40);
{ const p = groundGeo.attributes.position;
  for(let i=0;i<p.count;i++){ p.setY(i, hAt(p.getX(i), p.getZ(i))); }
  groundGeo.computeVertexNormals(); }
const groundMat = new THREE.MeshStandardMaterial({color:0xd9a86a, roughness:0.95, metalness:0, flatShading:false});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.receiveShadow = true;
scene.add(ground);
P.forEach(p => p.y = hAt(p.x, p.z));

/* path ribbon */
const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(P[0].x, 0, 30), ...P, new THREE.Vector3(P[N-1].x, 0, P[N-1].z - 40)]);
const CL = curve.getLength();
{
  const seg = 1400, pos = [], idx = [];
  for(let i=0;i<=seg;i++){
    const t = i/seg, a = curve.getPointAt(t), tg = curve.getTangentAt(t);
    const n = new THREE.Vector3(-tg.z, 0, tg.x).normalize().multiplyScalar(2.2);
    pos.push(a.x+n.x, hAt(a.x+n.x, a.z+n.z)+0.06, a.z+n.z, a.x-n.x, hAt(a.x-n.x, a.z-n.z)+0.06, a.z-n.z);
    if(i<seg){ const b = i*2; idx.push(b, b+1, b+2, b+1, b+3, b+2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color:0xf1d3a0, roughness:1, side:THREE.DoubleSide}));
  road.receiveShadow = true; scene.add(road);
}

/* ---------- helpers ---------- */
const M = (c, o={}) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:0.85, metalness:0}, o));
const MAT = {
  sand:M(0xd9b07a), stone:M(0x9b8672), dark:M(0x5b4636), kaaba:M(0x111111,{roughness:0.6}), gold:M(0xd9a441,{metalness:0.6,roughness:0.35}),
  mud:M(0xb98a5a), palm:M(0x6b4a2b), leaf:M(0x5d8a3a), cloth:M(0xe9e0cf), robeA:M(0xe8dcc3), robeB:M(0x8f6a46), robeC:M(0x4d5a6b), robeD:M(0x7a3b2e),
  tent:M(0x4a3426), water:M(0x2f6f8f,{roughness:0.25,metalness:0.1,transparent:true,opacity:0.92}), wood:M(0x7a5232), white:M(0xf3efe6), green:M(0x2e8b6e), rock:M(0x8a7563,{flatShading:true})
};
function box(w,h,d,m){ const o = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), m); o.castShadow = o.receiveShadow = true; return o; }
function cyl(rt,rb,h,m,s=12){ const o = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s), m); o.castShadow = o.receiveShadow = true; return o; }
function sph(r,m,s=16){ const o = new THREE.Mesh(new THREE.SphereGeometry(r,s,s/2), m); o.castShadow = true; return o; }
function at(o,x,y,z){ o.position.set(x,y,z); return o; }

/* glow sprite texture */
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(0.25,'rgba(255,240,200,.85)');
  r.addColorStop(0.6,'rgba(255,210,120,.25)'); r.addColorStop(1,'rgba(255,200,100,0)'); g.fillStyle = r; g.fillRect(0,0,128,128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const pulses = [], lightOrbs = [];
const pool = [0,1,2,3].map(() => { const l = new THREE.PointLight(0xfff1c8, 0, 14, 1.6); scene.add(l); return l; });
const _wp = new THREE.Vector3();
/* LIGHT ORB — the only representation of the Prophet ﷺ (big) and of the caliphs / household (small) */
function orb(size=1, color=0xfff1c8, light=true){
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32*size, 24, 12), new THREE.MeshBasicMaterial({color, fog:false}));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
  halo.scale.setScalar(3.2*size);
  const halo2 = halo.clone(); halo2.material = halo.material.clone(); halo2.material.opacity = 0.35; halo2.scale.setScalar(6*size);
  g.add(core, halo, halo2);
  if(light === 'real'){ const l = new THREE.PointLight(color, 18*size, 14*size, 1.6); g.add(l); }
  else if(light){ g.userData.light = {color:new THREE.Color(color), size}; lightOrbs.push(g); }
  g.userData.pulse = Math.random()*6; g.userData.base = 3.2*size; pulses.push(g);
  return g;
}
/* faceless silhouette for companions and other people (never the forbidden figures) */
const personGeo = { body:new THREE.ConeGeometry(0.42, 1.5, 10), head:new THREE.SphereGeometry(0.22, 12, 8), wrap:new THREE.CylinderGeometry(0.24,0.26,0.14,12) };
function person(m=MAT.robeA, s=1){
  const g = new THREE.Group();
  const b = new THREE.Mesh(personGeo.body, m); b.position.y = 0.75; b.castShadow = true;
  const h = new THREE.Mesh(personGeo.head, MAT.cloth); h.position.y = 1.62; h.castShadow = true;
  const w = new THREE.Mesh(personGeo.wrap, m); w.position.y = 1.7;
  g.add(b, h, w); g.scale.setScalar(s); return g;
}
const robes = [MAT.robeA, MAT.robeB, MAT.robeC, MAT.robeD];
function crowd(n, r, cx=0, cz=0, ring=false){
  const g = new THREE.Group();
  for(let i=0;i<n;i++){
    const a = ring ? i/n*Math.PI*2 : Math.random()*Math.PI*2, d = ring ? r : Math.sqrt(Math.random())*r;
    const p = person(robes[i%4], 0.8 + Math.random()*0.25); p.position.set(cx+Math.cos(a)*d, 0, cz+Math.sin(a)*d);
    p.lookAt(cx, 0, cz); g.add(p);
  }
  return g;
}
function instDots(n, spread, color, sizeY=0.9, fn){
  const geo = new THREE.CapsuleGeometry(0.18, sizeY, 3, 6);
  const im = new THREE.InstancedMesh(geo, M(color), n); const o = new THREE.Object3D();
  for(let i=0;i<n;i++){ const p = fn ? fn(i) : [ (Math.random()-.5)*spread, 0, (Math.random()-.5)*spread ];
    o.position.set(p[0], (p[1]||0)+sizeY/2+0.18, p[2]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = true; return im;
}
function mountain(r, h, m=MAT.rock, seg=7){
  const g = new THREE.ConeGeometry(r, h, seg, 3); const p = g.attributes.position;
  for(let i=0;i<p.count;i++){ const y = p.getY(i); if(y < h/2-0.01){ p.setX(i, p.getX(i)*(0.85+Math.random()*0.3)); p.setZ(i, p.getZ(i)*(0.85+Math.random()*0.3)); p.setY(i, y + (Math.random()-.5)*h*0.08); } }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.y = h/2 - 0.3; o.castShadow = o.receiveShadow = true;
  const w = new THREE.Group(); w.add(o); return w;
}
function palm(h=5){
  const g = new THREE.Group(); const t = cyl(0.14, 0.22, h, MAT.palm, 7); t.position.y = h/2; t.rotation.z = (Math.random()-.5)*0.15; g.add(t);
  for(let i=0;i<7;i++){ const l = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.6, 4), MAT.leaf); l.castShadow = true;
    l.position.set(0, h, 0); l.rotation.set(Math.PI/2.4, i/7*Math.PI*2, 0, 'YXZ'); l.translateY(1.2); g.add(l); }
  return g;
}
function tent(w=3, c=MAT.tent){
  const s = new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(0,w*0.6); s.lineTo(w/2,0); s.lineTo(-w/2,0);
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth:w*1.3, bevelEnabled:false}), c); o.castShadow = o.receiveShadow = true;
  o.position.z = -w*0.65; const g = new THREE.Group(); g.add(o); return g;
}
function camel(){
  const g = new THREE.Group(), m = M(0xc49a63);
  g.add(at(box(1.8,0.8,0.7,m),0,1.6,0), at(sph(0.45,m),0,2.1,0), at(cyl(0.12,0.15,1.1,m,6),0.95,2.1,0), at(box(0.5,0.3,0.3,m),1.15,2.6,0));
  g.children[2].rotation.z = -0.6;
  [[-0.6,-0.25],[-0.6,0.25],[0.6,-0.25],[0.6,0.25]].forEach(([x,z]) => g.add(at(cyl(0.09,0.07,1.3,m,6),x,0.65,z)));
  return g;
}
function house(w=4, d=4, h=2.6, m=MAT.mud){
  const g = new THREE.Group(); g.add(at(box(w,h,d,m),0,h/2,0)); g.add(at(box(w+0.2,0.15,d+0.2,MAT.wood),0,h+0.07,0));
  const door = at(box(0.9,1.6,0.05,M(0x2b1a10)),0,0.8,d/2+0.01); g.add(door); return g;
}
function kaaba(){
  const g = new THREE.Group(); g.add(at(box(3,3.4,3,MAT.kaaba),0,1.7,0)); g.add(at(box(3.04,0.28,3.04,MAT.gold),0,2.6,0));
  g.add(at(box(0.7,1.2,0.05,MAT.gold),0.6,1.4,1.52)); return g;
}
function idol(m=MAT.stone){ const g = new THREE.Group(); g.add(at(cyl(0.25,0.35,1.2,m,6),0,0.6,0), at(sph(0.25,m,8),0,1.35,0)); return g; }
function banner(color=0xffffff, h=4){ const g = new THREE.Group(); g.add(at(cyl(0.05,0.05,h,MAT.wood,6),0,h/2,0));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.3,0.9), M(color,{side:THREE.DoubleSide})); f.position.set(0.68,h-0.5,0); g.add(f); g.userData.flag = f; return g; }
function torch(){ const g = new THREE.Group(); g.add(at(cyl(0.05,0.07,1.4,MAT.wood,6),0,0.7,0)); const o = orb(0.35, 0xffa64d, false); o.position.y = 1.5; g.add(o); return g; }
function water(w,d){ const o = new THREE.Mesh(new THREE.PlaneGeometry(w,d), MAT.water); o.rotation.x = -Math.PI/2; o.position.y = 0.05; return o; }
function textSprite(txt, size=1, color='#fff3d4'){
  const c = document.createElement('canvas'), g = c.getContext('2d'); const fs = 64;
  g.font = `700 ${fs}px "Reem Kufi", "Noto Naskh Arabic", sans-serif`; g.direction = 'rtl';
  const w = Math.ceil(g.measureText(txt).width) + 40; c.width = w; c.height = fs*1.6;
  g.font = `700 ${fs}px "Reem Kufi", "Noto Naskh Arabic", sans-serif`; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 10; g.fillStyle = color; g.fillText(txt, w/2, c.height/2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false, fog:false}));
  s.scale.set(size*w/c.height, size, 1); return s;
}
function ringOf(n, r, make){ const g = new THREE.Group(); for(let i=0;i<n;i++){ const a = i/n*Math.PI*2; const o = make(i); o.position.set(Math.cos(a)*r,0,Math.sin(a)*r); g.add(o); } return g; }
const spinners = [], flyers = [], risers = [];

/* ---------- scene builders (one diorama per station) ---------- */
const SC = {
  arabia(g){ g.add(kaaba()); g.add(ringOf(24, 4.6, () => idol())); g.add(at(mountain(9,10),-12,0,-10), at(mountain(7,7),11,0,-12)); g.add(at(camel(),6,0,5)); },
  elephant(g){ const e = new THREE.Group(), m = M(0x8f8a86);
    e.add(at(box(3,2,1.8,m),0,2.4,0), at(sph(1,m,10),1.8,3,0), at(cyl(0.22,0.12,2,m,6),2.5,2,0));
    [[-1,-.6],[-1,.6],[1,-.6],[1,.6]].forEach(([x,z]) => e.add(at(cyl(0.35,0.35,1.6,m,8),x,0.8,z)));
    e.rotation.y = 0.4; e.position.set(-2,0,0); e.rotation.z = 0.12; g.add(e);
    const flock = new THREE.Group(); for(let i=0;i<28;i++){ const b = new THREE.Mesh(new THREE.TetrahedronGeometry(0.28), M(0x2a2420)); b.userData = {a:Math.random()*6, r:3+Math.random()*5, y:6+Math.random()*3, s:0.6+Math.random()}; flock.add(b); }
    g.add(flock); flyers.push(flock); g.add(at(kaaba(), 9, 0, -9)); },
  tents(g){ g.add(at(tent(3.2),-3,0,0), at(tent(2.6,M(0x6b4a33)),3,0,-2), at(tent(2.4),0,0,-5));
    for(let i=0;i<9;i++){ const s = sph(0.45, MAT.white, 8); s.scale.set(1.3,0.9,0.9); s.position.set(Math.random()*8-4, 0.45, 3+Math.random()*3); g.add(s); }
    const o = orb(0.6); o.position.set(0, 1.4, 2); g.add(o); g.add(at(person(MAT.robeB),1.2,0,2.2)); },
  caravan(g){ for(let i=0;i<4;i++){ const c = camel(); c.position.set(-6+i*3.6, 0, Math.sin(i)*0.8); g.add(c); g.add(at(box(0.9,0.5,0.9,M(0x7a3b2e)),-6+i*3.6,2.3,Math.sin(i)*0.8)); }
    const o = orb(0.8); o.position.set(-8.5, 1.5, 0); g.add(o); g.add(at(person(MAT.robeC),-8.5,0,1.6)); g.add(at(house(5,4,3),7,0,-6)); },
  kaaba(g){ const k = kaaba(); g.add(k); const sc = new THREE.Group();
    for(let i=0;i<8;i++){ sc.add(at(cyl(0.05,0.05,4.2,MAT.wood,5), (i%4<2?-1.7:1.7), 2.1, (i%2?-1.7:1.7) + (i>3?0.15:0))); } g.add(sc);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2), M(0xe9e0cf,{side:THREE.DoubleSide})); cloth.rotation.x = -Math.PI/2; cloth.position.set(0,1.1,4.5); g.add(cloth);
    g.add(at(sph(0.32, M(0x1c1614,{roughness:0.3}), 12),0,1.3,4.5));
    [[-1.3,3.3],[1.3,3.3],[-1.3,5.7],[1.3,5.7]].forEach(([x,z]) => { const p = person(robes[(x>0)+(z>4)*2]); p.position.set(x*1.25,0,z+(z>4?0.5:-0.5)); p.lookAt(0,0,4.5); g.add(p); });
    const o = orb(0.9); o.position.set(0, 2.2, 4.5); g.add(o); },
  hira(g){ const m = mountain(11, 15, M(0x6d5a4a,{flatShading:true}), 8); g.add(m);
    const cave = sph(1, M(0x0c0805,{roughness:1}), 16); cave.scale.set(1.3,1.05,0.55); cave.position.set(0,5.2,6.75); cave.rotation.x = -0.45; g.add(cave);
    const o = orb(1); o.position.set(0, 5.4, 7.6); g.add(o);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3, 40, 24, 1, true), new THREE.MeshBasicMaterial({color:0xfff2c4, transparent:true, opacity:0.12, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
    beam.position.set(0, 25, 6.6); g.add(beam); g.add(at(textSprite('اقرأ', 2.2), 0, 12, 8)); },
  house(g){ const h = house(7,6,3); g.add(h); const o = orb(0.8); o.position.set(0,1.5,5.2); g.add(o);
    g.add(at(orb(0.35, 0xdff3ff), -1.6, 1.2, 5.6), at(orb(0.35, 0xdff3ff), 1.6, 1.2, 5.6));
    g.add(crowd(6, 2.8, 0, 6.5, true)); },
  safa(g){ g.add(mountain(6, 4, MAT.rock, 9)); const o = orb(1); o.position.set(0, 4.6, 0); g.add(o);
    g.add(crowd(22, 6, 0, 10)); },
  rock(g){ const p = person(MAT.robeD); p.rotation.x = -Math.PI/2; p.position.set(0,0.35,0); g.add(p);
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1), MAT.rock); r.position.set(0,1.1,-0.2); r.castShadow = true; g.add(r);
    g.add(at(textSprite('أحدٌ أحد', 1.8, '#ffe9b8'), 0, 4.2, 0)); g.add(at(house(5,4,3),-8,0,-6)); g.add(crowd(5, 2, 6, 3)); },
  sea(g){ g.add(water(40, 26)); for(let i=0;i<2;i++){ const s = new THREE.Group(); s.add(at(box(3.4,0.8,1.2,MAT.wood),0,0.5,0), at(cyl(0.06,0.06,4,MAT.wood,5),0,2.6,0));
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(2,2.6), M(0xf3efe6,{side:THREE.DoubleSide})); sail.position.set(0,2.8,0.05); s.add(sail);
      s.position.set(-6+i*7, 0, 2-i*4); s.userData.bob = i; g.add(s); spinners.push({o:s, bob:true}); }
    const hall = new THREE.Group(); for(let i=0;i<6;i++) hall.add(at(cyl(0.3,0.35,4,MAT.white,10),-5+i*2,2,0)); hall.add(at(box(12,0.5,4,MAT.white),0,4.2,0));
    hall.position.set(4,0,-16); g.add(hall); g.add(at(textSprite('الحبشة', 1.6), 4, 6.4, -16)); },
  valley(g){ g.add(at(mountain(8,9),-9,0,0), at(mountain(8,10),9,0,-2), at(mountain(7,8),0,0,-12));
    g.add(at(tent(2.4),-2,0,0), at(tent(2.4),2,0,-3)); g.add(crowd(8, 3, 0, -1));
    const scroll = at(box(1.6,1.1,0.05,M(0xe8d6a8)),0,3.2,-9); g.add(scroll); g.add(at(textSprite('باسمك اللهم', 1.1, '#3a2410'), 0, 3.2, -8.9)); },
  night(g){ g.add(at(house(6,5,3),0,0,-3)); for(let i=0;i<12;i++){ const c = orb(0.22, 0xffb86b, i%3===0); c.position.set(Math.cos(i/12*6.28)*5, 0.5, Math.sin(i/12*6.28)*5+3); g.add(c); }
    const o = orb(0.9); o.position.set(0, 1.6, 3); g.add(o); g.add(at(textSprite('عام الحزن', 1.4, '#f3e1ff'), 0, 5.5, 0)); },
  garden(g){ for(let i=0;i<5;i++){ g.add(at(box(0.15,2.2,0.15,MAT.wood),-4+i*2,1.1,-2)); } g.add(at(box(9,0.12,2,M(0x4d7a2f)),0,2.25,-1.5));
    for(let i=0;i<10;i++) g.add(at(sph(0.25,M(0x6b2f6b),8),-4+i*0.9,1.9,-1.2));
    g.add(at(box(14,1.8,0.4,MAT.mud),0,0.9,-4)); const o = orb(0.85); o.position.set(-1,1.4,1); g.add(o); g.add(at(person(MAT.robeC),1.3,0,1.2));
    g.add(at(mountain(6,8),10,0,-10)); },
  sky(g){ const o = orb(1.1); o.position.set(0, 2, 0); g.add(o);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 70, 32, 1, true), new THREE.MeshBasicMaterial({color:0xcfe3ff, transparent:true, opacity:0.18, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}));
    col.position.y = 35; g.add(col);
    for(let i=0;i<7;i++){ const r = new THREE.Mesh(new THREE.TorusGeometry(3+i*0.4, 0.06, 8, 64), new THREE.MeshBasicMaterial({color:0xfff2c4, fog:false})); r.rotation.x = Math.PI/2; r.position.y = 8 + i*6; g.add(r); spinners.push({o:r, rot:0.2+i*0.05}); }
    g.add(at(textSprite('سبحان الذي أسرى بعبده ليلًا', 1.3), 0, 6, 3)); },
  aqaba(g){ g.add(at(mountain(8, 7),0,0,-8)); for(let i=0;i<12;i++){ const t = torch(); t.position.set(Math.cos(i/12*6.28)*7, 0, Math.sin(i/12*6.28)*7); g.add(t); }
    g.add(instDots(73, 9, 0xe8dcc3, 0.9, i => { const a = i/73*Math.PI*2*2.3, r = 3+ (i%3); return [Math.cos(a)*r, 0, Math.sin(a)*r]; }));
    const o = orb(0.9); o.position.set(0,1.6,0); g.add(o); },
  thawr(g){ g.add(mountain(10, 12, M(0x5c4f45,{flatShading:true}), 8));
    const cave = sph(1, M(0x0a0705,{roughness:1}), 16); cave.scale.set(1.5,1.1,0.6); cave.position.set(0,2.4,7.55); cave.rotation.x = -0.4; g.add(cave);
    const web = new THREE.Group(); const lm = new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:0.75});
    for(let i=0;i<8;i++){ const a = i/8*Math.PI*2; web.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(Math.cos(a)*1, Math.sin(a)*0.8, 0)]), lm)); }
    for(let r=0.25;r<1;r+=0.22){ const pts=[]; for(let i=0;i<=8;i++){ const a=i/8*Math.PI*2; pts.push(new THREE.Vector3(Math.cos(a)*r, Math.sin(a)*r*0.8, 0)); } web.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm)); }
    web.position.set(0, 2.4, 8.35); g.add(web);
    const dove = new THREE.Group(); dove.add(at(sph(0.22,MAT.white,10),0,0,0), at(sph(0.12,MAT.white,8),0.2,0.12,0)); dove.position.set(1.2,3.4,8.2); g.add(dove);
    const o = orb(0.75); o.position.set(-0.4, 2.4, 7.4); g.add(o); const ab = orb(0.4, 0xdff3ff, false); ab.position.set(0.6, 2.3, 7.4); g.add(ab);
    g.add(at(textSprite('لا تحزن إن الله معنا', 1.3), 0, 6.5, 9)); },
  mosque(g){ const W = 12, Dp = 10; g.add(at(box(W,2.2,0.4,MAT.mud),0,1.1,-Dp/2), at(box(0.4,2.2,Dp,MAT.mud),-W/2,1.1,0), at(box(0.4,2.2,Dp,MAT.mud),W/2,1.1,0));
    for(let i=0;i<5;i++) for(let j=0;j<2;j++) g.add(at(cyl(0.16,0.2,2.6,MAT.palm,7),-4+i*2,1.3,-3.5+j*1.6));
    g.add(at(box(W,0.15,3.6,M(0x7d8f4a)),0,2.65,-2.7)); for(let i=0;i<4;i++) g.add(at(palm(5+i%2),-9+i*6,0,-9));
    const o = orb(0.9); o.position.set(0,1.6,-2.6); g.add(o); g.add(crowd(16, 4.5, 0, 1.5)); },
  badr(g){ for(let i=0;i<4;i++){ const w = cyl(0.8,0.9,0.7,MAT.stone,12); w.position.set(-5+i*3.2,0.35,4); g.add(w); g.add(at(cyl(0.6,0.6,0.05,MAT.water,12),-5+i*3.2,0.72,4)); }
    const arish = new THREE.Group(); for(let i=0;i<4;i++) arish.add(at(cyl(0.07,0.07,2.4,MAT.palm,5),(i%2?-1:1),1.2,(i>1?-1:1))); arish.add(at(box(2.4,0.12,2.4,M(0x7d8f4a)),0,2.45,0)); arish.position.set(0,0,-3); g.add(arish);
    const o = orb(0.9); o.position.set(0,1.4,-3); g.add(o); g.add(instDots(60, 0, 0xe8dcc3, 0.8, i => [-6+(i%15)*0.85, 0, 0.4+Math.floor(i/15)*0.8]));
    g.add(instDots(90, 0, 0x5b4636, 0.8, i => [-9+(i%20)*0.95, 0, -14-Math.floor(i/20)*1.1])); g.add(at(banner(0xffffff),-7,0,1)); g.add(at(textSprite('بدر', 1.6), 0, 6, 0)); },
  uhud(g){ g.add(at(mountain(16, 14, M(0x8b4d3b,{flatShading:true}), 9),0,0,-14)); const hill = mountain(4, 3, MAT.rock, 7); hill.position.set(8,0,3); g.add(hill);
    g.add(instDots(50, 0, 0x8f6a46, 0.7, i => [8+Math.cos(i/50*12.5)*(1+i%3*0.6), 2.4-(i%3)*0.6, 3+Math.sin(i/50*12.5)*(1+i%3*0.6)]));
    const o = orb(0.9); o.position.set(-2,1.5,-2); g.add(o); g.add(at(textSprite('لا تبرحوا مكانكم', 1.2), 8, 6, 3)); g.add(at(banner(0xffffff),-3,0,0)); },
  wells(g){ g.add(at(cyl(1,1.1,0.8,MAT.stone,14),0,0.4,0)); g.add(ringOf(35, 5, () => orb(0.16, 0xffd38a, false))); g.add(ringOf(35, 6.2, () => orb(0.16, 0xffd38a, false)));
    g.add(at(textSprite('سبعون من القرّاء', 1.2), 0, 4, 0)); for(let i=0;i<4;i++) g.add(at(house(3.4,3,2.4,M(0xa77d55)), -10+i*6.5, 0, -12)); },
  trench(g){ const tr = box(26,0.6,2.4,M(0x3d2a1a)); tr.position.set(0,-0.15,2); g.add(tr);
    for(let i=0;i<12;i++){ const d = sph(0.9,MAT.sand,7); d.scale.y = 0.5; d.position.set(-12+i*2.2,0.2,0.2); g.add(d); }
    g.add(at(mountain(10, 9, MAT.rock, 8), 0, 0, -12)); g.add(instDots(40, 0, 0xe8dcc3, 0.8, i => [-10+(i%20)*1.05, 0, -2-Math.floor(i/20)*1.2]));
    const o = orb(0.9); o.position.set(-3,1.5,0); g.add(o); const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9), MAT.rock); rock.position.set(-1.8,0.6,2); g.add(rock);
    g.add(at(orb(0.5,0xfff6d0,false),-1.8,1.7,2)); g.add(instDots(120, 0, 0x5b4636, 0.8, i => [-13+(i%30)*0.9, 0, 9+Math.floor(i/30)*1.2])); },
  camp(g){ g.add(at(tent(2.4),-4,0,-2), at(tent(2.4),3,0,-4)); const neck = new THREE.Group();
    for(let i=0;i<14;i++){ const b = sph(0.09, M(0xe94e6a,{metalness:0.4,roughness:0.3}), 8); b.position.set(Math.cos(i/14*6.28)*0.5,0.1,Math.sin(i/14*6.28)*0.5); neck.add(b); }
    neck.position.set(1,0,3); g.add(neck); const moon = orb(1.4, 0xe8f0ff, false); moon.position.set(-10,18,-20); g.add(moon);
    g.add(at(textSprite('التثبّت من الأخبار', 1.2), 0, 4.2, 2)); g.add(at(camel(),5,0,1)); },
  tree(g){ const t = new THREE.Group(); t.add(at(cyl(0.4,0.6,4,MAT.palm,8),0,2,0)); for(let i=0;i<6;i++){ const c = sph(2.2, MAT.leaf, 8); c.scale.y = 0.45; c.position.set(Math.cos(i)*1.8, 4.4+(i%2)*0.5, Math.sin(i)*1.8); t.add(c); } g.add(t);
    const o = orb(0.9); o.position.set(0,1.5,1.6); g.add(o); g.add(instDots(100, 0, 0xe8dcc3, 0.8, i => { const a = i/100*Math.PI*2*3, r = 4+(i%4)*0.9; return [Math.cos(a)*r, 0, Math.sin(a)*r]; }));
    g.add(at(textSprite('بيعة الرضوان', 1.3), 0, 7.5, 0)); },
  letters(g){ g.add(at(box(3,1,1.6,MAT.wood),0,0.5,0)); const o = orb(0.8); o.position.set(0,1.6,-1.2); g.add(o);
    const names = ['النجاشي','المقوقس','كسرى','قيصر','المنذر','هوذة','الحارث','عُمان'];
    names.forEach((n,i) => { const a = -Math.PI*0.95 + i/7*Math.PI*0.9; const x = Math.cos(a)*11, z = Math.sin(a)*11;
      g.add(at(cyl(0.6,0.7,3,MAT.white,10),x,1.5,z)); g.add(at(textSprite(n, 1), x, 3.9, z));
      const sc = at(cyl(0.12,0.12,0.7,M(0xe8d6a8),8),0,1.2,0); sc.rotation.z = Math.PI/2; sc.userData.fly = {x, z, t:i/8}; g.add(sc); flyers.push(sc); }); },
  forts(g){ [[-6,-6,5],[0,-10,6],[6,-5,4.5],[11,-11,5]].forEach(([x,z,h]) => { const f = new THREE.Group(); f.add(at(cyl(1.6,1.9,h,MAT.stone,8),0,h/2,0));
      for(let i=0;i<8;i++) f.add(at(box(0.4,0.5,0.4,MAT.stone),Math.cos(i/8*6.28)*1.5,h+0.25,Math.sin(i/8*6.28)*1.5)); f.position.set(x,0,z); g.add(f); });
    g.add(at(banner(0xffffff),0,0,2)); const o = orb(0.9); o.position.set(-2,1.5,3); g.add(o); g.add(instDots(60, 0, 0xe8dcc3, 0.8, i => [-6+(i%15)*0.85, 0, 5+Math.floor(i/15)*0.9])); },
  mutah(g){ [0,1,2].forEach(i => g.add(at(banner(0xffffff, 4.5),-3+i*3,0,0))); g.add(at(banner(0xffffff, 5),6,0,2));
    g.add(at(textSprite('سيف من سيوف الله', 1.2), 6, 6.4, 2));
    g.add(instDots(80, 0, 0xe8dcc3, 0.8, i => [-8+(i%20)*0.8, 0, 3+Math.floor(i/20)*0.9]));
    g.add(instDots(400, 0, 0x3b3a4a, 0.8, i => [-20+(i%50)*0.8, 0, -16-Math.floor(i/50)*0.9])); },
  fath(g){ g.add(kaaba()); for(let i=0;i<30;i++){ const d = idol(); d.position.set(Math.cos(i/30*6.28)*4.8, 0.3, Math.sin(i/30*6.28)*4.8); d.rotation.z = Math.PI/2*(0.8+Math.random()*0.3); d.rotation.y = Math.random()*6; g.add(d); }
    const bil = person(MAT.robeD, 0.8); bil.position.set(0,3.4,0); g.add(bil); g.add(at(textSprite('جاء الحق وزهق الباطل', 1.3), 0, 7, 0));
    const o = orb(1); o.position.set(0,1.6,6); g.add(o);
    const fires = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15,6,4), new THREE.MeshBasicMaterial({color:0xffa64d}), 300); const t = new THREE.Object3D();
    for(let i=0;i<300;i++){ const a = Math.random()*Math.PI - Math.PI, r = 16 + Math.random()*14; t.position.set(Math.cos(a)*r, 0.3+Math.random()*3, Math.sin(a)*r); t.updateMatrix(); fires.setMatrixAt(i, t.matrix); } g.add(fires);
    g.add(at(mountain(8,10),-15,0,-14), at(mountain(9,12),14,0,-16)); },
  hunayn(g){ g.add(at(mountain(9, 12),-9,0,-2), at(mountain(9, 11),9,0,-4)); const o = orb(1); o.position.set(0,1.6,0); g.add(o);
    g.add(at(textSprite('أنا النبي لا كذب', 1.3), 0, 5, 0)); g.add(crowd(10, 2.5, 0, 0, true)); g.add(instDots(100, 0, 0xe8dcc3, 0.8, i => [-6+(i%20)*0.6, 0, 6+Math.floor(i/20)*0.9])); },
  tabuk(g){ g.add(water(6,4)); for(let i=0;i<6;i++) g.add(at(palm(4+i%3), Math.cos(i)*4, 0, Math.sin(i)*3));
    for(let i=0;i<14;i++) g.add(at(tent(1.8, i%2?MAT.tent:M(0x6b4a33)), -14+i*2.2, 0, -10-(i%3)*2.4));
    const o = orb(0.9); o.position.set(0,1.5,4); g.add(o); g.add(at(mountain(10,8),-12,0,6), at(mountain(8,7),13,0,-2)); g.add(at(textSprite('جيش العسرة', 1.2), 0, 5.6, 4)); },
  wufud(g){ const cols = [0xc8553d, 0x2e8b6e, 0x7a6cc4, 0xd9a441, 0x3f7fc4, 0x8f6a46];
    for(let i=0;i<12;i++){ const a = i/12*Math.PI*2; const t = tent(2, M(cols[i%6])); t.position.set(Math.cos(a)*10, 0, Math.sin(a)*10); t.lookAt(0,0,0); g.add(t); g.add(at(banner(cols[(i+2)%6], 3.2), Math.cos(a)*7.5, 0, Math.sin(a)*7.5)); }
    g.add(at(house(6,5,2.6),0,0,-2)); const o = orb(0.9); o.position.set(0,1.5,1.5); g.add(o); g.add(crowd(14, 5, 0, 1.5)); },
  arafat(g){ g.add(mountain(5, 4, MAT.rock, 9)); const o = orb(1.1); o.position.set(0, 4.8, 0); g.add(o);
    const im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.16, 0.7, 2, 5), M(0xfbf8f0), 1400); const t = new THREE.Object3D();
    for(let i=0;i<1400;i++){ const a = Math.random()*Math.PI*2, r = 6 + Math.sqrt(Math.random())*22; t.position.set(Math.cos(a)*r, 0.5, Math.sin(a)*r); t.updateMatrix(); im.setMatrixAt(i, t.matrix); } g.add(im);
    g.add(at(textSprite('ألا هل بلّغت؟ اللهم اشهد', 1.4), 0, 8.5, 0)); },
  farewell(g){ g.add(at(house(7,6,3),0,0,-3)); const o = orb(1.1); o.position.set(0, 2, 1); o.userData.rise = true; g.add(o); risers.push(o);
    for(let i=0;i<5;i++) g.add(at(palm(5),-12+i*6,0,-10)); g.add(crowd(18, 5, 0, 5)); g.add(at(textSprite('اللهم الرفيق الأعلى', 1.4), 0, 6, 1)); },
  rows(g){ g.add(at(kaaba(),0,0,-4)); for(let r=0;r<2;r++) for(let k=0;k<12;k++){ const p = person(robes[(k+r)%4], 0.9); p.position.set(r ? 1.6 : -1.6, 0, 9 - k*1.05); p.lookAt(r ? 1.6 : -1.6, 0, -10); g.add(p); }
    const o = orb(0.9); o.position.set(0,1.6,9.5); g.add(o); g.add(at(textSprite('ما زلنا أعزّة منذ أسلم عمر', 1.2), 0, 6.5, -4)); },
  market(g){ const cols = [0x8f6a46, 0x7a3b2e, 0x4d5a6b, 0xb98a5a];
    for(let i=0;i<8;i++){ const a = i/8*Math.PI*2; const t = tent(2.2, M(cols[i%4])); t.position.set(Math.cos(a)*8, 0, Math.sin(a)*8); t.lookAt(0,0,0); g.add(t); g.add(crowd(4, 1.4, Math.cos(a)*5, Math.sin(a)*5)); }
    for(let i=0;i<3;i++) g.add(at(camel(), -10+i*3, 0, -11));
    const o = orb(0.85); o.position.set(0,1.5,0); g.add(o); g.add(crowd(6, 2.2, 0, 0, true)); g.add(at(textSprite('عكاظ · ذو المجاز · مجنّة', 1.1), 0, 5, 0)); },
  virtues(g){ g.add(at(cyl(2.4,2.6,0.6,MAT.white,24),0,0.3,0), at(cyl(1.8,1.8,0.05,MAT.water,24),0,0.62,0), at(cyl(0.2,0.3,1.4,MAT.white,10),0,1,0));
    ['الصدق','الأمانة','الرحمة','الحلم','الكرم','التواضع','الحياء','الشجاعة'].forEach((w,i) => { const a = i/8*Math.PI*2; const s = textSprite(w, 1.1); s.position.set(Math.cos(a)*7, 2.4, Math.sin(a)*7); s.userData.bobY = 2.4; g.add(s); spinners.push({o:s, floatY:i}); g.add(at(palm(4.5), Math.cos(a)*10, 0, Math.sin(a)*10)); });
    const o = orb(1); o.position.set(0,3,0); g.add(o); }
};

/* ---------- stations ---------- */
const gates = [];
const archShape = (() => { const s = new THREE.Shape(); s.moveTo(-2.2,0); s.lineTo(-2.2,3.4); s.quadraticCurveTo(-2.2,5.2,0,6.2); s.quadraticCurveTo(2.2,5.2,2.2,3.4); s.lineTo(2.2,0); s.lineTo(1.6,0); s.lineTo(1.6,3.3); s.quadraticCurveTo(1.6,4.6,0,5.4); s.quadraticCurveTo(-1.6,4.6,-1.6,3.3); s.lineTo(-1.6,0); return s; })();
const archGeo = new THREE.ExtrudeGeometry(archShape, {depth:0.5, bevelEnabled:true, bevelSize:0.05, bevelThickness:0.05, bevelSegments:1});
const eraCol = Object.fromEntries(D.eras.map(e => [e.id, new THREE.Color(e.color)]));
const tOf = [];
ST.forEach((s, i) => {
  // param on curve nearest to station point
  let best = 0, bd = 1e9; for(let k=0;k<=400;k++){ const t = k/400, p = curve.getPointAt(t); const d = (p.x-P[i].x)**2 + (p.z-P[i].z)**2; if(d<bd){ bd = d; best = t; } } tOf.push(best);
  const tg = curve.getTangentAt(best), side = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
  const sideSign = i % 2 ? 1 : -1;
  // gate
  const gate = new THREE.Group();
  const arch = new THREE.Mesh(archGeo, new THREE.MeshStandardMaterial({color:0xf3e6cc, roughness:0.6, emissive:eraCol[s.era], emissiveIntensity:0.15})); arch.castShadow = true; arch.position.z = -0.25; gate.add(arch);
  const num = textSprite(ar(i+1), 1.1, '#2a1606'); num.position.set(0, 5.2, 0.4); gate.add(num);
  const lamp = orb(0.45, 0xffd38a, true); lamp.position.set(0, 3.9, 0); lamp.visible = done.has(s.id); gate.add(lamp);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.9, 48), new THREE.MeshBasicMaterial({color:eraCol[s.era], transparent:true, opacity:0.55, depthWrite:false}));
  ring.rotation.x = -Math.PI/2; ring.position.y = 0.12; gate.add(ring);
  const title = textSprite(s.title, 0.9); title.position.set(0, 7.4, 0); gate.add(title);
  gate.position.copy(P[i]); gate.lookAt(P[i].x + tg.x, P[i].y, P[i].z + tg.z); gate.rotateY(Math.PI);
  scene.add(gate);
  // diorama
  const g = new THREE.Group(); (SC[s.scene] || SC.house)(g);
  const c = P[i].clone().addScaledVector(side, sideSign*18); c.y = hAt(c.x, c.z);
  g.position.copy(c); g.lookAt(P[i].x, c.y, P[i].z); scene.add(g);
  // pad under diorama
  const pad = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshStandardMaterial({color:0xe7c48e, roughness:1}));
  pad.rotation.x = -Math.PI/2; pad.position.set(c.x, c.y+0.03, c.z); pad.receiveShadow = true; scene.add(pad);
  gates.push({gate, lamp, ring, pos:P[i], dio:c});
});
// flatten terrain under dioramas (they are off-path) — raise vertices to pad height smoothly
{ const p = groundGeo.attributes.position;
  for(let i=0;i<p.count;i++){ const x = p.getX(i), z = p.getZ(i);
    for(const g of gates){ const d = Math.hypot(x-g.dio.x, z-g.dio.z); if(d < 18){ const k = Math.max(0, Math.min(1, (d-13)/5)); p.setY(i, g.dio.y*(1-k) + p.getY(i)*k); } } }
  p.needsUpdate = true; groundGeo.computeVertexNormals(); }

/* backdrop mountains & scattered palms/rocks */
for(let i=0;i<70;i++){ const z = 20 - Math.random()*(N*SP+60), side = Math.random()<0.5 ? -1 : 1; const m = mountain(10+Math.random()*16, 12+Math.random()*22, MAT.rock, 7);
  m.position.set(side*(75+Math.random()*40), 0, z); scene.add(m); }
for(let i=0;i<140;i++){ const z = 10 - Math.random()*(N*SP+20); const x = pathX(z) + (Math.random()<0.5?-1:1)*(6+Math.random()*30);
  if(gates.some(g => Math.hypot(x-g.dio.x, z-g.dio.z) < 16)) continue;
  const medina = -z/SP > 17.5; const o = medina && Math.random()<0.6 ? palm(3.5+Math.random()*3) : (() => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4+Math.random()*0.9), MAT.rock); r.castShadow = true; const g = new THREE.Group(); g.add(r); return g; })();
  o.position.set(x, hAt(x,z), z); scene.add(o); }

/* motes of light to collect along the road */
const moteGeo = new THREE.OctahedronGeometry(0.28);
const moteMat = new THREE.MeshBasicMaterial({color:0xfff0b8, fog:false});
const moteList = [];
for(let k=0;k<N*4;k++){ const t = 0.03 + k/(N*4)*0.94; if(taken.has(k)) continue;
  const p = curve.getPointAt(t), tg = curve.getTangentAt(t), side = new THREE.Vector3(-tg.z,0,tg.x).normalize().multiplyScalar(Math.sin(k*1.7)*1.4);
  const m = new THREE.Mesh(moteGeo, moteMat); m.position.set(p.x+side.x, hAt(p.x+side.x, p.z+side.z)+1.1, p.z+side.z); m.userData.k = k;
  const h = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:0xffe09a, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false})); h.scale.setScalar(1.6); m.add(h);
  scene.add(m); moteList.push(m); }

/* ---------- player: a faceless hooded traveler with a staff ---------- */
const player = new THREE.Group();
{ const robe = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 14), M(0x3f6f73)); robe.position.y = 0.8; robe.castShadow = true;
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), M(0x2f5559)); hood.position.y = 1.72; hood.castShadow = true;
  const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 16), M(0xd9a441)); shawl.rotation.x = Math.PI/2; shawl.position.y = 1.48;
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2, 6), MAT.wood); staff.position.set(0.45, 1, 0.15); staff.castShadow = true;
  const lan = orb(0.3, 0xffc46b, 'real'); lan.position.set(0.45, 2.05, 0.15);
  const bag = box(0.35,0.4,0.2,M(0x7a3b2e)); bag.position.set(0,1.1,-0.42);
  player.add(robe, hood, shawl, staff, lan, bag); player.userData.parts = {robe, hood, staff}; }
scene.add(player);
const startT = store.get('t', 0.012);
{ const p = curve.getPointAt(startT); player.position.set(p.x, hAt(p.x,p.z), p.z); }

/* ---------- input & camera ---------- */
let yaw = 0, pitch = 0.42, dist = 11;
const keys = {};
addEventListener('keydown', e => { if(e.target.tagName === 'INPUT') return; keys[e.key.toLowerCase()] = true;
  if(e.key === 'Enter' || e.key.toLowerCase() === 'e'){ if(!$('#enter').classList.contains('hidden') && !panelOpen) openPanel(near); }
  if(e.key === 'Escape'){ closePanel(); $('#index').classList.add('hidden'); } });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
let drag = null, moved = 0;
canvas.addEventListener('pointerdown', e => { drag = {x:e.clientX, y:e.clientY}; moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if(!drag) return; const dx = e.clientX-drag.x, dy = e.clientY-drag.y; moved += Math.abs(dx)+Math.abs(dy);
  yaw -= dx*0.006; pitch = Math.min(1.2, Math.max(0.12, pitch + dy*0.004)); drag = {x:e.clientX, y:e.clientY}; });
canvas.addEventListener('pointerup', e => { if(drag && moved < 8) clickMove(e); drag = null; });
canvas.addEventListener('wheel', e => { dist = Math.min(26, Math.max(5, dist + e.deltaY*0.01)); }, {passive:true});
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let goal = null, follow = null; // follow = {t, target}
function clickMove(e){ ndc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(ground)[0]; if(hit){ goal = hit.point.clone(); follow = null; } }

function nearestT(){ let best = 0, bd = 1e9; for(let k=0;k<=600;k++){ const t = k/600, p = curve.getPointAt(t); const d = (p.x-player.position.x)**2 + (p.z-player.position.z)**2; if(d<bd){ bd = d; best = t; } } return best; }
function walkTo(i){ i = Math.max(0, Math.min(N-1, i)); follow = {t:nearestT(), target:tOf[i], i}; goal = null; closePanel(); }

/* ---------- audio: soft generated wind + chimes (no music) ---------- */
let AC = null, windGain = null, soundOn = store.get('sound', true);
function initAudio(){ if(AC) return; try{ AC = new (window.AudioContext || window.webkitAudioContext)();
  const len = AC.sampleRate*3, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); let last = 0;
  for(let i=0;i<len;i++){ last = (last + 0.02*(Math.random()*2-1)) / 1.02; d[i] = last*3.5; }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
  windGain = AC.createGain(); windGain.gain.value = soundOn ? 0.18 : 0; src.connect(f).connect(windGain).connect(AC.destination); src.start();
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg).connect(f.frequency); lfo.start();
}catch(e){ AC = null; } }
function chime(freqs=[880, 1320], vol=0.08){ if(!AC || !soundOn) return; const t = AC.currentTime;
  freqs.forEach((fq, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = fq;
    g.gain.setValueAtTime(0, t+i*0.08); g.gain.linearRampToValueAtTime(vol, t+i*0.08+0.01); g.gain.exponentialRampToValueAtTime(0.0001, t+i*0.08+1.2);
    o.connect(g).connect(AC.destination); o.start(t+i*0.08); o.stop(t+i*0.08+1.3); }); }

/* ---------- UI ---------- */
let near = -1, panelOpen = false, curSt = 0, curTab = 'story';
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200); };
function setMode(m){ mode = m; store.set('mode', m); $('#mKid').setAttribute('aria-pressed', m==='kid'); $('#mAdult').setAttribute('aria-pressed', m==='adult');
  $('#modeBtn').textContent = m==='kid' ? 'للصغار' : 'للكبار'; if(panelOpen) renderTab(curTab); }
$('#mKid').onclick = () => setMode('kid'); $('#mAdult').onclick = () => setMode('adult');
$('#modeBtn').onclick = () => setMode(mode==='kid' ? 'adult' : 'kid');
setMode(mode);
function updScore(){ $('#sStars').textContent = ar(done.size); $('#sMotes').textContent = ar(motes); $('#bar i').style.width = (done.size/N*100) + '%'; }
updScore();
$('#snd').onclick = () => { soundOn = !soundOn; store.set('sound', soundOn); initAudio(); if(windGain) windGain.gain.value = soundOn ? 0.18 : 0;
  $('#snd').textContent = 'الصوت: ' + (soundOn ? 'يعمل' : 'مطفأ'); $('#snd').setAttribute('aria-pressed', soundOn); };
$('#snd').textContent = 'الصوت: ' + (soundOn ? 'يعمل' : 'مطفأ');
$('#enter').onclick = () => openPanel(near);
$('#close').onclick = closePanel;
$('#next').onclick = () => { const t = nearestT(); const i = near >= 0 ? near + 1 : tOf.findIndex(x => x > t + 0.001); walkTo(i < 0 ? N-1 : i); };
$('#prev').onclick = () => { const t = nearestT(); let i = -1; tOf.forEach((x, k) => { if(x < t - 0.001) i = k; }); if(near >= 0) i = near - 1; walkTo(Math.max(0, i)); };
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => renderTab(b.dataset.t));
function openPanel(i){ if(i < 0) return; curSt = i; panelOpen = true; const s = ST[i];
  $('#pNum').textContent = 'المحطة ' + ar(i+1) + ' من ' + ar(N); $('#pWhen').textContent = s.when; $('#pPages').textContent = 'الرحيق المختوم ' + s.pages;
  $('#pTitle').textContent = s.title; $('#panel').classList.add('open'); renderTab('story'); chime([660, 990], 0.05); }
function closePanel(){ panelOpen = false; $('#panel').classList.remove('open'); }
const LIGHT_NOTE = '<p class="light-note">في المشهد: النور الذهبي رمزٌ للنبي ﷺ، والأنوار الصغيرة رمز للخلفاء الراشدين وآل البيت، ولا يُصوَّرون. الهيئات بلا وجوه تمثّل سائر الناس.</p>';
function renderTab(t){ curTab = t; const s = ST[curSt], pb = $('#pb');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  pb.className = mode === 'kid' ? 'kid' : '';
  let h = '';
  if(t === 'story'){
    h = `<p class="story">${esc(mode==='kid' ? s.kid : s.adult)}</p><blockquote>${esc(s.quote.t)}<cite>${esc(s.quote.s)}</cite></blockquote>`;
    if(s.people.length) h += `<div class="people">${s.people.map(p => `<div><b>${esc(p.n)}</b>${esc(p.d)}<div class="src">${esc(p.s)}</div></div>`).join('')}</div>`;
    h += LIGHT_NOTE + `<div class="navrow"><button data-go="quiz" class="gold">إلى الاختبار</button></div>`;
  } else if(t === 'facts'){
    h = `<ul class="facts">${s.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul><p class="src">المصدر: الرحيق المختوم، صفي الرحمن المباركفوري، ${esc(s.pages)}</p>`;
  } else if(t === 'lesson'){
    h = `<div class="lesson"><p>${esc(s.lesson.t)}</p><div class="src">${esc(s.lesson.s)}</div></div>`;
    if(s.people.length) h += `<h3 style="margin-top:16px">من «رجال حول الرسول»</h3><div class="people">${s.people.map(p => `<div><b>${esc(p.n)}</b>${esc(p.d)}<div class="src">${esc(p.s)}</div></div>`).join('')}</div>`;
  } else {
    h = s.quiz.map((q, qi) => `<div class="q" data-q="${qi}"><h3>${ar(qi+1)}. ${esc(q[0])}</h3>${q[1].map((o, oi) => [o, oi]).sort(() => Math.random() - 0.5).map(([o, oi]) => `<button data-o="${oi}">${esc(o)}</button>`).join('')}</div>`).join('');
    if(done.has(s.id)) h += `<div class="won">أنرتَ هذه المحطة ★ — <button data-go="next" class="gold">المحطة التالية</button></div>`;
  }
  pb.innerHTML = h; pb.scrollTop = 0;
  pb.querySelectorAll('[data-go]').forEach(b => b.onclick = () => b.dataset.go === 'next' ? walkTo(curSt + 1) : renderTab(b.dataset.go));
  if(t === 'quiz'){ const right = new Set();
    pb.querySelectorAll('.q').forEach(qd => { const qi = +qd.dataset.q, q = s.quiz[qi];
      qd.querySelectorAll('button').forEach(b => b.onclick = () => { const ok = +b.dataset.o === q[2];
        b.classList.add(ok ? 'right' : 'wrong'); if(ok){ right.add(qi); qd.querySelectorAll('button').forEach(x => x.disabled = true); chime([880,1320,1760],0.06); } else chime([220],0.05);
        if(right.size === s.quiz.length && !done.has(s.id)) win(curSt); }); }); }
}
function win(i){ const s = ST[i]; done.add(s.id); store.set('done', [...done]); gates[i].lamp.visible = true; updScore(); toast('★ أنرتَ محطة: ' + s.title); chime([660,880,1320,1760],0.07);
  setTimeout(() => renderTab('quiz'), 500); if(done.size === N) setTimeout(() => { toast('أتممتَ الرحلة كلها! جرّب تحدّي الترتيب'); openOrder(); }, 1500); }

/* index */
function renderIndex(){ let h = '', lastEra = '';
  ST.forEach((s, i) => { if(s.era !== lastEra){ lastEra = s.era; const e = D.eras.find(e => e.id === s.era); h += `<div class="eh" style="color:${e.color}">${esc(e.name)}</div>`; }
    h += `<button data-i="${i}" class="${done.has(s.id)?'done':''}"><span class="num">${ar(i+1)}</span><span>${esc(s.title)}<br><small class="src">${esc(s.pages)}</small></span></button>`; });
  h += `<div class="eh">تحدّيات</div><button id="ordBtn"><span class="num">⇅</span><span>تحدّي ترتيب الأحداث</span></button>`;
  $('#idxGrid').innerHTML = h; $('#idxGrid').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { $('#index').classList.add('hidden'); teleport(+b.dataset.i); });
  $('#ordBtn').onclick = () => { $('#index').classList.add('hidden'); openOrder(); }; }
$('#idx').onclick = () => { renderIndex(); $('#index').classList.remove('hidden'); };
$('#idxClose').onclick = () => $('#index').classList.add('hidden');
function teleport(i){ closePanel(); const t = Math.max(0, tOf[i] - 0.006), p = curve.getPointAt(t); player.position.set(p.x, hAt(p.x,p.z), p.z); goal = null; follow = {t, target:tOf[i], i}; }

/* order challenge */
let order = [];
function openOrder(){ const idx = [...Array(N).keys()].sort(() => Math.random()-0.5).slice(0, 6); order = idx.slice().sort(() => Math.random()-0.5); drawOrder(); $('#oMsg').textContent = ''; $('#order').classList.remove('hidden'); }
function drawOrder(cls){ $('#olist').innerHTML = order.map((i, k) => `<li class="${cls ? cls[k] : ''}"><span>${esc(ST[i].title)}</span><button data-u="${k}" aria-label="أعلى">▲</button><button data-d="${k}" aria-label="أسفل">▼</button></li>`).join('');
  $('#olist').querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const k = +b.dataset.u; if(k > 0){ [order[k-1], order[k]] = [order[k], order[k-1]]; drawOrder(); } });
  $('#olist').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const k = +b.dataset.d; if(k < order.length-1){ [order[k+1], order[k]] = [order[k], order[k+1]]; drawOrder(); } }); }
$('#oCheck').onclick = () => { const sorted = order.slice().sort((a,b) => a-b); const cls = order.map((v,k) => v === sorted[k] ? 'ok' : 'no'); drawOrder(cls);
  const ok = cls.every(c => c === 'ok'); $('#oMsg').textContent = ok ? 'أحسنت! الترتيب صحيح كما في الرحيق المختوم.' : 'بعض الأحداث في غير موضعها — جرّب تحريكها.'; if(ok){ chime([660,880,1320,1760],0.07); motes += 5; store.set('motes', motes); updScore(); } };
$('#oNew').onclick = openOrder; $('#oClose').onclick = () => $('#order').classList.add('hidden');

/* ---------- loop ---------- */
const clock = new THREE.Clock(); let capture = false, frame = 0, walkPh = 0, started = false, lastSave = 0, hintShown = 0;
let viewOff = 0; const lookWant = new THREE.Vector3(), lookCur = new THREE.Vector3();
const fwd = new THREE.Vector3(), rgt = new THREE.Vector3(), mv = new THREE.Vector3();
setLook(ST[0].era, true);
function tick(){
  const dt = capture ? 0.05 : Math.min(0.05, clock.getDelta()), T = clock.elapsedTime;
  // movement
  mv.set(0,0,0);
  if(started && !panelOpen){
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); rgt.set(-fwd.z, 0, fwd.x);
    if(keys['w'] || keys['arrowup']) mv.add(fwd); if(keys['s'] || keys['arrowdown']) mv.sub(fwd);
    if(keys['a'] || keys['arrowleft']) mv.sub(rgt); if(keys['d'] || keys['arrowright']) mv.add(rgt);
    if(mv.lengthSq() > 0){ goal = null; follow = null; mv.normalize().multiplyScalar(9*dt); }
    else if(follow){ const dir = Math.sign(follow.target - follow.t); const step = 15*dt/CL; follow.t += dir*step;
      if((dir > 0 && follow.t >= follow.target) || (dir <= 0 && follow.t <= follow.target)){ follow.t = follow.target; const i = follow.i; follow = null; if(i !== undefined) setTimeout(() => openPanel(i), 250); }
      const p = curve.getPointAt(Math.min(1, Math.max(0, follow ? follow.t : tOf[0]))); if(follow){ mv.set(p.x - player.position.x, 0, p.z - player.position.z); } }
    else if(goal){ mv.set(goal.x - player.position.x, 0, goal.z - player.position.z); const d = mv.length(); if(d < 0.3) goal = null; else mv.multiplyScalar(Math.min(1, 9*dt/d)); }
  }
  if(mv.lengthSq() > 1e-6){ player.position.x += mv.x; player.position.z += mv.z;
    const targetYaw = Math.atan2(mv.x, mv.z); let d = targetYaw - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d*Math.min(1, 10*dt);
    walkPh += dt*10; }
  player.position.z = Math.min(40, Math.max(-N*SP - 50, player.position.z)); player.position.x = Math.min(70, Math.max(-70, player.position.x));
  player.position.y = hAt(player.position.x, player.position.z) + Math.abs(Math.sin(walkPh))*0.08*(mv.lengthSq()>1e-6);
  player.userData.parts.robe.rotation.z = Math.sin(walkPh)*0.04*(mv.lengthSq()>1e-6);
  // camera: when auto-walking, ease the view behind the traveler
  if(follow || goal){ const want = player.rotation.y + Math.PI; let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d*Math.min(1, 2*dt); }
  let cy = yaw, cpi = pitch, cd = dist; lookWant.set(player.position.x, player.position.y + 1.6, player.position.z);
  let base = player.position, by = 1.6;
  if(panelOpen){ const g = gates[curSt]; const dx = player.position.x - g.dio.x, dz = player.position.z - g.dio.z;
    cy = Math.atan2(dx, dz) + 0.25; cpi = 0.5; cd = 23; base = g.dio; by = 2.5; lookWant.set(g.dio.x, g.dio.y + 3, g.dio.z); }
  lookCur.lerp(lookWant, Math.min(1, 4*dt));
  const cp = new THREE.Vector3(base.x + Math.sin(cy)*Math.cos(cpi)*cd, base.y + by + Math.sin(cpi)*cd, base.z + Math.cos(cy)*Math.cos(cpi)*cd);
  cp.y = Math.max(cp.y, hAt(cp.x, cp.z) + 1); camera.position.lerp(cp, Math.min(1, (panelOpen ? 4 : 6)*dt)); camera.lookAt(lookCur);
  const wantOff = !capture && panelOpen && innerWidth > 900 ? Math.min(560, innerWidth) / 2 : 0; viewOff += (wantOff - viewOff) * Math.min(1, 5*dt);
  if(viewOff > 0.5) camera.setViewOffset(innerWidth + viewOff*2, innerHeight, viewOff*2, 0, innerWidth, innerHeight); else camera.clearViewOffset();
  sun.position.set(player.position.x + 30, player.position.y + 50, player.position.z + 20); sun.target.position.copy(player.position);
  sky.position.copy(camera.position);
  // nearest station
  let ni = -1, nd = 1e9; gates.forEach((g, i) => { const d = Math.hypot(g.pos.x - player.position.x, g.pos.z - player.position.z); if(d < nd){ nd = d; ni = i; } });
  const eraIdx = ni; setLook(ST[eraIdx].era, false);
  $('#eraName').textContent = D.eras.find(e => e.id === ST[eraIdx].era).name + ' · المحطة ' + ar(eraIdx+1);
  $('#stName').textContent = ST[eraIdx].title;
  const wasNear = near; near = nd < 7 ? ni : -1;
  if(near !== wasNear){ $('#enter').classList.toggle('hidden', near < 0); if(near >= 0){ $('#enter').textContent = 'ادخل: ' + ST[near].title; chime([1320], 0.03); } }
  if(started && hintShown < 1 && T > 9){ $('#hint').style.opacity = 0; hintShown = 1; }
  // motes
  for(let k = moteList.length-1; k >= 0; k--){ const m = moteList[k]; m.rotation.y += dt*2; m.position.y += Math.sin(T*2 + k)*0.004;
    if(Math.hypot(m.position.x - player.position.x, m.position.z - player.position.z) < 1.4){ scene.remove(m); moteList.splice(k,1); taken.add(m.userData.k); motes++; store.set('motes', motes); store.set('taken', [...taken]); updScore(); chime([1760, 2349], 0.035); } }
  // animations
  pulses.forEach(o => { o.userData.pulse += dt; o.children[1].scale.setScalar(o.userData.base*(1 + Math.sin(o.userData.pulse*2)*0.07)); });
  if((frame++ & 7) === 0){ const ranked = lightOrbs.filter(o => o.visible && o.parent && (o.parent.visible !== false)).map(o => { o.getWorldPosition(_wp); return [o, _wp.distanceToSquared(player.position), _wp.clone()]; }).sort((a,b) => a[1]-b[1]);
    pool.forEach((l, k) => { const r = ranked[k]; if(r && r[1] < 50*50){ l.position.copy(r[2]); l.color.copy(r[0].userData.light.color); l.intensity = 22*r[0].userData.light.size; l.distance = 16*r[0].userData.light.size + 4; } else l.intensity = 0; }); }
  gates.forEach(g => { g.ring.material.opacity = 0.35 + Math.sin(T*2)*0.2; });
  spinners.forEach(s => { if(s.rot) s.o.rotation.z += dt*s.rot; if(s.bob){ s.o.position.y = Math.sin(T*1.3 + s.o.userData.bob)*0.15; s.o.rotation.z = Math.sin(T + s.o.userData.bob)*0.04; } if(s.floatY !== undefined) s.o.position.y = s.o.userData.bobY + Math.sin(T*1.5 + s.floatY)*0.3; });
  flyers.forEach(f => { if(f.isGroup) f.children.forEach(b => { const u = b.userData; u.a += dt*u.s; b.position.set(Math.cos(u.a)*u.r, u.y + Math.sin(u.a*3)*0.4, Math.sin(u.a)*u.r); b.rotation.y = -u.a; });
    else if(f.userData.fly){ const u = f.userData.fly; u.t = (u.t + dt*0.18) % 1; f.position.set(u.x*u.t, 1.2 + Math.sin(u.t*Math.PI)*4, u.z*u.t); } });
  risers.forEach(o => { o.position.y = 2 + (Math.sin(T*0.25)*0.5+0.5)*3; });
  if(started && T - lastSave > 3){ lastSave = T; store.set('t', nearestT()); }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(tick);
addEventListener('resize', () => { camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* start */
const go = $('#go'); go.disabled = false; $('#load').textContent = done.size ? `تابِع رحلتك: أنرت ${ar(done.size)} من ${ar(N)} محطة` : 'العالم جاهز';
go.onclick = () => { initAudio(); $('#start').classList.add('hidden'); $('#hud').classList.remove('hidden'); started = true; };

/* capture mode (used to render slide art for the PowerPoint decks): open with #shots on the local save server */
if(location.hash === '#shots'){ (async () => { capture = true; started = true; renderer.setAnimationLoop(null); renderer.setPixelRatio(1); renderer.setSize(1600, 900, false);
  camera.aspect = 16/9; camera.updateProjectionMatrix(); $('#start').classList.add('hidden');
  for(let i=0;i<N;i++){ const p = P[i]; player.position.set(p.x, hAt(p.x,p.z), p.z); curSt = i; panelOpen = true; setLook(ST[i].era, true);
    camera.position.set(gates[i].dio.x, 40, gates[i].dio.z + 30); for(let k=0;k<160;k++) tick();
    const url = canvas.toDataURL('image/jpeg', 0.9); await fetch('/save?name=st' + String(i+1).padStart(2,'0') + '.jpg', {method:'POST', body:url}); }
  document.title = 'SHOTS DONE'; })(); }
}
