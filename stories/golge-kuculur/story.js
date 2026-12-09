// Why a shadow can shrink (ELI5 E01) — two headlights fill in each other's shadow; the dark core gets smaller.
// Source: r/explainlikeimfive "Why are shadows sometimes smaller than the objects?" (see kanallar/valuable-minds/hikayeler/eli5_hikayeleri_2026.md).
// One set (a living room at night, x ≈ 0). The light is real: headlights are SpotLights outside the window that cast the
// chandelier's shadow on the far wall. Two lights => two shadows that overlap; a far car => the two lights merge into one.
// Light moods: (1) warm lamp room, (2) dark room lit by headlights, (3) the flashlight at the end.
// Every visual event is pinned to a word: W('word', n).
import * as THREE from 'three';
import { woodTex, tileTex, painted, flat, rng, D, shade } from '/engine/src/paint.js';
import { Toon, Arm3D, PLUM, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { holedWall } from '/engine/src/vista.js';

export const NAME = 'golge-kuculur';
export const FPS = 30;
export let DUR = 32;
export const CUES = [];
export const KANAL = 'valuable-minds';

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const FONT = '"Lilita One", "Arial Black", sans-serif';

let C, W;
const cast = {}, dyn = {};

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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function rod(a, b, r, mat, seg = 10) {
  const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return m;
}
function plasterTex(base) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const R = rng(9);
    for (let i = 0; i < 260; i++) { g.fillStyle = shade(base, .95 + R() * .1); g.globalAlpha = .28; g.beginPath(); g.ellipse(R() * w, R() * h, 20 + R() * 40, 8 + R() * 16, R() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  });
}
// a floating label: a rounded pill with big text, always faces the camera (sprite, drawn over the world)
function labelSprite(scene, text, color = '#ffe45c', fs = 112) {
  const t = canvasTex(768, 192, (g, w, h) => {
    g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 26; g.strokeStyle = PLUM; g.strokeText(text, w / 2, h / 2 + 4); g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.layers.set(1); s.renderOrder = 60; s.visible = false; scene.add(s); return s;
}
// a dimension bar (two ticks and a line) along the z axis, white and a little over-bright so it blooms
function dimBar(scene, len) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.6, 1.6), transparent: true, depthTest: false });
  const line = box(.012, .012, len, m, 0, 0, 0), t1 = box(.012, .09, .012, m, 0, 0, -len / 2), t2 = box(.012, .09, .012, m, 0, 0, len / 2);
  for (const o of [line, t1, t2]) { o.layers.set(1); o.renderOrder = 55; g.add(o); } g.userData.m = m;
  g.visible = false; scene.add(g); return g;
}

