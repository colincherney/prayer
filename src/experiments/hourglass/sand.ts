// The shape of the hourglass in "Sit with God" (src/app/labs/hourglass.tsx) and how high the sand stands in it.
// The bulbs are curved, so sand that falls at a steady rate does not rise at a steady rate: the level is looked up
// from a table of how much glass there is between each height and the neck. Pure math, so it can be tested.

export type GlassShape = {
  /** Thickness of the wooden caps; the glass runs from here to gh - inset. */
  inset: number;
  /** Height of the neck, the middle of the glass. */
  neckY: number;
  /** Outline of the glass. */
  path: string;
  /** Heights down the top bulb, cap first, neck last. */
  ys: number[];
  /** areas[i] is the area of glass between ys[i] and the neck. */
  areas: number[];
  /** Area of one whole bulb. */
  total: number;
};

const STEPS = 48;

export function glassShape(gw: number, gh: number): GlassShape {
  const inset = gw * 0.12;
  const neckY = gh / 2;
  const mid = gw / 2;
  const path =
    `M${inset} ${inset} H${gw - inset} C${gw - inset} ${neckY * 0.7} ${mid + 5} ${neckY - 8} ${mid + 5} ${neckY} ` +
    `C${mid + 5} ${neckY + 8} ${gw - inset} ${gh - neckY * 0.7} ${gw - inset} ${gh - inset} H${inset} ` +
    `C${inset} ${gh - neckY * 0.7} ${mid - 5} ${neckY + 8} ${mid - 5} ${neckY} C${mid - 5} ${neckY - 8} ${inset} ${neckY * 0.7} ${inset} ${inset} Z`;

  // Walk the right-hand curve of the top bulb (the first C in the path) from the cap to the neck.
  const px = [gw - inset, gw - inset, mid + 5, mid + 5];
  const py = [inset, neckY * 0.7, neckY - 8, neckY];
  const at = (p: number[], t: number) => (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3];
  const ys: number[] = [];
  const half: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    ys.push(at(py, t));
    half.push(at(px, t) - mid);
  }
  const areas: number[] = new Array(STEPS + 1).fill(0);
  for (let i = STEPS - 1; i >= 0; i--) areas[i] = areas[i + 1] + (ys[i + 1] - ys[i]) * (half[i] + half[i + 1]);
  return { inset, neckY, path, ys, areas, total: areas[0] };
}

/** The height in the top bulb with exactly `area` of glass between it and the neck. */
export function levelFor(ys: number[], areas: number[], area: number): number {
  'worklet';
  const last = ys.length - 1;
  if (area >= areas[0]) return ys[0];
  if (area <= 0) return ys[last];
  for (let i = 0; i < last; i++) {
    if (area <= areas[i] && area >= areas[i + 1]) {
      const span = areas[i] - areas[i + 1];
      const t = span > 0 ? (areas[i] - area) / span : 0;
      return ys[i] + t * (ys[i + 1] - ys[i]);
    }
  }
  return ys[last];
}
