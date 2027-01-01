// What the parts of the pal's drawing do while it is on its feet: its head nods with every step, its tail goes along, its
// ears flop, its eyes look where it goes, and when it is there it sniffs, looks up, or says hello. In the same terms as
// the small moments in moments/ (a track for each part), made from the outing it belongs to (walk.ts).

import type { Look, Looks, Track } from '../moments/types';
import type { PetId } from '../registry';
import { WAVE, waveAt, type Way } from './gaits';
import { eighths, strideTime, RISE, SIT, type Outing } from './walk';

/** What it does when it is where it wanted to be, before it lies down. */
export type Doing = 'none' | 'hello' | 'sniff' | 'lookup' | 'yawn';
/** How long that takes. */
export const DOING_MS: Record<Doing, number> = { none: 120, hello: 1500, sniff: 2100, lookup: 1500, yawn: 1300 };

type Keys = { at: number[]; v: number[] };
/** One property over the whole outing, written down piece by piece in the order of time. */
function line(): Keys & { to: (at: number, v: number) => void } {
  const at = [0];
  const v = [0];
  return {
    at, v,
    to(when, value) {
      const last = at[at.length - 1];
      if (when <= last + 1) {
        v[v.length - 1] = value;
        return;
      }
      at.push(Math.round(when));
      v.push(Math.round(value * 100) / 100);
    },
  };
}

/** How a head, a tail and the ears go along with one step: what they do at each quarter of it. */
type Swing = { ty?: readonly number[]; tx?: readonly number[]; rot?: readonly number[] };
const STEP: Record<Way['gait'], { head: Swing; tail: number; ears: number }> = {
  // the head stays where it is while the body bounces under it
  trot: { head: { ty: [0, 1.6, 0, 1.6], rot: [0, 1.6, 0, -1.6] }, tail: 12, ears: 8 },
  plod: { head: { ty: [0, 2.6, 0, 2.6], rot: [0, 1.4, 0, -1.4] }, tail: 9, ears: 4 },
  prowl: { head: { ty: [1.6, 2.6, 1.6, 2.6], rot: [-0.8, 0.8, 0.8, -0.8] }, tail: 9, ears: 3 },
  scurry: { head: { ty: [0, 0.7, 0, 0.7] }, tail: 7, ears: 2 },
  hop: { head: { ty: [1.5, -1, -2.2, 2], rot: [0, -3, 2, 3] }, tail: 8, ears: 12 },
  bound: { head: { ty: [1.5, -1.4, -1.6, 2], rot: [0, -4, 2, 4] }, tail: 12, ears: 4 },
  // a bird holds its head still in the air and then puts it forward
  strut: { head: { tx: [-4.4, 1.6, -4.4, 1.6], ty: [0, 0.8, 0, 0.8] }, tail: 4, ears: 0 },
  slide: { head: { tx: [-5, -1, 3, 0], rot: [-2, 2, 2, -2] }, tail: 10, ears: 0 },
  drift: { head: { ty: [0, -1.4, 0, 1.4], rot: [0, 1.6, 0, -1.6] }, tail: 8, ears: 6 },
  waddle: { head: {}, tail: 5, ears: 0 },
};
/** What a part is called, and what that means for the way it goes along. */
const TAILS = /^(tail|fan|plume)/i;
/** What the body itself does on the way, at each quarter of a step, for those who have no legs to do it. */
const WAVES: Partial<Record<Way['gait'], { ty: readonly number[]; sx: readonly number[]; sy: readonly number[] }>> = {
  slide: { ty: [0, -1.6, 0, 1], sx: [1, 1.03, 1, 0.97], sy: [1, 1.06, 1, 0.95] },
  drift: { ty: [0, -1.8, 0, 1.8], sx: [1, 1.015, 1, 0.985], sy: [1, 1.04, 1, 0.97] },
};
const EARS = /^(ear|ears)([LR]?)/;

export type Steps = {
  part: (name: string) => Track | null;
  looks: Looks;
};

/**
 * Everything the parts do in one outing. `named` tells which parts there are to move, `night` whether its eyes were shut
 * when it got up.
 */
