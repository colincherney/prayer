// Geometry and themes for the chapel window experiment (src/app/labs/glass.tsx). Pure math, no React, so the
// layout can be checked on its own. The window is a pointed arch. Its glass is a sunburst: rings of wedge-shaped
// pieces around a round medallion that holds the window's symbol. Units are the SVG viewBox (VW x VH).

export const VW = 240;
/** Height of the arch above its springing line. An equilateral arch: each side is an arc of radius VW. */
const ARCH_H = 208;
export const VH = 392;
const CX = VW / 2;
const CY = 216;
export const MEDALLION = { cx: CX, cy: CY, r: 44 };

export const ARCH_PATH = `M0 ${VH} V${ARCH_H} A${VW} ${VW} 0 0 1 ${CX} 0 A${VW} ${VW} 0 0 1 ${VW} ${ARCH_H} V${VH} Z`;

/** Is this point inside the arch? */
export function insideArch(x: number, y: number): boolean {
  if (y < 0 || y > VH || x < 0 || x > VW) return false;
  if (y >= ARCH_H) return true;
  const dy = ARCH_H - y;
  const s = Math.sqrt(Math.max(0, VW * VW - dy * dy));
  return x >= VW - s && x <= s;
}

const RINGS = [
  { ra: 44, rb: 92, n: 8, off: 0 },
  { ra: 92, rb: 142, n: 12, off: 0.5 },
  { ra: 142, rb: 194, n: 16, off: 0 },
  { ra: 194, rb: 290, n: 12, off: 0.5 },
] as const;

export type Pane = {
  /** Which ring it sits in, 0 nearest the medallion. */
  ring: number;
  /** Its place around the ring. */
  k: number;
  d: string;
  /** The middle of the part of it you can see. */
  cx: number;
  cy: number;
};

const f = (n: number) => Math.round(n * 10) / 10;

function sector(ra: number, rb: number, a0: number, a1: number): string {
  const p = (r: number, a: number) => `${f(CX + r * Math.cos(a))} ${f(CY + r * Math.sin(a))}`;
  return `M${p(ra, a0)} L${p(rb, a0)} A${rb} ${rb} 0 0 1 ${p(rb, a1)} L${p(ra, a1)} A${ra} ${ra} 0 0 0 ${p(ra, a0)} Z`;
}

/** Smallest piece of glass that counts as its own piece. Anything smaller at the edge joins a neighbor. */
const MIN_AREA = 520;

function build() {
  const all: (Pane & { area: number })[] = [];
  RINGS.forEach((ring, ri) => {
    const step = (Math.PI * 2) / ring.n;
    for (let k = 0; k < ring.n; k++) {
      const a0 = (k + ring.off) * step - Math.PI / 2;
      const a1 = a0 + step;
      // Measure how much of the wedge shows inside the arch, and where.
      let area = 0;
      let sx = 0;
      let sy = 0;
      const NA = 10;
      const NR = 24;
      const dr = (ring.rb - ring.ra) / NR;
      for (let i = 0; i < NA; i++) {
        const a = a0 + ((i + 0.5) / NA) * step;
        for (let j = 0; j < NR; j++) {
          const r = ring.ra + (j + 0.5) * dr;
          const x = CX + r * Math.cos(a);
          const y = CY + r * Math.sin(a);
          if (!insideArch(x, y)) continue;
          const w = r * dr * (step / NA);
          area += w;
          sx += x * w;
          sy += y * w;
        }
      }
      if (area <= 0) continue;
      all.push({ ring: ri, k, d: sector(ring.ra, ring.rb, a0, a1), cx: sx / area, cy: sy / area, area });
    }
  });
  const panes: Pane[] = all.filter(p => p.area >= MIN_AREA).map(({ area: _area, ...p }) => p);
  // Slivers at the edge light up with the nearest full piece.
  const slivers = all
    .filter(p => p.area < MIN_AREA)
    .map(s => {
      let owner = 0;
      let best = Infinity;
      panes.forEach((p, i) => {
        const dist = (p.cx - s.cx) ** 2 + (p.cy - s.cy) ** 2;
        if (dist < best) {
          best = dist;
          owner = i;
        }
      });
      return { d: s.d, owner, ring: s.ring, k: s.k };
    });
  return { panes, slivers };
}

const built = build();
/** Every piece of glass that is set one at a time, not counting the medallion. */
export const PANES: readonly Pane[] = built.panes;
/** Thin edge pieces, each tied to the full piece it lights with. */
export const SLIVERS: readonly { d: string; owner: number; ring: number; k: number }[] = built.slivers;
/** Pieces in one window: every pane, then the medallion last. */
export const TOTAL = PANES.length + 1;

const rand = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * The order the pieces of window number `w` are set in: from the outer edge inward, shuffled within each ring, so
 * the light closes in on the medallion, which is always last (index PANES.length).
 */
export function orderFor(w: number): number[] {
  const idx = PANES.map((_, i) => i);
  idx.sort((a, b) => PANES[b].ring - PANES[a].ring || rand(a * 7.3 + w * 31.7 + 1) - rand(b * 7.3 + w * 31.7 + 1));
  return [...idx, PANES.length];
}

export type GlassSymbol = 'sun' | 'heart' | 'flame' | 'star' | 'cross' | 'crown';

