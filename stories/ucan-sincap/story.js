// Kanatsız Uçan Sincap (F06, 2026 version): a flying squirrel turns a fall into a glide (about 2 ft forward per foot down).
// Sets: YARD (x ≈ 0: a suburban backyard at dusk, two oaks ~9 m apart, string lights between them, the house behind),
//       PEAK (x ≈ 120: a snowy mountain ridge where a wingsuit flyer glides, the squirrel flying alongside).
// Every visual event is pinned to a word (W('word', n)).
// Light (style rule: the source is in the picture, warm against cool, real shadows):
//   yard  warm string-light bulbs between the trees (the key), a cool moon (rim and shadows), the house windows behind;
//         for the explanation the bulbs dim and a warm spot follows the squirrel (the second light mood)
//   peak  a low warm sun from the left, a cold blue sky
// Quality rules: whole faces in frame, overlays in the safe area (x 8–84 %, y 10–64 %), ends on the characters.
import * as THREE from 'three';
import { flat, rng, shade } from '/engine/src/paint.js';
import { Toon, PLUM, blinkAt, flap } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';

export const NAME = 'ucan-sincap';
export const FPS = 30;
export let DUR = 40;
export const CUES = [];
export const KANAL = 'valuable-minds';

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
    if (/Box|Cylinder|Cone|Sphere|Dodeca|Icosa/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rod(a, b, r0, r1, mat, seg = 12) {
  const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), seg), mat);
  m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