export function stepsFor(petId: PetId, way: Way, o: Outing, doing: Doing, { pillow }: { pillow?: boolean } = {}): Steps {
  const { head, tail, ears } = STEP[way.gait];
  const chest = way.chest ?? 0;
  const headTx = line();
  const headTy = line();
  const headRot = line();
  const tailRot = line();
  const earRot = line();
  for (const part of o.parts) {
    if (part.kind === 'leap') {
      const mid = part.at + part.ms / 2;
      const end = part.at + part.ms;
      for (const l of [headTx, headTy, headRot, tailRot, earRot]) l.to(part.at - 60, 0);
      headTy.to(mid, -2);
      headTy.to(end + 60, 3.4);
      headTy.to(end + 200, 0);
      headRot.to(mid, -3);
      headRot.to(end + 60, 3);
      headRot.to(end + 200, 0);
      tailRot.to(mid, -16);
      tailRot.to(end + 80, 8);
      tailRot.to(end + 220, 0);
      earRot.to(mid, -14);
      earRot.to(end + 60, 12);
      earRot.to(end + 220, 0);
    }
    if (part.kind !== 'walk') continue;
    const { steps } = part;
    for (const l of [headTx, headTy, headRot, tailRot, earRot]) l.to(part.at, 0);
    // (a slow round, such as floating, needs more than four points to be one)
    for (let s = 0; s < steps; s++) {
      for (let q = 0; q < 4; q++) {
        const when = strideTime(part, s + (q + 0.5) / 4);
        const on = s === 0 && q === 0 ? 0.5 : s === steps - 1 && q === 3 ? 0.5 : 1;
        if (head.tx) headTx.to(when, head.tx[q] * on);
        if (head.ty) headTy.to(when, head.ty[q] * on);
        if (head.rot) headRot.to(when, head.rot[q] * on);
        if (tail) tailRot.to(when, [0, tail, 0, -tail][q] * on);
        if (ears) earRot.to(when, [0, ears, 0, -ears * 0.4][q] * on);
      }
    }
    const end = part.at + part.ms;
    for (const l of [headTx, headTy, headRot, tailRot, earRot]) l.to(end + 60, 0);
  }
  const looks: [number, Look][] = [[0, pillow ? 'shut' : 'open'], [pillow ? 200 : 60, 'left']];
  const a = o.there + 200;
  const last = o.parts[o.parts.length - 3];
  const set = (at: number, look: Look) => looks.push([Math.round(at), look]);
  if (doing === 'sniff') {
    // nose to it: three short ones, one long one, and then: I like it
    set(a - 120, 'down');
    for (let i = 0; i < 4; i++) {
      const s = a + i * 210;
      headRot.to(s, -5);
      headTy.to(s, 5);
      headTx.to(s, -3);
      headRot.to(s + 105, -10);
      headTy.to(s + 105, 8);
      headTx.to(s + 105, -7);
    }
    headRot.to(a + 980, -3);
    headTy.to(a + 980, 2);
    headTx.to(a + 980, -2);
    set(a + 960, 'wide');
    headRot.to(a + 1240, 4);
    headTy.to(a + 1240, -3);
    headTx.to(a + 1240, 0);
    set(a + 1200, 'glad');
    headRot.to(a + 1420, -4);
    headRot.to(a + 1600, 4);
    headRot.to(a + 1780, 0);
    headTy.to(a + 1780, 0);
    wag(tailRot, a + 1150, 6, Math.max(12, tail * 1.4));
    wag(earRot, a + 1180, 3, Math.max(6, ears));
    set(o.sit, 'open');
  } else if (doing === 'hello') {
    set(a - 160, 'wide');
    set(a + 180, 'glad');
    headRot.to(a, 0);
    headRot.to(a + 200, 7);
    headRot.to(a + 560, 7);
    headRot.to(a + 800, -6);
    headRot.to(a + 1080, -6);
    headRot.to(a + 1300, 0);
    headTy.to(a, 0);
    headTy.to(a + 200, -3);
    headTy.to(a + 1080, -2);
    headTy.to(a + 1300, 0);
    wag(tailRot, a, 9, Math.max(14, tail * 1.5));
    wag(earRot, a + 60, 4, Math.max(7, ears));
    set(o.sit - 60, 'open');
  } else if (doing === 'lookup') {
    set(a - 100, 'up');
    headRot.to(a, 0);
    headRot.to(a + 340, 9);
    headRot.to(o.sit, 9);
    headRot.to(o.end, 0);
    headTy.to(a, 0);
    headTy.to(a + 340, -4);
    headTy.to(o.sit, -4);
    headTy.to(o.end, 0);
    wag(tailRot, a + 300, 4, Math.max(8, tail));
  } else if (doing === 'yawn') {
    set(a - 100, 'half');
    set(a + 260, 'tight');
    set(a + 860, 'half');
    headRot.to(a, 0);
    headRot.to(a + 420, 11);
    headRot.to(a + 820, 11);
    headRot.to(a + 1120, -2);
    headTy.to(a, 0);
    headTy.to(a + 420, -6);
    headTy.to(a + 820, -6);
    headTy.to(a + 1120, 2);
  } else if (last) set(o.there + 120, 'open');
  // down it goes, and a small nod as it lands
  for (const l of [headTx, headTy, headRot, tailRot, earRot]) if (doing !== 'lookup' || (l !== headRot && l !== headTy)) l.to(o.sit, 0);
  if (doing !== 'lookup' && doing !== 'yawn') {
    headTy.to(o.sit + SIT * 0.7, 2.6);
    headTy.to(o.end, 0);
  }
  for (const l of [headTx, headRot, tailRot, earRot]) l.to(o.end, 0);

  const up = o.lay ? [0, 60, RISE * 0.7] : null;
  const fold: Track = up
    ? { at: [...up, o.sit + SIT * 0.35, o.sit + SIT * 0.8], o: [1, 1, 0, 0, 1], ease: 'line' }
    : { at: [0, o.sit + SIT * 0.35, o.sit + SIT * 0.8], o: [0, 0, 1], ease: 'line' };
  // its front comes up with it
  const stood = up ? { at: [0, RISE, o.sit, o.sit + SIT * 0.8], v: [0, chest, chest, 0] } : { at: [0, o.sit, o.sit + SIT * 0.8], v: [chest, chest, 0] };
  const bodyAt: Track = { at: stood.at, rot: stood.v, from: [122, 96] };
  if (petId === 'snake') {
    // her head goes along with the wave her body is, from the neck on
    const along = eighths(o);
    const ride = line();
    along.forEach((when, i) => ride.to(when, waveAt(WAVE.neck, o.stride, (i % 8) / 8)));
    const first = along[0] ?? 0;
    const last = along[along.length - 1] ?? 0;
    for (let i = headTy.at.length - 1; i > 0; i--) {
      if (headTy.at[i] >= first && headTy.at[i] <= last + 60) {
        headTy.at.splice(i, 1);
        headTy.v.splice(i, 1);
      }
    }
    const k = headTy.at.findIndex(when => when > last);
    headTy.at.splice(k < 0 ? headTy.at.length : k, 0, ...ride.at.slice(1));
    headTy.v.splice(k < 0 ? headTy.v.length : k, 0, ...ride.v.slice(1));
  }
  const wave = WAVES[way.gait];
  const waves: Track = { at: [0], ty: [0], sx: [1], sy: [1] };
  // (two vines for feet: when he rocks to one side the other one is free)
  const vines = { at: [0], l: [0], r: [0] };
  for (const part of o.parts) {
    if (part.kind !== 'walk') continue;
    const push = (when: number, q: number, on: number) => {
      (waves.at as number[]).push(Math.round(when));
      (waves.ty as number[]).push(wave ? wave.ty[q] * on : 0);
      (waves.sx as number[]).push(wave ? 1 + (wave.sx[q] - 1) * on : 1);
      (waves.sy as number[]).push(wave ? 1 + (wave.sy[q] - 1) * on : 1);
      vines.at.push(Math.round(when));
      vines.l.push(q === 1 ? 1 : 0);
      vines.r.push(q === 3 ? 1 : 0);
    };
    push(part.at, 0, 0);
    for (let n = 0; n < part.steps; n++) for (let q = 0; q < 4; q++) push(strideTime(part, n + (q + 0.5) / 4), q, 1);
    push(part.at + part.ms + 40, 0, 0);
  }
  const vine = (v: number[], side: 1 | -1): Track => ({ at: vines.at, ty: v.map(on => -5 * on), tx: v.map(on => -3.4 * on), rot: v.map(on => 7 * side * on), ease: 'line' });
  const head1 = merge({ tx: headTx, ty: headTy, rot: headRot });
  const tail1: Track = { at: tailRot.at, rot: tailRot.v.map((v, i) => v + valueAt(stood, tailRot.at[i]) * 0.7), ease: 'line' };
  // the heap sinks and is gone, and her long body is there instead (slither, in palDraw.tsx)
  const uncoil: Track = { at: [0, 60, RISE * 0.85, o.sit + 40, o.end - 40], o: [1, 1, 0, 0, 1], sy: [1, 1, 0.4, 0.4, 1], ease: 'line' };
  const earL: Track = { at: earRot.at, rot: earRot.v, ease: 'line' };
  const earR: Track = { at: earRot.at, rot: earRot.v.map(v => -v), ease: 'line' };
  const halo: Track = { at: headTy.at, ty: headTy.v.map(v => -v * 0.5), ease: 'line' };
  return {
    looks: tidyLooks(looks),
    part(name) {
      if (name === 'fold') return fold;
      if (name === 'pillow') return { at: [0, 1], o: [0, 0] };
      if (name === 'head') return head1;
      if (name === 'body') return wave ? (petId === 'snake' ? uncoil : waves) : chest ? bodyAt : null;
      if (way.gait === 'waddle' && (name === 'armL' || name === 'armR')) return name === 'armL' ? vine(vines.l, 1) : vine(vines.r, -1);
      // (the puppy takes his bone along, in his mouth)
      if (name === 'bone') return { at: [0, 60, RISE, o.sit, o.end], tx: [0, 0, -27, -27, 0], ty: [0, 0, -7, -7, 0], rot: [0, 0, 8, 8, 0] };
      if (TAILS.test(name)) return tail || chest ? tail1 : null;
      const ear = EARS.exec(name);
      if (ear) return ears || doing !== 'none' ? (ear[2] === 'R' ? earR : earL) : null;
      if (name === 'halo') return head.ty ? halo : null;
      return null;
    },
  };
}

