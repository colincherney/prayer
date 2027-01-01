// Who Am I?: somebody from the Bible, or a saint, stands under a cloth and gives five clues, the hardest first. Name
// them in as few clues as you can. There is one person a day, the same for everybody, and after that as many more as
// you like. It can be easier or harder, and only people from the Bible may come, for those who want it so.
// The rules are in src/games/whoami/rules.ts.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { After } from '@/games/After';
import { BUILT_IN, useDaily, usePool } from '@/games/content/store';
import { puzzleNumber } from '@/games/day';
import { forLevel, type Level } from '@/games/level';
import { useLevel } from '@/games/levels';
import { gameOf } from '@/games/list';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import { Button, GamePage, GF, Panel, shareWords } from '@/games/ui';
import { Courtyard } from '@/games/whoami/Courtyard';
import { stageFor, yardFor } from '@/games/whoami/layout';
import { useOnlyBible } from '@/games/whoami/only';
import { AllClues, Flight, Leaving, Names, Notes, People, type Spot } from '@/games/whoami/parts';
import {
  another,
  atLevel,
  begin,
  bibleGuest,
  choiceLine,
  CLUES,
  clueLine,
  daysUntil,
  easier,
  easierLine,
  endLine,
  guess,
  helloLine,
  inTheBible,
  isBegun,
  lastLine,
  levelOf,
  meet,
  nextPerson,
  noClueLine,
  PEEKS,
  type Play,
  readMet,
  readOn,
  readSaved,
  shareText,
  todaysPlay,
  whoMayCome,
} from '@/games/whoami/rules';
import { LIFTED_MS, Stage } from '@/games/whoami/Stage';
import { Choices, ChoicesButton, TopButton } from '@/games/whoami/WhoComes';
import { downloadUrl } from '@/lib/appLinks';
import { router } from '@/lib/nav';
import { useSay } from '@/lib/say';

const GAME = gameOf('whoami')!;

