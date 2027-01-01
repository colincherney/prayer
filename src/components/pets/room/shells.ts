// What each of the places people own looks like as a room: the walls and the floor inside, what hour it is there, and
// where things may hang and stand. Plain data, no React: the rules and the tests read it. The pictures of the places
// themselves (the grove, the lake, the stars) are in outside.tsx, and the painting of the walls is in stage.tsx.
//
// All colours are daylight colours (tone.ts mixes the evening), except the walls of the places where it is always night.

import type { Lighting, SceneId } from '../nookData';

export type Floor = { kind: 'boards' | 'tiles' | 'stone'; face: string; line: string; /** Along the foot of the wall. */ far: string };
export type Wall = {
  kind: 'plaster' | 'stone' | 'boards' | 'logs';
  face: string;
  light: string;
  shade: string;
  /** The panelling along the foot of the wall and the lines in it, if there is any. */
  low?: string;
  lowLine?: string;
  /** Skirting board and rail. */
  trim: string;
};
export type Beam = 'oak' | 'walnut' | 'pale' | 'gold';
export type Inside = { wall: Wall; floor: Floor; beam: Beam };

type Place = Inside & {
  /** There is nothing to take down: this place is a building. */
  always?: true;
  /** Some places have an hour of their own, whatever the clock says. */
  hour?: Lighting;
};

const OAK: Floor = { kind: 'boards', face: '#D2A26A', line: '#BC8A55', far: '#C4935B' };
const WALNUT: Floor = { kind: 'boards', face: '#9C6E4C', line: '#835A3C', far: '#8F6444' };
const PINE: Floor = { kind: 'boards', face: '#DAB27F', line: '#C49A66', far: '#CEA571' };
const GREY: Floor = { kind: 'boards', face: '#C4B197', line: '#AB977D', far: '#B7A389' };
const PALE: Floor = { kind: 'boards', face: '#E6CFA3', line: '#D3B988', far: '#DCC496' };
const CLAY: Floor = { kind: 'tiles', face: '#CB8E68', line: '#E0B08E', far: '#BD805C' };
const wall = (face: string, light: string, shade: string, trim: string, low?: string, lowLine?: string): Wall => ({ kind: 'plaster', face, light, shade, trim, low, lowLine });

const WARM = wall('#F3E4CB', '#F8EDD9', '#E3CBA5', '#FBF1DF', '#E6D0AC', '#D8BE96');
const SAGE = wall('#DCE1C6', '#E6EAD5', '#C3CBA8', '#F4F3E3', '#C8D1AE', '#B4BF97');
const WATERY = wall('#D5E3E2', '#E3EDEB', '#B7CBCB', '#F6F4EA', '#BBCFD1', '#A5BDC0');

