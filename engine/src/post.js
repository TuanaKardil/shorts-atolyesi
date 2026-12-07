// post.js — the look: ink lines on the 3D world, lens blur, character composite, bloom, grade.
// Pipeline per frame (all at output size):
//   1. world (layer 0)            -> rtWorld  (colour + depth texture; the shadow maps are refreshed here)
//   2. world normals (layer 0)    -> rtNormal
//   3. ink pass                   -> rtInk    (black lines from depth jumps + normal creases; 3.4 px near, 2.2 px far,
//                                               creases thinner: the widths measured on the reference, docs/analiz/cizgi.md)
//   4. lens blur (depth based)    -> rtLens
//   5. characters (layer 1) over a depth-only copy of the world -> rtChars (premultiplied)
//   6. composite                  -> rtComp
//   7. bloom: everything BRIGHTER THAN WHITE glows (5 blurred levels; the three wide ones carry most of it and a soft
//      shoulder keeps the core from burning out, because the reference halo is broad and flat: still a third of its
//      strength 40 px from the lamp, docs/analiz/isik.md)
//   8. composite + bloom + grade  -> screen
// Characters carry their own plum outline, so the world ink never touches them.
// The targets are half-float: a flame or a lamp glass is given a colour above 1 (HDR) and only those bloom;
// a white head (1, 1, 1) never does.
import * as THREE from 'three';

const FS_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DEPTH_FN = `
uniform float near; uniform float far;
float linZ(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
`;

const INK_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tNormal;
uniform vec2 res; uniform vec3 inkColor; uniform float inkNear; uniform float inkFar; uniform float inkStrength;
uniform float depthThresh; uniform float normalThresh; uniform float fogInk;
uniform sampler2D tAO; uniform float aoStrength;
${DEPTH_FN}
void main(){
  vec3 c = texture2D(tColor, vUv).rgb;
  float dc = texture2D(tDepth, vUv).x;
  float z = linZ(dc);
  if (dc >= 0.9999) { gl_FragColor = vec4(c, 1.0); return; }
  if (aoStrength > 0.0) c *= mix(1.0, texture2D(tAO, vUv).r, aoStrength * (1.0 - clamp((z - 25.0) / 60.0, 0.0, 1.0)));
  float w = mix(inkNear, inkFar, clamp((z - 4.0) / 60.0, 0.0, 1.0));
  vec2 px = w / res;
  vec3 nc = texture2D(tNormal, vUv).xyz * 2.0 - 1.0;
  float e = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = i == 0 ? vec2(px.x, 0.0) : i == 1 ? vec2(-px.x, 0.0) : i == 2 ? vec2(0.0, px.y) : vec2(0.0, -px.y);
    float dn = texture2D(tDepth, vUv + o).x;
    float zn = linZ(dn);
    float dz = (zn - z) / z;                      // only the NEAR side of a depth jump draws (no double lines)
    e = max(e, smoothstep(depthThresh, depthThresh * 2.2, dz));
    vec3 nn = texture2D(tNormal, vUv + o * 0.34).xyz * 2.0 - 1.0;   // a crease is drawn from both sides: a third of the reach each
    e = max(e, smoothstep(normalThresh, normalThresh + 0.25, 1.0 - dot(nc, nn)) * 0.85);
  }
  float far01 = clamp((z - 30.0) / 90.0, 0.0, 1.0);
  float k = e * inkStrength * (1.0 - far01 * fogInk);
  gl_FragColor = vec4(mix(c, inkColor, k), 1.0);
}`;

const LENS_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
uniform float focus; uniform float cocMax; uniform float range;
${DEPTH_FN}
const int N = 40;
// things NEARER than the focus blur faster and further (a near object at the frame's edge goes properly soft)
float coc(float z){ float d = z - focus; return clamp(abs(d) * (d < 0.0 ? 2.2 : 1.0) / max(range, 0.01), 0.0, d < 0.0 ? 1.7 : 1.0) * cocMax; }
void main(){
  float z = linZ(texture2D(tDepth, vUv).x);
  float r = coc(z);
  if (r < 0.6) { gl_FragColor = texture2D(tColor, vUv); return; }
  vec3 acc = vec3(0.0); float wsum = 0.0;
  for (int i = 0; i < N; i++) {
    float fi = float(i);
    float a = fi * 2.39996;                        // golden-angle spiral
    float rr = sqrt((fi + 0.5) / float(N));
    vec2 o = vec2(cos(a), sin(a)) * rr * r / res;
    float zs = linZ(texture2D(tDepth, vUv + o).x);
    float rs = coc(zs);
    float w = zs < z ? clamp(rs / max(r, 0.001), 0.0, 1.0) : 1.0; // sharp things in front don't bleed
    acc += texture2D(tColor, vUv + o).rgb * w; wsum += w;
  }
  gl_FragColor = vec4(acc / max(wsum, 0.001), 1.0);
}`;

