// THE OPENING FILM. About 5 seconds: a doodler gets a ride, says "thank you boss!" and reaches the café.
// The last picture is the main menu: same paper, same ground line, same door, same doodler in the same spot.
//
//   if (introDue()) playIntro({ host, menu, color, has, onSound(name) {}, onDone() {} });      // returns { skip(), playing }
//   host   an empty element inside #stage, on top of the menu. It is filled here and emptied again at the end
//   menu   the element given to makeMenu(), already open. The film measures its door, doodler and ground line
//   color, has   who you are, from characters.js
// Sounds it asks for: 'pop', 'step', 'car' (pulls up, then drives), 'toot', 'chime' (the menu appears).
//
// How it works: the street is one long drawing and the "camera" slides along it. 100 units = 1 metre, feet at 0, up is minus.
// Only the lines are redrawn (5 times a second). Sliding just moves finished drawings, which costs a phone very little.
import { doodler, cafeDoor } from './menu.js';

/* ---------- CHANGE THE TIMING HERE: seconds from the start ---------- */
const TIME = {
  hello: .08,                    // the doodler pops up, phone in hand
  carIn: [.2, .85],              // the car rolls in
  getIn: [.95, 1.2],             // walks behind the car and gets in
  ride: [1.3, 2.45],             // past the shops
  getOut: [2.5, 2.7],
  thanks: [2.75, 3.6],          // the speech bubble, and the wave
  carOff: [3.35, 4.05],          // the car leaves
  toot: [3.4, 3.66],
  walk: [3.65, 4.45],            // to the café door
  tidy: [4.2, 4.5],              // the ground line shrinks to the menu's
  end: 4.65,                     // the menu takes over, its words pop in
};
/* ---------- AND THE WORDS ---------- */
const WORDS = { thanks: 'thank you boss!', toot: 'toot!', shops: ['kumokko', 'salju senja', 'KUALI EMAS MART'] };
const RIDE = 1050, SHOP = 206;   // how far the ride goes, and how wide a shop is (100 = 1 metre)

const BLUE = '#1F35B3', PINK = '#E4566A', TANG = '#E8792B', PAPER = '#F7EFDF', SCRAP = '#ECE0C8', RIM = '#FFFBF2', SEEN = 'laidoodle-gallery-intro';

/** true the first time in this visit (until the tab is closed). When the browser blocks storage it plays every time */
export function introDue() { try { return !sessionStorage.getItem(SEEN); } catch { return true; } }
const markSeen = () => { try { sessionStorage.setItem(SEEN, '1'); } catch { /* blocked: fine */ } };

/* ---------- a pen ---------- */
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, f = v => v.toFixed(1);
const shaky = (r, p, k) => 'M' + p.map(([x, y]) => `${f(x + (r() - .5) * k)} ${f(y + (r() - .5) * k)}`).join('L');
const stroke = (r, color, width, ...lines) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${lines.map(p => shaky(r, p, 1.7)).join('')}"/>`;
const fill = (r, color, p, k = 1.4) => `<path fill="${color}" d="${shaky(r, p, k)}Z"/>`;
const circle = (x, y, size, from = 0, to = 6.4, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [x + size * Math.cos(a), y + size * Math.sin(a)]; });
// a box with torn edges. The tear stays the same (its own seed), only pen lines wobble
function torn(x, y, w, h, seed, color) {
  const r = random(seed * 331 + 7), p = [], side = (x0, y0, x1, y1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 9); for (let i = 0; i < n; i++) p.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y); return fill(r, color, p, 4);
}
const words = (text, x, y, size, tilt = 0) => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" transform="rotate(${tilt} ${f(x)} ${f(y)})">${text}</text>`;

