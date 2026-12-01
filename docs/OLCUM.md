# Ölçüm: referans kanala göre nerede duruyoruz

"Göze düz geliyor", "karanlık", "ucuz duruyor" gibi hisler önce bir sayıya çevrilir, sonra düzeltilir, sonra yeniden ölçülür. Her turda en büyük açık kapatılır, bir seferde bir şey.

## İki tür ölçü

1. **Stil ölçüleri** (`docs/STIL_KITABI.md`, `docs/analiz/`): yumurta kafa tarzının 10 referans Short'undan kare kare ölçülen kamera, ışık, hale, renk ailesi, çizgi kalınlığı, yüz oranları. Motorun ve her hikâyenin temel hedefi.
2. **Kanal ölçüleri** (`kanallar/<kanal>/referans_olcum.json`): kanalın seçtiği referans kanalın 4–5 Short'undan, video başına 10 kare. Sekiz sayı:

| Ölçü | Ne | Formül (270×480'e küçültülmüş karede) |
|---|---|---|
| parlaklık | Ortalama aydınlık | ortalama luma / 2,55 |
| karanlık alan % | Çok koyu piksellerin payı | Y < 30 |
| parlak alan % | Çok açık piksellerin payı | Y > 85 |
| doygunluk | Renklerin canlılığı | ortalama HSV S × 100 |
| kontrast | Aydınlıkların yayılımı | Y'nin standart sapması |
| sıcaklık | Sarı-turuncu mu mavi mi | ortalama (R − B) / 2,55 |
| siyah çizgi/leke % | Gri olmayan saf koyu alan | Y < 14 ve S < 0,6 |
| renklilik | Hasler-Süsstrunk ölçüsü | √(σrg² + σyb²) + 0,3 √(μrg² + μyb²) |

## Referansı ölçmek

1. Referans kanalın 4–5 popüler Short'unu YouTube'da açın.
2. Chrome DevTools → Console, `tools/olc_youtube.js` içeriğini yapıştırın. 10 karenin ölçüsünü yazar.
3. Bütün karelerin ortancasını ve çeyrek aralığını (p25–p75) `referans_olcum.json`'a yazın (Valuable Minds dosyası örnek).

Bu yöntem videoyu indirmez; yalnızca tarayıcıda oynayan karenin piksellerini okur.

## Kendi videonu ölçmek

```bash
python tools/olc.py stories/<ad>/out/<ad>.mp4 kanallar/<kanal>/referans_olcum.json
```

Her ölçü için "aralıkta / DÜŞÜK / YÜKSEK" yazar. Kanalın `KANAL.md` dosyasındaki "bilerek farklı" ölçüler aralık dışında kalabilir.

## Örnek: F04'ü aydınlatmak (1 Aralık 2026)

| Ölçü | Önce (v4) | Sonra (v5) | Ricks Clips aralığı |
|---|---|---|---|
| parlaklık | 36,4 | 45,2 | 44,1–53,0 |
| karanlık alan % | 51,2 | 24,3 | 13,3–31,8 |
| siyah leke % | 12,3 | 3,2 | 0,7–3,7 |
| kontrast | 25,4 | 23,5 | 17,2–22,2 |
| doygunluk | 47,3 | 39,7 | 32,5–53,5 |
| renklilik | 80,3 | 78,4 | 51,3–99,6 |

Ne yapıldı:

- `post.js`'e `gamma` eklendi (look içinde `gamma: .8`): koyu ve orta tonları açar, beyazları yerinde bırakır.
- Zemin ve duvar renkleri açıldı; hemisfer dolgu ışığı 1,7'ye çıkarıldı (açıklama bölümünde 0,8'e iner, iki ışık ruhu korunur).
- Vinyet 0,22'den 0,10'a indi; açıklamada 0,24'e çıkar.

Sıradaki açık: kontrast ve parlak alan payı biraz yüksek (`docs/YAPILACAKLAR.md`).
