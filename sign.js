// BY THE WINDOW NEXT TO THE DOOR: a torn note stuck on the glass ("vision board viewing place still in progress...", drawn by blender/note.html)
// and a yellow folding floor sign in front of it, so nobody misses it. Everything about the sign is drawn here.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';

export const NOTE = { show: 'vision-soon', file: 'art/vision-soon', x: 6.98, y: 1.56, z: 4.75, w: 1.16, h: .696, tilt: .045, step: 1.3 };      // the glass is just behind it
const SIGN = { x: 7.98, z: 4.02, turn: 2.86 };              // where you bump into it is in walk.js: move both together
const TALL = .63, WIDE = .3, SLIM = .215, THICK = .012, SPREAD = .165, LEAN = Math.asin((SPREAD - .013) / TALL);

/** the sign's face, with a plain yellow strip on the right for everything else, so the whole sign is one picture and one shape */
function face() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const g = c.getContext('2d'), RED = '#d3332b', W = 448;
  g.fillStyle = '#f6da1c'; g.fillRect(0, 0, 512, 768);
  g.fillStyle = '#fbe22e'; g.beginPath(); g.roundRect(10, 10, W - 20, 748, 16); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(150,112,0,.4)'; g.stroke();      // the label, let in a little
  const word = (t, y, size, color, wide) => { g.font = `700 ${size}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.fillStyle = color; g.fillText(t, W / 2, y, wide); };
  word('CAUTION', 118, 92, RED, 390); word('Slippery', 630, 82, '#1c1b19', 380); word('surface', 712, 82, '#1c1b19', 380);
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = RED; g.lineWidth = 24; g.beginPath(); g.moveTo(W / 2, 176); g.lineTo(390, 516); g.lineTo(58, 516); g.closePath(); g.stroke();
  const limb = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); };      // somebody losing their feet
  g.fillStyle = RED; g.beginPath(); g.arc(193, 312, 21, 0, 7); g.fill();
  limb(34, [200, 354], [222, 414]); limb(17, [203, 350], [246, 340], [276, 356]); limb(17, [196, 356], [162, 388], [150, 428]); limb(21, [224, 416], [272, 398], [312, 428]); limb(21, [220, 418], [254, 446], [292, 474]); limb(14, [312, 428], [324, 414]); limb(14, [292, 474], [310, 466]);
  limb(9, [150, 482], [184, 474], [214, 484], [246, 477]); limb(9, [172, 456], [192, 450], [210, 457]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function shape() {                                          // two leaning panels joined at the top. 0 is the middle, on the floor
  const pos = [], nor = [], uv = [], add = (g, label) => { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) label ? uv.push(n.attributes.uv.getX(i) * .875, n.attributes.uv.getY(i)) : uv.push(.95, .5); };
  const half = y => (WIDE + (SLIM - WIDE) * y / TALL) / 2, round = (path, x0, y0, x1, y1, r) => { path.moveTo(x0 + r, y0); path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r); path.lineTo(x1, y1 - r); path.quadraticCurveTo(x1, y1, x1 - r, y1); path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r); path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0); };
  for (const back of [0, Math.PI]) {
    const place = g => g.rotateX(-LEAN).translate(0, .003, SPREAD).rotateY(back), s = new THREE.Shape(), b = half(0), t = half(TALL);
    s.moveTo(-b, 0); s.lineTo(-b + .075, 0); s.lineTo(-b + .1, .042); s.lineTo(b - .1, .042); s.lineTo(b - .075, 0); s.lineTo(b, 0);      // two feet
    s.lineTo(t, TALL - .02); s.quadraticCurveTo(t - .002, TALL, t - .024, TALL); s.lineTo(-t + .024, TALL); s.quadraticCurveTo(-t + .002, TALL, -t, TALL - .02); s.closePath();
    const hole = new THREE.Path(); round(hole, -.062, TALL - .098, .062, TALL - .04, .017); s.holes.push(hole);
    add(place(new THREE.ExtrudeGeometry(s, { depth: THICK - .006, bevelThickness: .003, bevelSize: .003, bevelOffset: -.003, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -THICK + .003)));
    for (const side of [-1, 1]) { const long = Math.hypot(TALL - .05, b - t); add(place(new THREE.BoxGeometry(.007, long, .024).rotateZ(side * Math.atan((b - t) / TALL)).translate(side * (half(TALL / 2) - .006), TALL / 2 - .004, -.018))); }      // the folded edge that makes it stiff
    const l = new THREE.PlaneGeometry(1, 1), p = l.attributes.position; for (let i = 0; i < 4; i++) { const y = p.getY(i) < 0 ? .088 : .5; p.setXYZ(i, Math.sign(p.getX(i)) * (half(y) - .02), y, .0012); } add(place(l), true);
  }
  add(new THREE.CylinderGeometry(.013, .013, SLIM - .03, 12).rotateZ(Math.PI / 2).translate(0, TALL * Math.cos(LEAN) - .014, 0));      // the hinge
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g;
}

/** hangs the note and stands the sign. Returns { note, sign }: the note is a picture like the others, waiting for its file */
export function makeSign(scene) {
  const { x, y, z, w, h, tilt, show, step } = NOTE, c = Math.cos(tilt), s = Math.sin(tilt), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => { const u = a * w / 2, v = b * h / 2; return [x - (u * c - v * s), y + u * s + v * c, z]; }), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const note = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f4f0e8', transparent: true, depthWrite: false })); note.renderOrder = 1; note.visible = false;
  Object.assign(note.userData, { show, mid: new THREE.Vector3(x, y, z), front: new THREE.Vector3(0, 0, -1), tile: 0, step });
  const sign = new THREE.Mesh(shape().rotateY(SIGN.turn).translate(SIGN.x, 0, SIGN.z), new THREE.MeshPhongMaterial({ map: face(), specular: '#4a4636', shininess: 38, side: THREE.DoubleSide })); sign.name = 'caution';
  // the shade under it: darkest where the feet touch
  const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'); q.filter = 'blur(9px)'; q.fillStyle = 'rgba(40,34,30,.42)'; q.fillRect(27, 27, 74, 74); q.filter = 'blur(4px)'; q.fillStyle = 'rgba(40,34,30,.5)'; q.fillRect(29, 26, 70, 7); q.fillRect(29, 95, 70, 7);
  const dim = new THREE.CanvasTexture(k); dim.colorSpace = THREE.SRGBColorSpace;
  const under = new THREE.Mesh(new THREE.PlaneGeometry(WIDE * 128 / 72, SPREAD * 2 * 128 / 72).rotateX(-Math.PI / 2).rotateY(SIGN.turn).translate(SIGN.x, .011, SIGN.z), new THREE.MeshBasicMaterial({ map: dim, transparent: true, depthWrite: false })); under.renderOrder = -.7;
  scene.add(reflects(note), reflects(sign), under); return { note, sign };
}
