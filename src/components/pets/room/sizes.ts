// Every piece in the room, by size: the agreement between the rules and the drawings. The builder stands a plain box of
// this size there until the drawing comes, and the artist draws to it. An artist who needs another size changes the row
// here, and everything follows. Plain data, no React. The why is in design/nook/PLAN.md.
//
// All in room units (space.ts), as the piece is drawn at the very front of the floor. The pal's box is 184, its body 125.
//   w, h   the picture: across, and from its foot line to its highest point
//   d      how much of that height is its top, or for a thing without one (a tree in a pot) its stand on the floor.
//          A table 90 deep has a top 36 high (0.4, STAGE.tilt), and 84 of front under it: h 120, d 36.
//   foot   how wide it is where it touches the floor, when that is less than w (a tree)

/** ground: stands on the floor, and small ones on tops too. flat: lies on the floor, under everything. wall: on the back wall. beam: hangs from the beam. */
export type Place = 'ground' | 'flat' | 'wall' | 'beam';

/**
 * Somewhere a small thing can stand, or the pal can lie, measured in the picture from the piece's own (0, 0):
 * the front edge of the top is `y` up, it is `w` wide (around `x`) and goes on up the picture for `d`.
 */
export type Top = { y: number; w: number; d: number; x?: number; /** Only for the pal: a bed, a cushion. */ pal?: true };

/**
 * x, y: where the light sits, from the piece's own (0, 0), y up. r: how far it reaches. A window ('window', or 'glass' for
 * coloured glass) is always alight: it lays its own shape on the floor in front of it (light.tsx), `r` to each side, or
 * as wide as the big window's when that is 0.
 */
export type Glow = { x: number; y: number; r: number; tone: 'flame' | 'lamp' | 'fire' | 'cool' | 'window' | 'glass' };

export type PieceSize = {
  place: Place;
  w: number;
  h: number;
  d: number;
  foot?: number;
  /** Small enough to stand on a table, a shelf, a sill. */
  small?: true;
  tops?: Top[];
  glow?: Glow;
  /** How many sides are drawn. 1: turning mirrors it. 2: front and side. 3: front, side and back. The fourth is always the side, mirrored. */
  sides: 1 | 2 | 3;
  /** Its picture when it is turned a quarter, for 2 and 3 sides, and the tops as they are then. */
  side?: { w: number; h: number; d: number; tops?: Top[] };
};

type More = Partial<Omit<PieceSize, 'place' | 'w' | 'h' | 'd'>>;
const flat = (w: number, h: number): PieceSize => ({ place: 'flat', w, h, d: h, sides: 1 });
const wall = (w: number, h: number, more?: More): PieceSize => ({ place: 'wall', w, h, d: 0, sides: 1, ...more });
const beam = (w: number, h: number, more?: More): PieceSize => ({ place: 'beam', w, h, d: 0, sides: 1, ...more });
const ground = (w: number, h: number, d: number, more?: More): PieceSize => ({ place: 'ground', w, h, d, sides: 1, ...more });
const glow = (tone: Glow['tone'], x: number, y: number, r: number): Glow => ({ tone, x, y, r });

