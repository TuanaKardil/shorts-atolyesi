// Wow! Sinyali (Valuable Minds) — in 1977 the Big Ear radio telescope caught a 72-second signal; Jerry Ehman wrote "Wow!".
// Facts and sources: SCRIPT.md. Narrator: the channel's own ElevenLabs voice "Berke". Fast cutting, people in every shot.
// Sets (x): BIG EAR under the night sky (0) · CONTROL ROOM 1977 (100) · SPACE: the alien planet and the hydrogen cloud (200) ·
//           OFFICE 2024 (300).
// Light: BIG EAR = cool moon + the receiver hut's warm window and a sodium lamp (in frame); CONTROL ROOM = warm desk lamp
// (key, in frame) against green CRT glow and blinking panel lights; SPACE = the magnetar's flash / the alien sun against deep
// violet; OFFICE = cool daylight window against a warm desk lamp.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, D } from '/engine/src/paint.js';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke } from '/engine/src/fx.js';

export const NAME = 'wow-sinyali';
export const FPS = 30;
export let DUR = 30;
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

// ---------------------------------------------------------------- sky
const PAN = { R: 90, y0: -8, H: 80 };
function skyTex(kind) {
  const Wc = 4096, Hc = 1024, [c, g] = canvas(Wc, Hc), R = rng(kind.length * 11);
  const Y = y => Hc * (1 - (y - PAN.y0) / PAN.H);
  const sky = g.createLinearGradient(0, 0, 0, Hc);
  const pal = { night: ['#0c1238', '#1e2a6a', '#3a3a7a'], space: ['#0a0a28', '#2a1450', '#3a1a5a'] }[kind];
  sky.addColorStop(0, D(pal[0])); sky.addColorStop(.7, D(pal[1])); sky.addColorStop(1, D(pal[2]));
  g.fillStyle = sky; g.fillRect(0, 0, Wc, Hc);
  // the Milky Way: a soft band of light with dense stars
  g.save(); g.translate(Wc * .5, Hc * .45); g.rotate(-.25);
  for (let i = 0; i < 60; i++) { g.fillStyle = D(kind === 'space' ? '#b88ae8' : '#8a9ae8', .05); g.beginPath(); g.ellipse((R() - .5) * Wc * 1.2, (R() - .5) * 120, 300 + R() * 300, 50 + R() * 50, 0, 0, 6.29); g.fill(); }
  for (let i = 0; i < 1400; i++) { g.fillStyle = D('#ffffff', .4 + R() * .6); const s = R() < .05 ? 4 : 2; g.fillRect((R() - .5) * Wc * 1.2, (R() - .5) * 220 * (R() + .3), s, s); }
  g.restore();
  for (let i = 0; i < 700; i++) { g.fillStyle = D(R() < .2 ? '#ffd8a0' : '#ffffff', .4 + R() * .6); const s = R() < .04 ? 4 : 2; g.fillRect(R() * Wc, R() * (kind === 'night' ? Y(2) : Hc), s, s); }
  if (kind === 'night') { // a low tree line on the Ohio horizon
    g.fillStyle = D('#121838'); g.beginPath(); g.moveTo(0, Hc); for (let x = 0; x <= Wc; x += 18) g.lineTo(x, Y(.8 + .9 * Math.abs(Math.sin(x * .013)) + .5 * Math.sin(x * .051))); g.lineTo(Wc, Hc); g.fill(); }
  return ctex(c);
}
function skyDome(g, kind) {
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(PAN.R, PAN.R, PAN.H, 96, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(kind), side: THREE.BackSide, fog: false }));
  pan.position.y = PAN.y0 + PAN.H / 2; pan.userData.noShadow = true; g.add(pan);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(PAN.R, 64), new THREE.MeshBasicMaterial({ color: kind === 'night' ? '#0c1238' : '#0a0a28', side: THREE.DoubleSide, fog: false })); cap.rotation.x = Math.PI / 2; cap.position.y = PAN.y0 + PAN.H - .1; g.add(cap);
  return pan;
}

