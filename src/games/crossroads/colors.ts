// Crossroads: the paint. Two boxes of it: the land by day, for the light themes, and by night, for the dark ones.
// Plain data.

const DAY = {
  sky: '#F6E3C0',
  skyLow: '#FBEFD6',
  sun: '#F6C97A',
  glow: '#F9D98F',
  star: '#F6E3C0',
  far: '#B9C7A0',
  farther: '#CBD3B2',
  // the meadow, from the back to the front: paler the farther off it is
  fields: ['#D2DAB5', '#C9D4A6', '#C2CE9A', '#BBC991', '#B5C589', '#ABBD7D'],
  seam: '#98AD69',
  tuft: '#8CA364',
  road: '#EBD8AF',
  roadEdge: '#CDB27E',
  roadLight: '#F5E8CA',
  trail: '#9A7BB8',
  leaf: '#8AA860',
  leafDark: '#76944F',
  olive: '#A3B17E',
  oliveDark: '#8C9B68',
  trunk: '#8A6242',
  wool: '#FDF9EF',
  woolShade: '#E8DEC8',
  face: '#4E4038',
  post: '#8A5F3C',
  postDark: '#6E4A2D',
  board: '#DDB27C',
  boardDark: '#B98A55',
  stone: '#D6CDBB',
  stoneDark: '#BBB09B',
  water: '#9CC7CF',
  waterLight: '#C3DFE0',
  wall: '#F6EBD6',
  wallDark: '#E0D0B3',
  opening: '#8A5F3C',
  cloth: '#D9735F',
  page: '#FFFBF0',
  pageDark: '#EBDFC6',
  letters: '#C9B99A',
  cover: '#8A6BB0',
  flowers: ['#D9735F', '#8A6BB0', '#F0C24B', '#FFFBF0'],
  shadow: 'rgba(60,70,30,0.16)',
};

export type Paint = typeof DAY;

const NIGHT: Paint = {
  sky: '#141F3D',
  skyLow: '#22305A',
  sun: '#F4E3B5',
  glow: '#E9DDBE',
  star: '#F2E9D8',
  far: '#233A57',
  farther: '#1E3050',
  fields: ['#2C4D67', '#294962', '#27465A', '#234156', '#203D53', '#1C374B'],
  seam: '#162E40',
  tuft: '#3D6670',
  road: '#B8AB8C',
  roadEdge: '#85795F',
  roadLight: '#CBBF9F',
  trail: '#6F5A96',
  leaf: '#3B6A63',
  leafDark: '#2F5855',
  olive: '#4C7272',
  oliveDark: '#3D6063',
  trunk: '#574236',
  wool: '#E9E3D6',
  woolShade: '#C2BBB0',
  face: '#2A2530',
  post: '#8A6748',
  postDark: '#684B33',
  board: '#C49A6A',
  boardDark: '#94704A',
  stone: '#7F8698',
  stoneDark: '#646B80',
  water: '#3F7391',
  waterLight: '#6C9DB3',
  wall: '#C9BEA8',
  wallDark: '#A1977F',
  opening: '#FFCF6E',
  cloth: '#B05C4E',
  page: '#FBF1DC',
  pageDark: '#D8C9A8',
  letters: '#B5A482',
  cover: '#8A6BB0',
  flowers: ['#C4705F', '#9A80C2', '#D9B04E', '#E4DCCB'],
  shadow: 'rgba(0,0,0,0.24)',
};

export const paintFor = (dark: boolean): Paint => (dark ? NIGHT : DAY);

/**
 * A wooden sign big enough to read and to tap. The words on it read at better than 7 to 1 on both. Once another way has
 * been taken, `pale` is how much of the page's colour lies over the wood, and `quiet` how much is left of the words:
 * as much as it takes for them to be read at 4.5 to 1 in every look the app has.
 */
const SIGN_DAY = { wood: '#E6C597', edge: '#C79D68', grain: '#D5B07D', nail: '#8A6A45', words: '#3A2616', post: '#B48555', postDark: '#96693F', pale: 0.44, quiet: 0.85 };
export type SignPaint = typeof SIGN_DAY;
const SIGN_NIGHT: SignPaint = { wood: '#C9A273', edge: '#9A7447', grain: '#B58D5E', nail: '#6B4F31', words: '#22150A', post: '#7D5B3C', postDark: '#61452C', pale: 0.24, quiet: 1 };
export const signPaintFor = (dark: boolean): SignPaint => (dark ? SIGN_NIGHT : SIGN_DAY);
