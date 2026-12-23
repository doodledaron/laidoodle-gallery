# THE BACKGROUND MUSIC: the tune and the coffee-shop bed. Made here from maths and noise: no recordings, no samples, no borrowed melodies.
# Needs Python with numpy and scipy, and ffmpeg.   Run:  python3 make.py   (both)   or   python3 make.py tune   or   python3 make.py room
# To change the tune, change the notes below and run it again. Everything wraps round, so the end always runs into the start.
import sys, zlib
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import lfilter
sys.dont_write_bytecode = True                                              # keep this folder tidy
from loop import SR, save

HERE = Path(__file__).resolve().parent

# ---------- small tools ----------
def clock(sec): return np.arange(round(sec * SR)) / SR
def fall(t, sec): return np.exp(-t / sec)
def soft(k): k = np.clip(k, 0, 1); return k * k * (3 - 2 * k)
def gate(t, a, b, up=.05, down=.1): return soft((t - a) / up) * soft((b - t) / down)
def hump(t, a, b): return np.sin(np.pi * np.clip((t - a) / (b - a), 0, 1)) ** 2
def band(x, lo, hi, steep=2):                                               # keep what is between lo and hi Hz. Wraps round
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt((1 + (lo / f) ** (2 * steep)) * (1 + (f / hi) ** (2 * steep))), len(x))
def hiss(r, n, lo, hi, steep=2): x = band(r.standard_normal(n), lo, hi, steep); return x / x.std()
def put(x, at, y):                                                          # lay y into x at `at` seconds. Past the end, it carries on at the start
    np.add.at(x, (round(at * SR) + np.arange(len(y))) % len(x), y)
