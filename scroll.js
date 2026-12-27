// THE LONG LOW TABLE under paper 1: the newest long paper lies on it, tilted towards you, the way it lay on the table at the jam.
// Where you bump into it is in walk.js: move both together.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';

const X = 5.35, BACK = -4.62, HIGH = .86, TILT = .5, LONG = 11.0, TALL = 1.0, EDGE = .045;      // metres: middle, back edge, height at the back, slope, paper size, wood showing round the paper
const DEEP = TALL + EDGE * 2, c = Math.cos(TILT), s = Math.sin(TILT), PARTS = 4;
/** a spot on the slope. v: 0 at the back edge, up: above the wood */
const at = (x, v, up = 0) => [x, HIGH - v * s + up * c, BACK + v * c + up * s];

/** the paper itself, in the same words as room.json, so it is hung, lit and looked at like the others */
export const NEWEST = Array.from({ length: PARTS }, (_, i) => {
  const a = X - LONG / 2 + LONG * i / PARTS, b = a + LONG / PARTS, far = EDGE, near = EDGE + TALL;
  return { img: `art/paper-3-${i}`, alpha: false, show: 'paper-3', at: [at(a, near, .004), at(b, near, .004), at(b, far, .004), at(a, far, .004)], light: 4 + i };
});
export const onTable = m => { if (m.userData.show === 'paper-3') { m.userData.front.set(0, 0, 1); m.userData.step = 1.25; } };      // you stand in front of it, not up in the air

export function makeScroll(scene, grain) {
  const pos = [], uv = [], col = [], OAK = new THREE.Color('#d9b78e'), DARK = new THREE.Color('#8a6748');
  const add = (w, h, d, place, tone, shade = 1) => {         // one length of wood, the grain along its longest side
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), n = g.attributes.normal, p0 = g.attributes.position.clone(), off = pos.length * .013, long = [w, h, d].indexOf(Math.max(w, h, d)); place(g);
    const p = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const q = [p0.getX(i), p0.getY(i), p0.getZ(i)], face = [n.getX(i), n.getY(i), n.getZ(i)].findIndex(v => Math.abs(v) > .5), across = [0, 1, 2].find(k => k !== long && k !== face) ?? 0;
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(q[long] / 1.6 + off, q[across] / 1.6 + off * 1.7);
      const l = (.66 + .2 * N.getY(i) + .16 * N.getZ(i)) * shade * (.72 + .28 * Math.min(1, Math.max(0, p.getY(i)) / .45)); col.push(tone.r * l * 1.18, tone.g * l * 1.18, tone.b * l * 1.18);      // soft light from the windows, darker near the floor
    }
  };
  const slope = (x, v, up) => g => g.rotateX(TILT).translate(...at(x, v, up)), W = LONG + EDGE * 2, boards = 5;
  for (let i = 0; i < boards; i++) add(W / boards - .004, .032, DEEP, slope(X - W / 2 + W * (i + .5) / boards, DEEP / 2, -.0165), OAK, .97 + .03 * (i % 2));      // the top
  add(W + .02, .055, .022, slope(X, DEEP + .011, -.012), DARK); add(W + .02, .05, .02, slope(X, -.01, -.014), DARK);      // a lip at the front, a rail at the back
  const front = at(0, DEEP - .1), back = at(0, .1);
  for (let i = 0; i < 6; i++) {
    const x = X - W / 2 + .3 + (W - .6) * i / 5;
    add(.05, front[1] - .04, .05, g => g.translate(x, (front[1] - .04) / 2, front[2]), DARK); add(.05, back[1] - .04, .05, g => g.translate(x, (back[1] - .04) / 2, back[2]), DARK);
    add(.045, .05, DEEP - .16, slope(x, DEEP / 2, -.058), DARK); add(.036, .036, front[2] - back[2], g => g.translate(x, .13, (front[2] + back[2]) / 2), DARK);
  }
  add(W - .6, .036, .036, g => g.translate(X, .13, (front[2] + back[2]) / 2), DARK);
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  const wood = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); wood.name = 'scroll-table';
  if (grain) { wood.material.map = grain; }
  // the shade under it
  const k = document.createElement('canvas'); k.width = 512; k.height = 128; const q = k.getContext('2d'); q.filter = 'blur(12px)'; q.fillStyle = 'rgba(44,38,33,.5)'; q.fillRect(22, 26, 468, 78);
  const dim = new THREE.CanvasTexture(k); dim.colorSpace = THREE.SRGBColorSpace;
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W * 512 / 472, DEEP * c * 1.5).rotateX(-Math.PI / 2).translate(X, .012, BACK + DEEP * c / 2 + .02), new THREE.MeshBasicMaterial({ map: dim, transparent: true, depthWrite: false })); under.renderOrder = -.7;
  scene.add(reflects(wood), under); return wood;
}
