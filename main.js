// THE GALLERY. Third person: you see your stick figure from behind and walk it around the room.
// Light and shadows were painted into the pictures beforehand (see blender/), so the phone only draws flat pictures.
import * as THREE from './vendor/three.module.min.js';
import { START, keepInside, route, clearView } from './walk.js';
import { makeFigure } from './figure.js';
import { makePeople, drawPeople, seats, quiet } from './people.js';
import { makeTable, asPicture, PENS, TOP } from './table.js';
import { makeDrinks, DRINKS, COUNTER } from './drinks.js';
import { makeBar, makeLamps } from './bar.js';
import { makeStreet } from './outside.js';
import { concrete, pieces, finish, plainInMirror, reflects, drawMirror, shared } from './surfaces.js';
import { canShow, closeUp } from './pictures.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('world'), stick = $('stick'), knob = stick.firstElementChild, meter = $('meter');
const touch = navigator.maxTouchPoints > 0 && matchMedia('(any-pointer: coarse)').matches;
const fail = text => { $('how').textContent = text; $('go').hidden = true; };

/* ---------- 1 stage ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { fail('This browser can’t show 3D. Try opening the link in Safari or Chrome.'); throw e; }
const scene = new THREE.Scene(); scene.background = new THREE.Color('#eef2f1');
const camera = new THREE.PerspectiveCamera(55, 1, .08, 140); camera.rotation.order = 'YXZ';
const me = { ...START, yaw: 1.2, pitch: -.17, heading: 1.2, steps: 0, go: 0, sat: 0, lean: 0, carry: 0, sip: 0, mode: null };   // yaw and pitch: where the camera looks. heading: where the figure faces

let sideways = false, sharp = Math.min(devicePixelRatio, 2), dirty = true, playing = false, handTurned = false;
function resize() {
  const w = innerWidth, h = innerHeight;
  sideways = touch && h > w;
  stage.classList.toggle('sideways', sideways);
  const W = sideways ? h : w, H = sideways ? w : h;
  Object.assign(stage.style, { width: W + 'px', height: H + 'px', left: sideways ? w + 'px' : 0 });
  $('turn').hidden = !sideways || handTurned;
  stage.inert = !$('turn').hidden;
  renderer.setPixelRatio(sharp); renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.fov = camera.aspect > 1 ? 55 : 68; camera.updateProjectionMatrix();
  restStick(); if (!$('closer').hidden) place(); dirty = true;
}
// a finger position on the screen -> the same position inside the (maybe turned) stage
const local = e => sideways ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };

/* ---------- 2 the room ---------- */
const solid = [], art = [];          // what a tap can hit: solid shapes, and pictures you can look at closely
const loader = new THREE.TextureLoader();
const picture = async src => { const t = await loader.loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
const get = async (src, as) => { const r = await fetch(src); if (!r.ok) throw new Error(`${src} ${r.status}`); return r[as](); };
// the pens painted onto the table would lie on top of your drawing, so they are left out. The mugs stay
function clearPaper(g) {
  const p = g.attributes.position, i = g.index.array, on = v => { const x = p.getX(v), y = p.getY(v), z = p.getZ(v); return y > .7405 && y < .765 && x > 1.41 && x < 6.59 && z > -.84 && z < -.03 && Math.hypot(x - 2.4, z + .82) > .09 && Math.hypot(x - 6.2, z + .05) > .09; };
  const left = []; for (let t = 0; t < i.length; t += 3) if (!(on(i[t]) && on(i[t + 1]) && on(i[t + 2]))) left.push(i[t], i[t + 1], i[t + 2]);
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(left), 1));
}
async function build() {
  const [plan, bin, floor, walls, things, light, oak, trowel] = await Promise.all([get('room/room.json', 'json'), get('room/room.bin', 'arrayBuffer'), ...['floor', 'walls', 'things', 'art-light', 'oak', 'plaster'].map(n => picture(`room/${n}.webp`)), makeStreet(scene, picture)]);
  finish(oak, trowel);
  let at = 0;
  for (const [name, map] of [['floor', floor], ['walls', walls], ['things', things]]) {
    const { corners, index } = plan.shapes[name], g = new THREE.BufferGeometry();
    const mm = new Int16Array(bin, at, corners * 3); at += corners * 6;
    const uv = new Uint16Array(bin, at, corners * 2); at += corners * 4;
    const grain = new Int16Array(bin, at, corners * 3); at += corners * 6;
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, at, index), 1)); at += index * 2; at += -at & 3;
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(mm, v => v / 1000), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
    g.setAttribute('wood', new THREE.BufferAttribute(Float32Array.from(grain, (v, i) => i % 3 === 2 ? v : v / 1000), 3));
    if (name === 'things') clearPaper(g);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map })); m.name = name; scene.add(m); solid.push(m);
  }
  concrete(solid[0].material); for (const m of solid.slice(1)) { pieces(m.material); reflects(m); plainInMirror(m); }
  solid.push(...makeBar(scene)); makeLamps(scene);
  for (const o of scene.children) if (o.isMesh && o !== shade) { o.updateMatrix(); o.matrixAutoUpdate = false; }
  hang(plan.art, light); invite();
  renderer.compile(scene, camera);
}
/* you */
const you = makeFigure();
scene.add(reflects(you.root), reflects(new THREE.HemisphereLight('#ffffff', '#9a93a8', 2.6)));
const sun = new THREE.DirectionalLight('#fff6e8', 1.3); sun.position.set(2, 5, 6); scene.add(sun);
const shade = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(40,34,30,.5)'); f.addColorStop(.45, 'rgba(40,34,30,.2)'); f.addColorStop(1, 'rgba(40,34,30,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.75, .75), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.renderOrder = -.5; scene.add(m); return m;
})();
/* the camera floats behind your shoulder, and comes closer when a wall is in the way */
const BEHIND = 3.1, SIDE = .4, AIM = 1.2; let away = BEHIND;
function placeCamera(dt) {
  const cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
  const dir = { x: cy * SIDE + sy * cp * BEHIND, y: -sp * BEHIND + .12, z: -sy * SIDE + cy * cp * BEHIND };       // from the figure's head to the camera
  const free = clearView({ x: me.x, y: AIM, z: me.z }, dir) * BEHIND;
  if (free < away) away = free; else if (away < free) { away += (free - away) * (1 - Math.exp(-dt * 5)); if (free - away < .005) away = free; else dirty = true; }
  const k = away / BEHIND;
  camera.position.set(me.x + dir.x * k, AIM + dir.y * k, me.z + dir.z * k); camera.rotation.set(me.pitch, me.yaw, 0);
  you.root.visible = shade.visible = away > .6 && me.lean < .3; if (me.sat > .5) shade.visible = false;
  you.root.position.set(me.x, 0, me.z); you.pose(me.heading, me.steps, me.go, me.yaw, { sit: me.sat, draw: me.sat, busy: 0, carry: me.carry, sip: me.sip });
  shade.position.x = me.x; shade.position.z = me.z;
  if (me.lean) {                                            // sitting: lean over the paper
    const k = me.lean * me.lean * (3 - 2 * me.lean), s = seat, far = .62, down = 1.3;
    leanTo.set(s.x, TOP + far * Math.sin(down), s.side > 0 ? -.24 + far * Math.cos(down) : -.66 - far * Math.cos(down)); leanTurn.setFromEuler(leanEuler.set(-down, s.heading, 0));
    camera.position.lerp(leanTo, k); camera.quaternion.slerp(leanTurn, k);
  }
}
const leanTo = new THREE.Vector3(), leanTurn = new THREE.Quaternion(), leanEuler = new THREE.Euler(0, 0, 0, 'YXZ');
/* everyone else in the room (people.js) */
let crowd = null, table = null, drinks = null, baristas = [], showCrowd = () => false, crowdSeen = false, meeting = null, friend = null;
function invite() {
  const spots = art.filter(m => m.userData.show !== 'yours').map(({ userData: { mid, front, step } }) => ({ ...keepInside({ x: mid.x + front.x * step + front.z * .4, z: mid.z + front.z * step - front.x * .4 }), front }));
  table = makeTable(scene, Math.min(8, renderer.capabilities.getMaxAnisotropy())); quiet.forEach(s => table.warm(s, 4)); table.warm(seats[1], 2);
  crowd = makePeople(spots, say, table.sketch, s => table.mine(s).length > 0); hangMine(); showCrowd = drawPeople(scene, crowd.people, shade);
  baristas = crowd.people.filter(p => p.role === 'barista'); drinks = makeDrinks(scene, me, you, baristas, say, note);
}
const bubble = $('say'), headAt = new THREE.Vector3(); let speaker = null, quietAt = 0;
function say(p, words, asked) { if (!asked && (speaker || meeting || seat || !$('menu').hidden)) return; speaker = p; bubble.textContent = words; quietAt = performance.now() + 2600 + words.length * 45; bubble.hidden = false; }
function placeBubble() {
  if (!speaker) return;
  if (performance.now() > quietAt) { speaker = null; bubble.hidden = true; return; }
  headAt.set(speaker.x, (speaker.low ? speaker.low + .95 : 1.68 - .24 * speaker.sat) * speaker.size, speaker.z).project(camera);
  const on = headAt.z < 1 && Math.abs(headAt.x) < 1.05 && Math.abs(headAt.y) < 1.4, W = stage.clientWidth, half = bubble.offsetWidth / 2 + 10; bubble.style.visibility = on ? '' : 'hidden';
  const x = (headAt.x + 1) / 2 * W, held = Math.min(W - half, Math.max(half, x));
  bubble.style.transform = `translate(${held}px,${Math.max(bubble.offsetHeight + 62, (1 - headAt.y) / 2 * stage.clientHeight)}px) translate(-50%,-100%)`; bubble.style.setProperty('--tail', x - held + 'px');
}
/* pictures: flat, with the room's own light on them. They arrive after the room, so you never wait for them */
const waiting = [];
function hang(list, light) {
  light.channel = 1;
  const blank = new THREE.DataTexture(new Uint8Array([247, 242, 230, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
  list.forEach((a, i) => {
    const g = new THREE.BufferGeometry(), cx = a.light % 8, cy = a.light >> 3, u = [0, 0, 1, 0, 1, 1, 0, 1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(a.at.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setAttribute('uv1', new THREE.Float32BufferAttribute(u.map((v, k) => ((k % 2 ? cy : cx) + .08 + .84 * v) / 8), 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: blank, lightMap: light, lightMapIntensity: Math.PI / .8, transparent: a.alpha, depthWrite: !a.alpha }));
    m.renderOrder = a.alpha ? i : 0; m.visible = !a.alpha; scene.add(reflects(m)); m.matrixAutoUpdate = false;
    const [p, q, , s] = a.at.map(v => new THREE.Vector3(...v)), mid = p.clone().add(new THREE.Vector3(...a.at[2])).multiplyScalar(.5);
    const front = q.clone().sub(p).cross(s.clone().sub(p)).normalize();
    if (a.show) { Object.assign(m.userData, { show: a.show, mid, front, tile: +(a.img.match(/paper-\d-(\d)/)?.[1] ?? 0), step: a.show.startsWith('paper') ? 1.45 : a.at[2][1] - a.at[0][1] < .4 ? .8 : 1.15 }); art.push(m); }
    if (!a.show || canShow(a.show)) waiting.push([m, a.img]);
  });
}
const loaded = {};
async function bringPictures() {
  const near = ([m]) => Math.hypot(m.geometry.attributes.position.getX(0) - me.x, m.geometry.attributes.position.getZ(0) - me.z);
  waiting.sort((a, b) => near(a) - near(b));
  const next = async () => {
    for (let job; (job = waiting.shift());) {
      const [m, src] = job;
      try { const t = await (loaded[src] ||= picture(src + '.webp')); renderer.initTexture(t); if (!m.userData.mine) m.material.map = t; m.visible = true; dirty = true; await new Promise(requestAnimationFrame); }
      catch (e) { console.warn('picture missing', src); }      // the paper just stays blank
    }
  };
  await Promise.all([next(), next(), next()]);
}

/* ---------- 3 walking and looking ---------- */
const keys = new Set(), fingers = new Map(), push = { x: 0, y: 0 }, turnTo = { x: 0, y: 0 }, speed = { x: 0, z: 0 };
let path = [], face = null, walkFinger = null, lookFinger = null, stuck = 0;
const REACH = 46, PACE = 2.1, TURN = .0052;
function restStick() { if (walkFinger === null) { stick.style.left = 'calc(88px + var(--l))'; stick.style.top = `calc(100% - 88px - var(--b))`; knob.style.transform = ''; } }
const look = (dx, dy, k = TURN) => { me.yaw += dx * k; me.pitch = Math.min(.32, Math.max(-.95, me.pitch + dy * k)); dirty = true; };

canvas.addEventListener('pointerdown', e => {
  if (!playing || (e.pointerType === 'mouse' && e.button)) return;
  if (me.mode) return penDown(e);
  shutMenu();
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  const p = local(e), walks = e.pointerType !== 'mouse' && walkFinger === null && p.x < stage.clientWidth * .45, looks = e.pointerType !== 'mouse' && !walks && lookFinger === null;
  fingers.set(e.pointerId, { ...p, x0: p.x, y0: p.y, t: performance.now(), walks, looks, moved: false });
  if (walks) walkFinger = e.pointerId; if (looks) lookFinger = e.pointerId;
});
canvas.addEventListener('pointermove', e => {
  if (me.mode) return penMove(e);
  const f = fingers.get(e.pointerId); if (!f) return;
  const p = local(e);
  if (!f.moved && Math.hypot(p.x - f.x0, p.y - f.y0) > 8) { f.moved = true; hintDone(f.walks ? 'walk' : 'look'); if (f.walks) { leaveSeat(); path = []; face = null; stick.style.left = f.x0 + 'px'; stick.style.top = f.y0 + 'px'; } if (f.looks) { face = null; } }
  if (f.moved && (f.walks || f.looks)) {
    const dx = p.x - f.x0, dy = p.y - f.y0, d = Math.hypot(dx, dy), k = Math.min(1, REACH / (d || 1));
    const to = f.walks ? push : turnTo; if (f.walks) knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    to.x = dx * k / REACH; to.y = dy * k / REACH;
  } else if (f.moved) { face = null; look(f.x - p.x, f.y - p.y); }          // mouse: move right to look right
  f.x = p.x; f.y = p.y;
});
function lift(e) {
  if (pen && e.pointerId === pen.id) { pen = null; table.end(); showDesk(); }
  const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
  if (e.pointerId === walkFinger) { walkFinger = null; push.x = push.y = 0; restStick(); }
  if (e.pointerId === lookFinger) { lookFinger = null; turnTo.x = turnTo.y = 0; }
  if (e.type === 'pointerup' && !f.moved && performance.now() - f.t < 400) walkTo(f.x, f.y);
}
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, lift);
for (const t of ['contextmenu', 'gesturestart']) stage.addEventListener(t, e => e.preventDefault());

const ray = new THREE.Raycaster();
function walkTo(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / stage.clientWidth * 2 - 1, 1 - y / stage.clientHeight * 2), camera);
  const hit = ray.intersectObjects(solid)[0], pic = ray.intersectObjects(art)[0];
  const who = tapped(hit ? hit.distance : 99, pic ? pic.distance : 99); if (who) { leaveSeat(); return who.role === 'barista' ? toCounter(who.x) : meet(who); }
  meeting = null; leaveSeat();
  if (pic && (!hit || pic.distance < hit.distance + .06)) return visit(pic.object, pic.point);
  if (!hit) return;
  const chair = hit.object.name === 'things' && seatAt(hit.point); if (chair) return takeSeat(chair);
  if ((hit.object.name === 'machines' || hit.object.name === 'things' && hit.point.x > .8 && hit.point.x < 5.5 && hit.point.z > 1.9)) return toCounter(hit.point.x);
  const to = hit.point.clone();
  if (hit.object.name !== 'floor') to.addScaledVector(hit.face.normal, hit.object.name === 'walls' ? 1.3 : .5);      // tap a wall: stop a step back from it, to see it
  face = null; go(to);
  if (path.length) hintDone('tap');
}
function go(to) { path = route({ x: me.x, z: me.z }, keepInside({ x: to.x, z: to.z })); stuck = 0; }
/* tap a person: walk over and say hi */
function tapped(wall, pic) {
  let best = null, near = Math.min(wall, pic) + .15; const o = ray.ray.origin, d = ray.ray.direction, top = new THREE.Vector3(), low = new THREE.Vector3(), on = new THREE.Vector3();
  for (const p of crowd.people) { const g = ray.ray.distanceSqToSegment(low.set(p.x, .15, p.z), top.set(p.x, (1.5 - .24 * p.sat) * p.size, p.z), on), far = on.sub(o).dot(d); if (g < .05 && far < near) { near = far; best = p; } }
  return best;
}
function meet(p) {
  const d = Math.hypot(p.x - me.x, p.z - me.z); chosen = null;
  if (d < 1.9) { crowd.greet(p, me); hintDone('tap'); return; }
  if (!p.sat) p.held = d / PACE + 3;                        // waits for you
  // seated: come round to their side of the table
  const front = { x: (me.x - p.x) / d, z: (me.z - p.z) / d }; go(p.seat ? { x: p.seat.stand.x + (me.x < p.x ? -.6 : .6), z: p.seat.stand.z } : { x: p.x + front.x * 1.2, z: p.z + front.z * 1.2 });
  face = null; meeting = p; hintDone('tap');
}
/* the drinks counter: walk up, pick a drink, carry it */
let ordering = false;
const atBar = () => me.x > COUNTER.from - .5 && me.x < COUNTER.to + .5 && COUNTER.z - me.z < .7;
function toCounter(x = me.x) {
  hintDone('tap'); if (atBar()) return openMenu();
  chosen = null; meeting = null; go({ x: Math.min(COUNTER.to, Math.max(COUNTER.from, x)), z: COUNTER.z }); ordering = true;
}
function openMenu() { if (drinks.making) return; path = []; face = { x: me.x, y: 1.15, z: 2.86, front: { x: 0, z: -1 } }; $('menu').hidden = false; dirty = true; $('drinks').firstChild.focus({ preventScroll: true }); }
function shutMenu() { if ($('menu').hidden) return; $('menu').hidden = true; dirty = true; canvas.focus({ preventScroll: true }); }
$('drinks').append(...DRINKS.map((d, i) => { const b = document.createElement('button'), cup = document.createElement('i'); cup.style.setProperty('--drink', d.color); b.append(cup, d.name); b.onclick = () => { shutMenu(); drinks.order(i); dirty = true; }; return b; }));
$('nothing').onclick = shutMenu;
$('cup').onclick = () => { drinks.use(); dirty = true; };
/* tap a stool or the table: walk over and sit down */
let seat = null;                                            // the seat you are walking to, or sitting on
const beside = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
function seatAt(p) {
  const stool = [...seats, ...quiet].find(s => p.y < .6 && beside(s, p) < .3); if (stool) return stool;
  if (p.y > .6 && p.y < .95 && p.x > 1.2 && p.x < 6.8 && Math.abs(p.z + .45) < .6) return seats.filter(s => !s.by).sort((a, b) => beside(a, p) - beside(b, p))[0];
}
function takeSeat(s) {
  if (quiet.includes(s)) return meet(s.by);                 // the introverts never have to move
  leaveSeat(); seat = s; face = null; chosen = null; go(s.stand); hintDone('tap');
}
function leaveSeat() { ordering = false; shutMenu(); if (seat && !me.mode) { if (seat.by === me) seat.by = null; seat = null; } }
function sitting(dt) {
  if (!seat) return;
  if (!me.mode) {                                           // on the way
    const yours = crowd.claim(seat, me), near = Math.hypot(seat.stand.x - me.x, seat.stand.z - me.z);
    if (path.length) return; if (near > .6) return leaveSeat();
    if (yours) { me.mode = 'sit'; me.from = { x: me.x, z: me.z }; speed.x = speed.z = 0; letGo(); table.clear(seat); drinks.rest(seat); drew = false; showHint(); }
    return;
  }
  if (me.mode === 'draw') return;
  const down = me.mode === 'sit', s = seat, was = me.sat;
  if (down) { me.sat = Math.min(1, me.sat + dt / .8); if (me.sat > .5) me.lean = Math.min(1, me.lean + dt / .9); }
  else { me.lean = Math.max(0, me.lean - dt / .7); if (me.lean < .5) me.sat = Math.max(0, me.sat - dt / .8); }
  const k = me.sat * me.sat * (3 - 2 * me.sat), a = down ? me.from : s.stand, turn = 1 - Math.exp(-dt * 6), near = v => Math.atan2(Math.sin(s.heading - v), Math.cos(s.heading - v));
  me.x = a.x + (s.x - a.x) * k; me.z = a.z + (s.z - a.z) * k; me.go *= 1 - turn; me.heading += near(me.heading) * turn; me.yaw += near(me.yaw) * turn; me.pitch += (-.3 - me.pitch) * turn; dirty = true;
  if (down && me.sat === 1 && me.lean === 1) { me.mode = 'draw'; showDesk(); }
  if (!down && was && !me.sat) { me.mode = null; s.by = null; seat = null; me.pitch = -.17; drinks.back(); showHint(); }
}
/* drawing on the paper: one finger, a stylus or the mouse */
let pen = null, ink = 0, drew = false; const paper = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), dot = new THREE.Vector3();
function onPaper(e) { const p = local(e); ray.setFromCamera(new THREE.Vector2(p.x / stage.clientWidth * 2 - 1, 1 - p.y / stage.clientHeight * 2), camera); return ray.ray.intersectPlane(paper, dot); }
function penDown(e) {
  if (me.mode !== 'draw' || !$('keep').hidden) return;
  if (pen) { if (e.pointerType !== 'pen' || pen.stylus) return; table.drop(); }      // a stylus wins over the hand resting on the screen
  if (!onPaper(e)) return; pen = { id: e.pointerId, stylus: e.pointerType === 'pen' }; try { canvas.setPointerCapture(e.pointerId); } catch {}
  table.start(seat, ink, dot.x, dot.z); drew = true; dirty = true;
}
function penMove(e) { if (!pen || e.pointerId !== pen.id) return; const all = e.getCoalescedEvents?.() || []; for (const q of all.length ? all : [e]) if (onPaper(q)) table.to(dot.x, dot.z); dirty = true; }
function showDesk() {
  const on = me.mode === 'draw', ask = !$('keep').hidden; $('desk').hidden = !on || ask; if (!on) return;
  [...$('pens').children].forEach((b, i) => b.setAttribute('aria-pressed', i === ink)); $('undo').disabled = !table.mine(seat).length;
}
$('pens').append(...PENS.map((c, i) => { const b = document.createElement('button'); b.style.setProperty('--ink', c); b.setAttribute('aria-label', ['blue', 'pink', 'tangerine', 'black'][i] + ' pen'); b.onclick = () => { ink = i; showDesk(); }; return b; }));
const undo = () => { if (me.mode === 'draw' && !pen) { table.undo(seat); dirty = true; showDesk(); } };
const standUp = () => { if (me.mode !== 'draw') return; $('keep').hidden = true; me.mode = 'rise'; showDesk(); dirty = true; canvas.focus({ preventScroll: true }); };
$('undo').onclick = undo;
$('done').onclick = () => { if (drew && table.mine(seat).length) { $('keep').hidden = false; showDesk(); $('hangit').focus({ preventScroll: true }); } else standUp(); };
$('leaveit').onclick = standUp;
$('hangit').onclick = () => { keepOnStand(table.mine(seat), seat.side); standUp(); };
/* your scribbles on the empty stands. Only on this phone: nobody else sees them */
const STANDS = 'laidoodle-gallery-stands'; let hung = []; try { hung = JSON.parse(localStorage.getItem(STANDS)) || []; } catch {}
function hangMine() {
  const stands = art.filter(m => m.userData.show === 'yours' || m.userData.mine);
  hung.slice(-stands.length).forEach((h, i) => {
    const m = stands[i], a = m.geometry.attributes.position, side = (p, q) => Math.hypot(a.getX(p) - a.getX(q), a.getY(p) - a.getY(q), a.getZ(p) - a.getZ(q)), c = asPicture(h.strokes, h.side, side(0, 1), side(1, 2));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (m.userData.mine) m.material.map.dispose(); m.material.map = t; m.userData.mine = c; dirty = true;
  });
}
function keepOnStand(strokes, side) {
  hung.push({ side, strokes: strokes.map(({ c, p }) => ({ c, p })) }); hung = hung.slice(-art.filter(m => m.userData.show === 'yours').length);
  try { localStorage.setItem(STANDS, JSON.stringify(hung)); } catch {}
  hangMine(); note('it’s on a stand in the art space. only you can see it');
}
/* tap a picture: from far, walk up to it. From near, open it */
function visit(m, point) {
  const { mid, front, step, show } = m.userData, spot = show.startsWith('paper') ? point : mid;
  if (Math.hypot(mid.x - me.x, mid.z - me.z) < step + 1.2 && inView(m) > .5) return openCloser(m);
  go({ x: spot.x + front.x * step - front.z * .5, z: spot.z + front.z * step + front.x * .5 }); face = { x: spot.x, y: spot.y, z: spot.z, front }; chosen = m;      // half a step to the left, so your head isn't in the way
}
// how squarely you are looking at a picture: 1 is straight at it, below 0 is from behind
function inView(m) {
  const { mid, front } = m.userData, dx = mid.x - me.x, dz = mid.z - me.z, d = Math.hypot(dx, dz) || 1;
  return front.x * dx + front.z * dz > 0 ? -1 : (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / d;
}
let looking = null, chosen = null, nearSeat = null;      // chosen: the picture you tapped, which wins over its neighbours
function noticeArt() {
  let best = null, score = .8;
  for (const m of art) { const { mid, step } = m.userData; if (Math.hypot(mid.x - me.x, mid.z - me.z) > step + 1) continue; const v = inView(m) + (m === chosen ? .3 : 0); if (v > score) { score = v; best = m; } }
  let who = null, close = 1.9;                              // no picture in front of you: maybe a person
  if (!best) for (const p of crowd.people) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < close && (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / d > .55) { close = d; who = p; } }
  let spot = null; if (!best && !seat) for (const s of seats) if (Math.hypot(s.stand.x - me.x, s.stand.z - me.z) < .8 && (!s.by || s.by === me) && (!spot || beside(s, me) < beside(spot, me))) spot = s;
  if (spot) who = null; if (seat) best = who = null;
  if (!best && !seat && !spot && atBar() && Math.cos(me.yaw) < -.5) who = baristas[0];
  const menu = !$('menu').hidden, can = menu || me.mode ? null : drinks.can; if (menu || who?.role === 'barista' && drinks.making) best = who = spot = null;
  $('cup').hidden = !can; if (can && $('cup').textContent !== can) $('cup').textContent = can;
  if (best !== looking || who !== friend || spot !== nearSeat) { looking = best; friend = who; nearSeat = spot; $('look').hidden = !best && !who && !spot; $('look').textContent = best ? 'look closer' : spot ? 'sit and draw' : who?.role === 'barista' ? 'order a drink' : 'say hi'; showHint(); }
}
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { e.preventDefault(); return shutMenu(); } if (playing && me.mode) { if (e.key === 'Escape') { e.preventDefault(); if ($('keep').hidden) $('done').click(); else standUp(); } if (e.code === 'KeyZ' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undo(); } return; } if (!playing || e.metaKey || e.ctrlKey || e.altKey) return; if (MOVE[e.code] || /^Arrow/.test(e.code)) { e.preventDefault(); keys.add(e.code); if (MOVE[e.code]) { leaveSeat(); path = []; face = null; hintDone('walk'); } } });
addEventListener('keyup', e => keys.delete(e.code));
function letGo() { if (pen) { pen = null; table.end(); } keys.clear(); fingers.clear(); walkFinger = lookFinger = null; push.x = push.y = turnTo.x = turnTo.y = 0; restStick(); }
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });

function step(dt) {
  sitting(dt); if (me.mode) return;
  let sx = push.x, sy = push.y;
  for (const k of keys) if (MOVE[k]) { sx += MOVE[k][0]; sy += MOVE[k][1]; }
  const turn = keys.has('ArrowLeft') - keys.has('ArrowRight'); if (turn) look(turn * dt, 0, 1.7);
  const far = Math.hypot(turnTo.x, turnTo.y); if (far > .08) { const v = (.3 + .7 * far) * dt; look(-turnTo.x * v * 2.3, -turnTo.y * v * 1.2, 1); }      // right stick: push right to look right, up to look up. Further is faster
  const n = Math.max(1, Math.hypot(sx, sy)); sx /= n; sy /= n;
  let vx = (sx * Math.cos(me.yaw) + sy * Math.sin(me.yaw)) * PACE, vz = (-sx * Math.sin(me.yaw) + sy * Math.cos(me.yaw)) * PACE;
  if (path.length) {
    const dx = path[0].x - me.x, dz = path[0].z - me.z, d = Math.hypot(dx, dz);
    if (d < .06) { path.shift(); }
    else { const v = Math.min(PACE, path.length > 1 ? PACE : d * 3 + .15); vx = dx / d * v; vz = dz / d * v; }
  }
  if (ordering && !path.length) { ordering = false; if (atBar()) openMenu(); }
  if (meeting && !path.length) {
    const p = meeting, d = Math.hypot(p.x - me.x, p.z - me.z); meeting = null;
    if (d < 1.9) { crowd.greet(p, me); face = { x: p.x, y: 1.25, z: p.z, front: { x: (me.x - p.x) / d, z: (me.z - p.z) / d } }; }
  }
  if (face && !path.length) {                               // arrived: turn to face the picture
    const a = Math.atan2(face.front.x, face.front.z), d = Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)), up = Math.atan2(face.y - AIM - .12, Math.hypot(me.x - face.x, me.z - face.z) + BEHIND) - me.pitch, k = 1 - Math.exp(-dt * 7);
    me.yaw += d * k; me.pitch += up * k; dirty = true; if (Math.abs(d) + Math.abs(up) < .01) face = null;
  }
  // the camera drifts round behind you: gently when you steer with one thumb, more when you tapped somewhere
  if (path.length && Math.hypot(vx, vz) > .3 && !fingers.size) { const a = Math.atan2(-vx, -vz) - me.yaw; me.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 1.6)); me.pitch += (-.17 - me.pitch) * (1 - Math.exp(-dt * 1.6)); }
  else if (sx) me.yaw -= sx * .55 * dt;
  const ease = path.length ? 1 : 1 - Math.exp(-dt * 11);
  speed.x += (vx - speed.x) * ease; speed.z += (vz - speed.z) * ease;
  const pace = Math.hypot(speed.x, speed.z), want = Math.min(1, pace / 1.2), k = 1 - Math.exp(-dt * 10);
  if (Math.abs(want - me.go) > .004) { me.go += (want - me.go) * k; dirty = true; } else me.go = want;
  const facing = pace > .1 ? Math.atan2(-speed.x, -speed.z) : face && !path.length ? Math.atan2(me.x - face.x, me.z - face.z) : null;
  if (facing !== null) { const a = Math.atan2(Math.sin(facing - me.heading), Math.cos(facing - me.heading)); if (Math.abs(a) > .002) { me.heading += a * k; dirty = true; } }
  if (pace < .01) { speed.x = speed.z = 0; return; }
  const was = { x: me.x, z: me.z }; me.x += speed.x * dt; me.z += speed.z * dt; if (!path.length) keepInside(me, was);
  me.steps = (me.steps + Math.hypot(me.x - was.x, me.z - was.z) * 4.6) % (Math.PI * 2);      // feet move only as far as you do
  if (path.length && Math.hypot(me.x - was.x, me.z - was.z) < .1 * dt && (stuck += dt) > .4) path = [];
  dirty = true;
}

