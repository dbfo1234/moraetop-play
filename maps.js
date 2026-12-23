// PROTOTYPE - NOT FOR PRODUCTION
// The beaches to play on. Each map is data: the shape of its untouched ground, its colours, its clock, where the
// player starts and what stands on it. The sand, the water, the tools and the tide are the same on all of them.
'use strict';
const lift = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// How far inside a shape a point lies: positive inside, negative outside, 0 on its edge
const oval = (x, z, cx, cz, rx, rz, wob = 0, seed = 0) => { const dx = x - cx, dz = z - cz, q = Math.hypot(dx / rx, dz / rz), a = Math.atan2(dz, dx); const m = Math.min(rx, rz), far = q / Math.max(1e-6, Math.hypot(dx / rx / rx, dz / rz / rz)); return (1 - q) * (m + (far - m) * lift(0, 0.8, q)) + (Math.sin(a * 3 + seed) + Math.sin(a * 5 + seed * 2.3) * 0.6) * wob; };
const reach2 = (x, z, ax, az, ra, bx, bz, rb) => { const lx = bx - ax, lz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * lx + (z - az) * lz) / (lx * lx + lz * lz))); return ra + (rb - ra) * t - Math.hypot(x - ax - lx * t, z - az - lz * t); }; // a long shape from one round end to the other
const join = (a, b, k = 2) => { const h = Math.min(1, Math.max(0, 0.5 + (a - b) / (2 * k))); return b + (a - b) * h + k * h * (1 - h); }; // two shapes grown into one
// The height of the ground `s` inside the shore, where the shore is at sea level 0: it climbs and levels off at `top`, and outside it falls away to the sea floor
const rise = (s, top = 1.2, k = 0.13, floor = -7, from = 4, drop = 0.06) => s >= 0 ? top * (1 - Math.exp(-s * k / top)) : Math.max(floor, s * k * 0.85 - drop * Math.pow(Math.max(0, -s - from), 1.5));

