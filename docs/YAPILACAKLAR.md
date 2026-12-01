# Yapılacaklar (onaylanmış, sırada)

Abdullah'ın onayladığı, henüz yapılmamış işler. Bitince buradan silip ilgili dokümana kural olarak yazın.

## Kadraj denetleyicisi (öncelikli)

Render'dan önce, koddan çalışan bir kontrol: her karede (ya da her 5 karede bir)

- kenarda kesilen yüz (bir kafa kadrajın dışına taşıyor),
- altyazının altında kalan yüz (yüz %62–78 yüksekliğinde ve altyazı görünürken),
- kenardan sızan karakter parçası (görünür alanı %15'ten az olan kart),
- kameranın bir duvarın ya da nesnenin içinde olması,
- güvenli alanın (x %8–84, y %10–64) dışına çıkan yazı ve oklar.

Plan: `Toon.place()` her karede kafanın ekrandaki kutusunu `window.__frameInfo` içine yazar; `render.mjs --check` kareleri çizmeden bu bilgiyi toplar ve sorunlu saniyeleri listeler.

## Kendi çizgi ve şekil dilimiz

Kit'in çizgi stilini kopyalamadan, daha iyisi. Fikirler:

- Karakter dış çizgisinde basınç: altta kalın, üstte ince (ölçülü kural zaten var: 3 kat), uçlarda sivrilen çizgi.
- Dünya çizgisinde mesafeye göre incelme ve hafif renkli mürekkep (siyah yerine yüzeyin koyu tonu).
- Şekillerde "yumuşak geometri": köşeler hafif yuvarlak, kapı ve masa gibi nesnelerde hafif eğrilik.

Önce iki üç öneri tek karede yan yana gösterilir, Abdullah seçer.

## Küçük ayarlar

- Video son kelimeden 0,1–0,5 sn sonra bitsin (şu an +1,0 sn).
- Kontrast 23,5 → 22 altına; parlak alan %9,7 → %8 altına (F04 ölçümü).
- Altyazı fontu: Lilita One mı Anton mı, Abdullah seçecek (varsayılan Lilita One).

## Arşiv

- F01 ve F02'nin proje dosyaları başka sohbette kaldı; bulunursa `stories/` altına eklenmeli.
