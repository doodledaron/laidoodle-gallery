// WHO YOU CAN BE. Brand new laidoodle stick figures, never anyone's doodle.
// color: the line. has: one thing they wear (WEAR in figure.js makes it in 3D, THINGS in menu.js draws it). size: 1 is about 1.57 m tall.
const BLUE = '#1F35B3', PINK = '#E4566A';

export const CHARACTERS = [
  { id: 'loop', name: 'loop', line: 'one more song, then i’ll say hi', color: BLUE, has: ['cans'], size: 1 },
  { id: 'biscuit', name: 'biscuit', line: 'only here for the snacks', color: PINK, has: ['beret'], size: .95 },
  { id: 'wobble', name: 'wobble', line: 'straight lines? never met one', color: BLUE, has: ['cap'], size: 1.04 },
  { id: 'kaya', name: 'kaya', line: 'i had a pencil here somewhere', color: PINK, has: ['bun'], size: .97 },
  { id: 'noodle', name: 'noodle', line: 'the aircon in here is no joke', color: BLUE, has: ['scarf'], size: 1.03 },
  { id: 'pocket', name: 'pocket', line: 'packed four pens, forgot the paper', color: PINK, has: ['tote'], size: 1 },
];

// small notes on this phone. A browser may block them (private mode): then you just start as the first one again
export const remember = (key, value) => { try { localStorage.setItem(key, value); } catch { /* blocked: fine */ } };
export const recall = key => { try { return localStorage.getItem(key); } catch { return null; } };

const KEY = 'laidoodle-gallery-you';
/** the character with this id, or the first one when nobody has it */
export const who = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
/** who you were last time */
export const loadYou = () => who(recall(KEY));
export const saveYou = id => remember(KEY, who(id).id);
