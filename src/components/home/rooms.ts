import type React from 'react';

import { BelovedScene } from '@/components/saint/BelovedScene';
import { ChristmasScene } from '@/components/saint/ChristmasScene';
import { HalloweenScene } from '@/components/saint/HalloweenScene';
import { LamplitScene } from '@/components/saint/LamplitScene';
import { MONTHLY_SCENES } from '@/components/saint/monthlyScenes';
import type { PrayerRoomName } from '@/components/saint/prayerRoom';
import { RainforestVigilScene } from '@/components/saint/RainforestVigilScene';
import { StarlitGardenScene } from '@/components/saint/StarlitGardenScene';
import { SwampKingScene } from '@/components/saint/SwampKingScene';
import { SwordScene } from '@/components/saint/SwordScene';
import { ThanksgivingScene } from '@/components/saint/ThanksgivingScene';
import { WindowSeatScene } from '@/components/saint/WindowSeatScene';
import { WinterLordScene } from '@/components/saint/WinterLordScene';

/** The painted scene of each room. */
export const SCENES: Record<PrayerRoomName, React.ComponentType> = {
  lamp: LamplitScene,
  window: WindowSeatScene,
  stars: StarlitGardenScene,
  jungle: RainforestVigilScene,
  halloween: HalloweenScene,
  thanksgiving: ThanksgivingScene,
  christmas: ChristmasScene,
  winter: WinterLordScene,
  beloved: BelovedScene,
  swamp: SwampKingScene,
  sword: SwordScene,
  ...MONTHLY_SCENES,
};

/** The event rooms have their own snow, mist, petals and wisps, so they go without the warm dust (less to move). */
export const OWN_WEATHER: ReadonlySet<PrayerRoomName> = new Set<PrayerRoomName>(['winter', 'swamp', 'beloved', 'sword']);

/**
 * Where a scene hangs, as a share of the page's height: a little low, so that your pal stands in the middle of the picture
 * with clear sky over it for the day's words. What that pushes off the foot of the page is behind the ledge. The
 * window seat was painted with room for them; the armchair stands low in its picture, and comes up.
 */
const LOW: Hanging = { low: 0.04, zoom: 1 };
/** Rooms with something that comes in over the top edge (northern lights, leaves, lightning) cannot hang lower: these are seen from a little nearer by. */
const NEARER: Hanging = { low: 0, zoom: 1.08 };
const HUNG: Partial<Record<PrayerRoomName, Hanging>> = {
  window: { low: -0.015, zoom: 1, sky: 0.235 },
  lamp: { low: -0.068, zoom: 1, veil: 0.68 },
  winter: { ...NEARER, sky: 0.325, veil: 0.25 }, beloved: { ...NEARER, sky: 0.222 }, swamp: { ...NEARER, sky: 0.295 }, sword: { ...NEARER, sky: 0.22, across: 0.43, veil: 0.76 }, jungle: NEARER,
  m2027apr: { ...LOW, veil: 0.7 },
  stars: { ...LOW, across: 0.7 },
};

/**
 * `sky`: how far down the picture there is nothing but sky, where something other than your pal comes up into it. `across`: how much
 * of the page's width is sky, where that is not all of it. `veil`: how much of the room's own sky color is laid over the top of
 * the picture, where the words would not read on it as it is (in most rooms they do).
 */
export type Hanging = { low: number; zoom: number; sky?: number; across?: number; veil?: number };
export const hangingOf = (room: PrayerRoomName): Hanging => HUNG[room] ?? LOW;
