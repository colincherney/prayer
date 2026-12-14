// The well (flag theWell): the rules for setting a care down. Nothing is drawn here.
// You write what is weighing on you, it becomes a stone, you carry the stone to the well and let it go, and the
// bucket comes up with a verse. The words are never saved or sent; only a count of stones is kept.

export type Comfort = { verse: string; ref: string };

/** What comes up in the bucket. They come in this order, so you see every one before any repeats. */
export const COMFORTS: Comfort[] = [
  { verse: 'Casting all your care upon him; for he careth for you.', ref: '1 Peter 5:7' },
  { verse: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.', ref: 'Matthew 11:28' },
  { verse: 'Cast thy burden upon the LORD, and he shall sustain thee: he shall never suffer the righteous to be moved.', ref: 'Psalm 55:22' },
  { verse: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee.', ref: 'Isaiah 41:10' },
  { verse: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.', ref: 'John 14:27' },
  { verse: 'God is our refuge and strength, a very present help in trouble.', ref: 'Psalm 46:1' },
  { verse: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.', ref: 'Philippians 4:6' },
  { verse: 'In the multitude of my thoughts within me thy comforts delight my soul.', ref: 'Psalm 94:19' },
  { verse: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.', ref: 'Isaiah 26:3' },
  { verse: 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.', ref: 'Psalm 34:18' },
  { verse: 'And the LORD, he it is that doth go before thee; he will be with thee, he will not fail thee, neither forsake thee: fear not, neither be dismayed.', ref: 'Deuteronomy 31:8' },
  { verse: 'From the end of the earth will I cry unto thee, when my heart is overwhelmed: lead me to the rock that is higher than I.', ref: 'Psalm 61:2' },
  { verse: 'The LORD is good, a strong hold in the day of trouble; and he knoweth them that trust in him.', ref: 'Nahum 1:7' },
  { verse: 'What time I am afraid, I will trust in thee.', ref: 'Psalm 56:3' },
  { verse: 'Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself.', ref: 'Matthew 6:34' },
  { verse: "It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.", ref: 'Lamentations 3:22-23' },
];

/** The verse for the stone that makes the count `total`. */
export function comfortFor(total: number): Comfort {
  const n = COMFORTS.length;
  const i = Math.max(1, Math.floor(total)) - 1;
  return COMFORTS[i % n];
}

export type Weight = 'pebble' | 'stone' | 'rock';

/** The longest care that fits on the paper. */
export const CARE_MAX = 200;

/** A few words make a pebble; a long outpouring makes a rock. */
export function weigh(text: string): Weight {
  const n = text.trim().length;
  return n < 40 ? 'pebble' : n < 120 ? 'stone' : 'rock';
}

/** How wide each is drawn, in points. All are big enough to hold. */
export const STONE_SIZE: Record<Weight, number> = { pebble: 52, stone: 66, rock: 82 };

export type Mouth = { cx: number; cy: number; rx: number; ry: number };

/**
 * Whether a stone let go at (x, y) falls into the well. The mouth is an ellipse; `reach` widens it, because a stone
 * held near the edge should still go in rather than bounce back at someone trying to let go of something.
 */
export function overWell(x: number, y: number, mouth: Mouth, reach = 0): boolean {
  const dx = (x - mouth.cx) / (mouth.rx + reach);
  const dy = (y - mouth.cy) / (mouth.ry + reach);
  return dx * dx + dy * dy <= 1;
}

/** Only this is kept: how many stones have gone in. Never the words. */
export type Tally = { total: number };

export function readTally(raw: unknown): Tally {
  const total = raw && typeof raw === 'object' ? (raw as { total?: unknown }).total : undefined;
  return { total: typeof total === 'number' && Number.isFinite(total) && total > 0 ? Math.floor(total) : 0 };
}

export const addStone = (t: Tally): Tally => ({ total: t.total + 1 });

/** "You have set down 3 cares here." */
export function tallyLine(total: number): string {
  return total <= 1 ? 'The first care you have set down here.' : `${total} cares set down here.`;
}
