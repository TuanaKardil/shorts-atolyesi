# Abdullah'ın kuralları (sohbetlerde düzelttiği ve öğrettiği her şey)

Bu dosya, kanal sahibinin (Abdullah) üretim sırasında tek tek düzelttiği şeylerin toplu listesidir. Her yeni videodan önce baştan sona oku. Aynı düzeltmeyi ikinci kez yaptırmak en büyük hata. Kanal ayrıntıları: `kanallar/valuable-minds/KANAL.md`. Etaplar: `docs/ETAPLAR.md`. Başlık: `docs/BASLIK.md`.

## Çalışma biçimi
- Cevaplar Türkçe, kısa paragraflar, **uzun tire (—) yok**.
- Final render **her zaman Abdullah'ın Mac'inde**. Bulutta sadece düşük çözünürlüklü kare ya da önizleme; mix.wav hazırlanır, dosyalar Mac'e yazılır, komut verilir: `bash scripts/render.sh <hikâye> 3` (önizleme `2`).
- Mac'e yazılan her dosya doğrulanır (md5/grep). Commit/push'u Abdullah yapar; komutu ver.
- Kredi: ElevenLabs'te normal kullanım için genel izin var; ağır harcamada (müzik, çok sayıda efekt) önce sor.
- Yükleme, planlama, yorum, video değiştirme: Abdullah'ın onayıyla ("paylaş", "at bunu" onaydır).
- Bitince kısa söyle: ne değişti, dosya nerede, komut ne. Bir soru en fazla.
- Hata çıktığında **sebebini bul ve söyle**, sonra düzelt (Abdullah bunu açıkça istedi: "neden bozuk olduğunu düşünüp ver").

## Hikâye ve senaryo
- Varsayılan seri: Reddit ELI5 (`hikayeler/eli5_hikayeleri_2026.md`). İngilizce, ABD ortamı, marka yok.
- Hikâye şaşırtıcı olmalı, doğrulanmış bir twist ile bitmeli. "İlkokul seviyesi" bilgi yok (E01 bu yüzden beğenilmedi).
- Konuşmada imparatorluk birimi, ekranda metrik parantez içinde: "four forty" / "4:40 PM", "18 miles (30 km)".
- **Açılış kancası** (her videoda hatırlat): ilk 1–2 saniye açıklamasız, şok edici bir olay. Balinanın karakteri yuttuğu Short gibi; E16'da önce şimşek çakmalıydı. Üretimden önce `Açılış kancası: ...` diye göster.
- **Kanca olayın ortasından sonuna** (8 Aralık 2026): izleyici olayın yarısını görür (kalem zaten titriyor ve sızıyor), sonra doruğu (patlama, ~0,35 sn) ve sonucu (leke yayılır, yüz dehşette). Kancanın planı en az ~1,1 sn tutulur, ondan önce geniş plana kaçılmaz. Patlama anında göz kırpma yok.
- **Senaryo Reddit'te yazanla** (8 Aralık 2026): metin Reddit başlığındaki cevaplardan kurulur; kendi bulduğum ek bilgileri (tarih, rakam, anekdot) eklemem. Doğrulama yine yapılır, yanlış varsa düzeltilir.
- **İlk cümle kişiyi tanıtır** (8 Aralık 2026): seyirci karakteri henüz tanımıyor; "his pen" diye başlama, "A man's pen just burst in his pocket. Why?" gibi "a man / a woman / a kid" ile başla.
- **Basit İngilizce** (8 Aralık 2026): seyirci ana dili İngilizce olmayan biri de olabilir. Zor kelime yok ("burst", "viscosity", "cork that spins" gibi); kısa cümle, günlük kelime ("exploded", "thick, like toothpaste").
- **Kelime zamanı tuzağı** (8 Aralık 2026): `t('So', n)` büyük/küçük harf ayırmaz; E15'te "fits **so** tight" ikinci 'So' sayıldı ve kamera sırası bozuldu. Bir kelimeyi kullanmadan önce metinde kaç kez geçtiğini say.
- **Seste fısıltı yok** (8 Aralık 2026): ElevenLabs'te `[whispers]` etiketi kullanma; vurgu için `[curious]` / `[excited]`.

