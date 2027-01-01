// Takes a string of emoji apart into whole pictures. One picture can be many characters long: a skin tone after a hand, a
// quiet mark that says "in colour", several pictures glued into one (a woman and an ear of rice make a farmer), or two
// letters that make a flag. Cut in the wrong place, a farmer falls apart into a woman and some rice.
//
// Newer JavaScript has Intl.Segmenter for this, but the engine on the phone (Hermes) may not, so it is done by hand.
// No imports: the tests load this file on its own.

/** The glue between two pictures that are drawn as one. */
const GLUE = 0x200d;
/** The glue left hanging at the end of a picture, with nothing after it to hold on to. */
const LOOSE_GLUE = /\u200d+$/;

/** Gaps, and the marks that are not drawn at all: spaces, line ends, and half a character that lost its other half. */
const isGap = (c: number) => c <= 0x20 || c === 0xa0 || c === 0x200b || (c >= 0x2000 && c <= 0x200a) || c === 0x2028 || c === 0x2029 || c === 0x2060 || c === 0x3000 || c === 0xfeff || (c >= 0xd800 && c <= 0xdfff);

/** Something that belongs to the picture before it and is nothing by itself. */
const isMark = (c: number) =>
  (c >= 0xfe00 && c <= 0xfe0f) || // "in colour", or "in black and white"
  (c >= 0x20d0 && c <= 0x20ff) || // the box around a keycap, a ring, a "no entry" line
  (c >= 0x0300 && c <= 0x036f) || // accents
  (c >= 0xe0020 && c <= 0xe007f); // the hidden letters that spell England, Scotland and Wales

const isTone = (c: number) => c >= 0x1f3fb && c <= 0x1f3ff;
/** The letters that flags are spelled with. Two of them are one flag. */
const isFlagLetter = (c: number) => c >= 0x1f1e6 && c <= 0x1f1ff;

export function split(text: string): string[] {
  const out: string[] = [];
  // whether the last picture can still be added to, whether it ended in glue, and whether it is half a flag
  let open = false;
  let glued = false;
  let halfFlag = false;
  for (let i = 0; i < text.length; ) {
    const c = text.codePointAt(i)!;
    const ch = String.fromCodePoint(c);
    i += ch.length;
    if (isGap(c)) {
      open = glued = halfFlag = false;
      continue;
    }
    const onto: boolean = open && (glued || c === GLUE || isMark(c) || isTone(c) || (halfFlag && isFlagLetter(c)));
    // a mark with no picture to sit on is not a picture
    if (!onto && (c === GLUE || isMark(c))) continue;
    halfFlag = isFlagLetter(c) && !onto;
    if (onto) out[out.length - 1] += ch;
    else out.push(ch);
    glued = c === GLUE;
    open = true;
  }
  return out.map(p => p.replace(LOOSE_GLUE, ''));
}
