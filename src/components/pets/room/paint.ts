// The paint for what stands in the room, on top of the one box all our pictures are painted from (games/paint.ts: wood,
// leaves, soil, stone, roofs and clay, water). Daylight only: evening and night come over the whole room at once.
// Every stuff has a face, a light side (a top, or what looks to the upper left) and a shade side. Plain data.

import { BRIGHT, paintFor } from '@/games/paint';

const day = paintFor(false);

export const P = {
  ...day,
  ...BRIGHT,
  // a darker wood next to the usual one, so that a chair does not melt into a table
  walnutLight: '#B98A62',
  walnut: '#8F6242',
  walnutShade: '#754E33',
  walnutLine: '#5B3A25',
  // clay pots
  clayLight: '#DD8A6C',
  clay: '#C96B4B',
  clayShade: '#B25A3D',
  clayDeep: '#8E4634',
  // cloth, in the few colours the room is dressed in
  blueLight: '#8FB3CC',
  blue: '#6792B3',
  blueShade: '#4F7898',
  roseLight: '#F0BDAE',
  rose: '#E09C8B',
  roseShade: '#C67F70',
  redLight: '#E08A76',
  redCloth: '#C9614F',
  redShade: '#A94C3E',
  sageLight: '#BBCBA6',
  sage: '#9DB386',
  sageShade: '#809769',
  plumLight: '#A88FB8',
  plum: '#836A98',
  plumShade: '#69527D',
  linenLight: '#FFFBF2',
  linen: '#F3E8D3',
  linenShade: '#DCCBAE',
  // metal
  brassLight: '#F0CF86',
  brass: '#D2A24C',
  brassShade: '#A97B33',
  iron: '#5A5560',
  ironLight: '#7C7683',
  ironShade: '#423D48',
  silverLight: '#EEF1F4',
  silver: '#C7CDD6',
  silverShade: '#9EA6B3',
  // glass and wax and fire
  pane: '#CFE6EA',
  paneShade: '#A9CBD3',
  wax: '#FFF6E2',
  waxShade: '#E9D5B2',
  flame: '#F7B23E',
  flameHeart: '#FFE9A8',
  ember: '#E5713A',
} as const;

/** The big timbers: the beam, the posts of the pergola, the frame of the window. */
export const WOOD = {
  oak: { top: '#DDB27A', face: '#B98149', low: '#8A5C2C', line: '#A06E3A' },
  walnut: { top: '#AD7F59', face: '#8A5E40', low: '#5F4029', line: '#734C32' },
  pale: { top: '#FBF3E2', face: '#E5D3B3', low: '#BFA57C', line: '#D2BD97' },
  gold: { top: '#F3D796', face: '#DDB364', low: '#B58B43', line: '#C99F54' },
};
