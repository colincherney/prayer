// How easy words are to read against what is behind them (WCAG 2.2, 1.4.3): 4.5 to 1 for ordinary words, 3 to 1 for
// large ones and for the edges of controls. The palettes are painted by eye; this moves a word's color the smallest
// step that makes it readable, and leaves one that already is exactly as it was painted.

type Rgba = [number, number, number, number];

function parse(color: string): Rgba | null {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) return [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as Rgba;
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(color);
  if (!rgba) return null;
  const parts = rgba[1].split(',').map(Number);
  return parts.length >= 3 && parts.every(Number.isFinite) ? [parts[0], parts[1], parts[2], parts[3] ?? 1] : null;
}

const over = (top: Rgba, under: Rgba): Rgba =>
  [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;

function luminance([r, g, b]: Rgba): number {
  const [x, y, z] = [r, g, b].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

function ratio(words: Rgba, ground: Rgba): number {
  const a = luminance(over(words, ground));
  const b = luminance(ground);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The contrast of `words` on `ground`, 1 to 21. A see-through ground is laid over `under` first. */
export function contrast(words: string, ground: string, under?: string): number {
  const w = parse(words);
  const g = parse(ground);
  const u = under ? parse(under) : null;
  if (!w || !g) return 21;
  return ratio(w, g[3] < 1 && u ? over(g, u) : g);
}

/** A see-through color laid over a solid one, as a solid color. */
export function laidOver(top: string, under: string): string {
  const t = parse(top);
  const u = parse(under);
  if (!t || !u) return under;
  return `#${over(t, u).slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * `words`, moved toward `toward` (the palette's own ink) only as far as it takes to reach `min` on every ground.
 * Colors it can't read are returned as they are.
 */
export function readable(words: string, toward: string, grounds: string[], min = 4.5): string {
  const reads = (color: string) => grounds.every(g => contrast(color, g) >= min);
  if (reads(words)) return words;
  const from = parse(words);
  const to = parse(toward);
  if (!from || !to) return words;
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const [r, g, b, a] = from.map((v, i) => v + (to[i] - v) * t);
    // a solid color stays a six-digit hex: some places add their own see-through part to the end of one
    const color = a === 1
      ? `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`
      : `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${Math.round(a * 100) / 100})`;
    if (reads(color)) return color;
  }
  return toward;
}
