# hizala_ps.py — offline word times for an ENGLISH voice file (no Whisper / no network).
#   python hizala_ps.py <voice.wav> <script.txt> <out.json> [spoken_overrides.json]
# Forced alignment with pocketsphinx's bundled en-US model against the exact script.
# Output has the same shape as kelime_saat.py: {"words":[{word,start,end}], "duration"}.
# Script words that are spoken as several dictionary words (1977 -> nineteen seventy seven) are listed in SPOKEN.
import sys, json, re, wave
import numpy as np
from pocketsphinx import Decoder

wav, script, out = sys.argv[1], sys.argv[2], sys.argv[3]
SPOKEN = {'1977': 'nineteen seventy seven', '1978': 'nineteen seventy eight', '1934': 'nineteen thirty four'}
if len(sys.argv) > 4: SPOKEN.update(json.load(open(sys.argv[4])))

words = open(script, encoding='utf-8').read().split()
def clean(w):
    k = re.sub(r"[^\w'-]", '', w).lower()
    if k in SPOKEN: return SPOKEN[k].split()
    return [p for p in k.replace('-', ' ').split() if p]
toks, owner = [], []
for i, w in enumerate(words):
    for p in clean(w): toks.append(p); owner.append(i)

import subprocess, tempfile, os
tmp = tempfile.mktemp(suffix='.raw')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', wav, '-ar', '16000', '-ac', '1', '-f', 's16le', tmp], check=True)
raw = open(tmp, 'rb').read(); os.unlink(tmp)
dur = len(raw) / 2 / 16000

d = Decoder(samprate=16000)
for t in set(toks):           # unknown words: a possessive gets the base word + Z
    if d.lookup_word(t) is None:
        base = d.lookup_word(t[:-2]) if t.endswith("'s") else None
        if not base: raise SystemExit('no pronunciation for ' + t)
        d.add_word(t, base + ' Z', True)
d.set_align_text(' '.join(toks))
d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
seg = [(re.sub(r'\(\d+\)$', '', x.word), x.start_frame / 100, (x.end_frame + 1) / 100) for x in d.seg() if not x.word.startswith(('<', '['))]
assert len(seg) == len(toks), (len(seg), len(toks))
assert all(a[0] == b for a, b in zip(seg, toks)), 'alignment order mismatch'
res = []
for i, w in enumerate(words):
    ss = [seg[k] for k in range(len(toks)) if owner[k] == i]
    res.append({'word': w, 'start': round(ss[0][1], 3), 'end': round(ss[-1][2], 3)})
json.dump({'words': res, 'duration': round(dur, 3)}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
gaps = [(res[i]['word'], round(res[i + 1]['start'] - res[i]['end'], 2)) for i in range(len(res) - 1) if res[i + 1]['start'] - res[i]['end'] > .35]
print('OK', len(res), 'words', res[-1]['end'], 's | gaps>0.35:', gaps)