// ---------------------------------------------------------------- TEXTURES
function barkTex() {                 // warm brown bark: vertical ridges and darker cracks
  const t = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#a07450'; g.fillRect(0, 0, w, h); const R = rng(4);
    for (let i = 0; i < 26; i++) { const x = R() * w; g.strokeStyle = R() > .5 ? '#7a5236' : '#b8865c'; g.lineWidth = 3 + R() * 7; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * .03 + i) * 8, y); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(40,22,14,.35)'; g.beginPath(); g.ellipse(R() * w, R() * h, 3 + R() * 6, 10 + R() * 20, 0, 0, TAU); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); return t;
}
function grassTex() {                // dusk lawn: blue-green with mown stripes and tufts
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3f6a4a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; g.fillRect(0, i * 64, w, 64); }
    const R = rng(7); g.strokeStyle = '#558a5c'; g.lineWidth = 2;
    for (let i = 0; i < 900; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 4, y - 6 - R() * 6); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t;
}
function skyTex(top, mid, bot) {     // a vertical gradient for the sky dome
  return canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(.55, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
function sirdingTex() {              // the house: white clapboard siding
  const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8b0a4'; g.lineWidth = 3; for (let y = 16; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return t;
}

// ---------------------------------------------------------------- YARD (x ≈ 0)
const TA = { x: -4.5, z: -2.0 }, TB = { x: 4.5, z: -2.4 };
const BR_A = 6.2;                                   // the top of branch A, where the two squirrels stand
const HERO0 = V(-3.0, BR_A, TA.z - .02), DOUBT0 = V(-3.62, BR_A, TA.z - .02);
const LAND = V(TB.x - .66, 0, TB.z + .05);          // on the far trunk: 2 forward for every 1 down
LAND.y = BR_A - (LAND.x - HERO0.x) / 2;
const BR_B = 4.05;                                  // branch B (the ending)
function tree(g, x, z, seed, branchDir, branchY, branchLen) {
  const bark = new THREE.MeshLambertMaterial({ map: barkTex() });
  g.add(rod([x, 0, z], [x + .1, 9.5, z], .62, .4, bark, 18));
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + seed; g.add(rod([x, .05, z], [x + Math.cos(a) * 1.1, -.15, z + Math.sin(a) * 1.1], .3, .08, bark, 8)); }   // roots
  // the branch the squirrels use, thick at the trunk
  g.add(rod([x + branchDir * .3, branchY - .3, z], [x + branchDir * branchLen, branchY - .12, z], .24, .13, bark, 12));
  g.add(rod([x + branchDir * branchLen * .7, branchY - .12, z], [x + branchDir * (branchLen + .5), branchY + .45, z + .2], .06, .03, bark, 8));
  // leaves: soft dark clumps high up and a few low ones framing the branch
  const R = rng(seed * 100), cols = ['#2f5a44', '#3a6a4c', '#264a3a', '#447a52'];
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + R() * 1.0, 1), flat(cols[i % 4], { flatShading: true }));
    m.position.set(x + (R() - .5) * 5, 8.4 + R() * 3.2, z + (R() - .7) * 3.5); g.add(m);
  }
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.55 + R() * .3, 1), flat(cols[(i + 1) % 4], { flatShading: true })); m.position.set(x + branchDir * (branchLen + .3 + R() * .6), branchY + .9 + R() * .6, z - .5 - R() * .6); g.add(m); }
}
function buildYard(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({ map: grassTex() })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -10); g.add(ground);
  tree(g, TA.x, TA.z, 1.3, 1, BR_A, 2.05);
  tree(g, TB.x, TB.z, 2.7, -1, BR_B, 2.0);
  // the house behind: white siding, a dark roof, warm windows, a porch light
  const hx = 1.5, hz = -22;
  g.add(box(16, 6, 6, new THREE.MeshLambertMaterial({ map: sirdingTex() }), hx, 3, hz));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(.01, 5.2, 3.2, 4, 1), flat('#3a3448')); roof.scale.set(2.3, 1, .9); roof.rotation.y = Math.PI / 4; roof.position.set(hx, 7.6, hz); g.add(roof);
  for (const [x, y] of [[-4.5, 1.9], [-1.2, 1.9], [4.2, 1.9], [7.2, 1.9], [-4.5, 4.4], [-1.2, 4.4], [4.2, 4.4], [7.2, 4.4]]) {
    g.add(box(1.5, 1.6, .1, new THREE.MeshBasicMaterial({ color: HDR(1.35, 1.0, .58) }), hx + x, y, hz + 3.02));
    g.add(box(1.7, .12, .14, flat('#f4f0e8'), hx + x, y - .86, hz + 3.06)); g.add(box(.1, 1.6, .12, flat('#f4f0e8'), hx + x, y, hz + 3.06));
  }
  g.add(box(1.3, 2.4, .1, flat('#4a3a5a'), hx + 1.5, 1.2, hz + 3.03));
  const porch = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(4, 3, 1.6) })); porch.position.set(hx + 2.5, 2.6, hz + 3.15); g.add(porch);
  // a white picket fence across the yard
  for (let x = -14; x <= 14; x += .5) g.add(box(.12, 1.2 + (x * 2 % 2 ? 0 : .08), .05, flat('#ece6da'), x, .6, -9));
  g.add(box(28.5, .1, .06, flat('#ece6da'), 0, .9, -9.05)); g.add(box(28.5, .1, .06, flat('#ece6da'), 0, .35, -9.05));
  // the string lights: a drooping wire between the trees with warm bulbs (the key light of the yard)
  const wire = []; const NB = 22;
  for (let i = 0; i <= NB; i++) { const k = i / NB, x = lerpN(TA.x + .4, TB.x - .4, k), y = 5.3 - Math.sin(Math.PI * k) * 1.1, z = lerpN(TA.z - .7, TB.z - .7, k); wire.push(V(x, y, z)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 60, .012, 5), new THREE.MeshBasicMaterial({ color: '#2a2230' })));
  dyn.bulbMat = new THREE.MeshBasicMaterial({ color: HDR(3.4, 2.4, 1.1) });
  for (let i = 1; i < NB; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), dyn.bulbMat); b.position.copy(wire[i]).add(V(0, -.09, 0)); b.userData.noShadow = true; g.add(b); }
  // the moon and a few stars
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ color: HDR(2.2, 2.1, 1.8) })); moon.position.set(-6, 15, -40); g.add(moon); dyn.moon = moon;
  const R = rng(5), sp = new Float32Array(400 * 3);
  for (let i = 0; i < 400; i++) { sp[i * 3] = (R() - .5) * 140; sp[i * 3 + 1] = 14 + R() * 40; sp[i * 3 + 2] = -50 - R() * 10; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff4d8', size: .2 })); stars.layers.set(1); g.add(stars);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex('#1a2058', '#3a4a8e', '#e08a6a'), side: THREE.BackSide, fog: false })); g.add(sky);
  shadows(g); sky.castShadow = sky.receiveShadow = false; moon.castShadow = false;
  // lights
  const L = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#8ea2ff', '#2a3a34', 1.3); L.add(hemi); dyn.hemi = hemi;
  const moonL = new THREE.DirectionalLight('#b8c8ff', 1.1); moonL.position.set(-8, 18, -10); moonL.target.position.set(0, 3, -2); L.add(moonL, moonL.target);
  moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -12, right: 12, top: 12, bottom: -4, near: 1, far: 50 }); moonL.shadow.bias = -.0006; dyn.moonL = moonL;
  dyn.keys = [];
  for (const k of [.22, .5, .78]) { const p = wire[Math.round(k * NB)]; const l = new THREE.PointLight('#ffc27a', 5, 9, 1.2); l.position.copy(p).add(V(0, -.2, .6)); L.add(l); dyn.keys.push(l); }
  const spot = new THREE.PointLight('#ffd29a', 0, 5, 1.3); L.add(spot); dyn.spot = spot;
  dyn.lanterns = [];
  for (const [x, y, z] of [[TA.x + 1.0, BR_A - .55, TA.z + .55], [TB.x - 1.2, BR_B - .55, TB.z + .55]]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .45, 4), flat('#2a2230')); wire.position.set(x, y + .4, z - .1); g.add(wire);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .18, 6), flat('#2a2230')); cage.position.set(x, y + .12, z); g.add(cage);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .2, 10), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.2, 1.0) })); glass.position.set(x, y - .04, z); glass.userData.noShadow = true; g.add(glass);
    const l = new THREE.PointLight('#ffc070', 4.5, 5, 1.2); l.position.set(x, y - .04, z + .15); L.add(l); dyn.lanterns.push(l);
  }
  scene.add(L);
  sets.yard = { g, L };
}

