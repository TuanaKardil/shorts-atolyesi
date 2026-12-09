# Dış skill'ler ve kütüphaneler (8 Aralık 2026'da eklendi)

Temel motorumuz **three.js** olarak kalıyor (`engine/`). Aşağıdakiler gerektiğinde açılıp kullanılır. Hepsi açık lisanslı; her klasörde kendi LICENSE dosyası var.

| Ne | Nerede | Lisans | Bizde ne işe yarar | Ne zaman |
|---|---|---|---|---|
| **N8AO** (N8python/n8ao) | `engine/vendor/n8ao/` | CC0 | three.js için yüksek kaliteli ortam gölgesi (AO): eşyaların yere ve duvara değdiği yerde yumuşak temas karanlığı. three r161+ ister (bizde r170), WebGL2. | Bizim `post.js` içindeki basit AO'nun yerine ya da yanına denenecek; gerçek modellerle (Poly Haven) temas gölgesini güçlendirir |
| **img2threejs** | `docs/dis-skills/img2threejs/` | Apache 2.0 | Tek bir fotoğraftaki nesneyi three.js koduna (THREE.Group) çevirir. Sert yüzeyli nesnelerde güçlü, karakterlerde stilize. | Poly Haven ve Khronos'ta olmayan bir nesne gerektiğinde (E12'deki araba gibi). Kurulum: `npx --yes img2threejs@latest install` |
| **motion-design-skill** (LottieFiles) | `docs/dis-skills/motion-design-skill/` | MIT | Zamanlama ve easing tabloları, Disney'in 12 animasyon ilkesi, hareket kişiliği, koreografi | Karakter ve kamera hareketlerini, yazı animasyonlarını tasarlarken |
| **design-motion-principles** | `docs/dis-skills/design-motion-principles/` | MIT | Animasyonu denetler, "AI-slop" hareketleri (her şeyin nabız gibi atması, gereksiz stagger) ayıklar | Render'dan önce hareket kontrolü; özellikle ekran yazıları ve kartlar |
| **gsap-skills** (GreenSock) | `docs/dis-skills/gsap-skills/` | MIT; GSAP artık tamamen ücretsiz | Zaman çizelgesi (timeline), easing, yazı bölme (SplitText) | Ekran yazılarının ve kartların animasyonu; bizim kare bazlı motorumuzda `timeline.seek(t)` ile kullanılabilir |
| **pixijs-skills** | `docs/dis-skills/pixijs-skills/` | MIT | PixiJS v8: hızlı 2D WebGL çizim, filtreler | 2D yoğun sahneler (çok sayıda parçacık, 2D efekt katmanı) gerekirse |
| **manim_skill** | `docs/dis-skills/manim_skill/` | MIT | Manim: 3Blue1Brown tarzı matematik/diagram animasyonu (MP4 çıkar) | Bir hikâyede grafik, formül ya da diyagram sahnesi gerekirse; ayrı render edilip videoya katman olarak eklenir |

## Eklemediklerimiz ve nedeni
- **react-three-fiber (pmndrs)**: three.js'i React bileşenleriyle yazmaya yarar. Bizim motor düz three.js ve kare kare çekim yapıyor; React katmanı bir şey kazandırmaz, karmaşıklık ekler. İşimize yarayan tek parçası ekosistemindeki **drei** kütüphanesinin `ContactShadows` / `AccumulativeShadows` teknikleri; gerekirse bu teknikleri düz three.js'e taşırız (MIT).
- **Babylon.js**: three.js'in rakibi, ayrı bir motor. Geçmek bütün motoru baştan yazmak demek; şu an gerek yok.

## Temas gölgesi kuralı (8 Aralık 2026, Abdullah: "temas gölgesi illa olsun")
- Her karakterin altında temas gölgesi var (`Toon.shadow`, koyuluk .48). Karakter yatarsa, oturursa ya da zıplarsa gölge gövdeyi takip eder (E23'te devrilen yürüyüşçü, E12'de köpek).
- Her gerçek model yere/masaya oturur ve gölge düşürür (`castShadow/receiveShadow`); temas karanlığı AO ile gelir.
