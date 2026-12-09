// Balina ve Kanocu (Valuable Minds N01) — Feb 2025, Strait of Magellan: a humpback briefly engulfed a young kayaker and let
// him go; his father filmed it. Facts and sources: kanallar/valuable-minds/Valuable_Minds_50_Modern_Stories.md (N01).
// The match inside the mouth is an obvious gag (speech bubble), never narrated as fact. Characters are generic stand-ins.
// Sets (x): SEA, cold bright Patagonia with snowy peaks and a lighthouse (0) · MOUTH, inside the whale's mouth (100) ·
//           UNDERWATER, the whale gulping a fish school (200).
// Light: SEA = low southern sun (key, in frame) against blue-grey sky fill; MOUTH = the match flame (key, in frame) against a
// deep blue gloom; UNDERWATER = sun shafts from the surface against deep teal.
import * as THREE from 'three';
import { rng, flat, D } from '/engine/src/paint.js';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke } from '/engine/src/fx.js';

export const NAME = 'balina-kanocu';
export const FPS = 30;
export let DUR = 38;
export const CUES = [];
export const KANAL = 'valuable-minds';   // altyazı ve fontlar kanallar/valuable-minds/kanal.js'ten gelir

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
let W;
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
    if (/Box|Cylinder|Capsule|Sphere|Cone/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function ctex(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
function box(g, sx, sy, sz, x, y, z, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); g.add(b); return b; }
function cyl(g, r0, r1, h, x, y, z, m, seg = 14) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); g.add(c); return c; }

// ---------------------------------------------------------------- sky, sea
const PAN = { R: 90, y0: -8, H: 70 };
function skyTex() {
  const Wc = 4096, Hc = 1024, [c, g] = canvas(Wc, Hc), R = rng(5);
  const Y = y => Hc * (1 - (y - PAN.y0) / PAN.H);
  const sky = g.createLinearGradient(0, 0, 0, Y(0));
  sky.addColorStop(0, D('#3a6ac0')); sky.addColorStop(.65, D('#8ab4e8')); sky.addColorStop(1, D('#e6eef8'));
  g.fillStyle = sky; g.fillRect(0, 0, Wc, Y(0) + 2);
  for (let i = 0; i < 18; i++) { const x = R() * Wc, y = Y(10 + R() * 18); g.fillStyle = D('#ffffff', .85); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 48 - 90, y + Math.sin(k) * 12, 90 + R() * 40, 20 + R() * 10, 0, 0, 6.29); g.fill(); } }
  // snowy Patagonian peaks with dark rock flanks
  const P = [];
  for (let x = 0; x <= Wc; x += 10) { const a = x / Wc * 6.283; P.push([x, Y(2 + 7 * (.55 + .3 * Math.sin(a * 3 + 1) + .2 * Math.abs(Math.sin(a * 9 + 2)) + .06 * Math.sin(a * 31)))]); }
  g.fillStyle = D('#5a6a8a'); g.beginPath(); g.moveTo(0, Y(0)); P.forEach(p => g.lineTo(...p)); g.lineTo(Wc, Y(0)); g.fill();
  g.save(); g.beginPath(); g.moveTo(0, Y(0)); P.forEach(p => g.lineTo(...p)); g.lineTo(Wc, Y(0)); g.clip(); g.fillStyle = D('#f4f8ff');
  g.beginPath(); g.moveTo(0, 0); P.forEach(([x, y]) => g.lineTo(x, y + 26 + Math.sin(x * .03) * 12)); g.lineTo(Wc, 0); g.fill(); g.restore();
  g.strokeStyle = D('#2a3458'); g.lineWidth = 2.5; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
  g.fillStyle = D('#2c4a72'); g.fillRect(0, Y(0), Wc, Hc);
  return ctex(c);
}
function seaTex(base, hi) {
  const [c, g] = canvas(1024, 1024), R = rng(3);
  g.fillStyle = D(base); g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = D(hi, .75); g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 340; i++) { const x = R() * 1024, y = R() * 1024, w = 20 + R() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke(); }
  return ctex(c, [26, 26]);
}
const SUN = V(.55, -.28, .78).normalize();   // low southern sun, ahead-right of the wide shots
function kayak(color) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 2.6, 6, 16), flat(color)); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, .7); hull.position.y = .05; g.add(hull);
  const cock = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .06, 20), flat('#2a2434')); cock.scale.z = 1.3; cock.position.y = .3; g.add(cock);
  return g;
}
function paddle(scene) {
  const g = new THREE.Group(); scene.add(g);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 2.2, 8), flat('#2a2434')); g.add(shaft);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.16, .4, .03), flat('#f2c84a')); b.position.y = s * 1.05; g.add(b); }
  return g;
}

