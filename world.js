// PROTOTYPE - NOT FOR PRODUCTION
// Question: 모래와 물이 반응하는 것만으로 10분 동안 계속 짓고 싶어지는가?
// Date: 2026-12-22
// Everything drawn: sky, sand, sea, light, and every prop and creature, all built in code.
'use strict';
const HOLES = 48, GLSL = `#define HOLES 48
#ifndef QUAL
#define QUAL 1
#endif

uniform sampler2D uTex; uniform sampler2D uMask; uniform float uMark; uniform vec3 uGrid; uniform vec4 uBox; uniform float uSea, uT, uDusk, uNight, uNoon, uGhost; uniform vec3 uSun, uMoon, uLit, uGlint;
uniform sampler2D uHole; uniform vec4 uHA[HOLES], uHB[HOLES], uHC[HOLES];
vec4 holesAt(vec2 p) { return texture2D(uHole, ((p - uBox.xy) / uGrid.z + .5) / uGrid.xy) * 255. + .5; } // up to four holes near this place, one over another: their numbers, counted from 1; below 1 is none
float bore(int k, vec3 p, out float fl) { // distance from the opening of hole k, negative inside; fl is its floor
  vec4 a = uHA[k], b = uHB[k], c = uHC[k]; vec2 q = p.xz - a.xy; float t = dot(q, a.zw), v = abs(dot(q, vec2(-a.w, a.z))); fl = c.x + c.y * t; float y = p.y - fl, d = v - b.x, e = y - b.y + c.z;
  if (c.z < -.001) d = (length(vec2(v / b.x, 2. * y / b.y - 1.)) - 1.) * b.x; else if (c.z < .001) d = max(d, y - b.y); else if (e > 0.) d = (length(vec2(v / b.x, e / c.z)) - 1.) * min(b.x, c.z);
  return max(max(d, -y), max(b.z - t, t - b.w)); }
float sole(int k, vec2 p) { vec4 a = uHA[k], b = uHB[k], c = uHC[k]; vec2 q = p - a.xy; float v = dot(q, vec2(-a.w, a.z)) / b.x; return c.x + c.y * dot(q, a.zw) + (c.z < -.001 ? b.x * (1. - sqrt(max(0., 1. - v * v))) : 0.); } // where water lies in it
float ss(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
uniform sampler2D uLand, uCaust; uniform vec4 uLandBox, uSoak, uLamp[2]; uniform vec3 uTop, uMid, uLow, uHalo, uDiscC, uDeep, uShal, uFar, uFoamC, uDry, uDampC, uSoaked, uGrass, uBuilt; uniform vec2 uDisc, uMoonR; uniform float uSpread, uWeb, uLace, uOld, uShine, uRipple, uHaze, uLampK, uVivid;
vec2 land(vec2 p) { return texture2D(uLand, (p - uLandBox.xy) / uLandBox.zw).xy; } // the untouched ground of this map, and how far inside its grass
float beach(vec2 p) { return land(p).x; }
vec4 cell(vec2 p) { return texture2D(uTex, ((p - uBox.xy) / uGrid.z + .5) / uGrid.xy); }
float mask(vec2 p) { return texture2D(uMask, ((p - uBox.xy) / uGrid.z + .5) / uGrid.xy).x; }
float rim(vec2 p) { vec2 q = min(p - uBox.xy, uBox.zw - p); return ss(.30, .04, min(q.x, q.y)); }
float past(vec2 p) { float q = max(uBox.x - p.x, p.x - uBox.z); return max(max(ss(.9, .2, p.y - uBox.y), ss(.30, .04, uBox.w - p.y)), uOld > .5 ? ss(2., 20., q) : ss(0., 6., q)); } // the same for water, foam and wet sand: along the shore they run on past the sides and die away, so the play area has no end to be seen
vec2 inner(vec2 p) { return vec2(clamp(p.x, uBox.x + .5, uBox.z - .5), p.y); } // the place whose water goes on out there
float swell(vec2 p) { return sin(p.y * 1.1 + uT * 1.2 + sin(p.x * .15) * 1.2) * .03 + sin(p.y * .37 - p.x * .22 + uT * .7) * .04; }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
uniform sampler2D uNoise, uBake; uniform float uHoled;
float noise(vec2 p) { vec2 f = fract(p); return texture2D(uNoise, (floor(p) + f * f * (3. - 2. * f) + .5) / 256.).x; }
#if QUAL > 0
float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 7.) * .27 + noise(p * 4.1 + 3.) * .15 + noise(p * 8.2) * .08; }
#else
float fbm(vec2 p) { return noise(p) * .62 + noise(p * 2.03 + 7.) * .38; }
#endif
float lace(vec2 p) { p += .35 * vec2(noise(p * 1.3), noise(p * 1.3 + 9.)); float a = 1. - abs(noise(p * 3.2) * 2. - 1.), b = 1. - abs(noise(p * 7.1 + 5.) * 2. - 1.); return a * a * .55 + b * .30 + noise(p * 15.) * .15; } // the net of threads that foam draws out into
vec3 sky(vec3 d) {
  float y = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  y *= uSpread; vec3 c = mix(uLow, uMid, ss(0., .15, y)); c = mix(c, uTop, ss(.12, .75, y));
  c += uHalo * (pow(s, 7.) * .22 + pow(s, 60.) * .35);
  c += vec3(.35, .45, .65) * pow(max(dot(d, uMoon), 0.), 90.) * .5 * uNight;
  return c;
}
`;
const LIN = 'vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }\n';

