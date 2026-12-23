// THE STICK FIGURE. A head that doesn't quite close, one line for the body, no face. About 1.57 m tall.
import * as THREE from './vendor/three.module.min.js';

const R = .025, HIP = .76, SHOULDER = 1.13, NECK = 1.27, HEAD = 1.42;
const shapes = new Map();
const line = (length, material) => {                        // a rounded pen line that hangs down from its joint
  if (!shapes.has(length)) shapes.set(length, new THREE.CapsuleGeometry(R, length, 4, 10).translate(0, -length / 2, 0));
  return new THREE.Mesh(shapes.get(length), material);
};
export function makeFigure(color = '#1F35B3') {
  const pen = new THREE.MeshLambertMaterial({ color }), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const back = line(NECK - HIP, pen); back.position.y = NECK; body.add(back);
  const limb = (x, y, upper, lower, foot) => {
    const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); a.add(line(upper, pen)); b.position.y = -upper; b.add(line(lower, pen)); a.add(b);
    if (foot) { const f = line(.08, pen); f.position.y = -lower; f.rotation.x = Math.PI / 2; b.add(f); }
    body.add(a); return { a, b };
  };
  const armL = limb(-.015, SHOULDER, .24, .24), armR = limb(.015, SHOULDER, .24, .24), legL = limb(-.015, HIP, .37, .35, true), legR = limb(.015, HIP, .37, .35, true);
  const head = new THREE.Group(); head.position.y = HEAD; body.add(head);
  const open = 5.75, ring = new THREE.Mesh(new THREE.TorusGeometry(.148, R, 8, 40, open), pen); ring.rotation.z = 2; ring.scale.y = .95; head.add(ring);
  for (const a of [0, open]) { const end = new THREE.Mesh(new THREE.SphereGeometry(R, 8, 6), pen); end.position.set(.148 * Math.cos(a), .148 * Math.sin(a), 0); ring.add(end); }

  /** heading: which way it walks. steps: how far through a pair of steps (0 to 2π). go: 0 standing, 1 walking. camYaw: the head always shows its round side */
  return { root, pose(heading, steps, go, camYaw) {
    root.rotation.y = heading; head.rotation.y = camYaw - heading;
    const s = Math.sin(steps), c = Math.cos(steps), bend = (v, k) => -k * Math.max(0, v);
    legL.a.rotation.set(s * .52 * go, 0, -.09); legL.b.rotation.x = bend(c, .85) * go;
    legR.a.rotation.set(-s * .52 * go, 0, .09); legR.b.rotation.x = bend(-c, .85) * go;
    armL.a.rotation.set(-s * .5 * go, 0, -.42 + .12 * go); armL.b.rotation.set(.12 + .4 * go, 0, .16);
    armR.a.rotation.set(s * .5 * go, 0, .42 - .12 * go); armR.b.rotation.set(.12 + .4 * go, 0, -.16);
    body.position.y = -.028 * go * Math.abs(s) + .006; body.rotation.x = -.05 * go;
  } };
}
