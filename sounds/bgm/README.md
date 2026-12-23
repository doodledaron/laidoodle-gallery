# Background music

Two loops, in two files, so each has its own volume. `make.py` makes both from maths and noise: no recordings, no samples, no borrowed melodies.

| File | What it is |
|---|---|
| `tune.m4a` | the music: 114 seconds, G major, 76 beats a minute, with a little swing. Soft plucked string, kalimba, felt keys, warm bass, and a pencil on paper for a drum |
| `room.m4a` | the coffee shop: 58 seconds of soft air, far-off chatter with no words, and now and then a cup, a spoon, a chair or a puff of steam |

They replace `tune` and `room` in `../sounds.json`. The files are half a second longer than the loop on purpose: always play from `loopStart` to `loopEnd` with Web Audio.

`../make.py` leaves these two lines alone.

## Changing them

You need Python with numpy and scipy, and ffmpeg.

```bash
python3 make.py          # both, about half a minute
python3 make.py room     # just the coffee shop
```

The notes, the chords and the loudness of each instrument (`PARTS`) are near the top of `make.py`. The loop points move when you change something, so copy the new ones it prints into `../sounds.json`.

Both are set by measurement: the tune at -20 LUFS, the coffee shop at -32.

To use a song from Suno instead, see `suno-prompts.md`.