// ---------------------------------------------------------------- PEAK (x ≈ 120): a snowy ridge, a wingsuit flyer
const PK = { x: 120 };
function buildPeak(scene) {
  const g = new THREE.Group(); scene.add(g);
  const R = rng(11);
  const rock = c => flat(c, { flatShading: true });
  for (let i = 0; i < 9; i++) {      // big low-poly mountains, snow caps
    const x = PK.x - 40 + i * 10 + (R() - .5) * 4, z = -30 - R() * 25, h = 18 + R() * 16, r = 9 + R() * 6;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 3), rock(['#8a92b6', '#7a82a6', '#9a9ac0'][i % 3])); m.position.set(x, h / 2 - 8, z); m.rotation.y = R() * TAU; g.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * .36, h * .36, 7, 1), rock('#f2f4fa')); cap.position.set(x, h - 8 - h * .18 + .05, z); cap.rotation.y = m.rotation.y; g.add(cap);
  }
  // the cliff he jumped from, on the left
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 40, 7, 4), rock('#7a7896')); cliff.position.set(PK.x - 14, -8, -10); g.add(cliff);
  const snow = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, .6, 7), rock('#f2f4fa')); snow.position.set(PK.x - 14, 12.2, -10); g.add(snow);
  // a valley floor far below and clouds
  const vf = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), flat('#3a5a5a')); vf.rotation.x = -Math.PI / 2; vf.position.set(PK.x, -30, -30); vf.material.color.set('#6a9a8a'); g.add(vf);
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + R() * 3, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92 })); c.position.set(PK.x - 40 + R() * 80, -2 + R() * 8, -38 - R() * 15); c.scale.set(2.2, .55, 1); g.add(c); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex('#2a5ad0', '#7ab0f0', '#ffd8b0'), side: THREE.BackSide, fog: false })); sky.position.x = PK.x; g.add(sky);
  shadows(g); sky.castShadow = false;
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#d0e0ff', '#7a7a9a', 2.2));
  const sun = new THREE.DirectionalLight('#ffd9a8', 2.2); sun.position.set(PK.x - 20, 20, 10); sun.target.position.set(PK.x, 0, 0); L.add(sun, sun.target);
  scene.add(L);
  sets.peak = { g, L };
}

// ---------------------------------------------------------------- LOOKS
export const LOOK = {
  hero: { cloth: '#a8896e', collar: false, height: .85, headW: 284, headH: 262, bodyW: 172, ears: '#a8896e', tail: '#9c7c62', belly: '#f6ecd8', membrane: '#c4a486', snout: true },
  doubt: { cloth: '#c4743e', collar: false, height: .85, headW: 284, headH: 262, bodyW: 176, ears: '#c4743e', tail: '#b86636', belly: '#f8e8d0', membrane: '#d49468', snout: true },
  flyer: { cloth: '#e8452c', collar: false, height: 1.7, headW: 268, headH: 250, bodyW: 184, hat: 'band', hatColor: '#2a2a3a', membrane: '#ff7a3c' },
};