// The grid of sand and water has one size and lies where the map puts it: `at` is its middle across, its seaward edge and the line where waves are born ([0, -16, -10] unless given).
// `bay` is for a beach with much open sea beside it: that sea only follows the swell, which dies away between these distances from where it is born.
// On a beach the sand to play with ends in a line of pebbles and grass; an island (`sea`) lies inside the grid as a whole, all of it sand.
// Colours are given as they should look on the screen. day, dusk, noon and night are the sky from the top down to the horizon
const CLEAR = { day: ['6ccaff', '9fe4ff', 'd2f9ff'], noon: ['6ccaff', '9fe4ff', 'd2f9ff'], dusk: ['f7a08e', 'ffc48a', 'ffe293'], night: ['24407a', '35629c', '5b92c0'] };
const LAGOON = { shal: '5cf0e8', deep: '1fdce8', far: '3a9fd2', soak: [1.5, 1.9, 6.8, 2.7], web: 0.55, lace: 1 };
const SAND = { dry: [1.0, 0.93, 0.80], damp: [0.93, 0.81, 0.62], soaked: [0.82, 0.68, 0.48], built: [0.96, 0.81, 0.55], ripple: 1 };
const BEACH_MAP = {
  id: 'dawn', name: '노을 해변', note: '처음 만든 해변',
  ground(x, z) { let h = Math.min(z, 43) * 0.06; if (z < -5) h -= 0.04 * Math.pow(-5 - z, 1.4); h += lift(43, 66, z) * (2.6 + Math.sin(x * 0.11) * 0.8 + Math.sin(x * 0.27 + 1) * 0.35); return Math.max(h, -7); },
  cam: { x: 0.4, z: 0.9, yaw: -0.38, pitch: 0.42, dist: 12.9 }, old: true,
};
const MAPS = [BEACH_MAP,
  { id: 'palm', name: '야자수 섬', note: '사방이 바다인 작은 섬', sea: true, start: 10, slow: [9, 16, 2], sun: [10, -0.75, 0.55],
    ground(x, z) { return Math.max(rise(oval(x, z, 0, 4.6, 16, 8.8, 0.35, 1), 1.15, 0.17, -7, 3.5, 0.12), rise(oval(x, z, 26.4, 10.6, 5.2, 2.8, 0.2, 2), 0.5, 0.14)); },
    green(x, z) { return oval(x, z, 0, 3.2, 8.6, 3.5, 0.25, 4); },
    cam: { x: -4.5, z: 8.6, yaw: 0.25, pitch: 0.42, dist: 13.5 }, view: { x: 1.2, z: 3.6, yaw: 0.03, pitch: 0.36, dist: 38, up: 1.8 }, sky: CLEAR, water: LAGOON, sand: SAND,
    palms: [[-7.2, 4.4, 5.2, 2.7], [-4.6, 2.9, 6.4, 2.5], [-1.9, 1.9, 7, 1.7], [0.2, 4.5, 5.2, 1.4], [1.1, 3.3, 5.8, 1.2], [3.4, 2.2, 6.2, 0.7], [4.9, 3.0, 6, 0.5], [7.6, 4.1, 5, 0.3]],
    bushes: [[-8, 3.4], [-7.4, 2.6], [-6, 5.4], [-5.2, 1.9], [-4, 2.2], [-2.4, 4.9], [-1.4, 5.2], [0.9, 4.9], [1.9, 5.2], [3, 5.2], [3.4, 1.4], [5.8, 1.7], [6.4, 5], [7.2, 5.3], [-6.4, 6.8]],
    rocks: [[-14.2, 12, 1.05], [-12.7, 12.9, 0.45], [11.8, -3.2, 1.0], [13.3, -2.5, 0.6]], boats: [[16.4, 16.6, 1, 0.12, '!ff9078']], hills: [[62, -300, 66, 27, 3], [-215, -290, 80, 26, 8]], clouds: 1 },
  { id: 'sunset', name: '노을 곶', note: '해가 바다로 지는 저녁', bay: [16, 30], start: 18.3, slow: [17.8, 19.45, 10], viewHour: 19.02, sun: [19, 0.1, -1],
    ground(x, z) { return rise(join(reach2(x, z, -50, 6, 13, 1.5, 3.4, 5.8), reach2(x, z, -60, 40, 28, 60, 40, 21.5), 7), 1.3, 0.14); },
    cam: { x: -1.2, z: 6.6, yaw: 0, pitch: 0.28, dist: 12 }, view: { x: 1.6, z: -1.5, yaw: 0, pitch: 0.15, dist: 20, up: 2.5 }, sunWide: 3.4, spread: 2.1, leaf: [0.62, 0.42, 0.46],
    tone: { day: ['f4d7c4', 'a98ea0'], dusk: ['e0aca6', 'aa7892'] }, sky: { ...CLEAR, day: ['ffb39a', 'ffd29a', 'fff0b4'], dusk: ['ffa395', 'ffc07c', 'ffe78f'] }, water: { ...LAGOON, duskShal: 'f3b9a2', duskDeep: 'e6a08e', duskFar: 'e2a27e', web: 0.3 }, sand: { dry: [0.98, 0.84, 0.80], damp: [0.88, 0.66, 0.60], soaked: [0.72, 0.48, 0.44], ripple: 0.4 },
    palms: [[-9.6, 1.4, 7.6, 0.1], [-7, 2.4, 6.9, 0.02]], bushes: [[-13.4, 4.4], [-14.6, 3.2], [-12.6, 6.4]], stars: [[-3.6, 6]], boats: [[8.6, -26, 1, 0.2, '!ff8468']], grove: 43.5, clouds: 2 },
  { id: 'huts', name: '물 위 오두막', note: '산호 바다 위 나무 다리', sea: true, at: [-7, -16, -10], start: 9.5, slow: [9, 16, 2], sun: [10, -0.8, 0.35],
    ground(x, z) { return Math.max(rise(oval(x, z, -22, 8.4, 15.5, 9.2, 0.4, 2), 1.2, 0.16, -1.75, 3.6, 0.25), rise(oval(x, z, 26, -26, 15, 3.4, 0.3, 1), 0.5, 0.12, -1.75, 60)) - 5.2 * lift(34, 62, Math.hypot(x * 0.8, z - 4)); },
    green(x, z) { return oval(x, z, -19.5, 5.4, 7.6, 4.4, 0.3, 3); },
    cam: { x: -9, z: 9.4, yaw: -0.35, pitch: 0.38, dist: 13 }, view: { x: 1.5, z: 3, yaw: 0, pitch: 0.36, dist: 31, up: 1.6 }, sky: CLEAR, water: { ...LAGOON, soak: [1.4, 2.4, 6.5, 2.6], web: 0.8 }, sand: SAND,
    palms: [[-17.8, 3.4, 7.6, 1.2], [-14.8, 4.8, 7, 0.4], [-20.4, 6.4, 6.4, 2.4], [-23, 3, 7, 2]], bushes: [[-13.4, 6.8], [-12.9, 4.2], [-15.4, 7.6], [-17.2, 8.4], [-14.4, 2.9], [-19.6, 9], [-21.6, 8.6]],
    path: [[-8.2, 6.2], [-3.4, 5.2], [2, 4.4], [8, 3.6], [14, 3.2], [20, 3.4], [27, 4.4]], huts: [[-0.6, 9.4, 0], [3.6, -1.6, 0], [12.4, 8, -0.1], [15.2, -1.8, 0.1]], hills: [[20, -330, 90, 18, 5]], clouds: 1 },
  { id: 'hammock', name: '해먹 해변', note: '그늘이 시원한 하얀 해변', start: 10.5, slow: [9, 16, 2], sun: [10.5, 0.8, 0.3],
    ground(x, z) { return rise(z + 1.6 + Math.sin(x * 0.13) * 0.5, 1.5, 0.085, -7, 7); },
    cam: { x: 0, z: 3.4, yaw: 0, pitch: 0.36, dist: 12.5 }, view: { x: 0.3, z: 0.8, yaw: 0, pitch: 0.15, dist: 17.5, up: 2.5 }, sky: { ...CLEAR, day: ['5cc0ff', '7cd6ff', 'd7ffff'], noon: ['5cc0ff', '7cd6ff', 'd7ffff'] }, water: { ...LAGOON, web: 0.3 }, sand: { ...SAND, dry: [1.0, 0.95, 0.81] },
    palms: [[-4.2, 2.2, 6.4, 1.9], [4.9, 2.4, 7.6, 0.3], [-10.6, 2.6, 6.4, 2.4], [10.4, 1.8, 5.4, 0.3], [-17, 4, 7, 1], [17.5, 3.4, 6.6, 2]], hammock: [-4.2, 2.2, 4.9, 2.4], rocks: [[11, -0.6, 1], [12.6, -0.2, 0.7]], stars: [[6.4, 4.6]], shells: [[1.6, 4.4]], hills: [[-42, -300, 46, 23, 9]], grove: 43.5, clouds: 1 },
  { id: 'castle', name: '모래성 해변', note: '커다란 모래성이 먼저 서 있어요', start: 9.5, slow: [9, 16, 2], sun: [9.5, -0.8, 0.6],
    ground(x, z) { return rise(z + 1.8 + Math.sin(x * 0.11 + 1) * 0.5, 1.5, 0.085, -7, 7); },
    cam: { x: 0.6, z: 4.4, yaw: 0.06, pitch: 0.34, dist: 11.5 }, view: { x: 1.7, z: 2.6, yaw: 0.05, pitch: 0.15, dist: 13.6, up: 1.35 }, sky: CLEAR, water: { ...LAGOON, web: 0.25 }, sand: { ...SAND, dry: [1.0, 0.92, 0.80] }, built: [0.96, 0.80, 0.52],
    fort: [0, 3.2], bucket: [5.7, 4.3], spade: [7.2, 3.9], stars: [[-5, 5.7]], shells: [[-3.9, 6.2], [3.3, 6.3]], palms: [[-9.4, 5.6, 6.6, 0.1], [12, 2.6, 6.4, 1.2]], hills: [[60, -320, 88, 24, 2]], grove: 43.5, clouds: 1 },
  { id: 'atoll', name: '고리 산호섬', note: '섬이 둥글게 감싼 안쪽 바다', sea: true, start: 11, slow: [9, 16, 2], sun: [11, -0.6, -0.7],
    ground(x, z) { const dx = x + 0.3, dz = z - 6.4, a = Math.atan2(dz, dx), r = Math.hypot(dx / 17.4, dz / 11.6), wide = 2.6 + 0.7 * Math.sin(a * 2 + 2.6) + 0.4 * Math.sin(a * 3), cut = lift(0.36, 0.05, Math.abs(a - 0.80)), s = wide - Math.abs(r - 1) * 12.8 - cut * 4.2;
      return Math.max(rise(s, 1.0, 0.27, r < 1 ? -1.75 : -7, 2.2, 0.11), rise(oval(x, z, 3.4, 3.2, 2.5, 1.9, 0.1, 1), 0.8, 0.27, -1.75, 60) - (r > 1 ? 9 : 0)); },
    green(x, z) { const dx = x + 0.3, dz = z - 6.4, a = Math.atan2(dz, dx), r = Math.hypot(dx / 17.4, dz / 11.6), on = Math.max(lift(0.5, 0.15, Math.abs(Math.abs(a - 2.9) > Math.PI ? 2 * Math.PI - Math.abs(a - 2.9) : a - 2.9) - 0.4), lift(0.5, 0.15, Math.abs(a + 0.62) - 0.42)); return (on * 2.1 - Math.abs(r - 1.02) * 12.8); },
    cam: { x: -3, z: 17.6, yaw: 0.2, pitch: 0.46, dist: 13.5 }, view: { x: 0.4, z: 6.8, yaw: 0.02, pitch: 1.0, dist: 44 }, sky: CLEAR, water: { ...LAGOON, deep: '3fe0e8', far: '30a4d6', soak: [1.5, 1.9, 6.2, 2.7], web: 0.5 }, sand: { ...SAND, dry: [1.0, 0.95, 0.83] },
    ring: 46, palms: [[3.4, 3, 3.6, 0.6], [-8.4, -4.6, 4, 1.4], [-11.6, -3.4, 4.2, 2]], canoes: [[8.8, 7.8, 0.9, 1], [-22.4, 18.6, 2.3, 1]], clouds: 1 },
  { id: 'cove', name: '바위 절벽 만', note: '높은 절벽이 바람을 막아 줘요', start: 10, slow: [9, 16, 2], sun: [10, 0.45, 0.7],
    ground(x, z) { const w = lift(9, 21, Math.abs(x + 1)) * 13; return Math.max(rise(z - 1.6 + w + Math.sin(x * 0.2) * 0.4, 1.5, 0.11, -7, 6), -7); },
    cam: { x: 1.4, z: 6.6, yaw: 0.05, pitch: 0.36, dist: 12.5 }, view: { x: 1, z: -2, yaw: 0.02, pitch: 0.17, dist: 21, up: 3.4 }, sky: { ...CLEAR, day: ['5fc2ff', '7dd4ff', 'dbffff'], noon: ['5fc2ff', '7dd4ff', 'dbffff'] }, water: { ...LAGOON, shal: '9cebdc', deep: '57d0d6', far: '4aa6c4', web: 0.3 }, sand: SAND,
    cliffs: [[-24.5, -8, 8.6, 21, 1], [27, -10, 9.5, 16.5, 2], [-43.5, 10, 9, 23, 3], [45, 8, 10, 20, 4], [-10.5, -44, 5, 12.5, 5], [2.5, -37, 5.4, 17.5, 6], [25, -46, 7.5, 15, 7]], canoes: [[2.6, -4.6, 0.2, 1.5]], palms: [[8.0, 4.4, 5.6, 2.8], [10.2, 4.8, 6, 1.9]], rocks: [[-10, 8.4, 0.9], [-11.4, 8, 0.6]], bushes: [[-17, 2], [-19, 5], [18, 3], [20, 6]], grove: 43.5, clouds: 1 },
  { id: 'resort', name: '파라솔 휴양지', note: '파라솔과 비치볼이 있는 바닷가', start: 10, slow: [9, 16, 2], sun: [10, -0.8, 0.35],
    ground(x, z) { return rise(z + 1.8 + Math.sin(x * 0.1 + 2) * 0.6, 1.5, 0.085, -7, 7); },
    cam: { x: 3.4, z: 3.8, yaw: 0.12, pitch: 0.38, dist: 12.5 }, view: { x: 2.2, z: 1.2, yaw: 0.02, pitch: 0.22, dist: 16.5, up: 1.9 }, sky: CLEAR, water: { ...LAGOON, web: 0.4 }, sand: { ...SAND, dry: [1.0, 0.94, 0.85] },
    parasol: [-1.2, 1.9], beds: [[-3.4, 3.4, 0.5], [0.2, 4, 0.5]], ball: [6.2, 3.6], stars: [[4.4, 6]], boats: [[13, -19, 1.05, 0.12, '!ff9078']], palms: [[-9, 5.4, 6.6, 0.1], [13.4, 3.4, 6.4, 1]], hills: [[2, -320, 74, 23, 6]], grove: 43.5, clouds: 1 },
  { id: 'night', name: '달빛 해변', note: '파도가 푸르게 빛나는 밤', start: 20.4, slow: [20.3, 24, 5], sun: [20.5, -0.17, -1, 1],
    ground(x, z) { return Math.max(rise(z + 1.4 - x * 0.05 + Math.sin(x * 0.12) * 0.5, 1.5, 0.085, -7, 7), rise(oval(x, z, 15.5, -27, 7, 3.2, 0.15, 1), 0.8, 0.16)); },
    cam: { x: 0.6, z: 3.4, yaw: 0.04, pitch: 0.36, dist: 12 }, view: { x: 1.8, z: 0, yaw: 0, pitch: 0.15, dist: 15.5, up: 2.3 }, sky: CLEAR, water: { ...LAGOON, web: 0.3, nightShal: '3a6a98', nightDeep: '305d8e', nightFar: '3a6694', glow: '5ff0ea' }, sand: { ...SAND, ripple: 0.45 }, moon: 3.0, viewHour: 20.42, tone: { night: ['7389b4', '3a4f86'] },
    lamps: [[-1.6, 4.4, 1], [1.8, 3.9, 0.85]], stars: [[4.4, 5.2]], palms: [[14.8, -27, 7.2, 1.9], [16.3, -27, 7, 1.2], [10.8, 5, 7.8, 2.75], [-14, 4, 7, 0.4]], boats: [[-5.4, -11.5, 0.9, 0.1, '!ffa48c']], grove: 43.5, clouds: 3 },
  { id: 'pink', name: '분홍 모래길', note: '바다를 가르는 구불구불한 모래길', sea: true, at: [0, -26, -20], start: 7.8, slow: [7.2, 10, 6], sun: [8, 0.7, 0.4],
    ground(x, z) { const c = 4 * Math.sin((z - 1) * 0.23) + 0.4, bar = 3.5 + lift(6, 26, z) * 1.8 - Math.abs(x - c) * 0.9 - Math.max(0, z - 22.5); return Math.max(rise(z > -14 ? bar : bar - (-14 - z), 1.35, 0.25, -7, 2.4, 0.2), rise(oval(x, z, -1.6, -13.5, 14, 4.8, 0.3, 2), 1.2, 0.18)); },
    green(x, z) { return oval(x, z, -1.6, -14.4, 6.6, 1.7, 0.2, 1); },
    cam: { x: 0.8, z: 9.6, yaw: 0.02, pitch: 0.36, dist: 13 }, view: { x: 2.2, z: 3, yaw: 0, pitch: 0.25, dist: 26, up: 1.6 }, pastel: true, spread: 3.2, tone: { day: ['fbe9ea', 'c3a9c6'], dusk: ['f6d2d6', 'bb9cbd'] },
    sky: { ...CLEAR, day: ['ffc4e2', 'ffdedd', 'fff1d8'], noon: ['ffc4e2', 'ffdedd', 'fff1d8'], dusk: ['ffb4dc', 'ffcfd2', 'ffe9c8'] }, water: { shal: 'c9e9ec', deep: '96dcea', far: 'b4cce4', duskShal: 'd8dfe6', duskDeep: 'a3d6e6', duskFar: 'bfc8e0', soak: [1.6, 1.4, 6, 2.8], web: 0.6, lace: 1.25, vivid: 0.3 }, sand: { dry: [1.0, 0.86, 0.86], damp: [0.96, 0.72, 0.70], soaked: [0.86, 0.58, 0.56], built: [0.97, 0.70, 0.64], ripple: 0.7 },
    palms: [[-5.6, -13.8, 6, 1.9], [-2.2, -14.6, 6.6, 1.5], [1, -14, 6.2, 1.1], [3, -14.4, 5.4, 0.6]], bushes: [[-7, -14], [-5, -14.6], [-3.6, -13.4], [-0.6, -14.8], [0.4, -13.4], [2, -14.8], [4.6, -14], [-6, -13.2]], boats: [[14, -1.4, 1.05, 0.12, '!ffb9bd']], clouds: 4 },
];
let MAP = MAPS[0];
const mapOf = id => MAPS.find(m => m.id === id);
if (typeof module !== 'undefined') Object.assign(globalThis, { MAPS, mapOf, beachMap: () => MAP, useMap(m) { MAP = m; } });
