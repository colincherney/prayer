// Furniture artist B: the collection, the keepsakes and the six free pieces. Gathered here, drawn in files beside this one.

import type { PieceArt } from './art';
import { BEAM } from './b-beam';
import { LOW } from './b-low';
import { PLANTS } from './b-plants';
import { RUGS } from './b-rugs';
import { SEATS } from './b-seats';
import { TALL } from './b-tall';
import { WALL } from './b-wall';

export const PIECES_B: Record<string, PieceArt> = { ...RUGS, ...LOW, ...TALL, ...PLANTS, ...SEATS, ...WALL, ...BEAM };
