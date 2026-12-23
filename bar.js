// WHAT STANDS ON THE WORK BENCH BEHIND THE BAR: espresso machine, grinder, kombucha taps, kettle. Brushed steel and enamel, no brands.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';

export function join(parts) {                               // one shape with its colours painted on: cheap to draw
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [g, color] of parts) { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); c.set(color); for (let i = 0; i < n.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
export const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
export const tube = (r, y, h, r2 = r, n = 20) => new THREE.CylinderGeometry(r2, r, h, n).translate(0, y + h / 2, 0);
function box(x, y, z, w, h, d, r = .012) {                  // centre and size, with soft edges
  const a = w / 2 - r, b = h / 2 - r, s = new THREE.Shape([[-a, -b], [a, -b], [a, b], [-a, b]].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: 2, steps: 1 }).translate(x, y, z - d / 2 + r);
}
const rod = (a, b, r) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p); return new THREE.CylinderGeometry(r, r, d.length(), 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...p.add(q).multiplyScalar(.5)); };

/* brushed steel: a picture of what a steel ball would reflect in this room */
export function steel() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 128);
  for (const [at, v] of [[0, '#f4f1ea'], [.2, '#cfcdc8'], [.4, '#a9aaaa'], [.5, '#6d6f70'], [.56, '#8d8c89'], [.75, '#b0aba3'], [1, '#6f6a63']]) f.addColorStop(at, v);
  g.fillStyle = f; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.55)'; g.filter = 'blur(4px)'; g.fillRect(22, 14, 16, 54); g.fillRect(44, 10, 12, 54); g.fillStyle = 'rgba(255,196,130,.5)'; g.fillRect(84, 26, 12, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshMatcapMaterial({ matcap: t, vertexColors: true, side: THREE.DoubleSide });
}
// where a cup stands while it fills, and where the drink comes out
export const SPOUTS = { kopi: { x: 4.17, y: .99, z: 4.26, top: 1.128 }, kombucha: { x: 1.52, y: .925, z: 4.28, top: 1.225 } };

