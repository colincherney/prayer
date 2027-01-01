// The end of a round: one more card comes to the top, with the score on it in a warm sentence and the best so far, and
// under it what really happened on the ones that got you. The street and the pal are where they were; the lamps are lit
// and the donkey laughs if more than half of it was right.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { DURATION, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { downloadUrl } from '@/lib/appLinks';
import { router } from '@/lib/nav';
import { useSay } from '@/lib/say';

import type { Level } from '../level';
import { gameOf } from '../list';
import { ReadAt } from '../ReadAt';
import { Button, GamePage, GF, Panel, shareWords } from '../ui';
import { SHADOW } from './Card';
import { Choose, LevelButton } from './Choose';
import { inkFor, padColor, Paper } from './paper';
import { headOf, layOut } from './place';
import { levelOf, missedIn, ROUND, scoreOf, type Round } from './rules';
import { Onlooker, Street, usePhone } from './Street';
import { bestLine, evenWidth, roundLine, scoreWords, shareLine } from './words';

const GAME = gameOf('happened')!;

/** `level` is what the next round will be played at. */
export function End({ round, level, onLevel, onAgain }: { round: Round; level: Level; onLevel: (next: Level) => void; onAgain: () => void }) {
  const { theme } = useTheme();
  const ink = inkFor(theme);
  const reduced = useReducedMotion();
  const [choosing, setChoosing] = useState(false);
  const [reading, setReading] = useState<string[] | null>(null);
  const score = scoreOf(round);
  const hard = levelOf(round) === 'hard';
  const ten = !hard && round.cards.length === ROUND;
  const missed = missedIn(round);
  const phone = usePhone();
  const place = layOut(phone);
  const small = phone.H < 620;
  // Where the card's edge was all through the round, from the foot of the title.
  const edge = Math.max(12, Math.round(place.edge - headOf(phone, false)));
  const words = scoreWords(round);
  const line = roundLine(round);
  const best = hard || ten ? bestLine(score, round.before, levelOf(round)) : '';
  // One beat: the card lands, it is felt, and the pal hops. For nine or ten it hops again.
  const [hops, setHops] = useState(0);
  const good = hard ? score >= 5 : score * 2 > round.cards.length;
  const wonderful = hard ? score >= 15 : ten && score >= 9;
  useEffect(() => {
    const land = setTimeout(
      () => {
        if (good) prayerHaptic();
        else authHaptic('select');
        setHops(1);
      },
      reduced ? 0 : DURATION.enter,
    );
    const again = wonderful ? setTimeout(() => setHops(2), DURATION.enter + 800) : undefined;
    return () => {
      clearTimeout(land);
      clearTimeout(again);
    };
  }, [good, wonderful, reduced]);
  useSay(`${words}. ${line} ${best}`);
  const inner = place.w - (small ? 40 : 56);
  const size = small ? 17 : 19;
  return (
    <>
      <GamePage
        title={GAME.name}
        scene={<Street edge={place.edge} won={good} />}
        right={<LevelButton level={level} open={choosing} onPress={() => setChoosing(c => !c)} />}
        footer={
          <View style={styles.foot}>
            <View style={styles.row}>
              <Button label="Share" kind="quiet" onPress={() => shareWords(`${shareLine(round)}\n${downloadUrl()}`)} style={{ flex: 1 }} />
              <Button label={level !== 'hard' && ten ? 'Ten more' : 'Play again'} game="happened" onPress={onAgain} style={{ flex: 1.3 }} />
            </View>
            <Button label="Play with friends" kind="plain" onPress={() => router.push({ pathname: '/games/party', params: { game: 'happened' } })} style={{ minHeight: 44 }} />
          </View>
        }>
        <View>
          <Onlooker place={place} top={edge - place.peek} hop={hops} cheer={good && hops ? 1 : 0} />
          <Animated.View
            entering={reduced ? undefined : enterUp()}
            accessible
            accessibilityLiveRegion="polite"
            style={[styles.card, { width: place.w, marginTop: edge, backgroundColor: ink.paper, boxShadow: SHADOW, paddingVertical: small ? 20 : 30 }, missed.length ? null : { minHeight: Math.min(place.h, 300) }]}>
            <Paper ink={ink} i={0} plain />
            <Text maxFontSizeMultiplier={1.2} style={[styles.score, small && styles.scoreSmall, { color: ink.words }]}>{words}</Text>
            <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: ink.words, fontSize: size, lineHeight: size * 1.45, maxWidth: evenWidth(line, size * Math.min(phone.big, 1.3), inner) }]}>{line}</Text>
            {best ? <Text maxFontSizeMultiplier={1.3} style={[styles.best, { color: ink.soft }]}>{best}</Text> : null}
          </Animated.View>
          {choosing ? (
            <View style={{ position: 'absolute', top: edge, bottom: 0, left: place.left, width: place.w }}>
              <Choose level={level} onPick={onLevel} />
            </View>
          ) : null}
        </View>
        {missed.length ? (
          <Animated.View entering={reduced ? undefined : enterUp(3)} style={styles.list}>
            <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={[styles.listTitle, { color: theme.ink }]}>{missed.length === 1 ? 'The one that got you' : 'The ones that got you'}</Text>
            <Panel style={{ paddingVertical: 4 }}>
              {missed.map((c, i) => (
                <View key={c.say} style={[styles.item, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line } : null]}>
                  <View accessible>
                    <Text maxFontSizeMultiplier={1.4} style={[styles.say, { color: theme.ink }]}>{c.say}</Text>
                    <Text maxFontSizeMultiplier={1.4} style={[styles.why, { color: theme.inkSoft }]}>
                      <Text style={{ fontFamily: GF.bold, color: padColor(c.yes, theme) }}>{c.yes ? 'It happened. ' : 'A tall tale. '}</Text>
                      {c.why}
                    </Text>
                  </View>
                  <ReadAt place={c.ref} color={theme.inkSoft} onOpen={() => setReading([c.ref])} style={{ marginTop: 6 }} />
                </View>
              ))}
            </Panel>
          </Animated.View>
        ) : null}
      </GamePage>
      {reading ? <BiblePassageReader references={reading} onClose={() => setReading(null)} backLabel="Back to your cards" /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  score: { fontFamily: GF.bold, fontSize: 52, lineHeight: 64, letterSpacing: -0.5, fontVariant: ['lining-nums'] },
  scoreSmall: { fontSize: 44, lineHeight: 54 },
  line: { fontFamily: GF.medium, textAlign: 'center', marginTop: 4 },
  best: { fontFamily: GF.semi, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10, fontVariant: ['lining-nums'] },
  list: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 20, marginTop: 28 },
  listTitle: { fontFamily: GF.semi, fontSize: 20, lineHeight: 28, marginBottom: 10 },
  item: { paddingVertical: 15 },
  say: { fontFamily: GF.semi, fontSize: 16.5, lineHeight: 23 },
  why: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, marginTop: 5 },
  foot: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 2 },
  row: { flexDirection: 'row', gap: 12 },
});
