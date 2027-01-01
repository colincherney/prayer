// What the people of Who Am I? wear and carry when the cloth comes off. What they hold comes from their own story, as
// the Bible or their Life tells it: Ruth has barley, Nehemiah the king's cup, Aaron the rod that bloomed. Somebody who
// is not on this list (the app's AI adds new people) gets plain clothes that would suit anybody.

import { seedOf } from './rules';

/** What can stand at somebody's side, with a hand on it. */
export type AtSide = 'staff' | 'crook' | 'rod' | 'ladder' | 'banner' | 'bow' | 'cross' | 'broom';
/** What can be held in both hands. */
export type InHands =
  | 'scroll' | 'book' | 'letter' | 'tablets' | 'key' | 'harp' | 'timbrel' | 'horn' | 'fish' | 'raven' | 'wool'
  | 'jar' | 'leak' | 'oil' | 'honey' | 'lamp' | 'cup' | 'bread' | 'cake' | 'fruit' | 'wheat' | 'palm' | 'branch' | 'roses' | 'lily' | 'shamrock' | 'rushes'
  | 'ark' | 'tent' | 'hammer' | 'coins' | 'gift' | 'cloth' | 'coat' | 'cord' | 'rope' | 'baby' | 'cradle' | 'heart';

export type Look = {
  /** From light (0) to dark (3). */
  skin: 0 | 1 | 2 | 3;
  robe: string;
  /** A band along the hem. */
  trim?: string;
  /** A coat of many colours. */
  stripes?: readonly string[];
  /** Little golden bells around the hem. */
  bells?: true;
  /** A cloak, open at the front. */
  over?: string;
  belt?: string;
  head: {
    wear: 'cloth' | 'veil' | 'nun' | 'hood' | 'hair' | 'long' | 'bald' | 'turban' | 'mitre' | 'helmet';
    color: string;
    band?: string;
  };
  crown?: true;
  beard?: { color: string; long?: true };
  holds?: AtSide | InHands;
  /** An animal that goes with their story. */
  beside?: 'lion' | 'sheep' | 'donkey' | 'bear' | 'duck' | 'bird';
  asleep?: true;
  /** A child, or somebody who had to climb a tree to see. */
  small?: true;
  /** On top of a pillar. */
  up?: true;
  /** Somebody who stands beside them. */
  brother?: Look;
};

type Head = Look['head'];
const cloth = (color: string, band?: string): Head => ({ wear: 'cloth', color, band });
const veil = (color: string, band?: string): Head => ({ wear: 'veil', color, band });
const nun = (color: string): Head => ({ wear: 'nun', color });
const hood = (color: string): Head => ({ wear: 'hood', color });
const hair = (color: string): Head => ({ wear: 'hair', color });
const long = (color: string): Head => ({ wear: 'long', color });
const bald = (color: string): Head => ({ wear: 'bald', color });
const turban = (color: string, jewel?: string): Head => ({ wear: 'turban', color, band: jewel });
const mitre = (color: string): Head => ({ wear: 'mitre', color });
const helmet = (color: string, crest: string): Head => ({ wear: 'helmet', color, band: crest });
const short = (color: string) => ({ color });
const full = (color: string) => ({ color, long: true as const });

const BLACK = '#2E2420';
const BROWN = '#4A3022';
const RED = '#8A4426';
const GREY = '#A9A093';
const WHITE = '#EDE6DA';
const CREAM = '#F0E2C4';
const LINEN = '#EADFC9';
const GOLD = '#E8B94A';
const HABIT = '#7A5A40';
const NIGHT = '#443E50';
const ROPE = '#F0E6D2';

