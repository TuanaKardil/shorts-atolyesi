// Sandalye Meydan Okuması (F04, 2026 version) — you can't stand up while your weight is behind your feet.
// Sets: CAFE (x ≈ 0, an American coffee shop at night: the man's chair, two friends filming) and TABLE (x ≈ 60, a table
// by the window: the phone that slides off). Every visual event is pinned to a word (W('word', n)).
// Light (style rule: the source is in the picture, warm against cool, real shadows):
//   cafe   two warm pendant lamps in frame (the key, in FRONT of the man so his face is lit), a cool blue night street
//          through the window, a pink neon OPEN sign; during the explanation the room dims and a spot stays on him
//   table  one warm pendant over the table against the blue window
// Quality rules for this story (agreed with the user): every shot keeps at least one whole face in frame, nothing in the
// foreground covers more than a third of the frame, the key light is never behind the characters, overlays stay inside
// the safe area (x 8–84 %, y 10–64 %), captions are big with a heavy outline, the video ends on a character.
import * as THREE from 'three';
import { stoneTex, woodTex, tileTex, painted, flat, rng, D, shade } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, addBlend, Smoke } from '/engine/src/fx.js';
import { holedWall, vistaMat } from '/engine/src/vista.js';

export const NAME = 'sandalye-meydan-okumasi';
export const FPS = 30;
export let DUR = 41;
export const CUES = [];
export const KANAL = 'valuable-minds';   // altyazı ve fontlar kanallar/valuable-minds/kanal.js'ten gelir

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const FONT = '"Fira Sans Black", "Arial Black", sans-serif';

let C, W;
const cast = {}, sets = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' ' + n); };
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rod(a, b, r, mat, seg = 10) {
  const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

// ---------------------------------------------------------------- PAINTED THINGS
function checkerTex() {        // diner floor: cream and dusty blue tiles (never black), thin dark-tint joints
  return canvasTex(512, 512, (g, w) => {
    const n = 4, s = w / n, R = rng(3);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = (i + j) % 2 === 0; g.fillStyle = a ? '#f4ecd8' : '#7d8fcc'; g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 30; k++) { g.fillStyle = shade(a ? '#f4ecd8' : '#7d8fcc', .94 + R() * .1); g.globalAlpha = .35; g.fillRect(i * s + R() * s, j * s + R() * s, 6 + R() * 12, 3 + R() * 6); }
      g.globalAlpha = 1;
    }
    g.strokeStyle = '#5a6698'; g.lineWidth = 2; for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, w); g.moveTo(0, k * s); g.lineTo(w, k * s); g.stroke(); }
  });
}
function plasterTex(base) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const R = rng(9);
    for (let i = 0; i < 260; i++) { g.fillStyle = shade(base, .93 + R() * .12); g.globalAlpha = .3; g.beginPath(); g.ellipse(R() * w, R() * h, 20 + R() * 40, 8 + R() * 16, R() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  });
}
function streetTex() {         // the night street outside the window: a blue sky, brick shopfronts with warm windows, a lamp post
  return canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#14205e')); gr.addColorStop(.55, D('#2f4aa8')); gr.addColorStop(1, D('#6a74c8'));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const R = rng(17), ground = h * .82;
    // buildings across the street
    let x = -20;
    while (x < w) {
      const bw = 180 + R() * 220, bh = h * (.38 + R() * .3), top = ground - bh;
      const col = ['#7a4a5a', '#5a4a7a', '#8a5a4a', '#4a5a7a'][Math.floor(R() * 4)];
      g.fillStyle = D(col); g.fillRect(x, top, bw, bh);
      g.fillStyle = D(shade(col, .75)); g.fillRect(x, top, bw, 14);                       // cornice
      for (let yy = top + 40; yy < ground - 120; yy += 70) for (let xx = x + 24; xx < x + bw - 40; xx += 56) {
        const lit = R() < .55; g.fillStyle = lit ? D('#ffd08a') : D('#2a2e5a'); g.fillRect(xx, yy, 30, 40);
        g.strokeStyle = D('#1c1838', .8); g.lineWidth = 3; g.strokeRect(xx, yy, 30, 40);
      }
      // a shop window on the ground floor with an awning
      g.fillStyle = D('#ffc98a'); g.fillRect(x + 20, ground - 110, bw - 40, 90);
      g.fillStyle = D(R() < .5 ? '#d8443a' : '#2fa38a'); g.beginPath(); g.moveTo(x + 10, ground - 112); g.lineTo(x + bw - 10, ground - 112); g.lineTo(x + bw - 24, ground - 140); g.lineTo(x + 24, ground - 140); g.fill();
      g.strokeStyle = D('#1c1838', .8); g.lineWidth = 4; g.strokeRect(x, top, bw, bh);
      x += bw + 6;
    }
    g.fillStyle = D('#3a3a68'); g.fillRect(0, ground, w, h - ground);                       // the street
    g.fillStyle = D('#e8d8a0', .8); for (let xx = 0; xx < w; xx += 160) g.fillRect(xx, ground + 60, 80, 8);
    // street lamps: posts and warm heads (the heads bloom: gain on the vista material)
    for (const lx of [w * .22, w * .64]) { g.fillStyle = D('#24204a'); g.fillRect(lx, ground - 330, 10, 330); g.fillRect(lx, ground - 330, 60, 8);
      const rg = g.createRadialGradient(lx + 60, ground - 318, 2, lx + 60, ground - 318, 60); rg.addColorStop(0, D('#fff2c8')); rg.addColorStop(.25, D('#ffc070', .8)); rg.addColorStop(1, D('#ffc070', 0)); g.fillStyle = rg; g.fillRect(lx, ground - 380, 120, 120); }
    // a green street sign (no text that names a real place)
    g.fillStyle = D('#2e8a52'); g.fillRect(w * .43, ground - 260, 150, 34); g.strokeStyle = D('#f2f2e8'); g.lineWidth = 3; g.strokeRect(w * .43 + 4, ground - 256, 142, 26);
    g.fillStyle = D('#f2f2e8'); g.font = `900 22px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MAIN ST', w * .43 + 75, ground - 242);
    g.fillStyle = D('#24204a'); g.fillRect(w * .43 + 70, ground - 226, 8, 226);
  });
}
function neonTex(text) {
  return canvasTex(512, 192, (g, w, h) => {
    g.font = `900 ${h * .62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.strokeText(text, w / 2, h / 2);
    g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20);
  });
}
function menuTex() {           // a chalk menu board: generic words and drawn cups, no brand
  return canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#2f4a48'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a5a3a'; g.lineWidth = 22; g.strokeRect(0, 0, w, h);
    g.fillStyle = '#f2ead6'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.fillText('COFFEE', w / 2, 82);
    g.font = `700 28px ${FONT}`; g.textAlign = 'left';
    const rows = ['ESPRESSO', 'LATTE', 'ICED TEA', 'PIE'];
    rows.forEach((r, i) => { g.fillText(r, 50, 140 + i * 52); g.fillText('·  ·  ·  ·', 270, 140 + i * 52); });
    g.strokeStyle = '#f2ead6'; g.lineWidth = 4; g.beginPath(); g.roundRect(380, 120, 70, 60, 10); g.stroke(); g.beginPath(); g.arc(456, 150, 16, -1.2, 1.2); g.stroke();
  });
}

