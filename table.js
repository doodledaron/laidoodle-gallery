// THE LONG PAPER ON THE TABLE. What you draw, and what the doodlers draw while they sit there.
// Your scribbles stay on your own phone (localStorage). Nothing is sent anywhere.
import * as THREE from './vendor/three.module.min.js';

export const PENS = ['#1F35B3', '#E4566A', '#E8792B', '#2B2927'];
const X0 = 1.4, X1 = 6.6, Z0 = -.85, Z1 = -.05, WIDE = 1.3, PX = 1280, PY = Math.round(PX * (Z1 - Z0) / WIDE), INK = .0065;      // metres, and dots per piece of paper
export const TOP = .7455;
const KEEP = 'laidoodle-gallery-scribbles', clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pick = a => a[Math.floor(Math.random() * a.length)];

/** a stroke is { c: which pen, p: [x, z, x, z, ...] }. Draws it as one soft line, from point number `from` on */
export function drawStroke(g, s, at, scale, from = 0) {
  const p = s.p, n = p.length / 2, X = i => (p[i * 2] - at.x) * scale, Y = i => (p[i * 2 + 1] - at.z) * scale;
  g.strokeStyle = g.fillStyle = PENS[s.c]; g.lineWidth = INK * scale; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (n === 1) { g.arc(X(0), Y(0), INK * scale * .6, 0, 7); g.fill(); return; }
  const i0 = Math.max(0, from - 2), mid = i => [(X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2];
  if (i0) g.moveTo(...mid(i0 - 1)); else g.moveTo(X(0), Y(0));
  for (let i = Math.max(1, i0); i < n - 1; i++) g.quadraticCurveTo(X(i), Y(i), ...mid(i));
  g.lineTo(X(n - 1), Y(n - 1)); g.stroke();
}

/* little doodles for the doodlers, all new: none of them copies a member's drawing. Drawn in a box from -.5 to .5 */
const curve = (f, n = 26) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), T = Math.PI * 2;
const circle = (x, y, r, a = 0, k = 1.04) => curve(t => [x + r * Math.cos(a + t * T * k), y + r * Math.sin(a + t * T * k)]);
const DOODLES = [
  () => [curve(t => { const i = Math.round(t * 5), a = Math.PI / 2 + i * T * 2 / 5; return [.46 * Math.cos(a), .46 * Math.sin(a)]; }, 5)],                                   // star
  () => [curve(t => { const a = t * T; return [.42 * Math.sin(a) ** 3, .06 + .34 * Math.cos(a) - .13 * Math.cos(2 * a) - .05 * Math.cos(3 * a)]; })],                          // heart
  () => [curve(t => [.44 * t * Math.cos(t * T * 3), .44 * t * Math.sin(t * T * 3)], 50)],                                                                             // spiral
  () => [circle(0, .1, .09), ...[0, 1, 2, 3, 4].map(i => { const a = i * T / 5 + .3; return circle(.2 * Math.cos(a), .1 + .2 * Math.sin(a), .1, a + 3); }), [[0, -.1], [.02, -.3], [0, -.5]]],   // flower
  () => [curve(t => { const a = -.9 + t * 5; return [.34 * Math.cos(a + 1.57 + .65), -.05 + .3 * Math.sin(a + 1.57 + .65)]; }), [[-.32, .06], [-.3, .4], [-.1, .24]], [[.32, .06], [.3, .4], [.1, .24]], [[-.12, .02]], [[.12, .02]], [[-.08, -.12], [0, -.17], [.08, -.12]], [[-.2, -.08], [-.48, -.04]], [[.2, -.08], [.48, -.04]]],   // cat
  () => [curve(t => [-.48 + .96 * t, .16 * Math.sin(t * T * 3)], 40)],                                                                                               // squiggle
  () => [[[-.34, -.4], [-.34, .08], [.34, .08], [.34, -.4], [-.34, -.4]], [[-.44, .04], [0, .46], [.44, .04]], [[-.08, -.4], [-.08, -.14], [.1, -.14], [.1, -.4]]],   // house
  () => [curve(t => [-.46 + .92 * t, .24 * Math.sin(t * Math.PI)]), curve(t => [-.46 + .92 * t, -.2 * Math.sin(t * Math.PI)]), circle(0, .01, .13), ...[-.22, 0, .22].map(x => [[x, .28 - Math.abs(x) * .3], [x * 1.35, .44 - Math.abs(x) * .3]])],   // eye
  () => [circle(0, .27, .14, 2, .93), [[0, .13], [0, -.16]], [[-.22, .1], [0, .02], [.24, .14]], [[-.16, -.46], [0, -.16], [.17, -.46]]],                              // stick friend
  () => [circle(-.02, 0, .2), ...Array.from({ length: 8 }, (_, i) => { const a = i * T / 8; return [[.27 * Math.cos(a), .27 * Math.sin(a)], [.44 * Math.cos(a), .44 * Math.sin(a)]]; })],     // sun
];
/** puts a doodle on the paper in front of a seat, as strokes. spot: 0 to 7 */
export function doodleAt(seat, spot, c = 0) {
  const size = .125 + Math.random() * .04, side = seat.side, turn = Math.random() * .5 - .25, r = -.42 + .28 * (spot % 4), away = spot < 4 ? .1 : .275, cs = Math.cos(turn), sn = Math.sin(turn);
  const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .09)); return Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  return pick(DOODLES)().map(pts => {
    const full = [...pts.slice(1).flatMap((q, i) => line(pts[i], q)), pts.at(-1)];
    return { c, p: full.flatMap(([u, v]) => {
      const a = ((u * cs - v * sn) + (Math.random() - .5) * .025) * size + r, b = ((u * sn + v * cs) + (Math.random() - .5) * .025) * size + away;
      return [clamp(seat.x + side * a, X0 + .01, X1 - .01), clamp((side > 0 ? Z1 : Z0) - side * b, Z0 + .01, Z1 - .01)];
    }) };
  });
}

