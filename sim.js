// PROTOTYPE - NOT FOR PRODUCTION
// Question: 모래와 물이 반응하는 것만으로 10분 동안 계속 짓고 싶어지는가?
// Date: 2026-12-22
// Sand and water on one height grid. Sand: height H, moisture M, packing C. Water: depth W, moved
// by shallow-water pipes between cells. All units are world units and seconds.
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function beach(x, z) { // the untouched ground of the map being played (maps.js); world.js draws the same from a picture of it
  let h = MAP.ground(x, z); if (MAP.grove) h += lift(MAP.grove + 3, MAP.grove + 40, z) * (5.5 + Math.sin(x * 0.07) * 2 + Math.sin(x * 0.17 + 1)) * (z > MAP.grove ? 1 : 0); return h;
}
const FLOOR = -0.9; // on the new maps the sea floor is kept this shallow where the water is worked out: deeper, its sums would swing up, and sand would slide off any step in it. The shader adds the rest of the depth to its colour
const greenAt = (x, z) => Math.max(MAP.green && !MAP.sea ? MAP.green(x, z) : -9, MAP.grove ? (z - MAP.grove + Math.sin(x * 0.35) * 0.9 + Math.sin(x * 0.13 + 2) * 1.2) * 0.8 : -9); // above 0 where grass grows on it
const HOLD = 0.3; // from this strength on (Q) watered sand does not slide; watering brings it to 0.6, which waves wear down again, and tamping to 1, which they do not
const TAU = 6.28318;
// Height of a tower, as a share of its size, at (u, v) from its middle (1 is its radius); -1 is outside it
function towerShape(kind, style, u, v) {
  const round = Math.hypot(u, v), sq = Math.max(Math.abs(u), Math.abs(v)) / 0.9, q = squareTower(kind, style) ? sq : round, a = Math.atan2(v, u) / TAU + 0.5;
  if (q > 1) return -1;
  const steps = (...s) => { for (let i = 0; i < s.length; i += 2) if (q < s[i]) return s[i + 1]; return 0; }, skirt = (from, top) => top * (1 - (q - from) / (1 - from));
  if (kind === 0 && style === 1) return q < 0.94 ? steps(0.34, 1.3, 0.64, 0.88, 0.94, 0.46) : skirt(0.94, 0.4);       // three drums, each on a wider one
  if (kind === 0 && style === 2) return q < 0.72 ? 0.62 + 0.68 * Math.sqrt(1 - (q / 0.72) ** 2) : q < 0.88 ? 0.6 : skirt(0.88, 0.56); // a dome on a drum
  if (kind === 1 && style === 1) return q < 0.95 ? steps(0.24, 1.25, 0.48, 0.96, 0.72, 0.66, 0.95, 0.34) : skirt(0.95, 0.3); // a stepped pyramid
  if (kind === 1 && style === 2) { const c = Math.hypot(Math.abs(u) - 0.6, Math.abs(v) - 0.6); return c < 0.29 ? 1.2 : q < 0.52 ? 0.6 : q < 0.84 ? 0.78 : skirt(0.84, 0.74); } // a keep with four corner turrets
  if (kind === 2 && style === 1) return q < 0.84 ? 0.7 + (1 - q / 0.84) * 0.95 : skirt(0.84, 0.62);                   // a four-sided roof
  if (kind === 2 && style === 2) { if (q < 0.22) return 1.5 - q * 0.9; const p = (1 - q) * 3 - a, k = Math.floor(p); return q < 0.93 ? Math.max(0.2, 0.32 + (k - 1 + smooth(0, 0.5, p - k) + a) * 0.38) : skirt(0.93, 0.2); } // a path winding up to the top
  if (kind === 2) return q < 0.8 ? 0.78 + (1 - q / 0.8) * 0.85 : skirt(0.8, 0.72);
  const edge = kind === 1 ? (Math.abs(u) > Math.abs(v) ? v : u) / 0.36 + 20.5 : a * 8 + 20;
  return q < 0.56 ? 0.86 : q < 0.84 ? (edge - Math.floor(edge) < 0.55 ? 1 : 0.86) : skirt(0.84, 0.8);
}
const squareTower = (kind, style) => kind === 1 || (kind === 2 && style === 1);
// Height of a wall below (or above) its top line, as a share of h: q across (0 middle, 1 foot), s along, w half its width
function wallShape(style, q, s, w, cap) {
  const near = every => (s / every + 0.5 - Math.floor(s / every + 0.5) - 0.5) * every; // distance along to the nearest post
  if (style === 1) return Math.sqrt(1 - q * q) - 1;                                    // a rounded bank
  if (style === 2) return q < 0.3 ? 0.05 : q < 0.64 ? -0.36 : q < 0.95 ? -0.7 : -1;    // steps down both sides
  if (style === 3) { const c = Math.hypot(near(w * 1.35), q * w) / (w * 0.68); return c < 1 ? 0.15 - c * 0.55 : q < 0.5 ? -0.62 : -1; } // a row of pointed posts
  if (style === 4) { const c = Math.hypot(near(w * 3.6), q * w) / w; return c < 0.8 ? 0.3 : c < 1 ? -0.3 : q < 0.52 ? -0.32 : q < 0.7 ? -0.7 : -1; } // low wall between small watch posts
  const tooth = !cap && Math.floor(s / (w * 0.85)) % 2 === 0;
  return q < 0.4 ? -0.2 : q < 0.72 ? (tooth ? 0 : -0.2) : -(0.24 + 0.76 * (q - 0.72) / 0.28);
}
// ---- The sums are cut into small pieces, one row of the grid at a time: the browser then makes each of them fast once and for all.
function speedRow(r, n, to, H, W, v, f, P) { // how fast water runs from each cell to the one `to` further on, and how much that moves
  const damp = P[0], g = P[1], umax = P[2], kd = P[3];
  for (let i = r, e = r + n; i < e; i++) {
    const wi = W[i], wj = W[i + to]; let u = 0, q = 0;
    if (wi + wj > 1e-5) {
      const hi = H[i], hj = H[i + to], si = hi + wi, sj = hj + wj, bed = hi > hj ? hi : hj;
      if ((si > sj ? si : sj) - bed > 2e-4) {
        u = v[i] * damp + g * (si - sj); const dep = (u > 0 ? si : sj) - bed;
        if (dep <= 0) u = 0; else { if (dep < 0.03) u *= 1 - (0.03 - dep) * 2; if (u > umax) u = umax; else if (u < -umax) u = -umax; q = u * kd * dep; }
      }
    }
    v[i] = u; f[i] = q;
  }
}
function shareRow(r, from, to, N, above, W, qx, qz, K) { // no cell gives away more water than it has
  for (let x = from, i = r + from; x < to; x++, i++) {
    const w = W[i]; if (w <= 0) { K[i] = 0; continue; }
    let o = 0, q = qx[i]; if (q > 0) o += q;
    q = qz[i]; if (q > 0) o += q;
    if (x > 0 && (q = qx[i - 1]) < 0) o -= q;
    if (above && (q = qz[i - N]) < 0) o -= q;
    K[i] = o > w ? w / o : 1;
  }
}
function moveRow(r, n, N, W, qx, qz, K) {
  for (let i = r, e = r + n; i < e; i++) {
    let q = qx[i];
    if (q !== 0) { q *= q > 0 ? K[i] : K[i + 1]; W[i] -= q; W[i + 1] += q; }
    q = qz[i];
    if (q !== 0) { q *= q > 0 ? K[i] : K[i + N]; W[i] -= q; W[i + N] += q; }
  }
}
function wearRow(r, n, N, still, dt, sea, ero, soak, S) { // erosion, soaking, seepage and foam
  const { H, W, C, M, B, F, dug, ux, uz, Q } = S, kd = dt / S.d, worn = dt * S.tune.firm_wear, z = r / N | 0, firm = S.firmRow[z] === 1, foam = S.foamRow[z - 1] | S.foamRow[z] | S.foamRow[z + 1]; let left = F[r - 1], some = 0;
  for (let i = r, e = r + n; i < e; i++) {
   const was = F[i], vx = (ux[i] + ux[i - 1]) * 0.5, vz = (uz[i] + uz[i - N]) * 0.5; let w = W[i];
   if (foam && (was !== 0 || left !== 0 || F[i + 1] !== 0 || F[i - N] !== 0 || F[i + N] !== 0)) { // foam rides on the water; the thick white of a breaker is soon gone, the lace it leaves lasts longer, and on bare sand it sinks in
     let a = vx * kd, b = vz * kd; const m = Math.abs(a) + Math.abs(b); if (m > 1) { a /= m; b /= m; }
     let f = was - (a > 0 ? a * (was - left) : a * (F[i + 1] - was)) - (b > 0 ? b * (was - F[i - N]) : b * (F[i + N] - was)); f -= dt * f * (0.16 + 0.8 * f + (w < 0.002 ? 0.9 : 0)); if (f > 0.004) { F[i] = f; some = 1; } else F[i] = 0;
   } left = was;
   const table = Math.max(sea, B[i] - 0.24);
   if (w <= 0) continue;
   if (H[i] + w > table) { w = Math.max(0, w - 0.0022 * dt); W[i] = w; }
   if (w < 0.0015) { if (w < 2e-4) W[i] = 0; continue; }
   M[i] += (1 - M[i]) * Math.min(1, dt * 5);
   const sp = Math.sqrt(vx * vx + vz * vz), over = sp - 0.24 - 0.62 * (w < 0.8 ? w : 0.8); // a wave breaks where it runs too fast for the depth
   if (over > 0) { F[i] = Math.min(1, F[i] + over * dt * 4.5); some = 1; }
   if (still) continue; // the sea floor keeps its shape
   if (sp > 0.16 && !dug[i] && !(firm && Q[i] >= HOLD)) {
     const dh = ero * (sp - 0.16) * Math.min(1, w * 18) * (1 - 0.8 * Math.min(1, C[i]));
     const j = Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? i + 1 : i - 1) : (vz > 0 ? i + N : i - N);
     if (!dug[j] && H[j] < H[i] + w) { H[i] -= dh; H[j] += dh; }
   }
   const s = H[i] + w, wear = soak * (0.12 + sp * 1.6);
   if (firm && Q[i] >= HOLD) { if (Q[i] < 0.95) Q[i] -= worn * (0.6 + sp * 2); } else if (!dug[i]) C[i] = Math.max(0.05, C[i] - wear * 0.6);
   const md = dt * 2; let j = i + 1;
   if (H[j] > s && !dug[j]) { if (Q[j] < HOLD) C[j] = Math.max(0, C[j] - wear); else if (Q[j] < 0.95) Q[j] -= worn; M[j] += (1 - M[j]) * md; }
   if (H[j = i - 1] > s && !dug[j]) { if (Q[j] < HOLD) C[j] = Math.max(0, C[j] - wear); else if (Q[j] < 0.95) Q[j] -= worn; M[j] += (1 - M[j]) * md; }
   if (H[j = i + N] > s && !dug[j]) { if (Q[j] < HOLD) C[j] = Math.max(0, C[j] - wear); else if (Q[j] < 0.95) Q[j] -= worn; M[j] += (1 - M[j]) * md; }
   if (H[j = i - N] > s && !dug[j]) { if (Q[j] < HOLD) C[j] = Math.max(0, C[j] - wear); else if (Q[j] < 0.95) Q[j] -= worn; M[j] += (1 - M[j]) * md; }
  }
  return some;
}
function slideRow(r, n, N, H, a, d, dg, P) { // gentler than any slope that slides: leave it
  const h1 = d * 0.5, h2 = dg * 0.5;
  for (let i = r, e = r + n; i < e; i++) {
    let q = H[i] - H[i + 1]; if (q > h1 || q < -h1) slide(i, i + 1, d, P);
    q = H[i] - H[i + N]; if (q > h1 || q < -h1) slide(i, i + N, d, P);
    q = H[i] - H[i + a]; if (q > h2 || q < -h2) slide(i, i + a, dg, P);
  }
}
function slide(i, j, len, P) { // sand goes from the higher of two cells to the lower when it stands too steep
  const { H, W, C, M, dug, slumps, Q, Z } = P.S; let df = H[i] - H[j]; if (df < 0) { df = -df; const s = i; i = j; j = s; }
  let free = 9; if (Q[i] >= HOLD && (free = H[i] - Z[i]) < 1e-4) return; // a column made firm stands up to Z; only what lies loose on top can slide
  const m = M[i], c = C[i], lim = (dug[i] === 2 ? P.wet : W[i] > 0.02 || m > 0.93 ? 0.21 : P.dry + (P.wet - P.dry) * (m < 0.12 ? 0 : m > 0.45 ? 1 : (m - 0.12) * 3.03)) + c * c * P.hold;
  const over = df - len * lim; if (over <= 0) return;
  const q = Math.min(free, over * 0.22); H[i] -= q; H[j] += q;
  C[i] = Math.max(0, C[i] - q * 1.2); C[j] = Math.max(0, C[j] - q * 4); M[j] += (M[i] - M[j]) * Math.min(1, q * 6);
  P.S.moved += q; if (q > 1e-5) P.stir = 1;
  if (q > 0.012 && slumps.length < 24 && (i * 7 + P.tk) % 5 === 0) slumps.push(i);
}
function softRow(r, N, sea, r0, S) { // where the tide stands, sand goes soft from the outside in
  const { B, C, M, dug, Q } = S;
  for (let i = r, e = r + N - 5; i < e; i++) {
    const c = C[i], deep = sea - B[i]; if (deep < 0.01 || dug[i] === 1) continue; if (deep > 0.03) dug[i] = 0;
    if (Q[i] >= HOLD) { M[i] += (1 - M[i]) * Math.min(0.5, r0); continue; } // firm sand only wears where water runs against it (wearRow)
    if (c < 0.3) { M[i] += (1 - M[i]) * Math.min(0.5, r0); continue; }
    const m = Math.min(C[i + 1], C[i - 1], C[i + N], C[i - N]); if (m > c - 0.002 && c > 0.9) continue;
    const r = Math.min(0.6, r0 * Math.min(1, deep * 6)); C[i] = c + (Math.min(m, c * 0.9) - c) * r; M[i] += (0.97 - M[i]) * r;
  }
}
function dryRow(r, N, sea, k, loose, S) {
  const { H, W, C, M, Q, Z } = S, firm = S.firmRow[r / N | 0];
  for (let i = r, e = r + N; i < e; i++) if (W[i] < 0.0015) {
    let to = clamp(0.72 - (H[i] - sea) * 0.75, 0.1, 0.8); if (firm && to < 0.62 && Q[i] >= HOLD && H[i] - Z[i] < 0.03) to = 0.62; // firm sand stays damp, and dark, so that it can be told apart M[i] += (to - M[i]) * k;
    if (M[i] < 0.2 && C[i] > 0.72) C[i] -= loose;
  }
}
function packRow(r, a, b, N, up, down, S) { // height, water surface and foam of one stretch of a row, as the shaders read them; a dry cell takes the level of the water beside it
  const { H, W, F, tex } = S; let hot = 0;
  for (let x = a, i = r + a, p = i * 4; x < b; x++, i++, p += 4) {
    const h = H[i], w = W[i]; let s;
    if (w > 0.0012) s = h + w; else {
      s = -99; let v;
      if (x > 0 && (v = W[i - 1]) > 0.0012) s = H[i - 1] + v;
      if (x < N - 1 && (v = W[i + 1]) > 0.0012 && H[i + 1] + v > s) s = H[i + 1] + v;
      if (up && (v = W[i - N]) > 0.0012 && H[i - N] + v > s) s = H[i - N] + v;
      if (down && (v = W[i + N]) > 0.0012 && H[i + N] + v > s) s = H[i + N] + v;
      s = s > -50 ? Math.min(s, h - 0.004) : h - 0.05;
    }
    if (tex[p] !== h) { hot = 1; tex[p] = h; } tex[p + 1] = s; tex[p + 3] = F[i];
  } return hot;
}
class Sim {
  constructor(N, R, tune, rng) { // N columns by R rows of cells
    this.d = 20 / 279; this.N = N; this.R = R; this.tune = tune; this.rng = rng; this.place();
    this.wetRow = new Uint8Array(R + 2); this.rowOn = new Uint8Array(R); this.damp = new Uint16Array(R); this.awake = new Uint8Array(R).fill(20); this.packed = 0;
    const n = N * R, F = () => new Float32Array(n);
    this.H = F(); this.M = F(); this.C = F(); this.W = F(); this.B = F(); this.F = F();
    this.foamRow = new Uint8Array(R + 1); this.firmRow = new Uint8Array(R); // rows with foam in them, and rows beside firm sand
    this.Q = F(); this.Z = F(); // sand made firm: how strong it is, and up to which height the column stands whatever its slope
    this.ux = F(); this.uz = F(); this.qx = F(); this.qz = F(); this.K = F();
    this.tex = new Float32Array(n * 4);
    this.dug = new Uint8Array(n); // 1 where the spade has been: water does not reshape it. 2 where sand was heaped on wet ground: it stands until the tide covers the beach there
    // Objects (towers, and walls drawn in one stroke). For each cell: which object shapes its surface, how many objects
    // reach over it, the height of the ground under them, and whether the spade has cut into it since
    this.own = new Uint16Array(n); this.cov = new Uint16Array(n); this.under = F(); this.gone = new Uint8Array(n); this.objs = new Map(); this.nextId = 1; this.buf = F().fill(-1000); this.holes = []; this.nextHole = 1; this.holeRow = new Uint8Array(R + 1);
    this.grow = new Map(); this.fresh = 0; this.sea = -0.5; this.t = 0; this.tick = 0; this.slumps = []; this.moved = 0;
    this.reset();
  }
  place() { // lay the grid over the map being played; z0 is its seaward edge
    const { N, R, d } = this, [mid, z0, born] = MAP.at || [0, -16, -10]; this.x0 = mid - (N - 1) * d / 2; this.x1 = this.x0 + (N - 1) * d; this.z0 = z0; this.z1 = z0 + (R - 1) * d;
    this.sz = Math.round((born - z0) / d); // waves are born at this row; the open sea beyond it only follows them
  }
  reset() {
    this.place(); const { N, R, d, x0, z0, x1, z1, H, M, C, W, B } = this;
    const ph = [0, 1, 2, 3, 4, 5].map(() => this.rng() * 6.28), old = MAP.old; this.open = !!(MAP.sea || MAP.bay); if (!this.low) this.low = new Float32Array(R);
    for (let z = 0, i = 0; z < R; z++) for (let x = 0; x < N; x++, i++) {
      const wx = x * d + x0, wz = z * d + z0, e = Math.min(wx - x0, x1 - wx, wz - z0, z1 - wz); // distance in from the edge
      B[i] = old ? beach(wx, wz) : Math.max(beach(wx, wz), FLOOR); if (!x || B[i] < this.low[z]) this.low[z] = B[i]; // shallow enough for the sums of the water to stay steady
      const n = Math.sin(wx * 0.9 + ph[0]) * Math.sin(wz * 0.7 + ph[1]) * 0.022 + Math.sin(wx * 2.3 + wz * 1.1 + ph[2]) * 0.008
        + Math.sin(wz * 7 + Math.sin(wx * 1.3 + ph[3]) * 1.6) * 0.007 * (old ? smooth(2, -4, wz) : smooth(0.12, -0.24, B[i]));
      H[i] = B[i] + n * smooth(0.8, 2, e);
      M[i] = clamp(0.75 - (H[i] + 0.2) * 1.1, 0.12, 1); C[i] = 0.25; W[i] = old ? 0 : Math.max(0, this.sea - H[i]);
    }
    this.Q.fill(0); this.Z.fill(0); this.firmRow.fill(0); this.foamRow.fill(0); this.dug.fill(0); this.F.fill(0); this.ux.fill(0); this.uz.fill(0); this.own.fill(0); this.cov.fill(0); this.gone.fill(0); this.setHoles([]); this.objs.clear(); this.grow.clear(); this.slumps.length = 0; this.awake.fill(20); this.packed = 0; this.whole = true; this.wade = this.open ? this.shallows() : null; this.K.fill(1);
  }
  // Around an island most of the grid is open sea. The water is worked out only over the land and the shallows round it; the rest follows the swell.
  // For each row, as pairs of from and to: row, where it is worked out; down, where it passes to the next row; both, all the cells that take part
  shallows() {
    const { N, R, B, sz } = this, on = new Uint8Array(N * R), m = 9, row = [], down = [], both = [], join = (a, b, gap) => { const l = []; for (const L of [a, b]) for (let k = 0; k < L.length; k += 2) l.push([L[k], L[k + 1]]); l.sort((p, q) => p[0] - q[0]); const o = []; for (const [f, t] of l) if (o.length && f <= o[o.length - 1] + gap) o[o.length - 1] = Math.max(o[o.length - 1], t); else o.push(f, t); return o; };
    for (let z = sz; z < R; z++) for (let x = 0, i = z * N; x < N; x++, i++) if (B[i] > -0.6) { on[i] = 1; for (const [dx, dz] of [[-m, 0], [m, 0], [0, -m], [0, m], [6, 6], [-6, 6], [6, -6], [-6, -6]]) { const a = x + dx, b = z + dz; if (a >= 0 && a < N && b >= sz && b < R) on[b * N + a] = 1; } }
    for (let z = 0; z < R; z++) { const l = []; for (let x = 0, f = -1; x <= N; x++) { const o = x < N && on[z * N + x]; if (o && f < 0) f = x; else if (!o && f >= 0) { l.push(f, x); f = -1; } } row.push(join(l, [], 24)); }
    for (let z = 0; z < R; z++) { down.push([]); both.push([]); } return { all: row, row: row.map(() => []), down, both, join, raw: new Int32Array(R), mask: new Int32Array(R), turn: 0 };
  }
  // Every fourth step: of those cells only the blocks of 32 with water in them or next to them take part, so dry sand costs nothing
  wading() {
    const { N, R, sz, W, ux, uz, qx, qz, wade: w } = this, { raw, mask, all, row, down, both, join } = w; if (w.turn++ % 4) return w; let last = -9;
    for (let z = sz; z < R; z++) { let m = 0; const l = all[z]; for (let k = 0; k < l.length; k += 2) for (let x = l[k], e = l[k + 1]; x < e;) { const b = x >> 5, q = Math.min(e, (b + 1) << 5); for (let i = z * N + x, j = z * N + q; i < j; i++) if (W[i] > 1e-5) { m |= 1 << b; break; } x = q; } raw[z] = m | m << 1 | m >> 1; }
    for (let z = sz; z <= R; z++) { let m = 0; if (z < R) for (let j = Math.max(sz, z - 3), e = Math.min(R - 1, z + 3); j <= e; j++) m |= raw[j]; const old = z < R ? mask[z] : m;
      if (m !== old) { last = z; mask[z] = m; const l = [], a = all[z]; for (let b = 0; b << 5 < N; b++) if (m >> b & 1) { if (l.length && l[l.length - 1] === b << 5) l[l.length - 1] += 32; else l.push(b << 5, (b + 1) << 5); } else if (old >> b & 1) { const f = z * N + (b << 5), t = Math.min(f + 32, z * N + N); ux.fill(0, f, t); uz.fill(0, f, t); qx.fill(0, f, t); qz.fill(0, f, t); }
        const o = row[z] = []; for (let i = 0; i < a.length; i += 2) for (let k = 0; k < l.length; k += 2) { const f = Math.max(a[i], l[k]), t = Math.min(a[i + 1], l[k + 1]); if (f < t) o.push(f, t); } }
      if (z > sz && z - last < 2) { const r = row[z - 1]; down[z - 1] = join(r, row[z] || [], 0); both[z - 1] = join(r.map((v, k) => k % 2 ? v : Math.max(0, v - 1)), down[z - 1], 0); } }
    return w;
  }
  idx(x, z) {
    return clamp(Math.round((z - this.z0) / this.d), 0, this.R - 1) * this.N + clamp(Math.round((x - this.x0) / this.d), 0, this.N - 1);
  }
  sample(A, x, z) {
    const N = this.N, fx = clamp((x - this.x0) / this.d, 0, N - 1.001), fz = clamp((z - this.z0) / this.d, 0, this.R - 1.001);
    const x0 = fx | 0, z0 = fz | 0, a = fx - x0, b = fz - z0, i = z0 * N + x0;
    return (A[i] * (1 - a) + A[i + 1] * a) * (1 - b) + (A[i + N] * (1 - a) + A[i + N + 1] * a) * b;
  }
  inside(x, z, m = 0) { return x > this.x0 + m && x < this.x1 - m && z > this.z0 + m && z < this.z1 - m; }
  height(x, z) { return !this.inside(x, z) ? beach(x, z) : this.sample(this.H, x, z); }
  each(x, z, r, fn) { // cells within a square of half-size r: fn(index, dx, dz)
    const { N, R, d } = this, ox = this.x0, oz = this.z0, x0 = Math.max(2, Math.ceil((x - r - ox) / d)), x1 = Math.min(N - 3, Math.floor((x + r - ox) / d));
    const z0 = Math.max(2, Math.ceil((z - r - oz) / d)), z1 = Math.min(R - 3, Math.floor((z + r - oz) / d));
    for (let j = z0; j <= z1; j++) { this.awake[j] = 20; for (let i = x0; i <= x1; i++) fn(j * N + i, i * d + ox - x, j * d + oz - z); }
  }
  // ---- Water
  water(dt) { // inside a hole the water runs on the hole's floor, not on top of the wall
    if (!this.holes.length) { this.flow(dt); return; }
    const { H, M, C, Q, dug } = this, was = [], dry = [];
    for (const h of this.holes) for (const i of h.ring) if (H[i] > h.floor + 0.25) dry.push(i, M[i], C[i], Q[i]); // the wall beside a hole does not soak up to its top
    for (const h of this.holes) h.cells.forEach((i, k) => { const f = h.floors[k]; if (H[i] > f + 0.05) { was.push(i, H[i], M[i], dug[i]); dry.push(i, M[i], C[i], Q[i]); H[i] = f; dug[i] = 1; } });
    this.flow(dt);
    for (let k = was.length - 4; k >= 0; k -= 4) { const i = was[k]; H[i] = was[k + 1]; M[i] = was[k + 2]; dug[i] = was[k + 3]; }
    for (let k = 0; k < dry.length; k += 4) { M[dry[k]] = dry[k + 1]; C[dry[k]] = dry[k + 2]; Q[dry[k]] = dry[k + 3]; }
  }
  flow(dt) {
    const { N, R, sz, d, H, W, C, M, B, F, dug, ux, uz, qx, qz, K, tune } = this;
    this.t += dt;
    const g = tune.water_gravity * dt / d, damp = 1 - 0.35 * dt, umax = 0.42 * d / dt, k = dt / d, t = this.t, P = this.pace || (this.pace = new Float64Array(4)); P[0] = damp; P[1] = g; P[2] = umax; P[3] = k;
    const ph = t / tune.wave_period; this.crests(Math.floor(ph));
    const far = sz > 0 && this.packed++ % 2 === 0; if (far) this.farNew = true; this.swell(ph, far ? 0 : sz, sz + 4);
    if (this.open) this.follow(ph);
    const near = this.wade && this.wading(), wet = this.wetRow; // rows with no water near are skipped
    for (let z = sz; z < R; z++) { let any = 0; for (let i = z * N, e = i + N; i < e; i++) if (W[i] > 1e-5) { any = 1; break; } wet[z + 1] = any; }
    for (let z = sz; z < R; z++) {
      const r = z * N;
      if (!wet[z + 1] && !wet[z + 2]) { if (this.rowOn[z]) { ux.fill(0, r, r + N); qx.fill(0, r, r + N); uz.fill(0, r, r + N); qz.fill(0, r, r + N); this.rowOn[z] = 0; } continue; }
      this.rowOn[z] = 1; if (near) { let l = near.row[z]; for (let k = 0; k < l.length; k += 2) { const f = Math.max(0, l[k] - 1); speedRow(r + f, Math.min(N - 1, l[k + 1]) - f, 1, H, W, ux, qx, P); } l = near.down[z]; if (z < R - 1) for (let k = 0; k < l.length; k += 2) speedRow(r + l[k], l[k + 1] - l[k], N, H, W, uz, qz, P); continue; }
      speedRow(r, N - 1, 1, H, W, ux, qx, P); if (z < R - 1) speedRow(r, N, N, H, W, uz, qz, P);
    }
    for (let z = sz; z < R; z++) if (wet[z + 1]) { if (near) { const l = near.row[z]; for (let k = 0; k < l.length; k += 2) shareRow(z * N, l[k], l[k + 1], N, z > sz, W, qx, qz, K); } else shareRow(z * N, 0, N, N, z > sz, W, qx, qz, K); }
    for (let z = sz; z < R; z++) if (wet[z + 1] || wet[z + 2]) { if (near) { const l = near.both[z]; for (let k = 0; k < l.length; k += 2) moveRow(z * N + l[k], l[k + 1] - l[k], N, W, qx, qz, K); } else moveRow(z * N, N, N, W, qx, qz, K); }
    // Erosion, soaking, seepage and foam are slow, so the rows take turns: every other step near the shore, every fourth over the open sea floor, each time for that much longer
    const ero = tune.erosion * dt, soak = tune.soak * dt, sea = this.sea, turn = this.wearTurn = ((this.wearTurn || 0) + 1) % 4, wear = (z, ...a) => { if (!near) this.foamRow[z] = wearRow(z * N + 2, N - 4, N, ...a); else { let some = 0; const l = near.row[z]; for (let k = 0; k < l.length; k += 2) { const f = Math.max(2, l[k]), e = Math.min(N - 2, l[k + 1]); some |= wearRow(z * N + f, e - f, N, ...a); } this.foamRow[z] = some; } };
    for (let z = sz + 3; z < R - 2; z++) { if (wet[z + 1] || wet[z] || wet[z + 2]) this.damp[z] = 900; else if (!this.damp[z]) continue; else this.damp[z]--; // rows dry for a while have no foam left either
      if (z < sz + 60) { if ((z + turn) % 4 === 0) wear(z, true, dt * 4, sea, ero * 4, soak * 4, this); } else if ((z + turn) % 2 === 0) wear(z, false, dt * 2, sea, ero * 2, soak * 2, this); }
  }
  // The waves on their way in, one to a period: a low trough, a steep front and a longer back. Each has its own height along its crest, its own bends and slant,
  // so that no two break alike or all along the beach at once. One in a few is a strong one: a long push that can run over low sand
  crests(now) {
    const { N, d, tune } = this, n = 256; if (!this.shape) { this.shape = new Float32Array(n * 2 + 2); this.crest = new Float32Array(N * 8); this.bend = new Float32Array(N * 8); this.kind = new Uint16Array(8); this.waveOf = new Int32Array(8).fill(-99); this.col = Float32Array.from({ length: N }, (_, x) => (x * 0.004 + Math.sin(x * 0.02) * 0.5) / 6.2832);
      for (let k = 0; k < 2; k++) for (let j = 0; j <= n; j++) { const u = j / n, w = u < 0.45 ? (k ? 0.12 : 0.085) : k ? 0.25 : 0.19; this.shape[k * (n + 1) + j] = (Math.exp(-(((u - 0.45) / w) ** 2)) - (k ? 0.12 : 0.24) * Math.exp(-(((u - 0.24) / 0.1) ** 2))) * smooth(0, 0.06, u) * smooth(1, 0.9, u); } }
    for (let k = now - 4; k < now + 4; k++) { const s = k & 7; if (this.waveOf[s] === k) continue; this.waveOf[s] = k; const h = q => { const v = Math.sin((k + 9) * 12.9898 + q * 78.233) * 43758.5453; return v - Math.floor(v); }, big = k % tune.surge_every === 0, tall = big ? tune.surge + tune.wave_height : tune.wave_height * (1.2 + 0.9 * h(1)), lean = (h(6) - 0.5) * 0.009; this.kind[s] = big ? n + 1 : 0;
      for (let x = 0; x < N; x++) { const X = x * d; this.crest[s * N + x] = tall * (big ? 0.86 + 0.09 * Math.sin(X * 0.45 + h(2) * 6.28) + 0.05 * Math.sin(X * 0.19 + h(3) * 6.28) : 0.66 + 0.2 * Math.sin(X * 0.5 + h(2) * 6.28) + 0.14 * Math.sin(X * 0.21 + h(3) * 6.28)); this.bend[s * N + x] = (0.03 * Math.sin(X * 0.4 + h(4) * 6.28) + 0.045 * Math.sin(X * 0.16 + h(5) * 6.28) + (X - N * d / 2) * lean) * n; } }
  }
  lift(q, x) { // how far a wave raises the sea in column x, at q periods
    const k = Math.floor(q), s = k & 7, i = s * this.N + x, u = clamp((q - k) * 256 + this.bend[i], 0, 255.9), j = u | 0, a = this.kind[s] + j, t = this.shape; return (t[a] + (t[a + 1] - t[a]) * (u - j)) * this.crest[i];
  }
  liftRow(z, f, e, a, v) { // the open sea in part of a row: the same as lift(), all in one go
    const { N, H, W, sea, col, bend, crest, kind, shape } = this; for (let x = f, i = z * N + f; x < e; x++, i++) { const q = a + col[x], k = q | 0, s = k & 7, c = s * N + x; let u = (q - k) * 256 + bend[c]; u = u < 0 ? 0 : u > 255.9 ? 255.9 : u; const j = u | 0, t = kind[s] + j, w = sea + (shape[t] + (shape[t + 1] - shape[t]) * (u - j)) * crest[c] * v - H[i]; W[i] = w > 0 ? w : 0; }
  }
  swell(ph, from, to) { // sets the water in these rows to the incoming wave; seaward of where waves are born it runs a little earlier the farther out, and rises out of the open sea
    const { N, sz, d, H, W, sea, col, bend, crest, kind, shape } = this;
    for (let z = from; z < to; z++) { const a = ph + Math.max(0, sz - z) * d * 0.1, g = z < sz ? smooth(0, sz * 0.7, z) : 1; for (let x = 0, i = z * N; x < N; x++, i++) { const q = a + col[x], k = q | 0, s = k & 7, c = s * N + x; let u = (q - k) * 256 + bend[c]; u = u < 0 ? 0 : u > 255.9 ? 255.9 : u; const j = u | 0, t = kind[s] + j, w = sea + (shape[t] + (shape[t + 1] - shape[t]) * (u - j)) * crest[c] * g - H[i]; W[i] = w > 0 ? w : 0; } }
  }
  follow(ph) { // the open sea round an island: the swell runs on past the row where it is born and dies away behind the land. A third of the rows each time; pack() sends those done since it last looked
    const { N, R, H, W, ux, uz, sz, sea, wade, d } = this, c = this.col, fade = MAP.bay || [1, 14], turn = this.third = ((this.third || 0) + 1) % 3; this.fresh |= 1 << turn;
    for (let z = sz + 4; z < R; z++) { const r = z * N, l = wade.all[z], v = 1 - smooth(fade[0], fade[1], (z - sz) * d), a = ph - (z - sz) * d * 0.1, at = x => sea + (v > 0.002 ? this.lift(a + c[x], x) * v : 0);
      if ((z >> 4) % 3 === turn) for (let k = 0, f = 0; k <= l.length; k += 2) { const e = k < l.length ? l[k] : N; if (v > 0.002) this.liftRow(z, f, e, a, v); else for (let i = r + f, q = r + e; i < q; i++) { const w = sea - H[i]; W[i] = w > 0 ? w : 0; } f = l[k + 1]; }
      for (let k = 0; k < l.length; k++) for (let j = 0; j < 8; j++) { const x = k % 2 ? l[k] - 1 - j : l[k] + j, i = r + x, q = 0.08 * (8 - j) / 8, w = at(x) - H[i]; W[i] += ((w > 0 ? w : 0) - W[i]) * q; ux[i] *= 1 - q; uz[i] *= 1 - q; } } // where the two meet they are eased into each other
  }
  // ---- Sand: each cell sheds what stands steeper than its damp, packed grains can hold
  sand(dt) {
    const { N, R, d, H, W, C, M, tune, awake, wetRow } = this, tk = this.tick++;
    const dry = tune.dry_slope, wet = tune.damp_slope, hold = tune.packed_hold, dg = d * 1.4142;
    const a = tk & 1 ? N + 1 : N - 1, P = this.slide || (this.slide = { S: this, tk: 0, dry: 0, wet: 0, hold: 0, stir: 0 }); Object.assign(P, { tk, dry, wet, hold, stir: 0 });
    for (let z = 2; z < R - 3; z++) { // a row where nothing moves and no water stands is looked at now and then
      if (awake[z]) awake[z]--; else if (!wetRow[z + 1] && !wetRow[z + 2] && (z + tk) % 12) continue;
      P.stir = 0; if (this.wade && !awake[z]) { const l = this.wade.all[z]; for (let k = 0; k < l.length; k += 2) { const f = Math.max(2, l[k]), e = Math.min(N - 3, l[k + 1]); slideRow(z * N + f, e - f, N, H, a, d, dg, P); } } else slideRow(z * N + 2, N - 5, N, H, a, d, dg, P); if (P.stir) awake[z] = awake[z + 1] = awake[z - 1] = 20;
    }
    if (tk % 6 === 3) { // where the tide stands, sand goes soft from the outside in
      const r0 = tune.soak * dt * 6 * 6, sea = this.sea, B = this.B;
      for (let z = 2; z < R - 3; z++) if (sea - this.low[z] > -0.2) softRow(z * N + 2, N, sea, r0, this);
    }
    for (const [i, to] of this.grow) { // walls rise out of the sand
      const r = Math.min(to - H[i], dt * 3.2);
      if (r <= 0.001) { this.grow.delete(i); continue; }
      awake[i / N | 0] = 20; H[i] += r; this.dug[i] = 0; C[i] = Math.max(this.firm || 1, C[i]); M[i] = Math.max(M[i], 0.58);
    }
    { // drying, and damp drawn up from the water table: a sixth of the rows each time
      const r = tune.dry_rate * dt * 6;
      for (let z = tk % 6; z < R; z += 6) dryRow(z * N, N, this.sea, r, 0.002 * r / 0.0024 * dt, this);
    }
  }
  // ---- Trenches: water runs in only where the sea or a wave stands higher than the trench floor.
  // Gives the highest beach, by its untouched height, that water has reached inside something dug
  reached() { const { W, B, dug } = this; let far = -99; for (let z = this.sz; z < this.R; z++) if (this.wetRow[z + 1]) for (let i = z * this.N, e = i + this.N; i < e; i++) if (dug[i] === 1 && W[i] > 0.012 && B[i] > far) far = B[i]; return far; }
  // ---- Tools
  dig(x, z, r, amt) {
    this.each(x, z, r, (i, dx, dz) => {
      const q = Math.hypot(dx, dz) / r; if (q >= 1) return;
      const dh = Math.min(amt * (1 - smooth(0.45, 1, q)), Math.max(0, this.H[i] - (this.B[i] - 1.1)));
      this.H[i] -= dh; if (this.Z[i] > this.H[i]) this.Z[i] = this.H[i]; if (q < 0.7) this.dug[i] = 1; this.C[i] = Math.max(this.C[i], 0.55); this.M[i] = Math.max(this.M[i], 0.55); this.grow.delete(i);
    });
  }
  // One dig: takes the sand down to `depth` below `base` (the sand as the stroke began), never deeper than
  // dig_times such digs. shape 0 is a round pit. shape 1 is a right triangle seen from the front: a sloping
  // floor that runs down along (ax, az) to an upright wall.
  cut(x, z, r, depth, base, shape, ax, az) {
    const { H, B, C, M } = this, most = depth.scoop * this.tune.dig_times, edge = Math.min(0.15, r * 0.5);
    this.each(x, z, shape ? r * 1.42 + 0.2 : r + 0.2, (i, dx, dz) => {
      let p, out;
      if (shape) {
        const u = dx * ax + dz * az, v = Math.abs(dz * ax - dx * az); out = Math.max(Math.abs(u), v) - r;
        p = u < r - edge ? (u + r) / (2 * r - edge) : (r - u) / edge; p = clamp(p, 0, 1) * clamp((r - v) / edge, 0, 1);
      } else { const l = Math.hypot(dx, dz); out = l - r; p = 1 - smooth(0.45, 1, l / r); }
      if (out > 0.2) return;
      C[i] = Math.max(C[i], 0.95); if (H[i] < B[i] + 0.06) this.dug[i] = 1; // the spade firms the sides, so they stand
      if (p <= 0.02) return; M[i] = Math.max(M[i], 0.55);
      const to = Math.max(base[i] - depth.now * p, B[i] - most * p);
      if (to < H[i]) { H[i] = to; if (this.Z[i] > to) this.Z[i] = to; this.grow.delete(i); if (this.cov[i]) { this.gone[i] = 1; this.under[i] = Math.min(this.under[i], to); } }
      if (H[i] < B[i] + 0.06) this.dug[i] = 1;
    });
  }
  pile(x, z, r, amt) {
    this.each(x, z, r, (i, dx, dz) => {
      const q = Math.hypot(dx, dz) / r; if (q >= 1) return;
      const dh = amt * (1 - q * q); const wet = this.W[i] > 0.01 || this.M[i] > 0.9; this.H[i] += dh; if (this.cov[i]) this.under[i] += dh; this.dug[i] = wet || this.dug[i] === 2 ? 2 : 0; this.W[i] = Math.max(0, this.W[i] - dh); // sand takes the water's place
      this.C[i] += ((wet ? 0.6 : 0.3) - this.C[i]) * Math.min(1, dh * 8); this.M[i] += (0.5 - this.M[i]) * Math.min(1, dh * 8);
    });
  }
  pat(x, z, r, k) {
    const { H, N, C, M, Q, Z } = this, out = []; let firm = 0;
    this.each(x, z, r, (i, dx, dz) => {
      const q = Math.hypot(dx, dz) / r; if (q >= 1) return;
      const av = (H[i - 1] + H[i + 1] + H[i - N] + H[i + N] + H[i - 2] + H[i + 2] + H[i - 2 * N] + H[i + 2 * N]) / 8;
      if (Q[i] >= HOLD && H[i] - Z[i] < 0.03) { // watered sand is packed hard and keeps its shape; only small bumps are smoothed, and only until it is hard
        if (Q[i] >= 0.95) return; Q[i] = Math.min(1, Q[i] + k * 0.6 * (1.1 - q)); if (Q[i] >= 0.95) { Q[i] = 1; firm++; } M[i] = Math.max(M[i], 0.62);
        if (Math.abs(av - H[i]) < 0.04) out.push(i, H[i] + (av - H[i]) * k * 0.5 * (1 - q * q)); Z[i] = 99; return; // 99: up to its top, set below
      }
      out.push(i, H[i] + (av - H[i]) * k * (1 - q * q)); C[i] += (0.85 - C[i]) * k * 0.35 * (M[i] > 0.2 ? 1 : 0.2);
    });
    for (let j = 0; j < out.length; j += 2) H[out[j]] = out[j + 1];
    this.each(x, z, r, i => { if (Z[i] > H[i]) Z[i] = H[i]; }); return firm;
  }
  firmRows() { const { N, R, Q, firmRow } = this; firmRow.fill(0); for (let z = 1; z < R - 1; z++) for (let i = z * N, e = i + N; i < e; i++) if (Q[i] > 0) { firmRow[z - 1] = firmRow[z] = firmRow[z + 1] = 1; break; } }
  wet(x, z, r, k) { // returns how many cells it has made stand
    const { H, Q, Z } = this; let held = 0; for (let j = Math.max(0, Math.floor((z - r - this.z0) / this.d) - 1), e = Math.min(this.R - 1, Math.ceil((z + r - this.z0) / this.d) + 1); j <= e; j++) this.firmRow[j] = 1;
    this.each(x, z, r, (i, dx, dz) => {
      const q = Math.hypot(dx, dz) / r; if (q >= 1) return;
      this.M[i] += (0.92 - this.M[i]) * k * (1 - q); if (this.C[i] < 0.95) this.C[i] += (0.95 - this.C[i]) * k * 0.3;
      if (Q[i] < 0.6) { const was = Q[i]; Q[i] = Math.min(0.6, was + k * 0.7 * (1.15 - q)); if (was < HOLD && Q[i] >= HOLD) held++; } if (Q[i] >= HOLD) Z[i] = H[i];
    });
    return held;
  }
  along(ax, az, bx, bz, w, more, fn) { // cells beside one straight stretch: fn(index, distance across as a share of w, distance along, the same kept within the stretch, whether past an end)
    const len = Math.hypot(bx - ax, bz - az), nx = len ? (bx - ax) / len : 1, nz = len ? (bz - az) / len : 0;
    this.each((ax + bx) / 2, (az + bz) / 2, len / 2 + w + more, (i, dx, dz) => {
      const px = dx + (bx - ax) / 2, pz = dz + (bz - az) / 2, t0 = px * nx + pz * nz, t = clamp(t0, 0, len);
      const q = Math.hypot(px - nx * t, pz - nz * t) / w; if (q <= 1 + more / w) fn(i, q, t0, t, t0 < -0.001 || t0 > len + 0.001);
    });
  }
  // One stretch of wall, set to rise out of the sand. s0 is the length already drawn; w0 sets the spacing of teeth and posts, so a thick wall keeps it
  wall(ax, az, bx, bz, s0, top, w, h, style = 0, w0 = w, firm = 1) {
    this.firm = firm;
    this.along(ax, az, bx, bz, w, 0, (i, q, t0, t, cap) => {
      const y = top + h * wallShape(style, q, s0 + (style > 2 ? t0 : t), w0, cap);
      if (y > this.H[i] && y > (this.grow.get(i) ?? -99)) this.grow.set(i, y);
    });
  }
  tower(x, z, r, h, kind, style = 0, firm = 1) {
    const o = this.adopt({ type: 'tower', x, z, r, h, kind, style, firm, g: this.height(x, z) }, this.H); this.raise(o, true);
    return { x, z, r, h, kind, style, g: o.g, peak: o.peak, id: o.id };
  }
  // ---- Objects: what was built stays known, so that it can be picked and reshaped
  outline(o) { // the cells an object reaches and the height it gives each; -99 in the strip around its foot
    const { buf } = this, cells = [], put = (i, y) => { if (buf[i] === -1000) { cells.push(i); buf[i] = -99; } if (y > buf[i]) buf[i] = y; };
    if (o.type === 'tower') { const far = o.r * 1.25 + 0.3; this.each(o.x, o.z, far, (i, dx, dz) => { const f = towerShape(o.kind, o.style, dx / o.r, dz / o.r); if (f >= 0) put(i, o.g + f * o.h); else if (dx * dx + dz * dz < far * far) put(i, -99); }); }
    else for (const [ax, az, bx, bz, s0] of o.segs) this.along(ax, az, bx, bz, o.w, 0.35, (i, q, t0, t, cap) => put(i, q > 1 ? -99 : o.base + o.h + o.h * wallShape(o.style, q, s0 + (o.style > 2 ? t0 : t), o.w0, cap)));
    const ys = new Float32Array(cells.length); let top = -99, lo = Infinity, hi = -1; cells.forEach((i, k) => { ys[k] = buf[i]; buf[i] = -1000; if (ys[k] > top) top = ys[k]; if (i < lo) lo = i; if (i > hi) hi = i; });
    return { cells: Int32Array.from(cells), ys, lo, hi, peak: top - (o.type === 'tower' ? o.g : o.base) };
  }
  adopt(o, ground) { // take note of an object standing, or about to stand, on this ground
    const { own, cov, under, gone } = this, id = o.id = this.nextId++; Object.assign(o, this.outline(o));
    o.cells.forEach((i, k) => { if (!cov[i]++) { under[i] = ground[i]; gone[i] = 0; } if (o.ys[k] > ground[i]) { own[i] = id; gone[i] = 0; } });
    this.objs.set(id, o); return o;
  }
  raise(o, over) { // bring the sand up to an object's shape; `over` lets the finish run onto what stands beside it
    const { N, H, C, M, own, awake } = this, wall = o.type === 'wall';
    o.cells.forEach((i, k) => { const y = o.ys[k]; if (y < -50) return;
      if (y > H[i]) { H[i] = y; own[i] = o.id; } else if (!over && own[i] !== o.id) return;
      this.dug[i] = 0; C[i] = o.firm; M[i] = wall ? Math.max(M[i], 0.58) : 0.64; this.grow.delete(i); });
    for (let z = Math.floor(o.lo / N); z <= Math.floor(o.hi / N); z++) awake[z] = 20;
    if (wall) return;
    const { x, z, r } = o, square = squareTower(o.kind, o.style);
    for (let k = 0; k < 3; k++) { // slip the bucket marks smooth down the sides
      const out = [];
      this.each(x, z, r * 1.25, (i, dx, dz) => {
        const q = square ? Math.max(Math.abs(dx), Math.abs(dz)) / (r * 0.9) : Math.hypot(dx, dz) / r; if (q < 0.9 || q > 1.2 || !(over || !own[i] || own[i] === o.id)) return;
        out.push(i, H[i] * 0.4 + (H[i - 1] + H[i + 1] + H[i - N] + H[i + N]) * 0.15);
      });
      for (let j = 0; j < out.length; j += 2) { H[out[j]] = out[j + 1]; C[out[j]] = Math.max(C[out[j]], 0.95 * o.firm); }
    }
  }
  // Change the size of object `id`. `s` is the snapshot from when this change began and `last` the cells the previous
  // try touched, so that a bar can be dragged back and forth without wearing anything down. Returns the cells touched
  reshape(id, change, s, last) {
    const { N, H, M, C, W, Q, Z, own, cov, under, gone, dug, awake } = this, o0 = s.objs.get(id), o = { ...o0, ...change }, mark = this.mark || (this.mark = new Uint8Array(H.length)), all = [];
    Object.assign(o, this.outline(o));
    for (const list of [last, o0.cells, o.cells]) for (const i of list) if (!mark[i]) { mark[i] = 1; all.push(i); }
    const old = Float32Array.from(all, i => H[i]); let n = 0, firm = 0; if (s.Q) for (const i of o0.cells) if (s.own[i] === id) { n++; if (s.Q[i] >= HOLD && s.H[i] - s.Z[i] < 0.03) firm += s.Q[i]; } firm = firm > n * 0.35 ? (firm > n * 0.75 ? 1 : 0.6) : 0; // what was made firm is firm in its new size too
    for (const i of all) { Q[i] = s.Q ? s.Q[i] : 0; Z[i] = s.Q ? s.Z[i] : 0; H[i] = s.H[i]; M[i] = s.M[i]; C[i] = s.C[i]; dug[i] = s.D[i]; own[i] = s.own[i]; cov[i] = s.cov[i]; under[i] = s.under[i]; gone[i] = s.gone[i]; }
    for (const i of o0.cells) { // take the old shape away, down to the ground beneath it
      cov[i]--; if (own[i] && own[i] !== id) continue;
      this.grow.delete(i); if (own[i]) { own[i] = 0; mark[i] = 2; C[i] = 0.3; } if (H[i] > under[i]) H[i] = under[i];
    }
    for (const p of this.objs.values()) if (p.id !== id && p.hi >= o0.lo && p.lo <= o0.hi) p.cells.forEach((i, k) => { if (mark[i] === 2 && p.ys[k] > H[i]) { H[i] = p.ys[k]; own[i] = p.id; C[i] = p.firm; } }); // whatever else it had covered
    for (const i of o.cells) if (!cov[i]++) under[i] = H[i];
    this.raise(o, false);
    for (const i of o0.cells) if (gone[i]) { if (cov[i]) H[i] = Math.min(H[i], s.H[i]); else gone[i] = 0; } // what the spade took out stays out
    if (firm) for (const i of o.cells) if (own[i] === id) { Q[i] = Math.max(Q[i], firm); Z[i] = H[i]; } for (const i of all) if (Z[i] > H[i]) Z[i] = H[i]; if (firm) this.firmRows();
    all.forEach((i, k) => { mark[i] = 0; awake[i / N | 0] = 20; if (H[i] > old[k]) W[i] = Math.max(0, W[i] - (H[i] - old[k])); });
    this.objs.set(id, o); return all;
  }
  // ---- Holes bored into the sand, wherever the pointer is. The grid keeps only one height per cell, so the sand stays whole
  // there; a hole is a solid taken out of it, which the shaders leave open and the water runs through.
  // h: x y z the middle of its opening (in a wall, x z lie on the wall's middle line), nx nz the way it runs, lean how its floor
  // falls on the way, shape (0 arch, 1 square, 2 circle), size, depth, wall (the wall or tower it is in, or 0).
  // Returns it with its measures, or null where the sand is too low for it
  bore(h) {
    const { tune, H, B } = this, o = this.objs.get(h.wall), w = h.across && o ? o.w : 0; if (h.across && !w) return null; const lean = h.lean || 0;
    const at = (t, v = 0) => [h.x + h.nx * t - h.nz * v, h.z + h.nz * t + h.nx * v], sand = (t, v = 0) => this.sample(H, ...at(t, v)); let half = tune.hole_wide * h.size / 2, high = tune.hole_high * h.size, floor = h.y - high / 2, slope = lean, gate = false;
    if (w) { // across a wall: on the ground when pointed at low down, or as high as is pointed at, with sand left over it
      const foot = t => { const i = this.idx(...at(t)); return (this.cov[i] ? this.under[i] : H[i]) + 0.012; }, g0 = foot(-w - 0.35), g1 = foot(w + 0.35), gm = (g0 + g1) / 2; let top = Infinity;
      for (const t of [-0.3, 0, 0.3]) for (const v of [-0.8, -0.4, 0, 0.4, 0.8]) top = Math.min(top, sand(t * w, v * half)); high = Math.min(high, top - 0.06 - gm); if (high < 0.13) return null;
      floor = Math.min(floor, top - 0.06 - high); if (floor - gm < 0.12) { gate = true; floor = gm; slope = (g1 - g0) / (2 * w + 0.7); }
    } else if (!lean) { // level into a slope: under the top of it and over the ground before it
      let top = Infinity, low = Infinity; for (const v of [-0.8, -0.4, 0, 0.4, 0.8]) { let m = -99; for (let t = 0; t < 1.4; t += 0.07) m = Math.max(m, sand(t, v * half)); top = Math.min(top, m); } for (let t = 0; t > -0.9; t -= 0.05) low = Math.min(low, sand(t));
      floor = Math.max(Math.min(floor, top - 0.05 - high), low + 0.012); high = Math.min(high, top - 0.05 - floor); if (high < 0.13) return null;
    }
    if (lean > 0) { let low = Infinity; for (let t = 0; t > -0.9; t -= 0.05) low = Math.min(low, sand(t)); floor = Math.max(floor, low + 0.012); } // rising: it starts over the ground before it
    if (h.shape === 2) half = high / 2; const at0 = t => floor + slope * t, over = t => Math.max(sand(t), sand(t, half * 0.9), sand(t, -half * 0.9)) - at0(t);
    // Along its way: the face of the sand, the lip where sand closes over it, where it comes out again, and where its floor is clear of the sand
    let face = 0; if (sand(0) - at0(0) > high * 0.5) while (face > -2.6 && sand(face) - at0(face) > high * 0.5) face -= 0.02; else { while (face < 2.6 && sand(face) - at0(face) <= high * 0.5) face += 0.02; if (face >= 2.6) return null; }
    let lip = face; while (sand(lip) - at0(lip) < high + 0.012) if ((lip += 0.02) > face + 1.6) return null;
    let far = lip + tune.hole_long, exit = null; if (slope < -0.1) far = Math.min(far, (floor - Math.max(FLOOR, B[this.idx(h.x, h.z)] - 1.1)) / -slope); if (far < lip + tune.hole_start) return null;
    for (let t = lip + 0.06; t < far; t += 0.03) if (sand(t) - at0(t) < high - 0.02) { exit = t; break; } let out = far; if (exit !== null) { out = exit; while (out < exit + (gate ? 0.4 : 0.8) && over(out) > 0.01) out += 0.03; out += 0.05; }
    let t0 = face; while (t0 > face - (gate ? 0.35 : 0.9) && over(t0) > 0.01) t0 -= 0.03; t0 -= 0.06;
    const long = out - lip; let depth = clamp(h.depth, tune.hole_start, long); if (exit !== null && lip + depth > exit - 0.08) depth = long; const t1 = lip + depth, tm = (t0 + t1) / 2, [cx, cz] = at(tm), reach = Math.hypot(half, (t1 - t0) / 2), cells = [], floors = [], ring = [], beside = new Map();
    this.each(cx, cz, reach + 0.2, (i, dx, dz) => { const t = dx * h.nx + dz * h.nz + tm, v = Math.abs(dz * h.nx - dx * h.nz); if (v <= half && t >= t0 && t <= t1) { cells.push(i); floors.push(at0(t) + (h.shape === 2 ? half * (1 - Math.sqrt(Math.max(0, 1 - v * v / half / half))) : 0)); } else if (v <= half + 0.16 && t >= t0 - 0.16 && t <= t1 + 0.16) { ring.push(i); beside.set(i, at0(t)); } });
    return { ...h, half, high, floor, slope, gate, face, lip, exit, long, depth, t0, t1, through: exit !== null && depth === long, ry: h.shape === 0 ? Math.min(half, high * 0.6) : h.shape === 2 ? -half : 0, cx, cz, reach, cells: Int32Array.from(cells), floors: Float32Array.from(floors), ring, beside, within: new Map(cells.map((i, k) => [i, floors[k]])) };
  }
  steep(x, z) { // which way the sand climbs here, and how steeply, evened out over a hand's breadth
    let a = 0, b = 0; for (const k of [-0.14, 0, 0.14]) { a += this.sample(this.H, x + 0.15, z + k) - this.sample(this.H, x - 0.15, z + k); b += this.sample(this.H, x + k, z + 0.15) - this.sample(this.H, x + k, z - 0.15); } const g = Math.hypot(a, b) / 0.9; return [a / 0.9 / (g || 1), b / 0.9 / (g || 1), g];
  }
  setHoles(list) { this.holes = list; this.layers = [...list].sort((a, b) => b.floor - a.floor); this.holeRow.fill(0); for (const h of list) { for (const i of h.cells) this.holeRow[i / this.N | 0] = 1; for (const i of h.ring) this.holeRow[i / this.N | 0] = 1; } }
  clash(h) { // a hole it would run into. One may lie over another, as long as there is sand between them, up to four deep
    let deep = 0; for (const o of this.holes) if (o.id !== h.id) { let met = false; for (const [i, f] of h.within) { const g = o.within.get(i) ?? o.beside.get(i); if (g === undefined) continue; met = true; if (f < g + o.high + 0.05 && g < f + h.high + 0.05) return o; } if (met && ++deep > 3) return o; } return null;
  }
  inHole(x, y, z, more = 0.03) { // the hole whose opening this point lies in
    for (const h of this.holes) { const dx = x - h.x, dz = z - h.z, t = dx * h.nx + dz * h.nz, v = Math.abs(dz * h.nx - dx * h.nz), u = y - h.floor - h.slope * t, e = h.ry < 0 ? u - h.half : u - h.high + h.ry; if (v < h.half + more && t > h.t0 && t < h.t1 + more && u > -more && u < h.high + more && !(h.ry && (e > 0 || h.ry < 0) && Math.hypot(v / (h.half + more), e / (Math.abs(h.ry) + more)) > 1)) return h; } return null;
  }
  wallAt(id, x, z) { // the nearest place on a wall's middle line, and the direction across it there
    const { segs } = this.objs.get(id); let b = Infinity, k = 0, p = null;
    segs.forEach(([ax, az, bx, bz], i) => { const lx = bx - ax, lz = bz - az, l = lx * lx + lz * lz, t = l ? clamp(((x - ax) * lx + (z - az) * lz) / l, 0, 1) : 0, qx = ax + lx * t, qz = az + lz * t, d = Math.hypot(x - qx, z - qz); if (d < b) { b = d; k = i; p = [qx, qz]; } });
    let a = p, c = p; for (let i = k; i >= 0 && Math.hypot(a[0] - p[0], a[1] - p[1]) < 0.35; i--) a = [segs[i][0], segs[i][1]]; for (let i = k; i < segs.length && Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.35; i++) c = [segs[i][2], segs[i][3]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return { x: p[0], z: p[1], nx: l ? -(c[1] - a[1]) / l : 0, nz: l ? (c[0] - a[0]) / l : 1 };
  }
  caved(h) { const end = h.exit !== null && h.exit < h.t1 ? h.exit : h.t1; for (let k = 0; k < 7; k++) for (const v of [-0.5, 0, 0.5]) { const t = h.lip + (end - h.lip) * k / 6; if (this.sample(this.H, h.x + h.nx * t - h.nz * v * h.half, h.z + h.nz * t + h.nx * v * h.half) > h.floor + h.slope * t + h.high * 0.6) return false; } return true; } // the sand over it has gone
  release(id) { // it fell or was washed out: from now on it is only sand
    const o = this.objs.get(id); if (!o) return; for (const i of o.cells) { if (!--this.cov[i]) this.gone[i] = 0; if (this.own[i] === id) this.own[i] = 0; } this.objs.delete(id); this.setHoles(this.holes.filter(h => h.wall !== id));
  }
  worn(o) { // has most of it lost more than half its height?
    let n = 0, up = 0; o.cells.forEach((i, k) => { const u = this.under[i]; if (this.own[i] !== o.id || o.ys[k] < u + 0.1) return; n++; if (this.H[i] > u + (o.ys[k] - u) * 0.5) up++; }); return n > 0 && up < n * 0.35;
  }
  near(x, z, b = 0.3) { let id = 0; this.each(x, z, b, (i, dx, dz) => { const l = Math.hypot(dx, dz); if (l < b && this.own[i]) { b = l; id = this.own[i]; } }); return id; } // the object under the pointer, or 0
  highest(x, z, r) { let m = -99; this.each(x, z, r, (i, dx, dz) => { if (dx * dx + dz * dz < r * r && this.H[i] > m) m = this.H[i]; }); return m; }
  snapshot() { return { H: this.H.slice(), M: this.M.slice(), C: this.C.slice(), D: this.dug.slice(), Q: this.firmRow.includes(1) ? this.Q.slice() : null, Z: this.firmRow.includes(1) ? this.Z.slice() : null, G: new Map(this.grow),
    own: this.own.slice(), cov: this.cov.slice(), under: this.under.slice(), gone: this.gone.slice(), objs: new Map(this.objs), holes: this.holes }; }
  restore(s) {
    for (let i = 0; i < s.H.length; i++) if (s.H[i] > this.H[i]) this.W[i] = Math.max(0, this.W[i] - (s.H[i] - this.H[i])); // refilled sand takes the water's place
    this.H.set(s.H); this.M.set(s.M); this.C.set(s.C); this.dug.set(s.D); if (s.Q) { this.Q.set(s.Q); this.Z.set(s.Z); } else { this.Q.fill(0); this.Z.fill(0); } this.firmRows(); this.grow = new Map(s.G); this.awake.fill(20);
    this.own.set(s.own); this.cov.set(s.cov); this.under.set(s.under); this.gone.set(s.gone); this.objs = new Map(s.objs); this.setHoles(s.holes);
  }
  pack() { // height, water surface, moisture and foam for the shaders; returns the rows that were redone as [from, to, first column, end column]
    const { N, R, sz, H, W, M, tex, awake, wetRow, damp } = this, turn = this.turn = ((this.turn || 0) + 1) % 10, out = [], all = this.whole, far = this.farNew, fresh = this.fresh; this.farNew = false; this.fresh = 0; let from = -1, left = 0, right = N; let lo = this.hotLo ?? R, hi = this.hotHi ?? -1; if (this.whole) { lo = 0; hi = R - 1; } this.whole = false; // a new beach is sent whole
    let wl = this.wetLo ?? R, wh = this.wetHi ?? -1; // the rows whose moisture has changed enough to be seen
    for (let z = 0; z <= R; z++) {
      const on = z < R && (all || far && z < sz || awake[z] || wetRow[z] || wetRow[z + 1] || wetRow[z + 2] || damp[z] || this.holeRow[z] || z % 10 === turn);
      const some = on && !all && this.wade && z > sz + 3 && !awake[z] && !this.holeRow[z] && !(fresh >> (z >> 4) % 3 & 1) ? this.wade.all[z] : null; if (some && !some.length) { if (from >= 0) { out.push([from, z, left, right]); from = -1; } continue; } // open sea that has not moved this step
      const a = some ? Math.max(0, some[0] - 2) : 0, b = some ? Math.min(N, some[some.length - 1] + 2) : N; if (from >= 0 && (!on || (b - a === N) !== (right - left === N))) { out.push([from, z, left, right]); from = -1; }
      if (on && from < 0) { from = z; left = a; right = b; } else if (on) { left = Math.min(left, a); right = Math.max(right, b); }
      if (!on) continue; let hot = 0;
      if (!some) hot = packRow(z * N, 0, N, N, z > 0, z < R - 1, this); else for (let k = 0; k < some.length; k += 2) hot |= packRow(z * N, Math.max(0, some[k] - 2), Math.min(N, some[k + 1] + 2), N, z > 0, z < R - 1, this);
     if (hot) { if (z < lo) lo = z; if (z > hi) hi = z; }
     if (all || (z > sz + 60 ? (z + turn) % 2 === 0 : z % 10 === turn)) { let wet = 0; // half of the rows each time, and a tenth of the open sea floor, which is always wet
      const l = some || [0, N]; for (let k = 0; k < l.length; k += 2) for (let i = z * N + l[k], e = z * N + l[k + 1], p = i * 4 + 2; i < e; i++, p += 4) { const q = M[i] - tex[p]; if (q > 0.01 || q < -0.01) { tex[p] = M[i]; wet = 1; } }
      if (wet) { if (z < wl) wl = z; if (z > wh) wh = z; } }
    }
    for (const h of this.layers) { // the water seen in a hole lies on its floor (the lowest of those over each other); the sand around it takes that level so that the surface stays flat
      h.cells.forEach((i, k) => { if (H[i] > h.floors[k] + 0.05) tex[i * 4 + 1] = h.floors[k] + (W[i] > 0.0012 ? W[i] : -0.05); });
      for (const i of h.ring) if (W[i] <= 0.0012) { let v = -99; for (const j of [i - 1, i + 1, i - N, i + N, i - N - 1, i - N + 1, i + N - 1, i + N + 1]) if (h.within.has(j)) v = Math.max(v, tex[j * 4 + 1]); if (v > -50) tex[i * 4 + 1] = Math.min(v, H[i] - 0.004); }
    }
    this.hotLo = lo; this.hotHi = hi; this.wetLo = wl; this.wetHi = wh; return out;
  }
}
if (typeof module !== 'undefined') module.exports = { Sim, beach, towerShape, wallShape };
