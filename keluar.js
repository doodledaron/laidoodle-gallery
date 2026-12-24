// THE WAY OUT: a lit KELUAR sign over the door, like in every Malaysian shoplot. Everything about it is drawn here.
// What happens at the door (the question, and the host who says bye bye) is in main.js, section 9.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';

export const DOOR = { x: 10.6, z: 4.64, half: .56, tall: 2.16 };
const SIGN = { y: 2.42, w: .92, h: .27, d: .1 }, WALL = 4.7, ROOF = 3.4;

/** the lit front. 736 x 216, letters in one thick line like the real ones */
function face() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const g = c.getContext('2d');
  g.fillStyle = '#0b7a52'; g.fillRect(0, 0, 1024, 300); const lit = g.createLinearGradient(0, 0, 0, 300); lit.addColorStop(0, 'rgba(255,255,255,.02)'); lit.addColorStop(.5, 'rgba(255,255,255,.12)'); lit.addColorStop(1, 'rgba(0,30,20,.12)'); g.fillStyle = lit; g.fillRect(0, 0, 1024, 300);
  g.strokeStyle = g.fillStyle = '#fbfffc'; g.lineWidth = 31; g.lineCap = 'butt'; g.lineJoin = 'miter';
  const T = 46, B = 254, M = 150, line = (...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };
  g.save(); g.translate(4, 0); g.scale(.945, 1);
  line([62, T], [62, B]); line([158, T], [70, M + 8]); line([92, M - 14], [164, B]);                                                       // K
  line([290, T + 15], [209, T + 15], [209, B - 15], [290, B - 15]); line([209, M], [280, M]);                                                   // E
  line([341, T], [341, B - 15], [420, B - 15]);                                                                                                // L
  g.beginPath(); g.moveTo(464, T); g.lineTo(464, 190); g.arc(511, 190, 47, Math.PI, 0, true); g.lineTo(558, T); g.stroke();                      // U
  g.lineJoin = 'bevel'; line([598, B], [652, T + 6], [706, B]); line([618, 200], [686, 200]); g.lineJoin = 'miter';                              // A
  g.beginPath(); g.moveTo(752, B); g.lineTo(752, T + 15); g.lineTo(790, T + 15); g.arc(790, 108, 47, -Math.PI / 2, Math.PI / 2); g.lineTo(752, 155); g.stroke(); line([796, 152], [842, B]); g.restore();      // R
  g.fillRect(858, 34, 138, 232); g.fillStyle = g.strokeStyle = '#0b7a52'; g.lineCap = g.lineJoin = 'round';                                      // somebody on their way out
  g.beginPath(); g.arc(944, 78, 16, 0, 7); g.fill(); const limb = (w, ...p) => { g.lineWidth = w; line(...p); };
  limb(29, [932, 116], [918, 160]); limb(13, [934, 110], [964, 124], [980, 108]); limb(13, [926, 108], [898, 118], [890, 146]); limb(17, [922, 168], [950, 190], [944, 236]); limb(17, [914, 168], [904, 204], [876, 208]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** hangs the sign and returns the door as something you can look at and tap: it is never drawn itself */
export function makeKeluar(scene) {
  const { x } = DOOR, { y, w, h, d } = SIGN, parts = [], colour = new THREE.Color();
  const add = (g, c) => { const n = g.index ? g.toNonIndexed() : g, count = n.attributes.position.count, k = new Float32Array(count * 3); colour.set(c); for (let i = 0; i < count; i++) colour.toArray(k, i * 3); n.setAttribute('color', new THREE.BufferAttribute(k, 3)); parts.push(n); };
  const box = (bw, bh, bd, bx, by, bz, c) => add(new THREE.BoxGeometry(bw, bh, bd).translate(bx, by, bz), c), mid = WALL - d / 2, front = WALL - d;
  box(w + .05, h + .05, d, x, y, mid, '#dedbd2');                                                                                             // the housing
  for (const s of [-1, 1]) { box(w + .05, .018, .012, x, y + s * (h / 2 + .016), front - .004, '#efede6'); box(.018, h + .05, .012, x + s * (w / 2 + .016), y, front - .004, '#efede6'); }
  box(.36, .012, .03, x + .1, y - h / 2 - .03, mid, '#ffffff'); box(.02, .012, .02, x - .3, y - h / 2 - .03, mid - .01, '#ff2b22'); box(.035, .014, .022, x - .36, y - h / 2 - .031, mid, '#2a2725');      // the lamp below, the red light, the switch
  const up = new THREE.CatmullRomCurve3([[0, y + h / 2], [0, 2.78], [-.05, 2.92], [-.06, 3.05], [-.06, ROOF]].map(([a, b]) => new THREE.Vector3(x + a, b, WALL - .025)));
  add(new THREE.TubeGeometry(up, 22, .013, 8), '#c4502a'); add(new THREE.CylinderGeometry(.042, .042, .045, 16).rotateX(Math.PI / 2).translate(x - .056, 2.99, WALL - .024), '#8d8b86');      // orange pipe up to the ceiling, with its round box
  for (const b of [2.68, 3.2]) box(.05, .014, .03, x - (b > 3 ? .06 : 0), b, WALL - .02, '#a5a29b');
  const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(parts.flatMap(p => [...p.attributes[k].array]), n));
  const body = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const front2 = new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y, front - .0015), lit = new THREE.Mesh(front2, new THREE.MeshBasicMaterial({ map: face() }));
  // the light it throws: a little green on the wall and the top of the door
  const k = document.createElement('canvas'); k.width = 128; k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(64, 32, 4, 64, 32, 32); r.addColorStop(0, 'rgba(120,235,180,.34)'); r.addColorStop(.55, 'rgba(120,235,180,.12)'); r.addColorStop(1, 'rgba(120,235,180,0)'); q.setTransform(2, 0, 0, 1, -64, 0); q.fillStyle = r; q.fillRect(0, 0, 128, 64);
  const wash = new THREE.CanvasTexture(k); wash.colorSpace = THREE.SRGBColorSpace;
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, h * 3.6).rotateY(Math.PI).translate(x, y - .03, DOOR.z - .012), new THREE.MeshBasicMaterial({ map: wash, transparent: true, depthWrite: false })); spill.renderOrder = .5;
  scene.add(reflects(body), reflects(lit), spill);
  const way = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.half * 2, 2.7).rotateY(Math.PI).translate(x, 1.35, DOOR.z - .08), new THREE.MeshBasicMaterial());
  Object.assign(way.userData, { show: 'way-out', out: true, mid: new THREE.Vector3(x, 1.3, DOOR.z), front: new THREE.Vector3(0, 0, -1), tile: 0, step: 1 }); return way;
}
