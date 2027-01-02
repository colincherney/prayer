// The colors of the Home page, worked out once from whatever room or theme is being worn. The ledge at the foot of the
// page is painted wood in the hue of the room's own accent, so every room gets one that belongs to it: walnut in lamplight,
// rosewood in the rose garden, green by the pond. No color in here is written for one room.

import { contrast, laidOver, readable } from '@/components/saint/contrast';
import type { PrayerRoomPalette } from '@/components/saint/prayerRoom';
import { mixColors, type Theme } from '@/components/saint/theme';

export type HomeLook = {
  statusBar: 'light-content' | 'dark-content';
  /** What is behind the words in the sky, and the words. */
  ground: string;
  ink: string;
  inkSoft: string;
  accent: string;
  /** The ledge: its front, its top with the light on it, the edge that catches the light, and its hollows. */
  wood: string;
  woodTop: string;
  woodEdge: string;
  woodDeep: string;
  /** The back of the shelf under the board. */
  woodBack: string;
  /** Words on the wood: in full, the names of the four doors, and what stands under those. */
  woodInk: string;
  woodName: string;
  woodSoft: string;
  /** The two name plates, and the paper of the letters on the ledge. */
  plate: string;
  plateShade: string;
  plateInk: string;
  plateSoft: string;
  /** The second of the two, on older paper, and the soft words on that. */
  plateTwo: string;
  plateTwoSoft: string;
  /** How much light a candle gives in here, 0 to 1: by day there is little to see of it. */
  glow: number;
  /** The wax seal on a letter. */
  wax: string;
};

const channels = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

function hueAndStrength(hex: string): [hue: number, strength: number] {
  const [r, g, b] = channels(hex);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = max - min;
  if (d === 0) return [30, 0];
  const turn = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [turn * 60, d / (1 - Math.abs(max + min - 1))];
}

function shade(hue: number, strength: number, light: number): string {
  const a = strength * Math.min(light, 1 - light);
  const at = (n: number) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${at(0)}${at(8)}${at(4)}`;
}

const IVORY = '#FBF3E4';
const golden = (hue: number) => hue > 32 && hue < 75;
/** Cream that reads on any of the woods. */
const CREAM = '#FBF4E6';

function make(from: { dark: boolean; ground: string; ink: string; inkSoft: string; accent: string; plate: string; plateInk: string; plateSoft: string; wax: string }): HomeLook {
  const [own, strength] = hueAndStrength(from.accent);
  // (gold is what most rooms have for an accent, and dark gold is olive: wood of that hue is taken to the red side of it)
  const hue = golden(own) ? 30 : own;
  // (painted in a cold color it is a paler paint, or it would look like plastic)
  const s = Math.min(hue > 165 && hue < 325 ? 0.27 : 0.42, strength * 0.6);
  // In a dark room the ledge is nearer to black; in a light one it is a lighter wood that does not weigh the page down.
  const l = from.dark ? 0.165 : 0.33;
  const wood = shade(hue, s, l);
  // (its hollows are a deep tone of the same wood and not black, or in a light room they would be a strip of another page)
  const woodDeep = shade(hue, s, l * (from.dark ? 0.62 : 0.72));
  const woodTop = shade(hue, s * 0.95, l + 0.13);
  const plateTwo = mixColors(from.plate, '#F0CF96', 0.22);
  // the sky behind the words, and the same with a pale cloud going by
  const sky = [from.ground, mixColors(from.ground, from.ink, 0.16)];
  return {
    statusBar: from.dark ? 'light-content' : 'dark-content',
    ground: from.ground,
    ink: from.ink,
    // (firmer than elsewhere: they stand on a picture)
    inkSoft: readable(mixColors(laidOver(from.inkSoft, from.ground), from.ink, 0.55), from.ink, sky),
    accent: readable(from.accent, from.ink, sky, 5),
    wood,
    woodTop,
    woodEdge: shade(hue, s * 0.9, l + 0.3),
    woodDeep,
    woodBack: mixColors(wood, woodDeep, 0.8),
    woodInk: CREAM,
    woodName: mixColors(CREAM, wood, 0.1),
    woodSoft: readable(mixColors(CREAM, wood, 0.3), CREAM, [woodDeep, mixColors(wood, woodTop, 0.6)]),
    plate: from.plate,
    plateShade: mixColors(from.plate, wood, 0.42),
    plateInk: from.plateInk,
    plateSoft: readable(from.plateSoft, from.plateInk, [from.plate], 5),
    plateTwo,
    plateTwoSoft: readable(from.plateSoft, from.plateInk, [plateTwo], 5),
    glow: from.dark ? 1 : 0.5,
    // (the red of sealing wax, where a room has only gold to offer)
    wax: golden(hueAndStrength(from.wax)[0]) ? shade(8, 0.5, 0.38) : from.wax,
  };
}

const ofRooms = new WeakMap<PrayerRoomPalette, HomeLook>();
export function lookOfRoom(p: PrayerRoomPalette): HomeLook {
  const known = ofRooms.get(p);
  if (known) return known;
  const made = make({
    dark: p.statusBar === 'light-content',
    ground: p.bg, ink: p.ink, inkSoft: p.inkSoft, accent: p.accent,
    // (the light cards let the room shine through; the plates are ivory, and do not)
    plate: laidOver(p.cardLight, IVORY), plateInk: p.cardLightInk, plateSoft: p.cardLightInkSoft,
    wax: p.cardLightPillInk,
  });
  ofRooms.set(p, made);
  return made;
}

const ofThemes = new WeakMap<Theme, HomeLook>();
export function lookOfTheme(t: Theme): HomeLook {
  const known = ofThemes.get(t);
  if (known) return known;
  // (the dark theme has no light paper of its own: its plates are the color of its words)
  const [plate, plateInk] = t.isDark ? [t.ink, t.bg] : [t.surface, t.ink];
  const made = make({
    dark: t.isDark,
    ground: t.bg, ink: t.ink, inkSoft: t.inkSoft, accent: t.accent,
    plate, plateInk, plateSoft: mixColors(plateInk, plate, 0.25),
    wax: contrast(t.accent, plate) >= 3 ? t.accent : mixColors(t.accent, plateInk, 0.45),
  });
  ofThemes.set(t, made);
  return made;
}
