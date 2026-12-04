// N02 Sahte Görüşme (Valuable Minds): in January 2024 a finance worker at an engineering firm in Hong Kong joined a video call
// with his "CFO" and colleagues, made 15 transfers (about $25 million), and later learned everyone on the call was an AI deepfake.
// Facts and sources: SCRIPT.md. Narrator: the channel's own ElevenLabs voice "Berke" (Eleven v4). Fast cutting, people in every shot.
// Sets (x): HK OFFICE at dusk, skyline behind a glass wall (0) · INSIDE THE CALL: a wall with four video tiles (100) ·
//           HEADQUARTERS: the real CFO's office and a small stage with a camera (200).
// Light: OFFICE = warm desk lamp (in frame) against the dusk skyline and the monitor's cool glow; CALL = soft blue screen light
// with a glowing tile rim; HQ = bright daylight window and warm practicals.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, D } from '/engine/src/paint.js';
import { Toon, blinkAt, flap } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke } from '/engine/src/fx.js';

export const NAME = 'sahte-gorusme';
export const FPS = 30;
export let DUR = 36;
export const CUES = [];
export const KANAL = 'valuable-minds';

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
let W, ENV = [];
const cast = {}, sets = {}, dyn = {}, smokes = {};
const FONT = '"Lilita One", "Arial Black", sans-serif';

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Capsule|Sphere|Torus/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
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

// ---------------------------------------------------------------- the people (colors shared by the 3D cast and the little faces on the monitor)
export const LOOK = {
  worker: { cloth: '#eef2fa', buttons: '#3a4a6a', collar: true, pocket: true, hair: '#1a1414', height: 1.74 },
  boss: { cloth: '#34466e', buttons: '#e8d08a', collar: true, mustache: true, hair: '#9a9aa4', height: 1.8 },
  cfo: { cloth: '#34466e', buttons: '#e8d08a', collar: true, mustache: true, hair: '#9a9aa4', height: 1.8 },
  col1: { hat: 'bun', hatColor: '#2a1e18', cloth: '#d04a6a', collar: true, height: 1.66, headW: 262, headH: 246 },
  col2: { cloth: '#4a8a6a', pocket: true, beard: true, hair: '#4a3428', height: 1.78 },
};
const TILE_BG = { boss: '#6a8ac8', col1: '#e8b86a', col2: '#8ac8a8', worker: '#b89ae0' };

// ---------------------------------------------------------------- HK OFFICE at dusk (x = 0)
function duskTex() {
  const Wc = 2048, Hc = 1024, [c, g] = canvas(Wc, Hc);
  const gr = g.createLinearGradient(0, 0, 0, Hc);
  gr.addColorStop(0, D('#2a3a86')); gr.addColorStop(.45, D('#8a5aa8')); gr.addColorStop(.75, D('#f08a7a')); gr.addColorStop(1, D('#ffc27a'));
  g.fillStyle = gr; g.fillRect(0, 0, Wc, Hc);
  const R = rng(5); g.fillStyle = D('#ffffff', .5); for (let i = 0; i < 60; i++) g.fillRect(R() * Wc, R() * Hc * .3, 2, 2);
  // the mountains behind Victoria Harbour
  g.fillStyle = D('#4a3a7a'); g.beginPath(); g.moveTo(0, Hc); for (let x = 0; x <= Wc; x += 16) g.lineTo(x, Hc * .78 - 120 * Math.abs(Math.sin(x * .0021)) - 40 * Math.sin(x * .011)); g.lineTo(Wc, Hc); g.fill();
  return ctex(c);
}
function towerTex(seed, base) {
  const [c, g] = canvas(128, 512), R = rng(seed);
  g.fillStyle = D(base); g.fillRect(0, 0, 128, 512);
  for (let y = 8; y < 512; y += 14) for (let x = 8; x < 128; x += 14) { const on = R() < .55; g.fillStyle = on ? D(R() < .7 ? '#ffd88a' : '#bfe4ff') : D('#1a2240'); g.fillRect(x, y, 8, 9); }
  return ctex(c);
}
function buildOffice(scene) {
  const g = new THREE.Group(); scene.add(g);
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 80, 64, 1, true, Math.PI * .5, Math.PI), new THREE.MeshBasicMaterial({ map: duskTex(), side: THREE.BackSide, fog: false }));
  sky.position.y = 22; sky.userData.noShadow = true; g.add(sky);
  // the towers of the skyline, far below and beyond the glass, with glowing windows
  const R = rng(11);
  for (let i = 0; i < 46; i++) {
    const w = 3 + R() * 5, h = 30 + R() * 55, x = (R() - .5) * 110, z = -16 - R() * 60;
    const tex = towerTex(i + 3, R() < .5 ? '#2a3458' : '#3a3a5a'); tex.repeat.set(Math.round(w / 2), Math.round(h / 8));
    const m = new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .75 });
    const b = box(g, w, h, w * .8, x, -50 + h / 2, z, m); b.userData.noShadow = true;
    if (R() < .3) { const sp = cyl(g, .15, .3, 6, x, -50 + h + 3, z, flat('#c8c8d8')); sp.userData.noShadow = true; }
  }
  const harbour = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshBasicMaterial({ color: '#3a3a7a' })); harbour.rotation.x = -Math.PI / 2; harbour.position.set(0, -50, -80); g.add(harbour);
  // floor, side wall, the glass wall with mullions
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), painted(woodTex({ base: '#8a6a52', plank: 40, rep: [4, 3] }))); fl.rotation.x = -Math.PI / 2; fl.position.z = 1; g.add(fl);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), new THREE.MeshLambertMaterial({ color: '#d8d0c4' })); side.position.set(-4, 1.7, 1); side.rotation.y = Math.PI / 2; g.add(side);
  const mul = flat('#2a2a34');
  for (let x = -4; x <= 6; x += 1.6) box(g, .1, 3.4, .1, x, 1.7, -3, mul);
  box(g, 10.5, .12, .14, 1, 3.4, -3, mul); box(g, 10.5, .4, .14, 1, .2, -3, mul);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 3.4), new THREE.MeshBasicMaterial({ color: '#8ab4ff', transparent: true, opacity: .06, depthWrite: false })); glass.position.set(1, 1.7, -3.02); glass.userData.noShadow = true; g.add(glass);
  // the desk, the monitor (its picture is drawn every frame), the keyboard, the desk lamp (key, in frame), a plant, a mug
  const dk = new THREE.Group(); g.add(dk);
  box(dk, 1.9, .06, .85, 0, .75, 0, flat('#f2ece2')); for (const x of [-.88, .88]) box(dk, .05, .75, .75, x, .375, 0, flat('#6a6a7a'));
  box(dk, .08, .32, .08, 0, .94, -.22, flat('#3a3a44')); box(dk, .3, .02, .2, 0, .785, -.22, flat('#3a3a44'));
  box(dk, .98, .6, .04, 0, 1.33, -.26, flat('#1a1a22'));
  const scr = card(.92, .54, () => {}, 768); scr.position.set(0, 1.33, -.235); scr.layers.set(1); dk.add(scr); dyn.monitor = scr;
  box(dk, .6, .02, .18, 0, .79, .12, flat('#d8d8e0'));
  const lamp = new THREE.Group(); lamp.position.set(-.72, .78, -.2); dk.add(lamp);
  cyl(lamp, .09, .11, .03, 0, .015, 0, flat('#2a2a34')); const arm = cyl(lamp, .012, .012, .5, .06, .27, 0, flat('#2a2a34')); arm.rotation.z = -.25;
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.12, .15, 16, 1, true), flat('#2a2a34', { side: THREE.DoubleSide })); sh.position.set(.16, .5, 0); sh.rotation.z = -.6; lamp.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(4.5, 3.4, 1.8) })); bulb.position.set(.19, .45, 0); bulb.userData.noShadow = true; lamp.add(bulb);
  const pot = cyl(dk, .09, .07, .16, .78, .86, -.25, flat('#e8e4dc')); pot.userData.noShadow = true;
  for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), flat('#4a9a5a')); lf.scale.set(.5, 1.4, .3); lf.position.set(.78 + Math.cos(i) * .06, 1.05, -.25 + Math.sin(i) * .06); lf.rotation.z = Math.cos(i * 2) * .6; dk.add(lf); }
  cyl(dk, .04, .04, .1, .55, .83, .1, flat('#d84a3a'));
  // a chair back behind the worker
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#c8b8e8', '#6a4a4a', 1.5));
  const dusk = new THREE.DirectionalLight('#ffb890', 1.6); dusk.position.set(-6, 5, -12); dusk.target.position.set(0, 0, 0); dusk.castShadow = true; dusk.shadow.mapSize.set(1024, 1024); dusk.shadow.bias = -.001; L.add(dusk); L.add(dusk.target);
  const key = new THREE.PointLight('#ffc880', 4.5, 0, 1.1); key.position.set(-.5, 1.3, -.1); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; L.add(key);
  dyn.screenGlow = new THREE.PointLight('#8ab4ff', 2.2, 3, 1.3); dyn.screenGlow.position.set(0, 1.3, .2); L.add(dyn.screenGlow);
  const fill = new THREE.PointLight('#fff0e0', 1.6, 0, 1); fill.position.set(1.5, 2.6, 2.5); L.add(fill);
  scene.add(L); sets.office = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- INSIDE THE CALL (x = 100): a dark wall with four holes; each person stands behind a hole
