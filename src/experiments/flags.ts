// Overnight-loop experiments. Every experiment is listed here once, with its flag.
// A flag turns on the experiment's entry point inside the real app (a button, a swapped screen).
// The Labs screen (/labs, long-press "Saint Central" on the Me tab) opens every experiment whether its flag is on or not.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { parseSaved, savedSwitches, savedTexts } from './saved';

export type Experiment = {
  /** The flag name. */
  id: string;
  name: string;
  /** One plain sentence on what it does. */
  blurb: string;
  /** The screen Labs opens. */
  route: string;
  /** What turning the flag on changes in the real app, if anything beyond Labs. */
  whenOn?: string;
  /** A new idea, or a redesign of a screen the app already has. */
  kind: 'new' | 'redesign';
  /** What is still unfinished about it, in a sentence, when something is. Shown in Labs. */
  rough?: string;
  /** Experiments that replace the same page. Only one of a group can be on: switching one on switches the others off. */
  group?: 'home' | 'pray';
};

export const EXPERIMENTS: Experiment[] = [
  {
    id: 'slowReading',
    kind: 'new',
    name: 'Slow reading',
    blurb: 'One short passage a day, read the old way in four steps: read it twice, tap the line that stays with you, say something back to God, then rest a minute by the candle. The words you kept are saved on this phone.',
    route: '/labs/reading',
    whenOn: 'Adds a "Read" button under Quests on the Pray tab.',
  },
  {
    id: 'islandTab',
    kind: 'redesign',
    name: 'Island tab',
    blurb: 'The Story tab becomes one long island you scroll down, with a building for everything in the app and every Labs feature, each with its name under it: chapel hill, the village, the garden and the shore. The story is the ship moored at the foot of it, and its button never leaves the bottom of the screen.',
    route: '/labs/world',
    whenOn: 'Replaces the Story tab with the island. The story opens from the gold button, or the ship.',
  },
  {
    id: 'hoursHome',
    kind: 'redesign',
    name: 'The day',
    blurb: 'The Home tab as the day you are in. The sky is the hour it is, with your companion on the hill, and under it only what belongs to this part of the day. Morning, midday, evening and night are one tap apart, and what you have done today is ticked.',
    route: '/labs/home-hours',
    whenOn: 'Replaces the Home tab with the day.',
    group: 'home',
  },
  {
    id: 'prayDrawer',
    kind: 'redesign',
    name: 'Pray drawer',
    blurb: 'The Pray tab with your companion kept big. Under it, only the four ways of praying. Everything else is in a drawer you pull up, sorted by what it is for.',
    route: '/labs/pray-drawer',
    whenOn: 'Replaces the Pray tab with the companion and the drawer.',
    group: 'pray',
  },
  {
    id: 'prayShelves',
    kind: 'redesign',
    name: 'Pray shelves',
    blurb: 'The Pray tab as a page that shows everything: your companion and its level, today\u2019s quests, the four ways of praying, then shelves of pictures you slide sideways, one for every feature that is switched on.',
    route: '/labs/pray-shelves',
    whenOn: 'Replaces the Pray tab with the shelves.',
    group: 'pray',
  },
  {
    id: 'islandHome',
    kind: 'redesign',
    name: 'Island home',
    blurb: 'The Home tab as an island you drag about to look around, with a building for each part of the app: the chapel to pray now, a lantern line for others, a post box, a lectern, cottages, a signpost for quests. Labs features you switch on get a building too.',
    route: '/labs/home-island',
    whenOn: 'Replaces the Home tab with the island.',
    group: 'home',
  },
  {
    id: 'morningOffering',
    kind: 'new',
    name: 'Morning offering',
    blurb: 'Open the shutters, let the light in and give God the day, a line at a time. Add one line on what today is for, and Night prayer reads it back at bedtime.',
    route: '/labs/morning',
    whenOn: 'Adds a "Morning" button under Quests on the Pray tab.',
  },
  {
    id: 'theWell',
    kind: 'new',
    name: 'The well',
    blurb: 'Write what is weighing on you. It becomes a stone; carry it to the well and let go, and the bucket comes up with a verse. Nothing you write is kept.',
    route: '/labs/well',
    whenOn: 'Adds a "Well" button under Quests on the Pray tab.',
  },
  {
    id: 'nightSky',
    kind: 'new',
    name: 'The night sky',
    blurb: 'A shape is hidden in the stars each night. Join them with your finger to find it, with its name and a verse. Sixteen to collect.',
    route: '/labs/sky',
    whenOn: 'Adds a "Stars" button under Quests on the Pray tab.',
  },
  {
    id: 'prayerIsland',
    kind: 'new',
    name: 'Prayer island',
    blurb: 'Your Prayer Island design as a real screen: a little island on a dark sea that takes the pieces, scenes and keepsakes from your nook. Your companion walks around what you place.',
    route: '/labs/island',
    whenOn: 'Adds an "Island" button under Quests on the Pray tab.',
    rough: "Saved on this phone only for now, so it does not follow your account to another phone.",
  },
  {
    id: 'hillBell',
    kind: 'new',
    name: 'The hill bell',
    blurb: 'A bell on a hilltop for praying morning, midday and evening. Pull the rope, three tolls, then a verse and a prayer.',
    route: '/labs/bells',
    whenOn: 'Adds a "Bell" button under Quests on the Pray tab.',
  },
  {
    id: 'stainedGlass',
    kind: 'new',
    name: 'Chapel window',
    blurb: 'Every person you pray for sets one piece of stained glass. Fill the window and a new one begins.',
    route: '/labs/glass',
    whenOn: 'Adds a "Window" button under Quests on the Pray tab.',
  },
  {
    id: 'streakFire',
    kind: 'redesign',
    name: 'Streak fire',
    blurb: 'Your prayer streak as a fireplace: a log for each day, taller flames, and twelve weeks of embers.',
    route: '/labs/fire',
    whenOn: 'Adds a "Fire" button under Quests on the Pray tab, and the streak on the Me tab opens it.',
  },
  {
    id: 'hourglass',
    kind: 'new',
    name: 'Sit with God',
    blurb: 'Silent prayer with an hourglass. Turn it over and stay until the sand runs out.',
    route: '/labs/hourglass',
    whenOn: 'Adds a "Sit" button under Quests on the Pray tab.',
  },
  {
    id: 'curioCabinet',
    kind: 'redesign',
    name: 'Curio cabinet',
    blurb: 'Keepsakes behind glass in a lit wooden cabinet. Take one out to look at it up close.',
    route: '/labs/curio',
    whenOn: 'Opens the cabinet when you tap the keepsake shelf on the Me tab.',
  },
  {
    id: 'postcards',
    kind: 'new',
    name: 'Postcards',
    blurb: 'Your companion wanders while you\u2019re away and sends a postcard each day from somewhere in Scripture.',
    route: '/labs/postcards',
    whenOn: 'Adds a "Mail" button under Quests on the Pray tab.',
  },
  {
    id: 'pilgrimMap',
    kind: 'redesign',
    name: 'Pilgrim\u2019s map',
    blurb: 'Today\u2019s quests as milestones on a road up to a hilltop chapel. Your companion walks it with you.',
    route: '/labs/pilgrim',
    whenOn: 'Opens the map from the Quests badge on the Pray tab.',
  },
  {
    id: 'adventCalendar',
    kind: 'new',
    name: 'Advent calendar',
    blurb: 'Twenty-five little painted doors. One swings open each day in December to a picture and a verse.',
    route: '/labs/advent',
    whenOn: 'Adds an "Advent" button under Quests on the Pray tab.',
  },
  {
    id: 'prayerGarden',
    kind: 'redesign',
    name: 'Prayer garden',
    blurb: 'Your shared prayers as plants that grow as people pray, bloom when answered, with fireflies for notes.',
    route: '/labs/garden',
    whenOn: 'Adds a "Garden" button under Quests on the Pray tab.',
  },
  {
    id: 'verseMemory',
    kind: 'new',
    name: 'Hide it in your heart',
    blurb: 'A small game for memorizing verses. Tap missing words back in; more go missing each round until it\u2019s kept.',
    route: '/labs/verses',
    whenOn: 'Adds a "Verses" button under Quests on the Pray tab.',
  },
  {
    id: 'lanternLake',
    kind: 'redesign',
    name: 'Lantern lake',
    blurb: 'Pray for others as lanterns on a night lake. Each one you pray for lights up and rises into the sky.',
    route: '/labs/lanterns',
    whenOn: 'Replaces "Pray for others" on the Pray tab with the lake.',
  },
  {
    id: 'nightPrayer',
    kind: 'new',
    name: 'Night prayer',
    blurb: 'A five-step examen at bedtime. Switch off the lamp at the end and your companion falls asleep.',
    route: '/labs/night',
    whenOn: 'Adds a "Night" button under Quests on the Pray tab.',
  },
  {
    id: 'groupVillage',
    kind: 'redesign',
    name: 'The lane',
    blurb: 'Groups as cottages on a lane at dusk. A lit window for each person praying; knock to join an open circle.',
    route: '/labs/village',
    whenOn: 'Replaces "Pray with group" on the Pray tab with the lane.',
  },
  {
    id: 'gratitudeJar',
    kind: 'new',
    name: 'Gratitude jar',
    blurb: 'Each thing you\u2019re thankful for becomes a paper star dropped into a glass jar. One jar a month.',
    route: '/labs/jar',
    whenOn: 'Adds a "Thanks" button under Quests on the Pray tab.',
  },
  {
    id: 'prayerBeads',
    kind: 'new',
    name: 'Prayer beads',
    blurb: 'Swipe a strand of wooden beads through your fingers, one prayer per bead. Rosary or a simple strand of 33.',
    route: '/labs/beads',
    whenOn: 'Adds a "Beads" button under Quests on the Pray tab.',
    rough: "The swipe needs tuning on a real phone.",
  },
  {
    id: 'letterShare',
    kind: 'redesign',
    name: 'Letter to heaven',
    blurb: 'Share a prayer by writing a letter. It folds in three, slides into an envelope, gets a wax seal and rises away.',
    route: '/labs/letter',
    whenOn: 'Replaces "Share request" on the Pray tab and "share a prayer" in groups with the letter.',
  },
  {
    id: 'breathPrayer',
    kind: 'new',
    name: 'Breath prayer',
    blurb: 'Pray one short line on the breath, in and out, with your companion breathing beside you.',
    route: '/labs/breath',
    whenOn: 'Adds a "Breathe" button under Quests on the Pray tab.',
  },
  {
    id: 'candleWall',
    kind: 'new',
    name: 'Candle wall',
    blurb: 'Light a candle for an intention. It burns down over a day beside everyone else’s.',
    route: '/labs/candles',
    whenOn: 'Adds a "Candles" button under Quests on the Pray tab.',
    rough: "Other people's candles are stand-ins until the app has a table for them.",
  },
];

