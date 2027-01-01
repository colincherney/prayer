import { type AccessibilityRole, Platform } from 'react-native';

// React Native hands VoiceOver nothing for `tab` and `menuitem` (they are missing from accessibilityPropsConversions.h), so an
// iPhone would read the bare words, and nobody would know that they can be pressed. There they are buttons. TalkBack knows both.

/** One of a row of tabs or filters. Give it accessibilityState={{ selected }} as well. */
export const TAB_ROLE: AccessibilityRole = Platform.OS === 'ios' ? 'button' : 'tab';
/** One line of a menu. */
export const MENU_ROLE: AccessibilityRole = Platform.OS === 'ios' ? 'button' : 'menuitem';
