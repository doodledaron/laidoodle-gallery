// FOR PEOPLE WHO'VE COME TO A JAM. Asks for their IG handle once, and the laidoodle sheet says whether they've been (apps-script/Pass.gs in the website's repo).
// One pass works on two devices. After that this device is remembered, and checked again quietly on each visit.
// This is a front door, not a lock: the gallery's files are public.
import { LIST } from './jam.js';

const KEEP = 'laidoodle-gallery-pass', local = ['localhost', '127.0.0.1'].includes(location.hostname), here = new URLSearchParams(location.search);
const ASK = local ? here.get('sheet') : LIST;               // on your own computer the door is open, unless ?sheet= names a pretend one

export const tidy = v => v.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '').replace(/[/?#].*$/, '').replace(/^@+/, '').replace(/\s+/g, '');
const read = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } };
const write = v => { try { v ? localStorage.setItem(KEEP, JSON.stringify(v)) : localStorage.removeItem(KEEP); } catch {} };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

async function ask(handle, device, again) {                 // text/plain keeps it a simple request, which Apps Script accepts
  const r = await fetch(ASK, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'play', handle, device, again }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(r.status); return r.json();
}

/** shows the door in `el` if this device isn't known yet. The promise is kept, with their name, once they may come in */
export async function comeIn(el) {
  if (!ASK) return '';
  const mine = read();
  if (mine?.ok) {                                           // known: straight in. Forget it only if the sheet clearly says so, never because the line is bad
    ask(mine.handle, mine.device, true).then(a => { if (!a.ok && ['signed_out', 'not_found'].includes(a.error)) write({ device: mine.device }); }).catch(() => {});
    return mine.name;
  }
  const device = mine?.device || newId(), $ = s => el.querySelector(s), box = $('input'), go = $('button'), say = $('#door-say'); write({ device }); el.hidden = false;
  const tell = (words, link) => { say.textContent = words; if (link) { const a = Object.assign(document.createElement('a'), { textContent: link[0], href: link[1] }); say.append(document.createElement('br'), a); } };
  return new Promise(enter => {
    $('form').onsubmit = async e => {
      e.preventDefault(); const handle = tidy(box.value); if (!handle || go.disabled) return; box.value = handle; go.disabled = true; tell('looking for you…');
      let a; try { a = await ask(handle, device); } catch { a = { error: 'line' }; }
      if (a.ok) { write({ ok: true, handle, device, name: a.name }); box.blur(); tell(`welcome back, ${a.name}!`); setTimeout(() => { el.hidden = true; enter(a.name); }, 1300); return; }
      go.disabled = false;
      if (a.error === 'not_found' || a.error === 'invalid') tell('hmm, can’t find that one. use the IG you signed up with. haven’t come yet? one jam and this door opens.', ['see the next jam', 'https://laidoodle.my/#upcoming']);
      else if (a.error === 'full') tell('this pass is already on 2 devices. new phone? tell me and I’ll sort it out.', ['message @doodledaron', 'https://ig.me/m/doodledaron']);
      else if (a.error === 'busy') tell('lots of people at the door. try again in a few minutes?');
      else tell('couldn’t reach the guest list. try once more?');
    };
  });
}
