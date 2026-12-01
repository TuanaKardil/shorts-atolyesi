#!/bin/bash
# render.sh — bir hikâyeyi bu bilgisayarda render eder (Mac ve Linux).
#   bash scripts/render.sh                    hikâye ve mod sorar
#   bash scripts/render.sh <hikaye> <mod>     mod: 1 hız testi (ilk 5 sn), 2 önizleme (yarım boy), 3 final (1080x1920),
#                                             4 kontrol kareleri (her 4 saniyede bir, yarım boy)
# Çıktı: stories/<hikaye>/out/  (log: render_log.txt, süre: render_sure.txt)
set -o pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"

say() { printf '%s\n' "$*"; }
fail() { say "$*"; [ -t 0 ] && read -p "Kapatmak için Enter'a bas..." _; exit 1; }

command -v node >/dev/null 2>&1 || { [ "$(uname)" = Darwin ] && open "https://nodejs.org/en/download"; fail "Node.js kurulu değil: nodejs.org'dan LTS sürümünü kur, sonra yeniden çalıştır."; }
command -v ffmpeg >/dev/null 2>&1 || fail "ffmpeg kurulu değil. Mac: Terminal'de 'brew install ffmpeg' (Homebrew yoksa: https://brew.sh). Linux: 'sudo apt install ffmpeg'."
if [ "$(uname)" = Darwin ] && [ -z "$CHROME_PATH" ] && [ ! -d "/Applications/Google Chrome.app" ]; then
  fail "Google Chrome bulunamadı (/Applications). Chrome'u kur ya da CHROME_PATH ver."
fi
[ -d engine/node_modules ] || { say "İlk çalıştırma: paketler kuruluyor (bir kez)..."; (cd engine && npm install --silent) || fail "npm install başarısız."; }

STORY="$1"; MODE="$2"
if [ -z "$STORY" ]; then
  say "Hikâyeler:"; i=0; LIST=()
  for d in stories/*/; do [ -f "$d/story.js" ] || continue; i=$((i+1)); n=$(basename "$d"); LIST+=("$n"); say "  $i) $n"; done
  read -p "Hikâye numarası: " k; STORY="${LIST[$((k-1))]}"
fi
[ -f "stories/$STORY/story.js" ] || fail "Böyle bir hikâye yok: $STORY"
if [ -z "$MODE" ]; then
  say ""; say "Hikâye: $STORY"
  say "1) Hız testi: ilk 5 saniye, tam boy"
  say "2) Önizleme: bütün video, yarım boy"
  say "3) Final: bütün video, tam boy (1080x1920)"
  say "4) Kontrol kareleri: her 4 saniyede bir kare, tek sayfada"
  read -p "Seçim (1/2/3/4): " MODE
fi

OUT="stories/$STORY/out"; mkdir -p "$OUT"; LOG="$OUT/render_log.txt"
SD="stories/$STORY"
# Ses miksi yoksa ve Python + numpy varsa, önce cue'ları çıkar ve miksle.
if [ "$MODE" != 4 ] && [ ! -f "$SD/audio/mix.wav" ] && [ -f "$SD/voice/voice.wav" ]; then
  if python3 -c "import numpy" >/dev/null 2>&1; then
    say "Ses miksi yok, hazırlanıyor..."
    (cd engine && node render.mjs "$STORY" --cues) && python3 engine/audio/mix.py "$SD" || say "Uyarı: miks yapılamadı, video sessiz çıkacak."
  else
    say "Uyarı: audio/mix.wav yok ve Python numpy bulunamadı ('pip3 install numpy'). Video sessiz çıkacak."
  fi
fi

T0=$(date +%s)
cd engine
case "$MODE" in
  1) node render.mjs "$STORY" --to=5 --name=hiz_testi 2>&1 | tee "../$LOG" ;;
  2) node render.mjs "$STORY" --scale=0.5 --name=onizleme 2>&1 | tee "../$LOG" ;;
  4) DUR=$(node -e "const j=require('../$SD/audio/cues.json');console.log(j.DUR)" 2>/dev/null || echo 40)
     TS=$(python3 -c "d=$DUR;print(','.join(str(round(x*4+.5,1)) for x in range(int(d//4)+1) if x*4+.5<d))" 2>/dev/null || echo "0.5,4.5,8.5,12.5,16.5,20.5,24.5,28.5,32.5,36.5")
     node render.mjs "$STORY" --stills="$TS" --scale=0.5 --name=kontrol.jpg 2>&1 | tee "../$LOG" ;;
  *) node render.mjs "$STORY" 2>&1 | tee "../$LOG" ;;
esac
RC=$?
cd ..
T1=$(date +%s)
echo "SURE=$((T1-T0)) MOD=$MODE RC=$RC" > "$OUT/render_sure.txt"
say ""; [ $RC = 0 ] && say "Bitti: $((T1-T0)) saniye. Dosyalar: $OUT/" || say "Hata oldu, ayrıntı: $LOG"
[ "$(uname)" = Darwin ] && open "$OUT"
[ -t 0 ] && read -p "Kapatmak için Enter'a bas..." _
exit $RC
