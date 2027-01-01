// Every drawing of the room in one place. Each artist keeps a file of their own (a.tsx, b.tsx) that gathers what they
// have drawn; what nobody has drawn yet is shown as it looks in the old nook (room/Piece.tsx).

import { PIECES_A } from './a';
import type { PieceArt } from './art';
import { PIECES_B } from './b';
import { CHURCH_ART } from './church';
import { FREE_ART } from './free';
import { MODEL_PIECES } from './model';

const ART: Record<string, PieceArt> = { ...MODEL_PIECES, ...FREE_ART, ...CHURCH_ART, ...PIECES_A, ...PIECES_B };

export const artOf = (id: string): PieceArt | undefined => ART[id];
