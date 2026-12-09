// Buz Adam (Valuable Minds, Ötzi) — two hikers find a man in the ice who turns out to be 5,300 years old.
// Fast cutting: a new picture every ~1.2 s, people in every shot. Facts and sources: SCRIPT.md.
// Light: glacier = high sun (warm key) against blue sky fill; lab = warm pendant lamp over the table (key, in frame)
// against a cool x-ray lightbox; valley = low sunset sun + campfire against violet sky. Time-lapse = day/night flicker.
// Story: on 19 Sep 1991 Helmut and Erika Simon, hiking at about 3,210 m near the Tisenjoch in the Ötztal Alps, saw a body
// in the melting ice and thought it was a recently dead mountaineer. Recovery took days; dating showed the man lived
// about 5,300 years ago (Copper Age). His clothes, gear (copper axe, bow, quiver) and even his last meals were preserved.
// The Iceman is shown as a sleeping egg-head figure (non-graphic). The hikers are stand-ins, not likenesses.
// Sets: GLACIER x0 (the find, the rescuers, the helicopter, the ice time-lapse) · LAB x100 · COPPER AGE valley x200.
import * as THREE from 'three';
import { stoneTex, woodTex, painted, flat, rng, shade, D } from '/engine/src/paint.js';
import { Toon, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';

export const NAME = 'buz-adam';
export const FPS = 30;
export let DUR = 42;
export const CUES = [];
export const KANAL = 'valuable-minds';   // altyazı ve fontlar kanallar/valuable-minds/kanal.js'ten gelir

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const SUN = V(.55, -.55, -.63).normalize();   // high alpine sun, from the left and behind the usual camera
const SUN_V = V(-.7, -.25, .67).normalize();  // low sunset sun in the Copper Age valley
const ICE = V(0, 0, 0);                       // where the Iceman lies
let C, W;
let cast = {}, sets = {}, dyn = {}, smokes = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Cone|Sphere|Capsule|Icosahedron|Dodecahedron/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function ctex(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
function dabs(g, w, h, base, n, r, amt, seed) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) { g.fillStyle = shade(base, 1 + (R() - .5) * amt); g.globalAlpha = .25 + R() * .35; g.beginPath(); g.ellipse(R() * w, R() * h, r * (.4 + R()), r * (.2 + R() * .5), R() * 3.14, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
}
function box(g, sx, sy, sz, x, y, z, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); g.add(b); return b; }
function cyl(g, r0, r1, h, x, y, z, m, seg = 10) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); g.add(c); return c; }
function textCard(w, h, draw, pw = 1024, opts = {}) {
  const [c, g] = canvas(pw, Math.round(pw * h / w)); draw(g, c.width, c.height);
  const t = ctex(c); const mat = opts.lit ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshBasicMaterial({ map: t, transparent: !!opts.transparent, depthWrite: !opts.transparent });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.userData.canvas = c; m.userData.tex = t; return m;
}

// ---------------------------------------------------------------- painted textures
function snowTex(rep = [8, 8]) {
  const [c, g] = canvas(1024, 1024), base = '#d6e0f0'; g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); dabs(g, 1024, 1024, '#c4d2ea', 800, 40, .12, 3);
  const R = rng(4); g.strokeStyle = '#c8d6ec'; g.lineWidth = 2; for (let i = 0; i < 200; i++) { const x = R() * 1024, y = R() * 1024; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 6, x + 60, y); g.stroke(); }
  return ctex(c, rep);
}
function iceTex() {
  const [c, g] = canvas(512, 512); g.fillStyle = '#a8d8f0'; g.fillRect(0, 0, 512, 512); dabs(g, 512, 512, '#9ad0ec', 300, 30, .15, 9);
  const R = rng(10); g.strokeStyle = '#e8f6ff'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 120, y + (R() - .5) * 120); g.stroke(); }
  return ctex(c);
}
function meadowTex(rep = [10, 10]) {
  const [c, g] = canvas(1024, 1024), base = '#7ab05a'; g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); dabs(g, 1024, 1024, base, 900, 30, .22, 5);
  const R = rng(6); for (let i = 0; i < 260; i++) { g.fillStyle = ['#f2d84a', '#f4f0ff', '#d86a9a'][Math.floor(R() * 3)]; g.beginPath(); g.arc(R() * 1024, R() * 1024, 3 + R() * 3, 0, 6.29); g.fill(); }
  return ctex(c, rep);
}
const PAN = { R: 60, y0: -6, H: 50 };
function alpPano(evening) {
  const Wc = 4096, Hc = 1024, [c, g] = canvas(Wc, Hc), R = rng(evening ? 51 : 52);
  const Y = y => Hc * (1 - (y - PAN.y0) / PAN.H);
  const sky = g.createLinearGradient(0, 0, 0, Y(0));
  if (evening) { sky.addColorStop(0, D('#4a5ab0')); sky.addColorStop(.6, D('#d89ab8')); sky.addColorStop(1, D('#ffc888')); }
  else { sky.addColorStop(0, D('#3e7ad8')); sky.addColorStop(.7, D('#8ec0f2')); sky.addColorStop(1, D('#dcecff')); }
  g.fillStyle = sky; g.fillRect(0, 0, Wc, Y(0) + 2);
  for (let i = 0; i < 24; i++) { const x = R() * Wc, y = Y(14 + R() * 20); g.fillStyle = D(evening ? '#ffd8d0' : '#ffffff', .8); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 40 - 80, y + Math.sin(k) * 10, 70 + R() * 40, 20 + R() * 12, 0, 0, 6.29); g.fill(); } }
  const ridge = (seed, base, amp, col, snow, ink) => {
    const P = [], r2 = rng(seed), k = [r2() * 6, r2() * 6, r2() * 6];
    for (let x = 0; x <= Wc; x += 12) { const a = x / Wc * 6.283; P.push([x, Y(base + amp * (.5 + .3 * Math.sin(a * 4 + k[0]) + .15 * Math.abs(Math.sin(a * 11 + k[1])) + .06 * Math.sin(a * 29 + k[2])))]); }
    g.fillStyle = D(col); g.beginPath(); g.moveTo(0, Y(-1)); P.forEach(p => g.lineTo(...p)); g.lineTo(Wc, Y(-1)); g.closePath(); g.fill();
    if (snow) { g.save(); g.beginPath(); g.moveTo(0, Y(-1)); P.forEach(p => g.lineTo(...p)); g.lineTo(Wc, Y(-1)); g.closePath(); g.clip(); g.fillStyle = D(snow);
      g.beginPath(); g.moveTo(0, 0); P.forEach(([x, y]) => g.lineTo(x, y + 30 + Math.sin(x * .05) * 14)); g.lineTo(Wc, 0); g.closePath(); g.fill(); g.restore(); }
    g.strokeStyle = D(ink); g.lineWidth = 2.4; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
  };
  if (evening) { ridge(3, 4, 16, '#8a7ab8', '#f4d8e8', '#5a4a88'); ridge(7, 1, 8, '#5a7a6a', null, '#3a5a4a'); }
  else { ridge(3, 4, 18, '#8a9ad8', '#ffffff', '#5a6aa8'); ridge(7, 1, 9, '#6a7ab8', '#f4f8ff', '#3a4a88'); }
  return ctex(c);
}
function panorama(g, evening, sunDir) {
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(PAN.R, PAN.R, PAN.H, 96, 1, true), new THREE.MeshBasicMaterial({ map: alpPano(evening), side: THREE.BackSide, fog: false }));
  pan.position.y = PAN.y0 + PAN.H / 2; pan.userData.noShadow = true; g.add(pan);
  const k = (PAN.R - 2) / Math.hypot(sunDir.x, sunDir.z);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(evening ? 3 : 2.5, 40), new THREE.MeshBasicMaterial({ color: evening ? HDR(3, 2, 1.1) : HDR(3.4, 3.2, 2.8), fog: false }));
  sun.position.set(-sunDir.x * k, 2 - sunDir.y * k, -sunDir.z * k); sun.lookAt(0, sun.position.y, 0); sun.userData.noShadow = true; g.add(sun);
  return { pan, sun };
}

