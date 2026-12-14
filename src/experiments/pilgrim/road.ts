// Pilgrim's map (flag pilgrimMap): where the road runs. Nothing is drawn here.
// The road climbs from the village at the bottom, past four milestones, to the chapel door at the top. The bonus
// quest is a shrine off a short side path.

export type Pt = { x: number; y: number };

export const MAP_H = 560;
/** The chapel door. The chapel stands about 105 above this, so the door cannot be near the top edge. */
export const CHAPEL_Y = 128;

export type Road = {
  /** Six places: the village, the four milestones, the chapel door. */
  stops: Pt[];
  /** The road through all six, as an SVG path. */
  d: string;
  bonus: Pt;
  bonusPath: string;
};

export function roadFor(w: number, h: number = MAP_H): Road {
  const stops: Pt[] = [{ x: w * 0.5, y: h - 44 }];
  for (let i = 0; i < 4; i++) stops.push({ x: w * (i % 2 ? 0.7 : 0.3), y: h - 122 - i * 80 });
  stops.push({ x: w * 0.5, y: CHAPEL_Y });
  let d = `M${stops[0].x} ${stops[0].y}`;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    d += ` C${a.x} ${(a.y + b.y) / 2} ${b.x} ${(a.y + b.y) / 2} ${b.x} ${b.y}`;
  }
  // The shrine sits up and to the left of the third milestone, clear of the road.
  const from = stops[3];
  const bonus = { x: Math.max(30, w * 0.115), y: from.y - 52 };
  const bonusPath = `M${from.x} ${from.y} Q${(from.x + bonus.x) / 2 - 6} ${from.y - 6} ${bonus.x} ${bonus.y}`;
  return { stops, d, bonus, bonusPath };
}

/**
 * Where your companion stands after `done` of the four quests: in the village, on the last milestone reached, or,
 * with all four done, beside the chapel (not in front of it, where it would hide the lit windows).
 */
export function standPoint(road: Road, done: number): Pt {
  const n = Math.max(0, Math.min(4, Math.floor(done)));
  if (n < 4) return road.stops[n];
  const door = road.stops[5];
  return { x: door.x + 46, y: door.y + 6 };
}
