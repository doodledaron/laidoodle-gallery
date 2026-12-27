// THE GALLERY. Third person: you see your stick figure from behind and walk it around the room.
// Light and shadows were painted into the pictures beforehand (see blender/), so the phone only draws flat pictures.
import * as THREE from './vendor/three.module.min.js';
import { START, keepInside, route, clearView } from './walk.js';
import { makeSign, NOTE } from './sign.js';
import { makeScroll, onTable, NEWEST } from './scroll.js';
import { makeKeluar, DOOR } from './keluar.js';
import { makeFigure } from './figure.js';
import { makePeople, drawPeople, seats, quiet } from './people.js';
import { makeTable, asPicture, PENS, TOP, makeSheet } from './table.js';
import { nextJams, paintBoard, paintPoster } from './jam.js';
import { makeDrinks, DRINKS, COUNTER } from './drinks.js';
import { makeBar, makeLamps } from './bar.js';
import { makeStreet } from './outside.js';
import { concrete, pieces, finish, plainInMirror, reflects, drawMirror, shared } from './surfaces.js';
import { canShow, closeUp } from './pictures.js';
import { paper as torn, show, makeBubble } from './scribble.js';
import { makeCloser } from './closer.js';
import { makePointers } from './pointers.js';
import { makeSounds } from './sound.js';
import { makeMenu } from './menu.js';
import { playIntro } from './intro.js';
import { askToMove, inApp } from './inapp.js';
import { comeIn } from './pass.js';
import { goFull, tellFull } from './full.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('world'), stick = $('stick'), knob = stick.firstElementChild, meter = $('meter');
const touch = navigator.maxTouchPoints > 0 && matchMedia('(any-pointer: coarse)').matches;
// every button is a torn scrap of paper. scrap.look('words', 'icon', 'small words') changes what one says
const scrap = {}; for (const [id, icon] of Object.entries({ look: 'eye', sip: 'mug', cup: 'down', back: 'left', prev: 'left', next: 'right', more: null, undo: null, done: null, goout: 'door', stayin: null, hangit: 'heart', leaveit: null, hint: null, home: 'door', wave: 'wave', jump: 'jump', floor: 'sit' })) scrap[id] = torn($(id), icon);
let allUp; const pictures = new Promise(done => { allUp = done; });      // kept once everything hangs on the walls
const sounds = makeSounds(pictures);
stage.addEventListener('click', e => { if (e.target.closest?.('button')) sounds.play('tap'); });
const menu = makeMenu({ host: $('front'), touch, onPlay: enter, onSound: on => { sounds.on = on; } });
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) stage.addEventListener(t, () => sounds.start(), true);      // phones allow sound only after a tap
const fail = text => menu.failed(text, '');

