// Emoji Stories: a Bible story told in two to six pictures. They come out on a little stage one after another, and
// you say which story it is as soon as you know. Eight stories to a round.
//
// The rules are in src/games/emoji/rules.ts, the theatre in Stage.tsx beside it, and how it all fits on a phone in
// place.ts. The village square that the theatre stands in is src/games/scenes/EmojiScene.tsx.

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnShow } from '@/components/pets/anim';
import { petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { DURATION } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { usePool } from '@/games/content/store';
import { LastPage, Onward, Titles, Told, type Stood } from '@/games/emoji/parts';
import { pageFor } from '@/games/emoji/place';
import {
  aloud,
  answerNow,
  coming,
  couldBeEasier,
  deal,
  eased,
  easier,
  guess,
  isLast,
  isOver,
  leftOver,
  levelSays,
  markOf,
  marks,
  onward,
  pictures,
  popOut,
  readKept,
  roundSize,
  score,
  shareText,
  storyKey,
  storyNow,
  verdict,
  type Round,
} from '@/games/emoji/rules';
import { Seat, SHUT_MS, Stage } from '@/games/emoji/Stage';
import { LEVEL_NAMES, Levels, LEVELS, levelWord, useLevel, type Level } from '@/games/levels';
import { gameOf } from '@/games/list';
import { LEAVE } from '@/games/motion';
import { EmojiScene } from '@/games/scenes/EmojiScene';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import { Button, GamePage, GF, Pal, shareWords } from '@/games/ui';
import { downloadUrl } from '@/lib/appLinks';
import { router } from '@/lib/nav';
import { say } from '@/lib/say';

const GAME = gameOf('emoji')!;
/**
 * The first picture waits for the curtain. Each one after it waits until there has been time to look at the last, and
 * to read a title or two: nobody should have to race. Whoever is quicker than that taps the stage for the next one.
 */
const FIRST_MS = 620;
const NEXT_MS = 2400;
/**
 * Once a story is named: its title lights up where the finger was and the puppets take their hop, and your pal hops
 * along with them. Only then do the four titles make room for the story. (Longer when it was another one: there are two
 * titles to look at then.)
 */
const HOP_MS = 300;
const LOOK_MS = 900;
const LOOK_LONGER_MS = 1300;
/** What is done with fades away. */
const LEAVING = FadeOut.duration(LEAVE.duration).easing(LEAVE.easing);
/** The big drawings: each is drawn again when something happens to it, and not for each picture that comes out. */
const Watcher = memo(Pal);
const Square = memo(EmojiScene);

export default function EmojiGame() {
  const { theme } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const showing = useOnShow();
  const pool = usePool('emoji');
  const kept = useSaved(keyOf('emoji'), readKept);
  const { value, save } = kept;
  const liked = useLevel('emoji');
  const ready = kept.ready && pool.ready && liked.ready;

  const [phase, setPhase] = useState<'start' | 'play' | 'end'>('start');
  // the round just finished, for the last page (what is kept on the phone is only ever a round still going)
  const [done, setDone] = useState<Round | null>(null);
  const [plays, setPlays] = useState(0);
  // the curtain is shut for a moment between two stories
  const [changing, setChanging] = useState(false);
  // the story whose answer has been looked at, and can make room for the story itself
  const [looked, setLooked] = useState(-1);
  // the story after which this round was made easier
  const [easedAt, setEasedAt] = useState(-1);
  const [hop, setHop] = useState(0);
  const [cheer, setCheer] = useState(0);
  // the story that is being read in the Bible, over the stage
  const [reading, setReading] = useState<string[] | null>(null);
  const read = (ref: string) => setReading([ref]);
  const stood: Stood = useRef({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const round = phase === 'end' ? done : value.round;
  const at = round ? round.at : 0;
  const story = round ? storyNow(round) : null;
  const all = story ? pictures(story) : [];
  const answer = round ? answerNow(round) : undefined;
  const mark = story && answer ? markOf(story, answer) : null;
  const told = !!mark && looked === at;
  // (a round that still has stories to come keeps its level, whatever the next one will be)
  const going = value.round && !isOver(value.round) ? value.round : null;
  const level = going ? going.level : liked.level;
  const most = round && story ? coming(story, round.level) : 0;
  // with reduced motion the pictures do not come out: they are simply there
  const out = !round ? 0 : answer ? all.length : reduce ? most : round.out;

  // the next picture comes out: by itself after a while, or at once when the stage is tapped
  const onTheWay = phase === 'play' && !changing && !answer && out < most && showing;
  const bringOut = useCallback(() => {
    const before = value.round;
    if (!before) return;
    const after = popOut(before);
    softHaptic();
    save({ ...value, round: after });
    // (a screen reader has a name for every one of them)
    say(pictures(storyNow(before)).slice(before.out, after.out).join(' '));
  }, [value, save]);
  useEffect(() => {
    if (!onTheWay) return;
    // (on Easy they all come together, also in a round that was made easier with some of them out already)
    const t = setTimeout(bringOut, out && level !== 'easy' ? NEXT_MS : FIRST_MS);
    return () => clearTimeout(t);
  }, [onTheWay, out, level, bringOut]);

  // it has been named: your pal is glad about it, and then it has been looked at for long enough
  useEffect(() => {
    if (phase !== 'play' || !mark || told) return;
    const glad = setTimeout(() => {
      if (mark === 'wrong') return;
      setHop(n => n + 1);
      if (mark === 'early') setCheer(n => n + 1);
    }, HOP_MS);
    const t = setTimeout(() => setLooked(at), mark === 'wrong' ? LOOK_LONGER_MS : LOOK_MS);
    return () => {
      clearTimeout(glad);
      clearTimeout(t);
    };
  }, [phase, mark, told, at]);

  const begin = () => {
    if (value.round) setLooked(answer ? at : -1);
    else {
      const dealt = deal(pool.items, value.seen, Math.floor(Math.random() * 0xffffffff), liked.level);
      if (!dealt) return;
      save({ ...value, ...dealt });
      setLooked(-1);
    }
    setEasedAt(-1);
    if (phase === 'end') {
      // a new page for a new round, so that it starts from the top again, with your pal sitting still
      setPlays(n => n + 1);
      setHop(0);
      setCheer(0);
    }
    setPhase('play');
  };

  const choose = (pick: string) => {
    if (!round || !story || answer || changing) return;
    const after = guess(round, pick, out);
    const given = answerNow(after)!;
    const how = markOf(story, given);
    const first = value.first || (how === 'early' ? storyKey(story.title) : '');
    save({ ...value, round: after, first });
    authHaptic(how === 'wrong' ? 'error' : 'success');
    if (isOver(after)) markPlayed('emoji');
    say(aloud(story, given, at));
  };
  // (the titles hold on to this one, so that they need not be drawn again each time a picture comes out)
  const chosen = useRef(choose);
  useEffect(() => {
    chosen.current = choose;
  });
  const onPick = useCallback((title: string) => chosen.current(title), []);

  // For the next round, and for the one that is waiting too. Once something in it has been named, that one can only get
  // easier. Before that a harder level puts its stories back, and the next round is dealt at that level.
  const pickLevel = (to: Level) => {
    liked.setLevel(to);
    const waiting = value.round;
    if (!waiting) return;
    if (waiting.answers.length || LEVELS.indexOf(to) <= LEVELS.indexOf(waiting.level)) return save({ ...value, round: eased(waiting, to) });
    const back = new Set(waiting.items.map(i => storyKey(i.title)));
    save({ ...value, round: null, seen: value.seen.filter(k => !back.has(k)) });
  };
  const ease = () => {
    const to = round && easier(round.level);
    if (!to) return;
    pickLevel(to);
    setEasedAt(at);
    say(`${LEVEL_NAMES[to]} now. ${says[to]}`);
  };

  const next = () => {
    if (!round || changing) return;
    setChanging(true);
    timer.current = setTimeout(() => {
      setChanging(false);
      if (!isLast(round)) return save({ ...value, round: onward(round) });
      setDone(round);
      setPhase('end');
      save({ ...value, round: null });
      setHop(n => n + 1);
      setCheer(n => n + 1);
      prayerHaptic();
      const { right, of } = score(round);
      say(`${right} of ${of}. ${verdict({ right, of })}`);
    }, reduce ? 0 : SHUT_MS);
  };

  const says = levelSays(reduce);
  const size = useMemo(() => roundSize(pool.items), [pool.items]);
  const empty = ready && !size && !value.round;
  const sign = phase === 'play' || !ready ? null : phase === 'end' && done ? scoreSign(done) : value.round ? { big: `Story ${at + 1}`, small: 'Right where you left it' } : startSign(size);
  const label = sign ? `The curtain is shut. A card in front of it says: ${spoken(sign)}` : out ? `On the stage: ${all.slice(0, out).join(' ')}${!answer && most < all.length ? `. ${all.length - most} more ${all.length - most === 1 ? 'is' : 'are'} hiding until you answer.` : ''}` : 'The curtain is opening.';
  const { tight, gap, under, w, h, roof, pal, seat, square } = pageFor({ width, height, top: insets.top, bottom: insets.bottom, fontScale });
  // While the curtain is shut between two stories there is nothing under it. What is done with has begun to fade by
  // then, and nothing new has come. (The button under the last story stays: there is another one in its place at once.)
  const asking = phase === 'play' && !told && !changing;
  const telling = phase === 'play' && told && !changing;

  return (
    <>
      <GamePage
        key={plays}
        title={GAME.name}
        scene={<Square height={square} mood={phase === 'end' ? 'won' : 'play'} />}
        footer={
          phase === 'play' ? (
            round && told && (telling || isLast(round)) ? (
              <Animated.View entering={FadeIn.delay(260).duration(DURATION.quick)} exiting={LEAVING}>
                <Onward label={isLast(round) ? 'Take a bow' : 'Next story'} onPress={next} onEase={couldBeEasier(round) ? ease : undefined} eased={easedAt === at ? round.level : undefined} />
              </Animated.View>
            ) : null
          ) : ready && !empty ? (
            <Animated.View key={phase} exiting={LEAVING} style={{ gap: tight ? 12 : 16 }}>
              {phase === 'start' ? <Levels game="emoji" level={level} onPick={pickLevel} says={says} off={going?.answers.length ? LEVELS.slice(LEVELS.indexOf(going.level) + 1) : undefined} /> : null}
              <Button game="emoji" label={phase === 'end' ? 'Another round' : value.round ? 'Carry on' : 'Start the show'} onPress={begin} />
            </Animated.View>
          ) : null
        }>
        <View style={{ width: w, alignSelf: 'center', marginTop: roof }}>
          <View style={{ position: 'absolute', right: seat.right, top: 4 - seat.h }}>
            <Seat w={seat.w} h={seat.h} />
          </View>
          <Stage
            w={w}
            h={h}
            story={`${round?.seed}:${at}`}
            pictures={all}
            out={out}
            early={answer ? answer.out : level === 'easy' ? 0 : undefined}
            hiding={all.length - most}
            lit={phase === 'play' && !changing && (mark === 'right' || mark === 'early')}
            shut={phase !== 'play' || changing}
            lamps={round ? marks(round) : Array.from({ length: size }, () => null)}
            sign={sign}
            label={label}
            onNext={onTheWay ? bringOut : undefined}
          />
          <View pointerEvents="box-none" style={{ position: 'absolute', right: seat.right + (seat.w - pal) / 2, top: 2 - petFeetOffset(pal) }}>
            <Watcher size={pal} hop={hop} cheer={cheer} watching={onTheWay} bare />
          </View>

          {phase === 'start' ? (
            <Animated.View exiting={LEAVING} style={{ marginTop: under + 4 }}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.how, { color: theme.ink }]}>
                {empty ? 'The puppets are having a rest. Come back in a little while.' : value.round ? leftOver(value.round) : level === 'easy' || reduce ? 'Can you name them all?' : 'How soon can you name each one?'}
              </Text>
            </Animated.View>
          ) : null}

          {asking && round && story ? (
            <Animated.View key={`ask${round.seed}:${at}`} exiting={LEAVING} style={{ marginTop: under }}>
              <Titles item={story} seed={round.seed} at={at} level={round.level} pick={answer?.pick} gap={gap} stood={stood} onPick={onPick} />
            </Animated.View>
          ) : null}

          {telling && story && answer ? (
            <Animated.View key={`told${at}`} exiting={LEAVING} style={{ marginTop: under, zIndex: 1 }}>
              <Told item={story} answer={answer} turn={at} first={value.first === storyKey(story.title)} tight={tight} w={w} stood={stood} onRead={read} />
            </Animated.View>
          ) : null}

          {phase === 'end' && done ? (
            <View style={{ marginTop: under + 4 }}>
              <LastPage
                round={done}
                tight={tight}
                level={liked.level}
                says={says}
                onLevel={pickLevel}
                onShare={() => shareWords(shareText(done, downloadUrl()))}
                onFriends={() => router.push({ pathname: '/games/party', params: { game: 'emoji' } })}
                onRead={read}
              />
            </View>
          ) : null}
        </View>
      </GamePage>
      {reading ? <BiblePassageReader references={reading} onClose={() => setReading(null)} backLabel="Back to the show" /> : null}
    </>
  );
}

function scoreSign(round: Round) {
  const { right, of, extra } = score(round);
  return { big: `${right} of ${of}${levelWord(round.level)}`, small: extra ? `${extra} extra for being early` : undefined };
}

function startSign(size: number) {
  if (!size) return { big: 'Back soon', small: undefined };
  return { big: size === 1 ? '1 story' : `${size} stories`, small: 'told in pictures' };
}

/** What a card says, as whole sentences. */
function spoken({ big, small }: { big: string; small?: string }) {
  const all = small ? `${big}. ${small}` : big;
  return /[.?]$/.test(all) ? all : `${all}.`;
}

const styles = StyleSheet.create({
  how: { fontFamily: GF.semi, fontSize: 20, lineHeight: 28 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
