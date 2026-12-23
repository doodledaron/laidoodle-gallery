// THE NEXT JAM. Asks laidoodle.my's public list of jams (the same one the website shows) and paints a poster by the door.
// It shows the first coming jam with seats left. All full: the nearest one, with its waitlist. No answer: no poster, and the room is fine without it.
import { drawn } from './scribble.js';

const LIST = 'https://script.google.com/macros/s/AKfycbzu8hKQmmFOYPWd5bSI0vTuIKkAdCfVfolW63p57DgNaPTthDw_V73R5tNPegy6-u2j/exec';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], two = n => String(n).padStart(2, '0');

/** which jam goes on the poster. today: 'yyyy-mm-dd' */
export function pickJam(events, today) {
  const coming = events.filter(e => /^\d{4}-\d\d-\d\d$/.test(e.date) && e.date >= today && e.id).sort((a, b) => a.date.localeCompare(b.date)), e = coming.find(e => e.spotsLeft > 0) || coming[0];
  if (!e) return null; const [, m, d] = e.date.split('-').map(Number), left = Math.max(0, +e.spotsLeft || 0), full = !left;
  return { id: String(e.id), title: String(e.shortTitle || e.title || 'the next jam'), when: `${e.dayLabel ? e.dayLabel + ' ' : ''}${d} ${MONTHS[m - 1]}`, time: String(e.timeRange || ''), where: String(e.venue || '').split(',')[0].trim(), fee: +e.fee > 0 ? `RM${+e.fee}` : '',
    full, seats: full ? 'full, but there’s a waitlist' : left === 1 ? '1 seat left' : `${left} seats left`, link: [full ? 'join the waitlist' : 'save me a seat', `https://laidoodle.my/join/?id=${encodeURIComponent(e.id)}`] };
}
export async function nextJam() {
  try {
    const answer = await fetch(LIST, { signal: AbortSignal.timeout(15000) }); if (!answer.ok) return null;
    const n = new Date(); return pickJam((await answer.json()).events, `${n.getFullYear()}-${two(n.getMonth() + 1)}-${two(n.getDate())}`);
  } catch { return null; }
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
export async function paintPoster(jam) {
  const W = 840, H = 1140, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), hand = 'Cheesay, "DM Sans", "PingFang SC", "Noto Sans SC", sans-serif', plain = '"DM Sans", "PingFang SC", "Noto Sans SC", system-ui, sans-serif', blue = '#1F35B3', pink = '#E4566A';
  await Promise.allSettled([document.fonts.load('700 60px Cheesay', 'next jam'), document.fonts.load('700 40px "DM Sans"'), document.fonts.load('500 40px "DM Sans"')]);
  const doodle = (name, x, y, size, color, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size / 48, size / 48); g.translate(-24, -24); g.strokeStyle = color; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(drawn(name, 7, 1.2))); g.restore(); };
  torn(g, 12, 12, W - 24, H - 24, 71, 11, '#FFFBF2'); torn(g, 34, 34, W - 68, H - 68, 92, 9, '#F7EFDF');
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const say = (text, x, y, size, font, color = blue, weight = 700) => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.fillText(text.replace(/’/g, "'"), x, y); };
  say('next jam', 92, 158, 74, hand, pink); doodle('star', 690, 132, 104, pink, .2);
  let size = 206, title; do { size -= 6; g.font = `700 ${size}px ${hand}`; title = lines(g, jam.title, W - 190); } while (size > 54 && (title.length > (size > 110 ? 2 : 3) || title.some(l => g.measureText(l).width > W - 184)));
  title = title.slice(0, 4); title.forEach((l, i) => say(l, 92, 218 + size + i * size * 1.08, size, hand)); let y = 218 + size * (1 + (title.length - 1) * 1.08) + 58;
  g.strokeStyle = pink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo(94 + i * 12, y - 18 + 7 * Math.sin(i * .9)); g.stroke();
  y = Math.max(y + 74, 610); say(jam.when, 92, y, 74, plain); if (jam.time) say(jam.time, 92, y + 62, 46, plain, blue, 500);
  g.font = `500 42px ${plain}`; lines(g, jam.where, W - 190).slice(0, 2).forEach((l, i) => say(l, 92, y + 132 + i * 50, 42, plain, blue, 500));
  g.save(); g.translate(92, 962); g.rotate(-.025); torn(g, -14, -8, W - 160, 108, 33, 9, blue); say([jam.seats, jam.fee].filter(Boolean).join('  ·  '), 22, 63, 44, plain, '#FFFBF2'); g.restore(); doodle('heart', 704, y - 14, 82, pink, -.15);
  return c;
}
