import re
# mix.py — original score + sound effects synthesized with numpy, mixed under the voice.
#   python mix.py <story_dir>
# Reads <story>/voice/voice.wav and <story>/audio/cues.json (written by render.mjs), writes <story>/audio/mix.wav
# (+ music.wav / sfx.wav stems). No samples, no libraries beyond numpy + ffmpeg.
import sys, json, subprocess, pathlib
import numpy as np

SR = 48000
story = pathlib.Path(sys.argv[1])
ROOT = pathlib.Path(__file__).resolve().parents[2]
cues = json.load(open(story / 'audio' / 'cues.json', encoding='utf-8'))
DUR = cues['DUR']
N = int(DUR * SR)
rng = np.random.default_rng(7)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def save(p, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1) if x.ndim == 1 else x
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', str(p)], input=st.astype(np.float32).tobytes(), check=True)
def band(x, lo, hi):            # FFT band-pass with soft edges
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(X * m, len(x))
def env_ad(n, a, d):            # attack / exponential decay envelope (seconds)
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))
CUE_GAIN = 1.0                                  # per-cue gain ({..., gain: 2}) applied to everything that cue puts into sfx
def put(buf, t, x, g=1.0):
    i = int(t * SR); j = min(len(buf), i + len(x))
    if buf is globals().get('sfx'): g = g * CUE_GAIN
    if i < len(buf) and j > i: buf[i:j] += x[:j - i] * g

# ------------------------------------------------------------------ instruments
def pluck(freq, dur=1.2, bright=.5):            # Karplus-Strong: an oud-like string
    n = int(dur * SR); p = int(SR / freq)
    buf = rng.uniform(-1, 1, p) * 1.0; out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = .5 * (buf[i % p] + buf[(i + 1) % p]) * (.994 + bright * .004)
    return out * env_ad(n, .002, dur * .5)
def drum(kind='dum'):                            # frame drum: dum (low) / tek (slap)
    n = int(.4 * SR); t = np.arange(n) / SR
    if kind == 'dum': return np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 30)) * t) * env_ad(n, .001, .16) * .9
    return band(rng.standard_normal(n), 1500, 6000) * env_ad(n, .0005, .03) * .5 + np.sin(2 * np.pi * 330 * t) * env_ad(n, .001, .04) * .2
def pad(freq, dur, amp=.08):                     # soft drone: detuned saws, low-passed
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(((t * freq * d) % 1 * 2 - 1) for d in (1, 1.004, .997, 2.002))
    x = band(x, 40, 900) * amp
    fade = np.minimum(1, np.minimum(t / .8, (dur - t) / .8)); return x * fade

