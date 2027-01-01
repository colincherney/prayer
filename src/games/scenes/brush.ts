// A few brushes for the painted scenes: shapes that are worked out once, when the file loads, and then drawn as one path.
// Plain functions: nothing here is drawn or moves.

const n1 = (v: number) => Math.round(v * 10) / 10;

/** A flat round spot: a flake, a stone, a star. */
export const spot = (x: number, y: number, rx: number, ry = rx): string => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0Z`;

/** The same shape somewhere else: turned by `deg`, `s` times as big, and moved to (x, y). Its path may hold only M, L, C, Q and Z. */
export function put(d: string, x: number, y: number, deg = 0, s = 1): string {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a) * s;
  const sin = Math.sin(a) * s;
  return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, px, py) => `${n1(x + px * cos - py * sin)} ${n1(y + px * sin + py * cos)}`);
}

/** A flat patch with a wandering edge and no corners. `next` is a stream of numbers (day.ts). */
export function patch(x: number, y: number, rx: number, ry: number, next: () => number, n = 9): string {
  const at = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    const k = 0.66 + next() * 0.5;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  });
  // through the middle of each side, with the corners as handles
  const mid = (i: number) => `${n1((at[i % n][0] + at[(i + 1) % n][0]) / 2)} ${n1((at[i % n][1] + at[(i + 1) % n][1]) / 2)}`;
  let d = `M${mid(0)}`;
  for (let i = 1; i <= n; i++) d += `Q${n1(at[i % n][0])} ${n1(at[i % n][1])} ${mid(i)}`;
  return `${d}Z`;
}