const { cx: MX, cy: MY, r: MR } = MEDALLION;
/** The round medallion as a path, so it can be drawn like any other piece. */
export const MEDAL_PATH = `M${MX - MR} ${MY} a${MR} ${MR} 0 1 0 ${MR * 2} 0 a${MR} ${MR} 0 1 0 ${-MR * 2} 0 Z`;

// Each symbol is one path in a 40 x 40 box.
const turn = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  const dx = x - 20;
  const dy = y - 20;
  return `${(20 + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(1)} ${(20 + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)}`;
};
const SUN =
  'M12.5 20a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0Z' +
  Array.from({ length: 8 }, (_, i) => `M${turn(20, 3.5, i * 45)} L${turn(22.6, 10, i * 45)} L${turn(17.4, 10, i * 45)} Z`).join('');
const STAR =
  'M' +
  Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 6.5 : 16.5;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    return `${(20 + r * Math.cos(a)).toFixed(1)} ${(20 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' L') +
  ' Z';
/** The symbol in each window's medallion. */
export const SYMBOLS: Record<GlassSymbol, string> = {
  sun: SUN,
  star: STAR,
  heart: 'M20 33 C9 25 5 19 5 13.5 a7.6 7.6 0 0 1 15 -2.5 a7.6 7.6 0 0 1 15 2.5 C35 19 31 25 20 33 Z',
  flame: 'M20 4 C26 12 31 17 31 25 a11 11 0 0 1 -22 0 C9 20 12 16 14 14 c0 4 1.5 6 3.5 6 C17 14 18 9 20 4 Z',
  cross: 'M17 5 h6 v9 h8 v6 h-8 v15 h-6 V20 H9 v-6 h8 Z',
  crown: 'M7 30 V13 l6.5 7 L20 9 l6.5 11 L33 13 v17 Z',
};

export type GlassTheme = {
  name: string;
  symbol: GlassSymbol;
  verse: string;
  ref: string;
  /** Two alternating glass colors for each ring, inner ring first. */
  rings: readonly [readonly [string, string], readonly [string, string], readonly [string, string], readonly [string, string]];
  medal: string;
  symbolColor: string;
};

export const THEMES: readonly GlassTheme[] = [
  {
    name: 'The Dawn window',
    symbol: 'sun',
    verse: 'The LORD is my light and my salvation; whom shall I fear?',
    ref: 'Psalm 27:1',
    rings: [['#F6C04D', '#F29B38'], ['#E8663C', '#F2A65A'], ['#B8405E', '#D9694F'], ['#6B3A7A', '#8E4A84']],
    medal: '#FFE9A8',
    symbolColor: '#E0782A',
  },
  {
    name: 'The Mercy window',
    symbol: 'heart',
    verse: 'O give thanks unto the LORD; for he is good: for his mercy endureth for ever.',
    ref: 'Psalm 136:1',
    rings: [['#F2A7B5', '#E77A93'], ['#C94A6E', '#E38CA0'], ['#8E3A6A', '#B0527C'], ['#4E3470', '#6A4488']],
    medal: '#FFE6E0',
    symbolColor: '#C2334F',
  },
  {
    name: 'The Spirit window',
    symbol: 'flame',
    verse: 'And they were all filled with the Holy Ghost.',
    ref: 'Acts 2:4',
    rings: [['#FFD166', '#F79E3B'], ['#E9572E', '#F28A3A'], ['#2F7FA8', '#3E9BC0'], ['#1F4E7A', '#2B669A']],
    medal: '#FFF0C2',
    symbolColor: '#E0522A',
  },
  {
    name: 'The Star window',
    symbol: 'star',
    verse: 'When they saw the star, they rejoiced with exceeding great joy.',
    ref: 'Matthew 2:10',
    rings: [['#BFD9F2', '#8FB8E8'], ['#4F86C6', '#6FA0D8'], ['#2D4F9A', '#3B66B3'], ['#1F2F6B', '#2A3E86']],
    medal: '#FFF6D6',
    symbolColor: '#E2B040',
  },
  {
    name: 'The Cross window',
    symbol: 'cross',
    verse: 'Greater love hath no man than this, that a man lay down his life for his friends.',
    ref: 'John 15:13',
    rings: [['#E9D58A', '#D9B84F'], ['#A83246', '#C24A56'], ['#6E2038', '#8A2C44'], ['#3F2A5C', '#553A78']],
    medal: '#FBEFCB',
    symbolColor: '#8A2C2C',
  },
  {
    name: 'The Crown window',
    symbol: 'crown',
    verse: 'Be thou faithful unto death, and I will give thee a crown of life.',
    ref: 'Revelation 2:10',
    rings: [['#F3D97A', '#E6BE4A'], ['#6FB36A', '#4E9A58'], ['#2F7A5A', '#3E8E6A'], ['#1E5560', '#2A6A76']],
    medal: '#FFF3C4',
    symbolColor: '#C9962A',
  },
];

export const themeFor = (w: number): GlassTheme => THEMES[((w % THEMES.length) + THEMES.length) % THEMES.length];

export const paneColor = (theme: GlassTheme, pane: Pane): string => theme.rings[pane.ring as 0 | 1 | 2 | 3][pane.k % 2 as 0 | 1];

/** Glass with no light behind it yet. Two near-blacks so the unlit window still reads as pieces. */
export const unlitColor = (pane: Pane): string => ((pane.k + pane.ring) % 2 ? '#2B2833' : '#25222C');
