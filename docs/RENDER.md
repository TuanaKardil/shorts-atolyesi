# Render: videoyu kendi bilgisayarında çıkarmak

Render tarayıcıda yapılır: Chrome her kareyi çizer, Puppeteer kareyi alır, ffmpeg birleştirir. Bu yüzden Chrome'u olan bir bilgisayar gerekir. Kendi Mac'inizde bulut ortamından yaklaşık 15 kat hızlı:

| Yer | Hız | 40 sn'lik video (1234 kare, 1080×1920) |
|---|---|---|
| Mac (Apple Silicon, Chrome) | ~0,1 sn/kare | ~2 dakika |
| Bulut çalışma alanı | ~2,2 sn/kare (kamera savruluşlarında daha yavaş) | ~45 dakika ve üstü |

## Kurulum (bir kez)

1. **Node.js** (LTS): nodejs.org
2. **Google Chrome**, `/Applications` içinde. Başka yerdeyse ya da Chromium kullanıyorsanız: `export CHROME_PATH=/yol/chrome`
3. **ffmpeg**: Mac'te `brew install ffmpeg` (Homebrew yoksa brew.sh). Linux'ta `sudo apt install ffmpeg`.
4. **Python 3 + numpy** (ses miksi için): `pip3 install numpy`

Paketler (`npm install`) ilk çalıştırmada kendiliğinden kurulur.

## Kullanım

Mac'te `render.command` dosyasına çift tıklayın. İlk seferde "açılamıyor" derse Terminal'den çalıştırın:

```bash
bash ~/<repo-yolu>/render.command
```

Hikâyeyi ve modu sorar:

| Mod | Ne | Ne zaman |
|---|---|---|
| 1 | İlk 5 saniye, tam boy | Kurulum çalışıyor mu, hız ne |
| 2 | Bütün video, yarım boy | Taslak izlemek için |
| 3 | Bütün video, 1080×1920 | Teslim edilen video. Yarım boy hiçbir zaman final değildir |
| 4 | Her 4 saniyeden bir kare, tek sayfada | Kadraj ve ışık kontrolü |

Soru sormadan çalıştırmak için: `bash scripts/render.sh sandalye-meydan-okumasi 3`

Çıktılar `stories/<ad>/out/` içinde: video, `render_log.txt`, `render_sure.txt`. `audio/mix.wav` yoksa betik önce cue'ları çıkarıp miksi kendisi hazırlar.

## Elle (motorun kendi komutları)

```bash
cd engine
node render.mjs <ad>                                  # final
node render.mjs <ad> --scale=0.5                      # taslak
node render.mjs <ad> --from=10 --to=20                # bir parça
node render.mjs <ad> --stills=0.5,6,12 --scale=0.5    # seçilen saniyelerden kontrol sayfası
node render.mjs <ad> --cues                           # yalnızca audio/cues.json
node faces.mjs <ad> --zoom                            # bütün karakterler × bütün ifadeler, tek sayfa
```

## Sık görülen durumlar

| Görülen | Anlamı |
|---|---|
| `CONSOLE Failed to load resource: ... 404` | Tarayıcı sayfa simgesini (favicon) bulamıyor. Önemsiz, videoyu etkilemez |
| "render.command açılamıyor, izin yok" | `bash render.command` ile çalıştırın ya da bir kez `chmod +x render.command` |
| Video çıkmadı, log boş | ffmpeg kurulu değil: `brew install ffmpeg` |
| Video sessiz | `audio/mix.wav` yok ve numpy kurulu değil: `pip3 install numpy`, sonra yeniden |
| Kamera savruluşlarında yavaşlama | Normal: hareket bulanıklığı için o karelerde 16 alt kare çiziliyor |

## Bulutta render (Mac yoksa)

Bulut çalışma alanında Chrome kuruluysa aynı komutlar çalışır, ama yavaştır. Uzun videoyu parçalara bölüp paralel render edin (`--from/--to`), sonra ffmpeg concat ile birleştirin. Düzeltme gereken bir bölümü baştan render etmek yerine yalnızca o parçayı yeniden çıkarıp `trim` + `concat` ile yerine koyabilirsiniz.

## Güvenlik

Render betiği hiçbir şey indirmez; eksik aracı (Node, ffmpeg) kendiniz resmî kaynaktan kurarsınız. Üçüncü taraf sitelerden hazır ffmpeg indirilmez.