// ---------------------------------------------------------------- THE GLIDE (hero's path, a function of time)
// u = 0 on branch A .. 1 on trunk B. The fall is bent sideways: 2 forward for every 1 down.
function pathPt(u) { const x = lerpN(HERO0.x, LAND.x, u), y = BR_A - (x - HERO0.x) / 2 + .55 * Math.sin(Math.PI * Math.min(1, u / .14)) * (u < .14 ? 1 : 0), z = lerpN(HERO0.z, LAND.z, u) + .35 * Math.sin(Math.PI * u); return V(x, y, z); }
function knots(t, ks) { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [a, va] = ks[i - 1], [b, vb] = ks[i]; return lerpN(va, vb, (t - a) / (b - a)); } return ks[ks.length - 1][1]; }
function hero(t) {
  const T = W;
  if (t < T('Two') - .05) {                                   // the hook: the whole glide, branch to trunk, in 3 seconds
    const u = S(Math.min(1, Math.max(0, (t - .15) / (T('backyard') + .05 - .15))));
    return { p: pathPt(u), spread: ramp(t, .15, .45) * (1 - ramp(t, T('backyard') - .1, T('backyard') + .15) * .45), u, landed: u >= 1, lean: 8 * Math.sin(t * 2) };
  }
  if (t < T('jumps') - .05) return { p: HERO0.clone(), spread: 0, u: 0, perch: true };
  if (t < T('Here\'s') - .15) {                               // the story: jump, open up, glide, steer, land
    const u = knots(t, [[T('jumps') - .05, 0], [T('spreads'), .08], [T('Instead'), .4], [T('glides'), .55], [T('steers'), .72], [T('lands') + .12, 1]]);
    const lean = 16 * Math.sin(Math.PI * ramp(t, T('steers') - .1, T('lands') - .05)) - 9 * Math.sin(Math.PI * ramp(t, T('glides'), T('steers')));
    const sp = t < T('lands') ? ramp(t, T('spreads') - .05, T('stretches') + .4) : 1 - .45 * ramp(t, T('lands'), T('lands') + .25);
    return { p: pathPt(u), spread: sp, u, landed: u >= 1, lean };
  }
  if (t < T('Wingsuit') - .05) {                              // the explanation: a ghost replay along the path, scaled up for the diagram
    let u = .5;
    if (t > T('Air') - .1 && t < T('That')) u = .3 + .35 * ramp(t, T('Air'), T('it', 4) + .2);
    else if (t >= T('That')) u = .2 + .6 * (((t - T('That')) / 3.2) % 1);
    return { p: pathPt(u), spread: 1, u, diagram: true, lean: 0 };
  }
  return { p: V(TB.x - .9, BR_B, TB.z + .05), spread: 0, u: 1, perch: true };    // the ending, on branch B
}

