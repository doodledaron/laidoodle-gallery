# laidoodle gallery

A quiet 3D room you can walk around in a phone, tablet or computer browser, for [laidoodle](https://laidoodle.my), a doodling club in Kuala Lumpur.

**Play it: https://doodledaron.github.io/laidoodle-gallery/**

**Now: a front door.** A five-second opening, a main menu, and six doodlers to choose from. Inside: a long bar with two baristas, lamps that light, oak and plaster walls, and a street outside with the feel of SS2, PJ (every shop out there is made up; the road sign, Jalan SS2/64, is at the top of `outside.js`). You see your stick figure from behind, walk it around, look closer at what hangs there, say hi to people, draw at the long table, and order a pretend drink to carry around.
If someone has the seat you want, they get up for you (the two introverts never have to). Your scribbles stay on your own phone: nothing is sent anywhere.

## Play

- Phone and tablet: played sideways. The left stick walks, holding and pushing anywhere on the right looks around, or tap the floor to walk there.
- Computer: drag to look, W A S D or the arrow keys to walk, or click the floor.
- Wave, jump and sit on the floor with the three small buttons on the right (H, Space and C on a computer). Three quick jumps and the third one spins.
- People notice: they hop and cheer, wave back, and up to two come and sit on the floor with you. The introverts only nod. Their words are in `REACT`, at the top of `people.js`.
- Computer keys: E does what the blue button says, Q sips, F puts your drink down or picks it up. Scroll to bring the camera closer.
- Scraps of paper on the floor show where something is waiting. Tap one to go there. A pink arrow points at the nearest one you haven't tried, and if you stand still a trail of dots shows the way.
- Tap a picture to walk up to it, then "look closer". Pinch, tap or scroll to zoom, swipe for the next one, swipe down to put it back. However many you flip through, you stay standing where you were.
- Tap a stool or the table to sit and draw. Four pens, undo, and "done" to hang it on an empty stand.
- Tap the counter or the barista to order: kopi, teh tarik or kombucha. Sip it, or leave it on a table.
- Tap a person to walk over and say hi. Someone who is drawing turns round and holds up their paper for you.
- The big board in the art space and the poster by the door show the next jam with seats left, today's price (early bird or bring a friend, while they last), and open its sign-up form.
- Anyone who gets between you and the camera goes see-through.
- Sound plays on an iPhone even with the silent switch on. It starts at your first tap.
- The door button, top right, goes back to the menu: change who you are, or turn the sound off.
- For people who've been to a jam: it asks once for your IG handle (no @ needed) and checks laidoodle's guest list. One pass works on two devices.
- Full screen: Android does it by itself when you tap play. iPhones don't allow it for web pages, so add the gallery to the home screen and open it from there.
- Opened inside Instagram, Threads, Facebook or TikTok? It asks you to open it in your own browser first (`?inapp` shows that screen anywhere).
- Add `?fps` to the address to see how smoothly it runs. 60 is perfect, 30 or more is fine.

## Run it on your computer

```bash
python3 -m http.server 8773
```

Then open http://localhost:8773. There is nothing to install or build. On your own computer the front door is open.

## How the 3D is made

1. **Model.** The room is written as Python, not drawn by hand. `blender/` uses Blender as a Python package (`pip install bpy`), so the Blender app isn't needed.
2. **Paint the light in.** Blender works out how the lamps and daylight fall, once, and saves the result as pictures. Phones then only show pictures instead of working out light.
3. **Pack.** `pack.py` squeezes the shapes and pictures into the small files in `room/`.
4. **Play.** three.js draws them in the browser with WebGL. The people, drinks, movement and buttons are plain JavaScript, made as the game runs.

## Keeping it fast

- Phones and tablets get a lighter furniture picture (`room/things-phone.webp`), and big tablets draw slightly fewer dots.
- The art downloads before the music.
- If a phone stays under 45 frames a second, the picture gets a little softer, then the floor stops reflecting, then softer again. One hiccup changes nothing.
- Nothing is drawn while nothing moves, which saves battery.

## What is where

| File | What it does |
|---|---|
| `main.js` | the room, the thumbs, the loop that draws it |
| `intro.js` | the five-second opening, every time the page opens (phones are asked to turn sideways first): a ride, "thank you boss!", the café door |
| `pass.js` | the front door: asks for an IG handle, and remembers this device. The guest list itself is `apps-script/Pass.gs` in the website's repo |
| `full.js`, `app.webmanifest` | full screen on Android, and the home-screen version for iPhone |
| `inapp.js` | the "open in your own browser" screen for people coming from Instagram |
| `menu.js`, `characters.js` | the main menu, how to play, and who you can be (names and their one-liners) |
| `figure.js` | the stick figure and how it walks |
| `people.js` | who is in the room, what they do and what they say |
| `scribble.js` | torn-paper buttons, hand-drawn icons and speech bubbles |
| `closer.js` | holding a picture: drag, zoom, swipe |
| `pointers.js` | the papers, arrow and trail on the floor |
| `sound.js`, `sounds/` | the sounds, made from scratch by `sounds/make.py` except the host's recorded goodbye (`byebye.m4a`), and how loud each one is. The music and coffee-shop noise are in `sounds/bgm/`, with prompts for swapping in a Suno song |
| `surfaces.js` | the floor's soft reflections, and the grain in concrete, plaster and wood |
| `drinks.js` | the menu (names, colours, what the barista says) and the cups |
| `bar.js` | the coffee machine, taps, kettle and the glowing lamps |
| `outside.js` | the street behind the windows: flat pictures standing at their real distance, never moving |
| `table.js` | the paper on the table: your scribbles and the doodlers' |
| `scroll.js` | the long low table under paper 1 with the newest long paper (paper 3, December 2026) lying on it. Its pictures are cut in 4 like the others, but they are not made by `blender/` |
| `sign.js` | the torn note on the window by the door (vision board viewing place, still in progress) and the yellow floor sign next to it |
| `keluar.js` | the lit KELUAR sign over the door. Going to the door asks "quit already?"; on yes the host hurries over, waves and says byebye, then you go back to laidoodle.my (the asking and the goodbye are in `main.js`, section 9, the host's walk is `seeOff` in `people.js`) |
| `jam.js` | the next-jam board and poster, from laidoodle.my's public list of jams. If the list can't be reached, it shows the last copy it saw, up to 3 days old; with no copy, nothing hangs there |
| `walk.js` | where you can walk, the way round things, and where the camera fits |
| `pictures.js` | the words for each picture, and whether people's doodles are public yet |
| `style.css`, `index.html` | the page itself, buttons, notes and the "turn your phone" screen |
| `room/` | the room's shape and its pictures, with the light already painted in |
| `blender/` | makes the files in `room/`: `bake.py` for `floor` and `walls`, `things` and `art`; `street.py` for the street (`shops`, `cars`, `trees`, `road`); `textures.py` for the oak and plaster grain; then `pack.py`. `furniture.py` says where everything stands. `pictures.py` makes the web-sized pictures |
| `torn/` | laidoodle's own torn paper, signs and tags |
| `vendor/` | three.js 0.188 (MIT) |

1 unit is 1 metre. The room is 25 × 9.4 × 3.4 m.

`art/` holds people's doodles and group photos, shown with their OK. Please don't reuse them. Pictures that stay private are kept off GitHub and show as blank paper (see `PRIVATE` in `pictures.js`).

`not-published/` stays on Daron's computer: earlier previews and the paper-world demo, which include pictures that aren't cleared to share.

The laidoodle logo belongs to laidoodle.
