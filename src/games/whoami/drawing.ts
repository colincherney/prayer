// The little people of Who Am I?, and the cloth they stand under, as plain lists of shapes. Everybody is the same small
// figure on a board 120 wide and 158 high, with their feet at the foot of it, dressed from a Look (looks.ts). They are
// toys, like the figures of a nativity set, and not portraits: nobody knows what these people looked like.
// No React here: Drawing.tsx turns the shapes into a picture, and the tests check every number in them.

import type { AtSide, InHands, Look } from './looks';

export type Shape =
  | { kind: 'path'; d: string; fill?: string; stroke?: string; width?: number; o?: number }
  | { kind: 'oval'; x: number; y: number; rx: number; ry: number; fill: string; o?: number }
  /** Some shapes drawn smaller, with their top left corner at x, y. */
  | { kind: 'group'; x: number; y: number; scale: number; shapes: Shape[] };

/** The board everybody is drawn on. */
export const BOARD = { w: 120, h: 158 } as const;

const INK = '#2B2420';
const CHEEK = '#E8998A';
const CREAM = '#F6EBD3';
const GOLD = '#E8B94A';
const GOLD_EDGE = '#C79430';
const WOOD = '#8A5A35';
const LEAF = '#6FA05A';

export const SKINS = ['#EFC9A0', '#DDA678', '#C58A5C', '#9C6A45'] as const;

const fill = (d: string, color: string, o?: number): Shape => ({ kind: 'path', d, fill: color, o });
const line = (d: string, color: string, width: number, o?: number): Shape => ({ kind: 'path', d, stroke: color, width, o });
const oval = (x: number, y: number, rx: number, ry: number, color: string, o?: number): Shape => ({ kind: 'oval', x, y, rx, ry, fill: color, o });
const dot = (x: number, y: number, r: number, color: string, o?: number): Shape => oval(x, y, r, r, color, o);

