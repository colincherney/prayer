// Crosswords: a little one every day, the same for everybody, and as many more after it as anyone likes.
// The puzzles are laid in src/games/cross/grid.ts, the rules are in play.ts, and the pieces of the page beside them.

import { Stack } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { petFeetOffset, petHeight } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { type Beat } from '@/games/cross/Board';
import { Finished, WORDS_MS } from '@/games/cross/Finished';
import { Page, useSmall } from '@/games/cross/Page';
import { barHeight, ClueBar, ClueList, HelpPanel, LevelPanel, LevelWord, ListIcon, spoken } from '@/games/cross/Panels';
import {
  arrow, boast, check, type Clue, cluesOf, currentClue, erase, finishedClues, goTo, isBegun, isDone, isFinished, isFull, notQuite, onCheck, onFull, type Play, praise,
  showLetter, showWord, soFar, step, tap, type,
} from '@/games/cross/play';
import { Stage } from '@/games/cross/Stage';
import { tonesOf } from '@/games/cross/tones';
import { useCrossword } from '@/games/cross/useCrossword';
import { Keys } from '@/games/Keys';
import { type Level } from '@/games/levels';
import { GLAD_MS, LEAVE } from '@/games/motion';
import { markPlayed } from '@/games/saved';
import { CrosswordScene } from '@/games/scenes/CrosswordScene';
import { Button, GF, Pal, shareWords } from '@/games/ui';
import { downloadUrl } from '@/lib/appLinks';
import { say, useSay } from '@/lib/say';

// The order of a win (design: MOTION.md). The last letter lands, and one wave runs over the board, from the first corner
// to the last in about 600. Half way through it your pal hops. Then it is quiet for a moment, the keyboard goes, and the
// board sets off for its place on the page that comes after (GLAD_MS).
const WAVE_MS = 34; // from one slant of tiles to the next
const HOP_AT = 300;
/** How long the line round the square holds back, after a word is finished, before it turns up in the next one. */
const PAUSE_MS = 260;
const NOTE_MS = 4200;
/** The pal at the top of the page, on a phone with room for it. */
const PAL = 50;
const ARROWS: Readonly<Record<string, 'up' | 'down' | 'left' | 'right'>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

// A letter typed changes nothing on the keyboard or on your pal, so they are not drawn again for it.
const Keyboard = memo(Keys);
const Watching = memo(Pal);

/** The desk by the window. Once the puzzle is done it is the same desk a moment later, and the one fades into the other. */
const Picture = memo(function Picture({ done, fresh, resting }: { done: boolean; /** It was finished just now. */ fresh: boolean; resting: boolean }) {
  const { width } = useWindowDimensions();
  // where the title and the board are depends on how much room the clock takes, and the desk goes with them
  const height = Math.round(Math.min(244, Math.max(220, 173 + useSafeAreaInsets().top)));
  return (
    <>
      {done && resting ? null : <CrosswordScene height={height} />}
      {done ? (
        <Animated.View pointerEvents="none" entering={fresh ? enterFade(300).delay(HOP_AT) : undefined} style={[styles.picture, { height: height * Math.max(1, width / 390) }]}>
          <CrosswordScene height={height} mood="won" />
        </Animated.View>
      ) : null}
    </>
  );
});

/** Reads a clue out when it becomes the one being written, with the letters it has by then. (On Android the clue's own bar does it.) */
function useClueAloud(play: Play | null) {
  const clue = play && !isDone(play) ? currentClue(play) : null; // the same object for as long as it is the same clue
  const newest = useRef(play);
  useEffect(() => {
    newest.current = play;
  });
  useEffect(() => {
    if (clue && newest.current && Platform.OS === 'ios') say(spoken(clue, soFar(newest.current, clue)));
  }, [clue]);
}

