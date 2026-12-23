# laidoodle gallery

A quiet 3D room you can walk around in a phone, tablet or computer browser, for [laidoodle](https://laidoodle.my), a doodling club in Kuala Lumpur.

**Now: step 1, the bare room.** It only tests one thing: does walking and looking feel smooth on a real phone?
Next: furniture and doodles, then the characters, then scribbling at the long table, and drinks last.

## Play

- Phone and tablet: played sideways. Left thumb walks, right thumb looks around, or tap the floor to walk there.
- Computer: drag to look, W A S D or the arrow keys to walk, or click the floor.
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
| `walk.js` | where you can walk, and the way round things |
| `style.css`, `index.html` | the start screen, the "turn your phone" screen |
| `room/` | the room's shape and its pictures, with the light already painted in |
| `blender/` | makes the files in `room/`: `bake.py` for `outside`, `floor` and `walls`, then `pack.py` |
| `vendor/` | three.js 0.188 (MIT) |

1 unit is 1 metre. The room is 20 × 7.5 × 3.4 m.

`not-published/` stays on Daron's computer: earlier previews and the paper-world demo, which hold photos of people and doodles that still need their owners' OK.

The laidoodle logo belongs to laidoodle.
