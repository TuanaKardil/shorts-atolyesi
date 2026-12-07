// Can your dog smell time? (ELI5 E12, 7 Dec 2026). Sources: Alexandra Horowitz (Barnard), NPR 2022 "Can dogs smell time?";
// BBC Inside the Animal Mind (dog Jazz, 4:40 pm on the sofa; the owner's sweaty T-shirt wafted at midday, the dog stopped). A hypothesis, said as "might".
// Hook rule (KANAL.md "Açılış kancası"): frame 0 is the middle of the action. A woman whirls her partner's sweaty T-shirt
// over her head, green stink rings blast across the living room, the dog's ears blow back, the picture on the wall tilts.
// Camera: the shirt slaps past the lens at frame 0, a fast pull back to show the room, then a push in on the dog's face.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade, D } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke } from '/engine/src/fx.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ------------------------------------------------------------------ real props (Poly Haven, CC0) under assets/polyhaven/
const PH = '/assets/polyhaven/', gltf = new GLTFLoader(), texL = new THREE.TextureLoader();
async function ph(name, { s = 1, pos = [0, 0, 0], ry = 0, tint } = {}) {
  const o = (await gltf.loadAsync(`${PH}${name}/${name}.gltf`)).scene; o.scale.setScalar(s); o.position.set(...pos); o.rotation.y = ry;
  o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (tint && !/glass|leaves|dirt/i.test(m.material.name)) { m.material = m.material.clone(); m.material.color.set(tint); } });
  return o;
}
// a real 3D car (Khronos ToyCar, CC0) rendered once into a picture, for the "not the car" card
async function carPicture(renderer, w = 768, h = 400) {
  const sc = new THREE.Scene(), car = (await gltf.loadAsync('/assets/khronos/ToyCar/ToyCar.glb')).scene;
  car.traverse(o => { if (/fabric/i.test(o.name)) o.visible = false; }); sc.add(car); car.updateMatrixWorld(true);
  const body = car.getObjectByName('ToyCar') || car, b = new THREE.Box3().setFromObject(body), c = b.getCenter(V()), size = b.getSize(V()).length();
  const pm = new THREE.PMREMGenerator(renderer); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(1, 2, 1.5); sc.add(sun);
  const cam = new THREE.PerspectiveCamera(24, w / h, size / 50, size * 20); cam.position.copy(c).add(V(1.25, .55, 1.05).normalize().multiplyScalar(size * .95)); cam.lookAt(c);
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
  const px = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  g.putImageData(im, 0, 0); return cv;
}
function sitOn(o, [x, y, zBack]) {       // move o so its box is centred on x, its bottom at y, its back at zBack
  o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  o.position.x += x - c.x; o.position.y += y - b.min.y; o.position.z += zBack - b.min.z;
}
function phMat(name, files, rep, opts = {}, lambert = false) {      // a tiling surface: files = { map, normalMap, roughnessMap }
  const m = lambert ? new THREE.MeshLambertMaterial(opts) : new THREE.MeshStandardMaterial({ roughness: 1, ...opts });
  for (const [k, f] of Object.entries(files)) { const t = texL.load(`${PH}${name}/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; m[k] = t; }
  return m;
}

export const NAME = 'kopek-zaman';
export const FPS = 30;
export let DUR = 32;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .8, radius: .3 }, fxaa: true };

const FONT = '"Lilita One", "Arial Black", sans-serif';
const S = smoother, ramp = (t, a, b) => S((t - a) / (b - a));
const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2, DEG = Math.PI / 180;
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
let W; const cast = {}, dyn = {};
function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w); };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; }
function shadows(g) { g.traverse(o => { if (!o.isMesh) return; if (o.material.isMeshLambertMaterial) o.receiveShadow = true; if (!o.userData.noShadow) o.castShadow = true; }); }

// ------------------------------------------------------------------ THE DOG: a hand-drawn card in the egg-head style
// (same plum outline and soft shading as the people; on the character layer, so it is composited like them)
class Dog {
  constructor(scene, { height = .62 } = {}) {
    this.c = document.createElement('canvas'); this.c.width = 1024; this.c.height = 1024; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.size = height / .86;
    const geo = new THREE.PlaneGeometry(this.size, this.size); geo.translate(0, this.size / 2 - this.size * .04, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: .02, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.layers.set(1); scene.add(this.mesh);
    this.caster = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: .5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.caster.castShadow = true; (scene.userData.shadowOnly ||= []).push(this.caster); scene.add(this.caster);
  }
  place(x, y, z, cam, tint = [1, 1, 1]) {
    this.mesh.position.set(x, y, z); this.mesh.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z);
    this.mat.color.setRGB(...tint); this.caster.position.copy(this.mesh.position); this.caster.rotation.copy(this.mesh.rotation);
  }
  // lying on the rug, chin on the paws (asleep, or one eye open)
  drawLying(g, p, { OUT, fur, furD, cream, ear }) {
    const tw = Math.sin((p.tail || 0) * 14) * .4;
    g.save(); g.translate(270, 860); g.rotate(-.3 + tw); g.fillStyle = fur; g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(40, -60, 130, -40); g.quadraticCurveTo(60, -10, 14, 20); g.closePath(); g.fill(); g.stroke(); g.restore();
    const gr = g.createLinearGradient(0, 720, 0, 950); gr.addColorStop(0, shade(fur, 1.1)); gr.addColorStop(1, furD);
    g.fillStyle = gr; g.beginPath(); g.ellipse(60, 860, 250, 110, 0, 0, TAU); g.fill(); g.stroke();
    for (const x of [-250, -150]) { g.fillStyle = fur; g.beginPath(); g.roundRect(x - 20, 900, 150, 56, 28); g.fill(); g.stroke(); }
    const hx = -170, hy = 760 + Math.sin((p.breathe || 0) * 3) * 4;
    g.fillStyle = ear; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(hx + sx * 135, hy + 40, 48, 110, sx * .25, 0, TAU); g.fill(); g.stroke(); }
    const hg = g.createRadialGradient(hx - 50, hy - 60, 20, hx, hy, 190); hg.addColorStop(0, shade(fur, 1.12)); hg.addColorStop(1, furD);
    g.fillStyle = hg; g.beginPath(); g.ellipse(hx, hy, 165, 145, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = cream; g.beginPath(); g.ellipse(hx, hy + 65, 100, 70, 0, 0, TAU); g.fill(); g.lineWidth = 8; g.stroke(); g.lineWidth = OUT;
    g.fillStyle = '#2a1a2c'; g.beginPath(); g.ellipse(hx, hy + 28, 38, 26, 0, 0, TAU); g.fill();
    g.lineWidth = 10;
    for (const sx of [-1, 1]) {
      const ex = hx + sx * 66, ey = hy - 40;
      if (p.oneEye && sx > 0) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 30, 18, 0, 0, TAU); g.fill(); g.lineWidth = 8; g.stroke(); g.fillStyle = '#2a1a2c'; g.beginPath(); g.arc(ex + 4, ey + 2, 11, 0, TAU); g.fill(); g.lineWidth = 10; }
      else { g.beginPath(); g.moveTo(ex - 26, ey); g.quadraticCurveTo(ex, ey + 14, ex + 26, ey); g.stroke(); }
    }
    g.beginPath(); g.moveTo(hx - 34, hy + 92); g.quadraticCurveTo(hx, hy + 112 + (p.smile ? 12 : 0), hx + 34, hy + 92); g.stroke();
  }
  // p: { ears (0 hanging .. 1 blown straight back), flutter (phase), eyes ('wide' | 'normal' | 'sleepy'), mouth ('o' | 'smile' | 'tongue'),
  //      lean (-1 .. 1, the head pushed back), tail (wag phase), blink }
  draw(p = {}) {
    const g = this.g, W = 1024; g.clearRect(0, 0, W, W); g.save(); g.translate(W / 2, 0);
    const OUT = 14, fur = '#d99a5c', furD = '#b8763e', cream = '#f6dcb4', ear = '#8a4f2a';
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = PLUM; g.lineWidth = OUT;
    if (p.pose === 'lie') { this.drawLying(g, p, { OUT, fur, furD, cream, ear }); g.restore(); this.tex.needsUpdate = true; return; }
    const lean = p.lean || 0, hx = -lean * 26 + (p.headX || 0), hy = 330 + lean * 10 + (p.headY || 0);
    // tail
    const tw = Math.sin((p.tail || 0) * 14) * .5;
    g.save(); g.translate(150, 760); g.rotate(-.9 + tw); g.fillStyle = fur; g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-30, -120, 20, -190); g.quadraticCurveTo(40, -110, 18, 0); g.closePath(); g.fill(); g.stroke(); g.restore();
    // body (sitting): a pear with a cream chest
    const body = () => { g.beginPath(); g.moveTo(-150, 900); g.bezierCurveTo(-190, 700, -120, 520, 0, 500); g.bezierCurveTo(120, 520, 190, 700, 150, 900); g.closePath(); };
    const gr = g.createLinearGradient(-170, 0, 170, 0); gr.addColorStop(0, shade(fur, 1.08)); gr.addColorStop(1, furD);
    g.fillStyle = gr; body(); g.fill(); g.stroke();
    g.fillStyle = cream; g.beginPath(); g.ellipse(0, 690, 70, 150, 0, 0, TAU); g.fill();
    // front legs and paws
    for (const s of [-1, 1]) { g.fillStyle = fur; g.beginPath(); g.roundRect(s * 62 - 34, 700, 68, 210, 30); g.fill(); g.stroke(); g.fillStyle = cream; g.beginPath(); g.ellipse(s * 62, 905, 50, 26, 0, 0, TAU); g.fill(); g.stroke(); }
    // ears: hang down by the cheeks; blown back they swing up and flutter
    const eb = Math.min(1, p.ears || 0), fl = Math.sin((p.flutter || 0) * 40) * .18 * eb;
    for (const s of [-1, 1]) {
      g.save(); g.translate(hx + s * 130, hy - 70); g.rotate(s * (.25 + eb * 1.25 + fl));
      g.fillStyle = ear; g.beginPath(); g.moveTo(-30, 0); g.bezierCurveTo(-70, 60, -60, 230, s * 10, 250); g.bezierCurveTo(60, 230, 60, 60, 30, 0); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    // head: a broad egg, a cream muzzle, a big black nose
    const head = () => { g.beginPath(); g.ellipse(hx, hy, 175, 160, 0, 0, TAU); };
    const hg = g.createRadialGradient(hx - 50, hy - 60, 20, hx, hy, 190); hg.addColorStop(0, shade(fur, 1.12)); hg.addColorStop(1, furD);
    g.fillStyle = hg; head(); g.fill(); g.stroke();
    g.fillStyle = cream; g.beginPath(); g.ellipse(hx, hy + 70, 105, 78, 0, 0, TAU); g.fill(); g.lineWidth = 8; g.stroke(); g.lineWidth = OUT;
    const sn = Math.sin((p.sniff || 0) * 60) * 6 * (p.sniff ? 1 : 0); g.fillStyle = '#2a1a2c'; g.beginPath(); g.ellipse(hx, hy + 30 + sn, 40 + Math.abs(sn), 28, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(hx - 12, hy + 20, 12, 6, -.3, 0, TAU); g.fill();
    // mouth
    g.strokeStyle = PLUM; g.lineWidth = 9;
    if (p.mouth === 'o') { g.fillStyle = '#6a2a3a'; g.beginPath(); g.ellipse(hx, hy + 105, 26, 34, 0, 0, TAU); g.fill(); g.stroke(); }
    else { g.beginPath(); g.moveTo(hx, hy + 58); g.lineTo(hx, hy + 85); g.moveTo(hx - 44, hy + 92); g.quadraticCurveTo(hx - 20, hy + 112, hx, hy + 85); g.quadraticCurveTo(hx + 20, hy + 112, hx + 44, hy + 92); g.stroke();
      if (p.mouth === 'tongue') { g.fillStyle = '#f06b8a'; g.beginPath(); g.ellipse(hx + 10, hy + 125, 24, 34, .1, 0, TAU); g.fill(); g.lineWidth = 7; g.stroke(); } }
    // eyes: white with plum pupils (the egg-heads' eyes), brows
    const wide = p.eyes === 'wide', bl = p.eyes === 'closed' ? 1 : p.eyes === 'sleepy' ? .55 : (p.blink || 0);
    if (p.eyes === 'happy') { g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * 70, hy - 40, 26, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.restore(); this.tex.needsUpdate = true; return; }
    for (const s of [-1, 1]) {
      const ex = hx + s * 70, ey = hy - 50, r = wide ? 40 : 32;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, r, r * (1 - bl * .9), 0, 0, TAU); g.fill(); g.lineWidth = 8; g.stroke();
      if (bl < .6) { g.fillStyle = '#2a1a2c'; g.beginPath(); g.arc(ex + s * (wide ? 0 : 4) + (p.gx || 0) * 14, ey + 4 + (p.gy || 0) * 10, wide ? 13 : 16, 0, TAU); g.fill(); }
      else { g.beginPath(); g.moveTo(ex - r * .8, ey + 4); g.quadraticCurveTo(ex, ey + 16, ex + r * .8, ey + 4); g.stroke(); }
      g.lineWidth = 10; g.beginPath(); g.moveTo(ex - 30, ey - r - (wide ? 26 : 12)); g.quadraticCurveTo(ex, ey - r - (wide ? 40 : 20), ex + 30, ey - r - (wide ? 24 : 12)); g.stroke();
    }
    g.restore(); this.tex.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ THE T-SHIRT: a waving cloth with sweat stains
function shirt(scene) {
  const T = g => { g.beginPath(); g.moveTo(150, 40); g.quadraticCurveTo(256, 90, 362, 40); g.lineTo(500, 120); g.lineTo(440, 220); g.lineTo(390, 190); g.lineTo(392, 490); g.lineTo(120, 490); g.lineTo(122, 190); g.lineTo(72, 220); g.lineTo(12, 120); g.closePath(); };
  const tex = canvasTex(1024, 1024, (g, w, h) => {
    g.scale(2, 2);
    g.fillStyle = '#f7f4ee'; T(g); g.fill();
    g.save(); T(g); g.clip();
    const sh = g.createLinearGradient(0, 40, 0, 490); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(90,80,70,.10)'); g.fillStyle = sh; g.fillRect(0, 0, 512, 512);
    g.filter = 'blur(4px)';
    for (const [x, y, r, a] of [[132, 225, 70, .42], [380, 225, 70, .42], [256, 150, 60, .2]]) {     // soft underarm and collar sweat, with a faint dried edge
      const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(200,165,70,${a})`); rg.addColorStop(.75, `rgba(200,165,70,${a * .6})`); rg.addColorStop(.92, `rgba(175,135,50,${a * .8})`); rg.addColorStop(1, 'rgba(200,165,70,0)');
      g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, r, r * 1.2, 0, 0, TAU); g.fill(); }
    g.filter = 'none';
    g.strokeStyle = 'rgba(120,110,100,.45)'; g.lineWidth = 1.6; g.setLineDash([5, 4]);   // double-needle hems: bottom and both sleeves
    for (const d of [10, 16]) { g.beginPath(); g.moveTo(120, 490 - d); g.lineTo(392, 490 - d); g.stroke(); }
    for (const sx of [1, -1]) for (const d of [12, 18]) { const ax = 256 + sx * 184, ay = 220, bx = 256 + sx * 244, by = 120, nx = -(by - ay), ny = bx - ax, L = Math.hypot(nx, ny) * sx; g.beginPath(); g.moveTo(ax - nx / L * d, ay - ny / L * d); g.lineTo(bx - nx / L * d, by - ny / L * d); g.stroke(); }
    g.setLineDash([]);
    g.strokeStyle = 'rgba(150,140,128,.35)'; g.lineWidth = 2; for (const x of [125, 387]) { g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 488); g.stroke(); }   // side seams
    g.restore();
    g.fillStyle = '#e9e4da'; g.beginPath(); g.moveTo(150, 40); g.quadraticCurveTo(256, 90, 362, 40); g.lineTo(350, 52); g.quadraticCurveTo(256, 118, 162, 52); g.closePath(); g.fill();   // ribbed collar
    g.strokeStyle = 'rgba(120,110,100,.35)'; g.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const u = i / 25, x0 = 150 + 212 * u, y0 = 40 + Math.sin(u * Math.PI) * 25, x1 = 162 + 188 * u, y1 = 52 + Math.sin(u * Math.PI) * 33; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = 5; g.lineJoin = 'round'; T(g); g.stroke();     // a thin ink line, like the rest of the world
  });
  const nm = texL.load(`${PH}cotton_jersey/textures/cotton_jersey_nor_gl_1k.jpg`); nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.repeat.set(5, 5);
  const geo = new THREE.PlaneGeometry(.82, .82, 48, 48); geo.translate(0, -.41 + .065, 0);      // held by the collar: the grip is the top centre of the neckline
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: '#c9c2b6', normalMap: nm, normalScale: new THREE.Vector2(.9, .9), roughness: .95, envMapIntensity: .5, alphaTest: .5, side: THREE.DoubleSide }));
  m.castShadow = true; scene.add(m);
  m.userData.base = geo.attributes.position.array.slice();
  return m;
}
function waveShirt(m, t, k) {
  const P = m.geometry.attributes.position, b = m.userData.base;
  for (let i = 0; i < P.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1], d = Math.hypot(x, y);
    // a travelling wave from the grip, a flutter at the hem, small wrinkles, and the body curving like real cloth
    P.setZ(i, Math.sin(d * 9 - t * 26) * .07 * d * k + Math.sin(x * 7 + t * 19) * .03 * k
      + Math.sin(x * 23 + y * 11 - t * 31) * .012 * d * k + Math.sin(y * 17 + t * 23) * .01 * k - x * x * .18);
    P.setY(i, y - Math.abs(x) * Math.max(0, -y - .1) * .12 * (1 - .5 * k));
  }
  P.needsUpdate = true; m.geometry.computeVertexNormals();
}

