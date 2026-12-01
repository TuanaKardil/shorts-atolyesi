// Valuable Minds kanal profili: motorun okuduğu kısım (altyazı ve fontlar).
// Bir hikâye bunu `export const KANAL = 'valuable-minds';` satırıyla alır. Hikâyedeki CAPTION her anahtarda önce gelir.
// Kuralların yazılı hâli: KANAL.md

export const FONTS = [
  { family: 'Lilita One', url: '/engine/fonts/LilitaOne-Regular.ttf' },
  { family: 'Anton', url: '/engine/fonts/Anton-Regular.ttf' },
];

// Herkes beyaz kullanıyor; biz sarı. Kelime kelime çıkar (motorun varsayılanı).
// Font seçenekleri: '"Lilita One"' (yuvarlak, çizgi film) ya da '"Anton"' (dar, sert; upper: true ile).
export const CAPTION = {
  font: '"Lilita One", "Segoe UI Black", sans-serif',
  weight: 400,
  size: 96,
  color: '#ffe14d',      // üst: sıcak sarı
  color2: '#ffb31f',     // alt: turuncuya kayan sarı (hafif degrade)
  stroke: '#2a1a2c',     // karakterlerin mürdüm çizgisiyle aynı renk
  strokeK: .24,
  y: .70,
};