/* ---------- who and what is in the film ---------- */
/** the doodler. pose: { step: null or how far through a pair of steps, arm: 'down', 'phone' or 'wave' } */
function person(who, seed, { step = null, arm = 'down' }) {
  const whole = doodler(who, seed); if (step === null && arm === 'down') return whole;               // standing still: exactly the menu's drawing
  const bare = doodler({ ...who, has: [] }, seed), head = bare.slice(0, bare.indexOf('/>') + 2), worn = whole.startsWith(bare) ? whole.slice(bare.length) : '';
  const r = random(seed * 911 + 5), color = who.color, s = Math.sin(step || 0), c = Math.cos(step || 0), go = step === null ? 0 : 1;
  // two parts from a joint: a and b are angles, 0 hangs straight down, more is towards the right
  const limb = (x, y, a, l1, b, l2) => { const k = [x + l1 * Math.sin(a), y + l1 * Math.cos(a)]; return [[x, y], k, [k[0] + l2 * Math.sin(a + b), k[1] + l2 * Math.cos(a + b)]]; };
  const leg = (side, swing, bend) => { const p = go ? limb(0, -76, swing * .55, 37, -Math.max(0, bend) * .95, 35) : limb(side * 1.5, -76, side * .09, 37, 0, 35); return [...p, [p[2][0] + (go || side) * 6, p[2][1] - 1]]; };
  const left = go ? limb(0, -113, -s * .6, 24, .5, 24) : limb(-1.5, -113, -.42, 24, .16, 24);
  const right = arm === 'phone' ? limb(1.5, -113, .55, 24, 1.35, 22) : arm === 'wave' ? limb(1.5, -113, 2.35, 24, seed % 2 ? .05 : .65, 24) : go ? limb(0, -113, s * .6, 24, .5, 24) : limb(1.5, -113, .42, 24, -.16, 24);
  const [hx, hy] = right[2], phone = arm !== 'phone' ? '' : fill(r, RIM, [[hx - 2, hy - 20], [hx + 11, hy - 17], [hx + 7, hy + 5], [hx - 6, hy + 2]]) + stroke(r, BLUE, 3.4, [[hx - 2, hy - 20], [hx + 11, hy - 17], [hx + 7, hy + 5], [hx - 6, hy + 2], [hx - 2, hy - 20]])
    + stroke(r, PINK, 3.4, [[hx + 9, hy - 28], [hx + 13, hy - 37]], [[hx + 18, hy - 21], [hx + 28, hy - 26]], [[hx + 18, hy - 10], [hx + 28, hy - 9]]);
  return head + stroke(r, color, 5, [[0, -127], [0, -101], [0, -76]], left, right, leg(-1, s, c), leg(1, -s, -c)) + phone + worn;
}
/** a small car, nose to the right. 0 is its middle, on the road */
function car(who, seed, riding, id) {
  const r = random(seed * 419 + 3), boss = who.color === PINK ? BLUE : PINK;
  const shell = [[-138, -26], [-143, -70], [-134, -88], [-116, -134], [-98, -143], [18, -143], [34, -136], [80, -92], [128, -82], [142, -66], [143, -26]];
  const back = [[-114, -92], [-99, -130], [-40, -131], [-40, -92]], front = [[-29, -92], [-29, -131], [16, -130], [59, -92]];
  return fill(r, PINK, shell) + fill(r, RIM, back) + fill(r, RIM, front)
    + `<g clip-path="url(#${id})"><g transform="translate(12 8) scale(.8)">${doodler({ color: boss === PINK ? BLUE : boss, has: [] }, seed + 2)}</g>${riding ? `<g transform="translate(-72 8) scale(.8)">${doodler(who, seed)}</g>` : ''}</g>`
    + stroke(r, BLUE, 5, [...shell, shell[0]])
    + stroke(r, BLUE, 3.6, [...back, back[0]], [...front, front[0]], [[-34, -92], [-35, -60], [-34, -32]], [[-52, -78], [-42, -78]], [[34, -78], [24, -78]], [[59, -92], [61, -60], [52, -40]])
    + fill(r, TANG, circle(133, -68, 6.5))
    + [-88, 90].map(x => fill(r, RIM, circle(x, -23, 24)) + stroke(r, BLUE, 5, circle(x, -23, 24)) + stroke(r, BLUE, 4, circle(x, -23, 6))).join('');
}
/** a shoplot: shop below, windows above. 0 is its left wall */
function shop(i, seed) {
  const r = random(seed * 263 + i * 31 + 1), w = SHOP - 8, tall = [232, 216, 238][i % 3], name = WORDS.shops[i], tint = i % 2 ? RIM : SCRAP;
  const box = (x, y, bw, bh) => [[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh], [x, y]];
  let s = torn(0, -tall, w, tall - 4, i + 1, tint) + stroke(r, BLUE, 3, [[2, 0], [2, -tall + 3], [w - 2, -tall + 3], [w - 2, 0]]);
  for (const x of [20, 78, 136]) s += stroke(r, BLUE, 2.6, box(x, -tall + 18, 40, 38), [[x + 20, -tall + 18], [x + 20, -tall + 56]]);                 // upstairs
  s += torn(-3, -154, w + 6, 40, i + 9, i % 2 ? SCRAP : RIM) + stroke(r, BLUE, 3, box(-3, -154, w + 6, 40)) + words(name, w / 2, -124, name.length > 12 ? 22 : 31, i % 2 ? 1 : -1);
  if (i % 3 === 0) s += stroke(r, BLUE, 2.6, box(18, -92, 70, 60), [[112, 0], [112, -94], [170, -94], [170, 0]], [[122, -40], [122, -52]]) + fill(r, PINK, [[8, -114], [w - 8, -114], [w - 14, -99], [14, -99]]);
  if (i % 3 === 1) s += stroke(r, BLUE, 2.6, box(18, -96, 162, 96), ...[-80, -64, -48, -32, -16].map(y => [[19, y], [179, y]]));                          // shutter half asleep
  if (i % 3 === 2) s += stroke(r, BLUE, 2.6, [[24, 0], [24, -96], [80, -96], [80, 0]], [[52, -95], [52, 0]], box(100, -92, 78, 50), [[96, -14], [182, -14]], [[104, 0], [104, -26], [134, -26], [134, 0]], [[144, 0], [144, -22], [174, -22], [174, 0]]);
  return s;
}
/** the speech bubble. 0, 0 is the head it belongs to */
function bubble(color, seed) {
  const r = random(seed * 131 + 7), x = 84, y = -56, n = 26, p = Array.from({ length: n + 1 }, (_, i) => { const a = 2.45 + i / n * 5.95, c = Math.cos(a), s = Math.sin(a); return [x + 106 * Math.sign(c) * Math.abs(c) ** .6, y + 32 * Math.sign(s) * Math.abs(s) ** .6]; });
  const edge = [[16, -8], ...p, [16, -8]];
  return fill(r, RIM, edge, 1) + stroke(r, color, 3.4, edge) + words(WORDS.thanks, x, y + 13, 43, seed % 2 ? -1.5 : -1) + stroke(r, PINK, 3.6, [[x + 116, y - 22], [x + 128, y - 30]], [[x + 118, y], [x + 133, y]]);
}
const toot = seed => { const r = random(seed * 53 + 1); return words(WORDS.toot, 46, -156, 32, 6) + stroke(r, PINK, 4, [[152, -86], [166, -96]], [[156, -70], [174, -71]], [[152, -54], [166, -46]]); };

