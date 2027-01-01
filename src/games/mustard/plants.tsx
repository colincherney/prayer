// Mustard Seed: what a seed grows into, drawn on a 64 by 64 board. Flat shapes, no outlines, like the rest of the app.
// Each stage stands on a hill of its own colour, so that the garden can be read at a glance even at 60 points.
// Everything here is drawn once and never changes: the tiles move, the drawings in them do not.

import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/** Gives each colour back as it is, or the same one for all of them (the soft shapes of what is not grown yet). */
export type Paint = (color: string) => string;
const own: Paint = color => color;

/** The colour of each stage's sky, of its hill, and of the tile's lower edge, which is the shade under the plant too. */
export const GROUND: readonly { face: string; hill: string; edge: string }[] = [
  { face: '#F3E6CB', hill: '#CBA377', edge: '#B58D60' },
  { face: '#EDAF84', hill: '#B9764A', edge: '#9F6038' },
  { face: '#E3F0BE', hill: '#AFCB74', edge: '#93B057' },
  { face: '#F8D768', hill: '#DBAE3A', edge: '#BF9328' },
  { face: '#A9DEC9', hill: '#6FB99B', edge: '#559F81' },
  { face: '#FBCBC0', hill: '#E39A88', edge: '#C97F6D' },
  { face: '#CDC0F3', hill: '#9F8EDB', edge: '#8472C2' },
  { face: '#B4DDF8', hill: '#79B5DF', edge: '#5C9AC6' },
  { face: '#F9B37E', hill: '#DB8A4E', edge: '#BF7138' },
  { face: '#7CA9E6', hill: '#4C7CC4', edge: '#3B67A8' },
  { face: '#FFDB6E', hill: '#86B552', edge: '#69973B' },
];

const STEM = '#6C9E3E';
const LEAF = '#83BC49';
const LEAF_LIGHT = '#A8D76C';
const LEAF_DARK = '#4F8739';
const BARK = '#8A5C3A';
const BARK_DARK = '#6B4429';
const BARK_LIGHT = '#B98A5E';
const SEED = '#DDA136';
const SEED_LIGHT = '#F9DF98';
const SEED_DARK = '#B67A20';
const PETAL = '#FFD63F';
const PETAL_HEART = '#E2921A';