const TILES = { boss: [-.6, 2.3, -.9], col1: [.6, 2.3, -.9], col2: [-.6, 1.0, 0], worker: [.6, 1.0, 0] };   // hole centre x, y and the person's depth
const TW = 1.08, TH = 1.12;
function buildCall(scene) {
  const g = new THREE.Group(); g.position.x = 100; scene.add(g);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshBasicMaterial({ map: (() => { const [c, x] = canvas(64, 256); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a3a7a'); gr.addColorStop(1, '#0e1638'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); return ctex(c); })() }));
  bg.position.set(0, 1.6, -4); bg.userData.noShadow = true; g.add(bg);
  // the wall with the four tile holes (rounded)
  const sh = new THREE.Shape(); sh.moveTo(-1.6, -2); sh.lineTo(1.6, -2); sh.lineTo(1.6, 3.6); sh.lineTo(-1.6, 3.6); sh.closePath();
  const rr = (x, y, w, h, r) => { const p = new THREE.Path(); p.moveTo(x - w / 2 + r, y - h / 2); p.lineTo(x + w / 2 - r, y - h / 2); p.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r); p.lineTo(x + w / 2, y + h / 2 - r); p.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2); p.lineTo(x - w / 2 + r, y + h / 2); p.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r); p.lineTo(x - w / 2, y - h / 2 + r); p.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2); return p; };
  for (const [x, y] of Object.values(TILES)) sh.holes.push(rr(x, y, TW, TH, .1));
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), new THREE.MeshLambertMaterial({ color: '#1e2648', emissive: '#0a1030' })); wall.position.z = .35; wall.userData.noShadow = true; g.add(wall);
  // a glowing rim around each hole; the speaking tile's rim turns green
  dyn.rims = {};
  for (const [k, [x, y]] of Object.entries(TILES)) {
    const geo = new THREE.BufferGeometry().setFromPoints(rr(x, y, TW + .04, TH + .04, .11).getPoints(12).map(p => V(p.x, p.y, 0)));
    const m = new THREE.LineBasicMaterial({ color: '#8aa8ff' }); const ln = new THREE.LineLoop(geo, m); ln.position.z = .37; g.add(ln); dyn.rims[k] = m;
    // the tile's own backdrop (an office wall in the person's colour), just big enough to fill the hole
    const back = card(TW + .3, TH + .3, (c, w, h) => { c.fillStyle = TILE_BG[k]; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(w * .1, h * .12, w * .3, h * .35); c.fillRect(w * .55, h * .12, w * .3, h * .35); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, h * .7, w, h * .3); }, 256);
    back.material = new THREE.MeshLambertMaterial({ map: back.material.map }); back.position.set(x, y, TILES[k][2] - .45); g.add(back);
    // a name plate under the tile
    const nm = { boss: 'CFO', col1: 'Finance', col2: 'Legal', worker: 'You' }[k];
    const plate = card(.5, .12, (c, w, h) => { c.fillStyle = 'rgba(10,14,34,.75)'; c.beginPath(); c.roundRect(0, 0, w, h, h / 2); c.fill(); c.fillStyle = '#ffffff'; c.font = `${h * .62}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, w / 2, h * .55); }, 256);
    plate.position.set(x - TW / 2 + .32, y - TH / 2 + .12, .4); plate.layers.set(1); g.add(plate);
  }
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#c8d8ff', '#3a3a6a', 1.8));
  const key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(102, 4, 6); key.target.position.set(100, 1.6, 0); L.add(key); L.add(key.target);
  scene.add(L); sets.call = { g, L };
}

// ---------------------------------------------------------------- HEADQUARTERS (x = 200): the real CFO's office; a small stage with a camera on a tripod
function buildHQ(scene) {
  const g = new THREE.Group(); g.position.x = 200; scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshLambertMaterial({ color: '#7a8a9a' })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), new THREE.MeshLambertMaterial({ map: (() => { const [c, x] = canvas(512, 256); x.fillStyle = D('#e8dcc8'); x.fillRect(0, 0, 512, 256); x.fillStyle = D('#c8b89a'); x.fillRect(0, 200, 512, 56); return ctex(c, [3, 1]); })() })); back.position.set(0, 1.7, -2.4); g.add(back);
  // a daylight window with a grey city
  const win = card(2.2, 1.5, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8ab8e8'); gr.addColorStop(1, '#dceeff'); c.fillStyle = gr; c.fillRect(0, 0, w, h); const R = rng(2); for (let i = 0; i < 14; i++) { const bw = 20 + R() * 40, bh = 60 + R() * 150; c.fillStyle = R() < .5 ? '#9aa4b8' : '#b8bccb'; c.fillRect(R() * w, h - bh, bw, bh); } }, 512);
  win.position.set(-1.3, 1.75, -2.38); g.add(win);
  const fr = flat('#f4f4f8'); box(g, 2.3, .07, .08, -1.3, 2.52, -2.36, fr); box(g, 2.3, .07, .08, -1.3, 1.0, -2.36, fr); box(g, .07, 1.6, .08, -2.45, 1.75, -2.36, fr); box(g, .07, 1.6, .08, -.15, 1.75, -2.36, fr); box(g, .05, 1.6, .06, -1.3, 1.75, -2.35, fr);
  // bookshelf
  const bs = new THREE.Group(); bs.position.set(1.4, 0, -2.2); g.add(bs); box(bs, 1.2, 2.0, .3, 0, 1.0, 0, flat('#6a4a3a'));
  const R = rng(8); for (let s = 0; s < 4; s++) for (let i = 0; i < 7; i++) box(bs, .1, .28 + R() * .08, .2, -.5 + i * .15, .25 + s * .48, .05, flat(['#c84a3a', '#3a6ab0', '#e8c84a', '#4a8a5a', '#f2f2f6'][Math.floor(R() * 5)]));
  // the CFO's desk with a desk phone
  const dk = new THREE.Group(); dk.position.set(0, 0, -.4); g.add(dk);
  box(dk, 1.8, .07, .8, 0, .76, 0, flat('#5a3a2a')); box(dk, 1.8, .7, .05, 0, .4, .38, flat('#4a2e22'));
  box(dk, .22, .06, .18, .55, .82, .05, flat('#2a2a34'));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(4, 3, 1.6) })); lamp.position.set(-.65, 1.15, -.2); lamp.userData.noShadow = true; dk.add(lamp);
  cyl(dk, .012, .012, .36, -.65, .95, -.2, flat('#c8a85a'));
  // the stage: a podium, a banner, a camera on a tripod facing it
  const st = new THREE.Group(); st.position.set(4.5, 0, -1); g.add(st);
  box(st, 3.4, .25, 2.2, 0, .125, 0, flat('#3a2a4a'));
  box(st, .55, 1.0, .4, .2, .75, .3, flat('#e8e4dc')); box(st, .65, .06, .5, .2, 1.27, .3, flat('#c8c4bc'));
  const banner = card(2.8, 1.1, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2a3a7a'); gr.addColorStop(1, '#4a6ac8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = `${h * .3}px ${FONT}`; c.textAlign = 'center'; c.fillText('INVESTOR DAY', w / 2, h * .58); c.fillStyle = '#ffd24a'; c.fillRect(w * .3, h * .7, w * .4, h * .05); }, 512);
  banner.position.set(0, 2.1, -1.05); st.add(banner);
  const tri = new THREE.Group(); tri.position.set(.4, 0, 3.2); st.add(tri);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; const leg = cyl(tri, .015, .015, 1.4, Math.cos(a) * .22, .68, Math.sin(a) * .22, flat('#2a2a34')); leg.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3); }
  box(tri, .3, .2, .4, 0, 1.45, 0, flat('#1a1a22')); cyl(tri, .07, .07, .2, 0, 1.47, -.28, flat('#1a1a22')).rotation.x = Math.PI / 2;
  dyn.rec = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({ color: HDR(3, .3, .3) })); dyn.rec.position.set(.1, 1.58, .1); dyn.rec.userData.noShadow = true; tri.add(dyn.rec);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#e8f0ff', '#8a7a6a', 1.7));
  const day = new THREE.DirectionalLight('#f4f8ff', 2.4); day.position.set(196, 5, -6); day.target.position.set(200.5, 0, 0); day.castShadow = true; day.shadow.mapSize.set(2048, 2048); Object.assign(day.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); day.shadow.bias = -.001; L.add(day); L.add(day.target);
  const warm = new THREE.PointLight('#ffc880', 2.5, 0, 1); warm.position.set(199.4, 1.2, -.6); L.add(warm);
  const spot = new THREE.SpotLight('#fff4e0', 18, 12, .6, .5, 1); spot.position.set(204.7, 4.5, 2); spot.target.position.set(204.7, 1, -.7); L.add(spot); L.add(spot.target);
  scene.add(L); sets.hq = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- the monitor's picture
function drawFace(x, cx, cy, r, look, bg, opt = {}) {
  x.save();
  x.fillStyle = bg; x.fillRect(cx - r * 2.4, cy - r * 1.9, r * 4.8, r * 3.8);
  x.fillStyle = look.cloth; x.beginPath(); x.ellipse(cx, cy + r * 2.0, r * 1.6, r * 1.1, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#fbf6ea'; x.strokeStyle = '#2a1a2c'; x.lineWidth = r * .1; x.beginPath(); x.ellipse(cx, cy, r, r * .95, 0, 0, 6.29); x.fill(); x.stroke();
  if (look.hair) { x.fillStyle = look.hair; x.beginPath(); x.ellipse(cx, cy - r * .55, r * .9, r * .42, 0, Math.PI, 0); x.fill(); }
  if (look.hat === 'bun') { x.fillStyle = look.hatColor; x.beginPath(); x.ellipse(cx, cy - r * .6, r * .92, r * .45, 0, Math.PI, 0); x.fill(); x.beginPath(); x.arc(cx, cy - r * 1.05, r * .3, 0, 6.29); x.fill(); }
  x.fillStyle = '#2a1a2c';
  for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * r * .32, cy - r * .05, r * .1, r * .14 * (opt.blink ? .2 : 1), 0, 0, 6.29); x.fill(); }
  if (look.mustache) { x.beginPath(); x.ellipse(cx, cy + r * .32, r * .3, r * .09, 0, 0, 6.29); x.fill(); }
  x.lineWidth = r * .09; x.beginPath();
  if (opt.talk) { x.ellipse(cx, cy + r * .5, r * .16, r * .1 + opt.talk * r * .12, 0, 0, 6.29); x.fill(); }
  else { x.arc(cx, cy + r * .3, r * .3, .3, Math.PI - .3); x.stroke(); }
  x.restore();
}
function drawMonitor(t, mode, a = {}) {
  const c = dyn.monitor.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = '#10162e'; x.fillRect(0, 0, w, h);
  if (mode === 'email') {
    x.fillStyle = '#f4f6fa'; x.fillRect(w * .04, h * .06, w * .92, h * .88);
    x.fillStyle = '#2a5ab8'; x.fillRect(w * .04, h * .06, w * .92, h * .12);
    x.fillStyle = '#ffffff'; x.font = `${h * .08}px ${FONT}`; x.fillText('Inbox', w * .07, h * .145);
    x.fillStyle = '#2a1a2c'; x.font = `${h * .075}px ${FONT}`; x.fillText('From: Chief Financial Officer', w * .08, h * .3); x.fillText('Subject: Secret transaction', w * .08, h * .42);
    x.fillStyle = '#c8ccd8'; for (let i = 0; i < 4; i++) x.fillRect(w * .08, h * (.52 + i * .08), w * (.7 - i * .1), h * .035);
    x.save(); x.translate(w * .72, h * .78); x.rotate(-.15); x.strokeStyle = '#d8241e'; x.lineWidth = 6; x.strokeRect(-w * .18, -h * .07, w * .36, h * .14); x.fillStyle = '#d8241e'; x.font = `${h * .07}px ${FONT}`; x.textAlign = 'center'; x.fillText('CONFIDENTIAL', 0, h * .025); x.restore();
  } else if (mode === 'ring') {
    x.fillStyle = '#1a2450'; x.fillRect(0, 0, w, h);
    drawFace(x, w * .5, h * .42, h * .14, LOOK.boss, '#1a2450');
    x.fillStyle = '#ffffff'; x.font = `${h * .07}px ${FONT}`; x.textAlign = 'center'; x.fillText('CFO is calling...', w * .5, h * .78);
    const p = .5 + .5 * Math.sin(t * 10); x.fillStyle = `rgba(74,200,110,${.7 + .3 * p})`; x.beginPath(); x.roundRect(w * .4, h * .84, w * .2, h * .1, h * .05); x.fill(); x.fillStyle = '#fff'; x.font = `${h * .05}px ${FONT}`; x.fillText('JOIN', w * .5, h * .905);
  } else if (mode === 'bank') {
    x.fillStyle = '#f4f6fa'; x.fillRect(w * .04, h * .06, w * .92, h * .88);
    x.fillStyle = '#1a7a4a'; x.fillRect(w * .04, h * .06, w * .92, h * .12); x.fillStyle = '#fff'; x.font = `${h * .08}px ${FONT}`; x.fillText('Transfers', w * .07, h * .145);
    const n = a.n || 0; x.font = `${h * .065}px ${FONT}`;
    for (let i = 0; i < Math.min(n, 6); i++) { const k = n - Math.min(n, 6) + i + 1; x.fillStyle = i % 2 ? '#e8ecf4' : '#f4f6fa'; x.fillRect(w * .06, h * (.22 + i * .11), w * .88, h * .1); x.fillStyle = '#2a1a2c'; x.fillText(`#${k}  SENT`, w * .09, h * (.29 + i * .11)); x.fillStyle = '#1a7a4a'; x.textAlign = 'right'; x.fillText('✓', w * .9, h * (.29 + i * .11)); x.textAlign = 'left'; }
  } else { // the call grid (or, at the end, the four tiles as empty masks)
    const keys = ['boss', 'col1', 'col2', 'worker'];
    keys.forEach((k, i) => {
      const cx = w * (.27 + (i % 2) * .46), cy = h * (.27 + Math.floor(i / 2) * .47), r = h * .1;
      x.save(); x.beginPath(); x.rect(cx - w * .22, cy - h * .21, w * .44, h * .42); x.clip();
      if (mode === 'masks' && k !== 'worker') { x.fillStyle = '#0a1a10'; x.fillRect(cx - w * .22, cy - h * .21, w * .44, h * .42); x.fillStyle = '#4aff8a'; x.font = `${h * .045}px monospace`; const R = rng(i + Math.floor(t * 12)); for (let j = 0; j < 40; j++) x.fillText(R() < .5 ? '1' : '0', cx - w * .2 + R() * w * .4, cy - h * .18 + R() * h * .38); x.fillStyle = '#4aff8a'; x.font = `${h * .1}px ${FONT}`; x.textAlign = 'center'; x.fillText('AI', cx, cy + h * .04); }
      else drawFace(x, cx, cy, r, LOOK[k], TILE_BG[k], { talk: k === a.talker ? a.mouth : 0, blink: Math.sin(t * 2.3 + i * 2) > .97 });
      x.restore();
      x.strokeStyle = k === a.talker ? '#4ac86e' : '#5a6a9a'; x.lineWidth = 4; x.strokeRect(cx - w * .22, cy - h * .21, w * .44, h * .42);
    });
  }
  dyn.monitor.userData.tex.needsUpdate = true;
}

