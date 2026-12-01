// captions.js — one word (or a short pair) at a time, synced to the voice (STIL_KITABI §6).
// Heavy word, dark stroke + soft shadow, centred at 70 % of the height.
// Options come from the channel profile (kanallar/<kanal>/kanal.js -> CAPTION) and the story (export const CAPTION),
// the story winning: { font, weight, size, y, color, color2 (gradient bottom), stroke, strokeK, upper }.
export function groupWords(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i], n = words[i + 1];
    const bare = w.word.replace(/[^\p{L}\p{N}]/gu, '');
    if (n && bare.length <= 3 && !/[.,:;!?"]$/.test(w.word) && (w.word + ' ' + n.word).length <= 14) {
      out.push({ text: w.word + ' ' + n.word, start: w.start, end: n.end }); i++;
    } else out.push({ text: w.word, start: w.start, end: w.end });
  }
  for (let i = 0; i < out.length; i++) out[i].until = out[i + 1] ? out[i + 1].start : out[i].end + .4;
  return out;
}

export function drawCaption(g, groups, t, W, H, { font = '"Segoe UI Black", "Fira Sans Black", "Arial Black", sans-serif', weight = 900, size = 86, y = .70,
  color = '#ffffff', color2 = null, stroke = '#140c1c', strokeK = .26, upper = false } = {}) {
  const c = groups.find(c => t >= c.start - .02 && t < c.until);
  if (!c) return;
  let text = c.text.replace(/^"|"$/g, '').replace(/"/g, '');
  if (upper) text = text.toUpperCase();
  const age = t - c.start, pop = age < .07 ? 1.06 - age / .07 * .06 : 1;
  const s = size * W / 1080 * pop;
  g.save();
  g.font = `${weight} ${s}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.miterLimit = 2;
  g.shadowColor = 'rgba(10,6,20,.7)'; g.shadowBlur = s * .18; g.shadowOffsetY = s * .06;
  g.strokeStyle = stroke; g.lineWidth = s * strokeK; g.strokeText(text, W / 2, H * y);
  g.shadowColor = 'transparent'; let fill = color;
  if (color2) { fill = g.createLinearGradient(0, H * y - s * .5, 0, H * y + s * .5); fill.addColorStop(0, color); fill.addColorStop(1, color2); }
  g.fillStyle = fill; g.fillText(text, W / 2, H * y);
  g.restore();
}
