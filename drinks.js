// THE DRINKS COUNTER. Pretend drinks, no payment. Pick one, watch it being made, carry it, sip it, leave it on a table.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';
import { join, lathe, tube, SPOUTS } from './bar.js';

/* the menu. Rename a drink, change its colour, or change what the barista says here */
export const DRINKS = [
  { name: 'kopi', color: '#4A2C1A', says: 'one kopi, coming up', done: 'careful, it’s hot' },
  { name: 'teh tarik', color: '#C98A55', says: 'watch this, extra high', done: 'didn’t spill a drop' },
  { name: 'kombucha', color: '#E8792B', says: 'ooh, the fizzy one', done: 'mind the bubbles' },
];
export const COUNTER = { z: 2.61, from: 1.5, to: 4.7 };     // where you stand to order: anywhere along the bar
const MAKING = 3.3, MOST = 6;
// places you can leave a drink: [x from, x to, z from, z to, height]
const TOPS = [[1.27, 6.73, -.94, .04, .741], [1.55, 4.65, 2.98, 3.35, 1.047], [-10.58, -10.02, 2.92, 3.48, .315]];

const handle = (x, y, r) => new THREE.TorusGeometry(r, .0075, 6, 14).translate(x, y, 0);
const cups = [
  join([[lathe([[0, 0], [.036, 0], [.046, .012], [.052, .1], [.045, .1], [.042, .08]]), '#FFFBF2'], [tube(.043, .08, .004), DRINKS[0].color], [handle(.062, .052, .027), '#FFFBF2'], [tube(.0535, .062, .012, .0545), '#1F35B3']]),
  join([[tube(.041, 0, .012), '#DDE4DF'], [tube(.043, .012, .078, .048), DRINKS[1].color], [tube(.0482, .09, .02, .049), '#F0DDBD'], [handle(.06, .056, .028), '#DDE4DF']]),
  join([[tube(.036, 0, .01), '#DDE4DF'], [tube(.037, .01, .115, .043), DRINKS[2].color], [tube(.043, .125, .012, .0435), '#F6C48F'], [tube(.0045, .02, .17).rotateZ(-.16), '#1F35B3']]),
];
const jugShape = lathe([[0, 0], [.045, 0], [.05, .05], [.036, .1], [.04, .125], [.034, .12], [.03, .1], [0, .09]]);

