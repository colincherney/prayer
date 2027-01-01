// What a file with drawings for the room hands over, piece by piece. How to draw them: design/nook/PLAN.md, part 2.

import type React from 'react';

/**
 * One drawing of a piece, in room units around (0, 0): the middle of its front foot line for what stands, the middle for
 * what lies flat or hangs on the wall, the end of the cord for what hangs from the beam. Up is minus. Daylight colours,
 * no shadow on the floor, no glow: the room adds those. Only shapes, no hooks, marked with markArt (svgSplit.ts).
 */
export type Draw = (props: {
  /** For a lamp, a candle, a fire: burning or not. */
  lit?: boolean;
  /** Only for what grows with the prayers offered (the great web): how far it has come. */
  web?: 1 | 2 | 3 | 4;
}) => React.JSX.Element | null;

export type PieceArt = {
  front: Draw;
  /** Turned a quarter, its front to the right. Turned the other way it is this drawing mirrored. */
  side?: Draw;
  back?: Draw;
  /** What comes in front of whoever lies in it: the rim of a bed, the edge of a cushion. `front` has it too: this is drawn once more, over them, only while somebody is in it. */
  over?: Draw;
};
