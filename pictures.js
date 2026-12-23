// WHAT HANGS WHERE is in room/room.json (made by blender/). This file only holds the words, and who may see it.

// Doodles and group photos are public since 24 Dec 2026, with their owners' OK.
// Anything still waiting for a yes goes in this list AND in .gitignore, and shows as blank paper.
const WAITING = ['m2'];
const atHome = ['localhost', '127.0.0.1'].includes(location.hostname) && location.search !== '?public';      // add ?public to see what visitors see
export const canShow = id => atHome || !WAITING.includes(id);

const long = n => ({ title: `long paper ${n}`, files: [0, 1, 2, 3].map(i => `paper-${n}-${i}`) });
export const words = {
  'paper-1': long(1), 'paper-2': long(2),
  'yours': { title: 'yours after your next laidoodle sesh', link: ['find the next one', 'https://laidoodle.my'] },
  'm1': { title: 'laidoodle #1' }, 'm15': { title: 'laidoodle #1.5' }, 'm2': { title: 'laidoodle #2' }, 'm3': { title: 'laidoodle #3' }, 'mv1': { title: 'vision board #1' },
};
/** files for the close-up view: big ones where they exist */
export const closeUp = id => {
  const w = words[id] || {}, hasBig = w.files || /^m(\d+|v1)$/.test(id);
  return { title: w.title || '', link: w.link, files: id === 'yours' ? ['torn/yours.webp'] : (w.files || [id]).map(f => `art/${hasBig ? 'big/' : ''}${f}.webp`) };
};
