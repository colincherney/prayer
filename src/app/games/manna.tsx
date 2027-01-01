// Manna: a five-letter word from a Bible verse, a new one every morning and the same for everybody, at every level. Six
// tries; then the whole verse, with the word lit up. After today's there are as many more as anyone likes ("Gather
// another").
// The rules are in src/games/manna/rules.ts, and the pieces of the page beside them.

import { Stack } from 'expo-router';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { builtInFor, useDaily, usePool } from '@/games/content/store';
import { puzzleNumber } from '@/games/day';
import { type KeyMark, Keys } from '@/games/Keys';
import { forLevel, type Level } from '@/games/level';
import { useLevel } from '@/games/levels';
import { Board, LAST_JUMP, ROW_TURNS } from '@/games/manna/Board';
import { Camp } from '@/games/manna/Camp';
import { Beneath, Choice, choiceNeeds, HowTo, NewDay } from '@/games/manna/Cards';
import { Companion } from '@/games/manna/Companion';
import { Falling } from '@/games/manna/Falling';
import { Finished } from '@/games/manna/Finished';
import { knows } from '@/games/manna/guesses';
import { lookOf } from '@/games/manna/look';
import {
  atLevel, begin, camp, choiceAt, dayAfter, fit, gather, given, helpNow, isFull, isOver, isThere, isWon, KEEP, keyMarks, LETTERS, nextWord, readBasket,
  readRound, remark, type Round, roundFor, rowMiddle, rowNow, rubbed, SAY, sayRow, sent, shareText, shutLevels, trouble, troubleWords, typed, verdict,
} from '@/games/manna/rules';
import { useLocalDay } from '@/games/manna/useLocalDay';
import { EACH, FLIP, GLAD_MS, LEAVE } from '@/games/motion';
import { markPlayed, useSaved } from '@/games/saved';
import { Button, GamePage, GF, shareWords } from '@/games/ui';
import { downloadUrl } from '@/lib/appLinks';
import { say } from '@/lib/say';

/** How long the last row is looked at before the verse comes. */
const AFTER = { won: GLAD_MS, lost: 1100 } as const;
/** A phone less tall than this has no room for the picture: the board needs all of it. */
const PICTURE_FROM = 660;
/** What is offered to somebody who is stuck. */
const AID = { nudge: 'A little nudge', easier: 'Make it easier' } as const;
/** How many days of coming words "Gather another" leaves alone while there are others. */
const DAYS_AHEAD = 120;

// A letter typed changes nothing on the keyboard but the Enter key, so it is not drawn again for each one.
const Keyboard = memo(Keys);

/** A guess on its way: the row that is turning over, and what comes once it has. */
type Turning = { row: number; end: 'won' | 'lost' | null; said: string; remark: string | null };

export default function MannaGame() {
  const today = useLocalDay();
  // The day being played. It stays as it is when midnight passes in the middle of a word, and the new one is offered.
  const [day, setDay] = useState(today);
  return (
    <>
      {/* From iOS 26 on a swipe to the right from anywhere goes back. The keys write as soon as a finger lands on them, so a
          swipe that starts there would write a letter. From the edge of the screen it still goes back. */}
      <Stack.Screen options={{ fullScreenGestureEnabled: false }} />
      <Day key={day} day={day} isOld={day !== today} onNew={() => setDay(today)} />
    </>
  );
}

