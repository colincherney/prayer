// What comes after a daily puzzle, under its ending: one clear next step, and the rest quietly (which is which is worked
// out in nextStep.ts). With a verse lit up in front of somebody, that step is to pray with it.
//
// Two of the app's ways of praying fit, and a verse goes to the one that suits it. Meditation, when there is a line in it
// to breathe with (prayLine.ts): it is a quiet minute with a few words of Scripture already, so it only has to be given
// these ones. Slow reading for the others, because those four steps (read, notice, answer, rest) work with any verse,
// stories too. Sit with God has no words in it, and Pray right now, the candle wall and Pray for others are about other
// people's prayers: none of them would be praying with this verse.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useAppDisplay } from '@/components/saint/appDisplay';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { parseSaved } from '@/experiments/saved';
import { useAuth } from '@/lib/auth';
import { parseBibleReference } from '@/lib/bibleReferences';
import { router } from '@/lib/nav';
import { useSay } from '@/lib/say';

import { GameArt } from './art';
import { gameOf } from './list';
import { isOver, KEEP, readRound } from './manna/rules';
import { type DailyGame, NEXT, nextStep, prayWords, type Step } from './nextStep';
import { CAN_NUDGE, EIGHT, isAsking, mannaFinished, nudgeOff, nudgeOn, useNudge } from './nudge';
import { handOver, prayedOn, usePrayed } from './prayed';
import { type AVerse, prayLine } from './prayLine';
import { useFed } from './reward';
import { usePlayed } from './saved';
import { leftToday, MORE_SOON, THREE_DONE, TODAYS } from './today';
import { Button, GF, Panel, RIGHT } from './ui';

const BACK_TO: Readonly<Record<DailyGame, string>> = { manna: 'Back to Manna', crossword: 'Back to the crossword', whoami: 'Back to the game' };

/** Opens the page where a verse is prayed, with that verse on it. */
function prayWith(verse: AVerse) {
  handOver(verse);
  router.push({ pathname: prayLine(verse) ? '/labs/breath' : '/labs/reading', params: { verse: verse.ref } });
}

/**
 * The verse of today's Manna, for the games that have none of their own on the page: null when today's has not been
 * finished, and undefined until that is known. Looked at again each time the page comes back into view.
 */
function useTodaysVerse(day: string): AVerse | null | undefined {
  const [verse, setVerse] = useState<AVerse | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const found = (v: AVerse | null) => {
        if (live) setVerse(v);
      };
      AsyncStorage.getItem(KEEP.today)
        .then(raw => {
          const round = readRound(parseSaved(raw));
          found(round && round.day === day && isOver(round) ? round.item : null);
        })
        .catch(() => found(null));
      return () => {
        live = false;
      };
    }, [day]),
  );
  return verse;
}

/** Today's three, all with a tick. */
function Complete() {
  const { theme } = useTheme();
  return (
    <View style={styles.complete}>
      <View style={styles.three}>
        {TODAYS.map((g, i) => (
          <View key={g.id}>
            <GameArt id={g.id} size={46} />
            <Animated.View entering={ZoomIn.delay(160 + i * 110).duration(200)} style={styles.tick}>
              <Svg width={18} height={18} viewBox="0 0 18 18">
                <Circle cx={9} cy={9} r={8.2} fill={RIGHT} stroke={theme.bg} strokeWidth={1.6} />
                <Path d="M5.6 9.3 L8.1 11.6 L12.5 6.7" stroke="#FFFDF7" strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Animated.View>
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.done, { color: theme.ink }]}>{THREE_DONE}</Text>
      <Text maxFontSizeMultiplier={1.3} style={[styles.soft, { color: theme.inkSoft }]}>{MORE_SOON}</Text>
    </View>
  );
}

/** One of the quiet ones: words to tap. `on` is for the one that leads on to another game. */
function Link({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <PressScale haptic="select" accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.link}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.linkText, { color: theme.ink }]}>{label}</Text>
      {on ? (
        <Svg width={7} height={11} viewBox="0 0 9 14">
          <Path d="M1.5 1.5 L7 7 L1.5 12.5" stroke={theme.inkSoft} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </PressScale>
  );
}

/** What is said once the question has been answered. */
export const ANSWERS = {
  yes: `You will hear at ${EIGHT.hour} in the morning. The time, and the off switch, are in Notification settings.`,
  no: 'Then not. It is in Notification settings if you ever want it.',
  blocked: 'Notifications for Saint Central are off on this phone. You can turn them on in the phone\u2019s own settings.',
} as const;

