import { useEffect } from 'react';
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
