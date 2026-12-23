// THE FRONT DOOR. Main menu, "who are you today?" and "how to play", filling one element inside #stage.
// The doodlers here are flat drawings with the same measurements as figure.js, so a phone never runs a second 3D view.
//
//   const menu = makeMenu({ host, touch, onPlay(choice) {}, onSound(on) {} });   // opens itself, "step in" waits
//   menu.loading(.4)        how much of the room is here, 0 to 1
//   menu.ready()            "step in" can be pressed
//   menu.failed('words', 'button words')   something broke. The button reloads the page; pass '' for no button
//   menu.open()             back to the menu during play. menu.open('who') goes straight to choosing a doodler
//   menu.close()            hides it. It also closes itself just before onPlay
//   menu.choice             who you are: one of CHARACTERS
//   menu.sound              true or false, remembered. Setting it does not call onSound
//   menu.isOpen
// onPlay runs every time you leave the menu, also when you only had a look and went back: put on the choice and carry on.
//
// For the opening film (intro.js): put the class "menu-waiting" on host and only the paper, #menu-ground, #menu-door and
// #menu-figure show, with the arm down. Take it off and the rest pops in. doodler() and cafeDoor() below draw those two.
import { CHARACTERS, loadYou, saveYou, remember, recall } from './characters.js';
import { paper, drawn, ICONS } from './scribble.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)'), SOUND = 'laidoodle-gallery-sound';
const BLUE = '#1F35B3', PINK = '#E4566A', RIM = '#FFFBF2', TANG = '#E8792B';

