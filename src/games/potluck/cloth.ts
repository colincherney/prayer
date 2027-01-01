// Lays the table: a round one with a checked cloth, seen from a little above, with the pals along its far side and a
// place in front of each. Everything is worked out from the width there is, in points, so that what is drawn in SVG
// (the cloth) and what is laid over it (the pals, the cards) agree.
// Plain TypeScript with no React, so that the tests can check every size of phone and every number of guests.

/** Where a pal stands. `x` is its middle; `top` is where its picture begins. */
export type Seat = { x: number; top: number; size: number; near: number };
/** Where its card goes, lying flat. `turn` is how crooked it lies, in degrees. */
export type Place = { x: number; y: number; width: number; height: number; turn: number };
export type Setting = {
  width: number;
  height: number;
  /** The round top: its middle and how wide and deep it is. */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** How wide one check is. */
  check: number;
  /** How far the cloth hangs down at the front. */
  drop: number;
  seats: Seat[];
  places: Place[];
};

/** A pal's picture is 240 by 260, and its feet are hidden behind the table from here down. */
const TALL = 260 / 240;
const FEET = 0.87;
/** How far down its picture a pal begins. Nearly all leave the top third empty; these do not. */
const TALL_ONES: Readonly<Record<string, number>> = { dragon: 0.08, frostLord: 0.07, vesper: 0.12 };
export const headOf = (pal: string): number => TALL_ONES[pal] ?? 0.29;
/** How wide a chair is, for a pal's picture that is 1 wide, and how much of each other the pictures may cover. */
export const CHAIR = 0.66;
const CLOSE = 1.6;
/** An odd number of checks, so that the two sides match. */
const CHECKS = 17;
/** How much a flat thing is squashed by being looked at from this low. */
export const FLAT = 0.6;

const r1 = (n: number): number => Math.round(n * 10) / 10;

/** The table for these pals (their ids, in the order they stand), `width` points wide. */
export function layTable(width: number, pals: readonly string[], deep = 0.3): Setting {
  const n = Math.max(1, pals.length);
  const rx = width / 2 - 4;
  const ry = rx * deep;
  const check = (2 * rx) / CHECKS;
  const drop = check * 2.1;
  // Half of a pal's picture is air, so they can stand closer than their pictures are wide: as close as 1 to CLOSE. The
  // chairs at the two ends stay on the page.
  const room = width - 4;
  const most = width * 0.3;
  const pitch = n > 1 ? Math.min(most, Math.max((room - CHAIR * most) / (n - 1), room / (n - 1 + CHAIR * CLOSE))) : 0;
  const size = n > 1 ? Math.min(most, pitch * CLOSE) : width * 0.32;
  const tall = size * TALL;
  const head = Math.min(...pals.map(headOf));
  const cx = width / 2;
  const cy = ry + tall * (FEET - head);
  const edge = (x: number) => cy - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  const xs = Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * pitch);
  const card = Math.min(40, n > 1 ? pitch * 0.66 : 40);
  return {
    width,
    height: r1(cy + ry + drop + check * 1.3 + 4),
    cx,
    cy: r1(cy),
    rx: r1(rx),
    ry: r1(ry),
    check,
    drop,
    seats: xs.map(x => ({ x: r1(x), top: r1(edge(x) + 2 - tall * FEET), size: r1(size), near: Math.round(edge(x)) })),
    places: xs.map((x, i) => ({
      x: r1(cx + (x - cx) * 0.9),
      y: r1(edge(x) + ry * 0.4),
      width: r1(card),
      height: r1(card * 1.34),
      turn: [-7, 5, -3, 8, -5, 4, -8, 6][i % 8],
    })),
  };
}

/** The cloth, as shapes to fill in. */
export type Cloth = {
  /** The round top, and the part that hangs down in front of it. */
  top: string;
  skirt: string;
  /** Its stripes, one way and the other. Where two cross, the color is twice as deep. */
  topDown: string;
  topAcross: string;
  skirtDown: string;
  skirtAcross: string;
  /** The front edge of the table, for a thin line of light. */
  edge: string;
  /** The folds, where the hanging part is a little darker. */
  folds: string;
};

