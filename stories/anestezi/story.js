// How does anesthesia work? (ELI5 E04, 8 Dec 2026). Script: only what the Reddit thread says (Abdullah, 8 Dec):
// pain is a signal on the nerves, anesthesia turns it off; a second drug stops the muscles; the phone + signal blocker
// at dinner; for many anesthetics doctors don't fully know how they work, some were found by trial and error;
// one idea: you're awake because parts of the brain keep talking, anesthesia breaks up that talk.
// Hook: mid-count. A patient on the table is already at "nine", eyes heavy; at "sev..." his eyes shut, the monitor beeps on.
// Three sets joined by whip pans: the operating room, a dinner table (the phone), the BRAIN (glowing regions talking).
import * as THREE from 'three';
import { flat, rng } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PH = '/assets/polyhaven/', gltf = new GLTFLoader(), texL = new THREE.TextureLoader();
const cache = {};
async function ph(name, { s = 1, pos = [0, 0, 0], ry = 0, tint } = {}) {
  cache[name] ||= gltf.loadAsync(`${PH}${name}/${name}.gltf`);
  const o = (await cache[name]).scene.clone(true); o.scale.setScalar(s); o.position.set(...pos); o.rotation.y = ry;
  o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (tint) { m.material = m.material.clone(); m.material.color.set(tint); } });
  return o;
}
function sitOn(o, [x, y, zBack]) {       // world coordinates; the parent's matrix is brought up to date first (E15)
  o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  o.position.x += x - c.x; o.position.y += y - b.min.y; if (zBack !== undefined) o.position.z += zBack - b.min.z;
}
// put o down on the real surface under it (a table top is lower than its box: cloth folds stick up). Rays from 5 points of its footprint.
function settle(o, surf) {
  o.updateWorldMatrix(true, true); surf.updateWorldMatrix(true, true);
  const b = new THREE.Box3().setFromObject(o), rc = new THREE.Raycaster(); let y = -1e9;
  for (const [fx, fz] of [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]]) {
    rc.set(new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * fx, b.min.y + .25, b.min.z + (b.max.z - b.min.z) * fz), new THREE.Vector3(0, -1, 0));   // from just above its bottom: finds the board right under it (a shelf has several)
    const hit = rc.intersectObject(surf, true)[0]; if (hit) y = Math.max(y, hit.point.y);
  }
  if (y > -1e8) o.position.y += y - b.min.y;
}
function phMat(name, files, rep, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...opts });
  for (const [k, f] of Object.entries(files)) { const t = texL.load(`${PH}${name}/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; m[k] = t; }
  return m;
}

export const NAME = 'anestezi';
export const FPS = 30;
export let DUR = 44;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .7, radius: .3 }, fxaa: true };

const FONT = '"Lilita One", "Arial Black", sans-serif';
const S = smoother, ramp = (t, a, b) => S((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
let W; const cast = {}, dyn = {};
const D = V(40, 0, 0), BR = V(-40, 0, 0);         // the dinner, the brain
const BED = V(0, 0, -1.25);
function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function liveTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext('2d'), t }; }
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
function tiles(col, grout, n = 8) {
  const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); const R = rng(2);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = `rgba(255,255,255,${R() * .06})`; c.fillRect(i * w / n, j * h / n, w / n, h / n); }
    c.strokeStyle = grout; c.lineWidth = 3; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * w / n, 0); c.lineTo(i * w / n, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / n); c.lineTo(w, i * h / n); c.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ THE OPERATING ROOM
async function theatre(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ft = tiles('#c9d3d6', '#aab6ba', 6); ft.repeat.set(5, 4);
  ft.repeat.set(8, 7); const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: ft, roughness: .45 })); floor.position.z = .5; floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wt = tiles('#2fa89f', '#238a82', 8); wt.repeat.set(4, 2);
  const wallM = new THREE.MeshStandardMaterial({ map: wt, roughness: .5 }), wallM2 = wallM.clone(); wallM2.color.set('#d6f2ee');
  wt.repeat.set(7, 2.5);
  g.add(box(14, 4, .1, wallM, 0, 2, -4.3), box(.1, 4, 12, wallM2, -6, 2, .5), box(.1, 4, 12, wallM2, 6, 2, .5));
  const ceil = box(14, .1, 12, flat('#f4f7f7'), 0, 3.8, .5); ceil.castShadow = false; g.add(ceil);
  g.add(box(14, .1, .03, flat('#6fa7a0'), 0, .05, -4.24));
  for (const [x, z] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, .5], [2.5, .5], [0, -3.4]]) { const pnl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .7), new THREE.MeshBasicMaterial({ color: '#ffffff' })); pnl.rotation.x = Math.PI / 2; pnl.position.set(x, 3.74, z); g.add(pnl); }
  // a big glass observation window on the back wall: more air, more depth
  const corrT = canvasTex(640, 260, (c, w, h) => {          // through the glass: a warm-lit corridor with doors and soft ceiling lights
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6c98a'); gr.addColorStop(.55, '#e8a868'); gr.addColorStop(1, '#b8805a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,245,220,.9)'; for (let x = 40; x < w; x += 150) { const lg = c.createRadialGradient(x, 18, 2, x, 18, 70); lg.addColorStop(0, 'rgba(255,250,230,.95)'); lg.addColorStop(1, 'rgba(255,230,180,0)'); c.fillStyle = lg; c.fillRect(x - 70, 0, 140, 90); }
    for (let x = 20; x < w; x += 160) { c.fillStyle = '#8a5a3e'; c.fillRect(x, 70, 70, 190); c.fillStyle = '#c7f0ec'; c.fillRect(x + 14, 90, 42, 40); c.fillStyle = '#e9d2b0'; c.fillRect(x + 56, 160, 8, 8); }
    c.fillStyle = 'rgba(70,160,150,.55)'; c.fillRect(0, h - 40, w, 6);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(w * .1, 0); c.lineTo(w * .3, 0); c.lineTo(w * .15, h); c.lineTo(0, h); c.fill(); });
  const obs = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshBasicMaterial({ map: corrT })); obs.position.set(1.6, 1.95, -4.24); g.add(obs);
  for (const [w, h, x, y] of [[3.35, .08, 1.6, 2.64], [3.35, .08, 1.6, 1.26], [.08, 1.46, -.04, 1.95], [.08, 1.46, 3.24, 1.95], [.05, 1.3, 1.6, 1.95]]) g.add(box(w, h, .08, flat('#eef3f4'), x, y, -4.2));
  // the bed: a real metal bed frame, turned sideways to us; mattress, sheet, pillow (behind his head) and blanket (in front of his legs)
  const bed = await ph('old_bed_frame', { ry: Math.PI / 2, tint: '#dfe6ea' }); g.add(bed); sitOn(bed, [BED.x, 0, BED.z - .45]);
  const bb = new THREE.Box3().setFromObject(bed); dyn.bedBox = bb;
  const mt = .56; dyn.mattTop = mt;
  const sheet = new THREE.MeshStandardMaterial({ color: '#f6f8fa', roughness: .9 });
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1.92, .17, .86, 3, .05), sheet)); g.children.at(-1).position.set(BED.x, mt - .085, BED.z); g.children.at(-1).castShadow = g.children.at(-1).receiveShadow = true;
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(.5, .16, .36, 4, .07), sheet); pillow.position.set(BED.x - .68, mt + .08, BED.z - .22); pillow.castShadow = pillow.receiveShadow = true; g.add(pillow);
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(1.12, .13, .9, 3, .05), new THREE.MeshStandardMaterial({ color: '#7fb3d9', roughness: .85 }));
  blanket.position.set(BED.x + .4, mt + .06, BED.z); blanket.castShadow = blanket.receiveShadow = true; g.add(blanket);
  // overhead surgical light (a real ceiling lamp), the patient monitor on a real tool cart, cabinet, wheelchair
  const lamp = await ph('modern_ceiling_lamp_01', { s: 1.4, tint: '#eef2f4' }); g.add(lamp); sitOn(lamp, [BED.x - .2, 3.75 - .95 * 1.4, BED.z - .3]);
  const cart = await ph('tool_cart', { ry: .35 }); g.add(cart); sitOn(cart, [-1.95, 0, -2.45]);
  const ct = new THREE.Box3().setFromObject(cart);
  const tv = await ph('television_02', { s: 1.3, ry: .35 }); g.add(tv); sitOn(tv, [-1.95, ct.max.y, -2.2]);
  const tb = new THREE.Box3().setFromObject(tv), tc = tb.getCenter(V());
  dyn.mon = liveTex(256, 192);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.36, .27), new THREE.MeshBasicMaterial({ map: dyn.mon.t })); scr.position.set(tc.x + Math.sin(.35) * .01, tc.y + .03, tc.z); scr.rotation.y = .35;
  scr.position.add(V(Math.sin(.35), 0, Math.cos(.35)).multiplyScalar((tb.max.z - tb.min.z) / 2 + .004)); g.add(scr);
  const cab = await ph('drawer_cabinet', { tint: '#e9eef0' }); g.add(cab); sitOn(cab, [-3.6, 0, -4.24]);
  const mb = await ph('medical_box', { s: 1.2 }); g.add(mb); sitOn(mb, [-3.75, new THREE.Box3().setFromObject(cab).max.y, -4.1]);
  const wc = await ph('wheelchair_01', { ry: -.6 }); g.add(wc); sitOn(wc, [3.6, 0, -2.6]);
  // set dressing: shelf of supplies, wall clock, stool, plant (real models)
  const shelf = await ph('Shelf_01', { tint: '#f1f4f4' }); g.add(shelf); sitOn(shelf, [-2.3, 0, -4.25]);
  const sb = new THREE.Box3().setFromObject(shelf);
  for (const [k, y] of [['medical_box', .3], ['plastic_bottle_gallon', .62]]) { const o = await ph(k, { s: k === 'medical_box' ? 1.1 : .8 }); g.add(o); sitOn(o, [-2.3 + (y > .5 ? .2 : -.15), sb.min.y + (sb.max.y - sb.min.y) * y, -4.2]); settle(o, shelf); }
  const clk = await ph('wall_clock', { s: 2.1 }); clk.position.set(.35, 2.95, -4.22); g.add(clk);
  const stool = await ph('metal_stool_01'); g.add(stool); sitOn(stool, [-1.35, 0, -3.05]);
  const plant = await ph('potted_plant_01', { s: 1.2 }); g.add(plant); sitOn(plant, [4.9, 0, -4.1]);
  // three small vials on the cart: "trial and error"
  dyn.vials = [];
  for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .09, 16), new THREE.MeshStandardMaterial({ color: ['#e46a5a', '#e8b84a', '#5ac47a'][i], roughness: .3 }));
    v.position.set(-1.65 + i * .09, ct.max.y + .045, -1.95); v.castShadow = true; g.add(v); dyn.vials.push(v); }
}
function monitor(t, flatOn = 1) {            // green heart line on black, a beat a second
  const { g, t: tex } = dyn.mon, w = 256, h = 192;
  g.fillStyle = '#05140f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,255,170,.18)'; g.lineWidth = 1;
  for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.strokeStyle = '#5dff9e'; g.lineWidth = 4; g.beginPath();
  for (let x = 0; x <= w; x += 2) { const ph = ((x / w) * 2 + t) % 1, spike = ph > .4 && ph < .5 ? Math.sin((ph - .4) / .1 * TAU) * (ph < .45 ? -60 : 30) : 0; const y = h * .55 + spike * flatOn; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.fillStyle = '#5dff9e'; g.font = 'bold 30px Arial'; g.fillText('72', 190, 40); tex.needsUpdate = true;
}

// ------------------------------------------------------------------ THE DINNER (the phone and the signal blocker)
async function dinner(scene) {
  const g = new THREE.Group(); g.position.copy(D); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), phMat('laminate_floor_02', { map: 'laminate_floor_02_diff_1k.jpg', normalMap: 'laminate_floor_02_nor_gl_1k.jpg', roughnessMap: 'laminate_floor_02_rough_1k.jpg' }, [4, 3.5], { color: '#e0cdb4' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wm = phMat('plastered_wall_04', { normalMap: 'plastered_wall_04_nor_gl_1k.jpg' }, [3, 1.5], { color: '#2f5d73' });
  g.add(box(9, 3.2, .1, wm, 0, 1.6, -2.6), box(.1, 3.2, 8, wm, -3.8, 1.6, 1.3), box(.1, 3.2, 8, wm, 3.8, 1.6, 1.3));
  const ceil = box(9, .1, 8, flat('#e9e4dc'), 0, 3.2, 1.3); ceil.castShadow = false; g.add(ceil);
  g.updateWorldMatrix(true, true);
  const table = await ph('dining_table'); g.add(table); sitOn(table, [D.x, 0, -1.75]);
  const tbx = new THREE.Box3().setFromObject(table); dyn.tableTop = tbx.max.y;
  const top = tbx.max.y;
  const tea = await ph('tea_set_01'); g.add(tea); sitOn(tea, [D.x - .1, top, -1.35]); settle(tea, table);
  const wine = await ph('wine_bottles_01'); g.add(wine); sitOn(wine, [D.x + .6, top, -1.55]); settle(wine, table);
  for (const x of [-.6, .55]) { const p = await ph('carved_wooden_plate'); g.add(p); sitOn(p, [D.x + x, top, -1.0]); settle(p, table); }
  for (const [x, ry] of [[-1.45, Math.PI / 2], [1.45, -Math.PI / 2]]) { const c = await ph('dining_chair_02', { ry }); g.add(c); sitOn(c, [D.x + x, 0, -1.4]); }
  const lamp = await ph('modern_ceiling_lamp_01', { s: 1.2, tint: '#f2d9a0' }); g.add(lamp); sitOn(lamp, [D.x, 3.15 - .95 * 1.2, -1.3]);
  // a window on the city at night, pictures, a sideboard with a vase and a plant, warm wall lights
  const nightT = canvasTex(512, 384, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1636'); gr.addColorStop(1, '#3a2e5a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const R = rng(8); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${R() * .8})`; c.fillRect(R() * w, R() * h * .5, 2, 2); }
    for (let x = 0; x < w; x += 34) { const bh = 90 + R() * 200; c.fillStyle = '#141c33'; c.fillRect(x, h - bh, 32, bh); c.fillStyle = 'rgba(255,214,120,.85)'; for (let y = h - bh + 8; y < h - 6; y += 16) for (let xx = x + 4; xx < x + 28; xx += 9) if (R() > .5) c.fillRect(xx, y, 5, 7); } });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: nightT })); win.position.set(D.x + 1.7, 1.75, -2.53); scene.add(win);
  for (const [w_, h_, x, y] of [[1.72, .07, 1.7, 2.38], [1.72, .07, 1.7, 1.12], [.07, 1.3, .87, 1.75], [.07, 1.3, 2.53, 1.75], [.04, 1.2, 1.7, 1.75]]) scene.add(box(w_, h_, .06, flat('#e9e1d2'), D.x + x, y, -2.5));
  for (const [n, x, y] of [['hanging_picture_frame_01', -1.25, 1.95], ['hanging_picture_frame_02', -.35, 2.05]]) { const f = await ph(n); f.position.set(D.x + x, y, -2.54); g.add(f); f.updateWorldMatrix(true, true); const fb = new THREE.Box3().setFromObject(f); f.position.z += -2.54 - fb.min.z; f.position.y += y - fb.getCenter(V()).y; }
  const sideb = await ph('painted_wooden_cabinet'); g.add(sideb); sitOn(sideb, [D.x - 2.9, 0, -2.54]);
  const sbt = new THREE.Box3().setFromObject(sideb);
  const vase = await ph('ceramic_vase_01'); g.add(vase); sitOn(vase, [D.x - 3.2, sbt.max.y, -2.4]); settle(vase, sideb);
  const pl4 = await ph('potted_plant_04', { s: 1.4 }); g.add(pl4); sitOn(pl4, [D.x - 2.6, sbt.max.y, -2.4]); settle(pl4, sideb);
  for (const x of [-2.2, 3.1]) { const sc = await ph('industrial_wall_sconce'); g.add(sc); sitOn(sc, [D.x + x, 1.85, -2.55]);
    const pt = new THREE.PointLight('#ffb35c', 1.6, 4, 2); pt.position.set(D.x + x, 2.05, -2.3); scene.add(pt); }
  // the "signal blocker": a real old radio transceiver on the table, by the friend
  const rad = await ph('vintage_radio_transceiver', { s: .75, ry: .5 }); g.add(rad); sitOn(rad, [D.x - .55, top, -1.6]); settle(rad, table);
  const rb = new THREE.Box3().setFromObject(rad); dyn.knob = V(rb.max.x - .04, rb.max.y - .05, rb.max.z);
  dyn.radLight = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3b30' })); dyn.radLight.position.set(rb.min.x + .05, rb.max.y - .04, rb.max.z + .005); scene.add(dyn.radLight);
  // the phone (no free CC0 phone model yet: rounded body + live screen)
  dyn.phoneScr = liveTex(216, 432);
  const ph_ = new THREE.Group(), body = new THREE.Mesh(new RoundedBoxGeometry(.078, .158, .011, 4, .009), new THREE.MeshStandardMaterial({ color: '#1c1f24', roughness: .3, metalness: .4 }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.07, .146), new THREE.MeshBasicMaterial({ map: dyn.phoneScr.t })); scr.position.z = .0058;
  ph_.add(body, scr); ph_.scale.setScalar(1.7); body.castShadow = true; scene.add(ph_); dyn.phone = ph_;
}
function phoneScreen(state, k = 0) {          // 'bars' | 'nosig' | 'flood'
  const { g, t } = dyn.phoneScr, w = 216, h = 432;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b4a8a'); gr.addColorStop(1, '#6a3d8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.fillText('7:42', 14, 30);
  for (let i = 0; i < 4; i++) { g.globalAlpha = state === 'nosig' ? .25 : 1; g.fillRect(150 + i * 13, 28 - i * 5, 9, 6 + i * 5); } g.globalAlpha = 1;
  if (state === 'nosig') { g.strokeStyle = '#ff4b40'; g.lineWidth = 5; g.beginPath(); g.moveTo(148, 8); g.lineTo(200, 32); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(16, 170, w - 32, 90); g.fillStyle = '#fff'; g.font = 'bold 28px Arial'; g.textAlign = 'center'; g.fillText('NO SIGNAL', w / 2, 225); g.textAlign = 'left'; }
  if (state === 'flood') { const n = Math.floor(k * 9);
    for (let i = 0; i < n; i++) { const y = 60 + i * 40; g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(12, y, w - 24, 34, 10); g.fill();
      g.fillStyle = ['#34c759', '#0a84ff', '#ff9f0a'][i % 3]; g.beginPath(); g.arc(30, y + 17, 9, 0, TAU); g.fill(); g.fillStyle = '#333'; g.fillRect(48, y + 9, 110 - (i % 3) * 20, 7); g.fillRect(48, y + 20, 80, 5); } }
  t.needsUpdate = true;
}

