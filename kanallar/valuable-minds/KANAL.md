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
- Güncelleme (4 Aralık 2026): Abdullah gerekli yerlerde ElevenLabs'te ses üretmeye genel izin verdi ("çok fazla kullanmadıkça sıkıntı yok"). Tek video için normal üretim ve küçük düzeltmeler sorulmadan yapılabilir; büyük veya toplu harcamada yine sorulur.

## Açılış kancası (Abdullah'ın kuralı, 5-7 Aralık 2026: her videoda uygula ve önceden göster)

Neden: Shorts'ta izleyici ilk 1-2 saniyede kalıp kalmayacağına karar verir. YouTube Studio'daki "Viewed vs. swiped away" bunun puanıdır. Bizim tutan videolarımızın hepsi ilk 1-2 saniyede bir OLAYla açılıyor (balina karakteri bir anda yutuyor gibi). Araştırma (vidIQ, Opus, Social Media Examiner, 2025-2026) da aynısını söylüyor.

Kurallar:
1. **İlk kare olayın ortası.** Kurulum, mekân tanıtımı, duran karakter yok. 0. karede bir şey zaten oluyor (in medias res).
2. **0-0,5 sn: görsel kırılma.** Büyük, ani, tuhaf bir hareket: düşen, fırlayan, yutulan, patlayan, ölçeği bozuk bir şey. Ses kapalı izlense de anlaşılmalı.
3. **0. karede ses var.** Sessiz giriş yok: güçlü bir efekt (vuruş, whoosh, çarpma) tam ilk karede.
4. **Merak boşluğu.** Sonucu ya da tuhaf anı ÖNCE göster, açıklama sonra. İlk cümle bu tuhaflığı soru ya da iddiayla açar ("Why is she...?").
5. **İlk 3 saniyede 2-3 görüntü değişimi.** Hızlı zoom, kamera savruluşu, yaklaşma. Sert kesme kuralı (en fazla bir) geçerli; değişimleri kamera hareketiyle yap.
6. **Parlak ilk kare.** Karanlık, bulanık ya da boş açılış yok. Yüz ve olay ilk karede net.
7. **Döngü.** Mümkünse son kare ilk kareye bağlansın (izleyici farkında olmadan tekrar izler).
8. **Ölç.** Her videodan 2-3 gün sonra Studio > Analizler > "Viewed vs. swiped away" oranına bak, YAYINLAR.md'ye yaz, en iyi açılışları örnek al.

Örnek hata: E16 mutfakta açıldı. Yıldırımın düşmesiyle açılsaydı (ne olduğunu anlamadan) daha iyi tutardı. E17 de aşçının tencere başında durmasıyla açılıyor (beklemede).
Her yeni senaryoda "Açılış kancası: ..." satırını ayrıca yaz ve Abdullah'a üretmeden önce göster.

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

Başlık: kısa, merak uyandıran, İngilizce. Claude bir başlık seçer, 3 alternatif sunar, Abdullah seçer; tipler, örnekler ve kurallar `docs/BASLIK.md`. Kanalın en iyi başlığı olay anlatan cümle: "A Whale Swallowed Him... Then Spat Him Out 🐋". ELI5 hikâyelerinde açıklamanın ikinci satırı: "Animated story based on a popular Reddit explain-it-simply thread."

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
- **Güçlü hook (ilk 2 saniye):** Balina videosu (N01) en çok bu yüzden tuttu. İlk cümle hikayenin en şaşırtıcı gerçeğini doğrudan söyler ("A humpback whale swallowed a kayaker..."), giriş veya bağlam ilk cümleye girmez. İlk karede (t=0) o anın görüntüsü vardır: hikayenin doruk anından bir "flash-forward" (balinanın ağzı kapanırken). İlk cümle 2,5 saniyeyi geçmez, ilk 2 saniyede en az bir kesme olur.