// ---------------------------------------------------------------- CAFE (x ≈ 0)
// The man's chair: seat centre (CH_X, 0.46, 0), facing +x, backrest on the -x side.
const CH_X = -.02, SEAT = .46;
function buildChair(g, x, z, mat) {
  const c = new THREE.Group(); c.position.set(x, 0, z); g.add(c);
  c.add(box(.44, .05, .42, mat, 0, SEAT - .025, 0));
  for (const [dx, dz] of [[-.19, -.18], [-.19, .18], [.19, -.18], [.19, .18]]) c.add(box(.04, SEAT - .05, .04, mat, dx, (SEAT - .05) / 2, dz));
  for (const dz of [-.18, .18]) c.add(box(.04, .52, .04, mat, -.2, SEAT + .26, dz));
  for (const y of [SEAT + .2, SEAT + .42]) c.add(box(.035, .08, .4, mat, -.2, y, 0));
  return c;
}
function buildCafe(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ft = checkerTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(9, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), painted(ft)); floor.rotation.x = -Math.PI / 2; floor.position.set(.5, 0, .5); g.add(floor);
  // back wall (z = -2.0) with a big window; teal plaster above a cream tile dado (the wall carries pattern)
  const WIN = [-1.9, .95, .8, 2.45];
  const pt = plasterTex('#5aa9ad'); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(1 / 2, 1 / 2);
  const wall = holedWall(14, 3.4, WIN, painted(pt)); wall.position.set(.5, 0, -2.0); g.add(wall);
  const dado = tileTex({ a: '#d8c49a', b: '#f2ead8', ink: '#5a5070', rep: [28, 3] });
  const dadoL = box(14, .86, .05, painted(dado), .5, .43, -1.96); g.add(dadoL);
  const rail = box(14, .06, .09, flat('#8a5a3a'), .5, .89, -1.94); g.add(rail);
  // window: frame, mullions, sill (all proud of the wall), the street behind
  const frameM = flat('#e8dcc4');
  const wx0 = .5 + WIN[0], wx1 = .5 + WIN[2];
  for (const [x0, y0, x1, y1] of [[wx0 - .07, WIN[1] - .07, wx1 + .07, WIN[1]], [wx0 - .07, WIN[3], wx1 + .07, WIN[3] + .07], [wx0 - .07, WIN[1], wx0, WIN[3]], [wx1, WIN[1], wx1 + .07, WIN[3]]])
    g.add(box(x1 - x0, y1 - y0, .1, frameM, (x0 + x1) / 2, (y0 + y1) / 2, -1.95));
  g.add(box(.05, WIN[3] - WIN[1], .06, frameM, (wx0 + wx1) / 2, (WIN[1] + WIN[3]) / 2, -1.97));
  g.add(box(wx1 - wx0 + .3, .05, .22, frameM, (wx0 + wx1) / 2, WIN[1] - .05, -1.88));
  const vista = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), vistaMat(streetTex(), { yaw: Math.atan2(-.4 - .9, -2.4 - 3.5), az: 100 * DEG, el: [-12 * DEG, 30 * DEG], gain: 1.15 }));
  vista.position.set(-.4, 1.7, -2.4); g.add(vista);
  // neon OPEN sign hanging in the window (pink, above white: it blooms)
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(.78, .29), new THREE.MeshBasicMaterial({ map: neonTex('OPEN'), color: HDR(2.6, .55, 1.4), transparent: true, depthWrite: false }));
  neon.position.set(-1.05, 2.05, -1.9); neon.layers.set(1); g.add(neon); dyn.neon = neon;
  const neonL = new THREE.PointLight('#ff6aa8', 1.6, 2.5, 1.6); neonL.position.set(-1.05, 2.0, -1.6);
  // a menu board on the wall right of the window, a counter in the background right
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .82), new THREE.MeshLambertMaterial({ map: menuTex() })); menu.position.set(2.15, 1.85, -1.93); g.add(menu);
  const woodM = painted(woodTex({ base: '#a86a3c', plank: 48 }));
  g.add(box(2.6, 1.0, .6, woodM, 3.4, .5, -1.5)); g.add(box(2.7, .06, .7, flat('#e8dcc4'), 3.4, 1.03, -1.5));
  for (let i = 0; i < 3; i++) { const sx = 2.6 + i * .7; g.add(rod([sx, 0, -.95], [sx, .7, -.95], .025, flat('#9aa3b8'))); const top = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .06, 20), flat('#d8443a')); top.position.set(sx, .72, -.95); g.add(top); }
  // the chair the man sits on
  buildChair(g, CH_X, 0, painted(woodTex({ base: '#b9763c', plank: 40 })));
  // a small round table on the left with a cup (depth on the left of the wide shots)
  g.add(rod([-1.3, 0, -.9], [-1.3, .72, -.9], .03, flat('#3a3450'))); const tt = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .04, 28), flat('#e8dcc4')); tt.position.set(-1.3, .74, -.9); g.add(tt);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .09, 16), flat('#f2ead8')); cup.position.set(-1.25, .8, -.85); g.add(cup);
  shadows(g);
  // LIGHT: two warm pendant lamps in the picture (the first is in FRONT of the man: his face is lit), cool fill, pink neon
  const L = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#a8b8ff', '#8a7aa8', 1.7); L.add(hemi);
  dyn.cafeLamps = [];
  for (const [x, z, k] of [[.55, .25, 6.5], [2.2, -.6, 4.5]]) {
    g.add(rod([x, 2.42, z], [x, 3.4, z], .01, flat('#3a3450')));
    const shadeM = new THREE.Mesh(new THREE.CylinderGeometry(.07, .2, .18, 24, 1, true), flat('#2f6f74', { side: THREE.DoubleSide })); shadeM.position.set(x, 2.38, z); shadeM.userData.noShadow = true; g.add(shadeM);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.3, 1.2) })); bulb.position.set(x, 2.3, z); bulb.userData.noShadow = true; g.add(bulb);
    const pl = new THREE.PointLight('#ffc888', k, 7, 1.3); pl.position.set(x, 2.22, z); L.add(pl); dyn.cafeLamps.push(pl);
  }
  const key = dyn.cafeLamps[0]; key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = .1; key.shadow.camera.far = 8; key.shadow.bias = -.002; key.shadow.radius = 4;
  L.add(neonL);
  // the explanation spot: a narrow warm cone on the man, on only while the room dims
  const spot = new THREE.SpotLight('#ffe0b0', 0, 8, 17 * DEG, .7, 1); spot.position.set(1.0, 3.0, 1.4); spot.target.position.set(.15, .95, 0); L.add(spot); L.add(spot.target); dyn.spot = spot;
  dyn.hemi = hemi;
  scene.add(L);
  sets.cafe = { g, L, extra: [] };
}

