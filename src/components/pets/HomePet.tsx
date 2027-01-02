import React from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { MONTHLY_ROOM_NAMES, MonthlyRoomName } from '@/components/saint/monthlyRooms';
import { PrayerRoomName } from '@/components/saint/prayerRoom';
import { usePetProgress } from '@/lib/pet';

import { FullSizePals } from './FrostLordPet';
import { Pet } from './registry';

export type HomePetVariant = PrayerRoomName | 'theme';

/** The artboards the rooms are painted on. Each fills the page and is cropped, like preserveAspectRatio="xMidYMid slice". */
const SEASONAL = { w: 390, h: 844 };
const CLASSIC = { w: 402, h: 874 };

/** Where the companion stands, in its room's own artboard: how big it is, and the spot its feet are on. */
type Spot = { art: typeof SEASONAL; size: number; x: number; feet: number };

const SPOTS: Record<HomePetVariant, Spot> = {
  // on the back of the armchair, in the light of the lamp
  lamp: { art: CLASSIC, size: 190, x: 210, feet: 492 },
  // on a stack of books, on the crossbar of the window (whose scene has wall round it that the others have not)
  window: { art: { w: 482, h: 1048 }, size: 188, x: 307, feet: 563 },
  stars: { art: CLASSIC, size: 192, x: 300, feet: 322 },
  jungle: { art: CLASSIC, size: 192, x: 300, feet: 322 },
  // on the big pumpkin, the hay bale, the snowy stump, the ice rock, the mossy stump, the marble column
  halloween: { art: SEASONAL, size: 176, x: 290, feet: 318 },
  thanksgiving: { art: SEASONAL, size: 176, x: 290, feet: 318 },
  christmas: { art: SEASONAL, size: 176, x: 290, feet: 318 },
  winter: { art: SEASONAL, size: 176, x: 290, feet: 318 },
  swamp: { art: SEASONAL, size: 176, x: 290, feet: 318 },
  beloved: { art: SEASONAL, size: 158, x: 290, feet: 318 },
  // (beside the sword, by its wings)
  sword: { art: SEASONAL, size: 176, x: 290, feet: 322 },
  // the monthly rooms: each has a perch of its own, all at the same spot
  ...(Object.fromEntries(MONTHLY_ROOM_NAMES.map(n => [n, { art: SEASONAL, size: 190, x: 301, feet: 330 }])) as Record<MonthlyRoomName, Spot>),
  // (the bench and the lily pad are a little lower than the rest)
  m2027feb: { art: SEASONAL, size: 190, x: 301, feet: 336 },
  m2027jun: { art: SEASONAL, size: 190, x: 301, feet: 341 },
  // on the near hill
  theme: { art: SEASONAL, size: 200, x: 284, feet: 392 },
};

// The artboard every pet is drawn on has a little empty space under the feet.
const FEET = 0.92;

/** `art`: where the whole artboard lies, which is often taller than the page. */
export type OnPage = { size: number; x: number; feet: number; top: number; scale: number; art: { top: number; height: number } };
/** The same spot on a page of this size. */
export function spotOnPage(variant: HomePetVariant, page: { width: number; height: number }): OnPage {
  const { art, size, x, feet } = SPOTS[variant];
  const k = Math.max(page.width / art.w, page.height / art.h);
  const top = (page.height - art.h * k) / 2;
  const at = top + feet * k;
  // (on a tablet on its side the picture is as wide as the page, and your pal would be taller than it)
  const big = Math.min(size * k, page.height * 0.37);
  return { size: big, x: (page.width - art.w * k) / 2 + x * k, feet: at, top: at - (big * 260 * FEET) / 240, scale: k, art: { top, height: art.h * k } };
}

