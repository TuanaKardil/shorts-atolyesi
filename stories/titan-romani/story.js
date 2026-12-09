// Titan Romanı (Valuable Minds 006) — fourteen years before Titanic sank, Morgan Robertson's novel described the Titan.
// Facts and sources: SCRIPT.md. Fast cutting (a new picture every ~1.3 s), people in every shot, an ambience bed per place.
// Sets (x): REAL night sea with Titanic and the iceberg (0) · STUDY, Robertson's room in 1898 (100) ·
//           FICTION, the novel's Titan at dusk (200) · HARBOR, the young sailor Robertson on a sunny pier (300).
// Light: REAL = cool moon (key, in frame) against warm portholes and deck lamps; STUDY = warm oil lamp on the desk (key,
// in frame) against a blue night window; FICTION = low orange sun against a violet sky; HARBOR = sun against blue sky.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade, D } from '/engine/src/paint.js';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';

export const NAME = 'titan-romani';
export const FPS = 30;
export let DUR = 29;
export const CUES = [];
export const KANAL = 'valuable-minds';   // altyazı ve fontlar kanallar/valuable-minds/kanal.js'ten gelir

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
let C, W;
const cast = {}, sets = {}, dyn = {}, smokes = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Capsule|Icosahedron|Sphere/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function ctex(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
function box(g, sx, sy, sz, x, y, z, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); g.add(b); return b; }
function cyl(g, r0, r1, h, x, y, z, m, seg = 14) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); g.add(c); return c; }
function card(w, h, draw, pw = 512, basic = true) {
  const [c, g] = canvas(pw, Math.round(pw * h / w)); draw(g, c.width, c.height);
  const t = ctex(c), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : new THREE.MeshLambertMaterial({ map: t }));
  m.userData.canvas = c; m.userData.tex = t; return m;
}
const FONT = '"Lilita One", "Arial Black", sans-serif';

// ---------------------------------------------------------------- painted sky and sea
const PAN = { R: 90, y0: -8, H: 70 };
function skyTex(kind) {
  const Wc = 4096, Hc = 1024, [c, g] = canvas(Wc, Hc), R = rng(kind.length * 7);
  const Y = y => Hc * (1 - (y - PAN.y0) / PAN.H);
  const sky = g.createLinearGradient(0, 0, 0, Y(0));
  const pal = { night: ['#0e1440', '#22306e', '#3a4a8e'], dusk: ['#4a3a8a', '#c86a8a', '#ffb070'], day: ['#3a7ad8', '#7eb8f0', '#cfe6ff'] }[kind];
  sky.addColorStop(0, D(pal[0])); sky.addColorStop(.6, D(pal[1])); sky.addColorStop(1, D(pal[2]));
  g.fillStyle = sky; g.fillRect(0, 0, Wc, Y(0) + 2);
  if (kind === 'night') for (let i = 0; i < 500; i++) { g.fillStyle = D('#ffffff', .4 + R() * .6); g.fillRect(R() * Wc, R() * Y(4), 2 + R() * 2, 2 + R() * 2); }
  const cl = kind === 'night' ? '#5a6aa8' : kind === 'dusk' ? '#ffc8a8' : '#ffffff';
  for (let i = 0; i < 20; i++) { const x = R() * Wc, y = Y(6 + R() * 18); g.fillStyle = D(cl, kind === 'night' ? .35 : .8); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 46 - 90, y + Math.sin(k) * 10, 80 + R() * 40, 18 + R() * 10, 0, 0, 6.29); g.fill(); } }
  if (kind === 'day') { g.fillStyle = D('#7a8aa8'); g.beginPath(); g.moveTo(0, Y(0)); for (let x = 0; x <= Wc; x += 40) g.lineTo(x, Y(1.2 + 1.2 * Math.abs(Math.sin(x * .004)) + .5 * Math.sin(x * .021))); g.lineTo(Wc, Y(0)); g.fill(); }
  g.fillStyle = D({ night: '#141c48', dusk: '#5a3a6a', day: '#3a6aa8' }[kind]); g.fillRect(0, Y(0), Wc, Hc);
  return ctex(c);
}
function seaTex(kind) {
  const [c, g] = canvas(1024, 1024), R = rng(3);
  const base = { night: '#1a2a5e', dusk: '#6a4a7a', day: '#3a7ac0' }[kind], hi = { night: '#5a7ac8', dusk: '#ffb888', day: '#bfe2ff' }[kind];
  g.fillStyle = D(base); g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = D(hi, .7); g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 320; i++) { const x = R() * 1024, y = R() * 1024, w = 20 + R() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke(); }
  return ctex(c, [26, 26]);
}
function seaAndSky(g, kind, sunDir, sunCol, sunR) {
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(PAN.R, PAN.R, PAN.H, 96, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(kind), side: THREE.BackSide, fog: false }));
  pan.position.y = PAN.y0 + PAN.H / 2; pan.userData.noShadow = true; g.add(pan);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(PAN.R * 2, PAN.R * 2), new THREE.MeshLambertMaterial({ map: seaTex(kind) })); sea.rotation.x = -Math.PI / 2; g.add(sea);
  const k = (PAN.R - 3) / Math.hypot(sunDir.x, sunDir.z);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(sunR, 40), new THREE.MeshBasicMaterial({ color: sunCol, fog: false }));
  sun.position.set(-sunDir.x * k, Math.max(3, -sunDir.y * k), -sunDir.z * k); sun.lookAt(0, sun.position.y, 0); sun.userData.noShadow = true; g.add(sun);
  return { sea, sun };
}

