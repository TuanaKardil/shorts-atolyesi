# Bir videonun etapları (E12 "One Sweaty T-Shirt Broke This Dog's Clock" ile oturdu, 7 Aralık 2026)

Bu dosya bir Short'un baştan sona hangi sırayla yapıldığını ve E12'de karşılaşılan her hatanın sebebini ve çözümünü tutar. Yeni videoya başlarken buradan git. Örnek hikâye: `stories/kopek-zaman/`.

## 1. Hikâye ve kanca
1. Sıradaki hikâyeyi `kanallar/valuable-minds/hikayeler/eli5_hikayeleri_2026.md`'den al (varsayılan seri: Reddit ELI5).
2. Bilgiyi doğrula, şaşırtıcı bir son (twist) olsun. Kaynakları hikâye kaydına yaz.
3. **Açılış kancası:** ilk 1–2 saniye açıklamasız, şok edici bir olay (KANAL.md "Açılış kancası"). Yazıp Abdullah'a göster: `Açılış kancası: ...`. Onay gelmeden üretime geçme.
4. Zor bir görsel varsa (E12'de "terli tişörtü köpeğe sallamak") önce birkaç saniyelik **yapılabilirlik denemesi** render et, onay al.

## 2. Ses
1. ElevenLabs: Berke, Eleven v4, Stability %12, Similarity %75. Genel izin var; ağır harcamada sor.
2. `ffmpeg` → raw.wav (24 kHz mono) → `tools/hece_hizala.py` → `tools/bosluk_kes.py` (1.2) → tekrar hizala → `tools/zarf.py`.
3. Fısıltıları hizalayıcı kaydırabilir: `env.json`'a bakıp `words.json`'u elle düzelt.

## 3. Set: gerçek modeller (E12'de oturdu)
- Eşyalar **Poly Haven'dan (CC0)**: `cd assets/polyhaven && python3 ../../tools/polyhaven_indir.py <ad> ...` (1k glTF). Liste ve notlar: `assets/polyhaven/README.md`.
- Poly Haven'da yoksa başka bir CC0 kaynak (E12'de araba: Khronos ToyCar, `assets/khronos/`). **Elle çizme.**
- Hikâyede: `ph(name, {s, pos, ry, tint})` yükler; `phMat(name, files, repeat, opts, lambert)` zemin/duvar/kumaş dokusu.
- **Göz kararı yerleştirme yok.** Modelin ölçüsünü al (gltf'ten köşe noktaları), yüzeye `sitOn(obj, [x, y, zArka])` ile oturt. Örnek: kanepe oturağı y .46 ölçüldü, kırlentler `sitOn` ile minderde.
- Karakter kartının ayakları kartın altından yukarıda çizilir: kartı o kadar indir (köpek oturuyor .045, yatıyor .02) ve altına **temas gölgesi** koy.
- Duvar parlak çıkarsa: duvarlarda Lambert + sadece normal haritası (kabartı), renk bizim boyamız.
- **Kontrast kuralı:** sarı/sıcak arka planın önündeki eşya beyaz ya da belirgin koyu olur; sarı üstüne sarı yok (KANAL.md).
- Saatler gibi hareketli parçalar: modelin kendi parçasını döndür (ibrelerin dinlenme açısını geometriden ölç).
- Marka/yazı: modelin dokusunda marka varsa sil (E12'de saat yüzündeki yazı).

## 4. Kamera
- 2 saniyeden uzun aynı kadraj yok. Yakınlaştır, açı değiştir, alçak açı, yan açı (E12'de adamın girişi: saate yakınlaşma → kapıda alçak açı → karşılaşmaya yaklaşma).
- En fazla bir sert kesme; video bir karakterde biter. Yüzler kadrajın içinde (güvenli alan x %8–84, y %10–64).

## 5. Kareler ile kontrol (render'dan önce, her değişiklikten sonra)
`node render.mjs <hikâye> --stills=... --scale=0.4 --cols=8` ile kare tablosu al ve şunlara tek tek bak:
- Bir şey başka bir şeyin içine giriyor mu? (tablo perdeye, kırlent köpeğe, karakter kapıya/duvara)
- Bir şey havada mı? (köpek, tutulan kamera, tişört)
- Kapı boşluğu duvarla eşleşiyor mu, kapı tamamen açılıyor mu?
- Ekranda düz bir çizgi var mı (duvar üst kenarı, şeffaf kartların kenarı)?
- Eşya arka plandan ayrılıyor mu (kontrast)?
- Kartlar (araba ikonu vb.) gösterdikleri şeyi kapatıyor mu?

## 6. Ses efektleri ve mix
- Efektler ElevenLabs'ten, 2,2 sn; her biri `ses-kutuphanesi/`'ne Türkçe adla ve README kaydıyla girer. Varyantları RMS ile seç.
- `node render.mjs <hikâye> --cues` → `python3 engine/audio/mix.py stories/<hikâye>`; hedef -14 LUFS, ses her zaman üstte.

## 7. Render (her zaman Abdullah'ın Mac'inde)
- Önizleme: `bash scripts/render.sh <hikâye> 2`, final: `... 3`.
- Final'den sonra dosyayı kontrol et: 1080x1920, süre, -14 LUFS, birkaç kare.

## 8. Yayın (ayrıntı: `docs/YAYIN.md`)
- Başlık: kanalın tutan başlıkları olay anlatan, merak bırakan cümleler ("A Whale Swallowed Him... Then Spat Him Out 🐋"). Seçenekleri Abdullah'a sor.
- Yükleme, planlama ve yorum Abdullah'ın onayıyla.

---

## E12'de bulunan hatalar: sebep → çözüm

| Hata | Sebep | Çözüm |
|---|---|---|
| Görseller çok basit | Mobilya düz kutular, duvarlar dokusuz | Poly Haven modelleri ve dokuları |
| Kırlentler koltuğa oturmamış, köpeğin üstüne gelmiş | Göz kararı yerleştirme | Model ölçüldü, `sitOn`; kırlentler kanepenin iki ucuna |
| Köpek koltukta havada | Çizimdeki patiler kartın altından 4 cm yukarıda | Kart indirildi + temas gölgesi |
| Adam kapının içinden geçiyor, kapı yarım açılıyor | Duvardaki boşluk kapı çerçevesiyle eşleşmiyordu (solda delik, sağda kapıyı örten duvar) | Duvar parçaları çerçeveye göre yeniden kuruldu; kapı 102° açılıyor |
| Perde kızın kafasının önünde, tablo tişörtün içinden görünüyor | Motor yardımcı geçişlerde kesik kartın (tişört) tamamını dolu sayıyordu | `engine/src/post.js`: kesik kartlar kendi alfasıyla, şeffaflar hiç çizilmiyor (bütün videolar için düzeldi) |
| Saatin arkasında köşe gibi bir çizgi | Şeffaf koku kartlarının kenarları ve duvarın üst kenarı çizgi olarak çiziliyordu | Aynı `post.js` düzeltmesi + duvarlar 5 m |
| Kamera havada | Kamera hiçbir şeye bağlı değildi | Omuzda, yan dönük, `Arm3D` el objektifte |
| Araba elle çizilmiş | Poly Haven'da araba yok | Khronos ToyCar (CC0) bir kez render edilip resim olarak kullanıldı (`carPicture`) |
| Kırmızı çarpı arabayı kapatıyor | Çarpı çok kalın ve araba ile aynı anda | Önce araba, sonra ince beyaz kenarlı çarpı |
| Adamın kafasının yanında saç | Şapka yokken "hair" kafanın arkasına yama çiziyor | Bere takıldı (karakterde `hair` sadece şapkayla kullan) |
| Tablo perdenin içinde | Yerleşim | Tablo perdeden uzağa |
| Sarı üstüne sarı eşyalar | Sıcak ışık + krem eşyalar | Kontrast kuralı: perdeler beyaz, ahşap koyu |
| Adamın girişinde uzun duraksama | Aynı kadraj 2 sn'den uzun | Üç hızlı açı |
| Sallanan tişört saydam görünüyor | Hareket bulanıklığı (çok hızlı sallama) | Sallama yavaşlatıldı; daha da yavaş = daha net |
| E15: uçaktaki sandık ofis masasına ışınlandı / kabinin dışına çıktı | Grup içindeki nesneye `sitOn` ilk karede uygulandı; grubun dünya matrisi henüz hesaplanmamıştı | `sitOn` artık `o.updateWorldMatrix(true, true)` ile başlıyor; hedef x/z her zaman dünya koordinatı |
| E15: cepteki kalem görünmüyor | Altyazı ve POP! yıldızı tam cep hizasına düşüyor | Kamera cebi altyazının üstüne alacak kadar geri; POP yana |
| E15: kamera sırası karıştı | `t('So', 2)` "fits so tight"e denk geldi | `t('So', 3)`; kelimenin kaç kez geçtiğini say |
| E04: yatan hasta yataktan kayboluyor | Kart her karede kameraya döner ve ayak ucunun etrafında döner; yatan 1,7 m'lik kart 45° açıda kafayı yatağın dışına savurur | Yatan karakterde `mesh.rotation.y = 0` sabit; kart yatağın boyuna paralel kalır, kameralar ön yarıdan bakar |
