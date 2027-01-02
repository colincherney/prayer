// Carrying. One finger holds one thing, and everything here happens on the animation thread: the thing follows at once,
// stays above the thumb, and its place on the floor (or the table, the wall, the beam) is worked out on every move.
// The rules of where things can stand are in model.ts; this file only knows about fingers.

import { useMemo, useRef } from 'react';
import { cancelAnimation, Easing, useAnimatedReaction, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spotFor, type Field, type Hand, type Placed, type Pose, type Spot } from './model';
import { camMax, STAGE, type View } from './space';

/** What the finger holds, and how. All distances in points of the room's view. */
export type Grip = {
  hand: Hand;
  field: Field;
  /** Where on the screen the finger took it, and where its foot (or middle, or cord's end) was from there, in the room. */
  ex: number;
  ey: number;
  ax: number;
  ay: number;
  /** Where it stood. */
  home: Pose;
  /** How far over the finger that point is held, once it has risen: minus is above. */
  over: number;
  /** How far under it its place on the floor is. */
  lift: number;
  /** Which time it is that something is carried (see `where`). */
  n?: number;
};

/** What everything that is drawn may read while something is carried. */
export type Carry = {
  /** 1 while something is carried. */
  on: SharedValue<number>;
  /** Where the foot (or middle, or cord's end) of the thing is drawn, in the room's view, and how big. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  s: SharedValue<number>;
  /** 0 standing, 1 up in the air. */
  rise: SharedValue<number>;
  /** Where it would stand. */
  spot: SharedValue<Spot | null>;
  /** 1 while it is held over the basket. */
  away: SharedValue<number>;
};

/** How far above the finger a thing is carried, in points, so that the thumb hides neither it nor its place. */
const CLEAR = 42;
/** It is not pulled up further than this. A tree held by its crown stays where it is under the finger. */
const MOST = 124;
/** After this much travel its place is right under it. Until then it is where the thing stood: to lift and let go changes nothing. */
const TRAVEL = 52;
/** Less than this is no move at all, only a finger that is not quite still. */
const STILL = 7;
/** A thing held where it cannot stand stays this much with its place, and the rest of the way with the finger. */
const PULL = 0.74;
/** How near the side of the screen a finger has to come for the room to slide along, and how fast, in units a second. */
const EDGE = 46;
const EDGE_SPEED = 430;

/** How a thing is held that stands at `placed` and was taken by a finger at (ex, ey) on the screen, `at` in the room. */
export function gripFor(hand: Hand, field: Field, placed: Placed, ex: number, ey: number, at: { x: number; y: number }, cam: number, view: View): Grip {
  const foot = pointOf(placed, cam, view);
  const tall = hand.h * placed.s * view.px;
  const ax = foot.x - at.x;
  const ay = foot.y - at.y;
  // its lowest edge, from the finger
  const low = hand.place === 'wall' ? ay + tall / 2 : hand.place === 'beam' ? ay + tall : ay;
  const raise = low + (hand.place === 'wall' || hand.place === 'beam' ? 26 : CLEAR);
  const little = hand.place === 'beam' ? 6 : 14;
  // flat things are wide and low: you see them all round the thumb
  const over = hand.place === 'flat' ? ay - 12 : raise > MOST || raise < little ? ay - little : ay - raise;
  const { X, Y, s, dx, dy } = placed;
  return { hand, field, ex, ey, ax, ay, over, home: { X, Y, s, dx, dy }, lift: hand.place === 'ground' ? 15 : hand.place === 'flat' ? 12 : hand.place === 'wall' ? 7 : 4 };
}

/** The same for something that comes straight out of the basket: it is not anywhere yet, and hangs above the finger at once. */
export function gripNew(hand: Hand, field: Field, placed: Placed, ex: number, ey: number, view: View): Grip {
  const tall = hand.h * placed.s * view.px;
  const { X, Y, s, dx, dy } = placed;
  const over = hand.place === 'ground' ? -CLEAR : hand.place === 'beam' ? -tall - 26 : -tall / 2 - 26;
  return { hand, field, ex, ey, ax: 0, ay: 0, over, home: { X, Y, s, dx, dy }, lift: hand.place === 'ground' ? 15 : hand.place === 'flat' ? 12 : hand.place === 'wall' ? 7 : 4 };
}

/** The finger in the room's own view. The room may be drawn a little smaller, from the top middle, while you decorate. */
export function inRoom(ex: number, ey: number, zoom: number, screen: number, view: View): { x: number; y: number } {
  'worklet';
  return { x: view.w / 2 + (ex - screen / 2) / zoom, y: ey / zoom };
}

