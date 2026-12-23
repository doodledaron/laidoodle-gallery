// THE STREET OUTSIDE. An invented row of shoplots in the style of SS2 (blender/street.py), on flat layers at their real distances,
// so near cars slide past the shops as you walk. The gallery is on a corner: one street in front, one by the window seat.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';

const FRONT = 18.9, LEFT = -26.6;                         // where the shop fronts stand
const SIGNS = [[6.9, 6.0, .1], [-3.6, 6.0, -.1]];         // road signs on the pavement: x, z, and how far they turn
const ROAD = ['JALAN SS2/64', '47300 PETALING JAYA'];

/** a PJ road sign: a cream board with black letters, held by one grey post at its left. A bit bigger than life, so it reads from inside */
function roadSign() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 224; const g = c.getContext('2d');
  g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 1024, 224); g.lineWidth = 14; g.strokeStyle = '#3b3d3f'; g.strokeRect(0, 0, 1024, 224);
  const line = (text, y, size, wide) => { g.font = `700 ${size}px Arial, Helvetica, sans-serif`; g.fillStyle = '#1b1b1d'; g.textAlign = 'center'; g.save(); g.translate(560, y); g.scale(wide / g.measureText(text).width, 1); g.fillText(text, 0, 0); g.restore(); };
  line(ROAD[0], 124, 112, 700); line(ROAD[1], 192, 58, 640);
  g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#1F35B3';      // our own little mark, not the council's
  g.beginPath(); g.moveTo(104, 66); g.lineTo(148, 158); g.lineTo(62, 158); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(76, 134); g.quadraticCurveTo(92, 118, 105, 134); g.quadraticCurveTo(118, 148, 134, 132); g.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const W = 2.7, H = .59, y = 2.93, plain = color => new THREE.MeshBasicMaterial({ color }), grey = plain('#85888a'), pale = plain('#c9c5b8'), bolt = plain('#3b3d3f'), group = new THREE.Group();
  const add = (shape, look, x, up, z = 0) => { const m = new THREE.Mesh(shape, look); m.position.set(x, up, z); group.add(m); };
  add(new THREE.BoxGeometry(W, H, .035), [pale, pale, pale, pale, new THREE.MeshBasicMaterial({ map }), pale], 0, y);
  add(new THREE.BoxGeometry(.09, 3.3, .09), grey, -W / 2 - .05, 1.65);
  for (const d of [-.15, .15]) add(new THREE.BoxGeometry(.03, .03, .02), bolt, -W / 2 - .05, y + d, .05);
  return group;
}

export async function makeStreet(scene, picture) {
  const names = ['shops', 'trees', 'cars', 'road'], maps = await Promise.all(names.map(n => picture(`room/street-${n}.webp`)));
  scene.fog = new THREE.Fog('#dce6ec', 26, 105);           // haze. nothing in the room is this far away
  const layer = (map, wide, quads, more) => {              // quads: [corner, corner, corner, corner, from, to] along the street, in metres
    const pos = [], uv = [], ix = []; map.wrapS = THREE.RepeatWrapping;
    for (const [a, b, c, d, u0, u1] of quads) { const n = pos.length / 3; pos.push(...a, ...b, ...c, ...d); uv.push(u0 / wide, 0, u1 / wide, 0, u1 / wide, 1, u0 / wide, 1); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...more })); scene.add(m); return m;
  };
  // standing layers. in front, right along the picture is -x. on the left side it is -z
  const front = (z, x0, x1, h, off = 0) => [[x1, 0, z], [x0, 0, z], [x0, h, z], [x1, h, z], off - x1, off - x0], left = (x, z0, z1, h, off = 0) => [[x, 0, z1], [x, 0, z0], [x, h, z0], [x, h, z1], off - z1, off - z0];
  const cut = { alphaTest: .4, alphaToCoverage: true };
  reflects(layer(maps[0], 48, [front(FRONT, -90, 70, 13, 9), left(LEFT, -80, 2, 13, 20)], cut));
  reflects(layer(maps[1], 24, [front(FRONT - 4.5, -90, 70, 9.6, 9), left(LEFT + 4.5, -80, 3, 9.6, 20)], cut));
  layer(maps[2], 24, [front(FRONT - 11.4, -11, 60, 2, 9), left(LEFT + 11.4, -70, .5, 2, 20)], cut);
  layer(maps[3], 48, [[[70, -.02, FRONT - 14], [-90, -.02, FRONT - 14], [-90, -.02, FRONT + .1], [70, -.02, FRONT + .1], 9 - 70, 9 + 90], [[LEFT + 14, -.03, 5], [LEFT + 14, -.03, -80], [LEFT - .1, -.03, -80], [LEFT - .1, -.03, 5], 15, 100]]);
  // soft shade under the parked cars
  const k = document.createElement('canvas'); k.width = 4; k.height = 32; const q = k.getContext('2d'), dim = q.createLinearGradient(0, 0, 0, 32); for (const [at, a] of [[0, 0], [.25, .5], [.75, .5], [1, 0]]) dim.addColorStop(at, `rgba(24,24,28,${a})`); q.fillStyle = dim; q.fillRect(0, 0, 4, 32);
  const f0 = FRONT - 11.8, f1 = FRONT - 9.4, g0 = FRONT - 3.6, l0 = LEFT + 11.8, l1 = LEFT + 9.4;
  layer(new THREE.CanvasTexture(k), 1, [[[60, 0, f0], [-11, 0, f0], [-11, 0, f1], [60, 0, f1], 0, 1], [[70, 0, g0], [-90, 0, g0], [-90, 0, FRONT - .9], [70, 0, FRONT - .9], 0, 1], [[l0, 0, .5], [l0, 0, -70], [l1, 0, -70], [l1, 0, .5], 0, 1]], { transparent: true, depthWrite: false });
  for (const [x, z, turn] of SIGNS) { const sign = roadSign(); sign.position.set(x, 0, z); sign.rotation.y = Math.PI + turn; scene.add(sign); }
  // sky: a soft gradient with thin clouds
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#7fb0dd'); s.addColorStop(.6, '#b9d5ea'); s.addColorStop(1, '#e6edf0'); g.fillStyle = s; g.fillRect(0, 0, 512, 128);
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const x = 30 + rnd() * 452, y = 20 + rnd() * 90, r = 8 + rnd() * 24, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,255,255,.22)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.setTransform(1, 0, 0, .4, 0, y * .6); g.fillRect(x - r, y - r, r * 2, r * 2); g.setTransform(1, 0, 0, 1, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 3;
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(100, 100, 70, 32, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.y = 30; sky.renderOrder = -2; scene.add(reflects(sky));
}