// ---------------------------------------------------------------- the humpback's head (two jaws hinged at the base, pointing up)
function whaleHead() {
  // closed: one smooth head pointing up out of the sea. Open: two half shells part like a beak, pink inside, baleen on the top jaw
  const g = new THREE.Group();
  const skin = flat('#5a78a8', { emissive: new THREE.Color('#203a62') });
  const belly = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: new THREE.Color('#40485a'), map: (() => { const [c, x] = canvas(512, 256); x.fillStyle = D('#e8eef6'); x.fillRect(0, 0, 512, 256); x.strokeStyle = D('#8a98b4'); x.lineWidth = 8; for (let i = 0; i < 256; i += 20) { x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } return ctex(c); })() });
  const pink = new THREE.MeshLambertMaterial({ color: '#e07a8c', emissive: new THREE.Color('#5a1a2a'), side: THREE.DoubleSide });
  const RX = 1.8, RY = 3.3, RZ = 1.15;
  const jaws = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); g.add(piv);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24, s > 0 ? 0 : Math.PI, Math.PI), s > 0 ? skin : belly); shell.material.side = THREE.DoubleSide;
    shell.scale.set(RX, RY, RZ); shell.position.y = RY; piv.add(shell);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 40), pink); cap.scale.set(RX * .97, RY * .97, 1); cap.position.set(0, RY, s * .01); piv.add(cap);
    if (s > 0) {
      const R = rng(9);
      for (let i = 0; i < 16; i++) { const th = .25 + R() * 1.1, ph = .4 + R() * 2.3; const k = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), skin); k.position.set(-Math.cos(ph) * Math.sin(th) * RX, RY + Math.cos(th) * RY, Math.sin(ph) * Math.sin(th) * RZ); piv.add(k); }
      // baleen: dark comb along the rim of the top jaw
      for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + (i / 33) * Math.PI * 2; const ex = Math.cos(a) * RX * .9, ey = RY + Math.sin(a) * RY * .9; if (ey < .6) continue; const bl = new THREE.Mesh(new THREE.BoxGeometry(.07, .5, .05), flat('#2a2434')); bl.position.set(ex, ey, .04); bl.rotation.z = a + Math.PI / 2; bl.userData.noShadow = true; piv.add(bl); }
    } else {
      const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), flat('#c85a70', { emissive: new THREE.Color('#401020') })); tongue.scale.set(RX * .7, RY * .55, .3); tongue.position.set(0, RY * .8, -.05); piv.add(tongue);
    }
    jaws.push(piv);
  }
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), flat('#14141c')); eye.position.set(s * 1.55, 1.1, .35); g.add(eye); }
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(new THREE.CapsuleGeometry(.25, 3.4, 4, 10), flat('#e8eef6')); fin.position.set(s * 2.4, .2, 0); fin.rotation.z = s * 1.2; fin.scale.z = .35; g.add(fin); }
  return { g, jaws };
}

// ---------------------------------------------------------------- SEA (x = 0)
function buildSea(scene) {
  const g = new THREE.Group(); scene.add(g);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(PAN.R, PAN.R, PAN.H, 96, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false }));
  pan.position.y = PAN.y0 + PAN.H / 2; pan.userData.noShadow = true; g.add(pan);
  const k = (PAN.R - 3) / Math.hypot(SUN.x, SUN.z);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(3, 40), new THREE.MeshBasicMaterial({ color: HDR(3.4, 3.1, 2.6), fog: false }));
  sun.position.set(-SUN.x * k, 12, -SUN.z * k); sun.lookAt(0, 12, 0); sun.userData.noShadow = true; g.add(sun);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(PAN.R * 2, PAN.R * 2), new THREE.MeshLambertMaterial({ map: seaTex('#2c5a8a', '#b8dcff') })); sea.rotation.x = -Math.PI / 2; g.add(sea); dyn.sea = sea;
  // rocky point with the lighthouse (red cap, a lamp that glows)
  const pt = new THREE.Mesh(new THREE.DodecahedronGeometry(6, 1), flat('#5a5a6a')); pt.position.set(-22, -2.5, -34); pt.scale.set(1.6, .7, 1); g.add(pt);
  const lh = new THREE.Group(); lh.position.set(-22, 1.2, -34); g.add(lh);
  cyl(lh, .7, 1.0, 6, 0, 3, 0, flat('#f4f2ea')); cyl(lh, .75, .75, .9, 0, 2.2, 0, flat('#c83a34')); cyl(lh, .8, .8, .9, 0, 4.6, 0, flat('#c83a34'));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 10), new THREE.MeshBasicMaterial({ color: HDR(3, 2.6, 1.6) })); lamp.position.y = 6.4; lamp.userData.noShadow = true; lh.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(.9, .9, 14), flat('#c83a34')); roof.position.y = 7.2; lh.add(roof);
  // the son's yellow kayak and the father's orange pack raft
  dyn.kSon = kayak('#f6c81a'); g.add(dyn.kSon);
  dyn.raft = kayak('#e86a24'); dyn.raft.scale.set(.85, 1.2, 1.6); dyn.raft.position.set(-3.4, 0, 2.6); dyn.raft.rotation.y = .5; g.add(dyn.raft);
  // the bulge of water before the whale breaks the surface, and the foam ring
  dyn.bulge = new THREE.Mesh(new THREE.SphereGeometry(2.4, 28, 14, 0, 6.29, 0, 1.3), new THREE.MeshLambertMaterial({ color: '#3a6a9a', emissive: '#0a2040' })); g.add(dyn.bulge);
  dyn.foam = new THREE.Mesh(new THREE.TorusGeometry(2.6, .25, 8, 40), flat('#f4f8ff')); dyn.foam.rotation.x = Math.PI / 2; g.add(dyn.foam);
  // the dark shape under the surface
  dyn.shadow = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: '#0a1a34', transparent: true, opacity: 0, depthWrite: false })); dyn.shadow.rotation.x = -Math.PI / 2; dyn.shadow.position.y = .02; dyn.shadow.scale.set(1, 2.2, 1); g.add(dyn.shadow);
  const wh = whaleHead(); g.add(wh.g); dyn.whale = wh;
  // the tail waving goodbye far off
  dyn.tail = new THREE.Group(); dyn.tail.position.set(14, 0, -16); g.add(dyn.tail);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), flat('#2a3456')); f.scale.set(1.8, .5, .2); f.position.set(s * 1.4, 2.4, 0); f.rotation.z = -s * .3; dyn.tail.add(f); }
  cyl(dyn.tail, .3, .6, 2.4, 0, 1.0, 0, flat('#2a3456'));
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#cfe0ff', '#3a5a7a', 1.7));
  const sl = new THREE.DirectionalLight('#fff0d8', 3.0); sl.position.copy(SUN.clone().multiplyScalar(-40)); sl.target.position.set(0, 0, 0);
  sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); Object.assign(sl.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 100 }); sl.shadow.bias = -.0006; sl.shadow.normalBias = .04;
  L.add(sl); L.add(sl.target);
  scene.add(L); sets.sea = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- MOUTH (x = 100): pleated pink walls, baleen fringe above, black water below
