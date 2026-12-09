// Why "unlimited vacation" can be a trap (ELI5 E07).
// Sources: r/explainlikeimfive "How does unlimited PTO work and why is it supposedly a bad thing?" (the $50 vs company-card analogy),
// Namely 2018 PTO data (unlimited 13 days vs limited 15 days), US DOL (FLSA requires no paid vacation), California Labor Code 227.3
// (accrued vacation = wages, paid out on separation; a true no-accrual unlimited policy has nothing to pay out).
// One set: a bright open-plan office in the afternoon. The hero, his friendly boss, a party table, a wall calendar, the exit door.
// Infographics (TRAP?, $50, 15 vs 13 days, the two jars) are drawn flat in overlay(), inside the safe area.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';

export const NAME = 'sinirsiz-izin';
export const FPS = 30;
export let DUR = 34;
export const CUES = [];
export const KANAL = 'valuable-minds';

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const FONT = '"Lilita One", "Arial Black", sans-serif';

let W;
const cast = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' ' + n); };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere|Icosahedron|Tube/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function rod(a, b, r, mat, seg = 10) {
  const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m;
}
function textTex(w, h, text, { bg = null, color = '#ffffff', fs = 80, stroke = PLUM, sw = 0 } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (sw) { g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(text, w / 2, h / 2 + 4); }
    g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
  });
}

