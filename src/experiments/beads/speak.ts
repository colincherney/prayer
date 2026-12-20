// Reads a prayer aloud (the Listen button on the prayer beads).
//
// The recordings are not in the app: they are fetched one prayer at a time, in the one voice and language chosen, from
// the public bucket `app-sounds` (see voices.ts), and kept in the phone's cache folder, so a prayer that is said fifty
// times on a strand is fetched once. One recording plays at a time, and its player is let go the moment it ends or another
// starts, so nothing is held while nothing is being read.
//
// While listening is on, the app's own music steps back, other apps' audio is turned down rather than stopped, and the
// voice is heard even when the phone's switch is on silent: it only ever speaks because Listen was pressed.

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { setMusicBlocked } from '@/lib/sounds';
import { supabase } from '@/lib/supabase';

import { voiceFile, voiceFolder, type Lang, type VoiceId } from './voices';

const BUCKET = 'app-sounds';
const canPlay = Platform.OS !== 'web';

/** What the voice is doing, and with which prayer. `missing`: the recording could not be fetched. */
export type Speech = { state: 'idle' | 'loading' | 'speaking' | 'missing'; prayer: string | null };

let speech: Speech = { state: 'idle', prayer: null };
const listeners = new Set<() => void>();
function set(next: Speech) {
  speech = next;
  listeners.forEach(fn => fn());
}
const get = () => speech;
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useSpeech(): Speech {
  return useSyncExternalStore(subscribe, get, get);
}

const fetching = new Map<string, Promise<string | null>>();

/** Where a recording is on the phone, fetching it the first time. Null when it can't be had right now. */
function localClip(voice: VoiceId, prayer: string, lang: Lang): Promise<string | null> {
  const file = voiceFile(voice, prayer, lang);
  let job = fetching.get(file);
  if (!job) {
    job = (async () => {
      try {
        const dir = new Directory(Paths.cache, 'app-sounds', 'beads', voiceFolder(voice, lang));
        if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
        const target = new File(dir, `${prayer}.m4a`);
        if (target.exists && (target.size ?? 0) > 0) return target.uri;
        const url = supabase.storage.from(BUCKET).getPublicUrl(file).data.publicUrl;
        const got = await File.downloadFileAsync(url, target, { idempotent: true });
        return got.uri;
      } catch {
        // offline, or the recording isn't there: try again the next time it is asked for
        fetching.delete(file);
        return null;
      }
    })();
    fetching.set(file, job);
  }
  return job;
}

let player: AudioPlayer | null = null;
/** Counts what has been asked for, so a recording that arrives after the bead has moved on is not played. */
let turn = 0;

function drop() {
  const old = player;
  player = null;
  if (!old) return;
  try {
    old.pause();
  } catch {}
  try {
    old.remove();
  } catch {}
}

/** Reads one prayer aloud. Whatever was being read stops. */
export function speak(voice: VoiceId, prayer: string, lang: Lang = 'en') {
  if (!canPlay) return;
  const mine = ++turn;
  drop();
  set({ state: 'loading', prayer });
  localClip(voice, prayer, lang)
    .then(uri => {
      if (mine !== turn) return;
      if (!uri) {
        set({ state: 'missing', prayer });
        return;
      }
      const next = createAudioPlayer({ uri });
      next.addListener('playbackStatusUpdate', status => {
        if (!status.didJustFinish || player !== next) return;
        drop();
        set({ state: 'idle', prayer });
      });
      player = next;
      next.play();
      set({ state: 'speaking', prayer });
    })
    .catch(() => {
      if (mine === turn) set({ state: 'missing', prayer });
    });
}

/** Has a recording on the phone before it is needed (the next bead's), so there is no wait when it comes. */
export function warm(voice: VoiceId, prayer: string, lang: Lang = 'en') {
  if (canPlay) localClip(voice, prayer, lang).catch(() => {});
}

/** Stops reading. */
export function hush() {
  turn++;
  drop();
  if (speech.state !== 'idle' || speech.prayer !== null) set({ state: 'idle', prayer: null });
}

/** Listening on or off: the floor is the voice's while it is on, and everything goes back as it was after. */
export function setListening(on: boolean) {
  if (!canPlay) return;
  setMusicBlocked('beads-voice', on);
  setAudioModeAsync({
    playsInSilentMode: on,
    interruptionMode: on ? 'duckOthers' : 'mixWithOthers',
    allowsRecording: false,
  }).catch(() => {});
  if (!on) hush();
}
