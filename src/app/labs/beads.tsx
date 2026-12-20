// Experiment: Prayer sets (flag prayerBeads; it was called Prayer beads until 19 Dec 2026, and the files still are).
// A strand of cartoon beads hangs down the screen. Swipe up to pull the next bead through your fingers: it clicks
// (a haptic) and the prayer for that bead appears on the card below.
// Pull the strand as far as you like: it comes to rest on the bead nearest to where you let go, and a flick carries
// it a few beads further.
// The card can be pulled up over the beads to any height and it stays where you leave it (all the way up, it nearly
// fills the screen, for reading a long prayer). The height is remembered. Your companion sits on the card's top edge
// and rides up and down with it, and the beads move up so the one in your fingers stays in view above the card.
// The button at the top names the tradition and the strand (Catholic, The Rosary) and opens the list of every strand,
// grouped by tradition so it is always clear whose prayer is whose (src/experiments/beads/prayers.ts).
// Your place on each strand is kept for the day, and the strand you chose is remembered.
// Listen reads each bead's prayer aloud as you come to it, in one of four voices (src/experiments/beads/speak.ts).
// The screen is in English or Spanish (src/experiments/beads/spanish.ts): Spanish the first time on a phone set to
// Spanish, and after that whichever was chosen on the voice sheet. Two of the voices read Spanish.
// Music turns the app's quiet background music off on this screen only, or back on (src/lib/sounds.ts).

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  FadeIn,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { BEAD_LOOKS, BeadArt, beadSize, STAR, type BeadLook } from '@/experiments/beads/art';
import { phoneLang } from '@/experiments/beads/lang';
import {
  Bead,
  isSimplePrayer,
  PrayerKey,
  SIMPLE_PRAYERS,
  strandFor,
  STRANDS,
  TRADITION_ORDER,
  TRADITIONS,
} from '@/experiments/beads/prayers';
import { countIn, prayerIn, saidIn, strandIn, STRANDS_ES, traditionIn, TRADITIONS_ES, UI } from '@/experiments/beads/spanish';
import { hush, setListening, speak, useSpeech, warm } from '@/experiments/beads/speak';
import { isLang, LANG_KEY, LANGS, VOICE_KEY, voiceOf, voicesFor, type Lang, type VoiceId } from '@/experiments/beads/voices';
import { BackButton, LF, MusicNote, useLabFonts } from '@/experiments/ui';
import { localDay } from '@/lib/quests';
import { happyMoment } from '@/lib/review';
import { useScreenMusic } from '@/lib/sounds';

const APath = Animated.createAnimatedComponent(Path);
const SPRING = { damping: 18, stiffness: 180, mass: 0.7 } as const;
/** How the card settles when it is let go: quick, with the smallest bounce. */
const LIFT = { duration: 300, dampingRatio: 0.8 } as const;
const VISIBLE = 7;
/** The companion on the card's edge, in points across. */
const PET = 72;
/** The card runs this far past the bottom of the screen, so its springy stop never shows a gap. */
const OVER = 60;
/** Let go this close to either end (a fraction of the way), the card goes the rest of the way there. */
const EDGE = 0.07;
/** A flick carries the strand at most this many beads past where the finger let go. */
const FLICK_BEADS = 4;
// How long a bead has to be the one you are on before Listen starts reading it.
const LISTEN_AFTER_MS = 180;
/** Where the card was left, and the last height it was raised to: { at, up }, each 0 (down) to 1 (all the way up). */
const CARD_KEY = 'saint.labs.beads.card';
const STRAND_KEY = 'saint.labs.beads.strand';
const PRAYER_KEY = 'saint.labs.beads.prayer';

/** Where bead i sits when the strand has been pulled to `offset`. Shared by the beads and the cord. */
function beadXY(i: number, offset: number, cx: number, cy: number, sp: number) {
  'worklet';
  const d = i - offset;
  return { x: cx + Math.sin(d * 0.42) * 34, y: cy + d * sp, d };
}

/** How far the card still slides after it is let go: a slow release stays put, a flick reaches the end. */
function glide(velocity: number) {
  'worklet';
  return ((velocity / 1000) * 0.99) / (1 - 0.99);
}

/** A saved height for the card, or null when what was saved is not one. */
function savedHeight(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null;
}

/** Past an end, the card follows the finger less and less instead of stopping dead. */
function rubberband(over: number, length: number) {
  'worklet';
  return (over * length * 0.55) / (length + 0.55 * Math.abs(over));
}

