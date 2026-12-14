// The night sky (flag nightSky): the shapes hidden in the stars, and the rules for finding them. Nothing is drawn here.
// Each night has one shape. You join its stars with your finger, one after another, and when the last star is joined
// the shape has a name and a verse. Shapes you have found are kept in an album.

/** A point in the shape's own 100 x 100 box. */
export type Pt = [number, number];
export type Constellation = {
  id: string;
  name: string;
  stars: Pt[];
  /** How it is drawn: one list of stars for each stroke of the pen. The finger lifts between strokes. */
  strokes: number[][];
  /** Lines that appear by themselves once the shape is found (the rungs of the ladder). */
  extra?: [number, number][];
  verse: string;
  ref: string;
};

export const CONSTELLATIONS: Constellation[] = [
  {
    id: 'dove',
    name: 'The Dove',
    stars: [[5, 46], [31, 56], [43, 8], [57, 44], [79, 35], [95, 42], [62, 68], [9, 70]],
    strokes: [[0, 1, 2, 3, 4, 5, 6, 1, 7]],
    verse: 'He saw the Spirit of God descending like a dove, and lighting upon him.',
    ref: 'Matthew 3:16',
  },
  {
    id: 'cross',
    name: 'The Cross',
    stars: [[50, 8], [50, 36], [26, 36], [74, 36], [50, 92]],
    strokes: [[0, 1, 4], [2, 1, 3]],
    verse: 'But God forbid that I should glory, save in the cross of our Lord Jesus Christ.',
    ref: 'Galatians 6:14',
  },
  {
    id: 'crown',
    name: 'The Crown',
    stars: [[18, 76], [12, 34], [33, 54], [50, 22], [67, 54], [88, 34], [82, 76]],
    strokes: [[0, 1, 2, 3, 4, 5, 6, 0]],
    verse: 'Blessed is the man that endureth temptation: for when he is tried, he shall receive the crown of life.',
    ref: 'James 1:12',
  },
  {
    id: 'staff',
    name: "The Shepherd's Staff",
    stars: [[58, 94], [56, 64], [54, 36], [47, 16], [33, 10], [21, 22], [27, 38]],
    strokes: [[0, 1, 2, 3, 4, 5, 6]],
    verse: 'Thy rod and thy staff they comfort me.',
    ref: 'Psalm 23:4',
  },
  {
    id: 'fish',
    name: 'The Fish',
    stars: [[10, 32], [30, 50], [56, 30], [90, 50], [56, 70], [10, 68]],
    strokes: [[0, 1, 4, 3, 2, 1, 5]],
    verse: 'Follow me, and I will make you fishers of men.',
    ref: 'Matthew 4:19',
  },
  {
    id: 'anchor',
    name: 'The Anchor',
    stars: [[50, 8], [32, 30], [50, 30], [68, 30], [50, 90], [20, 64], [80, 64]],
    strokes: [[0, 2, 4], [1, 2, 3], [5, 4, 6]],
    verse: 'Which hope we have as an anchor of the soul, both sure and stedfast.',
    ref: 'Hebrews 6:19',
  },
  {
    id: 'boat',
    name: 'The Boat',
    stars: [[8, 60], [24, 82], [76, 82], [92, 60], [50, 60], [50, 12], [78, 48]],
    strokes: [[0, 1, 2, 3, 4, 0], [4, 5, 6, 4]],
    verse: 'And he arose, and rebuked the wind, and said unto the sea, Peace, be still.',
    ref: 'Mark 4:39',
  },
  {
    id: 'candle',
    name: 'The Candle',
    stars: [[50, 6], [41, 26], [59, 26], [38, 40], [62, 40], [62, 92], [38, 92]],
    strokes: [[0, 1, 2, 0], [3, 4, 5, 6, 3]],
    verse: 'Ye are the light of the world. A city that is set on an hill cannot be hid.',
    ref: 'Matthew 5:14',
  },
  {
    id: 'star',
    name: 'The Star',
    stars: [[50, 4], [59, 41], [96, 50], [59, 59], [50, 96], [41, 59], [4, 50], [41, 41]],
    strokes: [[0, 1, 2, 3, 4, 5, 6, 7, 0]],
    verse: 'When they saw the star, they rejoiced with exceeding great joy.',
    ref: 'Matthew 2:10',
  },
  {
    id: 'key',
    name: 'The Key',
    stars: [[8, 50], [24, 32], [40, 50], [24, 68], [70, 50], [90, 50], [90, 68], [70, 66]],
    strokes: [[0, 1, 2, 3, 0], [2, 4, 5, 6], [4, 7]],
    verse: 'Behold, I have set before thee an open door, and no man can shut it.',
    ref: 'Revelation 3:8',
  },
  {
    id: 'heart',
    name: 'The Heart',
    stars: [[50, 90], [14, 50], [18, 24], [36, 14], [50, 30], [64, 14], [82, 24], [86, 50]],
    strokes: [[0, 1, 2, 3, 4, 5, 6, 7, 0]],
    verse: 'Create in me a clean heart, O God; and renew a right spirit within me.',
    ref: 'Psalm 51:10',
  },
  {
    id: 'cup',
    name: 'The Cup',
    stars: [[24, 12], [76, 12], [50, 52], [50, 84], [30, 90], [70, 90]],
    strokes: [[0, 1, 2, 0], [2, 3], [4, 3, 5]],
    verse: 'Thou anointest my head with oil; my cup runneth over.',
    ref: 'Psalm 23:5',
  },
  {
    id: 'ladder',
    name: 'The Ladder',
    stars: [[30, 94], [34, 66], [38, 38], [42, 10], [70, 94], [66, 66], [62, 38], [58, 10]],
    strokes: [[0, 1, 2, 3], [4, 5, 6, 7]],
    extra: [[1, 5], [2, 6], [3, 7]],
    verse: 'And he dreamed, and behold a ladder set up on the earth, and the top of it reached to heaven.',
    ref: 'Genesis 28:12',
  },
  {
    id: 'hills',
    name: 'The Hills',
    stars: [[4, 84], [28, 40], [42, 60], [64, 16], [96, 84]],
    strokes: [[0, 1, 2, 3, 4]],
    verse: 'I will lift up mine eyes unto the hills, from whence cometh my help.',
    ref: 'Psalm 121:1',
  },
  {
    id: 'bow',
    name: 'The Bow',
    stars: [[6, 84], [12, 52], [28, 28], [50, 18], [72, 28], [88, 52], [94, 84]],
    strokes: [[0, 1, 2, 3, 4, 5, 6]],
    verse: 'I do set my bow in the cloud, and it shall be for a token of a covenant between me and the earth.',
    ref: 'Genesis 9:13',
  },
  {
    id: 'tent',
    name: 'The Tent',
    stars: [[8, 86], [50, 14], [92, 86], [50, 86], [50, 52]],
    strokes: [[0, 1, 2, 3, 0], [3, 4]],
    verse: 'In the time of trouble he shall hide me in his pavilion: in the secret of his tabernacle shall he hide me.',
    ref: 'Psalm 27:5',
  },
];

