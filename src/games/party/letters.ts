// A word for each letter of a room's code, so that the code can be read out across a noisy room, or down the phone to a
// grandmother: "king, tent, Ruth, well". Said by themselves B, D, P and T all sound alike. They stand under their
// letters on the board, and under each letter as it is typed, like the chart on a schoolroom wall.
// Every one of them is in the Bible, known to a child, and short.
// Plain data, no imports.

/** (A code is never made with an X in it: no word begins with one.) */
export const SPOKEN: Readonly<Record<string, string>> = {
  B: 'bread',
  C: 'camel',
  D: 'dove',
  F: 'fish',
  G: 'goat',
  H: 'honey',
  J: 'Jonah',
  K: 'king',
  L: 'lamb',
  M: 'manna',
  N: 'Noah',
  P: 'Peter',
  R: 'Ruth',
  S: 'salt',
  T: 'tent',
  W: 'well',
  Z: 'Zion',
};