// ------------------------------------------------------------------ STINK: classic cartoon stink lines, blown outward
function stinkTex() {      // a soft, natural odour wisp: thin pale olive ribbons with blurred edges, no outline
  return canvasTex(256, 512, (g, w, h) => {
    g.filter = 'blur(6px)'; g.lineCap = 'round';
    for (const [x, ph, a] of [[90, 0, .55], [150, 1.7, .4]]) {
      g.strokeStyle = `rgba(196,214,110,${a + .2})`; g.lineWidth = 18; g.beginPath(); g.moveTo(x, h - 20);
      for (let y = h - 20; y > 20; y -= 8) { const k = 1 - y / h; g.lineTo(x + Math.sin(y * .03 + ph) * (10 + 30 * k), y); }
      g.stroke();
    }
    g.filter = 'none';
  });
}
// ------------------------------------------------------------------ THE LIVING ROOM
// one set; the time of day moves (lunchtime, 4:40 pm gold, early-morning cool) and the sun moves with it
const WOMAN = V(-.45, 0, .15), DOG = V(.9, .46, -.42), RUGDOG = V(.45, 0, .55), DOOR = V(2.55, 0, -1.5), CREW = V(-1.2, 0, .9);
async function room(scene, renderer) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), phMat('laminate_floor_02', { map: 'laminate_floor_02_diff_1k.jpg', normalMap: 'laminate_floor_02_nor_gl_1k.jpg', roughnessMap: 'laminate_floor_02_rough_1k.jpg' }, [4, 3.5], { color: '#f0d8b8' })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const pl = { normalMap: 'plastered_wall_04_nor_gl_1k.jpg' };      // the plaster's relief, our own warm paint
  const wallM = phMat('plastered_wall_04', pl, [2.5, 1.5], { color: '#fbefd8', normalScale: new THREE.Vector2(.8, .8) }, true), wallM2 = phMat('plastered_wall_04', pl, [3, 1.2], { color: '#f4e2c2', normalScale: new THREE.Vector2(.8, .8) }, true);
  // back wall with a doorway cut at the right
  g.add(box(6.5, 5, .1, wallM, -1.25, 2.5, -1.6)); g.add(box(1.4, 5, .1, wallM, 3.8, 2.5, -1.6)); g.add(box(1.1, 2.8, .1, wallM, 2.55, 3.6, -1.6));   // the opening is 2.0 .. 3.1, under 2.2
  g.add(box(.1, 5, 8, wallM2, -3.2, 2.5, 0)); g.add(box(.1, 5, 8, wallM2, 4.5, 2.5, 0));
  g.add(box(9, .12, .04, flat('#ffffff'), 0, .06, -1.54));
  // the hallway behind the door (cooler, so the opening reads), the door on its hinge, the frame
  const hallM = phMat('plastered_wall_04', pl, [1, 2], { color: '#d8dcef' }, true), hallM2 = phMat('plastered_wall_04', pl, [1, 2], { color: '#cfd4ea' }, true);
  g.add(box(1.3, 3.2, .1, hallM, 2.55, 1.6, -2.6)); g.add(box(.1, 3.2, 1, hallM2, 1.95, 1.6, -2.1)); g.add(box(.1, 3.2, 1, hallM2, 3.15, 1.6, -2.1));
  dyn.door = new THREE.Group(); dyn.door.position.set(2.07, 0, -1.6); g.add(dyn.door);
  const veneer = { map: 'cherry_veneer_diff_1k.jpg', normalMap: 'cherry_veneer_nor_gl_1k.jpg' };
  const dm = phMat('cherry_veneer', veneer, [1, 2], { color: '#d49a72', roughness: .55 }); dyn.door.add(box(.96, 2.18, .05, dm, .48, 1.09, 0));
  const dp = phMat('cherry_veneer', veneer, [.7, .6], { color: '#b8784e', roughness: .5 });
  for (const y of [.6, 1.55]) { dyn.door.add(box(.72, .62, .01, flat('#8a4a24'), .48, y, .027)); dyn.door.add(box(.66, .56, .02, dp, .48, y, .032)); }
  const brass = new THREE.MeshStandardMaterial({ color: '#e0b860', metalness: .9, roughness: .32 });
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .01, 24), brass); rose.rotation.x = Math.PI / 2; rose.position.set(.84, 1.0, .03); dyn.door.add(rose);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.034, 20, 14), brass); knob.scale.z = .8; knob.position.set(.84, 1.0, .07); dyn.door.add(knob);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.012, .014, .04, 12), brass); neck.rotation.x = Math.PI / 2; neck.position.set(.84, 1.0, .045); dyn.door.add(neck);
  for (const [w, h, x, y] of [[.08, 2.25, 2.0, 1.12], [.08, 2.25, 3.1, 1.12], [1.18, .08, 2.55, 2.24]]) g.add(box(w, h, .1, flat('#ffffff'), x, y, -1.55));
  const rugT = canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#d8604a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2c94a'; c.lineWidth = 14; c.strokeRect(20, 20, w - 40, h - 40); c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.strokeRect(44, 44, w - 88, h - 88); });
  const rugM = phMat('fabric_pattern_07', { map: 'fabric_pattern_07_col_1_1k.jpg', normalMap: 'fabric_pattern_07_nor_gl_1k.jpg', roughnessMap: 'fabric_pattern_07_rough_1k.jpg' }, [3, 1.7], { color: '#ffd8c8' });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), rugM); rug.rotation.x = -Math.PI / 2; rug.position.set(.2, .006, .3); g.add(rug);
  const rugEdge = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 1.96), flat('#7a2c24')); rugEdge.rotation.x = -Math.PI / 2; rugEdge.position.set(.2, .003, .3); g.add(rugEdge);
  g.add(await ph('Sofa_01', { s: 1.22, pos: [1.05, 0, -.6], tint: '#5fb3b8' }));
  // measured on the model: seat top y .46, seat from x .25 to 1.85, back cushion face at z -.74 (all after the 1.22 scale)
  const SEAT = { y: .46, back: -.74 };
  const pil = await ph('throw_pillows_01', { s: .8 }); pil.updateMatrixWorld(true);
  const pils = []; pil.traverse(m => { if (m.isMesh) pils.push(m); });
  for (const [k, m] of pils.entries()) {        // each pillow on its own: stood up, leaning on the back cushion, resting on the seat
    const w = new THREE.Group(); g.add(w); const c = new THREE.Box3().setFromObject(m).getCenter(V());
    m.removeFromParent(); m.applyMatrix4(pil.matrixWorld); m.position.sub(c); w.add(m);
    w.rotation.set(-.18, k ? -.25 : .25, k ? .07 : -.07); w.updateMatrixWorld(true);
    sitOn(w, [k ? 1.72 : .38, SEAT.y - .03, SEAT.back + .02]);
  }
  const st = await ph('side_table_01', { s: .85 }); g.add(st); sitOn(st, [-.38, 0, -1.48]);
  const vase = await ph('ceramic_vase_01', { s: .7 }); g.add(vase); sitOn(vase, [-.38, new THREE.Box3().setFromObject(st).max.y, -1.36]);
  // open shelves with books in the left corner, the plant in the right
  const sh = await ph('wooden_display_shelves_01', { s: 1.05, pos: [-2.6, 0, -1.33], ry: -Math.PI / 2 }); g.add(sh);
  const books = await ph('book_encyclopedia_set_01', { s: 1.05 });
  for (const [x, y] of [[-2.85, 1.12], [-2.45, .62]]) { const b = books.clone(); b.position.set(x, y, -1.38); b.rotation.y = -Math.PI / 2; g.add(b); }
  g.add(await ph('potted_plant_02', { s: 1.7, pos: [3.75, 0, -1.0] }));
  // the window (the sky changes with the hour), a lamp, a plant, a side table with a dog bowl
  dyn.winCan = document.createElement('canvas'); dyn.winCan.width = 128; dyn.winCan.height = 192;
  dyn.winTex = new THREE.CanvasTexture(dyn.winCan); dyn.winTex.colorSpace = THREE.SRGBColorSpace;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: dyn.winTex })); win.position.set(-1.6, 1.65, -1.54); g.add(win);
  for (const [w, h, x, y] of [[1.3, .08, -1.6, 2.42], [1.3, .08, -1.6, .88], [.08, 1.6, -2.25, 1.65], [.08, 1.6, -.95, 1.65], [.05, 1.5, -1.6, 1.65]]) g.add(box(w, h, .08, flat('#ffffff'), x, y, -1.5));
  const steel = new THREE.MeshStandardMaterial({ color: '#d4d8e0', metalness: .85, roughness: .3, side: THREE.DoubleSide });
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[.0, .0], [.11, .0], [.115, .005], [.14, .07], [.15, .075], [.145, .08], [.12, .03], [.0, .03]].map(([x, y]) => new THREE.Vector2(x, y)), 40), steel);
  bowl.position.set(-.9, 0, .9); g.add(bowl);
  const kib = new THREE.MeshStandardMaterial({ color: '#8a4a22', roughness: .8 }), R = rng(5);
  for (let i = 0; i < 40; i++) { const a = R() * TAU, r = R() * .1; const k = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 4), kib); k.scale.y = .6; k.position.set(-.9 + Math.cos(a) * r, .04 + R() * .015, .9 + Math.sin(a) * r); g.add(k); }
  const linen = phMat('rough_linen', { normalMap: 'rough_linen_nor_gl_1k.jpg' }, [2, 3], { color: '#ffffff', side: THREE.DoubleSide }, true);
  for (const [x, sgn] of [[-2.45, 1], [-.75, -1]]) {
    const cg = new THREE.PlaneGeometry(.5, 2.35, 40, 1), P = cg.attributes.position;
    for (let v = 0; v < P.count; v++) { const u = P.getX(v); P.setZ(v, Math.sin((u + .25) * 38) * .035 * (1 + .3 * sgn * u)); }
    cg.computeVertexNormals(); const cur = new THREE.Mesh(cg, linen); cur.position.set(x, 1.47, -1.47); g.add(cur);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 2.0, 12), brass); rod.rotation.z = Math.PI / 2; rod.position.set(-1.6, 2.66, -1.47); g.add(rod);
  g.add(box(1.45, .04, .16, flat('#ffffff'), -1.6, .86, -1.47));
  // the wall clock over the couch and a framed picture
  const clock = await ph('wall_clock', { s: 2.1, pos: [1.05, 2.02, -1.55] }); g.add(clock);
  const hand = n => clock.getObjectByName(n);
  // rest pose of the model's hands (10:09:30), measured from their geometry: angle clockwise from 12
  dyn.hands = [[hand('wall_clock_hours_hand'), Math.atan2(-.077, .055)], [hand('wall_clock_minute_hand'), Math.atan2(.1, .064)], [hand('wall_clock_second_hand'), Math.PI]];
  const picT = canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#86dcd2'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c94a'; c.beginPath(); c.arc(190, 50, 26, 0, TAU); c.fill(); c.fillStyle = '#4aa35a'; c.beginPath(); c.moveTo(0, h); c.lineTo(90, 80); c.lineTo(170, h); c.fill(); c.fillStyle = '#3a8a4a'; c.beginPath(); c.moveTo(80, h); c.lineTo(170, 100); c.lineTo(256, h); c.fill(); });
  dyn.pic = new THREE.Group(); dyn.pic.position.set(-.05, 2.25, -1.53); g.add(dyn.pic);
  const fr = await ph('hanging_picture_frame_02', { s: .9, pos: [0, -.24, 0] });
  fr.traverse(m => { if (m.isMesh && /artwork/.test(m.material.name)) { m.material = m.material.clone(); m.material.map = picT; m.material.normalMap = null; } if (m.isMesh && /glass/.test(m.material.name)) m.visible = false; });
  dyn.pic.add(fr);
  shadows(g); win.castShadow = false;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const sun = new THREE.DirectionalLight('#ffe6c0', 2.8); sun.target.position.set(.3, .6, -.6);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 25 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  scene.add(sun, sun.target); dyn.sun = sun;
  dyn.hemi = new THREE.HemisphereLight('#e8f0ff', '#e0b890', 1.3); scene.add(dyn.hemi);
}
// the hour of the day on screen, by story time
function hourAt(t) {
  const T = W, k = (a, b) => ramp(t, a, b);
  let h = 12.1;
  h += (16 + 40 / 60 - 12.1) * k(T('Every') - .1, T('day') + .5);               // the clock spins to 4:40
  h += (17 - 16.667) * k(T('Twenty') - .05, T('minutes') + .3);                  // +20 min
  h += (8.2 - 17) * k(T('When') - .25, T('When') + .25);                          // early morning: he leaves
  h += (16.55 - 8.2) * k(T('fades') - .1, T('Faint') + .3);                       // the day passes
  h += (12.0 - 16.55) * k(T('lunchtime') - .45, T('lunchtime') + .2);                    // the test, at lunch
  h += (16.667 - 12.0) * k(T('Four', 2) - .2, T('came') + .2);                    // 4:40 again
  return h;
}
function sky(h) {          // the window: morning pale blue, noon blue, late afternoon warm
  const c = dyn.winCan.getContext('2d'), w = 128, hh = 192, warm = ramp(h, 14.5, 17), morn = 1 - ramp(h, 8.5, 11);
  const top = new THREE.Color('#5aa0e8').lerp(new THREE.Color('#f0a860'), warm * .7).lerp(new THREE.Color('#a8c8f0'), morn);
  const bot = new THREE.Color('#d8ecff').lerp(new THREE.Color('#ffd8a0'), warm).lerp(new THREE.Color('#e8f0ff'), morn);
  const gr = c.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(1, '#' + bot.getHexString()); c.fillStyle = gr; c.fillRect(0, 0, w, hh);
  c.fillStyle = '#7fbf6a'; c.beginPath(); c.arc(30, hh, 45, 0, TAU); c.arc(100, hh + 10, 55, 0, TAU); c.fill();
  dyn.winTex.needsUpdate = true;
}