/** How far you can look to each side when the room is drawn at `zoom`. */
export function lookMax(view: View, screen: number, zoom: number): number {
  'worklet';
  return camMax({ ...view, w: screen / zoom });
}

/** Where a thing stands in the view, in points. */
export function pointOf(p: { X: number; Y: number; s: number; dx: number; dy: number }, cam: number, view: View): { x: number; y: number } {
  'worklet';
  const k = p.s * view.px;
  return { x: view.w / 2 + (p.X - cam + p.dx) * k, y: view.top + p.Y * view.px - p.dy * k };
}

type Options = {
  view: View;
  cam: SharedValue<number>;
  zoom: SharedValue<number>;
  /** The width and height of the screen, and how high the bar with the basket is at the foot of it. */
  screen: number;
  tall: number;
  bar: number;
  reduce: boolean;
  /** The finger has come over the basket, or left it. */
  onBasket: (over: boolean) => void;
  /** It has found another thing to stand on. */
  onSurface: () => void;
};

export type Carrier = Carry & {
  /** The finger on the screen. */
  fx: SharedValue<number>;
  fy: SharedValue<number>;
  /** `fresh`: out of the basket, and not from a place in the room. */
  take: (grip: Grip, at: Placed, ex: number, ey: number, fresh?: boolean) => void;
  /** Where it would stand, or null when that is not known yet: then it has not moved. */
  where: () => Spot | null;
  /** Lets it settle there (`at`, from `where`), then calls back: has it moved at all? */
  settle: (done: (moved: boolean) => void, at: Spot | null) => void;
  /** Lets it drop into the basket, then calls back. */
  drop: (done: (moved: boolean) => void) => void;
  let: () => void;
};

