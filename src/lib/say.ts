import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Says one line through VoiceOver or TalkBack, after whatever it is saying now. Silent when neither is on. */
export function say(text: string) {
  if (Platform.OS === 'web') return;
  AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
}

/**
 * Says a message when it appears: an error, "sent", "saved". `accessibilityLiveRegion` does this on Android only, so
 * this speaks on the iPhone alone; keep the live region on the text as well.
 */
export function useSay(text: string | null | undefined | false) {
  useEffect(() => {
    if (text && Platform.OS === 'ios') say(text);
  }, [text]);
}

/**
 * Says what has come up when one step of a page gives way to the next: the button that was pressed is gone or looks the same as
 * before, and nothing else would be heard. What the page opens with is not said, because the phone reads a new page by itself.
 * Both kinds of phone need it, so don't put a live region on the same words.
 */
export function useSayStep(text: string | null | undefined | false) {
  const before = useRef(text);
  useEffect(() => {
    if (before.current === text) return;
    before.current = text;
    if (text) say(text);
  }, [text]);
}

/** A code one letter at a time. Otherwise "K7DM3P" is read as if it were a word. */
export const spelled = (code: string) => [...code].join(', ');