export default function CrosswordGame() {
  const { theme } = useTheme();
  const tones = useMemo(() => tonesOf(theme), [theme]);
  const reduce = useReducedMotion();
  const small = useSmall();
  const { fontScale } = useWindowDimensions();
  const game = useCrossword();
  const { play, on, number } = game;

  const [helping, setHelping] = useState(false);
  const [listing, setListing] = useState(false);
  const [choosing, setChoosing] = useState(false); // how hard it is
  const [note, setNote] = useState<string | null>(null);
  const [beats, setBeats] = useState<Readonly<Record<number, Beat>>>({});
  const [pause, setPause] = useState(0);
  const [joy, setJoy] = useState(0); // words finished: a hop for each
  const [glad, setGlad] = useState(0); // the whole of it finished: a hop, and hearts
  const [keys, setKeys] = useState(164); // how high the keyboard is
  const [won, setWon] = useState<string | null>(null); // the puzzle that was finished while this page was open
  const [cheering, setCheering] = useState(false);

  const puzzle = play ? `${on} ${play.cross.rows.join(' ')}` : '';
  const done = !!play && isDone(play);
  const resting = done && !cheering;
  const clue = play ? currentClue(play) : null;
  // Hard says nothing until it is full. So a full one that was left like that says it again when it is opened.
  const [touched, setTouched] = useState(false);
  const said = note ?? (play && !touched && !done && play.level === 'hard' && isFull(play) ? onFull('hard') : null);

  useSay(said);
  useClueAloud(play);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => {
    if (!cheering) return;
    const hop = setTimeout(() => setGlad(n => n + 1), reduce ? 0 : HOP_AT);
    const over = setTimeout(() => setCheering(false), reduce ? 400 : GLAD_MS);
    return () => {
      clearTimeout(hop);
      clearTimeout(over);
    };
  }, [cheering, reduce]);

  /**
   * What a change sets off: a word that settles, a word that shakes its head, the whole thing done, or a hint that
   * something is not right yet. `wrote` is for a change that put letters in.
   */
  const beat = useRef(0);
  const follow = (before: Play, after: Play, wrote: boolean) => {
    setNote(null);
    setTouched(true);
    setPause(0);
    const id = ++beat.current;
    const jump: Record<number, Beat> = {};
    if (isDone(after)) {
      const cols = after.cross.rows[0].length;
      [...after.letters].forEach((letter, at) => {
        if (letter !== '.') jump[at] = { id, wait: 40 + (Math.floor(at / cols) + (at % cols)) * WAVE_MS };
      });
      setWon(puzzle);
      setCheering(true);
      setHelping(false);
      setChoosing(false);
      prayerHaptic();
      say(praise(after.cross));
      if (on === 'today') markPlayed('crossword', game.day);
    } else {
      const had = finishedClues(before);
      const fresh = cluesOf(after.cross).filter(c => !had.has(c.i) && isFinished(after, c));
      const missed = wrote ? notQuite(before, after) : [];
      for (const c of missed) for (const at of c.squares) jump[at] = { id, wait: 0, no: true };
      // on Easy a letter shakes its head by itself
      const slips = wrote && after.level === 'easy' ? after.wrong.filter(at => at === before.at || before.letters[at] !== after.letters[at]) : [];
      for (const at of slips) jump[at] = { id, wait: 0, no: true };
      for (const at of after.shown.slice(before.shown.length)) jump[at] = { id, wait: 0 };
      for (const c of fresh) c.squares.forEach((at, k) => (jump[at] = { id, wait: k * 55 }));
      if (missed.length || slips.length) {
        softHaptic();
        say(slips.length ? `${after.letters[slips[0]]} is not right.` : 'Not right yet.');
      }
      if (fresh.length) {
        setPause(PAUSE_MS);
        authHaptic('success', false);
        setJoy(n => n + 1);
        say(`${fresh.map(c => c.answer.toLowerCase()).join(', ')}: right.`);
      } else if (after.shown.length > before.shown.length) {
        say(`It is ${after.letters[after.shown[after.shown.length - 1]]}.`);
      } else if (after.letters !== before.letters) {
        // for somebody who cannot see where the line round the square has gone
        const { i, squares } = currentClue(after);
        const where = `letter ${squares.indexOf(after.at) + 1} of ${squares.length}`;
        if (wrote && !missed.length && !slips.length && currentClue(before).i === i) say(`${after.letters[before.at]}. Next, ${where}.`);
        else if (after.letters[after.at] === ' ' && before.letters[after.at] !== ' ') say(`Empty: ${where}.`);
      }
      // (on Hard also after each word that was written over: there is nothing else to tell that it is still not right)
      const over = wrote && after.level === 'hard' && after.letters !== before.letters && currentClue(before).squares.at(-1) === before.at;
      if (isFull(after) && (!isFull(before) || after.level !== before.level || over)) setNote(onFull(after.level));
    }
    if (Object.keys(jump).length) setBeats(b => ({ ...b, ...jump }));
  };
  /** Returns whether anything came of it. */
  const change = (how: (p: Play) => Play, wrote = false): boolean => {
    const was = done ? null : game.act(how);
    if (was) follow(was.before, was.after, wrote);
    return !!was;
  };
  // The tiles and the keys keep the same functions for good, and these find the newest one.
  const newest = useRef(change);
  useEffect(() => {
    newest.current = change;
  });
  const onLetter = useCallback((letter: string) => newest.current(p => type(p, letter), true), []);
  const onDelete = useCallback(() => newest.current(erase), []);
  const onTap = useCallback((at: number) => {
    authHaptic('select');
    setChoosing(false);
    newest.current(p => tap(p, at));
  }, []);

  // On the web, the arrows of a real keyboard work too. (The letters are seen to in Keys.)
  useEffect(() => {
    if (Platform.OS !== 'web' || listing || done) return;
    const down = (e: KeyboardEvent) => {
      const by = ARROWS[e.key];
      if (!by) return;
      e.preventDefault();
      newest.current(p => arrow(p, by));
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [listing, done]);

  const look = () => {
    setHelping(false);
    const was = game.act(check);
    if (!was) return;
    if (was.after.wrong.length) softHaptic();
    else authHaptic('success', false);
    setNote(onCheck(was.after));
  };
  const show = (how: (p: Play) => Play) => {
    setHelping(false);
    if (!change(how, true)) setNote('That word is all there already.');
  };
  /** Before anything is written it begins anew at that level. After that it can only get easier, and what is right shows at once. */
  const pickLevel = (level: Level) => {
    const was = game.setLevel(level);
    if (was && isBegun(was.before)) follow(was.before, was.after, false);
    else setBeats({});
  };
  const pick = (c: Clue) => {
    setListing(false);
    setHelping(false);
    setChoosing(false);
    change(p => goTo(p, c)); // (nothing happens to one that is done)
  };
  /** Another puzzle on the page: nothing of the last one stays. */
  const turnTo = (which: () => void) => {
    setListing(false);
    setHelping(false);
    setChoosing(false);
    setNote(null);
    setTouched(false);
    setBeats({});
    setWon(null);
    setJoy(0);
    setGlad(0);
    which();
  };

  // the clue and the keyboard stay until the cheering is nearly over, and are gone just before the board needs the room
  const gone = useSharedValue(0);
  useEffect(() => {
    gone.set(!done ? 0 : reduce ? 1 : withDelay(GLAD_MS - LEAVE.duration, withTiming(1, LEAVE)));
  }, [done, reduce, gone]);
  const fading = useAnimatedStyle(() => ({ opacity: 1 - gone.get() }));

  const tool = [styles.tool, { backgroundColor: theme.surface, borderColor: theme.line }];
  const tools = play ? (
    <View style={styles.tools}>
      <PressScale accessibilityRole="button" accessibilityLabel="All the clues" onPress={() => setListing(true)} style={tool}>
        <ListIcon color={theme.ink} />
      </PressScale>
      {done || play.level === 'hard' ? null : (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel="Help"
          accessibilityState={{ expanded: helping }}
          onPress={() => {
            setChoosing(false);
            setHelping(h => !h);
          }}
          style={[tool, styles.helpTool, helping && { backgroundColor: tones.wash }]}>
          <Text maxFontSizeMultiplier={1.2} style={[styles.toolText, { color: theme.ink }]}>Help</Text>
        </PressScale>
      )}
    </View>
  ) : null;
  // after today's own, the one button that stands out is in what comes after it (After)
  const today = on === 'today' && !game.late;
  const footer = resting ? (
    <Animated.View entering={enterFade(280).delay(won === puzzle && !reduce ? WORDS_MS + 120 : 0)} style={styles.buttons}>
      <Button label="Share" kind="quiet" onPress={() => shareWords(`${boast(on === 'today' ? number : null, play.peeks, play.level)}\n${downloadUrl()}`)} style={{ flex: 1, paddingHorizontal: 12 }} />
      {game.late ? (
        <Button label="Today’s crossword" game="crossword" onPress={() => turnTo(game.catchUp)} style={{ flex: 1.6, paddingHorizontal: 12 }} />
      ) : (
        <Button label="Another one" kind={today ? 'quiet' : 'main'} game="crossword" onPress={() => turnTo(game.another)} style={{ flex: 1.6, paddingHorizontal: 12 }} />
      )}
    </Animated.View>
  ) : undefined;
  const title = on === 'more' ? 'One more' : 'Crossword';
  const level = play ? (
    <LevelWord
      number={on === 'more' ? null : number}
      level={play.level}
      open={choosing}
      still={done}
      small={small}
      onPress={() => {
        setHelping(false);
        setChoosing(c => !c);
      }}
    />
  ) : null;
  const space = small ? 8 : 12; // between the clue and the keyboard

  return (
    <Page small={small} title={title} under={level} right={tools} footer={footer} scene={<Picture done={done} fresh={done && won === puzzle} resting={resting} />}>
      {/* From iOS 26 on a swipe to the right from anywhere goes back. The keys write as soon as a finger lands on them, so a
          swipe that starts there would write a letter. From the edge of the screen it still goes back. */}
      <Stack.Screen options={{ fullScreenGestureEnabled: false }} />
      {play && clue ? (
        <>
          <Stage key={puzzle} play={play} small={small} beats={beats} pause={pause} tones={tones} resting={resting} cheer={won === puzzle} onTap={onTap}>
            <Finished play={play} small={small} cheer={won === puzzle} today={today ? game.day : null} next={game.late ? 'And there is a new one already.' : null} />
          </Stage>
          {resting ? null : (
            <Animated.View pointerEvents={done ? 'none' : 'auto'} style={[styles.foot, { paddingBottom: small ? 6 : 10 }, fading]}>
              {choosing ? (
                <LevelPanel play={play} height={barHeight(small, fontScale) + space + keys} onPick={pickLevel} onClose={() => setChoosing(false)} />
              ) : (
                <>
                  <ClueBar play={play} clue={clue} note={said} small={small} tones={tones} onStep={by => change(p => step(p, by))} onList={() => setListing(true)} />
                  <View style={{ height: space }} />
                  {helping ? (
                    <HelpPanel height={keys} small={small} onCheck={look} onLetter={() => show(showLetter)} onWord={() => show(showWord)} onClose={() => setHelping(false)} />
                  ) : (
                    <View onLayout={e => setKeys(e.nativeEvent.layout.height)}>
                      <Keyboard onLetter={onLetter} onDelete={onDelete} />
                    </View>
                  )}
                </>
              )}
            </Animated.View>
          )}
          {small || resting ? null : (
            // stands on the desk, on the line where the page's own head ends, looking down at the board
            <Animated.View exiting={FadeOut.duration(LEAVE.duration)} pointerEvents="box-none" style={styles.line}>
              <View pointerEvents="box-none" style={{ position: 'absolute', right: 22, bottom: petFeetOffset(PAL) - petHeight(PAL) }}>
                <Watching size={PAL} hop={joy + glad} cheer={glad} bare />
              </View>
            </Animated.View>
          )}
          {listing ? (
            <ClueList play={play} tones={tones} onPick={pick} onClose={() => setListing(false)} onSwap={on === 'more' && !done ? () => turnTo(game.swap) : undefined} />
          ) : null}
        </>
      ) : (
        // nearly always there at once: this is for a slow connection, or for no puzzle at all
        <Animated.View entering={enterFade(300).delay(350)} style={styles.none}>
          <Pal size={96} sleepy={game.ready} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.noneText, { color: theme.ink }]}>{game.ready ? 'No crossword just now. Come back in a little while.' : 'Laying out the letters\u2026'}</Text>
        </Animated.View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', gap: 8 },
  tool: { height: 44, minWidth: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  helpTool: { paddingHorizontal: 16 },
  toolText: { fontFamily: GF.semi, fontSize: 15.5 },
  buttons: { flexDirection: 'row', gap: 10 },
  foot: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  line: { position: 'absolute', left: 0, right: 0, top: 0, height: 0 },
  picture: { position: 'absolute', left: 0, right: 0, top: 0 },
  none: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
  noneText: { fontFamily: GF.semi, fontSize: 18, lineHeight: 26, textAlign: 'center' },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
