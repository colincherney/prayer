// Sound across the app: short effects on actions, and soft music under everything.
//
// The audio files are not in the app. They live in Supabase Storage, in the public bucket `app-sounds` (made with
// ElevenLabs; see supabase/SQL_CHANGES.md), so a sound can be changed without a new build. Each file is downloaded
// once, kept in the phone's cache folder and played from there; until it has arrived, that sound is simply silent.
//
// Effects are mostly played through the haptics helpers (components/saint/authHaptics.ts): wherever the app already
// taps the hand, it now also makes the matching sound, so the whole app is covered from one place.
//
// The phone's silent switch mutes all of it, other apps' audio keeps playing over it, and both effects and music can
// be turned off on the Me tab (kept on the phone). So can the taps the hand feels (haptics): that switch is kept here
// too, because the haptics helpers are where the effects are played from.
// The music can also be turned off for one screen only, from a button on that screen (useScreenMusic): the Prayer
// sets, Meditation and Slow reading screens have one.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useIsFocused } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

const BUCKET = 'app-sounds';

/** The effects, and how loud each one plays (0 to 1). */
const EFFECTS = {
  tap: 0.5,
  select: 0.4,
  success: 0.6,
  error: 0.55,
  // a prayer offered, a candle lit: a match and a small flame catching
  candle: 0.7,
  reward: 0.65,
  open: 0.35,
} as const;
export type SoundName = keyof typeof EFFECTS;

const MUSIC_FILE = 'music-home.mp3';
const MUSIC_VOLUME = 0.22;

const SFX_KEY = 'saint.sound.effects';
const MUSIC_KEY = 'saint.sound.music';
const HAPTICS_KEY = 'saint.haptics';
/** The screens where the music has been turned off from that screen's own button: a JSON list of their names. */
const QUIET_KEY = 'saint.sound.quiet';

const canPlay = Platform.OS !== 'web';

// ---------------------------------------------------------------------------------------------------------------------
// settings

let effectsOn = true;
let musicOn = true;
let hapticsOn = true;
const quietScreens = new Set<string>();
type Settings = { effects: boolean; music: boolean; haptics: boolean; quiet: readonly string[] };
// What the Me tab's switches read: a new object each time one changes. (The hook must hand back the store's own value:
// the React Compiler remembers anything built from these plain variables and would never show a switch move.)
let settings: Settings = { effects: true, music: true, haptics: true, quiet: [] };
const listeners = new Set<() => void>();
function changed() {
  settings = { effects: effectsOn, music: musicOn, haptics: hapticsOn, quiet: [...quietScreens] };
  listeners.forEach(fn => fn());
}
const getSettings = () => settings;
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Reads the switches (behind the splash screen) and gets the audio session ready. Never throws. */
export async function preloadSounds(): Promise<void> {
  try {
    const [sfx, music, haptics, quiet] = await Promise.all([
      AsyncStorage.getItem(SFX_KEY),
      AsyncStorage.getItem(MUSIC_KEY),
      AsyncStorage.getItem(HAPTICS_KEY),
      AsyncStorage.getItem(QUIET_KEY),
    ]);
    effectsOn = sfx !== '0';
    musicOn = music !== '0';
    hapticsOn = haptics !== '0';
    try {
      const list: unknown = quiet ? JSON.parse(quiet) : [];
      if (Array.isArray(list)) for (const name of list) if (typeof name === 'string' && name.length < 40) quietScreens.add(name);
    } catch {}
    changed();
  } catch {}
  if (!canPlay) return;
  // Quiet when the phone is on silent, and never stops what somebody is already listening to.
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', allowsRecording: false }).catch(() => {});
  // the effects people meet first are fetched now, so the first tap already has its sound
  if (effectsOn) (Object.keys(EFFECTS) as SoundName[]).forEach(loadEffect);
  AppState.addEventListener('change', syncMusic);
  // Music under a screen reader's voice makes the app hard to hear (WCAG 1.4.2): while VoiceOver or TalkBack is on,
  // the music stays off. Effects are short and stay.
  AccessibilityInfo.addEventListener('screenReaderChanged', on => {
    screenReader = on;
    syncMusic();
  });
  try {
    screenReader = await AccessibilityInfo.isScreenReaderEnabled();
  } catch {}
  syncMusic();
}

export function setEffectsOn(on: boolean) {
  if (effectsOn === on) return;
  effectsOn = on;
  if (on && canPlay) (Object.keys(EFFECTS) as SoundName[]).forEach(loadEffect);
  AsyncStorage.setItem(SFX_KEY, on ? '1' : '0').catch(() => {});
  changed();
}

export function setMusicOn(on: boolean) {
  if (musicOn === on) return;
  musicOn = on;
  AsyncStorage.setItem(MUSIC_KEY, on ? '1' : '0').catch(() => {});
  changed();
  syncMusic();
}

/** The taps the hand feels. Off, the sounds that go with them still play (they have a switch of their own). */
export function setHapticsOn(on: boolean) {
  if (hapticsOn === on) return;
  hapticsOn = on;
  AsyncStorage.setItem(HAPTICS_KEY, on ? '1' : '0').catch(() => {});
  changed();
}

/** Whether the app may tap the hand at all: every haptic in the app asks this first (components/saint/authHaptics.ts). */
export const hapticsAllowed = () => hapticsOn;

/** The switches, for the Me tab. */
export function useSoundSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}

/**
 * The music switch a screen carries itself, so the music can be turned off there and nowhere else: `playing` is
 * whether music is wanted on this screen, and `toggle` turns it off for this screen only, or back on (which also
 * turns the app's music back on if it was off everywhere). The choice is kept on the phone for each screen.
 */