/* ---------- moving about ---------- */
const part = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));                     // 0 before, 1 after, a straight line between
const start = k => k * k, brake = k => 1 - (1 - k) * (1 - k);                                    // a car needs a moment to get going and to stop
const drive = k => k < .2 ? k * k / .32 : k > .8 ? 1 - (1 - k) * (1 - k) / .32 : .125 + (k - .2) * 1.25;
const pop = (t, at) => t < at ? 0 : t < at + .05 ? .6 : t < at + .11 ? 1.12 : 1;                 // three drawings and it's there
const popped = (t, [a, b]) => t < b ? pop(t, a) : t < b + .05 ? .7 : 0;
const CUES = [[TIME.hello, 'pop'], [TIME.carIn[0], 'car'], [TIME.getIn[0], 'step'], [TIME.getIn[1], 'pop'], [TIME.ride[0], 'car'], [TIME.getOut[0], 'step'], [TIME.thanks[0], 'pop'], [TIME.toot[0], 'toot'],
  ...[0, 1, 2, 3].map(i => [TIME.walk[0] + (TIME.walk[1] - TIME.walk[0]) * i / 4, 'step']), [TIME.end, 'chime']];

let films = 0;
/** at: only for intro-test.html, holds the film still at that second */
export function playIntro({ host, menu, color = BLUE, has = [], onSound = () => {}, onDone = () => {}, at = null }) {
  const who = { color, has }, id = 'intro-window-' + ++films, find = s => menu.querySelector(s);
  let playing = true, frame = 0, t = at ?? 0, last = 0, cue = 0, beat = 0, place = null;
  const sound = name => { try { onSound(name); } catch (e) { console.warn('intro sound', e); } };
  markSeen();

  function finish() {
    if (!playing) return; playing = false; cancelAnimationFrame(frame); watch?.disconnect(); removeEventListener('keydown', key, true);
    menu.classList.remove('menu-waiting'); menu.inert = false; host.replaceChildren(); host.hidden = true; host.onclick = null; host.classList.remove('intro-film');
    onDone();
  }
  const key = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) finish(); };
  const film = { skip: finish, get playing() { return playing; } };
  let watch = null;
  // less movement asked for, or the menu isn't there to land on: straight to the menu
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !find('#menu-door') || !find('#menu-figure')) { queueMicrotask(finish); return film; }

  menu.classList.add('menu-waiting'); menu.inert = true;         // only its paper, ground, door and doodler, hidden under ours
  host.hidden = false; host.classList.add('intro-film');
  host.innerHTML = `<svg aria-hidden="true"><defs><clipPath id="${id}"><path d="M-113 -93L-98 -129L-41 -130L-41 -93ZM-28 -93L-28 -130L16 -129L58 -93Z"/></clipPath></defs>
    <path data-g="ground" fill="none" stroke="${BLUE}" stroke-width="4"/><g data-g="world"><g data-g="road"/><g data-g="shops"/><g data-g="door"/></g>
    <g data-g="me"/><g data-g="car"/><g data-g="toot"/><g data-g="bubble"/></svg><button class="intro-skip">skip</button>`;
  const g = {}; for (const e of host.querySelectorAll('[data-g]')) g[e.dataset.g] = e;
  const skip = host.querySelector('.intro-skip');
  host.onclick = finish; addEventListener('keydown', key, true);
  document.fonts?.load('700 30px Cheesay').catch(() => {});

  /* where the menu has its door, doodler and ground, in the host's own pixels. When the phone is upright the stage is turned a quarter: turn the numbers back */
  function measure() {
    const h = host.getBoundingClientRect(), W = host.offsetWidth, H = host.offsetHeight, turned = Math.abs(h.width - W) > 1;
    const box = s => { const b = find(s)?.getBoundingClientRect(); return b && (turned ? { x: b.top - h.top, y: h.right - b.right, w: b.height, h: b.width } : { x: b.left - h.left, y: b.top - h.top, w: b.width, h: b.height }); };
    const door = box('#menu-door'), me = box('#menu-figure'), line = box('#menu-ground'); place = null; if (!W || !door?.h || !me?.h) return;
    const k = door.h / 250;                                      // pixels in one unit. The numbers match the viewBoxes in menu.js
    place = { k, W, floor: door.y + door.h - 4 * k, wide: W / k, door: (door.x + door.w / 2) / k, me: (me.x + me.w / 2) / k, size: me.h / 184 / k, feet: me.y + me.h - 4 * me.h / 184, ground: line ? { x: line.x, w: line.w, y: line.y + line.h / 2 } : { x: 0, w: W, y: door.y + door.h - 4 * k } };
  }
  const put = (el, x, y, scale = 1, turn = 0) => { el.style.display = scale ? '' : 'none'; if (scale) el.setAttribute('transform', `translate(${f(x * place.k)} ${f(place.floor + y * place.k)}) scale(${(scale * place.k).toFixed(4)}) rotate(${f(turn)})`); };
  const old = {}, redraw = (name, key, draw) => { if (old[name] !== key) { old[name] = key; g[name].innerHTML = draw(); } };       // only when it really changed

  function draw() {
    if (!place) return;
    const b = (at === null ? Math.floor(t / .19) : beat) % 6 + 1, { k, W, wide, me } = place, T = TIME;
    const stand = wide * .21, parked = stand + 192;               // where the doodler waits and where the car stops, on screen
    // the street
    const slide = RIDE * (1 - drive(part(t, T.ride))), moving = t > T.ride[0] && t < T.ride[1];
    g.world.setAttribute('transform', `translate(${f(slide * k)} ${f(place.floor)}) scale(${k.toFixed(4)})`);
    g.shops.style.display = slide > 0 ? '' : 'none';
    if (slide > 0) redraw('shops', b, () => WORDS.shops.map((_, i) => `<g transform="translate(${-SHOP * (WORDS.shops.length - i) - 24} 0)">${shop(i, b)}</g>`).join(''));
    redraw('road', b, () => { const r = random(b * 17 + 2); return stroke(r, BLUE, 3, ...Array.from({ length: 13 }, (_, i) => [[-RIDE + i * 80 + 20, 22 + i % 2 * 8], [-RIDE + i * 80 + 44, 22 + i % 2 * 8]])); });
    if (slide < wide) redraw('door', b + '|' + place.door, () => `<g transform="translate(${f(place.door)} 0)">${cafeDoor(b)}</g>`);
    // the ground line: drawn in from the left, and in the end it lets go of the left side, where the menu's words come
    const from = -12 + (place.ground.x + place.ground.w * .01 + 12) * part(t, T.tidy), full = place.ground.x + place.ground.w * .99, to = from + (full - from) * Math.min(1, .3 + t / .25);
    const gr = random(b * 77 + 9), n = Math.max(2, Math.round((to - from) / W * 58)); g.ground.setAttribute('d', 'M' + Array.from({ length: n + 1 }, (_, i) => `${f(from + (to - from) * i / n)} ${f(place.ground.y + (gr() - .5) * 2.4)}`).join('L'));
    // the car
    const inn = part(t, T.carIn), off = part(t, T.carOff), riding = t >= T.getIn[1] && t < T.getOut[0];
    const carX = -170 + (parked + 170) * brake(inn) + (wide + 200 - parked) * start(off), rolls = inn > 0 && inn < 1 || moving || off > 0;
    const nod = t > T.carIn[1] - .08 && t < T.carIn[1] + .08 || t > T.ride[1] - .1 && t < T.ride[1] + .06 ? 1.4 : off > 0 && off < .5 || moving && part(t, T.ride) < .25 ? -1.4 : 0;
    put(g.car, carX, 5 - (rolls && Math.floor(t * 12) % 2 ? 2.5 : 0), inn > 0 && off < 1 ? 1 : 0, nod);
    redraw('car', b + '|' + riding + moving, () => car(who, b, riding, id) + (moving ? stroke(random(b), PINK, 4, [[-160, -40], [-196, -40]], [[-164, -72], [-184, -72]], [[-158, -104], [-190, -104]]) : ''));
    const horn = popped(t, T.toot); put(g.toot, carX, 5, horn); if (horn) redraw('toot', b, () => toot(b));
    // the doodler
    const goIn = part(t, T.getIn), goOut = part(t, T.getOut), walk = part(t, T.walk), door = parked - 72;
    const far = goOut > 0 ? stand + (door - stand) * (1 - goOut) : goIn > 0 ? stand + (door - stand) * goIn : stand, x = far + (me - far) * walk;
    const steps = walk > 0 && walk < 1 ? walk * 4 * Math.PI : goIn > 0 && goIn < 1 ? goIn * 2 * Math.PI : goOut > 0 && goOut < 1 ? -goOut * 2 * Math.PI : null, step = steps === null ? null : Math.round(steps * 2) / 2;
    const thanks = t >= T.thanks[0] - .05 && t < T.thanks[1], arm = t < T.getIn[0] ? 'phone' : thanks ? 'wave' : 'down', lift = step === null ? 0 : -4 * Math.abs(Math.cos(step));
    const feet = (place.feet - place.floor) / k;
    put(g.me, x, feet + lift, riding ? 0 : pop(t, T.hello) * place.size);
    if (!riding) redraw('me', b + arm + step, () => person(who, b, { step, arm }));
    const talk = popped(t, T.thanks); put(g.bubble, stand, -142 * place.size - 18, talk); if (talk) redraw('bubble', b, () => bubble(color, b));
    skip.hidden = t > T.tidy[1];
  }

  function tick(now) {
    if (!playing) return; frame = requestAnimationFrame(tick);
    if (at === null) {
      t += last ? Math.min(.1, (now - last) / 1000) : 0; last = now;      // when loading the room makes the phone stutter, the film waits instead of jumping
      while (cue < CUES.length - 1 && CUES[cue][0] <= t) sound(CUES[cue++][1]);
      if (t >= TIME.end) { sound('chime'); return finish(); }
    } else if (now - last > 190) { last = now; beat++; } else return;
    draw();
  }
  CUES.sort((a, b) => a[0] - b[0]);
  measure(); if (!place) { queueMicrotask(finish); return film; }
  watch = new ResizeObserver(() => { measure(); draw(); }); watch.observe(host);
  draw(); frame = requestAnimationFrame(tick);
  return film;
}
