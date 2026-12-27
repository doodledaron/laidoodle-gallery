// WHAT HANGS WHERE is in room/room.json (made by blender/). This file only holds the words, and who may see it.

// Doodles and group photos are public since 24 Dec 2026, with their owners' OK.
// Pictures in this list stay private: they show as blank paper everywhere. Keep them in .gitignore too.
const PRIVATE = [];
export const canShow = id => !PRIVATE.includes(id);

const long = n => ({ title: `long paper ${n}`, files: [0, 1, 2, 3].map(i => `paper-${n}-${i}`) });
export const words = {
  'paper-1': long(1), 'paper-2': long(2), 'paper-3': long(3),
  'yours': { title: 'yours after your next laidoodle sesh', link: ['find the next one', 'https://laidoodle.my'] },
  'vision-soon': { title: 'vision boards, coming soon' },
  'm1': { title: 'laidoodle #1' }, 'm15': { title: 'laidoodle #1.5' }, 'm2': { title: 'laidoodle #2' }, 'm3': { title: 'laidoodle #3' }, 'mv1': { title: 'vision board #1' },
};
/** files for the close-up view: big ones where they exist */
export const closeUp = id => {
  const w = words[id] || {}, hasBig = w.files || /^m(\d+|v1)$/.test(id);
  return { title: w.title || '', link: w.link, files: id === 'yours' ? ['torn/yours.webp'] : (w.files || [id]).map(f => `art/${hasBig ? 'big/' : ''}${f}.webp`) };
};
