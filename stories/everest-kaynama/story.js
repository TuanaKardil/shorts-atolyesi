// Why boiling water isn't always hot (ELI5 E17, rewritten 4 Dec 2026).
// Sources: boiling point at the Everest summit about 160 °F / 71 °C (Wikipedia "Boiling point": 34 kPa -> 71 °C;
// Engineering ToolBox 160-161 °F), pressure cooker at 15 psi -> 250 °F / 121 °C (Presto manual, Penn State Extension),
// climbers and Sherpas use pressure cookers at altitude (Wikipedia "High-altitude cooking"), Everest 29,032 ft / 8,849 m.
// Two sets, ONE hard cut ("On top of Mount Everest"):
//   A  a sunny sea-level boardwalk (warm noon light), x around 0
//   B  a high camp just under the summit of Everest (cold blue air, a low gold sun, a sea of clouds), x around 300
// World quality pass (threejs-skills): MSAA on the world, SSAO from the ink pass's depth + normals, FXAA after the grade,
// a sky dome shader with a sun that blooms, soft PCF shadows with normalBias, aerial perspective by fog.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade, D } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, Smoke } from '/engine/src/fx.js';

export const NAME = 'everest-kaynama';
export const FPS = 30;
export let DUR = 33;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .85, radius: .32 }, fxaa: true };

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const FONT = '"Lilita One", "Arial Black", sans-serif';
const BX = 300;                                    // set B sits 300 m east of set A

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
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere|Icosahedron|Tube|Cone/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function cyl(rt, rb, h, mat, x, y, z, seg = 28) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; }
function rod(a, b, r, mat, seg = 10) {
  const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m;
}
// a value noise for terrain and textures
function noise2(seed) {
  const R = rng(seed), N = 64, g = Array.from({ length: N * N }, () => R());
  const at = (i, j) => g[((i % N + N) % N) * N + ((j % N + N) % N)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

// ---------------------------------------------------------------- SKY: a gradient dome with a sun that blooms (HDR core)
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
  c += sunCol * (pow(s, 8.0) * haze + pow(s, 64.0) * 0.6);                  // a broad warm haze round the sun, then a tighter one
  c += sunCol * 5.0 * smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.6, s);       // the disc: brighter than white, so it blooms
  gl_FragColor = vec4(c, 1.0);
}`;
function skyDome(scene, center, u) {
  const m = new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) });
  const s = new THREE.Mesh(new THREE.SphereGeometry(330, 48, 24), m); s.position.copy(center); s.renderOrder = -10; scene.add(s); return s;
}

// ---------------------------------------------------------------- PROPS shared by both sets: a camp stove and a steel pot
function stove(g, x, y, z) {
  const s = new THREE.Group(); s.position.set(x, y, z); g.add(s);
  s.add(box(.34, .07, .3, flat('#3a4256'), 0, .035, 0));
  s.add(box(.36, .012, .32, flat('#c8ced8'), 0, .076, 0));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.07, .008, 6, 24), flat('#5a6070')); ring.rotation.x = Math.PI / 2; ring.position.y = .086; s.add(ring);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; s.add(rod([Math.cos(a) * .05, .086, Math.sin(a) * .05], [Math.cos(a) * .13, .096, Math.sin(a) * .13], .006, flat('#2a2630'), 6)); }
  const knob = cyl(.022, .022, .03, flat('#e8453c'), .14, .04, .16, 16); knob.rotation.x = Math.PI / 2; s.add(knob);
  s.add(box(.012, .03, .006, flat('#ffffff'), .14, .04, .176));
  // the flame: a ring of small blue-violet cones with a hot core (HDR, blooms)
  const fl = new THREE.Group(); fl.position.y = .09; s.add(fl);
  const fm = new THREE.MeshBasicMaterial({ color: HDR(.9, 1.4, 3.2), transparent: true, opacity: .95, depthWrite: false });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = new THREE.Mesh(new THREE.ConeGeometry(.012, .05, 6), fm); c.position.set(Math.cos(a) * .06, .02, Math.sin(a) * .06); c.userData.noShadow = true; fl.add(c); }
  return { s, knob, fl, fm };
}
function pot(g, x, y, z, { r = .15, h = .19 } = {}) {
  const p = new THREE.Group(); p.position.set(x, y, z); g.add(p);
  const steel = flat('#b9c2cf');
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .96, h, 36, 1, true), new THREE.MeshLambertMaterial({ color: '#b9c2cf', side: THREE.DoubleSide })); wall.position.y = h / 2; p.add(wall);
  p.add(cyl(r * .96, r * .96, .01, steel, 0, .005, 0, 36));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r, .008, 6, 40), steel); lip.rotation.x = Math.PI / 2; lip.position.y = h; p.add(lip);
  for (const s of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(.03, .007, 6, 16, Math.PI), flat('#3a3440')); hd.position.set(s * (r + .02), h * .8, 0); hd.rotation.z = s * Math.PI / 2; hd.rotation.y = Math.PI / 2; p.add(hd); }
  const water = new THREE.Mesh(new THREE.CircleGeometry(r * .97, 36), new THREE.MeshLambertMaterial({ color: '#8ec8f0' })); water.rotation.x = -Math.PI / 2; water.position.y = h * .82; water.userData.noShadow = true; p.add(water);
  // bubbles: little white domes that swell and pop on the surface
  const bm = flat('#eaf6ff'); const bubbles = [];
  const R = rng(x * 13 + 7);
  for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.018, 10, 6, 0, TAU, 0, Math.PI / 2), bm); const a = R() * TAU, rr = Math.sqrt(R()) * r * .82; b.position.set(Math.cos(a) * rr, h * .82, Math.sin(a) * rr); b.userData.noShadow = true; b.userData.ph = R(); p.add(b); bubbles.push(b); }
  return { p, water, bubbles, h, r };
}
function bubble(potObj, t, rate) {               // rate 0 (still) .. 1 (a rolling boil)
  for (const b of potObj.bubbles) {
    const ph = (t * (1.2 + 2.2 * rate) + b.userData.ph) % 1;
    const s = rate < .01 ? 0 : Math.sin(Math.min(1, ph / .85) * Math.PI) * (.4 + .9 * rate);
    b.scale.set(s, s * (1 + rate * .6), s); b.visible = s > .05;
  }
  potObj.water.position.y = potObj.h * .82 + Math.sin(t * 23) * .003 * rate;
}

// ---------------------------------------------------------------- SET A: the sea-level boardwalk (noon, warm)
const COUNTER = V(0, .9, 0), POTA = V(.05, 0, -.02);
function buildBoardwalk(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.gA = g;
  dyn.skyA = skyDome(scene, V(0, 0, 0), {
    zenith: HDR(.22, .46, .95), horizon: HDR(.78, .9, 1.0), low: HDR(.5, .72, .9),
    sunDir: V(-.45, .62, .64).normalize(), sunCol: HDR(1.0, .82, .55), sunSize: .0012, haze: .55,
  });
  // deck
  const dt = woodTex({ base: '#c8955a', plank: 40, rep: [5, 5] });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), painted(dt)); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, -1); g.add(deck);
  // sand and ocean beyond the rail (the ocean has a painted swell and a sun glitter path)
  const sandT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f0d9a6'; c.fillRect(0, 0, w, h); const R = rng(4); for (let i = 0; i < 1400; i++) { c.fillStyle = R() < .5 ? '#e6cb92' : '#f7e4b8'; c.fillRect(R() * w, R() * h, 2, 2); } });
  sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(30, 4);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(200, 16), painted(sandT)); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -1.2, -15); g.add(sand);
  const seaT = canvasTex(1024, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a6fb8'); gr.addColorStop(1, '#3fa3d0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const R = rng(9); c.strokeStyle = 'rgba(210,236,255,.55)'; c.lineWidth = 3;
    for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, l = 10 + R() * 40; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 4, x + l, y); c.stroke(); }
  });
  seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(10, 6);
  dyn.seaT = seaT;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 340), painted(seaT)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.4, -190); g.add(sea);
  // white surf line
  for (let i = 0; i < 3; i++) { const f = box(200, .02, .25, new THREE.MeshBasicMaterial({ color: HDR(1.1, 1.15, 1.2) }), 0, -1.37, -23.2 - i * 1.6); f.userData.noShadow = true; g.add(f); dyn['surf' + i] = f; }
  // the rail along the back of the deck
  const railM = flat('#f4efe4');
  for (let x = -7.5; x <= 7.5; x += 1.25) g.add(box(.08, 1.0, .08, railM, x, .5, -6.2));
  g.add(box(15.2, .07, .1, railM, 0, 1.0, -6.2)); g.add(box(15.2, .05, .06, railM, 0, .55, -6.2));
  // the food stall: a counter with a striped awning, and the stove with the pot on it
  const stall = flat('#4fb3a8'), stallD = flat('#3a9088');
  g.add(box(2.2, .86, .62, stall, 0, .43, 0));
  for (let i = 0; i < 5; i++) g.add(box(.36, .7, .02, stallD, -.84 + i * .42, .44, .315));
  g.add(box(2.3, .05, .7, painted(woodTex({ base: '#e8c08a', plank: 30 })), 0, .885, 0));
  for (const x of [-1.05, 1.05]) g.add(box(.06, 1.5, .06, railM, x, 1.66, -.25));
  const awnT = canvasTex(512, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e8453c'; c.fillRect(i * 64, 0, 64, h); } c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, h - 14, w, 14); });
  const awn = new THREE.Mesh(new THREE.BoxGeometry(2.4, .04, 1.0), painted(awnT)); awn.position.set(0, 2.42, .1); awn.rotation.x = .2; g.add(awn);
  for (let i = 0; i < 12; i++) { const sc = new THREE.Mesh(new THREE.ConeGeometry(.1, .14, 3), flat(i % 2 ? '#ffffff' : '#e8453c')); sc.rotation.x = Math.PI; sc.position.set(-1.1 + i * .2, 2.27, .62); g.add(sc); }
  dyn.stoveA = stove(g, POTA.x, COUNTER.y, POTA.z);
  dyn.potA = pot(g, POTA.x, COUNTER.y + .1, POTA.z);
  // the thermometer: a probe with a round dial, clipped to the pot's rim (its tip in the water)
  const th = new THREE.Group(); th.position.set(POTA.x + .12, COUNTER.y + .1, POTA.z + .07); g.add(th);
  th.add(rod([0, .06, 0], [0, .22, 0], .004, flat('#d8dde6'), 6));
  const dial = cyl(.035, .035, .012, flat('#ffffff'), 0, .24, 0, 24); dial.rotation.x = Math.PI / 2; th.add(dial);
  const dRing = new THREE.Mesh(new THREE.TorusGeometry(.035, .005, 6, 24), flat('#e8453c')); dRing.position.set(0, .24, .007); th.add(dRing);
  dyn.thNeedle = box(.004, .026, .003, flat('#2a1a2c'), 0, .24, .009); dyn.thNeedle.geometry.translate(0, .011, 0); th.add(dyn.thNeedle);
  dyn.thermo = th;
  // a jar of utensils, a stack of bowls, a menu board
  g.add(cyl(.06, .05, .16, flat('#5a8fd8'), -.55, .99, .05));
  for (let i = 0; i < 3; i++) g.add(rod([-.55 + (i - 1) * .02, 1.0, .05], [-.58 + (i - 1) * .05, 1.24, .03], .006, flat('#c88a3a'), 5));
  for (let i = 0; i < 3; i++) g.add(cyl(.1, .07, .045, flat(['#f2c94a', '#86dcd2', '#f06b52'][i]), .62, .93 + i * .045, .05, 20));
  // the elevation sign on a post: SEA LEVEL (the punch line of set A)
  const signT = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = D('#2f6a66'); c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 26); c.fill();
    c.strokeStyle = D('#ffffff'); c.lineWidth = 8; c.beginPath(); c.roundRect(20, 20, w - 40, h - 40, 18); c.stroke();
    c.fillStyle = D('#ffffff'); c.textAlign = 'center'; c.font = `400 86px ${FONT}`; c.fillText('SEA LEVEL', w / 2, 118);
    c.font = `400 52px ${FONT}`; c.fillStyle = D('#ffe45c'); c.fillText('ELEV. 0 FT', w / 2, 190);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .5), new THREE.MeshBasicMaterial({ map: signT })); sign.position.set(-1.85, 2.05, -.9); sign.rotation.y = .35; g.add(sign);
  g.add(box(.08, 2.3, .08, railM, -1.85, 1.15, -.95));
  // the boardwalk beyond: lamp posts, a lifeguard tower on the sand, umbrellas, a bench
  for (const x of [-6, 6]) { g.add(rod([x, 0, -5.6], [x, 3.4, -5.6], .05, flat('#3a5a7a'))); const b = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), flat('#fff6e0')); b.position.set(x, 3.5, -5.6); g.add(b); }
  const tower = new THREE.Group(); tower.position.set(7, -1.2, -16); g.add(tower);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower.add(rod([dx * .9, 0, dz * .9], [dx * .7, 2.6, dz * .7], .07, flat('#f4efe4')));
  tower.add(box(2.2, 1.4, 2.0, flat('#e8453c'), 0, 3.2, 0)); tower.add(box(2.5, .12, 2.3, flat('#ffffff'), 0, 3.95, 0));
  tower.add(box(1.4, .6, .05, flat('#9fd8ff'), 0, 3.3, 1.02));
  const R = rng(31);
  for (let i = 0; i < 6; i++) {
    const x = -16 + i * 6 + R() * 2, z = -12 - R() * 8, col = ['#f2c94a', '#5a8fd8', '#f06b8a', '#86dcd2'][i % 4];
    g.add(rod([x, -1.2, z], [x, .9, z], .03, flat('#f4efe4'), 6));
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.1, .5, 10), flat(col)); u.position.set(x, 1.1, z); g.add(u);
  }
  g.add(box(1.8, .08, .5, painted(woodTex({ base: '#a0703a', plank: 20 })), 4.2, .45, -5.2)); for (const x of [3.5, 4.9]) g.add(box(.08, .45, .45, flat('#3a5a7a'), x, .22, -5.2));
  shadows(g);
  sign.castShadow = false;
  // light: the sun (key, warm, high front-left, real soft shadows), a cool sky fill
  dyn.sunA = new THREE.DirectionalLight('#ffe2b0', 2.3); dyn.sunA.position.set(-9, 14, 12); dyn.sunA.target.position.set(0, .5, 0);
  dyn.sunA.castShadow = true; Object.assign(dyn.sunA.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 50 });
  dyn.sunA.shadow.mapSize.set(2048, 2048); dyn.sunA.shadow.normalBias = .02; dyn.sunA.shadow.bias = -.0003; dyn.sunA.shadow.radius = 3;
  scene.add(dyn.sunA); scene.add(dyn.sunA.target);
}

// ---------------------------------------------------------------- SET B: high camp under the summit (cold air, low gold sun)
const CAMP = V(BX, 0, 0), CRATE = V(BX - .2, 0, .12);
function snowTex() {
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#f2f5ff'; c.fillRect(0, 0, w, h); const R = rng(12);
    for (let i = 0; i < 420; i++) {                                  // wind-carved ridges (sastrugi): thin cool strokes, never black
      const x = R() * w, y = R() * h, l = 30 + R() * 120; c.strokeStyle = R() < .6 ? 'rgba(150,170,230,.28)' : 'rgba(255,255,255,.7)'; c.lineWidth = 2 + R() * 2;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .5, y - 6 - R() * 6, x + l, y); c.stroke();
    }
    for (let i = 0; i < 2000; i++) { c.fillStyle = R() < .5 ? 'rgba(200,214,255,.35)' : 'rgba(255,255,255,.6)'; c.fillRect(R() * w, R() * h, 2, 2); }
  });
}
function cloudTex() {
  return canvasTex(2048, 1024, (c, w, h) => {
    c.fillStyle = D('#dfe6fb'); c.fillRect(0, 0, w, h); const R = rng(41);
    for (let i = 0; i < 520; i++) {
      const x = R() * w, y = R() * h, r = 30 + R() * 110, cg = c.createRadialGradient(x, y - r * .3, 2, x, y, r);
      const lit = R() < .55; cg.addColorStop(0, lit ? D('#ffffff', .95) : D('#c4cbec', .8)); cg.addColorStop(1, D('#dce2ff', 0));
      c.fillStyle = cg; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
  });
}
function buildCamp(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.gB = g;
  const sunDir = V(-.6, .34, .72).normalize();
  dyn.skyB = skyDome(scene, CAMP, {
    zenith: HDR(.1, .17, .5), horizon: HDR(.7, .8, 1.0), low: HDR(.85, .88, 1.0),
    sunDir, sunCol: HDR(1.0, .7, .38), sunSize: .0016, haze: .9,
  });
  // the ridge: a displaced plane, flat where the camp sits, falling away on both sides into the clouds
  const N2 = noise2(5), geo = new THREE.PlaneGeometry(220, 220, 180, 180); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z);
    const side = Math.abs(x + z * .25);                                  // the ridge runs roughly along z
    let y = -(Math.max(0, side - 3.2) ** 1.32) * .55 - Math.max(0, r - 10) * .18;
    y += (N2(x * .18, z * .18) - .5) * 1.4 * Math.min(1, Math.max(0, r - 3) / 4) + (N2(x * .7, z * .7) - .5) * .25 * Math.min(1, r / 4);
    if (z < -6) y += Math.min(14, (-z - 6) * .55) * Math.max(0, 1 - side / 14);   // the summit pyramid rises behind the camp
    P.setY(i, y);
  }
  geo.computeVertexNormals();
  const st = snowTex(); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(26, 26);
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: st })); ground.position.copy(CAMP); g.add(ground);
  // the sea of clouds far below, the neighbouring peaks poking through it
  const ct = cloudTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(5, 5);
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ map: ct, fog: false })); clouds.rotation.x = -Math.PI / 2; clouds.position.set(BX, -34, 0); g.add(clouds);
  dyn.cloudT = ct;
  const R = rng(7);
  const rockM = new THREE.MeshLambertMaterial({ color: '#8e94c0', flatShading: true }), capM = new THREE.MeshLambertMaterial({ color: '#f6f8ff', flatShading: true });
  for (let i = 0; i < 7; i++) {
    const a = (-1.1 + i * .5) + (R() - .5) * .25, d = 120 + R() * 140, h = 26 + R() * 22, rb = 12 + R() * 9;
    const x = BX + Math.sin(a) * d, z = Math.cos(a) * d;
    const pk = new THREE.Mesh(new THREE.ConeGeometry(rb, h, 5 + Math.floor(R() * 3)), rockM); pk.position.set(x, -34 + h / 2 - 4, z); pk.rotation.y = R() * 3; g.add(pk);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rb * .55, h * .55, 6), capM); cap.position.set(x, -34 + h - 4 - h * .275 + .3, z); cap.rotation.y = pk.rotation.y; g.add(cap);
  }
  // rocks breaking through the snow round the camp
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU, d = 4 + R() * 18, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (z > 2 && Math.abs(x) < 4) continue;                            // keep the camera's foreground clear
    const rk = new THREE.Mesh(new THREE.IcosahedronGeometry(.4 + R() * 1.1, 0), new THREE.MeshLambertMaterial({ color: '#5f6488', flatShading: true }));
    rk.position.set(BX + x, -(Math.max(0, Math.abs(x + z * .25) - 3.2) ** 1.32) * .55 - .2, z); rk.rotation.set(R() * 3, R() * 3, R() * 3); rk.scale.y = .6; g.add(rk);
  }
  // the tent (orange dome with a door and guy lines), prayer flags to a pole, an ice axe, an oxygen bottle, a crate
  const tent = new THREE.Group(); tent.position.set(BX - 2.6, 0, -2.4); tent.rotation.y = .5; g.add(tent);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 14, 0, TAU, 0, Math.PI / 2), flat('#f07a2a')); dome.scale.y = .78; tent.add(dome);
  for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.TorusGeometry(1.25, .02, 6, 40, Math.PI), flat('#2f3a6a')); p.rotation.y = i * Math.PI / 2 + Math.PI / 4; p.scale.y = .78; tent.add(p); }
  const door = new THREE.Mesh(new THREE.CircleGeometry(.45, 20, 0, Math.PI), flat('#c85a1e')); door.position.set(0, 0, 1.2); door.rotation.x = -.35; tent.add(door);
  g.add(rod([BX + 1.6, 0, -3.4], [BX + 1.6, 2.6, -3.4], .03, flat('#c8a070')));
  dyn.flags = [];
  const fcols = ['#3a6fe0', '#ffffff', '#e8453c', '#3fae6a', '#f2c94a'];
  const A0 = V(BX - 2.6, 1.0, -2.4), A1 = V(BX + 1.6, 2.55, -3.4);
  for (let i = 0; i < 15; i++) {
    const u = (i + .5) / 15, p = A0.clone().lerp(A1, u); p.y -= Math.sin(u * Math.PI) * .35;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.18, .22), new THREE.MeshLambertMaterial({ color: fcols[i % 5], side: THREE.DoubleSide })); f.geometry.translate(0, -.11, 0);
    f.position.copy(p); f.rotation.y = .2; f.userData.noShadow = true; g.add(f); dyn.flags.push(f);
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A0, A0.clone().lerp(A1, .5).add(V(0, -.35, 0)), A1]), 30, .005, 4), flat('#3a3440')));
  g.add(rod([BX + 1.3, -.1, .9], [BX + 1.25, .72, .95], .018, flat('#3a5a9a'), 8)); g.add(box(.26, .04, .04, flat('#c8ced8'), BX + 1.25, .74, .95));
  const ox = cyl(.09, .09, .55, flat('#f2a53a'), BX - 1.2, .09, 1.0, 16); ox.rotation.z = Math.PI / 2 - .2; ox.rotation.y = .6; g.add(ox);
  g.add(box(.5, .5, .4, flat('#4a5a8a'), CRATE.x, .25, CRATE.z)); g.add(box(.52, .04, .42, flat('#3a4a72'), CRATE.x, .5, CRATE.z));
  // stove, pot with stiff pasta, and the pressure cooker (hidden until "climbers")
  dyn.stoveB = stove(g, CRATE.x, .52, CRATE.z);
  dyn.potB = pot(g, CRATE.x, .62, CRATE.z);
  dyn.pasta = new THREE.Group(); dyn.pasta.position.set(CRATE.x, .62, CRATE.z); g.add(dyn.pasta);
  const pm = flat('#f2d27a'); const Rp = rng(3);
  for (let i = 0; i < 14; i++) { const a = Rp() * TAU, rr = Rp() * .05; const s = rod([Math.cos(a) * rr, .03, Math.sin(a) * rr], [Math.cos(a) * (rr + .09) + .03, .3 + Rp() * .05, Math.sin(a) * (rr + .06)], .0045, pm, 5); s.userData.noShadow = true; dyn.pasta.add(s); }
  dyn.pc = pressureCooker(g, CRATE.x, .62, CRATE.z);
  shadows(g);
  // light: a low gold sun from the front-left (long shadows on the snow, faces lit), a cold blue sky fill
  dyn.sunB = new THREE.DirectionalLight('#ffd49a', 2.7);
  dyn.sunB.position.copy(CAMP).addScaledVector(sunDir, 30); dyn.sunB.target.position.copy(CAMP).add(V(0, .4, -.5));
  dyn.sunB.castShadow = true; Object.assign(dyn.sunB.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 70 });
  dyn.sunB.shadow.mapSize.set(2048, 2048); dyn.sunB.shadow.normalBias = .03; dyn.sunB.shadow.bias = -.0003; dyn.sunB.shadow.radius = 3;
  scene.add(dyn.sunB); scene.add(dyn.sunB.target);
  // blowing snow: fine specks streaming past the camp
  dyn.snow = new Smoke(scene, { color: '#ffffff', maxPoints: 900, H: 1920, near: 2.2 });
  const Rs = rng(19);
  for (let w = 0; w < 22; w++) {
    const y0 = .1 + Rs() * 2.6, z0 = -4 + Rs() * 7, ph = Rs();
    dyn.snow.wisps.push({ seed: w, n: 36, size: .016, alpha: .5, speed: .35 + Rs() * .2,
      path: (u, t, i) => [BX + 9 - u * 18, y0 + Math.sin(u * 9 + i + ph * 6) * .15, z0 + Math.sin(u * 5 + i * .7) * .3] });
  }
}
function pressureCooker(g, x, y, z) {
  const c = new THREE.Group(); c.position.set(x, y, z); g.add(c);
  const steel = flat('#cdd4de'), dark = flat('#3a3440');
  c.add(cyl(.17, .16, .21, steel, 0, .105, 0, 36));
  c.add(box(.24, .03, .045, dark, .29, .19, 0));                          // the long body handle
  const lid = new THREE.Group(); lid.position.y = .21; c.add(lid);
  const lidM = new THREE.Mesh(new THREE.SphereGeometry(.175, 36, 10, 0, TAU, 0, .38), steel); lidM.scale.y = .9; lidM.position.y = -.03; lid.add(lidM);
  lid.add(cyl(.18, .18, .02, steel, 0, .005, 0, 36));
  lid.add(box(.24, .03, .045, dark, .29, .03, 0));                        // the lid handle: locks when it lines up with the body's
  lid.add(cyl(.018, .018, .05, dark, 0, .07, 0, 12));
  const weight = cyl(.028, .032, .045, dark, 0, .11, 0, 16); lid.add(weight);
  // the gauge: a round dial on a stem, facing the camera
  const gauge = new THREE.Group(); gauge.position.set(-.07, .06, .07); lid.add(gauge);
  gauge.add(rod([0, 0, 0], [0, .05, 0], .007, steel, 6));
  const face = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .014, 28), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (q, w, h) => {
    q.fillStyle = D('#fbfaf6'); q.beginPath(); q.arc(128, 128, 126, 0, TAU); q.fill();
    q.lineWidth = 22; q.strokeStyle = D('#3fae6a'); q.beginPath(); q.arc(128, 128, 96, Math.PI * .75, Math.PI * 1.5); q.stroke();
    q.strokeStyle = D('#e8453c'); q.beginPath(); q.arc(128, 128, 96, Math.PI * 1.5, Math.PI * 2.25); q.stroke();
    q.strokeStyle = D('#2a1a2c'); q.lineWidth = 5; for (let k = 0; k <= 6; k++) { const a = Math.PI * .75 + k / 6 * Math.PI * 1.5; q.beginPath(); q.moveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); q.lineTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84); q.stroke(); }
    q.lineWidth = 10; q.beginPath(); q.arc(128, 128, 122, 0, TAU); q.stroke();
  }) }));
  face.rotation.x = Math.PI / 2; face.position.set(0, .085, 0); gauge.add(face);
  const rimG = new THREE.Mesh(new THREE.TorusGeometry(.046, .006, 6, 24), steel); rimG.position.set(0, .085, .007); gauge.add(rimG);
  const needle = box(.005, .034, .003, new THREE.MeshBasicMaterial({ color: HDR(.6, .08, .08) }), 0, .085, .009); needle.geometry.translate(0, .014, 0); gauge.add(needle);
  c.visible = false;
  return { c, lid, weight, needle, gauge };
}

// ---------------------------------------------------------------- THE CAST
export const LOOK = {
  cook: { cloth: '#f2b632', clothDark: '#c8901e', buttons: '#9a6a12', height: 1.68, headW: 266, headH: 250, collar: true, apron: true, hat: 'cap', hatColor: '#3a8fd8' },
  climber: { cloth: '#e8453c', clothDark: '#b02e2a', buttons: '#2f3a6a', height: 1.7, headW: 270, headH: 252, bodyW: 206, collar: true, hat: 'beanie', hatColor: '#2f6fd0', pomColor: '#f2c94a', trim: '#2f3a6a' },
};
const COOK = V(-.12, 0, -.68), CLIMB = V(BX + .36, 0, -.42);

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const t = W;
  const POT = [POTA.x, 1.05, POTA.z], PB = [CRATE.x, .72, CRATE.z];
  const keys = [
    // 1 hook: the cook over the boiling pot, the probe in the water
    { t: 0, pos: [1.15, 1.45, 2.15], look: [-.05, 1.22, -.3], fov: 42, creep: .3, drift: .05 },
    // 2 the dial: 212
    { t: t('than') - .3, dur: .4, pos: [.62, 1.42, 1.3], look: [.02, 1.32, -.25], fov: 36, creep: .3, drift: .03 },
    // 3 heat it more: low on the knob and the flame
    { t: t('Heat') - .25, dur: .32, move: 'whip', pos: [.72, 1.05, 1.15], look: [.0, 1.22, -.3], fov: 44, creep: .35, drift: .03 },
    // 4 it just turns to steam: up with the steam, the cook behind it
    { t: t('just') - .15, dur: 1.1, pos: [.95, 1.62, 1.75], look: [0, 1.5, -.4], fov: 44, creep: .25, drift: .05 },
    // 5 unless you change the air above it: tilt up into the sky over the stall
    { t: t('Unless') - .1, dur: 1.4, pos: [1.45, 1.3, 3.1], look: [-.1, 1.55, -.5], fov: 50, creep: .15, drift: .04 },
    // HARD CUT: Everest, wide, the camp on the ridge above the clouds
    { t: t('On'), move: 'cut', pos: [BX + 3.6, 2.2, 6.4], look: [BX - .4, .7, -1.2], fov: 46, creep: .22, drift: .06 },
    // 6 the air is so thin: medium on the climber and the stove
    { t: t('thin') - .3, dur: 1.0, pos: [BX + .35, 1.4, 2.7], look: [BX + .08, 1.05, -.2], fov: 42, creep: .25, drift: .04 },
    // 7 bubbling like crazy: close on the pot, then the stiff pasta and his deadpan face
    { t: t('bubbling') - .3, dur: .36, move: 'whip', pos: [BX - .05, 1.0, 1.3], look: [BX + .02, 1.1, -.1], fov: 60, creep: .3, drift: .02 },
    { t: t('pasta') - .3, dur: .55, pos: [BX + .3, 1.35, 1.9], look: [BX + .15, 1.25, -.3], fov: 40, creep: .2, drift: .03 },
    // 8 so climbers pack a pressure cooker
    { t: t('climbers') - .3, dur: .5, pos: [BX - .75, 1.05, 1.3], look: [BX + .05, 1.05, -.2], fov: 48, creep: .25, drift: .04 },
    // 9 lock the lid: close on the lid and the hand
    { t: t('Lock') - .25, dur: .32, move: 'whip', pos: [BX - .05, 1.6, 1.6], look: [BX + .14, 1.08, -.15], fov: 56, creep: .3, drift: .02 },
    // 10 the pressure climbs: the gauge
    { t: t('climbs') - .3, dur: .45, pos: [BX - .5, .98, .95], look: [BX, 1.15, -.25], fov: 58, creep: .35, drift: .015 },
    // 11 back home, 250: the climber with the cooker, rocking weight
    { t: t('Back') - .2, dur: .5, pos: [BX + .32, 1.35, 2.2], look: [BX + .2, 1.2, -.15], fov: 42, creep: .25, drift: .04 },
    // 12 so boiling doesn't mean hot: wide again, the sea of clouds, then in on the climber to end
    { t: t('boiling', 2) - .3, dur: .8, pos: [BX + 2.9, 1.75, 4.6], look: [BX + .05, 1.0, -.6], fov: 44, creep: .2, drift: .05 },
    { t: t('pushing') - .2, dur: 2.0, pos: [BX + .3, 1.42, 2.5], look: [BX + .14, 1.25, -.35], fov: 40, creep: .15, drift: .03 },
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('Heat') + .05, .5).kick(t('On'), .4).kick(t('Lock') + .35, .6).kick(t('fifty') + .02, .6);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words);
  const T = W;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#9fc4f0');
  dyn.hemi = new THREE.HemisphereLight('#cfe2ff', '#c8a070', .7); scene.add(dyn.hemi);
  buildBoardwalk(scene); buildCamp(scene);
  // aerial perspective: distant things go toward the sky colour (set per set in frame())
  scene.fog = new THREE.Fog('#bcd6f4', 40, 320);
  // steam: light warm grey, many small points on a wavy path (the style's smoke rule)
  dyn.steam = new Smoke(scene, { color: '#eef2f8', maxPoints: 2400, H: ctx.H, near: .4 });
  const potTop = (p) => [p.p.position.x, p.p.position.y + p.h, p.p.position.z];
  dyn.steamA = 0; dyn.steamB = 0; dyn.jet = 0;
  for (let w = 0; w < 4; w++) {
    dyn.steam.wisps.push({ seed: w, n: 60, size: .14, alpha: .42, speed: .5,
      fade: () => dyn.steamA,
      path: (u, t, i) => { const [x, y, z] = potTop(dyn.potA); return [x + Math.sin(u * 6 + i + w) * .06 * (1 + u * 4) + u * .2, y + u * (1.0 + dyn.steamA * 1.4), z + Math.cos(u * 4 + i * .3 + w) * .05 * (1 + u * 3)]; } });
    dyn.steam.wisps.push({ seed: w + 5, n: 50, size: .12, alpha: .4, speed: .55,
      fade: () => dyn.steamB,
      path: (u, t, i) => { const [x, y, z] = potTop(dyn.potB); return [x - u * .9 + Math.sin(u * 7 + i + w) * .04 * (1 + u * 3), y + u * .75, z + Math.cos(u * 5 + i + w) * .04 * (1 + u * 2)]; } });
  }
  dyn.steam.wisps.push({ seed: 11, n: 70, size: .07, alpha: .6, speed: 1.6, fade: () => dyn.jet,
    path: (u, t, i) => { const c = dyn.pc.c.position; return [c.x - u * .5 + Math.sin(u * 13 + i) * .015, c.y + .35 + u * .55, c.z + Math.cos(u * 11 + i) * .015]; } });
  dyn.flameA = glow(scene, [POTA.x, COUNTER.y + .11, POTA.z], '#7fa8ff', .35, 0);
  dyn.flameB = glow(scene, [CRATE.x, .63, CRATE.z], '#7fa8ff', .35, 0);
  cast.cook = new Toon(LOOK.cook, scene); dyn.armA = new Arm3D(scene, cast.cook);
  cast.climber = new Toon(LOOK.climber, scene); dyn.armB = new Arm3D(scene, cast.climber);
  dyn.cam = cameraPath();
  // ---- sound
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'bedgap', { speech: 14, gap: -5 }); cue(0, 'sfxlevel', { db: -10 }); cue(0, 'musiclevel', { db: -21 }); cue(0, 'sfxduck', { k: .35 });
  const F = (t, file, extra = {}) => cue(t, 'file', { file, ...extra });
  // recorded effects (ses-kutuphanesi/, ElevenLabs 4 Aralik 2026)
  const BEACH = 'doga/sahil-dalga-marti-1.wav', WIND = 'doga/dag-zirvesi-ruzgar-ugultusu-1.wav', BOIL = 'mutfak/kaynayan-tencere-fokurtu-3.wav';
  const CUT = T('On');
  F(0, BEACH, { dur: CUT, loop: true, gain: .6, fade: .03 });
  F(0, BOIL, { dur: CUT, loop: true, gain: .4, fade: .03 });
  F(T('Heat'), 'mutfak/kaynayan-tencere-fokurtu-4.wav', { dur: T('Unless') - T('Heat') - .2, loop: true, gain: .4, fadein: .3, fade: .03 });
  cue(T('Heat') - .25, 'whoosh'); cue(T('twelve'), 'ding', { gain: .6 });
  cue(T('Unless') - .1, 'whoosh', { gain: .6 });
  F(CUT - .02, 'sinematik/sinematik-braam-dev-darbe-2.wav', { dur: 2.2, gain: .8, fade: .8 });
  F(CUT, WIND, { dur: DUR - CUT, loop: true, gain: .9, fadein: .04, fade: .6 });
  F(CUT, BOIL, { dur: T('climbers') - CUT, loop: true, gain: .5, fade: .1 });
  cue(T('Everest'), 'pop', { gain: .5 }); cue(T('sixty'), 'ding', { gain: .6 });
  cue(T('bubbling') - .3, 'whoosh'); cue(T('sits'), 'crickets', { dur: .9 });
  cue(T('climbers') - .05, 'pop', { gain: .8 });
  cue(T('Lock') - .25, 'whoosh');
  F(T('lid') + .1 - .35, 'mutfak/duduklu-tencere-kapak-kilit-klik-1.wav', { offset: .95, dur: 1.0, gain: 1.0, fade: .2 });
  cue(T('climbs'), 'creak', { gain: .6 });
  F(T('Back'), 'mutfak/duduklu-tencere-agirlik-tiss-2.wav', { dur: T('hot') - T('Back'), loop: true, gain: .6, fadein: .2, fade: .3 });
  cue(T('fifty'), 'ding', { gain: .7 }); cue(T('fast'), 'whoosh', { gain: .6 });
  cue(T('pushing'), 'pop', { gain: .6 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE_A = [1.0, .99, .98], GRADE_B = [.98, .99, 1.02], FACE = [1, .985, .97];
const _v = V();
export function frame(t, ctx) {
  const { cam, scene } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const A = (w, n) => T(w, n) - 2 / FPS;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const inB = cam.position.x > 150;
  const GRADE = inB ? GRADE_B : GRADE_A, tint = FACE.map((v, i) => v / GRADE[i]);
  // ---- per-set light and air
  dyn.sunA.visible = !inB; dyn.sunB.visible = inB;
  dyn.gA.visible = dyn.skyA.visible = !inB; dyn.gB.visible = dyn.skyB.visible = inB;     // each set sees only its own world (the sea would show under the clouds)
  if (inB) { dyn.hemi.color.set('#b8ccff'); dyn.hemi.groundColor.set('#ffffff'); dyn.hemi.intensity = 1.45; scene.fog.color.set('#a9c0f0'); scene.fog.near = 60; scene.fog.far = 420; scene.background.set('#8fb0ee'); }
  else { dyn.hemi.color.set('#cfe2ff'); dyn.hemi.groundColor.set('#d8b080'); dyn.hemi.intensity = .75; scene.fog.color.set('#c8ddf4'); scene.fog.near = 30; scene.fog.far = 300; scene.background.set('#9fc4f0'); }
  dyn.seaT.offset.set(t * .01, t * .004);
  dyn.cloudT.offset.set(t * .003, 0);
  for (let i = 0; i < 3; i++) dyn['surf' + i].position.z = -23.2 - i * 1.6 + Math.sin(t * 1.4 + i * 2) * .5;
  // ---- set A: the cook, the pot, the knob, the probe
  const heat = ramp(t, T('Heat') + .05, T('more') + .2);              // the knob goes up
  dyn.stoveA.knob.rotation.z = -heat * 2.2;
  dyn.stoveA.fl.scale.set(1 + heat * .4, 1 + heat * 1.6, 1 + heat * .4);
  dyn.stoveA.fm.color.setRGB(.9 + heat * .6, 1.4 + heat * .6, 3.2 + heat);
  dyn.flameA.material.opacity = .5 + .4 * heat;
  bubble(dyn.potA, t, .55 + .45 * heat);
  const steamUp = ramp(t, T('turns') - .2, T('steam') + .2);
  dyn.steamA = inB ? 0 : .55 + .45 * steamUp;
  // the dial climbs to 212 and stays there however high the flame goes
  const dialK = ramp(t, -.2, T('twelve') + .1);
  dyn.thNeedle.rotation.z = -(-2.0 + 3.2 * dialK) + Math.sin(t * 31) * .02 * heat;
  const C = cast.cook, M = cast.climber;
  if (!inB) {
    M.hide(); dyn.armB.hide(); C.show();
    C.place(COOK.x, COOK.y, COOK.z, cam, tint);
    let d;
    if (t < T('Heat') - .1) d = { expr: t < A('twelve') ? 'focused' : 'proud', look: .25, lookY: -.45, armL: [20, 10] };
    else if (t < T('steam')) d = { expr: t < A('more') ? 'focused' : 'surprised', look: .35, lookY: -.4, armL: [20, 10] };
    else if (t < T('Unless')) d = { expr: 'worried', look: .1, lookY: .1, armL: [30, 14], noArmR: false, armR: [30, -14] };
    else d = { expr: 'smug', look: -.15, lookY: .75, armL: [150, 25], armR: [25, -12] };
    // right hand: holds the probe (to "Heat"), then turns the knob, then lets go
    if (t < T('steam')) {
      d.noArmR = true;
      const probe = V(POTA.x + .12, COUNTER.y + .33, POTA.z + .07), knob = V(POTA.x + .14, COUNTER.y + .04, POTA.z + .19);
      const k = ramp(t, T('Heat') - .3, T('Heat') + .02);
      dyn.armA.set(1, probe.clone().lerp(knob, k), { sag: .05, tint });
    } else dyn.armA.hide();
    C.draw({ ...d, mouth: 0, blink: bl(2, A('twelve'), A('more'), A('steam'), A('Unless')), lit: -1, shade: '#e4dcef', rim: { color: '#fff2d0', a: .35 } });
    C.castFrom(dyn.sunA.target.position.clone().sub(dyn.sunA.position).normalize(), true);
  }
  // ---- set B: the climber, the pot, the pressure cooker
  const pcOn = t > T('climbers') - .1;
  const pop = ramp(t, T('climbers') - .1, T('pack') + .05);
  dyn.pc.c.visible = pcOn; dyn.potB.p.visible = !pcOn; dyn.pasta.visible = !pcOn;
  dyn.pc.c.scale.setScalar(.6 + .4 * pop + .08 * Math.sin(Math.min(1, pop) * Math.PI));
  bubble(dyn.potB, t, 1.0);
  dyn.stoveB.fl.scale.set(1.2, 1.8, 1.2); dyn.flameB.material.opacity = .7;
  const locked = ramp(t, T('Lock') + .05, T('lid') + .1);
  dyn.pc.lid.rotation.y = .6 * (1 - locked);
  const press = ramp(t, T('pressure', 2) - .1, T('point') + .2);
  dyn.pc.needle.rotation.z = (1.2 - 2.35 * press) + Math.sin(t * 29) * .03 * press;
  const rock = ramp(t, T('Back'), T('home')) * (1 - ramp(t, T('doesnt'), T('hot')));
  dyn.pc.weight.rotation.z = Math.sin(t * 38) * .22 * rock; dyn.pc.weight.position.y = .11 + Math.abs(Math.sin(t * 38)) * .006 * rock;
  dyn.steamB = inB ? (pcOn ? .6 * (1 - ramp(t, T('Lock') + .05, T('escape'))) : 1) : 0;
  dyn.jet = inB ? rock : 0;
  for (let i = 0; i < dyn.flags.length; i++) { const f = dyn.flags[i]; f.rotation.x = Math.sin(t * 7 + i * .9) * .35; f.rotation.y = .2 + Math.sin(t * 5 + i) * .25; }
  dyn.snow.update(t);
  if (inB) {
    C.hide(); dyn.armA.hide(); M.show();
    M.place(CLIMB.x, CLIMB.y, CLIMB.z, cam, tint);
    let d; dyn.armB.hide();
    if (t < T('bubbling') - .2) d = { expr: t < A('sixty') ? 'proud' : 'surprised', look: -.35, lookY: -.35, armL: [24, 10], armR: [24, -10] };
    else if (t < T('climbers') - .2) d = { expr: t < A('pasta') ? 'focused' : 'neutral', look: -.45, lookY: -.5, armL: [20, 10], armR: [20, -10], lid: .5 };
    else if (t < T('Back') - .1) {
      d = { expr: t < A('climbs') ? 'focused' : 'surprised', look: -.45, lookY: -.45, armL: [20, 10], noArmR: true };
      // the right hand rests on the lid handle, then turns it shut
      const hand = V(CRATE.x + .1, .62 + .26, CRATE.z + .02).applyAxisAngle(V(0, 1, 0), 0);
      const a = .6 * (1 - locked); _v.set(Math.cos(-a) * .24, 0, Math.sin(-a) * .24); hand.set(CRATE.x + _v.x, .62 + .25, CRATE.z + _v.z);
      dyn.armB.set(-1, hand, { sag: .05, tint });
      if (t > T('Lock') + .4) d.expr = t < A('climbs') ? 'smug' : 'surprised';
    }
    else if (t < T('boiling', 2) - .2) d = { expr: t < A('fifty') ? 'surprised' : 'grin', look: -.3, lookY: -.2, armL: [150, 30], armR: [24, -10] };
    else d = { expr: t < A('pushing') ? 'smug' : 'grin', look: .15, lookY: .1, armL: [24, 10], armR: [140, -30] };
    M.draw({ ...d, mouth: 0, blink: bl(5, A('sixty'), A('pasta'), A('climbs'), A('fifty'), A('pushing')), lit: -1, shade: '#d8dcf2', rim: { color: '#ffd8a0', a: .45 } });
    M.castFrom(dyn.sunB.target.position.clone().sub(dyn.sunB.position).normalize(), true);
  }
  dyn.steam.update(t);
  // ---- look
  const focusAt = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  const L = inB ? focusAt(V(CLIMB.x - .3, 1, CLIMB.z), 1.2, 6) : focusAt(V(0, 1.1, -.3), 1.4, 4);
  Object.assign(L, inB ? { sat: 1.14, lift: [.09, .1, .17], gamma: .76, bloom: 1.0, bloomAt: 1.0, vignette: .12, contrast: 1.06 }
    : { sat: 1.18, lift: [.1, .09, .12], gamma: .8, bloom: .85, bloomAt: 1.0, vignette: .08, contrast: 1.05 });
  L.tint = GRADE;
  L.blur = s.moving > .15 ? 16 : 0;
  return L;
}

// ---------------------------------------------------------------- 2D OVERLAYS (safe area: x 8-84 %, y 10-64 %)
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H;
  const big = (text, a, color, y, sub) => {
    if (a < .01) return;
    let fs = w * .1; g.save(); g.font = `400 ${fs}px ${FONT}`;
    const tw = g.measureText(text).width, maxW = w * .7; if (tw > maxW) { fs *= maxW / tw; g.font = `400 ${fs}px ${FONT}`; }
    const sc = .7 + .3 * Math.min(1, a * 1.4) + .08 * Math.sin(Math.min(1, a) * Math.PI);
    g.globalAlpha = Math.min(1, a * 1.5); g.translate(w * .46, y); g.scale(sc, sc);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .24; g.strokeStyle = PLUM; g.strokeText(text, 0, 0);
    g.fillStyle = color; g.fillText(text, 0, 0);
    if (sub) { const fs2 = fs * .5; g.font = `400 ${fs2}px ${FONT}`; g.lineWidth = fs2 * .26; g.strokeText(sub, 0, fs * .78); g.fillStyle = '#ffffff'; g.fillText(sub, 0, fs * .78); }
    g.restore();
  };
  const win = (a, b, c, d) => ramp(t, a - .1, a + .12) * (1 - ramp(t, b, b + .15));
  big('212°F', win(T('two') - .05, T('turns') - .2), '#ffe45c', h * .17, '(100°C)');
  big('29,032 FT', win(T('Everest') - .05, T('thin') - .1), '#ffffff', h * .16, '(8,849 m)');
  big('160°F', win(T('one') - .05, T('bubbling') - .25), '#9fe0ff', h * .17, '(71°C)');
  big('250°F', win(T('two', 2) - .05, T('So', 5) - .2), '#ff8a5c', h * .17, '(121°C)');
  // the air pressing down: thick arrows over the pot at sea level, thin and few on the summit; at the end the water's push meets it
  const arrows = (n, a, thick, y0, len, color, dir, x0 = .2, x1 = .76) => {
    if (a < .01) return;
    g.save(); g.globalAlpha = Math.min(1, a * 1.4); g.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      const x = w * (x0 + ((x1 - x0) / Math.max(1, n - 1)) * i), y = y0 + Math.sin(t * 5 + i) * 6, L = len * (.7 + .3 * a);
      g.save(); g.translate(x, y); g.scale(1, dir);
      g.beginPath(); g.moveTo(-thick / 2, -L); g.lineTo(thick / 2, -L); g.lineTo(thick / 2, -thick * .6); g.lineTo(thick * 1.25, -thick * .6); g.lineTo(0, thick * .7); g.lineTo(-thick * 1.25, -thick * .6); g.lineTo(-thick / 2, -thick * .6); g.closePath();
      g.lineWidth = w * .012; g.strokeStyle = PLUM; g.stroke(); g.fillStyle = color; g.fill(); g.restore();
    }
    g.restore();
  };
  const label = (text, a, y, color = '#ffffff') => {
    if (a < .01) return; g.save(); g.globalAlpha = Math.min(1, a * 1.4);
    const fs = w * .065; g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = fs * .26; g.strokeStyle = PLUM; g.strokeText(text, w * .48, y); g.fillStyle = color; g.fillText(text, w * .48, y); g.restore();
  };
  const labelAt = (text, a, x, y, color = '#ffffff') => {
    if (a < .01) return; g.save(); g.globalAlpha = Math.min(1, a * 1.4);
    const fs = w * .065; g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = fs * .26; g.strokeStyle = PLUM; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); g.restore();
  };
  const airA = win(T('air') - .05, T('On') - .05);
  arrows(5, airA, w * .05, h * .32, h * .1, '#eaf2ff', 1); label('AIR', airA, h * .15);
  const airB = win(T('thin') - .1, T('boils') + .5);
  arrows(2, airB, w * .022, h * .34, h * .08, '#eaf2ff', 1, .16, .3); labelAt('THIN AIR', airB, w * .25, h * .17);
  const tug = win(T('means') - .05, 99);
  arrows(2, tug, w * .04, h * .27, h * .08, '#eaf2ff', 1, .16, .34);
  arrows(2, tug * ramp(t, T('pushing') - .1, T('pushing') + .25), w * .04, h * .41, h * .08, '#7fd0ff', -1, .16, .34);
  labelAt('AIR', tug, w * .25, h * .13); labelAt('WATER', tug * ramp(t, T('pushing') - .1, T('pushing') + .25), w * .25, h * .55, '#9fe0ff');
}
