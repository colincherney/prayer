// Lantern lake (flag lanternLake): where the lanterns you have lit hang when you look up from the water.
// The newest is lowest and nearest; older ones have climbed higher and look smaller. Nothing is drawn here.

export type Spot = { x: number; y: number; size: number };

/** The height each row of lanterns takes. */
export const SKY_ROW = 104;
export const SKY_NEAR = 48;
export const SKY_FAR = 30;

const hash01 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Places `count` lanterns in a sky `width` wide, in rows of three and two like bricks so no lantern hides another.
 * The sky is at least as tall as the screen (`viewH`) and grows upward to fit; `pad` keeps the heading and the button
 * clear. Spot 0 is the newest lantern.
 */
export function skyLayout(count: number, width: number, viewH: number, pad: { top: number; bottom: number }): { height: number; spots: Spot[] } {
  const rows: number[] = [];
  for (let left = Math.max(0, Math.floor(count)); left > 0; ) {
    const n = Math.min(left, rows.length % 2 === 0 ? 3 : 2);
    rows.push(n);
    left -= n;
  }
  const height = Math.max(viewH, pad.top + rows.length * SKY_ROW + pad.bottom);
  const spots: Spot[] = [];
  rows.forEach((n, r) => {
    const places = r % 2 === 0 ? 3 : 2;
    const size = Math.max(SKY_FAR, SKY_NEAR - r * 1.5);
    for (let k = 0; k < n; k++) {
      const i = spots.length;
      spots.push({
        x: ((k + 0.5) / places) * width + (hash01(i * 3.1 + 1) - 0.5) * 28,
        y: height - pad.bottom - r * SKY_ROW - SKY_ROW / 2 + (hash01(i * 5.7 + 2) - 0.5) * 24,
        size,
      });
    }
  });
  return { height, spots };
}
