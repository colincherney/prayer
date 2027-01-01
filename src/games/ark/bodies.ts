// How each pal is built, for standing one on top of another. Every pal is drawn on the same 240 x 260 board, but a
// lamb fills it and a foal hardly does, so each has its own size here, and where its head and its feet are.
// Measured once from the drawings themselves (the rows of solid paint, and the dots of the eyes), with soft shadows,
// loose petals and the like left out. Anything not in the table stands on sensible guesses, in its second look.

export type Eye = {
  x: number;
  y: number;
  r: number;
  /** The colour of the face round it, to paint over the open eye when it closes. */
  skin: string;
  /** The closed eye's own colour. */
  ink?: string;
};

export type Look = {
  /** How wide to draw the board, in the game's units. */
  size: number;
  /** On the board, from the top: where the next pal's feet go, and where its own feet end. */
  head: number;
  foot: number;
  /** Half the width of its body, on the board. */
  half: number;
  /** The middle of its body, when that is not the middle of the board. */
  mid?: number;
  eyes?: readonly Eye[];
};

/** One way a pal can come aboard. Lengths in the game's units. */
export type Passenger = { pet: string; stage: 1 | 2; look: Look; rise: number; half: number };

/** Who is in one game, and who comes when, as places in `all`. */
export type Crew = { all: readonly Passenger[]; order: readonly number[] };

const BOARD = 240;
const both = (left: number, right: number, y: number, r: number, skin: string, ink?: string): readonly Eye[] => [
  { x: left, y, r, skin, ink },
  { x: right, y, r, skin, ink },
];

/**
 * Keyed by pet and stage. The feet end where the shadow that is painted under them begins: up on somebody's head it would
 * look like a dish. Some first stages are left out: they have things lying on the ground beside them.
 */
export const LOOKS: Readonly<Record<string, Look>> = {
  'lamb.2': { size: 74, head: 74, foot: 228, half: 78, eyes: both(108.3, 131.7, 115.2, 4.7, '#F1E2CC') },
  'dove.1': { size: 96, head: 134, foot: 235.5, half: 66, eyes: both(108, 132, 174, 5, '#F4F1EA') },
  'dove.2': { size: 104, head: 141, foot: 229.5, half: 50, eyes: [{ x: 166, y: 139, r: 3.4, skin: '#F7F5F0' }] },
  'lion.1': { size: 80, head: 95, foot: 233.5, half: 36, eyes: both(108, 132, 138, 4.4, '#EDB565') },
  'lion.2': { size: 78, head: 86, foot: 231.5, half: 54, eyes: both(108, 132, 146, 3.8, '#EDB565') },
  'ember.1': { size: 96, head: 130, foot: 235, half: 36, eyes: both(114, 126, 168, 3, '#FFE08A') },
  'ember.2': { size: 80, head: 92, foot: 232.5, half: 26, eyes: both(113, 127, 140, 3.4, '#FFE08A') },
  'dragon.1': { size: 70, head: 50, foot: 220, half: 65, eyes: both(108, 132, 60, 7, '#1C9C98', '#0A3B3D') },
  'dragon.2': { size: 62, head: 44, foot: 229.5, half: 80, mid: 126 },
  'pumpkin.1': { size: 153, head: 186, foot: 233.5, half: 34, eyes: both(112.8, 127.2, 210.6, 3.3, '#E8B04A') },
  'pumpkin.2': { size: 104, head: 143, foot: 232.5, half: 63, eyes: both(105, 135, 178, 9, '#E8873A', '#FFE08A') },
  'turkey.1': { size: 140, head: 165, foot: 237, half: 27, eyes: both(114.2, 125.8, 178, 2.6, '#B9783F') },
  'turkey.2': { size: 104, head: 138, foot: 236.5, half: 38, eyes: both(112, 128, 154, 3.6, '#B9783F') },
  'donkey.1': { size: 120, head: 147, foot: 237, half: 28, eyes: both(111.4, 128.6, 170.8, 3, '#B4A698') },
  'donkey.2': { size: 84, head: 108, foot: 236.5, half: 38, eyes: both(108, 132, 144, 4.2, '#B4A698') },
  'rat.1': { size: 86, head: 118, foot: 252, half: 54, eyes: both(110.3, 129.7, 144.2, 3.4, '#C8C3D0') },
  'rat.2': { size: 78, head: 92, foot: 233, half: 41, eyes: both(106.2, 133.8, 129.3, 4.8, '#C8C3D0') },
  'ox.1': { size: 92, head: 129, foot: 252, half: 68, eyes: both(109.3, 130.7, 154.4, 3.2, '#9A6646') },
  'ox.2': { size: 80, head: 96, foot: 233.5, half: 44, eyes: both(104.7, 135.3, 133, 4.6, '#9A6646') },
  'tiger.2': { size: 72, head: 79, foot: 232.5, half: 45, eyes: both(103.8, 136.3, 119.5, 5.3, '#EFA04A') },
  'rabbit.1': { size: 92, head: 128, foot: 250, half: 48, mid: 118, eyes: both(111.6, 128.4, 147.8, 2.9, '#FAF7F0') },
  'rabbit.2': { size: 94, head: 118, foot: 234.5, half: 34, eyes: both(108, 132, 148, 4.2, '#FAF7F0') },
  'loong.1': { size: 92, head: 126, foot: 252, half: 60, eyes: both(110.1, 129.9, 164, 3.2, '#D9534A') },
  'loong.2': { size: 88, head: 108, foot: 233.5, half: 70, mid: 124, eyes: both(105.8, 134.2, 137.4, 4.6, '#D9534A') },
  'snake.1': { size: 82, head: 112, foot: 251, half: 52, eyes: both(107.4, 132.6, 131.6, 4.4, '#86C893') },
  'snake.2': { size: 68, head: 68, foot: 231, half: 70, eyes: both(102, 138, 98, 6.3, '#86C893') },
  'horse.1': { size: 102, head: 117, foot: 225.5, half: 32, eyes: both(108.7, 131.3, 147.9, 3.4, '#B9783F') },
  'horse.2': { size: 72, head: 80, foot: 235.5, half: 46, eyes: both(103.9, 136.1, 124.7, 4.8, '#B9783F') },
  'goat.1': { size: 84, head: 113, foot: 252, half: 66, eyes: both(110.8, 129.2, 137.5, 3.2, '#F4ECDA') },
  'goat.2': { size: 82, head: 99, foot: 233.5, half: 39, eyes: both(106.8, 133.2, 134.2, 4.6, '#F4ECDA') },
  'monkey.1': { size: 98, head: 115, foot: 222, half: 34, eyes: both(111.1, 128.9, 140.8, 3.7, '#F0CFA8') },
  'monkey.2': { size: 72, head: 79, foot: 232.5, half: 42, eyes: both(107.3, 132.7, 116.3, 5.3, '#F0CFA8') },
  'rooster.1': { size: 90, head: 101, foot: 225.5, half: 42 },
  'rooster.2': { size: 72, head: 78, foot: 231.5, half: 61, eyes: both(103.3, 136.7, 125.2, 5.8, '#F7F5F0') },
  'dog.2': { size: 64, head: 57, foot: 231.5, half: 57, eyes: [{ x: 101.5, y: 100, r: 6, skin: '#B5824A' }, { x: 138.5, y: 100, r: 6, skin: '#E3B57A' }] },
  'pig.1': { size: 86, head: 89, foot: 218.5, half: 40, eyes: both(105.3, 134.7, 121.4, 4.4, '#F5C2C4') },
  'pig.2': { size: 60, head: 46, foot: 231, half: 57, eyes: both(99, 141, 92, 6.3, '#F5C2C4') },
  'frostLord.1': { size: 80, head: 92, foot: 238, half: 46 },
  'frostLord.2': { size: 80, head: 92, foot: 238, half: 50 },
  'beloved.1': { size: 84, head: 99, foot: 238, half: 33 },
  'beloved.2': { size: 68, head: 62, foot: 239, half: 49 },
  'vesper.1': { size: 74, head: 74, foot: 238, half: 41, mid: 117 },
  'vesper.2': { size: 70, head: 62, foot: 238, half: 44 },
  'gladi.1': { size: 150, head: 168, foot: 238, half: 31 },
  'gladi.2': { size: 92, head: 114, foot: 238, half: 40 },
};