/* ---------- 1 stage ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { fail('This browser can’t show 3D. Try opening the link in Safari or Chrome.'); throw e; }
const scene = new THREE.Scene(); scene.background = new THREE.Color('#eef2f1');
const camera = new THREE.PerspectiveCamera(55, 1, .08, 140); camera.rotation.order = 'YXZ';
const me = { ...START, yaw: 1.2, pitch: -.17, heading: 1.2, steps: 0, go: 0, sat: 0, lean: 0, carry: 0, sip: 0, mode: null, y: 0, vy: 0, air: 0, squat: 0, ground: 0, down: false, twirl: 0, waving: 0, wave: 0 };   // yaw and pitch: where the camera looks. heading: where the figure faces

let view = null;                                            // the close-up viewer, section 7
const most = () => touch ? Math.min(2, Math.max(1.25, Math.sqrt(2.6e6 / (innerWidth * innerHeight)))) : 2;      // a big tablet has a lot of dots to fill
let sideways = false, sharp = Math.min(devicePixelRatio, most()), dirty = true, playing = false, handTurned = false;
// the opening film: every time the page opens, and only when the phone is the right way round. Before your first tap browsers keep it silent
let filmed = false, welcome = null;                         // welcome: set once they may come in (pass.js)
function opening() {
  if (filmed || !$('turn').hidden || !$('inapp').hidden || !welcome) return; filmed = true;
  const { color, has } = menu.choice; playIntro({ host: $('film'), menu: $('front'), color, has, onSound: name => { const s = { pop: 'pop', step: 'footstep', chime: 'step-in' }[name]; if (s) sounds.play(s); } });
}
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
  restStick(); view?.resize(); dirty = true; opening();
}
// a finger position on the screen -> the same position inside the (maybe turned) stage
const local = e => sideways ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };

/* ---------- 2 the room ---------- */
let wayOut = null;                  // the door, once it is there (keluar.js)
const solid = [], art = [];          // what a tap can hit: solid shapes, and pictures you can look at closely
const loader = new THREE.TextureLoader();
const picture = async src => { const t = await loader.loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
let here = 0; const arrived = v => { menu.loading(++here / 13); return v; };
const get = async (src, as) => { const r = await fetch(src); if (!r.ok) throw new Error(`${src} ${r.status}`); return r[as](); };
// the pens painted onto the table would lie on top of your drawing, so they are left out. The mugs stay
function clearPaper(g) {
  const p = g.attributes.position, i = g.index.array, on = v => { const x = p.getX(v), y = p.getY(v), z = p.getZ(v); return y > .7405 && y < .765 && x > 1.41 && x < 6.59 && z > -.84 && z < -.03 && Math.hypot(x - 2.4, z + .82) > .09 && Math.hypot(x - 6.2, z + .05) > .09; };
  const left = []; for (let t = 0; t < i.length; t += 3) if (!(on(i[t]) && on(i[t + 1]) && on(i[t + 2]))) left.push(i[t], i[t + 1], i[t + 2]);
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(left), 1));
}
async function build() {
  const [plan, bin, floor, walls, things, light, oak, trowel] = await Promise.all([get('room/room.json', 'json'), get('room/room.bin', 'arrayBuffer'), ...['floor', 'walls', 'things', 'art-light', 'oak', 'plaster'].map(n => picture(`room/${n === 'things' && touch ? 'things-phone' : n}.webp`)), makeStreet(scene, src => picture(src).then(arrived))].map(p => p.then(arrived)));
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
  hang([...plan.art, ...NEWEST], light); art.forEach(onTable); solid.push(makeScroll(scene, shared.oak.value)); { const { note, sign } = makeSign(scene); solid.push(sign); art.push(note); waiting.push([note, NOTE.file]); } wayOut = makeKeluar(scene); invite();
  renderer.compile(scene, camera);
}
/* you */
const you = makeFigure(); you.wear(menu.choice);
scene.add(reflects(you.root), reflects(new THREE.HemisphereLight('#ffffff', '#9a93a8', 2.6)));
const sun = new THREE.DirectionalLight('#fff6e8', 1.3); sun.position.set(2, 5, 6); scene.add(sun);
const shade = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(40,34,30,.5)'); f.addColorStop(.45, 'rgba(40,34,30,.2)'); f.addColorStop(1, 'rgba(40,34,30,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.75, .75), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.renderOrder = -.5; scene.add(m); return m;
})();
/* the camera floats behind your shoulder, and comes closer when a wall is in the way */
let BEHIND = 3.1, wantBehind = 3.1; const SIDE = .4, AIM = 1.2, FAR = 3.1, NEAR = 1.75; let away = BEHIND;
function placeCamera(dt) {
  const cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), cp = Math.cos(me.pitch), sp = Math.sin(me.pitch);
  const dir = { x: cy * SIDE + sy * cp * BEHIND, y: -sp * BEHIND + .12, z: -sy * SIDE + cy * cp * BEHIND };       // from the figure's head to the camera
  const aim = AIM - .38 * me.ground, free = clearView({ x: me.x, y: aim, z: me.z }, dir) * BEHIND;
  if (free < away) away = free; else if (away < free) { away += (free - away) * (1 - Math.exp(-dt * 5)); if (free - away < .005) away = free; else dirty = true; }
  const k = away / BEHIND;
  camera.position.set(me.x + dir.x * k, aim + dir.y * k, me.z + dir.z * k); camera.rotation.set(me.pitch, me.yaw, 0); me.eye = camera.position;
  you.root.visible = shade.visible = away > .6 && me.lean < .3; if (me.sat > .5) shade.visible = false;
  you.root.position.set(me.x, me.y, me.z); you.pose(me.heading + me.twirl, me.steps, me.go * (1 - me.air), me.yaw, { sit: me.sat, draw: me.sat, busy: 0, carry: me.carry, sip: me.sip, air: me.air, squat: me.squat, ground: me.ground, wave: me.wave, t: performance.now() / 1000 }); shade.scale.setScalar(1 - .5 * Math.min(1, me.y));
  shade.position.x = me.x; shade.position.z = me.z;
  if (me.lean) {                                            // sitting: lean over the paper
    const k = me.lean * me.lean * (3 - 2 * me.lean), s = seat, far = .62, down = 1.3;
    leanTo.set(s.x, TOP + far * Math.sin(down), s.side > 0 ? -.24 + far * Math.cos(down) : -.66 - far * Math.cos(down)); leanTurn.setFromEuler(leanEuler.set(-down, s.heading, 0));
    camera.position.lerp(leanTo, k); camera.quaternion.slerp(leanTurn, k);
  }
}
/* jump, and sit on the floor. Three quick jumps in a row and the third one spins */
let hops = 0, landed = -9, crouch = 0;
function jump() { if (!playing || me.mode || me.y || crouch) return; shutMenu(); me.down = false; crouch = .001; hops = performance.now() - landed < 420 ? hops + 1 : 1; dirty = true; }
function sitDown() { if (!playing || me.mode || me.y) return; me.down = !me.down; if (me.down) { leaveSeat(); path = []; face = null; crowd.notice('sit', me); } dirty = true; }
function waveHi() { if (!playing || me.mode || me.waving > .5) return; shutMenu(); me.waving = 1.5; crowd.notice('wave', me); dirty = true; }
function bounce(dt) {
  const ease = (k, to, s) => { const d = to - me[k]; if (Math.abs(d) < .004) { me[k] = to; return; } me[k] += d * (1 - Math.exp(-dt * s)); dirty = true; };
  if (crouch) { crouch += dt; if (crouch > .09) { crouch = 0; me.vy = hops % 3 ? 3.1 : 3.7; me.y = .001; crowd.notice(hops % 3 ? 'jump' : 'spin', me); } }
  if (me.y) {
    me.vy -= 9.4 * dt; me.y += me.vy * dt; dirty = true; if (hops % 3 === 0) me.twirl += dt * 8.2;
    if (me.y <= 0) { me.y = me.vy = me.twirl = 0; me.squat = 1; landed = performance.now(); sounds.play('footstep', { rate: .85 }); }
  }
  ease('air', me.y ? 1 : 0, me.y ? 14 : 22); ease('squat', crouch ? 1 : 0, crouch ? 30 : 13);
  if (me.waving > 0) { me.waving -= dt; dirty = true; } ease('wave', me.waving > 0 ? 1 : 0, 12);
  const sat = me.down; ease('ground', sat ? 1 : 0, 9); const icon = sat ? 'stand' : 'sit'; if (floorIs !== icon) { floorIs = icon; scrap.floor('', icon); $('floor').setAttribute('aria-label', sat ? 'stand up' : 'sit on the floor'); }
}
let floorIs = 'sit'; $('jump').onclick = () => { jump(); canvas.focus({ preventScroll: true }); }; $('wave').onclick = () => { waveHi(); canvas.focus({ preventScroll: true }); }; $('floor').onclick = () => { sitDown(); canvas.focus({ preventScroll: true }); };
const leanTo = new THREE.Vector3(), leanTurn = new THREE.Quaternion(), leanEuler = new THREE.Euler(0, 0, 0, 'YXZ');
/* everyone else in the room (people.js) */
let sheet = () => {}, brewing = false, crowd = null, table = null, drinks = null, baristas = [], showCrowd = () => false, crowdSeen = false, meeting = null, friend = null;
function invite() {
  const spots = art.filter(m => m.userData.show !== 'yours').map(({ userData: { mid, front, step } }) => ({ ...keepInside({ x: mid.x + front.x * step + front.z * .4, z: mid.z + front.z * step - front.x * .4 }), front }));
  table = makeTable(scene, Math.min(8, renderer.capabilities.getMaxAnisotropy())); quiet.forEach(s => table.warm(s, 4)); table.warm(seats[1], 2);
  crowd = makePeople(spots, say, table.sketch, s => table.mine(s).length > 0, s => table.made(s).length > 0); sheet = makeSheet(scene, table.made); hangMine(); showCrowd = drawPeople(scene, crowd.people, shade);
  baristas = crowd.people.filter(p => p.role === 'barista'); drinks = makeDrinks(scene, me, you, baristas, say, note); layHints();
}
const bubble = $('say'), balloon = makeBubble(bubble), headAt = new THREE.Vector3(); let speaker = null, quietAt = 0;
function say(p, words, asked, spoken = 0) {      // spoken: seconds of a real recording that is playing for this line, so no made-up babble
  if (!asked && (speaker || meeting || seat || !$('menu').hidden)) return; speaker = p; quietAt = performance.now() + Math.max(2600 + words.length * 60, spoken * 1000 + 900); balloon.say(words, { color: p.color, thinking: p.role === 'rester' || p.role === 'introvert' }); const near = Math.max(0, 1 - Math.hypot(p.x - me.x, p.z - me.z) / 9); sounds.play('pop', { loud: near }); if (!spoken && !words.startsWith('(')) sounds.talk(p.color === '#E4566A' ? 'pink' : 'blue', words, near); }