export function useScreenMusic(screen: string): { playing: boolean; toggle: () => void } {
  const now = useSyncExternalStore(subscribe, getSettings, getSettings);
  const quiet = now.quiet.includes(screen);
  // While a quiet screen is the one showing, the music is held back. It returns when the screen shuts, and also
  // when another screen opens over it (a notification tapped while it is up).
  const showing = useIsFocused();
  useEffect(() => {
    if (!quiet || !showing) return;
    const who = `quiet:${screen}`;
    setMusicBlocked(who, true);
    return () => setMusicBlocked(who, false);
  }, [screen, quiet, showing]);
  const playing = now.music && !quiet;
  const toggle = () => {
    if (playing) quietScreens.add(screen);
    else quietScreens.delete(screen);
    AsyncStorage.setItem(QUIET_KEY, JSON.stringify([...quietScreens])).catch(() => {});
    changed();
    if (!playing && !musicOn) setMusicOn(true);
  };
  return { playing, toggle };
}

// ---------------------------------------------------------------------------------------------------------------------
// files

const fetching = new Map<string, Promise<string | null>>();

/** Where a sound file is on the phone, downloading it the first time. Null when it can't be had right now. */
function localFile(file: string): Promise<string | null> {
  let job = fetching.get(file);
  if (!job) {
    job = (async () => {
      try {
        const dir = new Directory(Paths.cache, 'app-sounds');
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
        const target = new File(dir, file);
        if (target.exists && (target.size ?? 0) > 0) return target.uri;
        const url = supabase.storage.from(BUCKET).getPublicUrl(file).data.publicUrl;
        const got = await File.downloadFileAsync(url, target, { idempotent: true });
        return got.uri;
      } catch {
        // offline, or the file isn't in the bucket: try again the next time it is wanted
        fetching.delete(file);
        return null;
      }
    })();
    fetching.set(file, job);
  }
  return job;
}

// ---------------------------------------------------------------------------------------------------------------------
// effects

// An effect has to land with the finger, so nothing is left to do at the moment it is asked for. Each effect has two
// players, made at launch from the file on the phone and already wound to the start: playing one is a single call.
// (Two, so the same sound can start again while its last ring is still fading.) When a player finishes it winds
// itself back, ready for the next time. The files are uncompressed .wav with no silence at the front: an .mp3 starts
// with a few hundredths of a second of nothing, and has to be decoded before its first sound. A sound whose file
// hasn't arrived yet is skipped, never played late.
const ready = new Map<SoundName, AudioPlayer[]>();
const loading = new Set<SoundName>();
const turn = new Map<SoundName, number>();
const lastPlayed = new Map<SoundName, number>();

function loadEffect(name: SoundName) {
  if (ready.has(name) || loading.has(name)) return;
  loading.add(name);
  localFile(`${name}.wav`)
    .then(uri => {
      if (!uri) return;
      const pair = [0, 1].map(() => {
        const player = createAudioPlayer({ uri });
        player.volume = EFFECTS[name];
        player.addListener('playbackStatusUpdate', status => {
          if (status.didJustFinish) {
            player.pause();
            player.seekTo(0).catch(() => {});
          }
        });
        return player;
      });
      ready.set(name, pair);
    })
    .catch(() => {})
    .finally(() => loading.delete(name));
}

/** Plays one of the app's effects. Does nothing when effects are off, on the web, or before the file has arrived. */
export function playSound(name: SoundName) {
  if (!canPlay || !effectsOn) return;
  // the same sound twice in a breath (a list of rows all answering one tap) is one sound
  const now = Date.now();
  if (now - (lastPlayed.get(name) ?? 0) < 50) return;
  lastPlayed.set(name, now);
  const pair = ready.get(name);
  if (!pair) {
    loadEffect(name);
    return;
  }
  try {
    // the one that isn't sounding; if both are, the one that started longer ago
    const next = ((turn.get(name) ?? 0) + 1) % pair.length;
    const player = pair.find(p => !p.playing) ?? pair[next];
    turn.set(name, pair.indexOf(player));
    if (player.playing || player.currentTime > 0.02) player.seekTo(0).catch(() => {});
    player.play();
  } catch {}
}

// ---------------------------------------------------------------------------------------------------------------------
// music

let music: AudioPlayer | null = null;
let musicLoading = false;
/** Things that have the floor while they are on: the story game (it has music of its own), an event's intro clip. */
const blockers = new Set<string>();

/** Holds the music back while something else is making sound (`on` true), and lets it return afterwards. */
export function setMusicBlocked(who: string, on: boolean) {
  if (on === blockers.has(who)) return;
  if (on) blockers.add(who);
  else blockers.delete(who);
  syncMusic();
}

let screenReader = false;
function syncMusic() {
  if (!canPlay) return;
  const want = musicOn && !screenReader && blockers.size === 0 && AppState.currentState === 'active';
  if (!want) {
    try {
      music?.pause();
    } catch {}
    return;
  }
  if (music) {
    try {
      music.play();
    } catch {}
    return;
  }
  if (musicLoading) return;
  musicLoading = true;
  localFile(MUSIC_FILE)
    .then(uri => {
      if (!uri) return;
      // A player reports its position to the app twice a second unless told otherwise, for as long as it plays.
      // Nothing here reads the music's position, so it hardly ever needs to.
      const player = createAudioPlayer({ uri }, { updateInterval: 60_000 });
      player.loop = true;
      player.volume = MUSIC_VOLUME;
      music = player;
    })
    .catch(() => {})
    .finally(() => {
      musicLoading = false;
      // (whatever changed while it was loading)
      if (music) syncMusic();
    });
}
