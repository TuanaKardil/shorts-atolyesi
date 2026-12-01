# sahte_saat.py — placeholder word times and lip envelope from the script alone, until the real voice exists.
#   python tools/sahte_saat.py <script.txt> <words.json> <env.json> [syllables_per_s=6.3] [fps=30]
# Each word lasts (its Turkish syllables) / rate; pauses: sentence end .22 s, comma/colon .14 s, between words .03 s.
# Replace both files with kelime_saat.py + zarf.py output as soon as voice.wav is recorded: story.js re-aligns by itself.
import sys, json, re, math
src, out_w, out_e = sys.argv[1:4]
rate = float(sys.argv[4]) if len(sys.argv) > 4 else 6.3
fps = int(sys.argv[5]) if len(sys.argv) > 5 else 30
words = open(src, encoding='utf-8').read().split()
syl = lambda w: max(1, len(re.findall(r'[aeıioöuüAEIİOÖUÜ]', w)))
t, out = 0.0, []
for w in words:
    d = syl(w) / rate
    out.append({'word': w, 'start': round(t, 3), 'end': round(t + d, 3)})
    t += d + (.22 if re.search(r'[.!?]"?$', w) else .14 if re.search(r'[,:;]$', w) else .03)
json.dump({'words': out}, open(out_w, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
n = int(math.ceil((out[-1]['end'] + .6) * fps)); env = [0.0] * n
for x in out:                                   # one loudness bump per syllable
    s, e, k = x['start'], x['end'], syl(x['word'])
    for i in range(int(s * fps), min(n, int(e * fps) + 1)):
        u = (i / fps - s) / max(e - s, 1e-3)
        env[i] = round(max(env[i], .35 + .6 * abs(math.sin(math.pi * u * k))), 3)
json.dump(env, open(out_e, 'w'))
print(f'{len(out)} words, {out[-1]["end"]:.1f} s, {len(out) / out[-1]["end"]:.2f} words/s')