/** To and fro a few times, and back. */
function wag(l: ReturnType<typeof line>, from: number, n: number, deg: number) {
  l.to(from, 0);
  for (let i = 0; i < n; i++) l.to(from + 55 + i * 110, i % 2 ? -deg : deg);
  l.to(from + n * 110 + 40, 0);
}

function valueAt({ at, v }: Keys, when: number): number {
  let i = 1;
  while (i < at.length - 1 && when > at[i]) i++;
  const t = Math.min(1, Math.max(0, (when - at[i - 1]) / Math.max(1, at[i] - at[i - 1])));
  return v[i - 1] + (v[i] - v[i - 1]) * t;
}

/** Three lists with times of their own, as one track. */
function merge(lists: { tx: Keys; ty: Keys; rot: Keys }): Track {
  const at = [...new Set([...lists.tx.at, ...lists.ty.at, ...lists.rot.at])].sort((a, b) => a - b);
  const read = (k: Keys) => at.map(when => Math.round(valueAt(k, when) * 100) / 100);
  return { at, tx: read(lists.tx), ty: read(lists.ty), rot: read(lists.rot), ease: 'line' };
}

/** In the order of time, and never the same twice running. */
function tidyLooks(list: [number, Look][]): Looks {
  const out: [number, Look][] = [];
  for (const [at, look] of list.sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && last[1] === look) continue;
    if (last && last[0] === at) last[1] = look;
    else out.push([at, look]);
  }
  return out;
}
