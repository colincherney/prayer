// The scenery of Prayer Island (the hub of the story game): what makes the big island a place to walk about in.
//
//   const { islandScenery } = require('./long-way-home-scenery');
//   islandScenery(swap)     // after islandGames(swap); swap(from, to, what) replaces text that is in the page once
//
// On the land: a sandy lane that winds from the stepping stones at the back, past the gate, to the boards at the front,
// with a branch to the party corner (a picnic cloth, cushions and paper lanterns, by the two portals for friends); a
// hedge along the back, with mushrooms at its foot; a few wild flowers; and along the games' side a string of lights
// from arch to arch, and a little jetty with a boat. Round the land: sand with the foam along it, and two small beaches.
// In the water: shallows, stones and reeds, the portals' lights lying on the sea, two far islets, a sail, and a whale
// that is fast asleep. Some of it has something to say to whoever walks up to it, or taps it (see FINDS).
//
// The rules it keeps:
// - The player's own pieces are in charge. Everything here lies flat on the ground or stands on the very rim, and all of
//   it is under whatever stands on the board, so nothing can be hidden or blocked by it, and no tile is taken.
// - It costs next to nothing to keep. The land part is drawn once with the ground and kept (see LAND in
//   long-way-home-games.js), and things of one colour are one shape. It takes the place of the string of bulbs and the
//   fireflies that were stuck to the glass, and of the 44 ripples and glints that used to be all over the sea, so there
//   are fewer shapes on the board than before, and a fifth of what used to move. What still moves is small, on its own,
//   and uses the page's own classes, so the loop clock (in build-long-way-home.js) slows it and stops it with the rest.
// - It wears the island's colour (long-way-home-colours.js): every drawing below says {names} where a colour goes.
// - It is on the island alone (WORLD.look). The chapters, the finale and the meadow behind the title stay as they were.

const { SIZE, gamesAndPlaces } = require('./long-way-home-games');
const { LOOKS } = require('./long-way-home-colours');

// ---------------------------------------------------------------- where things are
/** A spot on the island in board units: row, column (fractions are fine) and how far down from the land it is. */
const at = (r, c, down = 0) => [180 + (c - r) * 24, 156 - (SIZE - 1) * 12 + (c + r) * 12 + down];
/** The other way round: the row and column under a spot on the board. */
const tile = ([x, y]) => {
  const over = (x - 180) / 24, down = (y - 156) / 12 + SIZE - 1;
  return [(down - over) / 2, (down + over) / 2];
};
/** The first and the last line of the land, and how far below it the water is. */
const EDGE = -0.5, FAR = SIZE - 0.5, SEA = 16;

/** The same "random" numbers every time, so that the page comes out the same every time it is built. */
function dice(seed) {
  let s = seed;
  return (a = 0, b = 1) => {
    s = (s * 16807) % 2147483647;
    return a + ((s - 1) / 2147483646) * (b - a);
  };
}