/* our own little drawings, on the same 48 × 48 square as the rest */
const ring = (x, y, r, from = -1.2, to = 4.7, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const speaker = [[8, 19], [16, 19], [25, 10], [26, 38], [16, 30], [8, 30], [8, 19]];
Object.assign(ICONS, {
  'menu-on': [speaker, [[32, 18], [35, 24], [32, 31]], [[38, 12], [43, 24], [38, 37]]],
  'menu-off': [speaker, [[33, 18], [43, 31]], [[43, 18], [33, 31]]],
  'menu-walk': [ring(25, 10, 6.5, -1.2, 4.9, 14), [[25, 17], [23, 30]], [[23, 30], [30, 36], [29, 45], [33, 45]], [[23, 30], [18, 37], [10, 41], [9, 38]], [[24, 20], [32, 25], [37, 21]], [[24, 20], [16, 25], [13, 31]]],
  'menu-look': [[[10, 26], [17, 18], [25, 16], [32, 18], [39, 26]], [[10, 26], [17, 33], [25, 35], [32, 33], [39, 26]], ring(24.5, 25.5, 4), [[7, 15], [2, 25], [7, 35]], [[42, 15], [47, 25], [42, 35]]],
  'menu-tap': [[[20, 34], [20, 17], [23, 14], [26, 17], [26, 29], [35, 31], [37, 36], [34, 45]], [[20, 30], [14, 29], [14, 34], [21, 45]], [[23, 8], [23, 3]], [[14, 12], [10, 8]], [[32, 12], [36, 8]]],
});

/* ---------- drawing a doodler: 100 = 1 metre, feet at 0, up is minus ---------- */
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, f = v => v.toFixed(1);
// a filled lump, like a squashed ball in figure.js. lean: turned anticlockwise, in radians
const lump = (r, color, x, y, w, h, lean = 0) => {
  const c = Math.cos(lean), s = Math.sin(lean), p = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, u = w * Math.cos(a) + (r() - .5), v = h * Math.sin(a) + (r() - .5); return `${f(x + u * c - v * s)} ${f(-(y + u * s + v * c))}`; });
  return `<path fill="${color}" d="M${p.join('L')}Z"/>`;
};
const stroke = (r, color, width, ...runs) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${runs.map(p => 'M' + p.map(([x, y]) => `${f(x + (r() - .5) * 1.7)} ${f(-(y + (r() - .5) * 1.7))}`).join('L')).join('')}"/>`;
const patch = (r, color, ...p) => `<path fill="${color}" d="M${p.map(([x, y]) => `${f(x + (r() - .5) * 1.4)} ${f(-(y + (r() - .5) * 1.4))}`).join('L')}Z"/>`;
const dome = (x, y, w, h, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [x + w * Math.cos(a), y + h * Math.sin(a)]; });
// the same things as WEAR in figure.js, flat. c: the other colour, own: the colour of the figure. The middle of the head is 142 up
const THINGS = {
  cans: (r, c) => stroke(r, c, 3.2, dome(0, 142, 18, 18)) + lump(r, c, -18.2, 141, 4.6, 7.6) + lump(r, c, 18.2, 141, 4.6, 7.6),
  beret: (r, c) => lump(r, c, -5.5, 163.2, 1.6, 3.6, .3) + lump(r, c, -3.5, 156.8, 19, 5.8, .2),
  cap: (r, c) => lump(r, c, 20, 149.5, 10.5, 1.9, -.1) + patch(r, c, ...dome(0, 148.2, 16.8, 12.8)),
  bun: (r, c, own) => lump(r, TANG, 0, 163.5, 2, 17, -1.05) + lump(r, own, 0, 163, 7, 6.2),
  scarf: (r, c) => lump(r, c, 4, 105, 3.2, 16, .12) + lump(r, c, -2.5, 111, 2.8, 10, -.2) + lump(r, c, 0, 120.5, 8.5, 4),
  tote: (r, c) => stroke(r, c, 2.4, [[2, 115], [-9, 98], [-19, 81]]) + patch(r, c, [-31, 81], [-11, 82], [-10, 61], [-30, 60]) + lump(r, RIM, -20.5, 71, 3.5, 3.5),
};
/** one of CHARACTERS as SVG shapes, for a viewBox like "-40 -180 80 184". seed: a new number redraws the lines. wave: null for arm down, or how far the hand is over */
export function doodler({ color, has }, seed, wave = null) {
  const r = random(seed * 911 + 5);
  const limb = (x, y, a, l1, b, l2) => { const k = [x + l1 * Math.sin(a), y - l1 * Math.cos(a)]; return [[x, y], k, [k[0] + l2 * Math.sin(a + b), k[1] - l2 * Math.cos(a + b)]]; };
  const foot = (leg, side) => [...leg, [leg[2][0] + side * 6, leg[2][1] + 1]];
  const head = Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 5.75, x = 14.8 * Math.cos(a), y = 14.06 * Math.sin(a); return [x * Math.cos(2) - y * Math.sin(2) + Math.sin(i / 3 + seed) * .7, 142 + x * Math.sin(2) + y * Math.cos(2) + Math.cos(i / 4 + seed * 2) * .7]; });
  const left = limb(-1.5, 113, -.42, 24, .16, 24), right = wave === null ? limb(1.5, 113, .42, 24, -.16, 24) : limb(1.5, 113, 2.35, 24, wave, 24);
  return `<path fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" d="M${head.map(([x, y]) => `${f(x)} ${f(-y)}`).join('L')}"/>`
    + stroke(r, color, 5, [[0, 127], [0, 101], [0, 76]], left, right, foot(limb(-1.5, 76, -.09, 37, 0, 35), -1), foot(limb(1.5, 76, .09, 37, 0, 35), 1))
    + has.map(n => THINGS[n]?.(r, color === PINK ? BLUE : PINK, color) || '').join('');
}
/** the café door, same scale: 2.1 m high, for a viewBox like "-66 -246 132 250" */
export function cafeDoor(seed) {
  const r = random(seed * 577 + 3), scallop = Array.from({ length: 5 }, (_, i) => dome(-48 + i * 24, 214, 12, -9, 5)).flat();
  return patch(r, RIM, [-42, 0], [-42, 208], [42, 208], [42, 0])
    + stroke(r, BLUE, 4, [[-44, 0], [-44, 105], [-44, 212]], [[44, 212], [44, 105], [44, 0]], [[-31, 60], [-31, 196], [31, 197], [31, 59], [-32, 60]])
    + stroke(r, BLUE, 5, [[37, 112], [37, 92]]) + stroke(r, BLUE, 2.4, [[-20, 176], [-6, 192]], [[-22, 160], [8, 193]], [[-13, 140], [0, 153], [13, 141]])
    + patch(r, RIM, [-20, 140], [20, 141], [19, 118], [-19, 117]) + stroke(r, BLUE, 2.4, [[-20, 140], [20, 141], [19, 118], [-19, 117], [-20, 141]])
    + `<path fill="${PINK}" d="M0 -121C-14 -130 -6 -139 0 -132C6 -139 14 -130 0 -121Z"/>`
    + patch(r, PINK, [-54, 240], [54, 240], [60, 214], ...scallop.reverse(), [-60, 214]);
}
const scrawl = (seed, n = 10, wobble = 3.4) => { const r = random(seed * 77 + 9); return 'M' + Array.from({ length: n + 1 }, (_, i) => `${f(1 + i / n * 98)} ${f(6 + (r() - .5) * wobble)}`).join('L'); };