/** The hand itself. Only one thing is ever in it. */
export function useCarrier({ view, cam, zoom, screen, tall, bar, reduce, onBasket, onSurface }: Options): Carrier {
  const on = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const s = useSharedValue(1);
  const rise = useSharedValue(0);
  const spot = useSharedValue<Spot | null>(null);
  const away = useSharedValue(0);
  const fx = useSharedValue(0);
  const fy = useSharedValue(0);
  const grip = useSharedValue<Grip | null>(null);
  const travel = useSharedValue(0);
  /** When its place changes at once (from the floor onto a table), it goes there in a moment, not in one frame. */
  const gap = useSharedValue({ x: 0, y: 0, s: 0 });
  const jump = useSharedValue(0);
  const sliding = useSharedValue(0);
  const armed = useSharedValue(0);
  const overBasket = useSharedValue(0);
  /**
   * What the page has taken up last. On a phone the drawing thread hears of it a moment later, and until then everything
   * that is read back is still from the thing that was carried BEFORE: a quick one would be put down in that one's place.
   */
  const mine = useRef<{ n: number; home: Pose | null }>({ n: 0, home: null });

  useAnimatedReaction(
    () => (on.get() === 1 ? [fx.get(), fy.get(), cam.get(), zoom.get(), rise.get(), jump.get(), away.get()] : null),
    (now, before) => {
      const g = grip.get();
      if (!now || !g) return;
      const [ex, ey, look, z, up, j, gone] = now;
      const at = inRoom(ex, ey, z, screen, view);
      travel.set(Math.max(travel.get(), Math.abs(ex - g.ex) + Math.abs(ey - g.ey)));
      const t = Math.min(1, travel.get() / TRAVEL);
      const sure = t * t * (3 - 2 * t);
      // the thing as it is held, and the point of the room that is meant
      const heldX = at.x + g.ax;
      const heldY = at.y + g.ay + (g.over - g.ay) * up;
      const stood = pointOf(g.home, look, view);
      const meantX = stood.x + (heldX - stood.x) * sure;
      const meantY = stood.y + (at.y + g.over + g.lift - stood.y) * sure;
      const place = spotFor(g.hand, g.field, meantX, meantY, look, view);
      const goal = pointOf(place, look, view);
      let nx = heldX + (goal.x - meantX) * PULL;
      let ny = heldY + (goal.y - meantY) * PULL;
      let ns = place.s * (1 + 0.05 * up);
      const was = spot.get();
      if (was && before && (was.on !== place.on || was.top !== place.top || Math.abs(was.s - place.s) > 0.05 || Math.abs(was.X + was.dx - place.X - place.dx) > 30)) {
        // another place altogether: start from where it is drawn now
        gap.set({ x: x.get() - nx, y: y.get() - ny, s: s.get() - ns });
        jump.set(1);
        jump.set(withTiming(0, { duration: reduce ? 0 : 130, easing: Easing.out(Easing.quad) }));
        if (was.on !== place.on) scheduleOnRN(onSurface);
        nx = x.get();
        ny = y.get();
        ns = s.get();
      } else if (j > 0) {
        const from = gap.get();
        nx += from.x * j;
        ny += from.y * j;
        ns += from.s * j;
      }
      if (gone > 0) {
        // over the basket it shrinks to what would go in there
        const mouth = inRoom(screen / 2, tall - bar - 8, z, screen, view);
        nx += (mouth.x - nx) * gone * 0.6;
        ny += (mouth.y - ny) * gone * 0.6;
        ns *= 1 - 0.45 * gone;
      }
      x.set(nx);
      y.set(ny);
      s.set(ns);
      spot.set(place);

      // the basket, and the sides of the screen
      const isOver = g.hand.pal ? 0 : ey > tall - bar - 4 && Math.abs(ex - screen / 2) < 74 ? 1 : 0;
      if (isOver !== overBasket.get()) {
        overBasket.set(isOver);
        away.set(withTiming(isOver, { duration: reduce ? 0 : 140 }));
        scheduleOnRN(onBasket, isOver === 1);
      }
      const side = isOver ? 0 : ex < EDGE ? -1 : ex > screen - EDGE ? 1 : 0;
      // (something taken up at the very side of the screen does not set off at once: the finger has to mean it)
      if (!side) armed.set(1);
      if (side !== sliding.get() && (armed.get() || !side)) {
        sliding.set(side);
        cancelAnimation(cam);
        if (side) {
          const end = side * lookMax(view, screen, z);
          cam.set(withTiming(end, { duration: (Math.abs(end - look) / EDGE_SPEED) * 1000, easing: Easing.linear }));
        }
      }
    },
  );

  return useMemo(
    () => ({
      on, x, y, s, rise, spot, away, fx, fy,
      take(next, placed, ex, ey, fresh) {
        const from = fresh ? inRoom(ex, ey, zoom.get(), screen, view) : pointOf(placed, cam.get(), view);
        cancelAnimation(cam);
        x.set(from.x);
        y.set(from.y);
        s.set(placed.s * (fresh ? 0.5 : 1));
        fx.set(ex);
        fy.set(ey);
        travel.set(fresh ? TRAVEL * 9 : 0);
        gap.set({ x: 0, y: 0, s: fresh ? -0.5 * placed.s : 0 });
        jump.set(fresh ? 1 : 0);
        if (fresh) jump.set(withTiming(0, { duration: reduce ? 0 : 200, easing: Easing.out(Easing.cubic) }));
        sliding.set(0);
        armed.set(0);
        overBasket.set(0);
        away.set(0);
        mine.current = { n: mine.current.n + 1, home: next.home };
        // (in this order: whoever sees the new grip no longer sees the old spot)
        spot.set(null);
        grip.set({ ...next, n: mine.current.n });
        rise.set(0);
        rise.set(withTiming(1, { duration: reduce ? 0 : 150, easing: Easing.out(Easing.cubic) }));
        on.set(1);
      },
      where: () => (grip.get()?.n === mine.current.n ? spot.get() : null),
      settle(done, at) {
        // hardly moved at all: back to where it was, exactly
        const still = !at || travel.get() < STILL;
        const place = still ? mine.current.home : at;
        on.set(0.5);
        if (sliding.get()) cancelAnimation(cam);
        sliding.set(0);
        if (!place) {
          done(!still);
          return;
        }
        const goal = pointOf(place, cam.get(), view);
        const how = { duration: reduce ? 0 : 170, easing: Easing.out(Easing.cubic) };
        x.set(withTiming(goal.x, how));
        y.set(withTiming(goal.y, how));
        s.set(withTiming(place.s, how));
        rise.set(withTiming(0, how, finished => {
          if (finished) scheduleOnRN(done, !still);
        }));
      },
      drop(done) {
        on.set(0.5);
        const mouth = inRoom(screen / 2, tall - bar + 34, zoom.get(), screen, view);
        const how = { duration: reduce ? 0 : 190, easing: Easing.in(Easing.quad) };
        x.set(withTiming(mouth.x, how));
        y.set(withTiming(mouth.y, how));
        rise.set(withTiming(0, how));
        s.set(withTiming(0.12, how, finished => {
          if (finished) scheduleOnRN(done, true);
        }));
      },
      let() {
        on.set(0);
        grip.set(null);
      },
    }),
    [on, x, y, s, rise, spot, away, fx, fy, grip, travel, gap, jump, sliding, armed, overBasket, cam, zoom, view, screen, tall, bar, reduce],
  );
}

/** How many points a unit at the front of the floor is, for thresholds that are meant for fingers. */
export const unit = (view: View) => view.px * STAGE.far;