// ------------------------------------------------------------------ THE HOURGLASS of smell (a card that floats over the dog)
class Hourglass {
  constructor(scene) {
    this.c = document.createElement('canvas'); this.c.width = 256; this.c.height = 384; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.3, .45), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }));
    this.mesh.layers.set(1); this.mesh.renderOrder = 4; scene.add(this.mesh); this.last = -1;
  }
  draw(f, flow) {      // f: sand left in the top (1 full .. 0 empty)
    const key = Math.round(f * 60) + (flow ? 100 : 0); if (key === this.last) return; this.last = key;
    const g = this.g; g.clearRect(0, 0, 256, 384); g.lineJoin = 'round';
    const glass = () => { g.beginPath(); g.moveTo(48, 40); g.lineTo(208, 40); g.bezierCurveTo(208, 130, 140, 170, 136, 192); g.bezierCurveTo(140, 214, 208, 254, 208, 344); g.lineTo(48, 344); g.bezierCurveTo(48, 254, 116, 214, 120, 192); g.bezierCurveTo(116, 170, 48, 130, 48, 40); g.closePath(); };
    g.fillStyle = D('#eaf6ff', .55); glass(); g.fill();
    g.save(); glass(); g.clip();
    const sand = D('#f2b84a'); g.fillStyle = sand;
    const topH = 140 * f; g.fillRect(40, 186 - topH, 176, topH);                        // the top bulb, emptying
    const botH = 140 * (1 - f); g.beginPath(); g.moveTo(40, 344); g.lineTo(216, 344); g.lineTo(216, 344 - botH); g.quadraticCurveTo(128, 344 - botH - 30 * (1 - f), 40, 344 - botH); g.closePath(); g.fill();
    if (flow && f > .01) g.fillRect(124, 186, 8, 150);
    g.restore();
    g.strokeStyle = PLUM; g.lineWidth = 10; glass(); g.stroke();
    g.fillStyle = D('#8a5a32'); for (const y of [16, 344]) { g.beginPath(); g.roundRect(28, y, 200, 26, 10); g.fill(); g.stroke(); }
    this.tex.needsUpdate = true;
  }
}