// ---------------------------------------------------------------- CAMERA (a new picture every ~1.3 s)
function cameraPath() {
  const t = W;
  const keys = [
    // hook: inside the call, four smiling tiles -> the worker at his desk, happy -> the CFO tile glitches
    { t: 0, pos: [100, 1.65, 5.6], look: [100, 1.65, 0], fov: 50, creep: .6, drift: .04 },
    { t: t('coworkers') - .02, dur: .3, move: 'whip', pos: [2.27, 1.46, 3.47], look: [-.1, 1.15, -.1], fov: 46, creep: .6, drift: .03 },
    { t: t('Every') - .02, dur: .3, move: 'whip', pos: [99.4, 2.35, 2.4], look: [99.4, 2.3, -.9], fov: 40, creep: .8, drift: .02 },
    // "You see, in January 2024, a finance worker at a big engineering firm in Hong Kong"
    { t: t('You') - .02, dur: .3, move: 'whip', pos: [-2.7, 1.5, .6], look: [-.9, 1.4, -2.6], fov: 50, creep: .6, drift: .05 },
    { t: t('finance') - .02, dur: .3, move: 'whip', pos: [-1.8699999999999999, 1.44, 3.16], look: [.1, 1.05, -.1], fov: 46, creep: .6, drift: .03 },
    // "got an email from the company's chief financial officer asking for a secret transaction"
    { t: t('email') - .02, dur: .3, move: 'whip', pos: [-.35, 1.45, 1.55], look: [.12, 1.3, -.2], fov: 52, creep: .7, drift: .02 },
    { t: t('asking') - .02, dur: .3, move: 'whip', pos: [1.6199999999999999, 1.35, 2.16], look: [.3, 1.2, .3], fov: 42, creep: .6, drift: .03 },
    // "He was suspicious, so they invited him to a video call"
    { t: t('He') - .02, dur: .3, move: 'whip', pos: [-1.3800000000000001, 1.28, 1.98], look: [.35, 1.2, .35], fov: 42, creep: .6, drift: .03 },
    { t: t('invited') - .02, dur: .3, move: 'whip', pos: [-.25, 1.5, 1.75], look: [.2, 1.3, -.15], fov: 54, creep: .7, drift: .02 },
    // "He saw familiar faces and heard familiar voices": inside the call
    { t: t('saw') - .02, dur: .3, move: 'whip', pos: [100.3, 1.7, 4.6], look: [100, 1.65, 0], fov: 50, creep: .7, drift: .04 },
    { t: t('faces') - .02, dur: .3, move: 'whip', pos: [100.6, 1.9, 2.6], look: [100.0, 1.7, -.5], fov: 44, creep: .6, drift: .03 },
    { t: t('heard') - .02, dur: .3, move: 'whip', pos: [99.5, 2.3, 2.2], look: [99.4, 2.3, -.9], fov: 40, creep: .6, drift: .02 },
    { t: t('voices') - .02, dur: .3, move: 'whip', pos: [1.93, 1.43, 2.78], look: [.3, 1.2, .3], fov: 42, creep: .6, drift: .03 },
    // "He made fifteen transfers, about twenty-five million dollars"
    { t: t('made') - .02, dur: .3, move: 'whip', pos: [1.44, 1.2, 2.54], look: [0, 1.05, -.1], fov: 46, creep: .7, drift: .03 },
    { t: t('about') - .02, dur: .3, move: 'whip', pos: [4.23, 2.12, 6.35], look: [0, 1.5, -1.4], fov: 52, creep: .5, drift: .04 },
    // "Only later, when he checked with headquarters, did he learn the truth"
    { t: t('Only') - .02, dur: .3, move: 'whip', pos: [201.1, 1.4, 2.2], look: [199.9, 1.2, -.2], fov: 46, creep: .6, drift: .04 },
    { t: t('checked') - .02, dur: .3, move: 'whip', pos: [-1.3800000000000001, 1.35, 2.29], look: [.35, 1.2, .35], fov: 42, creep: .6, drift: .03 },
    { t: t('learn') - .02, dur: .3, move: 'whip', pos: [200.7, 1.45, 1.4], look: [200, 1.35, .05], fov: 40, creep: .6, drift: .02 },
    { t: t('truth') - .02, dur: .25, move: 'whip', pos: [1.15, 1.38, 2.1], look: [.42, 1.3, .6], fov: 42, creep: .5, drift: .02 },
    // "Everyone on that call was an AI deepfake": the tiles crack into code
    { t: t('Everyone') - .02, dur: .3, move: 'whip', pos: [100, 1.65, 5.4], look: [100, 1.65, 0], fov: 50, creep: .5, drift: .03 },
    { t: t('deepfake') - .02, dur: .3, move: 'whip', pos: [99.4, 2.35, 2.5], look: [99.4, 2.3, -.9], fov: 42, creep: .6, drift: .02 },
    // "copied from public videos of the real executives": the real CFO on a stage, a camera recording him
    { t: t('copied') - .02, dur: .3, move: 'whip', pos: [203.6, 1.7, 3.6], look: [204.7, 1.5, -.7], fov: 48, creep: .5, drift: .04 },
    { t: t('executives') - .02, dur: .3, move: 'whip', pos: [2.09, 1.51, 3.1], look: [-.05, 1.2, 0], fov: 44, creep: .3 },
    { t: t('executives') + .6, dur: 1.4, pos: [3.3000000000000003, 1.95, 5.49], look: [0, 1.25, -.4], fov: 48, creep: .2 },
  ];
  return new CamPath(keys, { fps: FPS });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  ENV = ctx.env || [];
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .3) * FPS) / FPS;   // ends 0.3 s after the last word (docs/SES.md)
  const { scene } = ctx;
  scene.background = new THREE.Color('#2a3a86');
  buildOffice(scene); buildCall(scene); buildHQ(scene);
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  dyn.cam = cameraPath();
  drawMonitor(0, 'grid');
  // money: green bills flying out of the monitor towards the window
  smokes.money = new Smoke(scene, { color: '#5ad88a', maxPoints: 300, H: ctx.H });
  smokes.money.wisps.push({ n: 60, size: .09, alpha: 1, speed: .9, on: t => t > W('fifteen') && t < W('Only') - .05, path: (u, t, i) => { const a = i * 2.39996; return [Math.cos(a) * u * 2.5, 1.35 + u * 1.2 + Math.sin(a * 3) * u * .6, -.2 - u * 3.5]; } });
  const T = W, cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  // hicaz score sections: whoosh[0] = first move, whoosh[1] = the quieter middle, whoosh[2] = the ending
  cue(T('You') - .2, 'whoosh'); cue(T('Only') - .2, 'whoosh'); cue(T('Everyone') - .2, 'whoosh');
  cue(0, 'sfxlevel', { db: -8 });
  const amb = (name, a, b, extra = {}) => cue(a, 'amb', { name, dur: b - a, ...extra });
  amb('computer', 0, T('coworkers') + .1, { gain: .7 }); amb('office', T('coworkers') - .1, T('Every') + .1);
  amb('computer', T('Every') - .1, T('You') + .1, { gain: .7 }); amb('harbor', T('You') - .1, T('finance') + .1, { gain: .8 });
  amb('office', T('finance') - .1, T('saw') + .1); amb('computer', T('saw') - .1, T('voices') + .1, { gain: .7 });
  amb('office', T('voices') - .1, T('Only') + .1); amb('office', T('Only') - .1, T('Everyone') + .1, { gain: .8 });
  amb('computer', T('Everyone') - .1, T('copied') + .1, { gain: .7 }); amb('office', T('copied') - .1, T('executives') + .1, { gain: .6 }); amb('office', T('executives') - .1, DUR);
  cue(T('fake') - .05, 'glitch', { dur: .5 }); cue(T('email') - .05, 'ding'); cue(T('secret') - .05, 'stamp', { gain: .6 });
  cue(T('invited') + .05, 'ring'); cue(T('made') - .05, 'keys', { dur: 1.6 }); cue(T('fifteen') + .2, 'ticks', { dur: 1.4, gain: .6 }); cue(T('dollars') + .1, 'ding', { gain: .7 });
  cue(T('Only') + .05, 'ring', { gain: .8 }); cue(T('truth') - .05, 'gasp');
  cue(T('Everyone') + .05, 'glitch', { dur: 1.2, gain: 1.2 }); cue(T('deepfake') - .05, 'stamp'); cue(T('copied') + .05, 'rec'); cue(T('public') + .1, 'shutter', { gain: .6 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { office: [1.04, 1.0, 1.02], call: [1.0, 1.0, 1.06], hq: [1.03, 1.03, 1.03] };
const FACE = { office: [1, .98, .98], call: [.98, .98, 1], hq: [1, 1, 1] };
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  dyn.camRef = cam;
  const cp = dyn.cam.apply(cam, t);
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;
  const x = cam.position.x;
  const set = x < 50 ? 'office' : x < 150 ? 'call' : 'hq';
  for (const s of Object.keys(sets)) { sets[s].g.visible = s === set; sets[s].L.visible = s === set; }
  for (const c of Object.values(cast)) { c.hide(); c.mat.opacity = 1; c.mat.color.setRGB(1, 1, 1); }
  scene.background.set(set === 'call' ? '#0e1638' : set === 'hq' ? '#dceeff' : '#2a3a86');
  const tint = FACE[set].map((v, i) => v / GRADE[set][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const put = (name, p, opts, sc = 1) => { const c = cast[name]; c.show(); c.place(p.x, p.y, p.z, cam, tint, sc, 0); c.draw({ lit: 1, ...opts }); return c; };
  const talk = (k = 0) => t > .05 ? Math.max(0, Math.sin(t * 17 + k) * .5 + Math.sin(t * 29 + k) * .4) : 0;   // a talking mouth for people we never hear
  let flash = 0;
  // who is "speaking" on the call, the transfer count, the glitches
  const nTr = Math.round(15 * ramp(t, T('fifteen') - .1, T('dollars') + .2));
  const glitch1 = ramp(t, T('fake') - .1, T('fake') + .05) * (1 - ramp(t, T('fake') + .5, T('fake') + .7));
  const peel = ramp(t, T('Everyone') + .1, T('AI') + .2);

  if (set === 'office') {
    // the monitor: the call, the email, the incoming call, the transfers, at the end the masks
    let mode = 'grid', a = { talker: 'boss', mouth: talk() };
    if (t > T('email') - .1 && t < T('He')) mode = 'email';
    else if (t > T('invited') - .1 && t < T('saw')) mode = 'ring';
    else if (t > T('made') - .1 && t < T('Only')) { mode = 'bank'; a = { n: Math.max(1, nTr) }; }
    else if (t > T('executives') - .1) mode = 'masks';
    else if (t < T('You')) a = { talker: 'boss', mouth: talk() };
    drawMonitor(t, mode, a);
    dyn.screenGlow.color.set(mode === 'bank' || mode === 'email' ? '#e8f0ff' : mode === 'masks' ? '#6aff9a' : '#8ab4ff');
    // the worker: at the window with a coffee for "You see ... Hong Kong", otherwise at the desk
    const atWindow = t > T('You') - .05 && t < T('finance') - .05;
    const happy = t < T('Every') || (t > T('voices') - .1 && t < T('made') + .6);
    const worried = t > A('asking') && t < A('invited');
    const phone = t > A('checked') && t < A('Everyone');
    const shock = t > A('truth');
    const typing = (t > A('finance') && t < A('email')) || (t > A('made') && t < A('about') + .4);
    if (atWindow) {
      put('worker', V(-1.0, 0, -1.9), { expr: 'smile', look: -.6, lookY: .1, blink: bl(1), armR: [100, -70], propR: 'cup', armL: [20, -10], shade: '#e0c8d8', rim: { color: '#ffb890', a: .5 } }, .95);
    } else {
      const s = put('worker', V(.42, -.18, .62), { expr: shock ? 'surprised' : worried ? 'focused' : phone ? 'worried' : happy ? 'smile' : 'neutral', look: phone ? .3 : 0, lookY: 0, gazeY: typing ? -.6 : 0,
        blink: bl(1, A('asking'), A('voices'), A('truth')), noLegs: true,
        armR: phone ? [150, -150] : typing ? [40 + 12 * Math.sin(t * 22), -70] : worried ? [120, -150] : [50, -40], propR: phone ? 'phone' : null,
        armL: typing ? [40 + 12 * Math.sin(t * 19 + 1), -70] : [45, -30], lean: shock ? -4 : 0, shade: '#e8d0d8', rim: { color: '#8ab4ff', a: .4 } }, .95);
      s.castFrom(V(-.5, 1.3, -.1));
    }
    if (Math.abs(t - T('truth')) < .05) flash = .15;
  } else if (set === 'call') {
    // the four people behind the tiles; the CFO talks; the glitches; at the end they peel away into code
    const people = { boss: 0, col1: 1, col2: 2, worker: 3 };
    for (const [k, i] of Object.entries(people)) {
      const [tx, ty, tz] = TILES[k];
      const h = LOOK[k].height * .95;
      const nod = (t > A('saw') && t < A('voices')) ? Math.sin(t * 6 + i) * 3 : 0;
      const isBoss = k === 'boss';
      const g1 = isBoss ? glitch1 : 0;
      const p = put(k, V(100 + tx, ty + .1 - h * .82, tz), { expr: k === 'worker' ? (t > T('Everyone') ? 'surprised' : 'smile') : t > T('Everyone') ? 'neutral' : 'smile', look: 0, lookY: 0,
        mouth: isBoss && t < T('Everyone') ? talk(i) : 0, blink: bl(i + 2), lean: nod,
        armR: (k === 'col1' && t < T('coworkers')) ? [160, -30 + 25 * Math.sin(t * 9)] : [40, -30], armL: [40, -30], shade: '#c8d0f0', rim: { color: '#8aa8ff', a: .3 } }, .95);
      // a glitch: green tint and flicker on the CFO, then on everyone (not the worker) as they peel into code
      const g = Math.max(g1, k === 'worker' ? 0 : peel);
      if (g > 0) { const fl = (Math.sin(t * 61 + i * 7) > 0 ? 1 : .4); p.mat.color.setRGB(1 - .7 * g, 1, 1 - .6 * g); p.mat.opacity = k === 'worker' ? 1 : Math.max(0, 1 - ramp(t, T('AI') - .1, T('deepfake') + .5)) * (g1 > 0 && !peel ? fl : 1); }
      dyn.rims[k].color.set(isBoss && t < T('Everyone') ? '#4ac86e' : (g > .2 && k !== 'worker') ? '#4aff8a' : '#8aa8ff');
    }
    if (Math.abs(t - T('fake')) < .05 || Math.abs(t - T('Everyone')) < .05) flash = .25;
  } else {
    // headquarters: the real CFO answers the phone, confused; then on the stage, filmed
    const onStage = t > T('copied') - .1;
    dyn.rec.visible = Math.sin(t * 8) > 0;
    if (onStage) {
      const p = put('cfo', V(204.5, .25, -.95), { expr: 'smile', look: .2, lookY: 0, mouth: talk(), blink: bl(7), armR: [110 + 20 * Math.sin(t * 4), -40], armL: [60, -30], shade: '#e0e0e8', rim: { color: '#fff4e0', a: .4 } }, .95);
      p.castFrom(V(204.7, 4.5, 2));
    } else {
      const confused = t > A('learn');
      const p = put('cfo', V(200, -.2, -.85), { expr: confused ? 'worried' : 'neutral', look: .3, lookY: 0, mouth: t > A('checked') && t < A('learn') ? talk(2) : 0, blink: bl(7, A('learn')), noLegs: true,
        armR: t > T('Only') + .3 ? [150, -150] : [60, -30], propR: t > T('Only') + .3 ? 'phone' : null, armL: confused ? [130, -120] : [50, -30], shade: '#e0e0e8', rim: { color: '#fff4e0', a: .3 } }, .95);
      p.castFrom(V(196, 5, -6), true);
    }
  }
  for (const s of Object.values(smokes)) s.update(t);
  const look = { coc: 0, focus: 6, range: 8 };
  Object.assign(look, { sat: 1.15, lift: [.05, .05, .08], gamma: .95, bloom: set === 'office' ? .6 : .45, vignette: .14, flash });
  look.tint = GRADE[set];
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: place tag, transfer counter, glitch bars and code, the stamp, the "how" diagram
function proj(v, ctx) { const p = v.clone().project(dyn.camRef); const Hh = ctx.H || ctx.W * 16 / 9; return [(p.x + 1) / 2 * ctx.W, (1 - p.y) / 2 * Hh]; }
export function overlay(g, t, ctx) {
  const T = W, Wd = ctx.W, Hh = ctx.H || Wd * 16 / 9, s = Wd / 1080;
  const x = dyn.camRef ? dyn.camRef.position.x : 0;
  const pill = (txt, cx, cy, fs, bg, fg, a = 1) => { g.save(); g.globalAlpha = a; g.font = `${fs * s}px ${FONT}`; const tw = g.measureText(txt).width; g.fillStyle = bg; g.strokeStyle = '#2a1a2c'; g.lineWidth = 8 * s; g.beginPath(); g.roundRect(cx - tw / 2 - 34 * s, cy - fs * .75 * s, tw + 68 * s, fs * 1.5 * s, fs * .5 * s); g.fill(); g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, cy + 3 * s); g.restore(); };
  // place and date
  { const a = T('You') - .05, b = T('email') - .1; if (t > a && t < b) pill('HONG KONG · JAN 2024', 540 * s, 250 * s, 58, '#fbf6ea', '#2a1a2c', Math.min(1, (t - a) / .15, (b - t) / .1)); }
  // the transfer counter
  { const a = T('fifteen') - .1, b = T('Only') - .05;
    if (t > a && t < b) {
      const k = ramp(t, a, T('dollars') + .2), n = Math.max(1, Math.round(15 * k)), m = Math.round(25000000 * k / 1000) * 1000;
      const al = Math.min(1, (t - a) / .15, (b - t) / .1);
      g.save(); g.globalAlpha = al; g.translate(540 * s, 300 * s);
      g.fillStyle = '#fbf6ea'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s; g.beginPath(); g.roundRect(-400 * s, -130 * s, 800 * s, 260 * s, 40 * s); g.fill(); g.stroke();
      g.fillStyle = '#2a1a2c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${56 * s}px ${FONT}`; g.fillText(`TRANSFER ${n} / 15`, 0, -55 * s);
      g.fillStyle = '#1a8a4a'; g.font = `${92 * s}px ${FONT}`; g.fillText('$' + m.toLocaleString('en-US'), 0, 50 * s);
      g.restore();
    } }
  // the CFO on the phone: "What video call?"
  { const a = T('learn') + .05, b = T('truth') - .05;
    if (t > a && t < b) { const k = Math.min(1, (t - a) / .12, (b - t) / .08), pop = 1 + .12 * Math.sin(Math.PI * Math.min(1, (t - a) / .15));
      g.save(); g.globalAlpha = k; g.translate(540 * s, 360 * s); g.scale(pop, pop);
      g.fillStyle = '#fbf6ea'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s; g.beginPath(); g.roundRect(-330 * s, -90 * s, 660 * s, 170 * s, 55 * s); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-30 * s, 78 * s); g.lineTo(10 * s, 150 * s); g.lineTo(40 * s, 78 * s); g.closePath(); g.fill(); g.stroke(); g.fillRect(-26 * s, 68 * s, 62 * s, 16 * s);
      g.fillStyle = '#2a1a2c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${70 * s}px ${FONT}`; g.fillText('What video call?', 0, -4 * s);
      g.restore(); } }
  // glitch bars over the CFO tile (hook) and over all tiles (the reveal), with green code rain
  if (x > 50 && x < 150 && dyn.camRef) {
    const tiles = [];
    const g1 = t > T('fake') - .1 && t < T('fake') + .6;
    const g2 = t > T('Everyone') + .05 && t < T('copied') - .05;
    if (g1) tiles.push('boss');
    if (g2) tiles.push('boss', 'col1', 'col2');
    for (const k of tiles) {
      const [tx, ty] = TILES[k]; const [ax, ay] = proj(V(100 + tx - TW / 2, ty + TH / 2, .35), ctx), [bx, by] = proj(V(100 + tx + TW / 2, ty - TH / 2, .35), ctx);
      const R = rng(Math.floor(t * 20) + k.length * 13);
      g.save(); g.beginPath(); g.rect(ax, ay, bx - ax, by - ay); g.clip();
      for (let i = 0; i < 7; i++) { const yy = ay + R() * (by - ay), hh = (4 + R() * 26) * s; g.fillStyle = ['rgba(255,40,90,.55)', 'rgba(40,220,255,.55)', 'rgba(80,255,140,.5)'][i % 3]; g.fillRect(ax + (R() - .5) * 40 * s, yy, bx - ax, hh); }
      if (g2) { const k2 = ramp(t, T('Everyone') + .1, T('AI')); g.fillStyle = `rgba(6,20,12,${.75 * k2})`; g.fillRect(ax, ay, bx - ax, by - ay); g.fillStyle = '#4aff8a'; g.font = `${30 * s}px monospace`;
        for (let c = 0; c < 9; c++) for (let r = 0; r < 12; r++) { if (R() < .45) continue; g.globalAlpha = k2 * (.4 + R() * .6); g.fillText(R() < .5 ? '1' : '0', ax + c * (bx - ax) / 9, ay + ((r * 40 * s + t * 400 * s + c * 37 * s) % (by - ay))); } g.globalAlpha = 1; }
      g.restore();
    }
  }
  // the stamp
  { const a = T('deepfake') - .05, b = T('copied') - .05;
    if (t > a && t < b) { const k = Math.min(1, (t - a) / .1), sc = 1.6 - .6 * k;
      g.save(); g.globalAlpha = Math.min(1, k * 1.5, (b - t) / .08); g.translate(540 * s, 1150 * s); g.rotate(-.12); g.scale(sc, sc);
      g.strokeStyle = '#d8241e'; g.lineWidth = 14 * s; g.fillStyle = 'rgba(251,246,234,.9)'; g.beginPath(); g.roundRect(-360 * s, -90 * s, 720 * s, 180 * s, 24 * s); g.fill(); g.stroke();
      g.fillStyle = '#d8241e'; g.font = `${110 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AI DEEPFAKE', 0, 8 * s);
      g.restore(); } }
  // how it was done: public videos -> AI copy (three video thumbnails, an arrow, a mask)
  { const a = T('public') - .1, b = T('executives') + .1;
    if (t > a && t < b) { const k = Math.min(1, (t - a) / .2, (b - t) / .1);
      g.save(); g.globalAlpha = k; const x0 = 90 * s, y0 = 220 * s, w = 900 * s, h = 360 * s;
      g.fillStyle = 'rgba(251,246,234,.95)'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s; g.beginPath(); g.roundRect(x0, y0, w, h, 32 * s); g.fill(); g.stroke();
      for (let i = 0; i < 3; i++) { const vx = x0 + 50 * s, vy = y0 + 40 * s + i * 95 * s; const ki = ramp(t, a + i * .15, a + i * .15 + .2); g.globalAlpha = k * ki;
        g.fillStyle = '#2a3a7a'; g.beginPath(); g.roundRect(vx, vy, 230 * s, 80 * s, 10 * s); g.fill(); g.stroke();
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(vx + 100 * s, vy + 20 * s); g.lineTo(vx + 140 * s, vy + 40 * s); g.lineTo(vx + 100 * s, vy + 60 * s); g.closePath(); g.fill();
        g.fillStyle = '#d8241e'; g.fillRect(vx + 8 * s, vy + 68 * s, 120 * s, 6 * s); }
      g.globalAlpha = k * ramp(t, a + .5, a + .75);
      g.fillStyle = '#2a1a2c'; g.beginPath(); g.moveTo(x0 + 330 * s, y0 + 170 * s); g.lineTo(x0 + 520 * s, y0 + 170 * s); g.lineTo(x0 + 520 * s, y0 + 135 * s); g.lineTo(x0 + 580 * s, y0 + 185 * s); g.lineTo(x0 + 520 * s, y0 + 235 * s); g.lineTo(x0 + 520 * s, y0 + 200 * s); g.lineTo(x0 + 330 * s, y0 + 200 * s); g.closePath(); g.fill();
      g.font = `${44 * s}px ${FONT}`; g.textAlign = 'center'; g.fillText('AI', x0 + 440 * s, y0 + 120 * s);
      // the copied face: a mask with a seam of code
      const mx = x0 + 730 * s, my = y0 + 175 * s; g.globalAlpha = k * ramp(t, a + .7, a + .95);
      g.fillStyle = '#fbf6ea'; g.lineWidth = 8 * s; g.beginPath(); g.ellipse(mx, my, 95 * s, 110 * s, 0, 0, 6.29); g.fill(); g.stroke();
      g.fillStyle = '#9a9aa4'; g.beginPath(); g.ellipse(mx, my - 60 * s, 85 * s, 45 * s, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#2a1a2c'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(mx + sx * 32 * s, my - 5 * s, 10 * s, 14 * s, 0, 0, 6.29); g.fill(); } g.beginPath(); g.ellipse(mx, my + 35 * s, 30 * s, 9 * s, 0, 0, 6.29); g.fill();
      g.strokeStyle = '#4ac86e'; g.lineWidth = 6 * s; g.setLineDash([10 * s, 8 * s]); g.beginPath(); g.moveTo(mx, my - 110 * s); g.lineTo(mx + 10 * s, my); g.lineTo(mx - 5 * s, my + 110 * s); g.stroke(); g.setLineDash([]);
      g.restore(); } }
}