// ---------------------------------------------------------------- THE OFFICE (bright afternoon, big windows, warm wood, teal accents)
const BACK_Z = -3.6, LEFT_X = -3.8, RIGHT_X = 3.8;
const TABLE = V(-1.75, 0, -.75), CAL = V(LEFT_X + .02, 1.62, -.4), DOOR = V(RIGHT_X - .02, 0, 1.0);
function skylineTex() {
  return canvasTex(2048, 768, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7cc4ff'); sky.addColorStop(.7, '#cfe9ff'); sky.addColorStop(1, '#f4f8ff');
    g.fillStyle = sky; g.fillRect(0, 0, w, h); const R = rng(8);
    g.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 9; i++) { const x = R() * w, y = 60 + R() * 160; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 40, y + Math.sin(k) * 12, 60, 26, 0, 0, TAU); g.fill(); } }
    let x = 0;
    while (x < w) {
      const bw = 90 + R() * 160, bh = 200 + R() * 380, col = ['#8aa8c8', '#9cb6d4', '#7f9cc0', '#b0c4dc', '#a8b0c8'][Math.floor(R() * 5)];
      g.fillStyle = col; g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = 'rgba(255,255,255,.55)';
      for (let yy = h - bh + 18; yy < h - 14; yy += 26) for (let xx = x + 10; xx < x + bw - 14; xx += 22) if (R() < .7) g.fillRect(xx, yy, 12, 14);
      x += bw + 6 + R() * 20;
    }
  });
}
function carpetTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5f8fa8'; g.fillRect(0, 0, w, h); const R = rng(4);
    for (let i = 0; i < 3000; i++) { g.fillStyle = R() < .5 ? '#6a9ab2' : '#56849c'; g.fillRect(R() * w, R() * h, 2, 2); }
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); }
  });
}
function calendarTex() {
  return canvasTex(512, 448, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8553f'; g.fillRect(0, 0, w, 90);
    g.font = `400 58px ${FONT}`; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VACATION', w / 2, 48);
    const cw = w / 7, ch = (h - 100) / 5; g.font = `400 26px ${FONT}`;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      const x = c * cw, y = 100 + r * ch, d = r * 7 + c + 1; if (d > 31) continue;
      g.strokeStyle = '#d8d0dc'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
      g.fillStyle = '#5a4a6a'; g.fillText(String(d), x + cw / 2, y + ch / 2);
    }
  });
}
function bannerTex() { return textTex(1600, 260, 'UNLIMITED VACATION!', { bg: '#ffd34d', color: '#e8553f', fs: 170, stroke: '#ffffff', sw: 18 }); }
function buildOffice(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ct = carpetTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), painted(ct)); floor.rotation.x = -Math.PI / 2; floor.position.z = -.2; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), flat('#f6f4f0')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.0, -.2); g.add(ceil);
  for (let i = -2; i <= 2; i++) { const p = box(1.1, .03, .5, new THREE.MeshBasicMaterial({ color: HDR(1.8, 1.8, 1.7) }), i * 1.4, 2.98, -1.2); p.userData.noShadow = true; g.add(p); }
  const wallM = flat('#f4efe6'), accent = flat('#8fe3d4');
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3), wallM); wl.rotation.y = Math.PI / 2; wl.position.set(LEFT_X, 1.5, -.2); g.add(wl);
  const wr = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3), accent); wr.rotation.y = -Math.PI / 2; wr.position.set(RIGHT_X, 1.5, -.2); g.add(wr);
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3), wallM); wf.rotation.y = Math.PI; wf.position.set(0, 1.5, 3.6); g.add(wf);
  // the back wall is glass: mullions in front of a sunny skyline
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), new THREE.MeshBasicMaterial({ map: skylineTex(), color: HDR(1.05, 1.05, 1.05) })); sky.position.set(0, 2.2, BACK_Z - 3); g.add(sky);
  const frameM = flat('#3a3a48');
  g.add(box(7.6, .5, .1, wallM, 0, .25, BACK_Z)); g.add(box(7.6, .12, .12, frameM, 0, .52, BACK_Z)); g.add(box(7.6, .12, .12, frameM, 0, 2.94, BACK_Z));
  for (let i = 0; i <= 6; i++) g.add(box(.08, 2.5, .1, frameM, -3.8 + i * 7.6 / 6, 1.73, BACK_Z));
  // the banner across the back
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(2.7, .44), painted(bannerTex())); ban.position.set(-.2, 2.45, BACK_Z + .12); g.add(ban); dyn.banner = ban;
  for (const s of [-1, 1]) g.add(rod([-.2 + s * 1.35, 2.85, BACK_Z + .12], [-.2 + s * 1.35, 2.62, BACK_Z + .12], .006, frameM));
  // desks with monitors (two rows), office chairs, plants
  const deskM = painted(woodTex({ base: '#d8a86a', plank: 40 })), legM = flat('#3a3a48');
  const monM = flat('#2a2a36'), screenM = new THREE.MeshBasicMaterial({ color: HDR(.75, 1.05, 1.25) });
  const desk = (x, z, ry = 0) => {
    const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
    d.add(box(1.5, .05, .75, deskM, 0, .74, 0));
    for (const [dx, dz] of [[-.7, -.33], [.7, -.33], [-.7, .33], [.7, .33]]) d.add(box(.04, .72, .04, legM, dx, .36, dz));
    d.add(box(.6, .36, .03, monM, 0, 1.0, -.2)); const sc = box(.55, .31, .01, screenM, 0, 1.0, -.183); sc.userData.noShadow = true; d.add(sc);
    d.add(box(.06, .2, .06, monM, 0, .84, -.22)); d.add(box(.4, .02, .14, flat('#e8e4ec'), 0, .77, .08));
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .09, 14), flat(['#e8553f', '#ffd34d', '#4ec1b0'][Math.floor(Math.abs(x * 3)) % 3])); mug.position.set(.5, .81, .1); d.add(mug);
    const ch = new THREE.Group(); ch.position.set(0, 0, .7); d.add(ch);
    ch.add(box(.48, .08, .46, flat('#3a4a7a'), 0, .48, 0)); ch.add(box(.46, .5, .07, flat('#3a4a7a'), 0, .82, .22)); ch.add(rod([0, .1, 0], [0, .44, 0], .03, legM)); ch.add(box(.5, .04, .04, legM, 0, .06, 0)); ch.add(box(.04, .04, .5, legM, 0, .06, 0));
    return d;
  };
  desk(1.3, -2.3); desk(-.6, -2.6); desk(2.9, -.3, -Math.PI / 2); desk(-3.0, 1.6, Math.PI / 2);
  const plant = (x, z, s = 1) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.18 * s, .14 * s, .34 * s, 16), flat('#e8855a')); pot.position.set(x, .17 * s, z); g.add(pot);
    const R = rng(Math.floor(x * 10 + z * 7 + 50));
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.16 * s, 10, 8), flat(i % 2 ? '#3f9a5a' : '#55b06a')); l.position.set(x + (R() - .5) * .3 * s, (.45 + R() * .5) * s, z + (R() - .5) * .3 * s); l.scale.y = 1.3; g.add(l); }
  };
  plant(-3.4, -3.2, 1.4); plant(3.4, -3.2, 1.2); plant(3.4, 2.6, 1.1);
  // the party table (left), its tablecloth, a small cake, the decorations appear per beat
  const tb = new THREE.Group(); tb.position.copy(TABLE); g.add(tb);
  tb.add(box(1.6, .05, .8, flat('#ffffff'), 0, .76, 0)); tb.add(box(1.62, .28, .82, flat('#ff8fb0'), 0, .63, 0));
  for (const [dx, dz] of [[-.72, -.34], [.72, -.34], [-.72, .34], [.72, .34]]) tb.add(box(.04, .76, .04, legM, dx, .38, dz));
  // the calendar on the left wall
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.0), painted(calendarTex())); cal.rotation.y = Math.PI / 2; cal.position.copy(CAL); cal.position.x += .03; g.add(cal); dyn.cal = cal;
  g.add(box(.03, 1.06, 1.21, flat('#3a3a48'), LEFT_X + .005, CAL.y, CAL.z));
  // the exit door (right wall) with an EXIT sign
  g.add(box(.06, 2.2, 1.1, flat('#f6f4f0'), RIGHT_X - .03, 1.1, DOOR.z)); g.add(box(.04, 2.1, .98, flat('#c88a4a'), RIGHT_X - .06, 1.05, DOOR.z));
  g.add(box(.04, .05, .14, flat('#f2c94a'), RIGHT_X - .1, 1.0, DOOR.z - .36));
  const ex = new THREE.Mesh(new THREE.PlaneGeometry(.5, .18), new THREE.MeshBasicMaterial({ map: textTex(512, 184, 'EXIT', { bg: '#1f9a5a', color: '#ffffff', fs: 120 }), color: HDR(1.5, 1.5, 1.5) })); ex.rotation.y = -Math.PI / 2; ex.position.set(RIGHT_X - .05, 2.38, DOOR.z); g.add(ex);
  // a whiteboard and a water cooler on the right wall for depth
  g.add(box(.04, 1.0, 1.6, flat('#ffffff'), RIGHT_X - .03, 1.5, -2.2)); g.add(box(.05, 1.06, 1.66, flat('#9aa0b0'), RIGHT_X - .02, 1.5, -2.2));
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .9), painted(canvasTex(512, 300, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a7ab8'; c.lineWidth = 8; c.beginPath(); c.moveTo(40, 240); c.lineTo(140, 170); c.lineTo(240, 200); c.lineTo(360, 90); c.lineTo(470, 60); c.stroke();
    c.fillStyle = '#e8553f'; c.font = `400 44px ${FONT}`; c.fillText('Q3 GOALS', 40, 60);
  }))); wb.rotation.y = -Math.PI / 2; wb.position.set(RIGHT_X - .06, 1.5, -2.2); g.add(wb);
  const cooler = new THREE.Group(); cooler.position.set(RIGHT_X - .35, 0, -.9); g.add(cooler);
  cooler.add(box(.34, .95, .34, flat('#e8eef4'), 0, .475, 0)); const bot = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .42, 18), new THREE.MeshLambertMaterial({ color: '#8fd0ff', transparent: true, opacity: .7 })); bot.position.y = 1.16; cooler.add(bot);
  shadows(g);
  // light: a sunny key through the glass, a bright warm-white fill, soft overheads
  dyn.hemi = new THREE.HemisphereLight('#fffaf0', '#8a9ab0', 1.5); scene.add(dyn.hemi);
  dyn.sun = new THREE.DirectionalLight('#fff1d6', 1.9); dyn.sun.position.set(-3, 7, BACK_Z - 6); dyn.sun.target.position.set(0, 0, 0);
  dyn.sun.castShadow = true; Object.assign(dyn.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); dyn.sun.shadow.mapSize.set(2048, 2048); dyn.sun.shadow.bias = -.0005;
  scene.add(dyn.sun); scene.add(dyn.sun.target);
  dyn.fill = new THREE.PointLight('#fff4e6', 2.2, 12, 1.0); dyn.fill.position.set(.5, 2.6, 2.2); scene.add(dyn.fill);
}

