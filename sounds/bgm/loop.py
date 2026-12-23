# Shared by make.py and prepare.py: measure loudness, save as .m4a, and find the exact loop points in the saved file.
import re, subprocess
from pathlib import Path
import numpy as np

SR, SPARE = 44100, .25      # the files carry this much extra at both ends, so padding added by a player never reaches the seam

def ff(*args, data=None): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *map(str, args)], input=data, capture_output=True, check=True)
def read(file, ch=2):                                                       # any sound file -> samples x channels
    return np.frombuffer(ff('-v', 'error', '-i', file, '-vn', '-f', 'f32le', '-ar', SR, '-ac', ch, '-').stdout, '<f4').reshape(-1, ch).astype(float)
def measure(x):                                                             # -> whole loudness (LUFS), true peak (dB)
    raw = np.asarray(x, '<f4').tobytes()
    out = ff('-f', 'f32le', '-ar', SR, '-ac', x.shape[1], '-i', '-', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-', data=raw).stderr.decode()
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', out)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', out)[1])

def save(x, file, lufs, kbps, top=-2.5, rate=SR):
    """x is one exact turn of the loop (samples x channels): its end already runs into its start. Returns loopStart, loopEnd in seconds"""
    x = x - x.mean(0); n, k = len(x), round(SPARE * SR); wrap = lambda y: np.concatenate([y[-k:], y, y[:k]])
    for _ in range(2): x = x * 10 ** ((lufs - measure(wrap(x))[0]) / 20)
    peak = measure(wrap(x))[1]
    if peak > top: x = x * 10 ** ((top - peak) / 20); print(f'  {Path(file).name}: {peak - top:.1f} dB quieter than asked, to keep its peaks under {top} dB')
    noise = np.random.default_rng(1).uniform(-.5, .5, (n + 2 * k, x.shape[1])); raw = (wrap(x) * 32767 + noise).round().astype('<i2').tobytes()
    aac = 'aac_at' if b'aac_at' in ff('-encoders').stdout else 'aac'         # Apple's encoder sounds better at these sizes
    ff('-v', 'error', '-y', '-f', 's16le', '-ar', SR, '-ac', x.shape[1], '-i', '-', '-ar', rate, '-c:a', aac, '-b:a', f'{kbps}k', '-map_metadata', '-1', '-fflags', '+bitexact', '-movflags', '+faststart', file, data=raw)
    y = read(file, x.shape[1]); gap = np.abs(y[n:n + 2 * k - 2000] - y[:2 * k - 2000]).max(1)      # squeezing changes the two ends a little differently:
    near = np.convolve(gap, np.ones(9) / 9, 'same'); a = round(.06 * SR); start = a + int(np.argmin(near[a:-a]))   # find the moment where they still meet
    return round(start / SR, 6), round((start + n) / SR, 6)