export function makeBar(scene) {
  const Y = .915, S = '#ffffff', INK = '#2B2927', BLUE = '#1F35B3', PINK = '#E4566A', RIM = '#FFFBF2', TANG = '#E8792B', metal = [], paint = [];
  const at = (g, x, z, y = Y) => g.translate(x, y, z);
  // espresso machine, front towards the room
  const M = (g, c, list = metal) => list.push([at(g, 4.35, 4.41), c]);
  M(box(0, .035, 0, .8, .05, .4), S); M(box(0, .355, .01, .8, .19, .38, .02), S); M(box(0, .18, .12, .78, .2, .14), '#c9c9c9'); M(box(0, .453, .02, .74, .012, .34, .004), '#d8d8d8');
  for (const x of [-.18, .18]) { M(tube(.042, .222, .05).translate(x, 0, -.11), S); M(tube(.034, .2, .024, .036).translate(x, 0, -.11), '#dddddd'); M(rod([x - .012, .2, -.11], [x - .012, .18, -.11], .005), S); M(rod([x + .012, .2, -.11], [x + .012, .18, -.11], .005), S); M(rod([x, .212, -.145], [x, .2, -.275], .013), INK, paint); }
  for (const x of [-.36, .36]) { M(rod([x, .27, -.17], [x * 1.02, .09, -.2], .006), S); M(new THREE.SphereGeometry(.018, 12, 8).translate(x, .36, -.19), INK, paint); }
  for (const x of [-.408, .408]) { M(box(x, .24, 0, .022, .46, .41, .008), RIM, paint); M(box(x, .09, 0, .025, .03, .412, .004), BLUE, paint); } M(box(0, .064, -.08, .7, .014, .2, .004), INK, paint);
  for (const [x, c] of [[-.07, RIM], [.07, RIM]]) { M(new THREE.CylinderGeometry(.034, .034, .012, 24).rotateX(Math.PI / 2).translate(x, .37, -.185), INK, paint); M(new THREE.CylinderGeometry(.028, .028, .014, 24).rotateX(Math.PI / 2).translate(x, .37, -.187), c, paint); M(rod([x, .37, -.196], [x + .012, .388, -.196], .0022), PINK, paint); }
  for (let i = 0; i < 9; i++) { const x = -.3 + i * .075, z = i % 2 ? .07 : -.04; M(lathe([[0, 0], [.026, 0], [.034, .012], [.037, .058], [.032, .058], [.028, .012]], 16).translate(x, .459, z), [RIM, PINK, RIM, '#c9c4b8'][i % 4], paint); }
  // grinder
  const G = (g, c, list = metal) => list.push([at(g, 3.62, 4.41), c]);
  G(box(0, .015, 0, .16, .03, .22), INK, paint); G(box(0, .15, .03, .13, .24, .13, .02), INK, paint); G(rod([0, .2, -.03], [0, .15, -.075], .017), S); G(tube(.05, .27, .02), S); G(lathe([[.03, .29], [.075, .36], [.08, .41], [.0, .412]]), '#4A2C1A', paint); G(tube(.082, .41, .012), INK, paint); G(tube(.03, .03, .05).translate(0, 0, -.06), S);
  // kombucha taps
  const T = (g, c, list = metal) => list.push([at(g, 1.62, 4.45), c]);
  T(tube(.075, 0, .015), S); T(tube(.04, .015, .3), S); T(new THREE.CapsuleGeometry(.04, .34, 6, 16).rotateZ(Math.PI / 2).translate(0, .34, 0), S);
  for (const [x, c] of [[-.1, TANG], [.1, PINK]]) { T(rod([x, .34, -.02], [x, .335, -.13], .014), S); T(rod([x, .345, -.13], [x, .31, -.17], .011), S); T(lathe([[0, .36], [.011, .36], [.02, .46], [.016, .5], [0, .505]], 14).translate(x, 0, -.115), c, paint); }
  T(box(0, .008, -.17, .34, .016, .14, .004), INK, paint);
  // enamel kettle, tea tins and a jar of long spoons
  const K = lathe([[0, 0], [.085, 0], [.1, .02], [.098, .09], [.07, .15], [.03, .165], [.028, .175], [.012, .185], [.012, .2], [0, .203]], 28); paint.push([at(K, 2.62, 4.45), PINK], [at(new THREE.TorusGeometry(.078, .008, 8, 24, Math.PI).translate(0, .15, 0), 2.62, 4.45), INK], [at(rod([-.085, .07, 0], [-.15, .15, 0], .013), 2.62, 4.45), PINK]);
  for (const [x, h, c] of [[2.95, .17, TANG], [3.08, .14, RIM], [3.2, .19, BLUE]]) { paint.push([at(tube(.052, 0, h), x, 4.47), c]); metal.push([at(tube(.054, h, .018), x, 4.47), S]); }
  paint.push([at(tube(.045, 0, .12), 2.25, 4.47), RIM]); for (const [a, b] of [[-.02, .01], [.02, -.01], [.005, .02]]) metal.push([at(rod([a * .5, .03, b], [a * 2, .24, b * 2], .004), 2.25, 4.47), S]);
  const m = new THREE.Mesh(join(metal), steel()), p = new THREE.Mesh(join(paint), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = p.name = 'machines'; scene.add(reflects(m), reflects(p)); return [m, p];
}

/* the glow around each lamp, and its warmth on anyone who walks by */
export function makeLamps(scene) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, .75], [.24, .5], [.32, .2], [.6, .06], [1, 0]]) f.addColorStop(at, `rgba(255,178,92,${a})`); g.fillStyle = f; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const glow = (x, y, z, s) => { const o = new THREE.Sprite(m); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); };
  for (const [x, z, y = 1.35] of [[.35, 1.1], [.35, -2], [8.4, -2], [-11.9, 1.5, 1.2]]) { glow(x, y, z, 1.35); const l = new THREE.PointLight('#ffa95c', 3.2, 3.4, 1.6); l.position.set(x, y, z); scene.add(l); }
  for (const x of [1.9, 3.1, 4.3]) glow(x, 2.1, 3.15, .6);
}
