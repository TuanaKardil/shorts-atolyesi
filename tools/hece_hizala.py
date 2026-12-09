# hece_hizala.py — word times from a voice file and its known script, matched syllable by syllable.
#   python tools/hece_hizala.py <voice.(wav|mp3)> <script.txt> <out.json>
# Better than hizala.py when a take has few or misleading pauses: instead of snapping punctuation to pauses
# only, it finds every syllable nucleus (a local peak of loudness) and lets dynamic programming give each word
# about as many peaks as it has syllables, while sentence and comma ends prefer to fall in a real pause.
# Output format is the same as kelime_saat.py / hizala.py. Check: the report lists words whose duration looks off.
import sys, json, re, subprocess
import numpy as np

src, script, out = sys.argv[1:4]
SR = 16000
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                 capture_output=True, check=True).stdout, np.float32)
hop = SR // 100
n = len(x) // hop
e = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
es = np.convolve(e, np.ones(5) / 5, 'same')
loud = np.percentile(es[es > 1e-5], 95)
th = np.percentile(es, 60) * .6
peaks = [i for i in range(4, n - 4) if es[i] > th and es[i] == es[i - 4:i + 5].max()]
quiet = es < loud * 10 ** (-35 / 20)

def gap_pause(a, b):          # longest quiet run (s) between frames a and b
    best = run = 0
    for q in quiet[a:b]:
        run = run + 1 if q else 0; best = max(best, run)
    return best / 100

def syllables(w):
    w = re.sub(r"[^a-zçğıöşü'-]", '', w.lower())
    total = 0
    for part in re.split(r'[-]', w):
        part = part.replace("'", '')
        if not part: continue
        if re.fullmatch(r'\d+', part): total += 2; continue
        g = re.findall(r'[aeiouyıöüâî]+', part)
        c = len(g)
        if part.endswith('e') and c > 1 and not part.endswith(('le', 'ee')): c -= 1
        if part.endswith('es') and c > 1 and not re.search(r'(ses|zes|ches|shes|ces|ges)$', part): c -= 1
        if part.endswith('ed') and c > 1 and not re.search(r'[td]ed$', part): c -= 1
        total += max(1, c)
    return total

words = open(script, encoding='utf-8').read().split()
syl = [syllables(w) for w in words]
end_kind = [2 if re.search(r'[.!?]["”]?$', w) else 1 if re.search(r'[,:;]["”]?$', w) else 0 for w in words]
W, M = len(words), len(peaks)
INF = 1e18
# cost[i][j]: first i words use first j peaks
cost = np.full((W + 1, M + 1), INF); back = np.zeros((W + 1, M + 1), int)
cost[0][0] = 0
for i in range(1, W + 1):
    s = syl[i - 1]; kmax = s + 3
    for j in range(0, M + 1):
        best, arg = INF, 0
        for k in range(0, min(kmax, j) + 1):
            c0 = cost[i - 1][j - k]
            if c0 >= INF: continue
            c = c0 + 1.2 * (k - s) ** 2 / max(s, 1) + (3 if k == 0 else 0)
            if j < M and j > 0:
                p = gap_pause(peaks[j - 1], peaks[j])
                ek = end_kind[i - 1]
                if ek == 2: c += 0 if p >= .18 else 4 if p < .06 else 1.5
                elif ek == 1: c += 0 if p >= .08 else 1.5
                elif p >= .15: c += 2.5
            if c < best: best, arg = c, k
        cost[i][j], back[i][j] = best, arg
# walk back
blocks = []; j = M
for i in range(W, 0, -1):
    k = back[i][j]; blocks.append((j - k, j)); j -= k
blocks.reverse()

def edge_left(f):   # walk left from a peak to where the voice starts
    while f > 0 and es[f - 1] > loud * .06 and not quiet[f - 1]: f -= 1
    return f
def edge_right(f):
    while f < n - 1 and es[f + 1] > loud * .06 and not quiet[f + 1]: f += 1
    return f

res = []
for (a, b), w in zip(blocks, words):
    if b > a:
        lo = edge_left(peaks[a]); hi = edge_right(peaks[b - 1])
        if a > 0: lo = max(lo, (peaks[a - 1] + peaks[a]) // 2)       # never reach back into the previous word's syllable
        if b < M: hi = min(hi, (peaks[b - 1] + peaks[b]) // 2)
        res.append([lo / 100, hi / 100])
    else: res.append(None)
# words without peaks share the space between neighbours
for i, r in enumerate(res):
    if r is None:
        lo = res[i - 1][1] if i and res[i - 1] else 0
        hi = next((q[0] for q in res[i + 1:] if q), lo + .2)
        res[i] = [lo, max(lo + .05, (lo + hi) / 2)]
# no overlaps; a word ends where the next starts if they touch
for i in range(W - 1):
    if res[i][1] > res[i + 1][0]: res[i][1] = res[i + 1][0] = (res[i][1] + res[i + 1][0]) / 2
out_words = [{'word': w, 'start': round(a, 3), 'end': round(b, 3)} for w, (a, b) in zip(words, res)]
json.dump({'words': out_words}, open(out, 'w'), indent=1, ensure_ascii=False)
dur = len(x) / SR
odd = [f"{o['word']}({o['end'] - o['start']:.2f}s)" for o, s in zip(out_words, syl) if (o['end'] - o['start']) / max(s, 1) < .07 or (o['end'] - o['start']) / max(s, 1) > .6]
print(f"OK {W} words, {M} syllable peaks for {sum(syl)} syllables, {dur:.2f} s, {W / dur:.2f} words/s")
if odd: print('check:', ', '.join(odd[:20]))