// ------------------------------------------------------------------ THE BRAIN: regions that keep talking
function brain(scene) {
  const g = new THREE.Group(); g.position.copy(BR).add(V(0, .2, 0)); g.scale.setScalar(.78); scene.add(g); dyn.brain = g;
  const R = rng(13), hubs = [V(-2.1, .9, 0), V(2.0, 1.1, -.6), V(0, -.9, .4), V(.2, 2.3, -1.4)];
  const cols = ['#ff7a9c', '#ffb85c', '#6fd3ff', '#b28bff'];
  dyn.hubs = hubs.map((p, i) => {
    const m = new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: .8, roughness: .4 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 3), m); core.position.copy(p); g.add(core);
    const cells = [];
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(.06 + R() * .05, 12, 8), m); c.position.copy(p).add(V(R() - .5, R() - .5, R() - .5).multiplyScalar(1.4)); g.add(c); cells.push(c); }
    return { core, m, cells };
  });
  // the talk: glowing nerve paths between every pair of regions, with signals running along them
  dyn.links = [];
  for (let a = 0; a < hubs.length; a++) for (let b = a + 1; b < hubs.length; b++) {
    const mid = hubs[a].clone().add(hubs[b]).multiplyScalar(.5).add(V(R() - .5, R() - .5, R()).multiplyScalar(1.6));
    const curve = new THREE.CatmullRomCurve3([hubs[a], mid, hubs[b]]);
    const lm = new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#9fd0ff', emissiveIntensity: .3, roughness: .5, transparent: true, opacity: .55 });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .016, 6, false), lm); g.add(tube);
    const pulses = [0, 1].map(j => { const s = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[j ? b : a]).lerp(new THREE.Color('#ffffff'), .45) })); g.add(s); return s; });
    dyn.links.push({ curve, tube, lm, pulses, a, b, off: R(), speed: .45 + R() * .2, cut: R() * .6 + .2 });
  }
}