export function makeTable(scene, sharpness) {
  const pieces = Array.from({ length: 4 }, (_, i) => {
    const canvas = document.createElement('canvas'); canvas.width = PX; canvas.height = PY; const g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, PX, PY);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = sharpness;
    // white disappears, ink darkens the paper underneath, so the room's own light stays on it
    const m = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, Z1 - Z0), new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(X0 + WIDE * (i + .5), TOP, (Z0 + Z1) / 2); m.updateMatrix(); m.matrixAutoUpdate = false; scene.add(m);
    return { g, map, at: { x: X0 + WIDE * i, z: Z0 }, changed: false };
  });
  let mine = []; try { mine = JSON.parse(localStorage.getItem(KEEP)) || []; if (!mine.every(s => PENS[s.c] && s.p.length > 1)) mine = []; } catch { mine = []; }
  const theirs = new Map();                                 // seat -> [{ spot, strokes }]
  const touches = (s, k) => { const a = k.at.x - .01, b = a + WIDE + .02; for (let i = 0; i < s.p.length; i += 2) if (s.p[i] > a && s.p[i] < b) return true; return false; };
  const ink = (s, from) => { for (const k of pieces) if (touches(s, k)) { drawStroke(k.g, s, k.at, PX / WIDE, from); k.changed = true; } };
  function again() {                                        // something was taken away: draw everything afresh
    for (const k of pieces) { k.g.fillStyle = '#fff'; k.g.fillRect(0, 0, PX, PY); k.changed = true; }
    for (const list of theirs.values()) for (const d of list) for (const s of d.strokes) if (s.p.length) ink(s);
    mine.forEach(s => ink(s));
  }
  const keep = () => { try { let t = JSON.stringify(mine); while (t.length > 4e5) { mine.splice(0, 10); t = JSON.stringify(mine); } localStorage.setItem(KEEP, t); } catch {} };
  const id = seat => seat.x + '/' + seat.side, mm = v => Math.round(v * 1000) / 1000;
  let now = null, sent = 0; again();
  return {
    mine: seat => mine.filter(s => s.at === id(seat)),
    start(seat, c, x, z) { now = { c, at: id(seat), p: [mm(clamp(x, X0, X1)), mm(clamp(z, Z0, Z1))] }; mine.push(now); ink(now); },
    to(x, z) { if (!now) return; x = mm(clamp(x, X0, X1)); z = mm(clamp(z, Z0, Z1)); const p = now.p, n = p.length; if (Math.hypot(p[n - 2] - x, p[n - 1] - z) < .0025) return; p.push(x, z); ink(now, p.length / 2 - 1); },
    end() { if (now) { now = null; keep(); } },
    drop() { if (now) { mine.splice(mine.indexOf(now), 1); now = null; again(); } },
    undo(seat) { const i = mine.findLastIndex(s => s.at === id(seat)); if (i < 0) return; mine.splice(i, 1); now = null; again(); keep(); },
    /** fresh paper for you: takes away what the doodlers left in front of this seat */
    clear(seat) { if (theirs.delete(id(seat))) again(); },
    /** a doodler at work. Called while they sit; returns true while the pen is moving */
    sketch(p, dt) {
      const w = p.work ||= { rest: Math.random() * 2, todo: [], d: null };
      if (w.d && !theirs.get(id(p.seat))?.includes(w.d)) { w.todo = []; w.d = null; }
      if (!w.todo.length) {
        if ((w.rest -= dt) > 0) return false;
        const key = id(p.seat), list = theirs.get(key) || []; theirs.set(key, list);
        if (list.length > 7) { list.shift(); again(); }
        const used = new Set(list.map(d => d.spot)), spot = pick([0, 1, 2, 3, 4, 5, 6, 7].filter(i => !used.has(i)));
        w.todo = doodleAt(p.seat, spot, Math.random() < .12 ? 2 : pick([0, 0, 1, 1, 3])); w.d = { spot, strokes: [] }; list.push(w.d); w.len = 0; w.now = null;
      }
      w.len += dt * .13;                                    // metres of line per second
      while (w.len > 0 && w.todo.length) {
        const s = w.todo[0]; if (!w.now) { w.now = { c: s.c, p: [] }; w.d.strokes.push(w.now); }
        const n = w.now.p.length, x = s.p[n], z = s.p[n + 1]; if (n) w.len -= Math.hypot(x - w.now.p[n - 2], z - w.now.p[n - 1]);
        w.now.p.push(x, z); ink(w.now, n / 2);
        if (n + 2 >= s.p.length) { w.todo.shift(); w.now = null; w.len -= .025; }
      }
      if (!w.todo.length) w.rest = 1.5 + Math.random() * 5;
      return true;
    },
    /** what the doodler at this seat has made so far */
    made: seat => (theirs.get(id(seat)) || []).flatMap(d => d.strokes).filter(s => s.p.length > 2),
    /** a doodle or two already there when you arrive */
    warm(seat, n) { const list = []; for (const spot of [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5).slice(0, n)) list.push({ spot, strokes: doodleAt(seat, spot, pick([0, 0, 1, 1, 3])) }); theirs.set(id(seat), list); again(); },
    /** sends changed paper to the screen. Yours at once, the doodlers' a few times a second */
    show(t, hurry) { if (!hurry && t - sent < 160) return false; let any = false; for (const k of pieces) if (k.changed) { k.changed = false; k.map.needsUpdate = true; any = true; if (!hurry) break; } if (any) sent = t; return any; },
  };
}

