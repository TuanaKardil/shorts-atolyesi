// Why doesn't a ballpoint pen leak? (ELI5 E15, 8 Dec 2026). Sources: r/explainlikeimfive ballpoint threads;
// ink viscosity ~10,000-25,000 mPa·s in maker patents (water ~1), so "about ten thousand times thicker";
// ball 0.3-1.2 mm (0.7 mm common), socket within ~1 % of the ball; warm ink thins (leaks near body heat);
// fountain pens flooded at altitude (lower air pressure), the RAF ordered 30,000+ Biros (Guinness, Smithsonian; on sale 1944/45).
// Hook (KANAL.md): frame 0 is the pop: a man's pen bursts in his shirt pocket, blue ink sprays, a stain blooms.
// Three sets, joined by whip pans: the office, the MACRO world (a giant cutaway of the pen tip on a sheet of paper),
// and a 1940s bomber cabin (sepia).
import * as THREE from 'three';
import { flat, rng } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ------------------------------------------------------------------ real props (Poly Haven, CC0) under assets/polyhaven/
const PH = '/assets/polyhaven/', gltf = new GLTFLoader(), texL = new THREE.TextureLoader();
const cache = {};
async function ph(name, { s = 1, pos = [0, 0, 0], ry = 0, tint } = {}) {
  cache[name] ||= gltf.loadAsync(`${PH}${name}/${name}.gltf`);
  const o = (await cache[name]).scene.clone(true); o.scale.setScalar(s); o.position.set(...pos); o.rotation.y = ry;
  o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (tint && !/glass|leaves|dirt/i.test(m.material.name)) { m.material = m.material.clone(); m.material.color.set(tint); } });
  return o;
}
function sitOn(o, [x, y, zBack]) {       // move o so its box is centred on x, its bottom at y, its back at zBack
  o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  o.position.x += x - c.x; o.position.y += y - b.min.y; if (zBack !== undefined) o.position.z += zBack - b.min.z;
}
function phMat(name, files, rep, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...opts });
  for (const [k, f] of Object.entries(files)) { const t = texL.load(`${PH}${name}/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; m[k] = t; }
  return m;
}

export const NAME = 'tukenmez-kalem';
export const FPS = 30;
export let DUR = 38;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .7, radius: .3 }, fxaa: true };

const FONT = '"Lilita One", "Arial Black", sans-serif';
const S = smoother, ramp = (t, a, b) => S((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
let W; const cast = {}, dyn = {};
const M = V(40, 0, 0), B = V(-40, 0, 0);          // the macro world, the bomber
const MAN = V(.1, 0, -1.78), PILOT = V(-40.05, 0, -1.72);
const INK = '#1f3fb8', BURST = .35;     // the hook: the pen trembles and oozes, then bursts at BURST
function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }
function blobTex(seed, col = INK) {        // an ink stain: a soft-edged irregular blob with a darker rim and a few satellite drops
  return canvasTex(256, 256, (g, w, h) => {
    const R = rng(seed); g.fillStyle = col; g.beginPath();
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 70 + 22 * Math.sin(a * 3 + R() * 2) + 12 * Math.sin(a * 7) + R() * 8; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.globalAlpha = .9; g.fill(); g.globalAlpha = .5; g.lineWidth = 8; g.strokeStyle = '#10226e'; g.stroke(); g.globalAlpha = 1;
    for (let i = 0; i < 7; i++) { const a = R() * TAU, r = 95 + R() * 25; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4 + R() * 7, 0, TAU); g.fill(); }
  });
}
// a real pen (from stationery_supplies), re-centred so its TIP is the origin and it points along +x
function penFrom(src, name, s, { keepTop = 0 } = {}) {
  const m = src.getObjectByName(name).clone(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1);
  m.geometry = m.geometry.clone(); m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
  m.geometry.translate(-bb.min.x, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  if (keepTop) {          // collapse everything below the last keepTop metres onto that line (a pen in a pocket shows only its top)
    const P = m.geometry.attributes.position, L = bb.max.x - bb.min.x, cut = L - keepTop;
    for (let i = 0; i < P.count; i++) if (P.getX(i) < cut) P.setX(i, cut);
    P.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.scale.setScalar(s); g.userData.len = (bb.max.x - bb.min.x) * s; return g;
}
const X = V(1, 0, 0);
function aimPen(p, tip, dir) { p.position.copy(tip); p.quaternion.setFromUnitVectors(X, dir.clone().normalize()); }

// ------------------------------------------------------------------ THE OFFICE
async function office(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), phMat('laminate_floor_02', { map: 'laminate_floor_02_diff_1k.jpg', normalMap: 'laminate_floor_02_nor_gl_1k.jpg', roughnessMap: 'laminate_floor_02_rough_1k.jpg' }, [4, 3.5], { color: '#e8d4bc' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const pl = { normalMap: 'plastered_wall_04_nor_gl_1k.jpg' };
  const wallM = phMat('plastered_wall_04', pl, [3, 1.5], { color: '#cfe0e6', normalScale: new THREE.Vector2(.8, .8) });
  const wallM2 = phMat('plastered_wall_04', pl, [3, 1.5], { color: '#c2d6de', normalScale: new THREE.Vector2(.8, .8) });
  // back wall with a window opening at x -2.0 .. -0.8, y 1.1 .. 2.4
  g.add(box(2.0, 5, .1, wallM, -3.0, 2.5, -2.3)); g.add(box(4.8, 5, .1, wallM, 1.6, 2.5, -2.3));
  g.add(box(1.2, 1.1, .1, wallM, -1.4, .55, -2.3)); g.add(box(1.2, 2.6, .1, wallM, -1.4, 3.7, -2.3));
  g.add(box(.1, 5, 8, wallM2, -4.0, 2.5, 1.6)); g.add(box(.1, 5, 8, wallM2, 4.0, 2.5, 1.6));
  g.add(box(8, .12, .04, flat('#ffffff'), 0, .06, -2.24));
  dyn.winCan = document.createElement('canvas'); dyn.winCan.width = 192; dyn.winCan.height = 208;
  dyn.winTex = new THREE.CanvasTexture(dyn.winCan); dyn.winTex.colorSpace = THREE.SRGBColorSpace;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), new THREE.MeshBasicMaterial({ map: dyn.winTex })); win.position.set(-1.4, 1.75, -2.36); g.add(win);
  for (const [w, h, x, y] of [[1.3, .08, -1.4, 2.42], [1.3, .08, -1.4, 1.08], [.08, 1.4, -2.04, 1.75], [.08, 1.4, -.76, 1.75], [.05, 1.3, -1.4, 1.75], [1.2, .04, -1.4, 1.75]]) g.add(box(w, h, .08, flat('#ffffff'), x, y, -2.28));
  g.add(box(1.45, .04, .16, flat('#ffffff'), -1.4, 1.06, -2.2));
  // the desk and what is on it, each measured and set on the top
  const desk = await ph('metal_office_desk'); g.add(desk); sitOn(desk, [0, 0, -1.62]);
  dyn.deskTop = new THREE.Box3().setFromObject(desk.getObjectByName('metal_office_desk')).max.y;
  const top = dyn.deskTop;
  const lap = await ph('classic_laptop', { ry: Math.PI - .25 }); g.add(lap); sitOn(lap, [-.55, top, -1.58]);
  const lamp = await ph('desk_lamp_arm_01', { ry: -.6 }); g.add(lamp); sitOn(lamp, [.78, top, -1.6]);
  const ss = await ph('stationery_supplies', { s: 1.3 }); dyn.ss = ss;
  const cup = ss.getObjectByName('stationery_supplies_pencilcup').clone(); cup.scale.setScalar(1.3); cup.position.set(0, 0, 0);
  const cupG = new THREE.Group(); cupG.add(cup); g.add(cupG); sitOn(cupG, [.5, top, -1.6]);
  for (const [n, a] of [['stationery_supplies_pencil_new_a', .1], ['stationery_supplies_pencil_used', -.15], ['stationery_supplies_pen_red', .25]]) {
    const p = penFrom(ss, n, 1.3); const c = new THREE.Box3().setFromObject(cupG).getCenter(V()); g.add(p);
    aimPen(p, V(c.x + a * .05, top + .01, c.z + a * .03), V(Math.sin(a) * .25, 1, Math.cos(a * 3) * .12));
  }
  const pads = await ph('office_notepads', { s: 1.3 });
  const pad = pads.getObjectByName('office_notepads_yellow_pad').clone(); pad.position.set(0, 0, 0); pad.scale.setScalar(1.3);
  const padG = new THREE.Group(); padG.add(pad); padG.rotation.y = .12; g.add(padG); sitOn(padG, [.28, top, -1.42]);
  const pb = new THREE.Box3().setFromObject(padG); dyn.pad = { c: pb.getCenter(V()), y: pb.max.y, ry: .12 };
  const stack = pads.getObjectByName('office_notepads_a4_stack').clone(); stack.position.set(0, 0, 0); stack.scale.setScalar(1.3);
  const stG = new THREE.Group(); stG.add(stack); stG.rotation.y = -.3; g.add(stG); sitOn(stG, [-.2, top, -1.58]);
  const stp = await ph('vintage_stapler', { s: 1.2, ry: .5 }); g.add(stp); sitOn(stp, [-.12, top + .013, -1.5]);
  // the writing on the pad: a scribble drawn as the pen moves
  dyn.inkCan = document.createElement('canvas'); dyn.inkCan.width = 512; dyn.inkCan.height = 640;
  dyn.inkTex = new THREE.CanvasTexture(dyn.inkCan); dyn.inkTex.colorSpace = THREE.SRGBColorSpace;
  const wr = new THREE.Mesh(new THREE.PlaneGeometry(.24, .3), new THREE.MeshBasicMaterial({ map: dyn.inkTex, transparent: true, depthWrite: false }));
  wr.rotation.set(-Math.PI / 2, 0, .12); wr.position.copy(dyn.pad.c); wr.position.y = dyn.pad.y + .0015; wr.renderOrder = 2; g.add(wr); dyn.wr = wr;
  dyn.scribble = []; { const R = rng(7); let x = 40, y = 120; for (let line = 0; line < 3; line++) { x = 50; y = 140 + line * 110; for (let i = 0; i < 60; i++) { x += 6.5; y += Math.sin(i * 1.3 + line) * 9 + (R() - .5) * 6; dyn.scribble.push([x, y + Math.sin(i * .7) * 14]); } } }
  // corner plant, the clock on the wall, a chair
  g.add(await ph('potted_plant_02', { s: 1.7, pos: [-3.2, 0, -1.7] }));
  const clock = await ph('wall_clock', { s: 2.1, pos: [1.35, 2.15, -2.25] }); g.add(clock);
  const hand = n => clock.getObjectByName(n);
  dyn.hands = [[hand('wall_clock_hours_hand'), Math.atan2(-.077, .055)], [hand('wall_clock_minute_hand'), Math.atan2(.1, .064)], [hand('wall_clock_second_hand'), Math.PI]];
  const ch = await ph('modern_arm_chair_01', { ry: -.7 }); g.add(ch); sitOn(ch, [2.3, 0, -1.6]);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); win.castShadow = false; wr.castShadow = false;
}
function sky(k) {             // the office window: city at noon -> late, warm afternoon (k 0..1)
  const c = dyn.winCan.getContext('2d'), w = 192, h = 208;
  const top = new THREE.Color('#5aa0e8').lerp(new THREE.Color('#f0a060'), k * .8), bot = new THREE.Color('#d8ecff').lerp(new THREE.Color('#ffd8a0'), k);
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(1, '#' + bot.getHexString()); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const R = rng(3); c.fillStyle = '#' + new THREE.Color('#8fa6bf').lerp(new THREE.Color('#b0828a'), k).getHexString();
  for (let x = 0; x < w; x += 22) { const bh = 50 + R() * 90; c.fillRect(x, h - bh, 20, bh); }
  c.fillStyle = 'rgba(255,240,190,.75)'; for (let x = 3; x < w; x += 22) for (let y = h - 30; y > h - 120; y -= 14) if (R() > .55) c.fillRect(x + 4, y, 4, 6);
  dyn.winTex.needsUpdate = true;
}

// ------------------------------------------------------------------ THE MACRO WORLD: a cutaway of the tip, ball 0.3 m (x 430)
const BR = .3;       // ball radius in this world
const TILT = .5;     // the pen leans back (toward -x) by this angle
function halfLathe(pts, mat) {      // the back half of a solid of revolution, with its two cut faces
  const g = new THREE.Group(), v = pts.map(([r, y]) => new THREE.Vector2(r, y)); v.push(v[0].clone());
  g.add(new THREE.Mesh(new THREE.LatheGeometry(v, 64, Math.PI / 2, Math.PI), mat));
  const shape = new THREE.Shape(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  const capR = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat), capL = capR.clone(); capL.scale.x = -1; g.add(capR, capL);
  return g;
}
function macro(scene) {
  const g = new THREE.Group(); g.position.copy(M); scene.add(g);
  const paperT = canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#f7f6ef'; c.fillRect(0, 0, w, h); const R = rng(11);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${150 + R() * 60},${150 + R() * 60},${140 + R() * 60},${R() * .08})`; c.fillRect(R() * w, R() * h, 1 + R() * 6, 1 + R() * 2); }   // fibres
    c.fillStyle = 'rgba(110,160,220,.55)'; c.fillRect(0, h * .22, w, 18); c.fillRect(0, h * .78, w, 18);                                                  // two ruled lines
  });
  paperT.wrapS = paperT.wrapT = THREE.RepeatWrapping; paperT.repeat.set(3, 3);
  const paper = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ map: paperT, color: '#d8d4c8', roughness: .95 })); paper.rotation.x = -Math.PI / 2; paper.receiveShadow = true; g.add(paper);
  // the tip: brass socket, steel ball, blue paste
  const tip = new THREE.Group(); tip.position.set(0, BR, 0); tip.rotation.z = TILT; g.add(tip); dyn.tip = tip; dyn.tip0 = tip.position.clone();
  const brass = new THREE.MeshStandardMaterial({ color: '#d9c08a', metalness: .85, roughness: .32, side: THREE.DoubleSide });
  const cutFace = new THREE.MeshStandardMaterial({ color: '#c8ab6e', metalness: .6, roughness: .45, side: THREE.DoubleSide });
  const sock = halfLathe([[.262, -.17], [.30, -.17], [.42, .05], [.95, 2.4], [1.0, 4.8], [.66, 4.8], [.66, 1.6], [.15, 1.05], [.15, .30], [.31, .18], [.31, -.06]], brass);
  sock.children[1].material = sock.children[2].material = cutFace; tip.add(sock);
  const inkM = new THREE.MeshStandardMaterial({ color: INK, roughness: .22, metalness: .05, side: THREE.DoubleSide });
  dyn.inkM = inkM;
  tip.add(halfLathe([[0, .30], [.15, .30], [.15, 1.05], [.66, 1.6], [.66, 4.2], [0, 4.2]], inkM));
  // the plastic barrel around the brass, cut the same way, clear-ish (opaque so it never vanishes behind characters)
  tip.add(halfLathe([[1.0, 4.4], [1.28, 4.4], [1.28, 9], [1.0, 9]], new THREE.MeshStandardMaterial({ color: '#cfe0f2', roughness: .15, metalness: 0, side: THREE.DoubleSide })));
  tip.add(halfLathe([[0, 4.8], [.66, 4.8], [.66, 9], [0, 9]], inkM));
  const ballT = canvasTex(512, 256, (c, w, h) => {                // steel with a wet coat of ink on part of it (so we see it roll)
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfe4ea'); gr.addColorStop(1, '#9aa3ae'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = INK; c.globalAlpha = .85; const R = rng(5);
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(R() * w, h * (.3 + R() * .4), 30 + R() * 60, 18 + R() * 30, R(), 0, TAU); c.fill(); }
  });
  dyn.ball = new THREE.Mesh(new THREE.SphereGeometry(BR, 48, 32), new THREE.MeshStandardMaterial({ map: ballT, metalness: .9, roughness: .18 })); tip.add(dyn.ball);
  // the line it leaves, the drip and the puddle (the warm, runny ink)
  const lineT = canvasTex(64, 256, (c, w, h) => { c.fillStyle = INK; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(16,30,110,.6)'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); });
  dyn.line = new THREE.Mesh(new THREE.PlaneGeometry(1, .42), new THREE.MeshStandardMaterial({ map: lineT, roughness: .3 })); dyn.line.rotation.x = -Math.PI / 2; dyn.line.position.y = .004; g.add(dyn.line);
  dyn.drop = new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16), inkM); g.add(dyn.drop);
  dyn.puddle = new THREE.Mesh(new THREE.SphereGeometry(.5, 32, 16, 0, TAU, 0, Math.PI / 2), inkM); dyn.puddle.scale.y = .12; g.add(dyn.puddle);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); paper.castShadow = false;
}