function placeBubble() {
  if (!speaker) return;
  if (performance.now() > quietAt) { speaker = null; show(bubble, false); return; }
  headAt.set(speaker.x, (speaker.low ? speaker.low + .95 : 1.68 - .24 * speaker.sat - .75 * speaker.does.ground + speaker.y) * speaker.size, speaker.z).project(camera);
  const on = headAt.z < 1 && Math.abs(headAt.x) < 1.05 && Math.abs(headAt.y) < 1.4, W = stage.clientWidth, half = bubble.offsetWidth / 2 + 10; bubble.style.visibility = on ? '' : 'hidden';
  const x = (headAt.x + 1) / 2 * W, held = Math.min(W - half, Math.max(half, x));
  bubble.style.transform = `translate(${held}px,${Math.max(bubble.offsetHeight + ($('hint').hidden ? 24 : 78), (1 - headAt.y) / 2 * stage.clientHeight - 28)}px) translate(-50%,-100%)`; balloon.point(x - held);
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
    if (a.show) { Object.assign(m.userData, { show: a.show, mid, front, tile: +(a.img.match(/paper-\d-(\d)/)?.[1] ?? 0), step: a.show.startsWith('paper') ? 1.8 : /^m/.test(a.show) ? 2 : a.at[2][1] - a.at[0][1] < .4 ? .8 : 1.15 }); art.push(m); }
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
const keys = new Set(), fingers = new Map(), push = { x: 0, y: 0 }, turnTo = { x: 0, y: 0 }, turnNow = { x: 0, y: 0 }, spin = { x: 0, y: 0, t: 0 }, speed = { x: 0, z: 0 };
let path = [], face = null, walkFinger = null, lookFinger = null, stuck = 0;
const REACH = 46, PACE = 2.1, TURN = .0052;
function restStick() { if (walkFinger === null) { stick.style.left = 'calc(88px + var(--l))'; stick.style.top = `calc(100% - 88px - var(--b))`; knob.style.transform = ''; } }
const look = (dx, dy, k = TURN) => { me.yaw += dx * k; me.pitch = Math.min(.32, Math.max(-.95, me.pitch + dy * k)); dirty = true; };

canvas.addEventListener('pointerdown', e => {
  if (!playing || (e.pointerType === 'mouse' && e.button)) return;
  if (me.mode === 'leave') { if (leaving.phase === 'say' && leaving.t > .6) leaving.t = 99; return; }      // a tap: no need to wait for the whole goodbye
  if (me.mode) return penDown(e);
  shutMenu(); spin.x = spin.y = 0;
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
  } else if (f.moved) {                                    // mouse: move right to look right, and it glides on a little when you let go
    const now = performance.now(), dt = Math.max(4, now - spin.t) / 1000; spin.t = now; face = null; look(f.x - p.x, f.y - p.y); if (!calm.matches) { spin.x += ((f.x - p.x) / dt - spin.x) * .3; spin.y += ((f.y - p.y) / dt - spin.y) * .3; }
  }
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

const calm = matchMedia('(prefers-reduced-motion:reduce)');
canvas.addEventListener('wheel', e => { e.preventDefault(); if (!playing || me.mode) return; wantBehind = Math.min(FAR, Math.max(NEAR, wantBehind * Math.exp(e.deltaY * (e.deltaMode === 1 ? .03 : .0016)))); dirty = true; }, { passive: false });      // scroll: the camera comes closer, never all the way in
const ray = new THREE.Raycaster();
function walkTo(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / stage.clientWidth * 2 - 1, 1 - y / stage.clientHeight * 2), camera);
  const hit = ray.intersectObjects(solid)[0], pic = ray.intersectObjects([...art, wayOut])[0];
  const who = tapped(hit ? hit.distance : 99, pic ? pic.distance : 99); if (who) { leaveSeat(); return who.role === 'barista' ? toCounter(who.x) : meet(who); }
  meeting = null; leaveSeat();
  if (pic && (!hit || pic.distance < hit.distance + .06)) return visit(pic.object, pic.point);
  if (!hit) return;
  if (hit.object.name === 'caution') { const note = art.find(m => m.userData.show === NOTE.show); return visit(note, note.userData.mid); }      // the yellow sign sends you to the note on the window
  const chair = hit.object.name === 'things' && seatAt(hit.point); if (chair) return takeSeat(chair);
  if ((hit.object.name === 'machines' || hit.object.name === 'things' && hit.point.x > .8 && hit.point.x < 5.5 && hit.point.z > 2.85)) return toCounter(hit.point.x);
  const sign = hit.object.name === 'floor' && pointers.at(hit.point); if (sign) return sign.go();
  const to = hit.point.clone();
  if (hit.object.name !== 'floor') to.addScaledVector(hit.face.normal, hit.object.name === 'walls' ? 1.3 : .5);      // tap a wall: stop a step back from it, to see it
  face = null; go(to);
  if (path.length) { hintDone('tap'); const end = path.at(-1); pointers.tapped(end); }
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
  if (d < 1.9) { hello(p); hintDone('tap'); return; }
  if (!p.sat) p.held = d / PACE + 3;                        // waits for you
  // seated: come round to their side of the table
  const front = { x: (me.x - p.x) / d, z: (me.z - p.z) / d }; go(p.seat ? { x: p.seat.stand.x + (me.x < p.x ? -.6 : .6), z: p.seat.stand.z } : { x: p.x + front.x * 1.2, z: p.z + front.z * 1.2 });
  face = null; meeting = p; hintDone('tap');
}
const hello = p => { crowd.greet(p, me); if (p.role === 'rester') seen('corner'); };
/* the drinks counter: walk up, pick a drink, carry it */
let ordering = false;
const atBar = () => me.x > COUNTER.from - .5 && me.x < COUNTER.to + .5 && COUNTER.z - me.z < .7;
function toCounter(x = me.x) {
  hintDone('tap'); if (atBar()) return openMenu();
  chosen = null; meeting = null; go({ x: Math.min(COUNTER.to, Math.max(COUNTER.from, x)), z: COUNTER.z }); ordering = true;
}
function openMenu() { if (drinks.making) return; path = []; face = { x: me.x, y: 1.15, z: 3.81, front: { x: 0, z: -1 } }; $('menu').hidden = false; seen('bar'); sounds.play('rustle'); dirty = true; $('drinks').firstChild.focus({ preventScroll: true }); }
function shutMenu() { if ($('menu').hidden) return; $('menu').hidden = true; dirty = true; canvas.focus({ preventScroll: true }); }
$('drinks').append(...DRINKS.map((d, i) => { const b = document.createElement('button'), cup = document.createElement('i'); cup.style.setProperty('--drink', d.color); b.append(cup, d.name); b.onclick = () => { shutMenu(); drinks.order(i); sounds.play(['coffee', 'teh-tarik', 'kombucha'][i]); dirty = true; }; return b; }));
$('nothing').onclick = shutMenu;
$('cup').onclick = () => { if (drinks.can === 'put it down') sounds.play('cup-down'); drinks.use(); dirty = true; };
$('sip').onclick = () => { if (drinks.canSip && !drinks.sipping) sounds.play('sip'); drinks.sip(); dirty = true; };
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
    if (yours && !me.y) { me.mode = 'sit'; me.from = { x: me.x, z: me.z }; speed.x = speed.z = 0; letGo(); table.clear(seat); drinks.rest(seat); drew = false; seen('table'); showHint(); }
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
let penRest = 0, pen = null, ink = 0, drew = false; const paper = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), dot = new THREE.Vector3();
function onPaper(e) { const p = local(e); ray.setFromCamera(new THREE.Vector2(p.x / stage.clientWidth * 2 - 1, 1 - p.y / stage.clientHeight * 2), camera); return ray.ray.intersectPlane(paper, dot); }
function penDown(e) {
  if (me.mode !== 'draw' || !$('keep').hidden) return;
  if (pen) { if (e.pointerType !== 'pen' || pen.stylus) return; table.drop(); }      // a stylus wins over the hand resting on the screen
  if (!onPaper(e)) return; pen = { id: e.pointerId, stylus: e.pointerType === 'pen' }; try { canvas.setPointerCapture(e.pointerId); } catch {}
  table.start(seat, ink, dot.x, dot.z); drew = true; dirty = true;
}
function penMove(e) { if (!pen || e.pointerId !== pen.id) return; const all = e.getCoalescedEvents?.() || []; for (const q of all.length ? all : [e]) if (onPaper(q)) table.to(dot.x, dot.z); sounds.level('scribble-loop', 1); clearTimeout(penRest); penRest = setTimeout(() => sounds.level('scribble-loop', 0), 90); dirty = true; }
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
$('hangit').onclick = () => { keepOnStand(table.mine(seat), seat.side); sounds.play('done'); standUp(); };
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
  if (Math.hypot(mid.x - me.x, mid.z - me.z) < step + 1.2 && inView(m) > .5) return m === wayOut ? askLeave() : openCloser(m);
  go({ x: spot.x + front.x * step - front.z * .5, z: spot.z + front.z * step + front.x * .5 }); face = { x: spot.x, y: spot.y, z: spot.z, front }; chosen = m;      // half a step to the left, so your head isn't in the way
}
// how squarely you are looking at a picture: 1 is straight at it, below 0 is from behind
function inView(m) {
  const { mid, front } = m.userData, dx = mid.x - me.x, dz = mid.z - me.z, d = Math.hypot(dx, dz) || 1;
  return front.x * dx + front.z * dz > 0 ? -1 : (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / d;
}
let looking = null, chosen = null, nearSeat = null, foundAt = 0;      // chosen: the picture you tapped, which wins over its neighbours
function noticeArt() {
  let best = null, score = .8;
  for (const m of [...art, wayOut]) { const { mid, step } = m.userData; if (Math.hypot(mid.x - me.x, mid.z - me.z) > step + 1) continue; const v = inView(m) + (m === chosen ? .3 : m.userData.show === 'paper-3' ? .04 : 0); if (v > score) { score = v; best = m; } }
  let who = null, close = 1.9;                              // no picture in front of you: maybe a person
  if (!best) for (const p of crowd.people) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < close && (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / d > .55) { close = d; who = p; } }
  let spot = null; if (!best && !seat) for (const s of seats) if (Math.hypot(s.stand.x - me.x, s.stand.z - me.z) < .8 && (!s.by || s.by === me) && (!spot || beside(s, me) < beside(spot, me))) spot = s;
  if (spot) who = null; if (seat) best = who = null;
  if (!best && !seat && !spot && atBar() && Math.cos(me.yaw) < -.5) who = baristas[0];
  const menu = !$('menu').hidden, can = menu || me.mode ? null : drinks.can; if (menu || who?.role === 'barista' && drinks.making) best = who = spot = null;
  if (can) scrap.cup(can, can === 'pick it up' ? 'up' : 'down', key('F')); show($('cup'), !!can); scrap.sip('sip', 'mug', key('Q')); show($('sip'), !menu && !me.mode && drinks.canSip);
  // the button stays a moment after you turn away, so it doesn't blink on and off
  const now = performance.now(); if (best || who || spot) foundAt = now; else if ((looking || friend || nearSeat) && !menu && !me.mode && !seat && !drinks.making && now - foundAt < 260) { setTimeout(() => { dirty = true; }, 270); return; }
  if (best !== looking || who !== friend || spot !== nearSeat) { looking = best; friend = who; nearSeat = spot; const [words, icon] = best === wayOut && best ? ['go home', 'door'] : best?.userData.jam ? ['the next jam', 'star'] : best ? ['look closer', 'eye'] : spot ? ['sit and draw', 'pencil'] : who?.role === 'barista' ? ['order a drink', 'mug'] : ['say hi', 'hi']; if (best || who || spot) scrap.look(words, icon, best && titleOf(best) || key('E')); show($('look'), !!(best || who || spot)); showHint(); }
}
const key = k => touch ? '' : `press ${k}`, titleOf = m => m === wayOut ? 'laidoodle.my' : m.userData.jam ? m.userData.jam.when : m.userData.mine ? 'yours' : m.userData.show === 'yours' ? 'an empty stand' : closeUp(m.userData.show).title, PRESS = { KeyE: 'look', KeyQ: 'sip', KeyF: 'cup' };
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { e.preventDefault(); return shutMenu(); } if (playing && me.mode === 'leave') { if (e.key === 'Escape' && leaving.phase === 'ask') { e.preventDefault(); stayHere(); } return; } if (playing && me.mode) { if (e.key === 'Escape') { e.preventDefault(); if ($('keep').hidden) $('done').click(); else standUp(); } if (e.code === 'KeyZ' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undo(); } return; } if (!playing || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Space' && !e.target.closest?.('button')) { e.preventDefault(); return jump(); } if (e.code === 'KeyC' && !e.repeat) return sitDown(); if (e.code === 'KeyH' && !e.repeat) return waveHi(); if (PRESS[e.code] && !e.repeat && !$(PRESS[e.code]).hidden) { e.preventDefault(); return $(PRESS[e.code]).click(); } if (MOVE[e.code] || /^Arrow/.test(e.code)) { e.preventDefault(); keys.add(e.code); if (MOVE[e.code]) { leaveSeat(); path = []; face = null; hintDone('walk'); } } });
addEventListener('keyup', e => keys.delete(e.code));
function letGo() { if (pen) { pen = null; table.end(); } keys.clear(); fingers.clear(); walkFinger = lookFinger = null; push.x = push.y = turnTo.x = turnTo.y = spin.x = spin.y = 0; restStick(); }
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });

