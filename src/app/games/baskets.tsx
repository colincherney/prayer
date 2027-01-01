// Four Baskets: sixteen words on a cloth, four baskets, four words in each. Tap four that belong together and put them
// in a basket. The rules are in src/games/baskets, the puzzles in src/games/packs/baskets.ts and on the server. The
// hillside above the lake that it happens on is src/games/scenes/BasketsScene.tsx.

import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { DURATION, enterFade, enterUp, SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { Board, LAST_IN } from '@/games/baskets/Board';
import { APART, endFor, type Phone, planFor, READ, SAID, saidIn, TOLD } from '@/games/baskets/fit';
import { addPlayed, deal, type Game, isBegun, isOver, isWon, type Kept, namedIn, opening, readKept, suits, unfilled } from '@/games/baskets/rules';
import { atLevel, ease, intoBasket, isFresh, layTable, linesOn, putBack, shuffle, sortNext, tap } from '@/games/baskets/table';
import { endWords, LEVEL_SAYS, shareText, spillCount, spoken, START } from '@/games/baskets/words';
import { usePool } from '@/games/content/store';
import { dayNumber, localDay } from '@/games/day';
import { type Level, Levels, useLevel } from '@/games/levels';
import { gameOf } from '@/games/list';
import { GLAD_MS, LEAVE } from '@/games/motion';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import { BasketsScene } from '@/games/scenes/BasketsScene';
import type { BasketsItem } from '@/games/types';
import { Button, GamePage, GF, Pal, shareWords } from '@/games/ui';
import { downloadUrl } from '@/lib/appLinks';
import { useSay } from '@/lib/say';

const GAME = gameOf('baskets')!;
const anySeed = () => Math.floor(Math.random() * 2 ** 31);
/** Your pal is the biggest drawing on the page. A tap on a loaf is no reason to draw it again. */
const Companion = memo(Pal);

/** The hillside above the lake, drawn once. When the baskets are full the sun goes down over it. */
const Hillside = memo(function Hillside({ tall, won }: { tall: number; won: boolean }) {
  const k = Math.max(1, useWindowDimensions().width / 390);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!won) return;
    const timer = setTimeout(() => setLate(true), SUNSET + 100);
    return () => clearTimeout(timer);
  }, [won]);
  return (
    <>
      {late ? null : <BasketsScene height={tall} />}
      {won ? (
        <Animated.View pointerEvents="none" entering={enterFade(SUNSET)} style={[styles.picture, { height: tall * k }]}>
          <BasketsScene height={tall} mood="won" />
        </Animated.View>
      ) : null}
    </>
  );
});

export default function BasketsGame() {
  const { items, ready } = usePool('baskets');
  const kept = useSaved(keyOf('baskets'), readKept);
  const chosen = useLevel('baskets');
  const { theme } = useTheme();
  if (!ready || !kept.ready || !chosen.ready) return <GamePage title={GAME.name}>{null}</GamePage>;
  if (!items.length) {
    return (
      <GamePage title={GAME.name}>
        <Text style={[styles.empty, { color: theme.inkSoft }]}>The baskets are out being mended. Try again in a little while.</Text>
      </GamePage>
    );
  }
  return <Sitting items={items} kept={kept.value} save={kept.save} level={chosen.level} setLevel={chosen.setLevel} />;
}

/** One sitting: a puzzle after another, for as long as you like. Everything that happens is kept as it happens. */
function Sitting({ items, kept, save, level, setLevel }: { items: readonly BasketsItem[]; kept: Kept; save: (next: Kept) => void; level: Level; setLevel: (next: Level) => void }) {
  // what is on the table to begin with is worked out from the day, so that nothing random happens while drawing
  const [now, setNow] = useState(() => ({ round: 0, ...opening(items, kept, dayNumber(localDay()) * 7919 + kept.played.length, level)! }));

  const keep = (game: Game) => {
    const played = isOver(game) ? addPlayed(now.played, game.id) : now.played;
    save({ played, now: game });
    if (!isOver(game)) return;
    setNow({ ...now, played });
    markPlayed('baskets');
  };
  const lay = (at: Level) => {
    const next = deal(items, now.played, anySeed(), at)!;
    setNow({ round: now.round + 1, ...next });
    save({ played: next.played, now: next.game });
  };
  // Another level, before the first pick: the same sixteen words stay, unless they do not suit it.
  const choose = (next: Level): boolean => {
    setLevel(next);
    if (suits(items, now.item, next)) return true;
    lay(next);
    return false;
  };
  return <Round key={now.round} item={now.item} start={now.game} onMove={keep} onAnother={() => lay(level)} onLevel={choose} />;
}

