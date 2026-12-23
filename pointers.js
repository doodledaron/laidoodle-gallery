// FLOOR HINTS. Scraps of paper on the floor that show where something is waiting: a picture, a drink, a seat, somebody.
// Tap one and you go there. A pink arrow bobs over the next one, and if you stand still for a while a trail of dots shows the way.
import * as THREE from './vendor/three.module.min.js';
import { drawn } from './scribble.js';
import { route } from './walk.js';

const NAMES = ['eye', 'mug', 'pencil', 'photo', 'sofa', 'star', 'heart'], CELL = 176, FRAMES = 3, SIZE = .56;
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function sheet(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function blob(g, r, seed, rough) { const q = random(seed), a = q() * 6, b = q() * 6; g.beginPath(); for (let i = 0; i < 70; i++) { const t = i / 70 * 6.283, k = r * (1 + .035 * Math.sin(2 * t + a) + .03 * Math.sin(3 * t + b)) + (q() - .5) * rough; g.lineTo(k * Math.cos(t), k * Math.sin(t)); } g.closePath(); }
const inks = (g, name, seed, size, color, width) => { g.save(); g.scale(size / 48, size / 48); g.translate(-24, -24); g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(drawn(name, seed, 1))); g.restore(); };

/** spots: [{ id, icon, x, z, go }]. go() is what a tap on the paper does */
export function makePointers(scene, spots, been = new Set()) {
  const map = sheet(CELL * FRAMES, CELL * NAMES.length, g => NAMES.forEach((n, row) => { for (let i = 0; i < FRAMES; i++) {
    g.save(); g.translate(CELL * (i + .5), CELL * (row + .5)); g.fillStyle = '#FFFBF2'; blob(g, 76, 11 + row * 5, 7); g.fill(); g.fillStyle = '#ECE0C8'; blob(g, 69, 12 + row * 5, 5); g.fill();
    g.strokeStyle = '#1F35B3'; g.lineWidth = 5; g.lineCap = 'round'; const q = random(5 + i + row * 7); g.beginPath(); for (let k = 0; k <= 26; k++) { const t = -1.2 + k / 26 * 5.75, r = 57 + (q() - .5) * 2.6; g.lineTo(r * Math.cos(t), r * Math.sin(t)); } g.stroke();
    inks(g, n, i + 1 + row * 3, 66, n === 'heart' ? '#E4566A' : '#1F35B3', 3.6); g.restore(); } }));
  const flat = (geometry, m) => { const o = new THREE.Mesh(geometry, m); o.rotation.x = -Math.PI / 2; o.renderOrder = -.6; o.visible = false; scene.add(o); return o; };
  const cells = NAMES.map((_, row) => Array.from({ length: FRAMES }, (_, i) => { const g = new THREE.PlaneGeometry(SIZE, SIZE), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (i + u.getX(k)) / FRAMES, 1 - (row + 1 - u.getY(k)) / NAMES.length); return g; }));
  const paperMat = () => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0 });
  const lay1 = s => { s.mesh = flat(cells[0][0], paperMat()); s.mesh.position.set(s.x, .012, s.z); s.mesh.rotation.z = (s.x * 7 + s.z * 3) % .5 - .25; s.o = 0; }; spots.forEach(lay1);
  // the arrow over the next one
  const arrows = [1, 2, 3].map(i => sheet(128, 128, g => { g.translate(64, 64); inks(g, 'arrow', i, 104, '#FFFBF2', 11); inks(g, 'arrow', i, 104, '#E4566A', 6); }));
  const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrows[0], transparent: true, depthWrite: false })); arrow.scale.setScalar(.34); arrow.visible = false; scene.add(arrow);
  // the trail of lumpy dots, and the mark where you tapped
  const dotMap = sheet(64, 64, g => { g.translate(32, 32); g.fillStyle = '#FFFBF2'; blob(g, 29, 9, 1); g.fill(); g.fillStyle = '#1F35B3'; blob(g, 23, 9, 1); g.fill(); });
  const dots = Array.from({ length: 14 }, () => flat(new THREE.PlaneGeometry(.17, .17), new THREE.MeshBasicMaterial({ map: dotMap, transparent: true, depthWrite: false })));
  const ringMap = sheet(128, 128, g => { g.translate(64, 64); g.lineCap = 'round'; for (const [c, w] of [['#FFFBF2', 17], ['#E4566A', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); const q = random(4); for (let k = 0; k <= 24; k++) { const t = k / 24 * 6.6, r = 44 + (q() - .5) * 4 - k * .25; g.lineTo(r * Math.cos(t), r * Math.sin(t)); } g.stroke(); } });
  const ring = flat(new THREE.PlaneGeometry(.42, .42), new THREE.MeshBasicMaterial({ map: ringMap, transparent: true, depthWrite: false })); let ringAt = -9;
  let clock = 0, beat = -1, still = 0, was = { x: 0, z: 0 }, trail = null, next = null, quiet = false;
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function lay(me) {                                        // dots along the way you would walk
    if (!next) return; const way = [{ x: me.x, z: me.z }, ...route({ x: me.x, z: me.z }, { x: next.x, z: next.z })], pts = []; let left = .55;
    for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], d = gap(a, b); for (; left < d; left += .42) { const k = left / d, side = pts.length % 2 ? .07 : -.07; pts.push({ x: a.x + (b.x - a.x) * k - (b.z - a.z) / d * side, z: a.z + (b.z - a.z) * k + (b.x - a.x) / d * side }); } left -= d; }
    trail = { t: 0, pts: pts.slice(0, dots.length) };
  }
  return {
    spots, get next() { return next?.id; }, get trail() { return !!trail; }, been,
    /** one more, later on. s.last: the arrow only points there when everything else has been tried */
    add(s) { lay1(s); spots.push(s); },
    /** the paper you tapped, if any */
    at: p => spots.find(s => gap(s, p) < SIZE * .62 && s.o > .3),
    tapped(p) { ringAt = clock; ring.position.set(p.x, .016, p.z); },
    done(id) { if (been.has(id)) return false; been.add(id); trail = null; return true; },
    hide(v) { quiet = v; },
    /** returns true when something changed and must be drawn */
    step(dt, me) {
      clock += dt; const b = Math.floor(clock * 5), tick = b !== beat; beat = b; let changed = false;
      if (gap(was, me) > .02) { still = 0; was = { x: me.x, z: me.z }; if (trail && trail.t > .6) trail.t = Math.max(trail.t, 5.2); } else still += dt;
      next = null; let near = Infinity; for (const s of spots) { const d = gap(s, me) + (s.last ? 60 : 0); if (!been.has(s.id) && d < near) { near = d; next = s; } } if (next?.last) near -= 60;
      for (const s of spots) {
        const d = gap(s, me), seen = been.has(s.id), to = quiet ? 0 : (d < .55 ? .15 : Math.min(1, Math.max(0, (9.5 - d) / 2.5))) * (seen ? .5 : 1), o = s.o + (to - s.o) * (1 - Math.exp(-dt * 7)); if (Math.abs(o - s.o) > .002) changed = true; s.o = Math.abs(to - o) < .004 ? to : o;
        s.mesh.visible = s.o > .01; s.mesh.material.opacity = s.o; if (tick) { s.mesh.geometry = cells[NAMES.indexOf(seen ? 'heart' : s.icon)][b % FRAMES]; s.mesh.scale.setScalar(seen ? .62 : 1); s.mesh.rotation.z = (me.yaw || 0) + (s.x * 7 + s.z * 3) % .5 - .25; }
      }
      arrow.visible = !quiet && !!next && near > .75 && near < 9; if (arrow.visible && tick) { const up = [0, .05, .09, .05][b % 4]; arrow.position.set(next.x, .42 + up, next.z); arrow.material.map = arrows[b % 3]; }
      if (!trail && !quiet && next && near > 1.4 && still > 5) { still = -9; lay(me); }
      if (trail) { trail.t += dt; if (trail.t > 6) trail = null; }
      dots.forEach((o, i) => { const p = trail?.pts[i], on = !!p && trail.t > i * .13 && !quiet; if (o.visible !== on) { o.visible = on; changed = true; } if (on) { o.position.set(p.x, .014, p.z); const pop = Math.min(1, (trail.t - i * .13) * 9); o.scale.setScalar((1 - i * .025) * (pop < 1 ? 1.3 : 1)); const k = Math.min(1, Math.max(0, 6 - trail.t) / .7); if (k < 1) changed = true; o.material.opacity = k; } });
      const age = clock - ringAt; ring.visible = age < .7; if (age < .8) { changed = true; ring.scale.setScalar(age < .08 ? .6 : age < .16 ? 1.2 : 1); ring.material.opacity = Math.min(1, (.7 - age) * 4); }
      return changed || tick && (arrow.visible || spots.some(s => s.mesh.visible));
    },
  };
}
