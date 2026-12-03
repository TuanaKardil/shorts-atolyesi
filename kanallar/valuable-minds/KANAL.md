# Kanal profili: Valuable Minds

Bu dosya, bu kanal için yapılan her videoda geçerli olan kuralları tutar. Motorun okuduğu kısım (altyazı rengi, font) `kanal.js` içinde. Genel iş akışı ve stil kuralları kökteki `SKILL.md` dosyasında; burada yalnızca bu kanala özgü olanlar var.

| | |
|---|---|
| Kanal | Valuable Minds (YouTube, kanal ID `UCH-NO-zXqzd4f9X_nHKsD_Q`) |
| Sahip | Abdullah |
| İçerik | "Yumurta Kafa" fizik hikâyeleri: Y. Perelman'ın *Physics for Entertainment* kitabından uyarlanan kısa animasyonlar |
| Hikâye listesi | `hikayeler/yumurta_fizik_hikayeleri_2026.md` (F01–F30, 2026 sürümü; asıl liste budur, eski sürüm kullanılmaz) |
| Biçim | YouTube Shorts, 1080×1920, 30 fps, 30–65 sn |
| Yayın saati | Akşam 20:00, Türkiye saati |
| Referans kanal | Ricks Clips (youtube.com/@RicksClips3000). Ölçüleri `referans_olcum.json` içinde. Ölçmek için kullanılır; kopyalanmaz. |

## Üretim yeri

- Videolar Abdullah'ın kendi Mac'inde render edilir (`render.command`, 40 sn'lik video ~2 dakika). Bulut yalnızca Mac'e ulaşılamazsa yedek. Ayrıntı: `docs/RENDER.md`.

## Dil ve ses

- Videolar **İngilizce**, bütün dünya için. İngilizce sade kalır: herkesin anlayacağı kelimeler, yerel argo ya da zor deyim yok.
- Anlatıcı: **Abdullah'ın kendi sesi**, ElevenLabs profesyonel klonu "Berke" (Eleven v4, Stability %50, Similarity %75, dil English). F05'ten itibaren. Eski videolar: F02 "Jarnathan", F03–F04 "Brian - Deep, Resonant and Comforting".
- Yan karakterli videolar v4'ün çoklu konuşmacı özelliğiyle tek seferde üretilir (Berke + yan karakter, aynı dosyada): replik anlatımın içinde doğal yerine oturur, sonradan ekleme gerekmez. Not: çoklu konuşmacıda ElevenLabs klon gücünü %0'a çeker; ses Berke'ye az benzerse anlatıcı tek konuşmacıyla ayrı üretilir.
- Yan karakterlerin sempatik bir yerel aksanı olabilir (Güneyli komşu "Bubba Marshal", Brooklynli adam "Pauly - Brooklyn Wise Guy"). Aksan seste olur, metin yine düz İngilizcedir.
- Konuşma hızı: Berke'nin ham hızı ~2,6 kelime/sn. **×1,20** hızlandırılır (`bosluk_kes.py ... 1.2`), sonuç ~3,3 kelime/sn: tonu bozmadan Shorts temposu. (Brian'la hedef 3,6–3,7 idi.) Kelime saatleri her zaman `tools/hece_hizala.py` ile çıkarılır (`docs/SES.md`).
- Ses dengesi: efektler anlatıcının ~16 dB, müzik ~24 dB altında; konuşurken efektler yarıya iner. Hikâyede: `cue(0, 'sfxlevel', { db: -15 }); cue(0, 'musiclevel', { db: -23 }); cue(0, 'sfxduck', { k: .5 })`. Abdullah'ın notu: "benim sesim az, efektler çok fazla" (F06).
- ElevenLabs kredisi harcamadan önce **her seferinde** Abdullah'a sorulur ("üret" demesi krediye onay sayılmaz; tahmini kredi miktarı söylenir). Metin kutusu her seferinde temizlenir (içinde eski metin kalıp kredi yakmıştı).

## Mekân ve görünüm

- Mekânlar herkesin evi gibi hissedeceği, Hollywood filmlerinden tanıdık **Amerikan** yerleri: kafe, Main Street, banliyö evi, okul otobüsü, veranda.
- Tabelalar jenerik: "MAIN ST", "OPEN", "COFFEE", "DINER". Marka, logo, gerçek dükkân adı yok.
- 2026 hayatından nesneler (telefon, ağır çekim, scooter, akıllı saat), markasız çizilir.

## Birimler

- İmparatorluk birimleri (miles, mph, °F, feet, pounds) **sesle olduğu gibi söylenir**.
- Ekrandaki her yazı metrik karşılığını parantezle ekler: `18 mi/s (30 km/s)`, `6 ft (1.8 m)`.

## Altyazı (kanalın imzası)

- **Açık sarı**, herkesin beyaz kullandığı yerde: üstte limonata sarısı `#fff7a8`, altta parlak sarı `#ffe45c` (turuncuya kaçmaz), mürdüm (#2a1a2c) kalın çerçeve.
- Font: **Lilita One** (yuvarlak, çizgi film havası; Abdullah seçti). Herkesin kullandığı kalın sans-serif'ten farklı. Dosyası `engine/fonts/` içinde, böylece her bilgisayarda aynı çıkar.
- Yine kelime kelime çıkar, ekranın %70 yüksekliğinde.

## Referansa göre kimliğimiz (bilerek farklı olanlar)

Ricks Clips'i ölçüyoruz ama aynısını istemiyoruz. Aralığa getirdiklerimiz: parlaklık, karanlık alan, siyah leke payı. Bilerek farklı tuttuklarımız:

| | Ricks Clips | Bizim |
|---|---|---|
| Altyazı | Beyaz | Açık sarı degrade, Lilita One |
| Renk | Ortanca renklilik 70 | Biraz daha canlı (75–85): doygun dünya, gece/gündüz zıtlığı |
| Işık | Düz, gündüz ağırlıklı | Her videoda en az iki ışık ruhu, görünen sıcak lamba + soğuk dolgu |
| Çizgi ve şekil | Kendi stilleri | Kendi yumurta kafa karakterimiz ve ince dünya çizgisi (kit'in çizgi stilini kopyalamıyoruz) |
| Setler | Hazır setler | Kendi 2026 hikâye listemizin setleri |

Son ölçüm (F04 parlak hâli, 1 Aralık 2026): parlaklık 45,2, karanlık %24, siyah leke %3,2, doygunluk 39,7, renklilik 78,4: aralıkta. Kontrast 23,5 ve parlak alan %9,7 aralığın biraz üstünde; sıradaki ince ayar bunlar (`docs/YAPILACAKLAR.md`).

## Başlık, açıklama, yorum

Başlık: kısa, merak uyandıran, İngilizce. Örnek: "Why You Can't Stand Up From This Chair".

Açıklama her zaman bu düzende:

```
<Rakamlı tek cümle; her birimde metrik parantez içinde, ör. "Earth carries you around the Sun at about 18 miles (30 km) per second.">
Animated physics story inspired by Y. Perelman's classic Physics for Entertainment.
Subscribe for more short science stories.
#physics #science #shorts
```

Dikkat: "Perelman's classic" (tekil). F02'de "classics" yazım hatası oldu.

Sabitlenmiş yorum, izleyiciyi denemeye çağırır. Örnek (F04):

> Try it yourself 👇 Sit back in a chair, cross your arms, keep your feet where they are and don't lean forward. Can you stand up? Tell me how it went!

Yükleme, zamanlama ve yorum Abdullah onay verdikten sonra yapılır (`docs/YAYIN.md`).
