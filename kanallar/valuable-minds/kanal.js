// Valuable Minds kanal profili: motorun okuduğu kısım (altyazı ve fontlar).
// Bir hikâye bunu `export const KANAL = 'valuable-minds';` satırıyla alır. Hikâyedeki CAPTION her anahtarda önce gelir.
// Kuralların yazılı hâli: KANAL.md

export const FONTS = [
  { family: 'Lilita One', url: '/engine/fonts/LilitaOne-Regular.ttf' },
  { family: 'Anton', url: '/engine/fonts/Anton-Regular.ttf' },
];

// Herkes beyaz kullanıyor; biz sarı. Kelime kelime çıkar (motorun varsayılanı).
// Font: Lilita One (Abdullah seçti, 1 Aralık 2026). Alternatif: '"Anton"' (dar, sert; upper: true ile).
export const CAPTION = {
  font: '"Lilita One", "Segoe UI Black", sans-serif',
  weight: 400,
  size: 96,
  color: '#fff7a8',      // üst: açık, limonata sarısı
  color2: '#ffe45c',     // alt: parlak sarı (hafif degrade, turuncuya kaçmaz)
  stroke: '#2a1a2c',     // karakterlerin mürdüm çizgisiyle aynı renk
  strokeK: .24,
  y: .70,
};