export function cutCloth({ cx, cy, rx, ry, check, drop }: Setting): Cloth {
  const arc = (x: number, y: number, sweep: 0 | 1) => `A${r1(rx)} ${r1(ry)} 0 0 ${sweep} ${r1(x)} ${r1(y)}`;
  const at = (x: number, y: number) => `${r1(x)} ${r1(y)}`;
  /** Half the depth of the top at `x`, and half its width at `y`. */
  const deepAt = (x: number) => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
  const wideAt = (y: number) => rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
  const left = cx - rx;
  const stripe = (i: number) => [left + check * i, left + check * (i + 1)] as const;
  const odd = Array.from({ length: Math.ceil(CHECKS / 2) }, (_, k) => k * 2);
  const flat = (2 * ry) / CHECKS;
  /** The bottom of the cloth ends in one little scallop for each stripe. At the two ends it is seen edge on. */
  const scallop = (i: number) => {
    const [to, from] = stripe(i);
    const y = cy + deepAt(to) + drop;
    return i === 0 || i === CHECKS - 1 ? arc(to, y, 1) : `Q${at((from + to) / 2, (y + cy + deepAt(from) + drop) / 2 + check * 0.72)} ${at(to, y)}`;
  };

  const topDown = odd.map(i => {
    const [a, b] = stripe(i);
    return `M${at(a, cy - deepAt(a))}${arc(b, cy - deepAt(b), 1)}L${at(b, cy + deepAt(b))}${arc(a, cy + deepAt(a), 1)}Z`;
  });
  const topAcross = odd.map(i => {
    const a = cy - ry + flat * i;
    const b = a + flat;
    return `M${at(cx - wideAt(b), b)}${arc(cx - wideAt(a), a, 1)}L${at(cx + wideAt(a), a)}${arc(cx + wideAt(b), b, 1)}Z`;
  });
  const skirtDown = odd.map(i => {
    const [a, b] = stripe(i);
    return `M${at(a, cy + deepAt(a))}${arc(b, cy + deepAt(b), 0)}L${at(b, cy + deepAt(b) + drop)}${scallop(i)}Z`;
  });
  const skirtAcross = [1].map(k => `M${at(left, cy + check * k)}${arc(cx + rx, cy + check * k, 0)}L${at(cx + rx, cy + check * (k + 1))}${arc(left, cy + check * (k + 1), 1)}Z`);
  let hem = '';
  for (let i = CHECKS - 1; i >= 0; i--) hem += scallop(i);
  const folds = [3, 6, 11, 14].map(i => {
    const x = left + check * i;
    const y = cy + deepAt(x);
    return `M${at(x, y + drop * 0.12)}Q${at(x - check * 0.06, y + drop * 0.7)} ${at(x - check * 0.34, y + drop)}L${at(x + check * 0.34, y + drop)}Q${at(x + check * 0.06, y + drop * 0.7)} ${at(x, y + drop * 0.12)}Z`;
  });
  return {
    top: `M${at(left, cy)}${arc(cx + rx, cy, 1)}${arc(left, cy, 1)}Z`,
    skirt: `M${at(left, cy)}${arc(cx + rx, cy, 0)}L${at(cx + rx, cy + drop)}${hem}Z`,
    topDown: topDown.join(''),
    topAcross: topAcross.join(''),
    skirtDown: skirtDown.join(''),
    skirtAcross: skirtAcross.join(''),
    edge: `M${at(left, cy)}${arc(cx + rx, cy, 0)}`,
    folds: folds.join(''),
  };
}

/** The same people with one of them in the middle: everybody sees themselves at the heart of the table. */
export function aroundMe<T extends { id: string }>(people: readonly T[], me: string): T[] {
  const at = people.findIndex(p => p.id === me);
  if (at < 0) return [...people];
  const middle = Math.floor((people.length - 1) / 2);
  const start = (at - middle + people.length) % people.length;
  return [...people.slice(start), ...people.slice(0, start)];
}