// ------------------------------------------------------------------ THE BOMBER CABIN (1940s, sepia)
async function bomber(scene) {
  const g = new THREE.Group(); g.position.copy(B); scene.add(g);
  const plateT = canvasTex(512, 512, (c, w, h) => {           // riveted panels
    c.fillStyle = '#7f8a66'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5c6448'; c.lineWidth = 4;
    for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 170) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = '#4e5640'; for (let x = 8; x < w; x += 128) for (let y = 10; y < h; y += 16) { c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 112, y, 2.5, 0, TAU); c.fill(); }
  });
  plateT.wrapS = plateT.wrapT = THREE.RepeatWrapping; plateT.repeat.set(4, 3);
  const plate = new THREE.MeshStandardMaterial({ map: plateT, roughness: .75, metalness: .3, side: THREE.BackSide });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 9, 48, 1, true), plate); tube.rotation.z = Math.PI / 2; tube.position.set(0, 1.0, 0); g.add(tube);
  const floorT = plateT.clone(); floorT.repeat.set(6, 3); floorT.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.8), new THREE.MeshStandardMaterial({ map: floorT, color: '#9a9a8a', roughness: .8, metalness: .4 })); floor.rotation.x = -Math.PI / 2; floor.position.y = .001; g.add(floor);
  const rib = new THREE.MeshStandardMaterial({ color: '#5a6248', roughness: .6, metalness: .4 });
  for (let x = -4; x <= 4; x += 1.4) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.55, .05, 8, 48, Math.PI), rib); r.rotation.y = Math.PI / 2; r.rotation.x = Math.PI; r.position.set(x, 1.0, 0); r.rotation.order = 'YXZ'; r.rotation.set(Math.PI, Math.PI / 2, 0); g.add(r); }
  // portholes on the back wall: clouds rushing past
  dyn.cloudCan = document.createElement('canvas'); dyn.cloudCan.width = 256; dyn.cloudCan.height = 256;
  dyn.cloudTex = new THREE.CanvasTexture(dyn.cloudCan); dyn.cloudTex.colorSpace = THREE.SRGBColorSpace;
  for (const x of [-1.5, 1.3]) {
    const z = -Math.sqrt(2.6 * 2.6 - .6 * .6) + .1;
    const pane = new THREE.Mesh(new THREE.CircleGeometry(.32, 40), new THREE.MeshBasicMaterial({ map: dyn.cloudTex })); pane.position.set(x, 1.6, z + .02); g.add(pane);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.33, .045, 10, 40), new THREE.MeshStandardMaterial({ color: '#3a3a30', metalness: .7, roughness: .4 })); ring.position.set(x, 1.6, z + .05); g.add(ring);
  }
  // the chart table (a military crate), map, radio, compass
  const crate = await ph('wooden_military_crate', { s: 1.8 }); g.add(crate); sitOn(crate, [B.x, 0, -1.55]);
  g.updateWorldMatrix(true, true); const cb = new THREE.Box3().setFromObject(crate); dyn.cb = cb; dyn.chartTop = cb.max.y; const ctop = cb.max.y - B.y;
  const mapT = canvasTex(768, 512, (c, w, h) => {
    c.fillStyle = '#e8dcb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#bcd0c0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .45, 0); c.bezierCurveTo(w * .35, h * .3, w * .5, h * .5, w * .3, h); c.lineTo(0, h); c.fill();
    c.strokeStyle = 'rgba(90,70,40,.35)'; c.lineWidth = 2; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = '#a0302a'; c.lineWidth = 5; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(w * .15, h * .8); c.lineTo(w * .55, h * .45); c.lineTo(w * .85, h * .3); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#a0302a'; for (const [x, y] of [[.15, .8], [.55, .45], [.85, .3]]) { c.beginPath(); c.arc(w * x, h * y, 9, 0, TAU); c.fill(); }
  });
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .7), new THREE.MeshStandardMaterial({ map: mapT, roughness: .9 })); map.rotation.set(-Math.PI / 2, 0, .05);
  const cc = cb.getCenter(V()).sub(B); map.position.set(cc.x + .1, ctop + .003, cc.z - .05); g.add(map); dyn.map = map;
  const radio = await ph('vintage_radio_transceiver', { s: .9, ry: .4 }); g.add(radio); sitOn(radio, [B.x - .82, dyn.chartTop, cb.min.z + .05]);
  const comp = await ph('seadogs_compass', { s: 1.6, ry: .3 }); g.add(comp); sitOn(comp, [B.x + .52, dyn.chartTop + .003, cb.min.z + .55]);
  // the fountain pen on the map and its flood of ink
  dyn.fpen = penFrom(dyn.ss, 'stationery_supplies_pen_fancy', 1.6); scene.add(dyn.fpen);
  dyn.fBlob = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.MeshStandardMaterial({ map: blobTex(21, '#1a2a6a'), transparent: true, depthWrite: false, roughness: .2 }));
  dyn.fBlob.rotation.x = -Math.PI / 2; dyn.fBlob.renderOrder = 2; scene.add(dyn.fBlob);
  // three crates of ballpoints: one open, full of pens
  const CR = V(2.55, 0, -1.2);
  const c1 = await ph('wooden_military_crate', { s: 1.15, ry: .15 }); c1.getObjectByName('wooden_military_crate_lid').visible = false; g.add(c1); sitOn(c1, [B.x + CR.x, 0, CR.z - .35]);
  const c1b = new THREE.Box3().setFromObject(c1); dyn.crateC = c1b.getCenter(V());
  const c2 = await ph('wooden_military_crate', { s: 1.15, ry: -.1 }); g.add(c2); sitOn(c2, [B.x + CR.x + .1, 0, CR.z - 1.25]);
  const c3 = await ph('wooden_military_crate', { s: 1.15, ry: .05 }); g.add(c3); sitOn(c3, [B.x + CR.x + .05, new THREE.Box3().setFromObject(c2).max.y, CR.z - 1.2]);
  dyn.cratePens = [];
  { const R = rng(9), w = c1b.max.x - c1b.min.x - .16, d = c1b.max.z - c1b.min.z - .14;
    for (let i = 0; i < 42; i++) { const p = penFrom(dyn.ss, i % 5 ? 'stationery_supplies_pen_blue' : 'stationery_supplies_pen_red', 1.4); scene.add(p);
      const row = i % 7, layer = Math.floor(i / 21), u = (Math.floor(i / 7) % 3) / 2;
      aimPen(p, V(c1b.min.x + .08 + u * (w - .22) + R() * .03, c1b.max.y - .045 + layer * .012 + R() * .004, c1b.min.z + .07 + row / 6 * d), V(1, (R() - .5) * .05, (R() - .5) * .25)); dyn.cratePens.push(p); } }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); tube.castShadow = false;
}
function clouds(t) {
  const c = dyn.cloudCan.getContext('2d'), w = 256, h = 256;
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb0e8'); gr.addColorStop(1, '#d8e8f8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const R = rng(4); c.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < 9; i++) { const y = 30 + R() * 200, sp = 220 + R() * 160, x = ((R() * 600 - t * sp) % 600 + 600) % 600 - 150, r = 25 + R() * 40;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r, y + 8, r * .8, 0, TAU); c.arc(x - r * .9, y + 10, r * .7, 0, TAU); c.fill(); }
  dyn.cloudTex.needsUpdate = true;
}