export function makeDrinks(scene, me, you, crew, say, note) {
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), [coffee, tea] = crew, mesh = (g, m) => { const o = reflects(new THREE.Mesh(g, m)); o.visible = false; scene.add(o); return o; };
  const jug = mesh(jugShape, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: '#B9B7B1' }));
  const streams = DRINKS.map(d => mesh(new THREE.CylinderGeometry(.006, .004, 1, 8), new THREE.MeshLambertMaterial({ color: d.color }))), busyCups = [mesh(cups[0], paint), mesh(cups[1], paint)]; for (const c of busyCups) c.scale.setScalar(1.25);
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), 7); puffs.visible = false; puffs.frustumCulled = false; scene.add(puffs);
  const server = i => i === 0 ? coffee : tea, spout = i => i === 0 ? SPOUTS.kopi : i === 2 ? SPOUTS.kombucha : null, toMachine = (p, i) => Math.atan2(p.x - spout(i).x, p.z - spout(i).z - .1);
  const list = [], v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
  let tapping = false; const idle = {}; let making = null, held = null, sip = 0, clock = 0;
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
  function fall(o, from, to) { o.visible = true; o.position.copy(from).add(to).multiplyScalar(.5); const d = from.clone().sub(to), len = d.length(); o.scale.set(1, len, 1); o.quaternion.setFromUnitVectors(up, d.normalize()); }
  function pull(cup, flow) {                                // the jug goes high, the cup stays low
    tea.figure.right.getWorldPosition(v); jug.visible = true; jug.position.set(v.x, v.y - .03, v.z - .02); jug.rotation.x = flow ? -1.25 : -.3;
    if (flow) fall(streams[1], new THREE.Vector3(cup.x, jug.position.y + .03, jug.position.z - .125), new THREE.Vector3(cup.x, cup.y + .1, cup.z));
  }
  function working() {                                      // the cups they are busy with when nobody has ordered
    const s = SPOUTS.kopi; if (idle.brew) { busyCups[0].visible = true; busyCups[0].position.set(s.x, s.y, s.z); if (idle.drip) fall(streams[0], w.set(s.x, s.top, s.z), v.set(s.x, s.y + .06, s.z)); }
    if (idle.pull && tea.shown) { const c = busyCups[1]; c.visible = true; tea.figure.left.getWorldPosition(c.position); c.position.y -= .03; pull(c.position, true); }
  }
  return {
    get held() { return held; }, get making() { return !!making; }, get cups() { return list; },
    order(i) {
      if (making) return; if (held) drop(held);             // hands your old cup back
      while (list.length >= MOST) drop(list[0]);
      const mesh = reflects(new THREE.Mesh(cups[i], paint)); mesh.scale.setScalar(1.25); scene.add(mesh);
      const cup = { i, mesh, where: i === 1 ? 'barista' : 'top', k: 1, from: null, at: spout(i), born: 0 }; list.push(cup); making = { cup, t: 0, hatch: { x: Math.min(4.6, Math.max(1.6, me.x + .16)), y: 1.047, z: 3.03 } };
      say(server(i), DRINKS[i].says, true);
    },
    get sipping() { return !!sip; }, get brewing() { return !!idle.brew; },
    get canSip() { return !!held && held.k === 1; },
    /** what the drink button would do right now */
    get can() { return held ? held.k < 1 ? null : spot() ? 'put it down' : null : mine() ? 'pick it up' : null; },
    use() {
      const can = this.can;
      if (can === 'put it down') { const cup = held; held = null; move(cup, 'top', spot()); }
      if (can === 'pick it up') take(mine());
    },
    sip() { if (held && held.k === 1 && !sip) sip = .001; },
    /** you sit down to draw: it goes beside your paper, and back in your hand when you get up */
    rest(seat) { if (!held) return; const cup = held; held = null; sip = 0; cup.mineAgain = true; move(cup, 'top', { x: Math.min(6.7, Math.max(1.3, seat.x + seat.side * .17)), y: .741, z: seat.side > 0 ? .035 : -.935 }); },
    back() { const cup = list.find(c => c.mineAgain); if (cup) { cup.mineAgain = false; take(cup); } },
    /** returns 2 when it must be drawn at full speed, 1 for a slow drift of steam, 0 for nothing */
    step(dt) {
      clock += dt; let busy = 0; const ease = (o, k, to, s = 8) => { const d = to - o[k]; if (Math.abs(d) < .004) { o[k] = to; return; } o[k] += d * (1 - Math.exp(-dt * s)); if (o === me) busy = 2; };
      // what the two of them do all day: coffee at the machine, tea pulled high, a wipe in between
      const i = making?.cup.i, near = Math.min(far(coffee), far(tea)) < 2.2, a = clock % 15, b = (clock + 4) % 13; let brew = !making && !near && a < 9, pulling = !making && b < 8;
      if (making) {
        busy = 2; const t = making.t += dt, p = server(i); if (i === 1) pulling = t < MAKING - .3; else brew = i === 0 && t < 2.6; tapping = i === 2 && t < 2.6; making.flow = t > .7 && t < 2.5;
        if (t > MAKING) { const cup = making.cup; tapping = false; move(cup, 'top', making.hatch); making = null; cup.fresh = true; say(p, DRINKS[i].done, true); p.nodding = 1; }
      }
      ease(coffee.does, 'work', brew ? 1 : 0, 5); coffee.look = brew ? toMachine(coffee, 0) : undefined; ease(coffee.does, 'wipe', brew || near || making?.cup.i === 0 ? 0 : 1, 5);
      ease(tea.does, 'work', tapping ? 1 : 0, 5); tea.look = tapping ? toMachine(tea, 2) : undefined; ease(tea.does, 'pour', pulling ? 1 : 0, 6); tea.does.pull = pulling ? .5 - .5 * Math.cos(clock * 3.4) : 0; ease(tea.does, 'wipe', pulling || tapping || near ? 0 : 1, 5);
      idle.brew = !making && a > 1.2 && a < 8.6; idle.drip = !making && brew && a > 1.8 && a < 7.4; idle.pull = pulling && !making && tea.does.pour > .7;
      for (const cup of list) {
        cup.born += dt; if (cup.k < 1) { cup.k = Math.min(1, cup.k + dt / .6); busy = 2; }
        else if (cup.fresh) { cup.fresh = false; if (!held && !me.mode && far(cup.at) < 1.7) take(cup); else note(`your ${DRINKS[cup.i].name} is on the counter`); }
      }
      if (sip) { sip += dt / 1.7; busy = 2; if (sip >= 1) sip = 0; }
      ease(me, 'carry', held ? 1 : 0); me.sip = held && sip ? Math.min(1, Math.sin(sip * Math.PI) * 1.5) : 0;
      const last = list.at(-1); return busy || (last && last.born > MAKING && last.born < 18 ? 1 : 0);
    },
    /** puts cups in hands. Call after everyone has been posed */
    place() {
      jug.visible = puffs.visible = false; for (const o of [...streams, ...busyCups]) o.visible = false; working(); if (!list.length) return; you.root.updateMatrixWorld(true);
      for (const cup of list) {
        const { mesh } = cup;
        if (cup.where === 'hand') { you.right.getWorldPosition(v); v.y -= .06; mesh.rotation.set(0, 0, 0); mesh.rotation.order = 'YXZ'; mesh.rotation.y = me.heading; mesh.rotation.x = .75 * me.sip; mesh.visible = you.root.visible || cup.k < 1; }
        else if (cup.where === 'barista') { tea.figure.left.getWorldPosition(v); v.y -= .03; mesh.visible = tea.shown; }
        else { v.copy(cup.at); mesh.rotation.x = 0; mesh.visible = true; }
        if (cup.k < 1) { const k = swift(cup.k); w.copy(cup.from).lerp(v, k); w.y += .12 * Math.sin(k * Math.PI); v.copy(w); }
        mesh.position.copy(v);
      }
      if (making && making.cup.i === 1 && tea.shown) pull(making.cup.mesh.position, making.flow);
      if (making && making.cup.i !== 1 && making.flow) fall(streams[making.cup.i], w.set(making.cup.at.x, spout(making.cup.i).top, making.cup.at.z), v.set(making.cup.at.x, making.cup.at.y + .06, making.cup.at.z));
      const last = list.at(-1);                             // steam from the hot ones, bubbles from the kombucha
      if (last.born > MAKING && last.born < 18 && last.mesh.visible) {
        const fizz = last.i === 2, p = last.mesh.position; puffs.visible = true; puffs.material.color.set(fizz ? '#E8792B' : '#ffffff'); puffs.material.opacity = (fizz ? .7 : .28) * Math.min(1, (18 - last.born) / 3);
        for (let i = 0; i < 7; i++) { const t = (clock * (fizz ? .45 : .3) + i / 7) % 1, r = fizz ? .006 + .009 * ((i * 5) % 7) / 7 : .012 + .028 * t, k = r * Math.sin(Math.PI * Math.min(1, t * 1.02)); m4.makeScale(k, k, k).setPosition(p.x + (fizz ? .05 : .02) * Math.sin(i * 2.4 + t * 5), p.y + .13 + t * (fizz ? .5 : .24), p.z + .03 * Math.cos(i * 1.7 + t * 4)); puffs.setMatrixAt(i, m4); }
        puffs.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
