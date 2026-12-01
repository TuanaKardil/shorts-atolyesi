# Fontlar

Altyazı fontları repoda duruyor, böylece render her bilgisayarda aynı çıkar (sistem fontuna bağlı kalmaz).

| Dosya | Karakter | Lisans |
|---|---|---|
| `LilitaOne-Regular.ttf` | Yuvarlak, tombul, çizgi film havası | SIL Open Font License (`OFL-LilitaOne.txt`) |
| `Anton-Regular.ttf` | Dar, uzun, sert başlık havası | SIL Open Font License (`OFL-Anton.txt`) |

Kaynak: github.com/google/fonts. Yeni font eklerken yalnızca OFL ya da Apache lisanslı fontları kullanın ve lisans dosyasını yanına koyun.

Kanal profilinde (`kanallar/<kanal>/kanal.js`) şöyle kullanılır:

```js
export const FONTS = [{ family: 'Lilita One', url: '/engine/fonts/LilitaOne-Regular.ttf' }];
export const CAPTION = { font: '"Lilita One", sans-serif', weight: 400 };
```