// ---------------------------------------------------------------- THE ROOM (an American suburban living room at night)
const WALL_X = -2.6, WIN_X = 2.6, CH = { x: 0, y: 1.8, z: 0, r: .17 };   // chandelier ring radius .17 m = 13.5 in across
// cream wallpaper: light fill, a thin damask lattice drawn as light lines (pattern reads, never noisy)
function wallpaperTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#f1e4c6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#dcc79e'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 128 + 64, 0); g.lineTo(i * 128 + 64, h); g.stroke(); }
    g.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const cx = i * 128, cy = j * 128 + (i % 2) * 64;
      g.beginPath(); g.moveTo(cx, cy - 30); g.quadraticCurveTo(cx + 22, cy, cx, cy + 30); g.quadraticCurveTo(cx - 22, cy, cx, cy - 30); g.stroke();
      g.fillStyle = '#e6cf9f'; g.beginPath(); g.arc(cx, cy, 5, 0, TAU); g.fill();
    }
  });
}
function wainscotTex() {           // white raised panels, thin grey-violet lines
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#efe8dc'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b8aec4'; g.lineWidth = 4;
    for (let i = 0; i < 2; i++) { g.strokeRect(i * 256 + 26, 34, 204, h - 68); g.strokeStyle = '#d8d0dc'; g.strokeRect(i * 256 + 40, 48, 176, h - 96); g.strokeStyle = '#b8aec4'; }
  });
}
function frameArt(kind) {          // simple framed pictures: a sailboat, a mountain (generic, no real work)
  return canvasTex(256, 320, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, kind ? '#8fc8f0' : '#f4c27a'); sky.addColorStop(1, kind ? '#e8f4ff' : '#f7e0b8');
    g.fillStyle = sky; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2a40'; g.lineWidth = 3;
    if (kind) { g.fillStyle = '#4a8fd0'; g.fillRect(0, h * .66, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(128, 90); g.lineTo(128, 200); g.lineTo(60, 200); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d8443a'; g.fillRect(70, 205, 120, 18); g.strokeRect(70, 205, 120, 18); }
    else { g.fillStyle = '#7a6aa8'; g.beginPath(); g.moveTo(0, 240); g.lineTo(100, 110); g.lineTo(170, 190); g.lineTo(256, 130); g.lineTo(256, 320); g.lineTo(0, 320); g.fill(); g.stroke(); g.fillStyle = '#5aa86a'; g.fillRect(0, 250, w, 70); }
  });
}
function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ft = woodTex({ base: '#c08048', plank: 52, rep: [4, 4] }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), painted(ft)); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), flat('#efe6d8')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.9; g.add(ceil);
  const wpT = () => { const t = wallpaperTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5.2 / 1.1, 2.9 / 1.1); return t; };
  const wp = painted(wpT());
  // the shadow wall (x = -2.6): cream paper keeps the shadow readable; its CENTRE is left plain-ish by the camera framing
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.9), wp); wallL.rotation.y = Math.PI / 2; wallL.position.set(WALL_X, 1.45, 0); g.add(wallL);
  const wallB = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.9), wp); wallB.position.set(0, 1.45, -2.6); g.add(wallB);
  const wallF = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.9), wp); wallF.rotation.y = Math.PI; wallF.position.set(0, 1.45, 2.6); g.add(wallF);
  const wpW = wpT(); wpW.repeat.set(1 / 1.1, 1 / 1.1);
  const wallR = holedWall(5.2, 2.9, [-.95, .85, .95, 2.35], painted(wpW)); wallR.rotation.y = -Math.PI / 2; wallR.position.set(WIN_X, 0, 0); g.add(wallR);
  // wainscot (proud of the walls), chair rail, baseboard and crown moulding on every wall
  const wt = wainscotTex(); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(5, 1);
  const trim = flat('#f4eee4'), rail = flat('#d8cfc2');
  const runs = [[WALL_X + .03, 0, Math.PI / 2], [0, -2.57, 0], [WIN_X - .03, 0, -Math.PI / 2]];
  for (const [x, z, ry] of runs) {
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(5.2, .82), painted(wt)); pan.position.set(x, .41, z); pan.rotation.y = ry; g.add(pan);
    const along = ry === 0 ? [5.2, .06, .07] : [.07, .06, 5.2];
    g.add(box(...along, rail, x + (ry === 0 ? 0 : Math.sign(-x) * .015), .84, z + (ry === 0 ? .015 : 0)));
    const base = ry === 0 ? [5.2, .14, .04] : [.04, .14, 5.2]; g.add(box(...base, trim, x + (ry === 0 ? 0 : Math.sign(-x) * .01), .07, z + (ry === 0 ? .01 : 0)));
    const crown = ry === 0 ? [5.2, .1, .1] : [.1, .1, 5.2]; g.add(box(...crown, trim, x + (ry === 0 ? 0 : Math.sign(-x) * .03), 2.85, z + (ry === 0 ? .03 : 0)));
  }
  // two framed pictures on the shadow wall, kept to the sides (the shadow lands in the middle)
  for (const [z, k] of [[-1.55, 0], [1.55, 1]]) {
    g.add(box(.04, .62, .5, flat('#7a4a2a'), WALL_X + .03, 1.65, z));
    const art = new THREE.Mesh(new THREE.PlaneGeometry(.42, .54), painted(frameArt(k))); art.rotation.y = Math.PI / 2; art.position.set(WALL_X + .056, 1.65, z); g.add(art);
  }
  // window: casing, mullions, sill, curtains (folded panels), a plant on the sill
  const frameM = flat('#f4eee4');
  for (const [z0, y0, z1, y1] of [[-1.03, .77, 1.03, .85], [-1.03, 2.35, 1.03, 2.43], [-1.03, .85, -.95, 2.35], [.95, .85, 1.03, 2.35]])
    g.add(box(.1, y1 - y0, z1 - z0, frameM, WIN_X - .03, (y0 + y1) / 2, (z0 + z1) / 2));
  
  g.add(box(.24, .05, 2.25, frameM, WIN_X - .1, .82, 0));
  const curtA = flat('#3f6fb0'), curtB = flat('#5584c4');
  for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
    const p = box(.05, 2.2, .09, k % 2 ? curtA : curtB, WIN_X - .16 - (k % 2) * .03, 1.5, side * (1.08 + k * .085)); g.add(p);
  }
  g.add(rod([WIN_X - .16, 2.62, -1.7], [WIN_X - .16, 2.62, 1.7], .02, flat('#b08a4a')));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .16, 16), flat('#d86a4a')); pot.position.set(WIN_X - .12, .93, .55); g.add(pot);
  for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), flat('#3f9a6a')); lf.position.set(WIN_X - .12 + Math.sin(i * 2.4) * .06, 1.06 + (i % 2) * .06, .55 + Math.cos(i * 2.4) * .06); g.add(lf); }
  // a couch along the back wall, a side table, the floor lamp (the KEY light: in the picture, warm)
  const sofa = flat('#c8505a'), sofaD = flat('#a8404a');
  g.add(box(2.1, .42, .85, sofa, -.6, .21, -2.12)); g.add(box(2.1, .55, .2, sofaD, -.6, .7, -2.45));
  g.add(box(.2, .62, .85, sofaD, -1.75, .31, -2.12)); g.add(box(.2, .62, .85, sofaD, .55, .31, -2.12));
  for (const x of [-1.1, -.1]) g.add(box(.95, .12, .7, flat('#d86a72'), x, .48, -2.08));
  g.add(box(.42, .55, .42, painted(woodTex({ base: '#a86a3c', plank: 40 })), -2.15, .275, -2.15));
  const LX = -2.05, LZ = -1.55;
  g.add(rod([LX, 0, LZ], [LX, 1.5, LZ], .018, flat('#3a3450')));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, .04, 24), flat('#3a3450')); base.position.set(LX, .02, LZ); g.add(base);
  const shadeM = new THREE.Mesh(new THREE.CylinderGeometry(.15, .24, .3, 24, 1, true), new THREE.MeshBasicMaterial({ color: HDR(1.7, 1.25, .7), side: THREE.DoubleSide }));
  shadeM.position.set(LX, 1.62, LZ); shadeM.userData.noShadow = true; g.add(shadeM); dyn.lampShade = shadeM;
  dyn.lampHalo = glow(scene, [LX, 1.62, LZ], '#ffc070', 1.1, .55);
  // a rug, a coffee table with a mug (depth for the wide shots)
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), flat('#5a6ab8')); rug.rotation.x = -Math.PI / 2; rug.position.set(-.3, .004, -.4); g.add(rug);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(.95, 1.02, 48), flat('#e8c07a')); ring2.rotation.x = -Math.PI / 2; ring2.position.set(-.3, .006, -.4); g.add(ring2);
  g.add(box(1.0, .06, .55, painted(woodTex({ base: '#b8743e', plank: 40 })), -.5, .42, -1.1));
  for (const [dx, dz] of [[-.45, -.22], [.45, -.22], [-.45, .22], [.45, .22]]) g.add(box(.05, .4, .05, flat('#7a4a2a'), -.5 + dx, .2, -1.1 + dz));
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .1, 16), flat('#f2c030')); mug.position.set(-.3, .5, -1.05); g.add(mug);
  // a framed poster above the couch with the channel's motto
  {
    const pT = canvasTex(1024, 700, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#22285a'); bg.addColorStop(1, '#3a2a6a');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,220,120,.10)'; g.beginPath(); g.arc(w / 2, 150, 120, 0, TAU); g.fill();
      // a small light bulb
      g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(w / 2, 140, 52, 0, TAU); g.fill();
      g.fillStyle = '#c8c0d8'; g.fillRect(w / 2 - 26, 188, 52, 34); g.fillStyle = '#9890b0'; for (let i = 0; i < 3; i++) g.fillRect(w / 2 - 26, 194 + i * 10, 52, 4);
      g.strokeStyle = '#fff6d0'; g.lineWidth = 8; g.lineCap = 'round';
      for (const a of [-2.4, -1.9, -1.57, -1.24, -.74]) { g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 72, 140 + Math.sin(a) * 72); g.lineTo(w / 2 + Math.cos(a) * 100, 140 + Math.sin(a) * 100); g.stroke(); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `400 66px ${FONT}`; g.fillStyle = '#ffd34d';
      g.fillText('VALUABLE MINDS', w / 2, 315);
      g.fillStyle = '#fff3b0'; g.fillText("DON'T CHASE ANSWERS.", w / 2, 395);
      g.fillText('THEY CHASE BETTER', w / 2, 475); g.fillText('QUESTIONS.', w / 2, 555);
      g.fillStyle = '#ffd34d'; g.fillRect(w / 2 - 110, 620, 220, 6);
    });
    g.add(box(1.16, .82, .04, flat('#2a1a14'), -1.05, 1.78, -2.575));
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(1.06, .725), painted(pT)); ps.position.set(-1.05, 1.78, -2.552); g.add(ps);
  }
  // the chandelier: hub, ring, six arms with bulbs. The ring is 0.34 m across (13.5 in), the shadow caster of the story
  const ch = new THREE.Group(); ch.position.set(CH.x, CH.y, CH.z); g.add(ch);
  const metal = flat('#b08a4a');
  ch.add(rod([0, 0, 0], [0, 1.1, 0], .012, metal));
  ch.add(new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), metal));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(CH.r, .016, 8, 36), metal); ring.rotation.x = Math.PI / 2; ch.add(ring);
  dyn.bulbs = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, x = Math.cos(a) * CH.r, z = Math.sin(a) * CH.r;
    ch.add(rod([0, 0, 0], [x, 0, z], .011, metal, 6)); ch.add(rod([x, 0, z], [x, .06, z], .02, metal, 8));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.032, 14, 10), new THREE.MeshBasicMaterial({ color: HDR(3.0, 2.1, 1.0) }));
    bulb.position.set(x, .09, z); bulb.userData.noShadow = true; ch.add(bulb); dyn.bulbs.push(bulb);
  }
  dyn.chandelier = ch;

  // bookshelf with books, a wall clock, a side table with a small lamp by the window (a second warm pool)
  const shelfM = painted(woodTex({ base: '#9a5a34', plank: 40 }));
  g.add(box(1.0, 1.9, .34, shelfM, 1.75, .95, -2.42));
  for (let r = 0; r < 4; r++) {
    g.add(box(.96, .03, .32, flat('#7a4428'), 1.75, .32 + r * .45, -2.4));
    const R = rng(40 + r); let bx = 1.3;
    while (bx < 2.18) { const bw = .04 + R() * .05, bh = .26 + R() * .12; const c = ['#d8443a', '#3f6fb0', '#e8c030', '#2fa38a', '#f2ead8', '#8a5ab0'][Math.floor(R() * 6)];
      g.add(box(bw, bh, .22, flat(c), bx + bw / 2, .335 + r * .45 + bh / 2, -2.38)); bx += bw + .008; }
  }
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .04, 32), flat('#f4eee4')); clock.rotation.x = Math.PI / 2; clock.position.set(.6, 2.25, -2.57); g.add(clock);
  const clockR = new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 8, 32), flat('#7a4428')); clockR.position.set(.6, 2.25, -2.55); g.add(clockR);
  g.add(box(.012, .13, .01, flat('#2a1a2c'), .6, 2.29, -2.53)); const mh = box(.012, .1, .01, flat('#2a1a2c'), .64, 2.24, -2.53); mh.rotation.z = -1.1; g.add(mh);
  g.add(box(.45, .6, .45, painted(woodTex({ base: '#a86a3c', plank: 40 })), 2.1, .3, 1.95));
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(.11, .16, .2, 20, 1, true), new THREE.MeshBasicMaterial({ color: HDR(1.8, 1.35, .8), side: THREE.DoubleSide }));
  tl.position.set(2.1, .95, 1.95); tl.userData.noShadow = true; g.add(tl); g.add(rod([2.1, .6, 1.95], [2.1, .85, 1.95], .015, flat('#3a3450')));
  dyn.tableShade = tl; dyn.tableHalo = glow(scene, [2.1, .95, 1.95], '#ffc070', .7, .5);
  // the step stool for the measuring shot
  dyn.stool = box(.42, .36, .36, painted(woodTex({ base: '#c08a58', plank: 40 })), -.38, .18, .62); g.add(dyn.stool);
  shadows(g);
  // lights: cool hemisphere fill, the warm floor lamp (key, casts shadows), a blue moonbeam through the window
  dyn.hemi = new THREE.HemisphereLight('#9fb0ff', '#6a5a9a', 1.15); scene.add(dyn.hemi);
  dyn.lamp = new THREE.PointLight('#ffd49a', 3.6, 8, 1.2); dyn.lamp.position.set(LX + .05, 1.55, LZ + .05);
  dyn.lamp.castShadow = true; dyn.lamp.shadow.mapSize.set(1024, 1024); dyn.lamp.shadow.bias = -.002; dyn.lamp.shadow.radius = 4; dyn.lamp.shadow.camera.near = .1; scene.add(dyn.lamp);
  dyn.lampPos = V(LX, 1.55, LZ);
  dyn.moon = new THREE.SpotLight('#7f9cff', 2.2, 0, 13 * DEG, .6, 0); dyn.moon.position.set(9, 6.5, -2.5); dyn.moon.target.position.set(.9, 0, .2);
  dyn.moon.castShadow = true; dyn.moon.shadow.mapSize.set(1024, 1024); dyn.moon.shadow.bias = -.001; scene.add(dyn.moon); scene.add(dyn.moon.target);
  dyn.tableLamp = new THREE.PointLight('#ffcf90', 1.6, 4, 1.3); dyn.tableLamp.position.set(2.1, .9, 1.95); scene.add(dyn.tableLamp);
  dyn.chLight = new THREE.PointLight('#ffd8a0', 0, 7, 1.2); dyn.chLight.position.set(CH.x, CH.y - .05, CH.z); scene.add(dyn.chLight);
  dyn.room = g;
}
// ---------------------------------------------------------------- THE STREET (3D: the road that ends at the house, houses on both sides)
function skyTex() {
  return canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#101850')); gr.addColorStop(.6, D('#2e3e9a')); gr.addColorStop(1, D('#6a6ac0'));
    g.fillStyle = gr; g.fillRect(0, 0, w, h); const R = rng(5);
    for (let i = 0; i < 260; i++) { g.fillStyle = D('#ffffff', .3 + R() * .6); const r = R() < .1 ? 2.6 : 1.4; g.beginPath(); g.arc(R() * w, R() * h * .7, r, 0, TAU); g.fill(); }
    // far tree line and low hills (silhouettes in violet, never black)
    g.fillStyle = D('#3a3a86'); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 40) g.lineTo(x, h * .86 - Math.sin(x * .004) * 40 - R() * 26); g.lineTo(w, h); g.fill();
  });
}
function houseFacadeTex(base, seed) {   // siding boards: light lines on the body colour
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = shade(base, .86); g.lineWidth = 3; for (let y = 16; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
}
function house(scene, x, side, base, roofC, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, side * 13); g.rotation.y = side > 0 ? Math.PI : 0; scene.add(g);
  const R = rng(seed), W = 7 + R() * 2, Hh = 4.6, D = 6;
  const ft = houseFacadeTex(base, seed); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 2, Hh / 2);
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, D), painted(ft)); body.position.y = Hh / 2; g.add(body);
  const sh = new THREE.Shape(); sh.moveTo(-D / 2 - .3, 0); sh.lineTo(D / 2 + .3, 0); sh.lineTo(0, 2.2); sh.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: W + .6, bevelEnabled: false }), flat(roofC)); roof.rotation.y = Math.PI / 2; roof.position.set(-W / 2 - .3, Hh, 0); g.add(roof);
  // windows: warm (lit) or dark blue, white casings proud of the wall; a door with a porch lamp
  const lit = new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.55, .75) }), dark = flat('#2c3470'), casing = flat('#f4eee4');
  const fz = D / 2 + .02;
  for (const [wx, wy] of [[-W * .3, 1.4], [W * .3, 1.4], [-W * .3, 3.4], [0, 3.4], [W * .3, 3.4]]) {
    const on = R() < .55, win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), on ? lit : dark); win.position.set(wx, wy, fz + .02); g.add(win);
    g.add(box(1.2, .1, .08, casing, wx, wy - .62, fz + .03)); g.add(box(1.2, .1, .08, casing, wx, wy + .62, fz + .03));
    g.add(box(.1, 1.3, .08, casing, wx - .55, wy, fz + .03)); g.add(box(.1, 1.3, .08, casing, wx + .55, wy, fz + .03));
  }
  g.add(box(1.0, 2.0, .06, flat('#8a4a3a'), 0, 1.0, fz + .02));
  const pl = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(3.0, 2.2, 1.1) })); pl.position.set(.8, 2.2, fz + .15); g.add(pl);
  g.add(box(2.4, .12, 1.6, flat('#c8b8a8'), 0, .06, fz + .8));
  g.traverse(o => { if (o.isMesh) { o.userData.noShadow = true; o.castShadow = false; } });
  return g;
}
function tree(scene, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  g.add(rod([0, 0, 0], [0, 2.2 * s, 0], .16 * s, flat('#5a3a3a'), 8));
  for (const [dy, r] of [[2.6, 1.5], [3.6, 1.2], [4.4, .8]]) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), new THREE.MeshLambertMaterial({ color: '#2f7a62', flatShading: true })); f.position.y = dy * s; g.add(f); }
  return g;
}
function streetLamp(scene, x, z, withLight) {
  scene.add(rod([x, 0, z], [x, 4.2, z], .07, flat('#3a3450'))); scene.add(rod([x, 4.2, z], [x, 4.2, z - Math.sign(z) * 1.1], .05, flat('#3a3450')));
  const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.4, 1.2) })); head.position.set(x, 4.05, z - Math.sign(z) * 1.1); scene.add(head);
  glow(scene, [x, 4.05, z - Math.sign(z) * 1.1], '#ffc070', 2.6, .55);
  if (withLight) { const p = new THREE.PointLight('#ffc070', 7, 18, 1.4); p.position.set(x, 3.8, z - Math.sign(z) * 1.1); scene.add(p); }
}
function buildStreet(scene) {
  const g = new THREE.Group(); scene.add(g);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 7), flat('#4a4a7a')); road.rotation.x = -Math.PI / 2; road.position.set(73, -.01, 0); g.add(road);
  for (let x = 8; x < 140; x += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .16), new THREE.MeshBasicMaterial({ color: '#e8d8a0' })); d.rotation.x = -Math.PI / 2; d.position.set(x, 0, 0); g.add(d); }
  for (const z of [-4.6, 4.6]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(140, 2.2), flat('#a8a0c0')); sw.rotation.x = -Math.PI / 2; sw.position.set(73, 0, z); g.add(sw); }
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(140, 60), flat('#3f8a5a')); lawn.rotation.x = -Math.PI / 2; lawn.position.set(73, -.02, 0); g.add(lawn);
  // our own front lawn and a low white picket fence just outside the window
  for (let z = -6; z <= 6; z += .5) g.add(box(.08, .8, .1, flat('#f4eee4'), 5.2, .4, z));
  g.add(box(.06, .08, 12, flat('#f4eee4'), 5.2, .62, 0));
  const cols = [['#e8c07a', '#6a3a5a'], ['#9fc0d8', '#3a4a7a'], ['#d88a7a', '#5a3a4a'], ['#b8d0a0', '#4a3a6a'], ['#e8d8f0', '#5a4a7a'], ['#f0d8a8', '#7a3a3a']];
  let k = 0;
  for (let x = 12; x < 110; x += 11) for (const side of [-1, 1]) { const [b, r] = cols[k++ % cols.length]; house(g, x + (side > 0 ? 4 : 0), side, b, r, k * 7 + 3); }
  for (let x = 9; x < 110; x += 11) for (const side of [-1, 1]) tree(g, x + (side > 0 ? 6 : 1), side * 7.4, .9 + ((x * 7) % 5) * .06);
  for (let x = 14; x < 110; x += 22) for (const side of [-1, 1]) streetLamp(g, x, side * 4.2, x < 40);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(400, 150), new THREE.MeshBasicMaterial({ map: skyTex() })); sky.rotation.y = -Math.PI / 2; sky.position.set(150, 60, 0); g.add(sky);
  const moonT = canvasTex(256, 256, (gg, w) => { const rg = gg.createRadialGradient(128, 128, 60, 128, 128, 128); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.48, '#ffffff'); rg.addColorStop(.5, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, w, w); gg.fillStyle = 'rgba(200,200,230,.5)'; for (const [x, y, r] of [[100, 110, 16], [150, 150, 10], [140, 95, 8]]) { gg.beginPath(); gg.arc(x, y, r, 0, TAU); gg.fill(); } });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: moonT, color: HDR(1.15, 1.15, 1.05), transparent: true, depthWrite: false })); moon.rotation.y = -Math.PI / 2; moon.position.set(148, 34, -26); g.add(moon);
  dyn.outFill = new THREE.DirectionalLight('#8fa4ff', .55); dyn.outFill.position.set(80, 40, -40); scene.add(dyn.outFill);
  // the car, facing -x (towards the house). Body, cabin, wheels, two head-lamp bulbs and a glow each
  // the car: a low red roadster, roof down. A curved side profile extruded across the width with rounded edges. Faces -x.
  const car = new THREE.Group(); g.add(car);
  const paint = new THREE.MeshLambertMaterial({ color: '#d8343a' }), chrome = flat('#eceaf4'), tan = flat('#c8905a'), tyre = flat('#2a2a48');
  const pr = new THREE.Shape();
  pr.moveTo(-2.3, .32); pr.lineTo(-2.3, .5); pr.quadraticCurveTo(-2.25, .64, -1.9, .68);           // nose
  pr.quadraticCurveTo(-1.1, .76, -.55, .86);                                                       // long hood
  pr.lineTo(-.45, .8); pr.quadraticCurveTo(.2, .74, .8, .8);                                       // open cockpit
  pr.quadraticCurveTo(1.6, .9, 2.15, .84); pr.quadraticCurveTo(2.32, .78, 2.32, .58);              // rear deck and tail
  pr.lineTo(2.3, .32); pr.quadraticCurveTo(0, .26, -2.3, .32);
  const bodyG = new THREE.ExtrudeGeometry(pr, { depth: 1.62, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 5, curveSegments: 18 });
  bodyG.translate(0, 0, -.81); car.add(new THREE.Mesh(bodyG, paint));
  // wheel arches (dark), wheels with chrome rims
  for (const [dx, dz] of [[-1.45, -.95], [-1.45, .95], [1.45, -.95], [1.45, .95]]) {
    const arch = new THREE.Mesh(new THREE.CircleGeometry(.43, 24), flat('#2a1a2c')); arch.position.set(dx, .36, dz * 1.005); if (dz < 0) arch.rotation.y = Math.PI; car.add(arch);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .24, 24), tyre); w.rotation.x = Math.PI / 2; w.position.set(dx, .34, dz * .96); car.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .26, 18), chrome); hub.rotation.x = Math.PI / 2; hub.position.set(dx, .34, dz * .96); car.add(hub);
  }
  // raked windscreen in a chrome frame, two tan seats with headrests, a steering wheel, a chrome side stripe
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .34), new THREE.MeshLambertMaterial({ color: '#a8c8f4', transparent: true, opacity: .4, side: THREE.DoubleSide }));
  ws.rotation.set(0, Math.PI / 2, 0); ws.rotateX(-.6); ws.position.set(-.5, 1.0, 0); car.add(ws);
  car.add(rod([-.38, 1.14, -.75], [-.38, 1.14, .75], .02, chrome)); for (const dz of [-.75, .75]) car.add(rod([-.55, .86, dz], [-.38, 1.14, dz], .02, chrome));
  for (const dz of [-.4, .4]) {
    car.add(box(.45, .1, .52, tan, .25, .82, dz));
    const hr = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .12, 4, 10), tan); hr.position.set(.6, 1.0, dz); car.add(hr);
  }
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.15, .022, 8, 20), flat('#3a3450')); wheel.rotation.y = Math.PI / 2; wheel.rotateX(.5); wheel.position.set(-.22, 1.0, .4); car.add(wheel);
  for (const dz of [-.92, .92]) car.add(box(3.4, .03, .02, chrome, .1, .6, dz));
  car.add(box(.1, .06, 1.7, chrome, -2.36, .4, 0)); car.add(box(.1, .06, 1.7, chrome, 2.38, .4, 0));
  dyn.headBulbs = [];
  for (const dz of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshBasicMaterial({ color: HDR(4, 3.6, 2.6) })); b.scale.set(.6, 1, 1.4); b.position.set(-2.33, .55, dz * .58); car.add(b); dyn.headBulbs.push(b);
  }
  for (const dz of [-1, 1]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(.05, .08, .36), new THREE.MeshBasicMaterial({ color: HDR(2.6, .3, .3) })); tl.position.set(2.43, .62, dz * .6); car.add(tl); }
  car.traverse(o => { if (o.isMesh) o.userData.noShadow = true; });
  dyn.car = car;
  dyn.headGlow = [glow(scene, [0, 0, 0], '#fff2c8', 1.6, .9), glow(scene, [0, 0, 0], '#fff2c8', 1.6, .9)];
  // the pool of spotlights: 0 and 1 are the headlights, 2..8 add up to a big lamp (an area light)
  dyn.spots = [];
  for (let i = 0; i < 9; i++) {
    const sp = new THREE.SpotLight('#ffe2a8', 0, 0, 9 * DEG, .55, 0);
    sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 3; sp.shadow.camera.far = 90; sp.shadow.bias = -.00015; sp.shadow.radius = 3;
    sp.target.position.set(CH.x, CH.y, CH.z); scene.add(sp); scene.add(sp.target); dyn.spots.push(sp);
  }

  // the cross street in front of the house (the T junction), a stop line
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(7, 80), flat('#4a4a7a')); cross.rotation.x = -Math.PI / 2; cross.position.set(9.5, -.005, 0); g.add(cross);
  const stop = new THREE.Mesh(new THREE.PlaneGeometry(.35, 3.2), new THREE.MeshBasicMaterial({ color: '#f2ead8' })); stop.rotation.x = -Math.PI / 2; stop.position.set(13.4, .001, 1.7); g.add(stop);
  for (let z = -38; z < 40; z += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.16, 2.6), new THREE.MeshBasicMaterial({ color: '#e8d8a0' })); d.rotation.x = -Math.PI / 2; d.position.set(9.5, .002, z); g.add(d); }
  for (const [z, c] of [[-11, '#c8d8e8'], [15, '#e8c0c0']]) { const h = house(g, 0, 1, c, '#4a3a6a', 90 + z); h.position.set(-1.5, 0, z); h.rotation.y = Math.PI / 2; }
  // the truck: a white box van, a wide glowing light bar on its front (the BIG light)
  const truck = new THREE.Group(); g.add(truck);
  truck.add(box(5.5, 2.4, 2.3, flat('#e8e2d4'), .8, 1.55, 0)); truck.add(box(1.6, 1.7, 2.2, flat('#3f8fd0'), -2.3, 1.2, 0));
  truck.add(box(.04, .7, 1.9, flat('#7a8fd0'), -3.1, 1.7, 0));
  dyn.bar = new THREE.Mesh(new THREE.PlaneGeometry(2.0, .32), new THREE.MeshBasicMaterial({ color: HDR(3.6, 3.2, 2.4), side: THREE.DoubleSide })); dyn.bar.rotation.y = Math.PI / 2; dyn.bar.position.set(-3.13, .9, 0); truck.add(dyn.bar);
  for (const [dx, dz] of [[-2, -1.1], [-2, 1.1], [2, -1.1], [2, 1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .25, 18), flat('#2a2a48')); w.rotation.x = Math.PI / 2; w.position.set(dx, .42, dz); truck.add(w); }
  truck.traverse(o => { if (o.isMesh) o.userData.noShadow = true; });
  dyn.truck = truck; dyn.barGlow = glow(scene, [0, 0, 0], '#fff2d0', 1.6, .5);
  // our own house seen from the street: siding with the window hole, a second storey, a gable roof, a porch light
  const shell = new THREE.Group(); g.add(shell);
  const sid = houseFacadeTex('#f0d8a8', 3); sid.wrapS = sid.wrapT = THREE.RepeatWrapping; sid.repeat.set(1 / 2, 1 / 2);
  const front = holedWall(5.6, 2.95, [-.95, .85, .95, 2.35], painted(sid)); front.rotation.y = Math.PI / 2; front.position.set(2.72, 0, 0); shell.add(front);
  const sid2 = houseFacadeTex('#f0d8a8', 4); sid2.wrapS = sid2.wrapT = THREE.RepeatWrapping; sid2.repeat.set(5, 1.5);
  const sideM = painted(sid2), trimM = flat('#f4eee4'), shutM = flat('#3f6fb0');
  shell.add(box(5.6, 2.75, 10.6, sideM, 0, 4.3, 2.5));                              // upper storey over the whole front
  shell.add(box(5.6, 2.95, 4.8, sideM, 0, 1.475, 5.2));                             // ground floor wing with the front door
  shell.add(box(5.6, 2.95, .1, sideM, 0, 1.475, -2.75));
  shell.add(box(.14, .14, 10.8, trimM, 2.86, 2.95, 2.5));                           // a band between the floors
  const rs = new THREE.Shape(); rs.moveTo(-3.2, 0); rs.lineTo(3.2, 0); rs.lineTo(0, 2.1); rs.closePath();
  const roofM = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 11.2, bevelEnabled: false }), flat('#5a3a5a')); roofM.position.set(0, 5.65, -3.1); shell.add(roofM);
  shell.add(box(.7, 1.8, .7, flat('#a8543a'), -1.2, 6.9, 6.2));                    // chimney
  const lit = new THREE.MeshBasicMaterial({ color: HDR(2.0, 1.45, .75) }), unlit = flat('#3a4488');
  const win = (z, y, w, h, on) => {                                                // a window with casing, sill and two shutters
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), on ? lit : unlit); p.rotation.y = Math.PI / 2; p.position.set(2.87, y, z); shell.add(p);
    shell.add(box(.08, .06, w + .2, trimM, 2.9, y - h / 2 - .04, z)); shell.add(box(.08, .06, w + .2, trimM, 2.9, y + h / 2 + .04, z));
    shell.add(box(.08, h, .06, trimM, 2.9, y, z - w / 2 - .03)); shell.add(box(.08, h, .06, trimM, 2.9, y, z + w / 2 + .03)); shell.add(box(.06, h, .03, trimM, 2.9, y, z));
    for (const s of [-1, 1]) shell.add(box(.05, h + .05, .34, shutM, 2.89, y, z + s * (w / 2 + .24)));
  };
  for (const [z, on] of [[-1.5, true], [1.3, false], [4.0, true], [6.6, false]]) win(z, 4.3, .9, 1.15, on);
  win(6.6, 1.55, .9, 1.15, true);
  for (const s of [-1, 1]) shell.add(box(.05, 1.6, .38, shutM, 2.79, 1.6, s * 1.22));  // shutters beside the big window
  shell.add(box(.3, .22, 2.0, flat('#8a5a3a'), 2.95, .74, 0));                     // a flower box under it
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), flat(['#e8443a', '#f2c030', '#e870a8'][i % 3])); f.position.set(3.02, .9, -.85 + i * .21); shell.add(f); }
  // the front door, a porch roof on two white posts, steps
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), flat('#8a3a3a')); door.rotation.y = Math.PI / 2; door.position.set(2.87, 1.05, 4.0); shell.add(door);
  shell.add(box(.08, 2.2, .08, trimM, 2.9, 1.1, 3.46)); shell.add(box(.08, 2.2, .08, trimM, 2.9, 1.1, 4.54)); shell.add(box(.08, .08, 1.16, trimM, 2.9, 2.18, 4.0));
  shell.add(box(1.3, .1, 2.2, flat('#5a3a5a'), 3.5, 2.55, 4.0));
  for (const z of [3.05, 4.95]) shell.add(box(.1, 2.5, .1, trimM, 4.05, 1.25, z));
  shell.add(box(1.3, .14, 2.2, flat('#c8b8a8'), 3.5, .07, 4.0)); shell.add(box(.5, .14, 1.4, flat('#c8b8a8'), 4.35, .02, 4.0));
  const porch = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(3, 2.2, 1.1) })); porch.position.set(2.95, 2.3, 3.3); shell.add(porch);
  glow(scene, [3.0, 2.3, 3.3], '#ffc070', 1.0, .45);
  shell.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.userData.noShadow = true; } });
  dyn.shell = shell;
  dyn.street = g;
}
// the flashlight shown at the end: a short plum-and-steel body, a bright lens, its own spot
function buildTorch(scene) {
  const g = new THREE.Group(); scene.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.03, .026, .17, 14), flat('#e8c030')); body.rotation.z = Math.PI / 2; body.userData.noShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.045, .03, .05, 14), flat('#9aa3b8')); head.rotation.z = Math.PI / 2; head.position.x = -.1; head.userData.noShadow = true; g.add(head);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.04, 16), new THREE.MeshBasicMaterial({ color: HDR(4, 3.8, 3) })); lens.rotation.y = -Math.PI / 2; lens.position.x = -.128; g.add(lens);
  const sp = new THREE.SpotLight('#fff4d6', 0, 0, 16 * DEG, .5, 0); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = .1; sp.shadow.camera.far = 12; sp.shadow.bias = -.001;
  scene.add(sp); scene.add(sp.target);
  g.visible = false; dyn.torch = { g, sp, glow: glow(scene, [0, 0, 0], '#fff4d6', .5, .8) };
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { cloth: '#2fa38a', buttons: '#1f6a5a', height: 1.68, headW: 266, headH: 250, collar: true },
  playboy: { cloth: '#4a3028', clothDark: '#2e1e1a', collar: true, buttons: '#c8a050', height: 1.78, headW: 268, headH: 248 },
};

