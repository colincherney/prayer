import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import type { HomeLook } from '@/components/home/look';
import { PalTag } from '@/components/home/PalTag';
import { MONTHLY_ROOM_NAMES, MonthlyRoomName } from '@/components/saint/monthlyRooms';
import { PrayerRoomName } from '@/components/saint/prayerRoom';
import { usePetProgress } from '@/lib/pet';

import { FullSizePals } from './FrostLordPet';
import { OnItsGround } from './petMotion';
import { Pet, type PetId } from './registry';

export type HomePetVariant = PrayerRoomName | 'theme';

/** The artboards the rooms are painted on. Each fills the page and is cropped, like preserveAspectRatio="xMidYMid slice". */
const SEASONAL = { w: 390, h: 844 };
const CLASSIC = { w: 402, h: 874 };

/**
 * Where the companion stands, in its room's own artboard: how big it is, and the spot its feet are on. `shade`: the ground
 * there, in shadow, and `wide`: how far that shadow goes without falling off an edge. `tag`: how far under its feet its name
 * hangs, clear of what it stands on.
 */
type Spot = { art: typeof SEASONAL; size: number; x: number; feet: number; shade?: string; wide?: number; tag?: number };

const SPOTS: Record<HomePetVariant, Spot> = {
  // on the back of the armchair, in the light of the lamp
  lamp: { art: CLASSIC, size: 190, x: 210, feet: 490, shade: '#1E2C3E', wide: 82, tag: 62 },
  // on a stack of books, on the crossbar of the window (whose scene has wall round it that the others have not)
  window: { art: { w: 482, h: 1048 }, size: 188, x: 307, feet: 556, shade: '#3A200A', wide: 56, tag: 42 },
  // on the near hill, on a bough
  stars: { art: CLASSIC, size: 192, x: 300, feet: 324, shade: '#0B1022', tag: 34 },
  jungle: { art: CLASSIC, size: 192, x: 300, feet: 323, shade: '#0A2418', tag: 44 },
  // on the big pumpkin, the hay bale, the snowy stump, the ice rock, the mossy stump, the marble column
  halloween: { art: SEASONAL, size: 176, x: 290, feet: 317, shade: '#5A210A', wide: 74, tag: 65 },
  thanksgiving: { art: SEASONAL, size: 176, x: 290, feet: 317, shade: '#6E4A12' },
  christmas: { art: SEASONAL, size: 176, x: 290, feet: 317, shade: '#5F7FB0', wide: 74 },
  winter: { art: SEASONAL, size: 176, x: 290, feet: 317, shade: '#4F78B4', wide: 74 },
  swamp: { art: SEASONAL, size: 176, x: 290, feet: 317, shade: '#16240F', wide: 74 },
  beloved: { art: SEASONAL, size: 158, x: 290, feet: 317, shade: '#8E6A5C', wide: 64, tag: 36 },
  // (beside the sword, by its wings, on light)
  sword: { art: SEASONAL, size: 176, x: 290, feet: 322, shade: '#E6FBFF', wide: 104, tag: 20 },
  // the monthly rooms: each has a perch of its own, all at the same spot
  ...(Object.fromEntries(MONTHLY_ROOM_NAMES.map(n => [n, { art: SEASONAL, size: 190, x: 301, feet: 330 }])) as Record<MonthlyRoomName, Spot>),
  // (on snow and on a cloud the shadow is not a dark one; the bench and the lily pad are a little lower than the rest)
  m2027jan: { art: SEASONAL, size: 190, x: 301, feet: 330, shade: '#5F7FB0' },
  m2027feb: { art: SEASONAL, size: 190, x: 301, feet: 336 },
  m2027may: { art: SEASONAL, size: 190, x: 301, feet: 330, shade: '#B98A55', tag: 46 },
  m2027jun: { art: SEASONAL, size: 190, x: 301, feet: 341, tag: 30 },
  // on the near hill
  theme: { art: SEASONAL, size: 200, x: 284, feet: 401, wide: 78, tag: 34 },
};

// Where their feet are on the artboard they are all drawn on (240 x 260), and who stands a little higher than the rest (or, on books, lower).
const FEET = 239 / 260;
const HIGHER: Partial<Record<PetId, [number, number, number]>> = { lamb: [6, 7, 7], dove: [0, 9, 0], dragon: [17, 0, 0], rat: [0, 0, -13] };

/** `art`: where the whole artboard lies, which is often taller than the page. */
type OnPage = { size: number; x: number; feet: number; top: number; scale: number; art: { top: number; height: number } };
/** The same spot on a page of this size. */
export function spotOnPage(variant: HomePetVariant, page: { width: number; height: number }): OnPage {
  const { art, size, x, feet } = SPOTS[variant];
  const k = Math.max(page.width / art.w, page.height / art.h);
  const top = (page.height - art.h * k) / 2;
  const at = top + feet * k;
  // (on a tablet on its side the picture is as wide as the page, and your pal would be taller than it)
  const big = Math.round(Math.min(size * k, page.height * 0.37));
  return { size: big, x: (page.width - art.w * k) / 2 + x * k, feet: at, top: at - (big * 260 * FEET) / 240, scale: k, art: { top, height: art.h * k } };
}