function buildMouth(scene) {
  const g = new THREE.Group(); g.position.x = 100; scene.add(g);
  const pleat = (() => { const [c, x] = canvas(512, 256); x.fillStyle = D('#d86a84'); x.fillRect(0, 0, 512, 256); x.strokeStyle = D('#8a3454'); x.lineWidth = 10; for (let i = 0; i < 512; i += 40) { x.beginPath(); x.moveTo(i, 0); x.quadraticCurveTo(i + 14, 128, i, 256); x.stroke(); } return ctex(c, [4, 1]); })();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 9, 32, 1, true), new THREE.MeshLambertMaterial({ map: pleat, side: THREE.BackSide, emissive: new THREE.Color('#2a0a18') })); tube.rotation.x = Math.PI / 2; tube.position.set(0, 1.6, -1); g.add(tube);
  for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.6 + (i % 3) * .3, .05), flat('#3a2e3a')); b.position.set(-2.6 + (i % 20) * .27, 3.3, -3 + Math.floor(i / 20) * 2.2); b.userData.noShadow = true; g.add(b); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), new THREE.MeshLambertMaterial({ color: '#1a2a48', emissive: '#060c1c' }));
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), new THREE.MeshLambertMaterial({ color: '#c85a70', emissive: '#300a18' })); tongue.scale.set(2.6, .5, 4); tongue.position.set(0, -.25, -2.2); g.add(tongue); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -1); g.add(water);
  dyn.mKayak = kayak('#f6c81a'); g.add(dyn.mKayak);
  // the match: a stick and a flame (the key light of this set)
  dyn.match = new THREE.Group(); scene.add(dyn.match);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .22, 6), flat('#e8c88a')); stick.position.y = -.08; dyn.match.add(stick);
  dyn.flame = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(5, 3, 1) })); dyn.flame.scale.y = 1.8; dyn.flame.position.y = .06; dyn.flame.userData.noShadow = true; dyn.match.add(dyn.flame);
  const L = new THREE.Group();
  dyn.mHemi = new THREE.HemisphereLight('#6a7ad0', '#2a1430', 1.0); L.add(dyn.mHemi);
  dyn.matchLight = new THREE.PointLight('#ffb050', 0, 12, 1.1); dyn.matchLight.castShadow = true; dyn.matchLight.shadow.mapSize.set(1024, 1024); dyn.matchLight.shadow.bias = -.002; L.add(dyn.matchLight);
  scene.add(L); sets.mouth = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- UNDERWATER (x = 200): sun shafts, a fish school, the whale gulping