// ---------------------------------------------------------------- BIG EAR (x = 0): a flat reflector, a curved reflector, the metal ground plane, the feed hut
const MOON = V(.5, -.45, .74).normalize();
function buildBigEar(scene) {
  const g = new THREE.Group(); scene.add(g);
  skyDome(g, 'night');
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshLambertMaterial({ color: '#2a4a3a' })); grass.rotation.x = -Math.PI / 2; grass.position.y = -.02; g.add(grass);
  // the aluminium ground plane, with seams
  const gp = (() => { const [c, x] = canvas(512, 512); x.fillStyle = D('#9aa8c8'); x.fillRect(0, 0, 512, 512); x.strokeStyle = D('#6a789a'); x.lineWidth = 3; for (let i = 0; i <= 512; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); } return ctex(c, [6, 3]); })();
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(36, 16), new THREE.MeshLambertMaterial({ map: gp, emissive: '#1a2240' })); plane.rotation.x = -Math.PI / 2; g.add(plane);
  // the tilting flat reflector at the far end (a lattice of panels on a frame)
  const flatR = new THREE.Group(); flatR.position.set(0, 0, -9); flatR.rotation.x = -.35; g.add(flatR);
  box(flatR, 34, 7, .2, 0, 3.5, 0, new THREE.MeshLambertMaterial({ map: gp, emissive: '#1a2240' }));
  for (let x = -16; x <= 16; x += 4) box(flatR, .25, 7.4, .4, x, 3.6, -.3, flat('#5a6a8a'));
  // the fixed curved (parabolic) reflector at the near end
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 36, 48, 1, true, -.55, 1.1), new THREE.MeshLambertMaterial({ map: gp, side: THREE.DoubleSide, emissive: '#1a2240' }));
  curve.rotation.z = Math.PI / 2; curve.position.set(0, 13.2, 21); g.add(curve); dyn.curve = curve;
  // the feed horns' hut in the middle: lit window, a sodium lamp on a pole
  const hut = new THREE.Group(); hut.position.set(-3, 0, 5.5); g.add(hut);
  box(hut, 3.2, 2.4, 2.4, 0, 1.2, 0, flat('#c8b89a')); box(hut, 3.5, .2, 2.7, 0, 2.5, 0, flat('#6a4a3a'));
  const win = box(hut, 1.0, .7, .03, 1.0, 1.4, 1.21, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.2, .55) })); win.userData.noShadow = true;
  cyl(g, .07, .09, 4.6, 3.6, 2.3, 7.0, flat('#4a4a5a'));
  const lampB = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: HDR(4, 2.4, .8) })); lampB.position.set(3.6, 4.6, 7.0); lampB.userData.noShadow = true; g.add(lampB);
  // the feed horns: two dark boxes on rails
  box(g, 1.6, 1.0, 1.0, 3, .5, 6.5, flat('#3a3a4a')); box(g, 1.0, .7, .5, 3, .7, 5.9, flat('#2a2a34'));
  // the incoming signal: a glowing wave that runs down from the sky to the reflector
  const wave = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => V(Math.sin(i * 1.2) * .6, 40 - i, -30 + i * .55))), 200, .14, 8), new THREE.MeshBasicMaterial({ color: HDR(1.2, 3.6, 2.4), transparent: true }));
  wave.userData.noShadow = true; g.add(wave); dyn.wave = wave;
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#6a7ad8', '#1a2a3a', 1.5));
  const moon = new THREE.DirectionalLight('#d8e4ff', 2.0); moon.position.copy(MOON.clone().multiplyScalar(-40)); moon.target.position.set(0, 0, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 100 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .05;
  L.add(moon); L.add(moon.target);
  const sod = new THREE.PointLight('#ffb050', 9, 0, 1.2); sod.position.set(3.6, 4.4, 7.0); L.add(sod);
  const hw = new THREE.PointLight('#ffc070', 3, 6, 1.4); hw.position.set(-2.6, 1.4, 7.3); L.add(hw);
  scene.add(L); sets.ear = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- CONTROL ROOM 1977 (x = 100)
function buildControl(scene) {
  const g = new THREE.Group(); g.position.x = 100; scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshLambertMaterial({ map: (() => { const [c, x] = canvas(256, 256); x.fillStyle = D('#c8b48a'); x.fillRect(0, 0, 256, 256); x.fillStyle = D('#a8946a'); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) x.fillRect(i * 64, k * 64, 64, 64); return ctex(c, [6, 5]); })() }));
  fl.rotation.x = -Math.PI / 2; g.add(fl);
  const wall = (() => { const [c, x] = canvas(256, 256); x.fillStyle = D('#8aa08a'); x.fillRect(0, 0, 256, 256); x.fillStyle = D('#6a8a6a'); x.fillRect(0, 170, 256, 86); x.fillStyle = D('#5a6a4a'); x.fillRect(0, 166, 256, 6); return ctex(c, [5, 1]); })();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), new THREE.MeshLambertMaterial({ map: wall })); back.position.set(0, 1.6, -2.6); g.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), new THREE.MeshLambertMaterial({ map: wall })); side.position.set(-3.6, 1.6, .8); side.rotation.y = Math.PI / 2; g.add(side);
  // the computer cabinets: tape reels and blinking lights along the back wall
  dyn.blinks = [];
  for (let i = 0; i < 4; i++) {
    const cb = new THREE.Group(); cb.position.set(-3.0 + i * 1.0, 0, -2.25); g.add(cb);
    box(cb, .9, 2.0, .6, 0, 1.0, 0, flat(i % 2 ? '#d8d4c8' : '#3a5a8a'));
    if (i % 2 === 0) for (const y of [1.45, .95]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .04, 20), flat('#2a2a34')); r.rotation.x = Math.PI / 2; r.position.set(0, y, .31); cb.add(r); dyn.blinks.push({ reel: r }); }
    else for (let k = 0; k < 12; k++) { const b = box(cb, .06, .06, .02, -.3 + (k % 6) * .12, 1.2 + Math.floor(k / 6) * .15, .31, new THREE.MeshBasicMaterial({ color: '#fff' })); b.userData.noShadow = true; dyn.blinks.push({ led: b, ph: k * 1.7 + i }); }
  }
  // the line printer, spilling fan-fold paper
  const pr = new THREE.Group(); pr.position.set(1.4, 0, -1.9); g.add(pr);
  box(pr, 1.1, .9, .7, 0, .45, 0, flat('#e0dccc')); box(pr, 1.0, .08, .5, 0, .94, 0, flat('#4a4a54'));
  const fan = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.2), new THREE.MeshLambertMaterial({ map: (() => { const [c, x] = canvas(256, 384); x.fillStyle = '#f4f2e8'; x.fillRect(0, 0, 256, 384); x.fillStyle = '#b8d8b8'; for (let i = 0; i < 384; i += 24) x.fillRect(0, i, 256, 12); x.fillStyle = '#4a4a54'; x.font = '14px monospace'; const R = rng(4); for (let i = 0; i < 30; i++) x.fillText(Array.from({ length: 14 }, () => R() < .7 ? ' ' : '1').join(''), 20, 14 + i * 12.5); return ctex(c); })(), side: THREE.DoubleSide }));
  fan.position.set(0, .55, .62); fan.rotation.x = -1.1; pr.add(fan);
  // the CRT monitor: noise, then the spike
  const crtB = new THREE.Group(); crtB.position.set(-.9, .78, -1.45); g.add(crtB);
  box(crtB, .6, .5, .5, 0, .25, 0, flat('#d8d0bc'));
  const scr = card(.48, .36, () => {}, 512); scr.position.set(0, .27, .26); scr.layers.set(1); crtB.add(scr); dyn.crt = scr;
  // the wall clock and the calendar (AUG 15 1977)
  const clk = new THREE.Group(); clk.position.set(-1.6, 2.35, -2.57); g.add(clk);
  const face = new THREE.Mesh(new THREE.CircleGeometry(.28, 32), flat('#f8f4e8')); clk.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.28, .03, 8, 32), flat('#2a2a34')); clk.add(rim);
  dyn.secHand = box(clk, .012, .24, .01, 0, .1, .02, flat('#c83a3a')); dyn.secHand.geometry.translate(0, .02, 0);
  const cal = card(.5, .62, (c, w, h) => { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8342e'; c.fillRect(0, 0, w, h * .24); c.strokeStyle = '#2a1a2c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#f4ecd8'; c.textAlign = 'center'; c.font = `${h * .15}px ${FONT}`; c.fillText('AUGUST', w / 2, h * .17); c.fillStyle = '#2a1a2c'; c.font = `${h * .42}px ${FONT}`; c.fillText('15', w / 2, h * .66); c.font = `${h * .15}px ${FONT}`; c.fillText('1977', w / 2, h * .9); }, 384);
  cal.position.set(2.6, 1.75, -2.57); g.add(cal);
  // Ehman's desk: the printout he circles, the red pen, the desk lamp (key, in frame)
  const dk = new THREE.Group(); dk.position.set(.4, 0, .2); g.add(dk);
  box(dk, 1.8, .07, .8, 0, .78, 0, flat('#8a6a4a')); for (const x of [-.84, .84]) for (const z of [-.34, .34]) box(dk, .06, .78, .06, x, .39, z, flat('#5a4434'));
  const lamp = new THREE.Group(); lamp.position.set(.65, .82, -.2); dk.add(lamp);
  cyl(lamp, .1, .12, .04, 0, .02, 0, flat('#2a5a3a')); const arm = cyl(lamp, .015, .015, .45, 0, .24, 0, flat('#2a5a3a')); arm.rotation.z = .3;
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.13, .16, 16, 1, true), flat('#2a5a3a', { side: THREE.DoubleSide })); sh.position.set(-.08, .46, 0); sh.rotation.z = .5; lamp.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(4.5, 3.2, 1.6) })); bulb.position.set(-.1, .41, 0); bulb.userData.noShadow = true; lamp.add(bulb);
  const po = card(.5, .7, () => {}, 512, false); po.rotation.x = -Math.PI / 2; po.rotation.z = -.1; po.position.set(-.15, .82, .02); dk.add(po); dyn.printout = po;
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#a8c8a8', '#4a3a2a', 1.1));
  const key = new THREE.PointLight('#ffc880', 3.2, 0, 1); key.position.set(101.0, 1.3, -.15); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; L.add(key);
  const green = new THREE.PointLight('#6aff9a', 1.6, 3, 1.4); green.position.set(99.1, 1.1, -1.0); L.add(green);
  const top = new THREE.PointLight('#e8f0ff', 2.0, 0, 1); top.position.set(100, 3.0, -.5); L.add(top);
  scene.add(L); sets.control = { g, L };
  shadows(g);
}
function drawCRT(t, spike) {
  const c = dyn.crt.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = '#0a1a10'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#2a5a3a'; x.lineWidth = 1; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
  x.strokeStyle = '#6aff9a'; x.lineWidth = 4; x.beginPath();
  for (let i = 0; i <= w; i += 4) { const u = i / w; const n = Math.sin(i * .7 + t * 30) * 6 + Math.sin(i * 1.9 + t * 17) * 4; const s = spike * h * .7 * Math.exp(-((u - .55) ** 2) / .004); const y = h * .85 - n - s; i ? x.lineTo(i, y) : x.moveTo(i, y); }
  x.stroke();
  if (spike > .5) { x.fillStyle = '#6aff9a'; x.font = `${h * .14}px monospace`; x.fillText('1420 MHz', w * .06, h * .16); }
  dyn.crt.userData.tex.needsUpdate = true;
}
function drawPrintout(circle, wow) {
  const c = dyn.printout.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = '#f6f4ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8e0c8'; for (let i = 0; i < h; i += 48) x.fillRect(0, i, w, 24);
  x.fillStyle = '#3a3a44'; x.font = `bold ${w * .075}px monospace`;
  const rows = ['1    1', '  1   ', '1     ', '   1  ', '6EQUJ5', '1  1  ', '  1  1', ' 1    ', '1   1 '];
  rows.forEach((r, i) => x.fillText(r, w * .3, h * .1 + i * h * .095));
  x.strokeStyle = '#d8241e'; x.lineWidth = 9; x.lineCap = 'round';
  if (circle > 0) { x.beginPath(); x.ellipse(w * .43, h * .1 + 4 * h * .095 - w * .025, w * .2, h * .055, -.05, -1.6, -1.6 + circle * 6.4); x.stroke(); }
  if (wow > 0) { x.save(); x.beginPath(); x.rect(w * .28, 0, w * (.02 + wow * .4), h); x.clip(); x.fillStyle = '#d8241e'; x.font = `italic bold ${w * .11}px "Comic Sans MS", cursive`; x.save(); x.translate(w * .3, h * .1 + 2.75 * h * .095); x.rotate(-.12); x.fillText('Wow!', 0, 0); x.restore(); x.restore(); }
  dyn.printout.userData.tex.needsUpdate = true;
}

