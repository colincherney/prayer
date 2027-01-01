// The Quests page as a painted road: what the page (src/app/quests.tsx) builds itself from.
// How it all fits together is told in Road.tsx; what each part is for, in its own file.

import React, { useContext } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { useTheme } from '@/components/saint/theme';

import { TapBoard, type Act } from './Boards';
import { lightAt } from './light';
import { RoadContext } from './parts';

export { Home } from './Home';
export { lightAt, partOf, type Light } from './light';
export { COUNTED, STOPS, useLight, type StopId } from './parts';
export { Place, type PlaceState } from './Place';
export { Rest, type Way } from './Rest';
export { Road } from './Road';
export { Shelf, type Keepsake } from './Shelf';
export { Town } from './Town';
export { GLAD_WAIT, type Walk } from './Walker';
export type { Act } from './Boards';

type Button = Act & { style?: StyleProp<ViewStyle>; small?: boolean };

function Board({ painted, style, small, ...act }: Button & { painted?: boolean }) {
  const { theme } = useTheme();
  const road = useContext(RoadContext);
  return <TapBoard light={road?.light ?? lightAt(13, theme.isDark, theme.bg)} act={act} painted={painted} small={small} style={style} />;
}
/** The painted board by itself: the thing to do. There is one of them in sight. */
export const Painted = (p: Button) => <Board {...p} painted />;
/** A plain board by itself: something else to do. */
export const Plank = (p: Button) => <Board {...p} />;
