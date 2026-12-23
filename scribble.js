// PAPER AND INK for everything flat on top of the room: torn-paper buttons, hand-drawn icons, speech bubbles.
// Lines are redrawn about five times a second, so they look drawn by hand instead of printed.
const NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion:reduce)');
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const f = v => v.toFixed(1), plain = t => t.replace(/’/g, "'").replace(/…/g, '...');      // the handwriting font has no curly ’ or …
const svg = (cls, box) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); if (box) s.setAttribute('viewBox', box); return s; };
const line = (parent, cls) => { const p = document.createElementNS(NS, 'path'); if (cls) p.setAttribute('class', cls); parent.append(p); return p; };

/** a torn rectangle. out: how far outside the box the edge runs */
function torn(w, h, seed, out, rough) {
  const r = random(seed), pts = [];
  for (const [x0, y0, x1, y1, nx, ny] of [[0, 0, w, 0, 0, -1], [w, 0, w, h, 1, 0], [w, h, 0, h, 0, 1], [0, h, 0, 0, -1, 0]]) {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6)); let drift = 0;
    for (let i = 0; i < n; i++) { drift = drift * .82 + (r() - .5) * rough; const o = out + drift + (r() - .5) * rough * .7, t = i / n; pts.push([x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o]); }
  }
  return 'M' + pts.map(p => p.map(f).join(' ')).join('L') + 'Z';
}

