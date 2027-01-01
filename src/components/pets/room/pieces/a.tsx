// Furniture artist A: the pieces of nookData.ts, drawn again for the room. Gathered here, drawn in files beside this one.

import { AIR_ART } from './a-air';
import { AUTUMN_ART } from './a-autumn';
import { GREEN_ART } from './a-green';
import type { PieceArt } from './art';

export const PIECES_A: Record<string, PieceArt> = { ...AUTUMN_ART, ...GREEN_ART, ...AIR_ART };
