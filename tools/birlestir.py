# birlestir.py — insert a character's line into the narrator take, right after a given word.
#   python tools/birlestir.py <narrator> <narrator_words.json> <line> <after_word> <out.wav> [gap=.25] [gain_db=0]
# gain_db: the line's level relative to the narrator (e.g. -7 keeps a side character under the narrator)
# narrator_words.json comes from hizala.py (or kelime_saat.py) on the narrator take.
# The cut sits in the middle of the pause that follows <after_word> (first match, punctuation ignored).
# Both takes are trimmed of edge silence and matched in loudness (RMS of the speech) before joining.
import sys, json, re, subprocess
import numpy as np

nar, nw, line, after, out = sys.argv[1:6]
gap = float(sys.argv[6]) if len(sys.argv) > 6 else .25
gain_db = float(sys.argv[7]) if len(sys.argv) > 7 else 0.
SR = 24000
load = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                              capture_output=True, check=True).stdout, np.float32).copy()
a, b = load(nar), load(line)
W = json.load(open(nw, encoding='utf-8'))['words']
clean = lambda w: re.sub(r'[^\w]', '', w.lower())
k = next(i for i, w in enumerate(W) if clean(w['word']) == clean(after))
cut = int((W[k]['end'] + W[k + 1]['start']) / 2 * SR)

def trim(y, thr=-40):
    hop = SR // 100
    db = 20 * np.log10(np.sqrt(np.mean(y[:len(y) // hop * hop].reshape(-1, hop) ** 2, 1) + 1e-12))
    on = np.where(db > db.max() + thr)[0]
    return y[max(0, on[0] - 2) * hop:(on[-1] + 3) * hop]

def speech_rms(y):
    hop = SR // 100
    fr = np.sqrt(np.mean(y[:len(y) // hop * hop].reshape(-1, hop) ** 2, 1))
    return np.sqrt(np.mean(fr[fr > np.percentile(fr, 60)] ** 2))

b = trim(b)
b = b * (speech_rms(a) / speech_rms(b)) * 10 ** (gain_db / 20)
fade = int(.006 * SR); r = np.linspace(0, 1, fade)
b[:fade] *= r; b[-fade:] *= r[::-1]
z = np.zeros(int(gap * SR), np.float32)
y = np.concatenate([a[:cut], z, b.astype(np.float32), z, a[cut:]])
y = np.clip(y, -1, 1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', out],
               input=y.astype(np.float32).tobytes(), check=True)
print(f'OK line {len(b) / SR:.2f} s inserted at {cut / SR:.2f} s -> {len(y) / SR:.2f} s')
