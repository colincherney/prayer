// What sits on top of each game's portal on Prayer Island. The wooden arches are all alike, and a name can only be read
// from close by: with a little thing of its own on top, each of them is a different shape against the grass, and you know
// which game it is from the other side of the island.
//
//   const { doorTop } = require('./long-way-home-doors');
//   doorTop('manna')     { behind, above }: drawings for behind the arch and for in front of it ('' for a game without one)
//
// The arch stands on (0, 0). Its top is at -48 and it is 20 wide to either side (see stall in long-way-home-games.js).
// Flat shapes in two tones with the light from the upper left (design/ART-DIRECTION), and one shape for everything of one
// colour: all eleven together are about as much to draw as four of the design page's trees.

const round = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
const fill = (colour, d) => `<path d="${d}" fill="${colour}"/>`;
const line = (colour, wide, d) => `<path d="${d}" stroke="${colour}" stroke-width="${wide}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

const INK = '#2b2420', GOLD = '#f2c462', CREAM = '#fffbf2', SHADE = '#e3d3b9', CORAL = '#e8998a';

/** A cloud that lies on the arch, from left to right round the same way as round() goes. */
const cloud = (x, y) => round(x - 17, y + 3, 5) + round(x - 8, y - 0.5, 7) + round(x + 4.5, y - 2, 8.2) + round(x + 15.5, y + 2.4, 5.6) + `M${x - 17} ${y + 3}V${y + 8}H${x + 15.5}V${y + 3}Z`;
/** A bird, looking to the right (way 1) or to the left (way -1). */
const bird = way => ({
  body: round(way * -9.4, -51.2, 6.2, 4.8) + round(way * -4.9, -55.9, 3.5) + `M${way * -13} -53.6L${way * -21} -56.4L${way * -15} -48.6Z`,
  wing: round(way * -11, -50.9, 4.1, 2.9),
  beak: `M${way * -2} -56.8L${way * 0.7} -55.6L${way * -2} -54.5Z`,
  eye: round(way * -4.3, -56.5, 0.75),
});
const two = part => bird(1)[part] + bird(-1)[part];
/** The stripes of an awning: every second one of six, from `first` on. Each ends in a round edge. */
const stripes = first => [0, 2, 4].map(i => {
  const a = -25 + ((i + first) * 50) / 6, b = -17 + ((i + first) * 34) / 6;
  return `M${b.toFixed(1)} -53H${(b + 34 / 6).toFixed(1)}L${(a + 50 / 6).toFixed(1)} -39A4.17 4.4 0 0 1 ${a.toFixed(1)} -39Z`;
}).join('');

const DOORS = {
  // the morning's bread comes down out of a small cloud
  manna: {
    above: fill(SHADE, cloud(0.6, -49.6)) + fill(CREAM, cloud(0, -51.4)) + line(CREAM, 2.6, [[-24, -37], [-27.5, -25], [-23.5, -14], [23.5, -35], [27, -23], [23.5, -11]].map(([x, y]) => `M${x} ${y}h.01`).join('')),
  },
  // a pencil leans on it
  crossword: {
    above: line('#d39a36', 6, 'M-27 -4L-22.2 -43') + line(GOLD, 3.4, 'M-28 -4.2L-23.2 -43.2') + fill('#f0d5a4', 'M-25.3 -43.8L-20.6 -54L-19.1 -43.1Z') + fill(INK, 'M-21.7 -51.4L-20.6 -54.2L-20.2 -51.2Z'),
  },
  // a halo, and nobody under it yet
  whoami: { above: line('#d9a441', 3, 'M-12.5 -56.2a12.5 4 0 1 0 25 0a12.5 4 0 1 0 -25 0') + line('#fbe3a4', 1.2, 'M-12 -57.6a12.5 4 0 0 1 11 -3.2') },
  // the donkey listens over the top: one ear up, the other one not so sure
  happened: {
    behind: fill('#a39182', 'M-15 -40C-22 -50 -23.5 -60 -20 -68.5C-12.5 -65 -7 -55 -6 -43ZM6 -43C7 -53 10.5 -60 16.5 -63.5C23 -66 29.5 -61.5 30.5 -54.5C26.5 -54.8 23 -53.6 20.5 -50.5C18.8 -47 17 -43.5 15 -40Z')
      + fill('#edbcab', 'M-14.4 -43C-19 -51 -20.2 -58 -18.6 -64C-13.5 -60 -10 -52 -9 -44ZM9.6 -44C10.5 -51.5 13 -57 17 -59.6C18.6 -56.5 16.5 -49 13.2 -43Z')
      + fill('#5b4b42', 'M-7.5 -45C-8.5 -50.5 -5.5 -54.5 -1.8 -53C-1 -56.8 4.4 -57 4.6 -52.8C8 -53.6 9 -49 7 -45Z'),
  },
  // the face that everybody knows
  emoji: { above: fill('#d9a441', round(0.8, -54.6, 9.6)) + fill(GOLD, round(0, -55.4, 9.4)) + fill(INK, round(-3.3, -57, 1.25) + round(3.3, -57, 1.25)) + line(INK, 1.5, 'M-4.2 -53.2Q0 -49.4 4.2 -53.2') + line(CORAL, 2.4, 'M-6.3 -53.8h.01M6.3 -53.8h.01') },
  // a basket, and it is full
  baskets: {
    above: line('#8a5c2c', 2, 'M-9.5 -55A9.5 12.5 0 0 1 9.5 -55') + fill('#e9b872', round(-5, -57, 4.9, 4.3) + round(5.2, -56.8, 4.7, 4.1) + round(0.2, -59.2, 4.8, 4.3)) + fill('#a8743a', 'M-11.6 -56H11.6L9 -45.6H-9Z')
      + fill('#ddb27a', 'M-12.6 -57.4H12.6V-54.4H-12.6Z') + line('#ddb27a', 1.3, 'M-7.5 -51.4h3.4M-1 -51.4h3.4M5 -51.4h3M-4.6 -48.2h3.4M1.6 -48.2h3.4'),
  },
  // one of each, and then another one
  pairs: { above: fill('#ffffff', two('body')) + fill('#d5cbbb', two('wing')) + fill('#e8a24b', two('beak')) + fill(INK, two('eye')) },
  // a seed in the wood has started to grow
  mustard: {
    above: line('#5f7f3c', 2.2, 'M0 -46C.4 -51 .4 -55 1.4 -58.6M-19.4 -34C-22.5 -29 -22 -22 -20.6 -17M19.6 -36C22 -31 22.2 -25 20.8 -20')
      + fill('#8aa860', 'M.2 -50.4C-4 -60.5 -12.5 -63.4 -20.5 -60.6C-17.5 -52 -9 -47.6 .2 -50.4ZM1.2 -54.6C3.6 -65 11.5 -69.6 20 -68.4C18.6 -59.6 11 -53 1.2 -54.6ZM-21.6 -29C-27 -30.5 -29.5 -27 -29 -22.6C-25 -22.4 -22 -24.6 -21.6 -29ZM21.8 -29.6C27 -31.6 30 -28.4 29.8 -24C25.8 -23.4 22.6 -25.4 21.8 -29.6Z')
      + fill('#6c8b48', 'M.2 -50.4C-6 -53.2 -13 -57 -20.5 -60.6C-17.5 -52 -9 -47.6 .2 -50.4ZM1.2 -54.6C7 -58.6 13.4 -63.6 20 -68.4C18.6 -59.6 11 -53 1.2 -54.6Z') + line(GOLD, 3.2, 'M-20.4 -16h.01M20.6 -19h.01M1.6 -60h.01'),
  },
  // the ark's own roof, with somebody still up
  ark: {
    behind: fill('#8a5c2c', 'M-23 -36L0 -60.5L23 -36Z') + fill('#b98149', 'M-23 -36L0 -60.5V-36Z'),
    above: line('#b25a3d', 5.4, 'M0 -62L26.5 -36.5') + line('#dd8a6c', 5.4, 'M0 -62L-26.5 -36.5') + fill('#ffe2a0', round(0, -52.6, 2.9)),
  },
  // where there is food there is an awning
  potluck: { above: fill('#c2607e', stripes(0)) + fill(CREAM, stripes(1)) + line('#9c4763', 2.6, 'M-17.5 -53.4H17.5') },
  // this way, or that way
  crossroads: {
    above: line('#6f4727', 3.4, 'M0 -46V-69.5') + fill('#6d5391', 'M-11.5 -67.4H13L19.5 -62.4L13 -57.4H-11.5Z') + fill('#9c7fc4', 'M-11.5 -68.4H13L19.5 -63.8L13 -59.4H-11.5Z')
      + fill('#c79d68', 'M11 -56.6H-12.5L-19 -51.6L-12.5 -46.6H11Z') + fill('#f0d5a4', 'M11 -57.6H-12.5L-19 -53L-12.5 -48.6H11Z'),
  },
};

/** The little thing on top of a game's arch. */
const doorTop = id => ({ behind: '', above: '', ...DOORS[id] });

module.exports = { doorTop };