function Day({ day, isOld, onNew }: { day: string; isOld: boolean; onNew: () => void }) {
  const { theme } = useTheme();
  const look = useMemo(() => lookOf(theme), [theme]);
  const reduce = useReducedMotion();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const small = height < 620;
  const grown = Math.min(1.3, Math.max(1, fontScale || 1)); // how much larger somebody has set their words
  const picture = height >= PICTURE_FROM ? camp(width, insets.top, grown) : null;
  const ground = picture?.ground ?? 0;
  const under = Math.round((small ? 40 : height < 700 ? 46 : 56) * grown); // the words between the board and the keys
  const scrolled = useSharedValue(0); // how far the last page has been scrolled

  const daily = useDaily('word');
  const pool = usePool('word');
  const kept = useSaved(KEEP.today, readRound);
  const more = useSaved(KEEP.more, readRound);
  const basket = useSaved(KEEP.basket, readBasket);
  const own = useLevel('manna'); // for every word that has not been guessed at yet; one that has keeps its own
  const [extra, setExtra] = useState(false); // playing one gathered after today's
  const todays = useMemo(() => roundFor(kept.value, daily.day === day ? daily.item : null, day, own.level), [kept.value, daily, day, own.level]);
  const another = useMemo(() => (more.value && !more.value.rows.length ? atLevel(more.value, own.level) : more.value), [more.value, own.level]);
  const round = extra ? another : todays;
  const answer = round?.item.word ?? '';
  // (a round already begun needs nothing from the store, which by then may be busy with the next day)
  const begun = extra || (!!todays && todays.rows.length > 0);
  const ready = kept.ready && more.ready && basket.ready && own.ready && !!round && (begun || daily.ready);

  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const [turning, setTurning] = useState<Turning | null>(null);
  const [after, setAfter] = useState<'won' | 'lost' | null>(null); // between the last tile and the verse
  const [found, setFound] = useState(false); // the word has been found just now, on this page
  const [shake, setShake] = useState({ row: 0, times: 0 });
  const [says, setSays] = useState<{ text: string; id: number } | null>(null);
  const [joy, setJoy] = useState(0);
  const [touched, setTouched] = useState(0);
  const [stay, setStay] = useState(false); // finishing an old word although there is a new one
  const [help, setHelp] = useState(false); // how to play has been asked for
  const [nod, setNod] = useState({ row: -1, times: 0 }); // the given letter was typed although it is there
  const tell = useCallback((text: string) => {
    setSays(s => ({ text, id: (s?.id ?? 0) + 1 }));
    say(text);
  }, []);

  const busy = !!turning || !!after;
  const done = ready && isOver(round) && !busy;
  // (this does not wait for a word to be there: in the morning the store has gone on to the new day, and has none for the
  // old one any more. A page that waited for it would stay empty.)
  const untouched = kept.ready && !extra && !todays?.rows.length;
  const offering = ready && isOld && !untouched && !done && !busy && !stay;
  const covered = ready && !done && (!basket.value.seen || offering || help); // a card lies over the board
  const choosing = ready && !covered && !busy && !isOver(round) && !round.rows.length && !round.typing;
  const sunUp = !!round && isWon(round) && !turning;

  // Nothing to lose: the new day's word simply takes the old one's place.
  useEffect(() => {
    if (isOld && untouched) onNew();
  }, [isOld, untouched, onNew]);

  // The row turns over, one tile after another, and then whatever that brings.
  useEffect(() => {
    if (!turning) return;
    const ticks = reduce ? [] : Array.from({ length: LETTERS }, (_, i) => setTimeout(softHaptic, i * EACH + FLIP.duration / 2));
    const end = setTimeout(
      () => {
        setTurning(null);
        say(turning.said);
        if (turning.end) setAfter(turning.end);
        if (turning.end === 'won') {
          setFound(true);
          prayerHaptic();
        } else if (turning.remark) tell(turning.remark);
      },
      reduce ? 200 : ROW_TURNS + 60,
    );
    return () => [...ticks, end].forEach(clearTimeout);
  }, [turning, reduce, tell]);
  // The winning letters jump one after another, and your pal with the last of them.
  useEffect(() => {
    if (!after) return;
    const jump = after === 'won' ? setTimeout(() => setJoy(n => n + 1), LAST_JUMP) : undefined;
    const end = setTimeout(() => setAfter(null), AFTER[after]);
    return () => {
      clearTimeout(jump);
      clearTimeout(end);
    };
  }, [after]);
  useEffect(() => {
    if (!says) return;
    const t = setTimeout(() => setSays(null), 2400);
    return () => clearTimeout(t);
  }, [says]);
  // Your pal watches while letters are being typed, and looks away again a little after the last one.
  useEffect(() => {
    if (!touched) return;
    const t = setTimeout(() => setTouched(0), 4000);
    return () => clearTimeout(t);
  }, [touched]);

  const save = extra ? more.save : kept.save;
  // The round as it is now. Two keys can come before the page has been drawn again, and the second goes on from the first.
  const now = useRef(round);
  useLayoutEffect(() => {
    now.current = round;
  }, [round]);
  const change = (next: Round) => {
    setTouched(n => n + 1);
    if (next === now.current) return;
    now.current = next;
    save(next);
  };
  const closeHowTo = () => {
    setHelp(false);
    if (!basket.value.seen) basket.save({ ...basket.value, seen: true });
  };
  const pickLevel = (next: Level) => {
    if (!round) return;
    setNod({ row: -1, times: 0 });
    // a word that has begun changes by itself; before that it is a choice for the days to come as well
    if (round.rows.length) save(atLevel(round, next));
    else own.setLevel(next);
  };
  const onLetter = (letter: string) => {
    const was = now.current;
    if (!ready || offering || !was) return;
    if (covered) closeHowTo();
    // Whoever types the whole word in Easy begins with the letter that is there already. It nods, and is not put in twice.
    if (isThere(was, letter) && !isOver(was) && nod.row !== was.rows.length) {
      setNod(n => ({ row: was.rows.length, times: n.times + 1 }));
      setTouched(n => n + 1);
      return;
    }
    const next = typed(was, letter);
    change(next);
    // (the key that sends it lights up: whoever can't see that is told)
    if (next !== was && isFull(next)) say(`${rowNow(next)}. Enter sends it.`);
  };
  const onDelete = () => {
    if (ready && !offering && now.current) change(rubbed(now.current));
  };
  const onEnter = () => {
    const was = now.current;
    if (!ready || offering || turning || !was || isOver(was)) return;
    if (covered) {
      closeHowTo();
      return;
    }
    if (was.rows.length > round.rows.length) return; // (sent this very moment, and the tiles do not turn yet)
    const wrong = trouble(was, w => knows(w, pool.items));
    if (wrong) {
      authHaptic('error');
      setShake(s => ({ row: was.rows.length, times: s.times + 1 }));
      tell(troubleWords(was, wrong));
      return;
    }
    const next = sent(was);
    const last = isOver(next) ? verdict(next) : null;
    change(next);
    // written down at once, so that leaving while the tiles turn loses nothing
    if (last) {
      basket.save(gather(basket.value, next));
      if (!extra) markPlayed('manna', day, isWon(next));
    }
    setSays(null);
    setTurning({
      row: was.rows.length,
      end: last ? (isWon(next) ? 'won' : 'lost') : null,
      said: [sayRow(rowNow(was), answer), last?.head, last?.line].filter(Boolean).join(' '),
      remark: remark(next),
    });
  };
  const aid = round ? helpNow(round) : null;
  // The keys keep the same three functions for good, and these find the newest ones.
  const newest = useRef({ onLetter, onDelete, onEnter });
  useLayoutEffect(() => {
    newest.current = { onLetter, onDelete, onEnter };
  });
  const letterKey = useCallback((letter: string) => newest.current.onLetter(letter), []);
  const deleteKey = useCallback(() => newest.current.onDelete(), []);
  const enterKey = useCallback(() => newest.current.onEnter(), []);

  // What the keys know waits until the tiles have turned.
  const seenRows = round ? (turning ? round.rows.slice(0, turning.row) : round.rows).join(' ') : '';
  const first = round ? given(round) : '';
  const marks = useMemo(() => {
    const out: Record<string, KeyMark> = {};
    const known = { ...keyMarks(seenRows ? seenRows.split(' ') : [], answer), ...(first ? { [first]: 'right' as const } : {}) };
    for (const [letter, mark] of Object.entries(known)) out[letter] = { bg: look.key[mark].bg, ink: look.key[mark].ink, say: SAY[mark] };
    return out;
  }, [seenRows, answer, first, look]);

  const waiting = more.value && !isOver(more.value); // an extra one that was left in the middle
  const canGather = ready && pool.ready && (!!waiting || pool.items.some(i => i.word !== answer));
  const gatherAnother = () => {
    if (!round) return;
    if (!waiting) {
      const soon = Array.from({ length: DAYS_AHEAD }, (_, k) => builtInFor('word', dayAfter(day, k + 1))?.word ?? '');
      const next = nextWord(forLevel(pool.items, own.level), basket.value.used, answer, soon, Math.random());
      if (!next) return;
      if (next.used.length !== basket.value.used.length) basket.save({ ...basket.value, used: next.used });
      more.save(begin(next.item, '', own.level));
    }
    setSays(null);
    setShake({ row: 0, times: 0 });
    setNod({ row: -1, times: 0 });
    setFound(false);
    setExtra(true);
    scrolled.set(withTiming(0, LEAVE));
  };
  const share = () => round && shareWords(shareText(round, puzzleNumber(day), downloadUrl()));

  const size = room ? fit(room.width - 48, room.height - (picture ? 8 : small ? 12 : 36)) : null;
  const card = { top: ground, room: (room?.height ?? 0) + under, small: height / grown < 620 }; // where a card lies
  // After the day's own word the page itself says what comes next (After.tsx), and these two are quiet. After any other
  // word the next one comes first.
  const todaysOwn = !isOld && !extra;
  const wide = { flex: width / grown < 360 ? 1.5 : 1, paddingHorizontal: 12 }; // the longer words need more of a narrow phone
  const onward = isOld ? (
    <Button label="Today’s word" game="manna" onPress={onNew} style={wide} />
  ) : canGather ? (
    <Button label={waiting && !extra ? 'Keep gathering' : 'Gather another'} kind={todaysOwn ? 'quiet' : 'main'} game="manna" onPress={gatherAnother} style={wide} />
  ) : null;
  const footer = done ? (
    <Animated.View entering={enterFade(280)} style={{ flexDirection: 'row', gap: 10 }}>
      <Button label="Share" kind={onward || todaysOwn ? 'quiet' : 'main'} game="manna" onPress={share} style={styles.share} />
      {onward}
    </Animated.View>
  ) : undefined;

  return (
    <GamePage
      title={extra ? 'Extra manna' : `Manna ${puzzleNumber(day)}`}
      scroll={false}
      footer={footer}
      right={
        ready && !done ? (
          // (on a very small phone your pal stands in that corner)
          <PressScale accessibilityRole="button" accessibilityLabel="How to play" onPress={() => setHelp(true)} style={[styles.ask, !picture && { marginRight: 92 }, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <Text allowFontScaling={false} style={[styles.askText, { color: theme.ink }]}>?</Text>
          </PressScale>
        ) : undefined
      }
      scene={picture && kept.ready ? <Camp height={picture.height} up={sunUp} fresh={found} scrolled={scrolled} /> : undefined}>
      {!ready ? null : done ? (
        <Finished
          round={round}
          extra={extra || isOld}
          gathered={basket.value.gathered}
          look={look}
          foot={isOld ? 'Fresh manna is on the ground.' : extra ? '' : 'Fresh manna tomorrow morning.'}
          from={found && room && size && !reduce ? { y: ground + rowMiddle(room.height, size, round.rows.length - 1), wide: LETTERS * size.tile + (LETTERS - 1) * size.gap } : null}
          ground={ground}
          scrolled={scrolled}
        />
      ) : (
        <Animated.View key={extra ? answer : 'today'} entering={enterFade(220)} exiting={FadeOut.duration(LEAVE.duration)} style={{ flex: 1, paddingTop: ground }}>
          <View style={{ flex: 1 }}>
            <Beneath covered={covered}>
              <View style={styles.board} onLayout={e => setRoom({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
                {size ? (
                  <Board
                    rows={round.rows}
                    now={turning && !round.typing ? '' : rowNow(round)}
                    isGiven={!!first}
                    nod={nod.times}
                    answer={answer}
                    turning={turning && !reduce ? turning.row : null}
                    wave={after === 'won' ? round.rows.length - 1 : null}
                    shake={shake}
                    size={size.tile}
                    gap={size.gap}
                    look={look}
                  />
                ) : null}
              </View>
              {choosing && room && size ? <Choice at={choiceAt(room.height, size, choiceNeeds(width, grown))} level={round.level} onPick={pickLevel} /> : null}
              <View style={[styles.under, { height: under }]}>
                {aid === 'hint' ? (
                  <Animated.Text
                    key={answer}
                    entering={enterFade(260)}
                    maxFontSizeMultiplier={1.3}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[styles.hint, small && styles.hintSmall, { color: theme.ink }]}>
                    {round.item.hint}
                  </Animated.Text>
                ) : aid && !turning ? (
                  <Animated.View key={aid} entering={enterFade(260)}>
                    <PressScale
                      haptic="select"
                      accessibilityRole="button"
                      accessibilityLabel={AID[aid]}
                      hitSlop={6}
                      onPress={() => {
                        if (aid === 'easier') return pickLevel('medium');
                        save({ ...round, nudged: true });
                        say(round.item.hint);
                      }}
                      style={[styles.nudge, small && styles.nudgeSmall, { borderColor: theme.line, backgroundColor: theme.surface }]}>
                      <Text maxFontSizeMultiplier={1.3} style={[styles.nudgeText, { color: theme.inkSoft }]}>{AID[aid]}</Text>
                    </PressScale>
                  </Animated.View>
                ) : round.rows.length === 0 && !covered ? (
                  <Animated.Text entering={enterFade(260)} maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.hint, small && styles.hintSmall, { color: theme.inkSoft }]}>Any five-letter word is a good start.</Animated.Text>
                ) : null}
              </View>
            </Beneath>
          </View>
          <View accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} style={{ paddingBottom: small ? 6 : 10 }}>
            <Keyboard onLetter={letterKey} onDelete={deleteKey} onEnter={enterKey} enterReady={isFull(round) && !turning ? look.key.right : undefined} marks={marks} />
          </View>
          {offering ? (
            <NewDay {...card} onGo={onNew} onStay={() => setStay(true)} />
          ) : covered ? (
            <HowTo {...card} look={look} onClose={closeHowTo} levels={help ? { level: round.level, off: shutLevels(round), onPick: pickLevel } : undefined} />
          ) : null}
        </Animated.View>
      )}
      {after === 'won' && !reduce ? <Falling width={width} from={-insets.top - 130} to={height * 0.6} /> : null}
      <Companion says={says} lean={!done && !!round && (isFull(round) || !!turning)} watching={!done && touched > 0} joy={joy} ground={ground} grown={grown} scrolled={scrolled} />
    </GamePage>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  under: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  hint: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  hintSmall: { fontSize: 13.5, lineHeight: 18 },
  nudge: { minHeight: 44, borderRadius: 999, borderWidth: 1, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  nudgeSmall: { minHeight: 36 },
  nudgeText: { fontFamily: GF.semi, fontSize: 14.5 },
  share: { flex: 1, paddingHorizontal: 12 },
  // the twin of the button that goes back
  ask: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  askText: { fontFamily: GF.semi, fontSize: 20, lineHeight: 26, textAlign: 'center' },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