## Ses (kalıcı)
- Anlatıcı Berke (Abdullah'ın klon sesi), Eleven v4, Stability %12, Similarity %75.
- **Ses her zaman en üstte.** Fon (müzik + efekt), sesin yerel seviyesine göre kısılır; fısıltıda da. Ortam döngüleri (su, yağmur) daha da kısık. Ses seviyelenir, mix -14 LUFS.
- Bu kural "efektler çok yüksek, sesim az kaldı", "su sesi fısıltımı bastırdı", "efektler az geldi" şikâyetlerinden doğdu: sesi kısmak da, efekti kaybetmek de hata.

## Müzik ve efekt (7 Aralık 2026)
- **Her video için en fazla 1–2 yeni ses üret.** Önce `ses-kutuphanesi/`'ne bak; oradaki sesleri yeniden kullan. Yeni ses yalnızca kütüphanede karşılığı yoksa.
- **Müziği az kullan.** Yeni müzik üretme (pahalı: 36 sn = 540 kredi). Varsa kütüphanedeki müzik (`muzik/`) ya da motorun kendi ürettiği fon (`score`), yoksa müziksiz.
- Efektler kısa (2,2 sn = 28 kredi); uzun gerekirse döngü. Her yeni ses Türkçe adla `ses-kutuphanesi/`'ne ve README kataloğuna girer.
- Komik, vurucu efektler sever ama sesin üstüne çıkmamalı.

## Görsel
- Altyazı: Lilita One, açık sarı, kelime kelime.
- Yüzler kadrajda tam; güvenli alan x %8–84, y %10–64. En fazla bir sert kesme. Video bir karakterde biter.
- Statik görüntü yok: **aynı kadraj 2 sn'den uzun kalmaz**; yakınlaştır, açı değiştir, alçak/yan açı. Karanlık gece sahnelerini azalt; en az iki ışık havası.
- **Gerçek 3D modeller:** eşyalar Poly Haven'dan (CC0), orada yoksa Khronos glTF örnekleri gibi başka CC0 kaynaktan. **Elle çizilmiş nesne yok** (E12'de elle çizilen araba reddedildi). Ayrıntı: `assets/polyhaven/README.md`, `assets/khronos/README.md`.
- **Model kaynak sırası** (8 Aralık 2026): Poly Haven → Khronos → CGTrader (cgtrader.com; yalnızca ücretsiz ve ticari kullanıma izinli lisanslı modeller, lisansı hikâye kaydına yaz; indirmek hesap ister) → img2threejs.
- **Yerleşim ölçülerek:** hiçbir şey havada durmaz, başka bir şeyin içine girmez, karakterin önüne geçmez; kapı duvarla eşleşir ve tam açılır; tutulan nesneye el bağlanır.
- **Temas gölgesi her zaman** (8 Aralık 2026): her karakterin ve eşyanın değdiği yerde yumuşak bir gölge olur; karakter yatar/oturur/zıplarsa gölge onu takip eder. Ayrıntı: `docs/dis-skills/README.md`.
- **Kontrast:** sarı/sıcak arka planın önündeki eşya beyaz ya da belirgin koyu; sarı üstüne sarı yok.
- Bilgi kartları (ikon + çarpı gibi) gösterdikleri şeyi kapatmaz: önce nesne görünür, sonra işaret gelir.
- Karakter ayrıntısı saçma durmamalı (E12: şapkasız adamın kafasının yanında saç yaması → bere).
- **Açılar ve yaklaşma** (8 Aralık 2026): karakteri hep karşıdan, göz hizasından çekme. Alçak açı, 3/4 yan, yukarıdan bakış, masa hizası karıştır. Her plan belirgin yaklaşsın (creep ~.5–.9); vurucu anda hızlı zoom (punch-in), sürpriz cümlede hafif yatık kamera. Ön plandaki eşya (lamba kolu, dizüstü) yüzü kesmesin: her yeni açıyı karede kontrol et.
- **Yatan karakter önden çekilir** (E04, 8 Aralık 2026): kart düz; yandan ya da yukarıdan bakınca "tek boyutlu" görünür. Yatan karakterde kamera önden ±20° içinde kalır; çeşitlilik yükseklik ve mesafeyle sağlanır.
- **Eşyalar gerçek yüzeye oturur** (E04): masa örtüsü gibi kabarık yüzeylerde kutunun tepesi yüzey değildir; `settle()` ile altına ışın atıp gerçek yüzeyi bul. Masada havada eşya yok.
- **Ferah setler** (E04): oda dar olmasın ("klostrofobi"); duvarlar karakterlerden en az ~2,5–3 m geride, yüksek tavan, geniş planlar uzaktan.
- **Soyut anlatımlar açık olsun** (E04 beyin): her parçanın adı yazsın, sinyal bir yerden bir yere gözle izlenebilsin, ne olduğu ekranda iki kelimeyle söylensin (AWAKE: PARTS TALKING).
- **Altyazı tek kelime** (9 Aralık 2026): kısa kelimeler bir sonrakiyle birleşmez ("No calls," birlikte gelmişti). `engine/src/captions.js` artık her kelimeyi tek tek gösterir.
- **Motorun ürettiği müzik yok** (9 Aralık 2026): `score` fonu "Claude sesi" gibi duruyor. Kütüphanedeki kayıtlı müzik (`ses-kutuphanesi/muzik/`) `score: 'file'` + `musicfile` ile, kısık (~sesin 25 dB altı). Ses bir tık daha önde (bedgap speech 16).
- **Canlı renk** (9 Aralık 2026): soluk fon yok. Duvarlar doygun bir renk, karakterlerin kıyafeti duvardan ayrılan bir renk, arkada sıcak bir vurgu (ışıklı koridor, gece penceresi).
- **Arka dünya dolu** (9 Aralık 2026): boş duvar bırakma; raf, saat, bitki, tablo, büfe, pencere gibi gerçek modellerle doldur.
- **Efektler kaliteli** (9 Aralık 2026): kesik çizgi gibi "ucuz" işaretler yok; parlayan, kuyruklu, kıvılcımlı efektler.
- **Son onaydan sonra final** (9 Aralık 2026): Abdullah düzeltmeleri verdikten sonra önizleme değil, doğrudan final komutu (`render.sh <ad> 3`).
- **Açılış sesli ve sinematik** (9 Aralık 2026): kancada mutlaka güçlü ses olur (kalp atışı, darbe/braam, yükselen ton). E04: ekran kalp atışıyla nabız gibi atar, göz kapakları kapanır, "sev..."de karanlık + braam, sonra geniş plana açılış.
- **Videoda bol efekt** (9 Aralık 2026): her ekran yazısı, her vurucu an bir sesle gelir (zap, boom, stamp, trombone, buzz/ding...). Efektler sesin ~19 dB altında; müzik ~22 dB altında, kancadan sonra başlar.
- **Altyazı her zaman en üstte**: `main.js` önce efekt katmanını, sonra altyazıyı çizer.
- Yumurta kafa stili bizim; başka kanalın çizgi stilini kopyalamayız (referanstan ölçeriz, kopyalamayız).

## Yayın
- Başlık ve açıklama: `docs/BASLIK.md`. Claude bir başlık seçer, 3 alternatif sunar, Abdullah seçer.
- Akşam 20:00 (TSİ) yayın, günde bir video. Sabit yorum yayından sonra, izleyiciye soru sorar.
- Yükleme ayrıntıları ve tuzaklar: `docs/YAYIN.md`.

## Araçlar
- Temel motor three.js. Gerektiğinde: N8AO (AO), img2threejs (fotoğraftan nesne), motion-design / design-motion-principles / gsap / pixijs / manim skill'leri. Liste ve ne zaman kullanılacağı: `docs/dis-skills/README.md`.
