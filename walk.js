// WHERE YOU CAN WALK. Metres, seen from above: x runs along the room, z runs from the long-paper wall (-) to the window wall (+).
export const EYE = 1.55, BODY = .4;                       // eye height, and how close you can get to a wall
const room = { x0: -10 + BODY, x1: 10 - BODY, z0: -3.75 + BODY, z1: 3.75 - BODY };
// things in the way, as boxes. Add furniture here later.
export const solids = [{ x0: -1.49 - BODY, x1: -1.31 + BODY, z0: -2.05 - BODY, z1: 1.65 + BODY }];   // the partition

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function keepInside(p) {
  p.x = clamp(p.x, room.x0, room.x1); p.z = clamp(p.z, room.z0, room.z1);
  for (const s of solids) if (p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1) {   // pushed out by the nearest side, so you slide along
    const out = [[p.x - s.x0, 'x', s.x0], [s.x1 - p.x, 'x', s.x1], [p.z - s.z0, 'z', s.z0], [s.z1 - p.z, 'z', s.z1]].sort((a, b) => a[0] - b[0])[0];
    p[out[1]] = out[2];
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
    .filter(p => p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1)];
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
