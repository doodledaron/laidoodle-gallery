// THE NEXT JAM. Asks laidoodle.my's public list of jams (the same one the website shows) and paints a poster by the door
// and the big board on the partition, in the art space. They show the first coming jam with seats left. All full: the nearest one, with its waitlist. No answer: neither hangs, and the room is fine without them.
import { drawn } from './scribble.js';

export const LIST = 'https://script.google.com/macros/s/AKfycbzu8hKQmmFOYPWd5bSI0vTuIKkAdCfVfolW63p57DgNaPTthDw_V73R5tNPegy6-u2j/exec';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** what you pay today, by the same rule as the website (LD.price in its data.js) */
export function price(e, today) {
  const fee = +e.fee || 0, early = +e.earlyFee > 0 && !!e.earlyUntil && today <= e.earlyUntil, now = early ? +e.earlyFee : fee, friend = +e.friendFee > 0 && +e.friendFee < fee ? +e.friendFee : 0; if (!now) return { fee: '', note: '' };
  const [, m, d] = early ? e.earlyUntil.split('-').map(Number) : [], until = early ? `early bird till ${d} ${MONTHS[m - 1]}` : '';
  return { fee: `RM${now}`, note: early ? until + (friend === now ? ', or bring a friend' : friend && friend < now ? `. RM${friend} if you bring a friend` : '') : friend ? `RM${friend} each if you bring a friend` : '' };
}
/** all coming jams, soonest first, and the one to shout about: the first with seats left. today: 'yyyy-mm-dd' */
export function pickJams(events, today) {
  const all = events.filter(e => /^\d{4}-\d\d-\d\d$/.test(e.date) && e.date >= today && e.id).sort((a, b) => a.date.localeCompare(b.date)).map(e => {
    const [, m, d] = e.date.split('-').map(Number), left = Math.max(0, +e.spotsLeft || 0), full = !left;
    return { id: String(e.id), title: String(e.shortTitle || e.title || 'the next jam'), when: `${e.dayLabel ? e.dayLabel + ' ' : ''}${d} ${MONTHS[m - 1]}`, days: Math.round((Date.parse(e.date) - Date.parse(today)) / 864e5), time: String(e.timeRange || ''), where: String(e.venue || '').split(',')[0].trim(), ...price(e, today),
      full, left, places: Math.max(left, +e.capacity || 0), seats: full ? 'full, but there’s a waitlist' : left === 1 ? '1 seat left' : `${left} seats left`, link: [full ? 'join the waitlist' : 'save me a seat', `https://laidoodle.my/join/?id=${encodeURIComponent(e.id)}`] };
  });
  const main = all.find(j => !j.full) || all[0]; return main ? { main, others: all.filter(j => j !== main) } : null;
}
const LAST = 'laidoodle-gallery-jams', DAY = 864e5;
/** the list can be slow to answer, so: three tries, and then whatever this phone saw in the last three days */
export async function nextJams() {
  const today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);      // the date in Malaysia
  for (let i = 0; i < 3; i++) try {
    const answer = await fetch(LIST, { signal: AbortSignal.timeout(25000) }); if (!answer.ok) throw new Error(answer.status);
    const events = (await answer.json()).events.map(({ id, shortTitle, title, date, dayLabel, timeRange, venue, fee, earlyFee, earlyUntil, friendFee, spotsLeft, capacity }) => ({ id, shortTitle, title, date, dayLabel, timeRange, venue, fee, earlyFee, earlyUntil, friendFee, spotsLeft, capacity }));
    try { localStorage.setItem(LAST, JSON.stringify({ at: Date.now(), events })); } catch {} return pickJams(events, today);
  } catch { await new Promise(r => setTimeout(r, 1500)); }
  try { const { at, events } = JSON.parse(localStorage.getItem(LAST)); return Date.now() - at < 3 * DAY ? pickJams(events, today) : null; } catch { return null; }
}

