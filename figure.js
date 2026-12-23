// THE STICK FIGURE. A head that doesn't quite close, one line for the body, no face. About 1.57 m tall.
import * as THREE from './vendor/three.module.min.js';

const R = .025, HIP = .76, SHOULDER = 1.13, NECK = 1.27, HEAD = 1.42, OPEN = 5.75;
const pens = new Map(), shapes = new Map(), ballShape = new THREE.SphereGeometry(1, 14, 10);
const ringShape = new THREE.TorusGeometry(.148, R, 8, 40, OPEN), bandShape = new THREE.TorusGeometry(.18, .014, 6, 20, Math.PI);
const ink = c => { if (!pens.has(c)) pens.set(c, new THREE.MeshLambertMaterial({ color: c })); return pens.get(c); };
const line = (length, c) => {                               // a rounded pen line that hangs down from its joint
  if (!shapes.has(length)) shapes.set(length, new THREE.CapsuleGeometry(R, length, 4, 10).translate(0, -length / 2, 0));
  return new THREE.Mesh(shapes.get(length), ink(c));
};
const ball = (c, x, y, z, w, h = w, d = w) => { const m = new THREE.Mesh(ballShape, ink(c)); m.position.set(x, y, z); m.scale.set(w, h, d); return m; };
const BLUE = '#1F35B3', PINK = '#E4566A', RIM = '#FFFBF2', DARK = '#2B2927', TANG = '#E8792B';
const domeShape = new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), boxShape = new THREE.BoxGeometry(1, 1, 1);

// WHAT THE PLAYER CAN WEAR (characters.js picks one each). Two to four small parts, in the other brand colour.
// Things on the head turn with it, so they look the same from every side. menu.js draws the same shapes flat: change both together.
// Each one returns { head: [...], body: [...], swing: [...] }. swing: parts that sway as you walk
const WEAR = {
  cans(c) { return { head: [new THREE.Mesh(bandShape, ink(c)), ball(c, -.182, -.01, 0, .046, .076, .055), ball(c, .182, -.01, 0, .046, .076, .055)] }; },
  beret(c) { const top = ball(c, -.035, .148, 0, .19, .058, .17), stalk = ball(c, -.055, .212, 0, .012, .032, .012); top.rotation.z = .2; stalk.rotation.z = .3; return { head: [top, stalk] }; },
  cap(c) { const top = new THREE.Mesh(domeShape, ink(c)), brim = ball(c, .2, .075, 0, .105, .015, .1); top.position.y = .062; top.scale.set(.168, .128, .168); brim.rotation.z = -.1; return { head: [top, brim] }; },
  bun(c, own) { const pencil = ball(TANG, 0, .215, 0, .017, .17, .017); pencil.rotation.z = -1.05; return { head: [ball(own, 0, .21, 0, .07, .062, .062), pencil] }; },
  scarf(c) {
    const ends = new THREE.Group(), long = ball(c, .03, -.15, .012, .032, .16, .014), short = ball(c, -.035, -.09, .004, .028, .1, .014); ends.position.set(.01, 1.2, .055); long.rotation.z = .12; short.rotation.z = -.2; ends.add(long, short);
    return { body: [ball(c, 0, 1.205, 0, .085, .04, .08), ends], swing: [ends] };
  },
  tote(c) {
    const all = new THREE.Group(), bag = new THREE.Mesh(boxShape, ink(c)), strap = ball(c, -.1, -.17, .022, .011, .205, .011); all.position.set(.02, 1.14, .02);
    bag.position.set(-.225, -.43, .045); bag.scale.set(.2, .21, .045); bag.rotation.z = -.06; strap.rotation.z = -.55; all.add(bag, strap, ball(RIM, -.225, -.43, .07, .035, .035, .008));
    return { body: [all], swing: [all] };
  },
};

