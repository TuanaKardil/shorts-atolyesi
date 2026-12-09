# Ses: seslendirme, zamanlama, müzik ve efekt

Ses videodan önce gelir. Her görüntü olayı bir kelimeye bağlı olduğu için (`W('kelime', n)`), ses değişirse video kendiliğinden yeniden hizalanır.

## 1. Metin

- Metin `stories/<ad>/voice/script.txt` içinde, seslendirilen hâliyle (tırnaklı replikler dahil).
- Birden çok ses varsa her biri ayrı dosyada: `narrator.txt`, `man.txt` gibi.
- Hız hedefi: İngilizce 3,6–3,7 kelime/sn, Türkçe 2,4–2,9 kelime/sn. 150 kelimelik İngilizce metin yaklaşık 40 sn eder.

## 2. Seslendirme (ElevenLabs)

- Önce kredi tahmini yapılır ve kanal sahibine sorulur. Karakter başına kredi harcanır, bu yüzden metin kutusu her seferinde tamamen temizlenir (Mac'te cmd+a, sonra yapıştır). İçinde eski metin kalınca 160 karakter boşa gitmişti.
- Model: Eleven Multilingual v2. Sesler kanalın `KANAL.md` dosyasında yazılı.
- Her ses ayrı üretilir ve `voice/` içine konur: `narrator.mp3`, `man.mp3`.
- Aksanlı yan karakter yalnızca kendi repliğini okur; anlatıcı metni o repliğin yerinde boşluk bırakmadan devam eder.

## 3. Birleştirme ve kelime saatleri

Hugging Face açıksa `kelime_saat.py` (Whisper) kullanılır. Açık değilse (bulutta çoğu zaman kapalı) metin bilindiği için `hizala.py` yeter: sessizlikleri bulur, noktalama işaretlerini onlara oturtur, aradaki kelimeleri hecelere göre paylaştırır. Noktalamada ~20 ms, cümle içinde ~100 ms doğruluk verir.

F04'te kullanılan sıra (iki ses, ×1,12 hız):

```bash
cd stories/<ad>
python ../../tools/hece_hizala.py voice/narrator.mp3 voice/narrator.txt voice/n_words.json
python ../../tools/birlestir.py voice/narrator.mp3 voice/n_words.json voice/man.mp3 camera voice/raw.wav .22
python ../../tools/hece_hizala.py voice/raw.wav voice/script.txt voice/raw_words.json
python ../../tools/bosluk_kes.py voice/raw.wav voice/raw_words.json voice/voice.wav 1.12
python ../../tools/hece_hizala.py voice/voice.wav voice/script.txt voice/words.json
python ../../tools/zarf.py voice/voice.wav voice/env.json
```

| Araç | Ne yapar |
|---|---|
| `hizala.py <ses> <metin> <çıktı.json> [en]` | Bilinen metinden kelime saatleri (Whisper'sız) |
| `kelime_saat.py <ses> <metin> <çıktı.json> [dil]` | Whisper ile kelime saatleri, metnin yazımıyla |
| `birlestir.py <anlatıcı> <anlatıcı_kelimeler.json> <replik> <hangi_kelimeden_sonra> <çıktı> [boşluk]` | Yan karakterin repliğini anlatıcının içine, verilen kelimeden sonraki sessizliğin ortasından ekler; ses seviyelerini eşitler |
| `bosluk_kes.py <ses> <kelimeler.json> <çıktı> [tempo]` | Uzun sessizlikleri kısaltır (cümle sonu .22, virgül .14, cümle içi .09 sn), sonra hızlandırır |
| `zarf.py <ses> <env.json>` | Dudak hareketi için kare başına ses zarfı |
| `hizala_ps.py <ses> <metin> <çıktı.json> [yazım.json]` | Pocketsphinx ile akustik hizalama (Whisper yokken `hizala.py`'den daha isabetli, cümle içinde ~30 ms). Rakam ve özel adlar için `yazım.json`: `{"1991": "nineteen ninety one"}`. `pip install pocketsphinx` gerekir |
| `sahte_saat.py <metin> <words.json> <env.json>` | Ses henüz yokken geçici kelime saatleri (sahneleri önceden kurmak için) |

Kontrol: `words.json` içindeki son kelimenin bitişi ses dosyasının süresine yakın olmalı; ilk birkaç W() olayını kontrol karelerinde doğrulayın.

### Kelime sayma tuzağı

`W('his', 5)` beşinci "his" kelimesidir. Sayım küçük harfle ve noktalamasız yapılır: "It's" ile "its" aynı sayılır. F04'te "his" ve "feet" ilk geçtikleri yere bağlanıp yanlış yerde oynamıştı; doğru sıra numarasını `words.json` içinde sayarak bulun. Türkçede `toLocaleLowerCase('tr-TR')` "İs" kelimesini "is" yapar; böyle yerlerde komşu, tek geçen bir kelimeye bağlanın.

## 4. Müzik ve efekt (`engine/audio/mix.py`)

Hepsi numpy ile sentezlenir, hazır ses dosyası yoktur (telif derdi yok).

```bash
cd engine && node render.mjs <ad> --cues && cd .. && python engine/audio/mix.py stories/<ad>
```

- **Müzik:** hikâye bir cue ile seçer: `{ type: 'score', name: 'cafe' }` (Do majör, 112 bpm, gündelik modern mekânlar) ya da varsayılan `hicaz` (İs Odası). Müzik sesin ~17 dB altında, ses varken %45 daha kısılır.
- **Efektler (cue tipleri):** bell, horn, iceberg, paper, heli, snowsteps, icepick, goat, whoosh, rise, lock, shutters, wind, cut, simmer, boom, scrape, stir, pen, shimmer, lamps, creak, boing, shutter, stamp, kettle, crickets, trombone, scratch, whistle (f0, f1), slide, crack, gasp, fanfare, rimshot, strain, rec, pop, ding, buzz, thud, laugh, cheer.
- **Ortam sesi (atmosfer):** her mekânın sürekli bir ses katmanı olur, geçiş sesleri azdır (Buz Adam'da kanal sahibinin isteği). `{ type: 'amb', name, t, dur, gain }`. Katmanlar: `alpine` (dağ rüzgârı, uğultu, kar hışırtısı), `blizzard` (hızlandırılmış buzul: sert rüzgâr, buzun inlemesi), `lab` (şebeke uğultusu, havalandırma, monitör bip'i, tarayıcı vızıltısı), `valley` (kamp ateşi çıtırtısı, kuşlar, esinti), `flute` (uzaktan kemik flüt, eski pentatonik ezgi, yankılı), `sea` / `duskSea` (açık deniz: kırılan dalgalar, su üstünde rüzgâr, derinde gemi makinesi), `night` (kır gecesi: cırcır böcekleri, esinti), `computer` (1970'ler bilgisayar odası: fan, uğultu, teyp, röle tıkırtısı), `space` (uzay: alçak drone, ışıltılı üst tonlar), `office` (modern ofis: klima, klavye), `study` (gece odası: saat tik-takı, lamba hışırtısı, cama vuran yağmur), `harbor` (liman: iskeleye vuran su, martılar, halat gıcırtısı). Kendi kanalında, sesin ~17 dB altında (`{ type: 'amblevel', db }`), konuşurken %30 kısılır, uçlarda 0,3 sn geçişle birbirine karışır. Her katman aynı yüksekliğe eşitlenir, sonra `gain` uygulanır.
- **Olay sesleri (yeni):** `heli` (helikopter pervanesi ve türbin, giriş-çıkışlı), `snowsteps` (karda ayak sesi), `icepick` (kazmayla buz kırma), `goat` (keçi meleme), `bell` (gemi çanı, üç vuruş), `horn` (buharlı gemi düdüğü), `iceberg` (gövde buza çarpar: gümbürtü ve uzun sürtünme), `paper` (sayfa çevirme), `signal` (parazitten yükselen radyo sinyali), `printer` (satır yazıcı), `ticks` (hızlı saat tıkırtısı), `beepbeep` (uzaylı telsizi).
- **Efekt seviyesi:** varsayılan sesin 16 dB altı çok kısık kaldı. Komik efektler belirgin olsun: hikâyede `{ type: 'sfxlevel', db: 2 }` (F04 böyle). Tek bir efekti açmak ya da kısmak için cue'ya `gain` verin: `{ t: W('stuck'), type: 'cheer', gain: .8 }`.
- **Hangi efekt nerede:** komedi anlarına (zorlanma, yanlış cevap, düşme, alkış) ve sahne geçişlerine. Aynı ana iki efekt koymayın; ikisi birden kısık duyulur. F04'te 28. saniyedeki ahşap kayma sesi kötü duyuldu, yerine `whistle` kondu.
- **Son ses:** -14 LUFS, true peak -2,3 dB. Bütün efektleri tek tek dinleyerek kontrol edin; sayılar efektin "duyulup duyulmadığını" söylemez.

## 5. Videonun sonu

Video son kelimeden kısa süre sonra bitmeli. Şu an `DUR = son kelime + 1,0 sn`; hedef 0,1–0,5 sn (bkz. `docs/YAPILACAKLAR.md`). Uzun kuyruk, Shorts'ta döngüyü geciktirir.