// ---------------------------------------------------------------- TABLE (x ≈ 60): the phone that slides off
const TB = { edge: 60, top: 1.05 };
function buildTable(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ft = checkerTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), painted(ft)); floor.rotation.x = -Math.PI / 2; floor.position.set(59.5, 0, 0); g.add(floor);
  const WIN = [-1.6, .9, 1.6, 2.4];
  const pt = plasterTex('#5aa9ad'); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(1 / 2, 1 / 2);
  const wall = holedWall(8, 3.4, WIN, painted(pt)); wall.position.set(59.6, 0, -1.4); g.add(wall);
  g.add(box(8, .86, .05, painted(tileTex({ a: '#d8c49a', b: '#f2ead8', ink: '#5a5070', rep: [16, 3] })), 59.6, .43, -1.36));
  const frameM = flat('#e8dcc4');
  g.add(box(3.4, .07, .1, frameM, 59.6, WIN[1] - .035, -1.35)); g.add(box(3.4, .07, .1, frameM, 59.6, WIN[3] + .035, -1.35));
  g.add(box(.07, 1.5, .1, frameM, 59.6 + WIN[0] - .035, 1.65, -1.35)); g.add(box(.07, 1.5, .1, frameM, 59.6 + WIN[2] + .035, 1.65, -1.35)); g.add(box(.05, 1.5, .06, frameM, 59.6, 1.65, -1.37));
  const vista = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), vistaMat(streetTex(), { yaw: Math.atan2(0, -2), az: 90 * DEG, el: [-10 * DEG, 28 * DEG], gain: 1.15 }));
  vista.position.set(59.6, 1.6, -1.8); g.add(vista);
  // the table: its right edge is at x = 60 (the edge the phone goes over)
  const woodM = painted(woodTex({ base: '#c4824a', plank: 56, rep: [1, 1] }));
  const top = box(1.3, .05, .8, woodM, TB.edge - .65, TB.top - .025, -.1); g.add(top);
  g.add(box(1.3, .012, .012, flat('#e8c88a'), TB.edge - .65, TB.top - .004, .3));     // a light lip on the near edge
  // the counter's body: a panelled front, so whoever stands behind it is hidden from the waist down
  g.add(box(1.22, TB.top - .05, .62, painted(woodTex({ base: '#c08a58', plank: 64, vertical: true })), TB.edge - .68, (TB.top - .05) / 2, -.12));
  g.add(box(1.24, .08, .64, flat('#3a3450'), TB.edge - .68, .04, -.12));
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .1, 20), flat('#d8443a')); mug.position.set(TB.edge - .48, TB.top + .05, -.32); g.add(mug);
  const sug = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .09, 16), flat('#e8dcc4')); sug.position.set(TB.edge - .62, TB.top + .045, -.22); g.add(sug);
  shadows(g);
  // the phone: dark body, a softly lit screen (no logo, no app)
  const ph = new THREE.Group(); g.add(ph);
  ph.add(box(.155, .009, .075, flat('#3a3f5c'), 0, .0045, 0));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.14, .062), new THREE.MeshBasicMaterial({ color: HDR(.55, .75, 1.25) })); scr.rotation.x = -Math.PI / 2; scr.position.y = .0095; ph.add(scr);
  ph.children[0].castShadow = true;
  dyn.phone = ph;
  // the finger that pushes it: a plum tube from out of frame (same plum and width as the characters' arms)
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#9fb0ff', '#6a5a8a', 1.3));
  const fill = new THREE.PointLight('#8fa4ff', 1.4, 4, 1.4); fill.position.set(TB.edge - .2, .9, 1.2); L.add(fill);
  g.add(rod([TB.edge - .45, 1.75, -.15], [TB.edge - .45, 3.4, -.15], .01, flat('#3a3450')));
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.06, .18, .16, 24, 1, true), flat('#2f6f74', { side: THREE.DoubleSide })); sh.position.set(TB.edge - .45, 1.72, -.15); sh.userData.noShadow = true; g.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.3, 1.2) })); bulb.position.set(TB.edge - .45, 1.65, -.15); g.add(bulb);
  const pl = new THREE.PointLight('#ffc888', 3.2, 4, 1.3); pl.position.set(TB.edge - .45, 1.6, -.15); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -.002; pl.shadow.radius = 3; L.add(pl);
  dyn.tableLamp = V(TB.edge - .45, 1.6, -.15);
  scene.add(L);
  sets.table = { g, L, extra: [] };
}

// ---------------------------------------------------------------- THE PHYSICS MARKERS
function dashTex() { const t = canvasTex(16, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h * .55); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
class Weight {                // the glowing "weight" dot, a dashed plumb line to the floor, a ring where it lands
  constructor(scene, r = .04) {
    this.g = new THREE.Group(); scene.add(this.g);
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: HDR(3.0, 1.5, .35), depthTest: false, transparent: true }));
    this.rim = new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 20, 14), new THREE.MeshBasicMaterial({ color: PLUM, depthTest: false, transparent: true, side: THREE.BackSide }));
    this.dot.renderOrder = 41; this.rim.renderOrder = 40;
    this.halo = glow(scene, [0, 0, 0], '#ffb050', r * 9, .7); this.halo.renderOrder = 39;
    const dt = dashTex();
    this.lineM = new THREE.MeshBasicMaterial({ map: dt, color: '#ffffff', transparent: true, depthTest: false });
    this.line = new THREE.Mesh(new THREE.CylinderGeometry(r * .22, r * .22, 1, 6), this.lineM); this.line.renderOrder = 38; this.dt = dt;
    this.land = new THREE.Mesh(new THREE.RingGeometry(r * .9, r * 1.6, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false }));
    this.land.rotation.x = -Math.PI / 2; this.land.renderOrder = 38;
    for (const m of [this.dot, this.rim, this.line, this.land]) { m.layers.set(1); this.g.add(m); }
    this.g.visible = false; this.halo.visible = false;
  }
  set(p, floorY, a, color) {
    this.g.visible = this.halo.visible = a > .01; if (!this.g.visible) return;
    const pop = a < 1 ? .3 + .7 * a + .25 * Math.sin(a * Math.PI) : 1;
    this.dot.position.copy(p); this.rim.position.copy(p); this.dot.scale.setScalar(pop); this.rim.scale.setScalar(pop);
    this.halo.position.copy(p); this.halo.material.opacity = .7 * a;
    const len = Math.max(.001, p.y - floorY);
    this.line.scale.set(1, len, 1); this.line.position.set(p.x, floorY + len / 2, p.z); this.dt.repeat.set(1, len / .05);
    this.land.position.set(p.x, floorY + .004, p.z);
    this.lineM.color.set(color); this.land.material.color.set(color);
    for (const m of [this.dot.material, this.rim.material, this.lineM, this.land.material]) m.opacity = a;
  }
}
// the zone between the feet: where the weight has to be (a rounded pad on the floor, green or red)
function zoneTex() {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(12, 12, w - 24, w - 24, 36); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.setLineDash([26, 16]); g.beginPath(); g.roundRect(12, 12, w - 24, w - 24, 36); g.stroke();
  });
}
// a little badge that floats over the zone: a tick or a cross
function badgeTex(ok) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = ok ? '#2fbf6a' : '#e8443a'; g.strokeStyle = PLUM; g.lineWidth = 16;
    g.beginPath(); g.arc(w / 2, w / 2, w * .4, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    if (ok) { g.moveTo(w * .3, w * .52); g.lineTo(w * .45, w * .66); g.lineTo(w * .72, w * .36); }
    else { g.moveTo(w * .34, w * .34); g.lineTo(w * .66, w * .66); g.moveTo(w * .66, w * .34); g.lineTo(w * .34, w * .66); }
    g.stroke();
  });
}