// ---------------------------------------------------------------- SPACE (x = 200): the alien planet with its dish; the hydrogen cloud and the magnetar
function buildSpace(scene) {
  const g = new THREE.Group(); g.position.x = 200; scene.add(g);
  skyDome(g, 'space');
  // the alien planet surface: teal ground, mushroom rocks, a radio dish
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ map: (() => { const [c, x] = canvas(512, 512); x.fillStyle = D('#3a8a8a'); x.fillRect(0, 0, 512, 512); const R = rng(3); for (let i = 0; i < 300; i++) { x.fillStyle = D(R() < .5 ? '#4aa0a0' : '#2a6a7a', .5); x.beginPath(); x.arc(R() * 512, R() * 512, 6 + R() * 18, 0, 6.29); x.fill(); } return ctex(c, [8, 8]); })() }));
  pg.rotation.x = -Math.PI / 2; g.add(pg);
  const R = rng(7);
  for (let i = 0; i < 10; i++) { const x = (R() - .5) * 14, z = -3 - R() * 10; cyl(g, .12, .18, 1 + R(), x, .6, z, flat('#c8a8e8')); const cap = new THREE.Mesh(new THREE.SphereGeometry(.6 + R() * .4, 14, 10, 0, 6.29, 0, 1.6), flat(R() < .5 ? '#e86aa8' : '#f2c84a')); cap.position.set(x, 1.3 + R() * .6, z); g.add(cap); }
  const dish = new THREE.Group(); dish.position.set(1.6, 0, -2.2); g.add(dish); dyn.dish = dish;
  cyl(dish, .12, .2, 1.6, 0, .8, 0, flat('#d8d8e8'));
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 12, 0, 6.29, 0, 1.0), flat('#e8e8f4', { side: THREE.DoubleSide })); bowl.position.y = 2.2; bowl.rotation.x = Math.PI + .6; dish.add(bowl);
  const feed = cyl(dish, .03, .03, 1.0, 0, 2.3, .35, flat('#5a5a6a')); feed.rotation.x = .6;
  // alien sun (visible key) and a ringed planet
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4, 40), new THREE.MeshBasicMaterial({ color: HDR(3.4, 2.6, 1.6), fog: false })); sun.position.set(30, 22, -60); sun.lookAt(200, 4, 0); g.add(sun);
  const ring = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 20), new THREE.MeshBasicMaterial({ color: '#e8a86a', fog: false })); ring.position.set(-36, 30, -70); g.add(ring);
  const rr = new THREE.Mesh(new THREE.TorusGeometry(9, .5, 6, 48), new THREE.MeshBasicMaterial({ color: '#f2d8a8', fog: false })); rr.position.copy(ring.position); rr.rotation.x = 1.2; g.add(rr);
  // deep space: the hydrogen cloud and the magnetar behind it (far above the planet)
  const cloud = new THREE.Group(); cloud.position.set(0, 60, -40); g.add(cloud); dyn.cloud = cloud;
  dyn.cloudMats = [];
  for (let i = 0; i < 26; i++) { const m = new THREE.MeshBasicMaterial({ color: HDR(.35, .5, 1.1), transparent: true, opacity: .35, depthWrite: false, fog: false }); const s = new THREE.Mesh(new THREE.SphereGeometry(2.5 + R() * 3.5, 16, 12), m); s.position.set((R() - .5) * 18, (R() - .5) * 9, (R() - .5) * 6); s.userData.noShadow = true; cloud.add(s); dyn.cloudMats.push(m); }
  const mag = new THREE.Mesh(new THREE.SphereGeometry(.8, 16, 12), new THREE.MeshBasicMaterial({ color: HDR(2.4, 2.4, 4), fog: false })); mag.position.set(6, 3, -10); cloud.add(mag); dyn.mag = mag;
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#c8a8ff', '#2a4a5a', 1.6));
  const sl = new THREE.DirectionalLight('#ffd0a0', 3.0); sl.position.set(230, 22, -60); sl.target.position.set(200, 0, 0);
  sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); Object.assign(sl.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 120 }); sl.shadow.bias = -.0006; sl.shadow.normalBias = .04;
  L.add(sl); L.add(sl.target);
  scene.add(L); sets.space = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- OFFICE 2024 (x = 300)
