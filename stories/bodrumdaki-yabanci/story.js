// N05 The Stranger Living in Their Basement (Valuable Minds, modern stories). Searcy, Arkansas, April 2026: a professor's family
// kept missing shoes, food and moved chairs; while he was at church, his wife, daughter and son-in-law searched the house and found a
// homeless man living in a storage closet under the basement stairs, on a little bed; he had come in through the crawl space and left
// quietly; the family said they felt sorry for him. Sources: SCRIPT.md. No real names, no likenesses.
// Hook (approved 9 Dec 2026): inside the dark closet, a flashlight beam finds jeans, then two eyes open (heartbeat + braam),
// then the wife's terrified face. Narrator: Berke (Eleven v4, the take with the whispered hook, approved by the user).
// Sets (x): HOUSE: warm dining/living room, back door, pantry shelf (0) · BASEMENT: stairs, the closet under them (100) ·
//           OUTSIDE: the house front at dusk, porch, crawl-space vent, rain (200). Props: Poly Haven (CC0) models, measured with sitOn.
import * as THREE from 'three';
import { flat, rng, carpetTex } from '/engine/src/paint.js';
import { Toon, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PH = '/assets/polyhaven/', gltf = new GLTFLoader(), texL = new THREE.TextureLoader();
const cache = {};
async function ph(name, { s = 1, pos = [0, 0, 0], ry = 0, tint } = {}) {
  cache[name] ||= gltf.loadAsync(`${PH}${name}/${name}.gltf`);
  const o = (await cache[name]).scene.clone(true); o.scale.setScalar(s); o.position.set(...pos); o.rotation.y = ry;
  o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (tint) { m.material = m.material.clone(); m.material.color.set(tint); } });
  return o;
}
function sitOn(o, [x, y, zBack]) {       // world coordinates; the parent's matrix first (E15)
  o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  o.position.x += x - c.x; o.position.y += y - b.min.y; if (zBack !== undefined) o.position.z += zBack - b.min.z;
}
function phMat(name, files, rep, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...opts });
  for (const [k, f] of Object.entries(files)) { const t = texL.load(`${PH}${name}/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; m[k] = t; }
  return m;
}

export const NAME = 'bodrumdaki-yabanci';
export const FPS = 30;
export let DUR = 34;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .7, radius: .3 }, fxaa: true };

const FONT = '"Lilita One", "Arial Black", sans-serif';
const S = smoother, ramp = (t, a, b) => S((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
let W; const cast = {}, dyn = {}, sets = {};
function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
const plaster = (color) => phMat('plastered_wall_04', { normalMap: 'plastered_wall_04_nor_gl_1k.jpg' }, [3, 2], { color });
const laminate = (color, rep = [5, 4]) => phMat('laminate_floor_02', { map: 'laminate_floor_02_diff_1k.jpg', normalMap: 'laminate_floor_02_nor_gl_1k.jpg', roughnessMap: 'laminate_floor_02_rough_1k.jpg' }, rep, { color });

// the cards' positions (the toon helpers add a contact shadow under each one)
const P = {
  // house
  profDoor: V(2.55, 0, -2.25), wifePantry: V(-3.2, 0, -1.6), wifeChair: V(-.2, 0, -.2),
  dinner: [V(-1.9, 0, -.5), V(-.6, 0, -.25), V(.5, 0, -.5)],
  team: [V(-.9, 0, .5), V(0, 0, .75), V(.9, 0, .45)],
  // basement
  closetBed: V(101.15, 0, -2.25), wifeCloset: V(101.15, 0, -.95), d2: V(99.6, 0, -.6), s2: V(102.45, 0, -.5),
  stairs: [V(99.0, .55, -2.0), V(99.6, .95, -2.0), V(100.2, 1.35, -2.0)],
  // outside
  vent: V(202.3, 0, -1.25), door: V(200, .5, -1.9), step: V(200.75, 0, .5),
  porch: [V(199.2, .5, -1.0), V(199.85, .5, -1.35), V(201.55, .5, -1.2)],
};

// ------------------------------------------------------------------ HOUSE (x 0): warm, saturated walls, full of real furniture
async function house(scene) {
  const g = new THREE.Group(); scene.add(g); sets.house = g;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), laminate('#e8c8a4')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wm = plaster('#2f7a78'), wm2 = plaster('#3a8a86');
  // back wall with a window (x -1.9..-.3, y 1..2.4) and the back door (x 3.0..3.9, y 0..2.15)
  g.add(box(4.6, 3.6, .1, wm, -4.2, 1.8, -3.5), box(3.3, 3.6, .1, wm, 1.35, 1.8, -3.5), box(1.6, 1.0, .1, wm, -1.1, .5, -3.5), box(1.6, 1.2, .1, wm, -1.1, 3.0, -3.5),
    box(2.6, 3.6, .1, wm, 5.2, 1.8, -3.5), box(.9, 1.45, .1, wm, 3.45, 2.875, -3.5));
  g.add(box(.1, 3.6, 10, wm2, -6.4, 1.8, 1.5), box(.1, 3.6, 10, wm2, 6.4, 1.8, 1.5));
  const ceil = box(14, .1, 10, flat('#f3efe8'), 0, 3.6, 1.5); ceil.castShadow = false; g.add(ceil);
  g.add(box(13, .14, .04, flat('#f4f1ea'), 0, .07, -3.43));
  const night = canvasTex(256, 192, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3a8a'); gr.addColorStop(1, '#7a6ab8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(w * .7, h * .3, 16, 0, TAU); c.fill(); c.fillStyle = '#1c2450'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(i * 60 + 20, h * .95, 40 + (i % 2) * 18, 0, TAU); c.fill(); } });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ map: night })); win.position.set(-1.1, 1.7, -3.56); g.add(win);
  for (const [w_, h_, x, y] of [[1.7, .08, -1.1, 2.42], [1.7, .08, -1.1, 1.0], [.08, 1.5, -1.92, 1.7], [.08, 1.5, -.28, 1.7], [.05, 1.4, -1.1, 1.7]]) g.add(box(w_, h_, .1, flat('#ffffff'), x, y, -3.46));
  // back door: white frame, a dark green door slightly ajar, the doormat where the work shoes always stood
  for (const [w_, h_, x, y] of [[1.04, .08, 3.45, 2.17], [.07, 2.17, 2.96, 1.085], [.07, 2.17, 3.94, 1.085]]) g.add(box(w_, h_, .12, flat('#ffffff'), x, y, -3.46));
  const door = box(.88, 2.1, .05, flat('#2a5a3a'), 0, 0, 0); door.position.set(.44, 1.05, 0); const hinge = new THREE.Group(); hinge.position.set(3.01, 0, -3.5); hinge.rotation.y = .12; hinge.add(door); g.add(hinge);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshStandardMaterial({ color: '#d8b860', metalness: .8, roughness: .3 })); knob.position.set(.78, 1.0, .05); hinge.add(knob);
  dyn.mat = new THREE.Mesh(new THREE.PlaneGeometry(.9, .55), new THREE.MeshStandardMaterial({ map: canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = '#8a5a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6a4228'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
    // the dust outline where the shoes stood: two clean sole shapes
    c.fillStyle = '#a8784e'; for (const x of [.36, .62]) { c.save(); c.translate(w * x, h * .5); c.rotate(.08); c.beginPath(); c.ellipse(0, 0, 22, 52, 0, 0, TAU); c.fill(); c.restore(); } }), roughness: 1 }));
  dyn.mat.rotation.x = -Math.PI / 2; dyn.mat.position.set(3.45, .006, -2.95); dyn.mat.receiveShadow = true; g.add(dyn.mat);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), new THREE.MeshStandardMaterial({ map: carpetTex({ base: '#b83a3a', band: '#f2c14e', rows: 3, seed: 7 }), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-.6, .004, -.9); rug.receiveShadow = true; g.add(rug);
  g.updateWorldMatrix(true, true);
  // furniture
  const table = await ph('dining_table'); g.add(table); sitOn(table, [-.6, 0, -1.6]);
  dyn.chairs = [];
  for (const [x, z, ry] of [[-1.5, -1.95, 0], [.3, -1.95, 0], [-1.5, .05, Math.PI], [.3, .05, Math.PI]]) { const c = await ph('dining_chair_02', { ry }); g.add(c); sitOn(c, [x, 0]); c.position.z += z - new THREE.Box3().setFromObject(c).getCenter(V()).z; c.userData.home = c.position.clone(); c.userData.ry = ry; dyn.chairs.push(c); }
  const sofa = await ph('sofa_03'); g.add(sofa); sitOn(sofa, [-4.6, 0, -3.45]);
  const bk = await ph('wooden_bookshelf_worn'); g.add(bk); sitOn(bk, [1.7, 0, -3.45]);
  dyn.pantry = await ph('wooden_display_shelves_01', { ry: Math.PI / 2 }); g.add(dyn.pantry); sitOn(dyn.pantry, [-3.2, 0, -3.45]);
  const pb = new THREE.Box3().setFromObject(dyn.pantry);
  dyn.food = [];
  for (const [n, s, x, y] of [['jug_01', 1, -3.45, .56], ['wine_bottles_01', 1, -2.95, .56], ['wooden_bowl_01', 1.2, -3.35, 1.05], ['tea_set_01', .9, -2.95, 1.05], ['jug_01', .8, -3.2, 1.48]]) {
    const o = await ph(n, { s }); g.add(o); sitOn(o, [x, pb.min.y + y, pb.min.z + .1]); dyn.food.push(o);
  }
  const pl = await ph('potted_plant_01', { s: 1.2 }); g.add(pl); sitOn(pl, [-6.0, 0, -3.3]);
  const pl2 = await ph('potted_plant_04', { s: 1.1 }); g.add(pl2); sitOn(pl2, [4.6, 0, -3.3]);
  const clock = await ph('wall_clock', { s: 1.2 }); g.add(clock); clock.updateWorldMatrix(true, true); { const b = new THREE.Box3().setFromObject(clock), c = b.getCenter(V()); clock.position.x += .4 - c.x; clock.position.y += 2.7 - c.y; clock.position.z += -3.44 - b.min.z; }
  for (const [n, x, y] of [['hanging_picture_frame_01', -4.4, 2.3], ['hanging_picture_frame_02', 1.7, 2.75]]) { const f = await ph(n); g.add(f); f.updateWorldMatrix(true, true); const fb = new THREE.Box3().setFromObject(f), fc = fb.getCenter(V()); f.position.x += x - fc.x; f.position.y += y - fc.y; f.position.z += -3.44 - fb.min.z; }
  const lamp = await ph('modern_ceiling_lamp_01', { s: 1.1, tint: '#f6e2b0' }); g.add(lamp); sitOn(lamp, [-.6, 3.55 - .95 * 1.1, -1.0]);
  const L = new THREE.Group(); g.add(L);
  const sun = new THREE.DirectionalLight('#fff0d6', 2.0); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 30 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  sun.position.set(2.5, 6, 5); sun.target.position.set(0, 0, -1); L.add(sun, sun.target); dyn.houseSun = sun;
  L.add(new THREE.HemisphereLight('#fff4e8', '#c8906a', 1.0));
  const warm = new THREE.PointLight('#ffc880', 6, 9, 1.4); warm.position.set(-.6, 2.4, -1.0); L.add(warm);
}

// ------------------------------------------------------------------ BASEMENT (x 100): stairs along the back wall, the closet under their high end
async function basement(scene) {
  const g = new THREE.Group(); scene.add(g); sets.basement = g;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), plaster('#9a9aa4')); floor.material.normalMap.repeat.set(4, 3); floor.rotation.x = -Math.PI / 2; floor.position.set(100, 0, 0); floor.receiveShadow = true; g.add(floor);
  const wm = plaster('#3e5a9a');
  g.add(box(10, 3.2, .1, wm, 100, 1.6, -3.0), box(.1, 3.2, 8, wm, 95.5, 1.6, 0), box(.1, 3.2, 8, wm, 104.5, 1.6, 0));
  const ceil = box(10, .1, 8, flat('#c8c0b4'), 100, 3.2, 0); ceil.castShadow = false; g.add(ceil);
  for (let x = 96; x < 104.5; x += .8) g.add(box(.12, .18, 8, flat('#8a6a4a'), x, 3.06, 0));        // joists
  // the stairs: rising to the left along the back wall; the closet is under their high end (x 100.4 .. 101.9)
  const wood = flat('#a8784e'), dark = flat('#6a4a32');
  for (let i = 0; i < 9; i++) { const x = 98.0 + i * .42, h = (i + 1) * .33; g.add(box(.42, .06, 1.0, wood, x + .21, h, -2.45)); g.add(box(.04, .33, 1.0, dark, x, h - .165, -2.45)); }
  { const sl = box(4.0, .22, .05, dark, 0, 0, 0); sl.position.set(99.95, 1.45, -1.93); sl.rotation.z = Math.atan2(2.97, 3.78); g.add(sl); }   // the stringer on the open side
  // the closet: a stringer wall in front (z -1.5) with a door opening (x 100.8 .. 101.5), side walls, low ceiling under the stairs
  const cw = plaster('#e8dcc8');
  g.add(box(.4, 2.0, .08, cw, 100.6, 1.0, -1.5), box(.4, 2.0, .08, cw, 101.7, 1.0, -1.5), box(.7, .35, .08, cw, 101.15, 1.82, -1.5));
  g.add(box(.08, 2.0, 1.5, cw, 100.4, 1.0, -2.25), box(.08, 2.0, 1.5, cw, 101.9, 1.0, -2.25));
  const cl = box(1.5, .08, 1.5, flat('#8a6a4a'), 101.15, 2.0, -2.25); g.add(cl);
  for (const [w_, h_, x, y] of [[.78, .06, 101.15, 1.64], [.05, 1.64, 100.79, .82], [.05, 1.64, 101.51, .82]]) g.add(box(w_, h_, .1, flat('#ffffff'), x, y, -1.47));
  const cdoor = box(.7, 1.6, .04, flat('#f2ece2'), 0, 0, 0); cdoor.position.set(.35, .8, 0); const ch = new THREE.Group(); ch.position.set(100.81, 0, -1.45); ch.rotation.y = -1.9; ch.add(cdoor); g.add(ch);
  // the little bed: flattened cardboard, a blanket, a pillow
  const card = box(.75, .03, 1.15, flat('#b88a5a'), 101.15, .015, -2.35); g.add(card);
  const blanket = box(.7, .06, .8, phMat('rough_linen', { map: 'rough_linen_diff_1k.jpg', normalMap: 'rough_linen_nor_gl_1k.jpg' }, [2, 2], { color: '#9a4a4a' }), 101.15, .06, -2.25); g.add(blanket);
  const pil = await ph('throw_pillows_01', { s: .6 }); g.add(pil); sitOn(pil, [101.15, .03, -2.98]);
  // stuff: boxes, a crate, a shelf, a tool cart, a bare bulb
  for (const [x, z, s, ry] of [[97.2, -2.4, 1.3, .3], [97.8, -2.5, 1.1, -.2], [97.5, -2.3, 1.0, .1], [102.8, -2.4, 1.3, -.4], [103.4, -2.2, 1.2, .5]]) { const b = await ph('cardboard_box_01', { s, ry }); g.add(b); sitOn(b, [x, 0]); b.position.z += z - new THREE.Box3().setFromObject(b).getCenter(V()).z; }
  const top = await ph('cardboard_box_01', { s: 1.0, ry: .6 }); g.add(top); sitOn(top, [97.5, new THREE.Box3().setFromObject(g.children[g.children.length - 4]).max.y, -2.6]);
  const crate = await ph('wooden_military_crate'); g.add(crate); sitOn(crate, [103.2, 0, -1.4]);
  const shelf = await ph('Shelf_01'); g.add(shelf); sitOn(shelf, [96.4, 0, -2.95]);
  const cart = await ph('tool_cart', { ry: .4 }); g.add(cart); sitOn(cart, [98.4, 0, .2]);
  const sconce = await ph('industrial_wall_sconce', { s: 1.4 }); g.add(sconce); sitOn(sconce, [98.6, 2.0, -2.95]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(4, 3.2, 1.8) })); bulb.position.set(98.6, 2.15, -2.75); g.add(bulb);
  const L = new THREE.Group(); g.add(L);
  L.add(new THREE.HemisphereLight('#c8d4ff', '#5a4a40', .95));
  const b1 = new THREE.PointLight('#ffc880', 9, 12, 1.2); b1.position.set(98.6, 2.1, -2.4); b1.castShadow = true; b1.shadow.mapSize.set(1024, 1024); b1.shadow.radius = 3; b1.shadow.bias = -.002; L.add(b1);
  const fill = new THREE.PointLight('#a8c0ff', 3, 0, 1); fill.position.set(100, 2.6, 3); L.add(fill);
  // the flashlight beam (the wife's phone): a strong cool spot that finds the jeans, then the face
  dyn.beam = new THREE.SpotLight('#f2f6ff', 12, 7, .4, .6, 1.4); dyn.beam.castShadow = true; dyn.beam.shadow.mapSize.set(1024, 1024); dyn.beam.shadow.bias = -.002;
  dyn.beam.target = new THREE.Object3D(); L.add(dyn.beam, dyn.beam.target);
}

// ------------------------------------------------------------------ OUTSIDE (x 200): the house front at dusk, porch, crawl-space vent
async function outside(scene) {
  const g = new THREE.Group(); scene.add(g); sets.outside = g;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a4aa8'); gr.addColorStop(.6, '#c86a9a'); gr.addColorStop(1, '#ffb070'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), fog: false }));
  sky.position.set(200, 10, -14); g.add(sky); dyn.sky = sky;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), phMat('grass_medium_01', { map: 'grass_medium_01_diff_1k.jpg', normalMap: 'grass_medium_01_nor_gl_1k.jpg' }, [12, 9], { color: '#9ac878' })); ground.rotation.x = -Math.PI / 2; ground.position.set(200, 0, 2); ground.receiveShadow = true; g.add(ground);
  // the house: white siding, a red front door, windows lit warm from inside
  const siding = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#eef2f8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8d0e0'; for (let y = 0; y < h; y += 32) c.fillRect(0, y + 28, w, 4); }), roughness: .9 });
  siding.map.wrapS = siding.map.wrapT = THREE.RepeatWrapping; siding.map.repeat.set(4, 2);
  g.add(box(4.6, 3.2, .2, siding, 197.4, 2.1, -2.1), box(4.6, 3.2, .2, siding, 202.6, 2.1, -2.1), box(1.4, .7, .2, siding, 200, 3.35, -2.1));
  g.add(box(10.6, .5, .3, plaster('#8a8a94'), 200, .25, -2.05));                                      // foundation
  const dr = box(1.0, 2.2, .06, flat('#b83a3a'), 0, 0, 0); dr.position.set(.5, 1.1, 0); dyn.doorHinge = new THREE.Group(); dyn.doorHinge.position.set(199.5, .5, -2.0); dyn.doorHinge.add(dr); g.add(dyn.doorHinge);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.6, 1.1, .6) })); inside.position.set(200, 1.6, -2.15); g.add(inside);
  for (const x of [197.6, 202.4]) { const w_ = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.5, 1.05, .55) })); w_.position.set(x, 2.0, -1.99); g.add(w_); for (const [a, b, xx, y] of [[1.3, .07, x, 2.5], [1.3, .07, x, 1.5], [.07, 1.07, x - .62, 2.0], [.07, 1.07, x + .62, 2.0], [.05, 1.0, x, 2.0]]) g.add(box(a, b, .06, flat('#ffffff'), xx, y, -1.96)); }
  // the porch: a deck, two posts, a roof, steps
  const deck = laminate('#b07850', [3, 1]);
  g.add(box(4.4, .1, 2.2, deck, 200, .45, -.95), box(4.4, .4, .1, flat('#e8e4dc'), 200, .2, .15));
  for (const x of [198.0, 202.0]) g.add(box(.14, 2.4, .14, flat('#ffffff'), x, 1.7, .05));
  g.add(box(4.8, .14, 2.5, flat('#4a3a3a'), 200, 2.95, -.95));
  for (let i = 0; i < 2; i++) g.add(box(1.4, .08, .32, deck, 200.75, .3 - i * .17, .35 + i * .3));
  // the crawl-space vent in the foundation, right of the porch: a dark opening behind a lattice
  const ventM = new THREE.Mesh(new THREE.PlaneGeometry(.6, .32), new THREE.MeshBasicMaterial({ color: '#0c0a14' })); ventM.position.set(202.9, .26, -1.89); g.add(ventM);
  for (let i = 0; i < 6; i++) { const b = box(.02, .32, .02, flat('#e8e4dc'), 202.62 + i * .11, .26, -1.87); b.castShadow = false; g.add(b); }
  dyn.ventPos = V(202.9, .26, -1.85);
  const shrub = await ph('shrub_02', { s: .6 }); g.add(shrub); sitOn(shrub, [197.0, 0, -1.9]);
  const shrub2 = await ph('shrub_02', { s: .45, ry: 1.2 }); g.add(shrub2); sitOn(shrub2, [204.2, 0, -1.9]);
  const tree = await ph('island_tree_02', { s: 1.2 }); g.add(tree); sitOn(tree, [194.5, 0, -4.5]);
  const sconce = await ph('industrial_wall_sconce', { s: 1.4 }); g.add(sconce); sitOn(sconce, [198.95, 2.0, -2.0]);
  const L = new THREE.Group(); g.add(L);
  L.add(new THREE.HemisphereLight('#c8c8ff', '#6a5a4a', 1.2));
  const dusk = new THREE.DirectionalLight('#ffb890', 2.2); dusk.position.set(206, 6, 6); dusk.target.position.set(200, 0, -1); dusk.castShadow = true; Object.assign(dusk.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 30 }); dusk.shadow.mapSize.set(2048, 2048); dusk.shadow.normalBias = .02; dusk.shadow.radius = 3; L.add(dusk, dusk.target);
  const porchL = new THREE.PointLight('#ffc880', 7, 6, 1.4); porchL.position.set(199, 2.2, -1.6); L.add(porchL);
  dyn.lightning = new THREE.PointLight('#d8e4ff', 0, 0, 0); dyn.lightning.position.set(205, 12, 6); L.add(dyn.lightning);
}

export const LOOK = {
  prof: { cloth: '#8a4a3a', clothDark: '#6a3428', collar: true, hair: '#c8c8d0', mustache: true, height: 1.8, headW: 268 },
  wife: { cloth: '#2f8a6a', clothDark: '#226a52', collar: true, height: 1.66, headW: 262, headH: 250, longHair: '#d8d4d0', hair: '#d8d4d0', lashes: true, lips: true },
  daughter: { cloth: '#f0a030', clothDark: '#c87a1e', height: 1.66, headW: 260, headH: 248, longHair: '#6a3a22', hair: '#6a3a22', lashes: true, lips: true },
  son: { cloth: '#4a5ac8', clothDark: '#3646a0', beard: true, hat: 'cap', hatColor: '#c83a3a', height: 1.84 },
  strangerSit: { body: 'sit', cloth: '#6a7480', clothDark: '#2f4f80', beard: true, hat: 'beanie', hatColor: '#4a4a5a', height: 1.76 },
  stranger: { cloth: '#6a7480', clothDark: '#2f4f80', beard: true, hat: 'beanie', hatColor: '#4a4a5a', height: 1.76 },
};

export async function setup(ctx) {
  W = wordTimes(ctx.words); const T = W; const { scene } = ctx;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.6) * FPS) / FPS;
  scene.background = new THREE.Color('#2a3a6a');
  await house(scene); await basement(scene); await outside(scene);
  const pm = new THREE.PMREMGenerator(ctx.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .4;
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  // ---- camera (t = when the move starts; dur added below, like E21)
  const t = T, A = (w, n) => T(w, n);
  const keys = [
    // HOOK: inside the closet door, the beam finds the jeans, then the eyes open; punch in; cut to the wife's face
    { t: 0, pos: [101.15, 1.0, .35], look: [101.15, .55, -2.3], fov: 40, roll: -2, creep: .3, drift: .02 },
    { t: .95, dur: .15, pos: [101.15, 1.0, -.1], look: [101.15, .8, -2.3], fov: 38, creep: .4, drift: .01 },
    { t: 2.25, move: 'cut', pos: [101.18, 1.25, -2.05], look: [101.15, 1.42, -.95], fov: 44, roll: 3, creep: .8, drift: .02 },
    // "...and they had no idea": upstairs, a warm family dinner
    { t: A('and') - .3, dur: .35, move: 'whip', pos: [2.2, 2.0, 3.6], look: [-.8, 1.0, -1.0], fov: 54, creep: .6, drift: .03 },
    // "It started with missing shoes, food and chairs"
    { t: A('missing') - .3, dur: .3, move: 'whip', pos: [2.9, .75, -1.3], look: [3.45, .1, -2.9], fov: 46, roll: -3, creep: .8, drift: .02 },
    { t: A('food') - .3, dur: .3, move: 'whip', pos: [-2.2, 1.3, .2], look: [-3.2, 1.0, -3.0], fov: 46, creep: .8, drift: .02 },
    { t: A('chairs') - .25, dur: .3, move: 'whip', pos: [1.6, .45, 1.6], look: [.1, .45, .1], fov: 48, roll: 4, creep: .8, drift: .02 },
    // "You see, in April 2026, a professor in Arkansas noticed his work shoes were gone from the back door"
    { t: A('You') - .3, dur: .4, pos: [-4.4, 2.8, 3.8], look: [.2, .8, -1.6], fov: 58, creep: .5, drift: .03 },
    { t: A('professor') - .3, dur: .35, move: 'whip', pos: [1.6, 1.45, .4], look: [3.3, 1.35, -2.2], fov: 46, creep: .7, drift: .02 },
    { t: A('shoes', 2) - .25, dur: .3, pos: [3.7, 1.2, -.6], look: [2.7, .75, -2.5], fov: 54, roll: -3, creep: .7, drift: .015 },
    // "Chairs had moved. Food kept disappearing."
    { t: A('Chairs', 2) - .3, dur: .3, move: 'whip', pos: [-1.8, .55, 1.8], look: [.2, .5, -.1], fov: 50, creep: .8, drift: .02 },
    { t: A('kept') - .3, dur: .3, move: 'whip', pos: [-1.4, 1.4, .4], look: [-3.0, 1.1, -2.4], fov: 50, roll: 2, creep: .8, drift: .02 },
    // "One evening, while he was at church": he leaves through the front door, waving
    { t: A('One') - .3, dur: .4, move: 'whip', pos: [202.6, 1.3, 4.0], look: [200.4, 1.2, -.4], fov: 54, creep: .6, drift: .03 },
    // "his wife, daughter and son-in-law searched the house": phones up, then down the basement stairs
    { t: A('wife') - .3, dur: .35, move: 'whip', pos: [.9, 1.25, 2.9], look: [0, 1.3, .5], fov: 52, roll: -2, creep: .7, drift: .02 },
    { t: A('searched') - .25, dur: .35, move: 'whip', pos: [101.2, .9, 1.9], look: [99.6, 1.6, -2.0], fov: 54, creep: .7, drift: .02 },
    // "Deep in a storage closet under the stairs"
    { t: A('Deep') - .3, dur: .35, pos: [98.4, 1.8, 2.4], look: [101.0, .9, -1.6], fov: 56, creep: .6, drift: .02 },
    { t: A('stairs') - .3, dur: .35, pos: [100.0, 1.25, .6], look: [101.15, 1.0, -1.5], fov: 50, roll: 2, creep: .8, drift: .02 },
    // "his wife saw a pair of jeans, then a man"
    { t: A('saw') - .3, dur: .3, pos: [101.55, 1.4, -.25], look: [101.1, .75, -2.2], fov: 44, creep: .8, drift: .015 },
    { t: A('pair') - .2, dur: .3, pos: [101.15, .9, -.15], look: [101.15, .4, -2.3], fov: 40, creep: .4, drift: .01 },
    { t: A('then') - .1, dur: .15, pos: [101.15, 1.0, -.3], look: [101.15, .8, -2.3], fov: 36, creep: .4, drift: .01 },
    // "He had made a little bed in there"
    { t: A('little') - .3, dur: .35, move: 'whip', pos: [101.5, 1.35, .7], look: [101.1, .45, -2.4], fov: 40, roll: -3, creep: .7, drift: .015 },
    // "He was homeless, and had crawled in under the house to get out of the weather"
    { t: A('homeless') - .3, dur: .4, move: 'whip', pos: [204.6, 1.1, 2.6], look: [202.6, .55, -1.3], fov: 50, creep: .7, drift: .03 },
    { t: A('crawled') - .2, dur: .3, pos: [203.4, .45, .5], look: [202.85, .3, -1.6], fov: 46, roll: 3, creep: .8, drift: .02 },
    { t: A('weather') - .45, dur: .4, pos: [205.6, 2.4, 6.2], look: [200.8, 1.3, -1.2], fov: 58, creep: .5, drift: .03 },
    // "He walked out quietly. The family said they felt sorry for him."
    { t: A('walked') - .3, dur: .4, move: 'whip', pos: [202.0, 1.5, 3.2], look: [200.3, 1.2, -.8], fov: 52, creep: .6, drift: .02 },
    { t: A('family') - .35, dur: .45, pos: [198.4, 1.4, 4.2], look: [200.3, 1.0, -.6], fov: 54, creep: .6, drift: .02 },
    { t: A('him') + .1, dur: 1.4, pos: [200.3, 1.25, 3.8], look: [200.7, .95, -.3], fov: 54, creep: .3, drift: .02 },
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  dyn.cam = new CamPath(keys, { fps: FPS }); dyn.cam.kick(1.0, .6).kick(t('then'), .6);
  // ---- sound: heartbeat and braam in the hook, effects on every hit, no engine music (rule 9 Dec)
  const cue = (tt, type, extra = {}) => CUES.push({ t: +Math.max(0, tt).toFixed(3), type, ...extra });
  const F = (tt, file, extra = {}) => cue(tt, 'file', { file, ...extra });
  cue(0, 'score', { name: 'file' }); cue(0, 'bedgap', { speech: 16, gap: -2 }); cue(0, 'sfxlevel', { db: -9 }); cue(0, 'sfxduck', { k: .3 });
  const amb = (name, a, b, extra = {}) => cue(a, 'amb', { name, dur: b - a, ...extra });
  amb('study', A('and') - .3, A('One') - .2, { gain: .7 }); amb('night', A('One') - .3, A('wife') - .2, { gain: .8 }); amb('study', A('wife') - .3, A('searched') - .2, { gain: .7 });
  amb('mouth', A('searched') - .3, A('homeless') - .2, { gain: .5 }); amb('night', A('walked') - .3, DUR, { gain: .8 });
  F(0, 'kalp/gergin-yavas-kalp-atisi-sinematik-2.wav', { dur: 2.4, gain: 1.3, fade: .3 });
  F(.95, 'sinematik/sinematik-braam-dev-darbe-2.wav', { dur: 2.6, gain: 1.1, fade: .8 }); cue(2.25, 'gasp', { gain: .8 });
  cue(A('and') - .3, 'whoosh', { gain: .4 });
  cue(A('shoes') - .05, 'ding', { gain: .45 }); cue(A('food') - .05, 'ding', { gain: .45 }); cue(A('chairs') - .05, 'ding', { gain: .45 });
  F(A('Chairs', 2) + .1, 'ev/kapi-acilma-gicirti-2.wav', { dur: 1.0, gain: .5, fade: .3 }); cue(A('disappearing') + .2, 'pop', { gain: .35 });
  F(A('One') - .1, 'ev/kapi-acilma-gicirti-1.wav', { dur: 1.4, gain: .7, fade: .3 }); F(A('One') + .2, 'ev/saat-hizli-tiktak-1.wav', { dur: 2.0, gain: .35, fade: .4 });
  F(A('searched') - .1, 'ev/kapi-acilma-gicirti-2.wav', { dur: 1.4, gain: .7, fade: .3 });
  F(A('Deep') - .2, 'kalp/gergin-yavas-kalp-atisi-sinematik-3.wav', { dur: A('then') - A('Deep') + .3, gain: 1.0, fade: .3 });
  F(A('then') - .05, 'sinematik/sinematik-braam-dev-darbe-3.wav', { dur: 2.2, gain: 1.0, fade: .8 }); cue(A('then') + .1, 'gasp', { gain: .7 });
  F(A('homeless') - .3, 'yagmur/saganak-yagmur-cim-cati-1.wav', { dur: A('walked') - A('homeless'), gain: .6, fade: .5 });
  F(A('weather') - .35, 'yildirim/yakin-yildirim-catirti-gokgurultusu-1.wav', { dur: 2.2, gain: .7, fade: .6 });
  F(A('walked') - .2, 'ev/kapi-acilma-gicirti-1.wav', { dur: 1.2, gain: .6, fade: .3 });
}

// ------------------------------------------------------------------ PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx, T = W, A = (w, n) => W(w, n) - 2 / FPS, s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1]; cam.up.set(0, 1, 0); cam.lookAt(s.look);
  if (s.roll) cam.rotateZ(s.roll * Math.PI / 180);
  cam.fov = s.fov; cam.updateProjectionMatrix(); dyn.camRef = cam;
  const x = cam.position.x, set = x < 50 ? 'house' : x < 150 ? 'basement' : 'outside';
  for (const [k, g] of Object.entries(sets)) g.visible = k === set;
  for (const c of Object.values(cast)) { c.hide(); c.mat.opacity = 1; }
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const put = (name, p, opts, sc = 1) => { const c = cast[name]; c.show(); c.place(p.x, p.y, p.z, cam, [1, 1, 1], sc, 0); c.draw({ lit: -1, ...opts }); return c; };
  const hook = t < A('and') - .3, found = t > A('pair') - .3 && t < A('homeless') - .3;
  let beamOn = 0;
  if (set === 'house') {
    const dinner = t < A('missing') - .3, search = t > A('wife') - .35;
    // missing things: the chairs drift out of place, the pantry empties
    dyn.chairs.forEach((c, i) => { const k = i === 3 ? ramp(t, A('Chairs', 2), A('Chairs', 2) + .9) + (t > A('chairs') - .3 && t < A('You') ? 1 : 0) : 0; c.position.copy(c.userData.home).add(V(.35 * Math.min(1, k), 0, .5 * Math.min(1, k))); c.rotation.y = c.userData.ry + .6 * Math.min(1, k); });
    dyn.food.forEach((o, i) => { o.visible = t < A('food') - .3 || (t < A('kept') + .2 + i * .25 && t < A('One')) ? (t < A('kept') + .2 + i * .25) : false; });
    if (dinner) {
      const [a, b, c] = P.dinner;
      put('prof', a, { expr: 'grin', look: .4, lookY: 0, blink: bl(1), armR: [70, -60], propR: 'cup' }).castFrom(dyn.houseSun.position);
      put('wife', b, { expr: 'smile', look: -.3, lookY: 0, blink: bl(2), armL: [40, -20], armR: [40, -20], hairT: t }).castFrom(dyn.houseSun.position);
      put('daughter', c, { expr: 'laugh', look: -.3, lookY: 0, blink: bl(3), armR: [60, -40], hairT: t }).castFrom(dyn.houseSun.position);
    } else if (!search) {
      const atDoor = t > A('professor') - .35;
      if (atDoor) put('prof', P.profDoor, { expr: t > A('noticed') ? 'worried' : 'focused', look: .5, lookY: -.4, gazeY: -.6, blink: bl(1, A('shoes', 2)), armR: [140, -150], armL: [40, -20], propL: 'folder' }).castFrom(dyn.houseSun.position);
      const pantry = (t > A('food') - .3 && t < A('chairs') - .25) || t > A('kept') - .3;
      if (pantry) put('wife', P.wifePantry, { expr: 'worried', look: -.4, lookY: .2, blink: bl(2, A('kept')), armR: [130, -120], armL: [40, -20], hairT: t }).castFrom(dyn.houseSun.position);
      else if (t > A('chairs') - .3 && t < A('You')) put('wife', P.wifeChair, { expr: 'surprised', look: .3, lookY: -.2, blink: bl(2), armR: [100, -40], armL: [100, -40], hairT: t }).castFrom(dyn.houseSun.position);
      else if (t > A('Chairs', 2) - .3) put('wife', P.wifeChair, { expr: 'surprised', look: .4, lookY: -.3, blink: bl(2), armR: [100, -40], armL: [40, -20], hairT: t }).castFrom(dyn.houseSun.position);
      if (t > A('You') - .3 && t < A('professor') - .3) put('wife', P.wifeChair, { expr: 'worried', look: .2, lookY: 0, blink: bl(2), armR: [40, -20], hairT: t });
    } else {
      // the search team: phone lights up, determined
      const [a, b, c] = P.team;
      put('daughter', a, { expr: 'focused', look: .3, lookY: 0, blink: bl(3), armR: [150, -60], propR: 'phone', hairT: t }).castFrom(dyn.houseSun.position);
      put('wife', b, { expr: 'focused', look: 0, lookY: 0, blink: bl(2), armR: [150, -60], propR: 'phone', hairT: t }).castFrom(dyn.houseSun.position);
      put('son', c, { expr: 'focused', look: -.3, lookY: 0, blink: bl(4), armL: [150, -60], propL: 'phone' }).castFrom(dyn.houseSun.position);
    }
  } else if (set === 'basement') {
    const desc = t > A('searched') - .35 && t < A('Deep') - .3;
    // the stranger on his little bed: eyes shut while the beam searches, then wide open
    const eyesOpen = hook ? t > 1.0 : t > A('then') - .05;
    const stranger = put('strangerSit', V(P.closetBed.x, -.24, P.closetBed.z), { expr: eyesOpen ? (hook || t < A('little') ? 'surprised' : 'worried') : 'neutral', look: 0, lookY: .1, blink: eyesOpen ? 0 : 1, armR: [30, -40], armL: [30, -40], lit: 1, pivot: 800 }, .95);
    stranger.castFrom(dyn.beam.position);
    if (desc) {
      ['wife', 'daughter', 'son'].forEach((k, i) => { const p = P.stairs[2 - i]; put(k, p, { expr: 'focused', look: -.4, lookY: -.3, blink: bl(i + 2), armR: [150, -60], propR: k === 'son' ? null : 'phone', propL: k === 'son' ? 'phone' : null, armL: k === 'son' ? [150, -60] : [40, -20], hairT: t }); });
    } else if (!hook || t > 2.2) {
      const scared = t > A('then') - .05 || hook;
      const wifeHere = hook ? t > 2.2 : t > A('Deep') - .35;
      if (wifeHere) put('wife', hook ? P.wifeCloset : (t > A('saw') - .3 ? V(100.45, 0, -1.05) : V(100.6, 0, -.2)), { expr: scared ? 'surprised' : 'focused', look: hook ? 0 : -.2, lookY: 0, blink: bl(2, A('then')), armR: [150, -60], propR: 'phone', armL: scared ? [110, -60] : [40, -20], lean: scared ? -4 : 0, hairT: t });
      if (!hook && t > A('Deep') - .35) {
        put('daughter', P.d2, { expr: scared ? 'surprised' : 'focused', look: .4, lookY: 0, blink: bl(3, A('then')), armR: [150, -60], propR: 'phone', armL: scared ? [100, -40] : [40, -20], hairT: t });
        put('son', P.s2, { expr: scared ? 'surprised' : 'focused', look: -.4, lookY: 0, blink: bl(4, A('then')), armL: [150, -60], propL: 'phone', armR: scared ? [110, -60] : [40, -20] });
      }
    }
    // the beam: searching the closet, it lands on the jeans, then the face
    beamOn = hook || (t > A('Deep') - .35);
    if (beamOn) {
      const src = hook && t < 2.2 ? V(101.1, 1.15, -.6) : hook ? V(P.wifeCloset.x + .12, 1.4, P.wifeCloset.z + .05) : V(100.75, 1.35, -1.0);
      let tgt;
      if (hook) tgt = t < .95 ? V(101.15 + Math.sin(t * 5) * .3, .3, -2.2) : V(101.15, .85, -2.25);
      else if (t < A('pair') - .2) tgt = V(101.15 + Math.sin(t * 4) * .35, .6 + Math.sin(t * 3) * .2, -2.2);
      else if (t < A('then') - .05) tgt = V(101.15, .3, -2.2);
      else tgt = V(101.15, .85, -2.25);
      dyn.beam.position.copy(src); dyn.beam.target.position.copy(tgt); dyn.beam.intensity = 12;
    } else dyn.beam.intensity = 0;
  } else {
    // outside: the professor leaving; the stranger in the rain at the vent; the stranger walks out; the family on the porch
    const leaving = t < A('wife') - .3, rain = t > A('homeless') - .35 && t < A('walked') - .3, end = t > A('walked') - .35;
    dyn.doorHinge.rotation.y = leaving ? -1.3 * ramp(t, A('One') - .3, A('One')) : end ? -1.3 * ramp(t, A('walked') - .4, A('walked')) : 0;
    dyn.lightning.intensity = rain ? Math.max(0, 1 - Math.abs(t - (T('weather') - .3)) * 8) * 40 : 0;
    if (leaving) {
      const k = ramp(t, A('One') - .1, A('wife') - .4), p = V(lerp(200, 200.75, k), lerp(.5, 0, Math.min(1, k * 1.6)), lerp(-1.6, 1.4, k));
      put('prof', p, { expr: 'smile', look: .5, lookY: 0, blink: bl(1), armR: [160 + Math.sin(t * 12) * 12, -30], armL: [40, -20], walk: t * 2.2 }).castFrom(V(206, 6, 6));
    } else if (rain) {
      const crawl = ramp(t, A('crawled') - .1, A('weather') - .3);
      const p = V(lerp(203.6, 202.95, crawl), 0, lerp(-.6, -1.5, crawl));
      const c = put('stranger', p, { expr: 'worried', look: -.5, lookY: -.3, blink: bl(5), armR: [60 + crawl * 50, -60], armL: [60 + crawl * 50, -60], lean: 8 + crawl * 30, walk: t * 1.6 }, 1 - crawl * .25);
      c.castFrom(V(206, 6, 6)); c.mat.opacity = 1 - ramp(t, A('weather') - .35, A('weather') + .1);
    } else if (end) {
      const k = ramp(t, A('walked') - .2, A('quietly') + .3);
      if (t < A('family') - .3) put('stranger', V(lerp(200, 200.75, k), k > .7 ? lerp(.5, 0, (k - .7) / .3) : .5, lerp(-1.7, -.2, k)), { expr: 'worried', look: .2, lookY: -.3, blink: bl(5), armR: [30, -20], armL: [30, -20], walk: t * 1.8 }).castFrom(V(206, 6, 6));
      else put('strangerSit', V(P.step.x, -.05, P.step.z + .1), { expr: 'smile', look: -.3, lookY: 0, blink: bl(5), armR: [40, -60], armL: [40, -60], pivot: 800 }, .95);
      const [a, b, c] = P.porch;
      put('wife', a, { expr: t > A('family') - .1 ? 'smile' : 'worried', look: .5, lookY: -.2, blink: bl(2, A('family')), armR: [90, -100], armL: [40, -20], hairT: t }).castFrom(V(206, 6, 6));
      put('daughter', b, { expr: t > A('sorry') - .1 ? 'smile' : 'worried', look: .4, lookY: -.2, blink: bl(3), armL: [90, -100], armR: [40, -20], hairT: t }).castFrom(V(206, 6, 6));
      put('son', c, { expr: 'neutral', look: -.4, lookY: -.2, blink: bl(4), armR: [40, -20], armL: [40, -20] }).castFrom(V(206, 6, 6));
    }
  }
  const dark = set === 'basement' ? (hook ? .35 : .1) : 0;
  return { focus: cam.position.distanceTo(s.look), coc: hook ? 1.4 : .9, range: 4, sat: 1.18, lift: [.04, .04, .06], gamma: .92 + dark * .1, bloom: .6, bloomAt: 1.0, vignette: .12 + dark * .3, contrast: 1.06,
    flash: (Math.abs(t - .95) < .05 || Math.abs(t - W('then')) < .05) ? .18 : 0, blur: s.moving > .15 ? 14 : 0 };
}

// ------------------------------------------------------------------ 2D OVERLAYS (safe area x 8-84 %, y 10-64 %)
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H, A = (wd, n) => W(wd, n) - 2 / FPS;
  const win = (a, b) => ramp(t, a - .1, a + .12) * (1 - ramp(t, b, b + .15));
  const scr = v => { const p = v.clone().project(dyn.camRef); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, p.z < 1]; };
  const big = (text, a, color, y, sub) => {
    if (a < .01) return;
    let fs = w * .1; g.save(); g.font = `400 ${fs}px ${FONT}`;
    const tw = g.measureText(text).width, maxW = w * .72; if (tw > maxW) { fs *= maxW / tw; g.font = `400 ${fs}px ${FONT}`; }
    const sc = .7 + .3 * Math.min(1, a * 1.4) + .08 * Math.sin(Math.min(1, a) * Math.PI);
    g.globalAlpha = Math.min(1, a * 1.5); g.translate(w * .46, y); g.scale(sc, sc);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM; g.strokeText(text, 0, 0);
    g.fillStyle = color; g.fillText(text, 0, 0);
    if (sub) { const f2 = fs * .5; g.font = `400 ${f2}px ${FONT}`; g.lineWidth = f2 * .26; g.strokeText(sub, 0, fs * .78); g.fillStyle = '#ffffff'; g.fillText(sub, 0, fs * .78); }
    g.restore();
  };
  // what went missing, one by one
  big('SHOES?', win(A('shoes'), A('food') - .1), '#ffe85c', h * .16);
  big('FOOD?', win(A('food'), A('chairs') - .1), '#ffb084', h * .16);
  big('CHAIRS?', win(A('chairs'), A('You') - .2), '#7dd8ff', h * .16);
  big('ARKANSAS', win(A('You'), A('professor') - .2), '#ffffff', h * .16, 'APRIL 2026');
  big('SOMEONE WAS HERE', win(A('man'), A('little') - .2), '#ff6b6b', h * .6);
  // the crawl space: a glowing arrow to the vent
  const cr = win(A('crawled'), A('weather') - .3);
  if (cr > .01 && dyn.ventPos) { const [vx, vy, vis] = scr(dyn.ventPos); if (vis) {
    g.save(); g.globalAlpha = cr; g.strokeStyle = '#ffe85c'; g.shadowColor = '#ffb020'; g.shadowBlur = 18; g.lineWidth = w * .012; g.lineCap = 'round';
    const sx = vx - w * .02, sy = vy - h * .16; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(vx - w * .1, vy - h * .06, vx - w * .01, vy - h * .025); g.stroke();
    g.beginPath(); g.moveTo(vx - w * .01, vy - h * .025); g.lineTo(vx - w * .055, vy - h * .04); g.moveTo(vx - w * .01, vy - h * .025); g.lineTo(vx - w * .03, vy - h * .065); g.stroke(); g.restore();
    big('CRAWL SPACE', cr, '#ffe85c', h * .16, 'UNDER THE HOUSE'); } }
  // rain streaks outside while he is in the weather
  const rn = win(A('homeless') - .3, A('walked') - .35);
  if (rn > .01) { g.save(); g.globalAlpha = rn * .55; g.strokeStyle = '#cfe0ff'; g.lineWidth = w * .003; const R = rng(Math.floor(t * 30));
    for (let i = 0; i < 140; i++) { const x0 = R() * w, y0 = R() * h; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 - w * .01, y0 + h * .035); g.stroke(); } g.restore(); }
}
