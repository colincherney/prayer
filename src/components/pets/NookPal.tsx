import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Ellipse } from 'react-native-svg';

import { useBelovedForm } from '@/lib/belovedForm';
import { useAccountLevel } from '@/lib/pet';

import { useMotionEnabled } from './anim';
import { LayeredSvg } from './LayeredSvg';
import type { LieEyes } from './lyingParts';
import { MOMENTS } from './moments';
import { NOOK_BOX, NOOK_FEET, NOOK_MIDDLE, drawPal } from './moments/draw';
import { restFrom, type Act, type MomentKind } from './moments/types';
import { momentKeeper, rememberXp, seenXp, type Keeper } from './nookMoments';
import { PetMotion } from './petMotion';
import type { PipStage } from './PipLamb';
import type { PetId } from './registry';

/** The lying-down drawing fills most of the nook's pet box, with its feet a little above the bottom of it, on the rug. */
const WIDE = 1.1 / 182;
const FEET = 0.965;
/** One breath: Breath in lyingParts.tsx, by day and at night, and the two whose body has a loop of its own. */
const breathOf = (id: PetId, night: boolean) => (id === 'dragon' ? 3200 : id === 'pumpkin' ? 3000 : night ? 5200 : 3600);
/** A tap makes it hop first (Nook.tsx). */
const HOP_MS = 850;

type Props = {
  petId: PetId;
  stage: PipStage;
  /** The box it lives in, in dp: as wide as it is high. The pal may reach out of it. */
  size: number;
  /** At night it sleeps, with a pillow under its head, and most of its moments are about that. */
  night: boolean;
  /** Just tapped: it looks at you for a moment, or at what hangs over its head. */
  awake?: boolean;
  lookUp?: boolean;
  /** A lamp is near: a warm patch on the lamb's fleece. */
  warm?: boolean;
  /** How often it was tapped. Each tap asks for its next moment. */
  taps?: number;
  /** False where it is only part of a picture (the store): then it lies there and breathes. */
  lively?: boolean;
};

/** How much XP there was when the nook was last seen, kept on the phone, so that a prayer said on another tab counts. */
const XP_KEY = 'nook.seenXp';
let remembered: Promise<void> | null = null;
async function noteXp(xp: number) {
  remembered ??= AsyncStorage.getItem(XP_KEY)
    .then(raw => {
      if (raw !== null && Number.isFinite(Number(raw))) rememberXp(Number(raw));
    })
    .catch(() => {});
  await remembered;
  seenXp(xp);
  AsyncStorage.setItem(XP_KEY, String(xp)).catch(() => {});
}

/** What the pal is doing (null: breathing), since how long it has been lying there, and whether it was woken for it. */
type Doing = { kind: MomentKind | null; since: number; woken: boolean };
const NOTHING: Doing = { kind: null, since: 0, woken: false };

/**
 * Your pal in the Prayer Nook. It lies on the rug and breathes, and every so often it does one small thing of its own
 * (moments/, and nookMoments.ts for when). Its parts are mounted once; a moment tells some of them to move, and only
 * what is new in it (a smoke ring, a leaf) is mounted, for as long as it lasts. In between the phone has a breath and a
 * blink to do, and one timer that sleeps for half a minute.
 */
export const NookPal = memo(function NookPal({ petId, stage, size, night, awake = false, lookUp = false, warm = false, taps = 0, lively = true }: Props) {
  const form = useBelovedForm();
  const moving = useMotionEnabled(useContext(PetMotion));
  const mine = lively ? MOMENTS[petId] : undefined;
  const [doing, setDoing] = useState(NOTHING);
  const keeper = useRef<Keeper | null>(null);
  const wasAwake = useRef(awake);
  useEffect(() => {
    wasAwake.current = awake;
  }, [awake]);

  useEffect(() => {
    if (!moving || !mine) return;
    // The drawing's loops have just begun, in the same breath as this.
    const began = performance.now();
    const mind = momentKeeper({
      lengths: { habit: mine.habit.ms, sleep: mine.sleep.ms, play: mine.play.ms, joy: mine.joy.ms },
      night,
      breathMs: breathOf(petId, night),
      show: kind => setDoing({ kind, since: Math.round(performance.now() - began), woken: wasAwake.current }),
    });
    keeper.current = mind;
    mind.start();
    return () => {
      keeper.current = null;
      mind.stop();
      setDoing(NOTHING);
    };
  }, [moving, mine, night, petId, stage]);

  const heard = useRef(taps);
  useEffect(() => {
    if (taps === heard.current) return;
    heard.current = taps;
    keeper.current?.tap(HOP_MS);
  }, [taps]);

  // You have prayed or played since the nook saw you last: it shows.
  const xp = useAccountLevel()?.xp;
  useEffect(() => {
    if (lively && xp !== undefined) noteXp(xp);
  }, [lively, xp]);

  const eyes: LieEyes = night ? 'sleep' : lookUp && awake ? 'up' : 'open';
  const { kind, since, woken } = moving ? doing : NOTHING;
  const art = useMemo(() => {
    const scene = kind && mine ? mine[kind].scene({ stage, night, form }) : null;
    if (scene) {
      const looks = scene.looks ?? [[0, 'rest'] as const];
      return drawPal({ id: petId, stage, eyes, form, since, scene: woken ? { ...scene, looks: [[0, 'open'], ...looks.slice(1)] } : scene });
    }
    // Woken at night it opens its eyes, and the pillow stays where it is.
    const act: Act | undefined = night && awake ? { ...restFrom(since), looks: [[0, lookUp ? 'up' : 'open']] } : undefined;
    return drawPal({ id: petId, stage, eyes, form, since, act });
  }, [kind, since, woken, mine, petId, stage, night, eyes, awake, lookUp, form]);

  const k = size * WIDE;
  const { x, y, w, h } = NOOK_BOX;
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: size / 2 - (NOOK_MIDDLE - x) * k, top: size * FEET - (NOOK_FEET - y) * k }}>
        {/* made anew when it comes back into view, so that its loops and the keeper count from the same moment */}
        <LayeredSvg key={`${petId}${stage}${moving}`} viewBox={`${x} ${y} ${w} ${h}`} width={w * k} height={h * k}>
          {art}
          {warm && petId === 'lamb' ? <Ellipse cx={92} cy={70} rx={24} ry={13} fill="#F2C462" opacity={0.18} /> : null}
        </LayeredSvg>
      </View>
    </View>
  );
});
