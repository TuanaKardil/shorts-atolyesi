# Yayın: YouTube'a yükleme ve sonrası

Yükleme, zamanlama, açıklama ve yorum kanal sahibinin hesabında yapılır. Ajan (Claude) bunları tarayıcıdan yapabilir ama **her adım için kanal sahibinin açık onayı gerekir**: yayınlamak, zamanlamak, yorum yazmak, mevcut videoyu değiştirmek.

## Kontrol listesi

1. **Final dosya:** 1080×1920, sesli, tam boy (`render.sh ... 3`). Yarım boy taslak yüklenmez.
2. **Son izleme:** baştan sona sesli izleyin. Yüzler kadrajda mı, altyazı yüzü kapatıyor mu, efektler duyuluyor mu, video bir karakterle mi bitiyor.
3. **Ölçüm:** `python tools/olc.py stories/<ad>/out/<ad>.mp4 kanallar/<kanal>/referans_olcum.json`. Aralık dışı ölçü varsa kanalın "bilerek farklı" listesinde mi, bakın.
4. **Başlık ve açıklama:** kanalın `KANAL.md` şablonuyla. Birimlerde metrik parantez, yazım hatası kontrolü.
5. **Yükleme:** YouTube Studio → Oluştur → Video yükle. Dosyayı kanal sahibi seçer (tarayıcı eklentisi büyük dosyayı kendisi yükleyemiyor; ~4 MB sınırı var).
6. **Ayrıntılar:** başlık, açıklama, "Çocuklar için değil", gerekirse "Değiştirilmiş ya da sentetik içerik" sorusu (animasyon olduğu açık, genelde "hayır").
7. **Görünürlük:** Planla → tarih ve saat (kanalın saat dilimiyle; Valuable Minds için 20:00 TSİ).
8. **Sabitlenmiş yorum:** video yayına girdikten sonra yazılır ve sabitlenir (planlı videoya önceden yorum yazılamaz). İzleyiciyi denemeye ya da cevap vermeye çağıran tek soru.
9. **Kayıt:** kanalın `YAYINLAR.md` dosyasına kod, link, tarih, sürüm.

## Tuzaklar

- Yükleme penceresinde Escape tuşu pencereyi kapatır. Video kaybolmaz, taslak olarak kalır: İçerik listesinden açıp devam edin.
- Planlı bir videonun dosyasını değiştirmek için YouTube dosya değiştirmeye izin vermez: eskisini silip yenisini aynı başlık, açıklama ve saatle yeniden yüklemek gerekir. Silme geri alınamaz; önce kanal sahibine sorun.
- Açıklamada "Perelman's classic" tekil yazılır.

## E12'den (7 Aralık 2026)
- Valuable Minds, Chrome'da **ayrı bir Google hesabında**. Studio "izniniz yok" derse: avatar → Hesap değiştir → Valuable Minds. Kanal ID: `UCH-NO-zXqzd4f9X_nHKsD_Q`.
- Claude tarayıcıya en fazla 3,8 MB dosya verebiliyor; video dosyasını Studio'da **Dosya seç** ile Abdullah seçer, gerisini (başlık, açıklama, ayarlar, planlama) Claude yapar.
- Açıklamada son hashtag'i yazınca öneri listesi açılır; yanlış tıklanırsa `#shorts` `#shortsviral` olur. Son hashtag'den sonra boşluk bırak ve metni kontrol et.
- Saat alanına yazınca Enter işe yaramıyor; alanın dışına tıkla, sonra saati kontrol et.
- Yapay zekâ beyanı: anlatıcı klon ses olduğu için "Evet".
- Sabit yorum ancak video yayına girince yazılabiliyor: yayın saatinden 5 dk sonrasına hatırlatma kur.
- **Escape tuşuna basma** (E15, 8 Aralık 2026): açıklamada hashtag önerisini kapatmak için Escape'e basınca yükleme penceresi kapanıyor, video taslak olarak kalıyor. Hashtag'in sonuna boşluk koymak yeter; kapanırsa İçerik → Shorts → "Taslağı düzenle" ile devam.
