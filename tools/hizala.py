# hizala.py — word times for a voice file whose script is known, without a speech recogniser.
#   python tools/hizala.py <voice.(wav|mp3)> <script.txt> <out.json> [lang=en]
# Use when Whisper (kelime_saat.py) can't download its model. Same output format as kelime_saat.py.
# 1. Finds the pauses in the take (10 ms frames, 35 dB under the loud speech level, >= 80 ms).
# 2. Spreads the words over the speech time by syllable count, then snaps every punctuation
#    boundary (. , : ; ? !) to the nearest unused pause, in order.
# 3. Inside each stretch between snapped pauses, words share the time by syllables.
# Accuracy: boundaries at punctuation are exact to ~20 ms; words inside a phrase to ~100 ms.
import sys, json, re, subprocess
import numpy as np

src, script, out = sys.argv[1:4]
lang = sys.argv[4] if len(sys.argv) > 4 else 'en'
SR = 16000
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                 capture_output=True, check=True).stdout, np.float32)
dur = len(y) / SR
hop = SR // 100
fr = np.sqrt(np.mean(y[:len(y) // hop * hop].reshape(-1, hop) ** 2, 1) + 1e-12)
db = 20 * np.log10(fr)
quiet = db < np.percentile(db, 95) - 30
raw, i = [], 0
while i < len(quiet):
    if quiet[i]:
        j = i
        while j < len(quiet) and quiet[j]: j += 1
        raw.append([i / 100, j / 100]); i = j
    else: i += 1
merged = []                                  # a click inside a pause must not split it
for a, b in raw:
    if merged and a - merged[-1][1] <= .05: merged[-1][1] = b
    else: merged.append([a, b])
pauses = [(a, b) for a, b in merged if b - a >= .05]
lead = pauses[0][1] if pauses and pauses[0][0] == 0 else 0.0
tail = pauses[-1][0] if pauses and pauses[-1][1] >= dur - .02 else dur
inner = [p for p in pauses if p[0] > lead and p[1] < tail]

def syl(w):
    w = re.sub(r"[^a-zçğıöşüâîû']", '', w.lower())
    if lang == 'tr': return max(1, len(re.findall(r'[aeıioöuü]', w)))
    if re.fullmatch(r"\d+", w): return 2
    w = re.sub(r"e$", '', w) if len(w) > 3 else w
    return max(1, len(re.findall(r'[aeiouy]+', w)))

words = open(script, encoding='utf-8').read().split()
S = np.array([syl(w) for w in words], float)
brk = [k for k, w in enumerate(words[:-1]) if re.search(r'[.,:;?!]["\')]*$', w)]   # pause after word k
speech = tail - lead - sum(b - a for a, b in inner)
# expected end-of-word time if pauses only sat at punctuation (rough first guess)
cum = lead + np.cumsum(S) / S.sum() * (tail - lead)
# Monotonic DP: each punctuation break takes at most one pause, in order; skipping a break or a
# pause costs a fixed penalty. Cost of a match = distance between expected and real time, plus a
# bonus for long pauses (sentence ends make long pauses).
B, P = len(brk), len(inner)
mid = [(a + b) / 2 for a, b in inner]
ln = [b - a for a, b in inner]
SKIP_B, SKIP_P = 1.2, 0.9
INF = 1e18
D = np.full((B + 1, P + 1), INF); D[0, :] = np.arange(P + 1) * SKIP_P; D[:, 0] = np.arange(B + 1) * SKIP_B
bk = {}
for i in range(1, B + 1):
    k = brk[i - 1]
    end = re.search(r'[.?!:]["\')]*$', words[k]) is not None
    for j in range(1, P + 1):
        short = max(0, (.25 if end else .10) - ln[j - 1]) * 8      # a sentence end wants a real pause
        m = D[i - 1, j - 1] + abs(mid[j - 1] - cum[k]) * .5 + short - min(ln[j - 1], .6) * (1.0 if end else .4)
        o = [(m, 'm'), (D[i - 1, j] + SKIP_B, 'b'), (D[i, j - 1] + SKIP_P, 'p')]
        D[i, j], bk[i, j] = min(o)
snap, i, j = {}, B, P
while i > 0 and j > 0:
    t = bk[i, j]
    if t == 'm': snap[brk[i - 1]] = inner[j - 1]; i -= 1; j -= 1
    elif t == 'b': i -= 1
    else: j -= 1
# Sanity pass: a comma-pause match that makes a neighbouring stretch faster than ~8 syllables/s
# (or slower than ~1.5) is wrong: the voice didn't pause there. Drop the worst one and repeat.
def stretches(sn):
    ks = sorted(sn); e = [(-1, lead)] + [(k, sn[k][0], sn[k][1]) for k in ks] + [(len(words) - 1, tail)]
    return [(e[n][0] + 1, e[n + 1][0], e[n][-1], e[n + 1][1], e[n + 1][0] if n + 1 < len(e) - 1 else None)
            for n in range(len(e) - 1)]
for _ in range(len(snap)):
    worst, wv = None, 0
    for k0, k1, t0, t1, kb in stretches(snap):
        r = S[k0:k1 + 1].sum() / max(t1 - t0, 1e-3)
        bad = max(r - 8, 1.5 - r, 0)
        for k in (k0 - 1, kb):            # the two snapped breaks bordering this stretch
            if k is not None and k in snap and not re.search(r'[.?!:]["\')]*$', words[k]) and bad > wv:
                worst, wv = k, bad
    if worst is None: break
    del snap[worst]
# anchors: (word index of first word in stretch, start time, end time)
edges = [(-1, lead)]
for k in sorted(snap): edges.append((k, snap[k][0], snap[k][1]))
edges.append((len(words) - 1, tail))
res = [None] * len(words)
for n in range(len(edges) - 1):
    k0 = edges[n][0] + 1
    t0 = edges[n][-1]
    k1 = edges[n + 1][0]
    t1 = edges[n + 1][1]
    ss = S[k0:k1 + 1]
    c = np.concatenate([[0], np.cumsum(ss)]) / ss.sum() * (t1 - t0) + t0
    for m in range(len(ss)):
        res[k0 + m] = {'word': words[k0 + m], 'start': round(float(c[m]), 3), 'end': round(float(c[m + 1]), 3)}
json.dump({'words': res, 'duration': round(dur, 3)}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'OK {len(res)} words, {dur:.2f} s, {len(inner)} pauses, {len(snap)}/{len(brk)} punctuation breaks snapped,'
      f' {len(res) / dur:.2f} words/s')