// ---------------------------------------------------------------- THE SITTER RIG
// A character card without drawn legs + two 3D legs (hip -> knee -> foot by two-bone IK), so the same figure sits,
// leans from the hip and stands up. Side plane: x forward, y up. State: hip (x, y), lean (deg), feet x.
const THIGH = .44, SHIN = .45, ANKLE = .06, HIP_D = 640;
class Leg3 {
  constructor(scene, toon) {
    this.mat = new THREE.MeshBasicMaterial({ color: PLUM, transparent: true }); const px = toon.px;
    this.tube = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.tube.layers.set(1); this.tube.frustumCulled = false;
    this.foot = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), this.mat); this.foot.scale.set(34 * px, 15 * px, 19 * px); this.foot.layers.set(1);
    this.r = 6.8 * px; scene.add(this.tube); scene.add(this.foot);
  }
  set(hip, knee, foot) {
    this.tube.geometry.dispose(); this.tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([hip, hip.clone().lerp(knee, .55), knee, knee.clone().lerp(foot, .45), foot], false, 'centripetal', .2), 24, this.r, 6, false);
    this.foot.position.set(foot.x + .055, foot.y - ANKLE + .025, foot.z);
    this.tube.visible = this.foot.visible = true;
  }
  hide() { this.tube.visible = this.foot.visible = false; }
}
function knee2(hx, hy, fx, fy) {          // two-bone IK in the side plane, knee forward (+x)
  const dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 1e-4);
  const a = Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d)), base = Math.atan2(dy, dx);
  const ang = base + a;                   // + a: the knee bends forward and up
  return [hx + Math.cos(ang) * THIGH, hy + Math.sin(ang) * THIGH];
}
class Sitter {
  constructor(scene, look) {
    this.toon = new Toon(look, scene); this.px = this.toon.px;
    this.legs = [new Leg3(scene, this.toon), new Leg3(scene, this.toon)];
  }
  hide() { this.toon.hide(); this.legs.forEach(l => l.hide()); }
  // st: { hx, hy, lean, fx, z } ; face: Toon.draw params ; alpha for the ghost
  pose(st, face, cam, tint, alpha = 1) {
    const T = this.toon, z = st.z || 0;
    T.show(); T.place(st.hx, st.hy - (1000 - HIP_D) * this.px, z, cam, tint);
    T.draw({ ...face, noLegs: true, pivot: HIP_D, lean: st.lean });
    T.shadow.visible = false;
    T.mat.opacity = alpha; T.mat.transparent = true; T.mat.depthWrite = alpha > .99;
    const fy = ANKLE;
    for (const [i, s] of [[0, -1], [1, 1]]) {
      const hz = z + s * .08, fx = st.fx + (s < 0 ? -.015 : .015);
      const [kx, ky] = knee2(st.hx, st.hy, fx, fy);
      this.legs[i].set(V(st.hx, st.hy, hz), V(kx, ky, hz), V(fx, fy, hz));
      this.legs[i].mat.opacity = alpha; this.legs[i].mat.color.set(PLUM).multiply(new THREE.Color().setRGB(...tint));
    }
    return this;
  }
  // the weight dot: on the chest, swinging forward with the lean (screen plane of the side view)
  weight(st) { const a = st.lean * DEG; return V(st.hx + Math.sin(a) * .5, st.hy + Math.cos(a) * .5, (st.z || 0) + .12); }
}
// pose of the man: k = 0 sitting upright, lean = deg, rise = 0..1 (from the seat to standing)
const SIT = { hx: CH_X + .03, hy: SEAT + .05, fx: .4 };
const STAND = { hx: .42, hy: ANKLE + THIGH + SHIN - .02 };
function manState(lean, rise, lift = 0) {
  const r = S(Math.max(0, Math.min(1, rise)));
  const hx = lerpN(SIT.hx + .06 * S(Math.min(1, lean / 40)), STAND.hx, r), hy = lerpN(SIT.hy + lift, STAND.hy, r);
  return { hx, hy, lean: lean * (1 - r), fx: SIT.fx };
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man:   { hat: 'band', hatColor: '#2f8fd0', cloth: '#e8573a', collar: false, height: 1.62, hair: '#3a2418', headW: 272, headH: 254, bodyW: 196, pocket: true },
  filmer: { cloth: '#2fa38a', buttons: '#1f6a5a', height: 1.66, hair: '#2a1c18', headW: 264, headH: 248 },
  girl:  { cloth: '#f0b83a', height: 1.56, hair: '#5a2a1a', ponytail: true, headW: 258, headH: 244, collar: true },
};

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const t = W;
  const keys = [
    // HOOK (4 pictures in 4.5 s): strain in the chair -> low angle, the lift that fails -> wide: the friends -> the phone's view
    { t: 0, pos: [-.7, 1.26, 1.75], look: [.1, 1.12, 0], fov: 44, creep: .3, drift: .04 },
    { t: t('but') + .1, dur: .35, pos: [-.55, .5, 2.3], look: [.15, .9, 0], fov: 52, creep: .3, drift: .03 },
    { t: t('You') + .2, dur: .3, move: 'whip', pos: [.75, 1.5, 5.0], look: [.6, 1.2, -.2], fov: 50, creep: .22 },
    { t: t('his', 2) + .15, dur: .5, pos: [.95, 1.3, 1.0], look: [.05, 1.18, 0], fov: 54, creep: .3, drift: .02 },
    // the challenge: the man with room above him for the three rules, then the wink close-up
    { t: t('set') + .15, dur: .5, pos: [-.6, 1.32, 2.35], look: [.15, 1.08, 0], fov: 46, creep: .22, drift: .04 },
    { t: t('winks') + .05, dur: .4, pos: [-.5, 1.34, 1.7], look: [.05, 1.22, 0], fov: 42, creep: .3, drift: .02 },
    // the strain: side view, the whole body and the chair
    { t: t('Then') + .1, dur: .4, pos: [.2, 1.05, 2.9], look: [.18, 1.1, 0], fov: 46, creep: .26, drift: .03 },
    { t: t('and', 2) + .05, dur: .5, pos: [.75, 1.5, 5.0], look: [.6, 1.2, -.2], fov: 50, creep: .22 },
    { t: t('tries') - .1, dur: .4, pos: [-.35, .62, 2.3], look: [.18, .98, 0], fov: 50, creep: .3, drift: .03 },
    // the explanation: side view, the room dims
    { t: t("Here's") + .2, dur: .3, move: 'whip', pos: [.3, 1.0, 2.75], look: [.26, 1.0, 0], fov: 46, creep: .12, drift: .02 },
    { t: t('Normally') + .3, dur: .6, pos: [.36, 1.12, 3.0], look: [.3, 1.14, 0], fov: 46, creep: .14, drift: .02 },
    // the analogy: whip pan to the table by the window
    { t: t("It's", 2) + .05, move: 'cut', pos: [TB.edge - .08, 1.32, 1.1], look: [TB.edge - .16, 1.07, -.2], fov: 56, creep: .2, drift: .015 },
    { t: t('falls') + .15, dur: .7, pos: [TB.edge - .04, 1.24, 1.25], look: [TB.edge - .04, .98, -.1], fov: 58, creep: .25, drift: .015 },
    // back to the man: he leans and stands
    { t: t('The', 5) + .05, move: 'cut', pos: [.3, 1.0, 2.75], look: [.26, 1.0, 0], fov: 46, creep: .16, drift: .02 },
    { t: t('up', 3) + .1, dur: .6, pos: [.5, 1.2, 3.25], look: [.42, 1.32, 0], fov: 46, creep: .22, drift: .03 },
    { t: t('Weak') + .05, dur: .55, pos: [.75, 1.55, 4.7], look: [.62, 1.32, -.1], fov: 50, creep: .22 },
    { t: t('his', 5) + .1, dur: .8, pos: [.3, 1.5, 3.0], look: [.4, 1.36, 0], fov: 44, creep: .28, drift: .03 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('up', 1) + .05, .6).kick(t('squeezes') + .05, .5).kick(t('red') + .03, .5).kick(t('stuck') + .05, .7).kick(t('edge') + .05, .8).kick(t('goes') + .02, .6);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.0) * FPS) / FPS;
  const { scene } = ctx, T = W;
  scene.background = new THREE.Color('#283062');
  buildCafe(scene); buildTable(scene);
  cast.man = new Sitter(scene, LOOK.man);
  cast.ghost = new Sitter(scene, LOOK.man);
  cast.filmer = new Toon(LOOK.filmer, scene);
  cast.girl = new Toon(LOOK.girl, scene);
  cast.girl2 = new Toon(LOOK.girl, scene); dyn.arm2 = new Arm3D(scene, cast.girl2);
  dyn.w = new Weight(scene); dyn.pw = new Weight(scene, .016);
  dyn.zone = new THREE.Mesh(new THREE.PlaneGeometry(.34, .44), new THREE.MeshBasicMaterial({ map: zoneTex(), transparent: true, depthWrite: false }));
  dyn.zone.rotation.x = -Math.PI / 2; dyn.zone.layers.set(1); dyn.zone.renderOrder = 30; scene.add(dyn.zone);
  dyn.badge = { ok: badgeTex(true), no: badgeTex(false) };
  dyn.badgeM = new THREE.Sprite(new THREE.SpriteMaterial({ map: dyn.badge.no, depthTest: false, transparent: true })); dyn.badgeM.layers.set(1); dyn.badgeM.renderOrder = 45; scene.add(dyn.badgeM);
  dyn.sweat = new Smoke(scene, { color: '#9fd4ff', maxPoints: 40, H: ctx.H });
  dyn.cam = cameraPath();
  // sound cue table for audio/mix.py
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'sfxlevel', { db: 2 });
  cue(T('You') - .05, 'whoosh'); cue(T("Here's") - .05, 'whoosh'); cue(T("It's", 2), 'whoosh'); cue(T('The', 5), 'rise', { dur: .5 });
  cue(T('up', 1), 'strain', { gain: .6 }); cue(T('squeezes'), 'strain', { gain: .7 }); cue(T('stuck'), 'strain', { gain: .6 });
  cue(T('his', 2) + .4, 'rec', { gain: 2 });
  for (const w of [['no', 1], ['no', 2], ['no', 3]]) cue(T(...w), 'pop');
  cue(T('winks') + .1, 'ding');
  cue(T('happens') + .3, 'laugh', { dur: .8, gain: 3 });
  // comic effects (added after the first cut, agreed with the user)
  cue(T("can't") - .1, 'creak', { dur: .9, gain: .6 }); cue(T('up', 1) + .25, 'boing', { f: 150 });
  cue(T('film'), 'shutter', { gain: 3 });
  for (const n of [1, 2, 3]) cue(T('no', n) + .16, 'stamp');
  cue(T('face') - .1, 'kettle', { dur: T('red') + .7 - (T('face') - .1), gain: 3 });
  cue(T('nothing') + .05, 'crickets', { dur: 1.0, gain: 4 });
  cue(T('Still') - .05, 'trombone', { dur: 1.3 });
  cue(T("Here's") - .1, 'scratch');
  cue(T("It's", 2) + .3, 'whistle', { dur: T('stays') - T("It's", 2) - .4, f0: 520, f1: 900 }); cue(T('falls') - .1, 'whistle', { dur: T('passes') + .3 - T('falls'), f0: 900, f1: 1500 });
  cue(T('edge') + .5, 'crack'); cue(T('passes') + .4, 'gasp');
  cue(T('goes') + .1, 'fanfare', { dur: 1.0, gain: 1.1 });
  cue(T('Weak') + .25, 'boing', { f: 240, gain: .7 });
  cue(T('place', 2) + .1, 'rimshot', { dur: 1.2 });
  cue(T('why'), 'shimmer'); cue(T('behind'), 'buzz'); cue(T('place', 1) - .1, 'ding');
  cue(T('passes') + .25, 'buzz'); cue(T('edge') + .45, 'thud');
  cue(T('goes'), 'lock', { gain: .8 }); cue(T('goes') + .25, 'cheer', { dur: 2.4, gain: .8 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { cafe: [1.01, .99, 1.0], table: [1.02, 1.0, .98] };
const FACE = { cafe: [1, .985, .97], table: [1, .985, .965] };
const WARM = '#ffc888', COOL = '#d8d8f4';
function vis(name, on) { const s = sets[name]; s.g.visible = s.L.visible = on; for (const e of s.extra) e.visible = on; }

// the man's lean / rise / lift over time
function manPose(t) {
  const T = W, A = w => T(...w);
  let lean = 0, rise = 0, lift = 0, shake = 0;
  // the hook: a straining lift that fails on "up."
  const jolt = (t0, t1) => { const u = (t - t0) / (t1 - t0); return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
  lift += .035 * jolt(T('can\'t') - .1, T('up', 1) + .15);
  shake += t > 0 && t < T('up', 1) + .1 ? .5 : 0;
  // squeezing: shakes and tiny lifts that drop back
  if (t > T('squeezes') - .1 && t < T('and', 2)) { shake = 1; lift += .025 * Math.abs(Math.sin((t - T('squeezes')) * 5)); }
  lift += .04 * jolt(T('tries') - .05, T('stuck') + .1);
  if (t > T('tries') - .1 && t < T('stuck') + .1) shake = Math.max(shake, .8);
  // the ending: lean, swing, stand
  const tl = T('leans'), tu = T('up', 3);
  lean = 34 * ramp(t, tl - .2, T('forward', 3) + .25);
  rise = ramp(t, tu - .45, T('goes') + .05);
  const st = manState(lean, rise, lift);
  if (shake) { st.hx += Math.sin(t * 61) * .006 * shake; st.lean += Math.sin(t * 47) * 1.2 * shake; }
  return st;
}
function ghostPose(t) {
  const T = W;
  const lean = 34 * ramp(t, T('lean') - .1, T('forward', 2) + .35);
  const rise = ramp(t, T('carries') - .2, T('place', 1) + .05);
  return manState(lean, rise);
}

export function frame(t, ctx) {
  const { cam, env } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const where = cam.position.x < 30 ? 'cafe' : 'table';
  vis('cafe', where === 'cafe'); vis('table', where === 'table');
  const A = (w, n) => T(w, n) - 2 / FPS;
  const tint = FACE[where].map((v, i) => v / GRADE[where][i]);
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  cast.man.hide(); cast.ghost.hide(); cast.filmer.hide(); cast.girl.hide(); cast.girl2.hide(); dyn.arm2.hide();
  dyn.w.set(V(), 0, 0); dyn.pw.set(V(), 0, 0); dyn.zone.visible = false; dyn.badgeM.visible = false;
  // the explanation: the room dims, a spot stays on the man (the second light mood of the video)
  const ex = ramp(t, T("Here's") - .1, T("Here's") + .35) * (1 - ramp(t, T("It's", 2) - .1, T("It's", 2) + .2));
  if (where === 'cafe') {
    dyn.hemi.intensity = lerpN(1.7, .8, ex); dyn.cafeLamps[0].intensity = lerpN(6.5, 1.6, ex); dyn.cafeLamps[1].intensity = lerpN(4.5, .9, ex); dyn.spot.intensity = 7 * ex;
    // ---- the man
    const st = manPose(t);
    const strain = (t > 0 && t < T('up', 1) + .2) || (t > T('squeezes') - .1 && t < T('and', 2)) || (t > T('tries') - .1 && t < T('stuck') + .2);
    const talk = t > A('"Am') - .05 && t < T('membership') + .55;
    const standing = t > T('goes') - .2;
    let expr = 'neutral', look = .55, lookY = 0, gaze;
    if (t < T('up', 1) + .2) expr = 'angry';
    else if (t < A('set')) expr = 'smug';
    else if (t < A('winks')) expr = 'smug';
    else if (t < A('"Am')) { expr = 'smile'; look = .7; }
    else if (talk) { expr = 'smug'; look = .7; }
    else if (t < A('nothing')) expr = 'angry';
    else if (t < A('He', 4)) expr = 'worried';
    else if (t < A('stuck')) expr = 'angry';
    else if (t < A("Here's")) expr = 'surprised';
    else if (t < A('The', 5)) expr = 'worried';
    else if (t < A('up', 3)) expr = 'focused';
    else if (t < A('his', 5)) expr = 'grin';
    else expr = 'proud';
    const flush = strain ? (t > T('squeezes') - .1 && t < T('and', 2) ? .45 + .55 * ramp(t, T('face') - .1, T('red') + .1) : .55) : 0;
    const sweat = (t > T('red') && t < T("Here's") + .4) ? 1 : (t > T('up', 1) && t < T('You') + .5) ? .7 : 0;
    // arms: folded across the chest during the challenge (no hands!), then free; a flex at the end
    const folded = t < T('up', 3) - .2;
    const flex = ramp(t, A('Weak') + .05, A('Weak') + .35);
    const armL = folded ? [22, -122] : [lerpN(20, 30, flex), 12];
    const armR = folded ? [22, -122] : [lerpN(20, 150, flex), lerpN(12, -100, flex)];
    const wink = t > A('winks') && t < A('"Am') - .1 ? -1 : 0;
    const face = { expr, look, lookY, wink, flush, sweat: sweat * .9, mouth: talk ? flap(env, t) : 0, brow: talk ? .6 : 0,
      armL, armR, blink: bl(1, A('set'), A('winks'), A('Then'), A('nothing'), A("Here's"), A('up', 3)),
      lit: 1, shade: ex > .5 ? '#c8c8ec' : COOL, rim: { color: WARM, a: .38 + .2 * ex } };
    cast.man.pose(st, face, cam, tint, 1 - .72 * ramp(t, T('Normally') - .1, T('Normally') + .3) * (1 - ramp(t, T("It's", 2) - .1, T("It's", 2))));
    cast.man.toon.castFrom(dyn.cafeLamps[0].position);
    // ---- the friends: the filmer holds the phone up at the man; the girl laughs, later both cheer
    const cheer = t > T('goes') - .05;
    const laugh = (t > A('nothing') && t < T('He', 4) + .2) || (t > A('Still') && t < T("Here's") + .1) || (t > A('"Am') && t < T('membership') + .5);
    // the friends are seen only in the three wide shots (a time window per shot, not the camera's x: holds drift)
    const win = (a0, a1, b0, b1) => ramp(t, a0, a1) * (1 - ramp(t, b0, b1));
    const fOp = Math.max(win(T('You') - .1, T('You') + .2, T('set') - .35, T('set') - .05),
      win(T('and', 2) - .45, T('and', 2) - .15, T('tries') - .5, T('tries') - .3),
      win(T('Weak') - .5, T('Weak') - .2, T('his', 5) - .7, T('his', 5) - .4)), friendsOn = fOp > .01;
    const F = cast.filmer; F.show(); F.place(1.4, 0, .6, cam, tint);
    F.draw({ expr: cheer ? 'grin' : laugh ? 'laugh' : 'focused', look: -.75, lookY: -.05, laughMarks: laugh ? .8 : 0, mouth: laugh ? .5 + .5 * Math.abs(Math.sin(t * 12)) : 0,
      armL: cheer ? [158, 14] : [102, -26], armR: cheer ? [150, 20] : [18, 10], propL: cheer ? null : 'phone', rec: t > T('his', 2), phoneTilt: .25,
      bob: laugh ? -Math.abs(Math.sin(t * 12)) * 8 : cheer ? -Math.abs(Math.sin(t * 9)) * 14 : 0,
      blink: bl(2, A('nothing'), A('goes')), lit: -1, shade: COOL, rim: { color: WARM, a: .35 } });
    F.castFrom(dyn.cafeLamps[0].position); F.mat.opacity = fOp; F.mat.depthWrite = fOp > .99; if (!friendsOn) F.hide();
    const G = cast.girl; G.show(); G.place(1.2, 0, -.7, cam, tint);
    G.draw({ expr: cheer ? 'grin' : laugh ? 'laugh' : t < T('You') + .4 ? 'neutral' : 'smile', look: -.7, laughMarks: laugh ? .9 : 0, mouth: laugh ? .5 + .5 * Math.abs(Math.sin(t * 13 + 1)) : 0,
      armL: cheer ? [160, 10] : laugh ? [140, 30] : [16, 10], armR: cheer ? [155, 16] : laugh ? [24, -60] : [16, 10],
      bob: laugh ? -Math.abs(Math.sin(t * 13)) * 10 : cheer ? -Math.abs(Math.sin(t * 9 + 1)) * 16 : 0, lean: laugh ? -3 + Math.sin(t * 9) * 3 : 0,
      blink: bl(3, A('nothing'), A('goes')), lit: -1, shade: COOL, rim: { color: WARM, a: .35 } });
    G.castFrom(dyn.cafeLamps[0].position); G.mat.opacity = fOp; G.mat.depthWrite = fOp > .99; if (!friendsOn) G.hide();
    // ---- the explanation: the ghost who stands up "normally"
    const gOn = ramp(t, T('Normally') - .15, T('Normally') + .25) * (1 - ramp(t, T("It's", 2) - .15, T("It's", 2)));
    let gst = null;
    if (gOn > 0) {
      gst = ghostPose(t);
      const gt = [.75, .85, 1.25];
      cast.ghost.pose({ ...gst, z: .12 }, { expr: 'focused', look: .55, armL: [18, 10], armR: [18, 10], lit: 1, shade: '#c8d0ff', blink: 0 }, cam, gt, .8 * gOn);
    }
    // ---- the weight dot and the zone between the feet
    const wOn = ramp(t, A('why') - .05, A('why') + .25) * (1 - ramp(t, T("It's", 2) - .15, T("It's", 2)))
      + ramp(t, A('finally') - .1, A('finally') + .2) * (1 - ramp(t, DUR - .3, DUR));
    const zOn = ramp(t, A('over', 1) - .05, A('feet', 2) + .1) * (1 - ramp(t, T("It's", 2) - .15, T("It's", 2))) + ramp(t, A('finally') - .1, A('finally') + .2);
    const src = gst && t > T('lean') - .2 && t < T("It's", 2) ? { ...gst, z: .12 } : st;
    if (zOn > 0) {
      dyn.zone.visible = true; dyn.zone.position.set(SIT.fx + .02, .006, 0);
      const wp = cast.man.weight(src), over = wp.x > SIT.fx - .13 && wp.x < SIT.fx + .17;
      dyn.zone.material.color.copy(over ? HDR(.4, 1.6, .7) : HDR(1.7, .45, .4)); dyn.zone.material.opacity = Math.min(1, zOn);
      // the badge appears once the voice says where the weight is
      const bOn = Math.min(1, zOn) * Math.max(ramp(t, A('behind') - .05, A('behind') + .2), ramp(t, A('swing'), A('swing') + .2), ramp(t, A('leans') + .2, A('leans') + .4));
      if (bOn > .01) { dyn.badgeM.visible = true; dyn.badgeM.material.map = over ? dyn.badge.ok : dyn.badge.no; dyn.badgeM.position.set(SIT.fx + .02, .2, .18); dyn.badgeM.scale.setScalar(.15 * (.6 + .4 * bOn)); dyn.badgeM.material.opacity = bOn; }
    }
    if (wOn > 0) {
      const wp = cast.man.weight(src), over = wp.x > SIT.fx - .13 && wp.x < SIT.fx + .17;
      dyn.w.set(wp, 0, Math.min(1, wOn), zOn > .3 ? (over ? '#7dffb0' : '#ff8a80') : '#ffffff');
    }
    // sweat drops flicking off the forehead while he strains
    dyn.sweat.wisps.length = 0;
  } else {
    // ---- TABLE: the finger pushes the phone toward the edge; it stays while its middle is over the table, then tips
    const t0 = T("It's", 2) + .2, tStay = T('stays') - .1, tPush2 = T('falls') - .1, tCross = T('passes') + .25;
    const cx0 = TB.edge - .32, cxStay = TB.edge - .035, cxEdge = TB.edge + .004;
    let cx = cx0;
    if (t < tStay) cx = lerpN(cx0, cxStay, S((t - t0) / (tStay - t0)));
    else if (t < tPush2) cx = cxStay;
    else cx = lerpN(cxStay, cxEdge, Math.min(1, (t - tPush2) / (tCross - tPush2)));
    let ang = 0, drop = 0, dx = 0;
    if (t > tCross) { const u = t - tCross; ang = Math.min(1.25, 7 * u * u); if (u > .38) { const v = u - .38; drop = 4.9 * v * v; dx = .35 * v; } }
    const P = dyn.phone;
    // rotate about the table edge (z axis through x = edge, y = top)
    P.position.set(TB.edge, TB.top, .05); P.rotation.set(0, 0, -ang);
    P.children.forEach(c => { if (c.userData.base == null) c.userData.base = c.position.x; c.position.x = c.userData.base + (cx - TB.edge); });
    P.position.x += dx; P.position.y -= drop;
    P.visible = P.position.y > -.5;
    // the girl behind the counter pushes it with one finger (a 3D arm: the hand really touches the phone)
    const G2 = cast.girl2; G2.show(); G2.place(TB.edge - .26, 0, -.66, cam, tint);
    const fell = t > tCross + .15;
    G2.draw({ expr: fell ? 'surprised' : t > A('stays') ? 'smug' : 'focused', look: .6, lookY: .6, gazeY: 1, noArmR: !fell, armR: fell ? [150, 40] : undefined, armL: fell ? [150, 40] : [16, 10],
      blink: bl(6, A('stays'), tCross + .15), lit: 1, shade: COOL, rim: { color: WARM, a: .35 } });
    G2.castFrom(dyn.tableLamp);
    if (!fell) {
      const tip = V(cx - .0775 - .012 - (t > tCross ? (t - tCross) * .5 : 0), TB.top + .022, .05);
      dyn.arm2.set(1, tip, { sag: .05, tint });
    }
    // the phone's weight dot: green while over the table, red once past the edge
    const on = ramp(t, A('weight', 3) - .1, A('weight', 3) + .2);
    if (on > 0) {
      const c = V(cx, TB.top + .011, .05); const r = V(c.x - TB.edge, c.y - TB.top, 0).applyAxisAngle(V(0, 0, 1), -ang); c.set(TB.edge + r.x + dx, TB.top + r.y - drop, .05);
      const over = cx < TB.edge;
      dyn.pw.set(c.clone().add(V(0, .012, 0)), over ? TB.top : 0, on * (t > tCross + .6 ? 1 - ramp(t, tCross + .6, tCross + .9) : 1), over ? '#7dffb0' : '#ff8a80');
    }
  }
  // ---- look (lens, grade) per beat
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  let L;
  if (where === 'cafe') {
    const hook4 = t > T('his', 2) && t < T('set');
    L = hook4 ? focusOn(V(.1, 1.1, 0), 7, 1.4) : t > T('winks') && t < T('Then') ? focusOn(V(.05, 1.25, 0), 4, 1.2) : focusOn(V(.3, 1.0, 0), 2.5, 3);
    Object.assign(L, { sat: 1.24, lift: [.1, .09, .16], gamma: .8 + .08 * ex, bloom: .9, vignette: .1 + .14 * ex, contrast: 1.0 + .04 * ex });
  } else L = { ...focusOn(V(TB.edge - .03, TB.top, .05), 5, .9), sat: 1.24, lift: [.1, .09, .16], gamma: .8, bloom: .85, vignette: .1, contrast: 1.0 };
  L.tint = GRADE[where];
  L.blur = s.moving > .15 ? 16 : 0;
  return L;
}

// ---------------------------------------------------------------- 2D OVERLAYS (inside the safe area: x 8–84 %, y 10–64 %)
function rulePicto(g, kind, x, y, r) {
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = '#ffffff'; g.strokeStyle = PLUM; g.lineWidth = r * .1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  g.strokeStyle = PLUM; g.fillStyle = PLUM; g.lineWidth = r * .1;
  if (kind === 'lean') {             // a sitting figure leaning forward, with an arrow
    g.beginPath(); g.arc(-r * .02, -r * .42, r * .14, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-r * .12, -r * .26); g.lineTo(-r * .3, r * .18); g.lineTo(r * .12, r * .18); g.lineTo(r * .12, r * .52); g.stroke();
    g.beginPath(); g.moveTo(r * .2, -r * .5); g.quadraticCurveTo(r * .48, -r * .4, r * .5, -r * .08); g.stroke();
    g.beginPath(); g.moveTo(r * .38, -r * .16); g.lineTo(r * .5, r * .0); g.lineTo(r * .6, -r * .18); g.stroke();
  } else if (kind === 'feet') {      // a shoe with an arrow pointing back
    g.beginPath(); g.ellipse(r * .12, r * .2, r * .36, r * .16, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(r * .3, -r * .3); g.lineTo(-r * .45, -r * .3); g.stroke();
    g.beginPath(); g.moveTo(-r * .28, -r * .46); g.lineTo(-r * .46, -r * .3); g.lineTo(-r * .28, -r * .14); g.stroke();
  } else {                           // a hand
    g.beginPath(); g.roundRect(-r * .3, -r * .05, r * .6, r * .5, r * .16); g.fill();
    for (let k = 0; k < 4; k++) { g.beginPath(); g.roundRect(-r * .3 + k * r * .155, -r * .48, r * .12, r * .5, r * .06); g.fill(); }
    g.beginPath(); g.roundRect(r * .26, -r * .02, r * .26, r * .12, r * .06); g.fill();
  }
  g.strokeStyle = '#e8443a'; g.lineWidth = r * .16; g.beginPath(); g.arc(0, 0, r * .86, 0, TAU); g.stroke();
  g.beginPath(); g.moveTo(-r * .6, -r * .6); g.lineTo(r * .6, r * .6); g.stroke();
  g.restore();
}
export function overlay(g, t, ctx) {
  const T = W, { W: w, H: h } = ctx;
  // the phone's recording frame while the friends film (centre of the frame, clear of the right-hand buttons)
  const rec = ramp(t, T('film') - .05, T('film') + .15) * (1 - ramp(t, T('set') - .1, T('set') + .1));
  if (rec > .01) {
    g.save(); g.globalAlpha = rec; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = w * .006; const m = w * .1, top = h * .14, bot = h * .62, L = w * .07;
    for (const [x, y, sx, sy] of [[m, top, 1, 1], [w * .84, top, -1, 1], [m, bot, 1, -1], [w * .84, bot, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); }
    g.fillStyle = Math.floor(t * 2) % 2 ? '#ff4a4a' : 'rgba(255,74,74,.35)'; g.beginPath(); g.arc(m + w * .05, top + w * .05, w * .018, 0, TAU); g.fill();
    g.font = `900 ${w * .042}px ${FONT}`; g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText('REC', m + w * .085, top + w * .052);
    const s = Math.max(0, t - T('film')); g.textAlign = 'right'; g.fillText(`00:0${Math.floor(s)}`, w * .84 - w * .03, top + w * .052);
    g.restore();
  }
  // "WHY?" — slams in on "stuck." and wobbles until the room dims on "Here's why." (keeps the viewer through the dead beat)
  const wa = T('stuck') + .02, wb = T("Here's") + .05;
  if (t > wa && t < wb + .2) {
    const k = Math.min(1, (t - wa) / .22), out2 = 1 - ramp(t, wb, wb + .2);
    const sc = (k < 1 ? .3 + .95 * S(k) + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - wa) * 9)) * (1 + .25 * (1 - out2));
    g.save(); g.globalAlpha = Math.min(1, k * 2) * out2; g.translate(w * .46, h * .155); g.rotate((-6 + 3 * Math.sin((t - wa) * 7)) * DEG); g.scale(sc, sc);
    g.font = `900 ${w * .2}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = w * .03; g.strokeStyle = PLUM; g.strokeText('WHY?', 0, 0);
    const gr = g.createLinearGradient(0, -w * .1, 0, w * .1); gr.addColorStop(0, '#ffe066'); gr.addColorStop(1, '#ff9a3a'); g.fillStyle = gr; g.fillText('WHY?', 0, 0);
    g.restore();
  }
  // the three rules: one badge per "no ..." in the top band, gone after "hands"
  const out = 1 - ramp(t, T('hands') + .5, T('hands') + .85);
  const kinds = ['lean', 'feet', 'hand'];
  for (let i = 0; i < 3; i++) {
    const t0 = T('no', i + 1) - .05, a = ramp(t, t0, t0 + .12) * out;
    if (a < .01) continue;
    const k = Math.min(1, (t - t0) / .18), pop = 1 + .25 * Math.sin(Math.min(1, k) * Math.PI);
    g.save(); g.globalAlpha = a; rulePicto(g, kinds[i], w * (.22 + i * .26), h * .135, w * .08 * pop); g.restore();
  }
}