/** has: 'eye' (the host's doodle eye), 'headphones', 'pen', 'apron', or something from WEAR above */
export function makeFigure(color = BLUE, has = []) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const back = line(NECK - HIP, color); back.position.y = NECK; body.add(back);
  const limb = (x, y, upper, lower, foot) => {
    const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); a.add(line(upper, color)); b.position.y = -upper; b.add(line(lower, color)); a.add(b);
    if (foot) { const f = line(.08, color); f.position.y = -lower; f.rotation.x = Math.PI / 2; b.add(f); }
    body.add(a); return { a, b };
  };
  const armL = limb(-.015, SHOULDER, .24, .24), armR = limb(.015, SHOULDER, .24, .24), legL = limb(-.015, HIP, .37, .35, true), legR = limb(.015, HIP, .37, .35, true);
  const head = new THREE.Group(); head.position.y = HEAD; body.add(head);
  const ring = new THREE.Mesh(ringShape, ink(color)); ring.rotation.z = 2; ring.scale.y = .95; head.add(ring);
  for (const a of [0, OPEN]) ring.add(ball(color, .148 * Math.cos(a), .148 * Math.sin(a), 0, R));
  if (has.includes('headphones')) { head.add(new THREE.Mesh(bandShape, ink(DARK)), ball(DARK, -.18, -.01, 0, .035, .06, .045), ball(DARK, .18, -.01, 0, .035, .06, .045)); }
  if (has.includes('pen')) { const p = ball(DARK, 0, -.25, -.01, .009, .07, .009); p.rotation.x = -1.1; armR.b.add(p); }
  if (has.includes('apron')) body.add(ball(RIM, 0, .93, -.012, .085, .19, .022), ball(BLUE, 0, .9, -.03, .03, .024, .012));
  const right = new THREE.Object3D(), left = new THREE.Object3D(); right.position.y = left.position.y = -.27; armR.b.add(right); armL.b.add(left);      // where the hands are
  let lids = null;
  if (has.includes('eye')) {
    const eye = new THREE.Group(); eye.position.y = -.3; eye.rotation.z = 2.15; lids = new THREE.Group(); eye.add(lids);
    lids.add(ball(BLUE, 0, 0, 0, .168, .1, .012), ball(RIM, 0, 0, 0, .148, .08, .02), ball(PINK, 0, 0, 0, .05, .05, .026), ball(BLUE, 0, 0, 0, .023, .023, .031));
    for (const a of [-.75, 0, .75]) { const l = ball(BLUE, Math.sin(a) * .15, .1 + Math.cos(a) * .035, 0, .009, .032, .009); l.rotation.z = -a; eye.add(l); }
    armL.b.add(eye);
  }

  const plain = []; root.traverse(m => { if (m.isMesh && m.material === ink(color)) plain.push(m); });      // the lines of the figure itself
  let worn = [], swing = [];
  /** change who this is, on the spot: { color, has, size }. Only for the player: the others share their shapes (drawPeople) */
  function wear({ color: c = BLUE, has: things = [], size = 1 }) {
    for (const o of worn) o.removeFromParent(); worn = []; swing = [];
    for (const m of plain) m.material = ink(c);
    for (const name of things) {
      const w = WEAR[name]?.(c === PINK ? BLUE : PINK, c); if (!w) continue;
      for (const o of w.head || []) { head.add(o); worn.push(o); } for (const o of w.body || []) { body.add(o); worn.push(o); } swing.push(...w.swing || []);
    }
    for (const o of worn) o.traverse(m => { m.layers.mask = root.layers.mask; });      // keeps showing up in the floor's reflection
    root.scale.setScalar(size);
  }
  if (has.some(n => WEAR[n])) wear({ color, has });

  /** down on a cushion or the window seat. rest: { how: 'hug' | 'lean' | 'lounge', y: height of the seat } */
  function resting({ how, y }, { wave = 0, nod = 0, t = 0 }) {
    const breath = Math.sin(t * 1.3) * .012, back = { hug: -.1, lean: .42, lounge: .62 }[how] + breath, leg = (l, thigh, knee, z) => { l.a.rotation.set(thigh - back, 0, z); l.b.rotation.x = knee; }, arm = (a, x, z, bx, bz) => { a.a.rotation.set(x - back, 0, z); a.b.rotation.set(bx, 0, bz); };
    body.rotation.x = back; body.position.set(0, y - HIP * Math.cos(back), -HIP * Math.sin(back));
    if (how === 'hug') { leg(legL, 2.15, -1.8, -.12); leg(legR, 2.15, -1.8, .12); arm(armL, 1.0, -.25, .55, .5); arm(armR, 1.0, .25, .55, -.5); }
    else { leg(legL, 1.6, -.08, -.1); leg(legR, 2.1, -1.65, .14); if (how === 'lean') { arm(armL, -.75, -.3, 0, 0); arm(armR, -.75, .3, 0, 0); } else { arm(armL, .75, -.2, .8, .4); arm(armR, .75, .2, .8, -.4); } }
    if (wave) { armR.a.rotation.x += (0 - armR.a.rotation.x) * wave; armR.a.rotation.z += (2.35 - armR.a.rotation.z) * wave; armR.b.rotation.z += (.3 + .5 * Math.sin(t * 10) - armR.b.rotation.z) * wave; }
    head.rotation.x = 0; head.position.y = HEAD - .045 * nod - .008 * Math.sin(t * 1.3);
  }

  /** heading: which way it faces. steps: how far through a pair of steps (0 to 2π). go: 0 standing, 1 walking. camYaw: the head always shows its round side.
      doing: { sit, draw, busy (is the pen moving), wave, hold, talk, nod, carry, sip (a cup in the right hand), pour, pull (how high), wipe, work (both hands on a machine) } each 0 to 1, and t, the time in seconds.
      cheer: both arms up. show: holding up a sheet with both hands. ground: sitting cross-legged on the floor. air: how high in a jump. squat: knees bent, just before and after one */
  return { root, right, left, wear, pose(heading, steps, go, camYaw, doing) {
    root.rotation.y = heading; head.rotation.set(0, camYaw - heading, 0); head.position.y = HEAD;
    const s = Math.sin(steps), c = Math.cos(steps), bend = (v, k) => -k * Math.max(0, v);
    legL.a.rotation.set(s * .52 * go, 0, -.09); legL.b.rotation.x = bend(c, .85) * go;
    legR.a.rotation.set(-s * .52 * go, 0, .09); legR.b.rotation.x = bend(-c, .85) * go;
    armL.a.rotation.set(-s * .5 * go, 0, -.42 + .12 * go); armL.b.rotation.set(.12 + .4 * go, 0, .16);
    armR.a.rotation.set(s * .5 * go, 0, .42 - .12 * go); armR.b.rotation.set(.12 + .4 * go, 0, -.16);
    for (const o of swing) { o.rotation.x = -.1 * go + .1 * go * Math.sin(steps * 2); o.rotation.z = .05 * go * s; }
    body.position.z = 0; body.position.y = -.028 * go * Math.abs(s) + .006; body.rotation.x = -.05 * go;
    if (!doing) return;
    if (doing.rest) return resting(doing.rest, doing);
    const { sit = 0, work = 0, draw = 0, busy = 1, wave = 0, hold = 0, talk = 0, nod = 0, carry = 0, sip = 0, pour = 0, pull = 0, wipe = 0, cheer = 0, show = 0, ground = 0, air = 0, squat = 0, t = 0 } = doing;
    const mix = (joint, x, z, k) => { joint.rotation.x += (x - joint.rotation.x) * k; joint.rotation.z += (z - joint.rotation.z) * k; };
    if (sit) { body.position.y -= .24 * sit; for (const [l, z] of [[legL, -.2], [legR, .2]]) { mix(l.a, 1.32, z, sit); mix(l.b, -1.3, 0, sit); } }
    if (squat) { body.position.y -= .13 * squat; for (const l of [legL, legR]) { l.a.rotation.x += .72 * squat; l.b.rotation.x -= 1.3 * squat; } mix(armL.a, -.6, -.4, squat); mix(armR.a, -.6, .4, squat); }
    legL.b.rotation.z = legR.b.rotation.z = 0;
    if (air) { mix(legL.a, .55, -.3, air); mix(legL.b, -1.25, 0, air); mix(legR.a, -.12, .34, air); mix(legR.b, -.95, 0, air); mix(armL.a, 0, -2.35, air); mix(armL.b, 0, -.25, air); mix(armR.a, 0, 2.35, air); mix(armR.b, 0, .25, air); }
    if (ground) {                                           // cross-legged: thighs out along the floor, shins folded back in
      body.position.y -= (HIP - .06) * ground; body.position.z += .1 * ground;
      mix(legL.a, 1.46, -.72, ground); mix(legL.b, 0, 2.15, ground); mix(legR.a, 1.54, .72, ground); mix(legR.b, 0, -2.15, ground);
      mix(armL.a, .72, -.42, ground); mix(armL.b, .4, .1, ground); mix(armR.a, .72, .42, ground); mix(armR.b, .4, -.1, ground);
    }
    if (talk) { mix(armR.a, .5 + .2 * Math.sin(t * 3.1), .55 + .12 * Math.sin(t * 2.3), talk); mix(armR.b, .9 + .35 * Math.sin(t * 4.3), 0, talk); }
    const q = Math.floor(t * 9);                            // drawn by hand: the pen jumps in little steps, never glides
    if (draw) { mix(armL.a, .95, -.28, draw); mix(armL.b, .76, .3, draw); mix(armR.a, .97 + .05 * busy * Math.sin(q * 2.4), .1 + .13 * busy * Math.sin(q * 1.7), draw); mix(armR.b, .74 + .07 * busy * Math.sin(q * 3.1), -.1, draw); }
    if (hold) { mix(armL.a, 0, -2.4, hold); mix(armL.b, 0, .25 + .05 * Math.sin(t * 2), hold); }
    if (wipe) { mix(armR.a, 1.15, .3 * Math.sin(t * 3), wipe); mix(armR.b, .25, .35 * Math.sin(t * 3), wipe); }
    if (work) { mix(armL.a, 1.25, -.1, work); mix(armL.b, .3, .1, work); mix(armR.a, 1.3 + .16 * Math.sin(t * 2.1), .12 + .12 * Math.sin(t * 1.3), work); mix(armR.b, .35 + .2 * Math.sin(t * 2.1 + 1), -.1, work); }
    if (carry) { mix(armR.a, .3, .5, carry); mix(armR.b, 1.35, -.1, carry); if (sip) { mix(armR.a, 1.0, .12, sip); mix(armR.b, 1.85, -.05, sip); } }
    if (pour) { mix(armL.a, 1.0, 0, pour); mix(armL.b, .75, .06, pour); mix(armR.a, 1.55 + 1.1 * pull, 0, pour); mix(armR.b, .3, -.06, pour); }
    if (show) { mix(armL.a, 1.12, -.3, show); mix(armL.b, .5, .12, show); mix(armR.a, 1.12, .3, show); mix(armR.b, .5, -.12, show); }
    if (cheer) { const w = .22 * Math.sin(t * 13); mix(armL.a, 0, -2.5 + w, cheer); mix(armL.b, 0, -.2, cheer); mix(armR.a, 0, 2.5 + w, cheer); mix(armR.b, 0, .2, cheer); }
    if (wave && carry > .5) { mix(armL.a, 0, -2.35, wave); mix(armL.b, 0, -.3 - .5 * Math.sin(t * 10), wave); }      // a cup in the right hand: wave with the left
    else if (wave) { mix(armR.a, 0, 2.35, wave); mix(armR.b, 0, .3 + .5 * Math.sin(t * 10), wave); }
    head.position.y -= .045 * nod; head.position.z = -.03 * nod;
    if (lids) lids.scale.y = (t % 3.4) < .14 ? .12 : 1;     // the doodle eye blinks
  } };
}
