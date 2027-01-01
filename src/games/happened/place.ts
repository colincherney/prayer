// Where everything goes on the page, for any phone: the stack of cards, your pal looking over the top of it, and how far
// down the painted street behind them reaches. The end of a round is laid out with the same sums, so that the street and
// the pal are where they were and only the card is new.
// Plain sums, like rules.ts, so that the tests can try every phone (tests/games-happened.test.cjs).

/** The foot of the page is this tall whether it holds the two answers or the Next button, so that nothing jumps. */
export const FOOT = 60;
/** The room under the top card for the edges of the two below it and their shadow. */
const UNDER = 34;
/** A card any shorter than this cannot hold what its back has to say. */
const LEAST = 236;
/**
 * A pal is drawn on a board 240 by 260, and this much of it shows above the cards: all but the ground it stands on,
 * which moves when the pal does.
 */
const TALL = 260 / 240;
const SHOWS = 0.8;
/** The street is painted on a board this wide. */
const BOARD = 390;
/** How far across the title goes, and how near the edge of the page the donkey in his doorway comes. */
const TITLE = 258;
const DONKEY = 80;

export type Phone = {
  W: number;
  H: number;
  /** What the clock and the home bar take. */
  top: number;
  bottom: number;
  /** How large the phone's own letters are set: 1 is ordinary. */
  big: number;
};

export type Place = {
  /** The cards. */
  w: number;
  h: number;
  left: number;
  /** The pal's size, or 0 where there is hardly room for a card (the smallest phone with its letters set large). */
  pal: number;
  /** How much of the pal shows above the cards. */
  peek: number;
  /** From the top of the table to the pal. */
  top: number;
  /** From the top of the page to the edge of the top card. */
  edge: number;
};

/** On a short phone the line under the title makes way for the cards. */
export const hasLine = (H: number): boolean => H >= 620;
/** The back button and the title, as GamePage in src/games/ui.tsx lays them out. */
export const headOf = ({ top, big }: Phone, line: boolean): number => top + 62 + 40 * Math.min(big, 1.3) + (line ? 2 + 22 * Math.min(big, 1.4) : 0);
const footOf = (phone: Phone): number => 10 + FOOT + phone.bottom + 12;

/** `room` is how tall the table turned out to be, once the page has been laid out. Before that it is worked out. */
export function layOut(phone: Phone, room = phone.H - headOf(phone, hasLine(phone.H)) - footOf(phone)): Place {
  const w = Math.min(phone.W - 40, 384);
  const spare = room - UNDER - LEAST;
  const pal = spare > 56 ? Math.round(Math.min(128, room * 0.25, spare)) : 0;
  const peek = Math.round(pal * TALL * SHOWS);
  const h = Math.round(Math.max(150, Math.min(w * 1.18, room - peek - UNDER)));
  const top = Math.round(Math.max(0, (room - peek - h - UNDER) / 2));
  return { w, h, left: (phone.W - w) / 2, pal, peek, top, edge: Math.round(phone.H - footOf(phone) - room + top + peek) };
}

/**
 * How the street is hung: where its top is on the page (`y`, in points), how tall it is, and how far down its rope of
 * lamps hangs (both in the painting's own measure). It reaches down far enough to melt into the page behind the top card.
 *
 * It keeps its place beside the title: the lamps over it, the market stalls just under the line below it, and the donkey
 * to the right. Where the title would run into him (a narrow phone, large letters), all but the lamps hangs lower, and he
 * looks out from under the title.
 */
export function hang(phone: Phone, edge: number): { y: number; height: number; rope: number } {
  const { W, top, big } = phone;
  const k = Math.max(1, W / BOARD);
  const meets = 20 + TITLE * Math.min(big, 1.3) > W - DONKEY * k;
  const down = meets ? headOf(phone, false) - 92 : top - 31;
  // (a taller street is drawn lower on its board, by half of what was added)
  const tall = Math.max(300 + (2 * down) / k, 2 * ((edge + 60 - down) / k - 150));
  const height = Math.round(Math.max(220, Math.min(380, tall)));
  const y = Math.round(down - ((height - 300) / 2) * k);
  // (the lamps end 99.5 down the board, and the title's letters begin 70 under the clock)
  return { y, height, rope: Math.round((top + 58 - y) / k - 99.5) };
}
