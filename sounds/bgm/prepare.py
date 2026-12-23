# Turns a downloaded song (mp3, wav, m4a) into a loop the gallery can play.
#   python3 prepare.py ~/Downloads/song.mp3                                finds a good loop by itself
#   python3 prepare.py ~/Downloads/song.mp3 --start 8.2 --end 104.6        when your ears know better
# It cuts the silence, finds a later moment that sounds like the start, blends the two, matches the loudness, saves an .m4a and prints the sounds.json line.
# Needs Python with numpy, and ffmpeg.
import argparse, json, sys
from pathlib import Path
import numpy as np
sys.dont_write_bytecode = True
from loop import SR, read, save, measure

HOP = 1024
def features(m):                                                            # what it sounds like, 43 times a second: 40 bands, and how much is starting
    n = 4096; k = (len(m) - n) // HOP + 1; f = np.fft.rfftfreq(n, 1 / SR); edges = np.geomspace(80, 6000, 41); w = np.hanning(n); out = np.empty((k, 40))
    slot = np.digitize(f, edges) - 1; masks = [slot == b for b in range(40)]
    for i in range(k): p = np.abs(np.fft.rfft(m[i * HOP:i * HOP + n] * w)) ** 2; out[i] = [p[q].sum() if q.any() else 0 for q in masks]
    out = np.log(out + 1e-6 * out.max()); new = np.maximum(0, np.diff(out, axis=0, prepend=out[:1]))
    x = np.hstack([out - out.mean(0), 2 * (new - new.mean(0))]); return x

def find(m, start, shortest, longest, blend):                               # -> the end (samples) whose next few seconds sound most like the start
    x = features(m[start:]); w = round(max(4, blend) * SR / HOP); head = x[:w]; norm = np.linalg.norm(head); lo, hi = round(shortest * SR / HOP), min(round(longest * SR / HOP), len(x) - w)
    if hi <= lo: sys.exit(f'Too short: the song needs at least {shortest + max(4, blend):.0f} s after the start. Try a smaller --min.')
    like = np.array([(x[i:i + w] * head).sum() / (norm * np.linalg.norm(x[i:i + w]) + 1e-9) for i in range(lo, hi)])
    i = int(np.argmax(like)); end = start + (lo + i) * HOP; r, n = 2 * HOP, 2 * SR; a = m[start:start + n]                      # then line the waves up
    zone = m[end - r:end + n + r]; zone = np.pad(zone, (0, max(0, n + 2 * r - len(zone)))); size = 2 ** int(np.ceil(np.log2(len(zone) + n)))
    c = np.fft.irfft(np.fft.rfft(zone, size) * np.conj(np.fft.rfft(a, size)), size)[:2 * r + 1]; return end - r + int(np.argmax(c)), float(like[i])

if __name__ == '__main__':
    p = argparse.ArgumentParser(description='Song in, gallery loop out'); p.add_argument('file', type=Path)
    p.add_argument('--start', type=float, help='seconds'); p.add_argument('--end', type=float, help='seconds')
    p.add_argument('--min', type=float, default=60, help='shortest loop (60)'); p.add_argument('--max', type=float, default=120, help='longest loop (120)')
    p.add_argument('--blend', type=float, default=1.5, help='seconds of overlap where the end meets the start (1.5)')
    p.add_argument('--lufs', type=float, default=-20); p.add_argument('--kbps', type=int, default=92); p.add_argument('--out', type=Path, default=Path(__file__).resolve().parent / 'song.m4a')
    o = p.parse_args(); x = read(o.file); m = x.mean(1); level = np.sqrt(np.convolve(m ** 2, np.ones(2205) / 2205, 'same')); loud = np.flatnonzero(level > level.max() * .01)
    if not len(loud): sys.exit('That file is silent.')
    if o.out.resolve() == o.file.resolve(): sys.exit('--out is the song itself: pick another name.')
    start = round(o.start * SR) if o.start is not None else max(0, int(loud[0]) - round(.02 * SR)); stop = int(loud[-1])
    if o.end is not None: end, like = round(o.end * SR), None
    else: end, like = find(m[:stop], start, o.min, o.max, o.blend)
    b = round(o.blend * SR)
    if not 0 <= start < end or end - start < 2 * b: sys.exit('--end has to come well after --start.')
    if end > len(x): sys.exit(f'--end is past the end of the song ({len(x) / SR:.1f} s).')
    b = min(b, len(x) - end); y = x[start:end].copy()                        # the bit after the end fades out over the start, so the join is music running on
    if b < .05 * SR: print('  Nothing left after --end to blend with: the join is a hard cut. Pick an earlier --end.')
    else:
        k = np.linspace(0, np.pi / 2, b)[:, None]; up, down = np.sin(k), np.cos(k); a, z = y[:b], x[end:end + b]; same = np.clip((a * z).sum() / (np.sqrt((a ** 2).sum() * (z ** 2).sum()) + 1e-9), 0, 1)
        y[:b] = (a * up + z * down) / np.sqrt(1 + 2 * up * down * same)     # keeps the loudness level, whether the two match or not
    s, e = save(y, o.out, o.lufs, o.kbps); n = round((e - s) * SR); got = read(o.out); one = got[round(s * SR):round(s * SR) + n]; l, top = measure(one)
    print(f'from {start / SR:.2f} s to {end / SR:.2f} s of the song' + (f', likeness {like:.2f} (over .8 is good, under .5 needs your ears)' if like is not None else ''))
    print(f'{o.out}: {o.out.stat().st_size / 1000:.0f} KB, {l:.1f} LUFS, peak {top:.1f} dB')
    print('for sounds.json:\n  "tune": ' + json.dumps({'files': [f'bgm/{o.out.name}'], 'seconds': [round(n / SR, 3)], 'volume': .4, 'loop': True, 'loopStart': s, 'loopEnd': e, 'when': 'very quietly, after the first tap. Fade in over 4 s. Give it its own off switch'}))