# ------------------------------------------------------------------ score
# A story picks its score with a cue {type: 'score', name: ...}; default 'hicaz' (the İs Odası score).
SCORE = next((c.get('name') for c in cues['cues'] if c['type'] == 'score'), 'hicaz')
music = np.zeros(N)
if SCORE == 'cafe':
    # 'cafe': a light major-key bounce (C, 112 bpm) for stories set in everyday modern places.
    # Sections follow the whooshes: [0] intro ends, [1] explanation (soft pad, sparse plucks), [2] analogy (tick-tock),
    # the first 'rise' starts the finale (fuller, brighter).
    F = lambda n: 261.63 * 2 ** (n / 12)                    # semitones from C4
    beat = 60 / 112
    wh = sorted(c['t'] for c in cues['cues'] if c['type'] == 'whoosh')
    t_ex = wh[1] if len(wh) > 1 else DUR * .45
    t_an = wh[2] if len(wh) > 2 else DUR * .7
    t_fin = next((c['t'] for c in cues['cues'] if c['type'] == 'rise'), DUR * .85)
    prog = [(0, 4, 7), (-3, 0, 4), (-7, -3, 0), (-5, -1, 2)]          # C  Am  F  G
    bass = [-24, -27, -31, -29]
    t = 0.0
    while t < DUR - .4:
        b = int(round(t / beat)); bar = (b // 4) % 4; ch = prog[bar]
        sec = 'main' if t < t_ex else 'ex' if t < t_an else 'an' if t < t_fin else 'fin'
        if sec in ('main', 'fin'):
            if b % 2 == 0: put(music, t, pluck(F(bass[bar]), .9, .3), .5)
            if b % 2 == 1:
                for k, n in enumerate(ch): put(music, t + k * .012, pluck(F(n), .5, .8), .14)
            if b % 4 == 3 and sec == 'fin': put(music, t + beat / 2, pluck(F(ch[2] + 12), .4, .9), .12)
            put(music, t + beat / 2, band(rng.standard_normal(int(.06 * SR)), 4000, 10000) * env_ad(int(.06 * SR), .001, .015), .08)   # a soft brush
        elif sec == 'ex':
            if b % 4 == 0: put(music, t, pluck(F(ch[0] + 12), 1.6, .2), .16)
        else:
            put(music, t, band(rng.standard_normal(int(.03 * SR)), 2500, 7000) * env_ad(int(.03 * SR), .0005, .008), .18 if b % 2 else .12)  # tick-tock
            if b % 4 == 0: put(music, t, pluck(F(bass[bar] + 12), .6, .4), .3)
        t += beat
    put(music, t_ex, pad(F(-12), t_an - t_ex + .3, .05))
    for n in (0, 4, 7, 12): put(music, DUR - 1.3, pluck(F(n), 1.3, .4), .22)
elif SCORE == 'file':
    pass                                         # built below from 'musicfile' cues (a recorded track from ses-kutuphanesi/muzik)
else:
    HZ = {'D3': 146.8, 'Eb3': 155.6, 'F#3': 185.0, 'G3': 196.0, 'A3': 220.0, 'Bb3': 233.1, 'C4': 261.6, 'D4': 293.7, 'Eb4': 311.1, 'F#4': 370.0, 'A2': 110.0, 'D2': 73.4}
    beat = 60 / 100
    cut = next((c['t'] for c in cues['cues'] if c['type'] == 'cut'), DUR * .6)
    soot = sorted(c['t'] for c in cues['cues'] if c['type'] == 'whoosh')
    t_soot = soot[1] if len(soot) > 1 else cut + 3.6
    t_call = soot[2] if len(soot) > 2 else t_soot + 4.2
    motif = ['D4', 'Eb4', 'F#4', 'Eb4', 'D4', 'C4', 'Bb3', 'A3']
    t = 0.0; k = 0
    while t < DUR - .5:
        sec = 'hall' if t < cut else 'kitchen' if t < t_soot else 'soot' if t < t_call else 'call'
        b = int(round(t / beat))
        if sec != 'soot':
            if b % 2 == 0: put(music, t, pluck(HZ[motif[k % len(motif)]], 1.0, .6), .32 if sec != 'call' else .26); k += 1
            if sec == 'kitchen' and b % 2 == 1: put(music, t, pluck(HZ['A3'], .6, .8), .18)
        if b % 4 == 0: put(music, t, drum('dum'), .5 if sec != 'call' else .3)
        if b % 4 == 2 and sec != 'call': put(music, t, drum('tek'), .35)
        if sec == 'hall' and b % 4 == 3: put(music, t + beat / 2, drum('tek'), .25)
        t += beat
    put(music, 0, pad(HZ['D2'], cut + .3, .07))
    put(music, t_soot, pad(HZ['A2'] * .5, t_call - t_soot + .3, .1))
    put(music, t_call, pad(HZ['D3'], DUR - t_call, .06))
    # final resolve chord
    for f in ('D3', 'A3', 'D4', 'F#4'): put(music, DUR - 1.4, pluck(HZ[f], 1.4, .3), .3)



if SCORE == 'file':
    # {type:'musicfile', t, file, offset, dur, gain, fadein, fade, lp (low-pass Hz, for a muffled "behind the wall" version)}
    for c in cues['cues']:
        if c['type'] != 'musicfile': continue
        src = load(ROOT / 'ses-kutuphanesi' / c['file'])[int(c.get('offset', 0) * SR):]
        if 'lp' in c: src = band(src, 20, c['lp'])
        want = min(len(src), int(c['dur'] * SR)) if 'dur' in c else len(src)
        x = src[:want].copy()
        fi = int(c.get('fadein', 0) * SR); fo = int(c.get('fade', .08) * SR)
        if fi and len(x) > fi: x[:fi] *= np.linspace(0, 1, fi)
        if fo and len(x) > fo: x[-fo:] *= np.linspace(1, 0, fo)
        put(music, c['t'], x * c.get('gain', 1.0))

# ------------------------------------------------------------------ effects
DUCK_TYPES = {'creak', 'boing', 'stamp', 'kettle', 'crickets', 'trombone', 'scratch', 'crack', 'fanfare', 'rimshot'}
_duck = np.ones(N)
for c in cues['cues']:
    if c['type'] in DUCK_TYPES:
        a = int(c['t'] * SR); b = int((c['t'] + max(c.get('dur', .6), .6)) * SR)
        _duck[max(0, a - int(.08 * SR)):min(N, b)] = np.minimum(_duck[max(0, a - int(.08 * SR)):min(N, b)], .6)
_k = int(.12 * SR); _duck = np.convolve(_duck, np.ones(_k) / _k, mode='same')
music *= _duck
sfx = np.zeros(N)
def noise(d): return rng.standard_normal(int(round(d * SR)))
for c in cues['cues']:
    t0, ty, d = c['t'], c['type'], c.get('dur', 1.0)
    n = int(d * SR); CUE_GAIN = c.get('gain', 1.0)
    if ty == 'file':                           # a recorded effect from ses-kutuphanesi/: {file, gain, offset (s cut from its start), dur, loop, fade}
        src = load(ROOT / 'ses-kutuphanesi' / c['file'])
        off = int(c.get('offset', 0) * SR); src = src[off:]
        want = int(c['dur'] * SR) if 'dur' in c else len(src)
        if c.get('loop') and len(src) < want:
            xf = int(.25 * SR); out_ = src.copy()
            while len(out_) < want:
                k = min(xf, len(src), len(out_)); r = np.linspace(0, 1, k)
                out_[-k:] = out_[-k:] * (1 - r) + src[:k] * r; out_ = np.concatenate([out_, src[k:]])
            src = out_
        x = src[:want].copy(); fl = int(c.get('fade', .08) * SR)
        if fl and len(x) > fl: x[-fl:] *= np.linspace(1, 0, fl)
        fi = int(c.get('fadein', 0) * SR)
        if fi and len(x) > fi: x[:fi] *= np.linspace(0, 1, fi)
        put(sfx, t0, x, 1.0)
    elif ty == 'whoosh':
        x = noise(.45); tt = np.arange(len(x)) / SR
        x = band(x, 300, 3500) * np.sin(np.pi * tt / .45) ** 2; put(sfx, t0, x, .35)
    elif ty == 'rise':                           # the camera flies up with the smoke: air that swells, then stops dead
        x = noise(d); tt = np.arange(len(x)) / SR
        x = band(x, 250, 2600) * (tt / d) ** 1.7 * np.minimum(1, (d - tt) / .06); put(sfx, t0, x, .3)
    elif ty == 'lock':                           # a padlock snapping shut: a dry click, a low thunk, a short metal ring
        nb = int(.6 * SR); tt = np.arange(nb) / SR
        x = band(noise(.6), 1800, 8000)[:nb] * env_ad(nb, .0004, .01) * 1.3 + np.sin(2 * np.pi * 150 * tt) * env_ad(nb, .001, .045) * .9
        x += sum(np.sin(2 * np.pi * f * tt) * env_ad(nb, .0005, dc) * a for f, dc, a in [(860, .05, .8), (1730, .1, .6), (2950, .13, .45), (4410, .08, .3)])
        put(sfx, t0, x, .5)
    elif ty == 'shutters':
        for i in range(3):
            x = band(noise(.12), 500, 1800) * env_ad(int(.12 * SR), .001, .025); put(sfx, t0 + i * .13, x, .55)
    elif ty == 'wind':
        x = band(noise(d), 200, 1400); tt = np.arange(len(x)) / SR
        x *= (.55 + .45 * np.sin(2 * np.pi * .7 * tt)) * np.minimum(1, np.minimum(tt / .6, (d - tt) / .6)); put(sfx, t0, x, .16)
    elif ty == 'cut':
        put(sfx, t0, np.sin(2 * np.pi * 90 * np.arange(int(.3 * SR)) / SR) * env_ad(int(.3 * SR), .002, .08), .3)
    elif ty == 'simmer':
        x = band(noise(d), 2000, 8000) * .05
        for _ in range(int(d * 14)):
            tb = rng.uniform(0, d - .1); fb = rng.uniform(300, 750); nb = int(.06 * SR)
            b2 = np.sin(2 * np.pi * np.linspace(fb, fb * 1.6, nb) * np.arange(nb) / SR) * env_ad(nb, .002, .015)
            i = int(tb * SR); x[i:i + nb] += b2 * .25
        put(sfx, t0, x * np.minimum(1, np.arange(len(x)) / SR / .3), .55)
    elif ty == 'boom':
        nb = int(1.2 * SR); tt = np.arange(nb) / SR
        x = np.sin(2 * np.pi * (48 + 30 * np.exp(-tt * 8)) * tt) * env_ad(nb, .003, .35) + band(noise(1.2), 60, 400) * env_ad(nb, .002, .12) * .4
        put(sfx, t0, x, .6)
    elif ty == 'scrape':
        x = np.zeros(n)
        for i in range(int(d * 5)):
            ns = int(.14 * SR); s = band(noise(.14), 1800, 5000) * np.sin(np.pi * np.arange(ns) / ns)
            j = int(i / 5 * SR); x[j:j + ns] += s[:max(0, min(ns, n - j))]
        put(sfx, t0, x, .22)
    elif ty == 'stir':
        x = band(noise(d), 150, 900); tt = np.arange(len(x)) / SR
        x *= (.5 + .5 * np.sin(2 * np.pi * 1.1 * tt)) ** 2 * np.minimum(1, np.minimum(tt / .2, (d - tt) / .2)); put(sfx, t0, x, .3)
    elif ty == 'pen':
        x = np.zeros(n)
        for _ in range(int(d * 7)):
            ts = rng.uniform(0, d - .2); ns = int(rng.uniform(.08, .2) * SR)
            s = band(noise(ns / SR), 2500, 9000) * np.sin(np.pi * np.arange(ns) / ns) ** 2; j = int(ts * SR); x[j:j + ns] += s[:max(0, min(ns, n - j))]
        put(sfx, t0, x, .12)
    elif ty == 'shimmer':
        nb = int(2.2 * SR); tt = np.arange(nb) / SR
        x = sum(np.sin(2 * np.pi * f * tt) * env_ad(nb, .01 + i * .06, .9) for i, f in enumerate([1174.7, 1480, 1760, 2349.3])) / 4
        put(sfx, t0, x, .22)
    elif ty == 'creak':                          # a wooden chair creaking: a gritty, slowly bending squeak
        nb = int(d * SR); tt = np.arange(nb) / SR
        f = 380 + 160 * np.sin(np.pi * tt / d)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * 38 * tt) > 0) * np.sin(np.pi * tt / d)
        put(sfx, t0, band(x, 250, 3000), .2)
    elif ty == 'boing':                          # a spring: a wobbling pitch that settles
        nb = int(.7 * SR); tt = np.arange(nb) / SR; f0 = c.get('f', 180)
        f = f0 * (1 + .55 * np.exp(-tt * 5) * np.sin(2 * np.pi * 13 * tt))
        put(sfx, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(nb, .003, .25), .32)
    elif ty == 'shutter':                        # a phone camera click: two quick clicks
        for k, dt in enumerate((0, .07)):
            nb = int(.04 * SR); put(sfx, t0 + dt, band(noise(.04), 1500, 9000)[:nb] * env_ad(nb, .0005, .008), .45 - .15 * k)
    elif ty == 'stamp':                          # a rubber stamp: a low thump and a slap
        nb = int(.25 * SR); tt = np.arange(nb) / SR
        x = np.sin(2 * np.pi * (90 + 60 * np.exp(-tt * 30)) * tt) * env_ad(nb, .001, .05) + band(noise(.25), 600, 4000)[:nb] * env_ad(nb, .0005, .02) * .6
        put(sfx, t0, x, .5)
    elif ty == 'kettle':                         # a kettle whistle rising as his face goes red
        nb = int(d * SR); tt = np.arange(nb) / SR
        f = 1100 + 1300 * (tt / d) ** 1.4 + 18 * np.sin(2 * np.pi * 6 * tt)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + band(noise(d), 2000, 6000)[:nb] * .25
        put(sfx, t0, x * np.minimum(1, tt / (d * .6)) * np.minimum(1, (d - tt) / .12), .1)
    elif ty == 'crickets':                       # the silence joke
        for i in range(int(d * 3)):
            for j in range(3):
                nb = int(.018 * SR); tt = np.arange(nb) / SR
                put(sfx, t0 + i * .33 + j * .035, np.sin(2 * np.pi * 4600 * tt) * np.sin(np.pi * tt / .018), .1)
    elif ty == 'trombone':                       # "wah wah wah waaah": four falling notes, the last one wobbles
        notes = [(233.1, .22), (220.0, .22), (207.7, .22), (196.0, .7)]; at = t0
        for k, (f0, dn) in enumerate(notes):
            nb = int(dn * SR); tt = np.arange(nb) / SR
            f = f0 * (1 + (.03 * np.sin(2 * np.pi * 6 * tt) if k == 3 else 0))
            ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * h * ph) / h for h in range(1, 9))
            x = band(x, 120, 2200) * np.minimum(1, tt / .03) * np.minimum(1, (dn - tt) / .05) * (1 - .3 * k / 3)
            put(sfx, at, x, .22); at += dn
    elif ty == 'scratch':                        # a record scratch: noise swept up and back down
        nb = int(.38 * SR); tt = np.arange(nb) / SR; x = noise(.38)[:nb]
        out = np.zeros(nb); seg = int(.02 * SR)
        for i in range(0, nb - seg, seg):
            u = i / nb; fc = 600 + 2600 * np.sin(np.pi * u)
            out[i:i + seg] = band(x[i:i + seg + 1], fc * .7, fc * 1.4)[:seg]
        put(sfx, t0, out * np.sin(np.pi * tt / .38), .5)
    elif ty == 'whistle':                        # a cartoon slide whistle: a soft, breathy pitch glide (f0 -> f1)
        nb = int(d * SR); tt = np.arange(nb) / SR; f0, f1 = c.get('f0', 600), c.get('f1', 1200)
        f = f0 + (f1 - f0) * (tt / d) ** 1.3 + 9 * np.sin(2 * np.pi * 5.5 * tt)
        ph = np.cumsum(f) / SR
        x = np.sin(2 * np.pi * ph) * .8 + np.sin(4 * np.pi * ph) * .12 + band(noise(d), 1500, 5000)[:nb] * .06
        put(sfx, t0, x * np.minimum(1, tt / .08) * np.minimum(1, (d - tt) / .1), .16)
    elif ty == 'slide':                          # a phone scraping over wood
        nb = int(d * SR); tt = np.arange(nb) / SR
        x = band(noise(d), 500, 3000)[:nb] * (.55 + .45 * (np.sin(2 * np.pi * 17 * tt) > .2)) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .08)
        for k in range(int(d * 9)):                                         # the judder over the wood grain: little knocks
            j = int((k / 9 + rng.uniform(0, .04)) * SR); m = int(.03 * SR)
            if j + m < nb: x[j:j + m] += np.sin(2 * np.pi * rng.uniform(700, 1100) * np.arange(m) / SR) * np.exp(-np.arange(m) / (.005 * SR)) * .8
        put(sfx, t0, x, .3)
    elif ty == 'crack':                          # a phone screen cracking: a hard snap, crackle and glass tinkles
        nb = int(.6 * SR); tt = np.arange(nb) / SR
        x = band(noise(.6), 2000, 11000)[:nb] * env_ad(nb, .0003, .03)
        for _ in range(14):
            j = int(rng.uniform(.01, .35) * SR); m = int(.02 * SR)
            x[j:j + m] += band(noise(.02), 3000, 10000)[:max(0, min(m, nb - j))] * .5
        for _ in range(6):
            j = int(rng.uniform(.08, .45) * SR); m = min(int(.12 * SR), nb - j); ft = rng.uniform(3500, 7500)
            x[j:j + m] += np.sin(2 * np.pi * ft * np.arange(m) / SR) * np.exp(-np.arange(m) / (.02 * SR)) * .35
        put(sfx, t0, x, .45)
    elif ty == 'gasp':                           # a quick in-breath
        nb = int(.32 * SR); tt = np.arange(nb) / SR
        put(sfx, t0, band(noise(.32), 700, 2600)[:nb] * np.sin(np.pi * tt / .32) ** 1.5, .3)
    elif ty == 'fanfare':                        # a short brass stinger: C E G then a held C
        at = t0
        for k, (n, dn) in enumerate([(0, .1), (4, .1), (7, .1), (12, .7)]):
            f0 = 261.63 * 2 ** (n / 12); nb = int(dn * SR); tt = np.arange(nb) / SR
            ph = np.cumsum(f0 * (1 + .004 * np.sin(2 * np.pi * 5.5 * tt))) / SR
            x = sum(np.sin(2 * np.pi * h * ph) / h ** .9 for h in range(1, 10))
            x = band(x, 200, 4000) * np.minimum(1, tt / .015) * np.minimum(1, (dn - tt) / .04)
            put(sfx, at, x, .2); at += dn
    elif ty == 'rimshot':                        # ba-dum-tss
        for k, (f0, dt) in enumerate([(160, 0), (120, .14)]):
            nb = int(.18 * SR); tt = np.arange(nb) / SR
            put(sfx, t0 + dt, np.sin(2 * np.pi * f0 * tt * (1 + .4 * np.exp(-tt * 30))) * env_ad(nb, .001, .07), .5)
        nb = int(.9 * SR); put(sfx, t0 + .3, band(noise(.9), 5000, 14000)[:nb] * env_ad(nb, .001, .3), .35)
    elif ty == 'strain':                         # a comic strain: a low rising hum and a chair creak
        nb = int(.9 * SR); tt = np.arange(nb) / SR
        x = np.sin(2 * np.pi * np.cumsum(110 + 60 * tt / .9) / SR) * np.sin(np.pi * tt / .9) * .5
        x += band(noise(.9), 400, 1400)[:nb] * (np.sin(2 * np.pi * 9 * tt) > .6) * .25 * np.sin(np.pi * tt / .9)
        put(sfx, t0, x, .32)
    elif ty == 'rec':                            # a phone starting to record: two short beeps
        for i in range(2): nb = int(.07 * SR); put(sfx, t0 + i * .12, np.sin(2 * np.pi * 1320 * np.arange(nb) / SR) * env_ad(nb, .002, .03), .22)
    elif ty == 'pop':                            # a badge popping in
        nb = int(.15 * SR); tt = np.arange(nb) / SR
        put(sfx, t0, np.sin(2 * np.pi * np.cumsum(380 + 900 * tt / .15) / SR) * env_ad(nb, .002, .04), .35)
    elif ty == 'ding':
        nb = int(1.2 * SR); tt = np.arange(nb) / SR
        put(sfx, t0, sum(np.sin(2 * np.pi * f * tt) * env_ad(nb, .002, .4) * a for f, a in [(1568, .7), (3136, .25), (4704, .1)]), .3)
    elif ty == 'buzz':                           # a gentle "wrong" buzzer
        nb = int(.45 * SR); tt = np.arange(nb) / SR
        x = np.sign(np.sin(2 * np.pi * 140 * tt)) * .4 + np.sign(np.sin(2 * np.pi * 147 * tt)) * .4
        put(sfx, t0, band(x, 100, 2500) * np.minimum(1, np.minimum(tt / .01, (.45 - tt) / .05)), .18)
    elif ty == 'thud':                           # a phone landing on a floor: soft knock and a small rattle
        nb = int(.5 * SR); tt = np.arange(nb) / SR
        x = np.sin(2 * np.pi * (120 + 80 * np.exp(-tt * 40)) * tt) * env_ad(nb, .001, .06) + band(noise(.5), 1500, 6000)[:nb] * env_ad(nb, .001, .02) * .5
        put(sfx, t0, x, .5); put(sfx, t0 + .09, x * .3, .4)
    elif ty == 'laugh':                          # a short "ha-ha-ha": vowel-shaped noise bursts
        for i in range(int(d * 5.5)):
            nb = int(.12 * SR); tt = np.arange(nb) / SR; f0 = 190 + 25 * np.sin(i)
            v = sum(np.sin(2 * np.pi * f0 * k * tt) / k for k in range(1, 8)) * .3 + rng.standard_normal(nb) * .25
            v = band(v, 300, 2400) * np.sin(np.pi * tt / .12) ** 2 * (1 - i / (d * 6.5))
            put(sfx, t0 + i * .18, v, .3)
    elif ty == 'cheer':                          # friends cheering: a crowd swell and a few claps
        x = band(noise(d), 400, 3000); tt = np.arange(len(x)) / SR
        x *= np.minimum(1, tt / .15) * np.exp(-tt / (d * .6)) * .5
        for _ in range(int(d * 9)):
            j = int(rng.uniform(0, d * .8) * SR); nb = int(.03 * SR)
            x[j:j + nb] += band(noise(.03), 800, 6000)[:max(0, min(nb, len(x) - j))] * np.exp(-np.arange(min(nb, len(x) - j)) / (.006 * SR))
        put(sfx, t0, x, .4)
    elif ty == 'heli':                           # a helicopter: rotor chop (blade passes ~17/s) over a turbine whine; fades in and out
        nb = int(d * SR); tt = np.arange(nb) / SR; x = np.zeros(nb); per = int(SR / 17)
        thump = band(noise(.05), 50, 400)[:int(.05 * SR)] * env_ad(int(.05 * SR), .002, .012)
        for j in range(0, nb - len(thump), per): x[j:j + len(thump)] += thump * (1 + .25 * rng.standard_normal())
        x += np.sin(2 * np.pi * 1850 * tt + 3 * np.sin(2 * np.pi * .4 * tt)) * .025 + band(noise(d), 300, 2500)[:nb] * .12
        put(sfx, t0, x * np.minimum(1, np.minimum(tt / (d * .35), (d - tt) / (d * .3))), .5)
    elif ty == 'snowsteps':                      # boots crunching through snow, about two steps a second
        for i in range(int(d * 2.1)):
            nb = int(.16 * SR); tt = np.arange(nb) / SR
            g = band(noise(.16), 1200, 7000)[:nb] * (rng.random(nb) < .25) * np.sin(np.pi * tt / .16) ** .7
            put(sfx, t0 + i / 2.1 + rng.uniform(-.03, .03), g + band(noise(.16), 150, 700)[:nb] * env_ad(nb, .005, .04) * .4, .5)
    elif ty == 'icepick':                        # a pick chipping ice: a bright, inharmonic clink and a spray of ice
        for i in range(max(1, int(d / .7))):
            nb = int(.35 * SR); tt = np.arange(nb) / SR
            x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / dd) for f, dd in ((2150, .09), (3340, .06), (5230, .04))) / 3
            x += band(noise(.35), 2500, 9000)[:nb] * env_ad(nb, .001, .05) * .6
            put(sfx, t0 + i * .7, x, .45)
    elif ty == 'goat':                           # a goat bleating: a nasal, shaking "meh-eh-eh"
        nb = int(.7 * SR); tt = np.arange(nb) / SR; f0 = 430 * (1 - .12 * tt)
        v = sum(np.sin(2 * np.pi * np.cumsum(f0 * k) / SR) / k for k in range(1, 9))
        v = band(v, 500, 3200) * (.6 + .4 * np.sin(2 * np.pi * 17 * tt)) * env_ad(nb, .04, .5)
        put(sfx, t0, v, .22)
    elif ty == 'bell':                           # a ship's bell rung three times: bright partials, long ring
        for i in range(3):
            nb = int(1.4 * SR); tt = np.arange(nb) / SR
            x = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / dd) for f, a, dd in ((880, 1, .9), (2310, .5, .4), (3520, .3, .25), (1320, .4, .6))) / 2
            put(sfx, t0 + i * .32, x, .35)
    elif ty == 'horn':                           # a steamship's horn: a deep, slightly beating chord
        nb = int(1.6 * SR); tt = np.arange(nb) / SR
        x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * .3 + np.sin(2 * np.pi * f * tt) for f in (110, 138.6, 111.2))
        x = band(x, 80, 1200) * np.minimum(1, tt / .12) * np.minimum(1, (1.6 - tt) / .3); put(sfx, t0, x, .16)
    elif ty == 'iceberg':                        # a hull meeting ice: a deep crunch, then a long grinding scrape
        nb = int(1.8 * SR); tt = np.arange(nb) / SR
        x = np.sin(2 * np.pi * (55 + 40 * np.exp(-tt * 9)) * tt) * env_ad(nb, .002, .3)
        x += band(noise(1.8), 150, 2500)[:nb] * (.6 + .4 * (np.sin(2 * np.pi * 23 * tt) > 0)) * np.minimum(1, tt / .05) * np.exp(-tt / .9) * .7
        put(sfx, t0, x, .6)
    elif ty == 'paper':                          # a page turned
        nb = int(.35 * SR); tt = np.arange(nb) / SR
        put(sfx, t0, band(noise(.35), 1500, 8000)[:nb] * np.sin(np.pi * tt / .35) ** 3 * (.6 + .4 * np.sin(2 * np.pi * 40 * tt)), .35)
    elif ty == 'signal':                         # a radio signal rising out of static: hiss, then a pure warbling tone that swells
        nb = int(d * SR); tt = np.arange(nb) / SR; k = np.clip(tt / max(.1, d * .5), 0, 1)
        x = band(noise(d), 500, 6000)[:nb] * (.5 - .3 * k) + np.sin(2 * np.pi * (880 + 25 * np.sin(2 * np.pi * 6 * tt)) * tt) * k * .5
        put(sfx, t0, x * np.minimum(1, np.minimum(tt / .1, (d - tt) / .25)), .35)
    elif ty == 'printer':                        # a line printer: rapid hammering bursts, one line at a time
        nb = int(d * SR); x = np.zeros(nb)
        for i in range(int(d * 7)):
            j = int(i / 7 * SR); m = int(.09 * SR); u = np.arange(m) / SR
            x[j:j + m] += (band(noise(.09), 800, 6000)[:m] * (np.sin(2 * np.pi * 180 * u) > .6) * np.sin(np.pi * u / .09))[:max(0, min(m, nb - j))]
        put(sfx, t0, x, .4)
    elif ty == 'ticks':                          # a clock ticking a little fast (time passing)
        for i in range(int(d * 4)):
            nb = int(.03 * SR); tt = np.arange(nb) / SR
            put(sfx, t0 + i / 4, np.sin(2 * np.pi * (2400 if i % 2 else 1900) * tt) * np.exp(-tt / .006), .5)
    elif ty == 'keys':                           # fast typing on a keyboard: irregular soft clicks
        R = np.random.default_rng(int(t0 * 100))
        n = int(d * 9)
        for i in range(n):
            nb = int(.025 * SR); tt = np.arange(nb) / SR
            x = band(noise(.025), 1500, 7000)[:nb] * np.exp(-tt / .004) + np.sin(2 * np.pi * 260 * tt) * np.exp(-tt / .006) * .4
            put(sfx, t0 + i / 9 + R.uniform(-.03, .03), x, .22 + R.uniform(0, .1))
    elif ty == 'ring':                           # a modern office phone ringing: two warbling bursts
        for i in range(2):
            nb = int(.38 * SR); tt = np.arange(nb) / SR
            x = np.sin(2 * np.pi * 1000 * tt) * (np.sin(2 * np.pi * 20 * tt) > 0) + np.sin(2 * np.pi * 1250 * tt) * (np.sin(2 * np.pi * 20 * tt) <= 0)
            put(sfx, t0 + i * .5, x * np.minimum(1, np.minimum(tt / .01, (.38 - tt) / .03)) * .5, .22)
    elif ty == 'glitch':                         # a digital glitch: stuttering bit-crushed noise and a dropping tone
        nb = int(d * SR); tt = np.arange(nb) / SR
        gate = (np.sin(2 * np.pi * 23 * tt + 3 * np.sin(2 * np.pi * 7 * tt)) > .2)
        x = band(noise(d), 300, 5000)[:nb] * gate * .6 + np.sign(np.sin(2 * np.pi * np.cumsum(900 - 600 * tt / d) / SR)) * gate * .25
        put(sfx, t0, x * np.minimum(1, np.minimum(tt / .01, (d - tt) / .05)), .3)
    elif ty == 'beepbeep':                       # an alien radio "bee-boo-bee"
        for i, f in enumerate((1200, 800, 1500)):
            nb = int(.12 * SR); tt = np.arange(nb) / SR
            put(sfx, t0 + i * .14, np.sin(2 * np.pi * f * tt + 4 * np.sin(2 * np.pi * 30 * tt)) * np.sin(np.pi * tt / .12), .3)
    elif ty == 'splash':                         # a big splash: a burst of white water and a falling spray
        nb = int(1.2 * SR); tt = np.arange(nb) / SR
        x = band(noise(1.2), 200, 6000)[:nb] * np.exp(-tt / .35) + band(noise(1.2), 40, 200)[:nb] * np.exp(-tt / .15) * .8
        put(sfx, t0, x, .6)
    elif ty == 'blow':                           # a whale's blow: a long, wet exhale through the blowhole
        nb = int(1.4 * SR); tt = np.arange(nb) / SR
        put(sfx, t0, band(noise(1.4), 150, 2500)[:nb] * np.minimum(1, tt / .08) * np.exp(-tt / .6), .5)
    elif ty == 'gulp':                           # a giant gulp: a deep, swallowing whump
        nb = int(.7 * SR); tt = np.arange(nb) / SR
        x = np.sin(2 * np.pi * (90 - 50 * tt) * tt) * env_ad(nb, .01, .3) + band(noise(.7), 60, 400)[:nb] * env_ad(nb, .01, .2) * .6
        put(sfx, t0, x, .7)
    elif ty == 'match':                          # a match struck: a scratch, a pop, a soft flare
        nb = int(.8 * SR); tt = np.arange(nb) / SR
        x = band(noise(.8), 1500, 7000)[:nb] * (tt < .12) * 1.0 + band(noise(.8), 300, 3000)[:nb] * (tt > .12) * np.exp(-(tt - .12) / .3) * .6
        put(sfx, t0, x, .45)
    elif ty == 'rumble':                         # something huge moving under the water
        nb = int(1.4 * SR); tt = np.arange(nb) / SR
        put(sfx, t0, band(noise(1.4), 25, 140)[:nb] * np.sin(np.pi * tt / 1.4), .9)
    elif ty == 'thunder':                        # a close lightning strike: a sharp crack, then a long rolling rumble
        nb = int(3.2 * SR); tt = np.arange(nb) / SR
        crack = band(noise(3.2), 1500, 9000)[:nb] * np.exp(-tt / .05) * 1.4
        roll = band(noise(3.2), 30, 260)[:nb] * (np.minimum(1, tt / .08) * np.exp(-tt / 1.1)) * (1 + .5 * np.sin(2 * np.pi * 3.1 * tt)) * 2.2
        put(sfx, t0, crack + roll, .75)
    elif ty == 'zap':                            # electricity through something: a 60 Hz buzz with crackles
        tt = np.arange(n) / SR
        x = np.sign(np.sin(2 * np.pi * 120 * tt)) * .25 + np.sin(2 * np.pi * 240 * tt) * .2
        x = band(x, 100, 3000) * (.7 + .3 * np.sin(2 * np.pi * 9 * tt))
        for _ in range(int(d * 18)):
            j = int(rng.uniform(0, max(.01, d - .03)) * SR); nb = int(.02 * SR)
            x[j:j + nb] += band(noise(.02), 2000, 9000)[:max(0, min(nb, n - j))] * .9
        x *= np.minimum(1, np.minimum(tt / .03, (d - tt) / .08)); put(sfx, t0, x, .32)
    elif ty == 'rain':                           # steady rain on a lawn and a roof
        tt = np.arange(n) / SR
        x = band(noise(d), 1200, 8000)[:n] * .5 + band(noise(d), 200, 900)[:n] * .25
        x *= np.minimum(1, np.minimum(tt / .25, (d - tt) / .25)); put(sfx, t0, x, .18)
    elif ty == 'heart':                          # a heartbeat: lub-dub, about 75 per minute
        tb = 0.0
        while tb < d:
            for off, f, a in [(0, 55, 1), (.16, 48, .7)]:
                nb = int(.14 * SR); tt = np.arange(nb) / SR
                put(sfx, t0 + tb + off, np.sin(2 * np.pi * f * tt) * env_ad(nb, .004, .05) * a, .7)
            tb += .8
    elif ty == 'lamps':
        x = band(noise(d), 80, 600) * .25
        for _ in range(int(d * 3)):
            j = int(rng.uniform(0, d - .05) * SR); x[j:j + 200] += rng.standard_normal(200) * .6 * np.exp(-np.arange(200) / 40)
        put(sfx, t0, x * np.minimum(1, np.arange(len(x)) / SR / .5), .06)

