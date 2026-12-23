// THE DRINKS COUNTER. Pretend drinks, no payment. Pick one, watch it being made, carry it, sip it, leave it on a table.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';

/* the menu. Rename a drink, change its colour, or change what the barista says here */
export const DRINKS = [
  { name: 'kopi', color: '#4A2C1A', says: 'one kopi, coming up', done: 'careful, it’s hot' },
  { name: 'teh tarik', color: '#C98A55', says: 'watch this, extra high', done: 'didn’t spill a drop' },
  { name: 'kombucha', color: '#E8792B', says: 'ooh, the fizzy one', done: 'mind the bubbles' },
];
export const COUNTER = { x: 1.78, z: 2.25 };                 // where you stand to order
const HATCH = { x: 1.2, y: 1.0, z: 2.75 }, MAKING = 3, MOST = 6;
// places you can leave a drink: [x from, x to, z from, z to, height]
const TOPS = [[1.27, 6.73, -.94, .04, .741], [.33, 2.07, 2.7, 3.15, 1], [-8.28, -7.72, 2.07, 2.63, .315]];

const lathe = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20);
const tube = (r, y, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 20).translate(0, y + h / 2, 0);
const handle = (x, y, r) => new THREE.TorusGeometry(r, .0075, 6, 14).translate(x, y, 0);
function join(parts) {                                      // one shape with its colours painted on: cheap to draw
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [g, color] of parts) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); c.set(color); for (let i = 0; i < n.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
}
const cups = [
  join([[lathe([[0, 0], [.036, 0], [.046, .012], [.052, .1], [.045, .1], [.042, .08]]), '#FFFBF2'], [tube(.043, .08, .004), DRINKS[0].color], [handle(.062, .052, .027), '#FFFBF2'], [tube(.0535, .062, .012, .0545), '#1F35B3']]),
  join([[tube(.041, 0, .012), '#DDE4DF'], [tube(.043, .012, .078, .048), DRINKS[1].color], [tube(.0482, .09, .02, .049), '#F0DDBD'], [handle(.06, .056, .028), '#DDE4DF']]),
  join([[tube(.036, 0, .01), '#DDE4DF'], [tube(.037, .01, .115, .043), DRINKS[2].color], [tube(.043, .125, .012, .0435), '#F6C48F'], [tube(.0045, .02, .17).rotateZ(-.16), '#1F35B3']]),
];
const jugShape = lathe([[0, 0], [.045, 0], [.05, .05], [.036, .1], [.04, .125], [.034, .12], [.03, .1], [0, .09]]);

