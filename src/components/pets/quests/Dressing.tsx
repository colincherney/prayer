// The Quests page: what stands along the road between the places. A few things at each, set down by hand, clear of the
// road, of the boards and of the words on the grass. Some of them are cut off by the edge of the page, as they would be
// if you looked out of a window.

import React, { memo } from 'react';
import { G } from 'react-native-svg';

import type { Light } from './light';
import { Bush, Cypress, Olive, Sheep, Stones, Tree, type At } from './Nature';
import type { StopId } from './parts';
import type { Frame, Side } from './road';

type Thing = {
  Art: (at: At & { asleep?: boolean }) => React.ReactElement;
  /** How far in from the edge of the page, on the side the road goes down on. */
  x: number;
  /** How far down from the top of the place; or, from the foot of the open land above the board, with `low`. */
  y: number;
  low?: boolean;
  s?: number;
  flip?: boolean;
};

// (`high` stands in the far corner of the open land, `low` beside the road where it runs past the board)
const ALONG: Partial<Record<StopId, { high: readonly Thing[]; low: readonly Thing[] }>> = {
  prayer: { high: [{ Art: Olive, x: 40, y: 40, s: 0.62 }, { Art: Stones, x: 150, y: 24, s: 0.8 }], low: [{ Art: Bush, x: 2, y: 138, s: 0.8 }] },
  scripture: { high: [{ Art: Sheep, x: 44, y: 52, s: 0.9 }], low: [{ Art: Tree, x: -2, y: 176, s: 0.84 }] },
  rest: { high: [{ Art: Cypress, x: 30, y: 46, s: 0.6 }, { Art: Cypress, x: 47, y: 52, s: 0.48 }], low: [{ Art: Stones, x: 8, y: 150, s: 0.9 }] },
  service: { high: [{ Art: Bush, x: 42, y: 44, s: 0.8 }, { Art: Stones, x: 86, y: 30, s: 0.7 }], low: [{ Art: Olive, x: -4, y: 170, s: 0.92 }] },
  daily: { high: [{ Art: Sheep, x: 36, y: 56, s: 0.86, flip: true }, { Art: Sheep, x: 84, y: 34, s: 0.72 }], low: [{ Art: Bush, x: 0, y: 150, s: 0.9 }] },
  bonus: { high: [{ Art: Stones, x: 40, y: 48, s: 1.1 }, { Art: Cypress, x: 78, y: 32, s: 0.42 }], low: [{ Art: Cypress, x: 6, y: 172, s: 0.9 }] },
};

/** Everything of one place that lies in the open land (`high`), or beside the board (`low`). `out`: the side the road goes down on. */
export const Dressing = memo(function Dressing({ id, part, out, frame, light }: { id: StopId; part: 'high' | 'low'; out: Side; frame: Frame; light: Light }) {
  const things = ALONG[id]?.[part];
  if (!things) return null;
  const asleep = light.part === 'night';
  return (
    <G>
      {things.map(({ Art, x, y, s = 1, flip }, i) => (
        <Art key={i} c={light} x={out === 'right' ? frame.w - x : x} y={part === 'low' ? frame.band + y : y} s={s * (frame.w < 350 ? 0.88 : 1)} flip={out === 'right' ? flip : !flip} {...(Art === Sheep ? { asleep } : null)} />
      ))}
    </G>
  );
});