const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function torn(g, x, y, w, h, seed, rough, color) {           // a sheet with torn edges
  const r = random(seed), side = (x0, y0, x1, y1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 11); for (let i = 0; i < n; i++) g.lineTo(x0 + (x1 - x0) * i / n + (r() - .5) * rough, y0 + (y1 - y0) * i / n + (r() - .5) * rough); };
  g.fillStyle = color; g.beginPath(); side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y); g.closePath(); g.fill();
}
/** cuts words into lines that fit. Chinese may break anywhere */
function lines(g, text, wide) {
  const out = ['']; for (const bit of text.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+|\s+/g) || []) { const last = out.at(-1); if (last && g.measureText(last + bit).width > wide) out.push(bit.trim()); else out[out.length - 1] = last + bit; }
  return out.map(l => l.trim()).filter(Boolean);
}
const hand = 'Cheesay, "DM Sans", "PingFang SC", "Noto Sans SC", sans-serif', plain = '"DM Sans", "PingFang SC", "Noto Sans SC", system-ui, sans-serif', blue = '#1F35B3', pink = '#E4566A';
async function sheet(W, H) {                                // an empty drawing, with the fonts ready and two ways to draw on it
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  await Promise.allSettled([document.fonts.load('700 60px Cheesay', 'next jam'), document.fonts.load('700 40px "DM Sans"'), document.fonts.load('500 40px "DM Sans"')]);
  const doodle = (name, x, y, size, color, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size / 48, size / 48); g.translate(-24, -24); g.strokeStyle = color; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(drawn(name, 7, 1.2))); g.restore(); };
  const say = (text, x, y, size, font, color = blue, weight = 700) => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.fillText(text.replace(/’/g, "'"), x, y); };
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; return { W, H, c, g, doodle, say };
}
/** the biggest size at which the words fit in so many lines */
function fit(g, text, wide, most, from, least, font) { let size = from + 6, l; do { size -= 6; g.font = `700 ${size}px ${font}`; l = lines(g, text, wide); } while (size > least && (l.length > most || l.some(x => g.measureText(x).width > wide))); return { size, lines: l.slice(0, most) }; }

/** the big board: the next jam on the left, how long to go and what else is coming on the right */
export async function paintBoard({ main, others }) {
  const { W, H, c, g, doodle, say } = await sheet(1840, 1240), L = 120, wide = 960;
  g.save(); g.shadowColor = 'rgba(31,53,179,.22)'; g.shadowBlur = 22; g.shadowOffsetY = 10; torn(g, 30, 26, W - 60, H - 70, 41, 13, '#FFFBF2'); g.restore(); torn(g, 56, 52, W - 112, H - 122, 57, 11, '#F7EFDF');
  g.fillStyle = 'rgba(236,224,200,.95)'; for (const [x, r] of [[250, -.05], [W - 260, .06]]) { g.save(); g.translate(x, 34); g.rotate(r); torn(g, -105, -26, 210, 58, 13 + r * 100, 7, '#ECE0C8'); g.restore(); }      // tape
  say('next laidoodle', L, 222, 146, hand, pink); doodle('star', 960, 172, 120, pink, .2);
  let t = fit(g, main.title, wide, 1, 240, 150, hand); if (t.lines.join('').length < main.title.replace(/\s+$/, '').length || g.measureText(t.lines[0]).width > wide) t = fit(g, main.title, wide, 2, 160, 84, hand); t.lines.forEach((l, i) => say(l, L, 262 + t.size + i * t.size * 1.02, t.size, hand)); let y = 262 + t.size * (1 + (t.lines.length - 1) * 1.02) + 50;
  g.strokeStyle = pink; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(L + i * 13, y + 8 * Math.sin(i * .9)); g.stroke();
  y = Math.max(y + 118, 690); say(main.when, L, y, 104, plain); g.font = `700 104px ${plain}`; const after = L + g.measureText(main.when).width + 44; if (main.time) say(main.time, after, y, 58, plain, blue, 500);
  const place = fit(g, main.where, wide, 1, 56, 34, plain); say(place.lines[0] || '', L, y + 78, place.size, plain, blue, 500);
  // one ring for every place: filled in when somebody has it
  const n = Math.min(40, main.places), gap = Math.min(76, wide / Math.max(1, n)), r = random(91), sy = y + 150;
  for (let i = 0; i < n; i++) { const x = L + gap * (i + .5), a = r() * 6, b = r() * 6, R = gap * .33, free = i >= n - Math.round(main.left * n / main.places); g.beginPath(); for (let k = 0; k < 44; k++) { const q = k / 44 * Math.PI * 2, rr = R * (1 + .08 * Math.sin(2 * q + a) + .05 * Math.sin(3 * q + b)); g.lineTo(x + rr * Math.cos(q), sy + rr * Math.sin(q)); } g.closePath(); if (free) { g.strokeStyle = blue; g.lineWidth = 6; g.stroke(); } else { g.fillStyle = pink; g.fill(); } }
  g.save(); g.translate(L, sy + 58); g.rotate(-.012); torn(g, -18, -8, wide, main.note ? 168 : 122, 33, 10, blue); if (main.note) say(main.note, 26, 130, fit(g, main.note, wide - 90, 1, 44, 28, plain).size, plain, '#FFFBF2', 500); const s = [main.seats, main.fee].filter(Boolean).join('  ·  '); say(s, 26, 72, fit(g, s, wide - 90, 1, 56, 30, plain).size, plain, '#FFFBF2'); g.restore();
  // right: a second scrap of paper
  g.save(); g.translate(1440, 600); g.rotate(.018); g.translate(-1440, -600); const X = 1190, w2 = 480; torn(g, 1140, 120, 580, 980, 77, 11, '#ECE0C8');
  if (main.days > 1) { say(String(main.days), X, 392, 340, hand); g.font = `700 340px ${hand}`; const dx = X + g.measureText(String(main.days)).width + 26; say('days', dx, 282, 112, hand, pink); say('to go', dx, 386, 112, hand, pink); }
  else { say(main.days ? 'tomorrow!' : 'today!', X, 350, 168, hand, pink); }
  if (others.length) {
    say('also coming up', X, 536, 88, hand, pink); let ly = 632;
    for (const o of others.slice(0, 2)) { const f = fit(g, o.title, w2, 2, /[\u3000-\u9fff]/.test(o.title) ? 60 : 84, 44, hand); f.lines.forEach((l, i) => say(l, X, ly + i * f.size * 1.12, f.size, hand)); ly += (f.lines.length - 1) * f.size * 1.12 + 54; say(o.when, X, ly, 42, plain); ly += 50; say(o.full ? 'full, waitlist open' : o.seats, X, ly, 38, plain, blue, 500); ly += 92; }
    if (ly < 880) doodle('heart', 1560, 1010, 110, pink, -.15);
  } else { say('come say hi', X, 620, 122, hand); doodle('wave', 1430, 850, 260, blue, .08); }
  g.restore(); return c;
}