function step(dt) {
  bounce(dt); sitting(dt); if (me.mode === 'leave') return goodbye(dt); if (me.mode) return;
  let sx = push.x, sy = push.y;
  for (const k of keys) if (MOVE[k]) { sx += MOVE[k][0]; sy += MOVE[k][1]; }
  const turn = keys.has('ArrowLeft') - keys.has('ArrowRight'); if (turn) look(turn * dt, 0, 1.7);
  const soft = 1 - Math.exp(-dt * 13); turnNow.x += (turnTo.x - turnNow.x) * soft; turnNow.y += (turnTo.y - turnNow.y) * soft;
  const far = Math.hypot(turnNow.x, turnNow.y); if (far > .04) { const v = (.3 + .7 * far) * dt; look(-turnNow.x * v * 2.3, -turnNow.y * v * 1.2, 1); }      // right stick: push right to look right, up to look up. Further is faster
  if (!fingers.size && Math.hypot(spin.x, spin.y) > 8) { if (performance.now() - spin.t > 90 && !spin.free) spin.x = spin.y = 0; spin.free = true; look(spin.x * dt, spin.y * dt); const slow = Math.exp(-dt * 6); spin.x *= slow; spin.y *= slow; } else if (fingers.size) spin.free = false;
  if (Math.abs(wantBehind - BEHIND) > .003) { BEHIND += (wantBehind - BEHIND) * (1 - Math.exp(-dt * 9)); dirty = true; }
  const n = Math.max(1, Math.hypot(sx, sy)); sx /= n; sy /= n;
  let vx = (sx * Math.cos(me.yaw) + sy * Math.sin(me.yaw)) * PACE, vz = (-sx * Math.sin(me.yaw) + sy * Math.cos(me.yaw)) * PACE;
  if (path.length) {
    const dx = path[0].x - me.x, dz = path[0].z - me.z, d = Math.hypot(dx, dz);
    if (d < .06) { path.shift(); }
    else { const v = Math.min(PACE, path.length > 1 ? PACE : d * 3 + .15); vx = dx / d * v; vz = dz / d * v; }
  }
  if (sx || sy) chosen = null;                               // walking on your own: the picture you tapped before no longer comes first
  if (sx || sy || path.length) me.down = false; const up = Math.max(0, 1 - me.ground * 1.5); vx *= up; vz *= up;      // on the floor: get up first, then walk
  if (wayOut && chosen === wayOut && !path.length) { chosen = null; if (!sx && !sy && Math.hypot(me.x - DOOR.x, me.z - DOOR.z) < 1.8) return askLeave(); }      // you tapped the door or its sign, and got there
  if (ordering && !path.length) { ordering = false; if (atBar()) openMenu(); }
  if (meeting && !path.length) {
    const p = meeting, d = Math.hypot(p.x - me.x, p.z - me.z); meeting = null;
    if (d < 1.9) {
      hello(p); let a = Math.atan2(me.x - p.x, me.z - p.z); if (p.showing > 0) { const off = Math.atan2(Math.sin(me.yaw - a), Math.cos(me.yaw - a)); a += off < 0 ? -.62 : .62; }      // they hold up a paper: look past your own shoulder
      face = { x: p.x, y: 1.25, z: p.z, front: { x: Math.sin(a), z: Math.cos(a) } };
    }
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
  const foot = Math.floor(me.steps / Math.PI + .5); me.steps = (me.steps + Math.hypot(me.x - was.x, me.z - was.z) * 4.6) % (Math.PI * 2); if (!me.y && Math.floor(me.steps / Math.PI + .5) % 2 !== foot % 2) sounds.play('footstep', { loud: .5 + .5 * me.go, rate: .95 + Math.random() * .1 });      // feet move only as far as you do
  // walking out through the door: ask first. Once, until you have stepped away from it again
  const out = me.z > 4.12 && Math.abs(me.x - DOOR.x) < DOOR.half; if (!out && me.z < 3.7) outAsked = false; if (out && !path.length && speed.z > .6 && !outAsked) return askLeave();
  if (path.length && Math.hypot(me.x - was.x, me.z - was.z) < .1 * dt && (stuck += dt) > .4) path = [];
  dirty = true;
}

/* ---------- 4 the loop: draws only when something changed, which saves battery ---------- */
let last = 0, drawn = 0, ran = false, wide = false, readyAfter = 0;
const times = [], all = { n: 0, ms: 0, slow: 0 }; let settled = false, bad = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(.05, ms / 1000); last = now;
  if (playing) { step(dt); crowd.step(dt, me); const stir = drinks.step(dt); if (drinks.brewing && !brewing) sounds.play('steam', { loud: Math.max(0, 1 - Math.hypot(me.x - 3.95, me.z - 3.8) / 8) }); brewing = drinks.brewing; if (stir === 2) dirty = true; else if (stir) crowdSeen = true; pointers.hide(!!me.mode || !!seat || !$('menu').hidden); if (pointers.step(dt, me)) crowdSeen = true; }
  if (table && table.show(now, !!pen || dirty && me.mode === 'draw')) crowdSeen = true;
  // you moved: draw at full speed. Only the others moved: half speed is plenty, and nothing at all when they are out of sight
  const mine = dirty; if (!mine && (!playing || now - drawn < 30)) { ran = false; return; }
  dirty = false; drawn = now;
  if (playing && me.mode !== 'leave') noticeArt();
  if (playing) sounds.level('street', Math.max(.1, 1 - Math.min(4.7 - me.z, me.x + 12.5) / 7));      // louder by the windows
  placeCamera(dt); const seen = showCrowd(camera, me.yaw, me); sheet(crowd.people); drinks.place(); placeBubble();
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
  if (!settled) { times.length = 0; return; }      // pictures are still arriving: a hiccup now says nothing about the phone
  const fps = 1000 * times.length / times.reduce((a, b) => a + b); times.length = 0;
  // struggling twice in a row: a little softer, then no floor reflections, then softer again. Never on one hiccup
  bad = fps < 45 ? bad + 1 : 0;
  if (bad > 1) {
    bad = 0; if (shared.strong.value && sharp <= 1.5) { shared.strong.value = 0; dirty = true; }
    else if (sharp > 1) { sharp = Math.max(1, sharp - .25); renderer.setPixelRatio(sharp); renderer.setSize(stage.clientWidth, stage.clientHeight, false); dirty = true; }
  }
  showMeter(fps);
}
function showMeter(fps) {
  if (fps) meter.dataset.now = Math.round(fps);
  const now = meter.dataset.now ? meter.dataset.now + ' fps' : 'fps';
  meter.textContent = !wide ? now : `${now} now\n${all.n ? Math.round(1000 * all.n / all.ms) : 0} fps on average\n${all.n ? (100 * all.slow / all.n).toFixed(1) : 0}% slow moments\nready in ${readyAfter.toFixed(1)} s\nscreen ${stage.clientWidth} × ${stage.clientHeight}, sharpness ${sharp}\nsound: ${sounds.state}`;
}
meter.onclick = () => { wide = !wide; meter.setAttribute('aria-expanded', wide); showMeter(); };