/** A colour part of the way to another one. Both are written #rrggbb. */
function mix(from: string, to: string, t: number): string {
  const at = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map(i => Math.round(at(from, i) + (at(to, i) - at(from, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}
const darker = (c: string, t: number) => mix(c, '#1A1030', t);

/* ------------------------------ the cloth ------------------------------ */

const CLOTH = { main: '#8F99E4', shade: '#6B75CB' } as const;

/** Their shadow on the ground. */
export const shadow = (night = false): Shape[] => [oval(60, 152, 47, 5.5, night ? '#000000' : '#3C3219', night ? 0.24 : 0.16)];

/** Two feet in sandals. */
export const feet = (skin: Look['skin']): Shape[] =>
  [47, 73].flatMap(x => [
    oval(x, 150.5, 10.5, 4.6, '#7A4E2E'),
    oval(x, 148, 8.6, 4.6, SKINS[skin]),
    line(`M${x - 7} 145.5 Q${x} 150.5 ${x + 7} 145.5`, '#7A4E2E', 2.2),
  ]);

/** The cloth over their head, with a question stitched on it. */
export const cloth = (): Shape[] => [
  fill(
    'M60 13 C77 13 86.5 26 87.5 42 C88.2 54 95 61 100 76 C106 95 109 122 111 144.5 Q105.5 151 99.5 146.5 Q93.5 142 87 147 Q80.5 152 74 147.2 Q67 142 60 147.4 Q53 152 46 147.2 Q39.5 142 33 147 Q27 151.5 20.5 146.5 Q14.5 142 9 144.5 C11 122 14 95 20 76 C25 61 31.8 54 32.5 42 C33.5 26 43 13 60 13 Z',
    CLOTH.main,
  ),
  fill('M87.5 42 C88.2 54 95 61 100 76 C106 95 109 122 111 144.5 Q105.5 151 99.5 146.5 Q97 144.7 94.5 144.6 C94.5 118 91 92 82 74 C77.5 64 82 52 87.5 42 Z', CLOTH.shade, 0.8),
  line('M35.5 60 C30 76 26.5 92 24.5 108', CLOTH.shade, 2.6, 0.7),
  line('M46 66 C43.5 74 42 82 41 90', CLOTH.shade, 2.4, 0.5),
  line('M78.5 92 C81 100 82.5 108 83.5 116', CLOTH.shade, 2.4, 0.6),
  line('M44 46 C42.5 38 44 31 48.5 26.5', CLOTH.shade, 2.2, 0.35),
  line('M13.8 120 Q20 124.5 26 121.5 Q33 118 39.5 121.8 Q46 125.5 53 122 Q60 118.5 67 122 Q74 125.5 80.5 121.8 Q87 118 94 121.5 Q100 124.5 106.4 120', CREAM, 3.2),
  line('M12.8 128 Q20 132.5 26 129.5 Q33 126 39.5 129.8 Q46 133.5 53 130 Q60 126.5 67 130 Q74 133.5 80.5 129.8 Q87 126 94 129.5 Q100 132.5 107.4 128', CREAM, 1.5, 0.85),
  line('M51 72 C51 61.5 69.5 61 69.5 73 C69.5 81 60 80.5 60 89', CREAM, 5),
  dot(60, 98.5, 3.3, CREAM),
];

/* ------------------------------ what they wear ------------------------------ */

const ROBE = 'M60 64 C76 64 84 72 88 90 C92 108 95 128 97 145 Q60 153 23 145 C25 128 28 108 32 90 C36 72 44 64 60 64 Z';

function robe(look: Look): Shape[] {
  const stripes = look.stripes ?? [];
  return [
    fill(ROBE, look.robe),
    // a coat of many colours: bands that widen toward the hem
    ...stripes.map((color, i) => {
      const at = (i + 0.5) / stripes.length - 0.5;
      const half = 0.5 / stripes.length;
      const edge = (t: number) => `${60 + t * 62} 84 ${60 + t * 74} ${149 - 15 * t * t}`;
      const neck = (t: number) => `${60 + t * 30} 65`;
      return fill(`M${neck(at - half)} Q${edge(at - half)} L${60 + (at + half) * 74} ${149 - 15 * (at + half) ** 2} Q${60 + (at + half) * 62} 84 ${neck(at + half)} Z`, color);
    }),
    fill('M86 84 C91 104 95 126 97 145 Q88 147.3 79 148.2 C80 122 81 102 78 80 Z', darker(look.robe, 0.5), 0.18),
    ...(look.trim ? [line('M24.6 137 Q60 145.5 95.4 137', look.trim, 3.4)] : []),
    ...(look.bells ? [0, 1, 2, 3, 4, 5, 6].map(i => dot(28 + i * 10.6, 143.5 + 4.4 * Math.sin(((i + 0.25) / 6.5) * Math.PI), 2.4, GOLD)) : []),
  ];
}

const mantle = (color: string): Shape[] => [
  fill('M47 65 C34 70 29 84 26 104 C23 122 21 134 19 147 Q29 151 38 150 C40 124 44 96 52 70 Z', color),
  fill('M73 65 C86 70 91 84 94 104 C97 122 99 134 101 147 Q91 151 82 150 C80 124 76 96 68 70 Z', color),
  fill('M94 104 C97 122 99 134 101 147 Q95 149.5 90 150 C90 130 90 112 88 92 Z', darker(color, 0.5), 0.2),
];

const belt = (color: string): Shape[] => [
  fill('M29.8 103 Q60 111.5 90.2 103 L91.2 109.5 Q60 118 28.8 109.5 Z', color),
  fill('M50 112 L47.5 128 L54 128.5 L55 112.5 Z', darker(color, 0.12)),
];

/** Both sleeves. With a staff, the right one is out at the side to hold it. */
function arms(color: string, out: boolean): Shape[] {
  const sleeve = darker(color, 0.1);
  return [
    fill('M37 76 C28 86 27 97 35 101.5 C43 105.5 52 101.5 57 96 L53 87.5 C49 90 44.5 89 45 82 Z', sleeve),
    fill(out ? 'M79 74 C89 76 96 84 97.5 93 L89 98 C85.5 92 80 88 75 86 Z' : 'M83 76 C92 86 93 97 85 101.5 C77 105.5 68 101.5 63 96 L67 87.5 C71 90 75.5 89 75 82 Z', sleeve),
  ];
}

/* ------------------------------ heads ------------------------------ */

const face = (skin: string, brow: string, mouth: boolean): Shape[] => [
  oval(60, 45, 20, 19, skin),
  dot(52.5, 46, 2.9, INK),
  dot(67.5, 46, 2.9, INK),
  dot(53.5, 45, 1, '#FFFFFF'),
  dot(68.5, 45, 1, '#FFFFFF'),
  line('M48.8 40.2 Q52 38.2 55 39.6 M65 39.6 Q68 38.2 71.2 40.2', brow, 1.7),
  dot(46.5, 52.5, 3.3, CHEEK, 0.65),
  dot(73.5, 52.5, 3.3, CHEEK, 0.65),
  ...(mouth ? [line('M56 53.5 Q60 57.6 64 53.5', INK, 1.9)] : []),
];

/** Fast asleep. */
const asleep = (skin: string, brow: string): Shape[] => [
  oval(60, 45, 20, 19, skin),
  line('M49.3 46 Q52.5 49.2 55.7 46 M64.3 46 Q67.5 49.2 70.7 46', INK, 1.9),
  line('M48.8 40.6 Q52 39.4 55 40.4 M65 40.4 Q68 39.4 71.2 40.6', brow, 1.7),
  dot(46.5, 52.5, 3.3, CHEEK, 0.65),
  dot(73.5, 52.5, 3.3, CHEEK, 0.65),
  oval(60, 55.3, 2.4, 2.7, INK),
];

/** The white linen under a nun's veil: around the face and down to the chest. */
const linen = (): Shape[] => [fill('M60 27 C76 27 84 40 84 54 C84 68 82 78 77 85 Q60 93 43 85 C38 78 36 68 36 54 C36 40 44 27 60 27 Z', '#FFFBF2'), line('M46 82.5 Q60 89 74 82.5', '#DDD3C2', 1.4)];

const beard = (color: string, long: boolean): Shape[] => [
  fill(
    long
      ? 'M40.5 47 C39 66 44 90 60 97 C76 90 81 66 79.5 47 C77.5 53 73 55 68.5 53 Q64 50.5 60 51.6 Q56 50.5 51.5 53 C47 55 42.5 53 40.5 47 Z'
      : 'M40.5 47 C40 62 47 73.5 60 73.5 C73 73.5 80 62 79.5 47 C77.5 53 73 55 68.5 53 Q64 50.5 60 51.6 Q56 50.5 51.5 53 C47 55 42.5 53 40.5 47 Z',
    color,
  ),
  line('M56 57 Q60 60.5 64 57', darker(color, 0.45), 1.9),
];

/** What goes behind the head: the fall of a head cloth, or long hair. */
function behind(head: Look['head']): Shape[] {
  if (head.wear === 'cloth') return [fill('M60 16 C82 16 88 32 88 46 C88 60 92 70 97 84 C84 92 74 84 72 72 L48 72 C46 84 36 92 23 84 C28 70 32 60 32 46 C32 32 38 16 60 16 Z', darker(head.color, 0.16))];
  if (head.wear === 'veil' || head.wear === 'nun') return [fill('M60 20 C80 20 86 36 86 52 C86 70 90 84 93 96 C80 100 74 90 72 74 L48 74 C46 90 40 100 27 96 C30 84 34 70 34 52 C34 36 40 20 60 20 Z', darker(head.color, 0.22))];
  if (head.wear === 'hood') return [fill('M60 12 C84 12 90 32 89 50 C88.5 62 94 68 96 78 C88 88 76 84 72 72 L48 72 C44 84 32 88 24 78 C26 68 31.5 62 31 50 C30 32 36 12 60 12 Z', darker(head.color, 0.24))];
  if (head.wear === 'long') return [fill('M60 17 C86 17 90 40 89 60 C88.5 74 92 84 88 92 C76 96 44 96 32 92 C28 84 31.5 74 31 60 C30 40 34 17 60 17 Z', darker(head.color, 0.1))];
  return [];
}

/** What goes over the head. */
function over(head: Look['head']): Shape[] {
  const { color, band } = head;
  switch (head.wear) {
    case 'cloth':
      return [
        fill('M60 15 C83 15 89 32 88.5 48 C88 58 91 64 93 72 C86 74 80.5 68 80 56 C80 42 72 31.5 60 31.5 C48 31.5 40 42 40 56 C39.5 68 34 74 27 72 C29 64 32 58 31.5 48 C31 32 37 15 60 15 Z', color),
        ...(band ? [line('M33.5 34 Q60 16.5 86.5 34', band, 4.4)] : []),
      ];
    case 'veil':
      return [
        fill('M60 14 C84 14 90 33 89 50 C88.5 64 94 80 98 98 C90 103 83 100 81 90 C79 76 80.5 66 80 56 C80 42 73 31 60 31 C47 31 40 42 40 56 C39.5 66 41 76 39 90 C37 100 30 103 22 98 C26 80 31.5 64 31 50 C30 33 36 14 60 14 Z', color),
        ...(band ? [line('M39.5 88 C41 76 39.5 66 40 56 C40 42 47 31 60 31 C73 31 80 42 80 56 C80.5 66 79 76 80.5 88', band, 2.6)] : []),
      ];
    case 'nun':
      return [fill('M60 13 C85 13 91 33 90 50 C89.5 64 95 80 99 98 C91 103 84 100 82.5 90 C81 76 83.5 67 83 56 C82.5 40 74 29 60 29 C46 29 37.5 40 37 56 C36.5 67 39 76 37.5 90 C36 100 29 103 21 98 C25 80 30.5 64 30 50 C29 33 35 13 60 13 Z', color)];
    case 'hood':
      return [
        fill('M60 10 C86 10 91 32 90 50 C89.5 60 92 66 92 72 C84 80 74 78 66 73 C76 70 80.5 62 80 52 C79.5 38 71 29.5 60 29.5 C49 29.5 40.5 38 40 52 C39.5 62 44 70 54 73 C46 78 36 80 28 72 C28 66 30.5 60 30 50 C29 32 34 10 60 10 Z', color),
        line('M40.2 54 C39.5 39 48 29.5 60 29.5 C72 29.5 80.5 39 79.8 54', darker(color, 0.25), 1.6, 0.6),
      ];
    case 'hair':
      return [fill('M60 17 C82 17 86 34 83.5 51 C80 49 80 42 77 37.5 C69 38.5 58 36.5 52 31.5 C50 36 44 39 42.5 41 C40 44 40 49 36.5 51 C34 34 38 17 60 17 Z', color)];
    case 'long':
      return [fill('M60 16 C84 16 89 36 88 54 C87.5 66 90 76 87 84 C80 84 79 72 80 60 C80.5 48 77 40 70 34 C62 38 50 37 45 35 C40 41 39.5 50 40 60 C41 72 40 84 33 84 C30 76 32.5 66 32 54 C31 36 36 16 60 16 Z', color)];
    case 'bald':
      return [fill('M37.5 52 C35 46 35.5 39 39 35 C41.5 38 41 44 41.5 50 Z M82.5 52 C85 46 84.5 39 81 35 C78.5 38 79 44 78.5 50 Z', color), line('M50 30.5 Q54 28 58 28.2', '#FFFFFF', 2, 0.35)];
    case 'turban':
      return [
        fill('M35.5 38.5 C31 22 43 9.5 60 9.5 C77 9.5 89 22 84.5 38.5 C76 31 44 31 35.5 38.5 Z', color),
        line('M36.5 31 C47 20 64 15 77 16.5 M41 20 C52 24 72 27 84.5 31', darker(color, 0.22), 1.8, 0.7),
        ...(band ? [dot(60, 23.5, 4, band), dot(58.9, 22.3, 1.2, '#FFFFFF', 0.7)] : []),
      ];
    case 'mitre':
      return [
        fill('M41.5 34 C40 22 49 9 60 2 C71 9 80 22 78.5 34 Q60 27.5 41.5 34 Z', color),
        line('M43 31.5 Q60 25 77 31.5', band ?? GOLD, 3.4),
        line('M60 5 L60 27', band ?? GOLD, 3.2),
      ];
    case 'helmet':
      return [
        fill('M56 4 C74 1 88 10 90 27 C84 22 78 20 73 20 L53 20 Z', band ?? '#C9655A'),
        fill('M60 14 C80 14 86.5 29 85 45 L85 54 C80 54 78 49 78 44 C77 36 70 33 60 33 C50 33 43 36 42 44 C42 49 40 54 35 54 L35 45 C33.5 29 40 14 60 14 Z', color),
        line('M40 35.5 Q60 25.5 80 35.5', darker(color, 0.2), 1.8, 0.7),
      ];
  }
}

const crown = (): Shape[] => [
  fill('M41 27 L38.5 9 L48.5 17 L60 5.5 L71.5 17 L81.5 9 L79 27 Q60 21 41 27 Z', GOLD),
  line('M41 27 L38.5 9 L48.5 17 L60 5.5 L71.5 17 L81.5 9 L79 27 Q60 21 41 27 Z', GOLD_EDGE, 1.2),
  dot(60, 17.5, 2.4, '#C9655A'),
  dot(48.5, 20.5, 1.6, CREAM),
  dot(71.5, 20.5, 1.6, CREAM),
];

/* ------------------------------ what they carry ------------------------------ */

/** Things held at the side, with the right hand out to them. */
const AT_SIDE: Record<AtSide, () => Shape[]> = {
  staff: () => [line('M94 150 L94 27', WOOD, 4.6), line('M95 62 L95 40', '#B07C4E', 1.4)],
  crook: () => [line('M94 150 L94 40 C94 25.5 112 25.5 111 39 C110.5 46 103 46 103 40.5', WOOD, 4.2)],
  ladder: () => [line('M90 150 L96 30 M105 150 L109 32', '#B07C4E', 3.4), line('M91 134 L105 134.5 M92 116 L106 116.5 M93 98 L106.5 98.5 M94 80 L107 80.5 M95 62 L107.5 62.5 M96 44 L108.5 44.5', '#B07C4E', 2.8)],
  // Aaron's rod, that bloomed in one night
  rod: () => [
    line('M94 150 L94 27', WOOD, 4.4),
    line('M94 60 L101 54 M94 44 L87.5 38 M94 32 L100 26', WOOD, 2.4),
    ...[[102, 52], [86.5, 36.5], [101, 24.5], [93.5, 25]].flatMap(([x, y]) => [...[0, 1, 2, 3, 4].map(i => dot(x + 2.7 * Math.cos(i * 1.2566), y + 2.7 * Math.sin(i * 1.2566), 2.3, '#F7D9DF')), dot(x, y, 1.5, GOLD)]),
  ],
  bow: () => [line('M93 42 C108 62 108 108 93 128', '#A8743A', 3.6), line('M93 42 L93 128', CREAM, 1.3), line('M93 82 L93 90', '#6B4428', 4)],
  cross: () => [line('M99 151 L99 30', '#8A5A35', 7), line('M84 54 L114 54', '#8A5A35', 7), line('M97.3 148 L97.3 60 M87 52.6 L111 52.6', '#A8743A', 1.6)],
  broom: () => [line('M94 128 L94 30', '#B07C4E', 3.8), fill('M88.5 126 H99.5 L105 151 H83 Z', '#E3C58F'), line('M87.5 130.5 H100.5', '#C9655A', 2.8), line('M90.5 135 L88.5 149 M94 135 V149 M97.5 135 L99.5 149', '#C4A15F', 1.4)],
  banner: () => [line('M94 150 L94 22', WOOD, 3.8), fill('M94 25 C101 21 107 29 116 25 L113 36 L116 47 C107 51 101 43 94 47 Z', '#FFFBF2'), line('M99 36 L110 36', GOLD, 3)],
};

/** Things held in both hands, in front of the heart. */
const IN_HANDS: Record<InHands, () => Shape[]> = {
  scroll: () => [
    fill('M47 84.5 Q60 88 73 84.5 L73 103 Q60 106.5 47 103 Z', CREAM),
    line('M51.5 91 Q60 93 68.5 91 M51.5 95.5 Q60 97.5 68.5 95.5 M51.5 100 Q57 101.5 62 101.3', '#B9A47C', 1.5),
    line('M46.5 82.5 L46.5 105 M73.5 82.5 L73.5 105', '#B07C4E', 4),
  ],
  book: () => [
    fill('M48 82.5 H72 Q74.5 82.5 74.5 85 V106 Q74.5 108.5 72 108.5 H48 Q45.5 108.5 45.5 106 V85 Q45.5 82.5 48 82.5 Z', '#8C4A3A'),
    line('M49.5 105.3 H73', CREAM, 2.2),
    line('M50 84 V103', '#6E3529', 2),
    fill('M61.5 88 L66 94 L61.5 100 L57 94 Z', GOLD),
  ],
  tablets: () => [
    fill('M45.5 108 V88 Q45.5 81 52.5 81 Q59.5 81 59.5 88 V108 Z M60.5 108 V88 Q60.5 81 67.5 81 Q74.5 81 74.5 88 V108 Z', '#B7BCC6'),
    line('M49.5 88 H55.5 M49.5 92 H55.5 M49.5 96 H55.5 M64.5 88 H70.5 M64.5 92 H70.5 M64.5 96 H70.5', '#7B818D', 1.6),
    line('M60 84 V107', '#949AA6', 1.4),
  ],
  key: () => [line('M52.5 84 A5.5 5.5 0 1 1 52.4 84 Z', GOLD, 3.6), line('M57 93 L74 104 M68.5 100.5 L65.5 105.2 M73 103.4 L70 108', GOLD, 3.6)],
  harp: () => [line('M52 86 V101 M57 88.5 V99 M62 89.5 V96 M67 88 V93', CREAM, 1.3), line('M48 107 L48 82 C53 77.5 57 88.5 64 86.5 C69 85 72 80.5 74 84 C75.5 87 71 92 48 107 Z', GOLD, 3.8)],
  fish: () => [
    fill('M44 94.5 C49 84 64 83.5 71 92 L79.5 85 C78 91.5 78 97.5 79.5 104 L71 97 C64 105.5 49 105 44 94.5 Z', '#7FB2C9'),
    fill('M44 94.5 C49 105 64 105.5 71 97 C62 99.5 52 99 44 94.5 Z', '#A9D0E0'),
    line('M57 88 C59.5 92 59.5 97 57 101', '#5D93AC', 1.6),
    dot(50, 92.5, 1.7, INK),
  ],
  raven: () => [
    fill('M41.5 103.5 L50 92.5 C54 86.5 62 86 67 88 C67.5 82 76.5 80.5 77.5 88 L81.5 90 L77.3 91.5 C77 101.5 65 106.5 54.5 102.5 Z', '#3A3742'),
    fill('M52 93.5 C57 90 65 91 68.5 95 C63 101.5 53.5 101.5 47.5 99.5 Z', '#55515F'),
    fill('M77.3 86.8 L83 90 L77.3 91.5 Z', GOLD),
    dot(73, 87, 1.4, '#FFFFFF'),
  ],
  jar: () => jar('#C9744F', '#A95A39'),
  oil: () => jar('#F4EFE6', '#D5CBBB'),
  honey: () => [...jar('#B5733A', '#935A2B'), fill('M54 80 H66 L65.3 84.5 C69 86 71.5 88.5 72.3 91 C71 95 68.5 95 68 91 C66 90 64.5 91 64.3 94 C63.5 98 60.5 97.5 60.3 93 C58 90 55 90 54 92.5 C52 95 49 93.5 47.8 91 C48.8 88.5 51 86 54.7 84.5 Z', '#F2B33D')],
  // the jug that leaked all the way to the meeting
  leak: () => [...jar('#C9744F', '#A95A39'), ...[[53, 114], [61, 119.5], [67, 113]].map(([x, y]) => fill(`M${x} ${y - 4} C${x + 2.6} ${y} ${x + 2.8} ${y + 1.5} ${x + 2.6} ${y + 2.2} A2.6 2.6 0 0 1 ${x - 2.6} ${y + 2.2} C${x - 2.8} ${y + 1.5} ${x - 2.6} ${y} ${x} ${y - 4} Z`, '#8CC4DE'))],
  baby: () => [
    fill('M43 97 C43 88 52 84.5 60 86 C69 84.5 79 90 78 99 C77 108 66 110 57 109 C48 108.5 43 104 43 97 Z', CREAM),
    line('M50 107 C56 102 66 98 76 93 M57.5 109 C64 105 71 102 77.5 100.5', '#D5C7A8', 1.5),
    dot(52, 92.5, 7, '#F0CFA9'),
    fill('M44.5 92 C44 84 58 82.5 59.8 90.5 C56 87 49 87 44.5 92 Z', CREAM),
    line('M48.5 93 Q49.7 94.3 50.9 93 M53.6 93 Q54.8 94.3 56 93', INK, 1.2),
    dot(48, 95.5, 1.3, CHEEK, 0.7),
    dot(56.3, 95.5, 1.3, CHEEK, 0.7),
  ],
  cradle: () => [
    dot(53.5, 90.5, 6.5, '#F0CFA9'),
    fill('M46.5 90.5 C46 83 59.5 81.5 60.8 89 C57 86 50.5 86 46.5 90.5 Z', CREAM),
    fill('M57 96 C58 88 74 87 76 96 Z', CREAM),
    line('M50.3 91 Q51.4 92.2 52.5 91 M55 91 Q56.1 92.2 57.2 91', INK, 1.2),
    fill('M43 94.5 H77 C76.5 103 72 109 60 109 C48 109 43.5 103 43 94.5 Z', '#B98449'),
    line('M45 99.5 H75 M48 104.5 H72 M52 95.5 L54 108 M60 95.5 V108.5 M68 95.5 L66 108', '#8F6230', 1.4),
    line('M43 94.5 H77', '#D9A868', 3),
  ],
  coat: () => [
    fill('M53 82 C56 85.5 64 85.5 67 82 L79 87.5 L75.5 96 L70.5 94 L72 110 H48 L49.5 94 L44.5 96 L41 87.5 Z', '#4B9BC4'),
    line('M60 86 V109', '#3A7FA3', 1.5),
    line('M48.5 107 H71.5', '#F4D27A', 2.2),
  ],
  cord: () => coil('#CE3F3A', '#A62E2C'),
  rope: () => coil('#DCC08A', '#B5935A'),
  palm: () => [
    line('M60 110 C60 98 61 88 66 76', '#4F8A45', 2.6),
    ...[[61, 101, 12], [61.5, 94, 12.5], [62.5, 87, 11], [64.5, 80.5, 8.5]].map(([x, y, n]) => fill(`M${x} ${y} Q${x - n * 0.7} ${y - 8} ${x - n} ${y - 1} Q${x - n * 0.5} ${y - 1} ${x} ${y} Q${x + n * 0.8} ${y - 9} ${x + n} ${y - 2} Q${x + n * 0.5} ${y - 1} ${x} ${y} Z`, '#6FA05A')),
  ],
  branch: () => [
    line('M60 110 C59 100 60 90 58 79 M59.5 98 L68 91 M59.5 92 L51 86', WOOD, 2.6),
    ...[[58, 78, 5], [66, 84, 4.6], [71, 91, 4.6], [50, 84, 4.8], [47, 91, 4.2], [64, 92, 3.8], [54, 92, 3.8]].flatMap(([x, y, r]) => [dot(x - r * 0.45, y, r * 0.8, '#6FA05A'), dot(x + r * 0.45, y, r * 0.8, '#6FA05A'), dot(x, y - r * 0.5, r * 0.8, '#7FB06A')]),
  ],
  wool: () => [...[[49, 97, 7], [56, 92, 7.5], [64, 91.5, 7.5], [71, 97, 7], [54, 102, 7], [66, 102, 7], [60, 97, 9]].map(([x, y, r]) => dot(x, y, r, '#FFFBF2')), line('M52 95 Q55 92 58 95 M62 97 Q65 94 68 97 M54 102.5 Q57 99.5 60 102.5', '#D5CBBB', 1.5)],
  tent: () => [
    fill('M60 78 L79 109 H41 Z', '#C2607E'),
    fill('M60 78 L79 109 H66 Z', '#9E4A66'),
    fill('M60 88 L67.5 109 H52.5 Z', '#4A2B38'),
    line('M60 79 L60 75 M50.5 94 L45 103', CREAM, 1.8),
  ],
  letter: () => [
    fill('M43.5 84.5 H76.5 V106.5 H43.5 Z', CREAM),
    line('M44.5 86 L60 97.5 L75.5 86', '#C9B48A', 1.8),
    dot(60, 97, 4.2, '#C9473F'),
    dot(60, 97, 2, '#E0746B'),
  ],
  rushes: () => [
    line('M60 91 V76.5 M56 91 V78 M64 91 V78', '#A9B25A', 3),
    line('M63 94.5 H78 M63 98.5 H76.5 M63 90.5 H76.5', '#C2B765', 3),
    line('M60 97.5 V112 M64 97.5 V110.5 M56 97.5 V110.5', '#A9B25A', 3),
    line('M57 94.5 H42 M57 90.5 H43.5 M57 98.5 H43.5', '#C2B765', 3),
    fill('M60 87 L67.5 94.5 L60 102 L52.5 94.5 Z', '#8E9A45'),
  ],
  cake: () => [
    fill('M45 95 H75 V107 Q75 109.5 72 109.5 H48 Q45 109.5 45 107 Z', '#E3B068'),
    fill('M44 94.5 Q44 91 48 91 H72 Q76 91 76 94.5 C75.5 99.5 71.5 99 70.5 96.5 C69 100.5 64.5 100.5 63.5 96.8 C62 101 57 101 56 96.8 C55 100.5 50.5 100.5 49.5 96.5 C48.5 99 44.5 99.5 44 94.5 Z', '#FFF6EA'),
    line('M51.5 90.5 V84 M60 90.5 V82.5 M68.5 90.5 V84', '#7C86D6', 2.6),
    ...[[51.5, 79.5], [60, 78], [68.5, 79.5]].map(([x, y]) => fill(`M${x} ${y - 4} C${x + 2.4} ${y - 0.8} ${x + 2.6} ${y + 1} ${x + 2.4} ${y + 1.8} A2.4 2.4 0 0 1 ${x - 2.4} ${y + 1.8} C${x - 2.6} ${y + 1} ${x - 2.4} ${y - 0.8} ${x} ${y - 4} Z`, '#F2A33C')),
  ],
  lamp: () => [
    fill('M45 95 C45 103.5 53 107 60 107 C68 107 74 101.5 79 94 L71 95.5 C66 91.5 53 91.5 45 95 Z', '#C9744F'),
    oval(58, 95, 7.5, 2.2, '#8F4A2D'),
    fill('M79 82 C82 86 83 88.5 83 91 A4 4 0 0 1 75 91 C75 88.5 76 86 79 82 Z', '#F2A33C'),
    dot(79, 91.3, 1.9, '#FFF1C9'),
  ],
  wheat: () => [
    line('M58 109 C56 100 51 92 47 84 M59.5 109 C59 100 55 90 53.5 80 M60.5 109 V78 M61.5 109 C62 100 66 90 67.5 80 M62.5 109 C64 100 70 92 74 84', '#C9922F', 1.8),
    ...[[46, 82, -28], [53, 78, -12], [60.5, 76, 0], [68, 78, 12], [75, 82, 28]].flatMap(([x, y, lean]) => [0, 1, 2].map(i => oval(x - lean * 0.06 * i, y + i * 4, 2.6, 3, i === 1 ? '#E8B94A' : '#DDA83A'))),
    line('M54.5 100.5 Q60 103 66 100.5', '#9C5A3C', 3.2),
  ],
  bread: () => [
    oval(52.5, 92, 7, 5.2, '#E3B068'),
    oval(67.5, 92, 7, 5.2, '#DDA55A'),
    oval(60, 89.5, 7.5, 5.6, '#EBC07E'),
    line('M57.5 87.5 L59 90.5 M61.5 87 L63 90', '#C98F45', 1.3),
    fill('M44.5 93.5 H75.5 L72 108.5 H48 Z', '#B07C4E'),
    line('M46.5 98.5 H73.5 M47.5 103.5 H72.5 M54 94.5 L55 108 M66 94.5 L65 108', '#8A5A35', 1.4),
  ],
  ark: () => [
    fill('M52 86 H68 V96 H52 Z', '#E3C58F'),
    fill('M48.5 87.5 L60 78 L71.5 87.5 Z', '#C9655A'),
    dot(60, 91, 2.2, '#6B4428'),
    fill('M42.5 94.5 H77.5 C76.5 104 71 109 60 109 C49 109 43.5 104 42.5 94.5 Z', '#A8743A'),
    line('M46 99.5 H74 M49 104 H71', '#8A5A35', 1.5),
  ],
  roses: () => [
    line('M60 109 L52 90 M60 109 L60 86 M60 109 L68 90', LEAF, 2.2),
    oval(53, 101, 5, 2.4, LEAF),
    oval(67.5, 101.5, 5, 2.4, LEAF),
    ...[[51, 87], [60, 83], [69, 87]].flatMap(([x, y]) => [dot(x, y, 5.6, '#E08AA0'), dot(x + 0.6, y - 0.4, 3.2, '#C2607E'), dot(x + 1, y - 0.8, 1.3, '#E9AFC0')]),
  ],
  lily: () => [
    line('M60 110 C60 100 58 94 56 88 M60 103 C62 98 65 95 68 92', LEAF, 2.2),
    oval(64.5, 105, 5.5, 2.2, LEAF),
    fill('M56 90 C48 88 46 80 49 76 C52 77 53 79 54.5 81 C55 78 56 75 58.5 73.5 C60.5 77 60 80 59.5 82 C61.5 80.5 64 80 66 81 C65.5 87 61 90.5 56 90 Z', '#FFFBF2'),
    fill('M68 94 C63.5 92 63 87.5 65 85 C67 86 67.5 87 68.5 88 C69.5 86 71 84.5 73 84.5 C74.5 89 72.5 93.5 68 94 Z', '#FFFBF2'),
    dot(56, 84.5, 1.6, GOLD),
    dot(68.7, 90, 1.3, GOLD),
  ],
  shamrock: () => [
    line('M60 109 C61 103 60.5 98 60 93', '#4F8A45', 2.8),
    ...[[53, 92], [67, 92], [60, 82]].flatMap(([x, y]) => [dot(x - 2.6, y - 1, 4.4, '#5FA353'), dot(x + 2.6, y - 1, 4.4, '#5FA353'), dot(x, y + 1.5, 4.2, '#5FA353')]),
    line('M60 92 L54 91 M60 92 L66 91 M60 91 L60 84', '#4F8A45', 1.3),
  ],
  horn: () => [
    fill('M45 97 C51 104.5 61 101 65.5 91 C68 85 70.5 81 76.5 77.5 L84 87.5 C78 89.5 75 92.5 73 97.5 C67.5 110 51 113 42.5 101.5 Z', '#E2CFA6'),
    fill('M76.5 77.5 L84 87.5 C80 91 74.5 85 76.5 77.5 Z', '#B79F70'),
    line('M52 103.5 L54.5 108.5 M61.5 99 L66.5 104', '#C4AE80', 1.6),
  ],
  timbrel: () => [
    dot(60, 94, 14.5, '#B07C4E'),
    dot(60, 94, 11, CREAM),
    ...[0, 1, 2, 3, 4, 5].map(i => dot(60 + 12.8 * Math.cos((i * Math.PI) / 3 + 0.5), 94 + 12.8 * Math.sin((i * Math.PI) / 3 + 0.5), 2.3, GOLD)),
  ],
  coins: () => [
    fill('M52.5 87.5 C45.5 93 43 108.5 51.5 109 H68.5 C77 108.5 74.5 93 67.5 87.5 Z', '#A8743A'),
    fill('M51 80 C54 83 57 79.5 60 81.5 C63 79.5 66 83 69 80 L66.5 88 H53.5 Z', '#A8743A'),
    line('M53 87.5 H67', '#6B4428', 2.4),
    dot(60, 98.5, 5.4, GOLD),
    dot(60, 98.5, 3.3, '#F4D27A'),
  ],
  cloth: () => [
    fill('M47 99 H73 Q76 99 76 102 V105.5 Q76 108.5 73 108.5 H47 Q44 108.5 44 105.5 V102 Q44 99 47 99 Z', '#7A4FA3'),
    fill('M49 90.5 H71 Q74 90.5 74 93 V97 Q74 99.5 71 99.5 H49 Q46 99.5 46 97 V93 Q46 90.5 49 90.5 Z', '#C2607E'),
    fill('M51 82.5 H69 Q72 82.5 72 85 V88.5 Q72 91 69 91 H51 Q48 91 48 88.5 V85 Q48 82.5 51 82.5 Z', '#9B72C2'),
    line('M52 86.7 H68 M50 95 H70 M48 103.7 H72', '#FFFFFF', 1.2, 0.45),
  ],
  hammer: () => [line('M50 108 L66 88', WOOD, 4.4), fill('M58 79.5 L63 75.5 L79 89.5 L74.5 95 Z', '#98A0AC'), fill('M58 79.5 L60.5 77.5 L76.7 92.3 L74.5 95 Z', '#7C8490')],
  cup: () => [
    fill('M49.5 81 H70.5 C71 91 67 97 62 98 V104 C66 104.5 68.5 106 69 108.5 H51 C51.5 106 54 104.5 58 104 V98 C53 97 49 91 49.5 81 Z', GOLD),
    oval(60, 81.5, 10.5, 2.8, '#8C3B52'),
    line('M54 86.5 C54.5 90.5 56 93 58 94.5', '#F4D27A', 1.8),
  ],
  fruit: () => [dot(55.5, 97, 8, '#D9735F'), dot(64.5, 97, 8, '#D9735F'), fill('M48 99 C50 108 57 107 60 105.5 C63 107 70 108 72 99 Z', '#C25D4B'), line('M60 91 C60 87.5 61 85 63 83', WOOD, 2), oval(67, 84.5, 5, 2.6, LEAF), line('M52 93 Q53 91.5 54.5 91', '#FFFFFF', 1.8, 0.5)],
  gift: () => [
    fill('M47 89 H73 V108.5 H47 Z', '#3F8C8C'),
    fill('M45 86 H75 V92.5 H45 Z', '#4F9C9C'),
    fill('M57.5 86 H62.5 V108.5 H57.5 Z', GOLD),
    line('M60 85.5 C54 76 47 82 60 85.5 C66 76 73 82 60 85.5 Z', GOLD, 2.6),
  ],
  heart: () => [fill('M60 108 C50 101 45.5 95.5 45.5 89.5 C45.5 81.5 56 79.5 60 86.5 C64 79.5 74.5 81.5 74.5 89.5 C74.5 95.5 70 101 60 108 Z', '#D9735F'), line('M50 89.5 C50 86.5 52 85 54 85', '#FFFFFF', 2, 0.55)],
};

function coil(color: string, shade: string): Shape[] {
  return [
    line('M46 99 C46 91 74 91 74 99 C74 107 46 107 46 99 Z', color, 4.2),
    line('M47.5 94.5 C47.5 87 72.5 87 72.5 94.5 C72.5 102 47.5 102 47.5 94.5 Z', shade, 4.2),
    line('M49 90 C49 83 71 83 71 90 C71 97 49 97 49 90 Z', color, 4.2),
    line('M73 101 C78 105 74 110 79 114', color, 3.8),
  ];
}

function jar(clay: string, shade: string): Shape[] {
  return [
    line('M52 84.5 C45 84.5 45 93 48.5 94 M68 84.5 C75 84.5 75 93 71.5 94', shade, 2.8),
    fill('M54 80 H66 L65.3 84.5 C73 88 75 96.5 71.5 103.5 Q68.5 109 60 109 Q51.5 109 48.5 103.5 C45 96.5 47 88 54.7 84.5 Z', clay),
    line('M53.5 80.5 H66.5', shade, 2.8),
    line('M48.3 99.5 Q60 103.5 71.7 99.5', shade, 2),
  ];
}

/** An animal that goes with their story, at their right foot or on a shoulder. */
const BESIDE: Record<NonNullable<Look['beside']>, () => Shape[]> = {
  lion: () => [
    line('M112 148 C119 146 119 137 115 134', '#D99B4A', 3),
    dot(116, 133.5, 3, '#A9642F'),
    oval(100, 145, 12, 9, '#E3A957'),
    dot(97, 129.5, 13, '#B5733A'),
    dot(88.5, 120.5, 4, '#B5733A'),
    dot(105.5, 120.5, 4, '#B5733A'),
    dot(97, 130.5, 9, '#EDB565'),
    dot(93.5, 129, 1.5, INK),
    dot(100.5, 129, 1.5, INK),
    fill('M95.2 132 H98.8 L97 134 Z', INK),
    line('M94.5 135.3 Q97 137.3 99.5 135.3', INK, 1.2),
    dot(91, 132.5, 1.7, CHEEK, 0.7),
    dot(103, 132.5, 1.7, CHEEK, 0.7),
    oval(93, 152, 4.5, 2.8, '#D99B4A'),
    oval(104, 152, 4.5, 2.8, '#D99B4A'),
  ],
  sheep: () => [
    line('M96 146 V153 M108 146 V153', '#4A3F3A', 3.2),
    ...[[94, 140, 7], [102, 142.5, 8], [110, 140, 7], [98, 134.5, 7], [106, 134.5, 7]].map(([x, y, r]) => dot(x, y, r, '#FFFBF2')),
    line('M95 145.5 Q99 149 102.5 146 Q106 149 110 145.5', '#DDD3C2', 1.5),
    oval(92, 131, 6.4, 6, '#E9D3BA'),
    oval(86, 128.5, 3.4, 1.9, '#D9BD9E', 1),
    oval(98, 128.5, 3.4, 1.9, '#D9BD9E', 1),
    dot(89.8, 130.5, 1.2, INK),
    dot(94.4, 130.5, 1.2, INK),
  ],
  donkey: () => [
    oval(103, 143, 12, 8.5, '#A39182'),
    line('M96 148 V153 M109 148 V153', '#8F7D6F', 4),
    oval(86.5, 117, 2.7, 7.5, '#8F7D6F'),
    oval(98, 117, 2.7, 7.5, '#8F7D6F'),
    fill('M84 126 C84 119.5 100.5 119.5 100.5 126 C100.5 134 99 143 92.3 143 C85.5 143 84 134 84 126 Z', '#A39182'),
    oval(92.3, 138.5, 6.5, 4.8, '#EAD8BF'),
    dot(88.5, 128, 1.5, INK),
    dot(96, 128, 1.5, INK),
    dot(90.3, 138, 0.9, '#7A6252'),
    dot(94.3, 138, 0.9, '#7A6252'),
  ],
  bear: () => [
    oval(101, 142.5, 12.5, 11, '#7A5238'),
    dot(89.5, 121.5, 4.3, '#7A5238'),
    dot(105.5, 121.5, 4.3, '#7A5238'),
    dot(89.7, 121.8, 2, '#B98A5A'),
    dot(105.3, 121.8, 2, '#B98A5A'),
    dot(97.5, 129.5, 11, '#8A5F42'),
    oval(97.5, 133.5, 5.8, 4.6, '#C79E74'),
    dot(93.3, 127.5, 1.5, INK),
    dot(101.7, 127.5, 1.5, INK),
    oval(97.5, 131.7, 2, 1.4, INK),
    line('M95.5 135 Q97.5 136.8 99.5 135', INK, 1.2),
    oval(92.5, 152, 5, 3, '#6B4631'),
    oval(107, 152, 5, 3, '#6B4631'),
  ],
  duck: () => [
    fill('M86.5 140 C90 136.5 99 139 105 138.5 C110 138 114 134.5 117 132 C118.5 141 113 150.5 102 150.5 C92 150.5 86 147 86.5 140 Z', '#FFFBF2'),
    fill('M97 142 C103 139.5 110 140.5 113.5 137.5 C113 145 106 148.5 98.5 147 Z', '#3A3742'),
    dot(91, 132, 7.2, '#FFFBF2'),
    fill('M84.2 130 C85.5 123.5 97 123.5 98 130.5 C94 128.5 88.5 128.5 84.2 130 Z', '#3A3742'),
    fill('M84.3 131.5 L77.5 134.5 L84.8 136.3 Z', '#D9A441'),
    dot(88, 131.3, 1.3, INK),
    line('M98 150.5 V153.5 M104 150.5 V153.5', '#D9A441', 2.2),
  ],
  bird: () => [
    fill('M79 74.5 C79 66.5 90 65 92 72 L98 69.5 C97 76 92 80.5 86 80.5 C81.5 80.5 79 78 79 74.5 Z', '#B5654A'),
    fill('M85 73.5 C89 72 92 73.5 94 72.5 C93 77 89 78.5 85.5 77.5 Z', '#8C4A3A'),
    fill('M79.3 72.5 L74.8 74.3 L79 76 Z', '#E8B94A'),
    dot(82.5, 72, 1.2, INK),
  ],
};

/** One person, from head to foot. */
function dressed(look: Look): Shape[] {
  const skin = SKINS[look.skin];
  const side = look.holds && look.holds in AT_SIDE ? AT_SIDE[look.holds as AtSide] : null;
  const held = look.holds && look.holds in IN_HANDS ? IN_HANDS[look.holds as InHands] : null;
  const bareheaded = look.head.wear === 'hair' || look.head.wear === 'long' || look.head.wear === 'bald';
  const brow = mix(look.beard?.color ?? (bareheaded ? look.head.color : '#4A3326'), INK, 0.1);
  const hands = held ? [dot(48.5, 97.5, 5, skin), dot(71.5, 97.5, 5, skin)] : [dot(55.5, 92.5, 5, skin), side ? dot(94, 97, 5.2, skin) : dot(64.5, 92.5, 5, skin)];
  return [
    ...feet(look.skin),
    ...behind(look.head),
    ...robe(look),
    ...(look.over ? mantle(look.over) : []),
    ...(look.belt ? belt(look.belt) : []),
    ...(side ? side() : []),
    ...arms(look.over ?? look.robe, !!side),
    ...(held ? [] : hands),
    ...(look.head.wear === 'nun' ? linen() : []),
    ...(look.asleep ? asleep(skin, brow) : face(skin, brow, !look.beard)),
    ...over(look.head),
    ...(look.beard ? beard(look.beard.color, !!look.beard.long) : []),
    ...(look.crown ? crown() : []),
    // in front of a long beard, or nobody would see Noah's ark
    ...(held ? [...held(), ...hands] : []),
    ...(look.beside ? BESIDE[look.beside]() : []),
  ];
}

/** Drawn at another size, with the middle of their feet at x, y. */
const standing = (x: number, y: number, scale: number, shapes: Shape[]): Shape => ({ kind: 'group', x: Math.round(x - 60 * scale), y: Math.round(y - 153 * scale), scale, shapes });

const pillar = (): Shape[] => [
  fill('M43 99 H77 L79 147 H41 Z', '#D9D2C3'),
  line('M50 103 L49 145 M57 103 L56.5 145 M64 103 L64 145 M71 103 L72 145', '#BDB5A4', 1.8),
  fill('M36 91 H84 Q86 91 86 93 V97 Q86 99 84 99 H36 Q34 99 34 97 V93 Q34 91 36 91 Z', '#E6E0D3'),
  fill('M36 146 H84 Q87 146 87 149 V151.5 Q87 154 84 154 H36 Q33 154 33 151.5 V149 Q33 146 36 146 Z', '#C9C1B0'),
];

/** Somebody, as they stand there when the cloth is off. */
export function person(look: Look): Shape[] {
  if (look.up) return [...pillar(), standing(60, 91.5, 0.58, dressed(look))];
  if (look.brother) return [standing(34, 153, 0.8, dressed(look)), standing(86, 153, 0.8, dressed(look.brother))];
  if (look.small) return [standing(60, 153, 0.84, dressed(look))];
  return dressed(look);
}