// ---------------------------------------------------------------- VEHICLES (the house sits at a T junction)
// A car comes down the street that ends at our house (heading -x), stops or turns right onto the cross street.
// While it faces the house its headlights throw the chandelier's shadow on the far wall; as it turns, the light sweeps away.
const TURN_X = 12.4, LANE = -1.7, R_TURN = 3;
function carOnPath(x0, s) {        // s = metres travelled from x0; returns { x, z, ry }
  const L1 = x0 - TURN_X, LA = Math.PI / 2 * R_TURN;
  if (s < L1) return { x: x0 - s, z: LANE, ry: 0 };
  if (s < L1 + LA) { const th = (s - L1) / R_TURN; return { x: TURN_X - R_TURN * Math.sin(th), z: LANE - R_TURN + R_TURN * Math.cos(th), ry: -th }; }
  return { x: TURN_X - R_TURN, z: LANE - R_TURN - (s - L1 - LA), ry: -Math.PI / 2 };
}
function vehicles(t) {
  const T = W, E = (a, b) => ramp(t, a, b);
  const out = { car: null, truck: null, carLights: 'white', carK: 1, barK: 0 };
  if (t > T('When') - .6 && t < T('How') + .2) {                    // car 1: comes down the street and turns (the sweep)
    out.car = carOnPath(26, 4 + 2.3 * (t - T('When')));
  } else if (t > T('shrink') && t < T('bigger') + 1.2) {              // car 2: stops at the junction, its lights turn yellow and blue
    let s = 14.4 * E(T('shrink'), T('headlights') + .1);
    if (t > T('bigger') - .3) s += 6 * Math.pow(Math.max(0, t - (T('bigger') - .3)), 1.4);
    out.car = carOnPath(30, s);
    out.carLights = t > T('headlights') - .2 && t < T('bigger') - .2 ? 'color' : 'white';
  } else if (t > T('when', 2) - .4 && t < T('more', 2) + .4) {         // car 3: far up the street, coming slowly
    out.car = { x: lerpN(50, 40, E(T('when', 2) - .4, T('more', 2))), z: LANE * .5, ry: 0 };
    out.carK = 1 - E(T('more', 2) - .1, T('more', 2) + .3);
  }
  if (t > T('bigger') - .7 && t < T('when', 2) - .1) {               // the truck with the wide light bar (the BIG light)
    out.truck = { x: lerpN(34, 16, E(T('bigger') - .7, T('bigger') + .5)), z: LANE * .3 };
    out.barK = E(T('bigger') - .1, T('bigger') + .3);
  }
  return out;
}

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const t = W;
  const IN = [1.9, 1.5, .45];                                         // a spot just inside the window: whips go out and in through the glass
  const keys = [
    // 1 the man on the stool measures the chandelier; 2 the tape close-up
    { t: 0, pos: [1.6, 1.35, 2.45], look: [-.45, 1.5, .1], fov: 60, creep: .3, drift: .05 },
    { t: t('thirteen') - .35, dur: .4, pos: [.75, 1.66, .95], look: [0, 1.74, .02], fov: 36, creep: .3, drift: .02 },
    // 3 turn to the window, out through it: the street that ends at our house, a car coming
    { t: t('When') - .45, dur: .35, pos: IN, look: [4, 1.45, .2], fov: 50, creep: .2, drift: .02 },
    { t: t('cars') - .05, dur: .4, move: 'whip', pos: [31, 2.4, .6], look: [3, 1.4, -1.4], fov: 40, creep: .25, drift: .05 },
    // 4 back in: the shadow on the far wall, the tape on the wall
    { t: t('its', 2) - .3, dur: .4, move: 'whip', pos: IN, look: [-2.6, 2.0, 0], fov: 50, creep: .25, drift: .02 },
    { t: t('twelve') - .35, dur: .5, pos: [.35, 1.65, .85], look: [-2.6, 1.95, 0], fov: 40, creep: .28, drift: .03 },
    // 5 the man scratches his head
    { t: t('How') - .15, dur: .45, pos: [1.25, 1.25, 2.45], look: [.15, 1.35, .6], fov: 52, creep: .26, drift: .04 },
    // 6 a car at the junction: yellow and blue headlights
    { t: t('headlights') - .45, dur: .4, move: 'whip', pos: IN, look: [16, .9, -1.4], fov: 40, creep: .3, drift: .02 },
    // 7 the coloured shadows on the wall, then the dark core
    { t: t('fills') - .2, dur: .45, pos: [.65, 1.5, 1.45], look: [-2.6, 2.0, 0], fov: 44, creep: .26, drift: .03 },
    { t: t('only') + .05, dur: .5, pos: [.1, 1.62, .8], look: [-2.6, 2.05, 0], fov: 34, creep: .3, drift: .03 },
    // 8 the big light: a truck's light bar at the window, then the soft shadow
    { t: t('bigger') - .3, dur: .4, move: 'whip', pos: IN, look: [16, 1.1, -.4], fov: 42, creep: .28, drift: .02 },
    { t: t('wraps') - .2, dur: .5, pos: [.65, 1.5, 1.45], look: [-2.6, 2.0, 0], fov: 44, creep: .26, drift: .03 },
    // 9 the one hard cut: from far up the street, a car at the top, our lit window at the end
    { t: t('when', 2) - .05, move: 'cut', pos: [66, 3.0, -.85], look: [2, 1.6, -.4], fov: 30, creep: .3, drift: .05 },
    { t: t('shadow', 4) - .45, dur: .45, move: 'whip', pos: [.5, 1.55, 1.2], look: [-2.6, 1.95, 0], fov: 42, creep: .26, drift: .03 },
    // 10 more light: every lamp on, the man cheers; 11 the flashlight and the giant shadow
    { t: t('more', 2) - .15, dur: .5, pos: [2.2, 1.45, 2.45], look: [-.4, 1.4, -.4], fov: 60, creep: .28, drift: .04 },
    { t: t('flashlight') - .35, dur: .55, pos: [2.4, 1.5, 2.45], look: [-1.0, 1.75, -.5], fov: 60, creep: .3, drift: .04 },
    { t: t('play') - .1, dur: .6, pos: [2.25, 1.55, 2.3], look: [-1.2, 1.85, -.6], fov: 58, creep: .3, drift: .05 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('shrink') + .02, .4).kick(t('dark') - .05, .5).kick(t('again') + .0, .5).kick(t('less', 2) + .0, .6);
  return cp;
}

