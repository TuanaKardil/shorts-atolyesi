// Why you can survive lightning but not a wall outlet (ELI5 E16).
// Sources: r/explainlikeimfive thread (kanallar/valuable-minds/hikayeler/eli5_hikayeleri_2026.md) + CDC / NWS (survival ~90 %,
// flashover: part of the current runs over the skin) + medical let-go threshold (the hand clamps on a live wire).
// Two sets joined by the kitchen window: a bright kitchen (x < 2.6) and a stormy back yard (x > 2.75).
// Every whip between them passes through the window opening. No hard cut.
// Every visual event is pinned to a word: W('word', n).
import * as THREE from 'three';
import { woodTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';
import { holedWall } from '/engine/src/vista.js';

export const NAME = 'yildirim-priz';
export const FPS = 30;
export let DUR = 31;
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
const _up = V(0, 1, 0);
function setRod(m, A, B) { m.position.copy(A).lerp(B, .5); m.scale.set(1, Math.max(1e-4, A.distanceTo(B)), 1); m.quaternion.setFromUnitVectors(_up, _d.copy(B).sub(A).normalize()); }
const _d = V();
function labelSprite(scene, text, color = '#ffe45c', fs = 112, w = 1024) {
  const t = canvasTex(w, 192, (g, W2, h) => {
    g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 26; g.strokeStyle = PLUM; g.strokeText(text, W2 / 2, h / 2 + 4); g.fillStyle = color; g.fillText(text, W2 / 2, h / 2 + 4);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.layers.set(1); s.renderOrder = 60; s.visible = false; s.userData.aspect = w / 192; scene.add(s); return s;
}

// ---------------------------------------------------------------- THE KITCHEN (bright, warm, a little retro)
const WIN_X = 2.6, OX = .78, OY = 1.12, OZ = -2.585;           // the outlet on the backsplash
const WIRE = V(OX + .13, .865, -1.955);                       // where the frayed cord hangs over the counter edge (the hand grabs here)
function subwayTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c9d4d2'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) {
      const x = c * 128 + (r % 2) * 64, y = r * 32;
      const gr = g.createLinearGradient(0, y, 0, y + 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#eef3f2');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x + 3, y + 3, 122, 26, 5); g.fill();
    }
  });
}
function wallTexK() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#fbe7b4'; g.fillRect(0, 0, w, h); const R = rng(5);
    g.fillStyle = '#f3d998'; for (let i = 0; i < 12; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(232,196,120,.45)'; g.lineWidth = 3; for (let x = 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  });
}
function floorTexK() {
  return canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#f4ead8' : '#e07a5a'; g.fillRect(i * 64, j * 64, 64, 64); }
    g.strokeStyle = 'rgba(120,70,50,.25)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  });
}
function buildKitchen(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ft = floorTexK(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), painted(ft)); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), flat('#fff6e6')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.8; g.add(ceil);
  const wt = () => { const t = wallTexK(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2.2); return t; };
  const wm = painted(wt());
  const wallB = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.8), wm); wallB.position.set(0, 1.4, -2.6); g.add(wallB);
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.8), wm); wallL.rotation.y = Math.PI / 2; wallL.position.set(-2.6, 1.4, 0); g.add(wallL);
  const wallF = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.8), wm); wallF.rotation.y = Math.PI; wallF.position.set(0, 1.4, 2.6); g.add(wallF);
  const wR = wallTexK(); wR.wrapS = wR.wrapT = THREE.RepeatWrapping; wR.repeat.set(.8, .8);
  const wallR = holedWall(5.2, 2.8, [-1.0, .95, 1.0, 2.2], painted(wR)); wallR.rotation.y = -Math.PI / 2; wallR.position.set(WIN_X, 0, 0); g.add(wallR);
  // window: white casing, sill with a plant and a little radio, half curtains
  const trim = flat('#fffaf0');
  for (const [z0, y0, z1, y1] of [[-1.08, .88, 1.08, .95], [-1.08, 2.2, 1.08, 2.28], [-1.08, .95, -1.0, 2.2], [1.0, .95, 1.08, 2.2], [-.03, .95, .03, 2.2]])
    g.add(box(.1, y1 - y0, z1 - z0, trim, WIN_X - .03, (y0 + y1) / 2, (z0 + z1) / 2));
  g.add(box(.26, .05, 2.3, trim, WIN_X - .1, .9, 0));
  for (const side of [-1, 1]) for (let k = 0; k < 4; k++) g.add(box(.04, .85, .1, flat(k % 2 ? '#e8553f' : '#f06b52'), WIN_X - .14 - (k % 2) * .02, 1.8, side * (.98 + k * .07)));
  g.add(box(.04, .07, 2.6, flat('#c88a3a'), WIN_X - .14, 2.25, 0));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.08, .06, .14, 16), flat('#e8855a')); pot.position.set(WIN_X - .12, 1.0, .62); g.add(pot);
  for (let i = 0; i < 6; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(.065, 10, 8), flat(i % 2 ? '#3f9a5a' : '#55b06a')); lf.position.set(WIN_X - .12 + Math.sin(i * 2.4) * .06, 1.12 + (i % 3) * .04, .62 + Math.cos(i * 2.4) * .06); g.add(lf); }
  // the back wall: lower cabinets, butcher-block counter, subway backsplash, upper cabinets
  const cab = flat('#86dcd2'), cabD = flat('#70ccc2'), knob = flat('#f2c85a');
  g.add(box(4.6, .86, .6, cab, .25, .43, -2.3));
  g.add(box(4.6, .1, .6, flat('#2f6a66'), .25, .05, -2.28));
  for (let i = 0; i < 6; i++) { const x = -1.8 + i * .76; g.add(box(.7, .66, .02, cabD, x, .5, -1.995)); g.add(box(.62, .58, .02, cab, x, .5, -1.985)); g.add(box(.05, .05, .04, knob, x + .26, .74, -1.965)); }
  const ctop = painted(woodTex({ base: '#d39a5a', plank: 36 }));
  g.add(box(4.7, .05, .66, ctop, .25, .895, -2.27));
  const st = subwayTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(4.6 / 1.0, .55 / 1.0);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .55), painted(st)); bs.position.set(.25, 1.195, -2.595); g.add(bs);
  g.add(box(4.6, .7, .36, cab, .25, 1.82, -2.42)); g.add(box(4.6, .05, .4, flat('#2f6a66'), .25, 1.46, -2.41));
  for (let i = 0; i < 6; i++) { const x = -1.8 + i * .76; g.add(box(.7, .6, .02, cabD, x, 1.82, -2.235)); g.add(box(.05, .05, .04, knob, x + .26, 1.6, -2.215)); }
  g.add(box(4.7, .08, .42, trim, .25, 2.2, -2.4));
  // under-cabinet glow strip (bright, warm)
  const strip = box(4.4, .015, .04, new THREE.MeshBasicMaterial({ color: HDR(2.4, 2.0, 1.4) }), .25, 1.44, -2.3); strip.userData.noShadow = true; g.add(strip);
  // sink by the window end, a cooktop, a kettle, a fruit bowl, a toaster (red) plugged into the outlet
  g.add(box(.6, .04, .42, flat('#c8d0d8'), 1.85, .92, -2.25)); g.add(box(.52, .02, .34, flat('#8a96a4'), 1.85, .935, -2.25));
  g.add(rod([1.85, .92, -2.5], [1.85, 1.18, -2.5], .018, flat('#c8d0d8'))); g.add(rod([1.85, 1.18, -2.5], [1.85, 1.18, -2.32], .016, flat('#c8d0d8')));
  g.add(box(.62, .02, .5, flat('#2a2630'), -1.0, .93, -2.27));
  for (const [x, z] of [[-1.15, -2.15], [-.85, -2.4]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.08, .008, 6, 24), flat('#6a6470')); r.rotation.x = Math.PI / 2; r.position.set(x, .945, z); g.add(r); }
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), flat('#f2c94a')); kettle.scale.set(1, .85, 1); kettle.position.set(-1.15, 1.03, -2.15); g.add(kettle);
  g.add(rod([-1.05, 1.06, -2.15], [-.97, 1.12, -2.15], .016, flat('#f2c94a')));
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2), flat('#5a8fd8', { side: THREE.DoubleSide })); bowl.position.set(-.3, 1.07, -2.25); g.add(bowl);
  for (const [dx, dz, c] of [[-.05, 0, '#e8453c'], [.06, .03, '#f2a53a'], [0, -.06, '#f2d23a'], [.04, -.05, '#e8453c']]) { const f = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 10), flat(c)); f.position.set(-.3 + dx, 1.0, -2.25 + dz); g.add(f); }
  const toaster = new THREE.Group(); toaster.position.set(.32, .92, -2.33); g.add(toaster);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(.3, .19, .17), flat('#e2483c')); tb.position.y = .095; toaster.add(tb);
  toaster.add(box(.31, .03, .18, flat('#f4eee4'), 0, .01, 0));
  for (const z of [-.035, .035]) toaster.add(box(.22, .01, .025, flat('#2a1a2c'), 0, .192, z));
  toaster.add(box(.02, .05, .03, flat('#f4eee4'), .16, .13, 0));
  for (const z of [-.04, .04]) { const br = box(.18, .05, .012, flat('#d8a060'), 0, .21, z); toaster.add(br); }
  // the outlet: a white duplex faceplate. Top socket: the toaster's plug. Bottom socket: an old lamp cord, cut and frayed.
  const plate = box(.075, .12, .01, flat('#fbf8f2'), OX, OY, OZ); g.add(plate); dyn.plate = plate;
  for (const dy of [.028, -.028]) {
    g.add(box(.044, .036, .004, flat('#ece6dc'), OX, OY + dy, OZ + .007));
    for (const dx of [-.008, .008]) g.add(box(.003, .011, .002, flat('#2a1a2c'), OX + dx, OY + dy + .004, OZ + .01));
  }
  const plugM = flat('#3a3440');
  g.add(box(.03, .026, .03, plugM, OX, OY + .028, OZ + .022)); g.add(box(.03, .026, .03, plugM, OX, OY - .028, OZ + .022));
  const cordM = flat('#2f2a36');
  const c1 = new THREE.CatmullRomCurve3([V(OX, OY + .028, OZ + .04), V(OX - .1, OY, OZ + .06), V(OX - .25, .94, -2.45), V(.48, .93, -2.36)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 30, .008, 6), cordM));
  const c2 = new THREE.CatmullRomCurve3([V(OX, OY - .028, OZ + .04), V(OX + .05, .97, -2.5), V(OX + .1, .928, -2.32), V(OX + .13, .928, -2.08), V(OX + .135, .92, -1.98), V(WIRE.x, .9, WIRE.z - .01)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 40, .009, 6), cordM));
  const c3 = new THREE.CatmullRomCurve3([V(WIRE.x, .84, WIRE.z), V(WIRE.x - .01, .72, WIRE.z + .005), V(WIRE.x + .01, .62, WIRE.z)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c3, 16, .009, 6), cordM));
  dyn.copper = new THREE.Group(); g.add(dyn.copper);                   // bare copper strands in the gap (they glow when live)
  dyn.copperM = new THREE.MeshBasicMaterial({ color: HDR(1.2, .62, .25) });
  const R = rng(17);
  for (let i = 0; i < 7; i++) dyn.copper.add(rod([WIRE.x + (R() - .5) * .012, .9, WIRE.z + (R() - .5) * .01], [WIRE.x + (R() - .5) * .03, .84, WIRE.z + (R() - .5) * .02], .0025, dyn.copperM, 4));
  // fridge (retro mint), a breaker panel by the door, a table with two chairs, a wall clock, a pendant lamp
  const fr = flat('#9fd8c4');
  const fridge = box(.8, 1.85, .7, fr, -2.15, .925, -2.2); g.add(fridge);
  g.add(box(.82, .02, .72, flat('#7ab8a4'), -2.15, 1.25, -2.2));
  for (const [y, h] of [[1.55, .4], [.75, .5]]) g.add(rod([-1.78, y - h / 2, -1.84], [-1.78, y + h / 2, -1.84], .018, flat('#e8eef0')));
  const panel = box(.04, .5, .36, flat('#c8ccd4'), -2.58, 1.45, 1.4); g.add(panel); g.add(box(.02, .44, .3, flat('#d8dce4'), -2.555, 1.45, 1.4));
  dyn.breaker = box(.02, .03, .05, flat('#2a2630'), -2.54, 1.5, 1.4); g.add(dyn.breaker);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .04, 32), painted(woodTex({ base: '#e0a868', plank: 40 }))); tableTop.position.set(-.9, .74, 1.1); g.add(tableTop);
  g.add(rod([-.9, 0, 1.1], [-.9, .72, 1.1], .04, flat('#3a3440'))); const tb2 = new THREE.Mesh(new THREE.CylinderGeometry(.25, .28, .03, 24), flat('#3a3440')); tb2.position.set(-.9, .015, 1.1); g.add(tb2);
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(.56, .58, .02, 32), flat('#f4f0f8')); cloth.position.set(-.9, .765, 1.1); g.add(cloth);
  for (const [x, z, ry] of [[-.2, 1.25, -1.6], [-1.6, .9, 1.4]]) {
    const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry; g.add(ch);
    ch.add(box(.42, .04, .42, flat('#e8553f'), 0, .46, 0)); ch.add(box(.42, .45, .04, flat('#e8553f'), 0, .7, -.2));
    for (const [dx, dz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) ch.add(box(.03, .46, .03, flat('#3a3440'), dx, .23, dz));
  }
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(.05, .04, .16, 14), flat('#5a8fd8')); vase.position.set(-.9, .86, 1.1); g.add(vase);
  for (let i = 0; i < 3; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), flat(['#f2d23a', '#ffffff', '#f06b8a'][i])); fl.position.set(-.9 + (i - 1) * .04, 1.0 + (i % 2) * .03, 1.1); g.add(fl); }
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .04, 32), flat('#fffaf0')); clock.rotation.z = Math.PI / 2; clock.position.set(-2.58, 2.05, -.2); g.add(clock);
  const clockR = new THREE.Mesh(new THREE.TorusGeometry(.18, .02, 8, 32), flat('#e8553f')); clockR.rotation.y = Math.PI / 2; clockR.position.set(-2.56, 2.05, -.2); g.add(clockR);
  g.add(box(.01, .12, .012, flat('#2a1a2c'), -2.55, 2.09, -.2));
  const frame = box(.03, .5, .4, flat('#e8553f'), -2.58, 1.6, -1.2); g.add(frame);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(.34, .44), painted(canvasTex(256, 320, (c, w, h) => {
    c.fillStyle = '#ffe7a8'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8553f'; c.beginPath(); c.arc(128, 120, 60, 0, TAU); c.fill();
    c.fillStyle = '#4ea8a2'; c.fillRect(0, 220, w, 100); c.fillStyle = '#2f6a66'; c.fillRect(0, 260, w, 60);
  }))); art.rotation.y = Math.PI / 2; art.position.set(-2.56, 1.6, -1.2); g.add(art);
  g.add(rod([.3, 2.8, -.7], [.3, 2.3, -.7], .008, flat('#3a3440')));
  const shadeM = new THREE.Mesh(new THREE.CylinderGeometry(.08, .26, .22, 28, 1, true), flat('#e8553f', { side: THREE.DoubleSide })); shadeM.position.set(.3, 2.22, -.7); shadeM.userData.noShadow = true; g.add(shadeM);
  dyn.pBulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.6, 1.8) })); dyn.pBulb.position.set(.3, 2.14, -.7); dyn.pBulb.userData.noShadow = true; g.add(dyn.pBulb);
  shadows(g);
  // lights: a warm pendant (the key, with shadows), a soft warm fill
  dyn.pendant = new THREE.PointLight('#ffe0b0', 3.2, 9, 1.4); dyn.pendant.position.set(.3, 2.05, -.7); dyn.pendant.castShadow = true;
  dyn.pendant.shadow.mapSize.set(1024, 1024); dyn.pendant.shadow.bias = -.002; dyn.pendant.shadow.camera.near = .1; scene.add(dyn.pendant);
  dyn.kFill = new THREE.PointLight('#fff2d8', 3.0, 8, 1.1); dyn.kFill.position.set(1.2, 1.9, .9); scene.add(dyn.kFill);
  // the flash through the window (a spot from outside: throws the window frame onto the floor and the counter)
  dyn.winFlash = new THREE.SpotLight('#e4ecff', 0, 16, 32 * DEG, .5, 1); dyn.winFlash.position.set(7, 4.2, 1.5); dyn.winFlash.target.position.set(0, 0, -1.4);
  dyn.winFlash.castShadow = true; dyn.winFlash.shadow.mapSize.set(1024, 1024); dyn.winFlash.shadow.bias = -.0004; scene.add(dyn.winFlash); scene.add(dyn.winFlash.target);
}