// ---------------------------------------------------------------- GLACIER (x = 0)
function buildGlacier(scene) {
  const g = new THREE.Group(); scene.add(g);
  const geo = new THREE.PlaneGeometry(80, 80, 80, 80); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y); p.setZ(i, d < 2.4 ? -.05 : Math.sin(x * .3) * .5 + Math.cos(y * .23) * .6 + Math.max(0, -y - 6) * .25 + Math.max(0, d - 6) * .08); }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, painted(snowTex([12, 12]))); ground.rotation.x = -Math.PI / 2; g.add(ground);
  // dark rocks poking through, a meltwater pool beside the gully
  const R = rng(5); const rock = painted(stoneTex({ base: '#7a7088', bw: 64, bh: 64 }));
  for (let i = 0; i < 26; i++) { const a = Math.PI + .3 + R() * 2.5, d = 4 + R() * 14; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.3 + R() * .9, 0), rock); r.position.set(Math.cos(a) * d, .1, Math.sin(a) * d - 2); r.scale.y = .6 + R() * .5; r.rotation.y = R() * 3; g.add(r); }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshLambertMaterial({ color: '#6aa8d8', emissive: '#1a3a5a' })); pool.rotation.x = -Math.PI / 2; pool.position.set(-1.6, .01, .8); pool.scale.set(1.4, .7, 1); g.add(pool);
  // the ice patch in the gully (the body lies in it); later it grows and shrinks in the time-lapse
  const iceM = new THREE.MeshLambertMaterial({ map: iceTex(), transparent: true, opacity: .78, emissive: '#2a6a9a', depthWrite: false });
  const ice = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 1.6), iceM); ice.position.set(0, -.5, 0); ice.userData.noShadow = true; g.add(ice); dyn.ice = ice;
  // the Iceman's axe lying by him (it is lifted out in the recovery)
  const axe = new THREE.Group(); axe.position.set(-.9, .04, .2); g.add(axe); dyn.axeObj = axe;
  const h = cyl(axe, .02, .02, .6, 0, 0, 0, flat('#8a5a3a')); h.rotation.z = Math.PI / 2; box(axe, .05, .08, .02, .28, .03, 0, flat('#d88a4a'));
  // the helicopter (1991, red and white)
  const heli = new THREE.Group(); g.add(heli); dyn.heli = heli;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.75, 1.6, 6, 14), flat('#d8343c')); body.rotation.z = Math.PI / 2; heli.add(body);
  const win = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12, 0, 3.2, 0, 1.6), flat('#8ac8f0', { emissive: '#2a4a6a' })); win.position.set(.9, .1, 0); win.rotation.z = -Math.PI / 2; heli.add(win);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(.77, .77, .3, 20), flat('#f4f0f0')); stripe.rotation.z = Math.PI / 2; stripe.position.x = -.4; heli.add(stripe);
  const boom = cyl(heli, .14, .08, 2.6, -2.2, .25, 0, flat('#d8343c')); boom.rotation.z = Math.PI / 2;
  box(heli, .1, .6, .05, -3.4, .5, 0, flat('#f4f0f0'));
  for (const z of [-.6, .6]) { box(heli, 2.2, .05, .05, 0, -.95, z, flat('#3a3a44')); for (const x of [-.6, .6]) box(heli, .05, .3, .05, x, -.8, z, flat('#3a3a44')); }
  const rotor = new THREE.Group(); rotor.position.y = .95; heli.add(rotor); dyn.rotor = rotor; cyl(heli, .06, .06, .25, 0, .82, 0, flat('#3a3a44'));
  for (let k = 0; k < 4; k++) { const b = box(rotor, 4.2, .02, .16, 0, 0, 0, flat('#3a3a44')); b.rotation.y = k * Math.PI / 2; b.geometry.translate(2.1, 0, 0); b.userData.noShadow = true; }
  const tr = new THREE.Group(); tr.position.set(-3.4, .55, .1); heli.add(tr); dyn.tailRotor = tr; for (let k = 0; k < 2; k++) { const b = box(tr, .7, .08, .02, 0, 0, 0, flat('#3a3a44')); b.rotation.z = k * Math.PI / 2; }
  const pans = panorama(g, false, SUN); dyn.glPan = pans;
  const L = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#dfe8ff', '#b8c0d8', 1.9); L.add(hemi); dyn.glHemi = hemi;
  const dl = new THREE.DirectionalLight('#fff4e0', 2.9); dl.position.copy(V(0, 1, 0).addScaledVector(SUN, -30)); dl.target.position.set(0, 1, 0);
  dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 80 }); dl.shadow.bias = -.0006; dl.shadow.normalBias = .04; dl.shadow.radius = 3;
  L.add(dl); L.add(dl.target); dyn.glSun = dl;
  scene.add(L); sets.glacier = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- LAB (x = 100)