# ------------------------------------------------------------------ ambience: a continuous bed per place
# {type: 'amb', name, t, dur, gain}. Its own bus: ~17 dB under the voice ({type: 'amblevel', db}), dipped 30 % while the
# voice speaks, crossfaded 0.3 s at both ends so places blend. Beds: alpine, blizzard, lab, valley, flute, sea, duskSea, study, harbor, night, computer, space, office, mouth, underwater.
amb = np.zeros(N)
def bed(name, d):
    n = int(d * SR); tt = np.arange(n) / SR; ph = rng.uniform(0, 6.28, 4)
    if name in ('alpine', 'blizzard'):           # high-mountain wind: a body, a whistling howl that rises with the gusts, snow hiss
        fast = 1.0 if name == 'alpine' else 2.6
        gust = np.clip(.5 + .3 * np.sin(2 * np.pi * .11 * fast * tt + ph[0]) + .2 * np.sin(2 * np.pi * .29 * fast * tt + ph[1]), .1, 1)
        x = band(noise(d), 150, 1300)[:n] * gust * .5
        x += band(noise(d), 620, 760)[:n] * gust ** 2 * 1.6
        x += band(noise(d), 3000, 8000)[:n] * gust * .08 + band(noise(d), 30, 120)[:n] * .5
        if name == 'blizzard':                   # the glacier groaning and cracking under the time-lapse
            for k in range(int(d * .9)):
                j = int(rng.uniform(0, max(.01, d - 1)) * SR); m = int(.9 * SR); u = np.arange(m) / SR
                gr = np.sin(2 * np.pi * np.cumsum(70 - 25 * u) / SR) * band(noise(.9), 40, 300)[:m] * env_ad(m, .08, .35)
                x[j:j + m] += gr[:max(0, min(m, n - j))] * 2.2
            x *= 1.5
        return x
    if name == 'lab':                            # a lab: mains hum, air handling, a soft monitor beep, the scanner's whir
        x = sum(np.sin(2 * np.pi * 100 * k * tt) / k for k in range(1, 5)) * .12 + band(noise(d), 120, 1800)[:n] * .35
        x += np.sin(2 * np.pi * (240 + 15 * np.sin(2 * np.pi * 2.5 * tt)) * tt) * .05
        for k in range(int(d / 1.3)):
            j = int((.4 + k * 1.3) * SR); m = int(.08 * SR); u = np.arange(m) / SR
            x[j:j + m] += (np.sin(2 * np.pi * 1320 * u) * np.sin(np.pi * u / .08) * .35)[:max(0, min(m, n - j))]
        return x
    if name == 'valley':                         # a Copper Age camp: a crackling fire, birds, a light breeze
        x = band(noise(d), 80, 400)[:n] * (.7 + .3 * np.sin(2 * np.pi * 1.7 * tt)) * .45 + band(noise(d), 250, 1000)[:n] * .12
        for k in range(int(d * 22)):             # crackles
            j = int(rng.uniform(0, d) * SR); m = int(.012 * SR)
            x[j:j + m] += (rng.standard_normal(m) * np.exp(-np.arange(m) / (.002 * SR)) * rng.uniform(.3, 1.4))[:max(0, min(m, n - j))]
        for k in range(int(d * 1.2)):            # birds: little rising chirps in twos and threes
            t1 = rng.uniform(0, d - .5)
            for q in range(rng.integers(2, 4)):
                m = int(.09 * SR); u = np.arange(m) / SR; f = 3200 + 1600 * u / .09 + rng.uniform(-300, 300)
                c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u / .09) ** 2 * .18
                j = int((t1 + q * .13) * SR); x[j:j + m] += c[:max(0, min(m, n - j))]
        return x
    if name == 'flute':                          # a bone flute far off: a few breathy notes of an old pentatonic tune, with echo
        notes = [587.3, 698.5, 784.0, 698.5, 587.3, 523.3, 587.3, 880.0, 784.0, 587.3]
        x = np.zeros(n); tcur = .2; k = 0
        while tcur < d - .6:
            ln = [.9, .5, .7, 1.1][k % 4]; m = int(ln * SR); u = np.arange(m) / SR; f = notes[k % len(notes)]
            ph2 = 2 * np.pi * np.cumsum(f * (1 + .006 * np.sin(2 * np.pi * 5 * u))) / SR
            tone = (np.sin(ph2) + .18 * np.sin(2 * ph2)) * np.minimum(1, u / .08) * np.minimum(1, (ln - u) / .15)
            tone += band(noise(ln), 1200, 5000)[:m] * .12 * np.minimum(1, u / .05)
            j = int(tcur * SR); x[j:j + m] += tone[:max(0, min(m, n - j))]
            tcur += ln + .05; k += 1
        y = x.copy()
        for dl, g in ((.13, .4), (.29, .22), (.47, .12)): s0 = int(dl * SR); y[s0:] += x[:-s0] * g
        return y * .5
    if name in ('sea', 'duskSea'):              # open sea: slow swells breaking, wind over the water, the ship's engines deep below
        x = np.zeros(n)
        for k in range(int(d / 2.2) + 2):        # a wave every ~2.2 s: rising hiss that breaks and washes out
            m = int(2.6 * SR); u = np.arange(m) / SR; j = int((k * 2.2 + rng.uniform(-.4, .4)) * SR)
            w = band(noise(2.6), 200, 3000)[:m] * np.sin(np.pi * np.clip(u / 2.6, 0, 1)) ** 2 * (u / 2.6) ** .5
            if j < n: x[max(0, j):j + m] += w[max(0, -j):max(0, min(m, n - j))]
        x += band(noise(d), 300, 1100)[:n] * (.5 + .3 * np.sin(2 * np.pi * .13 * tt + ph[0])) * .35
        x += np.sin(2 * np.pi * 42 * tt) * .12 * (1 + .2 * np.sin(2 * np.pi * 1.5 * tt)) + band(noise(d), 30, 90)[:n] * .3
        return x
    if name == 'study':                          # a quiet room at night: a clock ticking, the lamp's soft hiss, rain on the window
        x = band(noise(d), 2500, 7000)[:n] * .025 + band(noise(d), 600, 3000)[:n] * .05
        for k in range(int(d) + 1):              # tick ... tock
            for hlf, f in ((0, 2600), (.5, 2000)):
                m = int(.03 * SR); u = np.arange(m) / SR; j = int((k + hlf + .1) * SR)
                x[j:j + m] += (np.sin(2 * np.pi * f * u) * np.exp(-u / .006) * .6)[:max(0, min(m, n - j))]
        for k in range(int(d * 14)):             # raindrops on the glass
            j = int(rng.uniform(0, d) * SR); m = int(.01 * SR)
            x[j:j + m] += (band(noise(.01), 2000, 6000)[:m] * np.exp(-np.arange(m) / (.002 * SR)) * rng.uniform(.1, .35))[:max(0, min(m, n - j))]
        return x
    if name == 'harbor':                         # a sunny harbor: water lapping on the pier, gulls, rigging creaking, a far bell
        x = band(noise(d), 200, 1500)[:n] * (.5 + .5 * np.sin(2 * np.pi * .5 * tt) ** 2) * .4
        for k in range(int(d * .9)):             # gull cries: falling squeals in twos
            t1 = rng.uniform(0, max(.1, d - 1))
            for q in range(2):
                m = int(.28 * SR); u = np.arange(m) / SR; f = 1700 - 700 * u / .28
                cry = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h for h in (1, 2, 3)) * np.sin(np.pi * u / .28) ** 1.5 * .14
                j = int((t1 + q * .33) * SR); x[j:j + m] += cry[:max(0, min(m, n - j))]
        for k in range(int(d * .5)):             # a rope creak
            m = int(.4 * SR); u = np.arange(m) / SR; j = int(rng.uniform(0, max(.1, d - .5)) * SR)
            x[j:j + m] += (band(noise(.4), 300, 1200)[:m] * (np.sin(2 * np.pi * 30 * u) > .3) * np.sin(np.pi * u / .4) * .3)[:max(0, min(m, n - j))]
        return x
    if name == 'night':                          # a summer night in the country: crickets chirping in pulses, a soft breeze
        x = band(noise(d), 200, 900)[:n] * .12
        for v, (f, rate) in enumerate(((4300, 3.1), (4700, 2.6), (3900, 3.6))):
            gate = (np.sin(2 * np.pi * rate * tt + ph[v]) > .2) * (np.sin(2 * np.pi * 30 * tt) > 0)
            x += np.sin(2 * np.pi * f * tt) * gate * (.25 + .1 * np.sin(2 * np.pi * .2 * tt + v)) * .5
        return x
    if name == 'computer':                       # a 1970s computer room: fans, a hum, tape reels whirring, relays clicking
        x = band(noise(d), 100, 3000)[:n] * .3 + sum(np.sin(2 * np.pi * 60 * k * tt) / k for k in range(1, 4)) * .08
        x += np.sin(2 * np.pi * (180 + 30 * np.sin(2 * np.pi * .7 * tt)) * tt) * .04
        for k in range(int(d * 3)):
            j = int(rng.uniform(0, d) * SR); m = int(.015 * SR)
            x[j:j + m] += (band(noise(.015), 1500, 6000)[:m] * np.exp(-np.arange(m) / (.003 * SR)) * .6)[:max(0, min(m, n - j))]
        return x
    if name == 'space':                          # deep space: a low drone with slow, shimmering overtones
        x = sum(np.sin(2 * np.pi * f * tt + ph[i % 4]) * a for i, (f, a) in enumerate(((55, .5), (82.4, .3), (110.3, .2), (164.8, .1))))
        x *= .7 + .3 * np.sin(2 * np.pi * .15 * tt); x += band(noise(d), 2000, 6000)[:n] * .04 * (1 + np.sin(2 * np.pi * .3 * tt))
        return x
    if name == 'office':                         # a modern office: air conditioning, soft keyboard taps
        x = band(noise(d), 80, 1200)[:n] * .25
        for k in range(int(d * 4)):
            j = int(rng.uniform(0, d) * SR); m = int(.02 * SR)
            x[j:j + m] += (band(noise(.02), 1000, 5000)[:m] * np.exp(-np.arange(m) / (.004 * SR)) * .35)[:max(0, min(m, n - j))]
        return x
    if name == 'mouth':                          # inside a whale's mouth: a muffled deep rumble, wet creaks, drips, a slow heartbeat-like throb
        x = band(noise(d), 30, 220)[:n] * (.7 + .3 * np.sin(2 * np.pi * .9 * tt)) * .8
        for k in range(int(d * 3)):
            j = int(rng.uniform(0, d) * SR); m = int(.05 * SR); u = np.arange(m) / SR
            x[j:j + m] += (np.sin(2 * np.pi * rng.uniform(700, 1400) * u * (1 - u * 6)) * np.exp(-u / .01) * .35)[:max(0, min(m, n - j))]
        return x
    if name == 'underwater':                     # under the sea: a muffled wash, bubbles rising
        x = band(noise(d), 40, 500)[:n] * .6
        for k in range(int(d * 12)):
            j = int(rng.uniform(0, d) * SR); m = int(.04 * SR); u = np.arange(m) / SR
            x[j:j + m] += (np.sin(2 * np.pi * np.cumsum(500 + 2500 * u / .04) / SR) * np.sin(np.pi * u / .04) * .25)[:max(0, min(m, n - j))]
        return x
    return np.zeros(n)
