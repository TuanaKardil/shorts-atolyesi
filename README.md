# shorts-atolyesi

**Koddan animasyonlu hikâye Shorts'u: 3B bir dünyada 2B yumurta kafalı karakterler. Birden çok kanal için tek atölye.**

Claude (ya da Codex, Antigravity) bir hikâyeyi, seslendirmeyi ve sahneleri alır; three.js ile dünyayı, Canvas 2D ile karakterleri çizer, kareleri Chrome'da tek tek yakalar, müziği ve efektleri kendisi sentezler, 1080×1920 videoyu çıkarır. Remotion, Blender ya da yapay zekâ video üreticisi yok; hazır ses dosyası yok.

Repo iki katmandan oluşur:

- **Atölye (herkes için ortak):** motor, araçlar, ölçülmüş stil kuralları, iş akışı.
- **Kanallar (her içerik üreticisi için ayrı):** dil, sesler, mekânlar, altyazı imzası, başlık/açıklama şablonu, referans kanal. `kanallar/<kanal>/` altında.

Şu an bir kanal var: **Valuable Minds** (İngilizce fizik hikâyeleri, Perelman'dan). Başka konuda içerik yapan biri kendi kanal klasörünü açıp aynı motoru kullanır: [`docs/YENI_KANAL.md`](docs/YENI_KANAL.md).

## Örnekler

| Hikâye | Kanal | Ne gösteriyor |
|---|---|---|
| [`stories/sandalye-meydan-okumasi/`](stories/sandalye-meydan-okumasi/) | Valuable Minds (F04) | En güncel örnek: İngilizce, iki ElevenLabs sesi, gece Amerikan kafesi, kararan açıklama odası, komik efektler, "WHY?" yazısı, referansa göre ölçülerek aydınlatılmış görüntü |
| [`stories/is-odasi/`](stories/is-odasi/) | (stil örneği) | Türkçe, Mimar Sinan'ın is odası. Stilin ilk ölçülen örneği. Bitmiş video: [`ornek/is-odasi.mp4`](ornek/is-odasi.mp4) |

Yeni hikâyeye başlarken `sandalye-meydan-okumasi` klasörünü kopyalayın.

## Klasörler

| Yol | Ne |
|---|---|
| `SKILL.md` | Ajanın talimatı: baştan sona iş akışı, kurallar, tuzaklar. Her şey buradan başlar |
| `AGENTS.md` | Codex ve benzeri ajanlar için kısa giriş |
| `kanallar/<kanal>/` | `KANAL.md` (kanal kuralları), `kanal.js` (altyazı rengi ve fontu), `referans_olcum.json` (referans kanalın ölçüleri), `hikayeler/` (hikâye listesi), `YAYINLAR.md` (yapılan videolar) |
| `kanallar/_sablon/` | Yeni kanal için boş şablon |
| `stories/<hikaye>/` | `story.js` (setler, oyuncular, kamera; her olay bir kelimeye bağlı), `SCRIPT.md` (metin ve kaynaklar), `voice/` (ses ve kelime saatleri), `audio/` (cue'lar) |
| `engine/` | Motor: `render.mjs` (kare yakalama), `faces.mjs` (karakter sayfası), `src/` (karakterler, kamera, ışık ve renk geçişi, dokular, efektler, altyazı), `audio/mix.py` (sentez müzik + efekt + miks), `fonts/` (açık lisanslı altyazı fontları) |
| `tools/` | Ses ve ölçüm araçları (aşağıda) |
| `scripts/render.sh`, `render.command` | Kendi bilgisayarında tek komutla render (Mac'te çift tık) |
| `docs/` | Stil kitabı ve analizler, ses, render, ölçüm, yayın, yeni kanal, yapılacaklar |

### Araçlar

| Araç | Ne |
|---|---|
| `tools/hizala.py` | Metni bilinen seste kelime saatleri (Whisper'sız) |
| `tools/kelime_saat.py` | Whisper ile kelime saatleri |
| `tools/birlestir.py` | Yan karakterin repliğini anlatıcının içine ekler |
| `tools/bosluk_kes.py` | Seslendirmedeki uzun boşlukları kısaltır, hızlandırır |
| `tools/zarf.py` | Dudak hareketi için ses zarfı |
| `tools/sahte_saat.py` | Ses yokken geçici kelime saatleri |
| `tools/olc.py` | Videoyu referans kanalın ölçüleriyle karşılaştırır |
| `tools/olc_youtube.js` | Referans kanalın Short'unu tarayıcıda ölçer |

## Kurulum

Gerekenler: Node 18+, Google Chrome, ffmpeg, Python 3.10+ ve numpy.

```bash
cd engine && npm install && cd ..
pip install -r requirements.txt        # numpy; Whisper için torch/transformers/librosa isteğe bağlı
```

Mac'te ayrıntı: [`docs/RENDER.md`](docs/RENDER.md). Kısaca `brew install ffmpeg`, Chrome `/Applications` içinde, sonra `render.command`'a çift tık.

**Claude ile:** repoyu açın (Claude Code'da klasörü `~/.claude/skills/shorts-atolyesi/` altına da koyabilirsiniz) ve şunu söyleyin:

> SKILL.md'yi ve kanallar/valuable-minds/KANAL.md'yi oku, F05'i yap.

**Codex, Antigravity:** kökteki `AGENTS.md` ajanı `SKILL.md`'ye yönlendirir.

## Bir video nasıl çıkar

1. **Kanal ve hikâye:** `kanallar/<kanal>/KANAL.md` ve hikâye listesi.
2. **Metin ve olgular:** `stories/<ad>/SCRIPT.md`, kaynaklarıyla. 30–65 sn: kanca, "You see / Bakın", itiraz, tırmanış, gündelik benzetme, son vuruş.
3. **Ses:** seslendirme, birleştirme, kelime saatleri, zarf ([`docs/SES.md`](docs/SES.md)).
4. **Sahne:** `story.js`. Setler, karakterler, ışık, kamera, efekt cue'ları; hepsi kelimelere bağlı.
5. **Kontrol kareleri:** `bash scripts/render.sh <ad> 4`. Kadraj, ışık, altyazı.
6. **Ses miksi ve final:** `bash scripts/render.sh <ad> 3` (Mac'te 40 sn'lik video ~2 dakika).
7. **Ölçüm:** `python tools/olc.py stories/<ad>/out/<ad>.mp4 kanallar/<kanal>/referans_olcum.json` ([`docs/OLCUM.md`](docs/OLCUM.md)).
8. **Yayın:** [`docs/YAYIN.md`](docs/YAYIN.md) kontrol listesi.

## Ölçülmüş stil

Stil hissiyle değil ölçüyle kuruldu. Bu tarzdaki en çok izlenen 10 Short (9,8 – 35 milyon izlenme) kare kare ölçüldü: kamera hızı, kontrast, ışık kaynakları, hale, gölge rengi, renk aileleri, çizgi kalınlığı, yüz oranları. Sonuçlar [`docs/STIL_KITABI.md`](docs/STIL_KITABI.md) ve [`docs/analiz/`](docs/analiz/) içinde. Her kanal ayrıca kendi referans kanalına göre parlaklık ve renk ölçüsü tutar; ama aynısını değil, kendi imzasını hedefler (Valuable Minds: sarı altyazı, daha canlı renk, iki ışık ruhu).

## Kaynak ve lisans

Bu repo, [kodlaciz/yumurta-stili](https://github.com/kodlaciz/yumurta-stili) (MIT, © 2026 Kodla Çiz) üzerine kuruldu. Ekler: kanal profilleri, ikinci örnek hikâye, Whisper'sız zamanlama, iki sesli birleştirme, 30+ sentez efekt ve ikinci müzik, efekt seviyesi kontrolü, gamma ayarı, kanal altyazı imzası ve gömülü fontlar, referansa göre ölçüm aracı, Mac'te tek tık render.

Kod ve dokümanlar MIT lisanslı (`LICENSE`). Fontlar SIL Open Font License (`engine/fonts/`). Hikâyeler, karakterler, sesler ve hikâye listeleri sahiplerine aittir.

`docs/referans/` klasöründeki kolajlarda yer alan referans kareleri sahiplerinin eseridir, MIT kapsamında değildir; yalnızca inceleme amacıyla, küçük boyutta ve üzerine ölçüm işlenerek konmuştur. Referans videoları yalnızca çalışmak için kullanın, yeniden yayınlamayın.