function buildLab(scene) {
  const g = new THREE.Group(); g.position.x = 100; scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), painted(stoneTex({ base: '#8a94a8', bw: 96, bh: 96, rep: [8, 6] }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const wm = painted((() => { const [c, x] = canvas(256, 256); x.fillStyle = '#9ab0d4'; x.fillRect(0, 0, 256, 256); dabs(x, 256, 256, '#9ab0d4', 80, 20, .06, 2); x.strokeStyle = '#a8c0bc'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256); return ctex(c, [8, 3]); })());
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), wm); back.position.set(0, 1.6, -2.2); g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), wm); side.position.set(-3.2, 1.6, .6); side.rotation.y = Math.PI / 2; g.add(side);
  // the scanner ring (spins), its table
  const ring = new THREE.Group(); ring.position.set(-1.6, 1.1, -1.2); g.add(ring); dyn.scanRing = ring;
  const tor = new THREE.Mesh(new THREE.TorusGeometry(.75, .22, 16, 40), flat('#f2f4f8')); ring.add(tor);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.75, .225, 6, 40, 1.2), flat('#3a8ad8', { emissive: '#1a4a8a' })); ring.add(band); dyn.scanBand = band;
  box(g, .5, .9, .5, -1.6, .45, -1.2, flat('#c8ccd8')); box(g, 2.2, .1, .6, -1.6, .72, -.4, flat('#e8eaf0'));
  // the wall counter: years roll back from 1991 to about 3300 BC
  const ctr = textCard(1.6, .6, (c, w, h) => {}, 1024); ctr.position.set(.9, 2.15, -2.17); ctr.layers.set(1); g.add(ctr); dyn.counter = ctr;
  box(g, 1.7, .7, .04, .9, 2.15, -2.2, flat('#2a2434'));
  // the artifact table: shoes, grass cape, copper axe, bow, quiver
  const tb = new THREE.Group(); tb.position.set(1.0, 0, -.9); g.add(tb);
  box(tb, 2.6, .06, 1.0, 0, .86, 0, flat('#3a4a6a')); for (const x of [-1.2, 1.2]) for (const z of [-.42, .42]) box(tb, .06, .86, .06, x, .43, z, flat('#a8b0c0'));
  const brown = flat('#8a5a3a');
  for (const x of [-1.0, -.78]) { const sh = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .16, 4, 10), brown); sh.rotation.z = Math.PI / 2; sh.scale.set(1, .6, 1); sh.position.set(x, .93, .2); tb.add(sh); }
  for (let k = 0; k < 18; k++) { const st = cyl(tb, .01, .01, .55, -.45 + k * .025, .9, -.1 + Math.sin(k) * .05, flat(k % 2 ? '#c8a860' : '#a88a48'), 4); st.rotation.x = Math.PI / 2; st.userData.noShadow = true; }
  const axe = new THREE.Group(); axe.position.set(.2, .9, .15); axe.rotation.y = .3; tb.add(axe); const ah = cyl(axe, .02, .02, .6, 0, 0, 0, brown); ah.rotation.z = Math.PI / 2; box(axe, .06, .09, .025, .28, .03, 0, flat('#e08a4a', { emissive: '#3a1a08' }));
  const bow = cyl(tb, .015, .02, 1.8, .7, .91, -.25, flat('#7a4a2a')); bow.rotation.z = Math.PI / 2; bow.rotation.y = .1;
  const quiver = cyl(tb, .07, .06, .8, .75, .95, .25, flat('#a87a4a')); quiver.rotation.z = Math.PI / 2;
  // the microscope and its screen showing preserved grains
  const mic = new THREE.Group(); mic.position.set(2.4, .86, -1.6); g.add(mic);
  box(mic, .3, .04, .3, 0, .02, 0, flat('#3a3a44')); const arm = cyl(mic, .03, .03, .45, -.08, .25, 0, flat('#f2f4f8')); arm.rotation.z = .3; cyl(mic, .05, .04, .25, .02, .38, 0, flat('#3a3a44'));
  const scr = textCard(.9, .6, (c, w, h) => {
    c.fillStyle = '#0e1a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8f0d8'; c.beginPath(); c.arc(w / 2, h / 2, h * .44, 0, 6.29); c.fill();
    const R = rng(8); for (let i = 0; i < 24; i++) { const x = w / 2 + (R() - .5) * h * .7, y = h / 2 + (R() - .5) * h * .7, r = 10 + R() * 18; c.fillStyle = ['#e0b04a', '#a8c86a', '#d88a5a'][i % 3]; c.strokeStyle = '#3a3040'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 6.29); c.fill(); c.stroke(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; c.beginPath(); c.arc(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, 2.5, 0, 6.29); c.fillStyle = '#3a3040'; c.fill(); } }
  }, 900);
  scr.position.set(2.4, 1.75, -2.17); scr.layers.set(1); g.add(scr); box(g, 1.0, .7, .04, 2.4, 1.75, -2.2, flat('#2a2434'));
  // the key light is in the picture: a warm pendant lamp low over the table; a cool x-ray lightbox on the back wall
  const pend = new THREE.Group(); pend.position.set(1.6, 2.15, -.9); g.add(pend);
  cyl(pend, .006, .006, 1.0, 0, .5, 0, flat('#2a2434'));
  const shadeM = new THREE.Mesh(new THREE.CylinderGeometry(.08, .22, .18, 20, 1, true), flat('#2f6a5a', { side: THREE.DoubleSide })); pend.add(shadeM);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), new THREE.MeshBasicMaterial({ color: HDR(4, 3, 1.6) })); bulb.position.y = -.06; bulb.userData.noShadow = true; pend.add(bulb);
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(.9, .6), new THREE.MeshBasicMaterial({ color: HDR(1.5, 1.8, 2.1) })); lb.position.set(-.3, 1.75, -2.16); lb.layers.set(1); g.add(lb);
  box(g, 1.0, .7, .04, -.3, 1.75, -2.2, flat('#3a4a5a'));
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#e0ecff', '#8a9aa8', 1.1));
  const pl = new THREE.PointLight('#ffcb80', 5, 0, 1); pl.position.set(101.6, 2.0, -.9); L.add(pl);
  const k1 = new THREE.SpotLight('#ffd8a0', 8, 0, .9, .5, 1.1); k1.position.set(101.6, 2.05, -.9); k1.target.position.set(100.8, .9, -.9); k1.castShadow = true; k1.shadow.mapSize.set(2048, 2048); k1.shadow.bias = -.0008; k1.shadow.normalBias = .03; k1.shadow.radius = 3; L.add(k1); L.add(k1.target);
  const bl = new THREE.PointLight('#6ab0ff', 3, 4, 1.4); bl.position.set(98.4, 1.2, -.6); L.add(bl);
  scene.add(L); sets.lab = { g, L };
  shadows(g);
}
function drawCounter(label, sub) {
  const ctr = dyn.counter, c = ctr.userData.canvas, g = c.getContext('2d'), w = c.width, h = c.height;
  g.fillStyle = '#16122a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd86a'; g.textAlign = 'center'; g.font = `900 ${h * .52}px "Inter", sans-serif`; g.fillText(label, w / 2, h * .62);
  g.fillStyle = '#8ab8ff'; g.font = `700 ${h * .11}px "Inter", sans-serif`; g.fillText(sub, w / 2, h * .88);
  ctr.userData.tex.needsUpdate = true;
}