/** What stands before the scene: the ledge, and the things on it. */
type Before = { free: number; board: number; candles: { left: number; right: number; flame: number; letters: { right: number; above: number } } };
/**
 * Where its name hangs: under your pal, on what it stands on. Where the candles on the ledge come up that far, beside it; but in the
 * middle of the room, or past the candles (a tablet on its side), it hangs next to them, as low as the board lets it. `free`, `board`:
 * how far down the page nothing stands in front of the scene, and where the board begins. `text`: how much larger than usual text is, which the tag
 * grows with. `top`: the upper edge of the tag, with a little air.
 */
export function tagOnPage(variant: HomePetVariant, { x, feet, size, scale }: OnPage, pageWidth: number, { free, board, candles }: Before, text: number) {
  const { tag = 58 } = SPOTS[variant];
  const zoom = Math.min(1.5, Math.max(1, scale));
  const half = (9 * Math.min(1.5, text) + 3) * zoom;
  const next = x < pageWidth * 0.6 || x - 40 * zoom > candles.right;
  const beside = !next && feet + tag * scale + half > free;
  const y = beside ? feet + 8 * scale : next ? Math.min(feet + tag * scale, board - half - 6 * zoom) : feet + tag * scale;
  const at = beside ? Math.min(x - size * 0.2, candles.left) : x;
  // How wide a long name may make it. Beside the perch there is a picture to leave alone: the cross, the bear. And it is not to
  // reach behind the things on the board where it hangs as low as they stand, nor off the page.
  const past = at > candles.right;
  const from = past ? candles.right : y + half > board - candles.letters.above + 3 ? candles.letters.right : 0;
  const to = !past && y + half > free + 6 ? candles.flame : pageWidth;
  const room = (beside ? at - from : 2 * Math.min(at - from, to - at)) / zoom;
  const wide = Math.max(72, Math.min(beside && text <= 1 ? 104 : 148, room));
  return { beside, zoom, wide, x: at, y, top: y - half - 5 * zoom };
}

/** Where it touches what it stands on: a soft shadow in the color of that ground. (`light`: it floats, on a disc of light.) */
function Contact({ width, height, color, light }: { width: number; height: number; color: string; light: boolean }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 100 18" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="underfoot" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={0.62} />
          <Stop offset="0.55" stopColor={color} stopOpacity={0.4} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={50} cy={9} rx={50} ry={9} fill="url(#underfoot)" />
      {light ? <Ellipse cx={50} cy={9} rx={45} ry={7.6} fill={color} fillOpacity={0.55} stroke="#FFFFFF" strokeWidth={1} /> : null}
    </Svg>
  );
}

/**
 * The player's companion, standing in whichever room or theme is showing, on that room's own perch, with its name on a tag.
 * `page` is how big the scene is drawn: it follows the scene's crop, so its feet are on the perch on every screen. Tapping
 * it plays its reaction.
 */
export function HomePet({ variant, page, look, before }: {
  variant: HomePetVariant;
  page: { width: number; height: number };
  look: HomeLook;
  before: Before;
}) {
  const { petId, name, progress } = usePetProgress();
  const { fontScale } = useWindowDimensions();
  const spot = spotOnPage(variant, page);
  const { size, x, feet, scale } = spot;
  const { shade = '#10141F', wide = 84 } = SPOTS[variant];
  const under = { width: Math.round(wide * scale), height: Math.round(13 * scale) };
  const petH = (size * 260) / 240;
  const higher = ((HIGHER[petId]?.[progress.stage - 1] ?? 0) * size) / 240;
  const tag = tagOnPage(variant, spot, page.width, before, fontScale);
  return (
    <>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: x - size / 2, top: feet + higher - FEET * petH }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: (size - under.width) / 2, top: FEET * petH - higher - under.height / 2 }}>
          <Contact {...under} color={variant !== 'theme' ? shade : look.statusBar === 'light-content' ? look.ground : look.wood} light={variant === 'sword'} />
        </View>
        {/* Event companions (the bear, The Beloved) at the nook's size, so they match Selah and the others here. */}
        <FullSizePals.Provider value>
          <OnItsGround.Provider value>
            <Pet id={petId} stage={progress.stage} size={size} interactive />
          </OnItsGround.Provider>
        </FullSizePals.Provider>
      </View>
      <PalTag look={look} id={petId} name={name} level={progress.level} beside={tag.beside} wide={tag.wide} zoom={tag.zoom} x={tag.x} y={tag.y} />
    </>
  );
}
