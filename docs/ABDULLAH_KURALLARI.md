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
- **Yerleşim ölçülerek:** hiçbir şey havada durmaz, başka bir şeyin içine girmez, karakterin önüne geçmez; kapı duvarla eşleşir ve tam açılır; tutulan nesneye el bağlanır.
- **Kontrast:** sarı/sıcak arka planın önündeki eşya beyaz ya da belirgin koyu; sarı üstüne sarı yok.
- Bilgi kartları (ikon + çarpı gibi) gösterdikleri şeyi kapatmaz: önce nesne görünür, sonra işaret gelir.
- Karakter ayrıntısı saçma durmamalı (E12: şapkasız adamın kafasının yanında saç yaması → bere).
- Yumurta kafa stili bizim; başka kanalın çizgi stilini kopyalamayız (referanstan ölçeriz, kopyalamayız).

## Yayın
- Başlık ve açıklama: `docs/BASLIK.md`. Claude bir başlık seçer, 3 alternatif sunar, Abdullah seçer.
- Akşam 20:00 (TSİ) yayın, günde bir video. Sabit yorum yayından sonra, izleyiciye soru sorar.
- Yükleme ayrıntıları ve tuzaklar: `docs/YAYIN.md`.