export const PLACES: Record<SceneId, Place> = {
  grove: { wall: WARM, floor: OAK, beam: 'oak' },
  meadow: { wall: SAGE, floor: OAK, beam: 'oak' },
  lilymeadow: { wall: SAGE, floor: PINE, beam: 'oak' },
  autumn: { wall: wall('#EBCBA8', '#F2D9BC', '#D3AA82', '#F5E3CB', '#D2A57D', '#BD8E67'), floor: WALNUT, beam: 'walnut' },
  desert: { wall: wall('#EFD9B4', '#F5E4C8', '#DABB8B', '#F8EBD2', '#E3C79D', '#D3B384'), floor: CLAY, beam: 'oak' },
  jordan: { wall: WATERY, floor: GREY, beam: 'oak' },
  galilee: { wall: WATERY, floor: PINE, beam: 'oak' },
  blossom: { wall: wall('#F1D3CB', '#F7E1DA', '#DDB5AB', '#FBF0E8', '#E4BFB6', '#D2A89E'), floor: OAK, beam: 'oak' },
  alpine: { wall: wall('#EFEEE8', '#F8F7F2', '#D3D3CC', '#D2A873', '#DDB98A', '#C9A271'), floor: PINE, beam: 'oak' },
  heaven: { wall: wall('#FBF3DF', '#FFFAEC', '#E8DCBE', '#FFFBF0', '#F1E3C0', '#E2D1A7'), floor: PALE, beam: 'gold' },
  night: { wall: wall('#818FB9', '#8E9AC1', '#6976A2', '#A5ADCC', '#6775A0', '#596792'), floor: WALNUT, beam: 'walnut', hour: 'night' },
  harvest: { wall: wall('#987D9C', '#A48AA7', '#806483', '#B6A0B8', '#7C607F', '#6C5270'), floor: WALNUT, beam: 'walnut', hour: 'night' },
  shepherds: { wall: wall('#AC8677', '#B69386', '#916C5D', '#C4AB9F', '#916A5A', '#7F594B'), floor: WALNUT, beam: 'walnut', hour: 'night' },
  aurora: { wall: wall('#74959E', '#82A1AA', '#5C7C86', '#9EB4BC', '#5C7C86', '#4E6E77'), floor: WALNUT, beam: 'walnut', hour: 'night' },
  northernlights: { wall: wall('#8792A9', '#949EB4', '#6E7A92', '#AEB5C7', '#6C7890', '#5E6A81'), floor: WALNUT, beam: 'walnut', hour: 'night' },
  lighthouse: { wall: { kind: 'boards', face: '#C2C6D1', light: '#CCCFD9', shade: '#A7B0BB', trim: '#D8D6DD' }, floor: GREY, beam: 'oak', hour: 'night' },
  easter: { wall: wall('#F6DDB4', '#FBE9CB', '#E0BF8B', '#FDF3DE', '#EACD9E', '#D9B883'), floor: OAK, beam: 'oak', hour: 'morning' },
  rooftop: { wall: wall('#E3A988', '#EBBB9E', '#C88967', '#F3D9C2', '#CC8B67', '#B87655'), floor: CLAY, beam: 'oak', hour: 'sunset' },
  oasis: { wall: wall('#EED0A8', '#F5DEBF', '#D6B080', '#F8E6CC', '#DFBA8D', '#CDA576'), floor: CLAY, beam: 'oak', hour: 'sunset' },
  chapel: { wall: { kind: 'stone', face: '#DDC59D', light: '#E7D4B2', shade: '#C2A67A', trim: '#EBDBBB' }, floor: { kind: 'stone', face: '#BFAE91', line: '#A59377', far: '#B09E81' }, beam: 'walnut', always: true },
  cathedral: { wall: { kind: 'stone', face: '#CBC6C0', light: '#D8D4CE', shade: '#ACA6A1', trim: '#DEDAD4' }, floor: { kind: 'stone', face: '#ABA5A0', line: '#938D88', far: '#9D9792' }, beam: 'walnut', always: true },
  advent: { wall: { kind: 'boards', face: '#6E866D', light: '#799079', shade: '#566F56', trim: '#A37042', low: '#885E42', lowLine: '#734D34' }, floor: WALNUT, beam: 'walnut', hour: 'night', always: true },
  rainy: { wall: wall('#AEB9C5', '#BBC5CF', '#8E9AA8', '#D0D7DD', '#8C99A8', '#7B8897'), floor: WALNUT, beam: 'walnut', always: true },
  cabin: { wall: { kind: 'logs', face: '#BE8D58', light: '#D0A26B', shade: '#96693C', trim: '#8A5C2C' }, floor: PINE, beam: 'walnut', always: true },
};

export const placeOf = (scene: SceneId): Place => PLACES[scene] ?? PLACES.grove;
/** Can its walls be taken down? */
export const canOpen = (scene: SceneId): boolean => !placeOf(scene).always;
/** Inside or outside, as it will really be: a chapel keeps its walls. */
export const wallsUp = (scene: SceneId, walls: boolean): boolean => walls || !canOpen(scene);
/** Is its window coloured glass? */
export const isGlazed = (scene: SceneId): boolean => placeOf(scene).wall.kind === 'stone';
/** The hour it is there: its own, or the real one. */
export const hourIn = (scene: SceneId, now: Lighting): Lighting => placeOf(scene).hour ?? now;

/** Where things may be, in room units (space.ts). The same inside and out: outside, a rail along the back holds the wall things. */
export type Area = { x0: number; x1: number; y0: number; y1: number };
export type Span = { x0: number; x1: number };
export type Shell = { walls: Area[]; beam: Span; floor: Span };
const SHELL: Shell = { walls: [{ x0: -492, x1: 492, y0: 0, y1: 600 }], beam: { x0: -478, x1: 478 }, floor: { x0: -494, x1: 494 } };
export function shellOf(_scene: SceneId, _walls: boolean): Shell {
  return SHELL;
}