export const SIZES: Record<string, PieceSize> = {
  // ---- artist A: what is in nookData.ts ----
  bluerug: flat(330, 98),
  rug: flat(276, 80),
  wreath: flat(224, 90),
  candles: ground(38, 62, 12, { small: true, glow: glow('flame', 0, 46, 190) }),
  lily: ground(68, 110, 18, { small: true, foot: 46 }),
  cushion: ground(166, 76, 44, { tops: [{ y: 26, w: 128, d: 34, pal: true }] }),
  hay: ground(138, 96, 32, { sides: 2, tops: [{ y: 64, w: 130, d: 28 }], side: { w: 80, h: 120, d: 55, tops: [{ y: 64, w: 74, d: 50 }] } }),
  treeL: ground(178, 262, 26, { foot: 66 }),
  treeR: ground(178, 262, 26, { foot: 66 }),
  lantern: ground(80, 228, 16, { foot: 46, glow: glow('lamp', 15, 180, 250) }),
  censer: ground(42, 96, 15, { small: true }),
  jackolantern: ground(66, 68, 22, { small: true, glow: glow('flame', 0, 28, 160) }),
  pilgrimlantern: ground(66, 138, 14, { foot: 44, glow: glow('lamp', 19, 74, 200) }),
  bench: ground(160, 110, 24, { sides: 3, tops: [{ y: 44, w: 150, d: 20 }], side: { w: 62, h: 150, d: 64, tops: [{ y: 44, x: 6, w: 44, d: 58 }] } }),
  plant: ground(86, 118, 18, { small: true, foot: 50 }),
  scripture: ground(74, 126, 22, { sides: 2, side: { w: 62, h: 128, d: 26 } }),
  wheat: ground(76, 118, 15, { small: true, foot: 46 }),
  cross: wall(98, 156),
  rose: wall(164, 164, { glow: glow('glass', 0, 0, 66) }),
  glass: wall(194, 292, { glow: glow('glass', 0, 0, 76) }),
  tapestry: wall(114, 190),
  autumnwreath: wall(112, 112),
  web: wall(132, 132),
  greatweb: wall(336, 336),
  prayerlights: beam(244, 270, { glow: glow('flame', 0, -140, 220) }),
  prayerweb: beam(106, 146),
  lights: beam(480, 86, { glow: glow('lamp', 0, -50, 260) }),
  dove: beam(98, 76),
  lamp: beam(88, 60, { glow: glow('flame', 37, -16, 230) }),
  mobile: beam(112, 84),
  chimes: beam(62, 92),
  bats: beam(132, 86),
  garland: beam(480, 72),

  // ---- artist B: the collection (collectionData.ts) ----
  roundrug: flat(264, 106),
  starrug: flat(264, 106),
  reedmat: flat(280, 72),
  flagstones: flat(306, 102),
  kneeler: ground(112, 132, 32, { sides: 3, side: { w: 80, h: 146, d: 45 } }),
  pillowpile: ground(134, 88, 36, { tops: [{ y: 48, w: 96, d: 24, pal: true }] }),
  mossbed: ground(134, 62, 38),
  bookpile: ground(88, 104, 26, { small: true, tops: [{ y: 80, w: 58, d: 16 }] }),
  candletable: ground(130, 136, 34, { tops: [{ y: 58, w: 120, d: 30 }], glow: glow('flame', 0, 104, 240) }),
  firepit: ground(134, 104, 42, { glow: glow('fire', 0, 52, 330) }),
  tallolive: ground(140, 266, 25, { foot: 72 }),
  bookcase: ground(158, 260, 24, { sides: 3, tops: [{ y: 236, w: 150, d: 20 }], side: { w: 62, h: 300, d: 64, tops: [{ y: 236, w: 54, d: 58 }] } }),
  floorlamp: ground(94, 246, 20, { foot: 58, glow: glow('lamp', 0, 198, 270) }),
  palm: ground(226, 254, 25, { foot: 72 }),
  clock: ground(92, 270, 24, { sides: 2, side: { w: 60, h: 284, d: 37 } }),
  ladder: ground(108, 236, 18),
  pillar: ground(96, 240, 30, { tops: [{ y: 210, w: 80, d: 24 }] }),
  candelabra: ground(162, 222, 22, { foot: 66, glow: glow('flame', 0, 200, 290) }),
  birdcage: ground(110, 244, 27, { foot: 78 }),
  sunflowers: ground(164, 230, 26, { foot: 92 }),
  cypress: ground(84, 272, 23, { foot: 70 }),
  chair: ground(104, 172, 34, { sides: 3, tops: [{ y: 70, w: 92, d: 28 }], side: { w: 90, h: 178, d: 42, tops: [{ y: 70, w: 74, d: 36 }] } }),
  rocker: ground(132, 178, 42, { sides: 2, tops: [{ y: 66, w: 100, d: 28, pal: true }], side: { w: 124, h: 182, d: 50 } }),
  easel: ground(122, 212, 34),
  sampler: wall(152, 138),
  moonwindow: wall(154, 154),
  plantshelf: wall(174, 162, { tops: [{ y: -22, w: 150, d: 12 }] }),
  landscape: wall(188, 138),
  wallclock: wall(132, 132),
  banner: wall(126, 180),
  ivy: wall(184, 204),
  mirror: wall(106, 150),
  map: wall(178, 164),
  lancet: wall(98, 196, { glow: glow('glass', 0, 0, 40) }),
  quilt: wall(164, 164),
  noteboard: wall(182, 146),
  fairycurtain: beam(480, 346, { glow: glow('lamp', 0, -160, 330) }),
  lanterntrio: beam(224, 134, { glow: glow('lamp', 0, -74, 260) }),
  macrame: beam(194, 176),
  chandelier: beam(214, 162, { glow: glow('flame', 0, -92, 330) }),
  flagbunting: beam(480, 114),
  canopy: beam(480, 256),
  driedgarland: beam(480, 142),
  skylight: beam(312, 292, { glow: glow('cool', 0, -60, 320) }),

  // ---- artist B: six free pieces, in everybody's basket from the start ----
  palbed: ground(218, 110, 56, { tops: [{ y: 24, w: 170, d: 40, pal: true }] }),
  table: ground(168, 122, 37, { sides: 2, tops: [{ y: 84, w: 158, d: 32 }], side: { w: 96, h: 152, d: 67, tops: [{ y: 84, w: 88, d: 62 }] } }),
  shelf: wall(174, 44, { tops: [{ y: 2, w: 160, d: 14 }] }),
  stool: ground(104, 160, 34, { sides: 3, tops: [{ y: 66, w: 92, d: 28 }], side: { w: 88, h: 166, d: 42, tops: [{ y: 66, w: 74, d: 36 }] } }),
  lowcase: ground(172, 176, 24, { sides: 3, tops: [{ y: 152, w: 164, d: 20 }], side: { w: 62, h: 220, d: 68, tops: [{ y: 152, w: 54, d: 62 }] } }),
  curtain: wall(330, 372),

  // ---- the stage's own, drawn by the art director: a window with the place outside in it ----
  window: wall(284, 336, { tops: [{ y: -164, w: 262, d: 10 }], glow: glow('window', 0, 0, 0) }),
};

/** A keepsake from the shelf on the Me tab: it stands on tables, shelves and sills, or on the floor. */
export const KEEPSAKE: PieceSize = ground(58, 62, 14, { small: true });

export const sizeOf = (id: string): PieceSize => SIZES[id] ?? KEEPSAKE;