/* ---------- 5 one small hint at a time ---------- */
const hints = touch ? [['walk', 'left thumb: drag to walk'], ['look', 'right thumb: drag to look around'], ['tap', 'tap the floor, a picture, a person or a seat']]
  : [['look', 'drag to look around'], ['walk', 'W A S D or the arrow keys to walk'], ['tap', 'click the floor, a picture, a person or a seat']];
function hintDone(what) { const i = hints.findIndex(h => h[0] === what); if (i < 0) return; hints.splice(i, 1); setTimeout(showHint, 700); }
let noteUntil = 0;
function note(words) { noteUntil = performance.now() + 5000; scrap.hint(words); show($('hint'), true); setTimeout(showHint, 5100); }
function showHint() { for (const id of ['home', 'wave', 'jump', 'floor']) show($(id), playing && !me.mode); stick.hidden = !touch || !playing || !!me.mode; if (performance.now() < noteUntil) return; if (hints.length) scrap.hint(hints[0][1]); show($('hint'), !(!hints.length || !!looking || !!friend || !!nearSeat || !!me.mode || !$('menu').hidden)); }

/* ---------- 6 papers on the floor that show where something is waiting (pointers.js) ---------- */
let pointers = null; const BEEN = 'laidoodle-gallery-been';
function layHints() {
  const at = id => art.find(m => m.userData.show === id), group = ['big-eye2', 'rainbow-house', 'firework2', 'ink-eye'];
  const by = (id, icon, m, out = .8, shows = [id]) => { const { mid, front } = m.userData; return { id, icon, shows, x: mid.x + front.x * out, z: mid.z + front.z * out, go: () => visit(m, mid) }; };
  const long = n => { const t = art.filter(m => m.userData.show === `paper-${n}`), m = t[n === 1 ? 2 : 1]; return by(`paper-${n}`, 'eye', m, { 1: 1.65, 2: 1, 3: 1.1 }[n]); };      // paper 1 has the long low table in front of it
  let been = []; try { been = JSON.parse(localStorage.getItem(BEEN)) || []; } catch {}
  pointers = makePointers(scene, [long(3), long(1), long(2), by('frames', 'eye', at('rainbow-house'), .9, group), by('memories', 'photo', at('m2'), 1.1, ['m1', 'm15', 'm2', 'm3', 'mv1']), ...['garden', 'brown-house2', 'hopscotch', 'sleepy-eyes'].map(id => by(id, 'eye', at(id))),
    { id: 'bar', icon: 'mug', x: 3.1, z: COUNTER.z - .15, go: () => toCounter(3.1) },
    { id: 'table', icon: 'pencil', x: 4, z: 1.25, go: () => { const s = seats.filter(s => !s.by).sort((a, b) => beside(a.stand, me) - beside(b.stand, me))[0]; if (s) takeSeat(s); } },
    { id: 'corner', icon: 'sofa', x: -9.2, z: 2.25, go: () => meet(crowd.people.filter(p => p.role === 'rester').sort((a, b) => beside(a, me) - beside(b, me))[0]) }], new Set(Array.isArray(been) ? been : []));
}
/* the big board on the partition and the poster by the door (jam.js). They come last, and only if the list of jams answers */
function pinUp(c, jam, show, { x, y, z, w, front: [fx, fz], tilt = 0, step, hint }) {
  const h = w * c.height / c.width, mid = new THREE.Vector3(x, y, z), g = new THREE.PlaneGeometry(1, 1), p = g.attributes.position;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const u = a * w / 2 * Math.cos(tilt) - b * h / 2 * Math.sin(tilt), v = a * w / 2 * Math.sin(tilt) + b * h / 2 * Math.cos(tilt); p.setXYZ(i, x + fz * u, y + v, z - fx * u); });      // corners in the same order as the other pictures
  g.attributes.uv.set([0, 0, 1, 0, 1, 1, 0, 1]); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: '#f1eee8', transparent: true })); m.renderOrder = 1;
  m.userData = { show, jam: { title: `${jam.title}, ${jam.when}`, when: jam.when, files: [c.toDataURL('image/webp', .92)], link: jam.link }, mid, front: new THREE.Vector3(fx, 0, fz), tile: 0, step };
  scene.add(reflects(m)); art.push(m); pointers.add({ id: `${show}-${jam.id}`, icon: 'star', shows: [show], last: show === 'jam', x: x + fx * hint, z: z + fz * hint, go: () => visit(m, mid) }); dirty = true;
}
const asked = nextJams();                                   // asked at once, hung after the pictures
async function hangJams() {
  const jams = await asked; if (!jams) return;
  pinUp(await paintBoard(jams), jams.main, 'board', { x: -1.852, y: 1.45, z: -.5, w: 2.34, front: [-1, 0], step: 1.9, hint: 1.15 });
  pinUp(await paintPoster(jams.main), jams.main, 'jam', { x: 9.46, y: 1.52, z: 4.688, w: .74, front: [0, -1], tilt: .03, step: 1.25, hint: .74 });
}
function seen(id) { if (pointers.done(id)) try { localStorage.setItem(BEEN, JSON.stringify([...pointers.been])); } catch {} }

