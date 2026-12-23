// LOOKING CLOSER. The picture flies off the wall and into your hands. Drag it with a bit of glide, pinch or scroll to zoom,
// swipe to the next one. Everything moves through one place: "want" is where it should be, "now" follows it softly.
import { paper } from './scribble.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)'), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** parts: page elements. local(e): finger position inside the stage. whereIs(): where the picture hangs on screen right now, or null */
export function makeCloser({ closer, frame, strip, map, local, onNext, onClose }) {
  const want = { x: 0, y: 0, z: 1 }, now = { x: 0, y: 0, z: 1 }, speed = { x: 0, y: 0 }, fingers = new Map();
  let W = 1, H = 1, w = 1, h = 1, many = false, most = 3, running = false, last = 0, pinch = null, moved = 0, downAt = 0, closing = false, first = null, aim = 0, single = true;
  const images = () => [...strip.children];
  function measure() {                                      // the size of the picture at zoom 1
    W = frame.clientWidth; H = frame.clientHeight; const im = images(); if (!im.length || !im.every(i => i.naturalWidth)) return false;
    const ratio = im.reduce((a, i) => a + i.naturalWidth / i.naturalHeight, 0); single = !many;
    h = many ? H - 26 : Math.min(H - 20, (W - 40) / ratio); w = h * ratio; strip.style.height = h + 'px'; most = Math.max(3, im[0].naturalHeight / h * 1.7); return true;
  }
  const bounds = z => { const sw = w * z, sh = h * z; return { x0: sw <= W ? (W - sw) / 2 : W - sw - 20, x1: sw <= W ? (W - sw) / 2 : 20, y0: sh <= H ? (H - sh) / 2 : H - sh - 10, y1: sh <= H ? (H - sh) / 2 : 10 }; };
  const paint = () => {
    strip.style.transform = `translate3d(${now.x.toFixed(2)}px,${now.y.toFixed(2)}px,0) scale(${now.z.toFixed(4)})`;
    if (many) { const sw = w * now.z; map.style.setProperty('--from', clamp(-now.x / sw, 0, 1)); map.style.setProperty('--part', clamp(W / sw, .06, 1)); }
  };
  function tick(t) {
    const dt = Math.min(.04, (t - last) / 1000 || .016); last = t; const held = fingers.size > 0;
    if (!held && !closing) {                                // let go: it glides, then settles inside its edges
      want.x += speed.x * dt; want.y += speed.y * dt; const slow = Math.exp(-dt * 3.6); speed.x *= slow; speed.y *= slow;
      const z = clamp(want.z, 1, most); if (z !== want.z) zoomTo(want.z + (z - want.z) * (1 - Math.exp(-dt * 14)), W / 2, H / 2);
      const b = bounds(want.z), back = 1 - Math.exp(-dt * 11), cx = clamp(want.x, b.x0, b.x1), cy = clamp(want.y, b.y0, b.y1); if (cx !== want.x) { want.x += (cx - want.x) * back; speed.x *= .8; } if (cy !== want.y) { want.y += (cy - want.y) * back; speed.y *= .8; }
    }
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * (held ? 38 : closing ? 17 : 12)); for (const a of ['x', 'y', 'z']) now[a] += (want[a] - now[a]) * k;
    paint();
    if (held || Math.abs(want.x - now.x) + Math.abs(want.y - now.y) > .2 || Math.abs(want.z - now.z) > .0008 || Math.hypot(speed.x, speed.y) > 6) requestAnimationFrame(tick); else { Object.assign(now, want); paint(); running = false; }
  }
  const wake = () => { if (!running && !closer.hidden) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  function zoomTo(z, x, y) { const k = z / want.z; want.x = x - (x - want.x) * k; want.y = y - (y - want.y) * k; want.z = z; }
  const inFrame = e => { const p = local(e); return { x: p.x - frame.offsetLeft, y: p.y - frame.offsetTop }; };
  function rest() { const b = bounds(1); Object.assign(want, { x: many ? clamp(W / 2 - w * (aim + .5) / strip.children.length, b.x0, b.x1) : b.x0, y: b.y0, z: 1 }); speed.x = speed.y = 0; }

  /** files: [small, big] pairs. from: the picture's place on the wall { x, y, h }. side: -1 or 1 when it comes in from the left or right */
  function open({ files, alt, tile, from, side }) {
    const token = first = {}; closing = false; many = files.length > 1; aim = tile || 0; fingers.clear(); pinch = null; speed.x = speed.y = 0; map.hidden = !many; closer.classList.remove('bye'); strip.style.visibility = 'hidden';
    strip.replaceChildren(...files.map(([small, big], i) => {
      const im = new Image(); im.alt = many ? `${alt}, part ${i + 1} of ${files.length}` : alt || 'a doodle'; im.draggable = false;
      im.onload = () => { if (first !== token || !measure()) return; im.onload = null; rest(); strip.style.visibility = '';
        if (side) Object.assign(now, want, { x: want.x + side * W * .5 }); else if (from) { const z = from.h / h; Object.assign(now, { z, x: from.x - frame.offsetLeft - (many ? w * z * aim / files.length : 0), y: from.y - frame.offsetTop }); } else Object.assign(now, want, { y: want.y + 40 });
        strip.animate(from && !side ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], 220); paint(); wake();
        for (const [k, [, b]] of files.entries()) if (b) { const sharp = new Image(); sharp.src = b; sharp.decode().then(() => { if (first === token) { strip.children[k].src = b; most = Math.max(most, sharp.naturalHeight / h * 1.7); } }).catch(() => {}); } };
      im.src = small; return im;
    }));
  }
  function close(to) {                                      // back onto the wall
    if (closing || closer.hidden) return; closing = true; fingers.clear(); speed.x = speed.y = 0; closer.classList.add('bye');
    if (to && images().length) { const z = to.h / h; Object.assign(want, { z, x: to.x - frame.offsetLeft - (many ? w * z * aim / strip.children.length : 0), y: to.y - frame.offsetTop }); } else want.y += 40;
    wake(); setTimeout(() => { first = null; closing = false; closer.classList.remove('bye'); closer.hidden = true; strip.replaceChildren(); onClose(); }, calm.matches ? 0 : 300);
  }
  frame.addEventListener('pointerdown', e => {
    if (closing || e.pointerType === 'mouse' && e.button) return; const p = inFrame(e); fingers.set(e.pointerId, { ...p, t: performance.now() }); try { frame.setPointerCapture(e.pointerId); } catch {}
    if (fingers.size === 1) { moved = 0; downAt = performance.now(); Object.assign(want, now); speed.x = speed.y = 0; } else { const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; moved = 99; } wake();
  });
  frame.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return; const p = inFrame(e), t = performance.now(), dx = p.x - f.x, dy = p.y - f.y, dt = Math.max(4, t - f.t) / 1000; moved += Math.hypot(dx, dy); Object.assign(f, p, { t });
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, z = clamp(want.z * d / pinch.d, .6, most * 1.25); want.x += dx / 2; want.y += dy / 2; zoomTo(z, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch.d = d; speed.x = speed.y = 0; }
    else if (moved > 6) { const b = bounds(want.z), loose = (v, lo, hi) => v < lo || v > hi ? .38 : 1; want.x += dx * loose(want.x + dx, b.x0, b.x1); want.y += dy * loose(want.y + dy, b.y0, b.y1); const m = .35; speed.x += (dx / dt - speed.x) * m; speed.y += (dy / dt - speed.y) * m; }
    wake();
  });
  for (const type of ['pointerup', 'pointercancel']) frame.addEventListener(type, e => {
    const f = fingers.get(e.pointerId); if (!f) return; const alone = fingers.size === 1; fingers.delete(e.pointerId); if (!alone) { speed.x = speed.y = 0; moved = 99; return; }
    if (performance.now() - f.t > 70) speed.x = speed.y = 0; wake(); if (type !== 'pointerup' || !strip.children.length) return;
    if (moved < 9 && performance.now() - downAt < 450) return zoomTo(want.z > 1.15 ? 1 : 2.4, f.x, f.y);
    if (single && want.z < 1.05) { const b = bounds(1), sx = want.x - b.x0 + speed.x * .12, sy = want.y - b.y0 + speed.y * .12; if (Math.abs(sx) > 85 && Math.abs(sx) > Math.abs(sy) * 1.3) onNext(sx < 0 ? 1 : -1); else if (sy > 95 && sy > Math.abs(sx) * 1.3) closer.dispatchEvent(new Event('putback')); }
  });
  frame.addEventListener('wheel', e => {
    e.preventDefault(); if (closing) return; const u = e.deltaMode === 1 ? 18 : 1, dx = e.deltaX * u, dy = e.deltaY * u, p = inFrame(e); speed.x = speed.y = 0;
    if (e.ctrlKey || !many) zoomTo(clamp(want.z * Math.exp(-dy * (e.ctrlKey ? .011 : .0024)), 1, most), p.x, p.y); else if (want.z > 1.05) { want.x -= dx; want.y -= dy; } else want.x -= dx + dy;
    const b = bounds(want.z); want.x = clamp(want.x, b.x0, b.x1); want.y = clamp(want.y, b.y0, b.y1); wake();
  }, { passive: false });
  return {
    open, close, get many() { return many; }, get closing() { return closing; }, get view() { return { want: { ...want }, now: { ...now }, w, h, W, H, most }; },
    resize() { if (!closer.hidden && measure()) { rest(); Object.assign(now, want); paint(); } },
    slide(d) { speed.x = 0; want.x += d; wake(); }, zoom(k) { zoomTo(clamp(want.z * k, 1, most), W / 2, H / 2); wake(); },
  };
}