// ---------------------------------------------------------------- drawing
const n = v => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.').replace(/^-0$/, '0');
const p = ([x, y]) => `${n(x)} ${n(y)}`.replace(' -', '-');
const line = points => 'M' + points.map(p).join('L');
const shape = points => line(points) + 'Z';
const oval = (x, y, rx, ry = rx) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0`;
/** Round dots, as wide as the line they are drawn with. */
const dots = points => points.map(q => `M${p(q)}h.01`).join('');
/** A soft line through points, and (round) back to the first of them. It is written from point to point (c), which is shorter. */
function soft(points, round) {
  const k = points.length, get = i => (round ? points[(i + k) % k] : points[Math.max(0, Math.min(k - 1, i))]), r1 = v => Math.round(v * 10) / 10;
  let here = get(0).map(r1), d = `M${p(here)}`;
  for (let i = 0; i < (round ? k : k - 1); i++) {
    const [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)], from = q => p([q[0] - here[0], q[1] - here[1]]);
    d += `c${from([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${from([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${from(c.map(r1))}`;
    here = c.map(r1);
  }
  return d + (round ? 'Z' : '');
}
const fill = (colour, d, more = '') => `<path d="${d}" fill="${colour}"${more}/>`;
const stroke = (colour, wide, d, more = '') => `<path d="${d}" stroke="${colour}" stroke-width="${wide}" fill="none" stroke-linecap="round"${more}/>`;
const faint = o => ` opacity="${String(o).replace(/^0/, '')}"`;

// ---------------------------------------------------------------- the games' portals, from left to right
const arches = gamesAndPlaces().map(({ place: [r, c], friends }) => ({ r, c, friends, x: at(r, c)[0], y: at(r, c)[1] })).sort((a, b) => a.x - b.x);
/** The place between two portals, counted from the corner (1 is between the first and the second), on the left (-1) or right (1) edge. */
function between(i, way) {
  const mid = arches.findIndex(a => a.r === SIZE - 1 && a.c === SIZE - 1), a = arches[mid + way * i], b = arches[mid + way * (i + 1)];
  return a && b ? [(a.r + b.r) / 2, (a.c + b.c) / 2] : [way < 0 ? SIZE - 1 : SIZE - 1 - 3 * i, way < 0 ? SIZE - 1 - 3 * i : SIZE - 1];
}

/** The party corner: the land behind the portals for friends. Its middle, or null when there is no such game. */
const friends = arches.filter(a => a.friends);
const PARTY = friends.length ? [friends.reduce((sum, a) => sum + a.r, 0) / friends.length + 0.1, SIZE - 1 - 3.6] : null;

// ---------------------------------------------------------------- the lane
/** Points all along a soft line, close together. */
function along(points, steps = 5) {
  const out = [], get = i => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t)));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
/** The two sides of a lane, `half` a width (in tiles) away from its middle. It lies on the ground, so it is worked out in rows and columns. */
function sides(middle, half, roll, wobble = 0.03) {
  const left = [], right = [];
  middle.forEach((q, i) => {
    const a = middle[Math.max(0, i - 1)], b = middle[Math.min(middle.length - 1, i + 1)];
    const dr = b[0] - a[0], dc = b[1] - a[1], long = Math.hypot(dr, dc) || 1;
    for (const [side, s] of [[left, 1], [right, -1]]) {
      const w = half + roll(-wobble, wobble);
      side.push([q[0] + (s * w * dc) / long, q[1] - (s * w * dr) / long]);
    }
  });
  return [left, right];
}
/** A side as far as the row it runs up to, so that the lane ends flush with it. */
function until(side, row) {
  const i = side.findIndex((q, j) => j > 0 && (q[0] - row) * (side[0][0] - row) <= 0);
  if (i < 0) return side;
  const [a, b] = [side[i - 1], side[i]], t = (row - a[0]) / (b[0] - a[0]);
  return [...side.slice(0, i), [row, a[1] + (b[1] - a[1]) * t]];
}

/** From the gate to the boards at the front (it meets them where the jetty is), to the corner of the stepping stones at the back, and to the party. */
const LANES = [
  { to: FAR - 2, by: [[176, 160], [148, 173], [115, 190], [90, 212], [79, 239], [82, 267], [91, 294], [95, 322]] },
  { by: [[184, 152], [212, 141], [240, 124], [257, 100], [256, 73], [237, 47], [211, 24], [189, 4], [181, -15]] },
  ...(PARTY ? [{ by: [[190, 164], [222, 175], [258, 184], [296, 187], [332, 182], [at(...PARTY)[0] - 50, at(...PARTY)[1] + 4]] }] : []),
];

function lane() {
  const roll = dice(11), spot = q => at(q[0], q[1]);
  const body = wide => {
    const r = dice(5);
    const round = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * 2 * Math.PI, w = (wide - 0.4) * 30 + r(-1, 1);
      return [180 + Math.cos(a) * (33 + w), 156.5 + Math.sin(a) * (16.5 + w / 2)];
    });
    // (every part is drawn the same way round, or where two lie over each other there would be a hole)
    return LANES.map(({ to, by }) => {
      const middle = along(by.map(tile), 2), [left, right] = sides(middle, wide, r);
      if (to) return `${soft(until(left, to).map(spot))}${soft(until(right, to).map(spot).reverse()).replace('M', 'L')}Z`;
      const [q, e] = middle.slice(-2), long = Math.hypot(e[0] - q[0], e[1] - q[1]), dr = (e[0] - q[0]) / long, dc = (e[1] - q[1]) / long;
      const end = [60, 30, 0, -30, -60].map(d => { const u = Math.cos((d * Math.PI) / 180) * wide, v = Math.sin((d * Math.PI) / 180) * wide; return [e[0] + dr * u + dc * v, e[1] + dc * u - dr * v]; });
      return `${soft([...left, ...end, ...right.reverse()].map(spot))}Z`;
    }).join('') + soft(round.reverse(), true);
  };
  // what lies on it, and the grass that leans over its edges
  const dark = [], light = [], grass = [];
  for (const { to, by } of LANES) {
    const middle = along(by.map(tile), 4), edges = sides(middle, 0.42, roll, 0);
    middle.forEach((q, i) => {
      if (i < 3 || (to && q[0] > to - 0.4)) return;
      const near = w => at(q[0] + roll(-w, w), q[1] + roll(-w, w));
      dark.push(near(0.3));
      if (i % 2) light.push(near(0.26));
      if (i % 3 === 0) grass.push(at(...edges[i % 2][i]));
    });
  }
  return [
    fill('{rim}', body(0.44)),
    fill('{lane}', body(0.4)),
    stroke('{pebble}', 1.7, dots(dark)),
    stroke('{grain}', 2.2, dots(light)),
    stroke('{tuft}', 1, grass.map(([x, y]) => `M${n(x - 3)} ${n(y + 1)}l1.3-3.4 1 3.2 1.6-2.7.9 2.8`).join(''), ' stroke-linejoin="round"'),
  ].join('');
}

// ---------------------------------------------------------------- the hedge, and what grows
/** The line of the land at the back, over a spot along the board. */
const rimAt = x => at(EDGE, EDGE)[1] + Math.abs(x - 180) / 2;

function hedge() {
  const roll = dice(23), half = (FAR - EDGE) * 24, berries = [];
  let base = '', top = '';
  for (const [x0, x1] of [[180 - half + 3, 182], [178, 180 + half - 3]]) {
    const bumps = [[x0, x0 < 0 ? -1.6 : 4]];
    for (let x = x0; x < x1 - 15; ) bumps.push([(x += roll(9, 15)), 5.5 + 1.6 * Math.sin(x / 19) + roll(0, 1.6)]);
    bumps.push([x1, x1 > 360 ? -1.6 : 4]);
    const up = ([x, h]) => [x, rimAt(x) - h];
    base += `M${p([x0, rimAt(x0) + 2.4])}L${p(up(bumps[0]))}`;
    for (let i = 1; i < bumps.length; i++) {
      const a = up(bumps[i - 1]), b = up(bumps[i]), w = b[0] - a[0], r = Math.hypot(w, b[1] - a[1]) * 0.56;
      const on = (t, d) => [a[0] + w * t, a[1] + (b[1] - a[1]) * t - d];
      base += `A${n(r)} ${n(r)} 0 0 1 ${p(b)}`;
      const over = p([w * 0.72, (b[1] - a[1]) * 0.72]), back = p([-w * 0.72, (a[1] - b[1]) * 0.72]);
      top += `M${p(on(0.14, 1.7))}a${n(r * 0.8)} ${n(r * 0.8)} 0 0 1 ${over}a${n(r * 1.9)} ${n(r * 1.9)} 0 0 0 ${back}Z`;
      if (i % 2) berries.push(on(roll(0.25, 0.75), roll(-2.5, 1)));
    }
    base += `L${p([x1, rimAt(x1) + 2.4])}Z`;
  }
  return fill('{hedge}', base) + fill('{leaf}', top) + stroke('{berry}', 1.8, dots(berries));
}

/** Mushrooms at the foot of the hedge, between the stone portals, and wild flowers by the lane: [x, y] on the board. */
const MUSHROOMS = [[-218, 134], [-212, 136.5], [-64, 57.5], [-58, 55.5], [-53.5, 59], [34, 7], [39.5, 6], [275, -13], [280.5, -10.5], [420, 57], [426, 60.5], [430, 56.5], [566, 130], [572, 133]];
const FLOWERS = [
  [[50, 236], [58, 241], [47, 245]], [[126, 246], [134, 242]], [[150, 199], [158, 203], [148, 208]],
  [[222, 92], [229, 97], [219, 100]], [[276, 62], [284, 66]], [[-34, 104], [-26, 100]], [[340, 232], [348, 228], [347, 237]], [[424, 170], [432, 166]],
];
function growing() {
  const shrooms = MUSHROOMS.map(([x, y], i) => [x, y, i % 3 === 1 ? 0.72 : 1]), petals = [[], []], hearts = [];
  FLOWERS.forEach((bunch, i) => bunch.forEach(([x, y]) => {
    for (const [a, b] of [[-1.5, 0], [1.5, 0], [0, -1.1], [0, 1.1]]) petals[i % 2].push([x + a, y + b]);
    hearts.push([x, y]);
  }));
  return [
    stroke('{stem}', 1.8, shrooms.map(([x, y, k]) => `M${p([x, y])}v${n(-3 * k)}`).join('')),
    fill('{cap}', shrooms.map(([x, y, k]) => `M${p([x - 3.6 * k, y - 2.6 * k])}a${n(3.6 * k)} ${n(3.7 * k)} 0 0 1 ${n(7.2 * k)} 0q${n(-3.6 * k)} ${n(1.7 * k)} ${n(-7.2 * k)} 0Z`).join('')),
    stroke('{stem}', 1, dots(shrooms.flatMap(([x, y, k]) => [[x - 1.5 * k, y - 4.2 * k], [x + 1.2 * k, y - 4.9 * k]]))),
    stroke('{petal}', 2, dots(petals[0])),
    stroke('{petal2}', 2, dots(petals[1])),
    stroke('{heart}', 1.4, dots(hearts)),
  ].join('');
}

// ---------------------------------------------------------------- the games' side: lights, a party, a jetty and a boat
/** The pole at the very end of the land, which the last string of the party's lanterns goes to. */
const POLE = { at: at(0.3, SIZE - 1 + 0.25), high: 50 };
const PAPER = ['#e8998a', '#8fc6a9', '#f2c462', '#b9a0e8'];

function lanterns() {
  const wires = [], lights = [], paper = PAPER.map(() => []), caps = [];
  const string = (a, b, party) => {
    const low = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 13];
    wires.push(`M${p(a)}Q${p(low)} ${p(b)}`);
    const many = party ? 6 : Math.max(3, Math.round((b[0] - a[0]) / 12));
    for (let j = 1; j < many; j++) {
      const t = j / many, on = k => a[k] * (1 - t) * (1 - t) + 2 * low[k] * t * (1 - t) + b[k] * t * t;
      if (party) {
        paper[caps.length % PAPER.length].push([on(0), on(1) + 6.2]);
        caps.push([on(0), on(1)]);
      } else lights.push([on(0), on(1) + 2.6]);
    }
  };
  const top = a => [a.x, a.y - 45];
  for (let i = 1; i < arches.length; i++) string(top(arches[i - 1]), top(arches[i]), arches[i - 1].friends && arches[i].friends);
  let pole = '';
  if (PARTY) {
    const [x, y] = POLE.at, head = [x, y - POLE.high];
    string(top(arches[arches.length - 1]), head, true);
    pole = fill('#000', oval(x, y, 5, 2.2), faint(0.28)) + stroke('{post}', 2.6, `M${p([x, y])}V${n(head[1])}`) + fill('#d9735f', `M${p([x + 1, head[1] - 1])}l14 4.4-14 4.6Z`) + fill('#f2c462', oval(x, head[1] - 2, 2.6));
  }
  return [
    stroke('#ffc56b', 11, dots(lights), faint(0.22)),
    pole,
    stroke('#3b2f2a', 0.9, wires.join('')),
    stroke('#ffeebf', 4.2, dots(lights)),
    PARTY ? stroke('#ffd9a0', 19, dots(caps.map(([x, y]) => [x, y + 6.2])), faint(0.2)) : '',
    ...(PARTY ? paper.map((list, i) => fill(PAPER[i], list.map(([x, y]) => oval(x, y, 4.3, 4.9)).join(''))) : []),
    PARTY ? stroke('#fffbf2', 1.6, caps.map(([x, y]) => `M${p([x - 1.7, y + 4.2])}q-.9 1.8-.2 3.6`).join(''), faint(0.6)) + stroke('#4f3523', 1.7, caps.map(([x, y]) => `M${p([x - 1.6, y + 1.4])}h3.2M${p([x - 1.4, y + 11.2])}h2.8`).join('')) : '',
  ].join('');
}

/** A big picnic cloth with something good on it, and a cushion on every side: there is always room for one more. */
function picnic() {
  if (!PARTY) return '';
  const half = 1.25, on = (r, c, down = 0) => at(PARTY[0] + r, PARTY[1] + c, down), cloth = d => shape([on(-half, -half, d), on(-half, half, d), on(half, half, d), on(half, -half, d)]);
  // the stripes one way, and the other way: where they cross they are darker by themselves
  const wide = (2 * half) / 9, bands = [0, 2, 4, 6, 8].map(i => [-half + i * wide, -half + (i + 1) * wide]);
  const rows = bands.map(([a, b]) => shape([on(a, -half), on(a, half), on(b, half), on(b, -half)])).join('');
  const columns = bands.map(([a, b]) => shape([on(-half, a), on(half, a), on(half, b), on(-half, b)])).join('');
  const seat = ([r, c], light, dark) => { const [x, y] = on(r, c); return fill(dark, oval(x, y + 1.6, 12, 6)) + fill(light, oval(x, y - 1, 12, 6)) + stroke(dark, 1.3, `M${p([x - 4, y - 1.6])}q4 2 8 0`); };
  const [x, y] = on(0, 0), plates = [on(-0.72, 0), on(0, 0.72), on(0.72, 0), on(0, -0.72)];
  const some = (i, spots) => spots.map(([a, b]) => [plates[i][0] + a, plates[i][1] + b - 1.2]);
  return [
    seat([-1.72, 0.05], '#8fc6a9', '#6a9f84'), seat([0.05, -1.72], '#b9a0e8', '#917bc4'),
    fill('{clothshade}', cloth(1.8)), fill('#fbf3e4', cloth(0)), fill('{cloth}', rows, faint(0.5)), fill('{cloth}', columns, faint(0.5)),
    // the pie in the middle
    fill('#000', oval(x, y + 2.4, 14.5, 7), faint(0.14)), fill('#e3d3b9', oval(x, y + 1.2, 13.5, 6.7)), fill('#fffbf2', oval(x, y, 13.5, 6.7)),
    fill('#b97a3c', oval(x, y - 0.4, 10.4, 5.1)), fill('#e0a963', oval(x, y - 1.9, 10.4, 5.1)), fill('#b5485a', oval(x, y - 2, 7.8, 3.6)),
    stroke('#e9b872', 1.7, `M${p([x - 6.6, y - 3.6])}l9.4 4.7M${p([x - 2, y - 5.2])}l9 4.5M${p([x + 6.6, y - 3.6])}l-9.4 4.7M${p([x + 2, y - 5.2])}l-9 4.5`),
    // and a plate for each
    fill('#dccbb0', plates.map(([a, b]) => oval(a, b + 1, 7.4, 3.7)).join('')), fill('#fffbf2', plates.map(([a, b]) => oval(a, b, 7.4, 3.7)).join('')),
    stroke('#d9735f', 3.4, dots(some(0, [[-2, 0], [1.9, -0.6], [0.3, 1]]))), stroke('#8fa85a', 3, dots(some(1, [[-2.2, 0.2], [0.6, -0.9], [2, 0.8], [-0.2, 1]]))),
    stroke('#c98b4b', 3.6, dots(some(2, [[-1.8, 0.3], [2, 0]]))), fill('#f2c462', (([a, b]) => `M${p([a - 4, b + 0.4])}l7.4-2.8v3.8Z`)(plates[3])),
    seat([1.74, 0.1], '#f2c462', '#cc9c3c'), seat([0.05, 1.74], '#e8998a', '#c67768'),
  ].join('');
}

const JETTY = { wide: 0.44, long: 2.3, deck: 3 };
/** Where the lamp on the jetty stands: on the near post at its end. */
const lampAt = () => at(FAR + JETTY.long - 0.08, between(1, -1)[1] + JETTY.wide, JETTY.deck);

/** The jetty runs out from the land between two portals, a few steps down, with the boat at its right-hand side. */
function jetty() {
  const c = between(1, -1)[1], { wide, long, deck } = JETTY;
  const on = (out, across, down = deck) => at(FAR + out, c + across, down);
  const boards = [], legs = [], ends = [];
  for (let out = 0.22; out < long - 0.1; out += 0.25) boards.push(`M${p(on(out, -wide))}L${p(on(out, wide))}`);
  for (const out of [0.62, 1.42, long - 0.08]) for (const side of [-wide, wide]) {
    const [x, y] = on(out, side);
    legs.push(`M${p([x, y])}V${n(y + SEA - deck + (side < 0 ? -2 : 1))}`);
    if (side < 0 || out < 2) ends.push(`M${p([x, y])}v-4`);
  }
  const edge = d => shape([on(0, wide, deck), on(long, wide, deck), on(long, -wide, deck), on(long, -wide, deck + d), on(long, wide, deck + d), on(0, wide, deck + d)]);
  const post = lampAt();
  return [
    fill('#0b1220', shape([on(0, -wide, SEA + 2), on(0, wide, SEA + 2), on(long + 0.1, wide, SEA + 2), on(long + 0.1, -wide, SEA + 2)]), faint(0.28)),
    stroke('#4f3523', 2.6, legs.join('')),
    fill('#7a5230', edge(2.6)),
    fill('#bb9160', shape([on(0, -wide), on(0, wide), on(long, wide), on(long, -wide)])),
    stroke('#7a5230', 0.7, boards.join('')),
    stroke('#8c6238', 2.8, ends.join('')),
    // the light at its end
    stroke('#4f3523', 1.8, `M${p(post)}v-17`),
    fill('#ffd98c', oval(post[0], post[1] - 19, 11), faint(0.16)),
    fill('#ffdb92', `M${p([post[0] - 2.5, post[1] - 16])}v-5.6h5v5.6Z`),
    fill('#4f3523', `M${p([post[0] - 3.6, post[1] - 21.2])}l3.6-3.4 3.6 3.4Z`),
  ].join('');
}

function boat() {
  const c = between(1, -1)[1] + 1.18, mid = FAR + 1.72;
  const on = (out, across, down) => at(mid + out, c + across, SEA + down);
  const rim = (half, beam, down, way) => [on(half, 0, down), on(half * 0.45, way * beam, down), on(-half * 0.5, way * beam, down), on(-half, 0, down)];
  const curve = (q, start = 'M') => `${start}${p(q[0])}C${p(q[1])} ${p(q[2])} ${p(q[3])}`;
  const lens = (half, beam, down) => `${curve(rim(half, beam, down, 1))}${curve(rim(half, beam, down, -1).reverse(), 'L')}Z`;
  const bench = out => shape([on(out - 0.1, -0.3, -5.4), on(out - 0.1, 0.3, -5.4), on(out + 0.1, 0.3, -5.4), on(out + 0.1, -0.3, -5.4)]);
  return '<g class="bob" style="animation-duration:5s">' + [
    fill('#0b1220', lens(1, 0.66, 1.5), faint(0.3)),
    fill('{hull}', `${curve(rim(0.98, 0.58, -7, 1))}L${p(on(-0.7, 0, 0.5))}C${p(on(-0.35, 0.4, 0.5))} ${p(on(0.35, 0.4, 0.5))} ${p(on(0.76, 0, 0.5))}Z`),
    fill('#d6b07a', lens(0.98, 0.58, -7)),
    fill('#553720', lens(0.85, 0.46, -6.4)),
    fill('#b98d5b', bench(-0.35) + bench(0.28)),
  ].join('') + '</g>';
}

/** A small signpost on the gate's own tile: a stone arm up the lane to the stone portals, a wooden one down the lane to the wooden ones. */
function signpost() {
  const [x, y] = [157, 160];
  return `<g transform="translate(${x} ${y})">` + [
    fill('#000', oval(0, 0.3, 5, 2), faint(0.26)),
    stroke('#6f4727', 2.3, 'M0 0V-19'),
    fill('#c9c2b2', 'M-1.8-15.2 8.4-20.3 12.6-20.2 9.6-15.4-.6-10.3-1.8-10.2Z'),
    fill('#e3b87f', 'M1.8-9.6-8.2-4.6-11.4-.2-6.8.2 1.8-4.1Z'),
  ].join('') + '</g>';
}

// ---------------------------------------------------------------- the water
/**
 * All the way round the island, so far out from the foot of its cliff: further in the middle of an edge than at the near
 * corner, and least at the two ends (`tip`), where the sea itself is not much wider than the land.
 */
function shore(mid, corner, tip, seed) {
  const roll = dice(seed), out = [], k = 9, near = EDGE, far = FAR;
  const put = (r, c, or, oc, d) => out.push(at(r + or * d, c + oc * d, SEA));
  const legs = [[near, near, 0, 1, -1, 0], [near, far, 1, 0, 0, 1], [far, far, 0, -1, 1, 0], [far, near, -1, 0, 0, -1]];
  for (const [r, c, dr, dc, or, oc] of legs) for (let i = 0; i < k; i++) {
    // (round each corner, and then along the edge)
    if (!i) {
      put(r, c, Math.sign(r - 1), Math.sign(c - 1), r === c ? corner * 0.9 : tip);
      continue;
    }
    const t = i / k, d = corner + (mid - corner) * Math.sin(Math.PI * t) + roll(-0.1, 0.1);
    put(r + dr * t * (far - near), c + dc * t * (far - near), or, oc, d);
  }
  return soft(out, true);
}

/**
 * The sand at the foot of the cliff, so far out from it: narrow all the way round, and a beach in two places, one by
 * the party and a quiet one at the left-hand end.
 */
function sand(more, seed) {
  const roll = dice(seed), out = [], k = 22, hill = (t, mid, wide) => Math.exp(-(((t - mid) / wide) ** 2));
  const legs = [
    [EDGE, EDGE, 0, 1, -1, 0, () => 0.2],
    [EDGE, FAR, 1, 0, 0, 1, t => 0.26 + 0.62 * hill(t, 0.2, 0.1)],
    [FAR, FAR, 0, -1, 1, 0, t => 0.26 + 0.78 * hill(t, 0.87, 0.075)],
    [FAR, EDGE, -1, 0, 0, -1, () => 0.2],
  ];
  for (const [r, c, dr, dc, or, oc, wide] of legs) for (let i = 0; i < k; i++) {
    const t = i / k, d = wide(t) + more + roll(-0.045, 0.045);
    if (!i) {
      out.push(at(r + Math.sign(r - 1) * d * 0.9, c + Math.sign(c - 1) * d * 0.9, SEA));
      continue;
    }
    out.push(at(r + dr * t * (FAR - EDGE) + or * d, c + dc * t * (FAR - EDGE) + oc * d, SEA));
  }
  return soft(out, true);
}

/** What the sea has left on the sand: a bottle with a note in it, a starfish, shells, and somebody's ball. */
const BOTTLE = at(FAR + 0.56, 2.3, SEA), BALL = PARTY && at(3.5, FAR + 0.62, SEA);
function washedUp() {
  const star = ([x, y]) => shape(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + 0.2 + (i * Math.PI) / 5, w = i % 2 ? 1.9 : 4.8; return [x + Math.cos(a) * w, y + Math.sin(a) * w * 0.62]; }));
  const shell = ([x, y]) => `M${p([x - 2.6, y])}a2.6 2.4 0 0 1 5.2 0l-2.6 1.4Z`;
  const [x, y] = BOTTLE, stars = [at(FAR + 0.5, 1, SEA), ...(PARTY ? [at(5.3, FAR + 0.28, SEA)] : [])];
  const shells = [at(FAR + 0.3, 3.4, SEA), at(FAR + 0.84, 1.7, SEA), ...(PARTY ? [at(2.2, FAR + 0.34, SEA), at(4.6, FAR + 0.7, SEA)] : [])];
  const ball = BALL && [BALL[0], BALL[1] - 5];
  return [
    fill('#e08a76', stars.map(star).join(''), ' stroke="#e08a76" stroke-width="1.6" stroke-linejoin="round"'),
    fill('#f6ead6', shells.map(shell).join('')),
    `<g transform="translate(${n(x)} ${n(y - 2)}) rotate(-22)">` + fill('#000', oval(-1, 3.6, 9, 2), faint(0.2)) + fill('#7fb8a0', 'M-9.5-2.6Q-9.5-3.8-8-3.8H2.4Q4.6-3.8 6-1.8H9.4V1.8H6Q4.6 3.8 2.4 3.8H-8Q-9.5 3.8-9.5 2.6Z')
      + fill('#fbf0d8', 'M-7-1.7H2.6V1.9H-7Z') + stroke('#cfeadd', 1.2, 'M-7.4-2.6H1.6') + fill('#b98149', 'M9-1.5h3v3h-3Z') + '</g>',
    ball ? fill('#000', oval(ball[0] + 1, ball[1] + 5.4, 7.4, 2.8), faint(0.2)) + fill('#fffbf2', oval(ball[0], ball[1], 6.6)) + fill('#e8998a', `M${p([ball[0] - 2, ball[1] - 6.3])}Q${p([ball[0] - 5.4, ball[1]])} ${p([ball[0] - 1.6, ball[1] + 6.4])}Q${p([ball[0] + 2.2, ball[1]])} ${p([ball[0] - 2, ball[1] - 6.3])}Z`) + fill('#6fa6c4', `M${p([ball[0] + 2.4, ball[1] - 6.1])}A6.6 6.6 0 0 1 ${p([ball[0] + 2.6, ball[1] + 6])}Q${p([ball[0] + 5.2, ball[1]])} ${p([ball[0] + 2.4, ball[1] - 6.1])}Z`) : '',
  ].join('');
}

/** Stones and reeds in the shallows. They stand in front of the cliff, where no name board hangs: [x, y, what]. */
const SHALLOWS = [[-98, 266, 'reeds'], [229, 381, 'few'], [459, 266, 'reeds'], [-252, 190, 'stones'], [606, 192, 'stones']];
function shallows() {
  const roll = dice(91), dark = [], light = [], stems = [], heads = [], rings = [];
  const stone = (x, y, w) => {
    const h = w * 0.78;
    dark.push(`M${p([x - w, y])}C${p([x - w * 0.96, y - h * 1.25])} ${p([x + w * 0.9, y - h * 1.4])} ${p([x + w, y])}Q${p([x, y + w * 0.3])} ${p([x - w, y])}Z`);
    light.push(`M${p([x - w * 0.66, y - h * 0.5])}C${p([x - w * 0.5, y - h * 1.12])} ${p([x + w * 0.5, y - h * 1.22])} ${p([x + w * 0.66, y - h * 0.58])}C${p([x + w * 0.2, y - h * 0.84])} ${p([x - w * 0.3, y - h * 0.8])} ${p([x - w * 0.66, y - h * 0.5])}Z`);
    rings.push(`M${p([x - w - 3, y + 0.6])}q${n(w + 3)} ${n(w * 0.5 + 1)} ${n(2 * w + 6)} 0`);
  };
  const reed = (x, y, h, lean) => {
    stems.push(`M${p([x, y])}q${n(lean * 0.2)} ${n(-h * 0.6)} ${n(lean)} ${n(-h)}`);
    if (h > 14) heads.push(`M${p([x + lean, y - h])}l${n(lean * 0.12)}-4.4`);
  };
  for (const [x, y, what] of SHALLOWS) {
    if (what === 'stones') {
      stone(x, y, 7.5);
      stone(x + 11, y + 3.4, 4.2);
      stone(x - 9.5, y + 2.6, 3.4);
      continue;
    }
    for (const d of what === 'few' ? [-5, -1.5, 2, 5.5] : [-9, -5.5, -2, 1.5, 5, 8.5]) reed(x + d, y + roll(-1, 1.5), roll(11, what === 'few' ? 17 : 21), roll(-3, 3));
    stone(x + (what === 'few' ? 10 : 15), y + 2, what === 'few' ? 3.6 : 5);
    rings.push(`M${p([x - 12, y + 2.4])}q12 3.4 22 0`);
  }
  return [stroke('{foam}', 0.9, rings.join(''), faint(0.4)), stroke('{reed}', 1.3, stems.join('')), stroke('{cattail}', 2.6, heads.join('')), fill('{stone}', dark.join('')), fill('{stonetop}', light.join(''))].join('');
}

/** A slip of light on the water: thin, and thinner at its ends. */
const slip = (x, y, long, thick = 1.5) => `M${p([x, y])}q${n(long / 2)} ${n(-thick)} ${n(long)} 0q${n(-long / 2)} ${n(thick)} ${n(-long)} 0Z`;

/** The light in the portals (and of the lamp on the jetty), broken up on the water in front of them. */
function shining() {
  const roll = dice(41), near = [], far = [];
  const under = (x, y, k) => [[-7, 4, 15], [-12, 8, 9], [0, 8.6, 10], [-5.5, 12.6, 12], [2, 17, 7], [-7, 20.5, 6]].forEach(([dx, dy, long], i) => {
    (i < 3 ? near : far).push(slip(x + (dx + roll(-2, 2)) * k, y + dy * k, (long + roll(-2, 2)) * k, 1.7 * k));
  });
  for (const { x, y } of arches) under(x, y + 24 + SEA, 1);
  const lamp = lampAt();
  under(lamp[0], lamp[1] + SEA - 2, 0.7);
  return fill('#ffd590', near.join(''), faint(0.6)) + fill('#ffd590', far.join(''), faint(0.32));
}

/** Long low waves that lie still, and short glints on them that come and go. */
const WAVES = [[-150, 262], [-96, 306], [-40, 372], [-6, 398], [96, 410], [246, 418], [392, 372], [430, 330], [500, 292], [548, 250], [-214, 232], [-286, 176], [640, 190], [610, 232], [-232, 84], [-172, 34], [-110, 10], [520, 40], [586, 92], [344, -36], [20, -40]];
const GLINTS = [[-118, 290], [-14, 366], [262, 394], [374, 356], [484, 306], [-206, 60], [-20, -28], [560, 66]];
function waves() {
  const still = WAVES.map(([x, y], i) => { const w = 9 + (i % 3) * 3; return `M${p([x - w, y])}q${n(w / 2)}-2.4 ${w} 0t${w} 0`; });
  const glint = GLINTS.map(([x, y], i) => fill('{glint}', slip(x - 6, y, 13) + slip(x + 4, y + 3.6, 9) + slip(x - 9, y + 6.4, 7), ` class="tw" opacity=".6" style="animation-delay:-${n((i * 1.7) % 5)}s;animation-duration:5s"`));
  return stroke('{wave}', 1, still.join(''), faint(0.34)) + glint.join('');
}

/** What lies on the water depends on the island: lily pads, ice, fallen leaves or petals. (Nothing does in the desert.) */
const AFLOAT = [[112, 384], [128, 391], [103, 393], [256, 404], [268, 411], [196, 414], [-60, 318], [-44, 326], [-172, 262], [-158, 270], [398, 322], [414, 330], [408, 316], [536, 256], [522, 264]];
function afloat(kind) {
  const roll = dice(63), some = (k, of) => AFLOAT.filter((_, i) => i % of === k);
  if (kind === 'pads') {
    const pad = ([x, y], i) => { const w = 5.4 - (i % 3) * 1.1, h = w * 0.46; return `M${p([x, y])}L${p([x + w * 0.9, y - h * 0.42])}A${n(w)} ${n(h)} 0 1 1 ${p([x + w * 0.42, y - h * 0.9])}Z`; };
    return fill('{pad}', AFLOAT.map(pad).join('')) + stroke('{petal2}', 2.2, dots(some(1, 4).flatMap(([x, y]) => [[x - 1.3, y - 1.4], [x + 0.9, y - 1.6], [x - 0.2, y - 2.6]])));
  }
  if (kind === 'ice') {
    const floe = ([x, y], i, down) => { const w = 10 - (i % 3) * 2.6, h = w * 0.42; return shape([[x - w, y], [x - w * 0.4, y - h], [x + w * 0.5, y - h * 0.9], [x + w, y - h * 0.1], [x + w * 0.45, y + h * 0.9], [x - w * 0.5, y + h * 0.8]].map(([a, b]) => [a, b + down])); };
    return fill('#6f8fb0', AFLOAT.map((q, i) => floe(q, i, 2)).join('')) + fill('#bcd0e3', AFLOAT.map((q, i) => floe(q, i, 0)).join(''));
  }
  if (kind === 'leaves' || kind === 'petals') {
    const [long, thick] = kind === 'leaves' ? [5.4, 3.4] : [3, 3];
    const one = ([x, y]) => {
      const a = roll(-0.9, 0.9), [u, v] = [Math.cos(a) * long, Math.sin(a) * long * 0.5], [s, t] = [-Math.sin(a) * thick, Math.cos(a) * thick * 0.5];
      return `M${p([x, y])}q${p([u / 2 + s, v / 2 + t])} ${p([u, v])}q${p([-u / 2 - s, -v / 2 - t])} ${p([-u, -v])}Z`;
    };
    const lie = list => list.flatMap(([x, y]) => [[x, y], [x + roll(7, 12), y + roll(-4, 3)], [x - roll(7, 12), y + roll(-2, 5)]]).map(one).join('');
    return fill('{float}', lie(some(0, 2))) + fill('{float2}', lie(some(1, 2)));
  }
  return '';
}

/** Far away, where the sea ends: an islet with a chapel, one with a lighthouse, and a sail on its way home. */
function faraway() {
  const cypress = (x, y, h) => `M${p([x - h * 0.17, y])}q${n(-h * 0.05)} ${n(-h * 0.7)} ${n(h * 0.17)} ${n(-h)}q${n(h * 0.22)} ${n(h * 0.3)} ${n(h * 0.17)} ${n(h)}Z`;
  return [
    // the islet with the chapel
    fill('{far}', 'M-148-16C-138-27-126-40-110-41-98-42-92-34-82-32-68-29-58-22-50-15-76-9.5-120-9.5-148-16Z'),
    fill('{near}', `M-128-13.5C-120-22-112-27-102-27-90-27-76-20-66-13-84-9.5-110-9.5-128-13.5Z${cypress(-118, -19, 15)}${cypress(-112.5, -22, 12)}M-101-25v-8l5-4.4 5 4.4v8ZM-96.6-37v-2.4h-1.4v-1.2h1.4v-1.7h1.2v1.7h1.4v1.2h-1.4v2.4Z`),
    fill('#ffd98c', 'M-97.2-26v-3.6a1.2 1.2 0 0 1 2.4 0v3.6Z'),
    // the one with the lighthouse
    fill('{far}', 'M420-27C428-34 438-38 448-37.5 460-37 470-31 478-25 462-20.5 436-21 420-27Z'),
    fill('{near}', 'M445.2-36l1.3-18h5l1.3 18ZM445.8-54.6v-1.6h6.4v1.6ZM447-61l2-2.6 2 2.6Z'),
    fill('#ffd98c', oval(449, -58.6, 2)),
    fill('#ffe2a0', oval(449, -58.6, 9) + oval(449, -58.6, 15), ' class="pa-glow" opacity=".2" style="animation-duration:7s"'),
    fill('#ffd590', slip(-100, -6, 8) + slip(-97, -3, 5) + slip(444.5, -17, 9) + slip(447, -13.6, 5), faint(0.5)),
    // the sail
    `<g class="bob" style="animation-duration:7s">${fill('{far}', 'M-209 50Q-197 54-184 50L-187.5 54.6H-205.5Z')}${fill('#d9cfba', 'M-196 48V27C-189 32-186 40-185.6 48ZM-197.6 48V31C-202 36-204.6 42-205 48Z', faint(0.85))}${fill('#ffd98c', oval(-208.4, 47.2, 1.3))}</g>`,
    fill('#ffd590', slip(-213, 57, 9) + slip(-211, 60, 5), faint(0.5)),
  ].join('');
}

/** The whale sleeps by the games' side. She breathes out now and then (and looks up when she is tapped: see isleSea). */
function whale() {
  const [x, y] = [316, 388];
  return `<g transform="translate(${x} ${y})">` + [
    fill('{whale}', 'M-29 5C-31-7-22-16-8-16.4 5-16.8 12-9.5 19-6 22.6-4.2 24.6-7 25.4-11 21.6-12 17.6-14.6 16.8-19.4 21.6-20.2 26-18.4 27.6-15 29.6-18.6 34.2-20.8 39-19.6 38.2-14.8 34-12 30.2-11 29.6-4 26 3 20 5Z'),
    fill('{belly}', 'M-29 5C-29.6 1.6-29.4-1.4-28.6-4.2-22-1-15-1.6-9 2L-7 5Z'),
    stroke('{shine}', 1.6, 'M-19-11.6C-14-14-8-14.6-3-13.8'),
    stroke('#16263a', 1.1, 'M-20.4-5.6q1.8 1.9 3.6 0', ' id="whaleEye"'),
    stroke('#f0a3ad', 2.2, 'M-14.4-3.2h1.8', faint(0.8)),
    fill('{sea}', 'M-36 1.4Q-20 4 0 1.6 16-.4 34 1.8V12H-36Z'),
    stroke('{foam}', 1, 'M-37 2.2Q-22 5-6 2.6M4 1.8Q16-.2 31 2M-26 6.6h14M8 5.6h12', faint(0.6)),
    `<g transform="translate(-6 -17) scale(.42)"><path class="rise" style="animation-duration:9s" d="M-7 2C-9-4-5-10 0-14 5-10 9-4 7 2 4 5-4 5-7 2ZM-17-8C-18-12-15-15-12-17-9-15-8-11-9-8-11-6-15-6-17-8ZM11-14C10-18 12-21 15-23 18-21 19-17 18-14 16-12 13-12 11-14Z" fill="{foam}"/></g>`,
    '</g>',
  ].join('');
}

/** The page's own 34 stars, where they always were. Most of them are still now: on the island they are behind the land. */
function stars() {
  const all = Array.from({ length: 34 }, (_, i) => [(i * 97) % 360, (i * 53) % 100, i % 5 ? 1.6 : 2.8]), wink = i => i % 8 === 2;
  const still = wide => stroke('#e8e2cf', wide, dots(all.filter(([, , w], i) => w === wide && !wink(i))), faint(0.6));
  return still(1.6) + still(2.8) + all.filter((_, i) => wink(i)).map(([x, y, w], i) => fill('#e8e2cf', oval(x, y, w / 2), ` class="tw" opacity=".6" style="animation-delay:-${n((i * 1.3) % 5)}s;animation-duration:5s"`)).join('');
}

function sea() {
  const middle = at((SIZE - 1) / 2, (SIZE - 1) / 2, 22);
  return [
    fill('{sea}', oval(middle[0], middle[1], SIZE * 24 + 34, SIZE * 12 + 24)),
    faraway(),
    fill('{shoal}', shore(1.95, 0.95, 0.66, 31)), fill('{shallow}', shore(1.3, 0.72, 0.54, 47)),
    fill('{wet}', sand(0.17, 53)), stroke('{foam}', 1.5, sand(0.2, 53), ' stroke-dasharray="34 9 15 12 52 10"' + faint(0.6)), fill('{sand}', sand(0, 53)),
    washedUp(), waves(), shining(), '{afloat}', whale(),
  ].join('');
}

/** A few fireflies on the story's side. (In the snow they are stray flakes that catch the light.) */
const FLIES = [[-146, 82], [-16, 26], [122, -22], [300, 12]];
const fireflies = () => FLIES.map(([x, y], i) => fill('{fly}', oval(x, y, 1.3), ` class="pa-firefly" opacity=".6" style="animation-delay:-${n((i * 2.3) % 6)}s;animation-duration:${5 + (i % 3)}s"`)).join('');

/** Everything on the land, from the ground up. */
const land = () => lane() + picnic() + hedge() + growing() + lanterns() + shallows() + jetty() + boat() + signpost() + fireflies();

// ---------------------------------------------------------------- the colours
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

/** What each of the island's colours means for what grows on it. (The water's shades are mixed from its own sea.) */
const PAINT = {
  meadow: { lane: '#c8b08a', rim: '#3f633c', pebble: '#a8916b', grain: '#dcc8a0', tuft: '#78a368', hedge: '#2e5a3b', leaf: '#47794b', berry: '#efe3c4', cap: '#c9574a', stem: '#f3e6d0', petal: '#fff6e6', petal2: '#eb9db0', heart: '#f0c85c', hull: '#94503f', fly: '#e9f59a', cloth: '#d9735f', clothshade: '#c9b692', post: '#8a5f3c', beach: '#dcc494', afloat: 'pads' },
  desert: { lane: '#dfcca3', rim: '#a38b62', pebble: '#b8a27a', grain: '#efe2c4', tuft: '#93854f', hedge: '#6f7048', leaf: '#91905e', berry: '#e6a667', cap: '#b9714a', stem: '#f1e4c8', petal: '#f6e7c4', petal2: '#dd8160', heart: '#a8643a', hull: '#3f7a86', fly: '#ffe08a', cloth: '#3f8c8c', clothshade: '#c3a877', post: '#6f4727', beach: '#e6cd9c', afloat: '' },
  frost: { lane: '#cdbfa6', rim: '#a9b3bf', pebble: '#a99b83', grain: '#e6ddcb', tuft: '#8fa6bd', hedge: '#4c7280', leaf: '#f1f6fa', berry: '#cf5560', cap: '#7c9cc6', stem: '#f4f8fc', petal: '#8fb0e2', petal2: '#b6a2df', heart: '#f3d36b', hull: '#94503f', fly: '#ffffff', cloth: '#cf5560', clothshade: '#c3cfdc', post: '#8a5f3c', beach: '#e3e6e4', afloat: 'ice' },
  autumn: { lane: '#d6bb89', rim: '#8d632f', pebble: '#b3935e', grain: '#e9d5ad', tuft: '#dba758', hedge: '#86391f', leaf: '#bb5c2c', berry: '#f0b44c', cap: '#a8402a', stem: '#f2e2c6', petal: '#f8ead0', petal2: '#e0672f', heart: '#8a4a22', hull: '#3f6d72', fly: '#ffd27a', cloth: '#4f8c7a', clothshade: '#cbb083', post: '#5b3a22', beach: '#dcc198', afloat: 'leaves', float: '#b9602f', float2: '#c9953f', shore: '#9a93cf' },
  blossom: { lane: '#e6d3bd', rim: '#b27e91', pebble: '#c9ad98', grain: '#f6eadb', tuft: '#b5788d', hedge: '#8a4b6b', leaf: '#c67d9c', berry: '#ffe9f0', cap: '#8f6cb8', stem: '#fdf1ea', petal: '#fffaf5', petal2: '#f3d36b', heart: '#c9657f', hull: '#5b6fa8', fly: '#fff3c9', cloth: '#7c86d6', clothshade: '#cfb6b8', post: '#8a5f3c', beach: '#ead2c4', afloat: 'petals', float: '#d79db3', float2: '#ecccd8', shore: '#9fa9de' },
};
/** The sea the page has when the look doesn't say. */
const OWN_SEA = '#1b2c45';

function colours(look) {
  const water = LOOKS[look].sea || OWN_SEA, shore = PAINT[look].shore || '#82c8d0';
  return { ...PAINT[look], pad: mix(water, '#7fb27a', 0.6), sand: mix(water, PAINT[look].beach, 0.74), wet: mix(water, PAINT[look].beach, 0.46), sea: water, shoal: mix(water, shore, 0.11), shallow: mix(water, shore, 0.23), foam: mix(water, '#e6f4fa', 0.6), wave: mix(water, '#9fc3e0', 0.5), glint: mix(water, '#b9d7ee', 0.62), far: mix(water, '#8ea6cc', 0.16), near: mix(water, '#8ea6cc', 0.3), stone: mix(water, '#8f9bb0', 0.34), stonetop: mix(water, '#b9c4d6', 0.5), reed: mix(water, '#8fae6a', 0.62), cattail: mix(water, '#a8764a', 0.72), whale: mix(water, '#6fa6d6', 0.62), belly: mix(water, '#dcecf6', 0.72), shine: mix(water, '#a9d0ee', 0.72) };
}
const paint = (drawing, look) => {
  const c = colours(look);
  return drawing.replace('{afloat}', afloat(c.afloat)).replace(/\{(\w+)\}/g, (all, k) => {
    if (!c[k]) throw new Error(`long-way-home-scenery: no colour called ${k}`);
    return c[k];
  });
};

// ---------------------------------------------------------------- what there is to find
/**
 * Some of it has something to say, and a verse (King James, checked against the text). What is on the land speaks when
 * somebody walks up to it, once each time the island is opened; what is in the water speaks when it is tapped.
 * { at: [x, y], near: how close, say, verse, sea? }
 */
const FINDS = [
  { sea: true, id: 'whale', at: [314, 382], near: 36, say: 'She opens one eye, looks at you, and goes back to sleep.', verse: '\u201cAnd God created great whales\u2026\u201d Genesis 1:21' },
  { sea: true, at: [36, 358], near: 44, say: 'A boat, tied with a good knot. It can wait until morning.', verse: '\u201cFollow me, and I will make you fishers of men.\u201d Matthew 4:19' },
  { sea: true, at: BOTTLE, near: 22, say: 'A bottle, with a note in it. It is for whoever finds it.', verse: '\u201c\u2026when I awake, I am still with thee.\u201d Psalm 139:18' },
  ...(BALL ? [{ sea: true, at: BALL, near: 15, say: 'Somebody left their ball. It is full of sand, and so are their sandals.', verse: '' }] : []),
  { sea: true, at: [449, -44], near: 26, say: 'Far out there, somebody has left a light on.', verse: '\u201cThy word is a lamp unto my feet, and a light unto my path.\u201d Psalm 119:105' },
  { sea: true, at: [-104, -26], near: 38, say: 'A tiny chapel at the end of the sea. Its window is never dark.', verse: '\u201cEven there shall thy hand lead me, and thy right hand shall hold me.\u201d Psalm 139:10' },
  { sea: true, at: [-195, 42], near: 22, say: 'One small sail, on its way home.', verse: '\u201c\u2026so he bringeth them unto their desired haven.\u201d Psalm 107:30' },
  ...(PARTY ? [{ at: at(...PARTY), near: 54, say: 'A picnic, and a cushion for everybody. Bring your friends.', verse: '\u201cBehold, how good and how pleasant it is for brethren to dwell together in unity!\u201d Psalm 133:1' }] : []),
  { at: [157, 160], near: 34, say: 'One arm says stories, the other says games. Neither is in a hurry.', verse: '\u201c\u2026ask for the old paths, where is the good way, and walk therein\u2026\u201d Jeremiah 6:16' },
  { at: [-56, 62], near: 46, say: 'Mushrooms. They were not here yesterday.', verse: '\u201cConsider the lilies of the field, how they grow\u2026\u201d Matthew 6:28' },
  { at: [180, -44], near: 26, say: 'You can see a lot of stars from up here.', verse: '\u201cHe telleth the number of the stars; he calleth them all by their names.\u201d Psalm 147:4' },
];

// ---------------------------------------------------------------- the page's side of it
/** Everything the page is told: the drawings, and for each of the island's colours what every {name} in them means. */
function scene() {
  const wear = Object.fromEntries(Object.keys(LOOKS).map(look => [look, { ...colours(look), afloat: paint(afloat(PAINT[look].afloat), look) }]));
  return { land: land(), sea: sea(), stars: stars(), wear };
}

const runtime = () => `/* ---- the island's scenery (made by scripts/long-way-home-scenery.js) ---- */
const ISLE_SCENE=${JSON.stringify(scene())};
/* A part of it ('land', 'sea', 'stars') in the island's colour. */
const isleScene=part=>{const w=ISLE_SCENE.wear[SAVE.look]||ISLE_SCENE.wear.meadow;return ISLE_SCENE[part].replace(/\\{(\\w+)\\}/g,(_,k)=>w[k])};
/* Things with something to say: [x, y, how close, the words, a verse, is it in the water, its name]. */
const ISLE_FINDS=${JSON.stringify(FINDS.map(f => [...f.at.map(Math.round), f.near, f.say, f.verse, f.sea ? 1 : 0, f.id || '']))},ISLE_FOUND=new Set();
/* The pal has walked up to one: it speaks once, and not again until the island is opened afresh. */
function isleWalked(r,c){if(!WORLD.look||MODE!='hub')return;const q=pos(r,c),f=ISLE_FINDS.find(f=>!f[5]&&!ISLE_FOUND.has(f)&&Math.hypot(q.x-f[0],2*(q.y-f[1]))<f[2]);if(f){ISLE_FOUND.add(f);say('Prayer Island',f[3],f[4])}}
/* A tap on the water: a ring where the finger was on something, and what it has to say. (A little wider when it is far away.) */
function isleSea(e){if(!WORLD.look||MODE!='hub'||DECO.on)return;
const b=$('board').getBoundingClientRect(),T=window.__lwhTurn,u=360/((T?b.height:b.width)||360);
const x=CAM.x+((T?e.clientY-b.top:e.clientX-b.left)*u-180)/CAM.z,y=CAM.y+((T?b.right-e.clientX:e.clientY-b.top)*u-(window.__lwhE||0)-150)/CAM.z;
let f=null,near=1;ISLE_FINDS.forEach(g=>{const d=Math.hypot(x-g[0],1.4*(y-g[1]))/Math.max(g[2],13/CAM.z);if(g[5]&&d<near){near=d;f=g}});if(!f)return;
SFX.select();say('Prayer Island',f[3],f[4]);
const w=$('world');if(!RM&&w){w.insertAdjacentHTML('beforeend','<ellipse class="puff" cx="'+f[0]+'" cy="'+(f[1]+5)+'" rx="22" ry="10" fill="none" stroke="#dfeefa" stroke-width="1.4" style="pointer-events:none"/>');const n=w.lastElementChild;setTimeout(()=>n&&n.remove(),900)}
if(f[6]=='whale'){const i=$('whaleEye');if(i){i.setAttribute('d','M-18.6-5.4h.01');i.setAttribute('stroke-width',3.6);setTimeout(()=>{i.setAttribute('d','M-20.4-5.6q1.8 1.9 3.6 0');i.setAttribute('stroke-width',1.1)},1600)}}}
`;

/** Puts the scenery on the island. It goes after islandGames(swap), whose ground it lies on. */
function islandScenery(swap) {
  swap('function drawSky(){', `${runtime()}function drawSky(){`, "the island's scenery");
  // on the land: with the ground, which is drawn once and kept
  swap('LAND.s=isleJoin(s,g);', "LAND.s=isleJoin(s,g)+(w.look?isleScene('land'):'');", 'the scenery on the land');
  // round it: in place of the ripples, the dashes and the forty glints (and of the lights and fireflies on the glass,
  // which are all that the page draws after this)
  swap("$('sea').innerHTML=s;camApply();", "$('sea').innerHTML=WORLD.look?isleScene('sea'):s;camApply();\nif(WORLD.look){$('atmo').innerHTML='';return}", 'the scenery in the water');
  swap('if(k.stars)for(let i=0;i<34;i++)s+=', "if(k.stars&&WORLD.look)s+=isleScene('stars');else if(k.stars)for(let i=0;i<34;i++)s+=", 'the stars over the island');
  // (three clouds so thin that nobody has seen them move, each with the whole width of the sky to paint again)
  swap('s+=`<g class="cloud" style="animation-delay:${-i*11}s"', 's+=`<g${WORLD.look?\'\':` class="cloud" style="animation-delay:${-i*11}s"`}', 'the clouds over the island');
  // something to find
  swap('const t=isleAt(e);if(!t)return;', 'const t=isleAt(e);if(!t){isleSea(e);return}', 'a tap on the water');
  swap('if(s)return;\ntapFx(r,c);walk(pathTo(r,c))});', 'if(s)return;\ntapFx(r,c);walk(pathTo(r,c),()=>isleWalked(r,c))});', 'where a walk ends');
}

module.exports = { islandScenery, FINDS, LOOKS, land, sea, stars, paint, at };