/** A pal nobody has measured yet: about as tall and as wide as most of them. */
export const GUESS: Look = { size: 76, head: 88, foot: 240, half: 40 };

const passenger = (pet: string, stage: 1 | 2, look: Look): Passenger => ({
  pet,
  stage,
  look,
  rise: ((look.foot - look.head) * look.size) / BOARD,
  half: (look.half * look.size) / BOARD,
});

/** Everybody who can come aboard, from the pals that are out: each in one or both of its first two looks. */
export function passengers(pets: readonly string[]): Passenger[] {
  const all = pets.flatMap(pet => {
    const known = ([1, 2] as const).filter(stage => LOOKS[`${pet}.${stage}`]);
    return known.length ? known.map(stage => passenger(pet, stage, LOOKS[`${pet}.${stage}`])) : [passenger(pet, 2, GUESS)];
  });
  return all.length ? all : [passenger('lamb', 2, LOOKS['lamb.2'])];
}

/** Nobody thinner than this comes in the first few: a candle is a hard thing to stand a lion on. */
const STURDY = 10;
const EASY = 4;
const ROUNDS = 6;
const TRIES = 40;

/**
 * Who comes when, as places in `all`. Everyone once in a mixed-up order, then everyone again in another, never the
 * same pal twice running if it can be helped. `first` (your own companion) leads the way.
 */
export function lineUp(all: readonly Passenger[], next: () => number, first?: string): number[] {
  const out: number[] = [];
  /** One round after what is there already: everyone once, and how many times somebody had to follow themselves. */
  const round = () => {
    const went: number[] = [];
    const left = all.map((_, i) => i);
    let twice = 0;
    while (left.length) {
      const last = went[went.length - 1] ?? out[out.length - 1];
      const before = last === undefined ? '' : all[last].pet;
      const wanted = left.filter(i => {
        if (last === undefined && first && all.some(p => p.pet === first)) return all[i].pet === first;
        return all[i].pet !== before && (out.length + went.length >= EASY || all[i].half >= STURDY);
      });
      const from = wanted.length ? wanted : left;
      const pick = from[Math.floor(next() * from.length)];
      if (all[pick].pet === before) twice += 1;
      went.push(pick);
      left.splice(left.indexOf(pick), 1);
    }
    return { went, twice };
  };
  for (let n = 0; n < ROUNDS; n++) {
    let best = round();
    for (let t = 0; t < TRIES && best.twice > 0; t++) {
      const other = round();
      if (other.twice < best.twice) best = other;
    }
    out.push(...best.went);
  }
  return out;
}
