# Yeni bir kanal ya da yeni bir içerik türü eklemek

Bu repo tek bir kanala bağlı değil. Motor (karakterler, 3B dünya, kamera, ışık, ses sentezi, render) ortak; her kanalın kendi kuralları `kanallar/<kanal>/` içinde durur. Bilim hikâyeleri yapan Valuable Minds bir örnek. Tarih, iş dünyası, gündelik hayat, haber ya da başka bir konu için aynı motoru kullanabilirsiniz.

## 1. Kanal klasörünü aç

```bash
cp -r kanallar/_sablon kanallar/<kanal-adi>
```

`<kanal-adi>` küçük harf, tire ile: `tarih-kisa`, `is-hikayeleri`.

## 2. `KANAL.md` dosyasını doldur

En önemli kararlar:

- **Dil ve kitle:** Türkçe mi İngilizce mi; kime konuşuyoruz.
- **Ses:** anlatıcı ve yan karakter sesleri, servis (ElevenLabs, Google AI Studio...).
- **Mekân kuralları:** ne tür yerler, tabelalar, marka kullanımı.
- **Birimler ve yazılar.**
- **Başlık ve açıklama şablonu, hashtag'ler.**
- **Referans kanal:** ölçmek için seçilen bir kanal ve ondan bilerek nasıl ayrıldığınız.

## 3. `kanal.js`: altyazı imzası

Her kanal altyazıda kendi rengini ve fontunu seçsin; izleyici kanalı altyazıdan tanır. Valuable Minds sarı ve Lilita One kullanıyor. Başka bir kanal örneğin beyaz + Anton büyük harf, ya da açık mavi seçebilir. Fontlar `engine/fonts/` içinde; yeni font eklenecekse yalnızca açık lisanslı (OFL) olanlar.

## 4. Referansı ölç

`docs/OLCUM.md` adımlarıyla referans kanalın 4–5 Short'unu ölç, `referans_olcum.json`'a yaz.

## 5. İlk hikâye

```bash
cp -r stories/sandalye-meydan-okumasi stories/<yeni-hikaye>
```

`story.js` içinde `NAME`'i ve `KANAL`'ı değiştirin; `voice/` içindeki dosyaları kendi sesinizle yenileyin. Sonra kökteki `SKILL.md`'deki adımları izleyin. Claude ya da Codex'e şunu söylemek yeter:

> SKILL.md'yi ve kanallar/<kanal-adi>/KANAL.md'yi oku, <konu> hakkında bir Short yap.

## Neler ortak, neler kanala özel

| Ortak (herkes için aynı) | Kanala özel |
|---|---|
| Karakter anatomisi, ifadeler, göz kırpma | Dil, ses, aksan |
| Işık kuralları (görünen kaynak, sıcak/soğuk) | Mekân türü, tabelalar |
| Kamera hiç durmaz, kanca ilk 5 sn | Altyazı rengi ve fontu |
| Kadraj ve güvenli alan kuralları | Birim kuralı |
| Kelimeye bağlı olaylar | Başlık/açıklama şablonu |
| Render ve ses araçları | Referans kanal ve hedef ölçüler |

Bir kural iki kanalda da işe yarıyorsa `SKILL.md`'ye taşıyın; yalnızca bir kanala uyuyorsa o kanalın `KANAL.md`'sinde kalsın.
