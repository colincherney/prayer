// The Quests page: the names its parts share, and what the page tells each of them.

import { createContext, useContext, type ReactNode } from 'react';

import type { Light } from './light';
import type { Frame } from './road';

/** Everywhere the road goes, from the top of the page to its foot. */
export type StopId = 'home' | 'prayer' | 'scripture' | 'rest' | 'service' | 'daily' | 'bonus' | 'town';
export const STOPS: readonly StopId[] = ['home', 'prayer', 'scripture', 'rest', 'service', 'daily', 'bonus', 'town'];
/** The four that are counted. */
export const COUNTED: readonly StopId[] = ['prayer', 'scripture', 'service', 'daily'];

/** Where one place is on the page, once it has been laid out. All of it is measured from its own top left corner but `y`. */
export type Spot = {
  y: number;
  h: number;
  /** The middle of the road through it. */
  mid: readonly number[];
  /** How far along that the pal stands. */
  far: number;
  /**
   * The slip of paper it speaks from: a box so wide that begins at x, which stands on y (or, beside the pal, hangs from
   * it). The slip lies at one end of it, or in its middle, and its point is at `tail`. `brief`: it lies over something
   * worth looking at, and goes away by itself.
   */
  slip: { x: number; y: number; w: number; to: 'below' | 'left'; end: 'left' | 'middle' | 'right'; tail: number; brief?: boolean };
  /** The pal looks the other way, so that its lantern hangs over the grass and not over the board. */
  flip: boolean;
};

export type RoadValue = {
  frame: Frame;
  light: Light;
  /** Everything is simply there: the phone asks for less motion, or the page has only just opened. */
  still: boolean;
  /** The page has only just opened: what was done before is not done again in front of you. */
  fresh: boolean;
  /** The places whose lantern is lit. */
  lit: ReadonlySet<StopId>;
  /** Whether the stretch of road that leads to a place has been walked. */
  walked: (to: StopId) => boolean;
  /** A place says how tall it is and where the road runs through it (or that it is gone). */
  put: (id: StopId, spot: Spot | null) => void;
};

export const RoadContext = createContext<RoadValue | null>(null);

export function useRoad(): RoadValue {
  const road = useContext(RoadContext);
  if (!road) throw new Error('This belongs inside <Road>');
  return road;
}

/** The colours of the hour, for words that the page itself puts on the land. */
export const useLight = (): Light => useRoad().light;

/** The places that are in view or close to it, by name, with commas between them. Apart from the road's own, so that a scroll does not draw every place again. */
export const NearContext = createContext(STOPS.join());

/** A place's drawings, which are only there while it is near: all of them together are some 40 MB of pictures. */
export const Near = ({ id, children }: { id: StopId; children: ReactNode }): ReactNode => (useContext(NearContext).split(',').includes(id) ? children : null);