/* icons: strokes on a 48 × 48 square. Add your own here */
const arc = (x, y, rx, ry, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const P = Math.PI, mug = [[[11, 18], [12, 34], [16, 39], [27, 39], [31, 34], [32, 18]], [[10, 18], [21, 16.5], [33, 18]], [[32, 22], [40, 21], [40, 31], [31, 32]]];
export const ICONS = {
  eye: [[[5, 27], [13, 17], [24, 14], [35, 17], [43, 27]], [[5, 27], [14, 35], [24, 37], [35, 35], [43, 27]], arc(24, 26, 6, 6, 0, P * 2.05), [[12, 13], [9, 7]], [[24, 10], [24, 4]], [[36, 13], [39, 7]]],
  mug: [...mug, [[17, 12], [15, 9], [18, 7], [17, 3]], [[26, 12], [24, 9], [27, 7], [26, 3]]],
  down: [...mug, [[21, 2], [21, 12]], [[16, 8], [21, 13], [26, 8]]], up: [...mug, [[21, 13], [21, 3]], [[16, 7], [21, 2], [26, 7]]],
  pencil: [[[9, 33], [32, 8], [39, 15], [16, 39], [7, 41], [9, 33]], [[28, 12], [35, 19]], [[24, 42], [30, 38], [33, 43], [40, 39]]],
  hi: [arc(21, 12, 8, 8, -P * .38, P * 1.42), [[21, 20], [20, 34]], [[20, 34], [14, 45]], [[20, 34], [27, 45]], [[21, 25], [11, 31]], [[21, 25], [32, 21], [36, 11]], [[40, 14], [44, 11]], [[41, 21], [46, 21]], [[34, 5], [35, 1]]],
  left: [[[41, 24], [24, 23], [8, 24]], [[19, 12], [7, 24], [20, 36]]], right: [[[7, 24], [24, 23], [40, 24]], [[29, 12], [41, 24], [28, 36]]],
  photo: [[[7, 13], [41, 11], [42, 37], [8, 39], [7, 13]], arc(18, 23, 4, 4, 0, P * 2.05), arc(30, 23, 4, 4, 0, P * 2.05), [[11, 38], [14, 30], [22, 30], [24, 37]], [[25, 37], [27, 30], [34, 30], [37, 36]]],
  sofa: [[[9, 38], [8, 24], [15, 22], [17, 30], [32, 30], [34, 22], [41, 24], [40, 38], [9, 38]], [[13, 21], [14, 12], [35, 12], [36, 21]], [[27, 8], [32, 7], [27, 2], [32, 1]]],
  heart: [[[24, 40], [9, 25], [9, 14], [17, 9], [24, 17], [31, 9], [39, 14], [39, 25], [24, 41]]],
  star: [[[24, 5], [30, 18], [43, 19], [33, 28], [37, 42], [24, 34], [11, 42], [15, 28], [5, 19], [18, 18], [24, 5]]],
  cat: [[[11, 18], [10, 6], [18, 12], [30, 12], [38, 6], [37, 20], [36, 34], [24, 40], [12, 34], [11, 18]], [[18, 22], [18, 25]], [[30, 22], [30, 25]], [[21, 30], [24, 32], [27, 30]], [[14, 28], [4, 26]], [[34, 28], [44, 26]]],
  wave: [[[17, 43], [15, 33], [8, 25], [10, 22], [16, 26], [14, 12], [17, 11], [20, 22], [20, 8], [24, 7], [25, 21], [28, 9], [32, 10], [30, 23], [35, 15], [38, 17], [34, 30], [31, 43]], [[41, 8], [44, 13]], [[37, 3], [40, 5]], [[5, 10], [8, 6]]],
  jump: [arc(24, 10, 5.5, 5.5, -P * .38, P * 1.42), [[24, 16], [24, 28]], [[24, 19], [14, 14], [10, 6]], [[24, 19], [34, 14], [38, 6]], [[24, 28], [16, 31], [15, 38]], [[24, 28], [32, 30], [36, 36]], [[14, 45], [20, 44]], [[27, 45], [34, 44]]],
  sit: [arc(24, 11, 6, 6, -P * .38, P * 1.42), [[24, 17], [24, 33]], [[24, 21], [16, 28], [13, 35]], [[24, 21], [32, 28], [35, 35]], [[24, 33], [11, 37], [20, 42], [30, 41]], [[24, 33], [37, 37], [28, 43], [17, 42]]],
  stand: [arc(24, 9, 6, 6, -P * .38, P * 1.42), [[24, 15], [24, 30]], [[24, 19], [17, 29]], [[24, 19], [31, 29]], [[24, 30], [19, 44]], [[24, 30], [29, 44]], [[40, 26], [40, 12]], [[36, 17], [40, 11], [44, 17]]],
  door: [[[12, 43], [11, 7], [35, 5], [36, 43]], [[5, 43], [43, 43]], arc(29, 25, 1.6, 1.6, 0, P * 2.05)],
  arrow: [[[24, 4], [22, 20], [24, 41]], [[11, 29], [24, 43], [37, 28]]],
};
/** the same strokes, a little different every time */
export function drawn(name, seed, wobble = 1.1) {
  const r = random(seed * 97 + 13), j = () => (r() - .5) * 2 * wobble;
  return ICONS[name].map(s => {
    const p = s.map(([x, y]) => [x + j(), y + j()]); let d = 'M' + p[0].map(f).join(' '); if (p.length === 2) return d + 'L' + p[1].map(f).join(' ');
    for (let i = 1; i < p.length - 1; i++) { const last = i === p.length - 2, q = last ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; d += `Q${p[i].map(f).join(' ')} ${q.map(f).join(' ')}`; }
    return d;
  }).join('');
}
const moving = new Set(); let beat = 1;
setInterval(() => { if (document.hidden || calm.matches) return; beat = beat % 6 + 1; for (const redraw of moving) redraw(beat); }, 190);

/** Turns a button or a note into a torn scrap of paper. Returns set(words, icon, small words) */
let made = 0;
export function paper(el, icon) {
  const back = svg('torn'), rim = line(back, 'rim'), scrap = line(back, 'scrap'), words = document.createElement('span'), small = document.createElement('small'), box = document.createElement('span'), seed = 41 + 7 * ++made;
  let art = null, ink = null, name = null; words.textContent = el.textContent.trim(); box.className = 'words'; box.append(words, small); small.hidden = true; el.classList.add('paper'); el.replaceChildren(back, box);
  new ResizeObserver(() => { const w = el.offsetWidth, h = el.offsetHeight; if (!w) return; rim.setAttribute('d', torn(w, h, seed, 2.5, 2.6)); scrap.setAttribute('d', torn(w, h, seed + 3, -1, 2)); }).observe(el);
  const set = (text, next, sub = '') => {
    if (text) text = plain(text); if (text !== undefined && words.textContent !== text) words.textContent = text; box.hidden = !text; if (small.textContent !== sub) small.textContent = sub; small.hidden = !sub;
    if (next && next !== name) { if (!art) { art = svg('ink', '0 0 48 48'); ink = line(art); back.after(art); moving.add(b => { if (el.offsetParent) ink.setAttribute('d', drawn(name, b)); }); } name = next; ink.setAttribute('d', drawn(name, beat)); }
  };
  set(words.textContent, icon); return set;
}
/** pops in, and is snatched away instead of blinking out */
export function show(el, on) {
  if (on) { clearTimeout(el.going); el.going = 0; el.classList.remove('bye'); el.hidden = false; }
  else if (!el.hidden && !el.going) { el.classList.add('bye'); el.going = setTimeout(() => { el.hidden = true; el.going = 0; el.classList.remove('bye'); }, 140); }
}

/* ---------- speech bubbles ---------- */
// a round-cornered outline, as evenly spaced points, clockwise from the top left
function outline(w, h, gap) {
  const a = w / 2, b = h / 2, all = Array.from({ length: 160 }, (_, i) => { const t = -P * .75 + i / 160 * P * 2, c = Math.cos(t), s = Math.sin(t); return [a + a * Math.sign(c) * Math.abs(c) ** .62, b + b * Math.sign(s) * Math.abs(s) ** .62]; });
  let len = 0; const at = all.map((p, i) => { const q = all[(i + 1) % 160], l = len; len += Math.hypot(p[0] - q[0], p[1] - q[1]); return l; }), n = Math.max(8, Math.round(len / gap));
  let k = 0; return Array.from({ length: n }, (_, i) => { while (k < 159 && at[k + 1] < i / n * len) k++; return all[k]; });
}
const soft = p => { let d = ''; for (let i = 1; i < p.length; i++) { const q = i < p.length - 1 ? [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2] : p[i]; d += `Q${p[i].map(f).join(' ')} ${q.map(f).join(' ')}`; } return d; };
function speech(w, h, tail, seed, wobble) {                 // the line runs round, dips down to whoever is talking, and joins up again
  const r = random(seed * 131 + 7), p = outline(w, h, 13), foot = Math.min(w - 34, Math.max(34, w / 2 + tail * .55)), at = p.findIndex(([x, y]) => y > h * .8 && x < foot + 11);
  const run = [...p.slice(at), ...p.slice(0, at)].filter(([x, y]) => !(y > h * .8 && Math.abs(x - foot) < 11)).map(([x, y]) => [x + (r() - .5) * 2 * wobble, y + (r() - .5) * 2 * wobble]);
  const tip = [Math.min(w + 20, Math.max(-20, w / 2 + tail)), h + 23], a = run.at(-1), b = run[0];
  return `M${b.map(f).join(' ')}${soft(run)}Q${f(a[0] - 2)} ${f(h + 11)} ${tip.map(f).join(' ')}Q${f((tip[0] + b[0]) / 2 - 3)} ${f(h + 9)} ${b.map(f).join(' ')}Z`;
}
function cloud(w, h, seed) { const r = random(seed * 57 + 3), p = outline(w, h, 25).map(([x, y]) => [x + (r() - .5) * 2.4, y + (r() - .5) * 2.4]); let d = 'M' + p[0].map(f).join(' '); for (let i = 1; i <= p.length; i++) { const q = p[i % p.length], o = p[i - 1], s = Math.hypot(q[0] - o[0], q[1] - o[1]) * .6; d += `A${f(s)} ${f(s)} 0 0 1 ${q.map(f).join(' ')}`; } return d + 'Z'; }
const lump = (x, y, r, seed) => { const q = random(seed), a = q() * 6, b = q() * 6; return 'M' + Array.from({ length: 14 }, (_, i) => { const t = i / 14 * P * 2, k = r * (1 + .12 * Math.sin(2 * t + a) + .08 * Math.sin(3 * t + b)); return f(x + k * Math.cos(t)) + ' ' + f(y + k * Math.sin(t)); }).join('L') + 'Z'; };
// a small doodle in the corner when the words mention it
const EXTRAS = [[/\bcat\b/, 'cat'], [/star/, 'star'], [/kopi|thirsty|hot|fizzy|bubbles|teh|drop/, 'mug'], [/glad|together|yours|best/, 'heart'], [/lines|plan|draw/, 'pencil'], [/see/, 'eye']];
export function makeBubble(el) {
  const body = document.createElement('div'), back = svg('bubble'), scrap = line(back, 'scrap'), dots = line(back, 'dots'), ink = line(back, 'ink'), ticks = line(back, 'ticks'), words = document.createElement('span'), extra = svg('extra', '0 0 48 48'), doodle = line(extra);
  body.append(back, words, extra); el.replaceChildren(body);
  let kind = 'speech', w = 0, h = 0, tail = 0, mark = null, lively = false;
  function draw(b) {
    if (el.hidden || !w) return;
    if (kind === 'thought') { const d = cloud(w, h, b), x = w / 2 + tail; ink.setAttribute('d', d); scrap.setAttribute('d', cloud(w, h, 2)); dots.setAttribute('d', lump(w / 2 + tail * .6, h + 11, 6, b + 1) + lump(w / 2 + tail * .8, h + 21, 4, b + 9) + lump(x, h + 29, 2.4, b + 5)); }
    else { ink.setAttribute('d', speech(w, h, tail, b, 1.2)); scrap.setAttribute('d', speech(w, h, tail, 3, 2.4)); dots.setAttribute('d', ''); }
    const r = random(b * 31), j = () => f((r() - .5) * 3); ticks.setAttribute('d', lively ? `M-9 ${f(h * .3)}L-19 ${j()}M-4 -6L-9 -17M${f(w + 9)} ${f(h * .3)}L${f(w + 19)} ${j()}M${f(w + 4)} -6L${f(w + 9)} -17` : '');
    if (mark) doodle.setAttribute('d', drawn(mark, b, 1.5));
  }
  moving.add(draw);
  return {
    say(text, { color, thinking }) {
      kind = thinking ? 'thought' : 'speech'; mark = EXTRAS.find(([re]) => re.test(text))?.[1]; lively = !thinking && !mark && /!/.test(text); extra.style.display = mark && !thinking ? '' : 'none'; el.style.setProperty('--who', color);
      words.replaceChildren(...plain(text).split(' ').flatMap((t, i) => { const s = document.createElement('span'); s.textContent = t; s.style.animationDelay = i * 85 + 'ms'; return [s, ' ']; }));
      show(el, true); body.style.animation = 'none'; w = body.offsetWidth; h = body.offsetHeight; body.style.animation = ''; draw(beat);
    },
    point(x) { if (Math.abs(x - tail) > 3) { tail = x; draw(beat); } },
  };
}