// ---------------------------------------------------------------- THE BACK YARD (a summer storm: blue, violet, never black)
function sidingTex(base) {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = shade(base, .84); g.lineWidth = 3; for (let y = 14; y < h; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
}
function skyTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a3a8c'); gr.addColorStop(.38, '#5a62b8'); gr.addColorStop(.5, '#8f9ee0'); gr.addColorStop(.56, '#b8c4ee'); gr.addColorStop(1, '#4a5a9a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const R = rng(77);
    for (let i = 0; i < 70; i++) {                         // heavy storm clouds: big soft blobs, lit lavender undersides
      const x = R() * w, y = h * (.12 + R() * .34), rx = 90 + R() * 220, ry = 40 + R() * 70;
      const cg = g.createRadialGradient(x, y + ry * .3, 4, x, y, rx);
      cg.addColorStop(0, R() < .5 ? 'rgba(180,176,236,.55)' : 'rgba(120,120,200,.55)'); cg.addColorStop(1, 'rgba(80,80,160,0)');
      g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    }
  });
}
function bolt(scene, from, to, seed, { core = .07, branches = 3 } = {}) {
  const g = new THREE.Group(); scene.add(g); const R = rng(seed);
  const m = new THREE.MeshBasicMaterial({ color: HDR(5, 5.6, 8), transparent: true, depthWrite: false });
  const mg = new THREE.MeshBasicMaterial({ color: HDR(1.1, 1.3, 2.6), transparent: true, opacity: .45, depthWrite: false });
  const path = (A, B, n, jit) => {
    const pts = [A.clone()];
    for (let i = 1; i < n; i++) { const p = A.clone().lerp(B, i / n); p.x += (R() - .5) * jit; p.z += (R() - .5) * jit; p.y += (R() - .5) * jit * .3; pts.push(p); }
    pts.push(B.clone()); return pts;
  };
  const addPath = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i].toArray(), b = pts[i + 1].toArray(); const c = rod(a, b, r, m, 6); c.userData.noShadow = true; g.add(c); const h = rod(a, b, r * 3.2, mg, 6); h.userData.noShadow = true; g.add(h); } };
  const main = path(V(...from), V(...to), 16, 3.2); addPath(main, core);
  for (let b = 0; b < branches; b++) {
    const i = 2 + Math.floor(R() * 9), s = main[i];
    const e = s.clone().add(V((R() - .5) * 9, -4 - R() * 6, (R() - .5) * 9));
    addPath(path(s, e, 6, 1.6), core * .5);
  }
  g.userData.mats = [m, mg]; g.visible = false; return g;
}
function house(g, x, z, ry, body, roof, lit) {
  const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry; g.add(h);
  const st = sidingTex(body); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(3, 2);
  h.add(box(7, 3.2, 6, painted(st), 0, 1.6, 0));
  const sh = new THREE.Shape(); sh.moveTo(-3.8, 0); sh.lineTo(0, 2.3); sh.lineTo(3.8, 0); sh.closePath();
  const rf = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 6.6, bevelEnabled: false }), flat(roof)); rf.position.set(0, 3.2, -3.3); h.add(rf);
  const glass = new THREE.MeshBasicMaterial({ color: lit ? HDR(1.9, 1.5, .8) : HDR(.6, .7, 1.0) });
  for (const wx of [-2.2, 0, 2.2]) { h.add(box(.95, 1.0, .06, flat('#fffaf0'), wx, 1.7, 3.02)); const gl = box(.8, .85, .05, glass, wx, 1.7, 3.04); gl.userData.noShadow = true; h.add(gl); }
  return h;
}
function buildYard(scene) {
  const g = new THREE.Group(); scene.add(g);
  dyn.skyM = new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, depthWrite: false, fog: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 24), dyn.skyM); sky.position.set(20, -20, 0); sky.rotation.y = -.6; scene.add(sky);
  const lawnT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5fb05a'; c.fillRect(0, 0, w, h); const R = rng(3); for (let i = 0; i < 900; i++) { c.fillStyle = R() < .5 ? '#6cbd63' : '#54a050'; c.fillRect(R() * w, R() * h, 3, 9); } });
  lawnT.wrapS = lawnT.wrapT = THREE.RepeatWrapping; lawnT.repeat.set(30, 30);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), painted(lawnT)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(77.75, 0, 0); g.add(lawn);
  // our house from outside: siding wall with the kitchen window, trim, shutters, a roof, a back door with a porch light
  const st = sidingTex('#f4d36a'); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(7, 1.6);
  const outer = holedWall(16, 3.4, [-1.0, .95, 1.0, 2.2], painted(st)); outer.rotation.y = -Math.PI / 2; outer.position.set(2.76, 0, 0); g.add(outer);
  outer.position.z = 0;
  const trim = flat('#ffffff');
  for (const [z0, y0, z1, y1] of [[-1.12, .86, 1.12, .95], [-1.12, 2.2, 1.12, 2.32], [-1.12, .95, -1.0, 2.2], [1.0, .95, 1.12, 2.2]]) g.add(box(.08, y1 - y0, z1 - z0, trim, 2.8, (y0 + y1) / 2, (z0 + z1) / 2));
  for (const [z0, z1] of [[-1.0, 1.0]]) { g.add(box(.16, .02, z1 - z0, trim, 2.68, .95, 0)); g.add(box(.16, .02, z1 - z0, trim, 2.68, 2.2, 0)); g.add(box(.16, 1.25, .02, trim, 2.68, 1.575, z0)); g.add(box(.16, 1.25, .02, trim, 2.68, 1.575, z1)); }
  for (const s of [-1, 1]) g.add(box(.05, 1.35, .5, flat('#3a7ab8'), 2.8, 1.575, s * 1.45));
  g.add(box(.1, .5, .3, flat('#ffffff'), 2.82, 3.6, 0));
  const sh = new THREE.Shape(); sh.moveTo(-.4, 0); sh.lineTo(3.4, 2.6); sh.lineTo(7.2, 0); sh.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 16.6, bevelEnabled: false }), flat('#7a4a6a')); roof.position.set(-4.0, 3.4, -8.3); g.add(roof);
  g.add(box(.08, .16, 16.6, flat('#ffffff'), 2.95, 3.38, 0));
  const door = box(.08, 2.1, 1.0, flat('#e8553f'), 2.8, 1.05, -4.2); g.add(door);
  g.add(box(.1, 2.2, 1.12, trim, 2.78, 1.1, -4.2));
  dyn.porch = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshBasicMaterial({ color: HDR(3, 2.4, 1.4) })); dyn.porch.position.set(2.9, 2.45, -3.45); dyn.porch.userData.noShadow = true; g.add(dyn.porch);
  glow(scene, [2.95, 2.45, -3.45], '#ffc070', 1.0, .6);
  g.add(box(1.6, .2, 1.6, flat('#b8a890'), 3.5, .1, -4.2));
  // the big oak (the first strike), a garden shed, a picket fence, neighbours' houses, distant trees and hills
  const trunk = flat('#6a4a3a');
  g.add(rod([16.5, 0, -3.5], [16.5, 5.2, -3.5], .4, trunk, 12)); g.add(rod([16.5, 3.4, -3.5], [18, 5.6, -2.5], .2, trunk)); g.add(rod([16.5, 3.8, -3.5], [15, 5.8, -4.5], .2, trunk));
  const leafA = flat('#5aa860'), leafB = flat('#6cbc6a');
  const R = rng(11);
  for (let i = 0; i < 11; i++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + R() * .9, 1), i % 2 ? leafA : leafB); l.position.set(16.5 + (R() - .5) * 4.2, 6.4 + R() * 2.4, -3.5 + (R() - .5) * 4.2); g.add(l); }
  dyn.treeTop = V(16.5, 9.3, -3.5);
  const shed = new THREE.Group(); shed.position.set(12, 0, -9); g.add(shed);
  shed.add(box(3, 2.4, 2.4, flat('#d8443a'), 0, 1.2, 0)); const s2 = new THREE.Shape(); s2.moveTo(-1.7, 0); s2.lineTo(0, 1.1); s2.lineTo(1.7, 0); s2.closePath();
  const sr = new THREE.Mesh(new THREE.ExtrudeGeometry(s2, { depth: 2.7, bevelEnabled: false }), flat('#f4eee4')); sr.position.set(0, 2.4, -1.35); shed.add(sr);
  shed.add(box(.9, 1.7, .05, flat('#f4eee4'), 0, .85, 1.22));
  const picket = flat('#fbf6ec');
  for (let z = -14; z <= 14; z += .32) g.add(box(.05, 1.05, .12, picket, 23, .52, z));
  g.add(box(.05, .08, 28, picket, 23, .8, 0)); g.add(box(.05, .08, 28, picket, 23, .35, 0));
  for (let x = 3.2; x <= 23; x += .32) { g.add(box(.12, 1.05, .05, picket, x, .52, -14)); g.add(box(.12, 1.05, .05, picket, x, .52, 14)); }
  house(g, 32, -6, -Math.PI / 2, '#9fc8e8', '#4a4a7a', true);
  house(g, 33, 7, -Math.PI / 2, '#f2b8a8', '#5a3a4a', true);
  house(g, 31, 20, -Math.PI / 2, '#c8e0a8', '#3a4a5a', false);
  for (let i = 0; i < 16; i++) { const x = 40 + R() * 25, z = -40 + i * 5.5 + R() * 2; const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4 + R() * 1.6, 1), i % 2 ? flat('#3a7a5a') : flat('#2f6a52')); tr.position.set(x, 3 + R() * 1.5, z); g.add(tr); }
  const hills = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 12, 0, TAU, 0, Math.PI / 2), flat('#4a7aa0')); hills.scale.set(1, .18, 1.8); hills.position.set(120, -1, 0); g.add(hills);
  // flower bed and a garden chair near the man (scale cues), stepping stones
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), flat(['#f06b8a', '#f2d23a', '#ffffff'][i % 3])); f.position.set(4.2 + i * .45, .18, 3.0 + Math.sin(i) * .15); g.add(f); }
  g.add(box(4.4, .15, .5, flat('#8a5a3a'), 5.9, .07, 3.0));
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.28, .3, .05, 16), flat('#c8c0b0')); s.position.set(4 + i * .9, .025, -.6 + (i % 2) * .25); g.add(s); }
  const chair = new THREE.Group(); chair.position.set(11.5, 0, 2.2); chair.rotation.y = -.6; g.add(chair);
  chair.add(box(.6, .06, .6, flat('#f2c94a'), 0, .45, 0)); chair.add(box(.6, .6, .06, flat('#f2c94a'), 0, .76, -.3));
  for (const [dx, dz] of [[-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]]) chair.add(box(.04, .45, .04, flat('#ffffff'), dx, .22, dz));
  shadows(g);
  // outdoor light: a cool sky key with shadows, the lightning flash (a directional light from the bolt)
  dyn.sky = new THREE.DirectionalLight('#dfe6ff', 1.0); dyn.sky.position.set(4, 16, 8); dyn.sky.target.position.set(10, 0, 0);
  dyn.sky.castShadow = true; Object.assign(dyn.sky.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 }); dyn.sky.shadow.mapSize.set(2048, 2048); dyn.sky.shadow.bias = -.0006;
  scene.add(dyn.sky); scene.add(dyn.sky.target);
  dyn.flash = new THREE.DirectionalLight('#eef2ff', 0); dyn.flash.position.set(20, 30, -8); dyn.flash.target.position.set(9, 0, 1); scene.add(dyn.flash); scene.add(dyn.flash.target);
  // rain: thin bright streaks over the yard
  const N = 2600, pos = new Float32Array(N * 6), Rr = rng(5); dyn.rain0 = [];
  for (let i = 0; i < N; i++) dyn.rain0.push([3.2 + Rr() * 30, Rr() * 16, -14 + Rr() * 26]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dyn.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: HDR(1.1, 1.2, 1.5), transparent: true, opacity: .42, depthWrite: false }));
  dyn.rain.frustumCulled = false; scene.add(dyn.rain);
}

