// Setting the room up: the first time, out of the nook somebody has now, and "tidy up for me" ever after. Plain rules.

import { arrangeNook, ITEM_META, migrateNook, placementForItem, type NookState } from '../nookData';
import {
  beamSpot, crowded, fieldFor, flatSpot, floorSpot, handOf, layOut, ledgeSpot, PAL_KEY, put, settle, shapeOf, TIED, wallSpot,
  type Hand, type Placed, type Room, type Shell, type Spot, type Thing,
} from './model';
import { scaleAt, STAGE } from './space';

/** The window on the place outside. It comes with the room, and like everything else it can be moved and put away. */
export const WINDOW = 'window';
/** Six free pieces, in everybody's basket from the start. */
export const FREE_PIECES = ['palbed', 'table', 'shelf', 'stool', 'lowcase', 'curtain'] as const;

/** Where it hangs at first: all of it in view when you look straight ahead. */
const WINDOW_X = 126;

/** The old nook's 342 units across become the middle 560 of the room. */
const WIDER = 1.65;
const MIDDLE = 171;

/** Straight lines between [from, to] pairs. */
function along(v: number, way: [number, number][]): number {
  if (v <= way[0][0]) return way[0][1];
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    if (v <= b[0]) return a[1] + ((v - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
  }
  return way[way.length - 1][1];
}
/** How far down the old nook a foot was, and how far forward in the room that is. The pal's feet were at 348, its rug's edge at 387. */
const FORWARD: [number, number][] = [[250, 44], [350, 88], [387, 196], [414, 250], [440, 300]];

const nothing = (walls = true): Room => ({ v: 1, walls, things: { [PAL_KEY]: { x: 0, z: 212 } }, took: [] });

/** Where a piece of the old nook would like to stand in the room. */
function wishFor(nook: NookState, id: string, hand: Hand): { x: number; z: number; y: number } {
  const { hit } = ITEM_META[id];
  const at = placementForItem(nook, id);
  const x = (at.x + (hit.w * at.scale) / 2 - MIDDLE) * WIDER;
  const foot = at.y + hit.h * at.scale;
  if (at.spot === 'rug') return { x, z: 198, y: 0 };
  if (hand.place === 'wall') return { x, z: 0, y: id === 'greatweb' ? 330 : 372 + (108 - (at.y + foot) / 2) * 1.5 };
  if (hand.place === 'beam') return { x, z: 0, y: nook.placementMode === 'free' ? 90 + Math.max(0, at.y - 10) * 1.2 : 90 };
  return { x, z: along(foot, FORWARD), y: 0 };
}

/** Puts one piece of the old nook where it was, as the room understands it, beside what stands there already. */
function bring(room: Room, nook: NookState, id: string, shell: Shell): Room {
  if (!ITEM_META[id] || room.things[id]) return room;
  const probe: Room = { ...room, things: { ...room.things, [id]: { x: 0 } } };
  const hand = handOf(probe, id);
  const wish = wishFor(nook, id, hand);
  const field = fieldFor(probe, id, shell);
  const spot: Spot = hand.place === 'wall' ? wallSpot(hand, field, wish.x, wish.y)
    : hand.place === 'beam' ? beamSpot(hand, field, wish.x, wish.y)
    : hand.place === 'flat' ? flatSpot(hand, field, wish.x, wish.z)
    : floorSpot(hand, field, wish.x, wish.z);
  return put(room, id, spot);
}

/** The first time: my nook, grown into a room. The same pieces in the same places round the pal, and a window. */
export function roomFromNook(saved: NookState, shell: Shell): Room {
  const nook = arrangeNook(saved);
  let room = nothing();
  // what is behind everything comes first, so that it stays behind everything
  const order = [...nook.items].sort((a, b) => Number(b === 'greatweb') - Number(a === 'greatweb'));
  for (const id of order) room = bring(room, nook, id, shell);
  const { things } = room;
  // the pal lies on its cushion, if it had one
  if (things.cushion) room = put(room, PAL_KEY, ledgeSpot(handOf(room, PAL_KEY), fieldFor(room, PAL_KEY, shell).ledges.find(l => l.key === 'cushion')!, 0, -14));
  // the window hangs where all of it is in view when you look straight ahead. What hung in the middle moves over to its
  // left and a little lower, so that both are whole in the first picture. Somebody who has hung things all over the wall
  // gets the window where there is room for it
  const wide = shapeOf(WINDOW).w;
  const onWall = Object.keys(things).filter(id => id !== 'greatweb' && shapeOf(id).place === 'wall');
  let at = WINDOW_X;
  if (nook.placementMode === 'free') {
    const clear = (x: number) => onWall.every(id => Math.abs(things[id].x - x) >= (shapeOf(id).w + wide) / 2);
    at = [WINDOW_X, 190, 260, 340, -190, -260, -340].find(clear) ?? WINDOW_X;
  } else {
    for (const id of onWall) {
      if (Math.abs(things[id].x) >= 60) continue;
      const beside = Math.min(-112, at - wide / 2 - 12 - shapeOf(id).w / 2);
      room = put(room, id, wallSpot(handOf(room, id), fieldFor(room, id, shell), beside, 270));
    }
  }
  const probe: Room = { ...room, things: { ...room.things, [WINDOW]: { x: 0 } } };
  const hung = put(room, WINDOW, wallSpot(handOf(probe, WINDOW), fieldFor(probe, WINDOW, shell), at, 350));
  // (it goes behind the others: a curtain or a wreath may hang on it)
  const { [WINDOW]: pane, greatweb, ...rest } = hung.things;
  room = { ...hung, things: { ...(greatweb ? { greatweb } : null), [WINDOW]: pane, ...rest } };
  // what hangs from the beam in the middle would hang right in front of it
  if (nook.placementMode !== 'free') {
    for (const id of Object.keys(room.things)) {
      const shape = shapeOf(id);
      if (shape.place === 'beam' && shape.w < TIED && id !== 'prayerlights') room = put(room, id, beamSpot(handOf(room, id), fieldFor(room, id, shell), -96, 60));
    }
  }
  return { ...room, took: [...nook.items] };
}

/**
 * The old nook can still be changed: on a phone with an older version, or with the room switched off. A piece that was
 * added there finds its way into the room. Nothing in the room is ever taken out because of it.
 */
export function catchUp(room: Room, saved: NookState, shell: Shell): Room {
  const nook = arrangeNook(saved);
  const fresh = nook.items.filter(id => !room.took.includes(id));
  if (!fresh.length) return room;
  let next = room;
  for (const id of fresh) next = bring(next, nook, id, shell);
  return { ...next, took: [...new Set([...room.took, ...nook.items])] };
}

/** The room in a saved nook, or the room made out of it. */
export function roomIn(saved: NookState | (NookState & { room?: unknown }), read: (raw: unknown) => Room | null, shellFor: (scene: string, walls: boolean) => Shell): Room {
  const nook = migrateNook(saved);
  const room = read((saved as { room?: unknown }).room);
  if (!room) return roomFromNook(nook, shellFor(nook.scene, true));
  const shell = shellFor(nook.scene, room.walls);
  return settle(catchUp(room, nook, shell), shell);
}

/* ------------------------------ tidy up for me ------------------------------ */

const GAP = 16;
type Want = { key: string; x: number; w: number };

/**
 * Side by side without touching, each as near as it can be to where it was. The list is in the order of who comes first:
 * when the row is too short, the last ones are `left` over.
 */
export function inARow(list: readonly Want[], x0: number, x1: number, gap = GAP): { at: Record<string, number>; left: string[] } {
  const row: Want[] = [];
  const left: string[] = [];
  let long = -gap;
  for (const one of list) {
    if (long + gap + one.w <= x1 - x0 + 0.5) {
      long += gap + one.w;
      row.push(one);
    } else left.push(one.key);
  }
  row.sort((a, b) => a.x - b.x || a.key.localeCompare(b.key));
  // neighbours that would touch move together to their common middle: the smallest way for everybody
  type Group = { from: number; to: number; want: number; n: number; w: number };
  const start = (g: Group) => Math.max(x0, Math.min(x1 - g.w, g.want / g.n));
  const groups: Group[] = [];
  row.forEach((r, i) => {
    groups.push({ from: i, to: i, want: r.x - r.w / 2, n: 1, w: r.w });
    while (groups.length > 1) {
      const [a, b] = groups.slice(-2);
      const shift = a.w + gap;
      if (start(a) + shift <= start(b) + 0.01) break;
      groups.splice(-2, 2, { from: a.from, to: b.to, want: a.want + b.want - shift * b.n, n: a.n + b.n, w: shift + b.w });
    }
  });
  // (pushed back from the far wall, a group can reach into the one before it)
  for (let i = groups.length - 2, end = x1; i >= 0; i--) {
    end = start(groups[i + 1]) - gap;
    if (start(groups[i]) + groups[i].w > end + 0.01) groups[i] = { ...groups[i], want: (end - groups[i].w) * groups[i].n };
  }
  const at: Record<string, number> = {};
  for (const g of groups) {
    let x = start(g);
    for (const r of row.slice(g.from, g.to + 1)) {
      at[r.key] = x + r.w / 2;
      x += r.w + gap;
    }
  }
  return { at, left };
}

/** The same with something in the way that stays where it is: everybody on their own side of it, or on the other if theirs is full. */
function around(list: readonly Want[], x0: number, x1: number, fixed: { x: number; w: number } | null, gap = GAP) {
  if (!fixed) return inARow(list, x0, x1, gap);
  const [a, b] = [fixed.x - fixed.w / 2 - gap, fixed.x + fixed.w / 2 + gap];
  const mine = (side: number) => list.filter(r => (r.x < fixed.x ? 0 : 1) === side);
  const sides = [inARow(mine(0), x0, a, gap), inARow(mine(1), b, x1, gap)];
  const over = [0, 1].map(side => list.filter(r => sides[side].left.includes(r.key)));
  const both = [inARow([...mine(0).filter(r => !over[0].includes(r)), ...over[1].map(r => ({ ...r, x: a }))], x0, a, gap), inARow([...mine(1).filter(r => !over[1].includes(r)), ...over[0].map(r => ({ ...r, x: b }))], b, x1, gap)];
  return { at: { ...both[0].at, ...both[1].at }, left: [...both[0].left, ...both[1].left] };
}

/** Everybody at the same distance from each other, touching or not: for what there is simply no room for. */
function crowd(list: readonly Want[], x0: number, x1: number): Record<string, number> {
  const row = [...list].sort((a, b) => a.x - b.x || a.key.localeCompare(b.key));
  return Object.fromEntries(row.map((r, i) => [r.key, x0 + r.w / 2 + ((x1 - x0 - r.w) * (i + 0.5)) / row.length]));
}

/** As tall as this it belongs at the back, where it hides nothing. */
const TALL = 190;
const ROWS = [150, 262] as const;
/** Where those stand for whom there is no room. */
const SQUEEZED = 212;

/**
 * Everything stays roughly where it was, but side by side instead of in a heap: tall things along the wall, the rest in
 * two rows before them with the pal left free, pictures in a line, a rug under the pal. What stands on a table stays on
 * it, in a row. Doing it twice changes nothing more.
 */
export function tidy(room: Room, shell: Shell, has: (key: string) => boolean = () => true): Room {
  const things: Record<string, Thing> = { ...room.things };
  const placed = layOut(room, has);
  const roots = placed.filter(p => p.root === p.key && p.key !== PAL_KEY);
  const set = (key: string, spot: Spot) => {
    const { on: _on, top: _top, z: _z, y: _y, ...rest } = things[key];
    things[key] = { ...rest, x: Math.round(spot.x), ...(spot.place === 'wall' || spot.place === 'beam' ? { y: Math.round(spot.y) } : { z: Math.round(spot.z) }) };
  };
  const free = { ...shell, ledges: [], solids: [] };
  const { x0, x1 } = shell.floor;
  const pal = things[PAL_KEY];
  const palAt = pal.on ? null : { x: pal.x, w: 142 };

  // 1. the floor: the back row first, then the two in front of it
  const onFloor = roots.filter(p => p.shape.place === 'ground');
  const want = (p: Placed): Want => ({ key: p.key, x: p.X, w: Math.max(p.shape.foot, p.shape.w * 0.86) });
  const nearest = (list: Placed[], z: number) => [...list].sort((a, b) => Math.abs(a.depth - z) - Math.abs(b.depth - z) || a.key.localeCompare(b.key)).map(want);
  const back = inARow(nearest(onFloor.filter(p => p.shape.h >= TALL), 36), x0, x1);
  const rest = onFloor.filter(p => !(p.key in back.at));
  const row = (i: 0 | 1, list: Placed[]) => around(nearest(list, ROWS[i]), x0, x1, palAt && Math.abs((pal.z ?? 0) - ROWS[i]) < 84 ? palAt : null);
  const middle = (ROWS[0] + ROWS[1]) / 2;
  const first = [row(0, rest.filter(p => p.depth < middle && p.depth !== SQUEEZED)), row(1, rest.filter(p => p.depth >= middle || p.depth === SQUEEZED))];
  // who found no room in one row asks in the other
  const then = [row(0, rest.filter(p => p.key in first[0].at || first[1].left.includes(p.key))), row(1, rest.filter(p => p.key in first[1].at || first[0].left.includes(p.key)))];
  const two = { ...then[1].at, ...then[0].at };
  const squeezed = crowd(rest.filter(p => !(p.key in two)).map(want), x0, x1);
  const against = (d: number) => Math.max(30, (4 + d * STAGE.far) / (1 - (d * (1 - STAGE.far)) / STAGE.depth));
  for (const p of onFloor) {
    const hand = handOf(room, p.key);
    if (p.key in back.at) set(p.key, floorSpot(hand, free, back.at[p.key], against(p.shape.d)));
    else if (p.key in squeezed) set(p.key, floorSpot(hand, free, squeezed[p.key], SQUEEZED));
    else set(p.key, floorSpot(hand, free, two[p.key], p.key in then[0].at ? ROWS[0] : ROWS[1]));
  }

  // 2. what stands on something: spread along it
  const riders = new Map<string, Placed[]>();
  for (const p of placed) {
    const t = things[p.key];
    if (p.root === p.key || p.key === PAL_KEY || !t.on) continue;
    const id = `${t.on} ${t.top ?? 0}`;
    riders.set(id, [...(riders.get(id) ?? []), p]);
  }
  for (const [id, list] of riders) {
    const cut = id.lastIndexOf(' ');
    const owner = id.slice(0, cut);
    const top = shapeOf(owner, things[owner].turn).tops[Number(id.slice(cut + 1))];
    if (!top) continue;
    const wants = list.map(p => ({ key: p.key, x: things[p.key].x, w: p.shape.foot }));
    const fit = inARow(wants, -top.w / 2, top.w / 2, 4);
    const at = fit.left.length ? crowd(wants, -top.w / 2, top.w / 2) : fit.at;
    for (const key of Object.keys(at)) things[key] = { ...things[key], x: Math.round(at[key]), z: Math.round(-top.d * 0.35) };
  }

  // 3. the wall: pictures in a line. Two that hung above each other stay above each other, and when the wall is too short
  // neighbours go above each other until it is long enough
  const wall = shell.walls[0];
  const behind = (key: string) => key === 'greatweb' || key === 'curtain';
  type Column = { list: Placed[]; x: number; w: number };
  let columns: Column[] = [];
  for (const p of roots.filter(q => q.shape.place === 'wall' && !behind(q.key)).sort((a, b) => a.X - b.X || a.key.localeCompare(b.key))) {
    const last = columns[columns.length - 1];
    const above = last && last.list.length === 1 && Math.abs(last.x - p.X) < 24 && Math.abs(last.list[0].Y - p.Y) > 90 && last.list[0].shape.h + p.shape.h < 440;
    if (above) columns[columns.length - 1] = { list: [...last.list, p], x: last.x, w: Math.max(last.w, p.shape.w) };
    else columns.push({ list: [p], x: p.X, w: p.shape.w });
  }
  const long = () => columns.reduce((sum, c) => sum + c.w + 20, -20);
  while (long() > wall.x1 - wall.x0) {
    let best = -1;
    let near = Infinity;
    for (let i = 1; i < columns.length; i++) {
      const [a, b] = [columns[i - 1], columns[i]];
      if (a.list.length + b.list.length !== 2 || a.list[0].shape.h + b.list[0].shape.h >= 440) continue;
      if (b.x - a.x < near) [near, best] = [b.x - a.x, i];
    }
    if (best < 0) break;
    const [a, b] = [columns[best - 1], columns[best]];
    columns = [...columns.slice(0, best - 1), { list: [...a.list, ...b.list], x: (a.x + b.x) / 2, w: Math.max(a.w, b.w) }, ...columns.slice(best + 1)];
  }
  const wants = columns.map((c, i) => ({ key: String(i), x: c.x, w: c.w }));
  const fit = inARow(wants, wall.x0, wall.x1, 20);
  const wallAt = fit.left.length ? crowd(wants, wall.x0, wall.x1) : fit.at;
  columns.forEach((c, i) => {
    const [low, high] = [...c.list].sort((a, b) => b.Y - a.Y);
    if (!high) set(low.key, wallSpot(handOf(room, low.key), free, wallAt[i], 350));
    else {
      const foot = Math.max(70, (600 - low.shape.h - high.shape.h - 24) / 2);
      set(low.key, wallSpot(handOf(room, low.key), free, wallAt[i], foot + low.shape.h / 2));
      set(high.key, wallSpot(handOf(room, high.key), free, wallAt[i], foot + low.shape.h + 24 + high.shape.h / 2));
    }
  });
  const pane = has(WINDOW) ? things[WINDOW] : undefined;
  if (things.curtain && has('curtain') && pane) set('curtain', wallSpot(handOf(room, 'curtain'), free, pane.x, pane.y ?? 350));

  // 4. the beam: what hangs on a cord hangs in one line
  const hanging = roots.filter(p => p.shape.place === 'beam');
  for (const tied of [true, false]) {
    const list = hanging.filter(p => p.shape.w >= TIED === tied).map(p => ({ key: p.key, x: p.X, w: p.shape.w }));
    const line = inARow(list, shell.beam.x0, shell.beam.x1, tied ? 0 : GAP);
    const at = line.left.length ? crowd(list, shell.beam.x0, shell.beam.x1) : line.at;
    for (const key of Object.keys(at)) set(key, beamSpot(handOf(room, key), free, at[key], 90));
  }

  // 5. rugs: the nearest one under the pal, the others to both sides of it
  const rugs = roots.filter(p => p.shape.place === 'flat');
  const far = (p: Placed) => Math.hypot(p.X - pal.x, p.depth - (pal.z ?? 0));
  const under = palAt ? [...rugs].sort((a, b) => far(a) - far(b) || a.key.localeCompare(b.key))[0] : undefined;
  if (under) set(under.key, flatSpot(handOf(room, under.key), free, pal.x, (pal.z ?? 200) - 14));
  const others = rugs.filter(p => p !== under).map(p => ({ key: p.key, x: p.X, w: p.shape.w * 0.9 }));
  const spread = around(others, x0, x1, under ? { x: things[under.key].x, w: under.shape.w } : null, 6);
  for (const p of rugs) if (p.key in spread.at) set(p.key, flatSpot(handOf(room, p.key), free, spread.at[p.key], p.depth));

  return settle({ ...room, things }, shell);
}

/** How much of a mess it is: how many things stand inside one another. */
export function heaps(room: Room, shell: Shell): number {
  return layOut(room).filter(p => p.root === p.key && p.shape.place === 'ground' && p.key !== PAL_KEY
    && crowded(handOf(room, p.key), fieldFor(room, p.key, shell), { place: 'ground', x: p.X, z: p.depth, y: 0, on: '', top: 0, X: p.X, Y: p.Y, s: scaleAt(p.depth), dx: 0, dy: 0 })).length;
}
