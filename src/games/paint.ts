// The one box of paint that every picture in the games is painted from, by day (the light themes) and by night (the dark
// ones), so that a dozen screens look as if one hand had drawn them: the same wood, grass, water and sky.
// Each thing has its face, a lighter side (the light comes from the upper left) and a shade side.
// Plain data, no imports: the tests and the build scripts can read it.

const DAY = {
  // wood: shelves, boats, frames, the garden bed, the theatre
  woodLight: '#DDB27A',
  wood: '#B98149',
  woodShade: '#A8743A',
  woodLine: '#8A5C2C',
  hole: '#5B4130',
  // a board with words on it
  boardLight: '#F0D5A4',
  board: '#E6C597',
  boardShade: '#C79D68',
  boardInk: '#3A2616',
  // the ground
  grassFar: '#D2DAB5',
  grass: '#C2CE9A',
  grassNear: '#B5C589',
  blade: '#8CA364',
  soilLight: '#8B6346',
  soil: '#7A543A',
  soilShade: '#6E4B33',
  stone: '#D6CDBB',
  stoneShade: '#BBB09B',
  // what grows on it
  leafLight: '#A3B17E',
  leaf: '#8AA860',
  leafShade: '#76944F',
  trunk: '#8A5F3C',
  trunkShade: '#6E4A2D',
  // the sea
  waterFar: '#A8D3D8',
  water: '#82BDC8',
  waterDeep: '#63A5B6',
  foam: '#F4FBF8',
  // the sky: warm over land, cool over water, each from the top to the foot
  skyLand: ['#F6E3C0', '#FBEFD6'],
  skySea: ['#B8DAE8', '#D8EAEE', '#F8EFDC'],
  cloud: '#F6FBFA',
  /** The sun by day, the moon by night. */
  light: '#F6C97A',
  star: '#F6E3C0',
  // what people build
  roofLight: '#DD8A6C',
  roof: '#C96B4B',
  roofShade: '#B25A3D',
  plaster: '#F6EBD6',
  plasterShade: '#E0D0B3',
  wall: '#F0D5A4',
  wallShade: '#DEBE88',
  /** A window: a pane by day, lamplight by night. */
  window: '#5B4130',
  /** Under whoever stands in the picture: a flat oval, no blur. */
  shadow: 'rgba(60,50,25,0.16)',
};

export type Paint = typeof DAY;

const NIGHT: Paint = {
  woodLight: '#A97C4E',
  wood: '#8A6038',
  woodShade: '#6B4828',
  woodLine: '#4E3521',
  hole: '#2E211A',
  boardLight: '#D9B585',
  board: '#C9A273',
  boardShade: '#9A7447',
  boardInk: '#22150A',
  grassFar: '#233A57',
  grass: '#27465A',
  grassNear: '#203D53',
  blade: '#3D6670',
  soilLight: '#3D2C22',
  soil: '#30221A',
  soilShade: '#1F1611',
  stone: '#7F8698',
  stoneShade: '#646B80',
  leafLight: '#4C7272',
  leaf: '#3B6A63',
  leafShade: '#2F5855',
  trunk: '#574236',
  trunkShade: '#3F2E26',
  waterFar: '#34667C',
  water: '#2A5670',
  waterDeep: '#1C3E58',
  foam: '#A9CBD3',
  skyLand: ['#141F3D', '#22305A'],
  skySea: ['#141F3D', '#1B2B4D', '#22305A'],
  cloud: '#2A3D66',
  light: '#F4E3B5',
  star: '#F2E9D8',
  roofLight: '#B8694F',
  roof: '#9C5440',
  roofShade: '#7F4332',
  plaster: '#C9BEA8',
  plasterShade: '#A1977F',
  wall: '#B89B6C',
  wallShade: '#94794F',
  window: '#FFCF6E',
  shadow: 'rgba(0,0,0,0.24)',
};

export const paintFor = (dark: boolean): Paint => (dark ? NIGHT : DAY);

/** The same by day and by night: what is small and bright, and everybody who lives here. */
export const BRIGHT = {
  /** Eyes and mouths. Never black. */
  ink: '#2B2420',
  /** Cheeks (at 60%) and hearts. */
  coral: '#E8998A',
  gold: '#F2C462',
  red: '#D9735F',
  mint: '#8FC6A9',
  /** Wool, paper, plates, and their shade. */
  cream: '#FFFBF2',
  creamShade: '#E3D3B9',
  beak: '#E8A24B',
  hoof: '#4A3F3A',
} as const;