function buildUnder(scene) {
  const g = new THREE.Group(); g.position.x = 200; scene.add(g);
  const bg = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ map: (() => { const [c, x] = canvas(64, 512); const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#8ad8f0'); gr.addColorStop(.45, '#1a6a9a'); gr.addColorStop(1, '#06223a'); x.fillStyle = gr; x.fillRect(0, 0, 64, 512); return ctex(c); })(), side: THREE.BackSide, fog: false })); g.add(bg);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: .55, side: THREE.DoubleSide })); surf.rotation.x = Math.PI / 2; surf.position.y = 6; g.add(surf);
  for (let i = 0; i < 7; i++) { const sh = new THREE.Mesh(new THREE.ConeGeometry(1.2, 20, 12, 1, true), new THREE.MeshBasicMaterial({ color: HDR(1.4, 1.8, 2), transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); sh.position.set(-12 + i * 4, -3, -6 + (i % 3) * 3); sh.rotation.z = .15; sh.userData.noShadow = true; g.add(sh); }
  // the whale in side view: a long body, pleated throat ballooning, mouth open
  const wh = new THREE.Group(); wh.position.set(-2, -4, -4); g.add(wh); dyn.uWhale = wh;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), flat('#3a4a66')); body.scale.set(9, 2.2, 2.2); wh.add(body);
  dyn.throat = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshLambertMaterial({ map: (() => { const [c, x] = canvas(512, 128); x.fillStyle = D('#e8eef6'); x.fillRect(0, 0, 512, 128); x.strokeStyle = D('#9aa8c0'); x.lineWidth = 6; for (let i = 0; i < 128; i += 14) { x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } return ctex(c); })() }));
  dyn.throat.scale.set(5, 1.4, 1.8); dyn.throat.position.set(4.5, -1.2, 0); wh.add(dyn.throat);
  dyn.uJaw = new THREE.Group(); dyn.uJaw.position.set(7.5, -.3, 0); wh.add(dyn.uJaw);
  const lj = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), flat('#e8eef6')); lj.scale.set(2.6, .45, 1.6); lj.position.set(1.6, -.3, 0); dyn.uJaw.add(lj);
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(new THREE.CapsuleGeometry(.4, 4.8, 4, 10), flat('#e8eef6')); fin.position.set(3, -1.4, s * 2.2); fin.rotation.set(s * .6, 0, 1.1); fin.scale.z = .3; wh.add(fin); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), flat('#1a1a24')); eye.position.set(6.2, .1, 1.6); wh.add(eye);
  const flukes = new THREE.Group(); flukes.position.set(-9.5, 0, 0); wh.add(flukes); dyn.flukes = flukes;
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), flat('#2a3456')); f.scale.set(1.4, .2, 2.0); f.position.set(-1, 0, s * 1.6); flukes.add(f); }
  // the yellow kayak seen from below, on the surface
  dyn.uKayak = kayak('#f6c81a'); dyn.uKayak.position.set(6, 5.9, -2); g.add(dyn.uKayak);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#bfefff', '#0a2a4a', 1.6));
  const top = new THREE.DirectionalLight('#e8f8ff', 2.2); top.position.set(203, 30, 6); top.target.position.set(200, -4, -4); L.add(top); L.add(top.target);
  scene.add(L); sets.under = { g, L };
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  son: { hat: 'policecap', hatColor: '#c83a34', cloth: '#f08a24', pocket: true, hair: '#2a1e18', height: 1.76 },
  dad: { hat: 'policecap', hatColor: '#3a4a6a', cloth: '#3a6ab0', pocket: true, mustache: true, hair: '#6a6a6a', height: 1.78 },
};