// ---------------------------------------------------------------- PROPS THAT MOVE
function buildProps(scene) {
  // the $50 bill and the company card
  const billT = canvasTex(512, 220, (g, w, h) => {
    g.fillStyle = '#9fd49a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a7a4a'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#3a7a4a'; g.font = `400 120px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$50', w / 2, h / 2 + 6);
    g.beginPath(); g.arc(70, h / 2, 36, 0, TAU); g.fill(); g.beginPath(); g.arc(w - 70, h / 2, 36, 0, TAU); g.fill();
  });
  dyn.bill = new THREE.Mesh(new THREE.PlaneGeometry(.26, .11), new THREE.MeshBasicMaterial({ map: billT, side: THREE.DoubleSide })); dyn.bill.layers.set(1); dyn.bill.renderOrder = 30; scene.add(dyn.bill);
  const cardT = canvasTex(512, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(.5, '#f2b632'); gr.addColorStop(1, '#ffe58a');
    g.fillStyle = gr; g.beginPath(); g.roundRect(0, 0, w, h, 34); g.fill();
    g.fillStyle = '#c8901e'; g.fillRect(50, 110, 90, 70); g.fillStyle = '#7a5a12'; g.font = `400 54px ${FONT}`; g.fillText('COMPANY', 50, 80); g.fillText('NO LIMIT', 50, 270);
  });
  dyn.card = new THREE.Mesh(new THREE.PlaneGeometry(.2, .125), new THREE.MeshBasicMaterial({ map: cardT, side: THREE.DoubleSide, transparent: true })); dyn.card.layers.set(1); dyn.card.renderOrder = 30; scene.add(dyn.card);
  dyn.cardGlow = glow(scene, [0, 0, 0], '#ffe27a', .55, 0);
  // party decorations on the table: balloons (rise in), a cake, a garland. The "less" table keeps one droopy balloon.
  dyn.balloons = [];
  const cols = ['#e8553f', '#ffd34d', '#4ec1b0', '#8a6ad8', '#ff8fb0', '#5a9ae8'];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group(); scene.add(b);
    const s = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 14), flat(cols[i])); s.scale.y = 1.2; s.position.y = .5; b.add(s);
    b.add(rod([0, 0, 0], [0, .36, 0], .004, flat('#ffffff')));
    b.userData.home = V(TABLE.x - .6 + i * .24, .79, TABLE.z - .25 + (i % 2) * .2); b.visible = false; dyn.balloons.push(b);
  }
  const cake = new THREE.Group(); cake.position.set(TABLE.x + .2, .79, TABLE.z + .1); scene.add(cake);
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .16, 24), flat('#fff0f4')); c1.position.y = .08; cake.add(c1);
  const c2 = new THREE.Mesh(new THREE.CylinderGeometry(.205, .205, .03, 24), flat('#ff8fb0')); c2.position.y = .15; cake.add(c2);
  for (let i = 0; i < 4; i++) { const cd = box(.015, .07, .015, flat('#5a9ae8'), Math.cos(i * 1.57) * .1, .2, Math.sin(i * 1.57) * .1); cake.add(cd); }
  dyn.cake = cake; cake.visible = false;
  dyn.garland = new THREE.Group(); scene.add(dyn.garland);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.06, .12, 3), flat(cols[i % 6])); f.rotation.x = Math.PI; f.position.set(TABLE.x - .8 + i * .2, 1.85 - Math.sin(i / 8 * Math.PI) * .18, BACK_Z + .2); dyn.garland.add(f); }
  dyn.garland.visible = false;
  dyn.sad = new THREE.Group(); scene.add(dyn.sad);
  const sb = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), flat('#9aa0b0')); sb.scale.set(1, .8, 1); sb.position.set(.05, .2, 0); dyn.sad.add(sb);
  dyn.sad.add(rod([0, 0, 0], [.04, .14, 0], .003, flat('#ffffff'))); dyn.sad.position.set(TABLE.x, .79, TABLE.z); dyn.sad.visible = false;
  // confetti: small flat rectangles falling from the ceiling
  const N = 220, R = rng(3); dyn.conf = [];
  const cgeo = new THREE.PlaneGeometry(.035, .02);
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(cgeo, new THREE.MeshBasicMaterial({ color: cols[i % 6], side: THREE.DoubleSide })); m.userData = { x: (R() - .5) * 5, z: -2.4 + R() * 3.4, sp: .6 + R() * .7, ph: R() * TAU, y0: 3 + R() * 1.5 };
    m.visible = false; scene.add(m); dyn.conf.push(m);
  }
  // the box of desk things the hero carries out, and the envelope
  dyn.carry = new THREE.Group(); scene.add(dyn.carry);
  dyn.carry.add(box(.36, .2, .26, flat('#c8a070'), 0, 0, 0));
  dyn.carry.add(new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), flat('#55b06a'))); dyn.carry.children[1].position.set(-.12, .2, 0);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .09, 14), flat('#e8553f')); mug.position.set(.1, .17, .03); dyn.carry.add(mug);
  dyn.carry.visible = false;
  const envT = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8c0d0'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * .55); g.lineTo(w, 0); g.stroke(); g.fillStyle = '#5a4a6a'; g.font = `400 46px ${FONT}`; g.textAlign = 'center'; g.fillText('FINAL PAY', w / 2, h - 50); });
  dyn.env = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshBasicMaterial({ map: envT, side: THREE.DoubleSide })); dyn.env.layers.set(1); dyn.env.renderOrder = 31; dyn.env.visible = false; scene.add(dyn.env);
  // the moth that flies out of the empty envelope
  const mothT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c8b8a0'; g.strokeStyle = PLUM; g.lineWidth = 8;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 55, h / 2 - 10, 58, 40, s * .4, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(w / 2 + s * 40, h / 2 + 40, 34, 24, -s * .3, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#6a5a4a'; g.beginPath(); g.ellipse(w / 2, h / 2 + 10, 14, 50, 0, 0, TAU); g.fill(); g.stroke();
  });
  dyn.moth = new THREE.Sprite(new THREE.SpriteMaterial({ map: mothT, transparent: true })); dyn.moth.layers.set(1); dyn.moth.renderOrder = 40; dyn.moth.scale.set(.12, .12, 1); dyn.moth.visible = false; scene.add(dyn.moth);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  hero: { cloth: '#4f9ae8', clothDark: '#2f6ab0', buttons: '#1f4a80', height: 1.7, headW: 266, headH: 250, collar: true },
  boss: { cloth: '#8a5ad0', clothDark: '#5a3a90', buttons: '#f2c94a', height: 1.78, headW: 276, headH: 254, bodyW: 200, collar: true, mustache: '#4a3028' },
};
const HERO = V(-.35, 0, .25), BOSS_IN = V(.5, 0, .2), BOSS_OUT = V(3.2, 0, .8);
const HERO_DOOR = V(2.75, 0, 1.25), BOSS_DOOR = V(1.85, 0, .7);

