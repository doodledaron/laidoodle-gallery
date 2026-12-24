# THE SOUNDS. Every sound in the gallery but one is made here from sine waves and noise: no samples, no borrowed tunes. The one recording is byebye.m4a.
# Needs Python with numpy, and ffmpeg.   Run:  python3 make.py   (all of them)   or   python3 make.py sip tap   (just those)
# It writes the .m4a files and sounds.json into this folder. To change a sound, change its function and run it again.
# House rule: soft and small. Pen, paper, pops, plucks.
import json, subprocess, sys, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

HERE, SR = Path(__file__).resolve().parent, 44100
SPARE = .25                 # loops carry this much extra at both ends, so padding added by a player never reaches the seam
SOUNDS = []                 # filled in by @sound below


# ---------- small tools ----------
def clock(sec): return np.arange(round(sec * SR)) / SR
def fall(t, sec): return np.exp(-t / sec)                                   # a natural dying away
def hump(t, a, b):                                                          # smooth rise and fall between a and b seconds
    k = np.clip((t - a) / (b - a), 0, 1); return np.sin(np.pi * k) ** 2
def gate(t, a, b, up=.05, down=.1):                                         # on from a to b, with soft shoulders
    f = lambda k: (lambda k: k * k * (3 - 2 * k))(np.clip(k, 0, 1)); return f((t - a) / up) * f((b - t) / down)
def sweep(freq): return 2 * np.pi * np.cumsum(freq) / SR                    # phase for a pitch that moves

def band(x, lo, hi, steep=2):                                               # keep what is between lo and hi Hz. Wraps round, so loops stay loops
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt((1 + (lo / f) ** (2 * steep)) * (1 + (f / hi) ** (2 * steep))), len(x))
def hiss(r, n, lo, hi, steep=2): x = band(r.standard_normal(n), lo, hi, steep); return x / x.std()

def ring(x, freq, q):                                                       # a hollow that rings at a moving pitch: a cup filling up
    out, a, b = np.zeros(len(x)), 0., 0.
    for i, (v, f) in enumerate(zip(x, 2 * np.sin(np.pi * freq / SR))): a += f * b; b += f * (v - a - b / q); out[i] = b
    return out

def put(x, at, y, wrap=False):                                              # lay y into x, starting at `at` seconds
    i = round(at * SR)
    if wrap: np.add.at(x, (i + np.arange(len(y))) % len(x), y); return
    y = y[:max(0, len(x) - i)]; x[i:i + len(y)] += y

def modes(t, parts): return sum(v * np.sin(2 * np.pi * f * t) * fall(t, d) for f, v, d in parts)   # wood, clay: a few tones that die away
def kalimba(f, sec, ring_for=.45):                                          # a thumb on a metal tongue
    t = clock(sec); k = ring_for * (440 / f) ** .5
    return modes(t, [(f, 1, k), (2 * f, .16, k * .5), (5.42 * f, .07, .035), (f * .5, .10, .05)]) * np.clip(t / .003, 0, 1) * gate(t, -1, sec, down=.12)
def string(f, sec, dull=1.7):                                               # a soft nylon string
    t = clock(sec); k = .9 * (220 / f) ** .5
    return modes(t, [(f * n, np.sin(n * .9) / n ** dull, k / n ** .7) for n in range(1, 9)]) * np.clip(t / .006, 0, 1) * gate(t, -1, sec, down=.3)
def bubble(r, f, size=1.):                                                  # one drop: a tone that slides up as it closes
    d = .004 + 9 / f; t = clock(d * 5); return size * np.sin(sweep(f * (1 + .10 * t / d))) * fall(t, d) * np.clip(t / .001, 0, 1)
def grains(r, sec, count, when, lo, hi, long=.004):                         # lots of tiny crackles. `when` gives 0..1 -> seconds
    x = np.zeros(round(sec * SR))
    for u in r.random(count):
        t = clock(long * r.uniform(1.5, 5)); put(x, min(sec, max(0, when(u))), r.standard_normal(len(t)) * fall(t, long * r.uniform(.3, 1)) * r.random() ** 2.5)
    return band(x, lo, hi)
