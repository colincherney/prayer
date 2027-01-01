// The places themselves: what you see through the window of the room, and all round you when its walls are down. One
// painting serves both: sky, what is far off, what is nearer, each on its own layer that slides at its own speed.
//
// Everything is measured in units of the stage: across from -400 to 400 (0 is the middle), down from the top of the
// picture. The land begins at about 300 and the floor of the room, or the ground outside, at 500. A window in its usual
// place shows -60 to 250 across and 155 to 385 down, so that is where the thing you came for stands: at about 100.
//
// Shapes are painted in daylight, and the hour is mixed into every colour (layers.tsx), except in the places that have an
// hour of their own: those are painted as they look then.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { stream } from '@/games/day';
import { put, spot } from '@/games/scenes/brush';
import { masses } from '@/games/scenes/foliage';

import type { Lighting, SceneId } from '../nookData';
import { B, Band, Put, S } from './layers';
import {
  Block, blooms, CAMEL, Cloud, Clouds, Cypress, Dove, Fir, Fireflies, glints, GREENS, Hills, House, Lights, Lily, LitHouse, Moon, Palm, Raining, Reeds,
  Ribbons, Sheep, type Sky, Snowing, Star, Stars, Sun, Tree,
} from './scenery';

type Painting = {
  /** Sky from top to foot, by the hour. */
  sky?: Partial<Record<Lighting, Sky>>;
  /** What is in the sky, far off, and nearer. */
  above?: (hour: Lighting) => React.ReactNode;
  far: (hour: Lighting) => React.ReactNode;
  near: (hour: Lighting) => React.ReactNode;
  /** What shines in the evening, over the dusk: a lit window, fireflies. On the layer of what is far off. */
  shines?: React.ReactNode;
  /** Painted for the one hour it has: nothing is laid over it. */
  ownHour?: true;
  ground: Earth;
  /** Coloured glass: there is nothing to see through it. */
  glass?: 'honey' | 'blue';
};
export type Earth = {
  face: string;
  /** Along the back, where it rises a little, and along the front. */
  far: string;
  near: string;
  grow: 'grass' | 'flowers' | 'leaves' | 'sand' | 'snow' | 'cloud' | 'tiles';
  blade: string;
  /** Small bright things in it. */
  bright?: string[];
  /** What is on the beam: leaves, snow, little lamps. */
  beam?: 'leaves' | 'snow' | 'lamps';
};

const GRASS: Earth = { face: '#C2CE9A', far: '#CFD8A9', near: '#B5C589', grow: 'grass', blade: '#8CA364', beam: 'leaves' };
const SAND: Earth = { face: '#E8CFA2', far: '#F0DCB6', near: '#DEC090', grow: 'sand', blade: '#CDAE7C' };
const SNOW: Earth = { face: '#E9F0F5', far: '#F8FBFC', near: '#D5E0EA', grow: 'snow', blade: '#BACBDB', beam: 'snow' };

