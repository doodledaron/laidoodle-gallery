// OPENED INSIDE INSTAGRAM (or Threads, Facebook, TikTok)? Those apps use a small browser of their own, which can be slower, go quiet or refuse to turn sideways.
// This asks people to move to their real browser first. Nothing big is downloaded until they choose. Try it: add ?inapp to the address.
const APPS = [[/Instagram/i, 'Instagram'], [/Barcelona/i, 'Threads'], [/FBAN|FBAV|FB_IAB/i, 'Facebook'], [/TikTok|musical_ly|BytedanceWebview/i, 'TikTok']];
const ua = navigator.userAgent, forced = /[?&]inapp/.test(location.search);
export const inApp = APPS.find(([look]) => look.test(ua))?.[1] || (forced ? 'Instagram' : null);

const clean = () => { const u = new URL(location.href); u.searchParams.delete('inapp'); return u.href; };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = Object.assign(document.createElement('textarea'), { value: text, readOnly: true }); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); t.setSelectionRange(0, text.length);      // older in-app browsers
  let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
}

/** shows the notice in `el` when it is needed. The promise is kept once the game may start here */
export function askToMove(el) {
  if (!inApp) return Promise.resolve();
  const link = clean(), android = /Android/i.test(ua), $ = s => el.querySelector(s); el.hidden = false; $('b').textContent = inApp;
  // Android can hand the page to the real browser by itself. iPhones can't, so there it stays a tip
  const go = $('#hop'); if (android) { go.hidden = false; go.href = `intent://${link.replace(/^https?:\/\//, '')}#Intent;scheme=${location.protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`; }
  $('#copy').onclick = async () => { $('#copy').textContent = await copy(link) ? 'copied! paste it in your browser' : link.replace(/^https?:\/\//, ''); };
  return new Promise(stay => { $('#stay').onclick = () => { el.hidden = true; stay(); }; });
}
