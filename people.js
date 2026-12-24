// THE PEOPLE. New laidoodle stick figures, never anyone's doodle. At most five at the long table:
// (plus two baristas behind the bar, and three doodlers resting in the corner of the art space)
// two introverts who never leave their seats, and up to three doodlers who mingle, drop in to draw, then wander off. The host goes round saying hi.
import * as THREE from './vendor/three.module.min.js';
import { reflects } from './surfaces.js';
import { makeFigure } from './figure.js';
import { keepInside, route, clearView } from './walk.js';

const BLUE = '#1F35B3', PINK = '#E4566A';
const pick = a => a[Math.floor(Math.random() * a.length)], between = (a, b) => a + Math.random() * (b - a), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from)), toward = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
// stools at the long table. side 1 is the window side, -1 the long-paper side
const stool = (x, side) => ({ x, side, z: side > 0 ? .37 : -1.27, stand: { x, z: side > 0 ? .9 : -1.8 }, heading: side > 0 ? 0 : Math.PI, by: null });
export const quiet = [stool(1.9, 1), stool(1.9, -1)];
export const seats = [stool(3.3, 1), stool(4.7, -1), stool(6.1, 1), stool(3.3, -1), stool(4.7, 1), stool(6.1, -1)];
const LINES = {
  host: ['hi! so glad you came', 'we draw badly, together', 'have you seen the long papers?', 'take your time, stay as long as you like'],
  doodler: ['it was meant to be a cat', 'I have no plan at all', 'the wobbly lines are the best ones', 'I only came to draw one star'],
  barista: ['hello! thirsty?', 'the kopi is good today', 'have a look around, then come say hi'],
  rester: ['shh, resting my drawing hand', 'five more minutes', 'this corner is the best one', 'come, sit. no rush'],
  moving: ['here, take mine', 'all yours, I need to stretch'],
  introvert: ['…hi', '(a tiny nod)', '(turns the paper so you can see)'],
};
// what they say when you do something. Resters and baristas have their own words, introverts only nod
const REACT = {
  jump: ['boing!', 'wheee', 'mind the lamps!', 'my turn'],
  spin: ['whoa!', 'do that again!', 'okay, show-off!'],
  sit: ['good idea', 'floor is the best seat', 'scooch over a bit'],
  wave: ['hi hi!', 'hello you!', 'heyyy'],
  rester: { jump: ['so much energy'], spin: ['I got dizzy watching that'], sit: ['now you get it'], wave: ['hi. not getting up'] },
  barista: { jump: ['careful, hot drinks!'], spin: ['whoa!'], sit: ['comfy down there?'], wave: ['hello! thirsty?'] },
};