export const LOOK = {
  woman: { cloth: '#7a5ad8', clothDark: '#5a3ab0', buttons: '#f2c94a', height: 1.62, headW: 262, headH: 246, collar: true, longHair: '#5a3020', lashes: true },
  partner: { cloth: '#3fae6a', clothDark: '#2a8a50', buttons: '#ffffff', height: 1.74, headW: 270, headH: 252, bodyW: 196, collar: true, hat: 'beanie', hatColor: '#3a4a6a', pomColor: '#e8e2d4' },
  crew: { cloth: '#3a3f58', clothDark: '#262a3e', height: 1.7, headW: 266, headH: 250, hat: 'cap', hatColor: '#e8453c', collar: false, pocket: true },
};

export async function setup(ctx) {
  W = wordTimes(ctx.words); const T = W; const { scene } = ctx;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  scene.background = new THREE.Color('#f2e3c8');
  await room(scene, ctx.renderer);
  dyn.carImg = await carPicture(ctx.renderer);
  cast.woman = new Toon(LOOK.woman, scene); dyn.arm = new Arm3D(scene, cast.woman);
  cast.partner = new Toon(LOOK.partner, scene); cast.crew = new Toon(LOOK.crew, scene); dyn.crewArm = new Arm3D(scene, cast.crew);
  dyn.dog = new Dog(scene, { height: .74 });
  const shT = canvasTex(128, 64, (c, w, h) => { const r = c.createRadialGradient(64, 32, 2, 64, 32, 62); r.addColorStop(0, 'rgba(20,10,20,.85)'); r.addColorStop(.6, 'rgba(20,10,20,.35)'); r.addColorStop(1, 'rgba(20,10,20,0)'); c.setTransform(1, 0, 0, .5, 0, 16); c.fillStyle = r; c.fillRect(0, -32, 128, 128); });
  dyn.dogShadow = new THREE.Mesh(new THREE.PlaneGeometry(.5, .22), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, opacity: .55 }));
  dyn.dogShadow.rotation.x = -Math.PI / 2; dyn.dogShadow.renderOrder = 2; dyn.dogShadow.userData.noShadow = true; scene.add(dyn.dogShadow);
  dyn.shirt = shirt(scene);
  dyn.hg = new Hourglass(scene);
  // the crew's camera on his shoulder (a box with a lens and a red light)
  dyn.cam3 = new THREE.Group(); scene.add(dyn.cam3);
  const body = new THREE.MeshStandardMaterial({ color: '#2c2e36', metalness: .4, roughness: .45 }), rub = new THREE.MeshStandardMaterial({ color: '#141418', roughness: .9 });
  dyn.cam3.add(box(.16, .17, .36, body, 0, 0, 0)); dyn.cam3.add(box(.05, .04, .3, rub, 0, .11, -.02)); dyn.cam3.add(box(.03, .07, .03, rub, 0, .1, .1)); dyn.cam3.add(box(.03, .07, .03, rub, 0, .1, -.14));
  dyn.cam3.add(box(.05, .05, .1, body, -.1, .05, .08));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.065, .07, .14, 24), rub); lens.rotation.x = Math.PI / 2; lens.position.z = .25; dyn.cam3.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.066, .008, 8, 24), body); ring.position.z = .3; dyn.cam3.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.058, 24), new THREE.MeshStandardMaterial({ color: '#203050', metalness: .2, roughness: .05 })); glass.position.z = .321; dyn.cam3.add(glass);
  dyn.rec = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: HDR(3, .3, .3) })); dyn.rec.position.set(.06, .1, .1); dyn.cam3.add(dyn.rec);
  dyn.cam3.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // odour: stink wisps off the shirt (the hook and the test); the partner's warm scent filling the room (the explanation)
  const st = stinkTex(); dyn.stink = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .6), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 5; scene.add(m); dyn.stink.push(m); }
  dyn.puffs = new Smoke(scene, { color: '#dfe6b4', maxPoints: 900, H: ctx.H, near: .6 });
  for (let w = 0; w < 6; w++) dyn.puffs.wisps.push({ seed: w, n: 30, size: .12, alpha: .16, speed: .6, fade: () => dyn.stinkOn,
    path: (u, t, i) => { const p = dyn.shirtPos || V(); const a = w / 6 * TAU + t * 3; return [p.x + Math.cos(a) * u * 1.4, p.y + Math.sin(u * 5 + i) * .1 - u * .2, p.z + Math.sin(a) * u * 1.0]; } });
  dyn.scent = new Smoke(scene, { color: '#ffd9a0', maxPoints: 2400, H: ctx.H, near: .8 });
  const Rs = rng(23);
  for (let w = 0; w < 16; w++) { const x0 = -2.4 + Rs() * 5, z0 = -1.2 + Rs() * 2.4, y0 = .3 + Rs() * 1.6, ph = Rs() * 6;
    dyn.scent.wisps.push({ seed: w + 20, n: 40, size: .2, alpha: .22, speed: .15, fade: () => dyn.scentOn,
      path: (u, t, i) => [x0 + Math.sin(u * 4 + ph + t * .3) * .5, y0 + Math.sin(u * 3 + i * .2) * .2, z0 + Math.cos(u * 3 + ph) * .4] }); }
  // ---- camera: no hard cuts; every change is a whip or a push
  const t = T;
  const keys = [
    { t: 0, pos: [.05, 1.8, 2.3], look: [-.2, 1.9, .1], fov: 52, creep: .2, drift: .03 },                                     // the shirt, the stink
    { t: .3, dur: .55, move: 'whip', pos: [.15, 1.5, 4.1], look: [.12, 1.4, -.4], fov: 54, creep: .2, drift: .04 },           // the room
    { t: t('dog?') - .35, dur: .45, move: 'whip', pos: [1.15, 1.0, 1.25], look: [.98, .82, -.45], fov: 40, creep: .3, drift: .02 },   // the dog's face
    { t: t("She's") - .25, dur: .45, pos: [1.0, 1.3, 2.5], look: [.95, 1.3, -.8], fov: 50, creep: .25, drift: .03 },         // up to the clock, dog below it
    // every day at 4:40: the dog on the rug, jumps up, watches the door
    { t: t('Every') - .2, dur: .5, move: 'whip', pos: [.2, 1.3, 3.4], look: [.7, .8, -.3], fov: 50, creep: .2, drift: .04 },
    { t: t('door') - .4, dur: .5, pos: [.3, 1.2, 2.6], look: [1.9, 1.0, -1.1], fov: 50, creep: .25, drift: .03 },              // his look leads to the door
    { t: t('Twenty') - .3, dur: .35, move: 'whip', pos: [1.05, 1.85, .7], look: [1.05, 1.95, -1.5], fov: 42, creep: .4, drift: .02 },    // +20 min: the clock races
    { t: t('her', 2) - .35, dur: .35, move: 'whip', pos: [2.35, .6, .75], look: [2.5, 1.2, -1.7], fov: 50, creep: .4, drift: .03 },     // low on the door as it swings open
    { t: t('walks') - .15, dur: .5, pos: [1.35, 1.2, 3.0], look: [1.4, 1.0, -.35], fov: 52, creep: .45, drift: .02 },               // in on the greeting: partner and dog
    { t: t('How') - .2, dur: .4, move: 'whip', pos: [1.2, .95, 1.2], look: [.98, .85, -.45], fov: 40, creep: .3, drift: .02 },   // how does he know?
    { t: t('Not') - .15, dur: .35, move: 'whip', pos: [.05, 1.2, 2.9], look: [-.02, 1.2, -1.0], fov: 62, creep: .3, drift: .02 },  // not the car (window)
    { t: t('smell') - .25, dur: .4, move: 'whip', pos: [1.6, .85, .95], look: [.95, .9, -.45], fov: 44, creep: .3, drift: .02 },  // the smell: nose
    { t: t('When') - .3, dur: .6, pos: [.1, 1.45, 3.9], look: [.8, 1.1, -.8], fov: 54, creep: .2, drift: .04 },               // wide: he leaves, scent fills
    { t: t('dog', 3) - .3, dur: .5, pos: [.9, .95, 2.3], look: [.35, .55, .45], fov: 46, creep: .3, drift: .02 },         // the hourglass over his head
    { t: t('Faint') - .2, dur: .4, move: 'whip', pos: [.5, 1.15, 2.7], look: [.55, .6, .2], fov: 48, creep: .3, drift: .02 },      // ears up, off the rug
    { t: t('TV') - .3, dur: .45, move: 'whip', pos: [-.4, 1.5, 3.7], look: [-.65, 1.3, .2], fov: 56, creep: .2, drift: .04 },     // the crew and the woman
    { t: t('waved') - .3, dur: .45, pos: [.3, 1.55, 3.9], look: [.15, 1.45, -.3], fov: 54, creep: .2, drift: .04 },           // she waves, the hourglass refills
    { t: t('Four', 2) - .25, dur: .45, move: 'whip', pos: [.75, 1.25, 2.9], look: [.7, 1.15, -.5], fov: 58, creep: .25, drift: .03 },   // clock 4:40
    { t: t('never') - .3, dur: .5, pos: [.95, .75, 2.0], look: [.45, .35, .45], fov: 42, creep: .25, drift: .02 },             // the dog asleep on the rug
    { t: t('nose') - .2, dur: 1.6, pos: [.75, .6, 1.45], look: [.4, .32, .5], fov: 40, creep: .15, drift: .02 },               // in on his face: one eye, a smile
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  dyn.cam = new CamPath(keys, { fps: FPS }); dyn.cam.kick(0, .8).kick(t('dog?') + .1, .4).kick(t('jumps') + .2, .5).kick(t('never') + .2, .3);
  // ---- sound (recorded effects in ses-kutuphanesi/, synth effects from mix.py)
  const cue = (tt, type, extra = {}) => CUES.push({ t: +tt.toFixed(3), type, ...extra });
  const F = (tt, file, extra = {}) => cue(tt, 'file', { file, ...extra });
  dyn.cue = cue; dyn.F = F;
  cue(0, 'score', { name: 'cafe' }); cue(0, 'bedgap', { speech: 14, gap: -4 }); cue(0, 'sfxlevel', { db: -10 }); cue(0, 'musiclevel', { db: -22 }); cue(0, 'sfxduck', { k: .35 });
  const SHIRT = 'ev/tisort-sallama-hisirti-1.wav', DOORS = 'ev/kapi-acilma-gicirti-1.wav', TICK = 'ev/saat-hizli-tiktak-2.wav', SNIFF = 'kopek/kopek-koklama-2.wav', YIP = 'kopek/kopek-sevinc-havlama-1.wav';
  F(0, SHIRT, { offset: .25, dur: t("She's") - .05, loop: true, gain: .9, fade: .15 }); cue(0, 'whoosh', { gain: .8 });
  cue(t('dog?'), 'boing', { gain: .5 }); cue(t("She's") - .05, 'pop', { gain: .5 });
  F(t('Every') - .15, TICK, { dur: 1.0, gain: .8, fade: .2 }); cue(t('Every') - .2, 'whoosh', { gain: .6 });
  cue(t('jumps'), 'whoosh', { gain: .5 }); cue(t('jumps') + .4, 'boing', { gain: .35 });
  F(t('Twenty') - .05, TICK, { dur: .8, gain: .7, fade: .2 });
  F(t('her', 2) - .5, DOORS, { dur: 1.6, gain: .9, fade: .3 }); F(t('walks') + .1, YIP, { dur: 1.6, gain: .4, fade: .3 });
  cue(t('Not'), 'buzz', { gain: .45 });
  F(t('smell') - .1, SNIFF, { offset: .5, dur: 1.4, gain: 1.0, fade: .3 });
  F(t('When') - .25, TICK, { dur: .6, gain: .7, fade: .15 }); F(t('leave') - .05, DOORS, { dur: 1.4, gain: .8, fade: .3 });
  F(t('fades') - .1, TICK, { dur: t('Faint') - t('fades') + .3, loop: true, gain: .55, fadein: .2, fade: .3 });
  F(t('almost') + .05, YIP, { offset: .75, dur: .9, gain: .35, fade: .2 }); cue(t('almost'), 'whoosh', { gain: .5 });
  cue(t('TV') - .3, 'whoosh', { gain: .6 }); cue(t('tested'), 'ding', { gain: .4 });
  F(t('lunchtime') - .45, TICK, { dur: .7, gain: .7, fade: .15 });
  F(t('waved') - .25, SHIRT, { offset: .25, dur: t('Four', 2) - t('waved'), loop: true, gain: .7, fade: .2 });
  F(t('Four', 2) - .25, TICK, { dur: .8, gain: .7, fade: .2 }); cue(t('never') + .1, 'crickets', { dur: 1.3 });
  cue(t('just'), 'pop', { gain: .45 });
}

