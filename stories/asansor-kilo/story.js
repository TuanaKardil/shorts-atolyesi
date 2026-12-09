// Asansörde Kilo Vermek (F05, 2026 version) — a scale measures the push, not the mass.
// Sets: LIFT (x ≈ 0: an apartment hallway with elevator doors, and the elevator car behind them),
//       FAIR (x ≈ 60: a drop tower at a night fair), SPACE (x ≈ 120: a space station window over the Earth).
// Every visual event is pinned to a word (W('word', n)).
// Light (style rule: the source is in the picture, warm against cool, real shadows):
//   hall   two warm wall sconces either side of the doors, cool fill
//   car    a warm ceiling panel IN FRONT of the man (his face is lit), wood walls, cool fill; for the explanation the car
//          dims and a spot stays on him (the second light mood)
//   fair   hundreds of coloured bulbs on the tower, a pink and a cyan wash, night sky
//   space  a hard warm sun from the left, the blue Earth below
// Quality rules (agreed with the user): every shot keeps a whole face in frame, small foreground, key light not behind
// the characters, overlays in the safe area (x 8–84 %, y 10–64 %), the video ends on a character.
import * as THREE from 'three';
import { woodTex, carpetTex, tileTex, painted, flat, rng, D, shade } from '/engine/src/paint.js';
import { Toon, PLUM, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';
import { holedWall } from '/engine/src/vista.js';

export const NAME = 'asansor-kilo';
export const FPS = 30;
export let DUR = 40;
export const CUES = [];
export const KANAL = 'valuable-minds';   // altyazı ve fontlar kanallar/valuable-minds/kanal.js'ten gelir

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const FONT = '"Lilita One", "Fira Sans Black", "Arial Black", sans-serif';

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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g }; return t;
}
function rod(a, b, r, mat, seg = 10) {
  const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m;
}
// Dangling legs for a seated card character (the card has noLegs): thigh forward from the seat, shin hanging down, a foot.
class SeatLegs {
  constructor(scene, shoe, boot) {
    this.mat = new THREE.MeshBasicMaterial({ color: PLUM }); this.parts = []; this.boot = boot;
    const bm = boot ? new THREE.MeshLambertMaterial({ color: boot, emissive: '#40305a' }) : null;
    for (let i = 0; i < 2; i++) {
      const th = new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, 1, 8), this.mat), sh = new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, 1, 8), this.mat);
      const bt = boot ? new THREE.Mesh(new THREE.CylinderGeometry(.03, .024, 1, 12), bm) : null;   // the boot over the lower shin
      if (bt) { bt.layers.set(1); scene.add(bt); }
      const kn = new THREE.Mesh(new THREE.SphereGeometry(.021, 10, 8), this.mat);
      const ft = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), bm || (shoe ? new THREE.MeshBasicMaterial({ color: shoe }) : this.mat)); ft.scale.set(.6, .45, 1.6);
      const kn2 = boot ? new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .03, 12), bm) : null;   // the boot's cuff
      if (kn2) { kn2.layers.set(1); scene.add(kn2); }
      for (const m of [th, sh, kn, ft]) { m.layers.set(1); scene.add(m); }
      this.parts.push(bt ? { th, sh, kn, ft, kn2, bt } : { th, sh, kn, ft });
    }
  }
  static rodTo(m, A, B) { m.position.copy(A).lerp(B, .5); m.scale.set(1, A.distanceTo(B), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); }
  // hip: Vector3 at the middle of the seat front; lift 0..1 (legs float up in a drop); swing: radians of sway; tint like the card
  set(hip, lift = 0, swing = 0, tint = [1, 1, 1]) {
    this.mat.color.set(PLUM).multiply(new THREE.Color().setRGB(...tint));
    this.parts.forEach((p, i) => {
      const s = i ? 1 : -1, h = hip.clone().add(V(s * .07, 0, 0)), knee = h.clone().add(V(s * .01, .02 * lift, .3));
      const sw = swing * (i ? 1 : -.8), foot = knee.clone().add(V(s * .02, -.42 + .3 * lift, .08 + .25 * lift + Math.sin(sw) * .06));
      SeatLegs.rodTo(p.th, h, knee); SeatLegs.rodTo(p.sh, knee, foot); p.kn.position.copy(knee); p.ft.position.copy(foot).add(V(0, -.02, .03)); if (p.bt) { const c = knee.clone().lerp(foot, .42); SeatLegs.rodTo(p.bt, c, foot); p.kn2.position.copy(c); p.kn2.quaternion.copy(p.bt.quaternion); }
      for (const m of Object.values(p)) m.visible = true;
    });
  }
  hide() { this.parts.forEach(p => Object.values(p).forEach(m => m.visible = false)); }
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

// ---------------------------------------------------------------- THE STORY'S NUMBERS (what the scale reads)
// 180 lb standing still; 170 while the car speeds up downward; 195 while it brakes; 0 in free fall.
function reading(t) {
  const T = W;
  if (t < T('ten') - .05) return 180;
  if (t < T('You')) return lerpN(180, 170, ramp(t, T('ten') - .05, T('pounds')));            // the hook
  if (t < T('drops', 1) - .25) return 180;
  if (t < T('back')) return lerpN(180, 170, ramp(t, T('drops', 1) - .25, T('drops', 1) + .1));
  if (t < T('jumps') - .1) return lerpN(170, 180, ramp(t, T('back'), T('oneeighty', 2) + .1));
  if (t < T("Here's")) return lerpN(180, 195, ramp(t, T('jumps') - .1, T('oneninetyfive')));
  if (t < T('push', 2) - .4) return lerpN(195, 180, ramp(t, T("Here's"), T('A', 2)));           // the explanation: still, then the two cases
  if (t < T('push', 3) - .4) return lerpN(180, 170, ramp(t, T('push', 2) - .4, T('push', 2)));
  if (t < T("It's", 2)) return lerpN(170, 195, ramp(t, T('push', 3) - .4, T('push', 3)));
  if (t < T('If')) return 180;
  if (t < T('He', 2)) return lerpN(180, 0, ramp(t, T('read') - .1, T('zero') + .15));          // free fall, then the astronaut
  return 180;
}
const KG = lb => Math.round(lb * .4536);