function buildOffice(scene) {
  const g = new THREE.Group(); g.position.x = 300; scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), painted(woodTex({ base: '#b88a5a', plank: 40, rep: [3, 3] }))); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), new THREE.MeshLambertMaterial({ color: '#c8d4e8' })); back.position.set(0, 1.6, -2.2); g.add(back);
  // the big window: a daytime campus with a radio dish on the hill
  const win = card(2.6, 1.6, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a9ae8'); gr.addColorStop(1, '#bfe0ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5aa86a'; c.beginPath(); c.moveTo(0, h * .75); c.quadraticCurveTo(w * .5, h * .55, w, h * .72); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.strokeStyle = '#2a2a3a'; c.lineWidth = 5; c.fillStyle = '#f4f4f8'; c.beginPath(); c.arc(w * .68, h * .55, w * .07, Math.PI * .1, Math.PI * 1.1); c.fill(); c.stroke(); c.beginPath(); c.moveTo(w * .66, h * .6); c.lineTo(w * .66, h * .7); c.stroke();
    c.fillStyle = '#ffffff'; for (const [x, y] of [[.2, .2], [.45, .12], [.8, .25]]) { c.beginPath(); c.ellipse(x * w, y * h, 50, 16, 0, 0, 6.29); c.fill(); } }, 512);
  win.position.set(-1.6, 1.75, -2.18); g.add(win);
  const fr = flat('#f4f4f8'); box(g, 2.75, .08, .1, -1.6, 2.58, -2.16, fr); box(g, 2.75, .08, .1, -1.6, .92, -2.16, fr); box(g, .08, 1.7, .1, -2.95, 1.75, -2.16, fr); box(g, .08, 1.7, .1, -.25, 1.75, -2.16, fr);
  // the desk with a laptop showing the 2020 Arecibo spectra and a little peak
  const dk = new THREE.Group(); dk.position.set(.8, 0, -1.0); g.add(dk);
  box(dk, 1.8, .06, .8, 0, .75, 0, flat('#f2f2f4')); for (const x of [-.84, .84]) box(dk, .05, .75, .7, x, .375, 0, flat('#8a8a9a'));
  box(dk, .5, .02, .35, -.1, .79, .05, flat('#9aa0ac'));
  const scr = card(.5, .32, (c, w, h) => { c.fillStyle = '#10182a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5ab0ff'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= w; i += 4) { const u = i / w; const y = h * .8 - Math.sin(i * .9) * 5 - h * .5 * Math.exp(-((u - .5) ** 2) / .003); i ? c.lineTo(i, y) : c.moveTo(i, y); } c.stroke(); c.fillStyle = '#ffd24a'; c.font = `${h * .12}px monospace`; c.fillText('HI CLOUD', w * .58, h * .25); }, 512);
  scr.position.set(-.1, 1.0, -.13); scr.rotation.x = -.15; scr.layers.set(1); dk.add(scr);
  box(dk, .52, .34, .02, -.1, 1.0, -.14, flat('#5a5a6a'));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(4, 3, 1.6) })); lamp.position.set(.7, 1.15, -.25); lamp.userData.noShadow = true; dk.add(lamp);
  cyl(dk, .015, .015, .38, .7, .95, -.25, flat('#2a2a34'));
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#dfe8ff', '#8a7a6a', 1.6));
  const day = new THREE.DirectionalLight('#e8f0ff', 2.4); day.position.set(297, 4, -8); day.target.position.set(300.5, 0, 0); day.castShadow = true; day.shadow.mapSize.set(1024, 1024); day.shadow.bias = -.001; L.add(day); L.add(day.target);
  const warm = new THREE.PointLight('#ffc880', 3.5, 0, 1); warm.position.set(301.5, 1.15, -1.25); L.add(warm);
  scene.add(L); sets.office = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  ehman: { cloth: '#c8a06a', buttons: '#5a4434', collar: true, pocket: true, mustache: true, hair: '#4a3428', height: 1.78 },
  operator: { cloth: '#5a7ab0', pocket: true, hair: '#2a1e18', height: 1.74, collar: true },
  astro2: { hat: 'policecap', hatColor: '#c84a3a', cloth: '#3a6a5a', hair: '#8a6a4a', height: 1.8 },
  alien1: { cloth: '#7a5ab0', buttons: '#ffd24a', height: 1.4, headW: 270, headH: 240 },
  alien2: { cloth: '#5a8ab0', buttons: '#ffd24a', height: 1.3, headW: 262, headH: 236 },
  res1: { hat: 'bun', hatColor: '#3a2a24', body: 'robe', cloth: '#3a6ab0', trim: '#f2f2f6', height: 1.66, headW: 262, headH: 246 },
  res2: { cloth: '#e8e4dc', pocket: true, hair: '#2a1e18', mustache: true, height: 1.78, collar: true },
};