class World {
  constructor(canvas, sim, cheap, aa = true) {
    this.sim = sim; this.cheap = cheap; const T = THREE;
    this.q = { shadow: 2, sand: 1, water: 1, lod: 1, bright: 1 }; this.makeRenderer(canvas, aa && !cheap);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(42, 1, 0.1, 3000);
    this.tex = new T.DataTexture(sim.tex, sim.N, sim.R, T.RGBAFormat, T.FloatType);
    this.tex.minFilter = this.tex.magFilter = T.LinearFilter; this.tex.needsUpdate = true;
    this.mask = new T.DataTexture(new Uint8Array(sim.N * sim.R), sim.N, sim.R, T.RedFormat, T.UnsignedByteType); this.mask.minFilter = this.mask.magFilter = T.LinearFilter; this.mask.needsUpdate = true;
    const vecs = () => Array.from({ length: HOLES }, () => new T.Vector4());
    this.u = { uTex: { value: this.tex }, uMask: { value: this.mask }, uMark: { value: 0 }, uGrid: { value: new T.Vector3(sim.N, sim.R, sim.d) }, uBox: { value: new T.Vector4(sim.x0, sim.z0, sim.x1, sim.z1) }, uSea: { value: -0.5 }, uT: { value: 0 }, uDusk: { value: 0 },
      uSun: { value: new T.Vector3(0, 1, 0) }, uMoon: { value: new T.Vector3(0, 1, 0) }, uLit: { value: new T.Vector3(0, 1, 0) }, uGlint: { value: new T.Vector3() }, uNight: { value: 0 }, uNoon: { value: 0 },
      uHole: { value: null }, uHA: { value: vecs() }, uHB: { value: vecs() }, uHC: { value: vecs() }, uGhost: { value: 0 }, uNoise: { value: null }, uBake: { value: null }, uHoled: { value: 0 }, uCur: { value: new T.Vector4(0, 0, 0, 0) }, uCurK: { value: 0 }, uWetY: { value: -0.4 } }; Object.assign(this.u, Look.uniforms());
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.bias = -0.0006; sc.normalBias = 0.035;
    Object.assign(sc.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 5, far: 130 });
    this.hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.holeTex = new T.DataTexture(new Uint8Array(sim.N * sim.R * 4), sim.N, sim.R, T.RGBAFormat, T.UnsignedByteType); this.holeTex.needsUpdate = true; this.u.uHole.value = this.holeTex; this.bores = [];
    let s = 77; const nd = new Uint8Array(65536).map(() => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (t ^ (t >>> 14)) & 255; }), nt = new T.DataTexture(nd, 256, 256, T.RedFormat, T.UnsignedByteType); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.minFilter = nt.magFilter = T.LinearFilter; nt.needsUpdate = true; this.u.uNoise.value = nt;
    this.u.uCaust.value = Look.web(); this.makeBake(); this.makeSky(); this.makeBlocks(); this.makeGround(); this.setMap();
    this.bits = this.makeBits(); this.point(null);
  }
  makeRenderer(canvas, aa) {
    const T = THREE, r = this.r = new T.WebGLRenderer({ canvas, antialias: aa, powerPreference: 'high-performance' }); this.aa = aa;
    r.shadowMap.enabled = !this.cheap; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05 * this.q.bright;
  }
  setMap() { // everything that belongs to the beach of maps.js being played: its ground, its colours and what stands on it
    this.place(); this.look = Look.of(MAP); Look.land(this.u); if (this.edge) this.edge.free(); this.edge = null; if (this.set) this.set.free(); this.set = null; if (MAP.old && !this.far) { this.far = new THREE.Group(); this.scene.add(this.far); this.makeFar(); } if (this.far) this.far.visible = !!MAP.old;
    if (!MAP.old) { this.set = Scenery.build(this, MAP); this.scene.add(this.set.root); } if (!MAP.sea) { this.edge = Scenery.border(this, MAP); this.scene.add(this.edge.root); } const l = this.set ? this.set.lamps : []; this.u.uLamp.value.forEach((v, i) => l[i] ? v.set(...l[i]) : v.set(0, -99, 0, 0)); this.lift = undefined; this.stale = true;
  }
  gpuName() { const gl = this.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); if (/SwiftShader|Basic Render|llvmpipe/i.test(n)) return '그래픽 가속이 꺼져 있어요'; const m = /ANGLE \([^,]*, (.+?)(?: \(0x|,| Direct3D| OpenGL| Metal)/.exec(n); return (m ? m[1] : n).replace(/\((TM|R)\)/g, '').replace(/\s+/g, ' ').trim() || '알 수 없는 그래픽 장치'; }
  render() { // draws the picture; now and then the graphics chip is asked how long it took
    const r = this.r, gl = r.getContext(); if (this.timerOf !== r) { this.timerOf = r; this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.asked = null; this.gpuMs = null; this.asks = 0; } const x = this.timer; let q = null;
    if (x && !this.asked && ++this.asks % 8 === 0) { q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); } r.render(this.scene, this.cam); if (q) { gl.endQuery(x.TIME_ELAPSED_EXT); this.asked = q; return; }
    if (this.asked && gl.getQueryParameter(this.asked, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(x.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(this.asked, gl.QUERY_RESULT) / 1e6; this.gpuMs = this.gpuMs === null ? ms : this.gpuMs * 0.7 + ms * 0.3; } gl.deleteQuery(this.asked); this.asked = null; }
  }
  smoothEdges(aa) { // returns the new canvas, or null when nothing had to change
    if (aa === this.aa || this.cheap) return null; const old = this.r, c = document.createElement('canvas'); c.id = old.domElement.id; c.style.cursor = old.domElement.style.cursor; this.makeRenderer(c, aa);
    const m = this.sun.shadow; if (m.map) { m.map.dispose(); m.map = null; } this.bakeRT.dispose(); this.sim.hotLo = 0; this.sim.hotHi = this.sim.R - 1; this.tex.needsUpdate = this.mask.needsUpdate = this.holeTex.needsUpdate = this.u.uLand.value.needsUpdate = this.u.uCaust.value.needsUpdate = true; this.stale = true;
    old.domElement.replaceWith(c); old.dispose(); old.forceContextLoss(); return c;
  }
  size(w, h, aspect) { w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (this.w !== w || this.h !== h || this.sizedBy !== this.r) { this.w = w; this.h = h; this.sizedBy = this.r; this.r.setPixelRatio(1); this.r.setSize(w, h, false); } this.cam.aspect = aspect; this.cam.updateProjectionMatrix(); }
  quality(q) { // q: shadow 0-3, sand 0-2, water 0-2, lod 0-2, bright
    const o = this.q; this.q = { ...o, ...q }; this.r.toneMappingExposure = 1.05 * this.q.bright;
    const set = (m, v) => { if (m.defines && m.defines.QUAL === v) return; m.defines = { ...m.defines, QUAL: v }; m.needsUpdate = true; };
    for (const m of [this.plain, this.pierced, this.innerSand, ...this.bores.map(b => b.mesh.material)]) set(m, this.q.sand); set(this.water, this.q.water); set(this.skyMat, Math.min(1, this.q.sand));
    const s = this.sun.shadow, n = [1024, 1024, 2048, 4096][this.q.shadow]; this.sun.castShadow = this.q.shadow > 0 && !this.cheap; if (s.mapSize.x !== n) { s.mapSize.set(n, n); if (s.map) { s.map.dispose(); s.map = null; } } this.stale = true;
  }
  shader(vs, fs, o) { return new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: GLSL + vs, fragmentShader: GLSL + LIN + fs, ...o }); }
  // Slopes and the shade in hollows, worked out once for each cell of the grid whenever its height changes, instead of at every pixel of every picture.
  // The fourth value is the moisture, evened out over the cells around: a wave wets whole cells, and the edge of the wet sand would show them as stairs
  makeBake() {
    const T = THREE, { N, R } = this.sim; this.bakeRT = new T.WebGLRenderTarget(N, R, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }); this.bakeRT.scissorTest = true; this.u.uBake.value = this.bakeRT.texture;
    const mat = (fs, o) => new T.ShaderMaterial({ uniforms: { ...this.u, uBake: { value: null } }, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', ...o, fragmentShader: GLSL + `float sandY(vec2 p) { return mix(cell(p).x, beach(p), rim(p)); }
        float wetness(vec2 p) { float e = uGrid.z * 1.317, v = 0.; for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) v += cell(p + vec2(i, k) * e).z * (i == 0 ? .306 : .347) * (k == 0 ? .306 : .347); return v; }
` + fs });
    const all = mat(`        void main() { vec2 p = (gl_FragCoord.xy - .5) * uGrid.z + uBox.xy; float y = sandY(p), e = uGrid.z, hh = 0., b1 = .11, b2 = .34;
          for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)); hh += clamp((sandY(p + o * b1) - y) / b1, 0., 1.6) * .5 + clamp((sandY(p + o * b2) - y) / b2, 0., 1.6) * .8; }
          gl_FragColor = vec4((sandY(p + vec2(e, 0.)) - sandY(p - vec2(e, 0.))) / (2. * e), (sandY(p + vec2(0., e)) - sandY(p - vec2(0., e))) / (2. * e), 1. / (1. + hh * .17), wetness(p)); }`);
    const wet = mat(`void main() { gl_FragColor = vec4(0., 0., 0., wetness((gl_FragCoord.xy - .5) * uGrid.z + uBox.xy)); }`, { blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor }); // leaves the other three as they are
    this.bakeScene = new T.Scene(); const q = this.bakeQuad = new T.Mesh(new T.PlaneGeometry(2, 2), all); q.frustumCulled = false; this.bakeScene.add(q); this.bakeAll = all; this.bakeWet = wet; this.bakeCam = new T.Camera();
  }
  bake() { // true when the ground has changed its shape
    const S = this.sim, R = S.R, r = this.r, ac = r.autoClear, shape = S.hotHi >= S.hotLo, wet = S.wetHi >= S.wetLo; if (!shape && !wet) return false;
    const run = (mat, a, b) => { a = Math.max(0, a); b = Math.min(R, b); this.bakeQuad.material = mat; this.bakeRT.scissor.set(0, a, S.N, b - a); r.setRenderTarget(this.bakeRT); r.render(this.bakeScene, this.bakeCam); }; r.autoClear = false;
    if (wet && !(shape && S.wetLo >= S.hotLo && S.wetHi <= S.hotHi)) run(this.bakeWet, S.wetLo - 2, S.wetHi + 3); if (shape) run(this.bakeAll, S.hotLo - 6, S.hotHi + 7);
    r.setRenderTarget(null); r.autoClear = ac; S.hotLo = S.wetLo = R; S.hotHi = S.wetHi = -1; return shape;
  }
  makeSky() {
    const m = this.shader('varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      `varying vec3 vD; void main() { vec3 d = normalize(vD), c = sky(d);
        if (uOld > .5 && d.y > .01) { vec2 q = d.xz / (d.y + .12); float n = fbm(q * vec2(.55, 1.5) + uT * .006);
          float k = ss(.50, .74, n) * ss(.01, .14, d.y) * ss(1., .4, d.y);
          float lit = ss(-.1, .9, dot(normalize(d * vec3(1, .3, 1)), uSun));
          c = mix(c, mix(mix(vec3(.93, .90, .90), vec3(.58, .40, .52), uDusk), vec3(1., .80, .58), lit) * mix(1., .22, uNight), k * .72); }
        if (uNight > .05 && d.y > .03) { vec3 g = d * 130., i = floor(g); float h = hash(i.xy + i.z * 17.3); c += vec3(.8, .87, 1.) * step(.985, h) * ss(.42, .1, length(fract(g) - .5)) * fract(h * 713.) * ss(.03, .25, d.y) * uNight; }
        c = mix(c, uOld > .5 ? vec3(.96, .97, 1.) : vec3(1.7, 1.66, 1.5), ss(uMoonR.x, uMoonR.y, dot(d, uMoon)) * uNight * ss(-.02, .06, d.y));
        float s = dot(d, uSun); c = mix(c, uDiscC, ss(uDisc.x, uDisc.y, s) * ss(-.02, .02, uSun.y));
        gl_FragColor = vec4(lin(c), 1.); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { side: THREE.BackSide, depthWrite: false });
    this.skyMat = m; const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = 1; // after the ground, so that hidden sky is never worked out
    this.scene.add(s);
  }
  // The play area is cut into blocks so that only those in view are drawn, with coarser triangles far away.
  // Every block keeps its full detail along its border, so neighbours always meet without a gap.
  makeBlocks() { // measured from the corner of the grid, which every map may put somewhere else
    const T = THREE, { N, R, d } = this.sim, x0 = 0, z0 = 0, x1 = (N - 1) * d, z1 = (R - 1) * d, out = [0.3, 0.9, 1.9, 3.4, 5.5, 8, 11, 15, 20, 28, 40, 65, 120, 290, 1390], k = out.length, S = 64;
    const line = (n, a, b) => [...out.map(v => a - v).reverse(), ...Array.from({ length: n }, (_, i) => a + i * d), ...out.map(v => b + v)];
    const ax = line(N, x0, x1), az = line(R, z0, z1), w = ax.length, p = new Float32Array(w * az.length * 3);
    for (let z = 0, i = 0; z < az.length; z++) for (let x = 0; x < w; x++) { p[i++] = ax[x]; p[i++] = 0; p[i++] = az[z]; }
    const pos = new T.BufferAttribute(p, 3), geo = ix => { const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); return g; };
    const at = (x, z) => (z + k) * w + x + k, rim = [], most = [8, 4, 2, 1].find(s => (N - 1) % s === 0 && (R - 1) % s === 0);
    // The far surroundings: along the border as fine as the play area, then twice as long from one line to the next, up to eight cells, each size meeting the last without a gap
    const side = (n, P, flip) => { const tri = (a, b, c) => flip ? rim.push(a, c, b) : rim.push(a, b, c);
      for (let v = 0; v < k; v++) { const s = Math.min(most, 1 << Math.max(0, v - 1)), o = Math.min(most, 1 << v); // the size on this line, and on the next one out
        for (let u = 0; u < n; u += o) { tri(P(u, v + 1), P(u, v), P(u + s, v)); tri(P(u, v + 1), P(u + s, v), P(u + o, v + 1)); if (s < o) tri(P(u + s, v), P(u + o, v), P(u + o, v + 1)); } } };
    side(N - 1, (u, v) => at(u, -v), false); side(N - 1, (u, v) => at(u, R - 1 + v), true); side(R - 1, (u, v) => at(-v, u), true); side(R - 1, (u, v) => at(N - 1 + v, u), false);
    for (const cz of [-k, R - 1]) for (const cx of [-k, N - 1]) for (let z = cz; z < cz + k; z++) for (let x = cx; x < cx + k; x++) { const i = at(x, z); rim.push(i, i + w, i + 1, i + 1, i + w, i + w + 1); }
    this.rimGeo = geo(rim); this.blocks = [];
    const cut = (xa, za, xb, zb, s) => { const ix = [];
      for (let z = za; z < zb; z += s) for (let x = xa; x < xb; x += s) {
        const L = x === xa, E = x + s === xb, U = z === za, D = z + s === zb;
        if (s === 1 || !(L || E || U || D)) { const a = at(x, z), b = at(x + s, z), c = at(x, z + s), e = at(x + s, z + s); ix.push(a, c, b, b, c, e); continue; }
        const q = [], m = at(x + s / 2, z + s / 2); // a fan that takes in every fine point on the border
        for (let i = 0; i < s; i += L ? 1 : s) q.push(at(x, z + i)); for (let i = 0; i < s; i += D ? 1 : s) q.push(at(x + i, z + s));
        for (let i = 0; i < s; i += E ? 1 : s) q.push(at(x + s, z + s - i)); for (let i = 0; i < s; i += U ? 1 : s) q.push(at(x + s - i, z));
        for (let i = 0; i < q.length; i++) ix.push(m, q[i], q[(i + 1) % q.length]);
      } return ix; };
    for (let z = 0; z < R - 1; z += S) for (let x = 0; x < N - 1; x += S) {
      const xb = Math.min(x + S, N - 1), zb = Math.min(z + S, R - 1), box = new T.Box3(new T.Vector3(x0 + x * d, -3, z0 + z * d), new T.Vector3(x0 + xb * d, 6, z0 + zb * d)), ball = box.getBoundingSphere(new T.Sphere());
      this.blocks.push({ box, ball, at: [x * d, z * d, xb * d, zb * d], za: z, zb, lod: [1, 2, 4].map(s => { const g = geo(cut(x, z, xb, zb, s)); g.boundingSphere = ball; g.boundingBox = box; return g; }) });
    }
  }
  place() { const { x0, z0, x1, z1 } = this.sim; this.u.uBox.value.set(x0, z0, x1, z1); for (const { box, ball, at: [a, b, c, d] } of this.blocks) { box.min.set(x0 + a, -3, z0 + b); box.max.set(x0 + c, 6, z0 + d); box.getBoundingSphere(ball); } }
  cover(mat, setup) { // one mesh for the far surroundings and one for each block
    const make = (g, cull) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = cull; setup(m); this.scene.add(m); return m; };
    make(this.rimGeo, false).castShadow = false; return this.blocks.map(b => make(b.lod[0], true));
  }
  makeGround() {
    const T = THREE, U = this.u, H = 'float sandY(vec2 p) { return mix(cell(p).x, beach(p), rim(p)); }\n';
    const disp = s => { Object.assign(s.uniforms, U);
      s.vertexShader = GLSL + H + 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec2 pw = position.xz + uBox.xy; vec3 transformed = vec3(pw.x, sandY(pw), pw.y); vW = transformed;'); };
    const sand = (inner, holed) => { const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: inner ? T.DoubleSide : T.FrontSide }); mat.customProgramCacheKey = () => 'sand' + inner + holed; mat.onBeforeCompile = s => {
      if (inner) { Object.assign(s.uniforms, U); s.vertexShader = 'attribute float deep; varying vec3 vW, vN; varying float vDeep;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; vW = position; vN = normal; vDeep = deep;'); }
      else { disp(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);'); }
      s.fragmentShader = GLSL + H + LIN + 'uniform vec4 uCur; uniform float uCurK, uWetY; varying vec3 vW; float gAO, gWet, gRim; ' + (inner ? 'varying vec3 vN; varying float vDeep; uniform float uMarked;' : '') + '\n' + s.fragmentShader
        .replace('#include <color_fragment>', (inner ? 'gRim = 0.; float bare = 1.; if (vW.y > sandY(vW.xz) + .001) discard;' : !holed ? 'gRim = 0.; float bare = 1.;' : `gRim = 0.; float bare = 1.; { float hf, hd, hw; vec4 hs = holesAt(vW.xz); for (int j = 0; j < 4; j++) { int hk = int(hs[j]) - 1; if (hk < 0) break; hd = bore(hk, vW, hf); if (hd < 0.) discard; hw = ss(.16, .06, vW.y - hf); bare = j == 0 ? hw : max(bare, hw); hw = uHC[hk].w; gRim = max(gRim, (hw > 1.5 ? hw - 2. : hw * step(hf + .03, vW.y)) * ss(.04, .015, hd)); } // 2 more where all of its edge shows: a gate has none along the ground
            if (uGhost > 0.) { hd = bore(HOLES - 1, vW, hf); gRim = max(gRim, uGhost * (uHC[HOLES - 1].w > 1.5 ? 1. : step(hf + .03, vW.y)) * max(ss(.022, .010, abs(hd)), step(hd, 0.) * .3)); } }`) + `
          vec4 c0 = cell(vW.xz); float R = rim(vW.xz), D = length(vW - cameraPosition); vec4 bk = texture2D(uBake, ((vW.xz - uBox.xy) / uGrid.z + .5) / uGrid.xy); vec2 slope = bk.xy;
          if (R > 0.) { vec2 f = vec2(beach(vW.xz + vec2(.3, 0.)) - beach(vW.xz - vec2(.3, 0.)), beach(vW.xz + vec2(0., .3)) - beach(vW.xz - vec2(0., .3))) / .6; slope = mix(slope, f, R); }
          float mo = mix(bk.w, max(clamp(.72 - (vW.y - uSea) * .75, .1, .8), ss(uWetY + .03, uWetY - .02, vW.y + (noise(vW.xz * 1.3) - .5) * .05)), past(vW.xz)); gWet = ss(.74, .98, mo);
          ${inner ? 'mo = mix(.42, .98, ss(c0.y + .045, c0.y + .01, vW.y)); gWet = ss(.74, .98, mo); bare = 0.; gAO = 1. / (1. + vDeep * 2.4);' : `
          gAO = mix(bk.z, 1., R);`}
          float und = 1., gr = 0., wave = fbm(vW.xz * 1.7) - .5; vec2 ld = vec2(0., -9.); if (uOld < .5) { ld = land(vW.xz); und = mix(ss(.13, .06, abs(c0.x - ld.x)), 1., R); gr = ss(-.1, .5, ld.y + wave * 1.5) * und${inner ? ' * 0.' : ''}; } // untouched sand, and the grass on it
          float g1 = noise(vW.xz * 90. + vW.y * 70.), g2 = hash(floor((vW.xz + vW.y * .7) * 210.)), near = ss(26., 5., D);
          vec3 sc = mix(uDry, uDampC, ss(.14, .60, mo)); sc = mix(sc, uSoaked, ss(.66, 1., mo)); if (uOld < .5) sc *= mix(vec3(1.), uBuilt, ss(.10, .28, vW.y - ld.x) * (1. - R));
          sc *= 1. + ((g1 - .5) * .20 + (g2 - .5) * .22) * near + wave * .14;
          sc = mix(sc, sc * vec3(.62, .55, .5), step(.988, g2) * near * .8); if (gr > 0.) sc = mix(sc, uGrass * (.62 + .55 * noise(vW.xz * 2.3) + (g1 - .5) * .5 * near + wave * .5), gr);
          float fo = cell(inner(vW.xz)).w * (1. - past(vW.xz)) * bare; if (fo > .02) sc = mix(sc, vec3(.92, .88, .80), ss(.22, .7, fo * (.35 + 1.1 * fbm(vW.xz * 9.))) * .75);
          if (uCurK > 0.${inner ? ' && false' : ''}) { float q = length(vW.xz - uCur.xy), w = .018 + D * .0011;
            if (uCur.w > .5) { float t = uCur.w - 1.; vec2 e = vW.xz - uCur.xy; e = abs(vec2(e.x * cos(t) - e.y * sin(t), e.x * sin(t) + e.y * cos(t))); q = max(e.x, e.y); }
            sc = mix(sc, vec3(1.0, .97, .88), (1. - ss(w * .5, w, abs(q - uCur.z))) * uCurK * ss(1.3, .5, abs(slope.x) + abs(slope.y))); sc *= 1. + .10 * uCurK * step(q, uCur.z); }
          diffuseColor.rgb = sc;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95, .32, gWet);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(mix(4., .05, sqrt(ss(.14, .32, length(slope))))));') // the sheen of wet sand lies on the flat beach; the steep side of a wet heap does not flash white
        .replace('#include <normal_fragment_begin>', `vec3 nw = ${inner ? 'normalize(vN)' : 'normalize(vec3(-slope.x, 1., -slope.y))'};
          
          if (uRipple > 0.) nw = normalize(nw + vec3(.25, 0., 1.) * cos(vW.z * 9.5 + sin(vW.x * .9) * 1.1 + sin(vW.x * .23 + vW.z * .31) * 2.2) * .075 * uRipple * und * (1. - gr) * ss(34., 9., D));
          #if QUAL > 0
          float nk = .20 * ss(14., 3., D) * (1. - gWet * .8); vec3 q3 = vW * 75.;
          if (nk > .004) nw = normalize(nw + nk * vec3(noise(q3.xz + q3.y) - .5, noise(q3.zy + 9.) - .5, noise(q3.xy + 4.) - .5));
          #endif
          vec3 normal = normalize((viewMatrix * vec4(nw, 0.)).xyz); vec3 nonPerturbedNormal = normal;`)
        .replace('#include <normal_fragment_maps>', '')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO; reflectedLight.directDiffuse *= mix(1., gAO, .35);')
        .replace('#include <opaque_fragment>', `if (uMark > 0.) outgoingLight = mix(outgoingLight, vec3(.16, .95, 1.35) * (dot(outgoingLight, vec3(.3, .6, .1)) + .03), mask(vW.xz) * .72);
          ${inner ? 'outgoingLight = mix(outgoingLight, vec3(.16, .95, 1.35) * (dot(outgoingLight, vec3(.3, .6, .1)) + .05), uMarked * .6);' : 'outgoingLight = mix(outgoingLight, vec3(.35, 1.0, 1.25), gRim * .85);'} // the object picked, or faintly the one under the pointer
          { vec3 vd = (vW - cameraPosition) / D;
          if (gWet > .01) { vec3 rf = vec3(vd.x, abs(vd.y), vd.z); outgoingLight += lin(sky(rf)) * gWet * pow(1. - max(-vd.y, 0.), 3.) * (uOld > .5 ? .35 : .13); }
          if (uLampK > 0.) for (int i = 0; i < 2; i++) { vec3 lv = uLamp[i].xyz - vW; float l2 = dot(lv, lv); outgoingLight += diffuseColor.rgb * vec3(1., .62, .27) * uLampK * uLamp[i].w * max(dot(nw, lv) / sqrt(l2), 0.) * 7. / (1. + l2 * 1.1) * ss(90., 20., l2); } // the lanterns
          float fg = (1. - exp(-pow(D / uHaze, 1.4))) * ss(10., 18., D); if (fg > 0.) outgoingLight = mix(outgoingLight, lin(sky(normalize(vec3(vd.x, .02, vd.z)))), fg); }
          #include <opaque_fragment>`);
    }; return mat; };
    const shadow = holed => { const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); depth.customProgramCacheKey = () => 'sandshade' + holed; depth.onBeforeCompile = s => { disp(s); if (holed) // light falls through the holes
      s.fragmentShader = GLSL + 'varying vec3 vW;\n' + s.fragmentShader.replace('#include <map_fragment>', 'float hf; vec4 hs = holesAt(vW.xz); for (int j = 0; j < 4; j++) { int hk = int(hs[j]) - 1; if (hk < 0) break; if (bore(hk, vW, hf) < 0.) discard; }'); }; return depth; };
    const mat = this.plain = sand(false, false), pd = this.plainShade = shadow(false); this.pierced = sand(false, true); this.piercedShade = shadow(true); mat.shadowSide = this.pierced.shadowSide = T.DoubleSide; this.innerSand = sand(true, false);
    const warm = new T.Mesh(new T.BufferGeometry(), this.pierced); warm.geometry.setAttribute('position', new T.Float32BufferAttribute(Array(9).fill(-50), 3)); warm.frustumCulled = false; warm.castShadow = warm.receiveShadow = true; warm.customDepthMaterial = this.piercedShade; this.scene.add(warm); // its shader is ready before the first hole
    this.sand = this.cover(mat, m => { m.receiveShadow = m.castShadow = true; m.customDepthMaterial = pd; });

    const S = `float sandY(vec2 p) { return mix(cell(p).x, beach(p), rim(p)); }
      float surfY(vec2 p) { float k = past(p), far = uSea + swell(p) * ss(-12., -20., p.y); if (k > .999) return far; vec2 i = inner(p); vec4 c = cell(i); float q = c.y - c.x; if (i.x != p.x) c.y = mix(sandY(p) + q, c.y, ss(.08, .4, q)); c.y += clamp(c.y - uSea, -.1, .4) * 1.1 * ss(.12, .5, q); return mix(c.y, far, k); } // a wave is drawn higher than it is out in the deep, to be seen coming, and as it is where it meets the sand\n`;
    const wm = this.shader(S + 'varying vec3 vW; void main() { vec2 p = position.xz + uBox.xy; vW = vec3(p.x, surfY(p), p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      S + `varying vec3 vW; void main() {
        float gy = sandY(vW.xz), dep = surfY(vW.xz) - gy, thin = 0., hf; if (uHoled > 0.) { vec4 hs = holesAt(vW.xz); for (int j = 0; j < 4; j++) { int hk = int(hs[j]) - 1; if (hk < 0) break; float fl = sole(hk, vW.xz); if (bore(hk, vec3(vW.x, fl + .02, vW.z), hf) < .01 && (vW.y > fl || dep < 0.)) { dep = vW.y - fl; thin = 1.; } } } if (dep < .001) discard;
        float D = length(vW - cameraPosition), e = .11; vec3 v = (cameraPosition - vW) / D; vec2 p = vW.xz;
        float xa = surfY(p - vec2(e, 0.)), xb = surfY(p + vec2(e, 0.)), za = surfY(p - vec2(0., e)), zb = surfY(p + vec2(0., e)); vec2 g = clamp(vec2(xb - xa, zb - za) / (2. * e), -.6, .6);
        thin = max(thin, max(ss(-.004, .003, (xa + xb + za + zb) * .25 - gy), ss(.01, .03, dep))); // the last of a film fades out by the water around it, not cell by cell
        float ak = ss(0., .25, dep) * .16 / (1. + D * .012); if (uOld < .5) ak *= .62 / (1. + D * .03); vec2 q = p * 2.1 + vec2(uT * .10, uT * .35), q2 = p * 5.3 - vec2(uT * .3, -uT * .22);
        g += ak * vec2(noise(q + vec2(.35, 0.)) - noise(q - vec2(.35, 0.)), noise(q + vec2(0., .35)) - noise(q - vec2(0., .35))) * 2.4;
        #if QUAL > 0
        g += ak * vec2(noise(q2 + vec2(.4, 0.)) - noise(q2 - vec2(.4, 0.)), noise(q2 + vec2(0., .4)) - noise(q2 - vec2(0., .4))) * 1.4;
        #endif
        vec3 n = normalize(vec3(-g.x, 1., -g.y)), rf = reflect(-v, n); rf.y = abs(rf.y) + .01; rf = normalize(rf);
        float fr = .03 + .97 * pow(1. - max(dot(n, v), 0.), 5.); fr = min(fr, .82); if (uOld < .5) fr *= mix(.26, .8, uDusk);
        float bd = uOld > .5 ? 0. : uSea - beach(p), dc = dep; if (uOld < .5) dc += max(0., -.9 - beach(p)) * (1. - rim(p)); // the sums keep the sea floor shallow (FLOOR in sim.js); its colour is that of the real depth
        vec3 body = lin(mix(mix(uShal, uDeep, 1. - exp(-dc * uSoak.x)), uFar, ss(uSoak.y, uSoak.z, dc))) * (uOld > .5 ? mix(vec3(1.), vec3(.10, .13, .22), uNight) : vec3(1.)); float a = 1. - exp(-dc * uSoak.w * (uOld > .5 ? 1. : 1.5));
        if (uWeb > 0. && dep > .1) { vec2 q3 = p * .066 + g * .035 + .011 * vec2(sin(p.y * .9 + uT * .55), cos(p.x * .8 + uT * .45)); float net = texture2D(uCaust, q3).x * (.45 + 1.1 * noise(p * .23 + uT * .05)); net *= uWeb * ss(.12, .7, dc) * ss(6.5, 1.4, dc) * ss(120., 25., D); body += (body * .8 + vec3(.10, .17, .17)) * net * mix(1., .16, uNight); a = max(a, net * .7); } // light dancing on the sea floor
        float crest = ss(.06, .40, vW.y - uSea) * ss(.1, .3, dep); body += body * crest * vec3(.25, .75, .6) * (1. - uNight * .8); a = max(a, crest * .75); // light comes through a wave standing up
        vec3 c = mix(body, lin(sky(rf)), fr); a = max(a * (uOld > .5 ? .93 : .985), fr * ss(0., .02, dep));
        float sp = pow(max(dot(n, normalize(v + uLit)), 0.), uShine) * (1. - .94 * ss(.20, .42, length(g))); /* a steep front would flash white as a whole */ c += uGlint * sp * 3.5 * ss(.02, .2, dep); a = max(a, min(sp, 1.));
        float fo = cell(inner(p)).w * (1. - past(p)), f = 0., thick = 1.; if (fo > .01 || dep < .04 || vW.y - uSea > .1) { // where the water is high it runs in, where it is low it runs back out, and the pattern goes with it: two copies in turn, so that it never tears
          float run = clamp((vW.y - uSea) * 1.2, -.3, .6), t1 = fract(uT * .55), t2 = fract(t1 + .5); vec2 pf = vec2(p.x, p.y - vW.y * 1.1); /* it lies on the front of a wave as well, not drawn out down it */ float fn = mix(lace(pf - vec2(0., run * t1)), lace(pf - vec2(.37, run * t2 + .61)), abs(t1 * 2. - 1.)), lip = ss(.10, .30, vW.y - uSea) * ss(.16, .42, g.y * -1.) * ss(.95, .55, dep); fo = max(fo, lip * .42);
          f = ss(-.16, .16, fn - 1.04 + fo * 1.16) * ss(.0, .05, fo) * (.45 + .55 * ss(.05, .6, fo)); thick = .80 + .24 * fn * ss(.2, .8, fo) + .10 * dot(n, uLit); f = max(f, ss(.035, .004, dep) * .6 * ss(.45, .7, fn)); }
        if (uLace > 0. && bd > -.6 && bd < 1.3) { float n1 = noise(p * .5 + uT * .04), n2 = noise(p * 2.1 - uT * .12), la = lace(p * 1.25 + vec2(uT * .05, -uT * .09)), ph = bd * 2.5 + uT * .19 + (noise(p * vec2(.30, .16) + 3.) - .5) * .5 + (n2 - .5) * .07, k = floor(ph), fr = ph - k; // white ribbons that follow the shore and drift in
          f = max(f, ss(.0, .05, fr) * ss(.27, .10, fr + (n2 - .5) * .10) * ss(.44, .56, noise(p * vec2(.30, .34) + k * 7.7) + (n2 - .5) * .22) * ss(1.25, .7, bd) * ss(.16, .42, bd) * (.22 + .78 * ss(.30, .62, la + .30 * ss(.16, .03, fr))) * min(1., uLace));
          f = max(f, ss(.085, .015, dep) * ss(.42, .70, la + (n1 - .5) * .5) * .85 * min(1., uLace)); }
        float far = p.y > -15. || uOld < .5 ? 0. : ss(.66, .8, noise(vec2(p.x * .10, p.y * .9 + uT * .5)) * (1. - ss(-14., -60., p.y))) * rim(p) * ss(-15., -18., p.y); f = max(f, far * .3);
        c = mix(c, uFoamC * thick, f); a = max(a, f * .94) * thin;
        float fg = 1. - exp(-pow(D / (uOld > .5 ? 420. : 900.), 1.3)); if (fg > .004) c = mix(c, lin(sky(normalize(vec3(-v.x, .02, -v.z)))), fg); a = mix(a, 1., fg);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        if (uVivid > 0.) gl_FragColor.rgb = max(vec3(0.), mix(vec3(dot(gl_FragColor.rgb, vec3(.2, .7, .1))), gl_FragColor.rgb, 1. + uVivid * (1. - .85 * ss(1.6, 6., dc)))); // the tone curve greys a bright blue-green
        #include <colorspace_fragment>
      }`, { transparent: true, depthWrite: false });
    this.water = wm; this.sea = this.cover(wm, m => { m.renderOrder = 2; });
  }
  makeFar() { // headlands, a lighthouse, two boats and dune grass: the frame around the beach
    const T = THREE, M = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true, ...o });
    const land = (x, z, w, h, seed, c) => {
      const g = new T.SphereGeometry(1, 72, 40), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i);
        const k = 1 + Math.sin(a * 4 + seed) * 0.13 + Math.sin(d * 7 + b * 3 + seed * 2) * 0.08 + Math.sin(a * 13 + b * 9 + seed) * 0.05; p.setXYZ(i, a * k * w, Math.max(b, -0.2) * k * h, d * k * w * 0.45); }
      g.computeVertexNormals(); const m = new T.Mesh(g, M(c, { flatShading: false })); m.position.set(x, -1, z); this.far.add(m); return m;
    };
    land(150, -330, 95, 19, 1, 0xa39c97); land(255, -330, 80, 27, 4, 0x8f8985); land(-300, -420, 120, 20, 7, 0xb3a7a2);
    const lh = new T.Group(), tw = new T.Mesh(new T.CylinderGeometry(1.7, 2.7, 17, 20), M(0xf1e6d6)), band = new T.Mesh(new T.CylinderGeometry(2.16, 2.42, 4.4, 20), M(0xb8493a));
    tw.position.y = 8.5; band.position.y = 8.2; const top = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 2.4, 12), M(0x4b4a4c)), cap = new T.Mesh(new T.ConeGeometry(2.1, 2, 16), M(0xb8493a));
    top.position.y = 18; cap.position.y = 20.2; lh.add(tw, band, top, cap); lh.position.set(82, 9, -312); this.far.add(lh);
    this.boats = [[-46, -120, 1, 0xf4e3c8], [38, -190, 1.25, 0xd98a63]].map(([x, z, s, c]) => {
      const b = new T.Group(), sh = new T.Shape(); sh.moveTo(-2.4, 0.7); sh.quadraticCurveTo(-1.8, -0.5, 0, -0.5); sh.quadraticCurveTo(2, -0.5, 2.9, 0.9); sh.lineTo(-2.4, 0.7);
      const hull = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.35, bevelSegments: 2 }), M(0x5a3b2e)); hull.position.z = -0.55;
      const s1 = new T.Shape(); s1.moveTo(0, 0); s1.quadraticCurveTo(-0.5, 3, 0, 6.2); s1.quadraticCurveTo(-1.6, 2.6, -2.5, 0.2);
      const s2 = new T.Shape(); s2.moveTo(0.3, 0.3); s2.lineTo(0.2, 5.2); s2.quadraticCurveTo(1.7, 2.4, 2.5, 0.2);
      const cl = M(c, { side: T.DoubleSide }), a1 = new T.Mesh(new T.ShapeGeometry(s1), cl), a2 = new T.Mesh(new T.ShapeGeometry(s2), cl); a1.position.y = a2.position.y = 1.1;
      b.add(hull, a1, a2); b.position.set(x, 0, z); b.scale.setScalar(s); this.far.add(b); return b;
    });
    const blade = new T.BufferGeometry(), v = [], h = 1; // dune grass
    for (let i = 0; i < 4; i++) { const y0 = i / 4 * h, y1 = (i + 1) / 4 * h, b0 = y0 * y0 * 0.45, b1 = y1 * y1 * 0.45, w0 = 0.03 * (1 - i / 4), w1 = 0.03 * (1 - (i + 1) / 4);
      v.push(-w0, y0, b0, w0, y0, b0, w1, y1, b1, -w0, y0, b0, w1, y1, b1, -w1, y1, b1); }
    blade.setAttribute('position', new T.Float32BufferAttribute(v, 3)); blade.computeVertexNormals();
    const n = 4200, gr = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.9 }), n), o = new T.Object3D(), c = new T.Color();
    let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const cl = Math.floor(i / 26); let k = cl * 7919 % 997 / 997, k2 = cl * 104729 % 991 / 991; // round the sand to play with, outside its border
      const sd = cl % 3, cx = sd === 0 ? (k - 0.5) * 110 : (sd === 1 ? 1 : -1) * (35 + k * 16), cz = sd === 0 ? 43.5 + k2 * 13 : 9 + k2 * 44;
      const a = R() * 6.28, r = R() * 0.75; o.position.set(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r); o.position.y = beach(o.position.x, o.position.z) - 0.03;
      o.rotation.set(0, a, 0); o.scale.setScalar(0.55 + R() * 0.75); o.updateMatrix(); gr.setMatrixAt(i, o.matrix); gr.setColorAt(i, c.setHSL(0.17 + R() * 0.05, 0.32, 0.34 + R() * 0.16)); }
    this.far.add(gr);
  }
  makeBits() { // loose grains thrown by tools and slides
    const n = 420, m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.03), new THREE.MeshStandardMaterial({ color: 0xb98a5c, roughness: 1 }), n);
    m.frustumCulled = false; m.castShadow = true; m.list = []; m.count = 0; m.max = n; this.scene.add(m); return m;
  }
  spray(x, y, z, k, v, wet) { for (let i = 0; i < k && this.bits.list.length < this.bits.max; i++) { const a = Math.random() * 6.28, s = Math.random() * v;
    this.bits.list.push({ x: x + Math.cos(a) * 0.06, y, z: z + Math.sin(a) * 0.06, a: Math.cos(a) * s, b: (0.4 + Math.random()) * v, c: Math.sin(a) * s, s: 0.5 + Math.random(), t: 0, wet }); } }
  bitsStep(dt) {
    const o = this._o || (this._o = new THREE.Object3D()), L = this.bits.list, c = this._c || (this._c = new THREE.Color()); let k = 0;
    for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; p.b -= 5 * dt; p.x += p.a * dt; p.y += p.b * dt; p.z += p.c * dt;
      if (p.t > 2 || p.y < this.sim.height(p.x, p.z) - 0.02) continue; L[k++] = p; }
    L.length = k; this.bits.count = k;
    L.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(p.t * 9, p.s * 9, 0); o.scale.setScalar(p.wet ? p.s * 0.6 : p.s); o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix); this.bits.setColorAt(i, c.set(p.wet ? 0xbfe6ea : 0xffffff)); });
    this.bits.instanceMatrix.needsUpdate = true; if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true;
  }
  light(hour, rise, set) { // the sun climbs from the right, stands high at noon and goes down over the sea on the left; at night the moon does the same
    const u = this.u, ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    const long = set - rise, up = hour >= rise && hour < set, f = Math.PI * (up ? (hour - rise) / long : 1 + ((hour - set + 24) % 24) / (24 - long)), turn = this.look.turn, ct = Math.cos(turn), st = Math.sin(turn), arc = (v, f, h) => { const x = Math.cos(f), z = 0.22 - 0.42 * (1 - x); return v.set(x * ct - z * st, Math.sin(f) * h, x * st + z * ct).normalize(); };
    const sun = arc(u.uSun.value, f, 1.3), moon = arc(u.uMoon.value, up ? f + Math.PI : f - Math.PI, 0.9), el = sun.y, night = ss(0.02, -0.26, el), dusk = ss(0.5, 0.12, el) * (1 - night), noon = ss(0.5, 0.92, el);
    u.uNight.value = night; u.uDusk.value = dusk; u.uNoon.value = noon;
    this.look.sky(u, dusk, noon, night, el); const day = el > -0.04, k = day ? ss(-0.04, 0.13, el) : ss(-0.04, -0.2, el), lit = u.uLit.value.copy(day ? sun : moon); if (!day) { lit.y = Math.max(lit.y, 0.3); lit.normalize(); }
    if (!MAP.old) { this.look.light(this, k, day, dusk, night, el); return; }
    const c = day ? mix(mix([1, 0.50, 0.24], [1, 0.84, 0.64], ss(0.05, 0.5, el)), [1, 0.94, 0.85], noon) : [0.36, 0.59, 1]; this.sun.color.setRGB(...c); this.sun.intensity = day ? 4 * k : 2.1 * k; u.uGlint.value.set(...c).multiplyScalar(k * (day ? 1 : 0.35));
    const h = mix(mix([0.70, 0.76, 0.92], [0.70, 0.56, 0.78], dusk), [0.30, 0.47, 1.0], night), g = mix([0.95, 0.66, 0.44], [0.27, 0.34, 0.60], night); this.hemi.color.setRGB(...h); this.hemi.groundColor.setRGB(...g); this.hemi.intensity = 2.3 - dusk * 0.35 - night * 0.95;
  }
  // The inside of each hole: its sides, ceiling, floor and far end, drawn only where there is sand around them
  setHoles(list) {
    const T = THREE, m = this.holeTex.image.data, near = new Map(); m.fill(0);
    while (this.bores.length < Math.max(1, list.length)) this.addBore(); this.bores.forEach((b, k) => { b.mesh.visible = k < list.length || (!k && !b.h); });
    list.forEach((h, k) => { this.measure(k, h); const b = this.bores[k];
      this.sim.each(h.cx, h.cz, h.reach + 0.35, (i, dx, dz) => { const t = dx * h.nx + dz * h.nz + (h.t0 + h.t1) / 2, v = Math.abs(dz * h.nx - dx * h.nz), q = Math.max(v - h.half, h.t0 - t, t - h.t1); if (q < 0.17) { const l = near.get(i) || []; if (!l.length) near.set(i, l); l.push([q, k + 1]); } });
      if (b.h === h) return; b.h = h;
      const p = [], mid = h.ry < 0 ? h.half : h.high - h.ry, ry = Math.abs(h.ry); if (h.ry < 0) for (let i = 0; i < 32; i++) { const a = -Math.PI * (0.5 + i / 16); p.push([Math.cos(a) * h.half, h.half + Math.sin(a) * h.half]); } else if (h.ry) { p.push([-h.half, 0], [-h.half, h.high - h.ry]); for (let i = 1; i < 18; i++) { const a = Math.PI * (1 - i / 18); p.push([Math.cos(a) * h.half, h.high - h.ry + Math.sin(a) * h.ry]); } p.push([h.half, h.high - h.ry], [h.half, 0]); } else p.push([-h.half, 0], [-h.half, h.high], [h.half, h.high], [h.half, 0]);
      const pos = [], nor = [], deep = [], n = Math.max(2, Math.ceil((h.t1 - h.t0) / 0.12)), far = h.through ? h.exit : 99, dp = t => Math.max(0, Math.min(t - h.face, far - t));
      const put = (v, y, t, nv, ny, nt) => { pos.push(h.x + h.nx * t - h.nz * v, h.floor + h.slope * t + y, h.z + h.nz * t + h.nx * v); nor.push(-h.nz * nv + h.nx * nt, ny, h.nx * nv + h.nz * nt); deep.push(dp(t)); };
      for (let i = 0; i < p.length; i++) { const [av, ay] = p[i], [bv, by] = p[(i + 1) % p.length], l = Math.hypot(bv - av, by - ay) || 1, curve = h.ry < 0 || h.ry && ay >= mid - 1e-6 && by >= mid - 1e-6;
        const nn = (v, y) => { if (!curve) return [(by - ay) / l, -(bv - av) / l]; const e = [-v / (h.half * h.half), -(y - mid) / (ry * ry)], q = Math.hypot(...e) || 1; return [e[0] / q, e[1] / q]; }, na = nn(av, ay), nb = nn(bv, by);
        for (let j = 0; j < n; j++) { const s = h.t0 + (h.t1 - h.t0) * j / n, e = h.t0 + (h.t1 - h.t0) * (j + 1) / n; put(av, ay, s, ...na, 0); put(bv, by, s, ...nb, 0); put(bv, by, e, ...nb, 0); put(av, ay, s, ...na, 0); put(bv, by, e, ...nb, 0); put(av, ay, e, ...na, 0); } }
      for (let i = 1; i < p.length - 1; i++) for (const [v, y] of [p[0], p[i], p[i + 1]]) put(v, y, h.t1, 0, 0, -1);
      this.shape(b.mesh, pos, nor, deep); });
    for (const [i, l] of near) l.sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([, k], j) => { m[i * 4 + j] = k; });
    this.holeTex.needsUpdate = true; this.u.uHoled.value = list.length ? 1 : 0; this.list = list; this.pierce(); this.stale = true;
  }
  pierce() { const T = THREE, l = this.ghost ? [...(this.list || []), this.ghost] : this.list || [], b = this._b || (this._b = new T.Box3()), v = this._v || (this._v = new T.Vector3()), on = new Set(); for (const h of l) { b.setFromCenterAndSize(v.set(h.cx, 0, h.cz), this._s || (this._s = new T.Vector3())); b.expandByScalar(h.reach + 0.4); this.blocks.forEach((q, i) => { if (q.box.min.x < b.max.x && q.box.max.x > b.min.x && q.box.min.z < b.max.z && q.box.max.z > b.min.z) on.add(i); }); }
    this.sand.forEach((m, i) => { const h = on.has(i); m.material = h ? this.pierced : this.plain; m.customDepthMaterial = h ? this.piercedShade : this.plainShade; }); }
  shape(mesh, pos, nor, deep) { const T = THREE, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); if (mesh.geometry) mesh.geometry.dispose(); mesh.geometry = g; }
  addBore() { // the first one is made with the world, so that its shader is ready before a hole is bored
    const mat = this.innerSand.clone(), mark = { value: 0 }, make = this.innerSand.onBeforeCompile; mat.customProgramCacheKey = this.innerSand.customProgramCacheKey; mat.onBeforeCompile = s => { make(s); s.uniforms.uMarked = mark; };
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); this.shape(mesh, Array(9).fill(-50), [0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 0]); mesh.frustumCulled = false; mesh.receiveShadow = true; this.scene.add(mesh); this.bores.push({ mesh, mark, h: null });
  }
  measure(k, h, t0 = h.t0) { this.u.uHA.value[k].set(h.x, h.z, h.nx, h.nz); this.u.uHB.value[k].set(h.half, h.high, t0, h.t1); this.u.uHC.value[k].set(h.floor, h.slope, h.ry, h.gate ? 0 : 2); }
  markHoles(sel, over, ghost) { // light up the picked hole and the one under the pointer; ghost: where a click would bore
    this.bores.forEach((b, k) => { b.mark.value = !b.h ? 0 : b.h.id === sel ? 1 : b.h.id === over ? 0.45 : 0; this.u.uHC.value[k].w = b.mark.value + (b.h && !b.h.gate ? 2 : 0); }); this.u.uGhost.value = ghost ? 1 : 0; if (this.ghost !== ghost) { this.ghost = ghost; this.pierce(); } if (ghost) this.measure(HOLES - 1, ghost, ghost.across ? ghost.face - 0.12 : ghost.t0);
  }
  point(p, high) { // a red dot on the place pointed at, as large on the screen from near as from afar, and never hidden; high is the height of the view in pixels
    const T = THREE; if (!this.dot) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; for (const [r, k] of [[31, 'rgba(60,0,0,.55)'], [28, '#ffffff'], [21, '#ff1414']]) { g.fillStyle = k; g.beginPath(); g.arc(32, 32, r, 0, 7); g.fill(); }
      const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; // flipped, it would leave the graphics chip turning over the rows of sand sent by upload()
      this.dot = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, toneMapped: false, fog: false, sizeAttenuation: false })); this.dot.renderOrder = 99; this.dot.visible = false; this.scene.add(this.dot); }
    this.dot.visible = !!p; if (p) { this.dot.position.set(p.x, p.y, p.z); this.dot.scale.setScalar(Math.max(0.021, 18 / high) * 2 * Math.tan(this.cam.fov * Math.PI / 360)); }
  }
  pick(sel, over) { // mark the picked object, and faintly the one under the pointer
    const m = this.mask.image.data, own = this.sim.own; for (let i = 0; i < m.length; i++) { const o = own[i]; m[i] = !o ? 0 : o === sel ? 255 : o === over ? 110 : 0; } this.mask.needsUpdate = true;
  }
  upload(rows) { // send only the rows of the grid that were redone
    const gl = this.r.getContext(), h = this.r.properties.get(this.tex).__webglTexture, { N, R, tex } = this.sim; let n = 0; for (const [a, b, l, r] of rows) n += (b - a) * (r - l);
    if (!h || n > R * N * 0.8) { this.tex.needsUpdate = true; return; }
    this.r.state.bindTexture(gl.TEXTURE_2D, h);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N); for (const [a, b, l, r] of rows) gl.texSubImage2D(gl.TEXTURE_2D, 0, l, a, r - l, b - a, gl.RGBA, gl.FLOAT, tex, (a * N + l) * 4); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
  }
  shade(c) { // the shadow map follows the view, and widens in steps as it draws back
    const r = c.dist < 13 ? 12 : c.dist < 20 ? 18 : 27, sc = this.sun.shadow, s = this.u.uLit.value, t = this.sun.target.position, g = r / 8;
    if (this.shadeR !== r) { this.shadeR = r; Object.assign(sc.camera, { left: -r, right: r, top: r * 0.85, bottom: -r * 0.85 }); sc.camera.updateProjectionMatrix(); sc.normalBias = 0.035 * r / 12; }
    t.set(Math.round((c.x - Math.sin(c.yaw) * r * 0.3) / g) * g, 0, Math.round((c.z - Math.cos(c.yaw) * r * 0.3) / g) * g);
    this.sun.position.copy(t).addScaledVector(s, 60); this.sun.target.updateMatrixWorld();
  }
  detail() { // coarser blocks far from the eye; water only where some stands
    const near = [5, 8, 12][this.q.lod], e = this.cam.position, wet = this.sim.wetRow, sz = this.sim.sz;
    this.blocks.forEach((b, i) => { const q = b.box.distanceToPoint(e), g = b.lod[q < near ? 0 : q < near * 2 ? 1 : 2]; this.sand[i].geometry = g; this.sea[i].geometry = g;
      let on = b.za < sz; for (let z = b.za; !on && z <= b.zb; z++) on = wet[z + 1] > 0; this.sea[i].visible = on; });
  }
  draw(c, t, sea, dt = 0, moving = true) { // moving: something besides the sand casts a changing shadow
    this.u.uT.value = t; this.u.uSea.value = sea;
    const cp = Math.cos(c.pitch), b = beach(c.x, c.z), up = Math.min(1, Math.max(0, (8 - c.dist) / 5)) * (this.sim.height(c.x, c.z) - b); // the view rises onto what is built only from near by, and never while the hand is at work: the aim would jump
    if (!c.still) this.lift = this.lift === undefined ? up : this.lift + (up - this.lift) * (1 - Math.exp(-dt * 4.3)); const y0 = Math.max(0, b + this.lift);
    this.cam.position.set(c.x + Math.sin(c.yaw) * cp * c.dist, y0 + Math.sin(c.pitch) * c.dist + 0.3, c.z + Math.cos(c.yaw) * cp * c.dist);
    this.cam.position.y = Math.max(this.cam.position.y, this.sim.height(this.cam.position.x, this.cam.position.z) + 0.35);
    this.cam.lookAt(c.x, y0 + 0.3 + (c.up || 0), c.z);
    if (this.set) this.set.boats.forEach((b, i) => { b.position.y = Math.max(sea, beach(b.position.x, b.position.z) + 0.1) + 0.16 * b.scale.x + Math.sin(t * 0.9 + i * 2) * 0.05; b.rotation.set(Math.sin(t * 0.7 + i) * 0.035, b.a + Math.sin(t * 0.13 + i) * 0.05, Math.sin(t * 0.8 + i * 1.7) * 0.03); b.updateMatrixWorld(); });
    if (MAP.old) this.boats.forEach((b, i) => { b.position.y = sea + 0.35 + Math.sin(t * 0.8 + i * 2) * 0.12; b.rotation.z = Math.sin(t * 0.6 + i) * 0.04; b.position.x += 0.072 * dt * (i ? -1 : 1); });
    this.cam.updateMatrixWorld(); const cut = this.bake(); this.shade(c); this.detail(); this.shadows(cut || moving, dt); this.render();
  }
  shadows(changed, dt) { // drawn again only when something that casts one has changed, or the light or the view has moved on
    if (!this.sun.castShadow) return; this.since = (this.since || 0) + dt; if (changed) this.owed = true;
    const s = this.sun.position, t = this.sun.target.position, k = this.shadeAt || (this.shadeAt = { t: new THREE.Vector3(1e9), d: new THREE.Vector3(), r: 0 }), d = this.u.uLit.value;
    const must = this.stale || !this.sun.shadow.map || k.r !== this.shadeR || !k.t.equals(t) || k.d.dot(d) < 0.9999985; if (!must && !(this.owed && this.since >= [1, 0.048, 0.03, 0][this.q.shadow])) return;
    k.t.copy(t); k.d.copy(d); k.r = this.shadeR; this.stale = this.owed = false; this.since = 0; this.r.shadowMap.needsUpdate = true;
  }
}

// ---- Props and creatures ------------------------------------------------------------------
const Props = (() => {
  const mats = {}, mat = (c, o = {}) => mats[c + JSON.stringify(o)] || (mats[c + JSON.stringify(o)] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }));
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
  const fanGeo = () => once('fan', () => { // a ribbed scallop, cupped
    const g = new THREE.PlaneGeometry(1, 1, 44, 10), p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, a = u * 1.12, rib = Math.cos(u * 26) * 0.5 + 0.5, r = v * (0.17 + rib * 0.007 * v - 0.018 * u * u) + 0.012;
      p.setXYZ(i, Math.sin(a) * r, 0.055 * Math.sin(Math.min(1, v * 1.05) * 2.6) * (1 - u * u * 0.6) + rib * 0.011 * v, Math.cos(a) * r - 0.09); const b = 0.72 + 0.28 * Math.sin(v * 17) * 0.5 + rib * 0.12; col.push(1, 0.62 + b * 0.24 - v * 0.12, 0.5 + b * 0.3 - v * 0.15); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; });
  const spiralGeo = (turns, r0, w, rise, k) => once('sp' + [turns, r0, w, rise], () => { // a tube wound up a cone
    const n = 120, m = 12, p = [], ix = [], col = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * 6.2832, s = Math.pow(1 - t, 1.25), R = r0 * s, tr = w * s + 0.002, y = rise * (1 - s);
      for (let j = 0; j <= m; j++) { const b = j / m * 6.2832, q = R + Math.cos(b) * tr; p.push(Math.cos(a) * q, y + Math.sin(b) * tr * 1.15, Math.sin(a) * q); const st = 0.82 + 0.18 * Math.sin(t * 90); col.push(st, st * 0.96, st * 0.9); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
  const starGeo = () => once('star', () => { const g = new THREE.CircleGeometry(1, 100, 0, 6.2832), src = g.toNonIndexed(), p = [], ix = [], R = 14, A = 100;
    for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const a = j / A * 6.2832, q = i / R, l = 0.075 + 0.115 * Math.pow(Math.abs(Math.cos(a * 2.5)), 2.2), r = q * l; const bump = Math.sin(r * 160) * Math.cos(a * 25) * 0.0025;
      p.push(Math.cos(a) * r, (1 - q * q) * 0.045 * (0.5 + l * 2.6) + bump, Math.sin(a) * r); }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j; ix.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); }
    src.dispose(); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals(); return o; });
  const lump = (seed, sx, sy, sz) => once('l' + [seed, sx, sy, sz], () => { const g = new THREE.SphereGeometry(1, 22, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 2.3 + seed) * 0.12 + Math.sin(y * 3 + z * 2 + seed) * 0.08; p.setXYZ(i, x * k * sx, y * k * sy, z * k * sz); } g.computeVertexNormals(); return g; });
  const tube = (pts, r, seg = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), seg, r, 7);
  const V = { vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 };
  const make = {
    shell() { return mesh(fanGeo(), mat(0xffffff, V)); },
    conch() { const m = mesh(spiralGeo(4.5, 0.075, 0.062, 0.25), mat(0xf0cda6, V)); m.rotation.set(1.25, 0, 0.3); m.position.y = 0.06; const g = new THREE.Group(); g.add(m); return g; },
    star() { return mesh(starGeo(), mat(0xd9683f, { roughness: 0.9 })); },
    pebble() { const g = new THREE.Group(); [[0, 0, 0.09, 0x8f9698, 1], [0.12, 0.05, 0.06, 0xc9bfae, 2], [0.03, 0.12, 0.05, 0x6d6a6c, 3]].forEach(([x, z, r, c, s]) => { const m = mesh(lump(s, r, r * 0.6, r * 0.85), mat(c, { roughness: 0.5 })); m.position.set(x, r * 0.4, z); g.add(m); }); return g; },
    drift() { const g = new THREE.Group(), w = mat(0xa08a72, { roughness: 1 }); g.add(mesh(once('d1', () => tube([[-0.42, 0.05, 0], [-0.15, 0.09, 0.04], [0.15, 0.06, -0.03], [0.44, 0.12, 0.05]], 0.042)), w), mesh(once('d2', () => tube([[0.05, 0.07, 0], [0.16, 0.15, 0.08], [0.2, 0.26, 0.11]], 0.022, 10)), w), mesh(once('d3', () => tube([[-0.2, 0.08, 0.03], [-0.27, 0.14, -0.06], [-0.36, 0.17, -0.1]], 0.018, 10)), w)); return g; },
    weed() { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i * 1.05, l = 0.2 + (i % 3) * 0.07, m = mesh(once('w' + i, () => { const q = new THREE.PlaneGeometry(0.06, l, 2, 10), p = q.attributes.position; for (let j = 0; j < p.count; j++) { const v = p.getY(j) / l + 0.5; p.setXYZ(j, p.getX(j) * Math.sin(0.5 + v * 2.4) + Math.sin(v * 9 + i) * 0.016, v * l * (1 - v * 0.25), v * v * 0.13); } q.computeVertexNormals(); return q; }), mat(i % 2 ? 0x5e7a3a : 0x46632f, { side: THREE.DoubleSide, roughness: 0.6 })); m.rotation.y = a; g.add(m); } return g; },
    flag(n = 0) { const g = new THREE.Group(), pole = mesh(once('pole', () => new THREE.CylinderGeometry(0.013, 0.018, 0.72, 8)), mat(0x7a5b41)); pole.position.y = 0.3;
      const c = new THREE.PlaneGeometry(0.34, 0.2, 12, 4), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.34 + 0.5; p.setX(i, u * 0.34); p.setY(i, p.getY(i) * (1 - u * 0.85)); }
      const cl = mesh(c, mat([0xc6473a, 0x2f7186, 0xe3a63a][n % 3], { side: THREE.DoubleSide, roughness: 0.9, emissive: [0x5a1a12, 0x0f3440, 0x6a4510][n % 3] })); cl.position.y = 0.54; cl.name = 'cloth'; g.add(pole, cl); return g; },
    bucket(kind) { const g = new THREE.Group(), h = 1, sq = kind === 1, b = mesh(new THREE.CylinderGeometry(0.86, 1.04, h, sq ? 4 : 28, 1, false), mat(0x2f7f93, { roughness: 0.45, flatShading: sq })); b.position.y = h / 2;
      const rim = mesh(new THREE.TorusGeometry(1.05, 0.045, 8, sq ? 4 : 32), mat(0xf2e3c6)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.04; if (sq) { b.rotation.y = Math.PI / 4; rim.rotation.z = Math.PI / 4; b.scale.set(1.3, 1, 1.3); rim.scale.setScalar(1.3); }
      const hd = mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 24, Math.PI), mat(0xf2e3c6)); hd.position.y = h; g.add(b, rim, hd); return g; },
    crab(n = 0) { // a hermit crab; each kind carries a different shell
      const g = new THREE.Group(), skin = mat([0xd9643c, 0xc97b4a, 0xb8505a][n % 3], { roughness: 0.6 }), dark = mat(0x2a1d1a, { roughness: 0.25 }); g.legs = [];
      const body = mesh(lump(2, 0.085, 0.06, 0.1), skin); body.position.set(0, 0.085, 0.07); g.add(body);
      for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const l = mesh(once('leg' + s + i, () => tube([[0, 0, 0], [s * 0.09, 0.05, 0.02 - i * 0.045], [s * 0.155, -0.075, 0.05 - i * 0.075]], 0.012, 8)), skin); l.position.set(s * 0.05, 0.08, 0.1 - i * 0.035); g.add(l); g.legs.push(l); }
        const arm = mesh(once('arm' + s, () => tube([[0, 0, 0], [s * 0.07, 0.01, 0.06], [s * 0.05, 0, 0.12]], 0.018, 8)), skin); arm.position.set(s * 0.05, 0.08, 0.13); g.add(arm);
        const big = s > 0 ? 1.25 : 0.85; for (const j of [-1, 1]) { const c = mesh(once('claw' + j, () => { const q = new THREE.ConeGeometry(0.026, 0.1, 8); q.rotateX(Math.PI / 2); return q; }), skin); c.scale.setScalar(big); c.position.set(s * 0.1 + j * 0.018 * big, 0.08, 0.29); c.rotation.y = j * 0.22; g.add(c); }
        const st = mesh(once('stalk', () => new THREE.CylinderGeometry(0.007, 0.01, 0.09, 6)), skin); st.position.set(s * 0.032, 0.16, 0.14); st.rotation.z = -s * 0.2; const e = mesh(once('eye', () => new THREE.SphereGeometry(0.019, 12, 10)), dark); e.position.set(s * 0.041, 0.21, 0.14); g.add(st, e); }
      let sh; if (n % 3 === 0) { sh = mesh(spiralGeo(3.6, 0.095, 0.085, 0.2), mat(0xe9c79c, V)); sh.rotation.set(-1.0, 0, 0.25); sh.position.set(0, 0.13, -0.03); }
      else if (n % 3 === 1) { sh = mesh(spiralGeo(6, 0.07, 0.06, 0.38), mat(0xf3e6d8, V)); sh.rotation.set(-1.15, 0, -0.2); sh.position.set(0, 0.12, 0); }
      else { sh = new THREE.Group(); const a = mesh(spiralGeo(2.4, 0.115, 0.1, 0.09), mat(0x9fb7b3, V)); a.rotation.set(0.2, 0.6, 1.45); a.position.set(0.05, 0.19, -0.05); sh.add(a); }
      g.add(sh); return g; },
  };
  return { make, mat, mesh, owns: g => Object.values(cache).includes(g) };
})();
