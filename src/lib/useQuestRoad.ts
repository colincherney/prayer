// What the Quests page knows and does, with nothing of how it looks (that is src/app/quests.tsx, on the painted parts in
// src/components/pets/quests). The quests, what is saved and what the server counts are in quests.ts; the words, and
// where everybody stands, are in questRoad.ts.
//
// Whoever taps something at a place has called their pal over to it, so that is where it says what it has to say, good
// news and bad. Nothing in here ticks: the time of day and what the games have kept are read when the page comes into
// view, and when the app is opened again with the page in front.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { petStageName } from '@/components/pets/registry';
import { TRINKET_INFO, type TrinketId } from '@/components/pets/trinketArt';
import { authHaptic } from '@/components/saint/authHaptics';
import { parseSaved } from '@/experiments/saved';
import { readSaved as readRoads, type Saved as Roads } from '@/games/crossroads/rules';
import { KEEP, readRound, type Round } from '@/games/manna/rules';
import { keyOf, usePlayed } from '@/games/saved';
import { usePetProgress, XP_PER_LEVEL } from '@/lib/pet';
import { type DailyQuest, localDay, type QuestStatus, useQuests } from '@/lib/quests';
import {
  EVENINGS,
  finished,
  forkFor,
  goesOnTo,
  greeting,
  guideName,
  hourOf,
  journeyNow,
  LANTERNS,
  nearest,
  newLevel,
  nextToDo,
  type QuestStop,
  SAID,
  standsAt,
  type StopId,
  wonWords,
} from '@/lib/questRoad';
import { happyMoment } from '@/lib/review';
import { useSay } from '@/lib/say';
import { BONUS_TRINKETS, QUEST_TRINKETS, useTrinkets } from '@/lib/trinkets';

/** What the two games on the road have kept on the phone: today's Manna (null: not begun), and Crossroads. */
type FromGames = { manna: Round | null; roads: Roads };

const isLantern = (stop: StopId): stop is (typeof LANTERNS)[number] => (LANTERNS as readonly StopId[]).includes(stop);

/** The hour, and what the games have kept. Read again each time somebody comes back to the page. */
function useArriving() {
  const [hour, setHour] = useState(() => hourOf(new Date()));
  const [games, setGames] = useState<FromGames | null>(null);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      const look = () => {
        const now = new Date();
        setHour(hourOf(now));
        Promise.all([KEEP.today, keyOf('crossroads')].map(key => AsyncStorage.getItem(key).catch(() => null))).then(([manna, roads]) => {
          if (!here) return;
          const round = readRound(parseSaved(manna));
          setGames({ manna: round?.day === localDay(now) ? round : null, roads: readRoads(parseSaved(roads)) });
        });
      };
      look();
      const back = AppState.addEventListener('change', state => {
        if (state === 'active') look();
      });
      return () => {
        here = false;
        back.remove();
      };
    }, []),
  );
  return { hour, games };
}

