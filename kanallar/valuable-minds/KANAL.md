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
- Anlatıcı: ElevenLabs "Brian - Deep, Resonant and Comforting" (Eleven Multilingual v2). F02'de "Jarnathan" kullanıldı.
- Yan karakterlerin sempatik bir yerel aksanı olabilir (Güneyli komşu "Bubba Marshal", Brooklynli adam "Pauly - Brooklyn Wise Guy"). Aksan seste olur, metin yine düz İngilizcedir.
- Konuşma hızı yaklaşık 3,6–3,7 kelime/sn (ElevenLabs çıktısı genelde ×1,12–1,22 hızlandırılır; `docs/SES.md`).
- ElevenLabs kredisi harcamadan önce Abdullah'a sorulur. Metin kutusu her seferinde temizlenir (içinde eski metin kalıp kredi yakmıştı).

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

## Tuana'nın kalıcı kuralları (Aralık 2026, tarih ve gizem serisi)

Her yeni videoda geçerli. Kanal artık tarih ve gizem hikâyeleri yapıyor; anlatıcı ElevenLabs'teki kanalın kendi sesi "Berke", model Eleven v4 (Wow! sinyalinden itibaren; önceki iki videoda Pauly). N07'den itibaren canlı ve karakterli okuma: Stability %30, Similarity %75, Clone strength 0, metinde duygu etiketleri ([excited], [curious], [mischievously], [laughs], [amused] gibi; etiketler voice/script.txt'e yazılmaz). Hızlandırma ×1,25.

- **Hikâye seçimi:** gizemli, "vay be" dedirten, merak uyandıran hikâyeler önce.
- **Sıkıcı olmasın:** yaklaşık 1,2–2 sn'de bir yeni görüntü; bir sahnede, belgede ya da boş manzarada uzun durulmaz. Her planda hareket eden karakterler.
- **Işık:** aydınlık ve canlı. Ekranda "Illustrative reconstruction" gibi etiket yok.
- **Ses:** her mekânın kendi ortam sesi (kar ve rüzgâr, o dönemin sesleri, laboratuvar uğultusu gibi), hafif tutulur. Geçiş sesi yalnızca set değişimlerinde. Sesler önce bulutta sentezlenir (`mix.py`, `amb` katmanı); ElevenLabs yalnızca yedek.
- **Render:** Tuana'nın Mac'inde.
- **Açıklama düzeni (tarih):**

```
<Rakamlı bilgi cümlesi; birimler metrik parantezli, ör. "about 10,500 feet (3,210 m)">
Animated history story inspired by <gerçek olay / buluntu>.
Subscribe for more short history mysteries.
#history #mystery #shorts
```