/** What the companion sits on, where the room art doesn't already give it somewhere to sit. */
function Perch({ variant, width, height, shadow }: { variant: HomePetVariant; width: number; height: number; shadow: string }) {
  const W = variant === 'window' ? 104 : 128;
  const h = 40;
  const cx = W / 2;
  const rx = W * 0.46;
  switch (variant) {
    case 'window':
      // A little stack of two books.
      return (
        <Svg width={width} height={height} viewBox={`0 0 ${W} ${h}`}>
          <Rect x={cx - 34} y={18} width={68} height={14} rx={2.5} fill="#1b2a3f" />
          <Rect x={cx - 34} y={18} width={68} height={10} rx={2.5} fill="#27384e" />
          <Rect x={cx - 31} y={29} width={62} height={2.6} rx={1.3} fill="#f3e6cc" />
          <Rect x={cx - 34} y={18} width={5} height={10} rx={2} fill="#14202f" />
          <Rect x={cx - 24} y={21.5} width={26} height={2} rx={1} fill="#f2c462" opacity={0.8} />
          <Rect x={cx - 25} y={9} width={50} height={10} rx={2.5} fill="#7a4d22" />
          <Rect x={cx - 22} y={17.2} width={44} height={2} rx={1} fill="#f3e6cc" />
          <Rect x={cx - 25} y={9} width={4} height={8} rx={1.5} fill="#54381f" />
        </Svg>
      );
    case 'stars':
      // A small cloud with the moon on it.
      return (
        <Svg width={width} height={height} viewBox={`0 0 ${W} ${h}`}>
          <Ellipse cx={cx} cy={24} rx={rx} ry={10} fill="#232a52" />
          <Ellipse cx={cx - rx * 0.46} cy={18} rx={rx * 0.42} ry={10} fill="#39426f" />
          <Ellipse cx={cx + rx * 0.44} cy={17} rx={rx * 0.44} ry={11} fill="#333c68" />
          <Ellipse cx={cx - rx * 0.02} cy={15} rx={rx * 0.56} ry={11.5} fill="#46507f" />
          <Ellipse cx={cx} cy={24.5} rx={rx * 0.86} ry={7.5} fill="#2c3460" />
          <Path d={`M${cx - rx * 0.5} 11 Q${cx - rx * 0.1} 1.5 ${cx + rx * 0.4} 9`} stroke="#8a93c4" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.8} />
        </Svg>
      );
    case 'jungle':
      return (
        <Svg width={width} height={height} viewBox={`0 0 ${W} ${h}`}>
          <Path
            d={`M${cx - rx} 22 C${cx - rx * 0.5} 4 ${cx + rx * 0.5} 4 ${cx + rx} 22 C${cx + rx * 0.5} 38 ${cx - rx * 0.5} 38 ${cx - rx} 22 Z`}
            fill="#2d7a5a"
          />
          <Path d={`M${cx - rx} 22 H${cx + rx}`} stroke="#1d5448" strokeWidth={2} />
          <Path d={`M${cx - rx * 0.4} 22 l-8 -9 M${cx + rx * 0.1} 22 l-8 10 M${cx + rx * 0.5} 22 l-6 -8`} stroke="#1d5448" strokeWidth={1.4} />
        </Svg>
      );
    case 'sword':
      // Floating by the sword's wings: a ring of light under the feet, like the ripples round the blade.
      return (
        <Svg width={width} height={height} viewBox={`0 0 ${W} ${h}`}>
          <Ellipse cx={cx} cy={20} rx={rx * 0.62} ry={5} fill="#7FDDF2" opacity={0.18} />
          <Ellipse cx={cx} cy={20} rx={rx * 0.62} ry={5} fill="none" stroke="#BFEAF6" strokeWidth={1.2} opacity={0.6} />
        </Svg>
      );
    case 'theme':
      // It stands on the hill itself; only its shadow is drawn here.
      return (
        <Svg width={width} height={height} viewBox={`0 0 ${W} ${h}`}>
          <Ellipse cx={cx - 4} cy={16} rx={rx * 0.62} ry={4.4} fill={shadow} opacity={0.24} />
        </Svg>
      );
    default:
      // The room's own perch is in its scene.
      return null;
  }
}

/**
 * The player's companion, standing in whichever room or theme is showing, on that room's own perch. `page` is how big the
 * scene is drawn: it follows the scene's crop, so its feet are on the perch on every screen. Tapping it plays its reaction.
 */
export function HomePet({ variant, page, shadow = '#000000', onTap }: {
  variant: HomePetVariant;
  page: { width: number; height: number };
  /** The color of its shadow, where the scene does not paint one. */
  shadow?: string;
  onTap?: () => void;
}) {
  const { petId, progress } = usePetProgress();
  const { size, x, feet, scale } = spotOnPage(variant, page);
  const perchW = Math.round((variant === 'window' ? 132 : 146) * scale);
  const perchH = Math.round(40 * (perchW / (variant === 'window' ? 104 : 128)));
  const petH = (size * 260) / 240;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: x - perchW / 2, top: feet - FEET * petH, width: perchW, alignItems: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: FEET * petH - (perchH * 14) / 40 }}>
        <Perch variant={variant} width={perchW} height={perchH} shadow={shadow} />
      </View>
      {/* Event companions (the bear, The Beloved) at the nook's size, so they match Selah and the others here. */}
      <FullSizePals.Provider value>
        <Pet id={petId} stage={progress.stage} size={size} interactive onTap={onTap} />
      </FullSizePals.Provider>
    </View>
  );
}