export function useQuestRoad() {
  const { petId, name, progress, reload } = usePetProgress();
  const q = useQuests();
  const { trinkets, reload: reloadTrinkets } = useTrinkets();
  const played = usePlayed();
  const { hour, games } = useArriving();

  /** What is being saved: a quest's id, or 'journey'. One thing at a time. */
  const [busy, setBusy] = useState<string | null>(null);
  /** The passages that are open. */
  const [reading, setReading] = useState<readonly string[] | null>(null);
  /** Goes up each time there is something to be glad about. */
  const [glad, setGlad] = useState(0);
  // Where the pal stands and the last thing it said, each with the day they are for: tomorrow begins at home again.
  const [stand, setStand] = useState<{ day: string; stop: StopId } | null>(null);
  const [said, setSaid] = useState<{ day: string; text: string } | null>(null);
  const cheer = useRef(0);

  const questAt = (stop: QuestStop): DailyQuest | undefined => q.quests.find(x => x.slot === stop);
  const status = (stop: QuestStop): QuestStatus => {
    const quest = questAt(stop);
    return quest ? q.statusOf(quest) : 'new';
  };
  const lit = LANTERNS.filter(s => status(s) === 'done');

  // Worked out from what is kept when the page opens, when a new day begins, and when the quest it stood at has been
  // finished somewhere else in the app. Otherwise it only moves when it is called.
  const lost = !stand || stand.day !== q.day || (!busy && isLantern(stand.stop) && status(stand.stop) === 'done');
  if (q.loaded && lost) {
    const taken = q.accepted.flatMap(id => q.quests.find(x => x.id === id)?.slot ?? []);
    setStand({ day: q.day, stop: standsAt(status, taken) });
  }
  const at: StopId = stand?.stop ?? 'home';
  const goTo = (stop: StopId) => setStand({ day: q.day, stop });
  const speak = (text: string) => setSaid({ day: q.day, text });
  const news = said?.day === q.day ? said.text : null;
  // (the greeting is not read out by itself: it is there to be found, at the top of the page)
  useSay(news);

  /** The name of the keepsake a quest counts toward, if there is one left to earn. */
  const keepsakeFor = (quest: DailyQuest): string | undefined => {
    const options: TrinketId[] = quest.slot === 'bonus' ? BONUS_TRINKETS : QUEST_TRINKETS[quest.category];
    const next = options.find(id => trinkets.some(t => t.id === id && !t.earned));
    return next ? TRINKET_INFO[next].name : undefined;
  };

  /** Something was finished: what it was worth is counted again, and a keepsake may have come with it. */
  const collect = async (level: number | null) => {
    const [, awarded] = await Promise.all([reload(), reloadTrinkets()]);
    const won = awarded.length ? wonWords(name, level, TRINKET_INFO[awarded[0]].name) : null;
    if (won) speak(won);
  };

  const take = (quest: DailyQuest) => {
    if (busy || q.statusOf(quest) !== 'new') return;
    goTo(quest.slot);
    speak(SAID.taken);
    q.accept(quest);
  };

  const finish = async (quest: DailyQuest) => {
    if (busy || q.statusOf(quest) !== 'active') return;
    const stop = quest.slot;
    goTo(stop);
    setBusy(quest.id);
    const res = await q.complete(quest);
    if (!res.ok) {
      setBusy(null);
      authHaptic('error');
      speak(res.message);
      return;
    }
    authHaptic('success');
    const left = LANTERNS.filter(s => s !== stop && status(s) !== 'done').length;
    const level = newLevel(progress.xp, res.xp, XP_PER_LEVEL);
    // All at once: the lantern, the hop, the words, and where to next. (The road sees to the one coming after the other.)
    setBusy(null);
    setGlad(n => n + 1);
    goTo(goesOnTo(status, stop));
    speak(wonWords(name, level, null) ?? finished(stop, left, cheer.current++));
    await collect(level);
    // The day's quests all done is a good moment: the App Store review box may be asked for (src/lib/review.ts).
    if (stop !== 'bonus' && left === 0) happyMoment();
  };

  const swap = async (quest: DailyQuest) => {
    if (busy) return;
    goTo(quest.slot);
    speak((await q.reroll(quest)) ? SAID.swapped : SAID.noMoreSwaps);
  };

  /** Opens the passage. For a quest that is still new this is also how it is taken. */
  const read = (quest: DailyQuest) => {
    if (!quest.reading) return;
    if (q.statusOf(quest) === 'new') {
      if (busy) return;
      take(quest);
    }
    setReading(quest.reading);
  };

  const reflect = async () => {
    if (busy || q.reflectedToday || q.journeySteps >= EVENINGS) return;
    goTo('town');
    setBusy('journey');
    const res = await q.reflect();
    setBusy(null);
    if (!res.ok) {
      authHaptic('error');
      speak(res.message);
      return;
    }
    authHaptic('success');
    const level = newLevel(progress.xp, res.xp, XP_PER_LEVEL);
    setGlad(n => n + 1);
    speak(wonWords(name, level, null) ?? (res.rewarded ? SAID.arrived : SAID.evening));
    await collect(level);
  };

  return {
    /** The quests and what is done today are known. Until then the signs are blank. */
    loaded: q.loaded,
    day: q.day,
    hour,
    // the pal
    pal: { id: petId, stage: progress.stage, name: guideName(name, progress.stage), grown: petStageName(petId, progress.stage), level: progress.level, xp: progress.xpInLevel, of: XP_PER_LEVEL },
    at,
    glad,
    says: news ?? (q.loaded ? greeting(hour, lit.length) : null),
    // the quests
    questAt,
    status,
    lit,
    next: q.loaded ? nextToDo(status, at) : null,
    busy,
    swaps: q.rerolls,
    days: q.rings,
    keepsakeFor,
    take,
    finish,
    swap,
    read,
    // the two stops in between: undefined until the phone has been asked
    manna: games ? games.manna : undefined,
    fork: games ? forkFor(q.journey, q.day, games.roads, played.crossroads === q.day) : undefined,
    // the town
    journey: q.journey,
    walk: journeyNow(q.journey, q.journeySteps, q.reflectedToday),
    reflect,
    keepsakes: nearest(trinkets),
    /** Finishing the journey for the first time earns this one too. */
    ark: trinkets.some(t => t.id === 'arkInABottle' && !t.earned) ? TRINKET_INFO.arkInABottle.name : null,
    // the passage that is open
    reading,
    open: setReading,
    close: () => setReading(null),
  };
}