// ---------------------------------------------------------------- PAINTED THINGS
function wallpaperTex() {        // the hallway: cream wallpaper with soft teal stripes and small diamonds (pattern, light fills)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = '#cfe0d4'; g.fillRect(x + 20, 0, 24, h); g.strokeStyle = '#8fae9e'; g.lineWidth = 2; g.strokeRect(x + 20, -2, 24, h + 4); }
    for (let y = 32; y < h; y += 64) for (let x = 0; x < w; x += 64) {
      g.fillStyle = '#f6d58a'; g.strokeStyle = '#a48a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y); g.lineTo(x, y + 8); g.lineTo(x - 7, y); g.closePath(); g.fill(); g.stroke();
    }
  });
}
function floorTex() {            // the car floor: grey-blue rubber tiles with round studs
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#8a93b8'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#5c6590'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, w - 2);
    for (let y = 16; y < w; y += 32) for (let x = 16 + (y / 32 % 2) * 16; x < w; x += 32) { g.fillStyle = '#a3abcc'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.strokeStyle = '#6a7398'; g.lineWidth = 1.5; g.stroke(); }
  });
}
function displayTex() {           // the floor display: a big digit and an arrow (amber LEDs on a dark panel); redrawn on change
  return canvasTex(256, 192, () => {});
}
function drawDisplay(tex, floor, arrow) {
  const key = floor + arrow; if (tex.userData.key === key) return; tex.userData.key = key;
  const { g, c } = tex.userData, w = c.width, h = c.height;
  g.fillStyle = '#1e1a30'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c8b27a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#ffb347'; g.font = `400 ${h * .62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(floor, w * .62, h * .54);
  if (arrow) { g.beginPath(); const ax = w * .24, ay = h * .5, s = h * .2; if (arrow === 'down') { g.moveTo(ax - s, ay - s * .6); g.lineTo(ax + s, ay - s * .6); g.lineTo(ax, ay + s * .8); } else { g.moveTo(ax - s, ay + s * .6); g.lineTo(ax + s, ay + s * .6); g.lineTo(ax, ay - s * .8); } g.closePath(); g.fill(); }
  tex.needsUpdate = true;
}
function scaleTopTex() {          // the bathroom scale's glass top with a small LCD (the big number is in the overlay)
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#e8f2f4'; g.beginPath(); g.roundRect(4, 4, w - 8, w - 8, 36); g.fill();
    g.strokeStyle = '#7aa3ad'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#26324a'; g.beginPath(); g.roundRect(w * .3, w * .1, w * .4, w * .16, 10); g.fill();
    g.fillStyle = '#d6dde0'; for (const x of [.3, .7]) { g.beginPath(); g.ellipse(w * x, w * .62, w * .14, w * .22, 0, 0, TAU); g.fill(); }
  });
}
function lcdTex() { return canvasTex(256, 96, () => {}); }
function drawLcd(tex, v) {
  if (tex.userData.key === v) return; tex.userData.key = v;
  const { g, c } = tex.userData, w = c.width, h = c.height;
  g.fillStyle = '#2a3a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fe8ff'; g.font = `400 ${h * .8}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), w / 2, h * .55);
  tex.needsUpdate = true;
}
function panelTex() {            // the space station wall: off-white panels, seams, blue and yellow strips, labels as plain bars
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#dfe4ee'; g.fillRect(0, 0, w, h); const R = rng(5);
    for (let x = 0; x < w; x += 128) for (let y = 0; y < h; y += 128) {
      g.fillStyle = shade('#dfe4ee', .95 + R() * .08); g.fillRect(x + 4, y + 4, 120, 120);
      g.strokeStyle = '#9aa3b8'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 120, 120);
      for (const [cx, cy] of [[x + 14, y + 14], [x + 114, y + 14], [x + 14, y + 114], [x + 114, y + 114]]) { g.fillStyle = '#9aa3b8'; g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill(); }
      if (R() < .25) { g.fillStyle = R() < .5 ? '#4a7ad8' : '#f0c03a'; g.fillRect(x + 24, y + 54, 80, 14); }
    }
  });
}
function earthTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = D('#2f6fd8'); g.fillRect(0, 0, w, h); const R = rng(41);
    for (let k = 0; k < 26; k++) {                                   // land masses: green and sand blobs
      const x = R() * w, y = h * (.25 + R() * .5), r = 60 + R() * 160;
      g.fillStyle = D(R() < .6 ? '#4fae5a' : '#d8c07a'); g.beginPath();
      for (let a = 0; a < TAU; a += TAU / 14) { const rr = r * (.6 + R() * .6); g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr * .8); }
      g.closePath(); g.fill();
    }
    g.fillStyle = D('#ffffff', .85);                                  // cloud swirls
    for (let k = 0; k < 60; k++) { const x = R() * w, y = R() * h; g.beginPath(); g.ellipse(x, y, 40 + R() * 120, 10 + R() * 20, R() * .6 - .3, 0, TAU); g.fill(); }
  });
}

// ---------------------------------------------------------------- LIFT (x ≈ 0): hallway (z > 1) and the car (z -1.6 .. 1)
const CAR = { front: 1.0, back: -1.6, half: .9, h: 2.3 };
const MAN = { x: 0, z: -1.1 };               // where he stands on the scale
const SCALE_H = .055;
function buildLift(scene) {
  let g = new THREE.Group(); scene.add(g);
  const car = new THREE.Group(); g.add(car); dyn.car = car;
  // --- the hallway outside (its own group: hidden while the camera is inside the car, so the camera can stand back)
  const hall = new THREE.Group(); g.add(hall); dyn.hall = hall; const G0 = g; g = hall;
  const ct = carpetTex({ base: '#8a3a4a', band: '#e0b860', rows: 3 }); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(2, 2);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), painted(ct)); hf.rotation.x = -Math.PI / 2; hf.position.set(0, 0, CAR.front + 3); g.add(hf);
  const wp = wallpaperTex(); wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(1 / 1.2, 1 / 1.2);
  const front = holedWall(9, 3.2, [-.55, 0, .55, 2.08], painted(wp)); front.position.set(0, 0, CAR.front); g.add(front);
  g.add(box(9, .14, .06, flat('#7a4a3a'), 0, .07, CAR.front + .03));                    // skirting board, proud of the wall
  g.add(box(9, .06, .06, flat('#7a4a3a'), 0, 1.0, CAR.front + .03));                     // chair rail
  // steel door frame and the two door leaves (they slide sideways)
  const steel = flat('#b9c0d4'), steelD = flat('#8a92ac');
  for (const [w, h, x, y] of [[.12, 2.2, -.61, 1.1], [.12, 2.2, .61, 1.1], [1.34, .12, 0, 2.14]]) g.add(box(w, h, .1, steel, x, y, CAR.front + .05));
  dyn.doors = [box(.56, 2.08, .04, steelD, -.28, 1.04, CAR.front + .02), box(.56, 2.08, .04, steelD, .28, 1.04, CAR.front + .02)];
  dyn.doors.forEach(d => g.add(d));
  for (const d of dyn.doors) d.add(box(.01, 1.9, .045, flat('#6a7290'), d === dyn.doors[0] ? .27 : -.27, 0, 0));
  // the floor display above the doors and the call button beside them
  dyn.dispHall = displayTex();
  const dh = new THREE.Mesh(new THREE.PlaneGeometry(.42, .3), new THREE.MeshBasicMaterial({ map: dyn.dispHall })); dh.position.set(0, 2.45, CAR.front + .07); dh.layers.set(1); g.add(dh);
  g.add(box(.5, .38, .04, steel, 0, 2.45, CAR.front + .04));
  g.add(box(.12, .26, .03, steel, .82, 1.1, CAR.front + .04));
  const callB = new THREE.Mesh(new THREE.CircleGeometry(.03, 20), new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.6, .6) })); callB.position.set(.82, 1.1, CAR.front + .06); g.add(callB);
  // a plant on the left (depth in the wide shots)
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .42, 20), flat('#d8643a')); pot.position.set(-1.45, .21, CAR.front + .45); g.add(pot);
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, leaf = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), flat(k % 2 ? '#3f9a5a' : '#2f8a4a')); leaf.scale.set(1, 1.6, .7); leaf.position.set(-1.45 + Math.cos(a) * .14, .62 + (k % 3) * .12, CAR.front + .45 + Math.sin(a) * .1); leaf.rotation.z = Math.cos(a) * .5; g.add(leaf); }
  g = G0;
  // --- the car
  const wood = painted(woodTex({ base: '#b9763c', plank: 64, vertical: true, rep: [1, 1] }));
  const ft = floorTex(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(4, 6);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(CAR.half * 2, CAR.front - CAR.back), painted(ft)); cf.rotation.x = -Math.PI / 2; cf.position.set(0, .001, (CAR.front + CAR.back) / 2); car.add(cf);
  const back = box(CAR.half * 2, CAR.h, .06, wood, 0, CAR.h / 2, CAR.back); car.add(back);
  const left = box(.06, CAR.h, CAR.front - CAR.back, wood, -CAR.half, CAR.h / 2, (CAR.front + CAR.back) / 2); car.add(left);
  const right = box(.06, CAR.h, CAR.front - CAR.back, wood, CAR.half, CAR.h / 2, (CAR.front + CAR.back) / 2); car.add(right); dyn.rightWall = right;
  car.add(box(CAR.half * 2, .06, CAR.front - CAR.back, flat('#e8dcc4'), 0, CAR.h, (CAR.front + CAR.back) / 2));
  // brass handrail and a mirror band on the back wall (pattern on the big wall)
  const brass = flat('#e0b45a');
  car.add(rod([-CAR.half + .05, .95, CAR.back + .08], [CAR.half - .05, .95, CAR.back + .08], .02, brass));
  for (const x of [-.6, 0, .6]) car.add(rod([x, .95, CAR.back + .08], [x, .95, CAR.back + .03], .015, brass));
  for (const x of [-.6, 0, .6]) car.add(box(.5, 1.0, .02, flat('#c48a52'), x, 1.65, CAR.back + .045));            // raised panels
  for (const x of [-.6, 0, .6]) car.add(box(.4, .86, .02, flat('#d79a60'), x, 1.65, CAR.back + .06));
  // the button panel and floor display on the right wall
  car.add(box(.03, .7, .26, flat('#c8ccd8'), CAR.half - .04, 1.3, .3));
  for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CircleGeometry(.022, 16), new THREE.MeshBasicMaterial({ color: k === 5 ? HDR(2.4, 1.6, .5) : '#e8ecf4' })); b.rotation.y = -Math.PI / 2; b.position.set(CAR.half - .06, 1.08 + k * .08, .3 + (k % 2 ? .05 : -.05)); car.add(b); }
  dyn.dispCar = displayTex();
  const dc = new THREE.Mesh(new THREE.PlaneGeometry(.3, .22), new THREE.MeshBasicMaterial({ map: dyn.dispCar })); dc.rotation.y = -Math.PI / 2; dc.position.set(CAR.half - .06, 1.82, .3); dc.layers.set(1); car.add(dc);
  // the ceiling light panel (the key), in FRONT of the man
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(.9, .5), new THREE.MeshBasicMaterial({ color: HDR(3.0, 2.4, 1.6) })); panel.rotation.x = Math.PI / 2; panel.position.set(0, CAR.h - .035, -.15); panel.userData.noShadow = true; car.add(panel);
  // the bathroom scale
  const sc = new THREE.Group(); car.add(sc); dyn.scale = sc;
  sc.add(box(.34, SCALE_H, .34, flat('#f2f6f8'), 0, SCALE_H / 2, 0));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(.33, .33), new THREE.MeshLambertMaterial({ map: scaleTopTex() })); top.rotation.x = -Math.PI / 2; top.position.y = SCALE_H + .001; sc.add(top);
  dyn.lcd = lcdTex();
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(.12, .045), new THREE.MeshBasicMaterial({ map: dyn.lcd, color: HDR(1.4, 1.4, 1.4) })); lcd.rotation.x = -Math.PI / 2; lcd.position.set(0, SCALE_H + .003, .11); lcd.layers.set(1); sc.add(lcd);
  shadows(g);
  // LIGHT
  const L = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#a8b8ff', '#8a7aa8', 1.5); L.add(hemi); dyn.hemiLift = hemi;
  const key = new THREE.PointLight('#ffd49a', 6.0, 6, 1.3); key.position.set(0, CAR.h - .15, -.1); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = .05; key.shadow.camera.far = 6; key.shadow.bias = -.002; key.shadow.radius = 4; L.add(key); dyn.carKey = key;
  dyn.sconces = [];
  for (const x of [-1.25, 1.25]) {
    hall.add(box(.12, .28, .06, flat('#e0b45a'), x, 1.75, CAR.front + .04));
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .18, 18, 1, true), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.9, 1.1), side: THREE.DoubleSide })); sh.position.set(x, 1.95, CAR.front + .14); sh.userData.noShadow = true; hall.add(sh);
    const pl = new THREE.PointLight('#ffc888', 3.2, 6, 1.3); pl.position.set(x, 1.95, CAR.front + .4); L.add(pl); dyn.sconces.push(pl);
  }
  dyn.sconces[1].castShadow = true; dyn.sconces[1].shadow.mapSize.set(1024, 1024); dyn.sconces[1].shadow.bias = -.002; dyn.sconces[1].shadow.radius = 3;
  const spot = new THREE.SpotLight('#ffe0b0', 0, 8, 18 * DEG, .7, 1); spot.position.set(1.4, 2.8, -.2); spot.target.position.set(0, .8, MAN.z); L.add(spot); L.add(spot.target); dyn.spot = spot;
  scene.add(L);
  sets.lift = { g, L, extra: [] };
}

// ---------------------------------------------------------------- FAIR (x ≈ 60): the drop tower
const TW = { x: 60, z: -3, r: .9, top: 11 };
function buildFair(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), flat('#3a3468')); ground.rotation.x = -Math.PI / 2; ground.position.set(TW.x, 0, -10); g.add(ground);
  // the tower: a white-and-red mast with rings of bulbs
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, 16, 24), flat('#f2ead8')); mast.position.set(TW.x, 8, TW.z); g.add(mast);
  for (let y = 1; y < 16; y += 2) { const band = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .5, 24), flat('#d8443a')); band.position.set(TW.x, y, TW.z); g.add(band); }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.8, 1.2, 24), flat('#f0b83a')); cap.position.set(TW.x, 16.6, TW.z); g.add(cap);
  // bulbs: instanced, HDR colours so they bloom
  const cols = [HDR(3, 2.2, .9), HDR(3, .8, 1.6), HDR(.7, 2.2, 3), HDR(2.6, 2.6, 2.4)];
  const N = 16 * 22, bm = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
  const m = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i < 16 * 2; i++) for (let j = 0; j < 11; j++) {
    if (k >= N) break; const a = j / 11 * TAU + i * .3, y = .6 + i * .5;
    m.makeTranslation(TW.x + Math.cos(a) * .47, y, TW.z + Math.sin(a) * .47); bm.setMatrixAt(k, m); bm.setColorAt(k, cols[(i + j) % 4]); k++;
  }
  bm.count = k; g.add(bm);
  // the seat ring that rides up and down the mast; the man's seat faces the camera (+z)
  const ring = new THREE.Group(); g.add(ring); dyn.ring = ring;
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(TW.r, .07, 10, 40), flat('#f0b83a'))); ring.children[0].rotation.x = Math.PI / 2;
  const seatCols = ['#d8443a', '#2fa38a', '#4a7ad8', '#f0b83a', '#b04ad8', '#2fa38a', '#d8443a', '#4a7ad8'];
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 2 + i / 8 * TAU, s = new THREE.Group(); s.position.set(Math.cos(a) * TW.r, 0, Math.sin(a) * TW.r); s.rotation.y = -a + Math.PI / 2; ring.add(s);
    s.add(box(.46, .9, .1, flat(seatCols[i]), 0, .25, -.12));          // the back
    s.add(box(.46, .08, .36, flat(seatCols[i]), 0, -.2, .05));         // the seat
    s.add(box(.5, .06, .06, flat('#f0d040'), 0, .1, .3));              // the lap bar
    for (const x of [-.22, .22]) s.add(box(.04, .3, .04, flat('#f0d040'), x, -.05, .3));
  }
  ring.position.set(TW.x, TW.top, TW.z);
  // a ferris wheel far behind, lit
  const fw = new THREE.Group(); fw.position.set(TW.x - 9, 7, TW.z - 14); g.add(fw); dyn.fw = fw;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.5, .08, 8, 60), new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.0, 2.0) })); fw.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; fw.add(rod([0, 0, 0], [Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0], .03, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.4, 2.4) }))); }
  g.add(rod([TW.x - 9, 0, TW.z - 14], [TW.x - 9, 7, TW.z - 14], .15, flat('#4a4a78')));
  // tents and stalls along the ground (warm lit fronts)
  for (let i = 0; i < 7; i++) {
    const x = TW.x - 12 + i * 4, z = TW.z - 6 - (i % 2) * 2;
    g.add(box(2.6, 1.6, 1.6, flat(i % 2 ? '#d8443a' : '#4a7ad8'), x, .8, z));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), flat(i % 2 ? '#f2ead8' : '#f0b83a')); roof.position.set(x, 2.1, z); roof.rotation.y = Math.PI / 4; g.add(roof);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(2.0, .9), new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.8, 1.0) })); front.position.set(x, .9, z + .81); g.add(front);
  }
  // stars
  const R = rng(9), sp = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) { const a = R() * Math.PI - Math.PI / 2, e = R() * 1.2 + .1, d = 60; sp[i * 3] = TW.x + Math.sin(a) * d; sp[i * 3 + 1] = Math.sin(e) * d; sp[i * 3 + 2] = TW.z - Math.cos(a) * d; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff4d8', size: .18 })); stars.layers.set(1); g.add(stars);
  shadows(g);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#8a9aff', '#6a4a8a', 1.4));
  const pink = new THREE.PointLight('#ff6ab0', 5, 9, 1.4); L.add(pink); dyn.pink = pink;
  const cyan = new THREE.PointLight('#6ad8ff', 4, 9, 1.4); L.add(cyan); dyn.cyan = cyan;
  const key = new THREE.PointLight('#ffd49a', 5, 6, 1.3); L.add(key); dyn.fairKey = key;
  scene.add(L);
  sets.fair = { g, L, extra: [] };
}

// ---------------------------------------------------------------- SPACE (x ≈ 120): the station window over the Earth
const SP = { x: 120 };
function buildSpace(scene) {
  const g = new THREE.Group(); scene.add(g);
  const pt = panelTex(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(1 / 2, 1 / 1);
  const wall = holedWall(8, 5, [-1.35, .55, 1.35, 2.35], painted(pt)); wall.position.set(SP.x, -1, -1.4); g.add(wall);
  const frameM = flat('#4a5470');
  for (const [w, h, x, y] of [[2.9, .14, 0, -.45], [2.9, .14, 0, 1.35], [.14, 1.94, -1.42, .45], [.14, 1.94, 1.42, .45]]) g.add(box(w, h, .16, frameM, SP.x + x, y, -1.3));
  // handrails
  const rail = flat('#f0c03a');
  g.add(rod([SP.x - 2.4, -.7, -1.25], [SP.x + 2.4, -.7, -1.25], .03, rail)); g.add(rod([SP.x - 2.4, 1.75, -1.25], [SP.x + 2.4, 1.75, -1.25], .03, rail));
  // the Earth and the stars behind the window
  const earth = new THREE.Mesh(new THREE.SphereGeometry(9, 64, 32), new THREE.MeshLambertMaterial({ map: earthTex() })); earth.position.set(SP.x + 1, -9.2, -14); earth.rotation.z = .3; g.add(earth); dyn.earth = earth;
  const atm = glow(scene, [SP.x + 1, -.4, -13], '#7ab8ff', 26, .45); atm.visible = false; sets.space_atm = atm;
  const R = rng(3), sp = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) { sp[i * 3] = SP.x - 20 + R() * 40; sp[i * 3 + 1] = -2 + R() * 22; sp[i * 3 + 2] = -24; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: .12 })); stars.layers.set(1); g.add(stars);
  // a floating scale (the same model as in the elevator)
  const fs = new THREE.Group(); g.add(fs); dyn.fscale = fs;
  fs.add(box(.34, SCALE_H, .34, flat('#f2f6f8'), 0, 0, 0));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(.33, .33), new THREE.MeshLambertMaterial({ map: scaleTopTex() })); top.rotation.x = -Math.PI / 2; top.position.y = SCALE_H / 2 + .001; fs.add(top);
  shadows(g);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#9ab4ff', '#3a3a6a', 1.3));
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.6); sun.position.set(SP.x - 6, 4, 4); sun.target.position.set(SP.x, 0, -1); L.add(sun); L.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20 }); sun.shadow.bias = -.002;
  const lamp = new THREE.PointLight('#ffd8a0', 2.4, 5, 1.3); lamp.position.set(SP.x + .6, 1.6, 1.6); L.add(lamp);
  scene.add(L);
  sets.space = { g, L, extra: [atm] };
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'cap', capBack: true, hatColor: '#2f6fd0', cloth: '#f0b83a', collar: false, height: 1.7, hair: '#3a2418', headW: 270, headH: 252, bodyW: 192, pocket: true },
  girl: { cloth: '#d8203f', collar: false, height: 1.64, headW: 262, headH: 250, bodyW: 176, figure: 'hourglass', neckline: 'sweetheart', boots: '#241a2e', longHair: '#7a2a1a', lips: '#e3104a', lashes: true, eyeshadow: '#b05ad8', blush: '#ff7f9a', earrings: '#f4c542' },
};

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const t = W;
  const keys = [
    // HOOK: he walks in with the scale -> feet on the scale -> his face as the number drops -> the floor display
    { t: 0, pos: [.45, 1.45, 5.5], look: [0, 1.15, CAR.front - .8], fov: 44, creep: .3, drift: .05 },
    { t: t('with') - .05, move: 'cut', pos: [.45, .55, .15], look: [0, .2, MAN.z], fov: 50, creep: .32, drift: .03 },
    { t: t('lost', 1) - .05, move: 'cut', pos: [.15, 1.48, .75], look: [0, 1.42, MAN.z], fov: 42, creep: .32, drift: .02 },
    { t: t('first') - .1, dur: .3, move: 'whip', pos: [.05, 1.84, .95], look: [CAR.half, 1.82, .3], fov: 34, creep: .3, drift: .01 },
    // the story: he films for his followers, steps on, reads 180
    { t: t('You') + .05, dur: .3, move: 'whip', pos: [-.5, 1.5, 1.4], look: [.08, 1.25, MAN.z], fov: 50, creep: .22, drift: .04 },
    { t: t('stands') - .1, dur: .5, pos: [.4, .9, .95], look: [0, .85, MAN.z], fov: 52, creep: .26, drift: .03 },
    { t: t('oneeighty', 1) - .1, dur: .35, pos: [.14, 1.5, .65], look: [0, 1.42, MAN.z], fov: 44, creep: .3, drift: .02 },
    // the car moves: wide enough to see the display counting down
    { t: t('The', 3) + .05, dur: .4, pos: [-.35, 1.55, 1.6], look: [.15, 1.28, -.6], fov: 58, creep: .22, drift: .03 },
    { t: t('Record') - .05, dur: .25, pos: [.08, 1.45, .6], look: [0, 1.42, MAN.z], fov: 46, creep: .3, drift: .02 },
    { t: t('Then') + .05, dur: .45, pos: [.45, .85, 1.15], look: [0, 1.22, MAN.z], fov: 52, creep: .26, drift: .03, roll: -4 },
    { t: t('jumps') - .05, dur: .2, pos: [.08, 1.46, .4], look: [0, 1.44, MAN.z], fov: 42, creep: .35, drift: .01 },
    // the explanation: side view through the (hidden) right wall, the car dims
    { t: t("Here's") + .05, move: 'cut', pos: [3.0, 1.25, MAN.z], look: [0, 1.1, MAN.z], fov: 48, creep: .12, drift: .02 },
    { t: t('It', 2) + .05, dur: .5, pos: [1.9, .62, MAN.z + .2], look: [0, .3, MAN.z], fov: 46, creep: .14, drift: .02 },
    { t: t('When', 1) + .05, dur: .5, pos: [3.0, 1.3, MAN.z], look: [0, 1.1, MAN.z], fov: 50, creep: .12, drift: .02 },
    // the analogy: the drop tower (from 'stomach' on the camera rides with the seat: see frame())
    { t: t("It's", 2) - .05, move: 'cut', pos: [TW.x + 1.5, 2.0, 9.5], look: [TW.x, 8.5, TW.z], fov: 54, creep: .22, drift: .04 },
    { t: t('stomach') - .05, move: 'cut', pos: [TW.x, 11, TW.z + 3.5], look: [TW.x, 11, TW.z], fov: 48, creep: .2 },
    // astronauts: whip pan to the station
    { t: t('that\'s') + .02, dur: .35, move: 'whip', pos: [SP.x - .3, 1.0, 3.4], look: [SP.x, 1.05, -.5], fov: 50, creep: .22, drift: .03 },
    // back home: the doors open on the hallway, he walks out (ends on him)
    { t: t('He', 2) - .05, move: 'cut', pos: [.45, 1.5, 4.8], look: [0, 1.25, CAR.front], fov: 46, creep: .24, drift: .04 },
    { t: t('Only') + .05, dur: .6, pos: [.3, 1.5, 4.5], look: [.08, 1.48, 2.3], fov: 44, creep: .28, drift: .03 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('drops', 1) - .2, .5).kick(t('brakes') + .1, .9).kick(t('jumps') + .02, .5).kick(t('push', 2) - .35, .35).kick(t('push', 3) - .35, .6);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .45) * FPS) / FPS;      // ends shortly after the last word
  const { scene } = ctx, T = W;
  scene.background = new THREE.Color('#1e2456');
  buildLift(scene); buildFair(scene); buildSpace(scene);
  cast.man = new Toon(LOOK.man, scene);
  cast.rider = new Toon({ ...LOOK.man, noLegs: true }, scene);                 // the same man in the drop tower seat (no legs: the seat hides them)
  cast.astro = new Toon(LOOK.man, scene);
  cast.girl = new Toon(LOOK.girl, scene);
  cast.girlRider = new Toon({ ...LOOK.girl, noLegs: true }, scene);
  cast.riderLegs = new SeatLegs(scene); cast.girlLegs = new SeatLegs(scene, null, LOOK.girl.boots);
  dyn.hearts = [];
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'sfxlevel', { db: 2 });
  cue(.05, 'ding', { gain: 1.2 }); cue(T('with') - .05, 'thud', { gain: .7 });
  cue(T('ten') - .05, 'whistle', { dur: .6, f0: 900, f1: 500 }); cue(T('first') - .1, 'whoosh');
  cue(T('You') + .05, 'whoosh'); cue(T('filming') + .05, 'rec', { gain: 2 }); for (let k = 0; k < 4; k++) cue(T('followers') + .1 + k * .22, 'pop', { gain: .8 });
  cue(T('stands') + .15, 'boing', { f: 140, gain: .7 }); cue(T('oneeighty', 1) + .1, 'ding');
  cue(T('starts') - .05, 'rise', { dur: .7 }); cue(T('drops', 1) - .2, 'whistle', { dur: .5, f0: 800, f1: 450 });
  cue(T('Record') + .05, 'fanfare', { dur: .9, gain: 1.0 });
  cue(T('back') - .05, 'trombone', { dur: 1.3 });
  cue(T('brakes') + .1, 'thud', { gain: 1.2 }); cue(T('jumps') + .02, 'boing', { f: 220 }); cue(T('oneninetyfive') + .1, 'buzz');
  cue(T("Here's") - .1, 'scratch');
  cue(T('push', 1) - .05, 'pop'); cue(T('push', 2) - .35, 'whistle', { dur: .5, f0: 700, f1: 420 }); cue(T('push', 3) - .35, 'thud', { gain: .8 });
  cue(T("It's", 2) - .05, 'whoosh'); cue(T('drop') - .05, 'rise', { dur: .9 });
  cue(T('stomach') + .05, 'whistle', { dur: 1.4, f0: 1400, f1: 300 }); cue(T('floats') + .05, 'gasp');
  cue(T('If') + .05, 'whistle', { dur: 2.2, f0: 1500, f1: 250 }); cue(T('zero') + .05, 'ding', { gain: 1.2 });
  cue(T("that's") - .05, 'whoosh'); cue(T('astronauts') - .05, 'shimmer');
  cue(T('He', 2) - .05, 'ding', { gain: 1.2 }); cue(T('changed') + .1, 'rimshot', { dur: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { lift: [1.01, .99, 1.0], fair: [1.0, .98, 1.02], space: [.98, .99, 1.03] };
const FACE = { lift: [1, .985, .97], fair: [1, .98, .99], space: [.985, .99, 1] };
const WARM = '#ffc888', COOL = '#d8d8f4';
function vis(name, on) { const s = sets[name]; s.g.visible = s.L.visible = on; for (const e of s.extra) e.visible = on; }

// the floor shown on the displays
function floorAt(t) {
  const T = W;
  if (t < T('first')) return ['5', ''];
  if (t < T('You')) return ['4', 'down'];
  if (t < T('starts')) return ['5', ''];
  if (t < T('lobby') + .1) { const k = ramp(t, T('starts'), T('lobby')), f = 5 - Math.floor(k * 5); return [f <= 0 ? 'L' : String(f), 'down']; }
  return ['L', ''];
}
// how far the car has dropped (explanation only: the car visibly sinks when it speeds up downward, then stops)
function carDrop(t) {
  const T = W;
  return -.12 * ramp(t, T('When', 1) + .1, T('floor', 2) + .2) + .12 * ramp(t, T('When', 2), T('more') + .1);
}
function doorsOpen(t) {
  const T = W;
  if (t < T('with')) return 1;                              // the hook: the doors stand open as he walks in
  if (t > T('He', 2) - .1) return ramp(t, T('He', 2) - .05, T('He', 2) + .45);
  return 0;
}

export function frame(t, ctx) {
  const { cam, env } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  let look = s.look.clone(), fov = s.fov;
  // the drop tower ride: the camera rides with the seat (two drops: the real ride, then the free-fall 'what if')
  const seatY = towerSeat(t);
  if (t > T('stomach') - .05 && t < T("that's") + .02) {
    const near = t < T('If') - .05 ? .9 : .95;
    cam.position.set(TW.x - .15 + s.shake[0], seatY + .7 + s.shake[1], TW.z + TW.r + 3.2 * near + .3);
    look = V(TW.x - .32, seatY + .33, TW.z + TW.r);
  }
  cam.up.set(0, 1, 0); cam.lookAt(look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = fov; cam.updateProjectionMatrix();
  const where = cam.position.x < 30 ? 'lift' : cam.position.x < 90 ? 'fair' : 'space';
  vis('lift', where === 'lift'); vis('fair', where === 'fair'); vis('space', where === 'space');
  const A = (w, n) => T(w, n) - 2 / FPS;
  const tint = FACE[where].map((v, i) => v / GRADE[where][i]);
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  cast.man.hide(); cast.rider.hide(); cast.astro.hide(); cast.girl.hide(); cast.girlRider.hide(); cast.riderLegs.hide(); cast.girlLegs.hide();
  const lb = Math.round(reading(t));
  dyn.proj = null;
  // the explanation: the car dims, a spot stays on him, the right wall goes so we see him from the side
  const ex = ramp(t, T("Here's") - .1, T("Here's") + .3) * (1 - ramp(t, T("It's", 2) - .1, T("It's", 2) + .1));
  if (where === 'lift') {
    const [fl, ar] = floorAt(t); drawDisplay(dyn.dispHall, fl, ar); drawDisplay(dyn.dispCar, fl, ar); drawLcd(dyn.lcd, lb);
    const od = doorsOpen(t); dyn.doors[0].position.x = -.28 - .56 * od; dyn.doors[1].position.x = .28 + .56 * od;
    dyn.rightWall.visible = ex < .5;
    const inside = t > T('with') + .3 && t < T('He', 2) - .1; dyn.hall.visible = !inside;
    const dy = carDrop(t); dyn.car.position.y = dy;
    dyn.hemiLift.intensity = lerpN(1.5, .7, ex); dyn.carKey.intensity = lerpN(6.0, 1.4, ex); dyn.spot.intensity = 7 * ex;
    dyn.sconces.forEach(l => l.intensity = inside ? 0 : 3.2 * (1 - ex));
    // ---- where he is: walking in (hook), on the scale (story), walking out (end)
    let mx = MAN.x, mz = MAN.z, onScale = true, walk = 0, carry = false;
    if (t < T('with')) { const k = ramp(t, 0, T('with') - .05); mx = lerpN(-.3, MAN.x, k); mz = lerpN(CAR.front + 1.9, MAN.z + .02, k); onScale = false; walk = 1 - k * .3; carry = true; }
    else if (t < T('with') + .35) onScale = false;                                             // the scale goes down, he steps on
    else if (t > T('He', 1) - .1 && t < T('stands') + .25) onScale = t > T('stands');              // the story: steps on again
    if (t > T('He', 2) - .1) { const k = ramp(t, T('He', 2) + .2, T('Only') + .4); mx = lerpN(MAN.x, .15, k); mz = lerpN(MAN.z, CAR.front + 1.35, k); onScale = false; walk = k > 0 && k < 1 ? 1 : 0; carry = true; }
    const bob = walk ? -Math.abs(Math.sin(t * 9)) * 10 : 0;
    // the scale: under his feet, or under his arm
    const sc = dyn.scale;
    if (carry) sc.visible = false; else { sc.visible = true; sc.position.set(MAN.x, 0, MAN.z); }
    // ---- his acting
    const talk1 = false, talk2 = t > A('"Record') - .05 && t < T('baby') + .45, talk = talk1 || talk2;
    let expr = 'smug', lookX = 0, lookY = 0;
    if (t < T('with')) { expr = 'smug'; lookX = .4; }
    else if (t < T('lost', 1)) { expr = 'focused'; lookY = .7; }
    else if (t < T('first')) { expr = 'surprised'; lookY = .3; }
    else if (t < A('followers')) { expr = 'smile'; lookX = .55; lookY = .2; }
    else if (t < A('stands')) { expr = 'grin'; lookX = .55; }
    else if (t < A('oneeighty', 1)) { expr = 'focused'; lookY = .6; }
    else if (talk1) { expr = 'smug'; lookX = .3; }
    else if (t < A('drops', 1)) { expr = 'focused'; lookY = .5; }
    else if (t < A('"Record')) { expr = 'surprised'; lookY = .4; }
    else if (talk2 || t < A('back')) { expr = 'grin'; }
    else if (t < A('brakes')) { expr = 'worried'; lookY = .4; }
    else if (t < A('jumps')) { expr = 'worried'; }
    else if (t < A("Here's")) { expr = 'angry'; lookY = .5; }
    else if (t < A('He', 2)) { expr = ex > .5 ? 'focused' : 'neutral'; lookX = .4; }
    else if (t < A('Only')) { expr = 'smug'; }
    else expr = 'proud';
    // the explanation: he faces the camera's side (side view): look toward +x
    if (ex > .5) lookX = .7;
    // arms: phone up filming (right hand), the left free; a cheer on "Record diet"; the scale under the left arm when walking
    const cheer = talk2 || (t > T('baby') && t < T('Two') + .1);
    let armL = [16, 10], armR = [102, -26], propR = 'phone';
    if (carry) armL = [38, -96];
    if (t < T('with')) { armR = [18, 10]; propR = null; }                                           // the hook: phone away, so the girl's face is clear
    if (cheer) { armL = [160, 10]; armR = [152, 18]; }
    if (t > T('Here\'s') - .1 && t < T('He', 2)) { armR = [16, 10]; propR = null; }                 // the explanation: hands down
    if (t > T('Only') + .2) { armR = [20, 10]; propR = null; armL = carry ? [38, -96] : [16, 10]; }
    const M = cast.man; M.show();
    const footY = (onScale ? SCALE_H : 0) + dy;
    M.place(mx, footY, mz, cam, tint);
    M.draw({ expr, look: lookX, lookY, mouth: talk ? flap(env, t) : 0, brow: talk ? .5 : 0, armL, armR, propR, rec: t > T('filming'), phoneTilt: .2, bob,
      flush: t > T('jumps') && t < T("Here's") ? .5 : 0, sweat: t > T('back') && t < T("Here's") ? .8 : 0,
      blink: bl(1, A('lost', 1), A('first'), A('followers'), A('drops', 1), A('back'), A('jumps'), A("Here's")),
      lit: ex > .5 ? 1 : -1, shade: ex > .5 ? '#c8c8ec' : COOL, rim: { color: WARM, a: .35 + .2 * ex } });
    M.castFrom(where === 'lift' && mz > CAR.front ? dyn.sconces[1].position : dyn.carKey.position);
    // the carried scale sits in his left hand
    if (carry) { const h = M.hand(-1); if (h) { sc.visible = true; sc.position.set(h.x - .02, h.y - .12, h.z + .04); sc.rotation.set(0, 0, -1.25); } } else sc.rotation.set(0, 0, 0);
    // the hook: a glamorous girl walks out of the car as he walks in; she glances back at him with a wink
    if (t < T('with') + .05) {
      const k = ramp(t, .45, T('with') + .1), walking = k > 0 && k < 1, G = cast.girl; G.show();   // she stands inside, sees him coming, then walks out past him
      const gx = lerpN(.25, 1.25, k), gz = lerpN(CAR.front - .45, CAR.front + 2.4, k);
      G.place(gx, 0, gz, cam, tint);
      G.draw({ expr: 'smug', lid: .08, look: -.7, lookY: .1, bob: walking ? -Math.abs(Math.sin(t * 9 + 1)) * 10 : 0,
        armL: [14 + (walking ? 10 * Math.sin(t * 9) : 0), 10], armR: [100, -150], blink: bl(7), lit: -1, shade: COOL, rim: { color: WARM, a: .35 } });
      G.castFrom(dyn.sconces[1].position);
    }
    // anchors for the 2D overlay (projected): his feet on the scale, his chest, his phone
    cam.updateMatrixWorld(); const P = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * ctx.W, (1 - p.y) / 2 * ctx.H]; };
    dyn.proj = { feet: P(V(mx, footY + .02, mz)), chest: P(V(mx, footY + 1.15, mz)), head: P(V(mx, footY + 1.55, mz)), phone: M.hand(1) ? P(M.hand(1)) : null };
  } else if (where === 'fair') {
    dyn.ring.position.y = seatY;
    const sp = V(TW.x, seatY, TW.z + TW.r);
    dyn.pink.position.set(TW.x - 1.4, seatY + .8, TW.z + 2.2); dyn.cyan.position.set(TW.x + 1.6, seatY - .2, TW.z + 2); dyn.fairKey.position.set(TW.x + .2, seatY + 1.3, TW.z + 2.4);
    dyn.fw.rotation.z = t * .12;
    const fall = towerFalling(t), free = t > T('If') && t < T("that's");
    const R = cast.rider; R.show();
    const lift = free ? .06 + .02 * Math.sin(t * 7) : fall * .03;
    R.place(sp.x, sp.y - .12 - (1000 - 640) * R.px + lift, sp.z + .05, cam, tint);
    const floaty = Math.max(fall, free ? 1 : 0);
    R.draw({ noLegs: true, pivot: 640, expr: t < T('stomach') ? 'grin' : free ? 'surprised' : fall > .5 ? 'surprised' : 'laugh', look: t < T('stomach') ? -.6 : 0, lookY: -.1,
      armL: floaty > .3 ? [150 + 10 * Math.sin(t * 6), 30] : [40, -60], armR: floaty > .3 ? [145 + 10 * Math.sin(t * 6 + 1), 30] : [40, -60],
      bob: floaty > .3 ? -6 * Math.sin(t * 8) : 0, sweat: free ? .6 : 0,
      blink: bl(4, A('stomach'), A('If')), lit: 1, shade: '#d0c8f0', rim: { color: '#ff8ac8', a: .4 } });
    R.shadow.visible = false;
    cast.riderLegs.set(V(sp.x, sp.y - .14 + lift, sp.z + .12), floaty, Math.sin(t * 7) * floaty, tint);
    // the girl in the next seat (one seat round the ring, toward the camera's left); she loves the drop
    { const a = Math.PI / 2 + TAU / 8, gp = V(TW.x + Math.cos(a) * TW.r, seatY, TW.z + Math.sin(a) * TW.r), G = cast.girlRider; G.show();
      G.place(gp.x, gp.y - .12 - (1000 - 640) * G.px + lift, gp.z + .05, cam, tint);
      G.draw({ noLegs: true, pivot: 640, expr: 'smug', lid: .08, look: .5, lookY: -.1,                 // she never laughs: the same cool look, even in the drop
        hairUp: floaty > .3 ? .12 + .04 * Math.sin(t * 8) : 0, hairT: t,
        armL: [40, -60], armR: floaty > .3 ? [150, -150] : [40, -60],                                  // one hand smoothing her hair as it lifts
        blink: bl(8, A('stomach')), lit: 1, shade: '#d0c8f0', rim: { color: '#ff8ac8', a: .4 } });
      G.shadow.visible = false;
      const ga = Math.PI / 2 + TAU / 8, nrm = V(Math.cos(ga), 0, Math.sin(ga));
      cast.girlLegs.set(V(gp.x, gp.y - .14 + lift, gp.z).add(nrm.clone().multiplyScalar(.12)), floaty * .6, Math.sin(t * 6 + 1) * floaty * .5, tint); }
    // the 2D overlay: the stomach that floats, the scale on his lap reads zero in free fall
    cam.updateMatrixWorld(); const P = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * ctx.W, (1 - p.y) / 2 * ctx.H]; };
    dyn.proj = { chest: P(V(sp.x, sp.y + .3, sp.z + .1)), head: P(V(sp.x, sp.y + .85, sp.z + .1)) };
  } else {
    // ---- SPACE: he floats and turns slowly, the scale tumbles beside him
    sets.space_atm.visible = true;
    const k = t - T("that's");
    const A2 = cast.astro; A2.show();
    A2.place(SP.x + .05, .1 + .06 * Math.sin(k * 2.4), -.1, cam, tint);
    A2.draw({ expr: 'grin', look: .3, lookY: -.2, lean: -12 + k * 14, armL: [118, 34], armR: [124, 30], bob: 0,
      blink: bl(5), lit: -1, shade: '#c8d0ff', rim: { color: '#ffe2b0', a: .45 } });
    A2.shadow.visible = false;
    dyn.fscale.position.set(SP.x + .6, 1.15 + .05 * Math.sin(k * 2), .1); dyn.fscale.rotation.set(.6 + k * .5, k * .7, .3 + k * .3);
    dyn.earth.rotation.y = k * .02;
  }
  // ---- look (lens, grade) per beat
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  let L;
  if (where === 'lift') {
    const close = t > T('lost', 1) && t < T('You');
    L = close ? focusOn(V(0, 1.35, MAN.z), 4, 1.2) : focusOn(V(0, 1.0, MAN.z), 2.5, 3);
    Object.assign(L, { sat: 1.22, lift: [.1, .09, .16], gamma: .8 + .08 * ex, bloom: .9, vignette: .1 + .14 * ex, contrast: 1.0 + .03 * ex });
  } else if (where === 'fair') L = { ...focusOn(V(TW.x, seatY + .2, TW.z + TW.r), 3, 6), sat: 1.26, lift: [.1, .08, .18], gamma: .82, bloom: 1.1, vignette: .14, contrast: 1.0 };
  else L = { ...focusOn(V(SP.x, .4, 0), 2, 6), sat: 1.2, lift: [.09, .09, .17], gamma: .82, bloom: 1.0, vignette: .14, contrast: 1.02 };
  L.tint = GRADE[where];
  L.blur = s.moving > .15 ? 16 : 0;
  dyn.lb = lb; dyn.where = where;
  return L;
}

// the drop tower: the seat waits at the top, drops on "stomach ... falls away", then (the free-fall 'what if') again
function towerSeat(t) {
  const T = W;
  if (t < T('stomach') - .2) return TW.top - .4 + .4 * ramp(t, T('drop') - .2, T('fair') + .2);
  if (t < T('If') - .05) { const u = Math.max(0, t - T('stomach') + .05), d = Math.min(TW.top - 2.4, 4.2 * u * u); return TW.top - d; }
  const u = Math.max(0, t - T('If') - .1), d = Math.min(TW.top + 2 - 2.4, 2.1 * u * u); return TW.top + 2 - d;
}
function towerFalling(t) { const T = W; return t > T('stomach') && t < T('away', 2) + .3 ? 1 : 0; }

// ---------------------------------------------------------------- 2D OVERLAYS (inside the safe area: x 8–84 %, y 10–64 %)
function arrow(g, x0, y0, x1, y1, w, color, label, lx, ly, fs) {
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), hw = w * 1.9, hl = Math.min(len * .5, w * 2.2);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(len - hl, -w / 2); g.lineTo(len - hl, -hw / 2); g.lineTo(len, 0); g.lineTo(len - hl, hw / 2); g.lineTo(len - hl, w / 2); g.lineTo(0, w / 2); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = w * .45; g.strokeStyle = PLUM; g.stroke(); g.fillStyle = color; g.fill();
  g.restore();
  if (label) { g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .22; g.strokeStyle = PLUM; g.strokeText(label, lx, ly); g.fillStyle = '#ffffff'; g.fillText(label, lx, ly); }
}
function heart(g, x, y, s, color) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(0, .35); g.bezierCurveTo(-.9, -.25, -.45, -.95, 0, -.45); g.bezierCurveTo(.45, -.95, .9, -.25, 0, .35); g.closePath();
  g.lineWidth = .14; g.strokeStyle = PLUM; g.stroke(); g.fillStyle = color; g.fill(); g.restore();
}
export function overlay(g, t, ctx) {
  const T = W, { W: w, H: h } = ctx, P = dyn.proj;
  // ---- the scale readout: a phone-screen card at the top of the frame (lb spoken, kg in brackets on screen)
  const showRead = Math.max(
    ramp(t, T('lost', 1) - .05, T('lost', 1) + .1) * (1 - ramp(t, T('You') - .05, T('You') + .05)),
    ramp(t, T('oneeighty', 1) - .1, T('oneeighty', 1) + .05) * (1 - ramp(t, T('oneninetyfive') + .45, T('oneninetyfive') + .6)),
    ramp(t, T('A', 2) - .1, T('A', 2) + .1) * (1 - ramp(t, T("It's", 2) - .15, T("It's", 2))),
    ramp(t, T('read') - .2, T('read')) * (1 - ramp(t, T('He', 2) - .1, T('He', 2))),
    ramp(t, T('He', 2) + .1, T('He', 2) + .3));
  if (showRead > .01) {
    const lb = dyn.lb, base = 180, d = lb - base;
    const col = lb === 0 ? '#7ad8ff' : d < -1 ? '#7dffb0' : d > 1 ? '#ff8a80' : '#ffffff';
    const cx = w * .46, cy = h * .145, cw = w * .64, ch = h * .1;
    const pop = 1 + .06 * Math.max(0, 1 - Math.abs(t - (T('oneeighty', 1))) * 4);
    g.save(); g.globalAlpha = showRead; g.translate(cx, cy); g.scale(pop, pop);
    g.fillStyle = 'rgba(30,26,52,.88)'; g.strokeStyle = PLUM; g.lineWidth = w * .012; g.beginPath(); g.roundRect(-cw / 2, -ch / 2, cw, ch, w * .04); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = w * .004; g.beginPath(); g.roundRect(-cw / 2 + w * .015, -ch / 2 + w * .015, cw - w * .03, ch - w * .03, w * .03); g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = col; g.font = `400 ${ch * .62}px ${FONT}`; g.fillText(`${lb} lb`, cw * .12, ch * .04);
    g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `400 ${ch * .3}px ${FONT}`; g.fillText(`(${KG(lb)} kg)`, cw * .15, ch * .08);
    if (Math.abs(d) > 1 && lb !== 0) { g.fillStyle = col; g.beginPath(); const ax = -cw * .43, s = ch * .15; if (d < 0) { g.moveTo(ax - s, -s * .5); g.lineTo(ax + s, -s * .5); g.lineTo(ax, s); } else { g.moveTo(ax - s, s * .5); g.lineTo(ax + s, s * .5); g.lineTo(ax, -s); } g.closePath(); g.fill(); }
    g.restore();
  }
  // ---- REC frame while he films for his followers
  const rec = ramp(t, T('filming') - .05, T('filming') + .15) * (1 - ramp(t, T('stands') - .1, T('stands') + .1));
  if (rec > .01) {
    g.save(); g.globalAlpha = rec; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = w * .006; const m = w * .1, top = h * .13, bot = h * .62, L = w * .07;
    for (const [x, y, sx, sy] of [[m, top, 1, 1], [w * .84, top, -1, 1], [m, bot, 1, -1], [w * .84, bot, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); }
    g.fillStyle = Math.floor(t * 2) % 2 ? '#ff4a4a' : 'rgba(255,74,74,.35)'; g.beginPath(); g.arc(m + w * .05, top + w * .05, w * .018, 0, TAU); g.fill();
    g.font = `400 ${w * .045}px ${FONT}`; g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText('LIVE', m + w * .085, top + w * .052);
    g.restore();
  }
  // ---- likes floating up from the phone on "followers"
  const hs = T('followers');
  if (t > hs - .05 && t < hs + 1.9 && P && P.phone) {
    for (let k = 0; k < 6; k++) {
      const t0 = hs + k * .18, u = (t - t0) / 1.2; if (u < 0 || u > 1) continue;
      const x = Math.min(w * .8, Math.max(w * .12, P.phone[0] + Math.sin(k * 2.1 + u * 4) * w * .05)), y = Math.max(h * .12, P.phone[1] - u * h * .22);
      g.save(); g.globalAlpha = Math.min(1, (1 - u) * 2); heart(g, x, y, w * (.035 + .012 * (k % 3)), ['#ff5a7a', '#ff8ab0', '#ffb04a'][k % 3]); g.restore();
    }
  }
  // ---- "WHY?" over the dead beat after 195, until the car dims
  const wa = T('oneninetyfive') + .25, wb = T("Here's") + .05;
  if (t > wa && t < wb + .2) {
    const k = Math.min(1, (t - wa) / .2), out2 = 1 - ramp(t, wb, wb + .2);
    const sc = (k < 1 ? .3 + .95 * S(k) + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - wa) * 9)) * (1 + .25 * (1 - out2));
    g.save(); g.globalAlpha = Math.min(1, k * 2) * out2; g.translate(w * .46, h * .4); g.rotate((-6 + 3 * Math.sin((t - wa) * 7)) * DEG); g.scale(sc, sc);
    g.font = `400 ${w * .2}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = w * .03; g.strokeStyle = PLUM; g.strokeText('WHY?', 0, 0);
    const gr = g.createLinearGradient(0, -w * .1, 0, w * .1); gr.addColorStop(0, '#fff7a8'); gr.addColorStop(1, '#ffb33a'); g.fillStyle = gr; g.fillText('WHY?', 0, 0);
    g.restore();
  }
  // ---- the explanation: the PUSH arrow into the scale and the car's arrow
  const ex = ramp(t, T('push', 1) - .1, T('push', 1) + .2) * (1 - ramp(t, T("It's", 2) - .15, T("It's", 2)));
  if (ex > .01 && P && dyn.where === 'lift') {
    const k = lerpN(1, .55, ramp(t, T('push', 2) - .45, T('push', 2) - .05)) * lerpN(1, 2.2, ramp(t, T('push', 3) - .45, T('push', 3) - .05));
    const [fx, fy] = P.feet, len = h * .075 * k, aw = w * .035;
    g.save(); g.globalAlpha = ex;
    arrow(g, fx, fy - len - h * .02, fx, fy - h * .005, aw, '#ffb347', 'PUSH', Math.max(w * .14, fx - w * .19), fy - len * .6 - h * .02, w * .06);
    // the car's motion: down while it speeds up, up (the brake) while it slows down
    const acc = ramp(t, T('When', 1) - .05, T('When', 1) + .2) * (1 - ramp(t, T('When', 2) - .2, T('When', 2)));
    const brk = ramp(t, T('When', 2) - .05, T('When', 2) + .2);
    const ax = Math.min(w * .78, fx + w * .28), ay = h * .36, al = h * .1;
    if (acc > .01) { g.globalAlpha = ex * acc; arrow(g, ax, ay - al / 2, ax, ay + al / 2, aw * 1.1, '#6ad8ff', 'SPEEDING UP', ax - w * .02, ay - al / 2 - h * .035, w * .05); }
    if (brk > .01) { g.globalAlpha = ex * brk; arrow(g, ax, ay + al / 2, ax, ay - al / 2, aw * 1.1, '#ff6a6a', 'BRAKING', ax - w * .02, ay - al / 2 - h * .035, w * .05); }
    g.restore();
  }
  // ---- the drop tower: his stomach floats up out of his chest (a cartoon stomach with a worried face)
  const st = ramp(t, T('floats') - .1, T('floats') + .1) * (1 - ramp(t, T('away', 2) + .2, T('away', 2) + .4));
  if (st > .01 && P && dyn.where === 'fair') {
    const u = ramp(t, T('floats') - .1, T('away', 2) + .3), x = P.chest[0] + w * .02, y = P.chest[1] - u * h * .12;
    g.save(); g.globalAlpha = st; g.translate(x, y); g.rotate(Math.sin(t * 6) * .2);
    const s = w * .07; g.lineWidth = s * .14; g.strokeStyle = PLUM; g.fillStyle = '#ff9ab0';
    g.beginPath(); g.moveTo(-s * .2, -s * .9); g.bezierCurveTo(-s * 1.2, -s * .7, -s * 1.1, s * .9, s * .1, s * .7); g.bezierCurveTo(s * 1.0, s * .55, s * .9, -s * .3, s * .25, -s * .2); g.bezierCurveTo(s * .05, -s * .2, s * .05, -s * .6, s * .15, -s * 1.0); g.stroke(); g.fill();
    g.fillStyle = PLUM; for (const dx of [-.35, .1]) { g.beginPath(); g.arc(dx * s, s * .1, s * .09, 0, TAU); g.fill(); }
    g.beginPath(); g.ellipse(-.12 * s, s * .38, s * .1, s * .14, 0, 0, TAU); g.fill();
    g.restore();
  }
}
