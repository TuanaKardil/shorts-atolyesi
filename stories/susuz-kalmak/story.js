// Why you last longer without food than water (ELI5 E23, 7 Dec 2026). Sources: r/explainlikeimfive thread
// "why can people survive without food significantly longer than without water?" (fat stores energy, water is lost all day);
// numbers checked: ~2.5 L of water out per day at rest (LibreTexts, NAP DRI), about 3 days without water (rule of thumb,
// Medical News Today), ~3,500 kcal per pound of body fat; Angus Barbieri's 382-day supervised fast, 1965-66, 456 -> 180 lb,
// only vitamins and zero-calorie drinks (Postgraduate Medical Journal 1973, Guinness 1971).
// The thread's "80 lb for 30 days vs 4 lb a week" compared a month with a week; here both are one week: ~40 lb vs ~4 lb.
// Hook (KANAL.md): frame 0 is mid-fall: a hiker with five water jugs on his back topples onto the trail, his lunch tin flies.
import * as THREE from 'three';
import { flat, rng, D } from '/engine/src/paint.js';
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
  o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  o.position.x += x - c.x; o.position.y += y - b.min.y; if (zBack !== undefined) o.position.z += zBack - b.min.z;
}
function phMat(name, files, rep, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...opts });
  for (const [k, f] of Object.entries(files)) { const t = texL.load(`${PH}${name}/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; m[k] = t; }
  return m;
}

export const NAME = 'susuz-kalmak';
export const FPS = 30;
export let DUR = 32;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .7, radius: .3 }, fxaa: true };

const FONT = '"Lilita One", "Arial Black", sans-serif';
const S = smoother, ramp = (t, a, b) => S((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
let W; const cast = {}, dyn = {};
function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ------------------------------------------------------------------ SKY
const SKY_V = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_F = `
precision highp float;
varying vec3 vDir;
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 low; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize; uniform float haze;
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -1.0, 1.0);
  vec3 c = h > 0.0 ? mix(horizon, zenith, pow(h, 0.55)) : mix(horizon, low, clamp(-h * 4.0, 0.0, 1.0));
  float s = max(dot(d, normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 8.0) * haze + pow(s, 64.0) * 0.6);
  c += sunCol * 5.0 * smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.6, s);
  gl_FragColor = vec4(c, 1.0);
}`;
function skyDome(scene, u) {
  const m = new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) });
  const s = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), m); s.renderOrder = -10; scene.add(s); return s;
}

// ------------------------------------------------------------------ THE TRAIL (one set: a forest trail with a picnic table)
const HIKER = V(0, 0, 0), PACK_REST = V(-1.35, 0, -.55), TABLE = V(3.3, 0, -1.25), BARB = V(2.95, 0, -.62);
async function trail(scene, renderer) {
  const g = new THREE.Group(); scene.add(g);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), phMat('forrest_ground_01',
    { map: 'forrest_ground_01_diff_1k.jpg', normalMap: 'forrest_ground_01_nor_gl_1k.jpg', roughnessMap: 'forrest_ground_01_rough_1k.jpg' }, [26, 26], { color: '#d8e0c0' }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.6), phMat('grass_path_2',
    { map: 'grass_path_2_diff_1k.jpg', normalMap: 'grass_path_2_nor_gl_1k.jpg', roughnessMap: 'grass_path_2_rough_1k.jpg' }, [14, 1], { color: '#f4e8d0' }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, .004, .1); path.receiveShadow = true; g.add(path);
  // trees behind and to the sides, boulders, shrubs, ferns, grass tufts (kept off the path)
  for (const [x, z, s, r] of [[-4.5, -5.5, 1.5, .3], [1.2, -8.5, 1.8, 1.9], [6.5, -5.0, 1.4, 4.0], [-9, -9, 1.9, 2.4], [10, -10, 1.7, .8], [-6.5, 3.5, 1.3, 1.2], [8, 3.8, 1.4, 3.1]])
    g.add(await ph('island_tree_02', { s, pos: [x, 0, z], ry: r }));
  for (const [x, z, s, r] of [[-2.6, -2.4, 1.1, .4], [4.6, -2.6, .9, 2.1], [-5.2, -1.6, .7, 1.3]]) g.add(await ph('boulder_01', { s, pos: [x, 0, z], ry: r }));
  const R = rng(7);
  for (let i = 0; i < 16; i++) { const x = (R() - .5) * 18, z = -1.6 - R() * 7; g.add(await ph(R() < .5 ? 'fern_02' : 'shrub_02', { s: .55 + R() * .5, pos: [x, 0, z], ry: R() * TAU })); }
  for (let i = 0; i < 18; i++) { const x = (R() - .5) * 16, z = R() < .5 ? -1.45 - R() * 2 : 1.6 + R() * 2.5; g.add(await ph('grass_medium_01', { s: .35 + R() * .3, pos: [x, 0, z], ry: R() * TAU })); }
  for (let i = 0; i < 10; i++) { const x = (R() - .5) * 8, z = (R() - .5) * 2.2; g.add(await ph('rock_07', { s: .6 + R() * .8, pos: [x, 0, z], ry: R() * TAU })); }
  // the picnic table (long side along the trail)
  const tb = await ph('wooden_picnic_table', { s: .9, ry: Math.PI / 2 }); g.add(tb); sitOn(tb, [TABLE.x, 0]); tb.position.z = TABLE.z;
  tb.updateMatrixWorld(true); dyn.tableTop = new THREE.Box3().setFromObject(tb).max.y;
  // light: a midday sun with real shadows, a sky fill, an environment for the PBR props
  const sun = new THREE.DirectionalLight('#fff0d8', 3.0); sun.position.set(-6, 11, 7); sun.target.position.set(.8, 0, -.5);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  scene.add(sun, sun.target); dyn.sun = sun;
  dyn.hemi = new THREE.HemisphereLight('#dcecff', '#8a7a50', 1.1); scene.add(dyn.hemi);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
  skyDome(scene, { zenith: HDR(.25, .5, .95), horizon: HDR(.8, .9, 1.0), low: HDR(.55, .7, .5), sunDir: V(-.45, .7, .55).normalize(), sunCol: HDR(1, .85, .6), sunSize: .0012, haze: .5 });
  scene.fog = new THREE.Fog('#c6dcef', 18, 90);
}

// five one-gallon jugs = about a week of water (2.5 L x 7 = 17.5 L = 4.6 gal)
async function jugs(n = 5, s = 1.25) {
  const g = new THREE.Group();
  const spots = [[-.12, 0, 0], [.12, 0, 0], [-.12, .345, 0], [.12, .345, 0], [0, .69, 0]];
  for (let i = 0; i < n; i++) { const j = await ph('plastic_bottle_gallon', { s, ry: i % 2 ? .3 : -.2 }); j.position.set(...spots[i]); g.add(j); }
  return g;
}
// soft puffs (dust on the fall, breath vapour): camera-facing sprites, transparent so the helper passes skip them
function puffTex() { return canvasTex(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }); }
function puffs(scene, n, color) {
  const tex = puffTex(), arr = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); arr.push(s); }
  return arr;
}

export const LOOK = {
  hiker: { cloth: '#f07a2a', clothDark: '#c45a18', buttons: '#2f3a6a', height: 1.74, headW: 270, headH: 252, bodyW: 196, collar: true, hat: 'cap', hatColor: '#2f6fd0' },
  barb: { cloth: '#5d7ab8', clothDark: '#3f5a94', buttons: '#f2c94a', height: 1.76, headW: 300, headH: 270, bodyW: 330, collar: true, mustache: '#5a3a24', hair: '#5a3a24', hat: 'band', hatColor: '#5a3a24' },
  doc: { cloth: '#f6f8fc', clothDark: '#cfd8e6', buttons: '#7a8aa8', height: 1.72, headW: 262, headH: 246, collar: true, pocket: true },
};

// ------------------------------------------------------------------ SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); const t = W; const { scene } = ctx;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  scene.background = new THREE.Color('#bcd6f0');
  await trail(scene, ctx.renderer);
  cast.hiker = new Toon(LOOK.hiker, scene); cast.barb = new Toon(LOOK.barb, scene); dyn.barbArm = new Arm3D(scene, cast.barb); cast.doc = new Toon(LOOK.doc, scene);
  // the pack: five jugs strapped to a dark frame, carried on the back; a pivot rolls it with the falling card
  dyn.pivot = new THREE.Group(); dyn.pivot.rotation.order = 'YXZ'; scene.add(dyn.pivot);
  dyn.pack = new THREE.Group(); dyn.pack.position.set(0, .86, -.16); dyn.pivot.add(dyn.pack);
  const pj = await jugs(); pj.position.set(0, 0, -.06); dyn.pack.add(pj);
  const frameM = new THREE.MeshStandardMaterial({ color: '#2a2e3a', roughness: .6, metalness: .3 }), strapM = new THREE.MeshStandardMaterial({ color: '#3a5a8a', roughness: .9 });
  for (const x of [-.27, .27]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.025, 1.08, .025), frameM); r.position.set(x, .5, -.17); dyn.pack.add(r); }
  for (const y of [.02, .36, .7]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.58, .025, .025), frameM); r.position.set(0, y, -.17); dyn.pack.add(r); }
  for (const y of [.18, .52]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.6, .05, .3), strapM); r.position.set(0, y, -.06); r.scale.z = .9; dyn.pack.add(r); }
  dyn.pack.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // the same jugs later, lined up on the picnic table for the comparison
  dyn.tableJugs = new THREE.Group(); scene.add(dyn.tableJugs);
  for (let i = 0; i < 5; i++) { const j = await ph('plastic_bottle_gallon', { s: 1.25, ry: i * .4 }); j.position.set(TABLE.x - .62 + i * .26, dyn.tableTop, TABLE.z + .15); dyn.tableJugs.add(j); }
  // the lunch tin (a week of energy is about 4 lb of fat: it fits in a hand)
  dyn.tin = await ph('medical_box', { s: .36, tint: '#3fae6a' }); scene.add(dyn.tin);
  dyn.tinTable = await ph('medical_box', { s: .36, tint: '#3fae6a' }); dyn.tinTable.position.set(TABLE.x + .62, dyn.tableTop + .005, TABLE.z + .3); dyn.tinTable.rotation.y = -.4; scene.add(dyn.tinTable);
  // Barbieri's water: a pitcher and a glass on the table
  dyn.pitcher = await ph('jug_01', { s: 1.3 }); dyn.pitcher.position.set(TABLE.x - .2, dyn.tableTop, TABLE.z + .1); scene.add(dyn.pitcher);
  const glassM = new THREE.MeshStandardMaterial({ color: '#e4f4ff', roughness: .08, metalness: .1, side: THREE.DoubleSide });   // opaque: transparent things never hide a character
  dyn.glass = new THREE.Group(); scene.add(dyn.glass);
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(.036, .03, .11, 24, 1, true), glassM); gl.position.y = .055; dyn.glass.add(gl);
  const wt = new THREE.Mesh(new THREE.CylinderGeometry(.032, .029, .075, 24), new THREE.MeshStandardMaterial({ color: '#5ab4f0', roughness: .1 })); wt.position.y = .04; dyn.glass.add(wt);
  dyn.dust = puffs(scene, 10, '#d8c8a8'); dyn.breath = puffs(scene, 6, '#ffffff');
  dyn.drops = [];
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8), new THREE.MeshStandardMaterial({ color: '#8fd4ff', roughness: .05, transparent: true, opacity: .85 })); d.scale.y = 1.4; scene.add(d); dyn.drops.push(d); }

  // ---- camera (key times are starts; the move ends at t + dur)
  const keys = [
    { t: 0, pos: [.35, 1.25, 2.7], look: [.15, .95, 0], fov: 52, creep: .2, drift: .03 },                                  // mid-fall
    { t: .55, dur: .5, pos: [1.15, .8, 1.75], look: [1.3, .3, 0], fov: 46, creep: .3, drift: .02 },                    // down on his face in the dirt
    { t: t('You') - .25, dur: .45, move: 'whip', pos: [1.4, 1.9, 6.0], look: [.4, .55, 0], fov: 50, creep: .2, drift: .04 },   // the trail, the jugs
    { t: t('three') - .2, dur: .35, pos: [.6, 1.25, 3.4], look: [-.3, .7, .2], fov: 48, creep: .3, drift: .03 },          // the pack lying there
    { t: t("You're") - .3, dur: .4, move: 'whip', pos: [.15, 1.25, 2.3], look: [0, 1.05, 0], fov: 46, creep: .35, drift: .02 },   // he is standing: his belly
    { t: t('Every') - .2, dur: .4, pos: [.1, 1.2, 2.0], look: [0, 1.12, 0], fov: 46, creep: .3, drift: .02 },           // in on the belly
    { t: t('a', 3) - .2, dur: .35, move: 'whip', pos: [.55, 1.25, 1.85], look: [.22, 1.15, 0], fov: 46, creep: .3, drift: .02 },   // the tin in his hand
    { t: t('Water', 3) - .2, dur: .35, move: 'whip', pos: [-1.5, 1.35, 2.2], look: [.25, 1.1, .17], fov: 46, creep: .3, drift: .03 },  // side angle
    { t: t('lose') - .2, dur: .4, pos: [.25, 1.45, 2.7], look: [0, 1.42, 0], fov: 50, creep: .35, drift: .02 },            // breath, sweat
    { t: t('bathroom') - .25, dur: .3, move: 'whip', pos: [.8, 1.3, 2.1], look: [.2, 1.1, 0], fov: 46, creep: .3, drift: .03 },
    { t: t('So') - .25, dur: .45, move: 'whip', pos: [TABLE.x - .45, 1.45, 2.85], look: [TABLE.x - .4, 1.0, TABLE.z + .1], fov: 60, creep: .25, drift: .03 },   // the table: jugs vs tin
    { t: t('Scotland') - .3, dur: .5, pos: [BARB.x + .1, 1.25, 2.5], look: [BARB.x + .4, 1.3, TABLE.z], fov: 54, creep: .3, drift: .02 },  // Scotland, 1965
    { t: t('but', 2) - .2, dur: .35, move: 'whip', pos: [BARB.x + .45, 1.35, 1.35], look: [BARB.x + .12, 1.32, BARB.z], fov: 46, creep: .15, drift: .02 },   // he drinks
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  dyn.cam = new CamPath(keys, { fps: FPS }); dyn.cam.kick(.5, .9).kick(t('So') + .05, .3);

  // ---- sound: library first (KANAL.md: at most 1-2 new sounds a video, little music)
  const cue = (tt, type, extra = {}) => CUES.push({ t: +tt.toFixed(3), type, ...extra });
  const F = (tt, file, extra = {}) => cue(tt, 'file', { file, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'bedgap', { speech: 14, gap: -4 }); cue(0, 'sfxlevel', { db: -10 }); cue(0, 'musiclevel', { db: -22 }); cue(0, 'sfxduck', { k: .35 });
  dyn.cue = cue; dyn.F = F;
  const THUD = 'dogada/yere-dusme-gumleme-bidon-2.wav', GULP = 'icecek/su-icme-yudum-ohh-2.wav', TICK = 'ev/saat-hizli-tiktak-2.wav', CHING = 'para/yazar-kasa-ka-ching-1.wav';
  cue(0, 'whoosh', { gain: .7 }); F(.4, THUD, { dur: 1.4, gain: 1.0, fade: .3 });
  cue(t('You') - .25, 'whoosh', { gain: .5 }); cue(t('weeks'), 'pop', { gain: .45 }); cue(t('three'), 'pop', { gain: .45 });
  cue(t("You're") - .3, 'whoosh', { gain: .5 });
  F(t('thirty-five') - .05, CHING, { dur: 1.2, gain: .5, fade: .3 });
  cue(t('a', 3) - .2, 'whoosh', { gain: .5 }); cue(t('About', 3), 'pop', { gain: .45 });
  cue(t('Water', 3) - .2, 'whoosh', { gain: .45 });
  for (const w of ['Breath', 'sweat', 'bathroom']) cue(t(w), 'pop', { gain: .4 });
  cue(t('So') - .25, 'whoosh', { gain: .55 }); cue(t('forty'), 'boing', { gain: .4 }); cue(t('pounds', 2), 'pop', { gain: .4 });
  cue(t('Scotland') - .3, 'whoosh', { gain: .5 });
  F(t('nothing') - .1, TICK, { dur: t('care') - t('nothing') + .4, loop: true, gain: .55, fadein: .2, fade: .3 });
  F(t('but', 2) + .05, GULP, { dur: 2.0, gain: .9, fade: .4 });
}

// ------------------------------------------------------------------ PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx, T = W, s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1]; cam.up.set(0, 1, 0); cam.lookAt(s.look);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const tScot = T('Scotland') - .05, tBut = T('but', 2) - .1, tStand = T("You're") - .3;
  const scot = t > tScot;

  // ---- the hiker: falls (0..0.55 s), lies there, then (cut) stands for the explanation
  const H = cast.hiker;
  const fallK = ramp(t, 0, .55), down = t < tStand;
  H.show(); H.place(HIKER.x, 0, HIKER.z, cam);
  let roll = 0, lift = 0;
  if (down) { roll = lerp(.35, 1.48, fallK * fallK); lift = Math.sin(roll) * .17 * fallK; }
  H.mesh.position.y = lift; H.mesh.rotation.z = -roll; H.caster.position.y = lift; H.caster.rotation.z = -roll;
  if (scot) H.hide();
  const atTable = t > T('So') - .3;
  if (atTable && !scot) { H.place(TABLE.x - .78, 0, TABLE.z + .8, cam); }
  const bellyTalk = t > T('Every') - .2 && t < T('a', 3) - .2;
  const holding = !down && t < T('Water', 3) + 1.2;
  H.draw({
    expr: down ? (fallK < 1 ? 'surprised' : 'worried') : t > T('So') - .3 ? 'surprised' : t > T('lose') ? 'worried' : 'smile',
    look: down ? .3 : atTable ? .5 : .2, lookY: down ? 0 : bellyTalk ? -.6 : 0,
    armL: down ? [140, 40] : bellyTalk ? [40, 90] : [22, 10], armR: down ? [150, -40] : holding ? [70, 70] : [24, -10],
    mouth: 0, lit: -1, blink: bl(2, T('hand'), tStand), sweat: t > T('sweat') - .1 && t < T('So') ? 1 : 0, bob: 0,
  });
  H.castFrom(dyn.sun.position);
  if (down) {          // lying: the contact shadow follows the body along the ground, not just the feet
    const ry0 = H.mesh.rotation.y, along = Math.sin(roll) * .85;      // toWorld ignores the roll, so walk along the card's right axis
    H.shadow.position.set(HIKER.x + Math.cos(ry0) * along, .012, HIKER.z - Math.sin(ry0) * along);
    H.shadow.scale.set(lerp(1, 2.6, fallK), 1, lerp(.5, .75, fallK)); H.shadow.material.opacity = lerp(.48, .6, fallK);
  } else H.shadow.material.opacity = .48;

  // the pack: on his back while he falls, then lying on the trail, then (on the table) as five jugs
  const ry = H.mesh.rotation.y;
  dyn.pivot.position.set(HIKER.x, lift, HIKER.z); dyn.pivot.rotation.set(0, ry, -roll);
  if (!down) { dyn.pivot.position.copy(PACK_REST); dyn.pivot.rotation.set(-1.45, .4, 0); dyn.pivot.position.y = .05; }     // lying on its back beside the trail
  dyn.pivot.visible = !atTable && !scot;
  dyn.tableJugs.visible = atTable && !scot;
  dyn.tinTable.visible = atTable && !scot;

  // the lunch tin: flies out of his hand in the fall, lands on the path; later in his hand
  const tin = dyn.tin;
  if (down) {
    const k = ramp(t, .1, .75), a = V(.35, 1.05, .15), b = V(1.55, .02, .45);
    tin.position.lerpVectors(a, b, k); tin.position.y += Math.sin(k * Math.PI) * .5; tin.rotation.set(k * 6, k * 3, k * 2.5);
    if (k >= 1) tin.rotation.set(0, .6, 0);
    tin.visible = true;
  } else if (holding) {
    const hp = H.hand(1) || V(.3, .9, .1); tin.position.copy(hp).add(V(.02, -.04, .06)); tin.rotation.set(0, ry - .3, 0); tin.visible = true;
  } else tin.visible = false;
  if (atTable || scot) tin.visible = false;

  // dust when he hits the ground
  dyn.dust.forEach((p, i) => { const k = ramp(t, .5, 1.6), a = i / dyn.dust.length * TAU;
    p.position.set(.7 + Math.cos(a) * (.2 + k * .8), .1 + k * .35 * (i % 3) * .3, Math.sin(a) * (.15 + k * .4)); p.scale.setScalar(.25 + k * .6); p.material.opacity = t > .5 ? .55 * (1 - k) : 0; });
  // breath vapour and sweat drops while "you lose about two and a half quarts"
  const br = ramp(t, T('Breath') - .1, T('Breath') + .25) * (1 - ramp(t, T('sweat') + .2, T('sweat') + .6));
  const mouth = H.toWorld(40, 175);
  dyn.breath.forEach((p, i) => { const k = ((t * .8 + i / 6) % 1); p.position.copy(mouth).add(V(.08 + k * .35, k * .12, .08)); p.scale.setScalar(.06 + k * .22); p.material.opacity = br * .7 * (1 - k); });
  const sw = ramp(t, T('sweat') - .1, T('sweat') + .15) * (1 - ramp(t, T('bathroom') + .3, T('bathroom') + .6));
  dyn.drops.forEach((d, i) => { const k = ((t * 1.1 + i / 4) % 1), base = H.toWorld((i % 2 ? 1 : -1) * 70, 90 + i * 15); d.position.copy(base).add(V(0, -k * .5, .05)); d.material.opacity = sw * .85 * (1 - k * .6); d.visible = sw > .01; });

  // ---- Scotland, 1965: Angus Barbieri at the table, slimming over 382 days; a doctor checks; he drinks
  const B = cast.barb, Dc = cast.doc;
  if (scot) {
    const days = ramp(t, T('nothing') - .1, T('care') + .2);
    B.look.bodyW = lerp(330, 196, days); B.look.headW = lerp(300, 266, days);
    B.show(); B.place(BARB.x, 0, BARB.z, cam);
    const drink = ramp(t, tBut + .15, tBut + .55);
    B.draw({ expr: t > tBut ? 'grin' : days > .5 ? 'proud' : 'neutral', look: .4, lookY: drink > .5 ? .5 : 0, armL: [22, 10], noArmR: true,
      mouth: 0, lit: -1, blink: bl(5, tScot, tBut), w: Math.round(B.look.bodyW), lean: drink * -4 });
    B.castFrom(dyn.sun.position);
    Dc.show(); Dc.place(BARB.x + .78, 0, BARB.z - .3, cam);
    Dc.draw({ expr: t > tBut ? 'smile' : 'focused', look: -.6, lookY: 0, armL: [60, 60], armR: [24, -10], mouth: 0, lit: -1, blink: bl(8, tScot) });
    Dc.castFrom(dyn.sun.position);
    // the glass: on the table, then in his hand at his mouth
    const onTable = V(BARB.x + .3, dyn.tableTop, TABLE.z + .28);
    const lips = B.toWorld(15, 300, .12).add(V(0, -.06, 0));
    dyn.glass.position.lerpVectors(onTable, lips, drink); dyn.glass.position.y += Math.sin(drink * Math.PI) * .08;
    dyn.glass.rotation.z = drink * .55; dyn.glass.visible = true; dyn.pitcher.visible = true;
    dyn.barbArm.set(1, dyn.glass.position.clone().add(V(0, .05, .02)), { sag: .08 });
  } else { B.hide(); Dc.hide(); dyn.barbArm.hide(); dyn.glass.visible = false; dyn.pitcher.visible = false; }

  const warm = scot && t < tBut + .3 ? 1 - ramp(t, tBut, tBut + .4) : 0, sep = scot ? 1 - ramp(t, tBut, tBut + .5) : 0;
  return { focus: cam.position.distanceTo(s.look), coc: 1.0, range: 4, sat: 1.12 - .75 * sep, lift: [.1, .09, .11], gamma: .82, bloom: .7, bloomAt: 1.0,
    vignette: .1 + .15 * sep, contrast: 1.05, blur: s.moving > .15 ? 14 : 0, tint: [1 + .06 * sep, 1 - .01 * sep, 1 - .12 * sep] };
}

// ------------------------------------------------------------------ 2D OVERLAY (inside the safe area; imperial spoken, metric in brackets)
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H;
  const win = (a, b) => ramp(t, a - .1, a + .12) * (1 - ramp(t, b, b + .15));
  const big = (text, a, color, x, y, sub, scale = 1) => {
    if (a < .01) return;
    let fs = w * .1 * scale; g.save(); g.font = `400 ${fs}px ${FONT}`;
    const tw = g.measureText(text).width, maxW = w * .7; if (tw > maxW) { fs *= maxW / tw; g.font = `400 ${fs}px ${FONT}`; }
    const sc = .7 + .3 * Math.min(1, a * 1.4) + .08 * Math.sin(Math.min(1, a) * Math.PI);
    g.globalAlpha = Math.min(1, a * 1.5); g.translate(x, y); g.scale(sc, sc);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM; g.strokeText(text, 0, 0);
    g.fillStyle = color; g.fillText(text, 0, 0);
    if (sub) { const f2 = fs * .45; g.font = `400 ${f2}px ${FONT}`; g.lineWidth = f2 * .26; g.strokeText(sub, 0, fs * .78); g.fillStyle = '#ffffff'; g.fillText(sub, 0, fs * .78); }
    g.restore();
  };
  const cx = w * .46;
  big('WEEKS', win(T('weeks') - .05, T("Here's") + .2), '#8fe07a', cx, h * .15, 'WITHOUT FOOD', .9);
  big('~3 DAYS', win(T('three') - .05, T("Here's") + .2), '#ff6a5a', cx, h * .27, 'WITHOUT WATER', .9);
  big('3,500 kcal', win(T('thirty-five') - .1, T('a', 3) - .2), '#ffe45c', cx, h * .17, 'IN 1 LB OF FAT (0.45 KG)');
  big('4 LB', win(T('About', 3) - .05, T('Water', 3) - .2), '#8fe07a', cx, h * .17, '(1.8 KG) = A WEEK OF ENERGY');
  big('2.5 QT A DAY', win(T('two') - .05, T('So') - .3), '#9fe0ff', cx, h * .13, '(2.4 L)', .8);
  // breath, sweat, the bathroom: three little icons that pop in on their words
  const icons = [['Breath', 'breath'], ['sweat', 'drop'], ['bathroom', 'toilet']];
  icons.forEach(([word, kind], i) => {
    const a = win(T(word) - .05, T('So') - .3); if (a < .01) return;
    g.save(); g.globalAlpha = Math.min(1, a * 1.5); g.translate(w * (.26 + i * .2), h * .23); const sc = w / 1080 * (.8 + .2 * Math.min(1, a * 1.3)); g.scale(sc, sc);
    g.fillStyle = '#ffffff'; g.strokeStyle = PLUM; g.lineWidth = 10; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = '#3a8fd8'; g.fillStyle = '#7ec8ff'; g.lineWidth = 9;
    if (kind === 'breath') for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-34, -18 + k * 18); g.bezierCurveTo(-12, -30 + k * 18, 8, -6 + k * 18, 34, -18 + k * 18); g.stroke(); }
    if (kind === 'drop') { g.beginPath(); g.moveTo(0, -38); g.bezierCurveTo(26, -4, 30, 34, 0, 34); g.bezierCurveTo(-30, 34, -26, -4, 0, -38); g.fill(); g.strokeStyle = PLUM; g.lineWidth = 6; g.stroke(); }
    if (kind === 'toilet') { g.fillStyle = '#e8eef6'; g.strokeStyle = PLUM; g.lineWidth = 6; g.beginPath(); g.roundRect(-30, -38, 26, 40, 6); g.fill(); g.stroke(); g.beginPath(); g.ellipse(8, 6, 30, 12, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-12, 16); g.lineTo(-4, 36); g.lineTo(24, 36); g.lineTo(30, 14); g.fill(); g.stroke(); }
    g.restore();
  });
  const wk = win(T('week', 4) - .05, T('Scotland') - .3);
  big('~40 LB', wk, '#9fe0ff', w * .36, h * .14, '(17.5 KG) WATER', .85);
  big('4 LB', wk * ramp(t, T('forty') - .1, T('forty') + .1), '#8fe07a', w * .66, h * .14, '(1.8 KG) FOOD', .85);
  // Scotland, 1965: a day counter that runs while he slims
  const sc = win(T('Scotland') - .05, T('but', 2) + .1);
  if (sc > .01) {
    const days = Math.max(1, Math.round(382 * ramp(t, T('nothing') - .1, T('care') + .2)));
    big(`DAY ${days}`, sc, '#ffffff', cx, h * .11, 'SCOTLAND, 1965', .95);
    big('456 → 180 LB', sc * ramp(t, T('eighty-two'), T('eighty-two') + .2), '#ffe45c', cx, h * .19, '(207 → 82 KG), UNDER DOCTORS\' CARE', .55);
  }
}
