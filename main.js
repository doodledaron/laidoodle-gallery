// THE BARE ROOM. Step 1 of the gallery: does walking and looking feel smooth on a real phone?
// Light and shadows were painted into the pictures beforehand (see blender/), so the phone only draws flat pictures.
import * as THREE from './vendor/three.module.min.js';
import { EYE, keepInside, route } from './walk.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('world'), stick = $('stick'), knob = stick.firstElementChild, meter = $('meter');
const touch = navigator.maxTouchPoints > 0 && matchMedia('(any-pointer: coarse)').matches;
const fail = text => { $('how').textContent = text; $('go').hidden = true; };

/* ---------- 1 stage ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { fail('This browser can’t show 3D. Try opening the link in Safari or Chrome.'); throw e; }
const scene = new THREE.Scene(); scene.background = new THREE.Color('#eef2f1');
const camera = new THREE.PerspectiveCamera(55, 1, .08, 40); camera.rotation.order = 'YXZ';
const me = { x: 8.4, z: 2.5, yaw: 1.2, pitch: -.03 };       // just inside the door, facing down the room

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
  restStick(); dirty = true;
}
// a finger position on the screen -> the same position inside the (maybe turned) stage
const local = e => sideways ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };

/* ---------- 2 the room ---------- */
const floorAndWalls = [];
async function build() {
  const loader = new THREE.TextureLoader();
  const picture = async name => { const t = await loader.loadAsync(`room/${name}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const [shapes, floor, walls, outside] = await Promise.all([fetch('room/room.json').then(r => { if (!r.ok) throw new Error('room.json ' + r.status); return r.json(); }), picture('floor'), picture('walls'), picture('outside')]);
  for (const [name, map] of [['floor', floor], ['walls', walls]]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(shapes[name].pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(shapes[name].uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map })); m.name = name; scene.add(m); floorAndWalls.push(m);
  }
  // polished concrete: a second, upside-down room seen faintly through the floor. Costs almost nothing.
  const [ground, room] = floorAndWalls, mirror = new THREE.Mesh(room.geometry, new THREE.MeshBasicMaterial({ map: walls }));
  mirror.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, 3.5);'); };   // blurry on purpose
  mirror.scale.y = -1; mirror.position.y = -.004; scene.add(mirror);
  ground.material.transparent = true; ground.material.opacity = .84;
  // outside: soft trees by the big window, plain daylight behind the high one
  outside.wrapS = THREE.MirroredRepeatWrapping; outside.repeat.x = 4;
  const trees = new THREE.Mesh(new THREE.PlaneGeometry(38, 5.3), new THREE.MeshBasicMaterial({ map: outside }));
  trees.position.set(-11.6, 1.75, -1.15); trees.rotation.y = Math.PI / 2;
  const daylight = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ color: '#eef2f1' }));
  daylight.position.set(3, 1.95, 4.0); daylight.rotation.y = Math.PI; scene.add(trees, daylight);
  scene.traverse(o => { o.updateMatrixWorld(); o.matrixAutoUpdate = false; });
  renderer.compile(scene, camera);
}

/* ---------- 3 walking and looking ---------- */
const keys = new Set(), fingers = new Map(), push = { x: 0, y: 0 }, speed = { x: 0, z: 0 };
let path = [], walkFinger = null, stuck = 0;
const REACH = 46, PACE = 2.1, TURN = .0052;
function restStick() { if (walkFinger === null) { stick.style.left = 'calc(88px + var(--l))'; stick.style.top = `calc(100% - 88px - var(--b))`; knob.style.transform = ''; } }
const look = (dx, dy, k = TURN) => { me.yaw += dx * k; me.pitch = Math.min(1.1, Math.max(-1.1, me.pitch + dy * k)); dirty = true; };

canvas.addEventListener('pointerdown', e => {
  if (!playing || (e.pointerType === 'mouse' && e.button)) return;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  const p = local(e), walks = e.pointerType !== 'mouse' && walkFinger === null && p.x < stage.clientWidth * .45;
  fingers.set(e.pointerId, { ...p, x0: p.x, y0: p.y, t: performance.now(), walks, moved: false });
  if (walks) walkFinger = e.pointerId;
});
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return;
  const p = local(e);
  if (!f.moved && Math.hypot(p.x - f.x0, p.y - f.y0) > 8) { f.moved = true; hintDone(f.walks ? 'walk' : 'look'); if (f.walks) { path = []; stick.style.left = f.x0 + 'px'; stick.style.top = f.y0 + 'px'; } }
  if (f.moved && f.walks) {
    const dx = p.x - f.x0, dy = p.y - f.y0, d = Math.hypot(dx, dy), k = Math.min(1, REACH / (d || 1));
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    push.x = dx * k / REACH; push.y = dy * k / REACH;
  } else if (f.moved) look(p.x - f.x, p.y - f.y);           // the view follows your finger, like dragging a photo
  f.x = p.x; f.y = p.y;
});
function lift(e) {
  const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
  if (e.pointerId === walkFinger) { walkFinger = null; push.x = push.y = 0; restStick(); }
  if (e.type === 'pointerup' && !f.moved && performance.now() - f.t < 400) walkTo(f.x, f.y);
}
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, lift);
for (const t of ['contextmenu', 'gesturestart']) stage.addEventListener(t, e => e.preventDefault());

const ray = new THREE.Raycaster();
function walkTo(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / stage.clientWidth * 2 - 1, 1 - y / stage.clientHeight * 2), camera);
  const hit = ray.intersectObjects(floorAndWalls)[0]; if (!hit) return;
  const to = hit.point.clone();
  if (hit.object.name === 'walls') to.addScaledVector(hit.face.normal, 1.3);      // tap a wall: stop a step back from it, to see it
  path = route({ x: me.x, z: me.z }, keepInside({ x: to.x, z: to.z })); stuck = 0;
  if (path.length) hintDone('tap');
}
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => { if (!playing || e.metaKey || e.ctrlKey || e.altKey) return; if (MOVE[e.code] || /^Arrow/.test(e.code)) { e.preventDefault(); keys.add(e.code); if (MOVE[e.code]) { path = []; hintDone('walk'); } } });
addEventListener('keyup', e => keys.delete(e.code));
function letGo() { keys.clear(); fingers.clear(); walkFinger = null; push.x = push.y = 0; restStick(); }
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });

function step(dt) {
  let sx = push.x, sy = push.y;
  for (const k of keys) if (MOVE[k]) { sx += MOVE[k][0]; sy += MOVE[k][1]; }
  const turn = keys.has('ArrowLeft') - keys.has('ArrowRight'); if (turn) look(turn * dt, 0, 1.7);
  const n = Math.max(1, Math.hypot(sx, sy)); sx /= n; sy /= n;
  let vx = (sx * Math.cos(me.yaw) + sy * Math.sin(me.yaw)) * PACE, vz = (-sx * Math.sin(me.yaw) + sy * Math.cos(me.yaw)) * PACE;
  if (path.length) {
    const dx = path[0].x - me.x, dz = path[0].z - me.z, d = Math.hypot(dx, dz);
    if (d < .06) { path.shift(); }
    else { const v = Math.min(PACE, path.length > 1 ? PACE : d * 3 + .15); vx = dx / d * v; vz = dz / d * v; }
  }
  const ease = path.length ? 1 : 1 - Math.exp(-dt * 11);
  speed.x += (vx - speed.x) * ease; speed.z += (vz - speed.z) * ease;
  if (Math.hypot(speed.x, speed.z) < .01) { speed.x = speed.z = 0; return; }
  const was = { x: me.x, z: me.z }; me.x += speed.x * dt; me.z += speed.z * dt; keepInside(me);
  if (path.length && Math.hypot(me.x - was.x, me.z - was.z) < .1 * dt && (stuck += dt) > .4) path = [];
  dirty = true;
}

/* ---------- 4 the loop: draws only when something changed, which saves battery ---------- */
let last = 0, ran = false, wide = false, readyAfter = 0;
const times = [], all = { n: 0, ms: 0, slow: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(.05, ms / 1000); last = now;
  if (playing) step(dt);
  if (!dirty) { ran = false; return; }
  dirty = false;
  camera.position.set(me.x, EYE, me.z); camera.rotation.set(me.pitch, me.yaw, 0);
  renderer.render(scene, camera);
  if (playing && ran && ms < 1000) measure(ms);
  ran = true;
}
function measure(ms) {
  times.push(ms); all.n++; all.ms += ms; if (ms > 34) all.slow++;
  if (times.length < 45) return;
  const fps = 1000 * times.length / times.reduce((a, b) => a + b); times.length = 0;
  // struggling: draw a little softer rather than stutter
  if (fps < 45 && sharp > 1) { sharp = Math.max(1, sharp - .25); renderer.setPixelRatio(sharp); renderer.setSize(stage.clientWidth, stage.clientHeight, false); }
  showMeter(fps);
}
function showMeter(fps) {
  if (fps) meter.dataset.now = Math.round(fps);
  const now = meter.dataset.now ? meter.dataset.now + ' fps' : 'fps';
  meter.textContent = !wide ? now : `${now} now\n${all.n ? Math.round(1000 * all.n / all.ms) : 0} fps on average\n${all.n ? (100 * all.slow / all.n).toFixed(1) : 0}% slow moments\nready in ${readyAfter.toFixed(1)} s\nscreen ${stage.clientWidth} × ${stage.clientHeight}, sharpness ${sharp}`;
}
meter.onclick = () => { wide = !wide; meter.setAttribute('aria-expanded', wide); showMeter(); };

/* ---------- 5 one small hint at a time ---------- */
const hints = touch ? [['walk', 'left thumb: drag to walk'], ['look', 'right thumb: drag to look around'], ['tap', 'or tap the floor to walk there']]
  : [['look', 'drag to look around'], ['walk', 'W A S D or the arrow keys to walk'], ['tap', 'or click the floor to walk there']];
function hintDone(what) { const i = hints.findIndex(h => h[0] === what); if (i < 0) return; hints.splice(i, 1); setTimeout(showHint, 700); }
function showHint() { $('hint').hidden = !hints.length; if (hints.length) $('hint').textContent = hints[0][1]; }

/* ---------- 6 start ---------- */
$('how').textContent = touch ? 'Left thumb walks, right thumb looks around.' : 'Drag to look around. W A S D or the arrow keys to walk.';
$('turned').onclick = () => { handTurned = true; resize(); };
$('go').onclick = () => { playing = true; $('intro').classList.add('gone'); $('intro').inert = true; stick.hidden = !touch; meter.hidden = false; showMeter(); showHint(); canvas.tabIndex = -1; canvas.focus({ preventScroll: true }); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); playing = false; $('intro').classList.remove('gone'); $('intro').inert = false; $('how').textContent = 'The room went to sleep.'; const go = $('go'); go.textContent = 'open it again'; go.onclick = () => location.reload(); });
addEventListener('resize', resize); resize();
try {
  await build(); readyAfter = performance.now() / 1000;
  $('go').disabled = false; $('go').textContent = 'step in'; dirty = true; requestAnimationFrame(frame);
} catch (e) { console.error(e); fail('The room didn’t load. Check your connection, then refresh the page.'); }
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.test = { me, get path() { return path; }, get dirty() { return dirty; }, renderer };