/* ---------- the menu ---------- */
const hand = t => t.replace(/[‘’]/g, '\'').replace(/…/g, '...');      // Cheesay has no curly quotes and no …
const FIGURE = id => `<svg${id} class="menu-doodler" viewBox="-40 -180 80 184" aria-hidden="true"></svg>`, LINE = (id, cls) => `<svg${id} class="menu-line ${cls}" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path/></svg>`;
const SKETCH = icon => `<svg class="menu-sketch" data-icon="${icon}" viewBox="0 0 48 48" aria-hidden="true"><path/></svg>`;
// drawing, short words (main menu), a little more (how to play)
const HOW = {
  touch: [['menu-walk', 'left thumb walks', 'push and hold. or tap the floor'], ['menu-look', 'right thumb looks', 'push and hold on the right side'], ['menu-tap', 'tap things', 'doodles, stools, people, the bar']],
  mouse: [['menu-walk', 'W A S D walks', 'arrow keys too. or click the floor'], ['menu-look', 'drag to look', 'scroll to come closer'], ['menu-tap', 'E does things', 'or click them. Q sips your drink, F puts it down or picks it up']],
};

export function makeMenu({ host, touch = false, onPlay = () => {}, onSound = () => {} }) {
  const how = HOW[touch ? 'touch' : 'mouse'];
  host.classList.add('menu-root');
  host.innerHTML = `
    <section id="menu-main" class="menu-screen menu-home" aria-label="laidoodle gallery">
      <div class="menu-side">
        <h1><img id="menu-logo" src="assets/laidoodle-wordmark.svg" alt="laidoodle gallery"></h1>
        <p class="menu-hello" role="status"></p>
        <div class="menu-start"><button id="menu-play" class="menu-btn menu-go" disabled>opening the room…</button><div class="menu-load" role="progressbar" aria-label="opening the room" aria-valuemin="0" aria-valuemax="100">${LINE('', '')}</div></div>
        <ul class="menu-tips" aria-label="how to play">${how.map(([icon, a]) => `<li>${SKETCH(icon)}<b>${a}</b></li>`).join('')}</ul>
        <div class="menu-row"><button class="menu-btn menu-to-who">choose your doodler</button><button class="menu-btn menu-to-how">how to play</button></div>
      </div>
      <div class="menu-street">
        ${LINE(' id="menu-ground"', 'menu-floor')}
        <svg id="menu-door" viewBox="-66 -246 132 250" aria-hidden="true"></svg>
        <button class="menu-me">${FIGURE(' id="menu-figure"')}</button>
        <div class="menu-foot"><button class="menu-btn menu-sound" role="switch" aria-label="sound">sound</button><a class="menu-link" href="https://laidoodle.my" target="_blank" rel="noopener">laidoodle.my</a></div>
      </div>
    </section>
    <section class="menu-screen menu-who" aria-labelledby="menu-who-title" hidden>
      <header><button class="menu-btn menu-back">back</button><h2 id="menu-who-title">who are you today?</h2></header>
      <div class="menu-all" role="radiogroup" aria-labelledby="menu-who-title">${LINE('', 'menu-floor')}</div>
      <footer><p class="menu-says" aria-live="polite"></p><button class="menu-btn menu-go menu-yes">that’s me</button></footer>
    </section>
    <section class="menu-screen menu-how" aria-labelledby="menu-how-title" hidden>
      <header><button class="menu-btn menu-back">back</button><h2 id="menu-how-title">how to play</h2></header>
      <ul>${how.map(([icon, a, b]) => `<li><div class="menu-card" aria-hidden="true"></div>${SKETCH(icon)}<b>${a}</b><span>${b}</span></li>`).join('')}</ul>
      <footer><p>no rush, no score. wander all you like.</p><button class="menu-btn menu-go menu-gotit">got it</button></footer>
    </section>`;
  const $ = s => host.querySelector(s), screens = { home: $('.menu-home'), who: $('.menu-who'), how: $('.menu-how') };
  const go = $('#menu-play'), load = $('.menu-load'), hello = $('.menu-hello'), all = $('.menu-all'), me = $('.menu-me');
  let you = loadYou(), pick = you, at = 'home', from = 'home', state = 'loading', played = false, isOpen = false, going = 0, beat = 1, sound = recall(SOUND) !== 'off';

  /* every button is a torn scrap of paper, and so are the cards */
  const words = new Map(); for (const b of host.querySelectorAll('.menu-btn')) words.set(b, paper(b, b.matches('.menu-back') ? 'left' : undefined));
  for (const e of host.querySelectorAll('.menu-card')) paper(e);
  const ones = CHARACTERS.map(c => {
    const b = document.createElement('button'); b.className = 'menu-one'; b.setAttribute('role', 'radio'); b.style.setProperty('--size', c.size);
    b.innerHTML = `<div class="menu-card" aria-hidden="true"></div>${FIGURE('')}<span class="menu-name">${hand(c.name)}</span>${LINE('', '')}`; paper(b.firstChild); all.append(b);
    b.onclick = () => choose(c); return b;
  });

  /* everything is redrawn about five times a second, but only what is on screen */
  const line = (el, ...a) => el.firstChild.setAttribute('d', scrawl(beat, ...a));
  function draw() {
    const wave = beat % 2 ? .05 : .65;
    if (at === 'home') { $('#menu-figure').innerHTML = doodler(you, beat, host.classList.contains('menu-waiting') ? null : wave); $('#menu-door').innerHTML = cafeDoor(beat); line($('#menu-ground'), 24, 2.4); if (state === 'loading') line(load.firstChild); }
    if (at === 'who') { line(all.firstChild, 40, 2.4); CHARACTERS.forEach((c, i) => { ones[i].querySelector('.menu-doodler').innerHTML = doodler(c, beat + i, c === pick ? wave : null); if (c === pick) line(ones[i].querySelector('.menu-line')); }); }
    for (const s of screens[at].querySelectorAll('.menu-sketch')) s.firstChild.setAttribute('d', drawn(s.dataset.icon, beat, .8));
  }
  setInterval(() => { if (!isOpen || document.hidden || calm.matches) return; beat = beat % 6 + 1; draw(); }, 190);

  function choose(c) {
    pick = c; ones.forEach((b, i) => { const on = CHARACTERS[i] === c; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    $('.menu-says').textContent = `“${c.line}”`; draw();
  }
  function dress() {                                          // the main menu shows who you are and what the big button does
    me.setAttribute('aria-label', `you’re ${you.name} today. choose another doodler`); me.style.setProperty('--size', you.size);
    words.get($('.menu-to-who'))('choose your doodler', undefined, `you’re ${you.name} today`);
    load.hidden = state !== 'loading'; go.disabled = state === 'loading';
    if (state !== 'failed') { words.get(go)(state === 'loading' ? 'opening the room…' : played ? 'back to the room' : 'step in'); hello.textContent = played ? 'your seat is still warm.' : 'come in, we saved you a seat.'; }
    words.get($('.menu-sound'))(sound ? 'sound on' : 'sound off', sound ? 'menu-on' : 'menu-off'); $('.menu-sound').setAttribute('aria-checked', sound);
  }
  function turnTo(name, focus = true) {
    const last = at; at = name; for (const k in screens) screens[k].hidden = k !== name; dress(); if (name === 'who') choose(you); else draw();
    if (focus) (name === 'who' ? ones[CHARACTERS.indexOf(you)] : name === 'how' ? $('.menu-gotit') : last === 'who' ? $('.menu-to-who') : last === 'how' ? $('.menu-to-how') : go).focus({ preventScroll: true });
  }
  function open(screen = 'home') { clearTimeout(going); host.hidden = false; host.inert = false; host.classList.remove('menu-gone'); isOpen = true; at = from = screen in screens ? screen : 'home'; turnTo(from, played); }
  function close() { if (!isOpen) return; isOpen = false; host.inert = true; host.classList.add('menu-gone'); going = setTimeout(() => { host.hidden = true; }, calm.matches ? 0 : 320); }
  function play() { if (state !== 'ready') return; played = true; close(); onPlay(you); }
  const back = () => { if (at === 'home' || at === from) { if (played) play(); else if (at !== 'home') turnTo('home'); } else turnTo('home'); };       // opened straight on a page during play? then back means back into the room

  go.onclick = () => state === 'failed' ? location.reload() : play();
  $('.menu-to-who').onclick = me.onclick = () => turnTo('who'); $('.menu-to-how').onclick = () => turnTo('how');
  for (const b of host.querySelectorAll('.menu-back,.menu-gotit')) b.onclick = back;
  const confirm = $('.menu-yes').onclick = () => { you = pick; saveYou(you.id); back(); };
  $('.menu-sound').onclick = () => { sound = !sound; remember(SOUND, sound ? 'on' : 'off'); dress(); onSound(sound); };

  /* slide a finger along the row: whoever is under it is picked. Works the same when the game is turned sideways */
  let sliding = false;
  all.onpointerdown = e => { sliding = true; if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); };
  all.onpointermove = e => { if (!sliding || !e.buttons) return; const i = ones.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest('.menu-one')); if (i >= 0 && CHARACTERS[i] !== pick) { choose(CHARACTERS[i]); ones[i].focus({ preventScroll: true }); } };
  all.onpointerup = all.onpointercancel = () => { sliding = false; };
  host.addEventListener('keydown', e => {
    e.stopPropagation();                                      // the room must not hear these
    if (e.key === 'Escape') { e.preventDefault(); return back(); }
    if (at !== 'who') return;
    const n = CHARACTERS.length, i = CHARACTERS.indexOf(pick), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); const k = (to + n) % n; choose(CHARACTERS[k]); ones[k].focus({ preventScroll: true }); }
    else if (e.key === 'Enter' && e.target.closest('.menu-one')) { e.preventDefault(); confirm(); }
  });

  function loading(k) { const v = Math.min(1, Math.max(.04, +k || 0)); load.style.setProperty('--done', v); load.setAttribute('aria-valuenow', Math.round(v * 100)); }
  loading(0); open();
  return {
    open, close, loading,
    ready() { state = 'ready'; go.hidden = false; dress(); },
    failed(message, again = 'try again') { state = 'failed'; host.classList.remove('menu-waiting'); if (!isOpen || at !== 'home') open(); dress(); hello.textContent = message; go.hidden = !again; if (again) words.get(go)(again); },
    get choice() { return you; }, get isOpen() { return isOpen; },
    get sound() { return sound; }, set sound(on) { sound = !!on; remember(SOUND, sound ? 'on' : 'off'); dress(); },
  };
}