/** art: places worth standing at, each { x, z, front }. say(person, words): shows a speech bubble. sketch(person, dt): draws a bit more of their doodle, true while the pen moves. full(seat): your scribble is there. drew(seat): somebody there has a doodle to show */
export function makePeople(art, say, sketch = () => true, full = () => false, drew = () => false) {
  const add = (role, color, has, size, at) => ({ role, color, figure: makeFigure(color, has), size, x: 0, z: 0, heading: 0, steps: Math.random() * 6, go: 0, path: [], at: null, seat: null, sat: 0, doing: 'stand', wait: 0, held: 0, stuck: 0, visits: 0, hush: 0, line: 0, t: Math.random() * 9,
    does: { sit: 0, draw: 0, wave: 0, hold: role === 'host' ? 1 : 0, talk: 0, nod: 0, pour: 0, pull: 0, wipe: 0, work: 0, cheer: 0, ground: 0, air: 0, squat: 0, show: 0 }, waving: 0, nodding: 0, talking: 0, y: 0, vy: 0, hop: 0, cheering: 0, bored: 0, showing: 0, soon: null, join: null, ...at });
  const sitting = (s, wait) => { return { x: s.x, z: s.z, heading: s.heading, seat: s, sat: 1, doing: 'draw', wait }; };
  const rest = (how, color, size, y, spot, heading) => add('rester', color, [], size, { ...spot, heading, home: heading, doing: 'rest', sat: 1, wait: Infinity, low: y, how, hush: 6, seat: { stand: how === 'lounge' ? { x: -11.4, z: -2 } : { x: -9.9, z: 1.9 } } });
  const people = [
    add('host', BLUE, ['eye'], 1.04, { x: 6.9, z: 1.8, heading: toward({ x: 6.9, z: 1.8 }, { x: 9.6, z: 2.8 }), wait: 7, hush: 1 }),
    add('introvert', BLUE, ['headphones', 'pen'], .97, sitting(quiet[0], Infinity)),
    add('introvert', PINK, ['headphones', 'pen'], .94, sitting(quiet[1], Infinity)),
    add('doodler', PINK, ['pen'], 1, sitting(seats[0], 18)),
    add('doodler', BLUE, ['pen'], .93, sitting(seats[1], 40)),
    add('doodler', PINK, ['pen'], 1.03, { x: -4.6, z: 1.2, heading: 1.2, wait: 3 }),
    add('barista', PINK, ['apron'], 1, { x: 3.95, z: 3.81, doing: 'serve' }),       // coffee
    add('barista', BLUE, ['apron'], 1.02, { x: 2.1, z: 3.81, doing: 'serve' }),      // tea, and the taps
    rest('hug', PINK, .97, .15, { x: -9.58, z: 2.76 }, 1.0), rest('lean', BLUE, 1, .15, { x: -10.65, z: 2.47 }, .1), rest('lounge', PINK, 1, .53, { x: -12.16, z: -2.5 }, Math.PI),
  ];
  for (const p of people) if (p.seat) p.seat.by = p;

  function walk(p, to) { const end = keepInside({ x: to.x, z: to.z }); p.path = route({ x: p.x, z: p.z }, end); p.end = end; p.doing = 'walk'; p.stuck = 0; }
  const taken = (spot, p) => people.some(o => o !== p && gap(o.doing === 'walk' && o.end || o, spot) < .8);
  function next(p) {
    if (p.bye) return arrive(p);
    p.friend = null; p.at = null; p.face = null;
    if (p.role === 'doodler' && p.visits <= 0) {            // done mingling: any free seat
      const free = seats.filter(s => !s.by), s = pick(free.filter(s => !full(s))) || pick(free); if (s) { s.by = p; p.seat = s; return walk(p, s.stand); }
    }
    p.visits--;
    const friends = people.filter(o => o !== p && !o.friend && (o.sat === 1 && o.wait > 14 || o.doing === 'stand' && !o.held) && o !== p.last);
    if (friends.length && Math.random() < (p.role === 'host' ? .7 : .4)) {
      const o = p.friend = p.last = pick(friends), side = Math.random() < .5 ? -.45 : .45;
      if (o.sat) return walk(p, { x: o.seat.stand.x + side, z: o.seat.stand.z });
      o.friend = p; o.wait = Math.max(o.wait, gap(p, o) / .8 + 7);         // waits for whoever is coming over
      const a = Math.atan2(p.x - o.x, p.z - o.z); return walk(p, { x: o.x + Math.sin(a), z: o.z + Math.cos(a) });
    }
    const spots = art.filter(s => !taken(s, p) && gap(s, p) > 1.2), s = pick(spots.length ? spots : art); p.at = s; walk(p, s);
  }
  function arrive(p) {
    p.path = [];
    if (p.bye) { p.doing = 'stand'; p.wait = Infinity; p.face = p.bye.me; p.bye.here = true; return; }
    if (p.join) {                                           // here to sit on the floor with you
      p.join = null; p.wait = between(20, 32); if (!sitter) { p.doing = 'stand'; p.wait = .6; return; }
      p.doing = 'floor'; p.face = sitter; p.hush = 25; say(p, pick(REACT.sit), false); return;
    }
    if (p.seat && gap(p, p.seat.stand) < .4) { p.doing = 'sit'; p.from = { x: p.x, z: p.z }; return; }
    if (p.seat) return walk(p, p.seat.stand);
    p.doing = 'stand'; p.wait = between(4, 8);
    if (p.friend && gap(p, p.friend) < 2) { p.face = p.friend; p.talking = p.wait - .5; if (!p.friend.sat) { p.friend.face = p; p.friend.wait = p.wait; } else if (p.friend.role === 'introvert') p.friend.nodding = 1; }
    else if (p.at) p.face = { x: p.x - p.at.front.x, z: p.z - p.at.front.z };
  }
  /** say hi to someone who is close by */
  function greet(p, me, words = true, asked = true) {
    p.hush = 22; const shows = p.doing === 'draw' && drew(p.seat); if (shows) { for (const o of people) o.showing = 0; p.showing = 5.5; }      // turns round and holds up what they made
    if (p.role === 'introvert') p.nodding = 1; else { p.waving = 1.7; if (!p.sat) p.held = 4; }
    if (words) say(p, shows && p.role === 'introvert' ? LINES.introvert[2] : LINES[p.role][p.line++ % LINES[p.role].length], asked);
  }
  /** you are leaving: the host drops everything and hurries over to { x, z }. unseen: nobody can see them now, so they may start from closer by. bye.here turns true when they are with you */
  function seeOff(me, to, unseen) {
    const p = people[0]; if (p.friend?.friend === p) p.friend.friend = null;
    Object.assign(p, { friend: null, join: null, at: null, face: null, soon: null, held: 0, talking: 0, waving: 0, cheering: 0, hush: 999, bye: { me, here: false } }); walk(p, to);
    let left = 0; const way = [{ x: p.x, z: p.z }, ...p.path]; for (let i = 1; i < way.length; i++) left += gap(way[i - 1], way[i]);
    if (unseen) for (left -= 4.6; left > 0 && p.path.length;) { const q = p.path[0], d = gap(p, q); if (d > left) { p.x += (q.x - p.x) * left / d; p.z += (q.z - p.z) * left / d; } else { p.x = q.x; p.z = q.z; p.path.shift(); } left -= d; }
    return p;
  }
  /** you stayed after all */
  function stay() { const p = people[0]; if (!p.bye) return; p.bye = null; p.doing = 'stand'; p.path = []; p.wait = 3; p.hush = 20; }
  let sitter = null;                                        // you, while you sit on the floor
  const sees = (p, me) => clearView({ x: p.x, y: 1.2, z: p.z }, { x: me.x - p.x, y: 0, z: me.z - p.z }) > .97;
  /** you did something: 'jump', 'spin', 'sit' or 'wave'. Whoever can see it reacts, the nearest first */
  function notice(what, me) {
    const reach = { jump: 4, spin: 6, sit: 4, wave: 6.5 }[what];
    const near = people.filter(p => gap(p, me) < reach && p.doing !== 'sit' && p.doing !== 'rise' && !p.does.pour && p.look === undefined && sees(p, me)).sort((a, b) => gap(a, me) - gap(b, me));
    let spoken = false;
    for (const p of near) {
      if (what !== 'wave' && p.bored > 0) continue;         // jumping all day: they get on with their own things
      const chatty = !spoken && p.role !== 'introvert' && !(what === 'sit' && p.role !== 'rester' && p.role !== 'barista'); spoken ||= chatty; p.hush = Math.max(p.hush, 8);
      p.soon = { what, chatty, in: .12 + gap(p, me) * .07 + Math.random() * .22 };
    }
    if (what !== 'sit') return;
    sitter = me; const f = me.heading, room = 2 - people.filter(p => p.join || p.doing === 'floor').length;      // up to two come and sit with you, where you can see them
    const free = people.filter(p => !p.bye && (p.role === 'host' || p.role === 'doodler') && !p.seat && !p.join && (p.doing === 'walk' || p.doing === 'stand') && gap(p, me) < 7).sort((a, b) => gap(a, me) - gap(b, me));
    const spots = [.85, -.85, 1.7, -1.7, 0].map(a => ({ x: me.x - 1.15 * Math.sin(f + a), z: me.z - 1.15 * Math.cos(f + a) })).map(s => ({ s, q: keepInside({ ...s }) })).filter(({ s, q }) => gap(s, q) < .3 && gap(q, me) > .85 && sees(q, me) && !people.some(o => gap(o.join || o, q) < .75 && !free.includes(o))).map(({ q }) => q);
    for (const p of free.slice(0, room)) { const q = spots.shift(); if (!q) break; if (p.friend) { if (p.friend.friend === p) p.friend.friend = null; p.friend = null; } p.at = null; p.join = q; p.held = 0; p.talking = 0; walk(p, q); }
  }
  function react(p, me, { what, chatty }) {
    if (p.doing === 'sit' || p.doing === 'rise') return; if (what !== 'wave') p.bored = what === 'jump' ? 2.4 : 1.2;
    const up = !p.sat && p.doing !== 'floor' && p.role !== 'barista', turn = s => { if (up && !p.join) p.held = Math.max(p.held, s); };
    if (p.role === 'introvert') p.nodding = 1;
    else if (what === 'wave') { p.waving = 1.6; turn(1.7); }
    else if (what === 'sit') p.nodding = 1;
    else if (p.role === 'rester') { if (what === 'spin') p.waving = 1.2; else p.nodding = 1; }
    else if (what === 'spin') { p.cheering = 1.5; turn(1.6); if (up) p.hop = 1; }
    else if (up && !p.join && Math.random() < .7) { turn(1.1); p.hop = 1; }
    else if (up) { turn(.9); p.nodding = 1; } else p.cheering = .8;
    if (chatty) say(p, pick((REACT[p.role] || REACT)[what]), what === 'wave');
  }
  /** you want this seat: whoever has it gets up for you. Then the seat is yours */
  function claim(s, me) {
    const o = s.by; if (o === me) return true; if (!o) { s.by = me; return true; }
    if (o.doing === 'draw') { o.wait = 0; o.showing = 0; o.waving = 1; say(o, LINES.moving[o.line++ % 2], true); }
    else if (o.doing === 'walk') { o.seat = null; o.visits = 2; s.by = me; next(o); return true; }
    return false;
  }
  function step(p, dt, me) {
    if (p.soon && (p.soon.in -= dt) < 0) { const s = p.soon; p.soon = null; react(p, me, s); }
    p.bored -= dt; if (p.hop > 0 && !p.y && p.does.squat > .75) { p.hop = 0; p.vy = 2.7; p.y = .001; }
    if (p.y) { p.vy -= 9.4 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = p.vy = 0; p.does.squat = 1; } }
    p.t += dt; p.hush -= dt; const was = { x: p.x, z: p.z }, d = gap(p, me);
    if (p.hush < 0 && d < (p.role === 'host' ? 3 : p.role === 'barista' ? 1.9 : 1.7) && p.doing !== 'sit' && p.doing !== 'rise') greet(p, me, p.role === 'host' || p.role === 'barista', false);
    let face = null, moving = false;
    if (p.join && !me.down) { p.join = null; p.doing = 'stand'; p.path = []; p.wait = .5; p.face = null; }      // you got up before they arrived
    if (p.held > 0 && p.doing !== 'floor') { p.held -= dt; face = toward(p, me); }
    else if (p.doing === 'walk') {
      const q = p.path[0];
      if (!q) arrive(p);
      else if (gap(p, q) < (p.path.length > 1 ? .12 : .07)) p.path.shift();
      else { const v = Math.min(p.bye ? 2.3 : p.role === 'host' ? 1.05 : .92, gap(p, q) * 3 + .2) * dt / gap(p, q); p.x += (q.x - p.x) * v; p.z += (q.z - p.z) * v; moving = true; face = toward(p, q); }
    } else if (p.doing === 'floor') { p.wait -= dt; face = toward(p, me); if (p.wait <= 0 || !me.down || gap(p, me) > 2.4) { p.doing = 'stand'; p.wait = .8 + Math.random() * .5; p.face = null; } }
    else if (p.doing === 'stand') { p.wait -= dt; if (p.face) face = toward(p, p.face); if (p.wait <= 0) next(p); }
    else if (p.doing === 'draw') {
      if (p.showing > 0) { p.showing = d > 3.2 ? 0 : p.showing - dt; p.does.busy = 0; face = toward(p, me.eye || me); }
      else { p.wait -= dt; p.does.busy = sketch(p, dt) ? 1 : 0; face = p.seat.heading; if (p.wait <= 0) p.doing = 'rise'; }
    }
    if (p.doing === 'sit' || p.doing === 'rise') {
      p.sat = Math.min(1, Math.max(0, p.sat + (p.doing === 'sit' ? dt : -dt) / .8)); const s = p.seat, k = p.sat * p.sat * (3 - 2 * p.sat), a = p.doing === 'sit' ? p.from : s.stand;
      p.x = a.x + (s.x - a.x) * k; p.z = a.z + (s.z - a.z) * k; face = s.heading;
      if (p.doing === 'sit' && p.sat === 1) { p.doing = 'draw'; p.wait = between(25, 50); }
      if (p.doing === 'rise' && p.sat === 0) { s.by = null; p.seat = null; p.visits = 2 + Math.floor(Math.random() * 3); next(p); }
    } else if (!p.sat && p.doing !== 'floor') {                                    // nobody walks through anybody: they step aside, for you too
      for (const o of [me, ...people]) if (o !== p && !o.sat) { const g = gap(p, o); if (g < .55 && g > 1e-3) { const k = Math.min(.55 - g, dt * 1.4), side = moving ? .8 : 0; p.x += ((p.x - o.x) - side * (p.z - o.z)) / g * k; p.z += ((p.z - o.z) + side * (p.x - o.x)) / g * k; } }
      if (p.x !== was.x || p.z !== was.z) keepInside(p, was);
      if (moving && gap(p, was) < .25 * dt) { if ((p.stuck += dt) > 1) { if (p.seat) walk(p, p.seat.stand); else { p.doing = 'stand'; p.wait = .5; p.path = []; } } } else p.stuck = Math.max(0, p.stuck - dt);
    }
    if (p.role === 'barista') face = p.look ?? (d < 3.5 && !p.does.pour ? Math.max(-.7, Math.min(.7, toward(p, me))) : 0);      // stays behind the counter
    if (face !== null) p.heading += turnBy(p.heading, face) * (1 - Math.exp(-dt * 7));
    const went = p.doing === 'sit' || p.doing === 'rise' ? 0 : gap(p, was); p.steps = (p.steps + went * 4.6 / p.size) % (Math.PI * 2);
    p.go += (Math.min(1, went / dt / .7) - p.go) * (1 - Math.exp(-dt * 9));
    p.waving -= dt; p.talking -= dt; p.nodding = Math.max(0, p.nodding - dt * .9);
    const ease = (k, to) => { p.does[k] += (to - p.does[k]) * (1 - Math.exp(-dt * 8)); };
    if (p.low) p.does.rest ||= { how: p.how, y: p.low };
    p.does.sit = p.sat * p.sat * (3 - 2 * p.sat); ease('draw', p.doing === 'draw' && !(p.showing > 0) ? 1 : 0); ease('show', p.showing > 0 ? 1 : 0); ease('wave', p.waving > 0 ? 1 : 0); ease('talk', p.talking > 0 && p.doing === 'stand' ? 1 : 0);
    ease('cheer', p.cheering > 0 ? 1 : 0); p.cheering -= dt; ease('ground', p.doing === 'floor' ? 1 : 0); ease('air', p.y ? 1 : 0); p.does.squat += ((p.hop > 0 && !p.y ? 1 : 0) - p.does.squat) * (1 - Math.exp(-dt * (p.hop > 0 ? 20 : 13)));
    p.does.nod = Math.sin(p.nodding * Math.PI) ** 2; p.does.t = p.t;
  }
  return { people, greet, claim, notice, seeOff, stay, step(dt, me) { if (!me.down) sitter = null; for (const p of people) step(p, dt, me); } };
}