/** Your pal jumping down to stand under the full baskets. */
function JumpDown({ still, children }: { still: boolean; children: React.ReactNode }) {
  const up = useSharedValue(still ? 0 : 1);
  const seen = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    up.set(withSpring(0, SPRING_LAND));
    seen.set(withTiming(1, { duration: 90 }));
  }, [still, up, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ translateY: up.get() * -64 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Round({ item, start, onMove, onAnother, onLevel }: { item: BasketsItem; start: Game; onMove: (game: Game) => void; onAnother: () => void; /** True if this puzzle stays. */ onLevel: (next: Level) => boolean }) {
  const { theme } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const phone = useMemo<Phone>(() => ({ width, height, top: insets.top, bottom: insets.bottom, letters: fontScale }), [width, height, insets.top, insets.bottom, fontScale]);
  const plan = useMemo(() => planFor(phone, item), [phone, item]);

  const [table, setTable] = useState(() => layTable(start));
  const [done, setDone] = useState(false);
  const { game, picked, said } = table;
  const over = isOver(game);
  const won = isWon(game);
  const onTap = useCallback((at: number) => setTable(t => tap(t, at)), []);

  const put = () => {
    const { table: next, verdict } = intoBasket(table);
    setTable(next);
    if (verdict.is === 'again') softHaptic();
    else if (verdict.is !== 'basket') authHaptic('error');
    if (next.game !== game) onMove(next.game);
  };
  const change = (next: typeof table) => {
    setTable(next);
    onMove(next.game);
  };

  // A basket is filled when the last of its loaves is in: that is when the hand feels it and your pal hops, not when the
  // button is pressed.
  const { hop } = table;
  const lands = still ? 0 : LAST_IN;
  const [glad, setGlad] = useState(0);
  useEffect(() => {
    if (!hop) return;
    const timer = setTimeout(() => {
      if (!hop.picked) return softHaptic();
      if (won) prayerHaptic();
      else authHaptic('success');
      setGlad(n => n + 1);
    }, lands);
    return () => clearTimeout(timer);
  }, [hop, won, lands]);

  // Once it is over: after the last spill the baskets that are left fill themselves, one by one, and then comes the end.
  const toSort = over && !won ? unfilled(game).length - table.sorted : 0;
  useEffect(() => {
    if (!over || done) return;
    const wait = won ? lands + GLAD_MS : table.sorted ? 1050 : 1300;
    const timer = setTimeout(() => {
      if (toSort > 0) return setTable(sortNext);
      softHaptic();
      setDone(true);
    }, wait);
    return () => clearTimeout(timer);
  }, [over, won, done, toSort, table.sorted, lands]);

  // The end goes under the four full baskets. If there is room left, your pal comes and stands there too, bigger.
  const { head } = plan;
  const words = done ? endWords(game) : null;
  const end = words && endFor(plan, phone, words);
  const comes = !!end?.pal;
  const { lines, size } = saidIn(head, words ? [words.line] : linesOn(table, item));
  const line = lines.join('\n');

  // read out on an iPhone: what was said, after a good pick the name of the basket as well, and on Easy what to look for
  const look = namedIn(game);
  const find = look === null ? '' : ` Look for: ${spoken(item.baskets[look].name)}.`;
  const named = said && !table.shake.loaves.length && hop ? `${spoken(item.baskets[hop.basket].name)}. ` : '';
  useSay(words ? words.title : said ? `${named}${said}${find}` : isBegun(game) ? null : `${START}${find}`);

  return (
    <GamePage
      title={GAME.name}
      scene={<Hillside tall={head.picture} won={done && won} />}
      // (words on the picture are in the page's strongest ink: the sky and the lake are behind them)
      right={
        <Animated.Text key={game.spilled.length} entering={enterFade()} maxFontSizeMultiplier={1.3} style={[styles.count, { color: theme.ink }]}>
          {spillCount(game)}
        </Animated.Text>
      }
      footer={
        done ? (
          <Animated.View entering={enterFade(SWAP)} style={styles.foot}>
            <Button kind="quiet" label="Share" onPress={() => shareWords(shareText(game, downloadUrl()))} style={styles.share} />
            <Button game="baskets" label="Another sixteen" onPress={onAnother} style={styles.another} />
          </Animated.View>
        ) : (
          <Animated.View exiting={FadeOut.duration(SWAP)}>
            <Button game="baskets" label="Into the basket" disabled={over || picked.length !== 4} onPress={put} />
          </Animated.View>
        )
      }>
      <View accessibilityLiveRegion="polite" style={[styles.saying, { minHeight: head.tall }]}>
        <Animated.Text key={line} entering={FadeIn.duration(DURATION.quick)} allowFontScaling={false} style={[styles.line, { color: theme.ink, fontSize: size, lineHeight: size * SAID }]}>
          {line}
        </Animated.Text>
        {comes || !head.pal ? null : (
          <Animated.View exiting={FadeOut.duration(LEAVE.duration)} style={[styles.side, { right: plan.left + 20 - head.pal / 10 }]}>
            <Companion bare size={head.pal} hop={glad} cheer={done ? 1 : 0} />
          </Animated.View>
        )}
      </View>
      <Board
        plan={plan}
        item={item}
        table={table}
        still={still}
        over={over}
        choice={isFresh(table) ? <Levels game="baskets" level={game.level} says={LEVEL_SAYS} onPick={next => onLevel(next) && change(atLevel(table, next))} /> : null}
        onTap={onTap}
        onShuffle={() => change(shuffle(table, item, anySeed()))}
        onPutBack={() => setTable(putBack)}
        onEase={() => change(ease(table))}
      />
      {end ? (
        <View style={[styles.end, { minHeight: end.space }]}>
          {comes ? (
            <JumpDown still={still}>
              <Companion size={end.pal} cheer={1} />
            </JumpDown>
          ) : null}
          <Animated.View entering={enterUp(1)} style={styles.words}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink, fontSize: end.titleSize, lineHeight: end.titleSize * TOLD }]}>{end.title.join('\n')}</Text>
            {end.verse.length ? <Text maxFontSizeMultiplier={1.3} style={[styles.verse, { color: theme.inkSoft, fontSize: end.verseSize, lineHeight: end.verseSize * READ }]}>{end.verse.join('\n')}</Text> : null}
          </Animated.View>
        </View>
      ) : null}
    </GamePage>
  );
}

/** One button goes and two come in its place. */
const SWAP = 160;
/** The sun goes down over the lake. */
const SUNSET = 700;

const styles = StyleSheet.create({
  empty: { fontFamily: GF.medium, fontSize: 16, lineHeight: 24, paddingHorizontal: 20, marginTop: 12 },
  picture: { position: 'absolute', left: 0, right: 0, top: 0 },
  count: { fontFamily: GF.semi, fontSize: 15, fontVariant: ['lining-nums'] },
  saying: { paddingHorizontal: 20, paddingTop: 2, marginBottom: 4 },
  line: { fontFamily: GF.medium },
  // the pal stands on the shore beside the words, with its feet where the table begins
  side: { position: 'absolute', bottom: 0 },
  end: { alignItems: 'center', justifyContent: 'center', gap: APART },
  words: { alignItems: 'center', gap: APART },
  title: { fontFamily: GF.semi, textAlign: 'center' },
  verse: { fontFamily: GF.medium, textAlign: 'center', fontVariant: ['lining-nums'] },
  foot: { flexDirection: 'row', gap: 10 },
  share: { flex: 1, paddingHorizontal: 12 },
  another: { flex: 1.7, paddingHorizontal: 12 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