// ---------------------------------------------------------------- CAMERA (a new picture every ~1.3 s)
function cameraPath() {
  const t = W;
  const keys = [
    // hook: the jaws close over the yellow kayak -> he bursts out -> the father with the camera
    { t: 0, pos: [6.5, 2.4, 10], look: [0, 2.6, 0], fov: 52, creep: .6, drift: .04 },
    { t: t('spat') - .02, dur: .28, move: 'whip', pos: [5.5, 1.6, 6.5], look: [-.6, 1.6, 0], fov: 50, creep: .6, drift: .03 },
    { t: t('father') - .02, dur: .28, move: 'whip', pos: [-1.5, 1.1, 4.2], look: [-3.4, .85, 2.6], fov: 44, creep: .6, drift: .03 },
    // "You see, in February 2025 ... his father close by": the calm wide, then the son waving
    { t: t('You') - .02, dur: .3, move: 'whip', pos: [9, 2.8, 12], look: [-2, 1.6, -4], fov: 50, creep: .5, drift: .05 },
    { t: t('paddling') - .02, dur: .3, move: 'whip', pos: [1.8, 1.0, 3.0], look: [0, .7, 0], fov: 44, creep: .6, drift: .03 },
    // "Suddenly the sea rose behind him"
    { t: t('Suddenly') - .02, dur: .3, move: 'whip', pos: [0, .9, 3.6], look: [0, .8, -1.2], fov: 46, creep: .7, drift: .03 },
    // "A humpback surfaced with its mouth wide open and closed over him and his kayak": low, from the water
    { t: t('humpback', 2) - .02, dur: .3, move: 'whip', pos: [6.5, 1.2, 10.5], look: [0, 3.0, -.3], fov: 56, creep: .6, drift: .03 },
    { t: t('closed') - .02, dur: .3, move: 'whip', pos: [-4.2, 2.6, 6.4], look: [0, 2.6, 0], fov: 52, creep: .5, drift: .03 },
    // "For about three seconds, everything went dark and blue": inside the mouth; the match (gag)
    { t: t('three') - .02, dur: .3, move: 'whip', pos: [101.7, 1.7, 3.4], look: [100, 1.1, -1.2], fov: 62, creep: .6, drift: .03 },
    { t: t('dark') - .02, dur: .45, pos: [100.8, 1.1, 2.1], look: [100, .9, -.2], fov: 52, creep: .3, drift: .02 },
    { t: t('blue') + .25, dur: .3, move: 'whip', pos: [101.1, 1.3, 2.6], look: [100, .95, -.3], fov: 54, creep: .25, drift: .02 },
    // "Then the whale let him go": he bursts out and grabs the raft
    { t: t('Then', 2) - .02, dur: .3, move: 'whip', pos: [1.5, 2.0, 8.5], look: [-2.6, 1.0, 2.2], fov: 48, creep: .5, drift: .04 },
    // "It was feeding on fish and caught him by accident": underwater, the whale gulps the school; then fish leap around him
    { t: t('feeding') - .02, dur: .3, move: 'whip', pos: [204, -3.5, 16], look: [204, -3.0, -3], fov: 56, creep: .5 },
    { t: t('accident') - .25, dur: .3, move: 'whip', pos: [.6, 1.9, 8.4], look: [-1.6, 1.1, 1.5], fov: 48, creep: .6, drift: .04 },
    // "And it could never have swallowed him ... far too narrow for a person": the throat diagram; father and son laughing
    { t: t('And', 6) - .02, dur: .3, move: 'whip', pos: [3.0, 2.6, 11.0], look: [-1.6, 1.4, 1.2], fov: 50, creep: .3, drift: .03 },
    { t: t('person') + .3, dur: 1.4, pos: [2.4, 2.8, 11.5], look: [-2.6, 1.9, 2.0], fov: 52, creep: .2 },
  ];
  return new CamPath(keys, { fps: FPS });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .3) * FPS) / FPS;   // ends 0.3 s after the last word (docs/SES.md)
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ab4e8');
  buildSea(scene); buildMouth(scene); buildUnder(scene);
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  dyn.paddle = paddle(scene);
  dyn.cam = cameraPath();
  const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  // spray when the jaws close and when he bursts out; the whale's blow; the fish school; leaping fish; bubbles
  smokes.spray = new Smoke(scene, { color: '#ffffff', maxPoints: 400, H: ctx.H, additive: true });
  smokes.spray.wisps.push({ n: 220, size: .1, alpha: .95, speed: 1.3, on: t => (t < W('swallowed') + .6) || (t > W('spat') - .05 && t < W('spat') + .8) || (t > W('closed') - .2 && t < W('closed') + .8) || (t > W('Then', 2) - .05 && t < W('Then', 2) + .9),
    path: (u, t, i) => { const a = i * 2.39996; return [Math.cos(a) * u * 3, u * 3.4 * (1 - u) * 2, Math.sin(a) * u * 3]; } });
  smokes.fish = new Smoke(scene, { color: '#dfefff', maxPoints: 400, H: ctx.H, additive: true });
  smokes.fish.wisps.push({ n: 320, size: .16, alpha: .9, speed: .35, on: t => true,
    path: (u, t, i) => { const a = hash(i, 1) * 6.28, r = 1 + hash(i, 2) * 3.2; const k = ramp(t, W('feeding') + .3, W('fish') + .6); return [208 + Math.cos(a + u * 6) * r * (1 - .7 * k) - k * 3, -2.5 + Math.sin(a * 2 + u * 4) * r * .5 - k * .8, -4 + Math.sin(a + u * 6) * r * (1 - .7 * k)]; } });
  smokes.leap = new Smoke(scene, { color: '#e8f4ff', maxPoints: 120, H: ctx.H, additive: true });
  smokes.leap.wisps.push({ n: 40, size: .14, alpha: .95, speed: 1.2, on: t => t > W('accident') - .3 && t < W('And', 6),
    path: (u, t, i) => { const a = i * 2.39996; return [Math.cos(a) * (.6 + u * 1.4), Math.sin(u * 3.14) * 1.2, Math.sin(a) * (.6 + u * 1.4)]; } });
  smokes.bubbles = new Smoke(scene, { color: '#dff6ff', maxPoints: 200, H: ctx.H, additive: true });
  smokes.bubbles.wisps.push({ n: 120, size: .08, alpha: .7, speed: .4, on: t => true, path: (u, t, i) => [196 + hash(i, 3) * 16, -8 + u * 14, -6 + hash(i, 4) * 8] });
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  // hicaz score sections: whoosh[0] = first move, whoosh[1] = inside the mouth (sparse), whoosh[2] = the ending
  cue(W('spat') - .2, 'whoosh'); cue(W('three') - .2, 'whoosh'); cue(W('And', 6) - .2, 'whoosh');
  cue(W('feeding') - .25, 'rise', { dur: .3, gain: .6 });
  cue(0, 'sfxlevel', { db: -6 });
  const amb = (name, a, b, extra = {}) => cue(a, 'amb', { name, dur: b - a, ...extra });
  amb('sea', 0, W('three') + .1); amb('mouth', W('three') - .1, W('Then', 2) + .1); amb('sea', W('Then', 2) - .1, W('feeding') + .1);
  amb('underwater', W('feeding') - .1, W('accident') - .1); amb('sea', W('accident') - .3, DUR);
  cue(.02, 'gulp'); cue(W('swallowed') + .3, 'splash'); cue(W('spat') - .05, 'splash', { gain: 1.2 });
  cue(W('rose') - .1, 'rumble'); cue(W('surfaced') - .1, 'splash', { gain: 1.3 }); cue(W('surfaced') + .2, 'blow'); cue(W('closed') + .05, 'gulp');
  cue(W('dark') - .05, 'match'); cue(W('blue') + .15, 'pop');
  cue(W('Then', 2) + .05, 'splash', { gain: 1.2 }); cue(W('fish') - .1, 'gulp', { gain: .8 }); cue(W('accident') - .2, 'splash', { gain: .5 });
  cue(W('never') + .05, 'pop'); cue(W('person') + .4, 'laugh', { gain: .7 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { sea: [1.0, 1.02, 1.06], mouth: [1.04, 1.0, 1.04], under: [.98, 1.04, 1.08] };
const FACE = { sea: [.99, .99, 1], mouth: [1, .97, .95], under: [.98, 1, 1] };
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;
  const x = cam.position.x;
  const set = x < 50 ? 'sea' : x < 150 ? 'mouth' : 'under';
  for (const s of Object.keys(sets)) { sets[s].g.visible = s === set; sets[s].L.visible = s === set; }
  for (const c of Object.values(cast)) { c.hide(); c.mat.opacity = 1; c.mat.color.setRGB(1, 1, 1); }
  dyn.paddle.visible = false; dyn.match.visible = false;
  scene.background.set(set === 'mouth' ? '#06081a' : set === 'under' ? '#0e4a74' : '#8ab4e8');
  const tint = FACE[set].map((v, i) => v / GRADE[set][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const put = (name, p, opts, sc = 1) => { const c = cast[name]; c.show(); c.place(p.x, p.y, p.z, cam, tint, sc, 0); c.draw({ lit: 1, ...opts }); return c; };
  const bob = k => Math.sin(t * 1.7 + k) * .04;
  let flash = 0;
  for (const s of [dyn.sea]) s.material.map.offset.set(t * .006, t * .012);

  if (set === 'sea') {
    const sh = '#d8e0f0', rim = { color: '#fff0d0', a: .35 };
    // the whale's head: rises with the jaws open, closes, opens to let him go, sinks
    const W1 = [ramp(t, -.6, .2), ramp(t, T('swallowed') - .1, T('swallowed') + .3), ramp(t, T('spat') - .2, T('spat') + .2)];   // hook: rise, close, open
    const W2 = [ramp(t, T('surfaced') - .5, T('surfaced') + .3), ramp(t, T('closed') - .1, T('closed') + .35), ramp(t, T('Then', 2) - .15, T('Then', 2) + .2)];
    const inHook = t < T('You') - .1, inStrike = t > T('Suddenly') && t < T('feeding');
    let rise = 0, open = 0;
    if (inHook) { rise = W1[0] * (1 - ramp(t, T('spat') + .3, T('father'))); open = (1 - W1[1]) + W1[2]; }
    else if (inStrike) { rise = W2[0] * (1 - ramp(t, T('Then', 2) + .3, T('It') - .2)); open = Math.min(1, (1 - W2[1]) + W2[2]); }
    dyn.whale.g.visible = rise > .01; dyn.whale.g.position.set(.2, lerpN(-7, -1.6, rise), -.1);
    dyn.whale.jaws[0].rotation.x = -.55 * open; dyn.whale.jaws[1].rotation.x = .55 * open;
    // the bulge and the dark shape before it breaks the surface
    const bulge = inStrike ? ramp(t, T('rose') - .2, T('rose') + .4) * (1 - ramp(t, T('surfaced') - .2, T('surfaced'))) : 0;
    dyn.bulge.visible = bulge > .01; dyn.bulge.position.set(0, -2.2 + bulge * 1.0, -1.4); dyn.foam.visible = rise > .05 && rise < .99 || bulge > .3; dyn.foam.position.set(0, .05, -.2); dyn.foam.scale.setScalar(.8 + rise * .6);
    dyn.shadow.material.opacity = inStrike ? .55 * ramp(t, T('Suddenly'), T('rose')) * (1 - rise) : 0;
    // the tail waving goodbye at the end
    dyn.tail.visible = t > T('And', 6) - .3; dyn.tail.rotation.z = Math.sin(t * 2) * .2;
    // the son: hidden while inside the jaws
    const inside = (inHook && W1[1] > .6 && W1[2] < .3) || (inStrike && W2[1] > .6 && W2[2] < .3);
    const late = t > T('Then', 2) + .2;
    const kp = late ? V(-2.4, 0, 2.2) : V(0, 0, 0);
    dyn.kSon.visible = !inside; dyn.kSon.position.set(kp.x, bob(0), kp.z); dyn.kSon.rotation.set(0, late ? .4 : 0, Math.sin(t * 1.3) * .05);
    dyn.raft.position.y = bob(2);
    if (!inside) {
      const scared = (inHook && t < T('father')) || (t > A('rose') && t < T('accident') + .6);
      const laugh = t > A('person') - .3 || (t > A('February') && t < A('Suddenly'));
      const wave = t > A('February') && t < A('Suddenly');
      const s = put('son', V(kp.x, -.37 + bob(0), kp.z), { expr: scared ? 'surprised' : laugh ? 'laugh' : 'focused', look: wave ? -.5 : .2, lookY: 0, blink: bl(1, A('rose'), A('person')), noLegs: true,
        armR: wave ? [160, -30 + 25 * Math.sin(t * 9)] : late ? [80, -30] : [70, -20], armL: late ? [100, -40] : [70, -20], shade: sh, rim }, .92);
      s.castFrom(SUN, true);
      if (!late && !wave) { const hl = s.hand(-1), hr = s.hand(1); if (hl && hr) { dyn.paddle.visible = true; const c = hl.clone().add(hr).multiplyScalar(.5); dyn.paddle.position.copy(c); dyn.paddle.quaternion.setFromUnitVectors(V(0, 1, 0), hr.clone().sub(hl).normalize()); dyn.paddle.rotateX(Math.sin(t * 4) * .2); } }
    }
    // the father in his raft, filming
    const shock = (inHook && t > A('swallowed') && t < T('You')) || (t > A('closed') && t < A('let'));
    put('dad', V(-3.4, -.3 + bob(2), 2.6), { expr: shock ? 'surprised' : t > A('person') - .3 ? 'laugh' : 'smile', look: .6, lookY: 0, blink: bl(2, A('swallowed'), A('closed')), noLegs: true,
      armR: [110, -30], propR: 'camera', armL: shock ? [150, -20] : [90, -20], shade: sh, rim }, .92);
    cast.dad.castFrom(SUN, true);
  } else if (set === 'mouth') {
    // dark and blue, then the match: he strikes it, the flame lights his face, the speech bubble
    const lit = t > A('dark');
    const k = ramp(t, A('dark'), A('dark') + .15);
    dyn.mHemi.intensity = 1.0 + .2 * k;
    dyn.flame.scale.set(1 + .1 * Math.sin(t * 25), 1.8 + .3 * Math.sin(t * 19), 1);
    const s = put('son', V(100, -.37, 0), { expr: lit ? 'surprised' : 'worried', look: .1, lookY: lit ? .2 : -.4, gazeY: lit ? .4 : -1, blink: bl(3, A('dark')), noLegs: true,
      armR: lit ? [150, -10] : [70, -20], armL: lit ? [90, -10] : [70, -20], lit: lit ? 1 : .2, shade: '#c8b8c8', rim: { color: '#ffb050', a: lit ? .6 : 0 } }, .92);
    if (lit) { const h = s.hand(1); if (h) { dyn.match.visible = true; dyn.match.position.copy(h).add(V(0, .1, .05)); dyn.matchLight.position.copy(h).add(V(0, .15, .1)); } dyn.matchLight.intensity = 8 * k * (1 + .08 * Math.sin(t * 23)); }
    else dyn.matchLight.intensity = 0;
    if (Math.abs(t - T('dark')) < .05) flash = .2;
    s.castFrom(dyn.matchLight.position);
  } else {
    // underwater: the whale lunges through the school, the throat balloons
    const g = ramp(t, T('feeding') + .1, T('fish') + .5);
    dyn.uWhale.position.x = lerpN(-6, 2, g); dyn.uWhale.rotation.z = .12 - g * .1;
    dyn.uJaw.rotation.z = -.5 * Math.sin(Math.min(1, g * 1.3) * Math.PI);
    dyn.throat.scale.set(5 + g * .8, 1.4 + g * 1.3, 1.8 + g * .9);
    dyn.flukes.rotation.z = Math.sin(t * 3) * .25;
    dyn.uKayak.position.y = 5.9 + Math.sin(t * 2) * .05;
  }
  for (const s of Object.values(smokes)) s.update(t);
  const look = { coc: 0, focus: 6, range: 8 };
  if (set === 'mouth') Object.assign(look, { focus: cam.position.distanceTo(V(100, 1, 0)), coc: 3, range: 1.5 });
  Object.assign(look, { sat: 1.2, lift: set === 'mouth' ? [.03, .03, .07] : [.05, .06, .08], gamma: set === 'mouth' ? .9 : .95, bloom: set === 'mouth' ? .8 : .5, vignette: set === 'mouth' ? .3 : .12, flash });
  look.tint = GRADE[set];
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: the speech bubble (gag) and the throat diagram
export function overlay(g, t, ctx) {
  const T = W, Wd = ctx.W, s = Wd / 1080;
  // the gag: "Wow... I'm inside a whale right now?!"
  const b0 = T('blue') - .05, b1 = T('Then', 2) - .05;
  if (t > b0 && t < b1) {
    const k = Math.min(1, (t - b0) / .15), out = Math.min(1, (b1 - t) / .1), pop = 1 + .15 * Math.sin(Math.PI * Math.min(1, k));
    g.save(); g.globalAlpha = Math.min(k, out); g.translate(540 * s, 330 * s); g.scale(pop, pop);
    g.fillStyle = '#fbf6ea'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s;
    g.beginPath(); g.roundRect(-380 * s, -110 * s, 760 * s, 200 * s, 60 * s); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40 * s, 88 * s); g.lineTo(10 * s, 160 * s); g.lineTo(40 * s, 88 * s); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fbf6ea'; g.fillRect(-36 * s, 78 * s, 74 * s, 16 * s);
    g.fillStyle = '#2a1a2c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${62 * s}px ${FONT}`;
    g.fillText('Wow... I\'m inside', 0, -38 * s); g.fillText('a whale right now?!', 0, 36 * s);
    g.restore();
  }
  // the throat diagram: a whale outline whose throat narrows to a small ring, a person outline that cannot fit
  const d0 = T('never') - .1, d1 = DUR - .2;
  if (t > d0 && t < d1) {
    const k = Math.min(1, (t - d0) / .2);
    g.save(); g.globalAlpha = k;
    const x0 = 110 * s, y0 = 230 * s, w = 860 * s, h = 520 * s;
    g.fillStyle = 'rgba(251,246,234,.95)'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s;
    g.beginPath(); g.roundRect(x0, y0, w, h, 32 * s); g.fill(); g.stroke();
    // whale outline
    g.fillStyle = '#3a4a66'; g.beginPath(); g.ellipse(x0 + 330 * s, y0 + 230 * s, 250 * s, 110 * s, 0, 0, 6.29); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x0 + 80 * s, y0 + 230 * s); g.lineTo(x0 + 20 * s, y0 + 160 * s); g.lineTo(x0 + 40 * s, y0 + 230 * s); g.lineTo(x0 + 20 * s, y0 + 300 * s); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(x0 + 500 * s, y0 + 200 * s, 12 * s, 0, 6.29); g.fill();
    // the throat: a narrow ring with a red outline, a fish fits, a person does not
    const tk = ramp(t, d0 + .2, d0 + .7);
    g.strokeStyle = '#d8241e'; g.lineWidth = 10 * s; g.beginPath(); g.arc(x0 + 430 * s, y0 + 250 * s, 26 * s, 0, 6.29); g.stroke();
    g.fillStyle = '#f2c84a'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s; g.beginPath(); g.ellipse(x0 + 430 * s, y0 + 250 * s, 16 * s, 8 * s, 0, 0, 6.29); g.fill(); g.stroke();
    // a person outline on the right with a big red X
    g.globalAlpha = k * tk; g.strokeStyle = '#2a1a2c'; g.lineWidth = 9 * s; g.fillStyle = '#f08a24';
    const px = x0 + 720 * s, py = y0 + 250 * s;
    g.beginPath(); g.arc(px, py - 110 * s, 40 * s, 0, 6.29); g.fillStyle = '#fbf6ea'; g.fill(); g.stroke();
    g.fillStyle = '#f08a24'; g.beginPath(); g.roundRect(px - 50 * s, py - 66 * s, 100 * s, 160 * s, 30 * s); g.fill(); g.stroke();
    g.strokeStyle = '#d8241e'; g.lineWidth = 16 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 90 * s, py - 150 * s); g.lineTo(px + 90 * s, py + 110 * s); g.moveTo(px + 90 * s, py - 150 * s); g.lineTo(px - 90 * s, py + 110 * s); g.stroke();
    g.globalAlpha = k; g.fillStyle = '#2a1a2c'; g.font = `${50 * s}px ${FONT}`; g.textAlign = 'center';
    g.fillText('THROAT: TOO NARROW', x0 + w / 2, y0 + h - 50 * s);
    g.restore();
  }
}