/** Draws everyone with a handful of shared shapes, so six people cost a phone about as much as one. */
export function drawPeople(scene, people, shade) {
  const shared = new Map(), hidden = new THREE.Matrix4().makeScale(0, 0, 0), color = new THREE.Color();
  for (const p of people) p.figure.root.traverse(m => { if (!m.isMesh) return; if (!shared.has(m.geometry)) shared.set(m.geometry, []); shared.get(m.geometry).push([m, p]); });
  const pen = new THREE.MeshLambertMaterial(), all = [];
  pen.onBeforeCompile = s => {                              // whoever stands in the way is drawn with holes, like a light pencil: much cheaper than glass
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float solid; varying float vSolid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSolid = solid;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSolid;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vSolid < .995 && fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.0671, .00584)))) > vSolid) discard;');
  };
  for (const [shape, list] of shared) {
    const own = shape.clone(), solid = new THREE.InstancedBufferAttribute(new Float32Array(list.length).fill(1), 1); own.setAttribute('solid', solid);
    const top = new THREE.InstancedMesh(own, pen, list.length);
    list.forEach(([m], i) => top.setColorAt(i, color.copy(m.material.color)));
    top.frustumCulled = false; scene.add(reflects(top)); all.push([top, list, solid]);
  }
  const spots = new THREE.InstancedMesh(shade.geometry, shade.material, people.length); spots.renderOrder = shade.renderOrder; spots.frustumCulled = false; scene.add(spots);
  const flat = new THREE.Matrix4(), v = new THREE.Vector3(), view = new THREE.Frustum(), vp = new THREE.Matrix4(), round = new THREE.Sphere(v, .95);
  /** returns whether anyone is on screen */
  let then = 0;
  return (camera, camYaw, me) => {
    const now = performance.now(), quick = 1 - Math.exp(-Math.min(.1, (now - then) / 1000) * 9); then = now; const cx = camera.position.x, cz = camera.position.z, wx = me.x - cx, wz = me.z - cz, way = Math.hypot(wx, wz) || 1;
    camera.updateMatrixWorld(); view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let seen = false;
    people.forEach((p, i) => {
      v.set(p.x, .8, p.z); const far = Math.hypot(p.x - cx, p.z - cz), along = ((p.x - cx) * wx + (p.z - cz) * wz) / way, beside = Math.abs((p.x - cx) * wz - (p.z - cz) * wx) / way;
      let to = Math.min(1, Math.max(0, (far - .8) / .9)); if (me.lean < .3 && along > 0 && along < way - .35 && beside < .5) to = Math.min(to, .16);      // too close to the camera, or between it and you
      p.solid ??= 1; p.solid += (to - p.solid) * quick; if (Math.abs(to - p.solid) > .01) seen = true; else p.solid = to; p.shown = p.solid > .02; if (p.shown && view.intersectsSphere(round)) seen = true;
      const r = p.figure.root; r.position.set(p.x, p.y, p.z); r.scale.setScalar(p.size); p.figure.pose(p.heading, p.steps, p.go, camYaw, p.does); r.updateMatrixWorld(true);
      const k = p.solid * (1 - p.sat); flat.makeRotationX(-Math.PI / 2).scale(v.set(k, k, k)).setPosition(p.x, .02, p.z); spots.setMatrixAt(i, flat);
    });
    for (const [top, list, solid] of all) { list.forEach(([m, p], i) => { top.setMatrixAt(i, p.shown ? m.matrixWorld : hidden); solid.array[i] = p.solid; }); top.instanceMatrix.needsUpdate = solid.needsUpdate = true; }
    spots.instanceMatrix.needsUpdate = true; return seen;
  };
}