/* ---------- 7 look closer (closer.js does the dragging and zooming) ---------- */
const closer = $('closer'); let open = null, began = null;  // open: the picture you are holding. began: the one you walked up to
view = makeCloser({ closer, frame: $('frame'), strip: $('strip'), map: $('map'), local, onNext: another, onClose: () => { open = null; playing = true; dirty = true; canvas.focus({ preventScroll: true }); } });
const album = () => { const list = []; for (const m of art) { const { show, mine } = m.userData; if (show === 'yours' ? mine : !list.some(o => o.userData.show === show)) list.push(m); } return list; };
const corner = new THREE.Vector3();
function onScreen(m) {                                      // where it hangs on the screen right now
  const p = m.geometry.attributes.position, xs = [], ys = [];
  for (let i = 0; i < 4; i++) { corner.fromBufferAttribute(p, i).project(camera); if (corner.z > 1) return null; xs.push((corner.x + 1) / 2 * stage.clientWidth); ys.push((1 - corner.y) / 2 * stage.clientHeight); }
  const x = Math.min(...xs), y = Math.min(...ys), h = Math.max(...ys) - y; return x > stage.clientWidth || Math.max(...xs) < 0 || h < 8 ? null : { x, y, h };
}
function openCloser(m, side = 0) {
  const { mine: own, jam, show: id, tile } = m.userData, c = jam || (own ? { title: 'yours', files: [own.toDataURL()] } : closeUp(id)), can = canShow(id), many = c.files.length > 1, at = side ? null : onScreen(m);
  sounds.play('rustle'); letGo(); path = []; face = null; playing = false; open = m; if (!side) began = m; closer.hidden = false; const spot = pointers.spots.find(s => s.shows?.includes(id)); if (spot) seen(spot.id);
  $('name').textContent = c.title; $('soon').hidden = can; $('soon').textContent = 'This one stays between the people who were there.';
  $('more').hidden = !c.link; if (c.link) { scrap.more(c.link[0]); $('more').href = c.link[1]; }
  $('tip').hidden = !can; $('tip').textContent = (many ? 'drag along the paper, ' : '') + (touch ? 'pinch or tap to zoom' : many ? 'click to zoom' : 'scroll or click to zoom');
  if (can) view.open({ files: c.files.map(f => f.includes('big/') ? [f.replace('big/', ''), f] : [f, null]), alt: c.title, tile, from: at, side }); else $('strip').replaceChildren();
  if (!side) $('back').focus({ preventScroll: true });
}
function another(d) { if (!open || view.closing) return; const all = album(), i = all.findIndex(m => m === open || m.userData.show === open.userData.show && !open.userData.mine), next = all[(i + d + all.length) % all.length]; openCloser(next, d); }      // you stay where you are, however far you page
function closeCloser() { if (!closer.hidden && !view.closing) { sounds.play('picture-back'); camera.updateMatrixWorld(); view.close(open && open.userData.show === began.userData.show ? onScreen(began) : null); } }
closer.addEventListener('putback', closeCloser);
closer.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.stopPropagation(); closeCloser(); } if ('+=-'.includes(e.key)) view.zoom(e.key === '-' ? 1 / 1.5 : 1.5);
  if (/^Arrow(Left|Right)$/.test(e.key)) { const d = e.key === 'ArrowLeft' ? -1 : 1; if (view.many || view.view.want.z > 1.05) view.slide(-d * 220); else another(d); }
});
$('prev').onclick = () => another(-1); $('next').onclick = () => another(1);
$('back').onclick = closeCloser; $('look').onclick = () => looking === wayOut && looking ? askLeave() : looking ? openCloser(looking) : nearSeat ? takeSeat(nearSeat) : friend?.role === 'barista' ? toCounter() : friend && hello(friend);