export const LOOK = {
  man: { cloth: '#f4f6fa', clothDark: '#c8d2e0', buttons: '#7a8aa8', height: 1.74, headW: 268, headH: 252, collar: true, pocket: true },
  pilot: { cloth: '#7a7a4a', clothDark: '#565630', buttons: '#c8a050', height: 1.74, headW: 268, headH: 250, collar: true, hat: 'cap', hatColor: '#5a3a24', mustache: '#5a3a24' },
};

export async function setup(ctx) {
  W = wordTimes(ctx.words); const T = W; const { scene } = ctx;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  scene.background = new THREE.Color('#e6edf2');
  await office(scene); macro(scene); await bomber(scene);
  const pm = new THREE.PMREMGenerator(ctx.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .4;
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 30 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  scene.add(sun, sun.target); dyn.sun = sun;
  dyn.hemi = new THREE.HemisphereLight('#e8f0ff', '#d8c0a0', .85); scene.add(dyn.hemi);
  // the people
  cast.man = new Toon(LOOK.man, scene); dyn.arm = new Arm3D(scene, cast.man);
  cast.pilot = new Toon(LOOK.pilot, scene); dyn.parm = new Arm3D(scene, cast.pilot);
  // the man's pen: whole (in his hand) and its pocket version (only the top shows above the pocket)
  dyn.pen = penFrom(dyn.ss, 'stationery_supplies_pen_blue', 1.4); scene.add(dyn.pen);
  dyn.penPk = penFrom(dyn.ss, 'stationery_supplies_pen_blue', 1.4, { keepTop: .06 }); scene.add(dyn.penPk);
  dyn.ppen = penFrom(dyn.ss, 'stationery_supplies_pen_blue', 1.6); scene.add(dyn.ppen);         // the pilot's new ballpoint
  // the stain on his shirt (on the character layer, in front of the card), the glow of a warm pocket
  dyn.stain = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), new THREE.MeshBasicMaterial({ map: blobTex(3), transparent: true, depthWrite: false }));
  dyn.stain.layers.set(1); dyn.stain.renderOrder = 3; scene.add(dyn.stain);
  dyn.glow = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,150,60,.85)'); r.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  dyn.glow.layers.set(1); dyn.glow.renderOrder = 4; scene.add(dyn.glow);
  // the spray of the pop: drops fly from the pocket and land on the desk as dots
  const dropM = new THREE.MeshStandardMaterial({ color: INK, roughness: .2 }), R = rng(17);
  dyn.spray = []; dyn.dots = [];
  for (let i = 0; i < 22; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.012 + R() * .012, 10, 8), dropM); m.castShadow = true; scene.add(m);
    const a = (R() - .5) * 2.2, v = V(Math.sin(a) * (.6 + R() * .8), 1.4 + R() * 1.4, .5 + R() * 1.0);
    dyn.spray.push({ m, v });
    const d = new THREE.Mesh(new THREE.CircleGeometry(.012 + R() * .012, 16), dropM); d.rotation.x = -Math.PI / 2; scene.add(d); dyn.dots.push(d);
  }
  // ---- camera: whip pans between the three sets (no hard cuts)
  const t = T, m = (x, y, z) => [M.x + x, M.y + y, M.z + z], b = (x, y, z) => [B.x + x, B.y + y, B.z + z];
  const keys = [
    { t: 0, pos: [.05, 1.2, -.12], look: [.0, 1.14, -1.8], fov: 50, roll: -3, creep: .5, drift: .02 },                          // the ooze: chest and face, pushing in
    { t: BURST - .02, dur: .1, pos: [.05, 1.2, -.12], look: [.0, 1.16, -1.8], fov: 43, roll: 2, creep: .45, drift: .02 },        // the pop: a punch in
    { t: 1.15, dur: .45, move: 'whip', pos: [1.25, .92, .55], look: [.1, 1.3, -1.7], fov: 52, creep: .55, drift: .03 },         // low 3/4: the room
    { t: t('Why') - .35, dur: .4, pos: [.55, 1.12, -.3], look: [.06, 1.26, -1.75], fov: 46, creep: .65, drift: .02 },           // up at his face
    { t: t('pen', 2) - .3, dur: .35, move: 'whip', pos: [.22, .98, -.38], look: [.2, 1.36, -1.75], fov: 52, roll: 3, creep: .7, drift: .02 }, // low left: he holds it up
    { t: t('hole') - .5, dur: .5, move: 'whip', pos: m(4.5, 4.2, 13), look: m(-1.2, 2.8, 0), fov: 38, creep: .6, drift: .03 },  // the cutaway: a tube of ink
    { t: t('So') - .3, dur: .5, move: 'whip', pos: [.5, 1.78, -.45], look: [.2, 1.27, -1.55], fov: 58, creep: .35, drift: .02 },     // from above: tip down, shake
    { t: t('Because') - .3, dur: .5, move: 'whip', pos: m(-1.8, 4.6, 6.2), look: m(-1.5, 3.2, 0), fov: 38, creep: .7, drift: .02 },   // the paste in the tube
    { t: t("It's") - .2, dur: .45, pos: m(2.4, 1.9, 6.5), look: m(-.6, 1.8, 0), fov: 40, creep: .6, drift: .03 },               // down to the tip
    { t: t('About') - .3, dur: .5, move: 'whip', pos: [-.9, .9, .9], look: [.05, 1.32, -1.7], fov: 54, roll: -3, creep: .6, drift: .03 },   // low left wide: 10,000x
    { t: t('And') - .1, dur: .45, move: 'whip', pos: m(1.4, 1.2, 3.6), look: m(-.1, .5, 0), fov: 36, creep: .8, drift: .02 },     // the ball in its socket
    { t: t('fits') - .25, dur: .5, pos: m(.9, .8, 2.2), look: m(-.1, .5, 0), fov: 32, creep: .9, drift: .015 },                  // in on the gap
    { t: t('past') - .1, dur: .5, pos: m(-.5, 1.1, 2.6), look: m(-.2, .6, 0), fov: 34, creep: .6, drift: .015 },
    { t: t('When') - .3, dur: .45, move: 'whip', pos: [.3, 1.0, -.42], look: [.22, 1.22, -1.6], fov: 58, creep: .6, drift: .02 },   // desk level: he writes
    { t: t('rolls') - .3, dur: .45, move: 'whip', pos: m(3.0, 2.2, 6.2), look: m(1.3, .8, 0), fov: 38, creep: .5, drift: .02 },   // the ball rolls
    { t: t('But') - .25, dur: .45, move: 'whip', pos: [-1.2, 1.7, 2.2], look: [.05, 1.32, -1.8], fov: 54, creep: .5, drift: .03 },   // the day goes by
    { t: t('shirt', 2) - .3, dur: .45, pos: [.05, 1.22, -.12], look: [.0, 1.25, -1.8], fov: 50, creep: .5, drift: .02 },          // the warm pocket, pushing in
    { t: t('runny') - .35, dur: .45, move: 'whip', pos: m(4.2, 1.0, 3.8), look: m(2.4, .4, 0), fov: 36, creep: .7, drift: .02 },     // the drip
    { t: t('Now') - .2, dur: .45, move: 'whip', pos: [.5, 1.3, .3], look: [.1, 1.2, -1.75], fov: 50, roll: 7, creep: .7, drift: .02 },   // "now the crazy part": tilted
    { t: t('World') - .45, dur: .55, move: 'whip', pos: b(.8, .9, 1.9), look: b(0, 1.3, -1.6), fov: 56, creep: .5, drift: .03 },   // the bomber, low
    { t: t('opposite') - .2, dur: .45, pos: b(-.7, 1.3, .5), look: b(.02, 1.15, -1.6), fov: 48, creep: .6, drift: .02 },
    { t: t('Their') - .3, dur: .45, pos: b(.55, 1.25, -.45), look: b(.22, .76, -1.28), fov: 42, creep: .8, drift: .02 },        // the leaking fountain pen
    { t: t('So', 3) - .3, dur: .5, move: 'whip', pos: b(1.6, 1.0, .7), look: b(2.55, .75, -1.4), fov: 46, creep: .6, drift: .03 },   // crates of ballpoints
    { t: t('these') - .3, dur: .45, move: 'whip', pos: b(.3, .95, .8), look: b(0, 1.3, -1.6), fov: 50, creep: .6, drift: .02 },   // the pilot, happy, from below
    { t: t("That's") - .3, dur: .55, move: 'whip', pos: [.5, 1.28, .25], look: [.1, 1.15, -1.75], fov: 50, creep: .5, drift: .02 },   // back home
    { t: t('famous') - .1, dur: 1.6, pos: [.25, 1.25, -.05], look: [.06, 1.16, -1.75], fov: 46, creep: .4, drift: .02 },          // end on him
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  dyn.cam = new CamPath(keys, { fps: FPS }); dyn.cam.kick(BURST, 1.2).kick(t('World') + .3, .4).kick(t('opposite'), .3).kick(t('sky'), .3);
  // ---- sound
  const cue = (tt, type, extra = {}) => CUES.push({ t: +tt.toFixed(3), type, ...extra });
  const F = (tt, file, extra = {}) => cue(tt, 'file', { file, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'bedgap', { speech: 14, gap: -4 }); cue(0, 'sfxlevel', { db: -10 }); cue(0, 'musiclevel', { db: -22 }); cue(0, 'sfxduck', { k: .35 });
  const POP = 'ofis/kalem-patlama-murekkep-1.wav', DRONE = 'ucak/pervaneli-ucak-kabin-ugultusu-2.wav', TICK = 'ev/saat-hizli-tiktak-2.wav', CHING = 'para/yazar-kasa-ka-ching-1.wav';
  F(BURST - .05, POP, { offset: .1, dur: 1.4, gain: 1.0, fade: .3 }); cue(1.15, 'whoosh', { gain: .6 });
  for (const w of [['pen', 2], ['hole'], ['So'], ['Because'], ['About'], ['And'], ['When'], ['rolls'], ['But'], ['runny'], ['Now'], ['So', 3], ['these'], ["That's"]]) cue(t(...w) - .25, 'whoosh', { gain: .45 });
  cue(t('About'), 'ding', { gain: .4 }); cue(t('tiny'), 'pop', { gain: .45 });
  cue(t('write') - .05, 'pen', { dur: t('rolls') - t('write') + .1 }); cue(t('rolls'), 'pen', { dur: 1.4 });
  F(t('But') + .2, TICK, { dur: 1.2, gain: .7, fade: .2 }); cue(t('runny') - .1, 'boing', { gain: .3 });
  F(t('World') - .5, DRONE, { dur: t("That's") - t('World') + .2, loop: true, gain: .55, fadein: .4, fade: .4 });
  cue(t('thirty'), 'pop', { gain: .4 }); F(t('thirty') + .1, CHING, { dur: 1.2, gain: .55, fade: .3 });
  cue(t('famous') + .2, 'pop', { gain: .35 });
}

// ------------------------------------------------------------------ PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx, T = W, s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1]; cam.up.set(0, 1, 0); cam.lookAt(s.look);
  if (s.roll) cam.rotateZ(s.roll * Math.PI / 180);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const where = cam.position.x > 20 ? 'macro' : cam.position.x < -20 ? 'bomber' : 'office';
  // ---- sun follows the set, so every set has real cast shadows
  const at = where === 'macro' ? M.clone().add(V(0, .5, 0)) : where === 'bomber' ? B.clone().add(V(.5, .5, -1)) : V(0, .8, -1.4);
  const day = ramp(t, T('But') + .1, T('shirt', 2));
  dyn.sun.target.position.copy(at); dyn.sun.position.copy(at).add(where === 'macro' ? V(-3, 7, 5) : V(-2.6 + 2 * day, 5.5 - 1.5 * day, 5));
  dyn.sun.color.set('#fff1dc').lerp(new THREE.Color('#ffc890'), day * (where === 'office' ? 1 : 0));
  sky(day);
  { const h = 12.2 + 5 * day, ang = [TAU * ((h % 12) / 12), TAU * (h % 1), TAU * ((h * 60) % 1)]; dyn.hands.forEach(([n, rest], i) => { n.rotation.z = -(ang[i] - rest); }); }
  clouds(t);
  // ---- the man
  const Mn = cast.man, ink = (.28 + .1 * ramp(t, 0, BURST) + .62 * ramp(t, BURST, BURST + .6)) * (1 + .25 * ramp(t, T('runny') - .2, T('runny') + .5));
  Mn.show(); Mn.place(MAN.x, MAN.y, MAN.z, cam); Mn.castFrom(dyn.sun.position);
  const pocketTop = Mn.toWorld(-37, 506, .012), pocketMid = Mn.toWorld(-37, 540, .008);
  dyn.pocketScr = pocketTop.clone();
  // phases: what he does with the pen
  const ph = t < T('pen', 2) - .2 ? 'pocket' : t < T('hole') ? 'show' : t < T('So') - .2 ? 'show' : t < T('Because') ? 'shake' : t < T('About') - .3 ? 'show'
    : t < T('When') - .3 ? 'show' : t < T('But') ? 'write' : t < T('shirt', 2) - .3 ? 'put' : t < T("That's") ? 'pocket' : 'show';
  const P = dyn.pen, PK = dyn.penPk; let face = { expr: 'neutral', look: 0, lookY: 0 };
  if (ph === 'pocket') {
    P.visible = false; PK.visible = true; dyn.arm.hide();
    const shiver = t < BURST ? V(Math.sin(t * 90) * .006, Math.abs(Math.sin(t * 70)) * .004, 0) : V();
    aimPen(PK, pocketTop.clone().add(shiver).addScaledVector(V(-.15, 1, 0).normalize(), -(PK.userData.len - .06 * 1.4)), V(-.15 + shiver.x * 8, 1, 0));
  } else {
    PK.visible = false; P.visible = true;
    let tip, dir, hand;
    if (ph === 'show') {
      const lift = ramp(t, T('pen', 2) - .2, T('pen', 2) + .25);
      hand = Mn.toWorld(lerp(-37, 105, lift), lerp(506, 340, lift), lerp(.02, .3, lift));
      const up = V(-.3, 1, .25).normalize(); tip = hand.clone().addScaledVector(up, .1); aimPen(P, tip, up.negate());
    } else if (ph === 'shake') {
      hand = dyn.pad.c.clone().add(V(-.02 + Math.sin(t * 34) * .025, .3, .05)); dir = V(.05, 1, .15).normalize();
      tip = hand.clone().addScaledVector(dir, -.12); aimPen(P, tip, dir);
    } else if (ph === 'write') {
      const k = ramp(t, T('write') - .1, T('rolls') + .4), n = Math.floor(k * (dyn.scribble.length - 1)), [sx, sy] = dyn.scribble[n] || [0, 0];
      const lx = (sx / 512 - .5) * .24, lz = (sy / 640 - .5) * .3, c = Math.cos(dyn.pad.ry), sn = Math.sin(dyn.pad.ry);
      tip = V(dyn.pad.c.x + lx * c + lz * sn, dyn.pad.y + .002, dyn.pad.c.z - lx * sn + lz * c); dir = V(.25, 1, -.45).normalize();
      aimPen(P, tip, dir); hand = tip.clone().addScaledVector(dir, .055);
      drawScribble(n);
    } else {                // put it back in the pocket
      const k = ramp(t, T('But') - .1, T('warm') + .2);
      const from = Mn.toWorld(150, 330, .3), to = pocketTop.clone().add(V(0, .06, .01)); hand = from.lerp(to, k); dir = V(-.15, 1, 0).normalize();
      tip = hand.clone().addScaledVector(dir, -.08); aimPen(P, tip, dir);
    }
    dyn.arm.set(1, hand, { sag: .06 });
  }
  if (t < BURST) face = { expr: 'worried', look: -.25, lookY: .9, sweat: .7 };
  else if (t < T('Why') + .3) face = { expr: 'surprised', look: -.25, lookY: .85, sweat: 1 };
  else if (ph === 'show' && t < T('So')) face = { expr: 'focused', look: .45, lookY: -.2 };
  else if (ph === 'shake') face = { expr: 'worried', look: .3, lookY: .8 };
  else if (ph === 'show' && t < T('When')) face = { expr: 'smug', look: .4, lookY: -.1 };
  else if (ph === 'write') face = { expr: 'focused', look: .35, lookY: .8 };
  else if (ph === 'put') face = { expr: 'neutral', look: -.2, lookY: .4 };
  else if (t < T("That's")) face = { expr: t > T('runny') - .2 ? 'surprised' : 'neutral', look: -.25, lookY: .8, sweat: t > T('warm') ? .8 : 0 };
  else face = { expr: t > T('famous') - .2 ? 'smile' : 'smug', look: .35, lookY: -.1 };
  Mn.draw({ ...face, armL: [24, 10], noArmR: true, mouth: 0, lit: -1, blink: t < 1.3 ? 0 : bl(3, T('pen', 2), T('So'), T('When'), T("That's")) });
  // the stain: blooms at the pop, grows a little more when the ink goes runny
  dyn.stain.position.copy(pocketMid); dyn.stain.rotation.set(0, Mn.mesh.rotation.y, 0); dyn.stain.scale.setScalar(Math.max(.01, ink * (1 + .15 * Math.sin(ramp(t, BURST, BURST + .7) * Math.PI))));
  dyn.stain.visible = ink > .01;
  const warmK = ramp(t, T('warm'), T('warm') + .6) * (1 - ramp(t, T('Now') - .1, T('Now') + .2));
  dyn.glow.position.copy(pocketTop).add(V(0, -.03, .01)); dyn.glow.rotation.set(0, Mn.mesh.rotation.y, 0); dyn.glow.material.opacity = warmK * (.75 + .25 * Math.sin(t * 9)); dyn.glow.visible = warmK > .01;
  // the spray of the pop
  for (let i = 0; i < dyn.spray.length; i++) {
    const { m, v } = dyn.spray[i], o = Mn.toWorld(-37, 500, .03), dir = V(Math.cos(Mn.mesh.rotation.y), 0, -Math.sin(Mn.mesh.rotation.y)), fwd = V(Math.sin(Mn.mesh.rotation.y), 0, Math.cos(Mn.mesh.rotation.y));
    const vel = dir.clone().multiplyScalar(v.x).add(V(0, v.y, 0)).addScaledVector(fwd, v.z);
    const tl = (vel.y + Math.sqrt(vel.y * vel.y + 2 * 9.8 * Math.max(0, o.y - dyn.deskTop))) / 9.8;     // lands on the desk
    const ts = t - BURST, tt = Math.max(0, Math.min(ts, tl)), p = o.clone().addScaledVector(vel, tt); p.y -= 4.9 * tt * tt;
    m.position.copy(p); m.visible = ts > 0 && ts < tl && ts < 1.5;
    const d = dyn.dots[i]; d.position.set(o.x + vel.x * tl, dyn.deskTop + .0015, o.z + vel.z * tl); d.visible = ts >= tl && where === 'office' && d.position.z > -1.62 && d.position.z < -.7 && Math.abs(d.position.x) < .98;
  }
  // ---- the macro world: the ball rolls and leaves a line; warm ink runs down and pools
  const roll = ramp(t, T('rolls') - .25, T('But') + .1) * 2.4;
  dyn.tip.position.copy(dyn.tip0).add(V(roll, 0, 0)); dyn.ball.rotation.z = -roll / BR;
  dyn.line.visible = roll > .01; dyn.line.scale.x = Math.max(.01, roll + .1); dyn.line.position.x = roll / 2 - .05;
  const run = ramp(t, T('runny') - .3, T('runny') + .9);
  const dropY = lerp(.32, .08, ramp(run, .25, .8)), dropS = lerp(.2, 1, ramp(run, 0, .3)) * (1 - ramp(run, .8, 1));
  dyn.drop.position.set(roll + .34, dropY, .12); dyn.drop.scale.set(dropS, dropS * 1.3, dropS); dyn.drop.visible = run > .01 && run < .99;
  dyn.puddle.position.set(roll + .42, .002, .14); dyn.puddle.scale.set(lerp(.05, .9, ramp(run, .7, 1)), .1, lerp(.05, .8, ramp(run, .7, 1))); dyn.puddle.visible = run > .7;
  dyn.inkM.roughness = lerp(.22, .05, run);
  // ---- the bomber: the pilot, the flooding fountain pen, then the new ballpoint
  const Pl = cast.pilot, pp = T('these') - .3;
  if (where === 'bomber') {
    Pl.show(); Pl.place(PILOT.x, PILOT.y, PILOT.z, cam); Pl.castFrom(dyn.sun.position);
    const mp = dyn.map.getWorldPosition(V()), y0 = dyn.chartTop + .003;
    const flood = ramp(t, T('Their') - .1, T('sky') + .3);
    const nib = V(mp.x + .08, y0 + .002, mp.z + .1);
    if (t < pp) {
      aimPen(dyn.fpen, nib, V(.3, .9, .35)); dyn.fpen.visible = true; dyn.ppen.visible = false;
      dyn.parm.set(1, nib.clone().addScaledVector(V(.3, .9, .35).normalize(), .06), { sag: .06 });
      Pl.draw({ expr: flood > .2 ? 'worried' : 'focused', look: .3, lookY: .8, armL: [24, 10], noArmR: true, mouth: 0, lit: -1, sweat: flood > .3 ? 1 : 0, blink: bl(5, T('Their')) });
    } else {
      dyn.fpen.visible = true; aimPen(dyn.fpen, V(mp.x - .25, y0 + .006, mp.z + .2), V(1, .02, -.3));
      const k = ramp(t, pp, pp + .9), tip = V(mp.x + .02 + .12 * k, y0 + .002, mp.z + .08 + Math.sin(k * 20) * .015);
      aimPen(dyn.ppen, tip, V(.3, .9, .35)); dyn.ppen.visible = true; dyn.parm.set(1, tip.clone().addScaledVector(V(.3, .9, .35).normalize(), .06), { sag: .06 });
      Pl.draw({ expr: 'grin', look: .3, lookY: .6, armL: [24, 10], noArmR: true, mouth: 0, lit: -1, blink: bl(6, pp) });
    }
    dyn.fBlob.position.set(nib.x + .01, y0 + .002, nib.z + .02); dyn.fBlob.scale.setScalar(Math.max(.01, flood * 1.4)); dyn.fBlob.visible = flood > .01;
  } else { Pl.hide(); dyn.parm.hide(); dyn.fpen.visible = dyn.ppen.visible = false; dyn.fBlob.visible = false; }
  // ---- look: sepia for the 1940s
  const sep = ramp(t, T('World') - .45, T('World') + .2) * (1 - ramp(t, T("That's") - .2, T("That's") + .35));
  ctx.scene.background.set(where === 'macro' ? '#2c3448' : '#e6edf2');
  return { focus: cam.position.distanceTo(s.look), coc: where === 'macro' ? 1.4 : 1.0, range: 4, sat: 1.12 - .72 * sep, lift: [.06, .05, .07], gamma: .9, bloom: .7, bloomAt: 1.0,
    vignette: .1 + .15 * sep, contrast: 1.05, blur: s.moving > .15 ? 14 : 0, tint: [1 + .06 * sep, 1 - .01 * sep, 1 - .12 * sep] };
}
function drawScribble(n) {
  if (dyn.scrN === n) return; dyn.scrN = n;
  const c = dyn.inkCan.getContext('2d'); c.clearRect(0, 0, 512, 640); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); dyn.scribble.slice(0, n + 1).forEach(([x, y], i) => { if (i && Math.abs(y - dyn.scribble[i - 1][1]) > 60) c.moveTo(x, y); else i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
  dyn.inkTex.needsUpdate = true;
}

// ------------------------------------------------------------------ 2D OVERLAYS (safe area x 8-84 %, y 10-64 %)
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H;
  const win = (a, b) => ramp(t, a - .1, a + .12) * (1 - ramp(t, b, b + .15));
  const big = (text, a, color, y, sub) => {
    if (a < .01) return;
    let fs = w * .1; g.save(); g.font = `400 ${fs}px ${FONT}`;
    const tw = g.measureText(text).width, maxW = w * .7; if (tw > maxW) { fs *= maxW / tw; g.font = `400 ${fs}px ${FONT}`; }
    const sc = .7 + .3 * Math.min(1, a * 1.4) + .08 * Math.sin(Math.min(1, a) * Math.PI);
    g.globalAlpha = Math.min(1, a * 1.5); g.translate(w * .46, y); g.scale(sc, sc);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM; g.strokeText(text, 0, 0);
    g.fillStyle = color; g.fillText(text, 0, 0);
    if (sub) { const f2 = fs * .5; g.font = `400 ${f2}px ${FONT}`; g.lineWidth = f2 * .26; g.strokeText(sub, 0, fs * .78); g.fillStyle = '#ffffff'; g.fillText(sub, 0, fs * .78); }
    g.restore();
  };
  // the pop: a comic "POP!" right by the pocket (never on the face)
  const pa = ramp(t, BURST, BURST + .06) * (1 - ramp(t, BURST + .55, BURST + .7));
  if (pa > .01 && dyn.pocketScr) {
    const p = dyn.pocketScr.clone().project(ctx.cam), x = (p.x + 1) / 2 * w + w * .26, y = (1 - p.y) / 2 * h - h * .07, fs = w * .095 * (.8 + .4 * Math.min(1, (t - BURST) * 8));
    g.save(); g.globalAlpha = Math.min(1, pa * 1.5); g.translate(x, y); g.rotate(-.18); g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.strokeStyle = PLUM; g.lineWidth = fs * .12; g.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = (i % 2 ? .55 : .9) * fs * 1.3; i ? g.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r * 1.3, Math.sin(a) * r); }
    g.closePath(); g.fill(); g.stroke(); g.lineWidth = fs * .2; g.strokeText('POP!', 0, 0); g.fillStyle = '#4f7dff'; g.fillText('POP!', 0, 0); g.restore();
  }
  big('INK', win(T('ink') - .05, T('So') - .4), '#9fc0ff', h * .14, 'IN A TUBE');
  big('THICK!', win(T("It's") - .05, T('About') - .2), '#9fc0ff', h * .14, 'LIKE TOOTHPASTE');
  big('~10,000×', win(T('About') - .05, T('And') - .15), '#ffe45c', h * .14, 'THICKER THAN WATER');
  big('0.03 IN', win(T('tiny') - .05, T('When') - .4), '#ffffff', h * .14, '(0.7 MM) BALL');
  big('~93°F', win(T('warm') - .05, T('runny') - .3), '#ffa45c', h * .14, '(34°C) BODY HEAT');
  big('WWII', win(T('World') - .05, T('Their') - .2), '#f2e2b8', h * .14, 'HIGH IN THE SKY');
  big('30,000', win(T('thirty') - .1, T("That's") - .3), '#ffe45c', h * .14, 'BALLPOINT PENS');
}