// ---------------------------------------------------------------- COPPER AGE VALLEY (x = 200)
function buildValley(scene) {
  const g = new THREE.Group(); g.position.x = 200; scene.add(g);
  const geo = new THREE.PlaneGeometry(80, 80, 60, 60); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * .2) * .4 + Math.max(0, -y - 4) * .35 + Math.cos(y * .3 + x * .1) * .3); }
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, painted(meadowTex([12, 12]))); ground.rotation.x = -Math.PI / 2; g.add(ground);
  // larches, huts with thatched roofs, a fire with smoke, a few goats
  const R = rng(7);
  for (let i = 0; i < 30; i++) { const x = (R() - .5) * 40, z = -6 - R() * 22; const h = 3 + R() * 3; cyl(g, .12, .18, h * .4, x, h * .2, z, flat('#6a4a3a')); const cone = new THREE.Mesh(new THREE.ConeGeometry(.9 + R() * .5, h, 10), flat(R() < .5 ? '#3a7a4a' : '#5a9a4a')); cone.position.set(x, h * .55, z); g.add(cone); }
  const thatch = flat('#c8a050'), wall = painted(woodTex({ base: '#9a6a44', plank: 48, vertical: true }));
  for (const [x, z] of [[-4, -4], [-1.5, -6], [3.5, -5]]) { const hut = new THREE.Group(); hut.position.set(x, 0, z); g.add(hut); cyl(hut, 1.3, 1.3, 1.4, 0, .7, 0, wall, 16); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.6, 16), thatch); roof.position.y = 2.2; hut.add(roof); box(hut, .5, .9, .05, 0, .45, 1.29, flat('#3a2a24')); }
  const fire = new THREE.Group(); fire.position.set(.8, 0, -2.6); g.add(fire); dyn.vFire = fire;
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.DodecahedronGeometry(.18, 0), flat('#8a8494')); s.position.set(Math.cos(k) * .45, .08, Math.sin(k) * .45); fire.add(s); }
  dyn.vFlames = []; for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.1, .45, 8), new THREE.MeshBasicMaterial({ color: HDR(4, 2.2 + k * .2, .6) })); f.position.set(-.12 + k * .08, .25, 0); f.userData.noShadow = true; fire.add(f); dyn.vFlames.push(f); }
  for (let i = 0; i < 4; i++) { const goat = new THREE.Group(); goat.position.set(-6 + i * 1.3, 0, -1.5 - (i % 2)); goat.rotation.y = i; g.add(goat); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .45, 4, 10), flat('#f2ece4')); b.rotation.z = Math.PI / 2; b.position.y = .55; goat.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), flat('#f2ece4')); hd.position.set(.42, .72, 0); goat.add(hd); for (const [lx, lz] of [[-.2, -.1], [-.2, .1], [.2, -.1], [.2, .1]]) cyl(goat, .03, .03, .4, lx, .2, lz, flat('#5a4a4a')); }
  const pans = panorama(g, true, SUN_V);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#d8c8f0', '#7a8a5a', 2.2));
  const dl = new THREE.DirectionalLight('#ffc88a', 3.4); dl.position.copy(V(200, 1, 0).addScaledVector(SUN_V, -30)); dl.target.position.set(200, 1, 0);
  dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 }); dl.shadow.bias = -.0006; dl.shadow.normalBias = .04; dl.shadow.radius = 3;
  L.add(dl); L.add(dl.target);
  const fl = new THREE.PointLight('#ffa850', 4, 6, 1.4); fl.position.set(200.8, .7, -2.6); L.add(fl);
  scene.add(L); sets.valley = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  hikerM: { hat: 'policecap', hatColor: '#3a6ab0', cloth: '#d8403c', pocket: true, mustache: true, hair: '#8a8a8a', height: 1.78 },
  hikerF: { hat: 'bun', hatColor: '#8a5a3a', cloth: '#7a4ab0', pocket: true, height: 1.66, headW: 262, headH: 246 },
  gendarme: { hat: 'policecap', hatColor: '#2a3a5a', cloth: '#3a4a6a', buttons: '#e8c45a', mustache: true, hair: '#3a2a24', height: 1.8 },
  rescuer: { hat: 'flatcap', hatColor: '#e8a020', cloth: '#e86a20', pocket: true, height: 1.76 },
  sci1: { cloth: '#f2f4f8', buttons: '#8a94a8', pocket: true, hair: '#4a3428', height: 1.76, collar: true },
  sci2: { hat: 'bun', hatColor: '#3a2a24', body: 'robe', cloth: '#f2f4f8', trim: '#8ab8e0', height: 1.66, headW: 262, headH: 246 },
  iceman: { hat: 'furcap', hatColor: '#7a5034', cloth: '#8a6a3a', pattern: 'stripes', mustache: true, hair: '#3a2a24', height: 1.6 },
};