def note(name):                                                             # 'F#4' -> Hz
    return 440 * 2 ** (({'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}[name[0]] + ('#' in name) - ('b' in name)) / 12 + int(name[-1]) - 4)
def air(x, r, sec, wet, lo=250, hi=3500):                                   # a small soft room around it. Wraps round
    t = clock(sec); tail = np.zeros(len(x)); tail[:len(t)] = r.standard_normal(len(t)) * fall(t, sec / 5) * np.clip(t / .012, 0, 1)
    tail = band(tail, lo, hi); return x + wet * np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(tail / np.sqrt((tail ** 2).sum())), len(x))


# ---------- how each one is listed ----------
def sound(name, when, volume, loud, takes=1, loop=False, kbps=56, delay=0):  # loud: how loud the file itself is (dB). volume: how loud to play it
    return lambda make: SOUNDS.append(dict(name=name, when=when, volume=volume, loud=loud, takes=takes, loop=loop, kbps=kbps, delay=delay, make=make))


# ---------- walking, pen, paper ----------
@sound('footstep', "each time a foot lands: when me.steps passes π/2 and 3π/2. Pick one at random, never the same twice running", .42, -26, takes=4)
def footstep(r, i):
    t = clock(.26); x = .55 * np.sin(sweep(r.uniform(150, 180) * (.6 + .4 * fall(t, .02)))) * fall(t, .028)
    x += .30 * hiss(r, len(t), 220, 1100) * fall(t, r.uniform(.016, .024))                        # heel
    a = r.uniform(.05, .075); x += .13 * hiss(r, len(t), 500, 2600) * hump(t, a, a + r.uniform(.08, .12))   # sole
    return x * np.clip(t / .004, 0, 1)

def pen(r, sec, strokes, wrap=False):                                       # strokes: [(start, length, how fast)]
    n = round(sec * SR); speed = np.zeros(n)
    for at, long, fast in strokes:
        k = clock(long) / long; put(speed, at, fast * np.sin(np.pi * k ** r.uniform(.8, 1.2)) ** .7, wrap)
    grain = np.clip(1 + .45 * hiss(r, n, 20, 160), .1, 3)                    # the tooth of the paper
    x = hiss(r, n, 900, 3200) * speed + .55 * hiss(r, n, 2800, 7500) * speed ** 2 + .35 * hiss(r, n, 250, 600) * speed   # faster is brighter. The last part is the table
    return x * grain
@sound('scribble', 'one stroke or tap of the pen, a doodler nearby, or a pen icon being drawn', .6, -27, takes=3)
def scribble(r, i):
    at, out = .01, []
    for _ in range((3, 5, 6)[i]): d = r.uniform(.085, .15); out.append((at, d, r.uniform(.6, 1))); at += d * r.uniform(.86, 1.05)
    return pen(r, at + .06, out)
@sound('scribble-loop', 'while your pen is moving on the paper. Fade in and out over 0.08 s, and let the volume follow how fast the pen goes', .5, -29, loop=True, kbps=40)
def scribble_loop(r, i):
    d = r.uniform(.09, .2, 26); gap = np.where(r.random(26) < .2, .06, 0); k = 4 / (d + gap).sum(); d, gap = d * k, gap * k
    return pen(r, 4, list(zip(np.cumsum(d + gap) - d - gap, d * .98, r.uniform(.5, 1, 26))), wrap=True)

@sound('pop', 'a button or speech bubble appears', .5, -24, takes=2)
def pop(r, i):
    t = clock(.13); f = (430, 540)[i]
    return np.sin(sweep(f * (1 + .9 * (1 - fall(t, .02))))) * fall(t, .022) * np.clip(t / .003, 0, 1) + .10 * hiss(r, len(t), 1500, 5000) * fall(t, .007) * np.clip(t / .001, 0, 1)
@sound('rustle', 'the drinks menu opens or shuts, a picture leaves the wall, the next picture slides in', .55, -27, takes=2)
def rustle(r, i):
    sec = (.42, .58)[i]; t = clock(sec); a, b = (.10, .30) if i else (.14, .34)
    x = grains(r, sec, 150, lambda u: sec * (.08 + .72 * u ** 1.2), 1100, 6500) * 1.6
    return (x / x.std() + .5 * hiss(r, len(t), 900, 4500)) * (hump(t, 0, a * 2.4) + .7 * hump(t, b - .08, sec))
@sound('picture-back', 'a picture lands back on the wall (closer.js close: it takes 0.3 s)', .6, -25, delay=.2)
def picture_back(r, i):
    t = clock(.42); x = .10 * hiss(r, len(t), 700, 3500) * hump(t, 0, .15); s = np.zeros(len(t))
    k = clock(.28); put(s, .12, (modes(k, [(190, .6, .035), (430, .55, .024), (870, .22, .012)]) + .10 * hiss(r, len(k), 300, 1500) * fall(k, .018)) * np.clip(k / .004, 0, 1)); return x + s
@sound('tap', 'any small button: back, undo, picking a pen, choosing a drink', .48, -26)
def tap(r, i):
    t = clock(.1); return (modes(t, [(640, 1, .014), (1510, .4, .008), (2730, .15, .004)]) + .08 * hiss(r, len(t), 800, 4000) * fall(t, .003)) * np.clip(t / .0015, 0, 1)


# ---------- plucks and voices ----------
@sound('step-in', 'once, on "step in", as the room opens', .75, -23, kbps=64)
def step_in(r, i):
    x = np.zeros(round(2.3 * SR))
    for at, n, v in [(0, 'A4', .8), (.17, 'E5', .7), (.36, 'D5', .6), (.62, 'F#5', .75)]: put(x, .005 + at, v * kalimba(note(n), 1.5))
    put(x, .005, .5 * string(note('D3'), 1.9)); return air(x, r, .5, .16)
@sound('done', 'your drawing is finished, or hung on a stand', .65, -23, kbps=64)
def done(r, i):
    x = np.zeros(round(1.2 * SR)); put(x, .005, .7 * kalimba(note('B4'), .9)); put(x, .125, .8 * kalimba(note('E5'), 1.0)); put(x, .005, .3 * string(note('E3'), 1.)); return air(x, r, .4, .14)

VOWELS = [(420, 950), (560, 1250), (470, 1600), (380, 800)]                 # oh, ah, eh, mm
def hum(r, i, f, glide):                                                    # a tiny voice with a plucked start
    long = (.115, .135, .10, .14)[i]; t = clock(long); a, b = VOWELS[i]; ph = sweep(f * (1 + glide * (t / long - .4)))
    x = sum(np.sin(n * ph) / n ** 1.1 * (.18 + np.exp(-((n * f - a) / 190) ** 2) + .45 * np.exp(-((n * f - b) / 260) ** 2)) for n in range(1, 11))
    return x * np.clip(t / .008, 0, 1) * (.45 + .55 * fall(t, .035)) * gate(t, -1, long, down=.05)
@sound('talk-blue', 'the lower voice: 3 to 6 while a bubble writes itself, 0.09 to 0.15 s apart, playbackRate 0.94 to 1.06', .4, -25, takes=4)
def talk_blue(r, i): return hum(r, i, (233, 262, 294, 220)[i], (.08, -.10, .12, -.06)[i])
@sound('talk-pink', 'the higher voice, same way', .36, -25, takes=4)
def talk_pink(r, i): return hum(r, i, (392, 440, 494, 370)[i], (.10, -.08, .12, -.08)[i])


# ---------- drinks ----------
def pour(r, t, a, b, low, high, thick):                                     # water into a cup, a to b seconds, its note climbing from low to high Hz
    k = np.clip((t - a) / (b - a), 0, 1); f = low * (high / low) ** k; on = gate(t, a, b, .12, .16)
    x = ring(hiss(r, len(t), 300, 5000) * on * (1 + .25 * hiss(r, len(t), 5, 25)), f, 5); x *= .5 / x.std(); drops = np.zeros(len(t))
    for at in r.uniform(a, b, int(thick * (b - a))): put(drops, at, bubble(r, low * (high / low) ** ((at - a) / (b - a)) * r.uniform(.55, 1.5), r.random() ** 2))
    return x + drops * on * .8 + .06 * hiss(r, len(t), 1500, 6000) * on
@sound('coffee', 'kopi: the moment it is ordered (stream runs 0.7 to 2.5 s)', .62, -25, kbps=56)
def coffee(r, i):
    t = clock(3.1); pump = sum(np.sin(2 * np.pi * 50 * n * t + n) / n for n in (2, 4, 6, 8, 11)) * (1 + .15 * np.sin(2 * np.pi * 12.5 * t))
    x = .22 * pump * gate(t, .1, 2.5, .25, .3) + .42 * hiss(r, len(t), 1700, 5500) * (gate(t, .02, .75, .10, .45) + .16 * gate(t, .5, 2.6, .2, .5))
    x += .30 * pour(r, t, .7, 2.45, 700, 1300, 70)
    for at, f in [(2.55, 760), (2.71, 900), (2.90, 690)]: put(x, at, bubble(r, f, .8))
    return x
@sound('teh-tarik', 'teh tarik: pulled from up high (stream runs 0.7 to 2.5 s after ordering)', .6, -25, delay=.6)
def teh_tarik(r, i):
    t = clock(2.5); x = pour(r, t, .05, 2.0, 620, 2100, 150) * (.8 + .2 * np.cos(3.4 * t))      # breathes with the arm
    for at, f in [(2.06, 1500), (2.17, 1900), (2.31, 1650)]: put(x, at, bubble(r, f, .8))
    return x
@sound('kombucha', 'kombucha: tap, pour, fizz (stream runs 0.7 to 2.5 s after ordering)', .6, -25, delay=.55)
def kombucha(r, i):
    t = clock(2.7); x = .8 * pour(r, t, .13, 1.7, 800, 2300, 110); k = clock(.1)
    put(x, .004, (modes(k, [(520, 1.1, .012), (1330, .5, .008)])) * np.clip(k / .002, 0, 1)); put(x, 1.74, .6 * modes(k, [(470, 1.1, .012), (1210, .4, .008)]) * np.clip(k / .002, 0, 1))
    f = grains(r, 2.7, 1500, lambda u: .35 + 2.3 * u ** 1.1, 2500, 8500, .0012); return x + .30 * f / f.std() * gate(t, .3, 2.69, .6, 1.0)
@sound('sip', 'you sip (the cup is at your mouth from about 0.4 s)', .75, -21, delay=.36, kbps=72)
def sip(r, i):                                                             # a proper slurp: air and tea pulled in, bubbling, climbing in pitch. Then a gulp. Bright enough for a phone speaker
    t = clock(1.25); k = np.clip(t / .74, 0, 1); pull = gate(t, 0, .76, .09, .07) * (.45 + .55 * k)
    burble = np.clip(.5 + .5 * np.sin(sweep(19 + 13 * k + 3 * hiss(r, len(t), 1, 6))) + .22 * hiss(r, len(t), 12, 40), .06, 1.25)
    low, high = (ring(hiss(r, len(t), 400, 6000), f, q) for f, q in ((760 + 780 * k ** 1.6, 5), (1900 + 1300 * k ** 1.6, 4)))
    x = (.24 * low / low.std() + .15 * high / high.std() + .05 * hiss(r, len(t), 2500, 6500)) * pull * burble
    for at in np.sort(r.uniform(.05, .72, 16)): put(x, at, bubble(r, r.uniform(700, 1500), .16 + .2 * r.random()))
    g = clock(.15); put(x, .90, .62 * np.sin(sweep(330 + 420 * (g / .15) ** 2)) * hump(g, 0, .15)); put(x, .885, .22 * hiss(r, len(g), 500, 1800) * fall(g, .012) * np.clip(g / .002, 0, 1)); return band(x, 180, 7000)
@sound('steam', 'the coffee machine lets off a little steam, now and then. Quieter the further away you are', .5, -33)
def steam(r, i):
    t = clock(1.9); swell = gate(t, .02, 1.85, .28, 1.1) * (1 + .12 * hiss(r, len(t), 3, 11)); x = (hiss(r, len(t), 900, 3800, 1) + .35 * hiss(r, len(t), 300, 900, 1)) * swell
    for at in (.0, .07): put(x, at, .5 * modes(clock(.06), [(640, .5, .010), (1500, .25, .006)]) * np.clip(clock(.06) / .002, 0, 1))
    return x
@sound('cup-down', 'a cup lands on wood: put down, or on the counter when it is ready', .55, -26, delay=.55)
def cup_down(r, i):
    x = np.zeros(round(.32 * SR)); t = clock(.24)
    for at, v in [(.002, 1), (.058, .35)]: put(x, at, v * (modes(t, [(230, .5, .022), (520, .55, .016), (1850, .20, .040), (3040, .10, .028), (4390, .03, .018)]) + .06 * hiss(r, len(t), 400, 2500) * fall(t, .006)) * np.clip(t / .002, 0, 1))
    return x


# ---------- loops: everything in them wraps round, so the end is the start ----------
def drift(r, n, turns=3): t = np.arange(n) / n; return sum(np.sin(2 * np.pi * (k * t + r.random())) / k for k in range(1, turns + 1)) / 1.8   # a slow wander that comes back
@sound('street', 'under the room sound: louder near the windows, almost nothing at the far wall', .5, -32, loop=True, kbps=40)
def street(r, i):
    n = 20 * SR; t = np.arange(n) / SR; x = .7 * hiss(r, n, 60, 260, 1) * (1 + .2 * drift(r, n))
    for at, long, v in [(1.5, 7, .9), (8.2, 6, .7), (15.6, 8, 1.)]:                               # cars go by
        k = clock(long); put(x, at, v * hump(k, 0, long) ** 1.5 * (hiss(r, len(k), 80, 420, 1) + .5 * hump(k, 0, long) * hiss(r, len(k), 300, 900, 1)), True)
    k = clock(6.5); near = 1 / (1 + ((k - 3.1) / .9) ** 2); f = 88 - 7 * np.tanh((k - 3.1) / .8) + 1.2 * np.sin(2 * np.pi * .7 * k); ph = sweep(f)   # one small scooter
    put(x, 5.4, 1.5 * near * gate(k, 0, 6.5, 1.5, 1.5) * (1 + .12 * hiss(r, len(k), 8, 30)) * sum(np.sin(m * ph + m * m) / m ** .8 / (1 + (m * 88 / 520) ** 4) for m in range(1, 13)), True)
    return band(x, 50, 900, 2)

# the music and the coffee-shop noise are made in bgm/make.py

# ---------- level, save, list ----------
# loops have nothing up high, so they are saved at half the sample rate: more of the bytes go where the sound is, and the two ends match better
def loudness(x, whole):                                                     # as the ear weighs it (A-weighting): the loudest 0.1 s, or all of a loop
    f = np.fft.rfftfreq(len(x), 1 / SR); g = f * f; w = 1.2589 * 12194 ** 2 * g * g / ((g + 20.6 ** 2) * np.sqrt((g + 107.7 ** 2) * (g + 737.9 ** 2)) * (g + 12194 ** 2) + 1e-9)
    p = np.fft.irfft(np.fft.rfft(x) * w, len(x)) ** 2; m = p.mean() if whole else np.convolve(p, np.ones(4410) / 4410).max(); return 10 * np.log10(m)

def seam(file, n):                                                          # squeezing changes the two ends a little differently: find the moment where they still meet
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(file), '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4')
    gap = np.abs(x[n:n + round(2 * SPARE * SR) - 2000] - x[:round(2 * SPARE * SR) - 2000]); near = np.convolve(gap, np.ones(9) / 9, 'same')
    a = round(.06 * SR); return round((a + int(np.argmin(near[a:-a]))) / SR, 6)

def build(s, take):
    name = s['name'] + (f'-{take + 1}' if s['takes'] > 1 else ''); r = np.random.default_rng(zlib.crc32(name.encode())); x = s['make'](r, take)
    if not s['loop']:
        x = band(np.pad(x, 4410), 45, 15000)[4410:-4410]; t = np.arange(len(x)) / SR; x = x * gate(t, 0, len(x) / SR, .002, .025)   # both ends reach silence
    x = x - (x.mean() if s['loop'] else 0); x = x * 10 ** ((s['loud'] - loudness(x, s['loop'])) / 20); top = np.abs(x).max()
    if top > .7: x *= .7 / top; print(f'  {name}: turned down {20 * np.log10(top / .7):.1f} dB to keep its peak under -3 dB')
    long = len(x) / SR
    if s['loop']: k = round(SPARE * SR); x = np.concatenate([x[-k:], x, x[:k]])
    raw = (x * 32767 + np.random.default_rng(1).uniform(-.5, .5, len(x))).round().astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(SR // 2 if s['loop'] else SR), '-c:a', AAC, '-b:a', f"{s['kbps']}k", '-map_metadata', '-1', '-fflags', '+bitexact', '-movflags', '+faststart', str(HERE / f'{name}.m4a')], input=raw, check=True)
    return f'{name}.m4a', round(long, 3), seam(HERE / f'{name}.m4a', len(x) - 2 * k) if s['loop'] else 0

if __name__ == '__main__':
    AAC = 'aac_at' if 'aac_at' in subprocess.run(['ffmpeg', '-hide_banner', '-encoders'], capture_output=True, text=True).stdout else 'aac'   # Apple's encoder sounds better at these sizes
    only = sys.argv[1:]; old = json.loads((HERE / 'sounds.json').read_text()) if only else {}; out = {}
    with ThreadPoolExecutor(3) as pool:
        jobs = {s['name']: [pool.submit(build, s, i) for i in range(s['takes'])] for s in SOUNDS if not only or s['name'] in only}
    for s in SOUNDS:
        if s['name'] not in jobs: out[s['name']] = old[s['name']]; continue
        made = [j.result() for j in jobs[s['name']]]; start = made[0][2]
        out[s['name']] = dict(files=[m[0] for m in made], seconds=[m[1] for m in made], volume=s['volume'], loop=s['loop'], **(dict(loopStart=start, loopEnd=round(start + made[0][1], 6)) if s['loop'] else {}), **(dict(delay=s['delay']) if s['delay'] else {}), when=s['when'])
    for k, v in json.loads((HERE / 'sounds.json').read_text()).items():      # keep the lines of the music in bgm/, and of the recorded voice
        if v['files'][0].startswith('bgm/') or k == 'byebye': out[k] = v
    (HERE / 'sounds.json').write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in out.items()) + '\n}\n')
    print(f'{sum(len(v["files"]) for v in out.values())} files, {sum(f.stat().st_size for f in HERE.glob("*.m4a")) / 1000:.0f} KB')