const BeadView = memo(function BeadView({
  i,
  bead,
  offset,
  cx,
  cy,
  sp,
  look,
}: {
  i: number;
  bead: Bead;
  offset: SharedValue<number>;
  cx: number;
  cy: number;
  sp: number;
  look: BeadLook;
}) {
  const size = beadSize(bead.kind);
  const style = useAnimatedStyle(() => {
    const { x, y, d } = beadXY(i, offset.get(), cx, cy, sp);
    const near = Math.max(0, 1 - Math.abs(d));
    return {
      opacity: Math.max(0, 1 - Math.max(0, Math.abs(d) - VISIBLE + 2) / 2),
      transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }, { scale: 1 + near * 0.32 }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <BeadArt kind={bead.kind} look={look} />
    </Animated.View>
  );
});

function Cord({ count, offset, cx, cy, sp, color, w, h }: {
  count: number; offset: SharedValue<number>; cx: number; cy: number; sp: number; color: string; w: number; h: number;
}) {
  const props = useAnimatedProps(() => {
    const o = offset.get();
    const from = Math.max(0, Math.floor(o) - VISIBLE - 1);
    const to = Math.min(count - 1, Math.ceil(o) + VISIBLE + 1);
    let d = '';
    for (let k = from * 4; k <= to * 4; k++) {
      const p = beadXY(k / 4, o, cx, cy, sp);
      d += `${k === from * 4 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
    }
    return { d };
  });
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <APath animatedProps={props} stroke={color} strokeWidth={3} fill="none" strokeOpacity={0.85} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A little star by the bead you are holding. It shrinks away while a bead is on the move and pops back as one lands. */
function Sparkle({ offset, x, y, size, color }: { offset: SharedValue<number>; x: number; y: number; size: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const o = offset.get();
    const settled = 1 - Math.min(1, Math.abs(o - Math.round(o)) * 5);
    return { opacity: settled, transform: [{ scale: 0.4 + 0.6 * settled }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="-6 -6 12 12">
        <Path d={STAR} fill={color} />
      </Svg>
    </Animated.View>
  );
}

function Chevron({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 14 14">
      <Path d="M3 5 L7 9 L11 5" stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A small speaker: its sound waves show while it is reading. */
function Speaker({ color, on }: { color: string; on: boolean }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path d="M2.5 7 H5.2 L9 3.8 V14.2 L5.2 11 H2.5 Z" fill={color} />
      <Path d="M11.6 6.6 Q13.2 9 11.6 11.4" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      {on ? <Path d="M13.8 4.6 Q16.6 9 13.8 13.4" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" /> : null}
    </Svg>
  );
}

function Tick({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path d="M4 9.5 L7.5 13 L14 5.5" stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export default function PrayerBeads() {
  const fonts = useLabFonts();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();

  const [strandId, setStrandId] = useState('rosary');
  const [simplePrayer, setSimplePrayer] = useState<PrayerKey>('jesus');
  // Which list is open over the beads: the strands, or the lines the simple strand can carry.
  const [picking, setPicking] = useState<'strand' | 'prayer' | 'voice' | null>(null);
  // Reading aloud: off every time the screen opens, so the app never speaks unasked. The voice is remembered.
  const [listening, setListen] = useState(false);
  const [voiceId, setVoiceId] = useState<VoiceId>(voiceOf(null).id);
  // English or Spanish: the phone's own language the first time, then whichever was chosen on the voice sheet.
  const [lang, setLang] = useState<Lang>(phoneLang);
  const ui = UI[lang];
  const speech = useSpeech();
  // The background music, for this screen only.
  const music = useScreenMusic('beads');
  // The day and the hour the screen was opened at: the rosary's mysteries follow the day, Luther's prayers the hour.
  const [opened] = useState(() => new Date());
  const day = opened.getDay();
  const hour = opened.getHours();

  const strand = strandFor(strandId);
  // The names in the language on screen. Looked up here, not through traditionIn and strandIn, which the lists
  // below use: handing the strand to a function makes React's compiler give up on this whole screen (it cannot tell
  // the strand is left as it was).
  const spanish = lang === 'es';
  const tradition = (spanish ? TRADITIONS_ES[strand.tradition] : undefined) ?? TRADITIONS[strand.tradition];
  const named = (spanish ? STRANDS_ES[strand.id] : undefined) ?? strand;
  const look = BEAD_LOOKS[strand.tradition];
  const beads = useMemo(() => strand.beads({ day, hour, simple: simplePrayer }), [strand, day, hour, simplePrayer]);
  const [rawIndex, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const last = beads.length - 1;
  const offset = useSharedValue(0);
  const start = useSharedValue(0);

  // The card: 0 while it rests under the beads, 1 once it has been pulled all the way up over them, and anywhere
  // between. `rest` is where it was last left.
  const lift = useSharedValue(0);
  const grab = useSharedValue(0);
  const [rest, setRest] = useState(0);
  const raised = rest > EDGE / 2;
  // The height the handle sends the card back up to: the last one it was raised to.
  const [upAt, setUpAt] = useState(1);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // The companion hops when a new part of the strand begins, and at the last Amen.
  const [hops, setHops] = useState(0);
  // Measured, because large text makes both taller.
  const [headH, setHeadH] = useState(insets.top + 62);
  const [footH, setFootH] = useState(insets.bottom + 74);

  // The place is kept under the day the screen was opened on. Read afresh on every draw, the day would change at
  // midnight and someone praying through it would be sent back to the first bead.
  const [openedOn] = useState(() => localDay());
  const storeKey = `saint.labs.beads.${strand.id}.${openedOn}`;
  // Which strand's saved place has been put back: Listen waits for it, so it never starts reading from the wrong bead.
  const [placedFor, setPlacedFor] = useState<string | null>(null);
  const quiet = useRef(false);

  // The strand and the line chosen last time.
  useEffect(() => {
    let live = true;
    Promise.all([
      AsyncStorage.getItem(STRAND_KEY),
      AsyncStorage.getItem(PRAYER_KEY),
      AsyncStorage.getItem(VOICE_KEY),
      AsyncStorage.getItem(CARD_KEY),
      AsyncStorage.getItem(LANG_KEY),
    ])
      .then(([savedStrand, savedPrayer, savedVoice, savedCard, savedLang]) => {
        if (!live) return;
        // The card opens at the height it was left at.
        try {
          const card = savedCard ? JSON.parse(savedCard) : null;
          const at = savedHeight(card?.at);
          const up = savedHeight(card?.up);
          if (up !== null && up > EDGE) setUpAt(up);
          if (at !== null && at > 0) {
            lift.set(at);
            setRest(at);
          }
        } catch {}
        // (a voice that has since been taken away comes back as the one that reads in its place)
        if (savedVoice) setVoiceId(voiceOf(savedVoice).id);
        if (isLang(savedLang)) setLang(savedLang);
        if (savedStrand && STRANDS.some(s => s.id === savedStrand)) setStrandId(savedStrand);
        if (isSimplePrayer(savedPrayer)) setSimplePrayer(savedPrayer);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [lift]);

  // Pick up where you left off today.
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(storeKey).then(v => {
      if (!live) return;
      const i = Math.min(beads.length - 1, Math.max(0, Number(v) || 0));
      // Restoring your place isn't a bead passing through your fingers: no click for this one.
      quiet.current = i !== Math.round(offset.get());
      offset.set(i);
      setIndex(i);
      setFinished(false);
      setPlacedFor(storeKey);
    }).catch(() => {
      if (live) setPlacedFor(storeKey);
    });
    return () => {
      live = false;
    };
  }, [storeKey, beads.length, offset]);

  const onBead = useCallback((n: number) => {
    const i = Math.min(beads.length - 1, Math.max(0, n));
    setIndex(i);
    if (quiet.current) {
      quiet.current = false;
      return;
    }
    const b = beads[i];
    if (b?.kind === 'small') softHaptic();
    else {
      authHaptic('press');
      setHops(n => n + 1);
    }
    AsyncStorage.setItem(storeKey, String(i)).catch(() => {});
  }, [beads, storeKey]);

  // The strand can be a little past either end for a moment (pulled against the stop, or a spring running on before
  // it settles). The bead you are on is still the first or the last one then, never one that isn't there.
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(offset.get()))),
    (cur, prev) => {
      if (prev !== null && cur !== prev) scheduleOnRN(onBead, cur);
    },
  );

  // Top to bottom: the header, the beads, the card. Pulled up, the card stops just under the header, leaving room
  // for the companion standing on its edge.
  const chainH = Math.round(H * 0.46);
  const cy = chainH * 0.5;
  const sp = 46;
  const cx = W / 2;
  const perch = Math.round(petFeetOffset(PET)) - 4;
  const openTop = headH + perch + 2;
  const shift = Math.max(1, headH + chainH - openTop);
  // Switching strands can leave the old place past the end of the new one for a frame.
  const index = Math.max(0, Math.min(rawIndex, last));

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .onBegin(() => {
          // A strand still running on from the last flick stops under the finger, and is pulled from there.
          cancelAnimation(offset);
          start.set(offset.get());
        })
        .onUpdate(e => {
          const raw = start.get() - e.translationY / sp;
          // Past either end: rising friction instead of a hard stop.
          const over = raw < 0 ? raw : raw > last ? raw - last : 0;
          offset.set(raw - over + over * 0.25);
        })
        .onEnd(e => {
          // The strand rests on the bead nearest to where it was let go, however far it was pulled; a flick carries
          // it on a few beads more.
          const at = offset.get();
          const carry = Math.max(-FLICK_BEADS, Math.min(FLICK_BEADS, -e.velocityY / sp / 12));
          const from = Math.round(start.get());
          let t = Math.round(at + carry);
          // A short pull counts too: once the strand has moved a fifth of a bead it goes on to the next one, and
          // does not spring back to the bead it came from (unless the finger was already heading back).
          const moved = at - from;
          if (t === from && Math.abs(moved) > 0.2 && carry * moved >= 0) t = from + (moved > 0 ? 1 : -1);
          t = Math.min(last, Math.max(0, t));
          offset.set(withSpring(t, { ...SPRING, velocity: -e.velocityY / sp }));
        })
        .onFinalize((_e, pulled) => {
          // A touch that never became a pull (a tap on a moving strand) still leaves it resting on a bead.
          if (!pulled) offset.set(withSpring(Math.min(last, Math.max(0, Math.round(offset.get()))), SPRING));
        }),
    [last, sp, offset, start],
  );

  // Where the card has come to rest (0 down, 1 all the way up, or anywhere between). It is remembered, and the text
  // scrolls whenever the card is up at all.
  const settle = useCallback((at: number) => {
    const up = at > EDGE ? at : upAt;
    setRest(at);
    setUpAt(up);
    softHaptic();
    AsyncStorage.setItem(CARD_KEY, JSON.stringify({ at, up })).catch(() => {});
  }, [upAt]);

  const moveSheet = useCallback((to: number) => {
    lift.set(reduced ? to : withSpring(to, LIFT));
    settle(to);
  }, [lift, reduced, settle]);

  // Dragging the card. It follows the finger exactly, resists past either end, and stays where it is let go: a slow
  // release leaves it exactly there, a flick slides it on (as far as the end), and within a thumb's width of either
  // end it goes the rest of the way.
  const makeSheetPan = useCallback(
    (on: boolean) =>
      Gesture.Pan()
        .enabled(on)
        .activeOffsetY([-10, 10])
        .onStart(() => {
          cancelAnimation(lift);
          grab.set(lift.get());
        })
        .onUpdate(e => {
          const next = grab.get() - e.translationY / shift;
          const over = next < 0 ? next : next > 1 ? next - 1 : 0;
          lift.set(next - over + rubberband(over * shift, shift) / shift);
        })
        .onEnd(e => {
          const heading = Math.min(1, Math.max(0, lift.get() - glide(e.velocityY) / shift));
          const to = heading < EDGE ? 0 : heading > 1 - EDGE ? 1 : heading;
          // Only an end gets the small bounce: a card left part-way simply comes to rest.
          const end = to === 0 || to === 1;
          lift.set(withSpring(to, { duration: 300, dampingRatio: end ? 0.8 : 1, velocity: -e.velocityY / shift }));
          scheduleOnRN(settle, to);
        }),
    [shift, lift, grab, settle],
  );
  // The top of the card can always be dragged. The text can be dragged only while the card is down: once it is up
  // at all, a finger on the text scrolls the prayer instead.
  const headPan = useMemo(() => makeSheetPan(true), [makeSheetPan]);
  const textPan = useMemo(() => makeSheetPan(!raised), [makeSheetPan, raised]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - lift.get()) * shift }] }));
  // The beads rise half as far as the card, so the bead in your fingers stays in the middle of what still shows.
  const strandStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (-Math.min(1, Math.max(0, lift.get())) * shift) / 2 }] }));
  // The line naming the mysteries fades as the card comes up over it.
  const tagStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, lift.get())) }));

  // Android's back button shuts an open list, then lowers a card that covers the beads, before it leaves the screen.
  // A card left part-way up is how the screen has been set out, so Back leaves it alone.
  const covering = rest > 1 - EDGE;
  useEffect(() => {
    if (!picking && !covering) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (picking) setPicking(null);
      else moveSheet(0);
      return true;
    });
    return () => sub.remove();
  }, [picking, covering, moveSheet]);

  const step = (n: number) => {
    const t = Math.min(last, Math.max(0, Math.round(offset.get()) + n));
    offset.set(reduced ? t : withSpring(t, SPRING));
  };

  const finish = () => {
    prayerHaptic();
    setFinished(true);
    setHops(n => n + 1);
    AsyncStorage.removeItem(storeKey).catch(() => {});
    // a prayer set finished is a good moment: the App Store review box may be asked for (src/lib/review.ts)
    happyMoment();
  };

  const restart = () => {
    setFinished(false);
    offset.set(withSpring(0, SPRING));
  };

  const chooseStrand = (id: string) => {
    setPicking(null);
    if (id === strand.id) return;
    setStrandId(id);
    AsyncStorage.setItem(STRAND_KEY, id).catch(() => {});
  };

  const choosePrayer = (key: PrayerKey) => {
    setPicking(null);
    setSimplePrayer(key);
    AsyncStorage.setItem(PRAYER_KEY, key).catch(() => {});
  };

  const bead = beads[index];
  const prayer = prayerIn(lang, bead.prayer);
  // The voice that reads: the one chosen, or in Spanish the voice of its kind that reads Spanish.
  const voice = voiceOf(voiceId, lang);
  const speaker = voice.id;
  const nextPrayer = beads[Math.min(last, index + 1)].prayer;

  // While Listen is on, the bead you are on is read aloud: when it is switched on, and each time a new bead arrives.
  // The voice stops at once when the bead changes, and the new one starts a moment later, so beads that only pass by
  // under a flick are not each started and thrown away. The voice stops at the last Amen.
  const placed = placedFor === storeKey;
  const reading = listening && !finished && placed;
  const prayerHere = bead.prayer;
  useEffect(() => {
    hush();
    if (!reading) return;
    const soon = setTimeout(() => speak(speaker, prayerHere, lang), LISTEN_AFTER_MS);
    return () => clearTimeout(soon);
  }, [reading, speaker, lang, strand.id, index, prayerHere]);

  // The next bead's recording is fetched meanwhile, so it starts at once.
  useEffect(() => {
    if (reading) warm(speaker, nextPrayer, lang);
  }, [reading, speaker, lang, nextPrayer]);

  // The audio session is the voice's only while Listen is on, and is handed back when it goes off or the screen shuts.
  useEffect(() => {
    if (!listening) return;
    setListening(true);
    return () => setListening(false);
  }, [listening]);

  // A new bead's prayer starts at its first line, and so does the text when the card goes back down.
  useEffect(() => {
    scroller.current?.scrollTo?.({ y: 0, animated: false });
  }, [strand.id, index, raised]);

  const chooseVoice = (id: VoiceId) => {
    setPicking(null);
    setVoiceId(id);
    AsyncStorage.setItem(VOICE_KEY, id).catch(() => {});
  };

  // The list stays open when a language is chosen: the voices under it change, and one of them may be wanted next.
  const chooseLang = (next: Lang) => {
    setLang(next);
    AsyncStorage.setItem(LANG_KEY, next).catch(() => {});
  };

  const measure = (set: React.Dispatch<React.SetStateAction<number>>) => (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 0) set(was => (was === h ? was : h));
  };

  // On an iPhone the text can be pulled down past its top; letting go there lowers a card that is all the way up.
  // (Part-way up it stays put: that height was chosen.)
  const onLetGo = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (covering && e.nativeEvent.contentOffset.y < -44) moveSheet(0);
  };

  const glow = theme.isDark ? '#F2C462' : theme.accent;
  const simple = strand.id === 'simple';

  if (!fonts) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View
        onLayout={measure(setHeadH)}
        style={{ paddingTop: insets.top + 8, paddingBottom: 4, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <BackButton />
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <PressScale
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel={ui.chooseSet(tradition.name, named.name)}
            onPress={() => setPicking('strand')}
            style={[styles.strandBtn, { borderColor: theme.line, backgroundColor: theme.surface }]}>
            <View style={{ flexShrink: 1 }}>
              <Text numberOfLines={1} style={[styles.tradition, { color: theme.accent }]}>{tradition.name}</Text>
              <Text numberOfLines={1} style={[styles.strandName, { color: theme.ink }]}>{named.name}</Text>
            </View>
            <Chevron color={theme.inkSoft} />
          </PressScale>
        </View>
      </View>

      <GestureDetector gesture={pan}>
        <View style={{ height: chainH, overflow: 'hidden' }} accessibilityLabel={ui.swipe}>
          {/* a warm halo where your fingers hold the strand */}
          {/* everything on the strand moves as one piece when the card is raised: nothing is laid out again */}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, strandStyle]}>
            <View pointerEvents="none" style={[styles.halo, { left: cx - 48, top: cy - 48, width: 96, height: 96, backgroundColor: glow, opacity: theme.isDark ? 0.1 : 0.08 }]} />
            <View pointerEvents="none" style={[styles.halo, { left: cx - 32, top: cy - 32, width: 64, height: 64, backgroundColor: glow, opacity: theme.isDark ? 0.16 : 0.12 }]} />
            <Cord count={beads.length} offset={offset} cx={cx} cy={cy} sp={sp} color={look.cord} w={W} h={chainH} />
            {beads.map((b, i) =>
              Math.abs(i - index) <= VISIBLE + 2 ? (
                <BeadView key={`${strand.id}${i}`} i={i} bead={b} offset={offset} cx={cx} cy={cy} sp={sp} look={look} />
              ) : null,
            )}
            <Sparkle offset={offset} x={cx + 50} y={cy - 28} size={16} color={glow} />
            <Sparkle offset={offset} x={cx - 52} y={cy + 22} size={11} color={glow} />
          </Animated.View>
          <Animated.Text style={[styles.mysteryTag, { color: theme.muted, top: 10 }, tagStyle]}>
            {saidIn(lang, strand.tag({ day, hour, simple: simplePrayer }))}
          </Animated.Text>
        </View>
      </GestureDetector>

      {/* The card and the companion on its edge move as one piece. Only this one view moves: nothing is laid out again. */}
      <Animated.View
        pointerEvents="box-none"
        style={[{ position: 'absolute', left: 0, right: 0, top: openTop - perch, height: H - openTop + perch + OVER }, sheetStyle]}>
        <View
          style={[
            styles.sheet,
            { marginTop: perch, height: H - openTop + OVER, paddingBottom: footH + OVER, backgroundColor: theme.surface, borderColor: theme.line },
          ]}>
          <GestureDetector gesture={headPan}>
            <View collapsable={false}>
              <PressScale
                haptic={null}
                accessibilityRole="button"
                accessibilityLabel={raised ? ui.lower : ui.lift}
                accessibilityHint={ui.dragHint}
                hitSlop={{ top: 8, bottom: 8 }}
                onPress={() => moveSheet(raised ? 0 : upAt)}
                style={styles.grab}>
                <View style={[styles.grabBar, { backgroundColor: theme.muted }]} />
              </PressScale>
              {finished ? (
                <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: 'center', gap: 6, paddingTop: 10 }}>
                  <Text style={[styles.amen, { color: theme.ink }]}>{ui.amenDone}</Text>
                  <Text style={[styles.place, { color: theme.inkSoft, textAlign: 'center' }]}>{named.done}</Text>
                </Animated.View>
              ) : (
                <>
                  <Animated.View key={`${strand.id}${index}`} entering={FadeIn.duration(220)}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                      <Text style={[styles.prayerName, { color: theme.ink }]}>{prayer.name}</Text>
                      {bead.count ? <Text style={[styles.count, { color: theme.accent }]}>{countIn(lang, bead.count)}</Text> : null}
                    </View>
                    <Text style={[styles.place, { color: theme.inkSoft }]}>{saidIn(lang, bead.place)}</Text>
                  </Animated.View>
                  <View style={styles.voiceRow}>
                    <PressScale
                      haptic="select"
                      hitSlop={{ top: 4, bottom: 4 }}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: listening }}
                      accessibilityLabel={ui.readAloud(voice.name)}
                      onPress={() => setListen(on => !on)}
                      style={[styles.pill, { borderColor: listening ? theme.accent : theme.line, backgroundColor: listening ? theme.accent : 'transparent' }]}>
                      <Speaker color={listening ? theme.accentInk : theme.ink} on={listening} />
                      <Text style={[styles.pillText, { color: listening ? theme.accentInk : theme.ink }]}>
                        {!listening ? ui.listen : speech.state === 'loading' ? ui.gettingVoice : ui.listening}
                      </Text>
                    </PressScale>
                    <PressScale
                      haptic="select"
                      accessibilityRole="button"
                      hitSlop={{ top: 4, bottom: 4 }}
                      accessibilityLabel={ui.voiceLabel(voice.name)}
                      onPress={() => setPicking('voice')}
                      style={[styles.pill, { borderColor: theme.line }]}>
                      <Text style={[styles.pillText, { color: theme.inkSoft }]}>
                        {voice.name} · {lang.toUpperCase()}
                      </Text>
                      <Chevron color={theme.inkSoft} />
                    </PressScale>
                    <PressScale
                      haptic="select"
                      hitSlop={{ top: 4, bottom: 4 }}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: music.playing }}
                      accessibilityLabel={ui.musicLabel}
                      onPress={music.toggle}
                      style={[styles.pill, { borderColor: theme.line }]}>
                      <MusicNote color={music.playing ? theme.ink : theme.muted} on={music.playing} size={16} />
                      <Text style={[styles.pillText, { color: music.playing ? theme.ink : theme.muted }]}>{ui.music}</Text>
                    </PressScale>
                  </View>
                  {listening && speech.state === 'missing' ? (
                    <Text style={[styles.place, { color: theme.muted }]}>
                      {ui.voiceMissing}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          </GestureDetector>
          {finished ? null : (
            <GestureDetector gesture={textPan}>
              <View collapsable={false} style={{ flex: 1, marginTop: 12 }}>
                <ScrollView
                  ref={scroller}
                  scrollEnabled={raised}
                  onScrollEndDrag={onLetGo}
                  showsVerticalScrollIndicator={false}
                  // Part-way up, the bottom of the card is below the screen: that much room is added under the
                  // text, so all of the prayer can still be scrolled into view.
                  contentContainerStyle={{ paddingBottom: 18 + Math.round((1 - rest) * shift) }}>
                  <Animated.View key={`${strand.id}${index}`} entering={FadeIn.duration(220)}>
                    <Text style={[styles.text, { color: theme.ink }]}>{prayer.text}</Text>
                    <Text style={[styles.from, { color: theme.muted }]}>{prayer.from}</Text>
                    {simple && index === 0 ? (
                      <Text style={[styles.place, { color: theme.muted, marginTop: 10 }]}>{ui.onEachBead} {prayerIn(lang, simplePrayer).text}</Text>
                    ) : null}
                  </Animated.View>
                </ScrollView>
              </View>
            </GestureDetector>
          )}
        </View>
        {/* drawn after the card, so its tail hangs over the card's edge */}
        <View pointerEvents="box-none" style={{ position: 'absolute', right: 22, top: 0 }}>
          <ScreenPet size={PET} hop={hops} scene="perch" interactive />
        </View>
      </Animated.View>

      {/* The buttons stay at the bottom of the screen wherever the card is. */}
      <View
        onLayout={measure(setFootH)}
        style={[styles.foot, { backgroundColor: theme.surface, borderColor: theme.line, paddingBottom: insets.bottom + 12 }]}>
        {finished ? (
          <PressScale accessibilityRole="button" onPress={restart} style={[styles.btn, { flex: 1, borderColor: theme.line }]}>
            <Text style={[styles.btnText, { color: theme.ink }]}>{ui.beginAgain}</Text>
          </PressScale>
        ) : (
          <>
            <PressScale accessibilityRole="button" accessibilityLabel={ui.previous} disabled={index === 0} onPress={() => step(-1)}
              style={[styles.btn, { borderColor: theme.line, opacity: index === 0 ? 0.4 : 1 }]}>
              <Text style={[styles.btnText, { color: theme.inkSoft }]}>{ui.back}</Text>
            </PressScale>
            {index === last ? (
              <PressScale accessibilityRole="button" onPress={finish} style={[styles.btn, { flex: 1, backgroundColor: theme.accent, borderColor: theme.accent }]}>
                <Text style={[styles.btnText, { color: theme.accentInk }]}>{ui.amen}</Text>
              </PressScale>
            ) : (
              <PressScale accessibilityRole="button" accessibilityLabel={ui.next} onPress={() => step(1)}
                style={[styles.btn, { flex: 1, borderColor: theme.line }]}>
                <Text style={[styles.btnText, { color: theme.ink }]}>{ui.next}</Text>
              </PressScale>
            )}
            {simple && index === 0 ? (
              <PressScale
                accessibilityRole="button"
                accessibilityLabel={ui.changeLine}
                onPress={() => setPicking('prayer')}
                style={[styles.btn, { borderColor: theme.line }]}>
                <Text style={[styles.btnText, { color: theme.inkSoft }]}>{ui.change}</Text>
              </PressScale>
            ) : null}
          </>
        )}
      </View>

      {picking ? (
        <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, paddingTop: insets.top + 8 }]}>
          <View style={styles.listHead}>
            <Text accessibilityRole="header" style={[styles.listTitle, { color: theme.ink }]}>
              {picking === 'strand' ? ui.setsTitle : picking === 'voice' ? ui.voiceTitle : ui.lineTitle}
            </Text>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={ui.closeList}
              onPress={() => setPicking(null)}
              style={[styles.btn, { borderColor: theme.line, paddingVertical: 9 }]}>
              <Text style={[styles.btnText, { color: theme.ink }]}>{ui.done}</Text>
            </PressScale>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 28 }} showsVerticalScrollIndicator={false}>
            {picking === 'strand' ? (
              TRADITION_ORDER.map(id => (
                <View key={id} style={{ marginTop: 22 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 }}>
                    <BeadArt kind="small" look={BEAD_LOOKS[id]} />
                    <Text accessibilityRole="header" style={[styles.groupName, { color: theme.accent }]}>{traditionIn(lang, id, TRADITIONS[id]).name}</Text>
                  </View>
                  <Text style={[styles.place, { color: theme.inkSoft, paddingHorizontal: 6 }]}>{traditionIn(lang, id, TRADITIONS[id]).about}</Text>
                  {STRANDS.filter(s => s.tradition === id).map(s => {
                    const on = s.id === strand.id;
                    const row = strandIn(lang, s);
                    return (
                      <PressScale
                        key={s.id}
                        haptic="select"
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        accessibilityLabel={`${traditionIn(lang, id, TRADITIONS[id]).name}: ${row.name}. ${row.about}`}
                        onPress={() => chooseStrand(s.id)}
                        style={[styles.row, { backgroundColor: theme.surface, borderColor: on ? theme.accent : theme.line }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowName, { color: theme.ink }]}>{row.name}</Text>
                          <Text style={[styles.place, { color: theme.inkSoft }]}>{row.about}</Text>
                        </View>
                        {on ? <Tick color={theme.accent} /> : null}
                      </PressScale>
                    );
                  })}
                </View>
              ))
            ) : picking === 'voice' ? (
              <>
                <Text accessibilityRole="header" style={[styles.groupName, styles.listGroup, { color: theme.accent }]}>{ui.language}</Text>
                {LANGS.map(l => {
                  const on = l.id === lang;
                  return (
                    <PressScale
                      key={l.id}
                      haptic="select"
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={l.name}
                      onPress={() => chooseLang(l.id)}
                      style={[styles.row, { backgroundColor: theme.surface, borderColor: on ? theme.accent : theme.line }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.rowName, { color: theme.ink }]}>{l.name}</Text>
                      </View>
                      {on ? <Tick color={theme.accent} /> : null}
                    </PressScale>
                  );
                })}
                <Text accessibilityRole="header" style={[styles.groupName, styles.listGroup, { color: theme.accent }]}>{ui.voices}</Text>
                {ui.spanishVoices ? <Text style={[styles.place, { color: theme.inkSoft, paddingHorizontal: 6 }]}>{ui.spanishVoices}</Text> : null}
                {voicesFor(lang).map(v => {
                  const on = v.id === voice.id;
                  const about = lang === 'es' ? v.aboutEs : v.about;
                  return (
                    <PressScale
                      key={v.id}
                      haptic="select"
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`${v.name}. ${about}`}
                      onPress={() => chooseVoice(v.id)}
                      style={[styles.row, { backgroundColor: theme.surface, borderColor: on ? theme.accent : theme.line }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.rowName, { color: theme.ink }]}>{v.name}</Text>
                        <Text style={[styles.place, { color: theme.inkSoft }]}>{about}</Text>
                      </View>
                      {on ? <Tick color={theme.accent} /> : null}
                    </PressScale>
                  );
                })}
              </>
            ) : (
              SIMPLE_PRAYERS.map(key => {
                const on = key === simplePrayer;
                const line = prayerIn(lang, key);
                return (
                  <PressScale
                    key={key}
                    haptic="select"
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${line.name}: ${line.text}`}
                    onPress={() => choosePrayer(key)}
                    style={[styles.row, { backgroundColor: theme.surface, borderColor: on ? theme.accent : theme.line }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowName, { color: theme.ink }]}>{line.text}</Text>
                      <Text style={[styles.place, { color: theme.inkSoft }]}>{line.from}</Text>
                    </View>
                    {on ? <Tick color={theme.accent} /> : null}
                  </PressScale>
                );
              })
            )}
            <Text style={[styles.from, { color: theme.muted, paddingHorizontal: 6, marginTop: 22 }]}>
              {picking === 'voice' ? ui.voiceNote : ui.freeNote}
            </Text>
          </ScrollView>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strandBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '100%', borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, paddingVertical: 8, paddingLeft: 14, paddingRight: 12 },
  tradition: { fontFamily: LF.semi, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase' },
  strandName: { fontFamily: LF.semi, fontSize: 16, marginTop: 1 },
  halo: { position: 'absolute', borderRadius: 48 },
  mysteryTag: { position: 'absolute', left: 22, right: 22, fontFamily: LF.medium, fontSize: 13, textAlign: 'center' },
  // The side borders sit just off the screen, so only the rounded top edge shows.
  sheet: { marginHorizontal: -StyleSheet.hairlineWidth, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 22 },
  // 44 tall with its slop: the handle to pull, or to tap
  grab: { alignSelf: 'stretch', alignItems: 'center', paddingTop: 10, paddingBottom: 13 },
  grabBar: { width: 44, height: 5, borderRadius: 3, opacity: 0.45 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  prayerName: { fontFamily: LF.semi, fontSize: 22, flexShrink: 1 },
  count: { fontFamily: LF.bold, fontSize: 15 },
  place: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  text: { fontFamily: LF.medium, fontSize: 17, lineHeight: 27 },
  from: { fontFamily: LF.medium, fontSize: 12.5, lineHeight: 18, marginTop: 10 },
  amen: { fontFamily: LF.bold, fontSize: 38 },
  btn: { borderWidth: 1, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center' },
  btnText: { fontFamily: LF.semi, fontSize: 15 },
  // (it wraps on the narrowest phones, where three buttons do not fit side by side)
  voiceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 },
  // 44 tall with its slop, so it is easy to find with a thumb
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, minHeight: 36, paddingHorizontal: 14 },
  pillText: { fontFamily: LF.semi, fontSize: 14 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 22 },
  listTitle: { fontFamily: LF.semi, fontSize: 26, flexShrink: 1 },
  groupName: { fontFamily: LF.semi, fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase' },
  // a heading over a group of rows on the voice sheet
  listGroup: { paddingHorizontal: 6, marginTop: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, paddingVertical: 13, paddingHorizontal: 16, marginTop: 10 },
  rowName: { fontFamily: LF.semi, fontSize: 17, lineHeight: 23 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