// SSAO (opt-in, QUALITY.ao): normal-oriented hemisphere samples in view space, from the world depth and the
// view-space normals we already render for the ink. Interleaved-gradient noise rotates the kernel per pixel;
// AO_BLUR (4x4, depth-aware) takes the noise out. Only the world gets it: characters are composited later.
const AO_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tDepth; uniform sampler2D tNormal; uniform vec2 res;
uniform mat4 proj; uniform mat4 projInv; uniform float radius; uniform float bias;
uniform vec3 kernel[16];
vec3 viewPos(vec2 uv, float d){ vec4 p = projInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
void main(){
  float d = texture2D(tDepth, vUv).x;
  if (d >= 0.9999) { gl_FragColor = vec4(1.0); return; }
  vec3 P = viewPos(vUv, d);
  vec3 N = normalize(texture2D(tNormal, vUv).xyz * 2.0 - 1.0);
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float a = ign * 6.2831853;
  vec3 rv = vec3(cos(a), sin(a), 0.0);
  vec3 T = normalize(rv - N * dot(rv, N)); vec3 B = cross(N, T); mat3 TBN = mat3(T, B, N);
  float r = radius * clamp(-P.z / 3.0, 0.6, 4.0);          // a wider reach far away, so walls far off still meet the floor softly
  float occ = 0.0;
  for (int i = 0; i < 16; i++) {
    vec3 S = P + TBN * kernel[i] * r;
    vec4 c = proj * vec4(S, 1.0); vec2 suv = c.xy / c.w * 0.5 + 0.5;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float sz = viewPos(suv, texture2D(tDepth, suv).x).z;
    float range = smoothstep(0.0, 1.0, r / max(abs(P.z - sz), 1e-4));
    occ += (sz >= S.z + bias * r ? 1.0 : 0.0) * range;
  }
  gl_FragColor = vec4(vec3(1.0 - occ / 16.0), 1.0);
}`;
const AO_BLUR = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 res;
${DEPTH_FN}
void main(){
  float z0 = linZ(texture2D(tDepth, vUv).x);
  float s = 0.0, w = 0.0;
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
    vec2 o = (vec2(float(x), float(y)) + 0.5) / res;
    float z = linZ(texture2D(tDepth, vUv + o).x);
    float k = 1.0 / (1.0 + abs(z - z0) * 40.0 / z0);
    s += texture2D(tAO, vUv + o).r * k; w += k;
  }
  gl_FragColor = vec4(vec3(s / w), 1.0);
}`;
// FXAA 3.11-style (opt-in, QUALITY.fxaa): smooths the ink lines and the edges of the world after the grade.
const FXAA_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 res;
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec2 px = 1.0 / res;
  vec3 cM = texture2D(tColor, vUv).rgb;
  float lM = lum(cM), lN = lum(texture2D(tColor, vUv + vec2(0.0, px.y)).rgb), lS = lum(texture2D(tColor, vUv - vec2(0.0, px.y)).rgb);
  float lE = lum(texture2D(tColor, vUv + vec2(px.x, 0.0)).rgb), lW = lum(texture2D(tColor, vUv - vec2(px.x, 0.0)).rgb);
  float lNW = lum(texture2D(tColor, vUv + vec2(-px.x, px.y)).rgb), lNE = lum(texture2D(tColor, vUv + px).rgb);
  float lSW = lum(texture2D(tColor, vUv - px).rgb), lSE = lum(texture2D(tColor, vUv + vec2(px.x, -px.y)).rgb);
  float mn = min(lM, min(min(lN, lS), min(lE, lW))), mx = max(lM, max(max(lN, lS), max(lE, lW)));
  float range = mx - mn;
  if (range < max(0.0312, mx * 0.125)) { gl_FragColor = vec4(cM, 1.0); return; }
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
  float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, -8.0, 8.0) * px;
  vec3 A = 0.5 * (texture2D(tColor, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tColor, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
  vec3 B = A * 0.5 + 0.25 * (texture2D(tColor, vUv - dir * 0.5).rgb + texture2D(tColor, vUv + dir * 0.5).rgb);
  float lB = lum(B);
  gl_FragColor = vec4((lB < mn || lB > mx) ? A : B, 1.0);
}`;

const COMP_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tWorld; uniform sampler2D tChars;
void main(){
  vec3 w = texture2D(tWorld, vUv).rgb;
  vec4 ch = texture2D(tChars, vUv);
  gl_FragColor = vec4(w * (1.0 - ch.a) + ch.rgb, 1.0);
}`;

// bright pass: a 4x4 box downsample that keeps only what is above the threshold (soft knee)
const BRIGHT_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 texel; uniform float threshold; uniform float knee;
void main(){
  vec3 c = texture2D(tColor, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tColor, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(tColor, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tColor, vUv + texel * vec2(1.0, 1.0)).rgb;
  c = min(c * 0.25, vec3(12.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee); soft = soft * soft / (4.0 * knee + 1e-4);
  gl_FragColor = vec4(c * max(soft, br - threshold) / max(br, 1e-4), 1.0);
}`;
const BLUR_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 dir;
void main(){
  vec3 c = texture2D(tColor, vUv).rgb * 0.227027;
  c += (texture2D(tColor, vUv + dir * 1.3846).rgb + texture2D(tColor, vUv - dir * 1.3846).rgb) * 0.316216;
  c += (texture2D(tColor, vUv + dir * 3.2308).rgb + texture2D(tColor, vUv - dir * 3.2308).rgb) * 0.070270;
  gl_FragColor = vec4(c, 1.0);
}`;

const FINAL_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tComp; uniform sampler2D tB0; uniform sampler2D tB1; uniform sampler2D tB2; uniform sampler2D tB3; uniform sampler2D tB4; uniform vec2 res;
uniform float sat; uniform vec3 lift; uniform vec3 gain; uniform float vignette; uniform float contrast;
uniform float flash; uniform vec3 tint; uniform float bloom; uniform float gamma;
void main(){
  vec3 c = texture2D(tComp, vUv).rgb;
  vec3 b = texture2D(tB0, vUv).rgb * 0.5 + texture2D(tB1, vUv).rgb * 0.8 + texture2D(tB2, vUv).rgb * 1.5 + texture2D(tB3, vUv).rgb * 2.6 + texture2D(tB4, vUv).rgb * 2.8;
  b /= 1.0 + 0.45 * max(b.r, max(b.g, b.b));       // shoulder: a wide halo without a burnt-out core
  c += b * bloom;
  c *= tint;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat);
  c = pow(max(c, vec3(0.0)), vec3(gamma));          // < 1 opens the darks and mids, whites stay put
  c = (c - 0.5) * contrast + 0.5;
  c = lift + c * (gain - lift);                    // no pure black: the floor is the lift colour
  vec2 q = vUv - 0.5; q.x *= res.x / res.y;
  c *= 1.0 - vignette * smoothstep(0.35, 0.95, length(q) * 1.25);
  c = mix(c, vec3(1.0), flash);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class Post {
  // q (the story's QUALITY): { msaa: 4 (multisampled world + characters), ao: { strength, radius }, fxaa: true }
  constructor(renderer, W, H, q = {}) {
    this.r = renderer; this.W = W; this.H = H; this.q = q;
    const ms = q.msaa || 0;
    const mk = (depth) => {
      const rt = new THREE.WebGLRenderTarget(W, H, { samples: depth ? ms : 0, type: THREE.HalfFloatType });
      if (depth) { rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType; }
      return rt;
    };
    this.rtWorld = mk(true); this.rtNormal = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); this.rtNormal.depthTexture = new THREE.DepthTexture(W, H); this.rtNormal.depthTexture.type = THREE.UnsignedIntType; this.rtInk = mk(false); this.rtLens = mk(false);
    this.rtChars = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: ms });
    this.rtChars.depthTexture = new THREE.DepthTexture(W, H); this.rtChars.depthTexture.type = THREE.UnsignedIntType;
    this.rtComp = mk(false);
    // bloom chain: W/4 ... W/64 (two targets per level: blur across, then down)
    this.bl = [4, 8, 16, 32, 64].map(d => { const w = Math.max(2, Math.round(W / d)), h = Math.max(2, Math.round(H / d));
      const t = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); return { w, h, a: t(), b: t() }; });
    this.normalMat = new THREE.MeshNormalMaterial();
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
    this.hiddenMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, visible: false });
    this._cut = new WeakMap(); this._cutN = new WeakMap();
    this.cutNormal = m => { let d = this._cutN.get(m); if (!d) { d = new THREE.ShaderMaterial({ side: m.side, uniforms: { map: { value: m.map }, alphaTest: { value: m.alphaTest } },
      vertexShader: 'varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform float alphaTest; varying vec3 vN; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < alphaTest) discard; vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }' }); this._cutN.set(m, d); }
      d.uniforms.map.value = m.map; return d; };
    this.cutDepth = m => { let d = this._cut.get(m); if (!d) { d = new THREE.MeshBasicMaterial({ map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest, side: m.side, colorWrite: false }); this._cut.set(m, d); } d.map = m.map; return d; };
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = (frag, uniforms) => {
      const m = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
      const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); return { m, s };
    };
    const res = new THREE.Vector2(W, H);
    this.ink = quad(INK_FRAG, {
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, res: { value: res },
      near: { value: .1 }, far: { value: 400 }, inkColor: { value: new THREE.Color('#0b0a0c') },
      inkNear: { value: 3.4 * W / 1080 }, inkFar: { value: 2.2 * W / 1080 }, inkStrength: { value: .95 },
      depthThresh: { value: .022 }, normalThresh: { value: .3 }, fogInk: { value: .45 },
      tAO: { value: null }, aoStrength: { value: 0 },
    });
    if (q.ao) {
      const kernel = []; let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < 16; i++) {
        const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * .85 + .15).normalize();
        const k = i / 16; v.multiplyScalar(.1 + .9 * k * k);                 // more samples close to the point
        kernel.push(v);
      }
      this.rtAO = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }); this.rtAO2 = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
      this.ao = quad(AO_FRAG, { tDepth: { value: null }, tNormal: { value: null }, res: { value: res }, proj: { value: new THREE.Matrix4() }, projInv: { value: new THREE.Matrix4() },
        radius: { value: q.ao.radius ?? .35 }, bias: { value: .04 }, kernel: { value: kernel } });
      this.aoBlur = quad(AO_BLUR, { tAO: { value: null }, tDepth: { value: null }, res: { value: res }, near: { value: .1 }, far: { value: 400 } });
    }
    if (q.fxaa) {
      this.rtFinal = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
      this.fxaa = quad(FXAA_FRAG, { tColor: { value: null }, res: { value: res } });
    }
    this.lens = quad(LENS_FRAG, {
      tColor: { value: null }, tDepth: { value: null }, res: { value: res }, near: { value: .1 }, far: { value: 400 },
      focus: { value: 5 }, cocMax: { value: 0 }, range: { value: 6 },
    });
    this.comp = quad(COMP_FRAG, { tWorld: { value: null }, tChars: { value: null } });
    this.bright = quad(BRIGHT_FRAG, { tColor: { value: null }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, threshold: { value: 1.0 }, knee: { value: .12 } });
    this.blur = quad(BLUR_FRAG, { tColor: { value: null }, dir: { value: new THREE.Vector2() } });
    this.final = quad(FINAL_FRAG, {
      tComp: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null }, tB4: { value: null }, res: { value: res }, bloom: { value: .9 },
      sat: { value: 1.12 }, lift: { value: new THREE.Vector3(.055, .045, .09) }, gain: { value: new THREE.Vector3(1, 1, 1) },
      vignette: { value: .22 }, contrast: { value: 1.06 }, flash: { value: 0 }, gamma: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) },
    });
  }
  // look: { focus, coc (px at 1080 wide), range, sat, lift:[r,g,b], gamma (<1 = brighter mids), vignette, flash, tint:[r,g,b], bloom, bloomAt (threshold) }
  render(scene, cam, look = {}) {
    const r = this.r, sx = this.W / 1080;
    cam.layers.set(0);
    // shadow casters that exist only for the shadow maps (a character's silhouette card): on for the world pass, off after it
    const so = scene.userData.shadowOnly || [], was = so.map(o => o.visible);
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.rtWorld); r.clear(); r.render(scene, cam);
    so.forEach(o => { o.visible = false; });
    const bg = scene.background; scene.background = null; const fog = scene.fog; scene.fog = null;
    // Transparent things (smoke, stink wisps, glows) and cut-out cards (a T-shirt, leaves) must not count as solid in the
    // two helper passes: with a plain override material their whole quad would be drawn, the ink pass would outline the
    // quad's edges (straight lines across the wall) and the quad would hide any character behind it.
    // So: transparent -> left out of both; cut-out -> drawn with its own alpha in both (normals and depth).
    const swap = [];
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.layers.isEnabled(0) || Array.isArray(o.material)) return;
      const m = o.material; if (m.transparent) swap.push([o, m, null, null]);
      else if (m.alphaTest > 0 && (m.map || m.alphaMap)) swap.push([o, m, null, this.cutDepth(m)]);
    });
    const opaque = [], other = [];
    scene.traverseVisible(o => { if (!o.material || !o.layers.isEnabled(0) || swap.some(x => x[0] === o)) return; (o.isMesh ? opaque : other).push([o, o.material]); });
    // normal pass: opaque -> normal material, cut-outs -> normals with their own alpha, transparent -> left out
    opaque.forEach(([o, m]) => { o.material = Array.isArray(m) ? m.map(() => this.normalMat) : this.normalMat; });
    swap.forEach(([o, m, n, d]) => { if (d) o.material = this.cutNormal(m); else o.visible = false; });
    r.setRenderTarget(this.rtNormal); r.setClearColor(0x8080ff, 1); r.clear(); r.render(scene, cam);
    // characters: depth of the world first (no colour), then layer 1 on a transparent target
    scene.overrideMaterial = null;
    opaque.forEach(([o, m]) => { o.material = Array.isArray(m) ? m.map(() => this.depthOnly) : this.depthOnly; }); other.forEach(([o]) => { o.visible = false; });
    swap.forEach(([o, m, n, d]) => { if (d) { o.visible = true; o.material = d; } });
    r.setRenderTarget(this.rtChars); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam);
    opaque.forEach(([o, m]) => { o.material = m; }); other.forEach(([o]) => { o.visible = true; }); swap.forEach(([o, m]) => { o.material = m; o.visible = true; });
    scene.fog = fog;
    cam.layers.set(1); r.autoClear = false; r.render(scene, cam); r.autoClear = true; cam.layers.set(0);
    scene.background = bg; r.setClearColor(0x000000, 1);
    so.forEach((o, i) => { o.visible = was[i]; });

    const iu = this.ink.m.uniforms;
    if (this.ao) {
      const au = this.ao.m.uniforms;
      au.tDepth.value = this.rtWorld.depthTexture; au.tNormal.value = this.rtNormal.texture;
      au.proj.value.copy(cam.projectionMatrix); au.projInv.value.copy(cam.projectionMatrixInverse);
      if (look.aoRadius != null) au.radius.value = look.aoRadius;
      r.setRenderTarget(this.rtAO); r.render(this.ao.s, this.fsCam);
      const bu2 = this.aoBlur.m.uniforms; bu2.tAO.value = this.rtAO.texture; bu2.tDepth.value = this.rtWorld.depthTexture; bu2.near.value = cam.near; bu2.far.value = cam.far;
      r.setRenderTarget(this.rtAO2); r.render(this.aoBlur.s, this.fsCam);
      iu.tAO.value = this.rtAO2.texture; iu.aoStrength.value = look.ao ?? this.q.ao.strength ?? .8;
    }
    iu.tColor.value = this.rtWorld.texture; iu.tDepth.value = this.rtWorld.depthTexture; iu.tNormal.value = this.rtNormal.texture;
    iu.near.value = cam.near; iu.far.value = cam.far;
    if (look.ink != null) iu.inkStrength.value = look.ink;
    r.setRenderTarget(this.rtInk); r.render(this.ink.s, this.fsCam);

    const lu = this.lens.m.uniforms;
    lu.tColor.value = this.rtInk.texture; lu.tDepth.value = this.rtWorld.depthTexture; lu.near.value = cam.near; lu.far.value = cam.far;
    lu.focus.value = look.focus ?? 5; lu.cocMax.value = (look.coc ?? 0) * sx; lu.range.value = look.range ?? 6;
    r.setRenderTarget(this.rtLens); r.render(this.lens.s, this.fsCam);

    const cu = this.comp.m.uniforms; cu.tWorld.value = this.rtLens.texture; cu.tChars.value = this.rtChars.texture;
    r.setRenderTarget(this.rtComp); r.render(this.comp.s, this.fsCam);
    // bloom: bright pass into level 0, then each level = the level above blurred across and down (a free downsample)
    const bu = this.bright.m.uniforms, ku = this.blur.m.uniforms, B = this.bl;
    bu.tColor.value = this.rtComp.texture; bu.threshold.value = look.bloomAt ?? 1.0;
    r.setRenderTarget(B[0].b); r.render(this.bright.s, this.fsCam);
    ku.tColor.value = B[0].b.texture; ku.dir.value.set(1 / B[0].w, 0); r.setRenderTarget(B[0].a); r.render(this.blur.s, this.fsCam);
    ku.tColor.value = B[0].a.texture; ku.dir.value.set(0, 1 / B[0].h); r.setRenderTarget(B[0].b); r.render(this.blur.s, this.fsCam);
    ku.tColor.value = B[0].b.texture; ku.dir.value.set(1 / B[0].w, 0); r.setRenderTarget(B[0].a); r.render(this.blur.s, this.fsCam);
    for (let i = 1; i < B.length; i++) {
      ku.tColor.value = B[i - 1].a.texture; ku.dir.value.set(1 / B[i].w, 0); r.setRenderTarget(B[i].b); r.render(this.blur.s, this.fsCam);
      ku.tColor.value = B[i].b.texture; ku.dir.value.set(0, 1 / B[i].h); r.setRenderTarget(B[i].a); r.render(this.blur.s, this.fsCam);
    }
    const fu = this.final.m.uniforms;
    fu.tComp.value = this.rtComp.texture; fu.tB0.value = B[0].a.texture; fu.tB1.value = B[1].a.texture; fu.tB2.value = B[2].a.texture; fu.tB3.value = B[3].a.texture; fu.tB4.value = B[4].a.texture;
    fu.bloom.value = look.bloom ?? .9;
    fu.sat.value = look.sat ?? 1.12; fu.vignette.value = look.vignette ?? .22; fu.flash.value = look.flash ?? 0;
    fu.contrast.value = look.contrast ?? 1.06; fu.gamma.value = look.gamma ?? 1;
    const L = look.lift ?? [.055, .045, .09]; fu.lift.value.set(...L);
    const T = look.tint ?? [1, 1, 1]; fu.tint.value.set(...T);
    if (this.fxaa) {
      r.setRenderTarget(this.rtFinal); r.render(this.final.s, this.fsCam);
      this.fxaa.m.uniforms.tColor.value = this.rtFinal.texture;
      r.setRenderTarget(null); r.render(this.fxaa.s, this.fsCam);
    } else { r.setRenderTarget(null); r.render(this.final.s, this.fsCam); }
  }
}
