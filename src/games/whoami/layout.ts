// Who Am I?: how big everybody is and where they stand, worked out from the size of the phone. No React here, so that the
// tests can ask it about every phone there is.

export type Phone = { width: number; height: number; top: number; bottom: number; fontScale: number };

/**
 * The courtyard's own measures (src/games/scenes/WhoAmIScene.tsx), in a picture 390 wide and 380 high. `arch` is where the
 * top stone of the arch is. Whoever stands before it has their feet somewhere from the step (`step`) to the middle of the
 * rug (`rug`), and the rug ends at `foot`. Everything moves down 0.44 for every 1 the picture gets higher.
 */
export const YARD = { width: 390, height: 380, arch: 168, step: 311, rug: 332, foot: 350, follows: 0.44 } as const;
/** How far down their own drawing somebody's feet are (drawing.ts). */
const FEET = 0.962;
/** The person never gets bigger than this: on a tablet your pal and the candles would be pushed off the page. */
const TALLEST = 190;
/** How much of the next clue has to show under the newest one, where the picture is there. */
const PEEP = 40;

/**
 * The stage. The newest clue is always in sight above the names, on the smallest phone too, so what the title, the names
 * and the button leave over is shared between the person and the clues.
 *
 * The courtyard is behind them wherever there is room for it: its arch has to begin where the words at the top end. On a
 * page a little too short for that, the line under the title makes way, and on the shortest ones the courtyard does.
 */
export function stageFor({ width, height, top, bottom, fontScale }: Phone) {
  const room = height - top - bottom;
  const tight = room < 600;
  const gap = tight ? 4 : 10;
  const wide = Math.max(1, width / YARD.width);
  const [by13, by14] = [Math.min(fontScale, 1.3), Math.min(fontScale, 1.4)];
  // the back button and the title, and the line under it (see GamePage)
  const begins = (subtitle: boolean) => Math.round(top + 62 + 40 * by13 + (subtitle ? 2 + 22 * by14 : 0) + gap);
  // where the names begin: three rows of them, the button, and the edge of the page
  const names = height - (tight ? 218 : 254) - bottom;
  const same = { tight, gap, across: Math.min(width, 480) - 40 };

  for (const subtitle of tight ? [] : [true, false]) {
    // (under the title alone there is a little air already)
    const air = gap + (subtitle ? 0 : 7);
    const least = Math.ceil(((YARD.step - YARD.arch) * wide - air) / FEET);
    const tall = Math.max(least, Math.round(Math.min(TALLEST, 160 * wide, (room - (subtitle ? 419 : 395)) * 0.43)));
    const feet = Math.min(YARD.rug, Math.floor(YARD.arch + (tall * FEET + air) / wide));
    const under = Math.round((YARD.foot - feet) * wide - tall * (1 - FEET));
    // a line of words, and a clue of two lines
    const newest = begins(subtitle) + tall + under + 23 * by13 + 10 + 24 + 46 * by14;
    if (tall <= TALLEST && newest + PEEP <= names) return { ...same, subtitle, tall, under, begins: begins(subtitle), feet };
  }
  const tall = Math.round(Math.min(TALLEST, Math.max(84 - 60 * (Math.max(by13, 1) - 1), (room - (tight ? 353 : 409)) * 0.43)));
  return { ...same, subtitle: !tight, tall, under: 8, begins: begins(!tight), feet: null };
}

/** Where the courtyard goes, for somebody `tall` who begins at `begins` on the page and has their feet at `feet` in it. */
export function yardFor(width: number, begins: number, tall: number, feet: number): { top: number; height: number } {
  const wide = Math.max(1, width / YARD.width);
  const at = begins + tall * FEET;
  const height = Math.round(YARD.height + Math.max(0, at / wide - feet) / YARD.follows);
  return { height, top: Math.round(at - wide * (feet + (height - YARD.height) * YARD.follows)) };
}
