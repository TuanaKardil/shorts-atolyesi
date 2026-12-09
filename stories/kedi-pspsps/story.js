// Why do cats come to "pspsps"? (ELI5 E21, 9 Dec 2026). Script: only what the Reddit thread says (rule, 8 Dec):
// pspsps is wideband noise that cuts through other sounds and is easy to locate, like the broadband ("shh, shh")
// truck reversing alarms that replaced beeps; kici kici and kissing sounds are the same kind of noise; then the cat
// learns that the sound comes before food or pets; "her cat's love language is smoked salmon".
// Hook (Abdullah, 9 Dec): the first 1.5 s are ONLY cats running, from under the sofa, out of a box, out of their bed.
import * as THREE from 'three';
import { flat, rng, carpetTex } from '/engine/src/paint.js';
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
function sitOn(o, [x, y, zBack]) {       // world coordinates; the parent's matrix first (E15)
  o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3());
  o.position.x += x - c.x; o.position.y += y - b.min.y; if (zBack !== undefined) o.position.z += zBack - b.min.z;
}
function settle(o, surf) {             // down onto the real surface under it (E04)
  o.updateWorldMatrix(true, true); surf.updateWorldMatrix(true, true);
  const b = new THREE.Box3().setFromObject(o), rc = new THREE.Raycaster(); let y = -1e9;
  for (const [fx, fz] of [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]]) {
    rc.set(new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * fx, b.min.y + .25, b.min.z + (b.max.z - b.min.z) * fz), new THREE.Vector3(0, -1, 0));
    const hit = rc.intersectObject(surf, true)[0]; if (hit) y = Math.max(y, hit.point.y);
  }
  if (y > -1e8) o.position.y += y - b.min.y;
}
function phMat(name, files, rep, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, ...opts });
  for (const [k, f] of Object.entries(files)) { const t = texL.load(`${PH}${name}/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (k === 'map') t.colorSpace = THREE.SRGBColorSpace; m[k] = t; }
  return m;
}

export const NAME = 'kedi-pspsps';
export const FPS = 30;
export let DUR = 34;
export const CUES = [];
export const KANAL = 'valuable-minds';
export const QUALITY = { msaa: 4, ao: { strength: .7, radius: .3 }, fxaa: true };

const FONT = '"Lilita One", "Arial Black", sans-serif';
const S = smoother, ramp = (t, a, b) => S((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
let W; const cast = {}, dyn = {};
const WOMAN = V(0, 0, .55), BOWL = V(.9, 0, 1.0);
function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// ------------------------------------------------------------------ THE CATS: cards in the egg-head style (plum outline, soft shading), like E12's dog
class Cat {
  constructor(scene, look, { height = .46 } = {}) {
    this.L = look; this.c = document.createElement('canvas'); this.c.width = 512; this.c.height = 512; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.size = height / .78;
    const geo = new THREE.PlaneGeometry(this.size, this.size); geo.translate(0, this.size / 2 - this.size * .03, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: .02, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.layers.set(1); scene.add(this.mesh);
    this.caster = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: .5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.caster.castShadow = true; (scene.userData.shadowOnly ||= []).push(this.caster); scene.add(this.caster);
    // contact shadow: a soft dark ellipse on the floor, always under the cat (rule: "temas gölgesi illa olsun")
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(20,10,30,.55)'); r.addColorStop(1, 'rgba(20,10,30,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; scene.add(this.shadow);
  }
  place(x, y, z, cam, { flip = false, lift = 0 } = {}) {
    this.mesh.position.set(x, y + lift, z); this.mesh.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); this.mesh.scale.x = flip ? -1 : 1;
    this.caster.position.copy(this.mesh.position); this.caster.rotation.copy(this.mesh.rotation); this.caster.scale.copy(this.mesh.scale);
    this.shadow.position.set(x, y + .004, z); const s = this.size * (this.pose === 'run' ? .62 : .42) * (1 - Math.min(.6, lift * 2)); this.shadow.scale.set(s, s * .55, 1);
    this.shadow.material.opacity = 1 - Math.min(.7, lift * 2);
  }
  show(v = true) { this.mesh.visible = this.caster.visible = this.shadow.visible = v; }
  fur(g, x0, y0, x1, y1) { const L = this.L, gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, shade(L.fur, 1.1)); gr.addColorStop(1, shade(L.fur, .82)); return gr; }
  stripes(g, cx, cy, w, h, n, vertical) {           // tabby stripes / calico patches, clipped to the last path
    const L = this.L; if (!L.mark) return; g.save(); g.clip(); g.fillStyle = L.mark;
    if (L.pattern === 'tabby') for (let i = 0; i < n; i++) { const p = -w / 2 + (i + .5) * w / n; g.beginPath(); if (vertical) g.ellipse(cx + p, cy, w / n * .22, h * .6, 0, 0, TAU); else g.ellipse(cx, cy + p * h / w, w * .6, h / n * .22, 0, 0, TAU); g.fill(); }
    if (L.pattern === 'patch') { g.beginPath(); g.ellipse(cx - w * .2, cy - h * .1, w * .28, h * .32, .4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx + w * .25, cy + h * .15, w * .2, h * .25, -.3, 0, TAU); g.fill(); }
    g.restore();
  }
  // p: { pose 'run'|'sit'|'eat', phase (gallop), ears (-1 left .. 1 right turned to a sound), perk, eyes 'wide'|'happy'|'heart'|'normal', gy, mouth 'o'|'meow' }
  draw(p = {}) {
    const g = this.g, L = this.L; this.pose = p.pose || 'sit'; g.clearRect(0, 0, 512, 512); g.save(); g.translate(256, 0);
    const OUT = 9; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = PLUM; g.lineWidth = OUT;
    if (this.pose === 'run') {
      const ph = (p.phase || 0) * TAU, bob = Math.abs(Math.sin(ph)) * 14;
      // tail streaming back
      g.save(); g.translate(-150, 300 - bob); g.rotate(-.5 + Math.sin(ph * .5) * .2); g.fillStyle = L.fur; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(-70, -60, -120, -130); g.quadraticCurveTo(-110, -150, -95, -132); g.quadraticCurveTo(-55, -70, 8, 14); g.closePath(); g.fill(); g.stroke(); g.restore();
      // legs: a gallop, front and back pairs out of phase
      for (const [x, o] of [[-110, 0], [-80, .5], [95, .25], [125, .75]]) {
        const a = Math.sin(ph + o * TAU) * .7; g.save(); g.translate(x, 330 - bob); g.rotate(a); g.fillStyle = shade(L.fur, .92); g.beginPath(); g.roundRect(-16, 0, 32, 120, 16); g.fill(); g.stroke(); g.fillStyle = L.paw || shade(L.fur, 1.15); g.beginPath(); g.ellipse(4, 118, 22, 13, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
      }
      // body: a long stretched bean
      g.fillStyle = this.fur(g, 0, 240, 0, 400); g.beginPath(); g.ellipse(0, 320 - bob, 165, 78, -.05, 0, TAU); g.fill(); this.stripes(g, 0, 320 - bob, 300, 150, 6, true); g.beginPath(); g.ellipse(0, 320 - bob, 165, 78, -.05, 0, TAU); g.stroke();
      if (L.belly) { g.fillStyle = L.belly; g.beginPath(); g.ellipse(30, 360 - bob, 110, 34, 0, 0, TAU); g.fill(); }
      // head, looking ahead (+x), ears back in the wind
      const hx = 170, hy = 250 - bob;
      g.fillStyle = L.fur; for (const [dx, r] of [[-35, -.5], [25, -.2]]) { g.save(); g.translate(hx + dx, hy - 60); g.rotate(r); g.beginPath(); g.moveTo(-28, 10); g.lineTo(0, -62); g.lineTo(28, 10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = L.ear || '#f2a0a8'; g.beginPath(); g.moveTo(-14, 4); g.lineTo(0, -38); g.lineTo(14, 4); g.closePath(); g.fill(); g.fillStyle = L.fur; g.restore(); }
      g.fillStyle = this.fur(g, hx, hy - 90, hx, hy + 90); g.beginPath(); g.ellipse(hx, hy, 92, 82, 0, 0, TAU); g.fill(); this.stripes(g, hx, hy - 30, 150, 60, 3, true); g.beginPath(); g.ellipse(hx, hy, 92, 82, 0, 0, TAU); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(hx + 38, hy - 12, 24, 28, 0, 0, TAU); g.fill(); g.lineWidth = 6; g.stroke();
      g.fillStyle = L.eye || '#2a1a2c'; g.beginPath(); g.arc(hx + 46, hy - 10, 12, 0, TAU); g.fill();
      g.fillStyle = '#e8708a'; g.beginPath(); g.moveTo(hx + 82, hy + 18); g.lineTo(hx + 96, hy + 12); g.lineTo(hx + 92, hy + 28); g.closePath(); g.fill();
      g.lineWidth = 4; g.strokeStyle = 'rgba(60,40,60,.7)'; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(hx + 70, hy + 30 + k * 8); g.lineTo(hx + 140, hy + 24 + k * 16); g.stroke(); }
      if (p.mouth === 'meow') { g.fillStyle = '#6a2a3a'; g.strokeStyle = PLUM; g.lineWidth = 6; g.beginPath(); g.ellipse(hx + 70, hy + 46, 14, 16, 0, 0, TAU); g.fill(); g.stroke(); }
      g.restore(); this.tex.needsUpdate = true; return;
    }
    // ---- sitting, facing us (or 'eat': head down into the bowl)
    const eat = this.pose === 'eat', hy = eat ? 330 + Math.sin((p.phase || 0) * 20) * 6 : 190, hx = 0;
    const tail = Math.sin((p.phase || 0) * 3) * .25;
    g.save(); g.translate(90, 470); g.rotate(-.2 + tail); g.fillStyle = L.fur; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(90, -10, 110, -110); g.quadraticCurveTo(118, -140, 96, -128); g.quadraticCurveTo(80, -40, -10, 14); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.fillStyle = this.fur(g, -120, 0, 120, 0); g.beginPath(); g.moveTo(-110, 490); g.bezierCurveTo(-140, 380, -90, 270, 0, 262); g.bezierCurveTo(90, 270, 140, 380, 110, 490); g.closePath(); g.fill(); this.stripes(g, 0, 380, 230, 230, 5, false);
    g.beginPath(); g.moveTo(-110, 490); g.bezierCurveTo(-140, 380, -90, 270, 0, 262); g.bezierCurveTo(90, 270, 140, 380, 110, 490); g.closePath(); g.stroke();
    if (L.belly) { g.fillStyle = L.belly; g.beginPath(); g.ellipse(0, 400, 50, 85, 0, 0, TAU); g.fill(); }
    for (const s of [-1, 1]) { g.fillStyle = L.paw || shade(L.fur, 1.15); g.beginPath(); g.ellipse(s * 40, 488, 34, 18, 0, 0, TAU); g.fill(); g.stroke(); }
    // ears: turn toward a sound (p.ears), perk up (p.perk)
    const et = (p.ears || 0) * .55, pk = p.perk || 0;
    for (const s of [-1, 1]) {
      g.save(); g.translate(hx + s * 62, hy - 70 - pk * 8); g.rotate(s * (.32 - pk * .12) + et); g.fillStyle = L.fur; g.beginPath(); g.moveTo(-34, 14); g.lineTo(0, -70 - pk * 12); g.lineTo(34, 14); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = L.ear || '#f2a0a8'; g.beginPath(); g.moveTo(-17, 6); g.lineTo(0, -42 - pk * 8); g.lineTo(17, 6); g.closePath(); g.fill(); g.restore();
    }
    g.fillStyle = this.fur(g, hx, hy - 100, hx, hy + 100); g.beginPath(); g.ellipse(hx, hy, 112, 98, 0, 0, TAU); g.fill(); this.stripes(g, hx, hy - 40, 180, 70, 3, true);
    g.beginPath(); g.ellipse(hx, hy, 112, 98, 0, 0, TAU); g.stroke();
    if (L.muzzle) { g.fillStyle = L.muzzle; g.beginPath(); g.ellipse(hx, hy + 38, 52, 36, 0, 0, TAU); g.fill(); }
    if (!eat) {
      const gy = (p.gy || 0) * 8;
      for (const s of [-1, 1]) {
        const ex = hx + s * 44, ey = hy - 12;
        if (p.eyes === 'happy') { g.lineWidth = 8; g.beginPath(); g.arc(ex, ey + 6, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
        if (p.eyes === 'heart') { g.fillStyle = '#ff4f7a'; g.beginPath(); g.moveTo(ex, ey + 18); g.bezierCurveTo(ex - 34, ey - 6, ex - 14, ey - 30, ex, ey - 12); g.bezierCurveTo(ex + 14, ey - 30, ex + 34, ey - 6, ex, ey + 18); g.fill(); g.lineWidth = 5; g.stroke(); continue; }
        const r = p.eyes === 'wide' ? 30 : 25;
        g.fillStyle = L.iris || '#9fd35a'; g.beginPath(); g.ellipse(ex, ey, r, r * (1 - (p.blink || 0) * .9), 0, 0, TAU); g.fill(); g.lineWidth = 6; g.stroke();
        if ((p.blink || 0) < .6) { g.fillStyle = '#1a1020'; g.beginPath(); g.ellipse(ex + s * 2, ey + gy, p.eyes === 'wide' ? 12 : 7, r * .8, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 7, ey - 9 + gy, 5, 0, TAU); g.fill(); }
      }
      g.fillStyle = '#e8708a'; g.beginPath(); g.moveTo(hx - 12, hy + 22); g.lineTo(hx + 12, hy + 22); g.lineTo(hx, hy + 36); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(hx, hy + 36); g.lineTo(hx, hy + 46);
      if (p.mouth === 'meow' || p.mouth === 'o') { g.stroke(); g.fillStyle = '#6a2a3a'; g.beginPath(); g.ellipse(hx, hy + 60, 16, p.mouth === 'meow' ? 18 : 10, 0, 0, TAU); g.fill(); g.stroke(); }
      else { g.moveTo(hx - 22, hy + 54); g.quadraticCurveTo(hx - 10, hy + 62, hx, hy + 46); g.quadraticCurveTo(hx + 10, hy + 62, hx + 22, hy + 54); g.stroke(); }
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(60,40,60,.75)'; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(hx + s * 40, hy + 40 + k * 8); g.lineTo(hx + s * 120, hy + 32 + k * 16); g.stroke(); }
    }
    g.restore(); this.tex.needsUpdate = true;
  }
}
const CATS = {
  tabby: { fur: '#f0973e', mark: '#c4651e', pattern: 'tabby', belly: '#fbe0bf', muzzle: '#fbe8cf', iris: '#a6d652', paw: '#fbe0bf' },
  black: { fur: '#2b2a35', eye: '#2a1a2c', iris: '#f3d23c', ear: '#7a5a6a', paw: '#3a3846' },
  grey: { fur: '#9aa3b3', mark: '#727c8e', pattern: 'tabby', belly: '#dfe4ec', muzzle: '#e8ecf2', iris: '#6fc3e6', paw: '#e8ecf2' },
  calico: { fur: '#fbf4ea', mark: '#d9883e', pattern: 'patch', iris: '#e0a63c', belly: '#ffffff', paw: '#ffffff' },
};

// ------------------------------------------------------------------ THE LIVING ROOM (roomy, rich blue walls, warm sun)
async function room(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), phMat('laminate_floor_02', { map: 'laminate_floor_02_diff_1k.jpg', normalMap: 'laminate_floor_02_nor_gl_1k.jpg', roughnessMap: 'laminate_floor_02_rough_1k.jpg' }, [6, 5], { color: '#ead2b4' }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = .5; floor.receiveShadow = true; g.add(floor);
  const wm = phMat('plastered_wall_04', { normalMap: 'plastered_wall_04_nor_gl_1k.jpg' }, [4, 2], { color: '#3f63b8' }), wm2 = wm.clone(); wm2.color.set('#5577c9');
  // back wall with a window opening (x .6 .. 2.8, y .9 .. 2.6)
  g.add(box(6.1, 4, .1, wm, -2.45, 2, -4.2), box(2.7, 4, .1, wm, 4.15, 2, -4.2), box(2.2, .9, .1, wm, 1.7, .45, -4.2), box(2.2, 1.4, .1, wm, 1.7, 3.3, -4.2));
  g.add(box(.1, 4, 12, wm2, -5.5, 2, .5), box(.1, 4, 12, wm2, 5.5, 2, .5));
  const ceil = box(14, .1, 12, flat('#f3efe8'), 0, 4, .5); ceil.castShadow = false; g.add(ceil);
  g.add(box(14, .14, .04, flat('#f4f1ea'), 0, .07, -4.13), box(14, .06, .05, flat('#f4f1ea'), 0, 1.0, -4.13));   // skirting + a chair rail
  const garden = canvasTex(512, 384, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7cc4ff'); gr.addColorStop(.6, '#d6f0ff'); gr.addColorStop(1, '#bfe7a0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const R = rng(5); for (let i = 0; i < 9; i++) { const x = R() * w, r = 40 + R() * 60; c.fillStyle = ['#4f9a4a', '#5fae50', '#3e8a44'][i % 3]; c.beginPath(); c.arc(x, h * .72 - R() * 40, r, 0, TAU); c.fill(); }
    c.fillStyle = '#8fd06a'; c.fillRect(0, h * .82, w, h * .18); c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const x = 60 + i * 170, y = 50 + i * 20; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.arc(x + 30, y + 6, 22, 0, TAU); c.arc(x - 28, y + 8, 18, 0, TAU); c.fill(); } });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), new THREE.MeshBasicMaterial({ map: garden })); win.position.set(1.7, 1.75, -4.28); g.add(win);
  for (const [w_, h_, x, y] of [[2.36, .09, 1.7, 2.62], [2.36, .09, 1.7, .9], [.09, 1.8, .56, 1.75], [.09, 1.8, 2.84, 1.75], [.05, 1.7, 1.7, 1.75], [2.2, .05, 1.7, 1.75]]) g.add(box(w_, h_, .09, flat('#f6f3ec'), x, y, -4.18));
  g.add(box(2.5, .05, .22, flat('#f6f3ec'), 1.7, .88, -4.08));
  g.updateWorldMatrix(true, true);
  // the furniture: sofa, coffee table on a rug, side table with a plant, bookshelf, a tall plant, pictures, a lamp
  const sofa = await ph('sofa_03'); g.add(sofa); sitOn(sofa, [-2.1, 0, -4.12]);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.3), new THREE.MeshStandardMaterial({ map: carpetTex({ base: '#c9483e', band: '#f2c14e', rows: 3, seed: 4 }), roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-2.0, .004, -2.1); rug.receiveShadow = true; g.add(rug);
  const ct = await ph('modern_coffee_table_01', { ry: Math.PI / 2 }); g.add(ct); sitOn(ct, [-2.0, 0, -2.6]);
  const st = await ph('side_table_01'); g.add(st); sitOn(st, [-4.1, 0, -4.1]);
  const pl = await ph('potted_plant_02', { s: .9 }); g.add(pl); sitOn(pl, [-4.1, new THREE.Box3().setFromObject(st).max.y, -3.95]); settle(pl, st);
  const bk = await ph('wooden_bookshelf_worn'); g.add(bk); sitOn(bk, [4.3, 0, -4.12]);
  const big = await ph('potted_plant_01', { s: 1.25 }); g.add(big); sitOn(big, [-4.9, 0, -2.4]);
  for (const [n, x, y] of [['hanging_picture_frame_01', -2.7, 2.35], ['hanging_picture_frame_02', -1.4, 2.45]]) { const f = await ph(n); g.add(f); f.updateWorldMatrix(true, true); const fb = new THREE.Box3().setFromObject(f), fc = fb.getCenter(V()); f.position.x += x - fc.x; f.position.y += y - fc.y; f.position.z += -4.14 - fb.min.z; }
  const lamp = await ph('modern_ceiling_lamp_01', { s: 1.2, tint: '#f6e2b0' }); g.add(lamp); sitOn(lamp, [-2.0, 3.95 - .95 * 1.2, -2.3]);
  // where the cats come from: a cardboard box, a wicker bed; their food bowl
  dyn.box = await ph('cardboard_box_01', { s: 1.35, ry: .4 }); g.add(dyn.box); sitOn(dyn.box, [2.4, 0, -1.9]);
  const bed = await ph('wicker_basket_01', { s: 1.9, ry: -.3 }); g.add(bed); sitOn(bed, [-3.6, 0, -1.2]);
  dyn.bowl = await ph('wooden_bowl_01', { s: 1.2 }); g.add(dyn.bowl); sitOn(dyn.bowl, [BOWL.x, 0, BOWL.z - .2]);
  const food = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a8642e', roughness: .8 }));
  const bb = new THREE.Box3().setFromObject(dyn.bowl); food.scale.y = .35; food.position.set(BOWL.x, bb.max.y - .04, BOWL.z); food.visible = false; g.add(food); dyn.food = food;
  // the plate of smoked salmon (a real carved plate; the fillet itself: a rounded slab with fat stripes)
  dyn.plate = await ph('carved_wooden_plate', { s: 1.8 }); scene.add(dyn.plate);
  const salT = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ff8a5c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,235,220,.85)'; c.lineWidth = 6; for (let x = -40; x < w; x += 30) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 20, h / 2, x, h); c.stroke(); } });
  dyn.salmon = new THREE.Mesh(new RoundedBoxGeometry(.3, .045, .15, 3, .02), new THREE.MeshStandardMaterial({ map: salT, roughness: .35 })); scene.add(dyn.salmon);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); win.castShadow = false; floor.castShadow = false; rug.castShadow = false;
}

export const LOOK = {
  woman: { cloth: '#f2b33d', clothDark: '#c98a1e', height: 1.68, headW: 262, headH: 250, longHair: '#5a2f1f', hair: '#5a2f1f', lashes: true, lips: true, collar: true },
};
// the cats' runs: start (mid-run, off to the side) -> where they sit around her
const RUNS = [
  { k: 'tabby', from: V(-2.6, 0, -2.9), to: V(-.62, 0, 1.05), t0: -.55, dur: 1.9, flipAfter: false },   // out from under the sofa
  { k: 'black', from: V(2.4, 0, -1.4), to: V(.68, 0, 1.0), t0: -.15, dur: 1.6, jump: true },              // out of the box
  { k: 'grey', from: V(-3.5, 0, -1.0), to: V(-.25, 0, 1.45), t0: -.35, dur: 1.9 },                       // out of its bed
  { k: 'calico', from: V(4.6, 0, .6), to: V(.32, 0, 1.55), t0: .05, dur: 1.7 },                          // from the hall
];

export async function setup(ctx) {
  W = wordTimes(ctx.words); const T = W; const { scene } = ctx;
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.9) * FPS) / FPS;
  scene.background = new THREE.Color('#cfe4f6');
  await room(scene);
  const pm = new THREE.PMREMGenerator(ctx.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45;
  const sun = new THREE.DirectionalLight('#fff0d6', 2.3);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 30 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  sun.position.set(2.5, 6, 5); sun.target.position.set(0, 0, -1); scene.add(sun, sun.target); dyn.sun = sun;
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#d8b890', .9));
  const beam = new THREE.PointLight('#ffd9a0', 2.5, 7, 2); beam.position.set(1.7, 2.0, -3.5); scene.add(beam);   // warm light through the window
  cast.woman = new Toon(LOOK.woman, scene); dyn.arm = new Arm3D(scene, cast.woman);
  dyn.cats = RUNS.map(r => ({ ...r, cat: new Cat(scene, CATS[r.k]) }));
  // ---- camera
  const t = T;
  const keys = [
    { t: 0, pos: [.9, .32, 2.3], look: [-1.2, .3, -.6], fov: 54, roll: -3, creep: .8, drift: .03 },                     // cat level: the stampede
    { t: .7, dur: .35, move: 'whip', pos: [-1.5, .34, 2.4], look: [1.4, .32, -.3], fov: 54, roll: 2, creep: .8, drift: .03 },
    { t: t('woman') - .35, dur: .45, pos: [.5, 1.1, 3.7], look: [0, 1.0, .4], fov: 56, creep: .5, drift: .02 },            // up: the woman and her cats
    { t: t('Did') - .25, dur: .4, pos: [.6, 1.45, 2.15], look: [.05, 1.4, .55], fov: 44, creep: .7, drift: .02 },
    { t: t('Probably') - .2, dur: .4, pos: [-.2, .3, 2.2], look: [.0, .42, .9], fov: 52, roll: 3, creep: .7, drift: .015 },   // the cats look up
    { t: t('trick') - .25, dur: .15, pos: [.3, 1.42, 1.75], look: [0, 1.42, .55], fov: 40, creep: .9, drift: .015 },        // punch in
    { t: t('Pspsps', 2) - .3, dur: .45, move: 'whip', pos: [2.2, 1.25, 2.1], look: [-.4, 1.1, .3], fov: 54, creep: .6, drift: .02 },   // the noise goes out
    { t: t('cuts') - .2, dur: .4, pos: [-2.0, 1.0, 2.7], look: [.2, .9, .2], fov: 56, creep: .6, drift: .02 },
    { t: t('easy') - .25, dur: .4, pos: [1.3, .55, 3.0], look: [-.1, .35, 1.2], fov: 46, creep: .8, drift: .015 },          // ears turn to it
    { t: t('trucks') - .3, dur: .45, move: 'whip', pos: [-.4, 1.5, 3.2], look: [1.4, 1.6, -4], fov: 52, creep: .5, drift: .02 },   // out the window: trucks
    { t: t('English') - .25, dur: .4, pos: [-.9, 1.32, 2.3], look: [0, 1.35, .55], fov: 46, creep: .6, drift: .02 },
    { t: t('kissing') - .2, dur: .35, pos: [.8, 1.15, 2.4], look: [0, 1.2, .55], fov: 50, roll: -3, creep: .7, drift: .02 },
    { t: t('animal') - .25, dur: .4, pos: [-1.5, .5, 3.0], look: [.1, .3, 1.3], fov: 38, creep: .7, drift: .02 },
    { t: t('Then') - .3, dur: .45, move: 'whip', pos: [2.9, .85, 3.8], look: [-.4, .7, -1.2], fov: 62, creep: .5, drift: .03 },   // wide: to the bowl
    { t: t('food') - .35, dur: .4, pos: [2.5, 1.25, 3.4], look: [.5, .75, .8], fov: 52, creep: .7, drift: .02 },
    { t: t('pets') - .15, dur: .35, pos: [-1.6, .95, 3.1], look: [-.2, .7, 1.1], fov: 50, creep: .7, drift: .02 },
    { t: t('learns') - .1, dur: .15, pos: [-1.4, .9, 2.8], look: [-.2, .72, 1.1], fov: 44, creep: .8, drift: .015 },
    { t: t('One') - .3, dur: .45, move: 'whip', pos: [.6, 1.2, 3.0], look: [.05, 1.15, .55], fov: 52, creep: .5, drift: .02 },
    { t: t('salmon') - .2, dur: 1.6, pos: [.35, 1.25, 2.4], look: [.05, 1.2, .55], fov: 48, creep: .3, drift: .02 },        // end on her
  ];
  for (const k of keys) if (k.dur) k.t += k.dur;
  dyn.cam = new CamPath(keys, { fps: FPS }); dyn.cam.kick(t('trick'), .5).kick(t('learns'), .5);
  // ---- sound: the stampede owns the first 1.5 s; music after it; lots of effects
  const cue = (tt, type, extra = {}) => CUES.push({ t: +Math.max(0, tt).toFixed(3), type, ...extra });
  const F = (tt, file, extra = {}) => cue(tt, 'file', { file, ...extra });
  cue(0, 'score', { name: 'file' }); cue(0, 'bedgap', { speech: 15, gap: -2, music: 18 }); cue(0, 'sfxlevel', { db: -9 }); cue(0, 'musiclevel', { db: -19 }); cue(0, 'sfxduck', { k: .35 });
  const MUS = 'muzik/ofis-komedisi-neseli-sinsi-final-36sn.wav', CATSF = 'kedi/kedi-kosusturma-miyav-1.wav', TRUCK = 'arac/kamyon-geri-vites-bip-ve-sss-1.wav';
  cue(1.3, 'musicfile', { file: MUS, dur: DUR - 1.3, gain: 1, fadein: .6, fade: 1.2 });
  F(0, CATSF, { dur: 2.2, gain: 1.9, fade: .3 }); cue(.0, 'whoosh', { gain: .4 }); cue(.55, 'boing', { gain: .4 }); cue(.75, 'whoosh', { gain: .4 });
  cue(t('trick'), 'ding', { gain: .45 }); cue(t('Pspsps', 2), 'rise', { gain: .3, dur: 1.4 });
  cue(t('cuts'), 'zap', { gain: .3 }); for (let k = 0; k < 4; k++) cue(t('easy') + .15 + k * .18, 'pop', { gain: .3 });
  F(t('backing') - .1, TRUCK, { dur: 2.2, gain: 1.0, fade: .3 });
  cue(t('People') + .1, 'pop', { gain: .4 }); cue(t('kici') + .05, 'boing', { gain: .3 }); cue(t('kissing'), 'pop', { gain: .4 });
  cue(t('animal'), 'ding', { gain: .35 }); cue(t('Then') - .3, 'whoosh', { gain: .45 }); F(t('Then') + .1, CATSF, { dur: 1.3, gain: .7, fade: .3 });
  cue(t('food'), 'ding', { gain: .45 }); cue(t('pets') + .1, 'pop', { gain: .35 }); cue(t('learns'), 'stamp', { gain: .35 });
  cue(t('One') - .3, 'whoosh', { gain: .45 }); F(t('salmon') + .1, CATSF, { offset: 1.3, dur: .9, gain: 1.0, fade: .3 }); cue(t('salmon') + .3, 'pop', { gain: .35 });
}

// ------------------------------------------------------------------ PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx, T = W, s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1]; cam.up.set(0, 1, 0); cam.lookAt(s.look);
  if (s.roll) cam.rotateZ(s.roll * Math.PI / 180);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  // ---- the woman
  const Wm = cast.woman; if (t < 1.45) Wm.hide(); else Wm.show(); Wm.place(WOMAN.x, WOMAN.y, WOMAN.z, cam); Wm.castFrom(dyn.sun.position);
  dyn.mouth = Wm.toWorld(0, 205, .05); dyn.head = Wm.toWorld(0, 120, .05);
  const ps = (t > 0 && t < T('running') + .3) || (t > T('Pspsps', 2) - .1 && t < T('together') + .2) || (t > T('kici') - .1 && t < T('sounds') + .2);
  const feeding = t > T('food') - .6 && t < T('pets') - .1, petting = t > T('pets') - .15 && t < T('One') - .3, salmon = t > T('One') - .3;
  const shrug = ramp(t, T('Did') - .1, T('Did') + .3) * (1 - ramp(t, T('trick') - .2, T('trick')));
  let face = { expr: 'grin', look: 0, lookY: .3 };
  if (t < T('Did') - .1) face = { expr: 'grin', look: 0, lookY: .5 };
  else if (shrug > .1) face = { expr: 'worried', look: .3, lookY: 0 };
  else if (t < T('Pspsps', 2) - .1) face = { expr: ps ? 'focused' : 'smile', look: .1, lookY: 0 };
  else if (salmon) face = { expr: 'grin', look: .1, lookY: .6 };
  dyn.plate.visible = dyn.salmon.visible = salmon; dyn.food.visible = t > T('food') - .3;
  if (feeding) { const hand = BOWL.clone().add(V(-.1, 1.0 - .15 * ramp(t, T('food') - .6, T('food') - .2), -.1)); dyn.arm.set(1, hand, { sag: .05 }); }
  else if (petting) { const c = dyn.cats[2].cat.mesh.position, hand = c.clone().add(V(.02, .52 + Math.abs(Math.sin(t * 6)) * .03, .02)); dyn.arm.set(-1, hand, { sag: .05 }); }
  else if (salmon) { const hand = Wm.toWorld(95, 380, .45); dyn.arm.set(1, hand, { sag: .04 }); dyn.plate.position.copy(hand).add(V(0, .03, 0)); dyn.plate.rotation.set(0, 0, 0); dyn.salmon.position.copy(hand).add(V(0, .07, 0)); dyn.salmon.rotation.y = .3; }
  else dyn.arm.hide();
  const armsOut = (t > -1 && t < T('woman') - .1) ? 1 : 0;
  Wm.draw({ ...face, mouth: ps ? .35 : 0, armL: petting ? undefined : armsOut ? [55, 20] : [lerp(24, 70, shrug), lerp(10, -75, shrug)],
    armR: armsOut ? [55, 20] : [lerp(24, 70, shrug), lerp(10, -75, shrug)], noArmR: feeding || salmon, noArmL: petting, lit: -1, blink: bl(3, T('Did'), T('trick'), T('Then')), hairT: t });
  // ---- the cats
  const atBowl = t > T('Then') - .1;
  dyn.cats.forEach((c, i) => {
    const C = c.cat; C.show();
    let pos, pose = 'sit', flip = false, lift = 0, k = (t - c.t0) / c.dur;
    let target = c.to;
    if (atBowl && i < 2) {            // the tabby and the black cat run to the bowl
      const bt = T('Then') + .1 + i * .15, kk = Math.min(1, Math.max(0, (t - bt) / .9));
      const spot = BOWL.clone().add(V(i ? .28 : -.28, 0, .12));
      pos = c.to.clone().lerp(spot, S(kk)); pose = kk > 0 && kk < 1 ? 'run' : t > T('food') - .1 ? 'eat' : 'sit'; flip = (spot.x - c.to.x) < 0;
    } else if (k < 1) {
      const kk = Math.max(0, k); pos = c.from.clone().lerp(c.to, kk); pose = 'run'; flip = (c.to.x - c.from.x) < 0;
      if (c.jump) lift = Math.max(0, Math.sin(Math.min(1, kk / .3) * Math.PI)) * .35;
    } else pos = c.to.clone();
    // the run direction on screen decides the flip: compare in camera space
    if (pose === 'run') { const a = pos.clone().project(cam), b = (atBowl && i < 2 ? BOWL : c.to).clone().project(cam); flip = b.x < a.x; }
    C.place(pos.x, pos.y, pos.z, cam, { flip, lift });
    const listen = ramp(t, T('easy') - .1, T('easy') + .3) * (1 - ramp(t, T('trucks') - .3, T('trucks')));
    const perk = Math.max(listen, ramp(t, T('animal') - .1, T('animal') + .2) * (1 - ramp(t, T('Then') - .3, T('Then'))));
    const eyes = salmon ? 'heart' : petting && i === 2 ? 'happy' : perk > .3 ? 'wide' : 'normal';
    C.draw({ pose, phase: t * 3.2 + i * .37, ears: listen * (pos.x > WOMAN.x ? -1 : 1), perk, eyes, gy: -1, mouth: (t > 1.3 && t < 1.8 && i === 1) || (salmon && t > T('salmon') && i === 2) ? 'meow' : undefined, blink: bl(10 + i, 2) });
  });
  return { focus: cam.position.distanceTo(s.look), coc: 1.0, range: 4, sat: 1.18, lift: [.05, .05, .06], gamma: .9, bloom: .6, bloomAt: 1.0, vignette: .1, contrast: 1.05, blur: s.moving > .15 ? 14 : 0 };
}

// ------------------------------------------------------------------ 2D OVERLAYS (safe area x 8-84 %, y 10-64 %)
export function overlay(g, t, ctx) {
  const T = W, w = ctx.W, h = ctx.H;
  const win = (a, b) => ramp(t, a - .1, a + .12) * (1 - ramp(t, b, b + .15));
  const scr = v => { const p = v.clone().project(ctx.cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, p.z < 1]; };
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
  // ---- the pspsps noise: rings of many colours rolling out of her mouth (many sounds mixed), jittery like hiss
  const noiseOn = win(T('Pspsps', 2) - .1, T('trucks') - .35);
  if (noiseOn > .01 && dyn.mouth) {
    const [mx, my, vis] = scr(dyn.mouth);
    if (vis) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const cols = ['#ff5e7e', '#ffb84d', '#ffe85c', '#5cf08a', '#4fc3ff', '#b58bff'];
      for (let r = 0; r < 6; r++) { const age = ((t * 1.1 + r / 6) % 1), rad = w * (.04 + age * .5), a = (1 - age) * noiseOn;
        cols.forEach((c, j) => { g.strokeStyle = c; g.globalAlpha = a * .7; g.lineWidth = w * .006; g.beginPath();
          for (let k = 0; k <= 40; k++) { const th = -1.1 + k / 40 * 2.2, jit = Math.sin(k * 7.3 + t * 40 + j * 11 + r) * w * .008; const x = mx + Math.cos(th) * (rad + j * w * .006 + jit), y = my + Math.sin(th) * (rad + j * w * .006 + jit) * .8; k ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke(); }); }
      g.restore(); }
  }
  big('PSPSPS', win(T('Pspsps', 2) - .05, T('cuts') - .2), '#ffe85c', h * .14, 'MANY SOUNDS MIXED');
  big('CUTS THROUGH', win(T('cuts') - .05, T('easy') - .2), '#ffffff', h * .14, 'OTHER NOISE');
  // "easy to tell where it comes from": glowing arrows from each cat to her mouth
  const arr = win(T('easy') - .05, T('trucks') - .35);
  if (arr > .01 && dyn.mouth) { const [mx, my] = scr(dyn.mouth);
    dyn.cats.forEach((c, i) => { const p = c.cat.mesh.position.clone().add(V(0, .4, 0)), [x, y, vis] = scr(p); if (!vis) return;
      const k = Math.min(1, arr * 1.4), ex = lerp(x, mx, .55 * k), ey = lerp(y, my, .55 * k);
      g.save(); g.strokeStyle = '#7dffb0'; g.lineWidth = w * .01; g.shadowColor = '#3dff90'; g.shadowBlur = 16; g.globalAlpha = arr; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); const a = Math.atan2(ey - y, ex - x); g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - Math.cos(a - .5) * w * .035, ey - Math.sin(a - .5) * w * .035); g.moveTo(ex, ey); g.lineTo(ex - Math.cos(a + .5) * w * .035, ey - Math.sin(a + .5) * w * .035); g.stroke(); g.restore(); }); }
  big('EASY TO FIND', arr, '#7dffb0', h * .14, 'WHERE IT COMES FROM');
  // the trucks: a thin single-tone BEEP against a wide, many-colour SHH
  const tr = win(T('trucks') - .2, T('English') - .3);
  if (tr > .01) {
    g.save(); g.globalAlpha = Math.min(1, tr * 1.5);
    const panel = (y, label, wide, col) => {
      g.fillStyle = 'rgba(20,16,40,.72)'; g.beginPath(); g.roundRect(w * .1, y - h * .055, w * .74, h * .11, w * .03); g.fill();
      g.font = `400 ${w * .062}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = w * .012; g.strokeStyle = PLUM; g.strokeText(label, w * .13, y); g.fillStyle = col; g.fillText(label, w * .13, y);
      g.lineWidth = wide ? w * .005 : w * .008; const x0 = w * .45, x1 = w * .8;
      if (!wide) { g.strokeStyle = col; g.beginPath(); for (let x = x0; x <= x1; x += 2) { const yy = y + Math.sin((x - x0) * .25 + t * 20) * h * .02; x > x0 ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
      else { const cs = ['#ff5e7e', '#ffb84d', '#5cf08a', '#4fc3ff', '#b58bff']; cs.forEach((c, j) => { g.strokeStyle = c; g.globalAlpha = Math.min(1, tr * 1.5) * .8; g.beginPath(); for (let x = x0; x <= x1; x += 3) { const yy = y + (Math.sin(x * 1.7 + t * 60 + j * 5) * .6 + Math.sin(x * .9 - t * 37 + j) * .4) * h * .03; x > x0 ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }); g.globalAlpha = Math.min(1, tr * 1.5); }
    };
    const beepOn = t < T('instead') - .1 || (t > T('beep') - .1 && t < T('beep', 2) + .4);
    panel(h * .2, 'BEEP BEEP', false, beepOn ? '#ff6b5e' : '#ff6b5e');
    panel(h * .34, 'SHH SHH', true, '#7dffb0');
    const ck = ramp(t, T('shh') - .1, T('shh') + .3); if (ck > .01) { g.globalAlpha = ck; g.font = `400 ${w * .07}px ${FONT}`; g.fillStyle = '#7dffb0'; g.strokeStyle = PLUM; g.lineWidth = w * .012; g.strokeText('✓', w * .86, h * .34); g.fillText('✓', w * .86, h * .34); }
    g.restore();
  }
  // other languages: speech bubbles beside her head (never on the face)
  const bubbles = [['kici kici!', T('kici') - .05, -1], ['mwah mwah!', T('kissing') - .05, 1], ['pspsps!', T('People') - .05, 1]];
  if (dyn.head && t > T('People') - .2 && t < T('animal') - .2) { const [hx, hy, vis] = scr(dyn.head); if (vis) bubbles.forEach(([txt, t0, side], i) => {
    const a = ramp(t, t0, t0 + .2) * (1 - ramp(t, T('animal') - .45, T('animal') - .2)); if (a < .01) return; const x = hx + side * w * .27, y = hy - h * (.04 + i * .07), fs = w * .055;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(.7 + .3 * a, .7 + .3 * a); g.font = `400 ${fs}px ${FONT}`; const tw = g.measureText(txt).width;
    g.fillStyle = '#ffffff'; g.strokeStyle = PLUM; g.lineWidth = w * .008; g.beginPath(); g.roundRect(-tw / 2 - fs * .4, -fs * .75, tw + fs * .8, fs * 1.5, fs * .6); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-side * tw * .2, fs * .7); g.lineTo(-side * (tw * .2 + fs * .6), fs * 1.3); g.lineTo(-side * (tw * .2 - fs * .3), fs * .72); g.fill(); g.stroke();
    g.fillStyle = ['#e8557a', '#d13a6a', '#5a6fd6'][i]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 0); g.restore(); }); }
  big('EVERY ANIMAL', win(T('animal') - .05, T('Then') - .3), '#ffe85c', h * .14, 'WITH EARS NOTICES');
  // learning: PSPSPS -> FOOD / PETS = love, with hearts
  const ln = win(T('If') - .05, T('One') - .35);
  if (ln > .01) { g.save(); g.globalAlpha = Math.min(1, ln * 1.5); const y = h * .56, fs = w * .07; g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const item = (txt, x, col, k) => { if (k < .01) return; g.save(); g.globalAlpha *= k; g.translate(x, y); g.scale(.6 + .4 * k, .6 + .4 * k); g.lineWidth = fs * .25; g.strokeStyle = PLUM; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
    item('PSPSPS', w * .24, '#ffe85c', 1); item('→', w * .44, '#ffffff', ramp(t, T('comes', 2) - .1, T('comes', 2) + .2));
    item(t < T('pets') - .1 ? 'FOOD' : 'PETS', w * .62, '#ffb084', ramp(t, T('food') - .1, T('food') + .2)); item('= ♥', w * .82, '#ff5e8a', ramp(t, T('learns') - .1, T('learns') + .2)); g.restore(); }
  // floating hearts over the cats when they're fed, petted, or see the salmon
  const love = t > T('food') - .2 ? 1 : 0;
  if (love) dyn.cats.forEach((c, i) => { const [x, y, vis] = scr(c.cat.mesh.position.clone().add(V(0, .45, 0))); if (!vis) return; for (let k = 0; k < 2; k++) { const ph = ((t * .8 + i * .3 + k * .5) % 1), fs = w * .045 * (1 - ph * .4);
    g.save(); g.globalAlpha = 1 - ph; g.font = `400 ${fs}px ${FONT}`; g.fillStyle = '#ff4f7a'; g.strokeStyle = PLUM; g.lineWidth = w * .006; g.textAlign = 'center'; g.strokeText('♥', x + (k - .5) * w * .05, y - ph * h * .08); g.fillText('♥', x + (k - .5) * w * .05, y - ph * h * .08); g.restore(); } });
  big('LOVE LANGUAGE:', win(T('love') - .05, DUR), '#ff6b9a', h * .14, 'SMOKED SALMON');
}
