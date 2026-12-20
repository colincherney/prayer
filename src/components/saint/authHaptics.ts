import {
  AndroidHaptics,
  impactAsync,
  ImpactFeedbackStyle,
  notificationAsync,
  NotificationFeedbackType,
  performAndroidHapticsAsync,
  selectionAsync,
} from 'expo-haptics';
import { Platform } from 'react-native';

import { hapticsAllowed, playSound } from '@/lib/sounds';

const ANDROID_EFFECTS = {
  press: AndroidHaptics.Virtual_Key,
  select: AndroidHaptics.Segment_Tick,
  success: AndroidHaptics.Confirm,
  error: AndroidHaptics.Reject,
} as const;

/**
 * A tap the hand can feel, and the sound that goes with it (see lib/sounds.ts): this is how the whole app gets its
 * sound effects. `sound` false is for callers that make a sound of their own (the story game).
 * The tap is skipped when haptics are switched off on the Me tab; the sound has its own switch and still plays.
 */
export function authHaptic(effect: keyof typeof ANDROID_EFFECTS, sound = true) {
  if (sound) playSound(effect === 'press' ? 'tap' : effect);
  if (!hapticsAllowed()) return;
  const feedback = Platform.OS === 'android'
    ? performAndroidHapticsAsync(ANDROID_EFFECTS[effect])
    : effect === 'select'
      ? selectionAsync()
      : effect === 'press'
        ? impactAsync(ImpactFeedbackStyle.Light)
        : notificationAsync(effect === 'success' ? NotificationFeedbackType.Success : NotificationFeedbackType.Error);

  // An unavailable haptic engine should never interrupt an action.
  void feedback.catch(() => {});
}

function safely(feedback: Promise<unknown>) {
  void feedback.catch(() => {});
}

/** The softest touch: a card settling, a thumb crossing a line. */
export function softHaptic() {
  if (!hapticsAllowed()) return;
  safely(Platform.OS === 'android'
    ? performAndroidHapticsAsync(AndroidHaptics.Clock_Tick)
    : impactAsync(ImpactFeedbackStyle.Soft));
}

/**
 * Offering a prayer: a soft press as the finger lands, then a warm two-beat as the candle catches. It should feel like
 * something was given, not like a button was clicked.
 */
export function prayerHaptic(sound = true) {
  if (sound) playSound('candle');
  if (!hapticsAllowed()) return;
  if (Platform.OS === 'android') {
    safely(performAndroidHapticsAsync(AndroidHaptics.Confirm));
    return;
  }
  safely(impactAsync(ImpactFeedbackStyle.Soft));
  setTimeout(() => safely(notificationAsync(NotificationFeedbackType.Success)), 180);
}

/**
 * The story game's moments (see "haptics" in scripts/build-long-way-home.js): a blow landing, a hurt, a big flash, a
 * guard or a scene sweeping in, something picked up, a prayer, a win.
 */
export function gameHaptic(kind: string) {
  // (no app sounds here: the game has its own)
  if (kind === 'pray') return prayerHaptic(false);
  if (kind === 'soft') return softHaptic();
  if (kind === 'press') return authHaptic('press', false);
  if (!hapticsAllowed()) return;
  if (Platform.OS === 'android') {
    const effect =
      kind === 'tick' || kind === 'type' || kind === 'step' ? AndroidHaptics.Clock_Tick
      : kind === 'num' ? AndroidHaptics.Keyboard_Tap
      : kind === 'shake' || kind === 'cast' || kind === 'guard' || kind === 'open' || kind === 'hit' ? AndroidHaptics.Context_Click
      : kind === 'big' ? AndroidHaptics.Long_Press
      : kind === 'hurt' ? AndroidHaptics.Reject
      : kind === 'success' || kind === 'win' ? AndroidHaptics.Confirm
      : null;
    if (effect) safely(performAndroidHapticsAsync(effect));
    // a blow and a win get a second beat
    if (kind === 'hit' || kind === 'win') setTimeout(() => safely(performAndroidHapticsAsync(AndroidHaptics.Context_Click)), kind === 'hit' ? 90 : 260);
    return;
  }
  const impact = (style: ImpactFeedbackStyle, after = 0) => {
    if (after) setTimeout(() => safely(impactAsync(style)), after);
    else safely(impactAsync(style));
  };
  const note = (type: NotificationFeedbackType, after = 0) => {
    if (after) setTimeout(() => safely(notificationAsync(type)), after);
    else safely(notificationAsync(type));
  };
  switch (kind) {
    // the small ones: a choice, a letter typed, a tile walked, a number flying off
    case 'tick': safely(selectionAsync()); break;
    case 'type': impact(ImpactFeedbackStyle.Soft); break;
    case 'step': impact(ImpactFeedbackStyle.Light); break;
    case 'num': impact(ImpactFeedbackStyle.Light); break;
    // something moves: a shake, a card cast, a guard going up, a door opening
    case 'shake': impact(ImpactFeedbackStyle.Medium); break;
    case 'cast': impact(ImpactFeedbackStyle.Medium); impact(ImpactFeedbackStyle.Soft, 110); break;
    case 'guard': impact(ImpactFeedbackStyle.Rigid); impact(ImpactFeedbackStyle.Soft, 120); break;
    case 'open': impact(ImpactFeedbackStyle.Soft); impact(ImpactFeedbackStyle.Medium, 140); break;
    // a blow lands: a thud and its echo
    case 'hit': impact(ImpactFeedbackStyle.Heavy); impact(ImpactFeedbackStyle.Rigid, 80); break;
    // you are hurt: two dull knocks
    case 'hurt': impact(ImpactFeedbackStyle.Rigid); impact(ImpactFeedbackStyle.Heavy, 100); break;
    // the big flash: a roll of three and a release
    case 'big':
      impact(ImpactFeedbackStyle.Heavy); impact(ImpactFeedbackStyle.Heavy, 120); impact(ImpactFeedbackStyle.Heavy, 240);
      note(NotificationFeedbackType.Success, 420);
      break;
    case 'success': note(NotificationFeedbackType.Success); impact(ImpactFeedbackStyle.Soft, 220); break;
    // a fight won: the success beat, three light steps up and a landing
    case 'win':
      note(NotificationFeedbackType.Success);
      impact(ImpactFeedbackStyle.Light, 260); impact(ImpactFeedbackStyle.Light, 390); impact(ImpactFeedbackStyle.Medium, 520);
      impact(ImpactFeedbackStyle.Heavy, 700);
      break;
  }
}