// ---------------------------------------------------------------- an ocean liner (bow toward +x, deck at y 5.5)
function liner({ hull, upper = '#f4f0e8', funnel, funnelTop = '#1c1a22', funnels = 4, name, boats = 4 }) {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(-21, -3); sh.lineTo(15, -3.2); sh.quadraticCurveTo(21, -2.4, 23, 0); sh.quadraticCurveTo(21, 2.4, 15, 3.2); sh.lineTo(-21, 3); sh.quadraticCurveTo(-23.5, 0, -21, -3);
  const hg = new THREE.ExtrudeGeometry(sh, { depth: 5.5, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.translate(0, -1.2, 0);
  const hm = new THREE.Mesh(hg, flat(hull)); g.add(hm);
  const band = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 3.6, 0), flat(upper)); band.scale.set(1.005, 1, 1.01); g.add(band);
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(sh), painted(woodTex({ base: '#c89a64', plank: 40, rep: [6, 1] }))); deck.rotation.x = -Math.PI / 2; deck.position.y = 4.31; g.add(deck);
  // portholes: two rows of warm lit windows along both sides
  const ph = new THREE.InstancedMesh(new THREE.PlaneGeometry(.32, .32), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.2, 1.0), side: THREE.DoubleSide }), 240); let n = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (const s of [-1, 1]) for (const y of [1.6, 2.6]) for (let x = -18; x <= 16; x += 1.1) { if (n >= 240) break; const zz = s * (x > 14 ? 3.2 - (x - 14) * .35 : 3.21); Q.setFromAxisAngle(V(0, 1, 0), 0); M.compose(V(x, y, zz + s * .01), Q, V(1, 1, 1)); ph.setMatrixAt(n++, M); }
  ph.count = n; ph.userData.noShadow = true; g.add(ph);
  // superstructure: two white tiers with lit windows
  const up = flat(upper);
  box(g, 30, 1.8, 4.2, -2, 5.2, 0, up); box(g, 22, 1.6, 3.4, -3, 6.9, 0, up);
  const win = new THREE.MeshBasicMaterial({ color: HDR(2.8, 2.1, 1.1) });
  for (const s of [-1, 1]) for (let x = -16; x < 12.5; x += 1.4) { const w = box(g, .6, .5, .02, x, 5.3, s * 2.11, win); w.userData.noShadow = true; }
  // funnels, slanted back
  const fx = funnels === 4 ? [9, 3.5, -2, -7.5] : [7, 0, -7];
  fx.forEach(x => { const f = new THREE.Group(); f.position.set(x, 7.7, 0); f.rotation.z = .12; g.add(f); cyl(f, 1.0, 1.1, 5.4, 0, 2.7, 0, flat(funnel)); cyl(f, 1.02, 1.02, 1.1, 0, 5.0, 0, flat(funnelTop)); });
  // masts, the crow's nest on the foremast
  cyl(g, .12, .16, 13, 16, 10.8, 0, flat('#8a6a4a')); cyl(g, .12, .16, 12, -18, 10.3, 0, flat('#8a6a4a'));
  const nest = cyl(g, .55, .48, .9, 16, 12.6, 0, flat('#7a5a3a')); nest.userData.nest = true;
  // lifeboats on davits: too few of them
  const bx = boats === 4 ? [-12, -8, 2, 6] : [-10, 4];
  for (const s of [-1, 1]) for (const x of bx) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.45, 2.2, 4, 10), flat('#f6f2ea')); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, .7); b.position.set(x, 8.2, s * 1.9); g.add(b); }
  // railing
  const rail = flat('#f4f0e8');
  for (const s of [-1, 1]) { const r = box(g, 36, .05, .05, -3, 5.3, s * 3.05, rail); r.userData.noShadow = true; }
  // the name on both bows
  for (const s of [-1, 1]) { const nm = card(3.2, .8, (c, w, h) => { c.fillStyle = '#f2e6c8'; c.font = `${h * .8}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, w / 2, h * .55); }, 512); nm.position.set(12.5, 3.0, s * 3.23); nm.rotation.y = s > 0 ? 0 : Math.PI; g.add(nm); }
  return g;
}
function iceberg(seed = 1) {
  const geo = new THREE.IcosahedronGeometry(6, 3), p = geo.attributes.position, R = rng(seed);
  const k = [R() * 6, R() * 6, R() * 6];
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const n = 1 + .22 * Math.sin(v.x * .9 + k[0]) * Math.cos(v.z * .8 + k[1]) + .12 * Math.sin(v.y * 1.7 + k[2]); v.multiplyScalar(n); v.y = v.y > 0 ? v.y * 1.5 : v.y * .3; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#eaf6ff', emissive: '#2a4a70', flatShading: true }));
}

// ---------------------------------------------------------------- REAL night sea (x = 0)
const MOON = V(-.45, -.35, .82).normalize();     // the moon hangs ahead-left of the camera in the wide shots
function buildReal(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ss = seaAndSky(g, 'night', MOON, HDR(2.6, 2.6, 2.4), 3.2); dyn.realSea = ss.sea;
  const ship = liner({ hull: '#1c2238', funnel: '#e0a048', name: 'TITANIC', funnels: 4, boats: 4 }); g.add(ship); dyn.titanic = ship;
  const ice = iceberg(4); ice.position.set(27, -1, 8.5); g.add(ice); dyn.ice = ice;
  // two lifeboats on the water, rowing away
  dyn.boats = [];
  for (const [x, z] of [[6, 11], [-4, 13]]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.7, 2.6, 4, 10), flat('#f2eee6')); b.rotation.z = Math.PI / 2; b.scale.set(1, .55, 1); b.position.set(x, .15, z); g.add(b); dyn.boats.push(b); }
  const L = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#7a8ad8', '#1a2050', 1.4); L.add(hemi);
  const moon = new THREE.DirectionalLight('#d8e4ff', 2.0); moon.position.copy(MOON.clone().multiplyScalar(-40)); moon.target.position.set(4, 4, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .05;
  L.add(moon); L.add(moon.target);
  for (const [x, y, z] of [[17, 6.8, 0], [10, 6.6, 2.4], [0, 6.6, 2.4], [16, 13.6, 0]]) { const p = new THREE.PointLight('#ffc070', 5, 0, 1); p.position.set(x, y, z); L.add(p); }
  scene.add(L); sets.real = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- STUDY, 1898 (x = 100)
function buildStudy(scene) {
  const g = new THREE.Group(); g.position.x = 100; scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), painted(woodTex({ base: '#9a6a44', plank: 48, rep: [3, 3] }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  // wallpaper: cool green-blue with cream stripes and small fleurs (light fills, thin dark outlines)
  const wp = (() => { const [c, x] = canvas(256, 256); x.fillStyle = D('#5a7a9a'); x.fillRect(0, 0, 256, 256); x.fillStyle = D('#8aa6c0'); for (let i = 0; i < 4; i++) x.fillRect(i * 64 + 26, 0, 12, 256);
    x.strokeStyle = D('#3a4a6a'); x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.fillStyle = D('#c8d8e8'); x.beginPath(); x.arc(i * 64 + 58, 64 + (i % 2) * 96, 9, 0, 6.29); x.fill(); x.stroke(); } return ctex(c, [6, 2]); })();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), painted(wp)); back.position.set(0, 1.7, -2.4); g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), painted(wp)); side.position.set(-3.4, 1.7, 1); side.rotation.y = Math.PI / 2; g.add(side);
  box(g, 8, .25, .06, 0, .12, -2.37, flat('#6a4a34')); box(g, 8, .12, .08, 0, 2.6, -2.36, flat('#d8c8a8'));
  // night window with a cool blue city glow, framed proud of the wall
  const win = card(1.3, 1.5, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a2460'); gr.addColorStop(1, '#4a5aa8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const R = rng(2); c.fillStyle = '#2a2a5a'; for (let i = 0; i < 8; i++) { const bw = 30 + R() * 50, bh = 80 + R() * 200, x = i * 70 - 20; c.fillRect(x, h - bh, bw, bh); c.fillStyle = '#ffd88a'; for (let k = 0; k < 6; k++) c.fillRect(x + 6 + R() * (bw - 14), h - bh + 10 + R() * (bh - 20), 6, 8); c.fillStyle = '#2a2a5a'; }
    c.fillStyle = '#f4f0e0'; c.beginPath(); c.arc(w * .75, h * .2, 22, 0, 6.29); c.fill(); }, 384);
  win.position.set(-1.9, 1.75, -2.36); g.add(win);
  const fr = flat('#f2e8d4'); box(g, 1.46, .08, .1, -1.9, 2.53, -2.34, fr); box(g, 1.46, .08, .1, -1.9, .97, -2.34, fr); box(g, .08, 1.6, .1, -2.63, 1.75, -2.34, fr); box(g, .08, 1.6, .1, -1.17, 1.75, -2.34, fr); box(g, .05, 1.5, .08, -1.9, 1.75, -2.33, fr);
  // the desk with the oil lamp (the key light, in frame), papers, two books, a pen
  const dk = new THREE.Group(); dk.position.set(.6, 0, -1.3); g.add(dk);
  const wood = flat('#7a4a30'); box(dk, 2.0, .08, .9, 0, .82, 0, wood); for (const x of [-.92, .92]) for (const z of [-.38, .38]) box(dk, .07, .82, .07, x, .41, z, flat('#5a3424'));
  const lamp = new THREE.Group(); lamp.position.set(.7, .86, -.2); dk.add(lamp);
  cyl(lamp, .1, .13, .16, 0, .08, 0, flat('#c89a3a')); const chim = cyl(lamp, .05, .06, .3, 0, .31, 0, new THREE.MeshLambertMaterial({ color: '#f8eedc', transparent: true, opacity: .45, depthWrite: false })); chim.userData.noShadow = true;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(5, 3, 1.1) })); flame.scale.y = 2; flame.position.y = .26; flame.userData.noShadow = true; lamp.add(flame); dyn.flame = flame;
  // papers (the manuscript; lines grow while he writes)
  const page = card(.42, .56, () => {}, 384, false); page.rotation.x = -Math.PI / 2; page.rotation.z = .15; page.position.set(-.15, .865, .05); dk.add(page); dyn.page = page;
  // two books: Futility (1898) and The Wreck of the Titan (1912)
  const bookTex = (title, year, col) => card(.34, .48, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a1a2c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#f4e2b0'; c.textAlign = 'center'; c.font = `${w * .15}px ${FONT}`; title.split('\n').forEach((s, i) => c.fillText(s, w / 2, h * .3 + i * w * .17)); c.font = `${w * .13}px ${FONT}`; c.fillText(year, w / 2, h * .86); }, 384, false);
  dyn.book1 = new THREE.Group(); dk.add(dyn.book1); box(dyn.book1, .34, .05, .48, 0, .025, 0, flat('#8a2a2a')); const c1 = bookTex('FUTILITY', '1898', '#8a2a2a'); c1.rotation.x = -Math.PI / 2; c1.position.y = .052; dyn.book1.add(c1);
  dyn.book2 = new THREE.Group(); dk.add(dyn.book2); box(dyn.book2, .34, .05, .48, 0, .025, 0, flat('#2a4a7a')); const c2 = bookTex('THE WRECK\nOF THE\nTITAN', '1912', '#2a4a7a'); c2.rotation.x = -Math.PI / 2; c2.position.y = .052; dyn.book2.add(c2);
  dyn.book1.position.set(-.6, .86, .1); dyn.book2.position.set(.25, .86, .15);
  // stack of fresh copies on a side table (the 1898 printing)
  const st = new THREE.Group(); st.position.set(-1.6, 0, -1.2); g.add(st); box(st, .7, .7, .5, 0, .35, 0, flat('#6a4a34'));
  for (let i = 0; i < 7; i++) { const b = box(st, .34, .05, .48, (i % 2) * .03 - .015, .73 + i * .052, 0, flat(i % 2 ? '#8a2a2a' : '#9a3434')); b.rotation.y = (i % 3) * .05; }
  // wall calendar (1898 -> 1912) and a ship model on a shelf
  const cal = card(.5, .66, () => {}, 384); cal.position.set(1.9, 1.75, -2.35); g.add(cal); dyn.cal = cal; drawCal('1898');
  box(g, 1.3, .05, .3, -.2, 1.95, -2.25, flat('#6a4a34'));
  const model = liner({ hull: '#2a3a6a', funnel: '#c84a3a', funnels: 3, name: 'TITAN', boats: 2 }); model.scale.setScalar(.026); model.position.set(-.2, 2.0, -2.22); g.add(model);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7a8ac8', '#3a2a34', .9));
  const key = new THREE.PointLight('#ffc070', 7, 0, 1); key.position.set(101.3, 1.25, -1.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; L.add(key); dyn.studyKey = key;
  const blue = new THREE.PointLight('#6a8aff', 2.2, 5, 1.2); blue.position.set(98.1, 1.8, -1.8); L.add(blue);
  scene.add(L); sets.study = { g, L };
  shadows(g);
}
function drawCal(year) {
  const c = dyn.cal.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, w, h); x.fillStyle = '#b8342e'; x.fillRect(0, 0, w, h * .22); x.strokeStyle = '#2a1a2c'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
  x.fillStyle = '#f4ecd8'; x.textAlign = 'center'; x.font = `${h * .13}px ${FONT}`; x.fillText('APRIL', w / 2, h * .16);
  x.fillStyle = '#2a1a2c'; x.font = `${h * .3}px ${FONT}`; x.fillText(year, w / 2, h * .6);
  x.strokeStyle = '#8a7a6a'; x.lineWidth = 3; for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) x.strokeRect(w * .1 + k * w * .115, h * .7 + r * h * .08, w * .1, h * .065);
  dyn.cal.userData.tex.needsUpdate = true; dyn.calYear = year;
}
function drawPage(k) {
  const c = dyn.page.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = '#fbf4e2'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#3a2a4a'; x.lineWidth = 4; x.lineCap = 'round';
  const lines = 12, done = k * lines;
  for (let i = 0; i < lines; i++) { const f = Math.min(1, Math.max(0, done - i)); if (f <= 0) break; x.beginPath(); for (let s = 0; s <= 30 * f; s++) { const px = w * .1 + s / 30 * w * .8, py = h * .1 + i * h * .07 + Math.sin(s * 1.7 + i) * 3; s ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  if (dyn.crossed) { x.strokeStyle = '#b8342e'; x.lineWidth = 7; for (const i of [2, 3, 6]) { x.beginPath(); x.moveTo(w * .08, h * .1 + i * h * .07); x.lineTo(w * .9, h * .1 + i * h * .07 + 4); x.stroke(); } }
  dyn.page.userData.tex.needsUpdate = true;
}

// ---------------------------------------------------------------- FICTION, the novel's Titan at dusk (x = 200)
const SUN_F = V(-.7, -.12, .7).normalize();
function buildFiction(scene) {
  const g = new THREE.Group(); g.position.x = 200; scene.add(g);
  const ss = seaAndSky(g, 'dusk', SUN_F, HDR(3.4, 2.0, 1.0), 4); dyn.fictSea = ss.sea;
  const ship = liner({ hull: '#3a3a5a', upper: '#f2e6d2', funnel: '#c84a3a', funnels: 3, name: 'TITAN', boats: 2 }); g.add(ship); dyn.titan = ship;
  const ice = iceberg(9); ice.position.set(25, -1, 7.5); ice.material = ice.material.clone(); ice.material.emissive.set('#5a3a6a'); g.add(ice); dyn.fIce = ice;
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#a88ad8', '#4a2a4a', 1.5));
  const sun = new THREE.DirectionalLight('#ffb070', 3.0); sun.position.copy(V(200, 4, 0).addScaledVector(SUN_F, -40)); sun.target.position.set(204, 4, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
  L.add(sun); L.add(sun.target);
  for (const [x, y, z] of [[217, 6.6, 0], [210, 6.6, 2.4]]) { const p = new THREE.PointLight('#ffc070', 4, 0, 1); p.position.set(x, y, z); L.add(p); }
  scene.add(L); sets.fiction = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- HARBOR, a sunny pier (x = 300)
const SUN_H = V(-.5, -.6, -.62).normalize();
function buildHarbor(scene) {
  const g = new THREE.Group(); g.position.x = 300; scene.add(g);
  const ss = seaAndSky(g, 'day', SUN_H, HDR(3.4, 3.2, 2.8), 3); dyn.harSea = ss.sea; ss.sea.position.y = -.6;
  // the pier: planks on posts, a bollard, a coil of rope
  const pier = new THREE.Mesh(new THREE.BoxGeometry(5, .3, 24), painted(woodTex({ base: '#b08a5a', plank: 40, rep: [2, 6] }))); pier.position.set(0, -.15, 0); g.add(pier);
  for (let z = -11; z <= 11; z += 2.5) for (const x of [-2.3, 2.3]) cyl(g, .16, .16, 2.4, x, -1.2, z, flat('#6a4a34'));
  cyl(g, .18, .22, .5, 1.9, .25, 1.4, flat('#3a3a4a'));
  const coil = new THREE.Mesh(new THREE.TorusGeometry(.28, .07, 8, 20), flat('#c8a870')); coil.rotation.x = Math.PI / 2; coil.position.set(1.4, .07, 2.2); g.add(coil);
  // a sailing ship moored alongside: hull, mast, furled sail; the rope runs from the mast top to the sailors' hands
  const sail = new THREE.Group(); sail.position.set(-5.4, -.6, -1); g.add(sail);
  const hs = new THREE.Shape(); hs.moveTo(-6, -1.6); hs.lineTo(5, -1.6); hs.quadraticCurveTo(8, 0, 5, 1.6); hs.lineTo(-6, 1.6); hs.closePath();
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 2.4, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.rotateY(Math.PI / 2);
  sail.add(new THREE.Mesh(hg, flat('#5a3a2a')));
  cyl(sail, .12, .16, 10, 0, 6.6, 0, flat('#8a6a4a')); const yard = cyl(sail, .07, .07, 5, 0, 8.5, 0, flat('#8a6a4a')); yard.rotation.x = Math.PI / 2;
  const furl = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 4.2, 4, 10), flat('#f2ecdc')); furl.rotation.x = Math.PI / 2; furl.position.set(0, 8.25, 0); sail.add(furl);
  dyn.mastTop = V(294.6, 7.4, -1);
  const ropeM = new THREE.MeshLambertMaterial({ color: '#c8a870' });
  dyn.ropes = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 6), ropeM); scene.add(r); return r; });
  // the big liner steaming past in the bay
  const ship = liner({ hull: '#1c2238', funnel: '#e0a048', name: 'OCEANIC', funnels: 4, boats: 4 }); ship.position.set(-10, -.6, -40); g.add(ship); dyn.harLiner = ship;
  // the thought bubble: what if a giant liner meets an iceberg at night?
  dyn.bubble = card(1.5, 1.2, (c, w, h) => {
    c.fillStyle = '#fbf6ea'; c.strokeStyle = '#2a1a2c'; c.lineWidth = 10;
    const blob = [[.5, .45, .42, .34], [.22, .5, .2, .2], [.78, .5, .2, .2], [.5, .2, .25, .17], [.5, .72, .3, .17]];
    for (const [x, y, rx, ry] of blob) { c.beginPath(); c.ellipse(x * w, y * h, rx * w, ry * h, 0, 0, 6.29); c.fill(); c.stroke(); }
    c.fillStyle = '#fbf6ea'; for (const [x, y, rx, ry] of blob) { c.beginPath(); c.ellipse(x * w, y * h, rx * w - 6, ry * h - 6, 0, 0, 6.29); c.fill(); }
    c.save(); c.beginPath(); c.ellipse(w * .5, h * .45, w * .36, h * .3, 0, 0, 6.29); c.clip(); const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a2460'); gr.addColorStop(1, '#3a4a8a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#eaf6ff'; c.strokeStyle = '#2a1a2c'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * .58, h * .66); c.lineTo(w * .66, h * .32); c.lineTo(w * .72, h * .4); c.lineTo(w * .8, h * .66); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#1c2238'; c.beginPath(); c.moveTo(w * .18, h * .62); c.lineTo(w * .52, h * .62); c.lineTo(w * .48, h * .7); c.lineTo(w * .2, h * .7); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#e0a048'; for (let i = 0; i < 3; i++) { c.fillRect(w * (.25 + i * .07), h * .5, w * .035, h * .12); c.strokeRect(w * (.25 + i * .07), h * .5, w * .035, h * .12); }
    c.fillStyle = '#ffd070'; for (let i = 0; i < 6; i++) c.fillRect(w * (.23 + i * .045), h * .645, 6, 6); c.restore();
    c.fillStyle = '#fbf6ea'; c.lineWidth = 8; for (const [x, y, r] of [[.2, .92, .05], [.1, .98, .03]]) { c.beginPath(); c.arc(x * w, y * h, r * w, 0, 6.29); c.fill(); c.stroke(); }
  }, 512);
  dyn.bubble.layers.set(1); scene.add(dyn.bubble);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#bcd8ff', '#8a7a5a', 1.7));
  const sun = new THREE.DirectionalLight('#fff0d0', 3.2); sun.position.copy(V(300, 1, 0).addScaledVector(SUN_H, -40)); sun.target.position.set(300, 1, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 100 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  L.add(sun); L.add(sun.target);
  scene.add(L); sets.harbor = { g, L };
  shadows(g);
}
function ropeBetween(m, a, b) { m.position.copy(a).lerp(b, .5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); }

// ---------------------------------------------------------------- CAST
export const LOOK = {
  robertson: { cloth: '#5a3a4a', buttons: '#e8c45a', collar: true, mustache: true, hair: '#3a2a24', height: 1.76 },
  sailorR: { hat: 'policecap', hatColor: '#24345a', cloth: '#f2f2f6', pattern: 'stripes', mustache: true, hair: '#3a2a24', height: 1.74 },
  sailor2: { hat: 'flatcap', hatColor: '#8a3a3a', cloth: '#3a5a8a', hair: '#6a4a34', height: 1.8 },
  publisher: { hat: 'fedora', hatColor: '#4a3a3a', cloth: '#7a6a4a', buttons: '#e8c45a', pocket: true, hair: '#8a8a8a', mustache: true, height: 1.72 },
  lookout: { hat: 'policecap', hatColor: '#1c2440', cloth: '#2a3456', buttons: '#e8c45a', hair: '#6a4a34', height: 1.76 },
  officer: { hat: 'policecap', hatColor: '#1c2440', cloth: '#1c2440', buttons: '#e8c45a', mustache: true, hair: '#d8d8d8', height: 1.8 },
  lady: { hat: 'bun', hatColor: '#6a3a2a', body: 'robe', cloth: '#b8506a', trim: '#f2d8a0', height: 1.64, headW: 262, headH: 246 },
  gent: { hat: 'fedora', hatColor: '#2a2434', cloth: '#3a3a4a', buttons: '#c8c8d0', collar: true, height: 1.78 },
  captainF: { hat: 'policecap', hatColor: '#f2f0ea', cloth: '#1c2440', buttons: '#e8c45a', mustache: true, hair: '#f2f0ea', height: 1.8 },
  sailorF: { hat: 'flatcap', hatColor: '#3a5a8a', cloth: '#f2f2f6', pattern: 'stripes', hair: '#3a2a24', height: 1.74 },
  ladyF: { hat: 'bun', hatColor: '#3a2a24', body: 'robe', cloth: '#5a8a6a', trim: '#f2e6c8', height: 1.64, headW: 262, headH: 246 },
};

// ---------------------------------------------------------------- CAMERA (a new picture every ~1.3 s)
// Hold spots (world): lookout in the crow's nest (16, 12.15, 0); real foredeck (18, 4.31, z); study desk (100.6, 0, -1.3);
// Titan foredeck (216..219, 4.31, z); pier (300, 0, z).
function cameraPath() {
  const t = W;
  const keys = [
    // hook: the lookout spots the iceberg -> Titanic heading for it -> the writer at his desk -> the Titan in his novel
    { t: 0, pos: [13.2, 13.5, 2.6], look: [16.4, 13.1, -.2], fov: 46, creep: .6, drift: .04 },
    { t: t('Titanic') - .02, dur: .3, move: 'whip', pos: [40, 2.2, 24], look: [8, 6, 0], fov: 48, creep: .5 },
    { t: t('novel') - .02, dur: .3, move: 'whip', pos: [100.0, 1.5, .7], look: [100.5, 1.25, -1.7], fov: 46, creep: .6, drift: .04 },
    { t: t('giant') - .02, dur: .3, move: 'whip', pos: [236, 1.6, 26], look: [204, 7, 0], fov: 50, creep: .5 },
    { t: t('called') - .02, dur: .3, move: 'whip', pos: [219.2, 3.3, -10.5], look: [213.2, 3.5, -2.6], fov: 46, creep: .6, drift: .03 },
    // "Morgan Robertson published his story in 1898": the printing arrives; he holds his book; the calendar
    { t: t('Morgan') - .02, dur: .3, move: 'whip', pos: [99.4, 1.5, 1.6], look: [98.9, 1.2, -1.2], fov: 46, creep: .6, drift: .04 },
    { t: t('in') + .0, dur: .3, move: 'whip', pos: [101.2, 1.6, .2], look: [101.8, 1.6, -2.3], fov: 44, creep: .7, drift: .03 },
    // "You see, his fictional vessel struck an iceberg in the North Atlantic"
    { t: t('You') - .02, dur: .3, move: 'whip', pos: [216.0, 6.3, 2.4], look: [221, 5.6, .2], fov: 48, creep: .5, drift: .04 },
    { t: t('Atlantic') - .3, dur: .3, move: 'whip', pos: [244, 9, 22], look: [212, 4, 2], fov: 50, creep: .4 },
    // "and the disaster shared several recognizable features with the real Titanic tragedy of 1912" (checklist overlay)
    { t: t('disaster') - .02, dur: .3, move: 'whip', pos: [34, 5, 30], look: [8, 3, 4], fov: 54, creep: .4, drift: .05 },
    { t: t('real') - .02, dur: .3, move: 'whip', pos: [7.6, 2.0, 15.8], look: [6.1, 2.3, 11.0], fov: 46, creep: .5, drift: .04 },
    // "But the stories also differ in important ways": the two books; "versions of the novel changed over time"
    { t: t('But') - .02, dur: .3, move: 'whip', pos: [100.5, 1.85, -.1], look: [100.4, .9, -1.25], fov: 44, creep: .5, drift: .03 },
    { t: t('versions') - .02, dur: .3, move: 'whip', pos: [99.6, 1.55, .5], look: [100.8, 1.2, -1.6], fov: 46, creep: .6, drift: .04 },
    // "Robertson knew about ships": the young sailor on the pier; "imagined risks facing large ocean liners"
    { t: t('Robertson', 2) - .02, dur: .3, move: 'whip', pos: [302.6, 1.4, 4.4], look: [299.4, 1.6, .6], fov: 46, creep: .6, drift: .05 },
    { t: t('imagined') - .02, dur: .3, move: 'whip', pos: [301.2, 1.5, 3.2], look: [299.6, 2.0, -4], fov: 50, creep: .5, drift: .04 },
    // "The resemblance is remarkable": back to the crow's nest, the iceberg is close now
    { t: t('resemblance') - .02, dur: .3, move: 'whip', pos: [14.0, 13.4, -3.2], look: [17.6, 12.9, -.3], fov: 46, creep: .6, drift: .04 },
    // "It is not proof that a writer could see the future": Robertson closes his book; pull back
    { t: t('It') - .02, dur: .3, move: 'whip', pos: [100.0, 1.5, .6], look: [100.4, 1.2, -1.3], fov: 44, creep: .3 },
    { t: t('future') + .35, dur: 1.4, pos: [99.4, 1.8, 1.6], look: [100.3, 1.2, -1.3], fov: 46, creep: .2 },
  ];
  return new CamPath(keys, { fps: FPS });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .3) * FPS) / FPS;   // ends 0.3 s after the last word (docs/SES.md)
  const { scene } = ctx;
  scene.background = new THREE.Color('#141c48');
  buildReal(scene); buildStudy(scene); buildFiction(scene); buildHarbor(scene);
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  dyn.cam = cameraPath();
  drawPage(0);
  // spray when the Titan strikes; mist over the night sea; the gulls over the harbor; the lamp's smoke
  smokes.spray = new Smoke(scene, { color: '#f4f0ff', maxPoints: 300, H: ctx.H, additive: true });
  smokes.spray.wisps.push({ n: 160, size: .08, alpha: .9, speed: 1.1, on: t => t > W('struck') - .1 && t < W('Atlantic') + .5,
    path: (u, t, i) => { const a = i * 2.39996; return [223 + Math.cos(a) * u * 3, 4 + u * 5 * (1 - u) * 2, 3.5 + Math.sin(a) * u * 2.5]; } });
  smokes.mist = new Smoke(scene, { color: '#8a9ad8', maxPoints: 200, H: ctx.H });
  smokes.mist.wisps.push({ n: 90, size: 2.5, alpha: .12, speed: .05, on: t => true, path: (u, t, i) => [(i * 7.3 % 60) - 20 + u * 6, .6, (i * 4.1 % 40) - 5] });
  const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  smokes.gulls = new Smoke(scene, { color: '#ffffff', maxPoints: 40, H: ctx.H, additive: true });
  smokes.gulls.wisps.push({ n: 8, size: .25, alpha: .9, speed: .04, on: t => true, path: (u, t, i) => [296 + hash(i, 1) * 10 + Math.sin(u * 6 + i) * 3, 5 + hash(i, 2) * 4 + Math.sin(u * 20 + i) * .3, -8 - hash(i, 3) * 10] });
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  // hicaz score sections: whoosh[0] = first move, whoosh[1] = the comparison (sparse), whoosh[2] = the ending
  cue(W('Titanic') - .2, 'whoosh'); cue(W('disaster') - .2, 'whoosh'); cue(W('It') - .2, 'whoosh');
  cue(W('novel') - .25, 'rise', { dur: .3, gain: .6 }); cue(W('Robertson', 2) - .25, 'rise', { dur: .3, gain: .6 });
  cue(0, 'sfxlevel', { db: -8 });
  const amb = (name, a, b, extra = {}) => cue(a, 'amb', { name, dur: b - a, ...extra });
  amb('sea', 0, W('novel') + .1); amb('study', W('novel') - .1, W('giant') + .1, { gain: .7 }); amb('duskSea', W('giant') - .1, W('Morgan') + .1);
  amb('study', W('Morgan') - .1, W('You') + .1, { gain: .7 }); amb('duskSea', W('You') - .1, W('disaster') + .1);
  amb('sea', W('disaster') - .1, W('But') + .1); amb('study', W('But') - .1, W('Robertson', 2) + .1, { gain: .7 });
  amb('harbor', W('Robertson', 2) - .1, W('resemblance') + .1); amb('sea', W('resemblance') - .1, W('It') + .1); amb('study', W('It') - .1, DUR, { gain: .7 });
  cue(.05, 'bell', { gain: .8 }); cue(W('resemblance') + .05, 'bell', { gain: .7 });
  cue(W('novel') + .1, 'pen', { dur: .8 }); cue(W('Titan') - .3, 'horn', { gain: .7 });
  cue(W('published') - .05, 'stamp'); cue(W('struck') - .05, 'iceberg');
  for (const w of ['shared', 'several', 'recognizable', 'features']) cue(W(w) - .05, 'pop');
  cue(W('changed') - .1, 'paper'); cue(W('versions') + .2, 'pen', { dur: .7 });
  cue(W('large') - .4, 'horn'); cue(W('could') - .05, 'thud', { gain: .6 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { real: [.98, 1.0, 1.08], study: [1.08, 1.04, 1.0], fiction: [1.1, 1.02, 1.0], harbor: [1.04, 1.04, 1.04] };
const FACE = { real: [.97, .98, 1], study: [1, .98, .95], fiction: [1, .97, .95], harbor: [1, 1, 1] };
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;
  const x = cam.position.x;
  const set = x < 50 ? 'real' : x < 150 ? 'study' : x < 250 ? 'fiction' : 'harbor';
  for (const s of Object.keys(sets)) { sets[s].g.visible = s === set; sets[s].L.visible = s === set; }
  for (const c of Object.values(cast)) { c.hide(); c.mat.opacity = 1; c.mat.color.setRGB(1, 1, 1); }
  dyn.bubble.visible = false; dyn.ropes.forEach(r => r.visible = false);
  const tint = FACE[set].map((v, i) => v / GRADE[set][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const put = (name, p, opts, sc = 1, pitch = 0) => { const c = cast[name]; c.show(); c.place(p.x, p.y, p.z, cam, tint, sc, pitch); c.draw({ lit: 1, ...opts }); return c; };
  let flash = 0, shake = 0;
  // the seas drift
  for (const s of [dyn.realSea, dyn.fictSea, dyn.harSea]) s.material.map.offset.set(t * .006, t * .01);

  if (set === 'real') {
    const sh = '#c8cce8', rim = { color: '#bcd0ff', a: .35 };
    // Titanic: steaming toward the iceberg; after "disaster" she lists and settles by the bow
    const sink = ramp(t, T('disaster'), T('But'));
    const late = t > T('resemblance') - .4;
    dyn.titanic.position.set(late ? 1.5 : t * .25, -sink * 1.6, 0); dyn.titanic.rotation.set(sink * .05, 0, -sink * .07);
    dyn.ice.position.x = late ? 25 : 27;
    dyn.boats.forEach((b, i) => { b.visible = sink > 0; b.position.y = .15 + Math.sin(t * 1.6 + i) * .05; });
    // the lookout in the crow's nest: rings the bell and points at the iceberg
    const ring = t < T('Titanic') || t > T('resemblance') - .4;
    if (ring && !(sink > 0 && !late)) {
      const nest = V(16 + dyn.titanic.position.x, 12.15, cam.position.z > 0 ? .42 : -.42);   // on the camera's side of the mast
      const k = Math.sin(t * 14);
      put('lookout', nest, { expr: t > .5 ? 'surprised' : 'worried', look: .7, lookY: -.2, gazeX: 1, blink: bl(1, .5), armR: [150, -30 + k * 20], armL: [70, -10], shade: sh, rim }, 1);
      cast.lookout.castFrom(MOON, true);
    }
    if (sink > 0 && !late) {
      // survivors in a lifeboat watch the ship go down
      const b = dyn.boats[0].position;
      put('lady', V(b.x - .5, b.y + .1, b.z), { expr: 'worried', look: -.5, lookY: -.3, blink: bl(2, A('real')), armL: [40, 60], armR: [30, 40], noLegs: true, shade: sh, rim }, .95);
      put('gent', V(b.x + .6, b.y + .1, b.z + .1), { expr: t > A('tragedy') ? 'worried' : 'surprised', look: -.6, lookY: -.3, blink: bl(3, A('tragedy')), armR: [110, -20], armL: [20, 20], noLegs: true, shade: sh, rim }, .95);
      put('officer', V(18 + dyn.titanic.position.x, 4.31 - sink * 1.6 + 1.1, 1.0), { expr: 'worried', look: .4, lookY: -.2, blink: bl(4), armR: [130, -40], armL: [20, 20], shade: sh, rim }, 1);
      cast.lady.castFrom(MOON, true); cast.gent.castFrom(MOON, true);
    }
  } else if (set === 'study') {
    dyn.flame.scale.set(1 + .08 * Math.sin(t * 23), 2 + .3 * Math.sin(t * 17), 1);
    dyn.studyKey.intensity = 7 + .4 * Math.sin(t * 19);
    // the manuscript fills while he writes, lines are struck through on "versions", the calendar flips to 1912
    const write = Math.max(ramp(t, T('novel'), T('giant')) * .5, t > T('But') ? .5 + ramp(t, T('versions'), T('time')) * .5 : 0);
    const crossed = t > A('versions') + .3;
    if (Math.abs((dyn.pageK ?? -1) - write) > .01 || crossed !== !!dyn.crossed) { dyn.crossed = crossed; dyn.pageK = write; drawPage(write); }
    const yr = t > A('changed') ? '1912' : '1898'; if (dyn.calYear !== yr) drawCal(yr);
    const sh = '#e8dcd8', rim = { color: '#ffcf8a', a: .4 };
    const R = (opts, p = V(100.6, 0, -2.0)) => { put('robertson', p, { lit: 1, shade: sh, rim, ...opts }); cast.robertson.castFrom(V(101.3, 1.25, -1.5)); };
    if (t < T('giant')) {
      // he writes fast at the desk, pen to paper
      R({ expr: 'focused', look: .5, lookY: .6, gazeY: 1, blink: bl(5), armR: [70 + 10 * Math.sin(t * 22), 30], propR: 'pen', armL: [50, 40] }, V(100.5, 0, -2.0));
    } else if (t < T('You')) {
      // the printing has arrived: the publisher hands him a copy; he lifts it, proud
      const got = t > A('his');
      R({ expr: got ? 'proud' : 'smile', look: -.4, lookY: .1, blink: bl(6, A('his')), armR: got ? [150, -20] : [40, 30], propR: got ? 'folder' : undefined, armL: [30, 20] }, V(99.3, 0, -.9));
      put('publisher', V(98.5, 0, -1.35), { expr: 'smile', look: .5, blink: bl(7), armL: [90, -10], propL: got ? undefined : 'folder', armR: [20, 20], shade: sh, rim });
      cast.publisher.castFrom(V(101.3, 1.25, -1.5));
    } else if (t < T('It')) {
      // comparing the two books; then striking out lines for the new version
      const cross = t > A('versions');
      R({ expr: cross ? 'focused' : t > A('differ') ? 'worried' : 'neutral', look: cross ? .5 : .1, lookY: .7, gazeY: 1, blink: bl(8, A('differ'), A('versions')), armR: cross ? [70 + 12 * Math.sin(t * 18), 30] : [60, 40], propR: cross ? 'pen' : undefined, armL: [60, 40] }, cross ? V(100.5, 0, -2.0) : V(100.3, 0, -2.0));
    } else {
      // he closes the book and shrugs: no crystal ball
      const sm = t > A('writer');
      R({ expr: sm ? 'smug' : 'neutral', look: .25, lookY: .1, blink: bl(9, A('writer')), armL: sm ? [110, -60] : [40, 40], armR: sm ? [110, -60] : [40, 40] }, V(100.4, 0, -2.0));
    }
    // book positions: side by side to compare, then the 1912 copy on top of the page
    const cmp = t > T('But') - .3 && t < T('versions');
    dyn.book1.position.set(cmp ? -.45 : -.6, .86, .12); dyn.book2.position.set(cmp ? -.05 : .25, .86, cmp ? .12 : .15);
  } else if (set === 'fiction') {
    const sh = '#e8d4d8', rim = { color: '#ffc08a', a: .45 };
    // the Titan: steaming on; "struck" -> she shudders, lists, and stops by the iceberg
    const hit = ramp(t, T('struck'), T('struck') + .5);
    dyn.titan.position.set(lerpN((t - T('giant')) * .4, 2.2, hit), -hit * .5, 0); dyn.titan.rotation.set(hit * .06, 0, -hit * .04);
    if (t > T('struck') - .05 && t < T('struck') + .25) { flash = .25; shake = 1; }
    const X = dyn.titan.position.x, Y = 4.31 - hit * .5 + .05;
    if (t < T('Morgan')) {
      // crew at the bow wave as she passes (the name reads above them)
      put('sailorF', V(212.6 + X, Y, -2.4), { expr: 'laugh', look: .5, blink: bl(10), armR: [160, -30 + 25 * Math.sin(t * 9)], armL: [20, 20], shade: sh, rim, lit: -1 });
      put('captainF', V(213.6 + X, Y, -2.4), { expr: 'proud', look: .4, blink: bl(11), armR: [20, 20], armL: [30, 30], shade: sh, rim, lit: -1 });
      cast.sailorF.castFrom(SUN_F, true); cast.captainF.castFrom(SUN_F, true);
    } else {
      const shock = t > A('struck');
      put('captainF', V(218.2 + X, Y, -.6), { expr: shock ? 'surprised' : 'focused', look: .6, blink: bl(12, A('struck')), armR: shock ? [150, -20] : [30, 30], armL: shock ? [150, -20] : [20, 20], lean: shock ? -6 : 0, shade: sh, rim, lit: -1 });
      put('ladyF', V(216.9 + X, Y, .9), { expr: shock ? 'surprised' : 'smile', look: .5, blink: bl(13, A('struck')), armL: shock ? [140, -40] : [30, 30], armR: [30, 30], shade: sh, rim, lit: -1 });
      put('sailorF', V(219.6 + X, Y, 1.2), { expr: shock ? 'worried' : 'focused', look: -.4, blink: bl(14, A('struck')), armR: [120, -40], propR: 'lantern', armL: [20, 20], shade: sh, rim, lit: -1 });
      for (const k of ['captainF', 'ladyF', 'sailorF']) cast[k].castFrom(SUN_F, true);
    }
  } else {
    // HARBOR: the liner steams across the bay
    dyn.harLiner.position.x = -10 + (t - T('Robertson', 2)) * 2.2;
    const sh = '#dcdcec', rim = { color: '#fff0c8', a: .3 };
    const haul = Math.sin(t * 6);
    if (t < T('imagined')) {
      // two sailors haul the halyard; the rope runs from their hands up to the mast
      const a = put('sailorR', V(299.3, 0, .7), { expr: 'focused', look: -.6, lookY: -.3, blink: bl(15), armR: [140 + haul * 15, -20], armL: [120 + haul * 15, -10], lean: -4 + haul * 2, shade: sh, rim });
      const b = put('sailor2', V(298.3, 0, 1.4), { expr: 'smile', look: -.6, lookY: -.3, blink: bl(16), armR: [130 - haul * 15, -20], armL: [110 - haul * 15, -10], lean: -4 - haul * 2, shade: sh, rim });
      a.castFrom(SUN_H, true); b.castFrom(SUN_H, true);
      [a, b].forEach((c, i) => { const h = c.hand(1); if (h) { dyn.ropes[i].visible = true; ropeBetween(dyn.ropes[i], h, dyn.mastTop); } });
    } else {
      // he stops and watches the giant liner; the thought bubble: an iceberg at night
      const think = t > A('risks');
      const a = put('sailorR', V(300.75, 0, .9), { expr: think ? 'worried' : 'focused', look: -.3, lookY: -.4, gazeY: -1, blink: bl(17, A('risks')), armR: [20, 20], armL: think ? [120, -60] : [20, 20], shade: sh, rim });
      a.castFrom(SUN_H, true);
      if (think) { const k = ramp(t, A('risks'), A('risks') + .3); dyn.bubble.visible = true; const fw = V(0, 0, -1).applyQuaternion(cam.quaternion), upv = V(0, 1, 0).applyQuaternion(cam.quaternion), rt = V(1, 0, 0).applyQuaternion(cam.quaternion);
        dyn.bubble.position.copy(cam.position).addScaledVector(fw, 2).addScaledVector(upv, .4 + .03 * k).addScaledVector(rt, -.12); dyn.bubble.scale.setScalar(Math.max(.01, k * .4)); /* pinned in the frame's upper middle */ dyn.bubble.quaternion.copy(cam.quaternion); }
    }
  }
  for (const s of Object.values(smokes)) s.update(t);
  if (shake) { cam.position.x += Math.sin(t * 90) * .06; cam.position.y += Math.cos(t * 77) * .05; }
  const look = { coc: 0, focus: 6, range: 8 };
  if (set === 'study') Object.assign(look, { focus: cam.position.distanceTo(V(100.3, 1.1, -1)), coc: 3, range: 2 });
  Object.assign(look, { sat: 1.2, lift: set === 'real' ? [.07, .08, .14] : [.06, .05, .07], gamma: set === 'real' ? .85 : .95, bloom: .55, vignette: .12, flash });
  look.tint = GRADE[set];
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: the shared features, ticked one by one
export function overlay(g, t, ctx) {
  const T = W; if (t < T('shared') - .1 || t > T('But') - .15) return;
  const Wd = ctx.W, H = ctx.H, s = Wd / 1080;
  const items = [['shared', 'CALLED UNSINKABLE'], ['several', 'TOO FEW LIFEBOATS'], ['recognizable', 'SANK IN APRIL'], ['features', 'NORTH ATLANTIC ICEBERG']];
  const x0 = 100 * s, y0 = 250 * s, w = 760 * s, rowH = 104 * s;
  const fade = Math.min(1, (t - T('shared') + .1) / .15, (T('But') - .15 - t) / .15);
  g.save(); g.globalAlpha = Math.max(0, fade);
  g.fillStyle = 'rgba(251,246,234,.94)'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s;
  g.beginPath(); g.roundRect(x0, y0, w, rowH * 4 + 130 * s, 28 * s); g.fill(); g.stroke();
  g.fillStyle = '#2a1a2c'; g.font = `${54 * s}px ${FONT}`; g.textBaseline = 'middle';
  g.fillText('TITAN 1898', x0 + 40 * s, y0 + 62 * s); g.fillStyle = '#b8342e'; g.fillText('TITANIC 1912', x0 + 380 * s, y0 + 62 * s);
  items.forEach(([w0, txt], i) => {
    const k = Math.min(1, Math.max(0, (t - T(w0) + .05) / .18)); if (k <= 0) return;
    const y = y0 + 140 * s + i * rowH, pop = 1 + .25 * Math.sin(Math.PI * k);
    g.save(); g.translate(x0 + 70 * s, y); g.scale(pop, pop);
    g.fillStyle = '#4aa86a'; g.beginPath(); g.arc(0, 0, 32 * s, 0, 6.29); g.fill(); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 9 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14 * s, 0); g.lineTo(-3 * s, 12 * s); g.lineTo(16 * s, -12 * s); g.stroke(); g.restore();
    g.fillStyle = '#2a1a2c'; g.font = `${48 * s}px ${FONT}`; g.globalAlpha = Math.max(0, fade) * k; g.fillText(txt, x0 + 130 * s, y + 3 * s); g.globalAlpha = Math.max(0, fade);
  });
  g.restore();
}
