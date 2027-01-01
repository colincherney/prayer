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
    whenOn: 'Always in More on the Pray tab. The switch also puts it on the new Home and Pray pages.',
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
    id: 'nookRoom',
    kind: 'redesign',
    name: 'The nook as a room',
    blurb: 'Your Prayer Nook grown into a whole room that you look around in with a finger: a back wall, a floor, a beam, and the place you chose outside the window. Hold anything to pick it up, your companion too. Put it where you like, turn it, stand small things on big ones, or drop it in the basket.',
    route: '/labs/room',
    whenOn: 'The nook on the Me tab becomes a window into the room. The nook you have now is kept as it is, and the room begins from it.',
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
    id: 'theWell',
    kind: 'new',
    name: 'The well',
    blurb: 'Write what is weighing on you. It becomes a stone; carry it to the well and let go, and the bucket comes up with a verse. Nothing you write is kept.',
    route: '/labs/well',
    whenOn: 'Puts it on the new Home and Pray pages.',
  },
  {
    id: 'nightSky',
    kind: 'new',
    name: 'The night sky',
    blurb: 'A shape is hidden in the stars each night. Join them with your finger to find it, with its name and a verse. Sixteen to collect.',
    route: '/labs/sky',
    whenOn: 'Puts it on the new Home and Pray pages.',
  },
  {
    id: 'prayerIsland',
    kind: 'new',
    name: 'Prayer island',
    blurb: 'Your Prayer Island design as a real screen: a little island on a dark sea that takes the pieces, scenes and keepsakes from your nook. Your companion walks around what you place.',
    route: '/labs/island',
    whenOn: 'Puts it on the new Home and Pray pages.',
    rough: "Saved on this phone only for now, so it does not follow your account to another phone.",
  },
  {
    id: 'hillBell',
    kind: 'new',
    name: 'The hill bell',
    blurb: 'A bell on a hilltop for praying morning, midday and evening. Pull the rope, three tolls, then a verse and a prayer.',
    route: '/labs/bells',
    whenOn: 'Puts it on the new Home and Pray pages.',
  },
  {
    id: 'stainedGlass',
    kind: 'new',
    name: 'Chapel window',
    blurb: 'Every person you pray for sets one piece of stained glass. Fill the window and a new one begins.',
    route: '/labs/glass',
    whenOn: 'Puts it on the new Home and Pray pages.',
  },
  {
    id: 'streakFire',
    kind: 'redesign',
    name: 'Streak fire',
    blurb: 'Your prayer streak as a fireplace: a log for each day, taller flames, and twelve weeks of embers.',
    route: '/labs/fire',
    whenOn: 'Makes the streak on the Me tab open it, and puts it on the new Home and Pray pages.',
  },
  {
    id: 'hourglass',
    kind: 'new',
    name: 'Sit with God',
    blurb: 'Silent prayer with an hourglass. Turn it over and stay until the sand runs out.',
    route: '/labs/hourglass',
    whenOn: 'Puts it on the new Home and Pray pages.',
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
    blurb: 'Your companion wanders while you\u2019re away and sends a postcard each day from somewhere in Scripture. Make one your own and send it to a friend.',
    route: '/labs/postcards',
    whenOn: 'Always in More on the Pray tab. The switch also puts it on the new Home and Pray pages.',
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
    id: 'prayerGarden',
    kind: 'redesign',
    name: 'Prayer garden',
    blurb: 'Your shared prayers as plants that grow as people pray, bloom when answered, with fireflies for notes.',
    route: '/labs/garden',
    whenOn: 'Puts it on the new Home and Pray pages.',
  },
  {
    id: 'verseMemory',
    kind: 'new',
    name: 'Hide it in your heart',
    blurb: 'A small game for memorizing verses. Tap missing words back in; more go missing each round until it\u2019s kept. A random verse each day, or the one you have just found in Manna.',
    route: '/labs/verses',
    whenOn: 'Puts it on the new Home and Pray pages.',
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
    whenOn: 'Always in More on the Pray tab. The switch also puts it on the new Home and Pray pages.',
  },
  {
    id: 'prayerBeads',
    kind: 'new',
    name: 'Prayer sets',
    blurb: 'Sets of prayers from six traditions: the Rosary, the prayer rope, Anglican, Lutheran, Coptic and a simple strand of 33. Swipe the beads through your fingers, one prayer per bead, or have them read aloud.',
    route: '/labs/beads',
    whenOn: 'Always in More on the Pray tab. The switch also puts it on the new Home and Pray pages.',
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
    name: 'Meditation',
    blurb: 'A quiet minute: breathe slowly with one short line of Scripture, in and out, your companion breathing beside you. A new line each day.',
    route: '/labs/breath',
    whenOn: 'Always in More on the Pray tab. The switch also puts it on the new Home and Pray pages.',
  },
  {
    id: 'candleWall',
    kind: 'new',
    name: 'Candle wall',
    blurb: 'Light the candle of the day: a new one each day, no two alike, yours to keep. Or light one for someone, beside everyone else’s.',
    route: '/labs/candles',
    whenOn: 'Always in More on the Pray tab. The switch also puts it on the new Home and Pray pages.',
    rough: "Other people's candles are stand-ins until the app has a table for them.",
  },
];

const STORAGE_KEY = 'saint.labs.flags';
const BROKEN_KEY = 'saint.labs.broken';
/** Switches that are on for everybody until they switch them off: none at the moment. */
const ON_FROM_THE_START: Record<string, boolean> = {};
let flags: Record<string, boolean> = { ...ON_FROM_THE_START };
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
    const early = Object.fromEntries(Object.entries(flags).filter(([id, on]) => ON_FROM_THE_START[id] !== on));
    flags = { ...ON_FROM_THE_START, ...savedSwitches(parseSaved(raw)), ...early };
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