// ---------------------------------------------------------------- THE CAST
export const LOOK = {
  man: { cloth: '#f2b632', clothDark: '#c8901e', buttons: '#9a6a12', height: 1.68, headW: 266, headH: 250, collar: true },
};
const MAN_OUT = [9, 0, .8], MAN_IN = [1.58, 0, -1.42];

// arcs: rods we move every frame (the flashover over the man's skin, the sparks at his hand)
function arcSet(scene, n, r, color) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const list = []; const geo = new THREE.CylinderGeometry(r, r, 1, 5); geo.translate(0, 0, 0);
  for (let i = 0; i < n; i++) { const c = new THREE.Mesh(geo, m); c.layers.set(1); c.renderOrder = 40; c.visible = false; scene.add(c); list.push(c); }
  return { list, m };
}

// ---------------------------------------------------------------- CAMERA
const IN = [1.95, 1.5, .3];           // just inside the window: every whip passes through the opening
function cameraPath() {
  const t = W;
  const OUTLET = [OX, OY - .02, -2.6];
  const keys = [
    // 1 the yard, the man, the storm: the first bolt hits the oak
    { t: 0, pos: [5.0, 1.1, 3.4], look: [11, 2.5, -1.0], fov: 60, creep: .35, drift: .05 },
    // 2 in through the window: the wall outlet, close
    { t: t('Your') - .42, dur: .38, move: 'whip', pos: IN, look: OUTLET, fov: 46 },
    { t: t('wall') - .02, dur: .45, pos: [.86, 1.17, -1.78], look: OUTLET, fov: 34, creep: .12, drift: .02 },
    // 3 back out: nine in ten survive (the man, the icons above him)
    { t: t('twenty') + .05, dur: .3, pos: IN, look: [6, 1.45, .6], fov: 50 },
    { t: t('Yet') - .12, dur: .38, move: 'whip', pos: [5.4, 1.45, 3.0], look: [9, 1.5, .7], fov: 46, creep: .3, drift: .04 },
    // 4 the outlet again, lower, closer: "can still kill"
    { t: t('survive') + .3, dur: .32, move: 'whip', pos: IN, look: OUTLET, fov: 44 },
    { t: t('an') - .02, dur: .45, pos: [1.22, 1.02, -1.62], look: OUTLET, fov: 30, creep: .15, drift: .02 },
    // 5 How? the man in the rain
    { t: t('kill') + .2, dur: .25, pos: IN, look: [6, 1.4, .6], fov: 50 },
    { t: t('How') - .2, dur: .36, move: 'whip', pos: [7.0, 1.4, 2.4], look: [9, 1.38, .8], fov: 44, creep: .3, drift: .04 },
    // 6 the strike on him (wide, the bolt from the sky), 7 the current racing over his skin (closer)
    { t: t('Lightning', 3) - .05, dur: .55, pos: [5.5, 1.45, 3.3], look: [9.4, 2.4, .5], fov: 56, creep: .3, drift: .05 },
    { t: t('races') - .25, dur: .5, pos: [7.35, 1.3, 2.0], look: [9, 1.08, .8], fov: 40, creep: .3, drift: .03 },
    // 8 in: the kitchen, the cord, the hand, the man who can't let go
    { t: t('second') + .12, dur: .36, move: 'whip', pos: IN, look: [.6, 1.0, -2.2], fov: 52 },
    { t: t('The') - .02, dur: .5, pos: [2.35, 1.6, 1.7], look: [1.0, 1.0, -1.9], fov: 52, creep: .3, drift: .04 },
    { t: t('patient') - .3, dur: .6, pos: [2.4, 1.45, 1.0], look: [1.62, 1.05, -1.7], fov: 52, creep: .15, drift: .03 },
    { t: t('locks') - .22, dur: .4, pos: [1.0, 1.1, -1.0], look: [WIRE.x - .02, WIRE.y + .03, WIRE.z], fov: 22, creep: .3, drift: .02 },
    { t: t('You') - .15, dur: .45, pos: [2.42, 1.4, 1.1], look: [1.62, 1.05, -1.65], fov: 52, creep: .15, drift: .04 },
    { t: t('And', 4) - .1, dur: 1.8, pos: [2.35, 1.45, .8], look: [1.5, 1.18, -1.6], fov: 47, creep: .1, drift: .02 },
    // 9 out once more: lightning hits the oak again (hits harder), 10 back in: the outlet holds on, then the breaker trips
    { t: t('heart') + .08, dur: .3, pos: IN, look: [16, 5.5, -3.5], fov: 50 },
    { t: t('Lightning', 4) - .06, dur: .36, move: 'whip', pos: [4.4, 1.5, 2.4], look: [15, 7.0, -3.4], fov: 60, creep: .3, drift: .04 },
    { t: t('harder') + .32, dur: .36, move: 'whip', pos: IN, look: [1.05, 1.0, -1.6], fov: 48 },
    { t: t('outlet', 4) - .05, dur: .5, pos: [2.42, 1.38, 1.05], look: [1.62, 1.05, -1.65], fov: 52, creep: .15, drift: .03 },
    { t: t('on') + .5, dur: 1.2, pos: [2.35, 1.42, .75], look: [1.45, 1.12, -1.55], fov: 47, creep: .1, drift: .02 },
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;      // keys above are written as the time a move STARTS; CamPath wants arrival
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('packs') + .02, .7).kick(t('fast') + .02, .8).kick(t('live') + .05, .4).kick(t('hits') + .02, .7).kick(t('on') + .45, .3);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  const T = W;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#5a62b8');
  dyn.hemi = new THREE.HemisphereLight('#fff3dc', '#8a7a68', 1.2); scene.add(dyn.hemi);
  buildKitchen(scene); buildYard(scene);
  dyn.boltA = bolt(scene, [8, 60, -22], [16.6, 9.4, -3.4], 4, { core: .09, branches: 4 });
  dyn.boltB = bolt(scene, [14, 48, -12], [MAN_OUT[0], 1.72, MAN_OUT[2]], 9, { core: .06, branches: 3 });
  dyn.boltC = bolt(scene, [24, 60, -16], [16.4, 9.3, -3.6], 21, { core: .1, branches: 5 });
  dyn.treeGlow = glow(scene, [16.5, 8.6, -3.5], '#cfe0ff', 6, 0);
  dyn.manGlow = glow(scene, [MAN_OUT[0], 1.0, MAN_OUT[2]], '#a8c8ff', 1.3, 0);
  dyn.handGlow = glow(scene, WIRE.toArray(), '#8fc0ff', .35, 0);
  dyn.outletGlow = glow(scene, [OX, OY, OZ + .03], '#ff5a4a', .5, 0);
  dyn.skin = arcSet(scene, 2 * 30, .013, HDR(1.3, 2.3, 3.6));
  dyn.spark = arcSet(scene, 10, .0035, HDR(3.2, 4, 6));
  dyn.smoke = new Smoke(scene, { color: '#8a8898', maxPoints: 1200, H: ctx.H });
  const smokeOn = (a, b) => t => t > a && t < b;
  dyn.smoke.wisps.push({ on: smokeOn(T('gone') - .1, T('The') + .6), path: (u, t, i) => [MAN_OUT[0] + Math.sin(u * 7 + i) * .05 * u, 1.72 + u * 1.2, MAN_OUT[2] + Math.cos(u * 5 + i) * .05 * u], n: 40, size: .22, alpha: .5, speed: .5, fade: t => 1 - ramp(t, T('second'), T('The') + .5) });
  dyn.smoke.wisps.push({ on: smokeOn(T('hits'), T('outlet', 4)), path: (u, t, i) => [16.5 + Math.sin(u * 6 + i) * .3 * u, 7 + u * 4, -3.5 + Math.cos(u * 4 + i) * .3 * u], n: 50, size: 1.4, alpha: .45, speed: .35 });
  dyn.smoke.wisps.push({ on: smokeOn(T('on') + .4, 99), path: (u, t, i) => [MAN_IN[0] + Math.sin(u * 7 + i) * .04 * u, 1.72 + u * .9, MAN_IN[2] + Math.cos(u * 5 + i) * .04 * u], n: 30, size: .16, alpha: .4, speed: .45 });
  dyn.l1 = labelSprite(scene, '100,000,000+ VOLTS', '#ffe45c', 112, 1400);
  dyn.l2 = labelSprite(scene, '120 VOLTS', '#ffe45c', 120);
  cast.man = new Toon(LOOK.man, scene);
  dyn.arm = new Arm3D(scene, cast.man);
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'sfxlevel', { db: -11 }); cue(0, 'musiclevel', { db: -24 }); cue(0, 'sfxduck', { k: .45 });
  // recorded effects from ses-kutuphanesi/ (ElevenLabs, 4 Aralik 2026); see ses-kutuphanesi/README.md
  const F = (t, file, extra = {}) => cue(t, 'file', { file, ...extra });
  const RAIN = 'yagmur/saganak-yagmur-cim-cati-4.wav';
  F(0, RAIN, { dur: T('Your') - .3, loop: true, gain: 2.2, fade: .2 });
  F(T('Yet') - .1, RAIN, { dur: T('survive') - T('Yet') + .55, loop: true, gain: 2.2, fadein: .15, fade: .2 });
  F(T('How') - .2, RAIN, { dur: T('second') - T('How') + .5, loop: true, gain: 2.2, fadein: .15, fade: .2 });
  F(T('Lightning', 4) - .1, RAIN, { dur: 1.3, gain: 2.2, fadein: .1, fade: .2 });
  F(T('packs') - .12, 'yildirim/yakin-yildirim-catirti-gokgurultusu-2.wav', { dur: 2.4, gain: 1.0, fade: .5 });
  F(T('fast') - .35, 'yildirim/yakin-yildirim-catirti-gokgurultusu-3.wav', { dur: 3.0, gain: 1.0, fade: .6 });
  F(T('hits') - .25, 'yildirim/yakin-yildirim-catirti-gokgurultusu-4.wav', { dur: 1.2, gain: 1.1, fade: .4 });
  cue(T('Your') - .42, 'whoosh'); cue(T('Yet') - .12, 'whoosh'); cue(T('survive') + .3, 'whoosh'); cue(T('How') - .25, 'whoosh'); cue(T('second') + .1, 'whoosh'); cue(T('Lightning', 4) - .1, 'whoosh'); cue(T('harder') + .3, 'whoosh');
  cue(T('twenty'), 'ding'); cue(T('kill'), 'buzz', { gain: .8 }); cue(T('How'), 'pop');
  cue(T('nine'), 'pop', { gain: .6 }); cue(T('survive'), 'ding', { gain: .7 });
  F(T('races') - .1, 'elektrik/elektrik-carpmasi-vizilti-kivilcim-3.wav', { offset: 3.4, dur: T('gone') - T('races'), gain: .8, fade: .1 });
  cue(T('gone'), 'simmer', { dur: .8, gain: .5 });
  F(T('live'), 'elektrik/elektrik-carpmasi-vizilti-kivilcim-4.wav', { dur: T('on') + .45 - T('live'), loop: true, gain: .7, fade: .03 });
  F(T('And', 4) - .05, 'kalp/kalp-atisi-sakin-75bpm-2.wav', { dur: T('heart') - T('And', 4) + .35, gain: 1.0, fade: .2 });
  F(T('on') + .43, 'sigorta/sigorta-atmasi-klak-2.wav', { gain: 1.0 }); cue(T('on') + .9, 'gasp', { gain: .7 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = [1.01, .99, 1.0], FACE = [1, .985, .97];
const WARM = '#ffd49a', COOL = '#c8d0f0';
const _r = V(), _f = V(), _p = V(), _q = V();
// a lightning flash envelope: a bright first stroke, a dip, a second stroke, a fading tail
function strike(t, ts) {
  const d = t - ts; if (d < -.02 || d > .7) return { k: 0, vis: false };
  const vis = (d >= -.02 && d < .07) || (d > .11 && d < .2) || (d > .26 && d < .31);
  const k = d < 0 ? 0 : vis ? (d < .07 ? 1 : d < .2 ? .8 : .45) : Math.max(0, .5 * (1 - d / .7) ** 2);
  return { k, vis };
}
export function frame(t, ctx) {
  const { cam } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const A = (w, n) => T(w, n) - 2 / FPS;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const tint = FACE.map((v, i) => v / GRADE[i]);
  const inside = cam.position.x < 2.6;
  // ---- lightning
  const sA = strike(t, T('packs')), sB = strike(t, T('fast')), sC = strike(t, T('hits'));
  dyn.boltA.visible = sA.vis; dyn.boltB.visible = sB.vis; dyn.boltC.visible = sC.vis;
  const fk = Math.max(sA.k, sB.k, sC.k);
  dyn.flash.intensity = 2.0 * fk;
  dyn.flash.position.copy(sB.k > .01 ? V(14, 30, -8) : V(16, 30, -10));
  dyn.winFlash.intensity = 26 * fk;
  dyn.skyM.color.setRGB(1 + .45 * fk, 1 + .45 * fk, 1 + .6 * fk);
  dyn.treeGlow.material.opacity = .9 * Math.max(sA.k, sC.k);
  // ---- general light: the kitchen is always warm and bright; outside a cool but bright storm light
  const breaker = ramp(t, T('on') + .42, T('on') + .46) * (1 - ramp(t, T('on') + .75, T('on') + 1.0) * .85);
  const k0 = 1 - breaker;
  if (inside) { dyn.hemi.color.set('#fff3dc'); dyn.hemi.groundColor.set('#8a7a68'); dyn.hemi.intensity = 1.6 * (.55 + .45 * k0) + .5 * fk; }
  else { dyn.hemi.color.set('#b8c4ff'); dyn.hemi.groundColor.set('#4a6a48'); dyn.hemi.intensity = 1.35 + .6 * fk; }
  dyn.pendant.intensity = 3.2 * k0; dyn.kFill.intensity = 3.0 * (.4 + .6 * k0);
  dyn.pBulb.material.color.setRGB(3.2 * k0 + .3, 2.6 * k0 + .25, 1.8 * k0 + .2);
  dyn.sky.intensity = inside ? .5 : 1.05;
  // ---- rain (outdoors only; seen from inside through the window too)
  const rp = dyn.rain.geometry.attributes.position.array;
  for (let i = 0; i < dyn.rain0.length; i++) {
    const [x, y0, z] = dyn.rain0[i]; const y = ((y0 - t * 13) % 16 + 16) % 16;
    rp[i * 6] = x + y * .06; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z; rp[i * 6 + 3] = x + (y + .5) * .06; rp[i * 6 + 4] = y + .5; rp[i * 6 + 5] = z;
  }
  dyn.rain.geometry.attributes.position.needsUpdate = true;
  dyn.rain.material.opacity = .42 + .3 * fk;
  // ---- the man: outside (hook, survive, how, the strike) or inside (the outlet), never both
  const M = cast.man; M.show(); dyn.arm.hide();
  const outBeat = t < T('Your') - .3 || (t > T('twenty') + .3 && t < T('survive') + .5) || (t > T('kill') + .3 && t < T('second') + .35) || (t > T('heart') + .2 && t < T('harder') + .4);
  const inBeat = t > T('second') + .12;
  dyn.skin.list.forEach(c => c.visible = false); dyn.spark.list.forEach(c => c.visible = false);
  dyn.manGlow.material.opacity = 0; dyn.handGlow.material.opacity = 0;
  const struck = t > T('fast') - .02, burnt = ramp(t, T('gone') - .1, T('gone') + .2);
  if (outBeat && !(t > T('heart') + .2 && t < T('harder') + .4)) {
    const [mx, my, mz] = MAN_OUT;
    M.place(mx, my, mz, cam, tint);
    let d;
    if (t < T('Your')) d = { expr: t < A('volts') ? 'surprised' : 'worried', look: .35, lookY: .75, armL: [40, 30], armR: [40, -30] };
    else if (t < T('survive') + .3) d = { expr: t < A('survive') ? 'focused' : 'grin', look: -.2, lookY: .1, armL: [20, 10], armR: t > A('survive') ? [150, 40] : [18, -10] };
    else if (!struck) d = { expr: 'worried', look: -.25, lookY: .3, armR: [150, -80], armL: [18, 10] };
    else if (t < T('gone')) {
      const j = Math.sin(t * 90) * 2;
      d = { expr: 'surprised', look: 0, lookY: .2, armL: [120 + j, 50], armR: [120 - j, -50], bob: -Math.abs(Math.sin(t * 40)) * 8 };
    } else d = { expr: t < A('second') ? 'surprised' : 'grin', look: -.3, lookY: .15, armL: [25, 12], armR: t > A('second') ? [150, 30] : [25, -12] };
    M.draw({ ...d, mouth: 0, blink: bl(1, A('volts'), A('survive'), A('How'), A('second')), lit: 1, shade: COOL, rim: { color: '#e8f0ff', a: .3 + .5 * fk } });
    M.castFrom(dyn.sky.target.position.clone().sub(dyn.sky.position).normalize(), true);
    // the flashover: current racing over the OUTSIDE of his body, from the head down both sides to the feet
    const on = ramp(t, T('fast') - .02, T('fast') + .05) * (1 - ramp(t, T('gone') - .12, T('gone') + .05));
    if (on > .01) {
      _f.copy(cam.position).sub(V(mx, 1, mz)); _f.y = 0; _f.normalize(); _r.set(_f.z, 0, -_f.x);
      const fi = Math.floor(t * FPS), R = rng(fi * 7 + 3), N = 30;
      const head = (a) => [Math.cos(a) * .25, 1.43 + Math.sin(a) * .245];
      const ptAt = (side, u) => {
        let x, y;
        if (u < .34) { const a = Math.PI / 2 - (u / .34) * (Math.PI / 2 + .55); [x, y] = head(a); }
        else if (u < .62) { const k = (u - .34) / .28; x = lerpN(.2, .17, k); y = lerpN(1.15, .62, k); }
        else { const k = (u - .62) / .38; x = lerpN(.15, .08, k); y = lerpN(.6, .03, k); }
        const j = (R() - .5) * .05;
        return _p.set(mx, 0, mz).addScaledVector(_r, side * (x + j)).setY(y + (R() - .5) * .02).addScaledVector(_f, .12).clone();
      };
      const travel = ((t - T('fast')) * 2.2) % 1;
      for (const side of [-1, 1]) {
        let prev = ptAt(side, 0);
        for (let i = 0; i < N; i++) {
          const u1 = (i + 1) / N, next = ptAt(side, u1);
          const c = dyn.skin.list[(side < 0 ? 0 : N) + i]; c.visible = true; setRod(c, prev, next); prev = next;
          const near = Math.abs(u1 - travel); c.scale.x = c.scale.z = 1 + 2.2 * Math.max(0, 1 - near * 6);
        }
      }
      dyn.skin.m.opacity = on;
      dyn.manGlow.position.set(mx, 1.0, mz).addScaledVector(_f, .1); dyn.manGlow.material.opacity = .3 * on * (.7 + .3 * Math.sin(t * 60));
    }
  } else if (inBeat) {
    const [mx, my, mz] = MAN_IN;
    const grabT = T('Grab'), held = t > T('live') && t < T('on') + .45, free = t > T('on') + .45;
    const shake = held ? 1 : 0;
    const jx = shake * Math.sin(t * 71) * .012, jz = shake * Math.cos(t * 63) * .008;
    const pull = ramp(t, T('You') - .1, T('let') + .1) * (1 - ramp(t, T('And', 4), T('And', 4) + .6) * .5) * (free ? 0 : 1);
    M.place(mx + jx + pull * .16, my, mz + jz + pull * .13, cam, tint);
    let d;
    if (t < grabT - .1) d = { expr: 'focused', look: -.5, lookY: -.35, armL: [18, 10], armR: [18, -10] };
    else if (!free) {
      const reach = t < T('live');
      d = reach ? { expr: 'neutral', look: -.6, lookY: -.4, armR: [18, -10], noArmL: true }
        : t < T('You') - .1 ? { expr: 'surprised', look: -.4, lookY: -.3, armR: [140 + Math.sin(t * 50) * 6, -40], noArmL: true, bob: Math.sin(t * 47) * 5 }
        : { expr: 'worried', look: -.35, lookY: -.15, armR: [150 + Math.sin(t * 43) * 8, -50], noArmL: true, sweat: 1, lean: 6 * pull, bob: Math.sin(t * 47) * 5 };
      // the hand: from the side, down to the wire, then clamped on it
      const k = ramp(t, grabT - .1, T('live') + .02);
      const rest = V(mx - .22, .95, mz + .05);
      const hand = rest.clone().lerp(WIRE, k); hand.x += jx * .3; hand.z += jz * .3;
      dyn.arm.set(-1, hand, { sag: .05 + .04 * pull, tint });
    } else d = { expr: t < T('on') + 1.0 ? 'surprised' : 'smile', look: -.3, lookY: .05, armL: [160, 30], armR: [25, -12], sweat: .8 };
    M.draw({ ...d, mouth: 0, blink: bl(3, A('Grab'), A('live'), A('You'), T('on') + .9), lit: 1, shade: '#e8d8c8', rim: { color: WARM, a: .3 } });
    M.castFrom(dyn.pendant.position);
    // the live wire: copper glows, sparks crawl around the hand, a blue glow pulses
    const live = held ? 1 : 0;
    dyn.copperM.color.setRGB(1.2 + 2.0 * live, .62 + 1.6 * live, .25 + 2.4 * live);
    if (held) {
      const fi = Math.floor(t * FPS), R = rng(fi * 13 + 1);
      for (const c of dyn.spark.list) {
        const a = V(WIRE.x + (R() - .5) * .08, WIRE.y + (R() - .5) * .08, WIRE.z + (R() - .2) * .06);
        const b = a.clone().add(V((R() - .5) * .07, (R() - .5) * .07, (R() - .5) * .05)); c.visible = R() < .8; setRod(c, a, b);
      }
      dyn.spark.m.opacity = 1;
      dyn.handGlow.position.copy(WIRE); dyn.handGlow.material.opacity = .9 * (.6 + .4 * Math.sin(t * 50));
    }
  } else M.hide();
  // ---- the outlet's mood: a red pulse at "kill"
  const ak = ramp(t, T('kill') - .1, T('kill') + .1) * (1 - ramp(t, T('kill') + .4, T('How') - .1));
  dyn.outletGlow.material.opacity = .85 * ak * (.75 + .25 * Math.sin(t * 20));
  // ---- labels
  dyn.l1.visible = dyn.l2.visible = false;      // the big numbers are drawn flat in overlay(), always inside the safe area
  dyn.smoke.update(t);
  // ---- look
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  const L = inside ? (cam.position.distanceTo(V(OX, OY, OZ)) < 1.2 ? focusOn(V(OX, OY, OZ), 2.4, 1.2) : focusOn(V(MAN_IN[0], 1.2, MAN_IN[2]), 2, 3))
    : focusOn(V(MAN_OUT[0], 1.2, MAN_OUT[2]), 1.6, 12);
  Object.assign(L, inside ? { sat: 1.22, lift: [.1, .09, .1], gamma: .8, bloom: .9, vignette: .08, contrast: 1.03 }
    : { sat: 1.2, lift: [.1, .1, .16], gamma: .78, bloom: 1.0 + .2 * fk, vignette: .1, contrast: 1.04 });
  L.tint = GRADE;
  L.blur = s.moving > .15 ? 16 : 0;
  return L;
}

// ---------------------------------------------------------------- 2D OVERLAYS (inside the safe area: x 8-84 %, y 10-64 %)
function egg(g, x, y, r, live, a) {
  g.save(); g.globalAlpha = a; g.translate(x, y);
  g.fillStyle = live ? '#ffffff' : '#9a94a8'; g.strokeStyle = PLUM; g.lineWidth = r * .16;
  g.beginPath(); g.ellipse(0, 0, r * .9, r, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = PLUM;
  if (live) { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * .3, -r * .1, r * .11, 0, TAU); g.fill(); } g.lineWidth = r * .1; g.beginPath(); g.arc(0, r * .2, r * .3, .2, Math.PI - .2); g.stroke(); }
  else { g.lineWidth = r * .1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * .3 - r * .1, -r * .2); g.lineTo(s * r * .3 + r * .1, 0); g.moveTo(s * r * .3 + r * .1, -r * .2); g.lineTo(s * r * .3 - r * .1, 0); g.stroke(); } }
  g.restore();
}
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H;
  // big numbers: a pill-free, outlined line of text, popped in, centred in the safe area (x 8-84 %)
  const big = (text, a, color, y) => {
    if (a < .01) return;
    let fs = w * .085; g.save(); g.font = `400 ${fs}px ${FONT}`;
    const tw = g.measureText(text).width, maxW = w * .72; if (tw > maxW) { fs *= maxW / tw; g.font = `400 ${fs}px ${FONT}`; }
    const sc = .7 + .3 * Math.min(1, a * 1.4) + .08 * Math.sin(Math.min(1, a) * Math.PI);
    g.globalAlpha = Math.min(1, a * 1.5); g.translate(w * .46, y); g.scale(sc, sc);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM; g.strokeText(text, 0, 0);
    g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
  };
  big('100,000,000+ VOLTS', ramp(t, T('hundreds') - .1, T('hundreds') + .15) * (1 - ramp(t, T('Your') - .5, T('Your') - .35)), '#ffe45c', h * .2);
  big('120 VOLTS', ramp(t, T('One') - .1, T('One') + .15) * (1 - ramp(t, T('twenty') + .2, T('twenty') + .35)), '#ffe45c', h * .2);
  // nine in ten survive: ten little egg heads, nine pop in white, the tenth stays grey
  const vis = ramp(t, T('nine') - .15, T('nine') + .05) * (1 - ramp(t, T('survive') + .3, T('survive') + .42));
  if (vis > .01) {
    const r = w * .042, x0 = w * .18, dx = w * .115, y0 = h * .17;
    for (let i = 0; i < 10; i++) {
      const row = Math.floor(i / 5), col = i % 5;
      const pop = ramp(t, T('nine') - .1 + i * .06, T('nine') + .02 + i * .06);
      const sc = .6 + .4 * pop + .12 * Math.sin(Math.min(1, pop) * Math.PI);
      g.save(); g.translate(x0 + col * dx, y0 + row * r * 2.6); g.scale(sc, sc); egg(g, 0, 0, r, i !== 9 || t < T('survive') - .1, vis * pop); g.restore();
    }
    const tl = ramp(t, T('ten') - .1, T('ten') + .1) * vis;
    if (tl > .01) {
      g.save(); g.globalAlpha = tl; g.font = `400 ${Math.round(w * .072)}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round';
      g.lineWidth = w * .018; g.strokeStyle = PLUM; g.strokeText('9 IN 10 SURVIVE', w * .46, y0 + r * 5.6); g.fillStyle = '#9ff09a'; g.fillText('9 IN 10 SURVIVE', w * .46, y0 + r * 5.6); g.restore();
    }
  }
  // the heart: a steady trace, then chaos at "stop", the heart shivers
  const hv = ramp(t, T('And', 4) - .1, T('And', 4) + .15) * (1 - ramp(t, T('heart') + .15, T('heart') + .3));
  if (hv > .01) {
    g.save(); g.globalAlpha = hv;
    const cx = w * .2, cy = h * .2, R = w * .07, bad = ramp(t, T('stop', 2) - .05, T('stop', 2) + .1);
    const beat = 1 + .1 * Math.max(0, Math.sin(t * 7.5)) ** 8 * (1 - bad) + bad * .05 * Math.sin(t * 60);
    g.translate(cx + bad * Math.sin(t * 53) * 4, cy); g.scale(beat, beat);
    g.fillStyle = '#ff5a6a'; g.strokeStyle = PLUM; g.lineWidth = R * .16;
    g.beginPath(); g.moveTo(0, R * .9); g.bezierCurveTo(-R * 1.6, -R * .1, -R * .7, -R * 1.2, 0, -R * .45); g.bezierCurveTo(R * .7, -R * 1.2, R * 1.6, -R * .1, 0, R * .9); g.fill(); g.stroke();
    g.restore(); g.save(); g.globalAlpha = hv;
    const x0 = w * .33, x1 = w * .82, yb = h * .2;
    g.fillStyle = 'rgba(20,40,40,.55)'; g.strokeStyle = PLUM; g.lineWidth = 6; g.beginPath(); g.roundRect(x0 - 16, yb - h * .05, x1 - x0 + 32, h * .1, 22); g.fill(); g.stroke();
    g.strokeStyle = '#7dffb0'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const u = i / 120, x = lerpN(x0, x1, u), tt = t - (1 - u) * 1.6;
      let y;
      if (tt < T('stop', 2)) { const ph = ((tt * 1.25) % 1 + 1) % 1; y = ph > .45 && ph < .5 ? -1 : ph > .5 && ph < .55 ? .6 : ph > .55 && ph < .6 ? -.2 : 0; }
      else y = Math.sin(tt * 37) * .45 + Math.sin(tt * 23 + 1) * .3;
      g.lineTo(x, yb + y * h * .035);
    }
    g.stroke(); g.restore();
  }
}