// ---------------------------------------------------------------- CAMERA (a new picture every ~1.3 s)
function cameraPath() {
  const t = W;
  const keys = [
    // hook: Big Ear under the Milky Way, the signal pours down; the printout; "Wow!"
    { t: 0, pos: [1.8, 1.35, 12.8], look: [-1.0, 2.1, 3], fov: 52, creep: .6, drift: .05 },
    { t: t('signal') - .02, dur: .3, move: 'whip', pos: [6, 2.4, 14], look: [-1, 5, -8], fov: 54, creep: .6, drift: .04 },
    { t: t('astronomer') - .02, dur: .3, move: 'whip', pos: [100.0, 1.6, 1.6], look: [100.35, 1.15, .1], fov: 44, creep: .6, drift: .04 },
    { t: t('word') - .02, dur: .3, move: 'whip', pos: [100.2, 1.5, .62], look: [100.2, .82, .2], fov: 44, creep: .6, drift: .02 },
    // "You see, Ohio's Big Ear telescope was listening to the sky for alien messages"
    { t: t('You') - .02, dur: .3, move: 'whip', pos: [-14, 9, 20], look: [0, 1, -2], fov: 50, creep: .5 },
    { t: t('listening') - .02, dur: .3, move: 'whip', pos: [1.2, 1.55, 12.6], look: [-2.4, 1.3, 7.6], fov: 46, creep: .6, drift: .04 },
    { t: t('alien') - .02, dur: .3, move: 'whip', pos: [203.4, 1.6, 4.6], look: [201.2, 1.6, -1.2], fov: 50, creep: .6, drift: .05 },
    // "On August fifteenth, it picked up a burst thirty times louder than the background noise"
    { t: t('On') - .02, dur: .3, move: 'whip', pos: [101.6, 1.6, .2], look: [102.2, 1.5, -2.6], fov: 46, creep: .6, drift: .04 },
    { t: t('burst') - .02, dur: .3, move: 'whip', pos: [99.6, 1.35, -.2], look: [99.1, 1.05, -1.2], fov: 40, creep: .7, drift: .02 },
    // "It lasted seventy-two seconds, right on the frequency of hydrogen, the channel scientists expected aliens to use"
    { t: t('background') - .02, dur: .3, move: 'whip', pos: [100.0, 1.5, .4], look: [98.8, 1.3, -1.2], fov: 48, creep: .6, drift: .04 },
    { t: t('it', 3) - .02, dur: .3, move: 'whip', pos: [99.4, 1.7, .4], look: [98.5, 1.95, -2.5], fov: 46, creep: .6, drift: .03 },
    { t: t('frequency') - .02, dur: .3, move: 'whip', pos: [100.5, 1.4, 1.4], look: [99.4, 1.2, -1.2], fov: 46, creep: .6, drift: .04 },
    { t: t('channel') - .02, dur: .3, move: 'whip', pos: [204.2, 2.6, 4.0], look: [201.4, 2.0, -1.6], fov: 50, creep: .6, drift: .05 },
    // "Astronomers pointed their telescopes back again and again" (nights fly by)
    { t: t('Astronomers') - .02, dur: .3, move: 'whip', pos: [1.5, 1.6, 11.0], look: [-1.8, 1.6, 7.2], fov: 48, creep: .5, drift: .05 },
    { t: t('again') - .02, dur: .3, move: 'whip', pos: [4.5, 2.6, 14.5], look: [-2, 2, 5], fov: 52, creep: .5 },
    // "The signal never returned"
    { t: t('never') - .02, dur: .3, move: 'whip', pos: [99.8, 1.5, 1.4], look: [100.4, 1.1, -.2], fov: 44, creep: .5, drift: .03 },
    // "In 2024, researchers suggested a natural cause: a hydrogen cloud suddenly flaring"
    { t: t('2024') - .02, dur: .3, move: 'whip', pos: [300.9, 1.55, 3.3], look: [300.9, 1.2, -1.0], fov: 50, creep: .6, drift: .04 },
    { t: t('hydrogen', 2) - .25, dur: .3, move: 'whip', pos: [200, 58, 14], look: [200, 60, -40], fov: 54, creep: .6 },
    // "But nobody can prove it yet": the astronomer outside under the stars, the dish behind him; pull back
    { t: t('But') - .02, dur: .3, move: 'whip', pos: [-.4, 1.5, 11.6], look: [-1.6, 2.4, 7.4], fov: 46, creep: .3 },
    { t: t('yet') + .3, dur: 1.4, pos: [1.2, 2.2, 14], look: [-1.6, 3.4, 6], fov: 50, creep: .2 },
  ];
  return new CamPath(keys, { fps: FPS });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .3) * FPS) / FPS;   // ends 0.3 s after the last word (docs/SES.md)
  const { scene } = ctx;
  scene.background = new THREE.Color('#0c1238');
  buildBigEar(scene); buildControl(scene); buildSpace(scene); buildOffice(scene);
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  // alien antennae: two stalks with glowing tips, placed on the heads each frame
  dyn.ant = [];
  for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 6), flat('#3a2a4a')); const tip = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(3, 2.6, .8) })); st.userData.noShadow = tip.userData.noShadow = true; scene.add(st); scene.add(tip); dyn.ant.push({ st, tip }); }
  dyn.cam = cameraPath();
  drawPrintout(0, 0); drawCRT(0, 0);
  smokes.sparkle = new Smoke(scene, { color: '#9affc8', maxPoints: 200, H: ctx.H, additive: true });
  smokes.sparkle.wisps.push({ n: 120, size: .12, alpha: .9, speed: .9, on: t => t < W('astronomer') || (t > W('You') && t < W('listening')), path: (u, t, i) => { const a = i * 2.39996; return [Math.cos(a) * u * 10, 8 - u * 7, -8 + Math.sin(a) * u * 6]; } });
  smokes.flare = new Smoke(scene, { color: '#c8d8ff', maxPoints: 200, H: ctx.H, additive: true });
  smokes.flare.wisps.push({ n: 120, size: 1.0, alpha: .3, speed: 1.2, on: t => t > W('suddenly') - .1, path: (u, t, i) => { const a = i * 2.39996, b = i * 1.7; return [206 + Math.cos(a) * Math.sin(b) * u * 16, 63 + Math.cos(b) * u * 10, -50 + Math.sin(a) * u * 6]; } });
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  // hicaz score sections: whoosh[0] = first move, whoosh[1] = the silence after (sparse), whoosh[2] = the ending
  cue(W('signal') - .2, 'whoosh'); cue(W('never') - .2, 'whoosh'); cue(W('But') - .2, 'whoosh');
  cue(W('alien') - .25, 'rise', { dur: .3, gain: .6 }); cue(W('2024') - .25, 'rise', { dur: .3, gain: .6 });
  cue(0, 'sfxlevel', { db: -8 });
  const amb = (name, a, b, extra = {}) => cue(a, 'amb', { name, dur: b - a, ...extra });
  amb('night', 0, W('astronomer') + .1); amb('computer', W('astronomer') - .1, W('You') + .1, { gain: .8 });
  amb('night', W('You') - .1, W('alien') + .1); amb('space', W('alien') - .1, W('On') + .1);
  amb('computer', W('On') - .1, W('channel') + .1, { gain: .8 }); amb('space', W('channel') - .1, W('Astronomers') + .1);
  amb('night', W('Astronomers') - .1, W('never') + .1); amb('computer', W('never') - .1, W('2024') + .1, { gain: .6 });
  amb('office', W('2024') - .1, W('hydrogen', 2) + .1, { gain: .7 }); amb('space', W('hydrogen', 2) - .1, W('But') + .1); amb('night', W('But') - .1, DUR);
  cue(.05, 'signal', { dur: W('astronomer') - .1 }); cue(W('word') + .05, 'pen', { dur: .6 }); cue(W('Wow') - .05, 'pop');
  cue(W('On') + .1, 'printer', { dur: 1.3 }); cue(W('burst') - .05, 'signal', { dur: 1.6, gain: 1.2 });
  cue(W('lasted') + .1, 'ticks', { dur: 1.4 }); cue(W('channel') + .1, 'beepbeep');
  cue(W('never') + .05, 'printer', { dur: 1.0, gain: .6 }); cue(W('suddenly') - .05, 'boom', { gain: .8 }); cue(W('flaring') + .1, 'shimmer');
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { ear: [.98, 1.0, 1.08], control: [1.06, 1.04, 1.0], space: [1.04, 1.0, 1.08], office: [1.04, 1.04, 1.04] };
const FACE = { ear: [.97, .98, 1], control: [1, .99, .96], space: [1, .97, 1], office: [1, 1, 1] };
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;
  const x = cam.position.x;
  const set = x < 50 ? 'ear' : x < 150 ? 'control' : x < 250 ? 'space' : 'office';
  for (const s of Object.keys(sets)) { sets[s].g.visible = s === set; sets[s].L.visible = s === set; }
  for (const c of Object.values(cast)) { c.hide(); c.mat.opacity = 1; c.mat.color.setRGB(1, 1, 1); }
  dyn.ant.forEach(a => { a.st.visible = a.tip.visible = false; });
  const tint = FACE[set].map((v, i) => v / GRADE[set][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const put = (name, p, opts, sc = 1) => { const c = cast[name]; c.show(); c.place(p.x, p.y, p.z, cam, tint, sc, 0); c.draw({ lit: 1, ...opts }); return c; };
  let flash = 0;

  if (set === 'ear') {
    const sh = '#c8cce8', rim = { color: '#ffc070', a: .4 };
    // the signal: the glowing wave pulses down in the hook, fades after
    const on = t < T('astronomer') || (t > T('You') && t < T('listening'));
    dyn.wave.visible = on; dyn.wave.material.opacity = .55 + .45 * Math.sin(t * 9);
    // nights fly by while they keep searching: the sky dims and brightens
    const search = t > T('Astronomers') - .1 && t < T('never');
    scene.background.set('#0c1238');
    if (t < T('astronomer')) {
      // the hook: the operator steps out of the hut and stares up at the sky
      put('operator', V(.8, 0, 9.6), { expr: t > .4 ? 'surprised' : 'focused', look: -.1, lookY: -.7, gazeY: -1, blink: bl(1, .4), armR: [150, -30], armL: [20, 20], shade: sh, rim });
      cast.operator.castFrom(V(3.6, 4.4, 7.0));
    } else if (t < T('alien')) {
      // listening: the operator at the hut with headphones raised, Ehman with a clipboard
      put('operator', V(-1.9, 0, 7.3), { expr: 'focused', look: .3, lookY: -.3, blink: bl(2), armR: [150, -80], armL: [150, -80], shade: sh, rim });
      put('ehman', V(-3.0, 0, 8.3), { expr: 'smile', look: .5, blink: bl(3), armR: [70, 20], propR: 'folder', armL: [20, 20], shade: sh, rim });
      cast.operator.castFrom(V(3.6, 4.4, 7.0)); cast.ehman.castFrom(V(3.6, 4.4, 7.0));
    } else if (search) {
      // the search: they point and check, again and again
      const k = Math.sin(t * 5);
      put('astro2', V(-1.0, 0, 7.6), { expr: 'focused', look: -.4, lookY: -.6, gazeY: -1, blink: bl(4), armR: [150 + k * 10, -20], armL: [30, 30], shade: sh, rim });
      put('ehman', V(-2.6, 0, 7.8), { expr: t > A('again', 2) ? 'worried' : 'focused', look: .4, lookY: -.4, blink: bl(5, A('again', 2)), armR: [70, 20], propR: 'folder', armL: [40, 30], shade: sh, rim });
      cast.astro2.castFrom(V(3.6, 4.4, 7.0)); cast.ehman.castFrom(V(3.6, 4.4, 7.0));
    } else {
      // the end: Ehman alone under the stars, looking up, a small smile
      put('ehman', V(-1.6, 0, 8.4), { expr: t > A('prove') ? 'smile' : 'neutral', look: .2, lookY: -.7, gazeY: -1, blink: bl(6, A('prove')), armR: [16, 8], armL: [16, 8], shade: sh, rim });
      cast.ehman.castFrom(V(3.6, 4.4, 7.0));
    }
  } else if (set === 'control') {
    dyn.blinks.forEach(b => { if (b.reel) b.reel.rotation.y = t * 4; else b.led.material.color.set(Math.sin(t * 6 + b.ph) > 0 ? '#ff5a4a' : (Math.sin(t * 3.3 + b.ph) > .3 ? '#ffd24a' : '#3a3a34')); });
    dyn.secHand.rotation.z = -Math.floor(t * 2) * (Math.PI / 30);
    const spike = t > A('burst') && t < A('lasted') + 1.6 ? ramp(t, A('burst'), A('burst') + .25) : 0;
    drawCRT(t, spike);
    const circ = ramp(t, A('word') - .1, A('word') + .5), wow = ramp(t, A('Wow') - .15, A('Wow') + .2);
    if (dyn.pc !== circ || dyn.pw !== wow) { dyn.pc = circ; dyn.pw = wow; drawPrintout(circ, wow); }
    if (Math.abs(t - T('Wow')) < .06) flash = .25;
    const sh = '#e8e4d8', rim = { color: '#ffd08a', a: .35 };
    const E = (opts, p) => { put('ehman', p, { shade: sh, rim, ...opts }); cast.ehman.castFrom(V(100.95, 1.25, 0)); };
    if (t < T('You')) {
      // Ehman at his desk: circles the code with the red pen, then writes "Wow!"
      E({ expr: t > A('Wow') ? 'surprised' : 'focused', look: .2, lookY: .7, gazeY: 1, blink: bl(7, A('Wow')), armR: [70 + 8 * Math.sin(t * 20), 30], propR: 'pen', armL: t > A('Wow') ? [150, -30] : [50, 40] }, V(100.35, 0, -.55));
    } else if (t < T('it', 3)) {
      // August 15: the printer runs; the operator watches the screen, startles at the spike
      const jump = t > A('burst');
      put('operator', t < T('burst') ? V(99.2, 0, -.55) : V(98.55, 0, -1.3), { expr: jump ? 'surprised' : 'focused', look: -.4, lookY: .2, blink: bl(8, A('burst')), armR: jump ? [150, -30] : [60, 30], armL: jump ? [150, -30] : [40, 30], shade: sh, rim });
      if (t < T('burst')) E({ expr: 'neutral', look: -.6, lookY: .2, blink: bl(9), armR: [40, 30], propR: 'cup', armL: [20, 20] }, V(101.85, 0, -2.0));
      cast.operator.castFrom(V(100.95, 1.25, 0));
    } else if (t < T('Astronomers')) {
      // 72 seconds: both watch the clock, then the screen
      put('operator', V(98.75, 0, -1.5), { expr: 'surprised', look: .3, lookY: -.5, gazeY: -1, blink: bl(10), armR: [30, 30], armL: [30, 30], shade: sh, rim });
      E({ expr: t > A('frequency') ? 'proud' : 'surprised', look: -.5, lookY: t > A('frequency') ? 0 : -.5, blink: bl(11, A('frequency')), armR: t > A('frequency') ? [120, -40] : [30, 30], armL: [30, 30] }, V(99.9, 0, -.6));
      cast.operator.castFrom(V(100.95, 1.25, 0));
    } else {
      // never again: Ehman leafs through empty printouts, head down
      E({ expr: 'worried', look: .2, lookY: .6, gazeY: 1, blink: bl(12, A('returned')), armR: [60, 40], armL: [60, 40] }, V(100.4, 0, -.55));
    }
  } else if (set === 'space') {
    // the alien planet: two little aliens tune their dish to the hydrogen channel
    dyn.dish.rotation.y = Math.sin(t * .8) * .3;
    const flare = ramp(t, T('suddenly') - .05, T('suddenly') + .25) * (1 - ramp(t, T('flaring') + .2, T('But')));
    dyn.cloudMats.forEach((m, i) => { m.opacity = .28 + flare * .17; m.color.setRGB(.35 + flare * .4, .5 + flare * .45, 1.0 + flare * .3); });
    dyn.mag.scale.setScalar(1 + flare * 2.5);
    if (Math.abs(t - T('suddenly')) < .08) flash = .25;
    if (cam.position.y < 20) {
      const sh = '#d8d4f0', rim = { color: '#ffd0a0', a: .45 };
      const talk = t > T('channel') - .3;
      const a1 = put('alien1', V(200.6, 0, -.6), { expr: talk ? 'laugh' : 'smile', look: .4, lookY: -.2, blink: bl(13), armR: [150, -20 + 20 * Math.sin(t * 8)], armL: [30, 30], shade: sh, rim });
      const a2 = put('alien2', V(201.8, 0, -.2), { expr: talk ? 'proud' : 'focused', look: -.4, lookY: -.3, blink: bl(14), armR: [80, -10], propR: 'phone', armL: [30, 30], shade: sh, rim });
      a1.mat.color.setRGB(.65, 1.15, .7); a2.mat.color.setRGB(.7, 1.1, .8);   // green skin
      a1.castFrom(V(230, 22, -60), true); a2.castFrom(V(230, 22, -60), true);
      [a1, a2].forEach((a, k) => [-1, 1].forEach((s, j) => { const base = a.toWorld(s * 40, 40), tip = a.toWorld(s * 90, -60 + 8 * Math.sin(t * 6 + k + j)); if (!base || !tip) return; const an = dyn.ant[k * 2 + j]; an.st.visible = an.tip.visible = true; an.st.position.copy(base).lerp(tip, .5); an.st.scale.y = base.distanceTo(tip); an.st.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(base).normalize()); an.tip.position.copy(tip); }));
    }
  } else {
    // OFFICE 2024: two researchers at the laptop; she points at the peak
    const sh = '#e4e4ec', rim = { color: '#ffd8a0', a: .3 };
    const pt = t > A('natural');
    put('res1', V(300.35, 0, -.4), { expr: pt ? 'proud' : 'focused', look: .5, lookY: .3, blink: bl(15, A('natural')), armR: pt ? [110, -40] : [40, 30], armL: [30, 30], shade: sh, rim });
    put('res2', V(301.5, 0, -.35), { expr: pt ? 'surprised' : 'focused', look: -.5, lookY: .3, blink: bl(16, A('natural')), armR: [50, 30], propR: 'cup', armL: [30, 30], shade: sh, rim });
    cast.res1.castFrom(V(297, 4, -8), true); cast.res2.castFrom(V(297, 4, -8), true);
  }
  for (const s of Object.values(smokes)) s.update(t);
  const look = { coc: 0, focus: 6, range: 8 };
  if (set === 'control') Object.assign(look, { focus: cam.position.distanceTo(V(100.1, 1.1, -.6)), coc: 2.5, range: 2 });
  Object.assign(look, { sat: 1.2, lift: set === 'ear' ? [.06, .07, .12] : [.05, .05, .06], gamma: set === 'ear' ? .88 : .95, bloom: .6, vignette: .12, flash });
  look.tint = GRADE[set];
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}
export function overlay() {}