export function makeDrinks(scene, me, you, barista, say, note) {
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const jug = new THREE.Mesh(jugShape, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), stream = new THREE.Mesh(new THREE.CylinderGeometry(.006, .004, 1, 8), new THREE.MeshLambertMaterial());
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), 7);
  jug.visible = stream.visible = puffs.visible = false; puffs.frustumCulled = false; scene.add(reflects(jug), reflects(stream), puffs);
  const list = [], v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
  let making = null, held = null, sip = 0, clock = 0;
  const swift = k => k * k * (3 - 2 * k), far = p => Math.hypot(p.x - me.x, p.z - me.z);
  const move = (cup, where, at) => { cup.from = cup.mesh.position.clone(); cup.k = 0; cup.where = where; cup.at = at; };
  const drop = cup => { scene.remove(cup.mesh); const i = list.indexOf(cup); if (i >= 0) list.splice(i, 1); if (held === cup) held = null; };
  const free = p => !list.some(c => c.where === 'top' && Math.hypot(c.at.x - p.x, c.at.z - p.z) < .12);
  function spot() {                                         // the nearest place to leave it, if there is one within reach
    let best = null, near = 1.2;
    for (const [x0, x1, z0, z1, y] of TOPS) { const p = { x: Math.min(x1, Math.max(x0, me.x)), y, z: Math.min(z1, Math.max(z0, me.z)) }, d = far(p); if (d < near) { near = d; best = { ...p, x0, x1 }; } }
    if (best) for (const step of [0, .14, -.14, .28, -.28, .42, -.42]) { const x = best.x + step; if (x >= best.x0 && x <= best.x1 && free({ x, z: best.z })) return { x, y: best.y, z: best.z }; }
    return null;
  }
  const mine = () => list.filter(c => c.where === 'top' && c.k === 1 && far(c.at) < 1.25).sort((a, b) => far(a.at) - far(b.at))[0];
  const take = cup => { held = cup; move(cup, 'hand'); };
  return {
    get held() { return held; }, get making() { return !!making; }, get cups() { return list; },
    order(i) {
      if (making) return; if (held) drop(held);             // hands your old cup back
      while (list.length >= MOST) drop(list[0]);
      const mesh = reflects(new THREE.Mesh(cups[i], paint)); mesh.scale.setScalar(1.25); scene.add(mesh);
      const cup = { i, mesh, where: 'barista', k: 1, from: null, at: null, born: 0 }; list.push(cup); making = { cup, t: 0 };
      jug.material.color.set(['#B9B7B1', '#B9B7B1', '#5A3A22'][i]); stream.material.color.set(DRINKS[i].color); say(barista, DRINKS[i].says, true);
    },
    /** what the drink button would do right now */
    get can() { return held ? held.k < 1 ? null : spot() ? 'put it down' : 'sip' : mine() ? 'pick it up' : null; },
    use() {
      const can = this.can; if (can === 'sip') this.sip();
      if (can === 'put it down') { const cup = held; held = null; move(cup, 'top', spot()); }
      if (can === 'pick it up') take(mine());
    },
    sip() { if (held && held.k === 1 && !sip) sip = .001; },
    /** you sit down to draw: it goes beside your paper, and back in your hand when you get up */
    rest(seat) { if (!held) return; const cup = held; held = null; sip = 0; cup.mineAgain = true; move(cup, 'top', { x: Math.min(6.7, Math.max(1.3, seat.x + seat.side * .17)), y: .741, z: seat.side > 0 ? .035 : -.935 }); },
    back() { const cup = list.find(c => c.mineAgain); if (cup) { cup.mineAgain = false; take(cup); } },
    /** returns 2 when it must be drawn at full speed, 1 for a slow drift of steam, 0 for nothing */
    step(dt) {
      clock += dt; let busy = 0; const b = barista.does, ease = (o, k, to, s = 8) => { const d = to - o[k]; if (Math.abs(d) < .004) { o[k] = to; return; } o[k] += d * (1 - Math.exp(-dt * s)); if (o === me) busy = 2; };
      if (making) {
        busy = 2; const t = making.t += dt, i = making.cup.i; ease(b, 'pour', t < MAKING - .3 ? 1 : 0, 10);
        b.pull = i === 1 ? .5 - .5 * Math.cos(Math.max(0, t - .4) / 2.2 * Math.PI * 6) : .3; making.flow = t > .5 && t < 2.55;
        if (t > MAKING) { const cup = making.cup; making = null; move(cup, 'top', { ...HATCH }); cup.fresh = true; say(barista, DRINKS[i].done, true); barista.nodding = 1; }
      } else { ease(b, 'pour', 0); }
      ease(b, 'wipe', making || far(barista) < 2.4 || Math.sin(clock * .35) < -.3 ? 0 : 1, 5);
      for (const cup of list) {
        cup.born += dt; if (cup.k < 1) { cup.k = Math.min(1, cup.k + dt / .45); busy = 2; }
        else if (cup.fresh) { cup.fresh = false; if (!held && !me.mode && far(HATCH) < 1.7) take(cup); else note(`your ${DRINKS[cup.i].name} is on the counter`); }
      }
      if (sip) { sip += dt / 1.7; busy = 2; if (sip >= 1) sip = 0; }
      ease(me, 'carry', held ? 1 : 0); me.sip = held && sip ? Math.min(1, Math.sin(sip * Math.PI) * 1.5) : 0;
      const last = list.at(-1); return busy || (last && last.born > MAKING && last.born < 18 ? 1 : 0);
    },
    /** puts cups in hands. Call after everyone has been posed */
    place() {
      jug.visible = stream.visible = puffs.visible = false; if (!list.length) return; you.root.updateMatrixWorld(true);
      for (const cup of list) {
        const { mesh } = cup;
        if (cup.where === 'hand') { you.right.getWorldPosition(v); v.y -= .06; mesh.rotation.set(0, 0, 0); mesh.rotation.order = 'YXZ'; mesh.rotation.y = me.heading; mesh.rotation.x = .75 * me.sip; mesh.visible = you.root.visible || cup.k < 1; }
        else if (cup.where === 'barista') { barista.figure.left.getWorldPosition(v); v.y -= .03; mesh.visible = barista.shown; }
        else { v.copy(cup.at); mesh.rotation.x = 0; mesh.visible = true; }
        if (cup.k < 1) { const k = swift(cup.k); w.copy(cup.from).lerp(v, k); w.y += .12 * Math.sin(k * Math.PI); v.copy(w); }
        mesh.position.copy(v);
      }
      if (making && barista.shown) {
        const cup = making.cup.mesh.position; barista.figure.right.getWorldPosition(v); jug.visible = true; jug.position.set(v.x, v.y - .03, v.z - .02); jug.rotation.x = making.flow ? -1.25 : -.3;
        if (making.flow) { v.set(cup.x, jug.position.y + .03, jug.position.z - .125); w.set(cup.x, cup.y + .1, cup.z); stream.visible = true; stream.position.copy(v).add(w).multiplyScalar(.5); const d = v.clone().sub(w), len = d.length(); stream.scale.set(1, len, 1); stream.quaternion.setFromUnitVectors(up, d.normalize()); }
      }
      const last = list.at(-1);                             // steam from the hot ones, bubbles from the kombucha
      if (last.born > MAKING && last.born < 18 && last.mesh.visible) {
        const fizz = last.i === 2, p = last.mesh.position; puffs.visible = true; puffs.material.color.set(fizz ? '#E8792B' : '#ffffff'); puffs.material.opacity = (fizz ? .7 : .28) * Math.min(1, (18 - last.born) / 3);
        for (let i = 0; i < 7; i++) { const t = (clock * (fizz ? .45 : .3) + i / 7) % 1, r = fizz ? .006 + .009 * ((i * 5) % 7) / 7 : .012 + .028 * t, k = r * Math.sin(Math.PI * Math.min(1, t * 1.02)); m4.makeScale(k, k, k).setPosition(p.x + (fizz ? .05 : .02) * Math.sin(i * 2.4 + t * 5), p.y + .13 + t * (fizz ? .5 : .24), p.z + .03 * Math.cos(i * 1.7 + t * 4)); puffs.setMatrixAt(i, m4); }
        puffs.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