// ---------------------------------------------------------------- SETUP
function tapeTex() {               // a yellow measuring tape with black ticks and inch numbers
  return canvasTex(1024, 80, (g, w, h) => {
    g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, h); g.strokeStyle = PLUM; g.fillStyle = PLUM;
    for (let i = 0; i <= 64; i++) { const x = i / 64 * w, L = i % 4 === 0 ? h * .55 : h * .28; g.lineWidth = i % 4 === 0 ? 4 : 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, L); g.stroke(); }
    g.font = `400 30px ${FONT}`; g.textAlign = 'center'; for (let i = 1; i < 16; i++) g.fillText(String(i), i / 16 * w, h - 8);
    g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  });
}
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + 1.0) * FPS) / FPS;
  const { scene } = ctx, T = W;
  scene.background = new THREE.Color('#1f2760');
  buildRoom(scene); buildStreet(scene); buildTorch(scene);
  cast.man = new Toon(LOOK.man, scene);
  dyn.arm = new Arm3D(scene, cast.man);
  cast.driver = new Toon(LOOK.playboy, scene);
  const tm = () => new THREE.MeshBasicMaterial({ map: tapeTex(), side: THREE.DoubleSide, transparent: true });
  dyn.tape = new THREE.Mesh(new THREE.PlaneGeometry(CH.r * 2 + .04, .03), tm()); dyn.tape.rotation.y = Math.PI / 2; dyn.tape.position.set(0, CH.y - .03, 0); scene.add(dyn.tape);
  dyn.tapeCase = box(.05, .075, .075, flat('#e8c030'), 0, CH.y - .03, CH.r + .06); scene.add(dyn.tapeCase);
  dyn.wallTape = new THREE.Mesh(new THREE.PlaneGeometry(.34, .03), tm()); dyn.wallTape.rotation.y = Math.PI / 2; dyn.wallTape.position.set(WALL_X + .02, 1.72, 0); scene.add(dyn.wallTape);
  dyn.l1 = labelSprite(scene, '13.5 in (34 cm)'); dyn.l2 = labelSprite(scene, '12.5 in (32 cm)'); dyn.l3 = labelSprite(scene, '13.5 in (34 cm)');
  dyn.q = labelSprite(scene, '?', '#ffffff', 170);
  dyn.core = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w) => { g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.setLineDash([22, 14]); g.beginPath(); g.roundRect(8, 8, w - 16, w - 16, 40); g.stroke(); }), color: HDR(1.8, 1.8, 1.4), transparent: true, depthTest: false }));
  dyn.core.rotation.y = Math.PI / 2; dyn.core.layers.set(1); dyn.core.renderOrder = 50; dyn.core.visible = false; scene.add(dyn.core);
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(3), type, ...extra });
  cue(0, 'score', { name: 'cafe' }); cue(0, 'sfxlevel', { db: -15 }); cue(0, 'musiclevel', { db: -23 }); cue(0, 'sfxduck', { k: .5 });
  cue(T('cars') - .1, 'whoosh'); cue(T('its', 2) - .35, 'whoosh'); cue(T('headlights') - .5, 'whoosh'); cue(T('bigger') - .35, 'rise', { dur: .4 }); cue(T('shadow', 4) - .5, 'rise', { dur: .4 });
  cue(T('thirteen'), 'ding'); cue(T('twelve'), 'ding', { gain: .8 }); cue(T('How'), 'pop');
  cue(T('cars') + .2, 'rise', { dur: 1.4, gain: .5 }); cue(T('headlights') - .1, 'shimmer');
  cue(T('only'), 'buzz', { gain: .6 }); cue(T('dark') - .1, 'lock', { gain: .7 });
  cue(T('wraps'), 'rise', { dur: .8, gain: .6 }); cue(T('again'), 'ding');
  cue(T('more', 2) - .05, 'lamps'); cue(T('less', 2), 'lock'); cue(T('flashlight'), 'pop'); cue(T('play'), 'shimmer', { gain: .7 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = [1.01, .99, 1.0], FACE = [1, .985, .97];
const WARM = '#ffc888', COOL = '#d8d8f4';
const _fwd = new THREE.Vector3(), _to = new THREE.Vector3();
export function frame(t, ctx) {
  const { cam } = ctx, T = W;
  const s = dyn.cam.at(t);
  cam.position.copy(s.pos); cam.position.x += s.shake[0]; cam.position.y += s.shake[1];
  cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll * DEG);
  cam.fov = s.fov; cam.updateProjectionMatrix();
  const A = (w, n) => T(w, n) - 2 / FPS;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const tint = FACE.map((v, i) => v / GRADE[i]);
  // ---- room mood: bright lamp room -> a dimmer (never dark) room while the cars' lights play -> every lamp on -> the flashlight
  const dim = ramp(t, T('When') - .5, T('cars')) * (1 - ramp(t, T('more', 2) - .1, T('more', 2) + .2));
  const allOn = ramp(t, T('more', 2) - .1, T('more', 2) + .15) * (1 - ramp(t, T('flashlight') - .3, T('flashlight') + .1));
  const torchOn = ramp(t, T('flashlight') - .2, T('flashlight') + .15);
  dyn.hemi.intensity = lerpN(1.45, .95, dim) + .35 * allOn;
  dyn.lamp.intensity = lerpN(3.6, 1.0, dim) + 1.5 * allOn - 1.4 * torchOn;
  dyn.tableLamp.intensity = lerpN(1.8, .7, dim) + 1.2 * allOn;
  dyn.chLight.intensity = 4.5 * allOn;
  const lk = lerpN(1, .45, dim) + .3 * allOn - .3 * torchOn;
  dyn.lampShade.material.color.setRGB(1.7 * lk, 1.25 * lk, .7 * lk); dyn.lampHalo.material.opacity = .55 * lk;
  dyn.tableShade.material.color.setRGB(1.8 * lk, 1.35 * lk, .8 * lk); dyn.tableHalo.material.opacity = .5 * lk;
  const bk = .55 + .45 * (1 - dim) + .4 * allOn;
  for (const b of dyn.bulbs) b.material.color.setRGB(3.0 * bk, 2.1 * bk, 1.0 * bk);
  dyn.moon.intensity = lerpN(2.2, 1.8, dim);
  // ---- vehicles and their lights
  const vh = vehicles(t);
  const ch = V(CH.x, CH.y, CH.z);
  for (const sp of dyn.spots) sp.intensity = 0;
  dyn.car.visible = !!vh.car; dyn.headGlow.forEach(g => g.visible = false);
  if (vh.car) {
    dyn.car.position.set(vh.car.x, 0, vh.car.z); dyn.car.rotation.set(0, vh.car.ry, 0); dyn.car.updateMatrixWorld();
    _fwd.set(-Math.cos(vh.car.ry), 0, Math.sin(vh.car.ry));
    const color = false;   // both headlights the same warm white (two coloured beams looked silly)
    for (let i = 0; i < 2; i++) {
      const p = dyn.car.localToWorld(V(-2.4, .55, i ? .58 : -.58)), sp = dyn.spots[i];
      _to.copy(ch).sub(p).normalize(); const face = ramp(_fwd.dot(_to), .8, .97);
      sp.position.copy(p); sp.angle = (p.x > 30 ? 4 : 9) * DEG;
      sp.color.set(color ? (i ? '#40c8ff' : '#ffd040') : '#ffe8b8');
      sp.intensity = (color ? 1.6 : 1.05) * face * vh.carK;
      const gl = dyn.headGlow[i]; gl.visible = true; gl.position.copy(p).add(_fwd.clone().multiplyScalar(.12));
      gl.material.color.set(color ? (i ? '#7fdcff' : '#ffe070') : '#fff2c8'); gl.material.opacity = .9 * vh.carK;
      gl.scale.setScalar(Math.min(1.5, .7 + 10 / Math.max(6, p.distanceTo(cam.position))));
      dyn.headBulbs[i].material.color.copy(color ? (i ? HDR(1.2, 3.2, 4) : HDR(4, 3.4, .8)) : HDR(4, 3.6, 2.6));
    }
  }
  dyn.truck.visible = !!vh.truck; dyn.barGlow.visible = !!vh.truck && vh.barK > .01;
  if (vh.truck) {
    dyn.truck.position.set(vh.truck.x, 0, vh.truck.z); dyn.truck.updateMatrixWorld();
    dyn.bar.material.color.setRGB(.6 + 3.0 * vh.barK, .6 + 2.6 * vh.barK, .5 + 1.9 * vh.barK);
    dyn.barGlow.position.copy(dyn.truck.localToWorld(V(-3.3, .9, 0))); dyn.barGlow.material.opacity = .45 * vh.barK;
    for (let i = 2; i < 9; i++) { const sp = dyn.spots[i], k = (i - 2) / 6 - .5; sp.position.copy(dyn.truck.localToWorld(V(-3.2, .9, k * 1.9))); sp.color.set('#fff0d0'); sp.angle = 10 * DEG; sp.intensity = .45 * vh.barK; }
  }

  // ---- the playboy at the wheel (seated: no legs, hip on the driver's seat, a smug half-lid, one arm resting up)
  const Dv = cast.driver;
  const toCam = cam.position.clone().sub(dyn.car.position); toCam.y = 0;
  if (vh.car && dyn.car.visible && _fwd.dot(toCam.normalize()) > .2) {
    const hip = dyn.car.localToWorld(V(.3, .78, .4));
    Dv.show(); Dv.place(hip.x, hip.y - (1000 - 640) * Dv.px, hip.z, cam, tint, 1);
    const cool = t > T('headlights') - .2 && t < T('bigger') - .2;
    Dv.draw({ expr: cool ? 'grin' : 'smile', look: .35, lookY: .1, noLegs: true, armL: [40, 60], armR: cool ? [150, 30] : [70, -40],
      blink: bl(7, T('headlights') - .2), lit: -1, shade: COOL, rim: { color: '#fff0c8', a: .3 } });
    Dv.shadow.visible = false;
  } else Dv.hide();
  // ---- the man
  const M = cast.man; M.show(); dyn.arm.hide();
  const hook = t < T('When') - .3, ask = t > T('How') - .4 && t < T('headlights') - .45, end = t > T('more', 2) - .4;
  dyn.stool.visible = hook;
  if (hook || ask || end) {
    let pos, d;
    if (hook) {
      pos = [-.38, .36, .62];
      d = { expr: t < A('thirteen') ? 'smile' : 'proud', look: .5, lookY: .7, noArmR: true, armL: [150, 30] };
    } else if (ask) {
      pos = [.15, 0, .95];
      d = { expr: 'worried', look: -.3, lookY: .2, armR: [150, -80], armL: [18, 10] };
    } else {
      pos = [.75, 0, .45];
      const torch = t > T('flashlight') - .4;
      d = torch ? { expr: 'grin', look: -.6, lookY: .2, noArmR: true, armL: [20, 12] }
        : { expr: 'grin', look: -.3, lookY: .1, armL: [158, 14], armR: [150, 20], bob: -Math.abs(Math.sin(t * 9)) * 12 };
    }
    M.place(pos[0], pos[1], pos[2], cam, tint);
    M.draw({ ...d, mouth: 0, blink: bl(1, A('thirteen'), A('How'), A('more', 2), A('flashlight')), lit: -1, shade: COOL, rim: { color: WARM, a: .38 } });
    M.castFrom(dyn.lampPos);
    if (hook) dyn.arm.set(1, dyn.tapeCase.position.clone().add(V(.02, -.03, .02)), { sag: .04, tint });
  } else M.hide();
  // ---- the flashlight: held up, aimed at the chandelier, throws a GIANT shadow on the far wall
  const tg = dyn.torch; tg.g.visible = torchOn > .01; tg.glow.visible = tg.g.visible; tg.sp.intensity = 2.4 * torchOn;
  if (tg.g.visible) {
    const sw = Math.sin((t - T('play')) * 2.0) * ramp(t, T('play') - .2, T('play') + .3);
    const tp = V(.5, 1.45, .9 + .1 * sw);
    const dir = ch.clone().sub(tp).normalize();
    tg.g.position.copy(tp); tg.g.quaternion.setFromUnitVectors(V(-1, 0, 0), dir);
    tg.sp.position.copy(tp); tg.sp.target.position.copy(ch); tg.sp.angle = 26 * DEG;
    tg.glow.position.copy(tp).add(dir.clone().multiplyScalar(.13)); tg.glow.material.opacity = .8 * torchOn;
    dyn.arm.set(1, tp.clone().add(dir.clone().multiplyScalar(-.06)), { sag: .05, tint });
  }
  // ---- measurements and marks
  const wallY = 2.02;
  const a1 = ramp(t, T('Look') - .1, T('Look') + .2) * (1 - ramp(t, T('When') - .5, T('When') - .3));
  dyn.tape.visible = dyn.tapeCase.visible = a1 > .02; dyn.tape.material.opacity = a1;
  const n1 = ramp(t, T('thirteen') - .15, T('thirteen') + .2) * (1 - ramp(t, T('When') - .5, T('When') - .3));
  dyn.l1.visible = n1 > .02; dyn.l1.material.opacity = n1; dyn.l1.position.set(0, CH.y - .13, .03); dyn.l1.scale.set(.42, .105, 1);
  const a2 = ramp(t, T('twelve') - .15, T('twelve') + .2) * (1 - ramp(t, T('How') - .2, T('How')));
  dyn.wallTape.visible = a2 > .02; dyn.wallTape.material.opacity = a2; dyn.wallTape.position.set(WALL_X + .02, wallY - .2, 0);
  dyn.l2.visible = a2 > .02; dyn.l2.material.opacity = a2; dyn.l2.position.set(WALL_X + .1, wallY - .34, 0); dyn.l2.scale.set(.5, .125, 1);
  const a3 = ramp(t, T('full') - .1, T('full') + .25) * (1 - ramp(t, T('more', 2) - .2, T('more', 2)));
  dyn.l3.visible = a3 > .02; dyn.l3.material.opacity = a3; dyn.l3.position.set(WALL_X + .1, wallY - .34, 0); dyn.l3.scale.set(.5, .125, 1);
  if (a3 > .02) { dyn.wallTape.visible = true; dyn.wallTape.material.opacity = a3; dyn.wallTape.position.set(WALL_X + .02, wallY - .2, 0); }
  const aq = ramp(t, T('shadow', 2) - .05, T('shadow', 2) + .15) * (1 - ramp(t, T('shrink') + .4, T('shrink') + .7));
  dyn.q.visible = aq > .02; dyn.q.material.opacity = aq; dyn.q.position.set(.45, 1.55, 1.07); dyn.q.scale.set(.5, .125, 1);
  const ac = ramp(t, T('only'), T('only') + .3) * (1 - ramp(t, T('bigger') - .4, T('bigger') - .2));
  dyn.core.visible = ac > .02; dyn.core.material.opacity = ac; dyn.core.position.set(WALL_X + .04, wallY + .1, 0); dyn.core.scale.set(.42, .36, 1);
  // ---- look (lens, grade) per beat
  const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
  const outside = cam.position.x > 3;
  const L = outside ? focusOn(V(10, 1, 0), 2, 40) : cam.position.x > 1.6 && s.look.x > 3 ? focusOn(V(14, 1, 0), 2, 30) : focusOn(V(-1, 1.6, 0), 2, 4);
  Object.assign(L, { sat: 1.28, lift: [.11, .1, .17], gamma: .76, bloom: 1.0, vignette: .08, contrast: 1.03 });
  L.tint = GRADE;
  L.blur = s.moving > .15 ? 16 : 0;
  return L;
}

export function overlay(g, t, ctx) {}
