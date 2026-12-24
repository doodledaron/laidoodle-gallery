// SOUND. Soft and small: pen, paper, pops, plucks. Everything is in sounds/, with its loudness and timing in sounds/sounds.json.
// Phones only allow sound after a tap, so nothing is fetched or played until start().
const KEEP = 'laidoodle-gallery-sound', LOOPS = ['room', 'street', 'tune', 'scribble-loop'];
const SKIP = [];                                            // names in here stay silent

function silence() {                                        // half a second of nothing, as a wav
  const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), put = (i, s) => [...s].forEach((c, k) => b[i + k] = c.charCodeAt(0));
  put(0, 'RIFF'); v.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); put(36, 'data'); v.setUint32(40, n, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
/** pictures: a promise. The long loops (1.4 MB) wait for it, so the art gets the connection first */
export function makeSounds(pictures = Promise.resolve()) {
  let ctx = null, all = null, bed = null, list = null, ready = null, on = true, last = {}, talking = null; const clips = new Map(), here = new Map(), loops = {}, levels = {};      // bed: the loops go through it, so they can dip under a real voice
  try { on = localStorage.getItem(KEEP) !== 'off'; } catch {}
  const clip = file => { if (!clips.has(file)) clips.set(file, fetch('sounds/' + file).then(r => { if (!r.ok) throw new Error(file); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).then(b => { here.set(file, b); return b; }).catch(() => null)); return clips.get(file); };
  async function begin() {
    ready = fetch('sounds/sounds.json').then(r => r.json()).catch(() => null); list = await ready; if (!list) return;      // no sound is fine, the room still works
    for (const n of Object.keys(list)) if (!LOOPS.includes(n) && !SKIP.includes(n)) list[n].files.forEach(clip);      // all at once: a slow one never holds up the music
    for (const name of LOOPS) (async () => {
      if (name !== 'scribble-loop') await Promise.race([pictures, new Promise(r => setTimeout(r, 8000))]);
      const l = list[name], buffer = l && await clip(l.files[0]); if (!buffer) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(); Object.assign(source, { buffer, loop: true, loopStart: l.loopStart, loopEnd: l.loopEnd }); gain.gain.value = 0;
      source.connect(gain).connect(bed); source.start(0, l.loopStart); loops[name] = gain; if (levels[name]) fade(name, levels[name]);
    })();
  }
  const fade = (name, v) => loops[name].gain.setTargetAtTime(v * list[name].volume, ctx.currentTime, name === 'scribble-loop' ? .04 : name === 'tune' ? 1.6 : .5);
  // iPhones treat web sound like a ringtone, so the silent switch mutes it. 'playback' says: this is music, play it. Older ones need a silent track running
  let hush = null; const loudly = () => {
    if (navigator.audioSession) { try { navigator.audioSession.type = on ? 'playback' : 'auto'; } catch {} return; }
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return; if (!hush) { hush = document.createElement('audio'); hush.loop = true; hush.setAttribute('playsinline', ''); hush.src = silence(); } if (on && !document.hidden) hush.play().catch(() => {}); else hush.pause();
  };
  const wake = () => { if (!ctx) return; loudly(); if (on && !document.hidden) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); } else ctx.suspend(); };
  document.addEventListener('visibilitychange', wake);
  const sounds = {
    get on() { return on; },
    /** in words, for the little meter (add ?fps to the address) */
    get state() { return !on ? 'off' : !ctx ? 'waiting for a tap' : `${ctx.state}, ${Object.keys(loops).length} of ${LOOPS.length} loops`; },
    set on(v) { on = v; if (!v) sounds.hushVoice(); try { localStorage.setItem(KEEP, v ? 'on' : 'off'); } catch {} if (v) sounds.start(); wake(); },
    /** call from a tap or a key press */
    start() {
      if (!on) return; if (ctx) return wake(); const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
      ctx = new Audio(); all = ctx.createGain(); all.gain.value = .8; all.connect(ctx.destination); bed = ctx.createGain(); bed.connect(all); wake(); begin();
    },
    /** one short sound. loud: 0 to 1, on top of its own volume */
    async play(name, { loud = 1, rate = 1, after = 0 } = {}) {
      if (!on || !ctx) return; if (!list) await ready; if (!list?.[name] || SKIP.includes(name) || loud < .03) return; const s = list[name], n = s.files.length;
      let i = Math.floor(Math.random() * n); if (n > 1 && i === last[name]) i = (i + 1) % n; last[name] = i;      // never the same one twice running
      const at = ctx.currentTime + (s.delay || 0) + after, buffer = await clip(s.files[i]); if (!buffer) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain(); source.buffer = buffer; source.playbackRate.value = rate; gain.gain.value = s.volume * loud; source.connect(gain).connect(all); source.start(Math.max(at, ctx.currentTime));
    },
    /** a real voice is coming up soon: if it didn't load the first time, try once more */
    async warm(name) { if (!on || !ctx) return; await ready; const file = list?.[name]?.files[0]; if (file && !await clip(file)) { clips.delete(file); clip(file); } },
    /** a real voice, right now or not at all. Gives back how many seconds it lasts, or 0 if it can't play: then use talk() */
    voice(name) {
      const s = list?.[name], buffer = s && here.get(s.files[0]); if (!on || !buffer || ctx.state !== 'running') return 0; sounds.hushVoice();
      const source = ctx.createBufferSource(), gain = ctx.createGain(), mine = talking = { source, gain }; source.buffer = buffer; gain.gain.value = s.volume; source.connect(gain).connect(all);
      bed.gain.setTargetAtTime(.4, ctx.currentTime, .1); source.onended = () => { if (talking === mine) { talking = null; bed.gain.setTargetAtTime(1, ctx.currentTime, .4); } }; source.start(); return buffer.duration;
    },
    /** stop the voice: a quick fade, so there is no click */
    hushVoice() { if (!talking) return; const { source, gain } = talking, now = ctx.currentTime; talking = null; gain.gain.setTargetAtTime(0, now, .035); source.stop(now + .25); bed.gain.setTargetAtTime(1, now, .4); },
    /** how loud a loop is, 0 to 1. It fades there by itself */
    level(name, v) { if (Math.abs((levels[name] || 0) - v) < .02 && !(v === 0 && levels[name])) return; levels[name] = v; if (loops[name]) fade(name, v); },
    /** a few small sounds while a bubble writes itself */
    talk(voice, words, loud) { const n = Math.min(6, Math.max(2, words.split(' ').length)); for (let i = 0; i < n; i++) sounds.play('talk-' + voice, { loud, rate: .94 + Math.random() * .12, after: i * (.09 + Math.random() * .05) }); },
  };
  return sounds;
}
