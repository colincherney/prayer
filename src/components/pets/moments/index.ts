// Every pal's moments in the Prayer Nook, by the pal's id. A pal that is not here yet simply lies there and breathes.

import type { PetId } from '../registry';
import { BELOVED } from './beloved';
import { DONKEY } from './donkey';
import { DOVE } from './dove';
import { DRAGON } from './dragon';
import { EMBER } from './ember';
import { FROST_LORD } from './frostLord';
import { GLADI } from './gladi';
import { LAMB } from './lamb';
import { LION } from './lion';
import { PUMPKIN } from './pumpkin';
import { TURKEY } from './turkey';
import type { PalMoments } from './types';
import { VESPER } from './vesper';

export const MOMENTS: Partial<Record<PetId, PalMoments>> = {
  lamb: LAMB,
  dove: DOVE,
  lion: LION,
  ember: EMBER,
  dragon: DRAGON,
  pumpkin: PUMPKIN,
  turkey: TURKEY,
  donkey: DONKEY,
  frostLord: FROST_LORD,
  beloved: BELOVED,
  vesper: VESPER,
  gladi: GLADI,
};