/* ---------- 9 going home: the door asks first, then the host comes over to say bye bye ---------- */
const HOME = 'https://laidoodle.my/'; let leaving = { phase: null, t: 0 }, outAsked = false;
function askLeave() {
  if (me.mode || !playing) return; shutMenu(); letGo(); path = []; face = null; chosen = null; meeting = null; ordering = false; me.down = false; speed.x = speed.z = 0; outAsked = true;
  me.mode = 'leave'; leaving = { phase: 'ask', t: 0 }; $('leave').hidden = false; show($('look'), false); looking = friend = nearSeat = null; showHint(); sounds.play('rustle'); sounds.warm('byebye'); dirty = true; $('stayin').focus({ preventScroll: true });
}
function stayHere() { sounds.hushVoice(); $('leave').hidden = true; crowd.stay(); me.mode = null; leaving = { phase: null, t: 0 }; showHint(); dirty = true; canvas.focus({ preventScroll: true }); }
$('stayin').onclick = stayHere;
$('goout').onclick = () => {
  $('leave').hidden = true; if (speaker) { speaker = null; show(bubble, false); } const h = crowd.people[0]; headAt.set(h.x, 1, h.z).project(camera); const seen = headAt.z < 1 && Math.abs(headAt.x) < 1.1;
  const spot = keepInside({ x: me.x - 1.15, z: me.z - .3 }); leaving = { phase: 'come', t: 0, host: crowd.seeOff(me, spot, !seen) }; say(h, 'wait, wait!', true); canvas.focus({ preventScroll: true });
};
function goodbye(dt) {                                      // the camera looks at the door, the host comes in from the side
  leaving.t += dt; const { phase, t, host } = leaving, turn = 1 - Math.exp(-dt * 4), near = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)); me.go *= 1 - Math.exp(-dt * 10);
  if (phase === 'ask') return; dirty = true;
  const half = (a, k) => ({ x: a.x + (camera.position.x - a.x) * k, z: a.z + (camera.position.z - a.z) * k }), to = half(host, .5); if (host.bye?.here) host.face = half(me, .62);      // both turn a little towards you, so you can see them wave
  me.yaw += near(Math.PI, me.yaw) * turn; me.pitch += (.02 - me.pitch) * turn; me.heading += near(Math.atan2(me.x - to.x, me.z - to.z), me.heading) * (1 - Math.exp(-dt * 7));
  if (phase === 'come' && (host.bye?.here || t > 5)) { const voice = sounds.voice('byebye'); Object.assign(leaving, { phase: 'say', t: 0, long: Math.max(3.2, voice + .4) }); host.waving = Math.max(2.6, voice - .3); me.waving = Math.max(2, voice - 1); say(host, `byebye${welcome?.name ? ', ' + welcome.name : ''}! see u at the next jam`, true, voice); }
  if (phase === 'say' && t > leaving.long) { leaving.phase = 'go'; sounds.hushVoice(); $('bye').hidden = false; sounds.play('step-in'); setTimeout(() => { location.href = HOME; }, 520); }
}
addEventListener('pageshow', e => { if (e.persisted && leaving.phase === 'go') { $('bye').hidden = true; stayHere(); } });      // came back with the back button