/** One touch of a star. `draw` is false for the first star of a stroke: the finger goes there without a line. */
export type Step = { star: number; draw: boolean };

/** The stars to touch, in order. */
export function stepsOf(c: Constellation): Step[] {
  return c.strokes.flatMap(stroke => stroke.map((star, i) => ({ star, draw: i > 0 })));
}

/** The lines that have been drawn after `done` steps, each as a pair of stars. */
export function linesAfter(c: Constellation, done: number): [number, number][] {
  const steps = stepsOf(c);
  const out: [number, number][] = [];
  for (let i = 1; i < Math.min(done, steps.length); i++) if (steps[i].draw) out.push([steps[i - 1].star, steps[i].star]);
  return out;
}

/** Which stars have been touched after `done` steps. */
export function litAfter(c: Constellation, done: number): Set<number> {
  return new Set(stepsOf(c).slice(0, done).map(s => s.star));
}

/** Touching a star: the count of steps done afterwards. Only the next star in the order counts. */
export function touch(c: Constellation, done: number, star: number): number {
  const steps = stepsOf(c);
  return done < steps.length && steps[done].star === star ? done + 1 : done;
}

export const isFound = (c: Constellation, done: number) => done >= stepsOf(c).length;

/** The star nearest a point, if it is within `reach` (in the shape's own units). */
export function starNear(c: Constellation, x: number, y: number, reach: number): number | null {
  let best: number | null = null;
  let bestD = reach;
  c.stars.forEach(([sx, sy], i) => {
    const d = Math.hypot(sx - x, sy - y);
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/**
 * The night a moment belongs to, as a count of days. A night runs from noon to noon, so the small hours still belong
 * to the evening before and the shape doesn't change while you are looking at it.
 */
export function nightOf(d: Date): number {
  const shifted = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() - 12);
  return Math.round(Date.UTC(shifted.getFullYear(), shifted.getMonth(), shifted.getDate()) / 86400000);
}

/** The shape for a night. They come round in order, a new one each night. */
export function shapeFor(night: number): Constellation {
  const n = CONSTELLATIONS.length;
  return CONSTELLATIONS[((night % n) + n) % n];
}

/** Found shapes: the night each was first found, by id. */
export type Album = Record<string, number>;

export function addToAlbum(album: Album, id: string, night: number): Album {
  return album[id] !== undefined ? album : { ...album, [id]: night };
}

export function readAlbum(raw: unknown): Album {
  const out: Album = {};
  if (raw && typeof raw === 'object') {
    for (const [id, night] of Object.entries(raw as Record<string, unknown>)) {
      if (CONSTELLATIONS.some(c => c.id === id) && typeof night === 'number' && Number.isFinite(night)) out[id] = night;
    }
  }
  return out;
}