// ------------------------------------------------------------------ PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx, T = W, s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1]; cam.up.set(0, 1, 0); cam.lookAt(s.look);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const A = (w, n) => T(w, n) - 2 / FPS, bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  // ---- the hour: clock hands, window, the sun moves and changes colour (morning cool, noon white, 4:40 gold)
  const h = hourAt(t);
  { const ang = [TAU * ((h % 12) / 12), TAU * (h % 1), TAU * ((h * 60) % 1)]; dyn.hands.forEach(([n, rest], i) => { n.rotation.z = -(ang[i] - rest); }); }
  sky(h);
  const warm = ramp(h, 14.5, 17), morn = 1 - ramp(h, 8.5, 11);
  dyn.sun.color.set('#fff4e4').lerp(new THREE.Color('#ffd8a8'), warm).lerp(new THREE.Color('#dce8ff'), morn);
  dyn.sun.intensity = 2.8 - .3 * morn + .2 * warm;
  const sx = -2.5 + 3.5 * ramp(h, 8, 17);                                      // the sun swings across the front
  dyn.sun.position.set(sx, 6 - 2.2 * warm - 1.5 * morn, 6.5);
  dyn.hemi.color.set('#e8f0ff').lerp(new THREE.Color('#ffe8d0'), warm * .3); dyn.hemi.intensity = 1.25;
  // ---- phases
  const hook = t < T("She's") - .1, test = t > T('TV') - .3 && t < T('Four', 2) - .2;
  const womanOn = hook || test, crewOn = test;
  const shirtOn = hook || (t > T('waved') - .25 && t < T('Four', 2) - .2);
  dyn.stinkOn = shirtOn ? 1 : 0;
  // ---- the woman and the shirt
  const Wm = cast.woman;
  if (womanOn) {
    Wm.show(); Wm.place(WOMAN.x, WOMAN.y, WOMAN.z, cam);
    if (shirtOn) {
      const sw = Math.sin(t * 2 * TAU * .75), swLag = Math.sin(t * 2 * TAU * .75 - .9);
      const pivot = V(WOMAN.x + .3, 1.6, WOMAN.z + .12), R = .66, th = .55 + sw * .42;
      const hand = pivot.clone().add(V(Math.sin(th) * R, Math.cos(th) * R, .05));
      dyn.arm.set(1, hand, { sag: .01 });
      const sh = dyn.shirt; sh.visible = true; sh.position.copy(hand);
      sh.rotation.set(0, Math.atan2(cam.position.x - hand.x, cam.position.z - hand.z), -(.55 + swLag * .55) * 1.5);
      waveShirt(sh, t, 1.1); dyn.shirtPos = sh.localToWorld(V(0, -.4, 0));
      Wm.draw({ expr: 'grin', look: .35, lookY: .5, armL: [30, 18], noArmR: true, mouth: 0, hairT: t * 3, lit: -1, blink: bl(3, A('dog?')), rim: { color: '#fff2d0', a: .3 } });
    } else {
      dyn.arm.hide(); dyn.shirt.visible = false;
      Wm.draw({ expr: 'smug', look: .4, lookY: 0, armL: [24, 10], armR: [150, -30], mouth: 0, hairT: t, lit: -1, blink: bl(4, A('tested')) });
    }
    Wm.castFrom(dyn.sun.position);
  } else { Wm.hide(); dyn.arm.hide(); dyn.shirt.visible = false; }
  for (let i = 0; i < dyn.stink.length; i++) {
    const m = dyn.stink[i], ph = ((t * .9 + i / dyn.stink.length) % 1), born = Math.floor(t * .9 + i / dyn.stink.length);
    if (!m.userData.b || m.userData.b !== born) { m.userData.b = born; m.userData.o = (dyn.shirtPos || V()).clone(); m.userData.d = V(Math.cos(i * 2.39) * .6, .5, Math.sin(i * 2.39) * .4); }
    m.position.copy(m.userData.o).addScaledVector(m.userData.d, ph * 1.4);
    m.scale.set(.7 + ph * .9, 1 + ph * 1.2, 1); m.material.opacity = Math.sin(ph * Math.PI) * .8 * dyn.stinkOn; m.lookAt(cam.position); m.visible = dyn.stinkOn > 0;
  }
  dyn.puffs.update(t);
  // ---- the crew (the test): camera on the shoulder, red light blinking
  const Cr = cast.crew;
  if (crewOn) { Cr.show(); Cr.place(CREW.x, CREW.y, CREW.z, cam); Cr.draw({ expr: t < A('waved') ? 'focused' : 'surprised', look: .6, lookY: -.1, armL: [70, 30], noArmR: true, mouth: 0, lit: -1, blink: bl(7, A('waved')) });
    Cr.castFrom(dyn.sun.position); dyn.cam3.visible = true;
    const shR = Cr.shoulder(1), yaw = Math.PI / 2 - .3;   // side-on to us: body, lens and light all read
    const ry = Cr.mesh.rotation.y, out = V(Math.cos(ry), 0, -Math.sin(ry));
    dyn.cam3.position.copy(shR).addScaledVector(out, .2).add(V(0, .1, .12)); dyn.cam3.scale.setScalar(1.25);   // on the shoulder, beside the head (not over the face) dyn.cam3.rotation.y = yaw;           // resting on the shoulder
    dyn.cam3.updateMatrixWorld(true); dyn.crewArm.set(1, dyn.cam3.localToWorld(V(-.11, -.03, .17)), { sag: .12 });   // his hand round the lens, on our side of the camera   // hand on the grip under the front
    dyn.rec.visible = (t * 2 % 1) < .6; }
  else { Cr.hide(); dyn.cam3.visible = false; dyn.crewArm.hide(); }
  // ---- the partner: walks in at 5:00, walks out in the morning
  const Pt = cast.partner;
  const inK = ramp(t, T('her', 2) - .1, T('walks') + .3), outK = ramp(t, T('When') + .1, T('leave') + .6);
  const pIn = t > T('her', 2) - .3 && t < T('How') + .2, pOut = t > T('When') - .1 && t < T('leave') + .7;
  const doorOpen = Math.max(ramp(t, T('her', 2) - .5, T('her', 2) - .1) * (1 - ramp(t, T('walks') + .4, T('in') + .6)), ramp(t, T('leave'), T('leave') + .3) * (1 - ramp(t, T('your') + .1, T('scent'))));
  dyn.door.rotation.y = doorOpen * 1.78;
  if (pIn || pOut) {
    const from = V(2.55, 0, -1.9), to = V(1.95, 0, -.15), p = pIn ? from.clone().lerp(to, inK) : to.clone().lerp(from, outK);
    Pt.show(); Pt.place(p.x, p.y, p.z, cam);
    Pt.draw({ expr: pIn ? 'smile' : 'neutral', look: pIn ? -.5 : .3, lookY: -.3, armL: [24, 10], armR: pIn ? [150, -30] : [24, -10], mouth: 0, bob: Math.abs(Math.sin(t * 9)) * ((pIn ? inK < 1 : outK < 1) ? 1 : 0), lit: -1, blink: bl(9, A('walks')) });
    Pt.castFrom(dyn.sun.position);
  } else Pt.hide();
  // ---- the room's scent: fills when he leaves, fades through the day, floods back when the shirt is waved
  const fade = ramp(t, T('fades') - .1, T('Faint') + .2), refill = ramp(t, T('waved'), T('room') + .2);
  dyn.scentOn = t < T('When') ? 0 : Math.max(0, (1 - .9 * fade) * (t < T('So') ? 1 : 0) + refill * (t > T('So') ? 1 : 0)) * (t > T('Four', 2) + .2 ? .9 : 1);
  if (t > T('Four', 2) + .2) dyn.scentOn = .9;
  dyn.scent.update(t);
  // ---- the dog
  const Dg = dyn.dog;
  const onRug = (t > T('Every') - .2 && t < T('jumps')) || (t > T('fades') - .2 && t < T('almost')) || t > T('Four', 2) - .25;
  const jumpK = ramp(t, T('jumps'), T('jumps') + .45), jump2 = ramp(t, T('almost'), T('almost') + .45);
  let dp = DOG.clone(), pose = 'sit';
  if (onRug) { dp = RUGDOG.clone(); pose = 'lie'; }
  else if (t > T('jumps') && t < T('jumps') + .45) { dp = RUGDOG.clone().lerp(DOG, jumpK); dp.y += Math.sin(jumpK * Math.PI) * .45; }
  else if (t > T('almost') && t < T('almost') + .45) { dp = RUGDOG.clone().lerp(DOG, jump2); dp.y += Math.sin(jump2 * Math.PI) * .45; }
  // the card's paws sit .04 (sitting) / .02 (lying) above its base: sink them a hair into the cushion or the rug
  Dg.place(dp.x, dp.y - (pose === 'lie' ? .02 : .045), dp.z, cam);
  {                                   // a soft contact shadow under the dog, on the seat or the rug; fades while it jumps
    const floorY = pose === 'lie' || dp.y < .3 ? .008 : DOG.y + .004, lift = Math.max(0, dp.y - (pose === 'lie' ? 0 : DOG.y));
    const sh = dyn.dogShadow; sh.position.set(dp.x + (pose === 'lie' ? -.05 : 0), floorY, dp.z + .03); sh.scale.set(pose === 'lie' ? 1.5 : 1, 1, 1);
    sh.material.opacity = .55 * Math.max(0, 1 - lift * 2.5); sh.visible = Dg.mesh.visible !== false;
  }
  let d;
  if (hook) d = { ears: .75 + .25 * Math.sin(t * 7), flutter: t, eyes: 'wide', mouth: 'o', lean: .6 + .2 * Math.sin(t * 7) };
  else if (t < T('Every') - .2) d = { ears: .1, eyes: 'normal', mouth: 'smile', gx: .8, gy: -.8, tail: 0 };
  else if (pose === 'lie' && t < T('jumps')) d = { pose, oneEye: t > T('four') - .3, breathe: t, tail: t * .3 };
  else if (t < T('her', 2)) d = { ears: .15, eyes: 'normal', mouth: 'smile', gx: 1, gy: 0, tail: t * .4 };
  else if (t < T('How')) d = { ears: .3, eyes: t < A('walks') ? 'normal' : 'happy', mouth: 'tongue', gx: 1, tail: t * 2.2 };
  else if (t < T('smell') - .1) d = { ears: .1, eyes: 'normal', mouth: 'smile', gx: -.3, headX: -10, tail: t * .5 };
  else if (t < T('fades') - .2) d = { ears: .1, eyes: 'normal', mouth: 'smile', sniff: t, headY: -12, gy: -.6, tail: t * .5 };
  else if (pose === 'lie') d = { pose, oneEye: t > T('hourglass') - .2 && t < T('almost') + .1, breathe: t, tail: t * .2, smile: t > T('Four', 2) && t > T('nose') - .1 };
  else if (t < T('TV') - .3) d = { ears: .35, eyes: 'happy', mouth: 'tongue', gx: 1, tail: t * 2.2 };
  else d = { ears: .3 + .4 * dyn.stinkOn * (.75 + .25 * Math.sin(t * 7)), flutter: t, eyes: dyn.stinkOn ? 'wide' : 'normal', mouth: dyn.stinkOn ? 'o' : 'smile', lean: .4 * dyn.stinkOn, gx: -.6, tail: t * .5 };
  if (pose === 'lie' && t > T('Four', 2) - .25) d = { pose, oneEye: t > T('nose') - .1, breathe: t, smile: t > T('human') - .1, tail: 0 };
  Dg.draw(d); Dg.caster.rotation.y = Math.atan2(dyn.sun.position.x - dp.x, dyn.sun.position.z - dp.z);
  // ---- the hourglass over the dog (from "resetting his clock" to the end; hidden during the 4:40 routine and the partner)
  const hgOn = (t > T("She's") && t < T('Every') - .2) || (t > T('dog', 3) - .3 && t < T('TV') - .3) || (t > T('lunchtime') && t < T('never') - .3);
  const level = t < T('Every') ? 1 : t < T('TV') ? 1 - ramp(t, T('fades') - .1, T('Faint') + .2) * .96 : t < T('Four', 2) ? .04 + .96 * refill : 1;
  dyn.hg.mesh.visible = hgOn;
  if (hgOn) {
    const top = pose === 'lie' ? dp.clone().add(V(-.2, .62, .05)) : dp.clone().add(V(0, .98, .05));
    const pop = Math.min(1, ramp(t, T("She's"), T("She's") + .3) + (t > T('dog', 3) - .3 ? 1 : 0));
    dyn.hg.mesh.position.copy(top).add(V(0, Math.sin(t * 2) * .02, 0)); dyn.hg.mesh.lookAt(cam.position); dyn.hg.mesh.scale.setScalar(.4 + .6 * pop);
    dyn.hg.draw(level, t > T('fades') - .1 && t < T('Faint') + .2);
  }
  dyn.pic.rotation.z = hook ? -.22 * ramp(t, .2, .5) + Math.sin(t * 11) * .03 * ramp(t, .2, .5) : -.22;
  // ---- look
  return { focus: cam.position.distanceTo(V(dp.x, dp.y + .4, dp.z)), coc: 1.1, range: 4, sat: 1.12 - .06 * warm, lift: [.1, .09, .11], gamma: .8, bloom: .8, bloomAt: 1.0,
    vignette: .1, contrast: 1.05, blur: s.moving > .15 ? 14 : 0, tint: [1, 1 - .01 * warm, 1 - .02 * warm + .03 * morn] };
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
  big('4:40 PM', win(T('four') - .05, T('Twenty') - .1), '#ffe45c', h * .16);
  big('+20 MIN', win(T('Twenty') - .05, T('How') - .2), '#9fe0ff', h * .16);
  big('12:00 PM', win(T('lunchtime') - .05, T('Four', 2) - .2), '#ffffff', h * .16, 'THE TV TEST');
  big('4:40 PM', win(T('Four', 2) - .05, T('nose') - .2), '#ffe45c', h * .16, 'NOTHING');
  // "not the car": a little car with a red cross over it
  const ca = win(T('Not') - .05, T('smell') - .3);
  if (ca > .01) {
    g.save(); g.globalAlpha = Math.min(1, ca * 1.5); g.translate(w * .46, h * .2); g.scale(w / 1080, w / 1080); g.lineJoin = 'round';
    g.save(); g.shadowColor = 'rgba(42,26,44,.55)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.drawImage(dyn.carImg, -300, -175, 600, 312); g.restore();
    const xk = ramp(t, T('Not') + .3, T('car') + .1);          // the cross comes in after the car is seen
    if (xk > 0) { g.globalAlpha *= .9; g.lineCap = 'round';
      for (const [col, lw] of [['#ffffff', 22], ['#e8402e', 12]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-200, -130); g.lineTo(-200 + 400 * xk, -130 + 250 * xk); if (xk > .5) { const k2 = (xk - .5) * 2; g.moveTo(200, -130); g.lineTo(200 - 400 * k2, -130 + 250 * k2); } g.stroke(); } }
    g.restore();
  }
}
