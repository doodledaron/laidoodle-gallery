# The sounds

Soft and small: pen, paper, pops, plucks.

All but one are made from scratch by `make.py`, out of sine waves and noise. There are no samples and no borrowed melodies, so there is nothing to license or credit. The exception is `byebye`: a real voice, recorded by laidoodle and cleaned up.

| Name | What it is for |
|---|---|
| `footstep` (4) | each foot as it lands: a soft shoe on concrete |
| `scribble` (3), `scribble-loop` | pen on paper: single strokes, and one that keeps going while you draw |
| `pop` (2) | a button or a speech bubble appears |
| `rustle` (2) | paper moving: the menu, or a picture leaving the wall |
| `picture-back` | a picture landing back on the wall |
| `tap` | small buttons: a light wooden tick |
| `step-in` | four plucked notes as the room opens |
| `done` | your drawing is finished, or hung up |
| `talk-blue`, `talk-pink` (4 each) | tiny voices while a bubble writes itself. Blue is lower, pink is higher |
| `byebye` | the host's goodbye at the door: the one real recording. `make.py` leaves it alone |
| `coffee`, `teh-tarik`, `kombucha` | each drink being made |
| `sip`, `cup-down` | drinking, and putting the cup on wood |
| `steam` | the coffee machine, now and then. Quieter the further away you are |
| `room` | coffee-shop noise: soft chatter, cups, a little steam. Made in `bgm/` |
| `street` | traffic behind glass, and one scooter going by |
| `tune` | the background music, made in `bgm/`. `bgm/suno-prompts.md` says how to swap in a Suno song |

## Playing them

`sounds.json` lists every sound: its `files`, length in `seconds`, a suggested `volume`, whether it is a `loop`, and `when` to play it. `delay` is how many seconds to wait after that moment, so the sound lands with the movement.

The loops need Web Audio, not an `<audio>` tag. Set `loop`, `loopStart` and `loopEnd` from the list, and start at `loopStart`: `source.start(0, loopStart)`. The files are half a second longer than the loop on purpose. Fade loops in and out.

Phones only allow sound after a tap, so start everything from "step in".

## Changing them

You need Python with numpy, and ffmpeg.

```bash
python3 make.py            # all of them
python3 make.py sip tap    # just those
```

`volume` is how loud to play a sound: change it in `make.py`, near the sound's name, then run it again.