/** the sheet somebody holds up to show you. people: everyone. Only one of them shows at a time */
export function makeSheet(scene, made) {
  const w = .5, h = .36, back = new THREE.MeshBasicMaterial({ color: '#e9e1cf' }), front = new THREE.MeshBasicMaterial({ color: '#f4f1ea' }), sheet = new THREE.Group(), left = new THREE.Vector3(), right = new THREE.Vector3(); let who = null;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front), rear = new THREE.Mesh(new THREE.PlaneGeometry(w, h), back); rear.rotation.y = Math.PI; sheet.add(face, rear); sheet.rotation.order = 'YXZ'; sheet.visible = false; scene.add(sheet);
  return people => {
    const p = people.find(p => p.showing > 0) || (who?.does.show > .08 ? who : null); sheet.visible = !!p && p.shown && p.does.show > .08; if (!p) { who = null; return; }
    if (p !== who) { who = p; const strokes = made(p.seat); front.map?.dispose(); front.map = new THREE.CanvasTexture(asPicture(strokes, p.seat.side, w, h)); front.map.colorSpace = THREE.SRGBColorSpace; front.map.anisotropy = 4; front.needsUpdate = true; }
    p.figure.left.getWorldPosition(left); p.figure.right.getWorldPosition(right); const k = p.does.show, f = p.heading;
    sheet.position.set((left.x + right.x) / 2 - .03 * Math.sin(f), (left.y + right.y) / 2 + .13 * k, (left.z + right.z) / 2 - .03 * Math.cos(f)); sheet.rotation.set(-.28 - 1.1 * (1 - k), f + Math.PI, 0); sheet.scale.setScalar(.6 + .4 * k);
  };
}

/** your scribble as a picture for a stand: w × h, the right way up */
export function asPicture(strokes, side, w, h) {
  const xs = strokes.flatMap(s => s.p.filter((_, i) => i % 2 === 0)), zs = strokes.flatMap(s => s.p.filter((_, i) => i % 2)), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const c = document.createElement('canvas'), W = 900, H = Math.round(W * h / w); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#FBF7EC'; g.fillRect(0, 0, W, H);
  const k = Math.min(W * .82 / Math.max(.12, box[1] - box[0]), H * .82 / Math.max(.12, box[3] - box[2]));
  g.translate(W / 2, H / 2); if (side < 0) g.rotate(Math.PI);
  for (const s of strokes) drawStroke(g, s, { x: (box[0] + box[1]) / 2, z: (box[2] + box[3]) / 2 }, k);
  return c;
}