/* ---------- 4 the loop: draws only when something changed, which saves battery ---------- */
let last = 0, drawn = 0, ran = false, wide = false, readyAfter = 0;
const times = [], all = { n: 0, ms: 0, slow: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(.05, ms / 1000); last = now;
  if (playing) { step(dt); crowd.step(dt, me); const stir = drinks.step(dt); if (stir === 2) dirty = true; else if (stir) crowdSeen = true; }
  if (table && table.show(now, !!pen || dirty && me.mode === 'draw')) crowdSeen = true;
  // you moved: draw at full speed. Only the others moved: half speed is plenty, and nothing at all when they are out of sight
  const mine = dirty; if (!mine && (!playing || now - drawn < 30)) { ran = false; return; }
  dirty = false; drawn = now;
  if (playing) noticeArt();
  placeCamera(dt); const seen = showCrowd(camera, me.yaw); drinks.place(); placeBubble();
  if (!mine && !seen && !crowdSeen) { ran = false; return; }
  crowdSeen = seen;
  if (me.lean < .9) drawMirror(renderer, scene, camera);
  renderer.render(scene, camera);
  if (playing && ran && mine && ms < 1000) measure(ms);
  ran = mine;
}
function measure(ms) {
  times.push(ms); all.n++; all.ms += ms; if (ms > 34) all.slow++;
  if (times.length < 45) return;
  const fps = 1000 * times.length / times.reduce((a, b) => a + b); times.length = 0;
  // struggling: draw a little softer rather than stutter
  if (fps < 45 && sharp > 1) { sharp = Math.max(1, sharp - .25); renderer.setPixelRatio(sharp); renderer.setSize(stage.clientWidth, stage.clientHeight, false); }
  else if (fps < 40 && shared.strong.value) { shared.strong.value = 0; dirty = true; }
  showMeter(fps);
}
function showMeter(fps) {
  if (fps) meter.dataset.now = Math.round(fps);
  const now = meter.dataset.now ? meter.dataset.now + ' fps' : 'fps';
  meter.textContent = !wide ? now : `${now} now\n${all.n ? Math.round(1000 * all.n / all.ms) : 0} fps on average\n${all.n ? (100 * all.slow / all.n).toFixed(1) : 0}% slow moments\nready in ${readyAfter.toFixed(1)} s\nscreen ${stage.clientWidth} × ${stage.clientHeight}, sharpness ${sharp}`;
}
meter.onclick = () => { wide = !wide; meter.setAttribute('aria-expanded', wide); showMeter(); };

