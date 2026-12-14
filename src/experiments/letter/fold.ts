// Letter to heaven (flag letterShare): where the letter, its folds and the envelope sit while it is sealed, and when
// each thing happens. Nothing is drawn here.

export type Box = { x: number; y: number; w: number; h: number };

/** The envelope is this much as tall as it is wide, and its flap comes this far down it. */
export const ENV_RATIO = 0.62;
export const FLAP_REACH = 0.56;

export type Stage = {
  /** One third of the letter, before it shrinks. The letter folds along two lines this far apart. */
  panel: number;
  /** How much the letter shrinks on its way to the envelope. */
  scale: number;
  envW: number;
  envH: number;
  envLeft: number;
  envTop: number;
  flapH: number;
  /** The middle of the letter while it folds, above the envelope. */
  restX: number;
  restY: number;
  /** The middle of the folded letter once it is inside. */
  tuckY: number;
};

const GAP = 26;

/** Lays out the sealing for a letter of any length on a screen of any size. */
export function stageFor(screenW: number, screenH: number, safeTop: number, sheet: { w: number; h: number }): Stage {
  const envW = Math.min(sheet.w * 0.86, screenW - 48);
  const envH = envW * ENV_RATIO;
  const panel = sheet.h / 3;
  // Folded, the letter has to be narrower than the envelope and short enough to vanish inside it.
  const scale = Math.min((envW * 0.86) / sheet.w, (envH * 0.84) / panel);
  const folded = panel * scale;
  // The envelope sits a little under the middle of the screen, or lower if a long letter needs the room above it.
  const envTop = Math.max(screenH * 0.58 - envH / 2, safeTop + 12 + GAP + 2 * folded);
  return {
    panel,
    scale,
    envW,
    envH,
    envLeft: (screenW - envW) / 2,
    envTop,
    flapH: envH * FLAP_REACH,
    restX: screenW / 2,
    restY: envTop - GAP - folded / 2,
    tuckY: envTop + envH * 0.52,
  };
}

/**
 * When each thing happens, in milliseconds from the tap. Pairs are [start, how long].
 * The envelope only arrives once the bottom third is up, because until then the letter hangs over where it will be.
 */
export const FOLD = {
  arrive: 380,
  lower: [380, 400],
  envelope: [780, 280],
  upper: [740, 400],
  tuck: [1180, 420],
  flap: [1600, 340],
  seal: 1980,
  sealed: 2500,
  lift: 1000,
} as const;