const STORAGE_KEY = 'saint.labs.flags';
const BROKEN_KEY = 'saint.labs.broken';
let flags: Record<string, boolean> = {};
/** Experiments that failed while running, and what went wrong (see src/experiments/safety.tsx). */
let broken: Record<string, string> = {};
const saveBroken = () => void AsyncStorage.setItem(BROKEN_KEY, JSON.stringify(broken)).catch(() => {});
let loaded = false;
const listeners = new Set<() => void>();

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const [[, raw], [, rawBroken]] = await AsyncStorage.multiGet([STORAGE_KEY, BROKEN_KEY]);
    // what happened before this finished loading is newer than what was saved
    flags = { ...savedSwitches(parseSaved(raw)), ...flags };
    broken = { ...savedTexts(parseSaved(rawBroken)), ...broken };
    for (const id of Object.keys(broken)) if (flags[id]) flags[id] = false;
  } catch {
    // keep whatever is in memory
  }
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

export function isFlagOn(id: string): boolean {
  return !!flags[id];
}

export function setFlag(id: string, on: boolean) {
  flags = { ...flags, [id]: on };
  // Switching it on again is a fresh try: forget that it failed.
  if (on && broken[id]) {
    const { [id]: _gone, ...rest } = broken;
    broken = rest;
    saveBroken();
  }
  // Two versions of one page can't both be showing.
  const group = on ? EXPERIMENTS.find(x => x.id === id)?.group : undefined;
  if (group) for (const x of EXPERIMENTS) if (x.group === group && x.id !== id) flags[x.id] = false;
  listeners.forEach(l => l());
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(flags)).catch(() => {});
}