/** The one question about the morning nudge (nudge.ts), and what comes of it. */
export function AskNudge({ answer, waiting, onYes, onNo }: { answer: keyof typeof ANSWERS | null; /** Yes was tapped, and the phone is being asked. */ waiting?: boolean; onYes: () => void; onNo: () => void }) {
  const { theme } = useTheme();
  useSay(answer && ANSWERS[answer]);
  return (
    <Panel style={styles.ask}>
      {answer ? (
        <Animated.Text key={answer} entering={enterFade()} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={[styles.soft, { color: theme.ink }]}>{ANSWERS[answer]}</Animated.Text>
      ) : (
        <>
          <Text maxFontSizeMultiplier={1.3} style={[styles.question, { color: theme.ink }]}>Want a nudge when tomorrow{'\u2019'}s is ready?</Text>
          <View style={styles.answers}>
            <Button label="No thanks" kind="plain" disabled={waiting} onPress={onNo} style={styles.answer} />
            <Button label="Yes, mornings" kind="quiet" disabled={waiting} onPress={onYes} style={styles.answer} />
          </View>
        </>
      )}
    </Panel>
  );
}

export function After({
  game,
  day,
  verse: here,
  extra = false,
}: {
  game: DailyGame;
  /** The day the puzzle is for. */
  day: string;
  /** The verse on the page, when there is one. */
  verse?: AVerse;
  /** One more after today's, or one of a day gone by. */
  extra?: boolean;
}) {
  const { theme } = useTheme();
  const { simple } = useAppDisplay();
  const who = useAuth().session?.user.id ?? '';
  const played = usePlayed();
  const prayed = prayedOn(usePrayed(), day, here?.ref);
  const fed = useFed(game, day);
  const todays = useTodaysVerse(day);
  const nudge = useNudge(who);
  const [answer, setAnswer] = useState<keyof typeof ANSWERS | null>(null);
  // The question is answered as soon as yes is tapped, and the answer comes a moment later: it stays up till then.
  const [waiting, setWaiting] = useState(false);
  const [reading, setReading] = useState(false);

  // The day's word is finished: today's nudge is not needed any more, and the next ones are filled up.
  useEffect(() => {
    if (game === 'manna' && !extra && who) mannaFinished(who, day);
  }, [game, extra, who, day]);

  const verse = here ?? todays ?? null;
  const ref = here?.ref;
  const references = useMemo(() => (ref ? [ref] : []), [ref]);
  if (todays === undefined) return null;

  // (this one is finished, even if that has not been read back from the phone yet)
  const left = leftToday(played, day).map(g => g.id as DailyGame).filter(id => id !== game);
  const plan = nextStep({ verseHere: !!here, verseToday: !!todays, prayed: prayed.today, left, extra });
  const label = (step: Step) => (step === 'pray' ? prayWords(!!here, prayed.thisOne) : NEXT[step]);
  const go = (step: Step) => {
    if (step !== 'pray') router.replace(gameOf(step)!.route); // in the place of this one: Back leads out of the games, not through them
    else if (verse) prayWith(verse);
  };
  const asking = game === 'manna' && !extra && CAN_NUDGE && !simple && !!who && (answer !== null || waiting || (nudge.ready && isAsking(nudge, day)));

  return (
    <View style={styles.all}>
      {plan.complete ? <Complete /> : null}
      {plan.main ? <Button label={label(plan.main)} game={game} onPress={() => go(plan.main!)} /> : null}
      <View style={styles.links}>
        {ref && parseBibleReference(ref) ? <Link label="Read it in your Bible" onPress={() => setReading(true)} /> : null}
        {plan.also.map(step => <Link key={step} label={label(step)} on={step !== 'pray'} onPress={() => go(step)} />)}
      </View>
      {fed && !extra ? <Animated.Text entering={enterFade(280)} maxFontSizeMultiplier={1.3} style={[styles.soft, { color: theme.inkSoft }]}>{fed.line}</Animated.Text> : null}
      {asking ? (
        <AskNudge
          answer={answer}
          waiting={waiting}
          onYes={() => {
            setWaiting(true);
            nudgeOn(who, EIGHT).then(on => setAnswer(on ? 'yes' : 'blocked'));
          }}
          onNo={() => {
            setAnswer('no');
            nudgeOff();
          }}
        />
      ) : null}
      {reading ? <BiblePassageReader references={references} onClose={() => setReading(false)} backLabel={BACK_TO[game]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 6 },
  complete: { alignItems: 'center', paddingBottom: 10 },
  three: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  tick: { position: 'absolute', right: -5, bottom: -5 },
  done: { fontFamily: GF.semi, fontSize: 19, lineHeight: 26, textAlign: 'center' },
  soft: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  // side by side, or one above the other where they do not fit
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20 },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  linkText: { fontFamily: GF.semi, fontSize: 15, lineHeight: 21 },
  ask: { marginTop: 8, paddingVertical: 14, gap: 10, alignItems: 'center' },
  question: { fontFamily: GF.semi, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  answers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  answer: { minHeight: 44, paddingHorizontal: 18 },
});
