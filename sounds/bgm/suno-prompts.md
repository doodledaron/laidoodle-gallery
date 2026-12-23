# Music from Suno

Check Suno's terms before a song goes on the site. In December 2026 its help pages said:

- **Free plan:** songs are for personal, non-commercial use, and Suno owns them. Free downloads are trial ones: up to 7 in total for people who joined before 3 September 2026, only now and then for newer accounts.
- **Paid plan:** you own the songs you make while subscribed, and can use them commercially. Pro has 20 downloads a month, Premier 60.
- Paying later does not automatically cover songs made on the free plan.
- The help pages do not mention games or websites, so look for that in the terms.

laidoodle sells spots at its jams, so treat this site as commercial: use a song made and downloaded on a paid plan.

Sources: [free plan](https://help.suno.com/en/articles/9601601), [older songs](https://help.suno.com/en/articles/2425729), [downloads](https://help.suno.com/en/articles/13876865), [changes in 2026](https://help.suno.com/en/articles/13614785)

## Three prompts

In Custom mode, turn **Instrumental** on. Paste the first box into Style of Music, and the second into Exclude Styles (under Advanced Options, and it may need a paid plan). Each style is under 200 characters, so it fits older models too.

### 1. A table to come back to

The closest to the tune we have now.

```text
cozy cafe instrumental, fingerpicked nylon guitar, soft kalimba melody, warm upright bass, light brushes, 76 bpm, slight swing, G major, playful, unhurried, intimate, dry room, steady volume
```
```text
vocals, humming, choir, heavy drums, trap hats, synth lead, EDM, distortion, strings swell, big ending
```

### 2. Late afternoon kopi

Slower and sleepier.

```text
lo-fi acoustic instrumental, felt piano, soft nylon guitar, gentle tape wobble, warm bass, quiet shaker, 72 bpm, late afternoon light, simple warm chords, lots of space, humble, calm
```
```text
vocals, vocal chops, rain, vinyl crackle, saxophone, heavy drums, trap hats, dramatic build, big ending
```

### 3. Doodling

The most playful.

```text
playful small acoustic instrumental, plucked ukulele, kalimba, pizzicato, soft wood taps, paper-like shaker, round bass, 84 bpm, light swing, curious, handmade, sparse, warm, steady volume
```
```text
vocals, whistling, claps, ukulele strumming, corporate, brass, synth, heavy drums, big ending
```

Leave coffee-shop noise out of the prompt. `room.m4a` already does that, and it has its own volume.

## Picking one

Make a few, listen on a phone speaker, and only download the winner.

- **Keep it** if you stop noticing it after a minute, and it stays about as loud all the way through.
- **Skip it** if there is a voice, a big build, a hissy top end, or a hook that would annoy you the fifth time.
- **Where to loop:** skip the intro if it sounds different from the rest. Start on the first beat of a section, and end on the first beat of a later section that sounds the same. A whole number of 8-bar sections works best: 8 bars at 76 beats a minute is 25.3 seconds.
- Stay before the ending. Leave at least 2 seconds of music after your end point, so there is something to blend.
- **How long:** 60 to 120 seconds. Longer files take longer to load and use more memory on a phone.
- **How loud:** -20 LUFS, the same as our tune. The script does this.

## Dropping it in

1. Download the song as WAV if you can, or MP3.
2. From this folder, run:
   ```bash
   python3 prepare.py ~/Downloads/song.mp3
   ```
   It finds a loop by itself. If the join sounds wrong, give it your own times in seconds:
   ```bash
   python3 prepare.py ~/Downloads/song.mp3 --start 8.2 --end 104.6
   ```
3. It saves `song.m4a` here and prints a line starting with `"tune":`. Paste that over the `"tune"` line in `../sounds.json`, and keep the comma at the end if the old line had one.
4. Open the gallery, step in, and listen past the join. To hear it sooner, play `song.m4a` on its own first.
5. To go back, put the old `"tune"` line back. `tune.m4a` is still here.

The repo is public, so commit only the finished `song.m4a`, not the original download.