for c in cues['cues']:
    if c['type'] != 'amb': continue
    d = c.get('dur', 2.0); x = bed(c['name'], d); x = x / max(1e-6, np.sqrt(np.mean(x ** 2))) * c.get('gain', 1.0)   # every bed at the same loudness, then its gain
    tt = np.arange(len(x)) / SR; x *= np.clip(np.minimum(tt / .3, (d - tt) / .3), 0, 1)
    put(amb, c['t'], x)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
# ses öne çıksın (kalıcı, 4 Aralık 2026): hafif bir seviyeleyici. Kısık heceler ve fısıltı yukarı, bağıran yerler biraz aşağı
# (yaklaşık 2,5:1), sonra hafif bir parlaklık (2-5 kHz +2 dB). Tüm miks -14 LUFS'a çekildiği için ses, arka plana göre daha net duyulur.
_vw = int(.08 * SR); _ve0 = np.sqrt(np.convolve(voice ** 2, np.ones(_vw) / _vw, mode='same')) + 1e-6
_vr0 = np.sqrt(np.mean(voice[np.abs(voice) > 1e-4] ** 2)) if np.any(np.abs(voice) > 1e-4) else 1
_g = np.clip((_ve0 / _vr0) ** -0.6, .6, 3.0); _g[_ve0 < _vr0 * .02] = 1.0          # sessizliği (nefes, oda) yükseltme
_gs = int(.04 * SR); _g = np.convolve(_g, np.ones(_gs) / _gs, mode='same')
voice = voice * _g
_pres = band(voice, 2000, 5000) if 'band' in dir() else 0
voice = voice + .26 * _pres
win = int(.05 * SR); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(.25 * SR)) / int(.25 * SR), mode='same')
duck = 1 - .45 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
MUSIC_DB = next((c.get('db') for c in cues['cues'] if c['type'] == 'musiclevel'), -17)   # a story can lower its music
music *= (vr / rms(music)) * 10 ** (MUSIC_DB / 20)    # music ~17 dB under the voice by default (before ducking)
SFX_DB = next((c.get('db') for c in cues['cues'] if c['type'] == 'sfxlevel'), -16)   # a story can raise its effects
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (SFX_DB / 20)  # default: effects ~11 dB under in LUFS terms
SFX_DUCK = next((c.get('k') for c in cues['cues'] if c['type'] == 'sfxduck'), 0)   # a story can tuck its effects under the voice too
sfx *= 1 - SFX_DUCK * np.clip(active, 0, 1)
# ---- BED LIMITER (kalıcı kural): anlatıcı konuşurken müzik+efekt toplamı sesin belli bir seviye altında kalır.
# Konuşma sırasında bed, sesin O ANKİ seviyesinden en az SPEECH_GAP dB aşağıda (fısıltıda da); boşluklarda en fazla GAP_PEAK dB.
# Bir hikâye isterse cue(0,'bedgap',{speech:16, gap:-3}) ile değiştirebilir. Varsayılanı değiştirmeyin.
_bg = next((c for c in cues['cues'] if c['type'] == 'bedgap'), {})
SPEECH_GAP = _bg.get('speech', 14); GAP_PEAK = _bg.get('gap', 0)
music = music * duck
# müzik ayrı bir tavana da tabi: konuşurken sesin MUSIC_GAP dB altında, boşlukta 8 dB altında. Böylece efektlere yer kalır.
MUSIC_GAP = _bg.get('music', 20)
_mw = int(.05 * SR); _me = np.sqrt(np.convolve(music ** 2, np.ones(_mw) / _mw, mode='same')) + 1e-9
_t0 = np.clip(np.convolve((ve > .02).astype(float), np.ones(int(.3 * SR)) / int(.3 * SR), mode='same') * 1.5, 0, 1)
_mc = vr * 10 ** ((_t0 * -MUSIC_GAP + (1 - _t0) * -8) / 20)
_mg = np.minimum(1, _mc / _me); _k2 = int(.25 * SR); _mg = np.minimum(1, np.convolve(_mg, np.ones(_k2) / _k2, mode='same'))
music *= _mg
bed = music + sfx
bw = int(.03 * SR)
bed_env = np.sqrt(np.convolve(bed ** 2, np.ones(bw) / bw, mode='same')) + 1e-9
# konuşma: sesin KENDİ ortalamasına göre (fısıltı da konuşmadır), kısa duraklamalar da konuşma sayılır (0,6 sn tutma)
from numpy.lib.stride_tricks import sliding_window_view as _swv
_on = (ve > vr * 10 ** (-24 / 20)).astype(float)
_hold = int(.6 * SR); _on = np.pad(_on, (_hold // 2, _hold - _hold // 2), constant_values=0); _on = _swv(_on, _hold + 1).max(1)[:N]
talk = np.clip(np.convolve(_on, np.ones(int(.12 * SR)) / int(.12 * SR), mode='same'), 0, 1)
# tavan, sesin O ANKİ seviyesine göre: fısıltı kısıkken arka plan da onunla birlikte kısılır
_lw = int(.35 * SR); _loc = np.sqrt(np.convolve(voice ** 2, np.ones(_lw) / _lw, mode='same'))
_loc = np.pad(_loc, (_hold // 2, _hold - _hold // 2), mode='edge'); _loc = _swv(_loc, _hold + 1).max(1)[:N]   # tutma: kelime arası boşluklarda düşmesin
ref = np.clip(_loc, vr * 10 ** (-30 / 20), vr)
cap = talk * ref * 10 ** (-SPEECH_GAP / 20) + (1 - talk) * vr * 10 ** (GAP_PEAK / 20)
g = np.minimum(1, cap / bed_env)
# look-ahead min (gain drops a little before a loud hit) + smooth release
from numpy.lib.stride_tricks import sliding_window_view
la = int(.04 * SR); g = np.pad(g, (0, la), constant_values=1); g = sliding_window_view(g, la + 1).min(1)[:N]
rk = int(.12 * SR); g = np.convolve(g, np.ones(rk) / rk, mode='same')
g = np.minimum(g, 1)
music *= g; sfx *= g
duck = np.ones(N)                                  # already applied above
AMB_DB = next((c.get('db') for c in cues['cues'] if c['type'] == 'amblevel'), -17)   # ambience bed per place (see docs/SES.md)
if np.any(amb): amb *= (vr / rms(amb)) * 10 ** (AMB_DB / 20) * (1 - .3 * np.clip(active, 0, 1))
mix = voice + music * duck + sfx + amb
fade = np.ones(N); fl = int(.3 * SR); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'
save(out / 'music.wav', music); save(out / 'sfx.wav', sfx); save(out / 'amb.wav', amb)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
# loudness: YouTube Shorts standardı -14 LUFS, tepe -1 dB. Ölç, kazancı ver, limiter ile tepeleri tut.
_m = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(out / 'premix.wav'), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
_I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', _m)[-1])
for _try in range(3):
    _g = -14 - _I
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', f'volume={_g:.2f}dB,alimiter=limit=0.89:attack=2:release=50:level=false,aresample=48000', str(out / 'mix.wav')], check=True)
    _m2 = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(out / 'mix.wav'), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    _I2 = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', _m2)[-1])
    if abs(_I2 + 14) < .3: break
    _I -= (-14 - _I2)
print('OK mix.wav', round(DUR, 2), 's')
