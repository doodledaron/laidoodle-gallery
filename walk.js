// WHERE YOU CAN WALK. Metres, seen from above: x runs along the room, z runs from the long-paper wall (-) to the window wall (+).
const BODY = .4;                                          // how close you can get to a wall
const room = { x0: -12.5 + BODY, x1: 12.5 - BODY, z0: -4.7 + BODY, z1: 4.7 - BODY };
// Things in the way, in metres: [centre x, centre z, width, depth]. You stay ROUND away from them.
const ROUND = .28;
const things = [
  [7.98, 4.02, .34, .34],                                              // the yellow floor sign (sign.js)
  [-1.75, -.25, .18, 4.6],                                             // partition
  [5.35, -4.14, 11.12, .98],                                            // the long low table with the newest paper (scroll.js)
  [4, -.45, 6.75, 2.05], [.35, 1.1, .24, .24], [.35, -2, .24, .24], [8.4, -2, .24, .24],   // long table with its seats, lamps
  [3.1, 3.82, 4.5, 1.86], [5.85, 3.78, .12, 1.8],                      // the drinks bar with its work bench, the slatted screen at its end
  [-8.2, 3.35, .12, 1.45], [-10.65, 2, .4, .6],                      // the screen by the resting corner, someone's stretched legs
  [-12.2, -1.6, .6, 3.4], [-11.9, 1.5, .24, .24],                       // window seat, lamp
  [-12.33, 3.45, .34, 1.32], [-10.3, 3.2, 1.5, 1.5], [-8.1, 4.3, .5, .5], [-4.9, 4.47, 5, .46],   // books, round table, plant, low ledge
  ...[[235, 150], [330, 235], [225, 330], [330, 420], [560, 205], [715, 235], [590, 365], [735, 430]].map(([x, y]) => [-1.75 + (x / 100 - 8.6) * 1.25, (y / 100 - 3.75) * 1.25, .5, .5]),   // art stands, from the Figma plan, spread out by a quarter
];
export const solids = things.map(([x, z, w, d]) => ({ x0: x - w / 2 - ROUND, x1: x + w / 2 + ROUND, z0: z - d / 2 - ROUND, z1: z + d / 2 + ROUND }));

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const inside = (p, s) => p.x > s.x0 + 1e-6 && p.x < s.x1 - 1e-6 && p.z > s.z0 + 1e-6 && p.z < s.z1 - 1e-6;
export const standable = p => p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1 && !solids.some(s => inside(p, s));
// every 10 cm square you can really walk to from the door, so a tap never sends you into a closed-off gap
export const START = { x: 9.6, z: 2.8 };
const cell = p => Math.round(p.x * 10) + ',' + Math.round(p.z * 10), reach = new Set();
for (const todo = [START]; todo.length;) {
  const p = todo.pop(), k = cell(p); if (reach.has(k) || !standable(p)) continue; reach.add(k);
  for (const [dx, dz] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]]) todo.push({ x: Math.round((p.x + dx) * 10) / 10, z: Math.round((p.z + dz) * 10) / 10 });
}
/** Moves p to a spot you can stand on. was: where you stood before, to slide along things instead of stopping. */
export function keepInside(p, was) {
  p.x = clamp(p.x, room.x0, room.x1); p.z = clamp(p.z, room.z0, room.z1);
  if (standable(p) && (was || reach.has(cell(p)))) return p;
  if (was) {
    if (standable({ x: p.x, z: was.z })) p.z = was.z; else if (standable({ x: was.x, z: p.z })) p.x = was.x; else { p.x = was.x; p.z = was.z; }
    return p;
  }
  for (let r = .05; r < 4; r += .05) for (let i = 0; i < 24; i++) {     // nearest free spot
    const q = { x: p.x + r * Math.cos(i * Math.PI / 12), z: p.z + r * Math.sin(i * Math.PI / 12) };
    if (standable(q) && reach.has(cell(q))) { p.x = q.x; p.z = q.z; return p; }
  }
  return p;
}
function blocked(a, b, s) {                                // does the straight line a-b pass through box s?
  let t0 = 0, t1 = 1;
  for (const k of ['x', 'z']) {
    const d = b[k] - a[k], lo = s[k + '0'] + .001, hi = s[k + '1'] - .001;
    if (Math.abs(d) < 1e-9) { if (a[k] <= lo || a[k] >= hi) return false; continue; }
    const u = (lo - a[k]) / d, v = (hi - a[k]) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t0 < t1;
}
const free = (a, b) => !solids.some(s => blocked(a, b, s));
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Shortest way from a to b that goes round things: a list of points to walk to. */
export function route(a, b) {
  const pts = [a, b, ...solids.flatMap(s => [s.x0, s.x1].flatMap(x => [s.z0, s.z1].map(z => ({ x, z }))))
    .filter(standable)];
  const cost = pts.map(() => Infinity), from = [], todo = new Set(pts.keys()); cost[0] = 0;
  while (todo.size) {
    const i = [...todo].reduce((m, k) => cost[k] < cost[m] ? k : m); todo.delete(i);
    if (i === 1 || cost[i] === Infinity) break;
    for (const j of todo) { const c = cost[i] + gap(pts[i], pts[j]); if (c < cost[j] && free(pts[i], pts[j])) { cost[j] = c; from[j] = i; } }
  }
  if (cost[1] === Infinity) return [];
  const path = []; for (let i = 1; i; i = from[i]) path.unshift({ x: pts[i].x, z: pts[i].z });
  return path;
}

/** How much of the way (0 to 1) the camera can go from p along d before it meets a wall, the ceiling or the partition. */
export function clearView(p, d) {
  let t = 1;
  for (const [k, lo, hi] of [['x', -12.3, 12.1], ['y', .25, 3.0], ['z', -4.5, 4.5]]) { if (d[k] > 1e-6) t = Math.min(t, (hi - p[k]) / d[k]); if (d[k] < -1e-6) t = Math.min(t, (lo - p[k]) / d[k]); }
  for (const box of SCREENS) {
    let a = 0, b = t, miss = false;
    for (const [k, lo, hi] of box) {
      if (Math.abs(d[k]) < 1e-6) { if (p[k] < lo || p[k] > hi) miss = true; continue; }
      const u = (lo - p[k]) / d[k], v = (hi - p[k]) / d[k]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v));
    }
    if (!miss && a < b) t = a;
  }
  return Math.max(.05, t);
}
// the partition and the two slatted screens, a little fatter than they are
const SCREENS = [[-1.75, .25, -2.7, 2.2], [5.85, .16, 2.75, 4.75], [-8.2, .16, 2.5, 4.2]].map(([x, r, z0, z1]) => [['x', x - r, x + r], ['y', 0, 2.7], ['z', z0, z1]]);
