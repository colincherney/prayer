// The Labs bell: one struck bell that the hill bell tolls and that opens and closes a sit with God.
// The sound ships with the app (assets/sounds/labs-bell.wav, made by scripts/make-labs-bell.js), so it needs no
// download. Like the app's other sounds it is quiet when the phone is on silent, and screens only ring it when
// sound effects are switched on (the Me tab).

import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

// Three, so a second and third toll can ring while the first is still fading.
const VOICES = 3;
let voices: AudioPlayer[] | null = null;
let turn = 0;

function players(): AudioPlayer[] {
  if (!voices) {
    voices = Array.from({ length: VOICES }, () => {
      const player = createAudioPlayer(require('@/assets/sounds/labs-bell.wav'));
      // When it has rung out, wind it back so the next toll starts at once.
      player.addListener('playbackStatusUpdate', status => {
        if (status.didJustFinish) {
          player.pause();
          player.seekTo(0).catch(() => {});
        }
      });
      return player;
    });
  }
  return voices;
}

/** Gets the bell ready, so the first toll isn't late. */
export function readyBell(): void {
  if (Platform.OS === 'web') return;
  try {
    players();
  } catch {}
}

/** Rings the bell once, from 0 (silent) to 1 (full). Never throws: a bell that can't ring is only quiet. */
export function ringBell(volume = 0.7): void {
  if (Platform.OS === 'web') return;
  try {
    const player = players()[turn++ % VOICES];
    player.volume = Math.max(0, Math.min(1, volume));
    if (player.playing) {
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => {});
    } else {
      player.play();
    }
  } catch {}
}

/** Lets the bell go when the screen that rang it closes. A toll still ringing is cut short. */
export function releaseBell(): void {
  const old = voices;
  voices = null;
  old?.forEach(player => {
    try {
      player.remove();
    } catch {}
  });
}