// ---------------------------------------------------------------- CAMERA (static keys; follow shots are set in frame())
function cameraPath() {
  const t = W;
  const keys = [
    { t: 0, pos: [-1.5, 4.8, 6.5], look: [-.5, 4.6, -2], fov: 52, creep: .1, drift: .04 },
    // on branch A: the two squirrels; the doubter points at the far tree (over their shoulders); his line in close-up
    { t: t('Two') - .05, move: 'cut', pos: [-3.3, 6.42, 1.0], look: [-3.32, 6.6, -2], fov: 44, creep: .28, drift: .03 },
    { t: t('far', 1) - .15, dur: .4, pos: [-3.9, 6.95, -.6], look: [3.5, 4.6, -2.4], fov: 50, creep: .25, drift: .03 },
    { t: t('bro') - .08, dur: .3, move: 'whip', pos: [-3.55, 6.5, -.5], look: [-3.6, 6.62, -2], fov: 42, creep: .32, drift: .02 },
    { t: t('jumps') - .1, dur: .25, pos: [-2.7, 6.45, 1.1], look: [-2.6, 6.5, -2], fov: 50, creep: .2, drift: .03 },
    // the explanation: the whole glide, side on, wide
    { t: t('Here\'s') - .15, move: 'cut', pos: [.5, 4.6, 13.5], look: [.5, 4.6, -2.2], fov: 46, creep: .1, drift: .02 },
    // the analogy: the mountain (follow shot, set in frame())
    { t: t('Wingsuit') - .05, move: 'cut', pos: [PK.x - 3, 3, 6], look: [PK.x, 2, 0], fov: 50 },
    // the ending: branch B, the hero with an acorn, the doubter crash-lands next to him
    { t: t('For', 2) - .05, move: 'cut', pos: [3.1, 4.5, 1.3], look: [3.2, 4.55, -2.4], fov: 42, creep: .26, drift: .03 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('backyard') + .02, .5).kick(t('lands') + .1, .7).kick(t('around') + .02, .9);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .45) * FPS) / FPS;
  const { scene } = ctx, T = W;
  scene.background = new THREE.Color('#1e2456');
  buildYard(scene); buildPeak(scene);
  cast.hero = new Toon(LOOK.hero, scene);
  cast.doubt = new Toon(LOOK.doubt, scene);
  cast.flyer = new Toon(LOOK.flyer, scene);
  cast.mini = new Toon(LOOK.hero, scene);                // the squirrel flying next to the wingsuit flyer
  const acorn = new THREE.Group();
  const nut = new THREE.Mesh(new THREE.SphereGeometry(.085, 14, 10), flat('#d89a5a', { emissive: '#4a2810' })); nut.scale.y = 1.25; acorn.add(nut);
  const capA = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 8, 0, TAU, 0, Math.PI / 2), flat('#6a4428')); capA.position.y = .045; acorn.add(capA);
  acorn.layers.enable(1); acorn.traverse(o => o.layers.set(1)); scene.add(acorn); dyn.acorn = acorn;
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'sfxlevel', { db: -15 }); cue(0, 'musiclevel', { db: -23 }); cue(0, 'sfxduck', { k: .5 });
  cue(0, 'crickets', { dur: 4 });
  cue(.12, 'wind', { dur: 3.2, gain: .7 }); cue(.15, 'whistle', { dur: 1.4, f0: 1300, f1: 700 }); cue(T('backyard') + .02, 'thud', { gain: 1.0 });
  cue(T('points') + .05, 'pop');
  cue(T('jumps') - .05, 'whoosh');                                         // whoosh [0]: the intro section ends
  cue(T('jumps') + .05, 'boing', { f: 200, gain: .8 });
  cue(T('spreads') + .1, 'shutter', { gain: .6 }); cue(T('stretches') + .05, 'shimmer');
  cue(T('carpet') + .05, 'ding', { gain: .8 });
  cue(T('Instead') - .1, 'wind', { dur: T('lands') - T('Instead') + .3, gain: .7 });
  cue(T('steers') - .05, 'whistle', { dur: .6, f0: 700, f1: 1100 }); cue(T('lands') + .1, 'thud', { gain: 1.1 });
  cue(T('Here\'s') - .2, 'whoosh');                                        // whoosh [1]: the explanation
  cue(T('Here\'s') - .05, 'scratch');
  cue(T('two', 2) + .05, 'pop'); cue(T('foot') + .05, 'pop');
  cue(T('It\'s', 3) + .05, 'whistle', { dur: 1.2, f0: 900, f1: 500 });
  cue(T('Wingsuit') - .1, 'whoosh');                                        // whoosh [2]: the analogy
  cue(T('Wingsuit') + .1, 'wind', { dur: 2.6, gain: .8 });
  cue(T('Nature') - .05, 'rise', { dur: .6, gain: .5 });                   // the finale starts
  cue(T('For', 2) - .05, 'ding', { gain: .8 });
  cue(T('around') + .0, 'thud', { gain: 1.2 }); cue(T('around') + .25, 'rimshot', { dur: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const WARM = '#ffc888', COOL = '#d8d8f4';
function vis(name, on) { const s = sets[name]; s.g.visible = s.L.visible = on; }

export function frame(t, ctx) {
  const { cam } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  let look = s.look.clone(), fov = s.fov;
  const H = hero(t), hp = H.p;
  const ctr = hp.clone().add(V(0, .42, 0));                              // the middle of the squirrel
  // follow shots
  if (t < T('Two') - .05) {                                               // the hook: track beside the glide
    cam.position.set(ctr.x - .9 + s.shake[0], ctr.y + .6 + s.shake[1], ctr.z + 3.4); look = ctr.clone().add(V(.45, -.05, 0)); fov = 50;
  } else if (t > T('jumps') + .15 && t < T('Here\'s') - .15) {
    let off, la = V(0, 0, 0);
    if (t < T('Now')) { off = V(-.45, -.55, 2.3); la = V(0, .05, 0); fov = 46; }                       // under and in front: the membrane opens
    else if (t < T('Instead')) { off = V(.9, .65, 2.2); fov = 46; }                                      // the flying carpet, from above and ahead
    else if (t < T('lands') + .25) { off = V(-.8, .45, 3.3); la = V(.5, 0, 0); fov = 48; }              // side on, the far tree comes in
    else { off = V(-1.4, .35, 2.6); la = V(.2, 0, 0); fov = 46; }                                         // landed on the trunk
    const k = ramp(t, T('jumps') + .15, T('jumps') + .5);
    const want = ctr.clone().add(off);
    cam.position.lerp(want, k); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
    look.lerp(ctr.clone().add(la), k); fov = lerpN(s.fov, fov, k);
  } else if (t > T('Wingsuit') - .05 && t < T('For', 2) - .05) {
    const f = flyerPos(t);
    cam.position.set(f.x - 1.6, f.y + .9, f.z + 5.2); look = f.clone().add(V(.9, -.1, 0)); fov = 50;
  }
  cam.up.set(0, 1, 0); cam.lookAt(look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const where = cam.position.x < 60 ? 'yard' : 'peak';
  vis('yard', where === 'yard'); vis('peak', where === 'peak');
  const A = (w, n) => T(w, n) - 2 / FPS;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  for (const k in cast) cast[k].hide(); dyn.acorn.visible = false;
  const P = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * ctx.W, (1 - p.y) / 2 * ctx.H]; };
  dyn.proj = { P };
  // the explanation: the string lights dim, a warm spot follows the squirrel
  const ex = ramp(t, T('Here\'s') - .2, T('Here\'s') + .3) * (1 - ramp(t, T('Wingsuit') - .2, T('Wingsuit')));
  if (where === 'yard') {
    dyn.keys.forEach(l => l.intensity = 5 * (1 - .8 * ex)); dyn.lanterns.forEach(l => l.intensity = 4.5 * (1 - .8 * ex)); dyn.bulbMat.color.copy(HDR(3.4, 2.4, 1.1).multiplyScalar(1 - .75 * ex));
    dyn.hemi.intensity = lerpN(1.3, .55, ex); dyn.moonL.intensity = lerpN(1.1, .5, ex);
    dyn.spot.intensity = 6 * ex; dyn.spot.position.copy(ctr).add(V(.6, .9, 1.6));
    const tint = [1, .99, .98];
    // ---- the hero
    const Hc = cast.hero; Hc.show();
    const sc = H.diagram ? 2.9 : 1;
    const flying = H.spread > .05 && !H.perch;
    Hc.place(hp.x, hp.y - (flying ? .35 * sc : 0), hp.z, cam, tint, sc);
    let expr = 'smug', lookX = .4, lookY = 0, arms = [[12, 8], [12, 8]], talk = 0;
    if (H.perch && t < T('jumps')) {
      if (t < A('One')) { expr = 'smile'; lookX = .5; }
      else if (t < A('bro')) { expr = 'smug'; lookX = .7; lookY = .1; }
      else { expr = 'smug'; lookX = -.6; }                                             // looks back at the doubter, unimpressed
      if (t > T('anyway') - .3) arms = [[30, 20], [30, 20]];
    } else if (flying || H.diagram) {
      expr = t < T('Two') ? 'grin' : t < T('Instead') ? 'surprised' : H.diagram ? 'smile' : t < T('lands') ? 'grin' : 'smug';
      if (t > T('spreads') && t < T('Now')) expr = 'focused';
      arms = [[lerpN(30, 112, H.spread), lerpN(20, -12, H.spread)], [lerpN(30, 112, H.spread), lerpN(20, -12, H.spread)]];
      lookX = .5; lookY = .2;
    } else if (H.perch) {                                                                       // the ending on branch B: eating an acorn
      expr = t < A('around') ? 'smug' : 'surprised'; lookX = t < T('falling', 2) ? .3 : -.6; arms = [[36, -96], [36, -96]];
    }
    Hc.draw({ expr, look: lookX, lookY, armL: arms[0], armR: arms[1], spread: H.spread, lean: H.lean || 0, pivot: flying || H.diagram ? 620 : undefined,
      hairT: t, tailSide: 1, blink: bl(3), lit: -1, shade: COOL, rim: { color: '#b8c8ff', a: .35 } });
    if (flying || H.diagram) Hc.shadow.visible = false; else Hc.castFrom(dyn.keys[0].position);
    if (H.perch && t > T('For', 2) - .1) { dyn.acorn.visible = true; const hd = Hc.hand(1) || ctr; dyn.acorn.position.copy(hd).add(V(-.03, .02, .04)); }
    dyn.proj.sq = P(ctr.clone().add(V(0, (sc - 1) * .4, 0)));
    // ---- the doubter: on branch A (story), then crash-lands on branch B at the very end
    const D2 = cast.doubt;
    if (t > T('Two') - .1 && t < T('Here\'s') - .15) {
      D2.show(); D2.place(DOUBT0.x, BR_A, DOUBT0.z + .03, cam, tint);
      const talking = t > A('bro') - .05 && t < T('far', 2) + .4;
      const pointing = t > T('points') - .1 && t < T('jumps') + .2;
      D2.draw({ expr: t < A('points') ? 'smile' : talking ? 'worried' : t > T('jumps') ? 'surprised' : 'worried', look: .7, lookY: t > T('jumps') ? .1 : 0,
        mouth: talking ? flap(ctx.env, t) : 0, armR: pointing ? [118, -8] : [14, 8], armL: t > T('jumps') ? [150, -40] : [14, 8], tailSide: -1, hairT: t + 1,
        blink: bl(6), lit: -1, shade: COOL, rim: { color: '#b8c8ff', a: .35 } });
      D2.castFrom(dyn.keys[0].position);
    } else if (t > T('For', 2) - .05) {
      const k = ramp(t, T('falling', 2) - .1, T('around') + .02);
      const dp = V(lerpN(-1.0, TB.x - 1.55, k), lerpN(6.0, BR_B, k) + .5 * Math.sin(Math.PI * k), TB.z + .1);
      D2.show(); D2.place(dp.x, dp.y - (k < 1 ? .3 : 0), dp.z, cam, tint);
      D2.draw({ expr: k < 1 ? 'surprised' : 'worried', look: .6, spread: k < 1 ? 1 : 0, armL: k < 1 ? [112, -12] : [40, 20], armR: k < 1 ? [112, -12] : [40, 20],
        lean: k < 1 ? 10 : 0, pivot: k < 1 ? 620 : undefined, tailSide: -1, hairT: t, blink: bl(6), lit: -1, shade: COOL, rim: { color: '#b8c8ff', a: .35 } });
      if (k < 1) D2.shadow.visible = false; else D2.castFrom(dyn.keys[2].position);
    }
  } else {
    // ---- PEAK: the wingsuit flyer glides past the ridge; the squirrel flies alongside from 'Nature'
    const f = flyerPos(t), F = cast.flyer; F.show();
    F.place(f.x, f.y - .7, f.z, cam, [1, 1, 1]);
    F.draw({ expr: t < T('Nature') ? 'grin' : 'surprised', look: t < T('Nature') ? .3 : .8, lookY: .1, spread: 1, armL: [112, -12], armR: [112, -12], lean: 6 * Math.sin(t * 1.5), pivot: 620,
      blink: bl(4), lit: -1, shade: '#c8d0ff', rim: { color: '#ffe2b0', a: .5 } });
    F.shadow.visible = false;
    const mk = ramp(t, T('Nature') - .3, T('Nature') + .5);
    if (mk > 0) { const M = cast.mini; M.show(); M.place(f.x + lerpN(-3, 1.25, mk), f.y + .55 + .08 * Math.sin(t * 3), f.z + .3, cam, [1, 1, 1], 1.2);
      M.draw({ expr: 'smug', look: -.6, lookY: 0, spread: 1, armL: [112, -12], armR: [112, -12], lean: -8, pivot: 620, hairT: t, blink: bl(9), lit: -1, shade: '#c8d0ff', rim: { color: '#ffe2b0', a: .5 } });
      M.shadow.visible = false; }
  }
  // ---- look
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  let L;
  if (where === 'yard') L = { ...focusOn(ctr, 3, 3), sat: 1.22, lift: [.09, .09, .17], gamma: .8 + .06 * ex, bloom: 1.0, vignette: .12 + .12 * ex, contrast: 1.0 };
  else L = { ...focusOn(flyerPos(t), 2, 8), sat: 1.18, lift: [.08, .09, .14], gamma: .86, bloom: .8, vignette: .1, contrast: 1.0 };
  L.tint = [1, 1, 1];
  L.blur = s.moving > .15 ? 16 : 0;
  dyn.where = where; dyn.ex = ex;
  return L;
}
function flyerPos(t) { const T = W, u = t - (T('Wingsuit') - .05); return V(PK.x - 4 + u * 2.4, 4 - u * 1.0, -.5); }

// ---------------------------------------------------------------- 2D OVERLAYS (safe area: x 8–84 %, y 10–64 %)
function arrow(g, x0, y0, x1, y1, w, color) {
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), hw = w * 1.9, hl = Math.min(len * .5, w * 2.2);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(len - hl, -w / 2); g.lineTo(len - hl, -hw / 2); g.lineTo(len, 0); g.lineTo(len - hl, hw / 2); g.lineTo(len - hl, w / 2); g.lineTo(0, w / 2); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = w * .45; g.strokeStyle = PLUM; g.stroke(); g.fillStyle = color; g.fill();
  g.restore();
}
function label(g, text, x, y, fs, color = '#ffffff', small) {
  g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM;
  g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
  if (small) { const f2 = fs * .55; g.font = `400 ${f2}px ${FONT}`; g.lineWidth = f2 * .24; g.strokeText(small, x, y + fs * .72); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(small, x, y + fs * .72); }
}
export function overlay(g, t, ctx) {
  const T = W, { W: w, H: h } = ctx, pr = dyn.proj; if (!pr) return; const P = pr.P;
  const clampX = x => Math.min(w * .84, Math.max(w * .1, x)), clampY = y => Math.min(h * .64, Math.max(h * .1, y));
  // ---- "WHY?" over the beat between landing and the explanation
  const wa = T('lands') + .45, wb = T('Air') - .05;
  if (t > wa && t < wb + .2) {
    const k = Math.min(1, (t - wa) / .2), out2 = 1 - ramp(t, wb, wb + .2);
    const sc = (k < 1 ? .3 + .95 * S(k) + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - wa) * 9)) * (1 + .25 * (1 - out2));
    g.save(); g.globalAlpha = Math.min(1, k * 2) * out2; g.translate(w * .46, h * .3); g.rotate((-6 + 3 * Math.sin((t - wa) * 7)) * DEG); g.scale(sc, sc);
    g.font = `400 ${w * .2}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = w * .03; g.strokeStyle = PLUM; g.strokeText('WHY?', 0, 0);
    const gr = g.createLinearGradient(0, -w * .1, 0, w * .1); gr.addColorStop(0, '#fff7a8'); gr.addColorStop(1, '#ffb33a'); g.fillStyle = gr; g.fillText('WHY?', 0, 0);
    g.restore();
  }
  if (dyn.where !== 'yard') return;
  // ---- AIR: blue arrows pushing up under the squirrel
  const air = ramp(t, T('Air') - .05, T('Air') + .2) * (1 - ramp(t, T('That') - .2, T('That')));
  if (air > .01 && pr.sq) {
    const [x, y] = pr.sq; g.save(); g.globalAlpha = air;
    for (let i = 0; i < 4; i++) { const ax = x + (i - 1.5) * w * .09, ph = ((t * 1.4 + i * .27) % 1), ay = y + h * (.16 - ph * .05);
      g.globalAlpha = air * Math.min(1, (1 - ph) * 2.5); arrow(g, ax, ay + h * .06, ax, ay, w * .028, '#7ad8ff'); }
    g.globalAlpha = air; label(g, 'AIR', clampX(x), clampY(y + h * .26), w * .07, '#7ad8ff');
    g.restore();
  }
  // ---- the glide path (dashed, drawn as she says "bends the fall sideways") and the 2 : 1 step
  const pa = ramp(t, T('bends') - .1, T('sideways') + .3) * (1 - ramp(t, T('Wingsuit') - .2, T('Wingsuit')));
  if (pa > .01) {
    g.save(); g.globalAlpha = Math.min(1, pa * 2); g.setLineDash([w * .025, w * .02]); g.lineWidth = w * .012; g.strokeStyle = '#fff7a8'; g.lineCap = 'round';
    g.beginPath(); const N = 40; for (let i = 0; i <= N * pa; i++) { const [x, y] = P(pathPt(i / N).add(V(0, .42, 0))); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
    // the step: 2 forward (along x), then 1 down, starting a third of the way along
    const u0 = .18, a = pathPt(u0).add(V(0, .42, 0)), k = 1.3, b = a.clone().add(V(2 * k, 0, 0)), c = b.clone().add(V(0, -k, 0));
    const s1 = ramp(t, T('two', 2) - .1, T('feet') + .1), s2 = ramp(t, T('foot') - .1, T('down', 2) + .1);
    const [ax, ay] = P(a), [bx, by] = P(b), [cx2, cy2] = P(c);
    if (s1 > .01) { g.globalAlpha = s1; arrow(g, ax, ay, lerpN(ax, bx, s1), lerpN(ay, by, s1), w * .022, '#7dffb0'); label(g, '2 ft', clampX((ax + bx) / 2), clampY(ay - h * .045), w * .06, '#7dffb0', '(60 cm)'); }
    if (s2 > .01) { g.globalAlpha = s2; arrow(g, bx, by, lerpN(bx, cx2, s2), lerpN(by, cy2, s2), w * .022, '#ff8a80'); label(g, '1 ft', clampX(bx + w * .1), clampY((by + cy2) / 2), w * .06, '#ff8a80', '(30 cm)'); }
    g.restore();
  }
  // ---- height meter: it is still losing height the whole time
  const hm = ramp(t, T('It\'s', 3) - .1, T('It\'s', 3) + .2) * (1 - ramp(t, T('Wingsuit') - .2, T('Wingsuit')));
  if (hm > .01) {
    const H = hero(t), u = H.u ?? .5, x = w * .14, y0 = h * .16, y1 = h * .58, yy = lerpN(y0, y1, u);
    g.save(); g.globalAlpha = hm;
    g.fillStyle = 'rgba(30,26,52,.8)'; g.strokeStyle = PLUM; g.lineWidth = w * .008; g.beginPath(); g.roundRect(x - w * .025, y0 - h * .01, w * .05, y1 - y0 + h * .02, w * .025); g.fill(); g.stroke();
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#7ad8ff'); gr.addColorStop(1, '#ff8a80'); g.fillStyle = gr; g.beginPath(); g.roundRect(x - w * .015, yy, w * .03, y1 - yy, w * .015); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, yy, w * .022, 0, TAU); g.fill(); g.stroke();
    label(g, 'HEIGHT', x + w * .01, y1 + h * .035, w * .045);
    g.restore();
  }
}