def note(name): return 440 * 2 ** (({'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}[name[0]] + ('#' in name) - ('b' in name)) / 12 + int(name[-1]) - 4)
def tones(t, parts): return sum(v * np.sin(2 * np.pi * f * t) * fall(t, d) for f, v, d in parts)
def tail(r, sec, lo, hi):                                                   # what a small soft room does to a clap
    t = clock(sec); x = band(r.standard_normal(len(t)) * fall(t, sec / 5.5) * np.clip(t / .015, 0, 1), lo, hi); return x / np.sqrt((x ** 2).sum())
def ring(x, h): return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h, len(x)), len(x))
def drift(r, n, turns=5): t = np.arange(n) / n; return sum(np.sin(2 * np.pi * (k * t + r.random())) / k ** .7 for k in range(1, turns + 1)) / 2


# ==================== THE TUNE ====================
# G major, 76 beats a minute, 36 bars of 4: about 114 seconds
#   bars  0-3   alone     the string by itself, then the pencil joins
#   bars  4-11  the tune  kalimba sings, with string, bass and pencil
#   bars 12-19  windows   the chords open up, felt keys sing, the kalimba answers
#   bars 20-23  breath    no pencil, no bass line. One blue chord
#   bars 24-31  again     the string takes the tune, the kalimba decorates
#   bars 32-35  leaving   it thins out and leans back into bar 0
BEAT, BARS, SWING = 60 / 76, 36, .60                                        # SWING: where the "and" falls in a beat (.5 is straight)
LONG = round(BEAT * 4 * BARS * SR)
CHORDS = {                                                                  # bass note, then the string's notes from low to high
    'G': 'G2 D3 G3 B3 D4', 'G9': 'G2 D3 A3 B3 D4', 'Em7': 'E2 E3 G3 B3 D4', 'Am7': 'A2 E3 G3 C4 E4', 'D7': 'D2 F#3 A3 C4 D4', 'Dsus': 'D2 D3 A3 C4 G4',
    'G7/B': 'B2 D3 F3 G3 D4', 'C': 'C3 E3 G3 C4 E4', 'Cmaj7': 'C3 E3 G3 B3 E4', 'Bm7': 'B2 D3 F#3 A3 D4', 'A7': 'A2 E3 G3 C#4 E4', 'Cm6': 'C3 Eb3 G3 A3 Eb4'}
SONG = ('G9 Cmaj7 G9 Dsus | G Em7 Am7 D7 G G7/B C Dsus | Cmaj7 Bm7 Am7 G Cmaj7 Bm7 Em7 A7 | Am7 Cm6 G9 Dsus | G Em7 Am7 D7 G G7/B C Cm6 | G9 Em7 Am7 Dsus').replace('|', '').split()

def tune_of(first, text):                                                   # 'beat note beat note / next bar ...' -> (bar, beat, note)
    out = []
    for i, bar in enumerate(text.split('/')):
        w = bar.split(); out += [(first + i, float(b), n) for b, n in zip(w[::2], w[1::2])]
    return out
A = '.5 D5 1 B4 2 D5 2.5 E5 / 0 G5 1.5 E5 2 D5 / .5 C5 1 A4 2 C5 2.5 E5 / 0 D5 1.5 C5 2 A4 / .5 D5 1 B4 2 D5 2.5 G5 / 0 F5 1.5 E5 2 D5 / 0 E5 1.5 G5 2 E5 3.5 D5 / 0 D5 2.5 A4 3 B4'
KALIMBA = (tune_of(2, '2.5 D5 3 B4 / 1 A4') + tune_of(4, A)
    + tune_of(12, '/ 2.5 D5 3 F#5 / / 1 G5 1.5 D5 / / 3 A5 / 3 B4 3.5 D5 / 2.5 G5 3 E5')
    + tune_of(20, '1 E5 2.5 C5 / 1 Eb5 2.5 C5 / .5 D5 2 A4 / 1 G4')
    + tune_of(24, '3 B5 / 2.5 G5 3 B5 / 3.5 G5 / 2.5 F#5 3 A5 / 3.5 B5 / 3 G5 / 2.5 C5 3 G5 / 1 Eb5 2.5 G5')
    + tune_of(32, '.5 D5 1 B4 / 2 D5 2.5 E5 / 1 C5 / 0 D5'))
KEYS = tune_of(12, '0 E5 1.5 D5 2 B4 / 0 D5 2 A4 / 0 C5 1.5 B4 2 G4 / 0 B4 2.5 D5 / 0 E5 1.5 G5 2 B5 / 0 A5 2 F#5 / 0 G5 1.5 F#5 2 E5 / 0 C#5 2 E5')
LEAD = tune_of(24, '.5 D4 1 B3 2 D4 2.5 E4 / 0 G4 1.5 E4 2 D4 / .5 C4 1 A3 2 C4 2.5 E4 / 0 D4 1.5 C4 2 A3 / .5 D4 1 B3 2 D4 2.5 G4 / 0 F4 1.5 E4 2 D4 / 0 E4 1.5 G4 2 E4 / 0 Eb4 2 D4')
PICKS = ['0 0 1 2 1.5 3 2.5 1 3 2', '0 0 1 1 1.5 2 2 3 3 2', '0 0 .5 1 1.5 3 2.5 2 3.5 1', '0 0 1.5 2 2 3 3 1']      # beat, which string of the chord (0 is the lowest above the bass)

def when(bar, beat):                                                        # beats -> seconds, with swing, and a small breath at the end of every 4 bars
    b = beat % 1; whole = int(beat); s = b * 2 * SWING if b <= .5 else SWING + (b - .5) * 2 * (1 - SWING)
    p = ((bar % 4) + (whole + s) / 4) / 4; return (bar * 4 + whole + s) * BEAT + .045 * np.sin(np.pi * p) ** 2 * p
def late(r, by=0., loose=.009): return by + float(np.clip(r.normal(0, loose), -2 * loose, 2 * loose))

def string(r, f, hard, sec=3.2, dark=1.):                                   # a soft nylon string: a pluck going round a loop that dulls it
    n = round(SR / f - 1); k = np.arange(n + 1) / (n + 1); at = .23 + r.uniform(-.03, .03)
    pluck = np.where(k < at, k / at, (1 - k) / (1 - at)); pluck = np.diff(np.append(pluck, pluck[0])) * n * .12 + .10 * r.standard_normal(n + 1)
    pluck = np.fft.irfft(np.fft.rfft(pluck) / (1 + (np.fft.rfftfreq(n + 1, 1 / SR) / ((1300 + 2300 * hard) / dark)) ** 2), n + 1); pluck -= pluck.mean()
    b = .16 + .10 * (f < 200); g = 10 ** (-3 / (f * (3.4 * (196 / f) ** .45))); x = np.zeros(round(sec * SR * 1.02)); x[:n + 1] = pluck
    a = np.zeros(n + 3); a[0] = 1; a[n:n + 3] -= g * np.array([b / 2, 1 - b, b / 2]); y = lfilter([1], a, x)
    want = f * (n + 1) / SR                                                 # the loop is a whole number of samples: play it slightly faster or slower to be in tune
    t = clock(sec); w = np.arange(len(t)) * want; y = map_coordinates(y, [w], order=3, mode='constant')
    if f > 150: y = .7 * y + .3 * map_coordinates(y, [np.arange(len(t)) * 1.0007], order=3, mode='constant')      # it swings two ways at once
    y /= np.sqrt((y[:SR // 4] ** 2).mean()) + 1e-9
    return hard * y * np.clip(t / .003, 0, 1) * gate(t, -1, sec, down=.6)
def kalimba(r, f, hard, sec=2.6):                                           # a thumb on a metal tongue
    t = clock(sec); k = .75 * (440 / f) ** .5; x = tones(t, [(f, 1, k), (f * 1.0016, .35, k * .8), (2 * f, .24 * hard, k * .45), (3 * f, .08 * hard, k * .2), (5.4 * f if f < 700 else 4 * f, .05 * hard, .03), (f / 2, .08, .06)])
    return hard * (x + .05 * hiss(r, len(t), 400, 1800) * fall(t, .006)) * np.clip(t / .004, 0, 1) * gate(t, -1, sec, down=.5)
def felt(r, f, hard, sec=2.8):                                              # a piano with felt on its strings
    t = clock(sec); k = 1.1 * (330 / f) ** .5; x = 0
    for m in range(1, 8):
        p = f * m * (1 + .00035 * m * m); x = x + (np.sin(2 * np.pi * p * t) + .6 * np.sin(2 * np.pi * p * 1.0008 * t + 1)) * fall(t, k / m ** .7) / m ** (2.3 - .5 * hard)
    return hard * (.75 * x + .10 * hiss(r, len(t), 120, 700) * fall(t, .018)) * soft(t / .014) * gate(t, -1, sec, down=.7)
def upright(r, f, hard, sec=1.7):                                           # a warm bass, with enough overtones for a phone to hear it
    t = clock(sec); wob = 1 + .010 * fall(t, .03); ph = 2 * np.pi * np.cumsum(f * wob) / SR
    x = sum(np.sin(m * ph + .3 * m) * v * fall(t, d) for m, v, d in [(1, 1, .62), (2, .75, .5), (3, .55, .36), (4, .36, .26), (5, .20, .18), (6, .10, .12)])
    return hard * (np.tanh(.9 * x) + .05 * hiss(r, len(t), 150, 900) * fall(t, .012)) * soft(t / .010) * gate(t, -1, sec, down=.35)
def pencil(r, sec, fast):                                                   # one stroke on paper
    t = clock(sec); v = np.sin(np.pi * (t / sec) ** r.uniform(.55, .9)) ** 1.2; grain = np.clip(1 + .5 * hiss(r, len(t), 25, 170), .1, 3)
    return fast * v * grain * (hiss(r, len(t), 700, 2400) + .28 * hiss(r, len(t), 2400, 6500) * v + .5 * hiss(r, len(t), 220, 600))
def pat(r, hard):                                                           # fingertips on a sketchbook
    t = clock(.22); f = r.uniform(118, 130); return hard * (np.sin(2 * np.pi * np.cumsum(f * (1 + .7 * fall(t, .018))) / SR) * fall(t, .05) + .5 * tones(t, [(265, 1, .03)]) + .12 * hiss(r, len(t), 300, 1400) * fall(t, .012)) * soft(t / .004)

def play_string(r, x):
    last = -1
    for bar, name in enumerate(SONG):
        notes = CHORDS[name].split()[1:]; part = 0 if bar < 4 else 1 if bar < 12 else 2 if bar < 20 else 3 if bar < 24 else 4 if bar < 32 else 5
        if part == 3 or bar == 35:                                          # let one slow chord ring
            for i, n in enumerate(notes): put(x, when(bar, 0) + .05 * i + late(r, .01), string(r, note(n), .42 - .04 * i, 3.9))
            if part == 3: put(x, when(bar, 2.5) + late(r), string(r, note(notes[2]), .3))
            continue
        i = int(r.integers(4)); i = (i + 1) % 4 if i == last else i; last = i; w = PICKS[i].split()
        for j, (beat, s) in enumerate(zip(map(float, w[::2]), map(int, w[1::2]))):
            if part == 4 and j in (2, 4) or part in (0, 5) and j == 4: continue        # leave room
            v = (.62 if beat == 0 else .44) * (.8 if part in (2, 4) else 1) * r.uniform(.85, 1.08); put(x, when(bar, beat) + late(r, .006), string(r, note(notes[s]), v))
        if part == 0: put(x, when(bar, 0) + late(r), string(r, note(CHORDS[name].split()[0]), .5, 3.4))
def play_lead(r, x):
    for bar, beat, n in LEAD: put(x, when(bar, beat) + late(r, .012), string(r, note(n) , .80 * r.uniform(.9, 1.05), 2.4, .85))
def play_kalimba(r, x):
    for bar, beat, n in KALIMBA:
        v = (.62 if 4 <= bar < 12 else .42) * r.uniform(.84, 1.06) * (1.08 if beat in (0, 2) else .95); put(x, when(bar, beat) + late(r, .004), kalimba(r, note(n), v))
def play_keys(r, x):
    for bar, beat, n in KEYS: put(x, when(bar, beat) + late(r, .008), felt(r, note(n), .62 * r.uniform(.9, 1.05)))
    for bar in [*range(12, 24), 28, 30, 31, 34]:                              # quiet chords underneath
        for i, n in enumerate(CHORDS[SONG[bar]].split()[2:4]): put(x, when(bar, 0 if bar > 19 else 1) + .02 * i + late(r, .015), felt(r, note(n), .24, 3.0))
def play_bass(r, x):
    for bar, name in enumerate(SONG):
        if bar < 4: continue
        f = note(CHORDS[name].split()[0]); put(x, when(bar, 0) + late(r, .004, .006), upright(r, f, .62, 2.4 if 20 <= bar < 24 or bar > 31 else 1.7))
        if 20 <= bar < 24 or bar > 31: continue
        up = f * 1.5 if f < 100 else f                                       # then the fifth, or the same note again
        if bar % 4 != 3: put(x, when(bar, 2.5 if bar % 2 else 2) + late(r, .004, .006), upright(r, up, .42 * r.uniform(.9, 1.1), 1.1))
        else: put(x, when(bar, 2) + late(r, .004, .006), upright(r, up, .42, .9)); put(x, when(bar, 3.5) + late(r, .004, .006), upright(r, f * 2 ** (2 / 12), .30, .5))
def play_pencil(r, x):
    for bar in range(BARS):
        if bar < 2 or 20 <= bar < 24 or bar > 33: continue
        full = 4 <= bar < 20 or 24 <= bar < 32
        for beat in (1, 3): put(x, when(bar, beat) - .035 + late(r), pencil(r, r.uniform(.15, .20), .50 * r.uniform(.85, 1.1)))
        for beat in (.5, 1.5, 2.5, 3.5):
            if full and r.random() < .62: put(x, when(bar, beat) - .02 + late(r), pencil(r, r.uniform(.06, .10), .26 * r.uniform(.7, 1.1)))
        if full:
            put(x, when(bar, 0) + late(r), pat(r, .62))
            if r.random() < .6: put(x, when(bar, 2.5) + late(r), pat(r, .38))
        if bar in (11, 19, 31):                                             # a quick scribble leads to the next part
            for j in range(5): put(x, when(bar, 3) + j * .105 + late(r, 0, .006), pencil(r, .10, .16 + .05 * j))

PARTS = dict(string=(play_string, .74, -.28, .24), lead=(play_lead, .60, -.12, .26), kalimba=(play_kalimba, 1.05, .30, .34), keys=(play_keys, .85, .10, .32), bass=(play_bass, 1.25, 0, .05), pencil=(play_pencil, .42, .22, .14))   # who, how loud, left to right, how much room
def body(x):                                                                # the wooden box behind the string
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9; h = 1 + sum(v / (1 + 1j * q * (f / c - c / f)) for c, q, v in [(108, 5, .5), (212, 6, .8), (405, 5, .45), (640, 4, .25)])
    return np.fft.irfft(np.fft.rfft(x) * h / (1 + (90 / f) ** 4) ** .5 / (1 + (f / 5200) ** 4) ** .5, len(x))
def part(name):
    play, loud, side, wet = PARTS[name]; r = np.random.default_rng(zlib.crc32(name.encode())); x = np.zeros(LONG); play(r, x)
    if name in ('string', 'lead'): x = body(x)
    if name == 'pencil': x = band(x, 90, 5200, 1)
    room = np.random.default_rng(7); a = (side + 1) * np.pi / 4; dry = [np.cos(a), np.sin(a)]
    return loud * np.stack([d * 1.414 * x + wet * ring(x, tail(room, 1.5, 260, 3400)) for d in dry], 1)
def tune(run):
    x = sum(run(part, PARTS)); t = np.arange(LONG) / SR; turn = lambda k, cents: cents / 1731 * LONG / (2 * np.pi * k) * np.sin(2 * np.pi * k * t / t[-1])
    where = np.arange(LONG) + turn(61, 2.6) + turn(23, 1.6) + turn(487, .6)     # an old tape, wavering by a few hundredths of a semitone
    x = np.stack([map_coordinates(c, [where], order=3, mode='grid-wrap') for c in x.T], 1)
    x = np.stack([band(c, 38, 8500, 1) for c in x.T], 1); x *= .16 / np.sqrt((x ** 2).mean()); x = np.tanh(x * 1.1) / 1.1       # tape rounds off the peaks
    return x


# ==================== THE COFFEE SHOP ====================
BED = 58                                                                    # not a neat share of the tune's length, so the two never line up the same way
def talker(r, n):                                                           # somebody far away. Vowel-ish shapes in a random order, so there are no words to hear
    f0 = np.zeros(n); on = np.zeros(n); mouth = [np.full(n, 500.), np.full(n, 1300.)]; low = r.choice([r.uniform(100, 135), r.uniform(175, 225)]); at = r.uniform(0, 5); stop = n / SR - 1
    while at < stop:
        words = int(r.integers(2, 9)); base = low * r.uniform(.92, 1.12)
        for w in range(words):
            d = r.uniform(.13, .30); i, j = round(at * SR), min(n, round((at + d) * SR))
            if at + d >= stop: break
            k = np.linspace(0, 1, j - i); on[i:j] = r.uniform(.4, 1) * np.sin(np.pi * k) ** .8; f0[i:j] = base * (1.10 - .16 * w / words + r.uniform(-.09, .09) + .08 * np.sin(np.pi * k) * r.uniform(-1, 1.5))
            mouth[0][i:j] = r.uniform(330, 680); mouth[1][i:j] = r.uniform(850, 1700); at += d * r.uniform(1., 1.25)
        at += r.uniform(.5, 4.)
    f0[f0 == 0] = low; ease = lambda v: band(v, 0, 9, 1); ph = 2 * np.pi * np.cumsum(ease(f0)) / SR; a, b = ease(mouth[0]), ease(mouth[1]); f = ph[-1] / 2 / np.pi / (n / SR)
    x = sum(np.sin(m * ph + m) / m ** .9 * (.15 + np.exp(-((m * f - a) / 150) ** 2) + .4 * np.exp(-((m * f - b) / 220) ** 2)) for m in range(1, 13))
    return (x + .10 * hiss(r, n, 500, 1500)) * np.clip(ease(on), 0, 1)
def talkers(seed): r = np.random.default_rng(seed); n = BED * SR; return r.uniform(.5, 1) * np.roll(talker(r, n), int(r.integers(n)))
def cup(r, hard):                                                           # a cup finds its saucer: two or three small knocks
    x = np.zeros(round(.9 * SR)); f = r.uniform(1450, 1900); at = 0
    for i in range(int(r.integers(2, 4))):
        t = clock(.4); put(x, at, hard * .6 ** i * (tones(t, [(f, 1, .045), (f * 1.53, .5, .035), (f * 2.27, .16, .02), (310, .7, .02)])) * soft(t / .002)); at += r.uniform(.05, .13)
    return x
def spoon(r, hard):                                                         # stirring: light, uneven taps on the inside of a cup
    x = np.zeros(round(2.6 * SR)); at = .02; f = r.uniform(2050, 2300)
    for i in range(int(r.integers(5, 8))):
        t = clock(.35); put(x, at, hard * r.uniform(.3, 1) * tones(t, [(f * r.uniform(.99, 1.01), 1, .05), (f * 1.71, .3, .025), (f * .52, .4, .03)]) * soft(t / .002)); at += r.uniform(.2, .36)
    return x
def steam(r, hard, sec): t = clock(sec); return hard * hiss(r, len(t), 900, 3200, 1) * gate(t, 0, sec, .35, sec * .55) * (1 + .2 * hiss(r, len(t), 4, 14))
def creak(r, hard):                                                         # wood taking someone's weight: little slips that slow down
    x = np.zeros(round(.8 * SR)); at = .02; gap = .012
    while at < .6: t = clock(.05); put(x, at, hard * hump(np.array([at]), 0, .62)[0] * tones(t, [(290, 1, .012), (520, .7, .009), (910, .3, .006)]) * soft(t / .001)); at += gap * r.uniform(.8, 1.2); gap *= 1.035
    return x
def room(run):
    r = np.random.default_rng(58); n = BED * SR
    x = .60 * hiss(r, n, 90, 380, 1) * (1 + .15 * drift(r, n)) + .16 * hiss(r, n, 400, 1500, 1) * (1 + .2 * drift(r, n))
    talk = sum(run(talkers, range(200, 213))); talk = band(talk, 170, 900, 1); far = .62 * talk / talk.std() * (1 + .3 * drift(r, n)); near = np.zeros(n)
    for at, y in [(3.7, cup(r, .9)), (12.9, spoon(r, .42)), (19.2, cup(r, .5)), (24.6, creak(r, .7)), (31.1, steam(r, .16, 2.4)), (38.3, cup(r, .7)), (39.6, cup(r, .35)), (47.9, spoon(r, .28)), (53.4, cup(r, .55))]: put(near, at, y)
    h = tail(r, 1.4, 200, 3000); return band(x + .45 * far + .75 * ring(far, h) + 1.5 * near + 1.3 * ring(near, h), 70, 4500)[:, None]


if __name__ == '__main__':
    want = sys.argv[1:] or ['tune', 'room']
    with ProcessPoolExecutor(5) as pool:
        run = lambda f, a: list(pool.map(f, a))
        for name, make, lufs, kbps in [('tune', tune, -20, 64), ('room', room, -32, 48)]:
            if name not in want: continue
            x = make(run); x = x.mean(1, keepdims=True); file = HERE / f'{name}.m4a'; a, b = save(x, file, lufs, kbps)
            print(f'{name}: {file.stat().st_size / 1000:.0f} KB, seconds {len(x) / SR:.3f}, loopStart {a}, loopEnd {b}')