const LOOKS: Readonly<Record<string, Look>> = {
  // the Old Testament
  Adam: { skin: 1, robe: '#A9794F', belt: '#6F9A55', head: hair(BROWN), beard: short(BROWN), beside: 'bird' },
  Eve: { skin: 1, robe: '#6F9A55', belt: '#4F7A3C', head: long('#5A3A26'), holds: 'fruit' },
  Methuselah: { skin: 1, robe: '#8E8AA8', belt: '#5A4636', head: bald(WHITE), beard: full(WHITE), holds: 'cake' },
  Noah: { skin: 1, robe: '#B98A5A', belt: '#7A4E2E', head: cloth(CREAM, '#9C5A3C'), beard: full(WHITE), holds: 'ark' },
  Abraham: { skin: 1, robe: '#A8543F', belt: '#E8D5A8', head: cloth('#E8D5A8', '#5B7EA6'), beard: full('#D8D2C6'), holds: 'staff' },
  Sarah: { skin: 1, robe: '#B5697F', head: veil(CREAM, '#C9A24A'), holds: 'bread' },
  Hagar: { skin: 2, robe: '#D9A441', belt: '#8A4B3A', head: veil('#8A4B3A', '#F0C878'), holds: 'jar' },
  Rebekah: { skin: 1, robe: '#4F9C7A', belt: '#E8D5A8', head: veil('#E8C9A0', '#C9655A'), holds: 'jar' },
  Jacob: { skin: 1, robe: '#5B7EA6', belt: '#E8D5A8', head: cloth('#C9A97A', '#7A4E2E'), holds: 'ladder' },
  Rachel: { skin: 1, robe: '#E0A94F', belt: '#7A4E2E', head: veil('#C2607E', CREAM), holds: 'crook', beside: 'sheep' },
  Joseph: { skin: 1, robe: '#C9655A', stripes: ['#D9A441', '#4F9C7A', '#C9655A', '#4B9BC4', '#F0E2C4', '#8A6BB0', '#D9735F'], head: hair(BLACK) },
  Jochebed: { skin: 1, robe: '#8A6BB0', head: veil('#D8C7E8', CREAM), holds: 'cradle' },
  Moses: { skin: 1, robe: '#B5493F', over: '#E0CFA8', head: hair('#DCD5C8'), beard: full('#DCD5C8'), holds: 'tablets' },
  Miriam: { skin: 1, robe: '#3F8C8C', belt: GOLD, head: veil('#E0A94F', CREAM), holds: 'timbrel' },
  Aaron: { skin: 1, robe: '#3F6FB0', bells: true, belt: GOLD, head: turban('#FBF6EA', GOLD), beard: full('#D8D2C6'), holds: 'rod' },
  Bezaleel: { skin: 2, robe: '#B07C4E', belt: '#5A3A26', head: cloth('#4F9C7A', CREAM), beard: short(BLACK), holds: 'hammer' },
  Joshua: { skin: 2, robe: '#C9655A', over: '#7A3B33', belt: '#5A3A26', head: hair(BLACK), beard: short(BLACK), holds: 'horn' },
  Rahab: { skin: 2, robe: '#7A4FA3', belt: '#E8D5A8', head: long(BLACK), holds: 'cord' },
  Balaam: { skin: 1, robe: '#6F7FB5', belt: GOLD, head: turban('#E8D5A8', '#4F9C7A'), beard: full(BLACK), beside: 'donkey' },
  Deborah: { skin: 2, robe: '#4B7F94', belt: GOLD, head: veil('#E8E0CC', '#4B7F94'), holds: 'palm' },
  Gideon: { skin: 2, robe: '#8A7A4A', belt: '#5A3A26', head: cloth('#E8D5A8', '#8A4B3A'), beard: short(BROWN), holds: 'wool' },
  Samson: { skin: 1, robe: '#D9883F', belt: '#5A3A26', head: long('#3A241A'), beard: short('#3A241A'), holds: 'honey' },
  Ruth: { skin: 1, robe: '#7FA0C9', belt: CREAM, head: veil(CREAM, '#7FA0C9'), holds: 'wheat' },
  Naomi: { skin: 1, robe: '#7A7488', head: veil('#BDB4C8', CREAM), holds: 'baby' },
  Hannah: { skin: 1, robe: '#C2607E', belt: CREAM, head: veil('#F4D9C0', '#C2607E'), holds: 'coat' },
  Samuel: { skin: 1, robe: LINEN, belt: '#C9655A', head: hair(BROWN), holds: 'lamp', small: true },
  David: { skin: 1, robe: '#7A8F4A', belt: '#7A4E2E', head: hair(RED), holds: 'harp', beside: 'sheep' },
  Jonathan: { skin: 1, robe: '#4F7FB0', trim: GOLD, belt: GOLD, head: hair(BROWN), holds: 'bow' },
  Abigail: { skin: 1, robe: '#D98A6A', belt: '#7A3B33', head: veil('#7A3B33', '#F4D9C0'), holds: 'bread', beside: 'donkey' },
  Solomon: { skin: 1, robe: '#7A4FA3', trim: GOLD, belt: GOLD, head: hair(BLACK), crown: true, beard: short(BLACK), holds: 'scroll' },
  'Queen of Sheba': { skin: 3, robe: '#D9883F', trim: '#F4D27A', belt: '#7A3B8C', head: long('#241A18'), crown: true, holds: 'gift' },
  Elijah: { skin: 2, robe: '#9A7B52', over: '#6B4F38', belt: '#3A2A22', head: long('#8E857A'), beard: full(GREY), holds: 'raven' },
  Elisha: { skin: 1, robe: '#7F9A8A', over: '#6B4F38', head: bald('#5A4636'), beard: short('#5A4636'), holds: 'oil' },
  Naaman: { skin: 1, robe: '#A8743A', over: '#8C2F2A', belt: '#5A3A26', head: helmet('#C9974A', '#B5493F'), beard: short(BLACK) },
  Huldah: { skin: 1, robe: '#9A5A7A', head: veil('#E8D5A8', '#9A5A7A'), holds: 'scroll' },
  Isaiah: { skin: 1, robe: '#5B7EA6', over: '#E0CFA8', head: cloth(CREAM, '#5B7EA6'), beard: full(GREY), holds: 'scroll' },
  Jeremiah: { skin: 1, robe: '#7A6A5A', belt: '#C9B48A', head: cloth('#8FA0A8', '#5A4636'), beard: full('#5A4636'), holds: 'jar' },
  'Ebed-melech': { skin: 3, robe: '#3F8C8C', trim: GOLD, belt: GOLD, head: turban('#F6EBD3', '#C9655A'), holds: 'rope' },
  Daniel: { skin: 1, robe: '#B5493F', trim: GOLD, belt: GOLD, head: hair(BLACK), beard: short(BLACK), beside: 'lion' },
  Nebuchadnezzar: { skin: 1, robe: '#34508C', over: '#7A3B8C', trim: GOLD, belt: GOLD, head: long(BLACK), crown: true, beard: full(BLACK) },
  Jonah: { skin: 1, robe: '#4B9BC4', belt: '#7A4E2E', head: hair(BROWN), beard: short(BROWN), holds: 'fish' },
  Nehemiah: { skin: 1, robe: '#4F9C7A', belt: GOLD, head: turban('#C9655A', GOLD), beard: short(BLACK), holds: 'cup' },
  Job: { skin: 1, robe: '#8E857A', belt: '#5A4636', head: cloth('#C9BEA8', '#7A6A5A'), beard: full('#D8D2C6'), beside: 'sheep' },
  Esther: { skin: 1, robe: '#C2607E', trim: GOLD, belt: GOLD, head: long('#3A241A'), crown: true },
  'Shiphrah and Puah': {
    skin: 1, robe: '#4F8A8A', belt: CREAM, head: long(BLACK), holds: 'baby',
    brother: { skin: 2, robe: '#C2607E', belt: CREAM, head: veil(CREAM, '#C2607E'), holds: 'baby' },
  },
  'Daughters of Zelophehad': {
    skin: 1, robe: '#4F9C7A', belt: GOLD, head: long(BLACK), holds: 'scroll',
    brother: { skin: 1, robe: '#C9655A', belt: CREAM, head: veil(CREAM, '#C9655A') },
  },
  Saul: { skin: 1, robe: '#7A3B33', trim: GOLD, belt: GOLD, head: hair(BLACK), crown: true, beard: full(BLACK) },

  // the New Testament
  'Mary, mother of Jesus': { skin: 1, robe: '#F1E7D3', belt: '#5E93CC', head: veil('#5E93CC', CREAM) },
  'Joseph of Nazareth': { skin: 1, robe: '#8A6B45', belt: '#E8D5A8', head: cloth('#C9A97A', '#5A3A26'), beard: short(BROWN), holds: 'hammer' },
  Elizabeth: { skin: 1, robe: '#6F8F7A', head: veil('#E8E0CC', '#6F8F7A'), holds: 'baby' },
  Anna: { skin: 1, robe: '#7A7F99', head: veil('#C9C4D4', CREAM), holds: 'staff' },
  'John the Baptist': { skin: 2, robe: '#A8743A', belt: '#4A2F20', head: long('#3A241A'), beard: full('#3A241A'), holds: 'honey' },
  Peter: { skin: 1, robe: '#4B7FB5', over: '#D9A441', head: hair(GREY), beard: short(GREY), holds: 'key' },
  Andrew: { skin: 1, robe: '#4F8A6A', belt: '#7A4E2E', head: hair('#6B4A33'), beard: full('#6B4A33'), holds: 'fish' },
  'John the Apostle': { skin: 1, robe: '#5FA37A', over: '#C9554A', head: hair('#7E4F2E'), holds: 'scroll' },
  Matthew: { skin: 1, robe: '#8A6BB0', belt: GOLD, head: turban('#E8D5A8', '#8A6BB0'), beard: short(BROWN), holds: 'coins' },
  Thomas: { skin: 2, robe: '#C98A4B', over: '#5B7EA6', head: hair(BLACK), beard: short(BLACK) },
  Lazarus: { skin: 1, robe: '#EFE7D8', trim: '#DDD0B8', belt: '#DDD0B8', head: cloth('#F8F2E6', '#DDD0B8'), beard: short('#5A4636') },
  Martha: { skin: 1, robe: '#C98A6A', belt: CREAM, head: veil('#5B8F8F', CREAM), holds: 'bread' },
  'Mary of Bethany': { skin: 1, robe: '#9B8AC9', head: veil(CREAM, '#9B8AC9'), holds: 'oil' },
  'Mary Magdalene': { skin: 1, robe: '#B5493F', belt: CREAM, head: long(RED), holds: 'jar' },
  Zacchaeus: { skin: 1, robe: '#4F9C7A', trim: GOLD, belt: GOLD, head: turban('#D9735F', GOLD), beard: short(BLACK), holds: 'branch', small: true },
  Nicodemus: { skin: 1, robe: '#46588A', trim: '#C9B48A', head: cloth('#E8E0CC', '#46588A'), beard: full(GREY), holds: 'lamp' },
  Bartimaeus: { skin: 2, robe: '#8A7A5A', belt: '#5A4636', head: hair(BLACK), beard: short(BLACK), holds: 'staff' },
  'Simon of Cyrene': { skin: 2, robe: '#C9883F', belt: '#5A3A26', head: hair(BLACK), beard: short(BLACK), holds: 'cross' },
  Stephen: { skin: 1, robe: LINEN, trim: '#C9655A', belt: '#C9655A', head: hair(BROWN), holds: 'bread' },
  'Philip the Evangelist': { skin: 1, robe: '#D9A441', belt: '#7A3B33', head: hair(BLACK), beard: short(BLACK), holds: 'scroll' },
  'Man of Ethiopia': { skin: 3, robe: '#7A4FA3', trim: GOLD, belt: GOLD, head: turban('#F6EBD3', GOLD), holds: 'scroll' },
  Paul: { skin: 1, robe: '#5F7F5A', over: '#B5493F', head: bald(BROWN), beard: full(BROWN), holds: 'scroll' },
  Barnabas: { skin: 1, robe: '#B07C4E', belt: '#E8D5A8', head: cloth('#7FA0C9', CREAM), beard: full('#6B4A33'), holds: 'coins' },
  Timothy: { skin: 1, robe: '#7FA0C9', belt: '#7A4E2E', head: hair('#5A3A26'), holds: 'book' },
  Luke: { skin: 1, robe: '#9C5A3C', over: '#7F9A8A', head: hair(BROWN), beard: short(BROWN), holds: 'book' },
  Cornelius: { skin: 1, robe: '#C9C3B6', over: '#B5352E', belt: '#7A4E2E', head: helmet('#B9BFC9', '#C9473F') },
  Tabitha: { skin: 1, robe: '#D08A78', belt: CREAM, head: veil(CREAM, '#4B9BC4'), holds: 'coat' },
  Lydia: { skin: 1, robe: '#8A4A9E', trim: GOLD, belt: GOLD, head: veil('#C9A6DB', CREAM), holds: 'cloth' },
  Priscilla: { skin: 1, robe: '#4F8A8A', belt: '#E8D5A8', head: long('#5A3A26'), holds: 'tent' },
  Phoebe: { skin: 1, robe: '#D9A25A', belt: '#7A3B33', head: veil('#5B7EA6', CREAM), holds: 'letter' },
  // (her name is the Greek for a rose)
  Rhoda: { skin: 1, robe: '#D9859A', belt: CREAM, head: long('#3A241A'), holds: 'roses', small: true },
  Eutychus: { skin: 1, robe: '#8A9A5A', belt: '#7A4E2E', head: hair(BLACK), asleep: true },
  'Shepherds of Bethlehem': {
    skin: 1, robe: '#8A6B45', belt: '#5A3A26', head: cloth('#E8D5A8', '#9C5A3C'), beard: full(GREY), holds: 'staff',
    brother: { skin: 2, robe: '#6F8F7A', belt: '#5A3A26', head: cloth('#C9A97A', '#5A3A26'), beard: short(BLACK), holds: 'wool' },
  },
  'Wise men from the east': {
    skin: 1, robe: '#34508C', trim: GOLD, belt: GOLD, head: turban('#E8D5A8', '#C9655A'), beard: full(GREY), holds: 'gift',
    brother: { skin: 3, robe: '#8A4A9E', trim: GOLD, head: turban('#F6EBD3', GOLD), beard: short(BLACK), holds: 'oil' },
  },
  'Boy with five loaves': { skin: 1, robe: '#D9A441', belt: '#7A4E2E', head: hair(BROWN), holds: 'bread', small: true },
  'Jairus’s daughter': { skin: 1, robe: '#D9859A', belt: CREAM, head: long(BROWN), small: true },
  'Euodia and Syntyche': {
    skin: 1, robe: '#8A6BB0', belt: CREAM, head: long('#5A3A26'),
    brother: { skin: 1, robe: '#D9A25A', belt: '#7A3B33', head: veil('#5B7EA6', CREAM) },
  },

  // the saints after them
  'Francis of Assisi': { skin: 1, robe: HABIT, belt: ROPE, head: hood(HABIT), beard: short('#3A241A'), beside: 'bird' },
  Nicholas: { skin: 1, robe: LINEN, trim: GOLD, over: '#B5352E', head: mitre('#C9473F'), beard: full('#F3EEE4'), holds: 'gift' },
  Patrick: { skin: 0, robe: LINEN, trim: GOLD, over: '#3F8A55', head: mitre('#4F9C66'), beard: full('#D8D2C6'), holds: 'shamrock' },
  Augustine: { skin: 2, robe: NIGHT, over: '#D9A441', head: mitre('#F6EBD3'), beard: short(BLACK), holds: 'book' },
  Monica: { skin: 2, robe: '#5A5570', head: nun('#3F3A52') },
  Benedict: { skin: 1, robe: NIGHT, head: hood(NIGHT), beard: full(WHITE), holds: 'book' },
  'Brigid of Kildare': { skin: 0, robe: LINEN, over: '#4F8A6A', head: nun('#4F8A6A'), holds: 'rushes' },
  'Joan of Arc': { skin: 0, robe: '#B4BBC8', belt: '#7A4E2E', head: hair(BROWN), holds: 'banner' },
  'Thérèse of Lisieux': { skin: 0, robe: '#6B4A33', over: '#F1E7D3', head: nun(NIGHT), holds: 'roses' },
  'Clare of Assisi': { skin: 0, robe: '#8A6B4A', belt: ROPE, head: nun(NIGHT), holds: 'lamp' },
  'Anthony of Padua': { skin: 1, robe: HABIT, belt: ROPE, head: hair(BROWN), holds: 'lily' },
  'Basil the Great': { skin: 1, robe: '#8A4A6B', over: '#F1E7D3', head: hair(BLACK), beard: full(BLACK), holds: 'bread' },
  'John Chrysostom': { skin: 1, robe: '#F1E7D3', over: '#C9A24A', head: bald('#6B4A33'), beard: short('#6B4A33'), holds: 'book' },
  'Moses the Black': { skin: 3, robe: '#6B5442', head: hood('#54412F'), beard: full('#E2DBCD'), holds: 'leak' },
  'Mary of Egypt': { skin: 2, robe: '#A89878', over: '#7A6048', head: long('#D8D2C6'), holds: 'bread' },
  'Seraphim of Sarov': { skin: 0, robe: '#DCCDB0', belt: '#8A7A5A', head: long('#C4BCAE'), beard: full(WHITE), beside: 'bear' },
  'Cyril and Methodius': {
    skin: 1, robe: NIGHT, head: hood(NIGHT), beard: full(BROWN), holds: 'scroll',
    brother: { skin: 1, robe: LINEN, over: '#8A6BB0', head: bald(GREY), beard: full(GREY), holds: 'book' },
  },
  Cecilia: { skin: 1, robe: '#DE9A8C', trim: GOLD, belt: GOLD, head: veil('#F6EBD3', GOLD), holds: 'harp' },
  'Kateri Tekakwitha': { skin: 2, robe: '#B98A5A', trim: '#C9655A', over: '#4B7F94', head: long('#1F1A1C'), holds: 'lily' },
  'Josephine Bakhita': { skin: 3, robe: '#4F4658', head: nun(NIGHT), holds: 'heart' },
  'Martin de Porres': { skin: 3, robe: '#F1E7D3', over: NIGHT, head: hair('#1F1A1C'), holds: 'broom' },
  'Teresa of Ávila': { skin: 1, robe: '#6B4A33', head: nun(NIGHT), holds: 'book' },
  'Catherine of Siena': { skin: 1, robe: '#F1E7D3', over: NIGHT, head: nun('#F6EFE0'), holds: 'letter' },
  Cuthbert: { skin: 0, robe: '#6B7A5A', head: hood('#5A6A4A'), beard: short('#8A6B4A'), beside: 'duck' },
  'Simeon Stylites': { skin: 1, robe: '#8A6B4F', head: hood('#6B5240'), beard: full(WHITE), up: true },
};

/** Clothes that would suit anybody, man or woman, young or old: a robe, and a cloth over the head. */
const PLAIN: readonly (readonly [robe: string, cloth: string, band: string])[] = [
  ['#C9655A', '#7C86D6', '#F6EBD3'],
  ['#4F9C7A', '#E8D5A8', '#9C5A3C'],
  ['#5B7EA6', '#F0E2C4', '#C9655A'],
  ['#D9A441', '#3F8C8C', '#F6EBD3'],
  ['#8A6BB0', '#E8C9A0', '#5A4636'],
  ['#B98A5A', '#C2607E', '#F6EBD3'],
];

/** Everybody who has clothes of their own. */
export const DRESSED: readonly string[] = Object.keys(LOOKS);

/** How somebody is dressed. Plain clothes are always the same ones for the same name. */
export function lookOf(name: string): Look {
  // (not just LOOKS[name]: that finds something for "constructor" too)
  if (DRESSED.includes(name)) return LOOKS[name];
  const seed = seedOf(name);
  const [robe, color, band] = PLAIN[seed % PLAIN.length];
  return { skin: ((seed >>> 8) % 4) as Look['skin'], robe, head: cloth(color, band) };
}