const disc = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`;
/** Mustard flowers: four round petals in a cross. All of them in one shape, and their middles in another. */
function Flowers({ at, r = 3.4, p }: { at: readonly (readonly [number, number])[]; r?: number; p: Paint }) {
  const q = r * 0.56;
  const petals = at.map(([x, y]) => [[0, -q], [q, 0], [0, q], [-q, 0]].map(([dx, dy]) => disc(x + dx, y + dy, q)).join(' ')).join(' ');
  return (
    <>
      <Path d={petals} fill={p(PETAL)} />
      <Path d={at.map(([x, y]) => disc(x, y, r * 0.3)).join(' ')} fill={p(PETAL_HEART)} />
    </>
  );
}

type Coat = { coat: string; wing: string; breast: string };
/** A small bird looking right, in a box 18 wide and 11 high. */
function BirdBody({ coat, breast, p = own }: Coat & { p?: Paint }) {
  return (
    <>
      <Path d="M15 2.4 L17.8 3.5 L15.1 4.6 Z" fill={p('#F29A2E')} />
      <Path d="M1.2 8.4 L5.2 5.4 C6.4 3.4 8.2 3.4 9.4 2.8 C10 0.9 11.4 0.2 12.8 0.4 C14.7 0.7 15.7 2.2 15.4 4 C14.9 7.7 12.4 10.4 9 10.4 C6.9 10.4 5.4 9.7 4.4 8.6 L1.8 10.2 Z" fill={p(coat)} />
      <Path d="M15.2 4.8 C14.4 8.1 12.1 10.4 9 10.4 C7.9 10.4 7 10.2 6.2 9.8 C10.2 9.6 12.8 8 15.2 4.8 Z" fill={p(breast)} />
      <Circle cx={12.9} cy={3} r={0.85} fill={p('#2A2118')} />
    </>
  );
}
function BirdWing({ wing, p = own }: Coat & { p?: Paint }) {
  return <Path d="M5.6 6.6 C7.4 4.6 10.4 4.8 11.8 6.2 C10.6 8.8 7.8 9.4 5.2 8.4 Z" fill={p(wing)} />;
}
export const BIRD = { w: 18, h: 11, /** Where the wing is joined on. */ shoulder: 5.6 };
/** The birds of the last stage: where the corner of each one's box is, and how big it is. Negative: it looks left. */
export const BIRDS: readonly (Coat & { x: number; y: number; s: number })[] = [
  { x: 6.9, y: 16.6, s: 0.82, coat: '#4F86E0', wing: '#3565BE', breast: '#FFE9C8' },
  { x: 61.1, y: 19.2, s: -0.82, coat: '#F0705E', wing: '#C94A3C', breast: '#FFD9BD' },
  { x: 22.4, y: 1.4, s: 0.74, coat: '#FFFDF6', wing: '#DCE4EE', breast: '#FFFDF6' },
];
/** One of them by itself, at `k` points to a unit: its body, or only its wing. */
export function BirdPart({ bird, part, k }: { bird: Coat; part: 'body' | 'wing'; k: number }) {
  return (
    <Svg width={BIRD.w * k} height={BIRD.h * k} viewBox={`0 0 ${BIRD.w} ${BIRD.h}`}>
      {part === 'body' ? <BirdBody {...bird} /> : <BirdWing {...bird} />}
    </Svg>
  );
}

/** A nest with two open beaks in it. */
function Nest({ x, y, p }: { x: number; y: number; p: Paint }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Circle cx={4.9} cy={-0.6} r={2.5} fill={p('#FFE27A')} />
      <Circle cx={10.2} cy={-0.4} r={2.5} fill={p('#FFE27A')} />
      <Path d="M3.8 -2.6 L4.9 -5 L6 -2.6 Z M9.1 -2.4 L10.2 -4.8 L11.3 -2.4 Z" fill={p('#F29A2E')} />
      <Path d={[[4, -1.2], [5.8, -1.2], [9.3, -1], [11.1, -1]].map(([ex, ey]) => disc(ex, ey, 0.42)).join(' ')} fill={p('#2A2118')} />
      <Path d="M-0.4 0.2 Q7.5 2.6 15.4 0.2 C15 5.6 11.6 7.8 7.5 7.8 C3.4 7.8 0 5.6 -0.4 0.2 Z" fill={p('#A06C3C')} />
      <Path d="M1 3 Q7.5 5.4 14 3 M3 5.6 Q7.5 7.2 12 5.6" stroke={p('#D9A566')} strokeWidth={1} strokeLinecap="round" fill="none" />
    </G>
  );
}

/**
 * The plants by themselves, without the tile. They are drawn elsewhere in the app too (the shelf on the Me tab). What is
 * ground and not plant is painted in the stage's own GROUND colours (`edge` for the shade under it, `hill` for the soil
 * around a seed), so a `Paint` can leave it out. The birds of the last one are in `flock`.
 */
export const PLANTS: readonly ((p: Paint) => React.ReactNode)[] = [
  // a seed, resting in a hollow
  p => (
    <>
      <Ellipse cx={32} cy={49} rx={16} ry={5} fill={p(GROUND[0].edge)} />
      <Path d="M32 27 C38.8 27 43 32.4 43 38.6 C43 45.4 38.4 50 32 50 C25.6 50 21 45.4 21 38.6 C21 32.4 25.2 27 32 27 Z" fill={p(SEED)} />
      <Path d="M41 31.6 C42.3 33.6 43 36 43 38.6 C43 45.4 38.4 50 32 50 C28.4 50 25.3 48.5 23.4 46 C31.4 47.4 39.6 42 41 31.6 Z" fill={p(SEED_DARK)} opacity={0.55} />
      <Ellipse cx={27.6} cy={33.6} rx={3.6} ry={2.3} transform="rotate(-38 27.6 33.6)" fill={p(SEED_LIGHT)} />
      <Path d="M16 49 Q32 54.4 48 49 Q47 56.5 32 57 Q17 56.5 16 49 Z" fill={p(GROUND[0].hill)} />
    </>
  ),
  // the seed has opened, and wears its other half as a hat
  p => (
    <>
      <Ellipse cx={32} cy={49} rx={16} ry={5} fill={p(GROUND[1].edge)} />
      <Ellipse cx={32} cy={38.4} rx={10.4} ry={3} fill={p('#7F5114')} />
      <Path d="M31.6 45 C34 38.4 29.4 33.4 32.4 25" stroke={p('#DDEEAC')} strokeWidth={4.4} strokeLinecap="round" fill="none" />
      <Path d="M32.4 29.4 C28 31.4 22.6 30 20.4 25.6 C25 23.4 30.4 24.6 32.4 29.4 Z" fill={p('#9BCD5C')} />
      <Path d="M32.4 29.4 C33.4 24.6 38.4 22.4 43.8 23.6 C42.4 28.6 37.4 31.4 32.4 29.4 Z" fill={p('#B9DF80')} />
      <Path d="M21 38.4 L24.7 35.2 L28.3 39 L32 35.4 L35.7 39 L39.3 35.2 L43 38.4 C43 45.4 38.4 50 32 50 C25.6 50 21 45.4 21 38.4 Z" fill={p(SEED)} />
      <Path d="M43 38.4 C43 45.4 38.4 50 32 50 C28.4 50 25.3 48.5 23.4 46 C30.8 47.2 38 43.2 40.6 36.3 Z" fill={p(SEED_DARK)} opacity={0.55} />
      <G transform="rotate(15 33 19) translate(0 -1.6)">
        <Path d="M22.4 24 C22.2 16.6 26.8 11.6 33 11.6 C39.2 11.6 43.8 16.6 43.6 24 L40.1 21.2 L36.5 24.8 L33 21.4 L29.5 24.8 L25.9 21.2 Z" fill={p(SEED)} />
        <Path d="M38.9 13.3 C41.9 15.3 43.7 19.2 43.6 24 L40.1 21.2 L36.5 24.8 L34.8 23.1 C38 21 39.6 17.4 38.9 13.3 Z" fill={p(SEED_DARK)} opacity={0.55} />
        <Ellipse cx={28.4} cy={16.4} rx={2.9} ry={1.8} transform="rotate(-38 28.4 16.4)" fill={p(SEED_LIGHT)} />
      </G>
      <Path d="M16 49 Q32 54.4 48 49 Q47 56.5 32 57 Q17 56.5 16 49 Z" fill={p(GROUND[1].hill)} />
    </>
  ),
  // a sprout: the two round leaves that come first
  p => (
    <>
      <Ellipse cx={32} cy={50} rx={11} ry={3.4} fill={p(GROUND[2].edge)} />
      <Path d="M32 50 C30.6 44 33.4 38 32 31" stroke={p(STEM)} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M32 33 C23.5 35 14.6 30.4 13.4 20.6 C13.2 18.4 15 16.8 17.2 17.2 C26.6 18.8 32.2 24.4 32 33 Z" fill={p(LEAF)} />
      <Path d="M32 33 C31.8 23.8 37.2 17.2 46.6 14.8 C48.8 14.2 50.8 15.8 50.6 18.2 C49.8 28.4 41.2 34.6 32 33 Z" fill={p(LEAF_LIGHT)} />
      <Path d="M30.6 31.6 C27 27 23 23.6 18 21.4 M33.2 31.4 C36.6 26.6 40.6 22.4 46 19.4" stroke={p(LEAF_DARK)} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.45} />
    </>
  ),
  // a seedling
  p => (
    <>
      <Ellipse cx={32} cy={50} rx={11} ry={3.4} fill={p(GROUND[3].edge)} />
      <Path d="M32 50 C31.4 42 32.8 34 32 22" stroke={p(STEM)} strokeWidth={3.8} strokeLinecap="round" fill="none" />
      <Path d="M32 43.4 C26.4 45 20 42 18.6 36 C25 34.6 31 37.4 32 43.4 Z M32 43.4 C33 37.4 39 34.6 45.4 36 C44 42 37.6 45 32 43.4 Z" fill={p(LEAF_DARK)} />
      <Path d="M32 31.6 C22.6 32.4 13.4 26.4 12.4 15.8 C12.3 13.8 14 12.6 16 13.2 C25.8 16 31.6 22.2 32 31.6 Z" fill={p('#6DA843')} />
      <Path d="M32 31.6 C32.4 22.2 38.2 16 48 13.2 C50 12.6 51.7 13.8 51.6 15.8 C50.6 26.4 41.4 32.4 32 31.6 Z" fill={p(LEAF)} />
      <Path d="M32 26.4 C27.2 20.6 27.4 11.6 32 6 C36.6 11.6 36.8 20.6 32 26.4 Z" fill={p(LEAF_LIGHT)} />
      <Path d="M30.4 29.8 C27 25 22.6 20.8 17 17.6 M33.6 29.8 C37 25 41.4 20.8 47 17.6 M32 24 V12" stroke={p(LEAF_DARK)} strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.45} />
    </>
  ),
  // a leafy stem, with the first buds at its tip
  p => (
    <>
      <Ellipse cx={32} cy={50} rx={11} ry={3.4} fill={p(GROUND[4].edge)} />
      <Path d="M31.4 50 C34 40 29.6 28 32.2 10" stroke={p(STEM)} strokeWidth={3.6} strokeLinecap="round" fill="none" />
      <Path d="M32.2 45.4 C23.6 47.8 13.6 43.6 10.4 34 C20.8 32.2 29.8 36.2 32.2 45.4 Z M31.2 32 C23 33.2 14.6 28.6 12.6 19.4 C22 18.4 29.4 23 31.2 32 Z M31.8 18.6 C25.8 19 20.4 15.2 19.6 8.8 C26.4 8.4 31.2 12.2 31.8 18.6 Z" fill={p('#5E9C40')} />
      <Path d="M32.2 39.6 C34.6 30.4 43.6 26.4 54 28.4 C50.6 38 40.8 42.2 32.2 39.6 Z M31.2 26 C33.4 17.8 41.6 13.8 50.6 15.6 C47.8 24.4 39.4 28.4 31.2 26 Z" fill={p(LEAF)} />
      <Path d="M30.4 43.6 C26 40 20.6 37 14.4 35.6 M34 38.4 C38.6 34.4 44 31.4 50 30 M29.6 30.2 C26 26.4 21.6 23.2 16.2 21.2 M32.8 25 C36.8 21 41.6 18.2 47 17" stroke={p('#3E7431')} strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.4} />
      <Circle cx={29.4} cy={9.8} r={2.9} fill={p('#B9D75B')} />
      <Circle cx={35.4} cy={10} r={2.9} fill={p('#CFE06A')} />
      <Circle cx={32.4} cy={6.8} r={3.1} fill={p('#F6DC4C')} />
    </>
  ),
  // a little bush
  p => (
    <>
      <Ellipse cx={32} cy={50} rx={22} ry={3.6} fill={p(GROUND[5].edge)} />
      <Path d="M14 49.6 C6.4 48.6 5 38.8 11.4 35.6 C9.4 27 17 21.4 23 23.4 C25 15.4 36 13 41 19.4 C48.6 16.8 55 23 52.8 30.6 C59.4 33.4 59 47.4 50.2 49.6 C40 52 24 52 14 49.6 Z" fill={p('#63A145')} />
      <Path d="M14 49.6 C8.6 48.9 6.3 43.8 7.9 39.6 C12.6 45 22.4 46.4 29.4 42.6 C36.6 47 48.6 46 55.9 37.6 C57.6 42.4 55.8 48.2 50.2 49.6 C40 52 24 52 14 49.6 Z" fill={p('#447D36')} />
      <Path d="M14.6 32.6 C14 28.2 17.6 25 21.6 25.8 C23.2 26.1 24.2 27.2 24 28.2 C20.4 27.8 17.4 29.4 14.6 32.6 Z M26.4 23 C27.6 18.4 33.4 16.2 37.6 18.8 C38.9 19.6 39 21 38 21.6 C34 19.8 30 20.2 26.4 23 Z M43 22.6 C46.6 20.6 50.4 22.6 50.6 26.6 C50.7 27.8 49.8 28.5 48.9 28 C48 25.2 46 23.4 43 22.6 Z" fill={p('#9AD162')} />
      <Path d="M20 37.4 Q23.6 33.6 27.2 37.4 M31.4 31.4 Q35 27.6 38.6 31.4 M39.6 38.4 Q43.2 34.6 46.8 38.4" stroke={p('#9AD162')} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </>
  ),
  // the bush in flower
  p => (
    <>
      <Ellipse cx={32} cy={50.4} rx={25} ry={3.8} fill={p(GROUND[6].edge)} />
      <Path d="M12 50 C3.4 48.8 2.2 38 8.6 34.2 C5.2 25.4 12.2 18 19.4 19.6 C20.8 9.8 33.8 6.6 39.6 13.6 C48 10 56.4 17.2 54.4 25.6 C62 29.4 62 46.4 52.2 50 C41 52.8 23 52.8 12 50 Z" fill={p('#5A9A44')} />
      <Path d="M12 50 C5.8 49.1 3.4 43.3 5.1 38.3 C10.4 45 21.6 46.6 29.2 42 C37.6 47.2 51 46 58.9 35.6 C61 41.6 58.6 47.7 52.2 50 C41 52.8 23 52.8 12 50 Z" fill={p('#3E7635')} />
      <Flowers p={p} r={4.4} at={[[17.4, 27], [31.4, 16.4], [46.4, 20.6], [33.6, 31], [10.8, 39.4], [24.4, 41.8], [44.6, 39.4], [53.6, 31.6]]} />
      <Flowers p={p} r={3.1} at={[[25.4, 24.6], [39.6, 25.6], [34.6, 44.6], [19.4, 35], [53, 44.4]]} />
    </>
  ),
  // a sapling, tied to a stick
  p => (
    <>
      <Ellipse cx={33} cy={50} rx={13} ry={3.4} fill={p(GROUND[7].edge)} />
      <Rect x={22.4} y={20} width={3.2} height={31} rx={1.6} fill={p(BARK_LIGHT)} />
      <Path d="M33.4 50.4 C32.6 43 34.8 37 34 27" stroke={p(BARK)} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M23.6 38.4 Q29 41.4 34.4 37.8" stroke={p('#FFF6E0')} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M34 3.6 C44.4 3.6 50.2 12 49.6 20.4 C49 28.8 42.6 33.6 34 33.6 C25.4 33.6 19 28.8 18.4 20.4 C17.8 12 23.6 3.6 34 3.6 Z" fill={p('#72B044')} />
      <Path d="M49.6 19 C49.6 28.2 43 33.6 34 33.6 C26.8 33.6 21.2 30.2 19.2 24.4 C28 30.4 42.6 29.4 49.6 19 Z" fill={p(LEAF_DARK)} />
      <Path d="M22.4 15.4 C23.6 10 28.4 6.4 33.6 6.8 C34.8 6.9 35.2 8.4 34 8.8 C29.6 10 26 12 23.8 16 C23.3 16.9 22.2 16.4 22.4 15.4 Z" fill={p('#B5E07C')} />
      <Path d="M28.6 22.4 Q31.8 18.8 35 22.4 M37.4 15.6 Q40.4 12.2 43.4 15.6" stroke={p('#B5E07C')} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M44 51 C43.4 48.4 42.4 46.8 41 45.6 M44.6 51 C44.6 48 45 46 46 44.4 M45.4 51 C46 49 47 47.8 48.4 47" stroke={p('#5E9C40')} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </>
  ),
  // a young tree
  p => (
    <>
      <Ellipse cx={32} cy={50.6} rx={16} ry={3.6} fill={p(GROUND[8].edge)} />
      <Path d="M26.6 51.6 C29.6 46 29.4 39 28.4 31 H36 C35 39 35 46 37.8 51.6 Q32.2 49.8 26.6 51.6 Z" fill={p(BARK)} />
      <Path d="M33.2 31 H36 C35 39 35 46 37.8 51.6 Q35.8 50.9 33.6 50.7 C33.8 44 33.4 37 33.2 31 Z" fill={p(BARK_DARK)} />
      <Path d="M30.4 41 C27.6 37.6 24 35.6 20 34 M34 39.6 C36.8 36.4 40 34.8 44 33.4" stroke={p(BARK)} strokeWidth={2.8} strokeLinecap="round" fill="none" />
      <Path d="M14 36 C5.4 35.2 3.6 24.6 10.2 21 C8.6 12 17 6.6 24 9.6 C28.4 2.6 41 3 43.6 11 C52.4 8.6 59.4 17.6 55 24.8 C58.6 31.6 51.6 38.4 44.6 35.6 C38.6 40.6 27 40.4 22.4 35.6 C20 36.8 16.6 36.8 14 36 Z" fill={p('#5FA041')} />
      <Path d="M14 36 C7.4 35.4 4.8 29 7 24.4 C11.6 31.4 22 33 28.8 28.8 C36 34 49.6 32 55.8 23.4 C59 30.8 51.8 38.4 44.6 35.6 C38.6 40.6 27 40.4 22.4 35.6 C20 36.8 16.6 36.8 14 36 Z" fill={p('#427B34')} />
      <Path d="M13.4 18.4 C14 13.6 18.4 10.6 22.8 11.8 C24 12.2 24 13.6 22.8 13.8 C19.4 14.2 16.6 15.8 14.8 18.8 C14.3 19.6 13.3 19.3 13.4 18.4 Z M28.4 9.8 C31 6 36.6 5.2 40 8 C41 8.9 40.4 10.1 39.2 9.8 C35.8 9 32.8 9.4 29.8 10.8 C28.8 11.3 27.8 10.7 28.4 9.8 Z" fill={p('#9AD162')} />
      <Flowers p={p} r={3} at={[[19, 22.6], [29.6, 16.6], [41.4, 14.8], [49.8, 21.4], [13.4, 30.2], [37, 24.6], [25.6, 29.4], [46.6, 30], [34.6, 34.2]]} />
    </>
  ),
  // a great tree
  p => (
    <>
      <Ellipse cx={32} cy={51.4} rx={25} ry={4.2} fill={p(GROUND[9].edge)} />
      <Path d="M20.4 53.6 C27.4 50 27.4 41 25.8 31 H39 C37.4 41 37.6 50 44.4 53.6 C40.4 53 37.6 53.4 35.2 55.4 C32.8 53 28.6 52.6 20.4 53.6 Z" fill={p(BARK)} />
      <Path d="M34.2 31 H39 C37.4 41 37.6 50 44.4 53.6 C40.4 53 37.6 53.4 35.2 55.4 C34.8 47 35 39 34.2 31 Z" fill={p(BARK_DARK)} />
      <Path d="M29 41 C24.4 36.6 18.6 35 12.6 35 M36 40 C40.6 36 46 34.6 52 34.4" stroke={p(BARK)} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M48.2 36 V48.6 M55.2 36 V48.6" stroke={p('#F3E6CB')} strokeWidth={1.1} fill="none" />
      <Rect x={46.2} y={47.6} width={11} height={2.6} rx={1.2} fill={p('#E2B27C')} />
      <Path d="M9 38.4 C1 37.4 -0.4 27.6 4.8 23.8 C2 14.8 10 7.8 17.4 10 C21 1.8 33.6 0.4 38.4 6.4 C47 2.4 57 8.4 56.6 17 C63.6 20.6 64 33.4 55.6 37.4 C50.6 41 43.4 40.4 39.8 37 C34 41.4 25.4 41 21.6 37.4 C18 39.6 12.6 39.8 9 38.4 Z" fill={p('#4F9440')} />
      <Path d="M9 38.4 C2.8 37.6 0.6 31.6 2.3 27 C7.4 34.4 18.6 35 24.6 30 C32.4 36 42.6 34.8 47.4 28.6 C52.4 30 58 28 60.5 23.6 C62.6 29 60.8 35 55.6 37.4 C50.6 41 43.4 40.4 39.8 37 C34 41.4 25.4 41 21.6 37.4 C18 39.6 12.6 39.8 9 38.4 Z" fill={p('#356C31')} />
      <Path d="M7.6 20.4 C7.4 14.8 12 11.2 16.8 12 C18.2 12.3 18.2 13.9 16.8 14.2 C13 14.8 10.4 17 9.2 20.8 C8.8 21.9 7.6 21.6 7.6 20.4 Z M21.4 9.2 C24.2 4.6 31 3.4 35 6.4 C36.2 7.4 35.4 8.8 34 8.4 C30 7.4 26.2 8 23 10.2 C21.8 11 20.7 10.3 21.4 9.2 Z M42.6 8.4 C47.6 6 53.6 9 54.4 14.2 C54.6 15.6 53 16 52.3 14.8 C50.4 11.8 47.2 10.4 43.4 10.4 C41.9 10.4 41.3 9 42.6 8.4 Z" fill={p('#8CCB5B')} />
      <Path d="M14.4 24.6 Q18 20.6 21.6 24.6 M27.6 17.6 Q31.2 13.6 34.8 17.6 M34.4 26.8 Q38 22.8 41.6 26.8 M46 20.2 Q49.6 16.2 53.2 20.2" stroke={p('#8CCB5B')} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </>
  ),
  // a great tree with birds in its branches
  p => (
    <>
      <Ellipse cx={32} cy={51.8} rx={25} ry={4.2} fill={p(GROUND[10].edge)} />
      <Path d="M20.4 54 C27.4 50.4 27.4 42 25.8 32 H39 C37.4 42 37.6 50.4 44.4 54 C40.4 53.4 37.6 53.8 35.2 55.8 C32.8 53.4 28.6 53 20.4 54 Z" fill={p(BARK)} />
      <Path d="M34.2 32 H39 C37.4 42 37.6 50.4 44.4 54 C40.4 53.4 37.6 53.8 35.2 55.8 C34.8 47.4 35 40 34.2 32 Z" fill={p(BARK_DARK)} />
      <Path d="M29 42.6 C24.4 38 18.6 36.6 10.6 37 M36 41.6 C40.6 37.6 46 36.4 54 36.6" stroke={p(BARK)} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M9.6 39 C2.4 38.4 0.4 29.4 5.2 25.6 C2.8 17.6 10.2 11.4 17.2 13.4 C20.8 6.4 32.8 5.2 37.8 10.8 C45.8 7.2 55.8 12.4 55.8 20.2 C62.8 23.6 63.2 34.8 55 38.2 C50 41.4 43.4 41 39.8 38 C34 42 25.4 41.6 21.6 38.4 C18 40.4 13 40.2 9.6 39 Z" fill={p('#62AC46')} />
      <Path d="M9.6 39 C3.8 38.4 1.4 33 2.9 28.6 C8 35.6 18.8 36 24.6 31.4 C32.4 37 42.4 35.8 47.2 30 C52 31.4 57.4 29.6 60.1 25.4 C62 30.4 60 36.2 55 38.2 C50 41.4 43.4 41 39.8 38 C34 42 25.4 41.6 21.6 38.4 C18 40.4 13 40.2 9.6 39 Z" fill={p('#44862F')} />
      <Path d="M8 22.6 C7.8 17.6 12 14.4 16.4 15.2 C17.8 15.5 17.8 17 16.4 17.3 C12.8 17.8 10.4 19.8 9.4 23 C9 24.1 8 23.8 8 22.6 Z M21.2 12.8 C24 8.8 30.4 7.8 34.2 10.6 C35.4 11.5 34.6 12.9 33.2 12.5 C29.4 11.5 25.8 12 22.7 13.9 C21.5 14.6 20.5 13.9 21.2 12.8 Z" fill={p('#A5DD6B')} />
      <Flowers p={p} r={2.6} at={[[13.6, 29.6], [23.4, 20.4], [31.6, 16.8], [51.6, 31.6], [29, 34.6], [47.4, 15.8], [7.4, 33.4], [39.6, 36]]} />
      <Nest p={p} x={33.6} y={24.4} />
    </>
  ),
];

const CORNER = 15;
const HILL = `M0.3 49 Q32 42.4 63.7 49 A${CORNER} ${CORNER} 0 0 1 49 61 H${CORNER} A${CORNER} ${CORNER} 0 0 1 0.3 49 Z`;
const LAST = PLANTS.length - 1;

/** The birds of the last stage, each in its place. */
export const flock = (p: Paint) =>
  BIRDS.map(b => (
    <G key={b.coat} transform={`translate(${b.x} ${b.y}) scale(${b.s} ${Math.abs(b.s)})`}>
      <BirdBody {...b} p={p} />
      <BirdWing {...b} p={p} />
    </G>
  ));

const TILES = PLANTS.map((plant, stage) => (
  <G key={stage}>
    <Rect x={0} y={0} width={64} height={64} rx={CORNER} fill={GROUND[stage].edge} />
    <Rect x={0} y={0} width={64} height={61} rx={CORNER} fill={GROUND[stage].face} />
    {/* the last one has the morning behind it */}
    {stage === LAST ? <Circle cx={50.6} cy={12.4} r={8.6} fill="#FFF7D9" /> : null}
    <Path d={HILL} fill={GROUND[stage].hill} />
    {plant(own)}
  </G>
));
const FLOCK = <G>{flock(own)}</G>;

/** How round a tile's corners are, for one this big. */
export const cornerOf = (size: number) => (size * CORNER) / 64;

/** One plot's plant, with its ground and its sky. `birds` false leaves them out of the last one, to fly in by themselves. */
export const PlantTile = memo(function PlantTile({ stage, size, birds = true }: { stage: number; size: number; birds?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {TILES[stage]}
      {stage === LAST && birds ? FLOCK : null}
    </Svg>
  );
});

/** The same one before it has ever been grown: a soft shape to wonder about. */
export const PlantShape = memo(function PlantShape({ stage, size, color, face }: { stage: number; size: number; color: string; face: string }) {
  const soft = () => color;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x={0} y={0} width={64} height={64} rx={CORNER} fill={face} />
      {PLANTS[stage](soft)}
      {stage === LAST ? flock(soft) : null}
    </Svg>
  );
});