/* ---------- 8 start ---------- */
$('turned').onclick = async () => { await goFull(); handTurned = true; resize(); };      // Android turns the screen by itself here, then the film starts
let inside = false;
function enter(choice) {                                    // from the menu into the room, the first time and every time after
  goFull();
  you.wear(choice); reflects(you.root); playing = true; dirty = true; meter.hidden = !/[?&]fps/.test(location.search); showMeter(); showHint(); canvas.tabIndex = -1; canvas.focus({ preventScroll: true });
  sounds.start(); sounds.level('room', 1); sounds.level('tune', 1); if (!inside) sounds.play('step-in'); if (!inside && welcome?.name) note(`welcome back, ${welcome.name}!`); inside = true;
}
$('home').onclick = () => { letGo(); shutMenu(); me.down = false; path = []; face = null; playing = false; showHint(); menu.open(); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); playing = false; menu.failed('the room went to sleep', 'wake it up'); });
tellFull(inApp); const stay = askToMove($('inapp'));      // inside Instagram: nothing starts until they choose
addEventListener('resize', resize); resize();
await stay; const door = comeIn($('door')).then(name => { welcome = { name }; opening(); });      // the room loads while they type
try {
  await build(); readyAfter = performance.now() / 1000;
  await door; menu.ready(); dirty = true; requestAnimationFrame(frame); bringPictures().finally(() => { allUp(); setTimeout(() => { settled = true; }, 1500); }).then(hangJams).catch(e => console.warn('no poster', e));
} catch (e) { console.error(e); menu.failed('the room didn’t load. check your connection?'); }
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.test = { set quality(f) { settled = true; times.length = 0; for (let i = 0; i < 45; i++) measure(1000 / f); }, get sharp() { return sharp; }, get settled() { return settled; }, me, menu, sounds, get pointers() { return pointers; }, get view() { return view.view; }, openCloser, another, say, onScreen, get drinks() { return drinks; }, toCounter, get crowd() { return crowd; }, meet, seats, takeSeat, get table() { return table; }, get seat() { return seat; }, scene, shared, drawMirror, get friend() { return friend?.role; }, camera, art, get waiting() { return waiting.length; }, get looking() { return looking?.userData.show; }, get path() { return path; }, get dirty() { return dirty; }, renderer };