export const PAINTINGS: Record<SceneId, Painting> = {
  grove: {
    far: () => (
      <>
        <Hills line={[306, 288, 304, 284, 300, 290, 308]} color="#D5DDBE" />
        <Hills line={[330, 322, 304, 318, 330, 314, 326]} color="#C6D2A6" lit="#D2DCB5" />
        {[-340, -262, -214, -120, -62, 22, 64, 226, 292, 350].map((x, i) => <Tree key={x} kind="olive" x={x} y={336 + ((i * 7) % 11)} s={0.34 + (i % 3) * 0.05} flip={i % 2 === 0} c={GREENS.olive} />)}
        {/* the press house, halfway up */}
        <House x={126} y={332} />
        <Cypress x={159} y={335} s={0.66} />
        <Cypress x={172} y={338} s={0.52} />
      </>
    ),
    near: () => (
      <>
        <Hills line={[372, 362, 374, 384, 372, 360, 372]} color="#B4C488" lit="#C4D09B" />
        {/* terrace walls */}
        <Band y={384} h={60}>
          <Path d="M-410 398 Q-280 388 -140 402 T140 404 T410 396" stroke="#D8CDB2" strokeWidth={6} strokeLinecap="round" fill="none" />
          <Path d="M-410 401 Q-280 391 -140 405 T140 407 T410 399" stroke="#B7AB8D" strokeWidth={2} strokeLinecap="round" fill="none" />
          <Path d="M-410 434 Q-250 424 -90 436 T210 436 T410 430" stroke="#D8CDB2" strokeWidth={7} strokeLinecap="round" fill="none" />
          <Path d="M-410 438 Q-250 428 -90 440 T210 440 T410 434" stroke="#B7AB8D" strokeWidth={2} strokeLinecap="round" fill="none" />
        </Band>
        {[[-318, 398, 1.05], [-206, 394, 0.9], [-66, 404, 0.95], [34, 402, 1], [214, 400, 1.1], [342, 396, 0.9]].map(([x, y, s], i) => <Tree key={x} kind="olive" x={x} y={y} s={s} flip={i % 2 === 1} c={GREENS.olive} />)}
        {[[-262, 462, 1.35], [288, 466, 1.45]].map(([x, y, s]) => <Tree key={x} kind="olive" x={x} y={y} s={s} c={GREENS.olive} />)}
      </>
    ),
    shines: <LitHouse x={126} y={332} />,
    ground: { ...GRASS, bright: ['#FBF4DE'] },
  },
  meadow: {
    far: () => (
      <>
        <Hills line={[300, 314, 296, 310, 290, 304, 296]} color="#D3DFB6" />
        <Hills line={[336, 322, 334, 326, 312, 326, 338]} color="#BFD398" lit="#CDDDAA" />
        <Band y={318} h={96}><Path d="M150 318 C120 326 168 338 138 348 C100 360 120 378 70 412 L120 412 C146 382 140 364 168 350 C190 338 142 328 158 318 Z" fill="#F0E6C6" /></Band>
        {[-360, -338, -250, -96, -78, 4, 300, 322].map((x, i) => <Tree key={x} kind="bush" x={x} y={332 - ((i * 5) % 9)} s={0.5} c={GREENS.leaf} />)}
      </>
    ),
    near: () => (
      <>
        <Tree x={96} y={366} s={1.24} c={GREENS.leaf} />
        <Tree x={-232} y={372} s={1.5} flip c={GREENS.leaf} />
        <Hills line={[380, 370, 384, 366, 358, 372, 380]} color="#A9C47E" lit="#BAD08F" />
        <Band y={372} h={130}>
          <Path d={blooms(5, 46, [-400, 392, 400, 494], 2)} fill="#FFFBF2" />
          <Path d={blooms(6, 34, [-400, 388, 400, 494], 2.1)} fill="#F2D16A" />
          <Path d={blooms(8, 26, [-400, 396, 400, 494], 2.2)} fill="#E8998A" />
        </Band>
        <Tree kind="bush" x={186} y={404} s={0.9} c={GREENS.leaf} />
        <Tree kind="bush" x={-60} y={410} s={1} c={GREENS.leaf} />
      </>
    ),
    shines: <Fireflies />,
    ground: { ...GRASS, face: '#B9CE8E', far: '#C8D99F', near: '#AAC27C', grow: 'flowers', blade: '#86A35A', bright: ['#FFFBF2', '#F2D16A', '#E8998A'] },
  },
  lilymeadow: {
    far: () => (
      <>
        <Hills line={[304, 292, 308, 296, 306, 290, 302]} color="#D6E5BE" />
        <Hills line={[330, 338, 322, 334, 318, 330, 322]} color="#B9D596" lit="#C9DFA8" />
        {[-330, -180, -150, 18, 40, 190, 330].map((x, i) => <Tree key={x} kind="round" x={x} y={334 - ((i * 7) % 8)} s={0.4 + (i % 2) * 0.08} c={GREENS.leaf} />)}
        {/* a pond that holds the sky */}
        <Put x={112} y={352} box={[-62, -12, 62, 12]}><Ellipse rx={60} ry={10.5} fill="#F1EFD8" /><Ellipse cy={1} rx={55} ry={8.6} fill="#A5D2DA" /><Path d={glints([[-16, -2, 26], [20, 3, 30], [-30, 4, 12]])} stroke="#F4FBF8" strokeWidth={1.6} strokeLinecap="round" /></Put>
      </>
    ),
    near: () => (
      <>
        <Hills line={[392, 384, 376, 388, 378, 386, 378]} color="#9CC178" lit="#AFCF8A" />
        {[[-360, 436, 1], [-320, 470, 1.3], [-236, 430, 1], [-196, 462, 1.25], [-112, 432, 1.05], [-70, 474, 1.4], [18, 420, 1.1], [44, 434, 1.25], [70, 416, 0.95], [150, 424, 1.15], [178, 414, 0.95], [196, 440, 1.3], [262, 436, 1.05], [310, 470, 1.35], [352, 438, 1]].map(([x, y, s], i) => <Lily key={x} x={x} y={y} s={s} flip={i % 3 === 1} />)}
        <Put x={128} y={352} s={0.9} box={[-10, -8, 10, 8]}><Path d="M0 0 C-3 -8 -9 -8 -9 -3 C-9 1 -4 2 0 0 C-4 3 -6 7 -3 7 C0 7 1 3 0 0 C3 -8 9 -8 9 -3 C9 1 4 2 0 0 C4 3 6 7 3 7 C0 7 -1 3 0 0 Z" fill="#F2C462" /></Put>
      </>
    ),
    shines: <Fireflies />,
    ground: { ...GRASS, face: '#B3D08D', far: '#C4DB9F', near: '#A3C47B', grow: 'flowers', blade: '#7FA357', bright: ['#FFFDF6', '#FFFDF6', '#F2D16A'] },
  },
  autumn: {
    sky: { morning: ['#CFDDD8', '#F6E0B4', '#FBD79A'], afternoon: ['#BFD9DC', '#EFE2BE', '#F9DCA0'] },
    far: () => (
      <>
        <Hills line={[300, 310, 292, 306, 294, 308, 298]} color="#E6CB94" />
        {[-388, -352, -318, -276, -240, -196, -158, -112, -76, -30, 2, 36, 76, 112, 150, 190, 226, 262, 300, 342, 380].map((x, i) => <Tree key={x} x={x} y={338 - ((i * 5) % 9)} s={0.5 + (i % 4) * 0.06} flip={i % 2 === 0} c={[GREENS.rust, GREENS.gold, GREENS.gold, GREENS.red][i % 4]} />)}
        <Hills line={[336, 330, 340, 334, 338, 330, 338]} color="#D7AE6C" lit="#E2BD7E" />
      </>
    ),
    near: () => (
      <>
        <Tree kind="tall" x={38} y={398} s={1.9} c={GREENS.gold} />
        <Tree kind="tall" x={-150} y={404} s={2} flip c={GREENS.red} />
        <Hills line={[392, 384, 392, 380, 388, 380, 390]} color="#C99757" lit="#D6A768" />
        <Tree x={176} y={412} s={1.5} c={GREENS.rust} />
        <Tree x={-262} y={424} s={1.7} flip c={GREENS.gold} />
        <Tree x={322} y={424} s={1.6} c={GREENS.red} />
        <Band y={392} h={108}>
          <Path d={leavesOn(31, 50)} fill="#CF6A3A" />
          <Path d={leavesOn(32, 44)} fill="#F0BE5C" />
          <Path d={leavesOn(33, 30)} fill="#A9432F" />
        </Band>
      </>
    ),
    ground: { face: '#CFA267', far: '#DDB57B', near: '#BF9056', grow: 'leaves', blade: '#A9783F', bright: ['#CF6A3A', '#F0BE5C', '#A9432F'], beam: 'leaves' },
  },
  desert: {
    sky: { morning: ['#C4DCE4', '#F7E5C6', '#FBD9AC'], afternoon: ['#AED4E4', '#E6E6D2', '#F8E2BC'] },
    above: hour => (hour === 'night' || hour === 'sunset' ? <>{hour === 'night' ? <Stars /> : null}<Star x={112} y={206} s={1.1} ray={hour === 'night' ? 74 : 0} /></> : <><Lights hour={hour} x={124} /><Clouds hour={hour} /></>),
    far: () => (
      <>
        <Band y={272} h={60}><Path d="M-410 332 V300 L-372 282 H-318 L-300 300 H-252 L-238 292 H-206 L-190 332 Z M168 332 L182 288 L198 280 H250 L262 296 H300 L312 284 H352 L372 332 Z" fill="#E3B593" /></Band>
        <Hills line={[326, 310, 322, 304, 318, 308, 324]} color="#EFCD9F" lit="#F6DDB8" />
        {/* three who are following something */}
        <Put x={64} y={316} s={0.86} box={[-18, -24, 90, 2]}><Path d={`${CAMEL}${put(CAMEL, 32, 2)}${put(CAMEL, 64, 5)}`} fill="#A06E4A" /><Path d="M0 -21 C-1 -27 4 -28 5 -23 L6 -19 L0 -19 Z M33 -19 C32 -25 37 -26 38 -21 L39 -17 L33 -17 Z M65 -16 C64 -22 69 -23 70 -18 L71 -14 L65 -14 Z" fill="#7F4E3A" /></Put>
      </>
    ),
    near: () => (
      <>
        <Hills line={[372, 350, 366, 382, 356, 348, 372]} color="#E5BE88" lit="#F0D2A4" />
        <Band y={352} h={150}><Path d="M-410 420 C-300 392 -220 440 -100 416 C10 396 110 438 230 410 C310 392 360 402 410 394 V505 H-410 Z" fill="#DDB27C" /><Path d="M-60 398 C-20 390 30 398 70 406 M150 384 C190 374 230 380 262 388 M-330 388 C-290 378 -250 386 -224 394" stroke="#D2A269" strokeWidth={2} strokeLinecap="round" fill="none" /></Band>
        <Palm x={192} y={408} s={0.92} />
        <Palm x={-214} y={412} s={1.05} flip />
      </>
    ),
    ground: SAND,
  },
  jordan: {
    far: () => (
      <>
        <Hills line={[296, 306, 288, 302, 292, 304, 290]} color="#DCD3B2" />
        <Hills line={[326, 314, 328, 316, 310, 322, 314]} color="#CBCB9A" lit="#D8D8AC" />
        {[-340, -300, -170, -40, -20, 180, 212, 330].map((x, i) => <Tree key={x} kind="bush" x={x} y={328 - ((i * 5) % 8)} s={0.44} c={GREENS.olive} />)}
        {/* the river, from far away to your feet */}
        <Band y={324} h={100}><Path d="M118 326 C150 332 176 338 150 346 C110 356 30 352 24 372 C20 388 90 392 120 424 L-170 424 C-120 392 -60 384 -28 366 C4 350 96 350 116 342 C128 336 106 332 104 328 Z" fill="#8CC5CE" /><Path d={glints([[126, 340, 22], [60, 356, 34], [6, 372, 30], [-30, 388, 44], [30, 400, 36], [-70, 408, 30], [20, 414, 26]])} stroke="#E9F7F4" strokeWidth={1.8} strokeLinecap="round" /></Band>
      </>
    ),
    above: hour => <><Lights hour={hour} /><Clouds hour={hour} />{hour === 'night' ? null : <Dove x={78} y={236} s={0.8} />}</>,
    near: () => (
      <>
        <Band y={384} h={118}><Path d="M-410 396 C-330 388 -240 400 -170 424 C-110 446 40 450 130 426 C200 406 320 396 410 400 V505 H-410 Z" fill="#B9C48D" /><Path d="M-410 396 C-330 388 -240 400 -170 424 C-110 446 40 450 130 426 C200 406 320 396 410 400 V405 C320 401 204 411 132 431 C40 455 -112 451 -172 429 C-242 405 -330 393 -410 401 Z" fill="#E4DAB4" /></Band>
        <Reeds x={172} y={418} s={1.1} />
        <Reeds x={198} y={424} s={1.25} flip />
        <Reeds x={14} y={446} s={1.2} flip />
        <Reeds x={-214} y={424} s={1.3} />
        <Reeds x={-246} y={416} s={1.05} flip />
        <Tree kind="olive" x={-318} y={420} s={1.4} c={GREENS.olive} />
        <Tree kind="olive" x={300} y={420} s={1.5} flip c={GREENS.olive} />
      </>
    ),
    ground: { ...GRASS, face: '#C6CE9C', far: '#DEDCB4', near: '#B6C088' },
  },
  galilee: {
    sky: { morning: ['#C4DEE8', '#F6E5CF', '#FBD9B6'], afternoon: ['#A6D2E6', '#D2E8EC', '#F4EFDC'] },
    far: hour => (
      <>
        <Hills line={[300, 286, 300, 290, 302, 284, 298]} foot={326} color="#B9BCD2" lit="#C8CBDC" />
        <Hills line={[314, 308, 316, 306, 314, 310, 316]} foot={326} color="#A7B7C4" />
        <S y={322} h={110} color="#8CC5D2" />
        <Band y={322} h={12}><Path d="M-410 322 H410 V327 H-410 Z" fill="#B7DCE2" /></Band>
        <Band y={334} h={92}><Path d={glints([[-330, 340, 40], [-250, 356, 54], [-170, 342, 30], [-110, 366, 60], [-30, 346, 36], [26, 372, 50], [70, 340, 26], [150, 358, 46], [190, 344, 34], [236, 374, 60], [320, 348, 40], [-290, 384, 50], [-60, 392, 44], [110, 390, 52]])} stroke={hour === 'sunset' ? '#FFE0AC' : '#E9F7F4'} strokeWidth={2} strokeLinecap="round" /></Band>
        {/* the boat */}
        <Put x={106} y={352} s={1.14} box={[-30, -56, 32, 8]}>
          <Path d="M1 -50 V-2" stroke="#7A543A" strokeWidth={2.200} strokeLinecap="round" />
          <Path d="M4 -48 C18 -40 24 -22 24 -9 C16 -6 10 -6 4 -7 Z" fill="#FFFBF2" />
          <Path d="M14 -40 C21 -31 24 -20 24 -9 C20 -7.500 16 -6.500 12 -6.500 C18 -18 18 -30 14 -40 Z" fill="#E3D3B9" />
          <Path d="M-2 -42 C-10 -32 -14 -20 -14 -9 C-10 -7 -6 -7 -2 -8 Z" fill="#F4EBD8" />
          <Path d="M-27 -5 C-10 -1 12 -1 29 -6 C27 2 21 6 14 6 H-14 C-21 6 -26 2 -27 -5 Z" fill="#B07A4A" />
          <Path d="M10 -1.500 C18 -2 24 -4 29 -6 C27 2 21 6 14 6 H4 C10 4 12 1 10 -1.500 Z" fill="#8F6038" />
        </Put>
      </>
    ),
    near: () => (
      <>
        <Band y={392} h={110}><Path d="M-410 412 C-310 400 -210 424 -100 414 C0 404 90 428 190 416 C270 406 340 420 410 410 V505 H-410 Z" fill="#EFDDB8" /><Path d="M-410 412 C-310 400 -210 424 -100 414 C0 404 90 428 190 416 C270 406 340 420 410 410" stroke="#F8FCFA" strokeWidth={4} strokeLinecap="round" fill="none" /></Band>
        <Put x={196} y={424} s={1.1} box={[-30, -18, 30, 4]}><Path d="M-28 2 C-30 -8 -18 -14 -8 -12 C-2 -18 12 -18 18 -9 C26 -10 30 -3 27 2 Z" fill="#CFC4AE" /><Path d="M8 2 C12 -4 14 -8 12 -14 C15 -13 17 -11 18 -9 C26 -10 30 -3 27 2 Z" fill="#B3A78F" /></Put>
        <Reeds x={-230} y={430} s={1} />
      </>
    ),
    shines: <Put x={106} y={352} s={1.14} box={[-12, -62, 14, -38]}><Circle cx={1} cy={-50} r={10} fill="#FFD27A" opacity={0.24} /><Circle cx={1} cy={-50} r={3} fill="#FFE2A0" /></Put>,
    ground: { ...SAND, face: '#EBD8B2', far: '#F3E5C6', near: '#DEC79B', bright: ['#F7D6C6', '#FFFBF2'] },
  },
  blossom: {
    sky: { morning: ['#CBDDEA', '#F5E1E0', '#FCDCC8'], afternoon: ['#B7D9EA', '#E3E4EC', '#F9E4DF'] },
    far: () => (
      <>
        <Hills line={[304, 292, 306, 294, 304, 290, 302]} color="#D5E2C4" />
        {[-380, -336, -290, -236, -200, -150, -96, -50, -10, 26, 176, 214, 250, 300, 344, 388].map((x, i) => <Tree key={x} x={x} y={338 - ((i * 7) % 10)} s={0.48 + (i % 3) * 0.08} flip={i % 2 === 0} c={i % 3 === 1 ? GREENS.pink : GREENS.rose} />)}
        <Hills line={[336, 332, 340, 334, 338, 330, 338]} color="#C0D6A2" lit="#CFE0B4" />
        {/* the stream under the bridge */}
        <Band y={352} h={72}><Path d="M96 352 C120 360 90 372 70 384 C40 400 60 412 30 424 H190 C170 408 176 396 150 384 C130 374 140 362 124 352 Z" fill="#94CBD3" /><Path d={glints([[104, 366, 16], [110, 384, 34], [96, 402, 40], [134, 414, 34]])} stroke="#F0FAF7" strokeWidth={1.800} strokeLinecap="round" /></Band>
        <Put x={108} y={380} s={1.16} box={[-62, -44, 62, 6]}>
          <Path d="M-58 4 C-40 -22 40 -22 58 4 L50 5 C34 -12 -34 -12 -50 5 Z" fill="#C9614F" />
          <Path d="M-50 5 C-34 -12 34 -12 50 5 L46 5.500 C30 -7 -30 -7 -46 5.500 Z" fill="#9E4438" />
          <Path d="M-50 -4 V-20 M-30 -14 V-31 M-10 -17.500 V-35 M10 -17.500 V-35 M30 -14 V-31 M50 -4 V-20" stroke="#B5503F" strokeWidth={3} strokeLinecap="round" />
          <Path d="M-54 -17 C-36 -39 36 -39 54 -17" stroke="#D97662" strokeWidth={4} strokeLinecap="round" fill="none" />
        </Put>
      </>
    ),
    near: () => (
      <>
        <Hills line={[420, 410, 424, 428, 420, 412, 420]} color="#B3CD92" lit="#C3D9A4" />
        <Tree x={-150} y={430} s={2.100} c={GREENS.pink} />
        <Tree x={226} y={432} s={2.200} flip c={GREENS.rose} />
        <Tree x={-318} y={440} s={2.100} c={GREENS.rose} />
        <Tree x={374} y={436} s={1.900} c={GREENS.pink} />
        <Band y={300} h={200}><Path d={blooms(61, 60, [-400, 306, 400, 494], 1.9)} fill="#FBD3D8" /></Band>
      </>
    ),
    ground: { ...GRASS, face: '#BFD3A0', far: '#CFDFB3', near: '#AFC68D', grow: 'leaves', bright: ['#F6C7CB', '#FDE0DF', '#EFB1BC'] },
  },
  alpine: {
    sky: { morning: ['#B4D3E6', '#F1E4DA', '#FBDDBE'], afternoon: ['#93C4E2', '#C6E0EC', '#E9F1EF'] },
    far: () => (
      <>
        <Band y={196} h={150}>
          <Path d="M-410 346 V300 L-352 244 L-300 292 L-226 214 L-150 300 L-96 252 L-40 306 L30 246 L72 276 L128 200 L196 288 L238 254 L296 312 L350 262 L410 306 V346 Z" fill="#A9BFD5" />
          <Path d="M-352 244 L-300 292 L-322 346 H-340 Z M-226 214 L-150 300 L-180 346 H-214 Z M-96 252 L-40 306 L-66 346 H-88 Z M30 246 L72 276 L50 346 H36 Z M128 200 L196 288 L170 346 H134 Z M238 254 L296 312 L270 346 H244 Z M350 262 L410 306 V346 H356 Z" fill="#8FA8C3" />
          <Path d="M-352 244 L-376 267 L-360 264 L-350 272 L-338 262 L-326 268 Z M-226 214 L-262 252 L-242 247 L-228 260 L-212 246 L-188 257 Z M-96 252 L-118 272 L-102 269 L-94 277 L-82 268 L-74 273 Z M30 246 L6 267 L20 264 L30 272 L42 262 L52 262 Z M128 200 L94 246 L112 240 L126 254 L142 239 L164 247 Z M238 254 L218 271 L232 269 L240 276 L250 267 L256 272 Z M350 262 L326 284 L342 280 L352 288 L364 279 L374 280 Z" fill="#FDFEFE" />
        </Band>
        <Hills line={[336, 322, 338, 326, 334, 318, 332]} color="#DCE7EF" lit="#F3F8FA" />
        {[-372, -350, -268, -140, -118, 10, 28, 208, 226, 320, 340].map((x, i) => <Fir key={x} x={x} y={338 - ((i * 5) % 9)} s={0.42 + (i % 2) * 0.08} c={['#5F8A7B', '#4B7365']} snow />)}
      </>
    ),
    near: () => (
      <>
        {/* the chapel, with somebody in it */}
        <Put x={112} y={372} s={1.18} box={[-36, -74, 34, 3]}>
          <Path d="M-26 -30 H26 V2 H-26 Z" fill="#FBF3E2" />
          <Path d="M10 -30 H26 V2 H10 Z" fill="#E3D5BA" />
          <Path d="M-32 -27 L-20 -44 H22 L32 -27 Z" fill="#C0574A" />
          <Path d="M-30 -30 L-20 -44 H22 L30 -30 C18 -36 -18 -36 -30 -30 Z" fill="#F7FAFC" />
          <Path d="M-22 -36 H-6 V2 H-22 Z" fill="#FFFAEC" />
          <Path d="M-25 -34 L-14 -58 L-3 -34 Z" fill="#B04A3F" />
          <Path d="M-14 -58 V-70 M-18 -65 H-10" stroke="#B98149" strokeWidth={2.400} strokeLinecap="round" />
          <Path d="M-18 2 V-10 Q-14 -16 -10 -10 V2 Z" fill="#8A5F3C" />
          <Path d="M1 -20 Q4 -25 7 -20 V-10 H1 Z M14 -20 Q17 -25 20 -20 V-10 H14 Z" fill="#F2C462" />
        </Put>
        <Hills line={[386, 378, 384, 372, 374, 380, 384]} color="#E6EEF4" lit="#FBFDFE" />
        {[[26, 398, 1.05], [-4, 410, 1.25], [188, 396, 1.1], [216, 408, 1.35], [-196, 404, 1.3], [-236, 414, 1.5], [-330, 402, 1.2], [318, 408, 1.5], [360, 400, 1.2]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={['#4F7A6C', '#3E6457']} snow />)}
      </>
    ),
    ground: SNOW,
  },
  heaven: {
    sky: { morning: ['#F7E0B4', '#FDEBCB', '#FFF3DC'], afternoon: ['#9ED0EA', '#CFE6EA', '#FFF6DC'], sunset: ['#B79BC8', '#F6B7A2', '#FFE0A6'] },
    above: hour => (
      <>
        {hour === 'night' ? <Stars /> : null}
        <B coarse={4} x={-170} y={20} w={560} h={330}><G opacity={hour === 'night' ? 0.1 : 0.34}>{[[-62, -24], [-14, 16], [28, 62], [76, 124], [140, 204]].map(([a, b]) => <Path key={a} d={`M104 20 L${104 + a * 2.2} 350 L${104 + b * 2.2} 350 Z`} fill="#FFFBE8" />)}</G></B>
        <Cloud x={-250} y={180} s={1.2} face="#FFFFFF" shade="#F0E6D2" />
        <Cloud x={34} y={214} s={0.8} face="#FFFFFF" shade="#F0E6D2" />
        <Cloud x={262} y={196} s={1} face="#FFFFFF" shade="#F0E6D2" />
        {hour === 'night' ? null : <><Dove x={124} y={236} s={0.8} /><Dove x={152} y={222} s={0.56} /></>}
      </>
    ),
    far: () => (
      <Band y={270} h={130}>
        <Path d={masses([[-400, 330, 34], [-356, 322, 40], [-304, 334, 34], [-250, 320, 42], [-196, 336, 32], [-150, 322, 38], [-100, 334, 30], [-52, 318, 40], [0, 332, 32], [46, 316, 40], [98, 330, 34], [148, 314, 42], [202, 332, 34], [250, 320, 38], [304, 334, 32], [352, 320, 40], [402, 332, 36]])} fill="#FBEFD8" />
        <Path d="M-410 330 H410 V400 H-410 Z" fill="#FBEFD8" />
      </Band>
    ),
    near: () => (
      <>
        <Band y={334} h={80}>
          <Path d={masses([[-396, 394, 44], [-340, 404, 36], [-288, 388, 46], [-226, 402, 38], [-170, 390, 44], [-112, 406, 34], [-60, 394, 42], [-4, 408, 34], [52, 392, 42], [110, 406, 36], [164, 390, 44], [226, 404, 36], [280, 390, 44], [338, 406, 36], [392, 392, 44]])} fill="#F3E6CF" />
          <Path d={masses([[-396, 400, 42], [-340, 410, 34], [-288, 394, 44], [-226, 408, 36], [-170, 396, 42], [-112, 412, 32], [-60, 400, 40], [-4, 414, 32], [52, 398, 40], [110, 412, 34], [164, 396, 42], [226, 410, 34], [280, 396, 42], [338, 412, 34], [392, 398, 42]])} fill="#FFFDF7" />
        </Band>
        <S y={404} h={100} color="#FFFDF7" />
      </>
    ),
    ground: { face: '#FDF7EA', far: '#FFFFFF', near: '#F3E8D2', grow: 'cloud', blade: '#EADCC2' },
  },
  night: {
    sky: { night: ['#18234F', '#26376F', '#43579A'] },
    above: () => <><Stars /><Moon x={118} y={214} s={1.3} /><Cloud x={-180} y={170} face="#35487F" shade="#2D3E72" /><Cloud x={196} y={250} s={0.8} face="#35487F" shade="#2D3E72" /></>,
    far: () => (
      <>
        <Hills line={[308, 290, 306, 294, 310, 292, 304]} color="#4C619B" />
        <Hills line={[334, 322, 330, 316, 326, 334, 322]} color="#3F548C" lit="#566DA6" />
        {[-330, -306, -140, -40, 20, 210, 236, 330].map((x, i) => <Tree key={x} kind="round" x={x} y={332 - ((i * 7) % 9)} s={0.4 + (i % 2) * 0.07} c={GREENS.dusk} />)}
        <House x={92} y={330} s={0.9} wall={['#8F9AC0', '#7582AC']} roof={['#5C5C8C', '#4B4B78']} door="#FFD27A" lit="#FFD27A" />
      </>
    ),
    near: () => (
      <>
        <Hills line={[378, 368, 380, 366, 372, 384, 372]} color="#35497F" lit="#4A5F98" />
        <Tree x={176} y={392} s={1.3} c={GREENS.dusk} />
        <Tree kind="olive" x={-190} y={398} s={1.5} c={GREENS.dusk} />
        <Tree x={-290} y={410} s={1.7} flip c={GREENS.dusk} />
        <Tree x={330} y={406} s={1.6} c={GREENS.dusk} />
        <Tree kind="bush" x={22} y={398} s={0.9} c={GREENS.dusk} />
      </>
    ),
    ownHour: true,
    ground: { face: '#4A6088', far: '#5A719A', near: '#3F5379', grow: 'grass', blade: '#6C86AC', bright: ['#C9D5F0'], beam: 'leaves' },
  },
  harvest: {
    sky: { night: ['#241B49', '#4B3468', '#9A5D78'] },
    above: () => <><Stars below={230} /><Sun x={104} y={258} r={44} color="#F8E2AC" ring="#F6D58E" /><B x={60} y={214} w={90} h={90}><Path d={`${spot(90, 244, 8)}${spot(118, 270, 6)}${spot(112, 236, 4)}${spot(88, 276, 5)}`} fill="#E9CB8C" /></B><Cloud x={-220} y={190} face="#5C4377" shade="#503A6A" /><Cloud x={210} y={222} s={0.9} face="#5C4377" shade="#503A6A" /></>,
    far: () => (
      <>
        <Hills line={[312, 298, 314, 300, 312, 296, 308]} color="#7A5079" />
        <Hills line={[336, 326, 336, 322, 330, 338, 326]} color="#68456E" lit="#84597F" />
        <House x={156} y={332} s={1.05} wall={['#8E4A52', '#743A45']} roof={['#5A3A58', '#4B2F4B']} door="#FFCF7A" lit="#FFCF7A" />
        {/* sheaves on the field, in rows */}
        <Band y={318} h={60}><Path d={[-330, -292, -250, -204, -160, -112, -60, -20, 20, 62, 210, 250, 296, 340].map((x, i) => put('M-7 0 C-4 -8 -3 -12 -6 -19 L0 -16 L6 -19 C3 -12 4 -8 7 0 Z', x, 346 + ((i * 7) % 16), 0, 0.9)).join('')} fill="#D9A95C" /></Band>
      </>
    ),
    near: () => (
      <>
        <Hills line={[382, 374, 384, 372, 380, 372, 382]} color="#573A62" lit="#714D76" />
        {[[38, 408, 1], [66, 414, 0.7], [170, 410, 1.1], [-160, 424, 1.3], [-116, 430, 0.9], [-310, 430, 1.3], [300, 430, 1.4], [346, 424, 0.9]].map(([x, y, s]) => (
          <Put key={x} x={x} y={y} s={s} box={[-19, -28, 19, 3]}>
            <Path d={`${spot(-8, -10, 9.5, 11)}${spot(8, -10, 9.5, 11)}`} fill="#B9592E" />
            <Path d={spot(0, -10, 9.5, 12)} fill="#DB7C3C" />
            <Path d="M-2 -21 C-2 -25 0 -27 3 -27 L4 -25 C2 -24 1.500 -23 2 -20.500 Z" fill="#6E7A4A" />
          </Put>
        ))}
        <Tree kind="tall" x={-226} y={420} s={1.9} c={{ shade: '#4A3158', face: '#5C3E69', light: '#74507D', trunk: '#3A2747' }} />
      </>
    ),
    ownHour: true,
    ground: { face: '#6C4B70', far: '#815B80', near: '#5C3F62', grow: 'grass', blade: '#957094', bright: ['#E3A85A'], beam: 'leaves' },
  },
  shepherds: {
    sky: { night: ['#141F4C', '#22336D', '#41568F'] },
    above: () => <><Stars /><Star x={112} y={204} s={1.35} ray={88} /></>,
    far: () => (
      <>
        <Hills line={[306, 296, 308, 294, 304, 298, 306]} color="#4D6690" />
        {/* the little town under the star */}
        {[[64, 312, 22, 16], [84, 310, 26, 24], [112, 308, 30, 20], [140, 311, 24, 27], [162, 313, 26, 17]].map(([x, y, w, h], i) => <Block key={x} x={x} y={y} w={w} h={h} c={['#A9A5BE', '#8D8AA8', '#C3BFD2']} lit={i % 2 ? '#FFD27A' : undefined} />)}
        <Hills line={[336, 322, 334, 318, 312, 330, 326]} color="#41655F" lit="#567B72" />
        {[[-250, 330, 0.8], [-216, 334, 0.7], [-60, 330, 0.8], [18, 326, 0.72], [40, 330, 0.8], [196, 334, 0.8], [224, 336, 0.7]].map(([x, y, s], i) => <Sheep key={x} x={x} y={y} s={s} flip={i % 3 === 0} wool="#E6E3EE" shade="#B9B7CC" />)}
      </>
    ),
    near: () => (
      <>
        <Hills line={[380, 370, 382, 372, 364, 378, 372]} color="#35564F" lit="#4A6E64" />
        {[[60, 388, 1.25], [96, 394, 1.35], [-130, 400, 1.5], [-180, 404, 1.3], [300, 402, 1.5], [340, 408, 1.3]].map(([x, y, s], i) => <Sheep key={x} x={x} y={y} s={s} flip={i % 2 === 1} wool="#E9E5EE" shade="#BBB8CB" />)}
        {/* their fire */}
        <Put x={172} y={392} s={1.15} box={[-20, -30, 20, 5]}>
          <Ellipse cy={1} rx={19} ry={4} fill="#F2A54B" opacity={0.28} />
          <Path d="M-12 1 L9 -4 M12 1 L-9 -4" stroke="#6E4A36" strokeWidth={4} strokeLinecap="round" />
          <Path d="M0 -29 C9 -19 11 -11 7 -5 C4 -1 -4 -1 -7 -5 C-11 -11 -5 -16 0 -29 Z" fill="#F2A54B" />
          <Path d="M1 -18 C5 -12 5 -8 3 -5 C1 -3 -2 -3 -3 -5 C-5 -9 -1 -12 1 -18 Z" fill="#FFE2A0" />
        </Put>
        <Tree kind="olive" x={-290} y={414} s={1.6} c={{ shade: '#2C4A4C', face: '#3A5B59', light: '#4F726B', trunk: '#4A4150' }} />
      </>
    ),
    ownHour: true,
    ground: { face: '#4D706A', far: '#5F837A', near: '#415F5B', grow: 'grass', blade: '#76998A', bright: ['#D5DCEC'], beam: 'leaves' },
  },
  aurora: {
    sky: { night: ['#101A3C', '#1B2F58', '#35587E'] },
    above: () => <><Stars /><Ribbons c={['#6FE0B4', '#A48CEB', '#7FD6CF']} /></>,
    far: () => (
      <>
        <Hills line={[318, 300, 314, 296, 312, 302, 316]} foot={338} color="#2F4B72" lit="#3F5F88" />
        <S y={332} h={80} color="#2B5272" />
        <Band y={332} h={74}><Path d={glints([[-320, 342, 60], [-230, 356, 90], [-120, 344, 70], [-40, 364, 100], [60, 346, 80], [100, 372, 70], [170, 352, 90], [270, 366, 90], [350, 344, 60]])} stroke="#6FE0B4" strokeWidth={3} strokeLinecap="round" opacity={0.42} /><Path d={glints([[-280, 372, 60], [-80, 382, 70], [30, 358, 40], [130, 386, 60], [230, 380, 50]])} stroke="#B7A5F0" strokeWidth={3} strokeLinecap="round" opacity={0.36} /></Band>
      </>
    ),
    near: () => (
      <>
        <Hills line={[392, 384, 396, 404, 392, 382, 394]} color="#25415F" lit="#37597A" />
        {[[12, 412, 1.15], [-18, 420, 1.35], [186, 406, 1.1], [214, 416, 1.4], [-220, 420, 1.5], [-262, 410, 1.2], [320, 418, 1.5]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={['#244860', '#1C3A52']} />)}
      </>
    ),
    ownHour: true,
    ground: { face: '#3C6376', far: '#4C7687', near: '#325566', grow: 'grass', blade: '#619099', beam: 'leaves' },
  },
  northernlights: {
    sky: { night: ['#101A40', '#1C2F60', '#3E5C93'] },
    above: () => <><Stars /><Ribbons c={['#63DDB0', '#7FC3EE', '#8E86E6']} /></>,
    far: () => (
      <>
        <Hills line={[316, 302, 318, 300, 312, 298, 312]} color="#6E86B8" lit="#8BA1CC" />
        {[-380, -352, -322, -236, -210, -120, -60, 14, 40, 196, 222, 250, 330, 360].map((x, i) => <Fir key={x} x={x} y={336 - ((i * 5) % 9)} s={0.5 + (i % 3) * 0.08} c={['#2F4C78', '#263F68']} />)}
        <Hills line={[336, 330, 338, 332, 326, 334, 330]} color="#8FA5CF" lit="#AABDE0" />
        <House x={112} y={346} s={0.95} wall={['#8A6A62', '#705450']} roof={['#DCE6F6', '#BFCDE8']} door="#FFD27A" lit="#FFD27A" />
      </>
    ),
    near: () => (
      <>
        <Hills line={[388, 380, 390, 378, 384, 376, 386]} color="#A3B7DC" lit="#C3D2EC" />
        {[[22, 404, 1.2], [-6, 414, 1.45], [190, 400, 1.15], [216, 412, 1.45], [-200, 412, 1.5], [-240, 402, 1.2], [-340, 414, 1.5], [318, 410, 1.5]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={['#35557F', '#2A466E']} snow />)}
      </>
    ),
    ownHour: true,
    ground: { face: '#AFC1E2', far: '#CBD8EF', near: '#98ACD2', grow: 'snow', blade: '#8399C4', beam: 'snow' },
  },
  lighthouse: {
    sky: { night: ['#17294F', '#2A4D74', '#5C86A0'] },
    above: () => <><Stars /><Moon x={-120} y={170} /></>,
    far: () => (
      <>
        <S y={312} h={120} color="#2F607C" />
        <Band y={312} h={5}><Path d="M-410 312 H410 V317 H-410 Z" fill="#4C84A0" /></Band>
        <Band y={322} h={90}><Path d={glints([[-340, 330, 50], [-250, 346, 60], [-160, 332, 40], [-90, 356, 70], [-20, 336, 46], [20, 364, 60], [60, 340, 30], [-300, 376, 60], [-180, 384, 70], [-50, 388, 56], [300, 336, 50], [350, 356, 60]])} stroke="#9CC6D2" strokeWidth={2} strokeLinecap="round" /></Band>
        {/* the light goes out over the sea */}
        <B coarse={4} x={-410} y={196} w={528} h={110}><Path d="M112 246 L-410 200 V300 Z" fill="#FFF0BE" opacity={0.17} /></B>
      </>
    ),
    near: () => (
      <>
        <Band y={318} h={130}><Path d="M58 448 C62 410 54 392 70 372 C78 356 74 344 92 338 C130 326 220 330 290 336 C340 340 380 336 410 338 V448 Z" fill="#5E6C86" /><Path d="M92 338 C130 326 220 330 290 336 C340 340 380 336 410 338 V350 C330 346 240 346 180 346 C130 346 100 352 80 372 C78 356 74 344 92 338 Z" fill="#7FA08E" /><Path d="M100 372 C104 392 98 410 104 440 M150 366 C146 390 156 410 150 440 M220 368 C226 392 216 412 222 440" stroke="#4C5A74" strokeWidth={3} strokeLinecap="round" fill="none" /></Band>
        <Put x={122} y={340} s={1.16} box={[-20, -100, 20, 3]}>
          <Path d="M-13 2 L-8.500 -66 H8.500 L13 2 Z" fill="#F6F1E6" />
          <Path d="M-12 -14 L-11 -28 H11 L12 -14 Z M-9.800 -46 L-9 -58 H9 L9.800 -46 Z" fill="#CF5D4E" />
          <Path d="M3 -66 H8.500 L13 2 H5 C7 -22 6 -44 3 -66 Z" fill="#2B2F55" opacity={0.16} />
          <Path d="M-12 -70 H12 V-65 H-12 Z" fill="#5B4A55" />
          <Path d="M-7.500 -83 H7.500 V-70 H-7.500 Z" fill="#FFE2A0" />
          <Path d="M-10 -82 C-9 -91 -4 -95 0 -97 C4 -95 9 -91 10 -82 Z" fill="#CF5D4E" />
          <Path d="M-3.500 2 V-6 Q0 -10.500 3.500 -6 V2 Z" fill="#5B4A55" />
        </Put>
        <House x={176} y={342} s={0.86} wall={['#DDE2E4', '#BEC7CC']} roof={['#7A5D68', '#654B57']} door="#FFD27A" lit="#FFD27A" />
        <Band y={420} h={84}><Path d="M-410 452 C-300 436 -200 458 -90 446 C20 434 120 440 220 436 C300 434 360 440 410 436 V505 H-410 Z" fill="#567A78" /></Band>
      </>
    ),
    ownHour: true,
    ground: { face: '#64898A', far: '#759A98', near: '#567777', grow: 'grass', blade: '#8BAFA6', bright: ['#DCE6EA'] },
  },
  easter: {
    sky: { morning: ['#8F9BCB', '#F4B3A0', '#FFDF9C'] },
    above: () => (
      <>
        <B coarse={3} x={-80} y={140} w={360} h={200}><G opacity={0.3}>{[-74, -50, -26, 0, 26, 50, 74].map(a => <Path key={a} d={put('M-6 -44 L-15 -170 L15 -170 L6 -44 Z', 100, 318, a)} fill="#FFF3CC" />)}</G></B>
        <Sun x={100} y={314} r={36} color="#FFF3CC" ring="#FFE3A4" />
        <Cloud x={-190} y={196} face="#F9CDBA" shade="#E3A4A8" />
        <Cloud x={236} y={214} s={0.9} face="#F9CDBA" shade="#E3A4A8" />
      </>
    ),
    far: () => (
      <>
        <Hills line={[322, 316, 324, 322, 318, 304, 318]} color="#A98BA6" lit="#D9AFA6" />
        {/* the hill, and it is empty */}
        <Band y={236} h={110}><Path d="M10 346 C60 338 96 304 134 300 C170 296 196 330 250 346 Z" fill="#8C7396" /><Path d="M10 346 C60 338 96 304 134 300 C150 298 160 303 172 311 C150 306 130 308 112 320 C86 336 56 344 10 346 Z" fill="#C79CA2" /></Band>
        <Put x={134} y={303} box={[-34, -62, 34, 2]}>
          <Path d="M0 0 V-54 M-15 -40 H15 M-24 3 V-36 M-33 -27 H-15 M25 4 V-34 M16 -25 H34" stroke="#5E4A63" strokeWidth={4.400} strokeLinecap="round" />
        </Put>
      </>
    ),
    near: () => (
      <>
        <Hills line={[366, 356, 368, 376, 360, 352, 366]} color="#A9AE86" lit="#CBC79A" />
        {/* the garden, and the stone rolled away */}
        <Put x={-96} y={398} s={1.3} box={[-66, -52, 64, 7]}>
          <Path d="M-60 3 C-62 -30 -36 -50 -4 -50 C28 -50 52 -30 54 3 Z" fill="#CDBFA4" />
          <Path d="M10 -49 C36 -46 53 -28 54 3 H30 C34 -20 26 -38 10 -49 Z" fill="#AFA086" />
          <Path d="M-26 3 V-16 C-26 -32 6 -32 6 -16 V3 Z" fill="#5E5060" />
          <Circle cx={28} cy={-15} r={18} fill="#E4D8BE" />
          <Path d="M34 -32 A18 18 0 0 1 34 2 A26 26 0 0 0 34 -32 Z" fill="#C2B396" />
          <Path d="M-66 7 C-58 0 -44 3 -30 1 C-10 -2 10 4 30 1 C44 -1 56 1 64 7 Z" fill="#A9AE86" />
        </Put>
        {[[38, 404, 1], [58, 410, 1.15], [176, 402, 1], [198, 410, 1.2], [-190, 412, 1.1], [300, 410, 1.2], [326, 416, 1]].map(([x, y, s], i) => <Lily key={x} x={x} y={y} s={s} flip={i % 2 === 0} />)}
        <Tree kind="olive" x={-270} y={412} s={1.5} c={GREENS.olive} />
        <Tree kind="olive" x={352} y={408} s={1.4} flip c={GREENS.olive} />
      </>
    ),
    ownHour: true,
    ground: { ...GRASS, face: '#C6C796', far: '#DDD6A8', near: '#B5B884', grow: 'flowers', blade: '#93A066', bright: ['#FFFDF6', '#F2D16A'] },
  },
  rooftop: {
    sky: { sunset: ['#6E5F9C', '#DE8689', '#FCC984'] },
    above: () => <><Stars below={130} /><Sun x={92} y={296} r={26} color="#FFE6AE" ring="#FFD08A" /><Cloud x={-180} y={180} face="#F1AFA0" shade="#D48B93" /><Cloud x={206} y={206} s={0.9} face="#F1AFA0" shade="#D48B93" /></>,
    far: () => (
      <>
        <Hills line={[318, 308, 320, 312, 318, 306, 316]} color="#A06E8E" />
        {[[-388, 34, 60], [-350, 30, 44], [-314, 36, 72], [-274, 30, 50], [-236, 40, 62], [-194, 28, 84], [-158, 34, 52], [-118, 30, 66], [-82, 36, 46], [-44, 30, 58], [-8, 34, 40], [30, 30, 54], [156, 34, 50], [192, 30, 74], [228, 36, 54], [268, 30, 64], [304, 34, 46], [342, 32, 70], [380, 36, 52]].map(([x, w, h], i) => <Block key={x} x={x} y={350} w={w} h={h} c={['#7A5A86', '#694B77', '#8C6A94']} lit={i % 3 === 1 ? undefined : '#FFD78C'} />)}
        {/* the dome */}
        <Put x={100} y={352} s={1.2} box={[-34, -74, 34, 2]}>
          <Path d="M-26 2 V-26 H26 V2 Z" fill="#8A6592" />
          <Path d="M10 2 V-26 H26 V2 Z" fill="#765480" />
          <Path d="M-22 -26 C-24 -50 -8 -60 0 -66 C8 -60 24 -50 22 -26 Z" fill="#E0A86A" />
          <Path d="M6 -26 C10 -40 8 -54 0 -66 C8 -60 24 -50 22 -26 Z" fill="#C4874F" />
          <Path d="M0 -66 V-74" stroke="#E0A86A" strokeWidth={2.400} strokeLinecap="round" />
          <Path d="M-16 -8 V-16 Q-12 -21 -8 -16 V-8 Z M-4 -8 V-16 Q0 -21 4 -16 V-8 Z M8 -8 V-16 Q12 -21 16 -16 V-8 Z" fill="#FFD78C" />
        </Put>
      </>
    ),
    near: () => (
      <>
        {[[-360, 60, 70], [-284, 54, 52], [-214, 66, 84], [-140, 56, 58], [-66, 60, 46], [8, 52, 62], [60, 44, 36], [186, 60, 56], [252, 58, 78], [322, 62, 54], [388, 50, 72]].map(([x, w, h], i) => <Block key={x} x={x} y={420} w={w} h={h} c={['#5B4570', '#4D3962', '#6E567F']} lit={i % 3 === 2 ? undefined : '#FFD78C'} />)}
        {/* the wall round the roof */}
        <S y={418} h={86} color="#C98F78" />
        <S y={414} h={9} color="#E6B598" r={3} />
        <S y={423} h={3} color="#A8705F" />
        <Palm x={-176} y={420} s={0.8} c={{ leaf: '#6F7F62', shade: '#5C6A58', trunk: '#8A6250', bark: '#6E4C42' }} />
      </>
    ),
    ownHour: true,
    ground: { face: '#D39A7E', far: '#C48C72', near: '#C48C72', grow: 'tiles', blade: '#B87E67', beam: 'lamps' },
  },
  oasis: {
    sky: { sunset: ['#54498A', '#C17795', '#F8B380'] },
    above: () => <><Stars below={200} /><Sun x={84} y={290} r={24} color="#FFE3A8" ring="#FFC486" /></>,
    far: () => (
      <>
        <Hills line={[308, 320, 302, 316, 306, 318, 304]} color="#C98974" lit="#E0A384" />
        <Hills line={[336, 322, 334, 326, 334, 322, 334]} color="#D89B74" lit="#EBB68C" />
        {[-340, -316, 190, 214, 236].map((x, i) => <Palm key={x} x={x} y={338} s={0.5 + (i % 2) * 0.08} flip={i % 2 === 0} c={{ leaf: '#6E7A58', shade: '#5A664C', trunk: '#8A6046', bark: '#6E4A38' }} />)}
        {/* the pool */}
        <Put x={104} y={366} s={1.1} box={[-88, -18, 88, 18]}><Ellipse rx={86} ry={16} fill="#E9BE8E" /><Ellipse cy={1.5} rx={79} ry={12.5} fill="#7FA9BC" /><Path d="M-60 -4 C-30 -9 30 -9 60 -4 C40 2 -40 2 -60 -4 Z" fill="#E9A78E" opacity={0.55} /><Path d={glints([[-30, 4, 40], [26, 7, 50], [46, -1, 20]])} stroke="#FFE6C4" strokeWidth={1.800} strokeLinecap="round" /></Put>
      </>
    ),
    near: () => (
      <>
        <Hills line={[396, 404, 392, 408, 402, 390, 402]} color="#D1946C" lit="#E4AD82" />
        <Palm x={34} y={410} s={1.5} flip c={{ leaf: '#7B8A5A', shade: '#647349', trunk: '#9A6C4A', bark: '#7C543B' }} />
        <Palm x={190} y={404} s={1.35} c={{ leaf: '#7B8A5A', shade: '#647349', trunk: '#9A6C4A', bark: '#7C543B' }} />
        <Palm x={-206} y={414} s={1.6} c={{ leaf: '#7B8A5A', shade: '#647349', trunk: '#9A6C4A', bark: '#7C543B' }} />
        <Palm x={330} y={414} s={1.5} flip c={{ leaf: '#7B8A5A', shade: '#647349', trunk: '#9A6C4A', bark: '#7C543B' }} />
        <Reeds x={160} y={392} s={0.5} c={['#7F8C5C', '#7A5440']} />
      </>
    ),
    ownHour: true,
    ground: { ...SAND, face: '#DFAE82', far: '#EBC297', near: '#D09B70', blade: '#C08A60' },
  },
  advent: {
    sky: { night: ['#18234F', '#2C3D74', '#54699E'] },
    above: () => <><Stars below={200} /><Star x={84} y={196} s={0.9} /></>,
    far: () => (
      <>
        <Hills line={[306, 296, 308, 298, 304, 294, 306]} color="#6378AC" lit="#8094C2" />
        <Hills line={[330, 324, 332, 322, 328, 322, 330]} color="#8296C4" lit="#A3B4D8" />
        {[[28, 336, 0.9], [66, 332, 1.05], [112, 336, 1], [160, 334, 0.95], [-60, 336, 1], [-120, 334, 0.9], [230, 336, 1]].map(([x, y, s], i) => <House key={x} x={x} y={y} s={s} flip={i % 2 === 1} wall={[['#C98A72', '#A97060'], ['#B7A48E', '#978674'], ['#9FB0A6', '#82948C']][i % 3] as [string, string]} roof={['#E6EDF8', '#C3D0E8']} door="#FFD27A" lit="#FFD27A" />)}
        <Put x={98} y={338} s={0.5} box={[-30, -110, 30, 4]}><Path d="M-10 2 V-58 H10 V2 Z" fill="#B7A48E" /><Path d="M-15 -56 L0 -96 L15 -56 Z" fill="#E6EDF8" /><Path d="M0 -96 V-108 M-4 -103 H4" stroke="#F2C462" strokeWidth={3} strokeLinecap="round" /><Path d="M-4 -34 Q0 -40 4 -34 V-24 H-4 Z" fill="#FFD27A" /></Put>
      </>
    ),
    near: () => (
      <>
        <Hills line={[372, 364, 374, 362, 368, 360, 370]} color="#A7B8DB" lit="#CCD8EE" />
        {[[14, 398, 1.25], [182, 394, 1.2], [208, 404, 1.5], [-30, 404, 1.4]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={['#3F6A68', '#325653']} snow />)}
        <Snowing />
      </>
    ),
    ownHour: true,
    ground: SNOW,
  },
  rainy: {
    sky: { morning: ['#93A5B4', '#B3C0C6', '#CFD2C8'], afternoon: ['#8A9DAE', '#A9B8C1', '#C3CBCA'], sunset: ['#77779A', '#A68E9E', '#CDA794'] },
    above: hour => <>{[[-280, 150, 1.5], [-120, 190, 1.2], [30, 176, 1.5], [150, 206, 1.1], [290, 160, 1.5]].map(([x, y, s]) => <Cloud key={x} x={x} y={y} s={s} face={hour === 'night' ? '#4A5C86' : '#B7C1C8'} shade={hour === 'night' ? '#3E4F78' : '#A0ADB7'} />)}</>,
    far: () => (
      <>
        <Hills line={[304, 294, 306, 292, 304, 296, 304]} color="#A3B3AE" />
        <Hills line={[330, 320, 332, 318, 326, 320, 330]} color="#92A596" lit="#A3B5A4" />
        {[-320, -220, -60, 10, 34, 178, 204, 300].map((x, i) => <Tree key={x} x={x} y={332 - ((i * 5) % 8)} s={0.5 + (i % 2) * 0.08} c={{ shade: '#647B68', face: '#758C76', light: '#8A9F88', trunk: '#6B5A4A' }} />)}
        <House x={106} y={332} wall={['#D5CFC0', '#B9B3A5']} roof={['#9A6A5C', '#835648']} door="#FFD890" lit="#FFD890" />
      </>
    ),
    near: () => (
      <>
        <Hills line={[374, 366, 376, 364, 370, 362, 372]} color="#7F9782" lit="#91A892" />
        <Tree x={174} y={392} s={1.4} c={{ shade: '#5A735F', face: '#6B8570', light: '#829A82', trunk: '#5F4E40' }} />
        <Tree kind="bush" x={30} y={396} s={1.1} c={{ shade: '#5A735F', face: '#6B8570', light: '#829A82' }} />
        <Raining />
      </>
    ),
    shines: <LitHouse x={106} y={332} />,
    ground: GRASS,
  },
  cabin: {
    sky: { morning: ['#BBD2E2', '#EFE4DC', '#FBDFC2'], afternoon: ['#A6C9DF', '#D0E1E9', '#ECF0EC'] },
    above: hour => <><Lights hour={hour} x={118} y={204} /><Clouds hour={hour} /></>,
    far: () => (
      <>
        <Hills line={[298, 308, 290, 304, 292, 306, 296]} color="#C9D9E6" lit="#DFEAF2" />
        {[-380, -350, -318, -288, -250, -214, -170, -130, -96, -60, -24, 8, 38, 66, 168, 196, 226, 258, 290, 322, 356, 388].map((x, i) => <Fir key={x} x={x} y={334 - ((i * 5) % 9)} s={0.5 + (i % 4) * 0.07} c={['#6B8F83', '#577A6E']} snow />)}
        <Hills line={[332, 326, 336, 328, 332, 326, 334]} color="#DEE8EF" lit="#F5F9FB" />
      </>
    ),
    near: () => (
      <>
        <Hills line={[378, 370, 380, 368, 372, 366, 376]} color="#E8F0F5" lit="#FDFEFE" />
        {[[28, 398, 1.5], [-10, 408, 1.7], [196, 396, 1.6], [-210, 408, 1.7], [320, 406, 1.6]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={['#4F7A6C', '#3E6457']} snow />)}
        <Snowing />
        {/* somebody has been here */}
        <Put x={114} y={386} s={1.1} box={[-16, -46, 18, 3]}><Circle cy={-10} r={12} fill="#FFFFFF" /><Path d="M4 -21 A12 12 0 0 1 4 1 A18 18 0 0 0 4 -21 Z" fill="#CFDDE8" /><Circle cy={-28} r={8.500} fill="#FFFFFF" /><Path d="M-8 -22 C-3 -18 4 -18 8 -22 L12 -12 L8 -11 L6 -18 C2 -16 -4 -16 -8 -19 Z" fill="#D9735F" /><Circle cx={-3} cy={-29.500} r={1.300} fill="#2B2420" /><Circle cx={3} cy={-29.500} r={1.300} fill="#2B2420" /><Path d="M0 -27.500 L7 -26 L0 -25.500 Z" fill="#E8913A" /><Path d="M-7 -35 H7 M-4.500 -35 V-43 H4.500 V-35 Z" stroke="#5B4130" strokeWidth={2} strokeLinejoin="round" fill="#5B4130" /></Put>
      </>
    ),
    ground: SNOW,
  },
  chapel: { glass: 'honey', far: () => null, near: () => null, ground: GRASS },
  cathedral: { glass: 'blue', far: () => null, near: () => null, ground: GRASS },
};

/** Leaves lying about on the ground. */
function leavesOn(seed: number, n: number): string {
  const next = stream(seed);
  return Array.from({ length: n }, () => put('M-4 0 Q0 3 4 0 Q0 -3.4 -4 0 Z', -400 + next() * 800, 400 + next() * 94, Math.round(next() * 180), 0.8 + next() * 0.6)).join('');
}

