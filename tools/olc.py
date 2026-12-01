# olc.py — bir videonun görüntüsünü referans kanalın ölçüsüyle karşılaştırır.
#   python tools/olc.py <video.mp4> [referans_olcum.json] [kare_sayisi=12]
#   örnek: python tools/olc.py stories/sandalye-meydan-okumasi/out/sandalye-meydan-okumasi.mp4 kanallar/valuable-minds/referans_olcum.json
# Kareler videonun %6–%94'ünden eşit aralıkla alınır, 270x480'e küçültülür (YouTube'dan ölçülen referansla aynı yöntem,
# aynı formüller: tools/olc_youtube.js). Çıktı: her ölçü için bizim ortanca, referansın ortancası ve çeyrek aralığı.
import sys, json, subprocess, numpy as np

NAMES = ["brightness", "dark", "bright", "sat", "contrast", "warmth", "ink", "colorfulness"]
TR = {"brightness": "parlaklık", "dark": "karanlık alan %", "bright": "parlak alan %", "sat": "doygunluk",
      "contrast": "kontrast", "warmth": "sıcaklık", "ink": "siyah çizgi/leke %", "colorfulness": "renklilik"}

def duration(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout
    return float(out.strip())

def frame(p, t, W=270, H=480):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", p, "-frames:v", "1", "-vf", f"scale={W}:{H}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float64)

def metrics(img):
    R, G, B = img[..., 0], img[..., 1], img[..., 2]
    Y = (.2126 * R + .7152 * G + .0722 * B) / 2.55
    mx, mn = img.max(-1), img.min(-1)
    S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0)
    rg, yb = R - G, .5 * (R + G) - B
    col = np.hypot(rg.std(), yb.std()) + .3 * np.hypot(rg.mean(), yb.mean())
    return [Y.mean(), 100 * (Y < 30).mean(), 100 * (Y > 85).mean(), 100 * S.mean(), Y.std(),
            ((R - B) / 2.55).mean(), 100 * ((Y < 14) & (S < .6)).mean(), col]

def main():
    if len(sys.argv) < 2: sys.exit(__doc__ or "python tools/olc.py <video.mp4> [referans_olcum.json] [kare_sayisi]")
    vid = sys.argv[1]
    ref = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 12
    d = duration(vid)
    rows = np.array([metrics(frame(vid, d * (.06 + .88 * i / (n - 1)))) for i in range(n)])
    med = np.median(rows, 0)
    print(f"{vid}  ({n} kare, {d:.1f} sn)")
    print(f"{'ölçü':22s}{'bizim':>8s}{'referans':>10s}{'aralık (p25–p75)':>20s}  durum")
    res = {}
    for i, k in enumerate(NAMES):
        line = f"{TR[k]:22s}{med[i]:8.1f}"
        if ref:
            r = ref["olcu"][k]; lo, hi = r["p25"], r["p75"]
            st = "aralıkta" if lo <= med[i] <= hi else ("DÜŞÜK" if med[i] < lo else "YÜKSEK")
            line += f"{r['ortanca']:10.1f}{f'{lo:.1f}–{hi:.1f}':>20s}  {st}"
            res[k] = st
        print(line)
    if ref:
        off = [k for k, s in res.items() if s != "aralıkta"]
        print("\nAralık dışı:", ", ".join(TR[k] for k in off) if off else "yok")
        print("Not: KANAL.md'deki 'bilerek farklı' ölçüler (ör. doygunluk) aralık dışında kalabilir; kimliğimiz o.")

if __name__ == "__main__":
    main()