/** Where "share a prayer" goes: the letter redesign when its flag is on, else the current screen. */
export function shareRoute(): '/prayerRequest' {
  return (flags.letterShare ? '/labs/letter' : '/prayerRequest') as '/prayerRequest';
}

/** Where "pray with group" goes: the lane when its flag is on, else the current list. */
export function groupsRoute(): '/groups' {
  return (flags.groupVillage ? '/labs/village' : '/groups') as '/groups';
}

/**
 * An experiment failed while it was on screen. Its switch is turned off, so the app's own page comes back, and
 * what went wrong is kept for the Labs list until the switch is turned on again.
 */
export function markBroken(id: string, message: string) {
  const text = message.slice(0, 240);
  if (broken[id] === text && !flags[id]) return;
  broken = { ...broken, [id]: text };
  saveBroken();
  if (flags[id]) setFlagOff(id);
  else listeners.forEach(l => l());
}

function setFlagOff(id: string) {
  flags = { ...flags, [id]: false };
  listeners.forEach(l => l());
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(flags)).catch(() => {});
}

/** What went wrong with each experiment that failed, by flag. Re-renders when it changes. */
export function useBroken(): Record<string, string> {
  return useSyncExternalStore(subscribe, () => broken);
}

export function setAllFlags(on: boolean) {
  if (on && Object.keys(broken).length) {
    broken = {};
    saveBroken();
  }
  // Of the versions of one page, "All on" shows the newest.
  const taken = new Set<string>();
  flags = Object.fromEntries(
    EXPERIMENTS.filter(x => x.whenOn).map(x => {
      const first = !x.group || !taken.has(x.group);
      if (x.group) taken.add(x.group);
      return [x.id, on && first];
    }),
  );
  listeners.forEach(l => l());
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(flags)).catch(() => {});
}

/** Where "pray for others" goes: the lantern lake when its flag is on, else the vigil. */
export function othersRoute(): '/explore' {
  return (flags.lanternLake ? '/labs/lanterns' : '/explore') as '/explore';
}

/** Where the Quests badge goes: the pilgrim's map when its flag is on, else the quest book. */
export function questsRoute(): '/quests' {
  return (flags.pilgrimMap ? '/labs/pilgrim' : '/quests') as '/quests';
}

/** Where the keepsake shelf goes: the curio cabinet when its flag is on, else the gallery. */
export function trinketsRoute(): '/trinkets' {
  return (flags.curioCabinet ? '/labs/curio' : '/trinkets') as '/trinkets';
}

/** Re-renders when any flag changes. */
export function useFlag(id: string): boolean {
  return useSyncExternalStore(subscribe, () => !!flags[id]);
}

export function useFlags(): Record<string, boolean> {
  return useSyncExternalStore(subscribe, () => flags);
}