export default function WhoamiGame() {
  const { theme } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const { tight, subtitle, tall, feet, gap, under, across, begins } = stageFor({ width, height, top, bottom, fontScale });
  // Where the stage begins is worked out first, so that nothing jumps, and then put right by the page itself.
  const [stageAt, setStageAt] = useState(begins);
  const yard = feet === null ? null : yardFor(width, stageAt, tall, feet);
  const placed = (e: LayoutChangeEvent) => {
    const y = Math.round(e.nativeEvent.layout.y);
    if (y > top && Math.abs(y - stageAt) > 1) setStageAt(y);
  };
  const reduce = useReducedMotion();
  const daily = useDaily('who');
  const pool = usePool('who');
  const games = useSaved(keyOf('whoami'), readSaved);
  const people = useSaved(keyOf('whoami', 'met'), readMet);
  const { level, ready: levelReady, setLevel } = useLevel('whoami');
  const { only, ready: onlyReady } = useOnlyBible();

  // Today's person comes first. One left half way after that is picked up again, and then there is always another.
  const [where, setWhere] = useState<'today' | 'more' | null>(null);
  const begun = games.value.today?.day === daily.day ? games.value.today.play : null;
  const guests = useMemo(() => (daily.item ? { everybody: daily.item, bible: bibleGuest(daily.day, daily.item, BUILT_IN.who) } : null), [daily.day, daily.item]);
  const today = useMemo(() => todaysPlay(begun, guests, only, level), [begun, guests, only, level]);
  const crowd = useMemo(() => forLevel(whoMayCome(pool.items, only), level), [pool.items, only, level]);
  // (whoever is the guest of one of the coming days is kept for it)
  const days = useMemo(() => daysUntil(daily.day, BUILT_IN.who, only), [daily.day, only]);
  const more = games.value.more;
  const waiting = more && !more.end && more.who.name !== today?.who.name && (!only || inTheBible(more.who)) ? more : null;
  const at = where ?? (waiting && (!today || today.end) ? 'more' : 'today');
  const play = at === 'more' ? more : today;
  /** Who is under the cloth. Everything about them starts afresh when it is somebody else. */
  const page = play ? `${at} ${play.who.name} ${play.who.clues[0]}` : '';
  // Each round is a page of its own, which starts at the top.
  const [round, setRound] = useState(0);
  const [choosing, setChoosing] = useState(false);

  // What is said under the stage, and the same with the new clue for somebody who is listening and not looking. It goes
  // with the one it was said to (a new day can begin while this screen is open), or else with whoever comes next.
  const [told, setTold] = useState<{ page: string | null; text: string; aloud: string } | null>(null);
  const line = told && (told.page ?? page) === page ? told : null;
  const [lifting, setLifting] = useState(false);
  const [reading, setReading] = useState<string[] | null>(null);
  const [pokes, setPokes] = useState(0);
  // The name that was under the cloth goes up from among the six to the last page (see Flight).
  const [flight, setFlight] = useState<{ page: string; from: Spot; to: Spot | null; down: boolean } | null>(null);
  const sky = useRef<React.ComponentRef<typeof View>>(null);
  const headline = useRef<React.ComponentRef<typeof View>>(null);
  const acted = useRef<Play | null>(null);
  // A beat after each tap when nothing else counts: a second tap by accident would cost a clue.
  const [resting, setResting] = useState(false);
  useSay(line?.aloud);

  useEffect(() => {
    if (!resting) return;
    const t = setTimeout(() => setResting(false), 320);
    return () => clearTimeout(t);
  }, [resting]);

  useEffect(() => {
    if (!lifting) return;
    const t = setTimeout(() => setLifting(false), reduce ? 900 : LIFTED_MS);
    return () => clearTimeout(t);
  }, [lifting, reduce]);

  const ready = games.ready && people.ready && pool.ready && levelReady && onlyReady && (daily.ready || where === 'more');
  // (Once somebody is there, nothing but a tap brings another page. The choices below could, or a new day.)
  if (ready && play && !where) setWhere(at);
  if (!ready || !play) {
    // Mostly this is over before anybody sees it. On the day's first visit the phone may have to ask who is coming.
    return (
      <GamePage title={GAME.name} subtitle={subtitle ? ' ' : undefined} scene={yard ? <Courtyard {...yard} won={false} settled /> : undefined}>
        <Animated.View onLayout={placed} entering={enterFade().delay(400)} style={[styles.wide, { paddingHorizontal: 20, marginTop: gap }]}>
          <Stage name="" tall={tall} out={0} misses={0} lifted={false} won={false} nudges={0} placed={!!yard} onPoke={() => {}} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: theme.ink, marginTop: under }]}>Somebody is getting ready.</Text>
        </Animated.View>
      </GamePage>
    );
  }

  const { who } = play;
  const number = at === 'today' ? puzzleNumber(daily.day) : null;
  const over = !!play.end && !lifting;
  const plays = levelOf(play);

  const keep = (next: Play) => games.save(at === 'today' ? { ...games.value, today: { day: daily.day, play: next } } : { ...games.value, more: next });
  const change = (next: Play, say: string) => {
    // (and two fingers at the very same moment are one tap)
    if (next === play || resting || acted.current === play) return;
    acted.current = play;
    setResting(true);
    setWhere(at);
    setTold({ page, text: say, aloud: next.end ? `${say} ${who.name}.` : next.out > play.out ? `${say} Clue ${next.out}. ${who.clues[next.out - 1]}` : say });
    keep(next);
    if (!next.end) return;
    setLifting(true);
    people.save(meet(people.value, next));
    if (at === 'today') markPlayed('whoami', daily.day, next.end === 'named');
  };
  const name = (tapped: string) => {
    const next = guess(play, tapped);
    if (next === play || resting) return;
    // (what the hand feels for the person themselves comes when the face does: see Stage)
    if (next.end) authHaptic('select');
    else softHaptic();
    change(next, next.end ? lastLine(next, tapped) : next.out > play.out ? clueLine(next.out, tapped) : noClueLine(tapped));
  };
  const clue = () => {
    const next = another(play);
    change(next, clueLine(next.out));
  };
  const poke = () => {
    softHaptic();
    const text = PEEKS[pokes % PEEKS.length];
    setPokes(pokes + 1);
    setTold({ page, text, aloud: text });
  };
  // Today's person goes before any other. (They can be waiting here after midnight, or when this screen was left open.)
  const todayWaits = at === 'more' && !!today && !today.end;
  const someone = !!waiting || todayWaits || !!nextPerson(crowd, people.value, () => 0, days);
  const somebodyElse = () => {
    setTold(null);
    setPokes(0);
    setFlight(null);
    setChoosing(false);
    setResting(true);
    setRound(round + 1);
    if (todayWaits) return setWhere('today');
    setWhere('more');
    if (waiting) return;
    const next = nextPerson(crowd, people.value, Math.random, days);
    if (next) games.save({ ...games.value, more: begin(next, level) });
  };

  // How hard it is, and who may come. Who may come counts at once until the first name has been tapped, and else from the
  // next one on. So does how hard it is, but once another clue has been asked for it can only get easier.
  const canChoose = !play.end && !play.missed.length;
  const pickLevel = (next: Level) => {
    setLevel(next);
    if (!canChoose) return;
    const same = atLevel(play, next);
    if (isBegun(play)) setTold({ page, text: easierLine(same), aloud: easierLine(same) });
    if (isBegun(play) || at === 'more') keep(same);
  };
  const pickWho = (bible: boolean) => {
    const text = choiceLine(bible);
    setTold({ page: null, text, aloud: text });
    // (today's guest sees to it by themselves: todaysPlay)
    if (!bible || at === 'today' || !canChoose || inTheBible(who)) return;
    const next = nextPerson(forLevel(whoMayCome(pool.items, true), level), people.value, Math.random, daysUntil(daily.day, BUILT_IN.who, true));
    if (next) keep(begin(next, level));
  };
  const down = easier(play);
  const makeEasier = () => {
    if (!down) return;
    const same = atLevel(play, down);
    setLevel(down);
    setTold({ page, text: easierLine(same), aloud: easierLine(same) });
    keep(same);
  };

  const flying = over && flight?.page === page && !flight.down ? flight : null;
  /** The last page is laid out: this is where the name goes. */
  const land = () =>
    sky.current?.measureInWindow?.((left, above) =>
      headline.current?.measureInWindow?.((x, y, w, h) => {
        if (w > 0 && h > 0) setFlight(f => f && !f.to ? { ...f, from: { x: f.from.x - left, y: f.from.y - above }, to: { x: x + w / 2 - left, y: y + h / 2 - above } } : f);
      }),
    );
  // the words of the last page come after the name
  const come = (i: number) => enterUp(0).delay((flying ? 260 : 0) + i * 40);

  const on = readOn(who.ref);
  // A line too long for one row breaks after its first sentence, and not just before its last word.
  const size = tight ? 15 : 17;
  const ending = endLine(play);
  const open = choosing && canChoose;
  return (
    <>
      <GamePage
        key={`${daily.day} ${round}`}
        title={GAME.name}
        subtitle={!subtitle ? undefined : number === null ? 'Just for the fun of it' : over ? 'A new guest tomorrow' : `Today\u2019s guest, number ${number}`}
        scene={yard ? <Courtyard {...yard} won={play.end === 'named'} settled={over} /> : undefined}
        right={
          over ? (
            <Animated.View key="friends" entering={enterFade()} style={styles.corner}>
              <TopButton label="Play with friends" onPress={() => router.push({ pathname: '/games/party', params: { game: 'whoami' } })} />
            </Animated.View>
          ) : canChoose ? (
            <View key="choices" style={styles.corner}>
              <ChoicesButton level={plays} open={open} onPress={() => setChoosing(!open)} />
            </View>
          ) : down ? (
            <Animated.View key="easier" entering={enterFade()} style={styles.corner}>
              <TopButton label="Make it easier" onPress={makeEasier} />
            </Animated.View>
          ) : undefined
        }
        footer={
          <View style={styles.wide}>
            {/* the clues fade out under the names, instead of being cut off */}
            <LinearGradient pointerEvents="none" colors={[`${theme.bg}00`, theme.bg]} style={styles.fade} />
            {over ? (
              <Animated.View entering={enterFade().delay(flying ? 200 : 0)} style={styles.after}>
                <Button game="whoami" kind={someone || at === 'today' ? 'quiet' : 'main'} label="Share" onPress={() => shareWords(shareText(play, number, downloadUrl()))} style={styles.grow} />
                {/* (after today's guest the filled button is the one in After) */}
                {someone ? <Button game="whoami" kind={at === 'today' ? 'quiet' : 'main'} label={todayWaits ? 'Today\u2019s guest' : 'Somebody else'} onPress={somebodyElse} style={styles.grow} /> : null}
              </Animated.View>
            ) : open ? (
              <Animated.View key="choices" entering={enterUp(0)} style={{ gap: 12 }}>
                <Choices level={plays} begun={isBegun(play)} onLevel={pickLevel} onWho={pickWho} />
                <Button kind="quiet" label="Done" onPress={() => setChoosing(false)} style={{ minHeight: tight ? 44 : 50 }} />
              </Animated.View>
            ) : (
              <Animated.View key={`names ${page}`} entering={enterUp(2)}>
                <Names play={play} tight={tight} onName={name} onPlace={from => setFlight({ page, from, to: null, down: false })} />
                <View style={{ marginTop: tight ? 8 : 10, minHeight: tight ? 44 : 50, justifyContent: 'center' }}>
                  {play.end ? null : play.out < CLUES ? (
                    <Button kind="quiet" label="Another clue" onPress={clue} style={{ minHeight: tight ? 44 : 50 }} />
                  ) : (
                    <Text maxFontSizeMultiplier={1.3} style={[styles.noMore, { color: theme.inkSoft }]}>No more clues. Trust your gut.</Text>
                  )}
                </View>
              </Animated.View>
            )}
          </View>
        }>
        <View onLayout={placed} style={[styles.wide, { paddingHorizontal: 20, marginTop: gap }]}>
          <Stage key={`stage ${page}`} name={who.name} tall={tall} out={play.out} misses={play.missed.length} lifted={!!play.end} won={play.end === 'named'} nudges={Math.floor((pokes + 1) / PEEKS.length)} placed={!!yard} onPoke={poke} />
          {over ? (
            <View style={{ marginTop: under }}>
              <Animated.View entering={flying ? undefined : enterUp(0)}>
                <View ref={headline} collapsable={false} onLayout={flying ? land : undefined} style={flying ? { opacity: 0 } : null}>
                  <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.who, { color: theme.ink }]}>{who.name}</Text>
                </View>
              </Animated.View>
              <Animated.View entering={come(1)}>
                <Text maxFontSizeMultiplier={1.4} style={[styles.end, { color: theme.inkSoft, fontSize: size }]}>{ending.length * size * 0.46 > across ? ending.replace('. ', '.\n') : ending}</Text>
              </Animated.View>
              <Animated.View entering={come(2)}>
                <Panel style={{ marginTop: 18 }}>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.about, { color: theme.ink }]}>{who.about}</Text>
                  {'open' in on ? (
                    <Button kind="quiet" label={`Read ${on.open}`} onPress={() => setReading([on.open])} style={{ marginTop: 14 }} />
                  ) : (
                    <Text maxFontSizeMultiplier={1.4} style={[styles.day, { color: theme.inkSoft }]}>{on.say}</Text>
                  )}
                </Panel>
              </Animated.View>
              {at === 'today' ? (
                <Animated.View entering={come(3)} style={{ marginTop: 16 }}>
                  <After game="whoami" day={daily.day} />
                </Animated.View>
              ) : null}
              <Animated.View entering={come(4)} style={{ marginTop: 14 }}>
                <AllClues play={play} />
              </Animated.View>
              <Animated.View entering={come(5)} style={{ marginTop: 28, gap: 10 }}>
                <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.next, { color: theme.ink }]}>For the next guest</Text>
                <Choices level={level} onLevel={pickLevel} onWho={pickWho} />
              </Animated.View>
              <Animated.View entering={come(6)} style={{ marginTop: 30 }}>
                <People met={people.value} />
              </Animated.View>
            </View>
          ) : (
            <Leaving key={`words ${page}`} ended={!!play.end}>
              <Animated.View key={line?.text ?? ''} entering={enterFade()}>
                <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={[styles.line, { color: theme.ink, marginTop: under }]}>{line?.text ?? helloLine(plays, !people.value.length, !subtitle || fontScale > 1.1, people.value.some(m => m.name === who.name))}</Text>
              </Animated.View>
              <Notes play={play} />
            </Leaving>
          )}
        </View>
      </GamePage>
      {/* over everything, because it goes from the foot of the page to the middle of it */}
      {flight ? (
        <View ref={sky} collapsable={false} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={StyleSheet.absoluteFill}>
          {flying ? (
            <Flight name={who.name} from={flying.from} to={flying.to} wide={across} style={[styles.who, { color: theme.ink }]} onDown={() => setFlight(f => f && { ...f, down: true })} />
          ) : null}
        </View>
      ) : null}
      {reading ? <BiblePassageReader references={reading} onClose={() => setReading(null)} backLabel="Back to the game" /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  wide: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  // (as wide as its words, and no wider than what the back button leaves)
  corner: { flexShrink: 1, flexDirection: 'row' },
  next: { fontFamily: GF.semi, fontSize: 19, lineHeight: 26 },
  // side by side, or one above the other when the words are set very large
  after: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  grow: { flexGrow: 1, paddingHorizontal: 16 },
  // from the top edge of the foot of the page, over the clues
  fade: { position: 'absolute', left: -20, right: -20, top: -32, height: 22 },
  line: { fontFamily: GF.semi, fontSize: 16.5, lineHeight: 23, textAlign: 'center', marginBottom: 10 },
  noMore: { fontFamily: GF.semi, fontSize: 16, textAlign: 'center' },
  who: { fontFamily: GF.bold, fontSize: 30, lineHeight: 38, textAlign: 'center' },
  end: { fontFamily: GF.medium, lineHeight: 24, textAlign: 'center', marginTop: 2 },
  about: { fontFamily: GF.medium, fontSize: 17, lineHeight: 25 },
  day: { fontFamily: GF.semi, fontSize: 15, lineHeight: 22, marginTop: 10 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