/* ---------- 5 one small hint at a time ---------- */
const hints = touch ? [['walk', 'left thumb: drag to walk'], ['look', 'right thumb: drag to look around'], ['tap', 'tap the floor, a picture, a person or a seat']]
  : [['look', 'drag to look around'], ['walk', 'W A S D or the arrow keys to walk'], ['tap', 'click the floor, a picture, a person or a seat']];
function hintDone(what) { const i = hints.findIndex(h => h[0] === what); if (i < 0) return; hints.splice(i, 1); setTimeout(showHint, 700); }
let noteUntil = 0;
function note(words) { noteUntil = performance.now() + 5000; $('hint').textContent = words; $('hint').hidden = false; setTimeout(showHint, 5100); }
function showHint() { stick.hidden = !touch || !playing || !!me.mode; if (performance.now() < noteUntil) return; $('hint').hidden = !hints.length || !!looking || !!friend || !!nearSeat || !!me.mode || !$('menu').hidden; if (hints.length) $('hint').textContent = hints[0][1]; }

/* ---------- 6 look closer ---------- */
const closer = $('closer'), strip = $('strip'), view = { x: 0, y: 0, zoom: 1 };
function openCloser(m) {
  const own = m.userData.mine, c = own ? { title: 'yours', files: [own.toDataURL()] } : closeUp(m.userData.show), many = c.files.length > 1, seen = canShow(m.userData.show);
  letGo(); path = []; playing = false; closer.hidden = false;
  $('name').textContent = c.title; $('soon').hidden = seen; $('soon').textContent = 'This one stays between the people who were there.';
  $('more').hidden = !c.link; if (c.link) [$('more').textContent, $('more').href] = c.link;
  $('tip').hidden = !seen; $('tip').textContent = (many ? 'drag along the paper, ' : '') + (touch ? 'tap to zoom' : 'click to zoom');
  strip.replaceChildren(...(seen ? c.files : []).map((src, i) => { const im = new Image(); im.alt = many ? `${c.title}, part ${i + 1} of ${c.files.length}` : c.title || 'a doodle'; im.draggable = false; im.onload = () => place(); im.src = src; return im; }));
  Object.assign(view, { x: 0, y: 0, zoom: 1, start: many ? m.userData.tile : null });
  place(); $('back').focus({ preventScroll: true });
}
function place() {
  const W = $('frame').clientWidth, H = $('frame').clientHeight; strip.style.height = H * view.zoom + 'px';
  const one = strip.children.length === 1 && strip.firstChild; if (one && one.naturalWidth) strip.style.height = Math.min(H, W * one.naturalHeight / one.naturalWidth) * view.zoom + 'px';
  const w = strip.offsetWidth, h = strip.offsetHeight, hold = (v, size, box) => size <= box ? (box - size) / 2 : Math.min(0, Math.max(box - size, v));
  if (view.start !== null && [...strip.children].every(i => i.naturalWidth)) { view.x = W / 2 - w * (view.start + .5) / strip.children.length; view.start = null; }
  view.x = hold(view.x, w, W); view.y = hold(view.y, h, H); strip.style.transform = `translate(${view.x}px,${view.y}px)`;
}
function closeCloser() { if (closer.hidden) return; closer.hidden = true; strip.replaceChildren(); playing = true; dirty = true; canvas.focus({ preventScroll: true }); }
let drag = null;
$('frame').addEventListener('pointerdown', e => { if (drag) return; const p = local(e); drag = { id: e.pointerId, ...p, x0: p.x, y0: p.y, moved: false }; try { $('frame').setPointerCapture(e.pointerId); } catch {} });
$('frame').addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const p = local(e); if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 8) drag.moved = true; if (drag.moved) { view.x += p.x - drag.x; view.y += p.y - drag.y; place(); } drag.x = p.x; drag.y = p.y; });
for (const t of ['pointerup', 'pointercancel']) $('frame').addEventListener(t, e => {
  if (!drag || e.pointerId !== drag.id) return; const { moved, x, y } = drag; drag = null; if (moved || t !== 'pointerup' || !strip.children.length) return;
  const old = view.zoom; view.zoom = old > 1 ? 1 : 2.2; const k = view.zoom / old, px = x - $('frame').offsetLeft, py = y - $('frame').offsetTop;
  view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k; place();
});
closer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeCloser(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { view.x += e.key === 'ArrowLeft' ? 160 : -160; place(); } });
$('back').onclick = closeCloser; $('look').onclick = () => looking ? openCloser(looking) : nearSeat ? takeSeat(nearSeat) : friend?.role === 'barista' ? toCounter() : friend && crowd.greet(friend, me);

