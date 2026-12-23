# laidoodle gallery

A quiet 3D room you can walk around in a phone, tablet or computer browser, for [laidoodle](https://laidoodle.my), a doodling club in Kuala Lumpur.

**Now: the café around it.** A long bar with two baristas, lamps that light, oak and plaster walls, and a street outside with the feel of SS2, PJ (every shop out there is made up). You see your stick figure from behind, walk it around, look closer at what hangs there, say hi to people, draw at the long table, and order a pretend drink to carry around.
If someone has the seat you want, they get up for you (the two introverts never have to). Your scribbles stay on your own phone: nothing is sent anywhere.
Next: choosing who you are.

## Play

- Phone and tablet: played sideways. The left stick walks, holding and pushing anywhere on the right looks around, or tap the floor to walk there.
- Computer: drag to look, W A S D or the arrow keys to walk, or click the floor.
- Tap a picture to walk up to it, then "look closer".
- Tap a stool or the table to sit and draw. Four pens, undo, and "done" to hang it on an empty stand.
- Tap the counter or the barista to order: kopi, teh tarik or kombucha. Sip it, or leave it on a table.
- Tap a person to walk over and say hi.
- The small `fps` label shows how smoothly it runs. Tap it for more. 60 is perfect, 30 or more is fine.

## Run it on your computer

```bash
python3 -m http.server 8773
```

Then open http://localhost:8773. There is nothing to install or build.

## What is where

| File | What it does |
|---|---|
| `main.js` | the room, the thumbs, the loop that draws it |
| `figure.js` | the stick figure and how it walks |
| `people.js` | who is in the room, what they do and what they say |
| `surfaces.js` | the floor's soft reflections, and the grain in concrete, plaster and wood |
| `drinks.js` | the menu (names, colours, what the barista says) and the cups |
| `bar.js` | the coffee machine, taps, kettle and the glowing lamps |
| `outside.js` | the street behind the windows: flat pictures standing at their real distance, never moving |
| `table.js` | the paper on the table: your scribbles and the doodlers' |
| `walk.js` | where you can walk, the way round things, and where the camera fits |
| `pictures.js` | the words for each picture, and whether people's doodles are public yet |
| `style.css`, `index.html` | the start screen, the "turn your phone" screen |
| `room/` | the room's shape and its pictures, with the light already painted in |
| `blender/` | makes the files in `room/`: `bake.py` for `floor` and `walls`, `things` and `art`; `street.py` for the street (`shops`, `cars`, `trees`, `road`); `textures.py` for the oak and plaster grain; then `pack.py`. `furniture.py` says where everything stands. `pictures.py` makes the web-sized pictures |
| `torn/` | laidoodle's own torn paper, signs and tags |
| `vendor/` | three.js 0.188 (MIT) |

1 unit is 1 metre. The room is 20 × 7.5 × 3.4 m.

`art/` holds people's doodles and group photos, shown with their OK. Please don't reuse them. Pictures that stay private are kept off GitHub and show as blank paper (see `PRIVATE` in `pictures.js`).

`not-published/` stays on Daron's computer: earlier previews and the paper-world demo, which include pictures that aren't cleared to share.

The laidoodle logo belongs to laidoodle.
