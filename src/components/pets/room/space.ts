// The Nook as a room: the numbers of the stage and the one camera everything is drawn through. Nothing here draws, and
// nothing here knows React, so the tests and the animation thread can both use it.
//
// Room units. One unit is one point on a phone 844 points high, for a thing standing at the very front of the floor.
//   x   across, 0 in the middle of the room, minus to the left
//   z   how far a thing's foot has come towards you: 0 against the back wall, STAGE.depth at the front edge
//   y   height above the floor (or above a tabletop)
// Going back into the room a thing gets smaller and moves slower when you look around. Both are one number, scaleAt(z),
// and it grows in a straight line down the picture, which is what a real camera sees.

export const STAGE = {
  /** The picture's height. Its full width is `w` at the front edge, less towards the back wall. */
  h: 844,
  /** From wall to wall. */
  w: 1000,
  /** Where the floor meets the back wall, and the nearest place a thing can stand, down the picture. The floor itself goes on to the foot of it. */
  backY: 500,
  frontY: 812,
  depth: 312,
  /** How small things are at the back wall, when they are 1 at the front edge. */
  far: 0.66,
  /** A circle on the floor is this much as tall as it is wide, and so is every top. */
  tilt: 0.4,
  /** The beam things hang from: how far down the picture its underside is, and how far from the back wall. */
  beamY: 96,
  beamZ: 140,
  /** How high on the back wall a thing can hang: up to where the beam crosses it. */
  wallH: 600,
  /** What the Me tab's window shows of the picture, from here to here. */
  windowTop: 246,
  windowBottom: 780,
} as const;

/** The box the pal is drawn in, in room units (the pal itself fills about two thirds of its width). */
export const PAL = 184;

/** A view on the room: full screen, or the window on the Me tab. `px` is points a unit, `top` where the picture begins. */
export type View = { w: number; h: number; px: number; top: number };

/**
 * The room in a box of w by h, its foot on the foot of the box. A phone shows 390 units across at the front edge. On a
 * short phone things get a little smaller rather than lose the beam (772 of the 844 are always in the picture: only the
 * empty ceiling above the beam gives way), on a very long one the ceiling goes on. On something very wide it fills the width.
 */
export function fullView(w: number, h: number): View {
  const seen = Math.min(900, Math.max(772, (h * 390) / w));
  const px = Math.max(h / seen, w / (STAGE.w * 0.92));
  return { w, h, px, top: h - STAGE.h * px };
}

/** The part around the pal, for a small window. */
export function windowView(w: number, h: number): View {
  const px = Math.max(h / (STAGE.windowBottom - STAGE.windowTop), w / (STAGE.w * 0.92));
  return { w, h, px, top: h - STAGE.windowBottom * px };
}

export function scaleAt(z: number): number {
  'worklet';
  return STAGE.far + ((1 - STAGE.far) * z) / STAGE.depth;
}

/** Points from the left of the view, for a thing at x, z. `cam` is the x you are looking at. */
export function screenX(x: number, z: number, cam: number, view: View): number {
  'worklet';
  return view.w / 2 + (x - cam) * scaleAt(z) * view.px;
}

/** Points from the top of the view, for something y high above the floor at z. */
export function screenY(y: number, z: number, view: View): number {
  'worklet';
  return view.top + (STAGE.backY + z - y * scaleAt(z)) * view.px;
}

/** How far you can look to each side: until the front corner of the floor is at the edge of the view. */
export function camMax(view: View): number {
  'worklet';
  return Math.max(0, STAGE.w / 2 - view.w / 2 / view.px);
}

export function clampCam(cam: number, view: View): number {
  'worklet';
  const most = camMax(view);
  return Math.min(most, Math.max(-most, cam));
}

/** The other way round: the floor under a point of the view. */
export function floorAt(sx: number, sy: number, cam: number, view: View): { x: number; z: number } {
  'worklet';
  const z = Math.min(STAGE.depth, Math.max(0, (sy - view.top) / view.px - STAGE.backY));
  return { x: cam + (sx - view.w / 2) / (scaleAt(z) * view.px), z };
}

/** The point of the back wall (z 0) under a point of the view: x and height above the floor. */
export function wallAt(sx: number, sy: number, cam: number, view: View): { x: number; y: number } {
  'worklet';
  return { x: cam + (sx - view.w / 2) / (STAGE.far * view.px), y: (STAGE.backY - (sy - view.top) / view.px) / STAGE.far };
}

/** The same at the beam: x along it, and how far under it. */
export function beamAt(sx: number, sy: number, cam: number, view: View): { x: number; drop: number } {
  'worklet';
  const s = scaleAt(STAGE.beamZ);
  return { x: cam + (sx - view.w / 2) / (s * view.px), drop: ((sy - view.top) / view.px - STAGE.beamY) / s };
}
