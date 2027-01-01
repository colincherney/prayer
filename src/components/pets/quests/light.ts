// The Quests page is one long painted road, and this is the light it lies in: morning, day, evening and night, once for
// the light looks (cream and its friends) and once for the dark ones (navy and the prayer rooms), which stay dark all
// day long and only change their colour.
// Everything is painted from two boxes of colours (the ones Crossroads has: design/ART-DIRECTION.md), and then the hour
// falls over all of it, so that a tree, a wall and the road always stand in the same light.
// Plain TypeScript with no React: the tests run it as it is.

export type Part = 'morning' | 'day' | 'evening' | 'night';

/** Which light an hour has (0 to 24). */
export function partOf(hour: number): Part {
  if (hour < 5 || hour >= 20.5) return 'night';
  if (hour < 10.5) return 'morning';
  return hour < 17 ? 'day' : 'evening';
}

/* ------------------------------ colours ------------------------------ */

const split = (hex: string): number[] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const join = (rgb: readonly number[]): string => `#${rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
/** From one colour toward another. */
export function mix(from: string, to: string, by: number): string {
  const [a, b] = [split(from), split(to)];
  return join(a.map((v, i) => v + (b[i] - v) * by));
}
/** A colour seen in coloured light. */
function under(color: string, light: string): string {
  const [a, b] = [split(color), split(light)];
  return join(a.map((v, i) => (v * b[i]) / 255));
}

const DAY = {
  hillFar: '#CBD3B2',
  hill: '#B9C7A0',
  // one after the other down the page, so that each place has a field of its own
  fields: ['#CDD7AD', '#C2CE9A', '#B8C78C', '#C0CD97', '#B4C488', '#BECB94', '#B2C286', '#A9BC7B'],
  tuft: '#8CA364',
  road: '#EBD8AF',
  roadEdge: '#CDB27E',
  roadLight: '#F5E8CA',
  leafLight: '#A3B17E',
  leaf: '#8AA860',
  leafDark: '#76944F',
  olive: '#A3B17E',
  oliveDark: '#8C9B68',
  trunk: '#8A6242',
  trunkDark: '#6E4A2D',
  wool: '#FDF9EF',
  woolShade: '#E8DEC8',
  face: '#4E4038',
  stone: '#D6CDBB',
  stoneDark: '#BBB09B',
  stoneLight: '#E6DFD0',
  water: '#9CC7CF',
  waterDeep: '#82BDC8',
  waterLight: '#C9E3E3',
  wall: '#F6EBD6',
  wallDark: '#E0D0B3',
  clay: '#D98A66',
  clayDark: '#C06F4E',
  cloth: '#D9735F',
  clothDark: '#BE5A48',
  paper: '#FFFBF2',
  paperDark: '#EBDFC6',
  post: '#B48555',
  postDark: '#96693F',
  wood: '#E6C597',
  woodEdge: '#C79D68',
  woodGrain: '#D5B07D',
  nail: '#8A6A45',
  woodDark: '#B98149',
  woodDarker: '#9C6B3A',
  iron: '#5B4A3E',
  ironLight: '#7C6855',
  hole: '#5B4130',
  bread: '#E0A85C',
  breadDark: '#C4863F',
  breadLight: '#F2C98A',
};
export type Colours = typeof DAY;

const NIGHT: Colours = {
  hillFar: '#1E3050',
  hill: '#233A57',
  fields: ['#2A4A63', '#27465A', '#234156', '#284960', '#22405A', '#264559', '#213E54', '#1C374B'],
  tuft: '#3D6670',
  road: '#B8AB8C',
  roadEdge: '#85795F',
  roadLight: '#CBBF9F',
  leafLight: '#4C7272',
  leaf: '#3B6A63',
  leafDark: '#2F5855',
  olive: '#4C7272',
  oliveDark: '#3D6063',
  trunk: '#574236',
  trunkDark: '#3F2E26',
  wool: '#E9E3D6',
  woolShade: '#C2BBB0',
  face: '#2A2530',
  stone: '#7F8698',
  stoneDark: '#646B80',
  stoneLight: '#98A0B2',
  water: '#3F7391',
  waterDeep: '#2F5F7C',
  waterLight: '#6C9DB3',
  wall: '#C9BEA8',
  wallDark: '#A1977F',
  clay: '#A9644C',
  clayDark: '#874A39',
  cloth: '#B05C4E',
  clothDark: '#8C4639',
  paper: '#FBF1DC',
  paperDark: '#D8C9A8',
  post: '#7D5B3C',
  postDark: '#61452C',
  wood: '#C9A273',
  woodEdge: '#9A7447',
  woodGrain: '#B58D5E',
  nail: '#6B4F31',
  woodDark: '#8A6038',
  woodDarker: '#6B4828',
  iron: '#3A302E',
  ironLight: '#5D4E48',
  hole: '#2E211A',
  bread: '#B98449',
  breadDark: '#946435',
  breadLight: '#D3A66B',
};

/* ------------------------------ the hour ------------------------------ */

type Hour = {
  /** The sky: at the top, a good two thirds of the way down (SKY_MIDDLE), and behind the hills. */
  sky: readonly [string, string, string];
  /** The sun, or the moon, and where it stands: across the page (0 to 1) and down the sky (0 to 1). */
  sun: string;
  at: readonly [number, number];
  moon?: boolean;
  /** How bright the stars are. */
  stars?: number;
  cloud: string;
  /** What the light does to every colour on the ground. */
  through?: string;
  toward?: readonly [string, number];
  /** The same for the boards: a good deal less, as they have to be read. */
  wooden?: readonly [string, number];
  shadow: string;
  /** Which way shadows fall, and how long they are. */
  slant: number;
  /** How much a lantern does: little by day, everything by night. */
  glow: number;
};

export const SKY_MIDDLE = 0.7;

const LIGHT: Record<Part, Hour> = {
  morning: { sky: ['#F3CDB8', '#F9DFC4', '#FDF0DC'], sun: '#FBD08F', at: [0.47, 0.8], cloud: '#FFF4E8', toward: ['#F8DFC6', 0.14], wooden: ['#FFE9D2', 0.1], shadow: 'rgba(90,74,60,0.15)', slant: -1, glow: 0.5 },
  day: { sky: ['#F6E3C0', '#F9E9CC', '#FBEFD6'], sun: '#F6C97A', at: [0.84, 0.2], cloud: '#FFFAEE', shadow: 'rgba(60,50,25,0.16)', slant: 0.2, glow: 0.42 },
  evening: { sky: ['#DE9C8C', '#F0BB95', '#FADCB0'], sun: '#F5A662', at: [0.47, 0.84], cloud: '#F8CDA9', through: '#FFF0DE', toward: ['#E8967A', 0.13], wooden: ['#EBA673', 0.1], shadow: 'rgba(84,44,54,0.2)', slant: -1.3, glow: 0.7 },
  night: { sky: ['#2F4066', '#465B80', '#64798F'], sun: '#FBEFC9', at: [0.84, 0.2], moon: true, stars: 0.9, cloud: '#64799A', through: '#92A6C0', toward: ['#2A4564', 0.45], wooden: ['#7E7480', 0.2], shadow: 'rgba(14,22,40,0.26)', slant: 0.2, glow: 0.95 },
};

const DARK: Record<Part, Hour> = {
  morning: { sky: ['#28325F', '#574973', '#B07875'], sun: '#F4C79A', at: [0.47, 0.8], stars: 0.35, cloud: '#6E5A80', toward: ['#8C6480', 0.17], wooden: ['#C58F7E', 0.1], shadow: 'rgba(0,0,0,0.22)', slant: -1, glow: 0.85 },
  day: { sky: ['#274673', '#375E85', '#5C869C'], sun: '#F6E2B4', at: [0.84, 0.2], cloud: '#5D83A0', toward: ['#6FA3A4', 0.2], shadow: 'rgba(0,0,0,0.2)', slant: 0.2, glow: 0.75 },
  evening: { sky: ['#2C2453', '#673D67', '#C2735B'], sun: '#F2A56B', at: [0.47, 0.84], stars: 0.5, cloud: '#7A4A6B', toward: ['#7A4560', 0.24], wooden: ['#C27A5C', 0.1], shadow: 'rgba(0,0,0,0.24)', slant: -1.3, glow: 0.95 },
  night: { sky: ['#141F3D', '#1B2A4E', '#2A3B66'], sun: '#F4E3B5', at: [0.84, 0.2], moon: true, stars: 1, cloud: '#2A3D66', shadow: 'rgba(0,0,0,0.26)', slant: 0.2, glow: 1 },
};

export type Light = Hour &
  Colours & {
    part: Part;
    /** The sky and the ground are dark: words on them are light ones, and so is the phone's own clock. */
    dark: boolean;
    /** How much the edge of a field catches the light. */
    lip: number;
    /** A stretch of the road that has been walked today, and the stitches on it. */
    litRoad: string;
    litEdge: string;
    litLight: string;
    trail: string;
    /** Lamplight: the flame, its heart, what it throws on the ground, and a window with somebody in. */
    flame: string;
    heart: string;
    warm: string;
    window: string;
    /** Words on the grass, and quieter ones. */
    ink: string;
    inkSoft: string;
    /** Words on wood. */
    words: string;
    /** Words on wood that can be tapped: the paint of the painted board, as dark as it has to be to be read there. */
    redWords: string;
    /** The painted board, its edge, and its words. */
    painted: string;
    paintedEdge: string;
    paintedWords: string;
    /** The slip of paper the pal speaks from. */
    slip: string;
    slipEdge: string;
    slipInk: string;
  };

/** What words stand on, or stands close to them: the hour only touches it lightly. */
const WOODEN = new Set<keyof Colours>(['wood', 'woodEdge', 'woodGrain', 'nail', 'post', 'postDark', 'paper', 'paperDark']);
/** What people made, and what is white, keeps a part of its own colour at any hour: a sheep is never blue, bread is never gray, and a road never looks like a river. */
const OWN: Partial<Record<keyof Colours, number>> = { road: 0.34, roadEdge: 0.3, roadLight: 0.34, wool: 0.45, woolShade: 0.4, wall: 0.42, wallDark: 0.36, stoneLight: 0.3, stone: 0.2, stoneDark: 0.2, clay: 0.4, clayDark: 0.36, cloth: 0.42, clothDark: 0.36, bread: 0.45, breadDark: 0.4, breadLight: 0.45, woodDark: 0.36, woodDarker: 0.3, trunk: 0.24, trunkDark: 0.2 };

/**
 * The light at an hour (0 to 24). `dark`: the app wears a dark look. `page`: the colour of the page, which the ground
 * leans toward a little in the dark looks, so that it belongs to the room somebody is in.
 */
export function lightAt(hour: number, dark: boolean, page?: string): Light {
  const part = partOf(hour);
  const h = (dark ? DARK : LIGHT)[part];
  const box = dark ? NIGHT : DAY;
  const room = dark && page && /^#[0-9a-f]{6}$/i.test(page) ? page : null;
  const fall = (c: string): string => {
    const lit = h.through ? under(c, h.through) : c;
    return h.toward ? mix(lit, h.toward[0], h.toward[1]) : lit;
  };
  const c = {} as Record<string, unknown>;
  for (const key of Object.keys(box) as (keyof Colours)[]) {
    const own = box[key];
    if (typeof own !== 'string') c[key] = own.map(f => (room ? mix(fall(f), room, 0.12) : fall(f)));
    else if (WOODEN.has(key)) c[key] = h.wooden ? mix(own, h.wooden[0], h.wooden[1]) : own;
    else c[key] = mix(fall(own), own, OWN[key] ?? 0);
  }
  const all = c as unknown as Colours;
  const low = dark || part === 'night';
  return {
    ...h,
    ...all,
    part,
    dark: low,
    lip: low ? 0.16 : 0.34,
    litRoad: mix(all.road, low ? '#F8CC84' : '#FFDF9E', dark ? 0.62 : low ? 0.8 : 0.55),
    litEdge: mix(all.roadEdge, low ? '#B97F42' : '#D89A4E', low ? 0.66 : 0.5),
    litLight: mix(all.roadLight, low ? '#FFE6AE' : '#FFF3CF', low ? 0.8 : 0.65),
    trail: low ? '#9A6A3C' : '#B9793F',
    flame: '#FFB84D',
    heart: '#FFF0B8',
    warm: '#FFC766',
    window: low || part === 'evening' ? '#FFCF6E' : all.hole,
    ink: low ? '#F8F1E0' : '#2C2A1C',
    inkSoft: dark ? '#DCE0DC' : low ? '#EEEDE2' : part === 'evening' ? '#3A3825' : '#46462E',
    words: dark ? '#22150A' : part === 'night' ? '#2A1A0C' : '#3A2616',
    redWords: dark ? '#6A220F' : part === 'night' ? '#742812' : '#8C3216',
    painted: low ? '#A9492F' : '#B14C2F',
    paintedEdge: low ? '#7C3220' : '#87371F',
    paintedWords: '#FFF6E6',
    slip: low ? '#F6EBD3' : '#FFFBF2',
    slipEdge: low ? '#CDBB96' : '#E3D3B9',
    slipInk: '#2E2318',
  };
}

/** The flowers at each place, one for every day of the week, in that place's own colour. */
export const FLOWERS = {
  prayer: { petal: '#F2C04E', shade: '#D99A2B', eye: '#FFF3CF' },
  scripture: { petal: '#FFFBF2', shade: '#DCD3BD', eye: '#F2C04E' },
  service: { petal: '#E0705C', shade: '#BE5342', eye: '#FFE3A8' },
  daily: { petal: '#8C93DD', shade: '#6C73BF', eye: '#FFE9B0' },
} as const;