export const LOOK = {
  patient: { cloth: '#a7cbe8', clothDark: '#7fa6c6', height: 1.74, headW: 268, headH: 252 },
  doctor: { cloth: '#3b6fd8', clothDark: '#2a52a8', height: 1.78, headW: 268, headH: 250, hat: 'beanie', hatColor: '#3b6fd8', collar: true },
  nurse: { cloth: '#e86a92', clothDark: '#b84a6e', height: 1.66, headW: 260, headH: 248, hat: 'beanie', hatColor: '#e86a92', collar: true },
  diner: { cloth: '#d6604e', clothDark: '#a8463a', buttons: '#f2e2d0', height: 1.74, headW: 268, headH: 252, collar: true },
  friend: { cloth: '#e8e2d4', clothDark: '#c0b8a6', buttons: '#7a6a5a', height: 1.7, headW: 262, headH: 250, collar: true, mustache: '#4a3a2e' },
};
const DOC = V(-.55, 0, -2.2), NURSE = V(1.05, 0, -2.2), DINER = V(40.6, 0, -1.95), FRIEND = V(39.35, 0, -1.95);

export async function setup(ctx) {
  W = wordTimes(ctx.words); const T = W; const { scene } = ctx;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  scene.background = new THREE.Color('#dfeeee');
  await theatre(scene); await dinner(scene); brain(scene);
  const pm = new THREE.PMREMGenerator(ctx.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .4;
  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 30 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  scene.add(sun, sun.target); dyn.sun = sun;
  dyn.hemi = new THREE.HemisphereLight('#eef6ff', '#cdbfae', .85); scene.add(dyn.hemi);
  for (const k of Object.keys(LOOK)) cast[k] = new Toon(LOOK[k], scene);
  dyn.darm = new Arm3D(scene, cast.diner); dyn.farm = new Arm3D(scene, cast.friend); dyn.narm = new Arm3D(scene, cast.nurse);
  // ---- camera
  const t = T, d = (x, y, z) => [D.x + x, D.y + y, D.z + z], b = (x, y, z) => [BR.x + x, BR.y + y, BR.z + z];
  const keys = [
    { t: 0, pos: [.25, .95, 1.1], look: [-.45, .82, -1.25], fov: 46, roll: -2, creep: .6, drift: .02 },                       // mid-count: his heavy eyes, the monitor
    { t: t('Nine') - .25, dur: .4, pos: [-.5, 1.0, .85], look: [-.6, .82, -1.25], fov: 42, creep: .7, drift: .02 },           // from the head end
    { t: t('Eight') - .2, dur: .35, pos: [-.35, 1.35, .75], look: [-.65, .86, -1.25], fov: 46, creep: .9, drift: .015 },        // closer, from above
    { t: t('gone') - .15, dur: .1, pos: [-.35, 1.35, .75], look: [-.65, .86, -1.25], fov: 39, roll: 3, creep: .4, drift: .01 }, // punch in as his eyes shut
    { t: t('gone') - .15, dur: .5, pos: [.4, .85, 3.6], look: [0, 1.25, -2.2], fov: 62, creep: .5, drift: .03 },      // low wide: the room
    { t: t('Pain') - .25, dur: .4, pos: [.4, 1.3, 1.7], look: [.05, .82, -1.25], fov: 50, creep: .6, drift: .02 },             // along the bed: the signal runs
    { t: t('nerves') - .2, dur: .4, pos: [-.15, .92, 1.05], look: [-.25, .8, -1.25], fov: 46, creep: .7, drift: .02 },
    { t: t('Anesthesia') - .3, dur: .45, pos: [.2, 1.75, 1.3], look: [-.1, .8, -1.25], fov: 50, creep: .6, drift: .02 },     // from above: drug 1
    { t: t('off') - .2, dur: .4, pos: [-.55, 1.15, 1.4], look: [-.35, .85, -1.3], fov: 48, creep: .6, drift: .02 },
    { t: t('For', 2) - .3, dur: .45, move: 'whip', pos: [.5, .95, 1.2], look: [-.5, 1.3, -2.2], fov: 52, creep: .6, drift: .02 },   // the doctor, low
    { t: t('second') - .2, dur: .4, pos: [-1.7, .62, 1.5], look: [-.2, 1.1, -1.7], fov: 56, roll: -3, creep: .6, drift: .02 },              // drug 2
    { t: t('muscles') - .3, dur: .4, pos: [.15, .82, .55], look: [-.2, .78, -1.25], fov: 44, creep: .8, drift: .015 },        // can't move
    { t: t('Think') - .45, dur: .5, move: 'whip', pos: d(1.3, 1.3, 1.4), look: d(0, 1.15, -1.2), fov: 54, creep: .5, drift: .03 },   // the dinner
    { t: t('Someone') - .25, dur: .4, pos: d(-1.0, 1.05, .4), look: d(-.55, 1.05, -1.5), fov: 46, creep: .7, drift: .02 },    // the friend turns the blocker on
    { t: t('No') - .3, dur: .4, pos: d(.3, .99, .15), look: d(.55, 1.3, -1.9), fov: 50, creep: .8, drift: .015 },           // NO SIGNAL
    { t: t('When') - .3, dur: .45, pos: d(-1.9, 2.0, 1.7), look: d(0, 1.1, -1.4), fov: 56, creep: .6, drift: .03 },            // low wide: it goes off
    { t: t('all') - .3, dur: .35, pos: d(.6, 1.2, .5), look: d(.55, 1.3, -1.7), fov: 48, roll: -3, creep: .9, drift: .015 },   // the flood
    { t: t('Now') - .35, dur: .45, move: 'whip', pos: [.9, 1.3, 2.4], look: [-.1, 1.35, -2.2], fov: 56, roll: 6, creep: .7, drift: .02 },   // "now the crazy part"
    { t: t('many') - .2, dur: .4, pos: [.6, .85, 1.6], look: [-.2, 1.35, -2.2], fov: 56, creep: .6, drift: .02 },             // doctors shrug, low
    { t: t('Some') - .3, dur: .4, pos: [-.95, 1.45, .15], look: [-1.55, 1.15, -2.15], fov: 52, creep: .7, drift: .02 },           // the vials: trial and error
    { t: t('One') - .45, dur: .5, move: 'whip', pos: b(0, .5, 12), look: b(0, .6, 0), fov: 46, creep: .6, drift: .03 },        // the brain
    { t: t('parts') - .25, dur: .45, pos: b(2.2, 1.4, 11), look: b(0, .6, 0), fov: 44, creep: .7, drift: .03 },
    { t: t('Anesthesia', 2) - .3, dur: .45, pos: b(-1.8, .1, 11.5), look: b(0, .6, 0), fov: 44, creep: .6, drift: .03 },       // the talk breaks up
    { t: t('talk') - .15, dur: .5, move: 'whip', pos: [.25, 1.1, .95], look: [-.5, .86, -1.25], fov: 46, creep: .4, drift: .02 },   // end on him, asleep
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  dyn.cam = new CamPath(keys, { fps: FPS }); dyn.cam.kick(t('gone') - .05, .6).kick(t('all'), .5);
  // ---- sound
  const cue = (tt, type, extra = {}) => CUES.push({ t: +tt.toFixed(3), type, ...extra });
  const F = (tt, file, extra = {}) => cue(tt, 'file', { file, ...extra });
  cue(0, 'score', { name: 'file' }); cue(0, 'bedgap', { speech: 15, gap: -2, music: 18 }); cue(0, 'sfxlevel', { db: -9 }); cue(0, 'musiclevel', { db: -19 }); cue(0, 'sfxduck', { k: .35 });
  const MUS = 'muzik/ofis-komedisi-neseli-sinsi-final-36sn.wav';
  const m0 = t('gone') - .1; cue(m0, 'musicfile', { file: MUS, dur: 35.5, gain: 1, fadein: .4, fade: 1.2 }); if (DUR - m0 > 35.5) cue(m0 + 34.6, 'musicfile', { file: MUS, offset: 0, dur: DUR - m0 - 34.6, gain: 1, fadein: 1.2, fade: 1.2 });
  const BEEP = 'hastane/monitor-bip-sabit-1.wav', FLOOD = 'telefon/bildirim-yagmuru-2.wav';
  const inOR = tt => tt < t('Think') - .45 || (tt > t('Now') - .35 && tt < t('One') - .45) || tt > t('talk') - .15;
  for (let tt = .1; tt < DUR - .3; tt += 1.0) if (inOR(tt)) F(tt, BEEP, { dur: .45, gain: tt < t('gone') ? .55 : .4 });
  for (const w of [['How'], ['For', 2], ['Think'], ['Now'], ['One'], ['talk']]) cue(t(...w) - .3, 'whoosh', { gain: .45 });
  cue(t('Pain'), 'zap', { gain: .3 }); cue(t('Anesthesia'), 'lock', { gain: .4 }); cue(t('second'), 'lock', { gain: .35 });
  cue(t('Someone') + .3, 'pop', { gain: .45 }); cue(t('No'), 'buzz', { gain: .3 }); cue(t('ends') + .1, 'pop', { gain: .45 });
  F(t('all') - .15, FLOOD, { dur: 1.6, gain: .8, fade: .3 });
  // the hook: a real heartbeat under the count; the eyes shut on a deep braam
  F(0, 'kalp/kalp-atisi-sakin-75bpm-2.wav', { dur: t('Sev') + .3, gain: 1.0, fade: .4 });
  cue(t('Nine') - .1, 'rise', { gain: .35, dur: t('Sev') - t('Nine') + .4 });
  F(t('Sev') + .35, 'sinematik/sinematik-braam-dev-darbe-2.wav', { dur: 2.6, gain: .9, fade: .8 });
  for (let c = 0; c < 4; c++) cue(t('Pain') - .05 + c * .9, 'zap', { gain: .22 });
  cue(t('Anesthesia') + .1, 'boom', { gain: .35 }); cue(t('muscles'), 'stamp', { gain: .3 });
  cue(t('blocker') - .1, 'shutter', { gain: .35 }); cue(t('texts') - .1, 'buzz', { gain: .25 });
  cue(t('doctors') + .1, 'trombone', { gain: .35 });
  cue(t('trial') - .05, 'buzz', { gain: .3 }); cue(t('and', 3), 'buzz', { gain: .3 }); cue(t('error') + .2, 'ding', { gain: .45 });
  for (let k = 0; k < 5; k++) cue(t('One') + .2 + k * .55, 'zap', { gain: .12 });
  cue(t('breaks') - .05, 'boom', { gain: .4 }); cue(t('talk') + .4, 'pop', { gain: .35 });
  cue(t('crazy'), 'rise', { gain: .3 }); 
  cue(t('breaks'), 'stamp', { gain: .3 });
}

// ------------------------------------------------------------------ PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx, T = W, s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1]; cam.up.set(0, 1, 0); cam.lookAt(s.look);
  if (s.roll) cam.rotateZ(s.roll * Math.PI / 180);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const where = cam.position.x > 20 ? 'dinner' : cam.position.x < -20 ? 'brain' : 'or';
  const at = where === 'dinner' ? D.clone().add(V(0, .8, -1.3)) : where === 'brain' ? BR.clone() : V(0, .8, -1.4);
  dyn.sun.target.position.copy(at); dyn.sun.position.copy(at).add(where === 'dinner' ? V(-2, 5, 4) : V(1.5, 6, 4));
  dyn.sun.intensity = where === 'brain' ? .6 : 2.0;
  ctx.scene.background.set(where === 'brain' ? '#0c1024' : '#dfeeee');
  const hide = (...ks) => ks.forEach(k => cast[k].hide());
  // ---- the operating room
  if (where === 'or') {
    hide('diner', 'friend'); dyn.darm.hide(); dyn.farm.hide();
    const P = cast.patient; P.show(); P.place(BED.x + .86, dyn.mattTop + .16, BED.z, cam);
    // lying: the card does NOT turn to the camera (it would swing his head off the bed); it lies along the bed, facing the room
    const roll = 1.5; P.mesh.rotation.y = 0; P.caster.rotation.y = 0; P.mesh.rotation.z = roll; P.caster.rotation.z = roll; P.caster.position.y = P.mesh.position.y;
    const ry = P.mesh.rotation.y, right = V(Math.cos(ry), 0, -Math.sin(ry));
    P.shadow.position.set(BED.x + .86 - right.x * .85, dyn.mattTop + .006, BED.z - right.z * .85); P.shadow.scale.set(2.6, 1, .7); P.shadow.material.opacity = .5;
    dyn.headScr = P.mesh.position.clone().addScaledVector(right, -1.45).add(V(0, .12, .05)); dyn.footScr = P.mesh.position.clone().addScaledVector(right, -.15);
    const out = t > T('gone') - .05;
    const sleepy = ramp(t, 0, T('Sev') + .2);
    P.draw({ expr: out ? (t > T('talk') - .3 ? 'smile' : 'neutral') : 'worried', look: .4, lookY: -.3, lid: out ? 1 : lerp(.25, .75, sleepy), blink: out ? 1 : bl(2, T('Nine'), T('Eight')),
      mouth: 0, lit: -1, armL: [14, 6], armR: [t > T('muscles') - .2 && t < T('Think') ? -18 : 14, 6] });
    const Dc = cast.doctor; Dc.show(); Dc.place(DOC.x, DOC.y, DOC.z, cam); Dc.castFrom(dyn.sun.position);
    const shrug = ramp(t, T('doctors') - .2, T('doctors') + .3) * (1 - ramp(t, T('Some') - .2, T('Some') + .1));
    Dc.draw({ expr: shrug > .3 ? 'worried' : t > T('For', 3) - .3 && t < T('One') ? 'focused' : 'neutral', look: shrug > .3 ? .7 : .2, lookY: shrug > .3 ? 0 : .5,
      armL: [lerp(24, 72, shrug), lerp(10, -75, shrug)], armR: [lerp(24, 72, shrug), lerp(10, -75, shrug)], mouth: 0, lit: -1, blink: bl(4, T('How')) });
    const N = cast.nurse; N.show(); N.place(NURSE.x, NURSE.y, NURSE.z, cam); N.castFrom(dyn.sun.position);
    // "trial and error": the nurse tries the vials one by one, from the cart by the head of the bed
    const te = ramp(t, T('Some') - .1, T('error') + .5); const vi = Math.min(2, Math.floor(te * 3));
    if (t > T('Now') - .4 && t < T('One')) {
      N.place(-1.25, 0, -2.25, cam); N.castFrom(dyn.sun.position);
      const v = dyn.vials[vi].position.clone(); dyn.vials.forEach((x, i) => x.position.y = dyn.vials[0].position.y * 0 + x.position.y);
      dyn.narm.set(1, v.clone().add(V(0, .06 + Math.sin(te * 3 * Math.PI) * .03, 0)), { sag: .05 });
      N.draw({ expr: te > .9 ? 'proud' : shrug > .3 ? 'worried' : 'focused', look: .4, lookY: .6, armL: [lerp(24, 72, shrug), lerp(10, -75, shrug)], noArmR: true, mouth: 0, lit: -1, blink: bl(6, T('Now')) });
    } else { dyn.narm.hide(); N.draw({ expr: 'neutral', look: -.4, lookY: .4, armL: [24, 10], armR: [24, 10], mouth: 0, lit: -1, blink: bl(6, T('How')) }); }
    monitor(t);
  } else { hide('patient', 'doctor', 'nurse'); dyn.narm.hide(); }
  // ---- the dinner
  if (where === 'dinner') {
    const Dn = cast.diner, Fr = cast.friend; Dn.show(); Fr.show();
    Dn.place(DINER.x, DINER.y, DINER.z, cam); Dn.castFrom(dyn.sun.position); Fr.place(FRIEND.x, FRIEND.y, FRIEND.z, cam); Fr.castFrom(dyn.sun.position);
    const blockOn = t > T('Someone') + .3 && t < T('ends') + .1, flood = ramp(t, T('all') - .2, T('once') + .3);
    const hand = Dn.toWorld(40, 420, .32); dyn.darm.set(-1, hand, { sag: .05 });
    dyn.phone.position.copy(hand).add(V(0, .12, .02)); dyn.phone.lookAt(cam.position); dyn.phone.rotateX(-.35); dyn.phone.visible = true;
    phoneScreen(blockOn ? 'nosig' : flood > 0 ? 'flood' : 'bars', flood);
    const reach = t > T('Someone') - .1 && t < T('Someone') + .9 || t > T('When') - .1 && t < T('ends') + .7;
    if (reach) { dyn.farm.set(1, dyn.knob.clone().add(V(0, .02, .03)), { sag: .05 }); } else dyn.farm.hide();
    dyn.radLight.material.color.set(blockOn ? '#ff3b30' : '#3a2a2a');
    Dn.draw({ expr: flood > .1 ? 'surprised' : blockOn ? 'worried' : 'smile', look: .2, lookY: .55, armR: [24, 10], noArmL: true, mouth: 0, lit: -1, sweat: blockOn ? .6 : 0, blink: bl(8, T('Think')) });
    Fr.draw({ expr: blockOn ? 'smug' : 'smile', look: reach ? .5 : -.4, lookY: reach ? .5 : 0, armL: [24, 10], noArmR: reach, armR: [24, 10], mouth: 0, lit: -1, blink: bl(9, T('Think')) });
  } else { hide('diner', 'friend'); dyn.darm.hide(); dyn.farm.hide(); dyn.phone.visible = false; }
  // ---- the brain: the regions keep talking, then the talk breaks up
  // the talk: each path carries a signal both ways; when it arrives, that region lights up. Anesthesia: signals slow, stop, fade; regions go dark one by one
  const brk = ramp(t, T('Anesthesia', 2) - .1, T('talk') + .3), flash = dyn.hubs.map(() => 0);
  dyn.links.forEach(L => {
    L.lm.opacity = .55 * (1 - .8 * brk); L.lm.emissiveIntensity = .3 * (1 - brk);
    const tt = t - Math.max(0, t - (T('Anesthesia', 2) - .1)) * Math.min(1, brk * 1.4);          // time slows to a stop
    L.pulses.forEach((p, j) => { const u = (tt * L.speed + L.off + j * .5) % 1, uu = j ? 1 - u : u; p.position.copy(L.curve.getPoint(uu)); p.visible = brk < .97; p.scale.setScalar((.6 + .4 * Math.sin(u * Math.PI)) * (1 - brk));
      if (u > .9) flash[j ? L.a : L.b] = Math.max(flash[j ? L.a : L.b], (u - .9) * 10 * (1 - brk)); });
  });
  dyn.hubs.forEach((h, i) => { const off = ramp(brk, i * .2, i * .2 + .35); h.m.emissiveIntensity = lerp(.35 + 1.1 * flash[i], .05, off); h.core.scale.setScalar(1 + .12 * flash[i] * (1 - off)); });
  dyn.hubScr = dyn.hubs.map(h => h.core.getWorldPosition(V()));
  dyn.brain.rotation.y = .25 + t * .05;
  return { focus: cam.position.distanceTo(s.look), coc: where === 'brain' ? 1.4 : 1.0, range: 4, sat: where === 'or' ? 1.22 : 1.15, lift: [.05, .05, .06], gamma: .9, bloom: where === 'brain' ? .7 : .6, bloomAt: where === 'brain' ? .9 : 1.0,
    vignette: where === 'brain' ? .3 : .1, contrast: 1.05, blur: s.moving > .15 ? 14 : Math.round(10 * ramp(t, T('Eight'), T('Sev') + .3) * (1 - ramp(t, T('gone') - .05, T('gone') + .35))) };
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
  const scr = v => { const p = v.clone().project(ctx.cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, p.z < 1]; };
  // the hook, as if through his eyes: the screen throbs with the heartbeat, eyelids close a little more on each number,
  // shut on "sev...", open again on the wide room
  const beat = t < T('Sev') + .3 ? Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.25)), 12) : 0;
  const lid = Math.min(1, .12 * ramp(t, 0, T('Nine')) + .2 * ramp(t, T('Nine'), T('Nine') + .4) + .22 * ramp(t, T('Eight'), T('Eight') + .4) + .46 * ramp(t, T('Sev') + .05, T('Sev') + .45))
    * (1 - ramp(t, T('gone') - .05, T('gone') + .35));
  if (lid > .005 || beat > .01) {
    g.save(); const vg = g.createRadialGradient(w / 2, h / 2, h * (.2 + .25 * (1 - beat)), w / 2, h / 2, h * .75);
    vg.addColorStop(0, 'rgba(60,0,10,0)'); vg.addColorStop(1, `rgba(60,0,10,${.35 * beat})`); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    const lidH = h * .5 * lid; g.fillStyle = '#05040a'; g.shadowColor = '#000'; g.shadowBlur = h * .05;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, lidH * .9); g.quadraticCurveTo(w / 2, lidH * 1.25, 0, lidH * .9); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.lineTo(w, h - lidH * .9); g.quadraticCurveTo(w / 2, h - lidH * 1.25, 0, h - lidH * .9); g.closePath(); g.fill();
    g.restore();
  }
  // the count: huge, throbbing with the heartbeat, on the free right side (never on a face)
  const num = (text, a) => { if (a < .01) return; const fs = w * .26 * (1 + .06 * beat); g.save(); g.globalAlpha = Math.min(1, a * 1.5); g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = fs * .16; g.strokeStyle = PLUM; g.strokeText(text, w * .78, h * .44); g.fillStyle = '#ffffff'; g.fillText(text, w * .78, h * .44); g.restore(); };
  num('10', win(-.2, T('Nine') - .3)); num('9', win(T('Nine') - .05, T('Eight') - .2)); num('8', win(T('Eight') - .05, T('Sev') - .2)); num('7', win(T('Sev') - .05, T('Sev') + .4) * .8);
  // the pain signal: a glowing comet runs up the nerve from his feet to his head; drug 1 is a blue shield it shatters on
  const sigOn = t > T('Pain') - .1 && t < T('For', 2) - .3;
  if (sigOn && dyn.footScr && dyn.headScr) {
    const [x0, y0, v0] = scr(dyn.footScr), [x1, y1, v1] = scr(dyn.headScr);
    if (v0 && v1) {
      const P = u => [lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * h * .02];
      const cutT = T('Anesthesia'), cut = ramp(t, cutT - .05, cutT + .25), SH = .58;            // where the shield stands
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      // the nerve: a faint glowing line all the way
      g.strokeStyle = `rgba(255,200,80,${.25 * (1 - cut * .7)})`; g.lineWidth = w * .008; g.shadowColor = '#ffb000'; g.shadowBlur = 12;
      g.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = P(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      // comets: one every 0.9 s while the pain is on; after drug 1 each one stops at the shield
      for (let c = 0; c < 6; c++) {
        const born = T('Pain') - .05 + c * .9, age = t - born; if (age < 0) continue;
        let u = Math.min(1, age / 1.1), dead = 0;
        if (born + 1.1 * SH > cutT - .05) { u = Math.min(u, SH); if (age / 1.1 >= SH) dead = Math.min(1, (age - 1.1 * SH) / .35); }
        if (u >= 1 && age > 1.4) continue; if (dead >= 1) continue;
        for (let k = 14; k >= 0; k--) {                                                      // the trail
          const uu = Math.max(0, u - k * .012), [x, y] = P(uu), a = (1 - k / 15) * (1 - dead);
          const r = w * (.04 - k * .0022), gr = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
          gr.addColorStop(0, `rgba(255,255,220,${a})`); gr.addColorStop(.35, `rgba(255,190,40,${a * .8})`); gr.addColorStop(1, 'rgba(255,120,0,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, TAU); g.fill();
        }
        if (dead > 0) {                                                                        // it shatters: sparks
          const [x, y] = P(SH), R = rng(40 + c);
          for (let i = 0; i < 14; i++) { const a = R() * TAU, r = w * (.02 + .09 * dead) * (.5 + R()); g.fillStyle = `rgba(255,${180 + R() * 70},80,${1 - dead})`; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, w * .006 * (1 - dead), 0, TAU); g.fill(); }
        }
      }
      // the shield
      if (cut > .01) {
        const [x, y] = P(SH), r = w * .085 * (.6 + .4 * cut), pulse = .75 + .25 * Math.sin(t * 9);
        g.shadowColor = '#4fc3ff'; g.shadowBlur = 30; g.strokeStyle = `rgba(110,200,255,${cut * pulse})`; g.lineWidth = w * .012;
        g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU + Math.PI / 6; i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke();
        const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(120,210,255,${.35 * cut})`); gr.addColorStop(1, 'rgba(120,210,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      g.restore();
    }
  }
  big('PAIN SIGNAL', win(T('Pain') - .05, T('Anesthesia') - .3), '#ffe14d', h * .14, 'NERVES → BRAIN');
  big('DRUG 1', win(T('Anesthesia') - .05, T('For', 2) - .3), '#7fe0ff', h * .14, 'PAIN SIGNAL: OFF');
  big('DRUG 2', win(T('second') - .05, T('Think') - .5), '#7fe0ff', h * .14, 'MUSCLES: OFF');
  big('NO SIGNAL', win(T('No') - .05, T('When') - .3), '#ff6b5e', h * .14);
  // the flood of messages: bubbles burst out of the phone (never over the faces)
  const fl = ramp(t, T('all') - .15, T('once') + .4) * (1 - ramp(t, T('Now') - .5, T('Now') - .3));
  if (fl > .01 && dyn.phone.visible) {
    const [px, py] = scr(dyn.phone.position), R = rng(31);
    for (let i = 0; i < 9; i++) { const k = Math.min(1, Math.max(0, fl * 9 - i * .6)); if (k <= 0) continue;
      const a = -Math.PI / 2 + (R() - .5) * 2.4, r = w * (.08 + .22 * k), x = px + Math.cos(a) * r + w * .1, y = py + Math.sin(a) * r * .5 + h * .03;
      g.save(); g.globalAlpha = Math.min(1, k * 2) * (1 - Math.max(0, fl - .9) * 8); g.fillStyle = ['#34c759', '#0a84ff', '#ff9f0a'][i % 3]; g.strokeStyle = '#ffffff'; g.lineWidth = w * .006;
      g.beginPath(); g.roundRect(x - w * .05, y - w * .03, w * .1, w * .06, w * .02); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - w * .03, y - w * .008, w * .06, w * .016); g.restore(); }
    big('+99', fl, '#ffffff', h * .14, 'MESSAGES');
  }
  big('???', win(T('doctors') - .05, T('Some') - .25), '#ffe14d', h * .14, 'HOW IT WORKS');
  big('TRIAL & ERROR', win(T('Some') - .05, T('One') - .45), '#ffffff', h * .14);
  // the brain: name the regions, then say what the lights mean
  if (dyn.hubScr && ctx.cam.position.x < -20) {
    const names = ['SEEING', 'MOVING', 'HEARING', 'THINKING'], la = ramp(t, T('One') - .2, T('One') + .3) * (1 - ramp(t, T('talk'), T('talk') + .2));
    dyn.hubScr.forEach((p, i) => { const [x, y, vis] = scr(p); if (!vis || la < .01) return; g.save(); g.globalAlpha = la * (1 - .6 * ramp(t, T('breaks'), T('talk'))); g.font = `400 ${w * .06}px ${FONT}`; g.textAlign = 'center';
      g.lineWidth = w * .016; g.strokeStyle = PLUM; g.lineJoin = 'round'; g.strokeText(names[i], x, y - w * .085); g.fillStyle = '#ffffff'; g.fillText(names[i], x, y - w * .085); g.restore(); });
  }
  big('AWAKE', win(T('awake') - .1, T('Anesthesia', 2) - .15), '#7dffb0', h * .14, 'PARTS TALKING');
  big('ASLEEP', win(T('Anesthesia', 2) + .1, T('talk') + .1), '#9fb8ff', h * .14, 'TALK BROKEN');
  // asleep at the end
  const zz = ramp(t, T('talk') + .3, T('talk') + .8);
  if (zz > .01 && dyn.headScr) { const [hx, hy] = scr(dyn.headScr); g.save(); g.font = `400 ${w * .06}px ${FONT}`; g.fillStyle = '#ffffff'; g.strokeStyle = PLUM; g.lineWidth = w * .012;
    ['z', 'Z', 'Z'].forEach((c, i) => { const k = Math.min(1, Math.max(0, zz * 3 - i)); g.globalAlpha = k; const x = hx + w * (.1 + i * .05), y = hy - h * (.06 + i * .04) - Math.sin(t * 2 + i) * h * .005; g.strokeText(c, x, y); g.fillText(c, x, y); }); g.restore(); }
}