// ---------------------------------------------------------------- CAMERA (keys are written as the time a move STARTS)
const IN_OUT = [];
function cameraPath() {
  const t = W;
  const keys = [
    // 1 wide office, banner, confetti; 2 push in on "trap?"
    { t: 0, pos: [.4, 1.55, 3.25], look: [-.2, 1.45, -1.2], fov: 56, creep: .25, drift: .05 },
    { t: t('So') - .2, dur: .45, pos: [-.15, 1.5, 1.85], look: [-.35, 1.36, .25], fov: 42, creep: .3, drift: .02 },
    // 3 the boss walks in with the $50 bill (two-shot)
    { t: t('Your') - .3, dur: .5, pos: [.1, 1.5, 3.4], look: [.08, 1.25, .2], fov: 52, creep: .25, drift: .04 },
    // 4 the party table fills up
    { t: t('spend') - .3, dur: .35, move: 'whip', pos: [-.75, 1.45, 1.35], look: [-1.75, .95, -.7], fov: 50, creep: .3, drift: .03 },
    // 5 the company card (two-shot again)
    { t: t('Now') - .3, dur: .35, move: 'whip', pos: [.15, 1.45, 3.2], look: [.08, 1.25, .2], fov: 50, creep: .28, drift: .04 },
    // 6 he sweats (close), 7 the table with one sad balloon
    { t: t('Suddenly') - .2, dur: .4, pos: [-.3, 1.5, 1.85], look: [-.35, 1.38, .25], fov: 42, creep: .3, drift: .02 },
    { t: t('less') - .3, dur: .32, move: 'whip', pos: [-1.1, 1.25, .7], look: [-1.75, .9, -.7], fov: 44, creep: .3, drift: .02 },
    // 8 the calendar on the wall, 9 the study (medium on him, the chart on screen)
    { t: t('Time') - .25, dur: .35, move: 'whip', pos: [-1.1, 1.5, 2.4], look: [-3.0, 1.4, -.1], fov: 52, creep: .25, drift: .03 },
    { t: t('study') - .3, dur: .35, move: 'whip', pos: [.45, 1.45, 2.6], look: [-.3, 1.62, .1], fov: 52, creep: .2, drift: .04 },
    // 10 "the real catch": a hard push on his face
    { t: t('But') - .15, dur: .4, pos: [-.28, 1.5, 1.7], look: [-.35, 1.38, .25], fov: 40, creep: .4, drift: .01 },
    // 11 the jars (wide, the infographic over the office)
    { t: t('California') - .3, dur: .5, pos: [1.3, 1.6, 3.3], look: [-.4, 1.45, -1.1], fov: 56, creep: .2, drift: .05 },
    { t: t('Unlimited', 3) - .2, dur: .45, pos: [.35, 1.45, 2.7], look: [-.35, 1.7, .2], fov: 52, creep: .2, drift: .03 },
    // 12 the exit: the box, the envelope, the moth; 13 his face at the end
    { t: t('So', 2) - .3, dur: .35, move: 'whip', pos: [.85, 1.5, 3.5], look: [2.4, 1.25, 1.0], fov: 52, creep: .25, drift: .03 },
    { t: t('nothing') + .25, dur: .6, pos: [1.6, 1.5, 3.0], look: [2.78, 1.32, 1.2], fov: 44, creep: .3, drift: .02 },
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('vacation') + .02, .5).kick(t('trap') + .02, .6).kick(t('But') + .05, .7).kick(t('Quit') + .02, .4).kick(t('nothing') + .1, .3);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  const T = W;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.8) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#cfe9ff');
  buildOffice(scene); buildProps(scene);
  cast.hero = new Toon(LOOK.hero, scene); cast.boss = new Toon(LOOK.boss, scene);
  dyn.heroArm = new Arm3D(scene, cast.hero); dyn.bossArm = new Arm3D(scene, cast.boss);
  dyn.sweat = new Smoke(scene, { color: '#9fd4ff', maxPoints: 200, H: ctx.H, additive: false });
  dyn.sweat.wisps.push({ on: t => t > T('Suddenly') - .1 && t < T('Time') - .3, path: (u, t, i) => [HERO.x + (i % 2 ? .2 : -.2) + Math.sin(i) * .03, 1.6 - u * .8, HERO.z + .05], n: 14, size: .07, alpha: .85, speed: 1.4 });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  const F = (t, file, extra = {}) => cue(t, 'file', { file, ...extra });
  cue(0, 'score', { name: 'file' }); cue(0, 'sfxlevel', { db: -8 }); cue(0, 'musiclevel', { db: -15 }); cue(0, 'sfxduck', { k: .4 });
  // the upbeat office-comedy track (ses-kutuphanesi/muzik): full until "But here's the real catch", a record scratch,
  // then the same groove muffled and quiet, as if heard through a wall, for the trap.
  const SONG = 'muzik/ofis-komedisi-neseli-sinsi-final-36sn.wav';
  cue(0, 'musicfile', { file: SONG, dur: T('But') - .02, gain: 1.0, fade: .06 });
  cue(T('But') - .08, 'scratch');
  cue(T('But') + .9, 'musicfile', { file: SONG, offset: T('But') + .9, gain: .55, lp: 700, fadein: 1.2, fade: 1.0 });
  F(0, 'ofis/konfeti-patlamasi-alkis-tezahurat-4.wav', { gain: 1.0, fade: .4 });
  cue(T('trap') - .02, 'scratch'); cue(T('trap') + .05, 'buzz', { gain: .7 });
  F(T('fifty') - .05, 'para/yazar-kasa-ka-ching-1.wav', { gain: .9, fade: .3 }); cue(T('spend') - .3, 'whoosh');
  F(T('spend') - .15, 'komik/balon-gicirti-patlama-2.wav', { gain: .9, dur: 1.4, fade: .3 });
  cue(T('Easy'), 'ding', { gain: .7 });
  cue(T('Now') - .3, 'whoosh'); cue(T('card') - .05, 'shimmer');
  cue(T('Suddenly'), 'gasp'); cue(T('sweating') - .05, 'kettle', { dur: 1.2, gain: .5 });
  cue(T('less') - .3, 'whoosh'); F(T('less') + .05, 'komik/sonen-balon-hava-inmesi-3.wav', { gain: .9, dur: 1.8, fade: .4 });
  cue(T('Time') - .25, 'whoosh'); cue(T('study'), 'pop'); cue(T('fewer'), 'buzz', { gain: .5 });
  F(T('But') - .05, 'sinematik/sinematik-braam-dev-darbe-2.wav', { dur: 1.8, gain: .9, fade: .6 });
  for (let i = 0; i < 5; i++) cue(T('unused') + i * .22, 'ding', { gain: .4 });
  F(T('wages') - .05, 'para/yazar-kasa-ka-ching-1.wav', { gain: .9, fade: .3 });
  
  cue(T('Quit'), 'stamp'); cue(T('pile') - .05, 'crickets', { dur: 1.0 });
  cue(T('So', 2) - .3, 'whoosh'); F(T('nothing') - .95, 'komik/guve-kanat-pirpir-zarf-4.wav', { offset: 0, gain: 3.0, fade: .3 }); cue(T('nothing') + .2, 'crickets', { dur: 1.4 }); cue(T('nothing') + .8, 'trombone', { gain: .45 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = [1.01, .995, .99], FACE = [1, .99, .98];
const WARM = '#ffe2b0', COOL = '#d8e0f4';
export function frame(t, ctx) {
  const { cam } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const A = (w, n) => T(w, n) - 2 / FPS;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const tint = FACE.map((v, i) => v / GRADE[i]);
  const H = cast.hero, B = cast.boss; dyn.heroArm.hide(); dyn.bossArm.hide();
  // ---- beats
  const exit = t > T('So', 2) - .15;
  const bossIn = t > T('Your') - .4 && t < T('Time') - .2;
  // the hero
  const atCal = t > T('Time') - .1 && t < T('study') - .12;
  let hp = exit ? HERO_DOOR.clone() : atCal ? V(-2.62, 0, .3) : HERO.clone(), d;
  if (exit && t < T('So', 2) + .4) hp.lerp(V(2.2, 0, 1.0), 1 - ramp(t, T('So', 2) - .15, T('So', 2) + .4));
  const jump = t < T('So') - .3 ? Math.max(0, Math.sin((t - .1) * 7.5)) * (1 - ramp(t, 2.6, 3.4)) : 0;
  if (t < T('So') - .2) d = { expr: 'laugh', look: .15, lookY: .35, armL: [160, 40], armR: [160, -40], bob: -jump * 60, laughMarks: 1 };
  else if (t < T('Your') - .3) d = { expr: 'surprised', look: 0, lookY: .1, armL: [30, 30], armR: [30, -30], bob: Math.sin(t * 40) * 2 };
  else if (t < T('spend') - .2) d = { expr: 'grin', look: .5, lookY: .05, armL: [18, 10], noArmR: true };
  else if (t < T('Now') - .2) d = { expr: t < A('Easy') ? 'smile' : 'proud', look: -.4, lookY: .1, armL: [150, 35], armR: [20, -12], bob: -Math.abs(Math.sin(t * 8)) * 18 * (1 - ramp(t, T('Easy') + .3, T('Easy') + .6)) };
  else if (t < T('Suddenly') - .15) d = { expr: t < A('whatever') ? 'surprised' : 'worried', look: .45, lookY: 0, armL: [18, 10], noArmR: true };
  else if (t < T('Time') - .2) d = { expr: 'worried', look: .1, lookY: -.1, armL: [60 + Math.sin(t * 50) * 6, 50], armR: [60 - Math.sin(t * 47) * 6, -50], sweat: 1, bob: Math.sin(t * 46) * 4, lean: Math.sin(t * 31) * 1.5 };
  else if (t < T('study') - .12) d = { expr: 'focused', look: -.75, lookY: .25, armL: [140, 70], armR: [20, -12] };
  else if (t < T('But') - .1) d = { expr: t < A('fewer') ? 'focused' : 'surprised', look: -.2, lookY: .25, armL: [20, 12], armR: [120, -40] };
  else if (t < T('California') - .2) d = { expr: 'surprised', look: 0, lookY: 0, armL: [40, 40], armR: [40, -40], bob: Math.sin(t * 30) * 2 };
  else if (!exit) d = { expr: t < A('Unlimited', 3) ? 'focused' : 'worried', look: -.2, lookY: .35, armL: [20, 12], armR: t > A('Unlimited', 3) ? [150, -80] : [20, -12] };
  else d = { expr: t < A('nothing') + .15 ? 'neutral' : t < T('nothing') + 1.0 ? 'surprised' : 'smile', look: -.5, lookY: -.1, noArmL: true, noArmR: true, sweat: t > T('nothing') + .3 ? .7 : 0 };
  H.show(); H.place(hp.x, hp.y, hp.z, cam, tint);
  H.draw({ ...d, mouth: 0, blink: bl(1, A('So'), A('Your'), A('Easy'), A('Suddenly'), A('But'), A('nothing')), lit: -1, shade: COOL, rim: { color: WARM, a: .35 } });
  H.castFrom(dyn.sun.target.position.clone().sub(dyn.sun.position).normalize(), true);
  // the boss
  if (bossIn || exit) {
    let bp;
    if (bossIn) { bp = BOSS_OUT.clone().lerp(BOSS_IN, ramp(t, T('Your') - .4, T('Your') + .35)); if (t > T('Time') - .6) bp.lerp(BOSS_OUT, ramp(t, T('Time') - .6, T('Time') - .2)); }
    else bp = BOSS_DOOR.clone();
    const walking = bossIn && t < T('Your') + .35;
    const relaxed = t > T('whatever') - .2 && t < T('Suddenly') + .2;
    const bd = exit ? { expr: t < T('nothing') ? 'smile' : 'grin', look: .5, lookY: 0, armL: [18, 10], noArmR: true }
      : { expr: relaxed ? 'smug' : 'smile', look: -.5, lookY: .05, noArmL: true, armR: relaxed ? [150, -30] : [18, -10], lean: relaxed ? -6 : 0, bob: walking ? -Math.abs(Math.sin(t * 9)) * 14 : 0 };
    B.show(); B.place(bp.x, bp.y, bp.z, cam, tint);
    B.draw({ ...bd, mouth: 0, blink: bl(5, A('Your'), A('whatever')), lit: -1, shade: COOL, rim: { color: WARM, a: .3 } });
    B.castFrom(dyn.sun.target.position.clone().sub(dyn.sun.position).normalize(), true);
  } else B.hide();
  // ---- the $50 bill: boss hand -> hero hand (dollars), then it flies to the table; the company card: boss -> hero
  const handPt = (toon, side, out = .28, y = 1.05) => { const sh = toon.shoulder(side); const dir = cam.position.clone().sub(toon.mesh.position); dir.y = 0; dir.normalize(); return sh.clone().setY(y).addScaledVector(dir, out); };
  dyn.bill.visible = false; dyn.card.visible = false; dyn.cardGlow.material.opacity = 0;
  if (t > T('Your') + .2 && t < T('spend') - .1) {
    const k = ramp(t, T('fifty') - .25, T('dollars') + .1);
    const pB = handPt(B, -1, .25, 1.05), pH = handPt(H, 1, .25, 1.05);
    const p = pB.clone().lerp(pH, k); p.y += Math.sin(k * Math.PI) * .12;
    dyn.bill.visible = true; dyn.bill.position.copy(p); dyn.bill.quaternion.copy(cam.quaternion); dyn.bill.rotateZ(Math.sin(t * 6) * .1);
    dyn.bossArm.set(-1, k < .5 ? p : pB, { sag: .05, tint }); dyn.heroArm.set(1, k > .5 ? p : pH.clone().lerp(p, .2), { sag: .05, tint });
  }
  if (t > T('he') - .1 && t < T('Suddenly') + .2) {
    const k = ramp(t, T('company') - .2, T('card') + .15);
    const pB = handPt(B, -1, .25, 1.08), pH = handPt(H, 1, .25, 1.0);
    const p = pB.clone().lerp(pH, k); p.y += Math.sin(k * Math.PI) * .1;
    dyn.card.visible = true; dyn.card.position.copy(p); dyn.card.quaternion.copy(cam.quaternion); dyn.card.rotateZ(.2 + Math.sin(t * 5) * .08);
    dyn.cardGlow.position.copy(p); dyn.cardGlow.material.opacity = .8 * (.75 + .25 * Math.sin(t * 9));
    dyn.bossArm.set(-1, k < .5 ? p : pB, { sag: .05, tint }); if (k > .5) dyn.heroArm.set(1, p.clone().add(V(Math.sin(t * 50) * .004, 0, 0)), { sag: .05, tint });
  }
  // the box and the envelope at the door; the moth
  dyn.carry.visible = exit; dyn.env.visible = false; dyn.moth.visible = false;
  if (exit) {
    const pc = handPt(H, 0, .2, .98); dyn.carry.position.copy(pc); dyn.carry.rotation.y = Math.atan2(cam.position.x - pc.x, cam.position.z - pc.z);
    dyn.heroArm.set(-1, pc.clone().add(V(-.18, .02, 0)).applyAxisAngle(V(0, 1, 0), 0), { sag: .04, tint });
    const pB = handPt(B, 1, .3, 1.1), pE = pc.clone().add(V(0, .26, .05));
    const k = ramp(t, T('when') - .1, T('leave') + .25);
    const pe = pB.clone().lerp(pE, k); pe.y += Math.sin(k * Math.PI) * .1;
    dyn.env.visible = true; dyn.env.position.copy(pe); dyn.env.quaternion.copy(cam.quaternion);
    const open = ramp(t, T('nothing') - .05, T('nothing') + .15); dyn.env.rotateX(-open * .5);
    dyn.bossArm.set(1, k < .6 ? pe : pB, { sag: .05, tint });
    if (t > T('nothing')) {
      const u = t - T('nothing');
      dyn.moth.visible = true; dyn.moth.position.copy(pe).add(V(Math.sin(u * 7) * .12 - u * .12, .05 + u * .16, Math.cos(u * 5) * .06 + .05));
      dyn.moth.scale.setScalar(.1 * (1 + .25 * Math.abs(Math.sin(u * 22)))); dyn.moth.material.opacity = 1 - ramp(u, 1.6, 2.0);
    }
  }
  // ---- the party table: six balloons + cake + garland pop in on "spend"; after "less": one sad balloon only
  const party = t > T('spend') && t < T('Now') - .2;
  dyn.balloons.forEach((b, i) => {
    const k = ramp(t, T('spend') + i * .1, T('spend') + .18 + i * .1);
    b.visible = party && k > .01; b.position.copy(b.userData.home); b.position.y += Math.sin(t * 2 + i) * .02;
    b.scale.setScalar(.2 + .8 * k + .15 * Math.sin(k * Math.PI));
  });
  dyn.cake.visible = party && t > T('about'); dyn.garland.visible = party && t > T('fifty', 2) - .2;
  dyn.sad.visible = t > T('less') - .4 && t < T('Time') - .2; dyn.sad.rotation.z = -.4 + Math.sin(t * 1.5) * .05;
  // ---- confetti in the first beat
  const cf = t < T('So') + .6;
  for (const m of dyn.conf) {
    m.visible = cf; if (!cf) continue; const u = m.userData;
    m.position.set(u.x + Math.sin(t * 2 + u.ph) * .2, u.y0 - ((t * u.sp + u.ph) % 4), u.z); m.rotation.set(t * 4 + u.ph, t * 3 + u.ph, 0);
  }
  // ---- banner sways, calendar flashes when we look at it
  dyn.banner.rotation.z = Math.sin(t * 1.2) * .01;
  dyn.sweat.update(t);
  // ---- look
  const focus = cam.position.distanceTo(exit ? HERO_DOOR.clone().setY(1.3) : V(-.35, 1.3, .25));
  return { focus, coc: 1.8, range: 2.5, sat: 1.18, lift: [.1, .1, .1], gamma: .82, bloom: .7, vignette: .06, contrast: 1.03, tint: GRADE, blur: s.moving > .15 ? 16 : 0 };
}

// ---------------------------------------------------------------- 2D OVERLAYS (safe area x 8-84 %, y 10-64 %)
function big(g, w, h, text, a, color, y, size = .1, rot = 0) {
  if (a < .01) return;
  let fs = w * size; g.save(); g.font = `400 ${fs}px ${FONT}`;
  const tw = g.measureText(text).width, maxW = w * .72; if (tw > maxW) { fs *= maxW / tw; g.font = `400 ${fs}px ${FONT}`; }
  const sc = .6 + .4 * Math.min(1, a * 1.3) + .12 * Math.sin(Math.min(1, a) * Math.PI);
  g.globalAlpha = Math.min(1, a * 1.5); g.translate(w * .46, y); g.rotate(rot); g.scale(sc, sc);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM; g.strokeText(text, 0, 0);
  g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
}
function jar(g, x, y, w, h, fill, label, a, coins) {
  g.save(); g.globalAlpha = a; g.lineWidth = w * .05; g.strokeStyle = PLUM; g.fillStyle = 'rgba(220,240,255,.55)';
  g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, w * .18); g.fill(); g.stroke();
  g.fillStyle = '#c8b8a0'; g.beginPath(); g.roundRect(x - w * .42, y - h - w * .12, w * .84, w * .14, 8); g.fill(); g.stroke();
  for (let i = 0; i < coins; i++) {
    const cy = y - w * .12 - (i % 6) * w * .16, cx = x + (Math.floor(i / 6) % 2 ? .15 : -.15) * w + ((i * 37) % 7 - 3) * w * .02;
    g.fillStyle = fill; g.beginPath(); g.ellipse(cx, cy, w * .2, w * .07, 0, 0, TAU); g.fill(); g.lineWidth = w * .025; g.stroke();
  }
  g.font = `400 ${Math.round(w * .2)}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = w * .05; g.strokeStyle = PLUM; g.strokeText(label, x, y + w * .26); g.fillStyle = '#ffffff'; g.fillText(label, x, y + w * .26);
  g.restore();
}
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H;
  const fade = (a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
  big(g, w, h, 'TRAP?', fade(T('trap') - .08, T('trap') + .05, T('Your') - .3, T('Your') - .15), '#ff5a4a', h * .13, .16, -.06);
  big(g, w, h, '$50', fade(T('fifty') - .1, T('fifty') + .1, T('spend') - .3, T('spend') - .15), '#9ff09a', h * .2, .16);
  big(g, w, h, 'SPENT: $49', fade(T('Easy') - .3, T('Easy') - .1, T('Now') - .3, T('Now') - .15), '#9ff09a', h * .2, .1);
  big(g, w, h, 'NO LIMIT?!', fade(T('whatever') - .1, T('whatever') + .1, T('Suddenly') - .2, T('Suddenly') - .05), '#ffd34d', h * .2, .12, .05);
  big(g, w, h, 'SPENT: $8', fade(T('less') - .05, T('less') + .1, T('Time') - .3, T('Time') - .15), '#ff8f6a', h * .2, .1);
  // the study: two bars, 15 vs 13 days (Namely, 2018)
  const sa = fade(T('study') - .1, T('study') + .15, T('But') - .2, T('But') - .05);
  if (sa > .01) {
    g.save(); g.globalAlpha = sa;
    const x0 = w * .2, bw = w * .2, base = h * .4, unit = h * .016;
    const grow = ramp(t, T('people', 2) - .1, T('fewer') + .2);
    const bars = [['SET DAYS', 15, '#4ec1b0'], ['UNLIMITED', 13, '#ff8f6a']];
    bars.forEach(([lab, v, col], i) => {
      const x = x0 + i * w * .32, bh = v * unit * grow;
      g.fillStyle = col; g.strokeStyle = PLUM; g.lineWidth = w * .008; g.beginPath(); g.roundRect(x, base - bh, bw, bh, 12); g.fill(); g.stroke();
      g.font = `400 ${Math.round(w * .06)}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = w * .015;
      g.strokeText(String(Math.round(v * grow)), x + bw / 2, base - bh - h * .02); g.fillStyle = '#ffffff'; g.fillText(String(Math.round(v * grow)), x + bw / 2, base - bh - h * .02);
      g.font = `400 ${Math.round(w * .042)}px ${FONT}`; g.strokeText(lab, x + bw / 2, base + h * .03); g.fillText(lab, x + bw / 2, base + h * .03);
    });
    g.font = `400 ${Math.round(w * .052)}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = w * .015; g.strokeStyle = PLUM; g.strokeText('DAYS OFF A YEAR', w * .46, h * .11); g.fillStyle = '#ffe45c'; g.fillText('DAYS OFF A YEAR', w * .46, h * .11); g.font = `400 ${Math.round(w * .034)}px ${FONT}`; g.strokeText('(2018 STUDY)', w * .46, h * .145); g.fillStyle = '#ffffff'; g.fillText('(2018 STUDY)', w * .46, h * .145);
    g.restore();
  }
  // the jars: set days pile up and turn into money; unlimited never fills
  const ja = fade(T('California') - .2, T('California') + .1, T('So', 2) - .3, T('So', 2) - .1);
  if (ja > .01) {
    const coins = Math.floor(10 * ramp(t, T('unused') - .1, T('wages') + .1));
    const money = ramp(t, T('wages') - .05, T('wages') + .25);
    const showU = ramp(t, T('Unlimited', 3) - .15, T('Unlimited', 3) + .1);
    jar(g, w * .28, h * .4, w * .19, h * .17, money > .5 ? '#9ff09a' : '#ffd34d', money > .5 ? '$$$' : 'DAYS', ja, coins);
    jar(g, w * .64, h * .4, w * .19, h * .17, '#ffd34d', 'UNLIMITED', ja * (.35 + .65 * showU), 0);
    g.save(); g.globalAlpha = ja; g.font = `400 ${Math.round(w * .05)}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = w * .014; g.strokeStyle = PLUM;
    g.strokeText('CALIFORNIA: UNUSED DAYS = WAGES', w * .46, h * .14); g.fillStyle = '#ffe45c'; g.fillText('CALIFORNIA: UNUSED DAYS = WAGES', w * .46, h * .14);
    if (t > T('pay') - .1) { const pa = ramp(t, T('pay') - .1, T('pay') + .1); g.globalAlpha = ja * pa; g.font = `400 ${Math.round(w * .055)}px ${FONT}`; g.font = `400 ${Math.round(w * .045)}px ${FONT}`; g.strokeText('PAID WHEN YOU QUIT', w * .3, h * .19); g.fillStyle = '#9ff09a'; g.fillText('PAID WHEN YOU QUIT', w * .3, h * .19); }
    if (showU > .5) { g.globalAlpha = ja * showU; g.font = `400 ${Math.round(w * .06)}px ${FONT}`; g.strokeText('$0', w * .64, h * .3); g.fillStyle = '#ff5a4a'; g.fillText('$0', w * .64, h * .3); }
    g.restore();
  }
  big(g, w, h, '$0', fade(T('nothing') + .05, T('nothing') + .25, 99, 100), '#ff5a4a', h * .18, .16);
}