// ---------------------------------------------------------------- CAMERA (a new picture every 1.5–2 s)
function cameraPath() {
  const t = W;
  const keys = [
    // hook: the hikers on the ridge, she points down -> the shape in the ice -> their faces -> the rescue helicopter
    { t: 0, pos: [4.6, 2.0, 6.2], look: [2.4, 1.4, 1.6], fov: 44, creep: .5, drift: .05 },
    { t: t('found') + .05, dur: .28, move: 'whip', pos: [.9, 1.0, 1.4], look: [0, .1, 0], fov: 40, creep: .6, drift: .03 },
    { t: t('recent') + .1, dur: .3, move: 'whip', pos: [5, 2, 7], look: [13, 7, -11], fov: 48, creep: .6 },
    // "You see, in 1991": a sweep across the peaks; Helmut's camera; the flash on "spotted"
    { t: t('You') + .05, dur: .3, move: 'whip', pos: [-14, 9, 18], look: [2, 2, -6], fov: 50, creep: .5 },
    { t: t('Helmut') + .05, dur: .3, move: 'whip', pos: [3.6, 1.6, 3.6], look: [2.5, 1.5, 1.4], fov: 40, creep: .5, drift: .04 },
    { t: t('emerging') - .05, dur: .3, move: 'whip', pos: [1.5, .35, 1.1], look: [-.3, .15, -.2], fov: 40, creep: .9, drift: .02 },
    { t: t('Alps') + .05, dur: .9, pos: [6, 14, 16], look: [0, 0, -2], fov: 52, creep: .4 },
    // "At first, nobody realized": rescuers chip the ice; the axe comes out; the helicopter lifts
    { t: t('At') + .05, dur: .3, move: 'whip', pos: [2.4, 1.4, 3.0], look: [.2, .7, 0], fov: 44, creep: .6, drift: .04 },
    { t: t('realized') - .05, dur: .3, move: 'whip', pos: [-1.6, 1.3, 2.6], look: [.4, .9, .1], fov: 42, creep: .6, drift: .04 },
    { t: t('old') - .1, dur: .3, move: 'whip', pos: [10, 2, 12], look: [4, 5, -2], fov: 48, creep: .6 },
    // "Scientific dating": the lab, the scanner, the counter rolls back 5,000 years
    { t: t('Scientific') + .05, dur: .3, move: 'whip', pos: [99.4, 1.5, 1.8], look: [98.6, 1.1, -1.0], fov: 46, creep: .6, drift: .04 },
    { t: t('revealed') - .05, dur: .3, move: 'whip', pos: [100.9, 1.9, .9], look: [100.9, 2.1, -2.2], fov: 44, creep: .5, drift: .03 },
    { t: t('five') - .05, dur: .3, move: 'whip', pos: [100.2, 1.6, 1.8], look: [100.7, 1.7, -1.6], fov: 48, creep: .5, drift: .04 },
    // "His clothing, tools ... in his body": glide along the table, then the microscope
    { t: t('His') + .05, dur: .3, move: 'whip', pos: [100.5, 2.3, 1.3], look: [100.8, .85, -.9], fov: 44, creep: .3, drift: .03 },
    { t: t('tools') + .3, dur: .9, pos: [101.5, 2.3, 1.3], look: [101.7, .85, -.9], fov: 44, creep: .3, drift: .03 },
    { t: t('material') - .05, dur: .3, move: 'whip', pos: [102.5, 1.7, .4], look: [102.4, 1.7, -2.2], fov: 42, creep: .5, drift: .03 },
    { t: t('researchers') - .05, dur: .3, move: 'whip', pos: [101.0, 1.55, 1.9], look: [101.6, 1.35, -1.2], fov: 46, creep: .5, drift: .04 },
    // "Copper Age life": the valley 5,300 years ago; the Iceman walks past the huts
    { t: t('Copper') + .05, dur: .3, move: 'whip', pos: [203.6, 1.6, 4.2], look: [200.8, 1.3, -1.4], fov: 46, creep: .6, drift: .05 },
    // "The ice had hidden him": the glacier time-lapse (ice grows, days fly), "retreat" (ice melts back)
    { t: t('ice', 2) - .05, dur: .3, move: 'whip', pos: [2.2, 2.6, 3.0], look: [0, .1, 0], fov: 44, creep: .3, drift: .03 },
    { t: t('retreat') - .05, dur: 1.3, pos: [1.6, 1.0, 2.2], look: [0, .1, 0], fov: 42, creep: .3, drift: .03 },
    // "What looked like a modern tragedy": the hikers looking down
    { t: t('What') + .05, dur: .3, move: 'whip', pos: [.8, .6, -.6], look: [2.4, 1.5, 1.4], fov: 44, creep: .5, drift: .04 },
    // "a window into prehistory": the Iceman alive on the ridge at sunset; pull away
    { t: t('window') - .05, dur: .3, move: 'whip', pos: [202.4, 1.5, 7.6], look: [200.6, 1.6, 4.4], fov: 44, creep: .3 },
    { t: t('prehistory') + .9, dur: 1.5, pos: [205, 3.2, 12], look: [200.6, 1.8, 4.4], fov: 46, creep: .2 },
  ];
  return new CamPath(keys, { fps: FPS });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .3) * FPS) / FPS;   // ends 0.3 s after the last word (docs/SES.md)
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ec0f2');
  buildGlacier(scene); buildLab(scene); buildValley(scene);
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  cast.iceman2 = new Toon(LOOK.iceman, scene);
  dyn.cam = cameraPath();
  const hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  smokes.snow = new Smoke(scene, { color: '#ffffff', maxPoints: 500, H: ctx.H });
  smokes.snow.wisps.push({ n: 260, size: .03, alpha: .85, speed: .4, on: t => (t > W('ice', 2) - .1 && t < W('retreat')) || t < W('You'),
    path: (u, t, i) => [(hash(i, 1) - .5) * 12 + Math.sin(t + i) * .3, 6 - u * 6.5, (hash(i, 2) - .5) * 10] });
  smokes.chips = new Smoke(scene, { color: '#dff2ff', maxPoints: 300, H: ctx.H, additive: true });
  smokes.chips.wisps.push({ n: 140, size: .03, alpha: .9, speed: 1.4, on: t => t > W('At') - .1 && t < W('old'),
    path: (u, t, i) => { const a = i * 2.39996; return [Math.cos(a) * u * .8, .1 + u * 1.2 * (1 - u) * 2, Math.sin(a) * u * .8]; } });
  smokes.rotorwash = new Smoke(scene, { color: '#f4f8ff', maxPoints: 300, H: ctx.H });
  smokes.rotorwash.wisps.push({ n: 120, size: .5, alpha: .3, speed: .9, on: t => (t > W('recent') - .2 && t < W('You') + .2) || (t > W('old') - .3 && t < W('Scientific')),
    path: (u, t, i) => { const a = i * 2.39996, c = dyn.heli.position; return [c.x + Math.cos(a) * (1 + u * 4), .2 + u * .6, c.z + Math.sin(a) * (1 + u * 4)]; } });
  smokes.smoke = new Smoke(scene, { color: '#c8c0d0', maxPoints: 300, H: ctx.H });
  smokes.smoke.wisps.push({ n: 80, size: .4, alpha: .35, speed: .2, on: t => true, path: (u, t, i) => [200.8 + Math.sin(u * 4 + i) * .3 * u, .5 + u * 4, -2.6 + Math.cos(u * 3 + i) * .3 * u] });
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  // Sound (agreed with the owner): few transition swishes, a continuous ambience bed per place instead.
  // hicaz score sections: whoosh[0] = first move, whoosh[1] = the ice time-lapse (sparse), whoosh[2] = the ending.
  cue(W('found') - .12, 'whoosh'); cue(W('ice', 2) - .12, 'whoosh'); cue(W('What') - .12, 'whoosh');
  cue(W('Scientific') - .05, 'cut'); cue(W('Copper') - .3, 'rise', { dur: .35, gain: .7 }); cue(W('window') - .3, 'rise', { dur: .35, gain: .7 });
  cue(0, 'sfxlevel', { db: -8 });
  // ambience beds (crossfaded 0.3 s): mountain wind, the lab, the Copper Age camp with a far bone flute, the blizzard time-lapse
  const amb = (name, a, b, extra = {}) => cue(a, 'amb', { name, dur: b - a, ...extra });
  amb('alpine', 0, W('Scientific') + .15);
  amb('lab', W('Scientific') - .15, W('Copper') + .15, { gain: .6 });
  amb('valley', W('Copper') - .15, W('ice', 2) + .15, { gain: .8 }); amb('flute', W('Copper') + .1, W('ice', 2) + .2, { gain: .6 });
  amb('blizzard', W('ice', 2) - .15, W('What') + .15, { gain: 1.5 });
  amb('alpine', W('What') - .15, W('window') + .15);
  amb('valley', W('window') - .15, DUR, { gain: .8 }); amb('flute', W('window'), DUR, { gain: .6 });
  // events
  cue(0, 'snowsteps', { dur: W('found') });
  cue(W('recent') - .4, 'heli', { dur: W('Helmut') - W('recent') + .4 });
  cue(W('spotted') + .03, 'shutter');
  cue(W('At') + .2, 'icepick', { dur: W('realized') - W('At') });
  cue(W('At') - .3, 'heli', { dur: W('Scientific') - W('At') + .3, gain: .8 });
  cue(W('thousand') + .1, 'boom');
  cue(W('Age') + .2, 'goat'); cue(W('prehistory') - .4, 'goat', { gain: .7 });
  cue(W('revealed', 2) - .1, 'shimmer'); cue(W('prehistory') - .2, 'shimmer');
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { glacier: [1.0, 1.02, 1.04], lab: [1.04, 1.04, 1.04], valley: [1.12, 1.06, 1.0] };
const FACE = { glacier: [.99, .99, 1], lab: [1, 1, 1], valley: [1, .98, .95] };
const HIK_M = V(2.8, 0, 1.6), HIK_F = V(2.0, 0, 1.0);
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const x = cam.position.x, T = W;
  const set = x < 50 ? 'glacier' : x < 150 ? 'lab' : 'valley';
  for (const s of Object.keys(sets)) { sets[s].g.visible = s === set; sets[s].L.visible = s === set; }
  for (const c of Object.values(cast)) { c.hide(); c.mat.opacity = 1; c.mat.color.setRGB(1, 1, 1); }
  const A = (w, n) => W(w, n) - 2 / FPS;
  const tint = FACE[set].map((v, i) => v / GRADE[set][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const sh = '#e8e6f4', rim = { color: '#fff2d8', a: .38 };
  const put = (name, p, opts, sc = 1, pitch = 0) => { const c = cast[name]; c.show(); c.place(p.x, p.y, p.z, cam, tint, sc, pitch); c.draw({ lit: 1, shade: sh, rim, ...opts }); return c; };
  let flash = 0;

  if (set === 'glacier') {
    const lapse = t > T('ice', 2) - .2 && t < T('What') - .2;
    // time-lapse: the ice thickens over the body (days flicker), then melts back on "retreat"
    let iceH = .9;
    if (lapse) {
      const grow = ramp(t, T('ice', 2), T('millennia') + .6), melt = ramp(t, T('retreat') - .1, T('revealed', 2) + .2);
      iceH = .9 + grow * .35 - melt * .95;
      const day = .5 + .5 * Math.sin(t * 9); dyn.glHemi.intensity = 1.0 + .6 * day; dyn.glSun.intensity = .8 + 1.8 * day;
      scene.background.setRGB(lerpN(.1, .55, day), lerpN(.14, .75, day), lerpN(.3, .95, day));
    } else { dyn.glHemi.intensity = 1.9; dyn.glSun.intensity = 2.9; scene.background.set('#8ec0f2'); }
    dyn.ice.scale.y = Math.max(.2, iceH); dyn.ice.position.y = -.5 + (Math.max(.2, iceH) - 1) * .5 + .02;
    // the Iceman: head and shoulders out of the ice, eyes closed (a sleeper, non-graphic)
    const ice = put('iceman', V(0, -.55 + (lapse ? 0 : 0), 0), { expr: 'neutral', look: .2, lookY: .3, blink: 1, armL: [40, 70], armR: [20, 60], lit: 1, shade: '#d8d4e8', rim: { color: '#bfe4ff', a: .4 } }, 1, -1.05);
    ice.mat.color.setRGB(.86, .82, .78);
    // the axe goes up with a rescuer on "realized"
    dyn.axeObj.visible = t < T('realized') || lapse;
    // helicopter: swoops in on "recent", hovers; lifts off on "old"
    const inA = ramp(t, T('recent') - .3, T('You') + .6), out = ramp(t, T('old') - .2, T('Scientific'));
    dyn.heli.visible = (t > T('recent') - .4 && t < T('Helmut')) || (t > T('At') - .3 && !lapse);
    const hp = V(lerpN(22, 6, inA), lerpN(12, 3.2, inA) + out * 8 + Math.sin(t * 1.7) * .12, lerpN(-20, -3, inA));
    dyn.heli.position.copy(hp); dyn.heli.rotation.set(Math.sin(t * 1.3) * .03, -.6 + inA * .3, -.15 * (1 - inA) + .05);
    dyn.rotor.rotation.y = t * 38; dyn.tailRotor.rotation.x = t * 50;
    // the hikers
    const hikers = t < T('At') || t > T('What') - .3;
    if (hikers) {
      const walk = ramp(t, -.5, T('found'));
      const pm = HIK_M.clone().add(V(1.2 * (1 - walk), 0, 1.2 * (1 - walk))), pf = HIK_F.clone().add(V(1.2 * (1 - walk), 0, 1.2 * (1 - walk)));
      const shock = t > A('victim') - .1, photo = t > A('Helmut') - .2 && t < A('At');
      put('hikerF', pf, { expr: shock ? 'surprised' : 'focused', look: -.6, lookY: .7, gazeY: 1, blink: bl(1, A('victim')), armR: t > A('thought') ? [140, -60] : [20, 20], armL: [16, 10] });
      put('hikerM', pm, { expr: photo ? 'focused' : shock ? 'worried' : 'smile', look: -.7, lookY: .7, gazeY: 1, blink: bl(2, A('victim'), A('Helmut')), armR: photo ? [120, -40] : [20, 20], propR: photo ? 'camera' : undefined, armL: photo ? [110, -10] : [16, 10] });
      cast.hikerF.castFrom(SUN, true); cast.hikerM.castFrom(SUN, true);
      if (Math.abs(t - T('spotted') - .05) < .08) flash = .45;
    } else if (!lapse) {
      // rescuers chip the ice with picks; the gendarme lifts the axe on "realized"
      const swing = Math.sin(t * 9);
      if (t < A('realized') - .35) put('rescuer', V(1.0, 0, .6), { expr: 'focused', look: -.7, lookY: .6, gazeY: 1, blink: bl(3), armR: [100 + swing * 50, -30], propR: 'pick', armL: [60, 20] });
      const lift = t > A('realized');
      put('gendarme', V(.55, 0, -.25), { expr: lift ? 'surprised' : 'focused', look: .6, lookY: lift ? 0 : .6, blink: bl(4, A('realized')), armR: lift ? [160, -20] : [30, 30], propR: lift ? 'axe' : undefined, armL: [20, 20] });
      if (t < A('realized') - .35) cast.rescuer.castFrom(SUN, true); cast.gendarme.castFrom(SUN, true);
    }
  } else if (set === 'lab') {
    const wow = t > A('five');
    dyn.scanRing.rotation.z = t * 2.5; dyn.scanBand.rotation.z = t * 6;
    // the counter: 1991 rolls back to ~3300 BC between "revealed" and "five"
    const roll = ramp(t, T('revealed'), T('thousand') + .1);
    const yr = Math.round(lerpN(1991, -3300, roll));
    drawCounter(yr >= 0 ? `${yr} AD` : `${-yr} BC`, roll >= 1 ? 'COPPER AGE · ABOUT 5,300 YEARS AGO' : 'DATING…');
    if (Math.abs(t - T('thousand') - .1) < .1) flash = .45;
        put('sci1', t > A('His') - .3 ? V(99.2, 0, -1.3) : wow ? V(100.35, 0, -.5) : V(99.7, 0, -.15), { expr: wow ? 'surprised' : 'focused', look: .6, lookY: .1, blink: bl(5, A('five')), armL: wow ? [140, -20] : [30, 40], propL: wow ? undefined : 'folder', armR: wow ? [140, -20] : [14, 8] });
    const mic = t > A('material') - .1;
    put('sci2', mic ? V(102.1, 0, -1.15) : V(lerpN(100.9, 101.7, ramp(t, A('tools'), A('material'))), 0, -1.8), { expr: t > A('researchers') ? 'proud' : 'focused', look: mic ? .4 : -.5, lookY: mic ? .4 : .5, gazeY: mic ? .5 : 1, blink: bl(6, A('material'), A('researchers')), armR: mic ? [60, 20] : [60, -10], propR: mic ? undefined : 'magnifier', armL: [24, 30] });
    cast.sci1.castFrom(V(101.6, 2.05, -.9)); cast.sci2.castFrom(V(101.6, 2.05, -.9));
  } else {
    dyn.vFlames.forEach((f, i) => { f.scale.y = 1 + .3 * Math.sin(t * 13 + i * 2); });
    const end = t > T('window') - .2;
    if (!end) {
      // the Iceman alive: walks past the huts with his bow and copper axe
      const walk = ramp(t, T('Copper'), T('ice', 2));
      put('iceman', V(lerpN(202.2, 200.0, walk), 0, lerpN(.4, -.4, walk)), { expr: 'smile', look: -.6, lookY: 0, blink: bl(7), armR: [20, 20], propR: 'bow', armL: [40, 40], propL: 'axe', lit: -1, rim: { color: '#ffc88a', a: .5 } });
    } else {
      // he stands on the ridge at sunset, looking out over the valley
      put('iceman', V(200.6, .35, 4.4), { expr: t > A('prehistory') ? 'smile' : 'neutral', look: -.4, lookY: -.1, blink: bl(8, A('prehistory')), armR: [14, 8], propR: 'bow', armL: [14, 8], lit: -1, rim: { color: '#ffc88a', a: .55 } });
    }
    cast.iceman.castFrom(SUN_V, true);
  }
  for (const s of Object.values(smokes)) s.update(t);
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  let look;
  if (set === 'glacier') look = focusOn(t > T('found') && t < T('victim') + .2 || (t > T('emerging') - .2 && t < T('Alps')) ? V(0, .1, 0) : V(1.8, 1.2, 1.0), 4, 3);
  else if (set === 'lab') look = focusOn(V(100.8, 1.4, -1.0), 4, 2.5);
  else look = { focus: 8, coc: 0, range: 10 };
  Object.assign(look, { sat: 1.2, lift: set === 'valley' ? [.1, .1, .12] : [.04, .04, .06], bloom: set === 'valley' ? .7 : .35, vignette: .1, flash });
  look.tint = GRADE[set];
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}
export function overlay() {}
