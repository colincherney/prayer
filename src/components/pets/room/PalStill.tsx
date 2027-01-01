// The pal as it simply sits there, its feet on its own (0, 0). Used where it has no life of its own: small pictures, and
// until it has come home (PalInRoom.tsx).

import React, { memo, useContext } from 'react';
import { View } from 'react-native';

import { FullSizePals } from '../FrostLordPet';
import { Acting } from '../petActing';
import { PetMotion } from '../petMotion';
import type { PipStage } from '../PipLamb';
import { Pet, type PetId } from '../registry';
import { PAL } from './space';

/** Every pal is drawn on a sheet 240 by 260 with its feet at 239. */
const TALL = 260 / 240;
const FEET = (239 / 260) * TALL;

export const PalStill = memo(function PalStill({ petId, stage, px }: { petId: PetId; stage: PipStage; px: number }) {
  const size = PAL * px;
  const moving = useContext(PetMotion);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -size / 2, top: -size * FEET, width: size, height: size * TALL }}>
      <Acting petId={petId} size={size}>
        <FullSizePals.Provider value>
          <Pet id={petId} stage={stage} size={size} animated={moving} />
        </FullSizePals.Provider>
      </Acting>
    </View>
  );
});