Her yeni videoda geçerli. Kanal artık tarih ve gizem hikâyeleri yapıyor; anlatıcı ElevenLabs'teki kanalın kendi sesi "Berke", model Eleven v4 (Wow! sinyalinden itibaren; önceki iki videoda Pauly). N07'den itibaren canlı ve karakterli okuma: Stability %30, Similarity %75, Clone strength 0, metinde duygu etiketleri ([excited], [curious], [mischievously], [laughs], [amused] gibi; etiketler voice/script.txt'e yazılmaz). Hızlandırma ×1,25. **Not (9 Aralık 2026):** ses ayarı ve etiketler için `docs/ABDULLAH_KURALLARI.md` daha yenidir ve önceliklidir: Stability %12, `[whispers]` yok, hızlandırma ×1,20, final render `bash scripts/render.sh <hikâye> 3`.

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

## Efekt sesleri

- Her video için en fazla 1–2 yeni ses üretilir; önce `ses-kutuphanesi/` yeniden kullanılır. Müzik az: yeni müzik üretilmez, varsa kütüphanedeki müzik ya da motorun `score` fonu (7 Aralık 2026, Abdullah).

- Kayıtlı efektler repodaki `ses-kutuphanesi/` klasöründe, Türkçe adlı ve `README.md` kataloğuyla. Yeni ses üretmeden önce oraya bakılır; üretilen her ses (dört varyantıyla) oraya eklenir ve kataloğa yazılır. Kısa üretilir (1,5-3 sn), uzun gerekirse motorda döngüye alınır (Abdullah, 4 Aralık 2026).

## Render

- **Final render Mac'te, lokalde alınır** (Abdullah, 4 Aralık 2026: "bunu hep unutuyorsun"). Claude bulutta sadece düşük çözünürlüklü kontrol kareleri (stills) alır; ses miksini (audio/mix.wav) hazırlayıp Mac'e koyar, sonra Abdullah'a komutu verir: `cd ~/Downloads/shorts-atolyesi-git/shorts-atolyesi && bash scripts/render.sh <hikaye> 3`.
- Reddit (ELI5) serisi varsayılan seridir: Abdullah başka bir şey demedikçe sıradaki video bu seriden seçilir.

## Ses seviyesi kuralı (kalıcı, 4 Aralık 2026)

- Anlatıcının sesi her zaman en önde. Konuşurken müzik + efekt toplamı sesin en az **14 dB altında** kalır.
- Konuşma boşluklarında efektler parlayabilir ama sesin ortalamasını **geçemez** (en fazla aynı seviye).
- Bunu `engine/audio/mix.py` içindeki **BED LIMITER** otomatik yapar; her videoda geçerli. Hikâyede `sfxlevel` ne kadar yüksek yazılsa da bu sınır aşılmaz.
- Bir videoda özel ayar gerekirse: `cue(0, 'bedgap', { speech: 14, gap: 0 })`. Varsayılanı düşürmeyin.
- Tavan sesin O ANKİ seviyesine göre hesaplanır: fısıltıda arka plan da onunla birlikte kısılır. Konuşma, sesin kendi ortalamasına göre algılanır (fısıltı da konuşma sayılır); 0,6 sn altındaki duraklamalar da konuşma sayılır.
- Sürekli zemin sesleri (kaynama, rüzgâr, dalga, tıslama) tek seferlik efektlerden kısık tutulur: döngü sesleri için gain 0,4-0,9.
- Anlatıcının sesi miksten önce seviyelenir (kısık heceler yukarı, yüksekler aşağı, hafif parlaklık). Ses böylece arka plana göre daha net ve öne çıkar.
- Genel ses: YouTube standardı -14 LUFS, tepe -1 dB. mix.py otomatik ölçüp ayarlar.
- Müzik ayrıca kendi tavanına tabi: konuşurken sesin 20 dB altında, boşlukta 8 dB altında. Efektlere yer kalsın diye müzik efektlerden hep daha kısık. Ayar: `bedgap` içinde `music: 20`.

## Görsel kalite (4 Aralık 2026, threejs-skills ile)

- Yeni hikâyeler `export const QUALITY = { msaa: 4, ao: { strength: .85, radius: .32 }, fxaa: true }` ile başlar: dünya için çoklu örnekleme (MSAA), köşelerde ve temas noktalarında yumuşak gölge (SSAO), son karede kenar yumuşatma (FXAA). Eski hikâyeler aynen render olur.
- Gökyüzü düz renk değil: güneşi parlayan (bloom) gradyan kubbe shader'ı (`skyDome`, örnek: `stories/everest-kaynama/story.js`). Uzak şeyler sis ile gökyüzü rengine kayar (hava perspektifi).
- Gölgeler: `shadow.radius = 3` (yumuşak PCF), `normalBias` ile sivilce yok.
- İki uzak set varsa her biri yalnızca kendi dünyasını görsün (`group.visible`), yoksa bir setin denizi diğerinin ufkunda görünür.
- Kaynak: CloudAI-X/threejs-skills (lighting, postprocessing, materials). Motorumuz three r170; skill'ler r186'yı anlatıyor, isim farklarına dikkat (ör. RGBELoader / HDRLoader).

## Kontrast kuralı (7 Aralık 2026, Abdullah)

- Arka plan sarı ya da sıcak tonluysa (16.40 altın ışığı, krem duvar), önündeki eşyalar sarı olmaz: perde, çerçeve, pervaz gibi şeyler **beyaz**, ahşaplar daha koyu ve doygun olur. Sarı üstünde sarı eşya kaybolur.
- Genel ilke: her eşya arkasındaki yüzeyden renk ya da parlaklıkla ayrılmalı. Render öncesi kareye bakıp "bu eşya duvardan ayrılıyor mu" diye kontrol et.

## Gerçek modeller ve yerleşim (7 Aralık 2026)

- Eşyalar mümkünse Poly Haven'dan (CC0) gelir: `assets/polyhaven/`, indirme `tools/polyhaven_indir.py`. Poly Haven'da olmayan şey (araba gibi) Khronos glTF örneklerinden ya da başka bir CC0 kaynaktan alınır; elle çizilmez.
- Göz kararı yerleştirme yok: modelin ölçüsü alınır, `sitOn()` ile yüzeye oturtulur (kırlent minderde, vazo sehpada). Karakter kartı (köpek) oturduğu yüzeye indirilir ve altına temas gölgesi konur.
- Kapı boşluğu duvarla birebir uyumlu olmalı; kapı tam açılır, karakter kapının ya da duvarın içinden geçmez.
- Karakterin tuttuğu şey (kamera, tişört) havada durmaz: eline 3D kol (`Arm3D`) bağlanır.
- Bir eşya başka bir eşyanın içine girmez (tablo perdeye, kırlent karaktere değmez). Render öncesi kareler bu gözle kontrol edilir.
- Kamerada uzun duraksama yok: 2 saniyeden uzun aynı kadraj kalmasın; yakınlaştır, açı değiştir, alçak açı ya da yan açı kullan.