export async function paintPoster(jam) {
  const { W, H, c, g, doodle, say } = await sheet(840, 1140);
  torn(g, 12, 12, W - 24, H - 24, 71, 11, '#FFFBF2'); torn(g, 34, 34, W - 68, H - 68, 92, 9, '#F7EFDF');
  say('next jam', 92, 158, 74, hand, pink); doodle('star', 690, 132, 104, pink, .2);
  let size = 180, title; do { size -= 6; g.font = `700 ${size}px ${hand}`; title = lines(g, jam.title, W - 190); } while (size > 54 && (title.length > (size > 110 ? 2 : 3) || title.some(l => g.measureText(l).width > W - 184)));
  title = title.slice(0, 4); title.forEach((l, i) => say(l, 92, 218 + size + i * size * 1.08, size, hand)); let y = 218 + size * (1 + (title.length - 1) * 1.08) + 58;
  g.strokeStyle = pink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo(94 + i * 12, y - 18 + 7 * Math.sin(i * .9)); g.stroke();
  y = Math.max(y + 74, 590); say(jam.when, 92, y, 74, plain); if (jam.time) say(jam.time, 92, y + 62, 46, plain, blue, 500);
  g.font = `500 42px ${plain}`; lines(g, jam.where, W - 190).slice(0, 2).forEach((l, i) => say(l, 92, y + 132 + i * 50, 42, plain, blue, 500));
  g.save(); g.translate(92, jam.note ? 932 : 962); g.rotate(-.025); torn(g, -14, -8, W - 160, jam.note ? 146 : 108, 33, 9, blue); if (jam.note) say(jam.note, 22, 112, fit(g, jam.note, W - 215, 1, 36, 22, plain).size, plain, '#FFFBF2', 500); const s = [jam.seats, jam.fee].filter(Boolean).join('  ·  '); say(s, 22, 63, fit(g, s, W - 215, 1, 44, 26, plain).size, plain, '#FFFBF2'); g.restore(); doodle('heart', 704, y - 14, 82, pink, -.15);
  return c;
}
