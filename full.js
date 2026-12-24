// FULL SCREEN. Android: goes full screen and sideways by itself when you tap play.
// iPhone: Safari lets only videos do that, so there the way is the home screen (app.webmanifest): opened from its icon, the gallery has no browser bars. A small tip says so.
// iPad: left alone. Its full screen closes when a finger drags down, which is how you walk and look here.
const ua = navigator.userAgent, page = document.documentElement;
const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

/** call it from a tap: browsers refuse it otherwise. The promise is kept when it has worked, or can't: never later than .8 s */
export function goFull() {
  if (!/Android/i.test(ua) || alone() || document.fullscreenElement || !page.requestFullscreen) return;
  const asked = page.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});      // a no is fine: it plays with the bars on
  return Promise.race([asked, new Promise(done => setTimeout(done, 800))]);
}
/** the tip, for iPhones that are still inside a browser */
export function tellFull(inApp) { if (/iPhone|iPod/.test(ua) && !alone() && !inApp) for (const tip of document.querySelectorAll('.full')) tip.hidden = false; }