/* ---------- 7 start ---------- */
$('how').textContent = touch ? 'Left thumb walks, right thumb looks around.' : 'Drag to look around. W A S D or the arrow keys to walk.';
$('turned').onclick = () => { handTurned = true; resize(); };
$('go').onclick = () => { playing = true; $('intro').classList.add('gone'); $('intro').inert = true; stick.hidden = !touch; meter.hidden = false; showMeter(); showHint(); canvas.tabIndex = -1; canvas.focus({ preventScroll: true }); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); playing = false; $('intro').classList.remove('gone'); $('intro').inert = false; $('how').textContent = 'The room went to sleep.'; const go = $('go'); go.textContent = 'open it again'; go.onclick = () => location.reload(); });
addEventListener('resize', resize); resize();
try {
  await build(); readyAfter = performance.now() / 1000;
  $('go').disabled = false; $('go').textContent = 'step in'; dirty = true; requestAnimationFrame(frame); bringPictures();
} catch (e) { console.error(e); fail('The room didn’t load. Check your connection, then refresh the page.'); }
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.test = { me, get drinks() { return drinks; }, toCounter, get crowd() { return crowd; }, meet, seats, takeSeat, get table() { return table; }, get seat() { return seat; }, scene, shared, drawMirror, get friend() { return friend?.role; }, camera, art, get waiting() { return waiting.length; }, get looking() { return looking?.userData.show; }, get path() { return path; }, get dirty() { return dirty; }, renderer };
