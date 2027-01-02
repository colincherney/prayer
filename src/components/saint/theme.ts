// Saint Central — design tokens. Cream is the reference default; navy and forest
// are alternates the user can pick from on the Me page.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { saveEntryToCloud, useCloudVersion } from '@/lib/cloudProgress';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAppearanceMode } from './appearanceMode';
import { useAppDisplay } from './appDisplay';
import { contrast, readable } from './contrast';
import {
  PRAYER_ROOM_LABELS,
  PrayerRoomName,
  PrayerRoomPalette,
  usePrayerRoom,
} from './prayerRoom';

export type Theme = {
  name: string;
  isDark: boolean;
  bg: string;
  bgSoft: string;
  surface: string;
  ink: string;
  inkSoft: string;
  muted: string;
  line: string;
  cardDark: string;
  cardDarkInk: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  pillBg: string;
  pillInk: string;
};

// Relative luminance of a 6-digit hex color, 0 (black) to 1 (white).
// Used to pick a readable ink color for content placed on top of `accent`,
// since some palettes use a light/pale accent and some use a dark/saturated one.
export function relativeLuminance(hex: string): number {
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16) / 255;
  const g = parseInt(c.substring(2, 4), 16) / 255;
  const b = parseInt(c.substring(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Blends two 6-digit hex colors: 0 gives `from`, 1 gives `to`. */
export function mixColors(from: string, to: string, amount: number): string {
  const channel = (hex: string, index: number) => parseInt(hex.replace('#', '').substring(index * 2, index * 2 + 2), 16);
  const mixed = [0, 1, 2].map(index => Math.round(channel(from, index) + (channel(to, index) - channel(from, index)) * amount));
  return `#${mixed.map(value => value.toString(16).padStart(2, '0')).join('')}`;
}

const CREAM: Theme = {
  name: 'Cream',
  isDark: false,
  bg: '#F5EFE6',
  bgSoft: '#EDE5D7',
  surface: '#FBF7EF',
  ink: '#1F2A44',
  inkSoft: '#3A4663',
  muted: '#8A8470',
  line: 'rgba(31,42,68,0.10)',
  cardDark: '#3A4860',
  cardDarkInk: '#F5EFE6',
  accent: '#C8643C',
  accentInk: '#F5EFE6',
  accentSoft: '#E5B697',
  pillBg: '#EFE5D2',
  pillInk: '#A4582C',
};

const NAVY: Theme = {
  name: 'Navy',
  isDark: true,
  bg: '#0F1A33',
  bgSoft: '#172645',
  surface: '#1C2D52',
  ink: '#EAEFFA',
  inkSoft: '#BCC9E2',
  muted: '#7A88A8',
  line: 'rgba(234,239,250,0.12)',
  cardDark: '#0A1224',
  cardDarkInk: '#EAEFFA',
  accent: '#D4A574',
  accentInk: '#EAEFFA',
  accentSoft: '#9F7B54',
  pillBg: '#1C2D52',
  pillInk: '#D4A574',
};

const FOREST: Theme = {
  name: 'Forest',
  isDark: false,
  bg: '#EDF1E5',
  bgSoft: '#DCE3CF',
  surface: '#F5F8EC',
  ink: '#1F3A2E',
  inkSoft: '#3D5A4A',
  muted: '#7A8B72',
  line: 'rgba(31,58,46,0.10)',
  cardDark: '#3A584A',
  cardDarkInk: '#EDF1E5',
  accent: '#8B5A3C',
  accentInk: '#EDF1E5',
  accentSoft: '#C5A88B',
  pillBg: '#E1E7D2',
  pillInk: '#5A4030',
};

const PINK: Theme = {
  name: 'Pink',
  isDark: false,
  bg: '#FBE9EC',
  bgSoft: '#F4D6DC',
  surface: '#FEF3F5',
  ink: '#3B1F2A',
  inkSoft: '#5C3744',
  muted: '#9C7884',
  line: 'rgba(59,31,42,0.10)',
  cardDark: '#5A3340',
  cardDarkInk: '#FBE9EC',
  accent: '#C04668',
  accentInk: '#FBE9EC',
  accentSoft: '#E8A2B4',
  pillBg: '#F4D6DC',
  pillInk: '#8E2A4A',
};

const SIMPLE_THEMES = {
  light: {
    name: 'Light', isDark: false,
    bg: '#F7F6F1', bgSoft: '#EDEEE7', surface: '#FDFCFA',
    ink: '#222921', inkSoft: '#485248', muted: '#626B60', line: '#D9DED4',
    cardDark: '#304839', cardDarkInk: '#F7FAF6',
    accent: '#365B46', accentInk: '#FFFFFF', accentSoft: '#AAC2AD',
    pillBg: '#E6EEE4', pillInk: '#365B46',
  },
  dark: {
    name: 'Dark', isDark: true,
    bg: '#181C19', bgSoft: '#222923', surface: '#202621',
    ink: '#EFF2EA', inkSoft: '#CCD5C9', muted: '#A7B2A6', line: '#39443B',
    cardDark: '#2E4134', cardDarkInk: '#EFF2EA',
    accent: '#A8CBB3', accentInk: '#192D21', accentSoft: '#6D9579',
    pillBg: '#293A2E', pillInk: '#B8D5BF',
  },
} satisfies Record<'light' | 'dark', Theme>;

/**
 * The painted colors, with any words that would be too faint to read nudged toward the ink (contrast.ts): small gray
 * words, links in the accent color, a pill's label, and the words on an accent button.
 */
export function legible(t: Theme): Theme {
  const accent = readable(t.accent, t.ink, [t.bg, t.bgSoft, t.surface]);
  // on a button: the palette's own choice, unless the darkest or lightest color it has reads better and is needed
  const accentInk = contrast(t.accentInk, accent) >= 4.5
    ? t.accentInk
    : [t.accentInk, t.bg, t.ink, t.surface].reduce((best, c) => (contrast(c, accent) > contrast(best, accent) ? c : best));
  return {
    ...t,
    inkSoft: readable(t.inkSoft, t.ink, [t.bg, t.bgSoft, t.surface]),
    muted: readable(t.muted, t.ink, [t.bg, t.bgSoft, t.surface]),
    accent,
    accentInk,
    pillInk: readable(t.pillInk, t.ink, [t.pillBg.startsWith('#') ? t.pillBg : t.bg]),
  };
}

export const THEMES = {
  cream: legible(CREAM),
  navy: legible(NAVY),
  forest: legible(FOREST),
  pink: legible(PINK),
};

export type ThemeName = keyof typeof THEMES;
export const THEME_ORDER: ThemeName[] = ['cream', 'navy', 'forest', 'pink'];

// `THEME` is the legacy static reference. We mutate it in place so any code that
// reads `THEME.x` at render time picks up the active theme on re-render. Module-
// level StyleSheet.create snapshots are stale once switched — those screens use
// `useThemedStyles` to recompute on theme change.
export const THEME: Theme = { ...THEMES.cream };

const STORAGE_KEY = 'saint.theme';

type ThemeCtx = {
  name: ThemeName;
  theme: Theme;
  setTheme: (name: ThemeName) => void;
};

const ThemeContext = createContext<ThemeCtx>({
  name: 'cream',
  theme: THEMES.cream,
  setTheme: () => {},
});

// The saved theme, read behind the splash screen so the first frame is already in it.
let savedTheme: ThemeName | null = null;
export async function preloadSaintTheme(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored && stored in THEMES) {
      savedTheme = stored as ThemeName;
      Object.assign(THEME, THEMES[savedTheme]);
    }
  } catch {}
}

export const SaintThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [name, setName] = useState<ThemeName>(() => savedTheme ?? 'cream');

  const cloudVersion = useCloudVersion();
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(stored => {
        if (stored && stored in THEMES) {
          const next = stored as ThemeName;
          Object.assign(THEME, THEMES[next]);
          setName(next);
        }
      })
      .catch(() => {});
    // Runs again when the account's copy arrives (a new phone), which may have a different look.
  }, [cloudVersion]);

  const setTheme = useCallback((next: ThemeName) => {
    Object.assign(THEME, THEMES[next]);
    setName(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
    saveEntryToCloud('appearance', 'theme', next);
  }, []);

  const value = useMemo<ThemeCtx>(
    () => ({ name, theme: THEMES[name], setTheme }),
    [name, setTheme],
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
};

// Room palettes tune `muted`/`divider` opacity for text sitting over the
// illustrated scene art (with its own glow/contrast). Reused as flat solid
// page backgrounds elsewhere in the app, that same opacity reads too faint —
// so we boost it here rather than in the palette itself.
function boostAlpha(rgba: string, alpha: number): string {
  return rgba.replace(/[\d.]+\)$/, `${alpha})`);
}

// Worked out once for each room and kept. Every piece of every page asks for the theme as it is made, and the sums behind
// it (can this word be read on that ground?) come out the same each time. One theme for all also means that what is
// remembered for a theme (styles, drawings) is remembered for all of them.
const roomThemes = new WeakMap<PrayerRoomPalette, Theme>();

// Maps a prayer-room's scene palette into the same shape as a Theme, so the
// whole app (not just the home screen) can render in room colors.
function roomToTheme(name: PrayerRoomName, p: PrayerRoomPalette): Theme {
  const known = roomThemes.get(p);
  if (known) return known;
  const made = legible({
    name: PRAYER_ROOM_LABELS[name],
    isDark: p.statusBar === 'light-content',
    bg: p.bg,
    bgSoft: p.bgSoft,
    surface: p.surface,
    ink: p.ink,
    inkSoft: p.inkSoft,
    muted: boostAlpha(p.muted, 0.78),
    line: boostAlpha(p.divider, 0.3),
    cardDark: p.cardDark,
    cardDarkInk: p.cardDarkInk,
    accent: p.accent,
    // Some rooms (Lamplit Corner, Starlit Garden) use a pale accent meant as a
    // highlight against a dark scene, not as a solid card fill — cardDarkInk
    // (also light) would blend into it. Pick whichever ink reads against it.
    accentInk: relativeLuminance(p.accent) > 0.6 ? p.cardLightInk : p.cardDarkInk,
    accentSoft: p.accentSoft,
    pillBg: p.pillBg,
    pillInk: p.pillInk,
  });
  roomThemes.set(p, made);
  return made;
}

export const useTheme = (): { name: string; theme: Theme; setTheme: (name: ThemeName) => void } => {
  const ctx = useContext(ThemeContext);
  const { simple, simpleColor } = useAppDisplay();
  const { mode } = useAppearanceMode();
  const { name: roomName, palette } = usePrayerRoom();

  const effectiveName = simple ? simpleColor : mode === 'room' ? roomName : ctx.name;
  const effectiveTheme = simple ? SIMPLE_THEMES[simpleColor] : mode === 'room' ? roomToTheme(roomName, palette) : ctx.theme;

  // Keep the legacy mutable singleton in sync so components that read THEME
  // directly (rather than via this hook) still match the active room/theme.
  Object.assign(THEME, effectiveTheme);

  return useMemo(
    () => ({ name: effectiveName, theme: effectiveTheme, setTheme: ctx.setTheme }),
    [effectiveName, effectiveTheme, ctx.setTheme],
  );
};

/** The styles each maker gave last, and for which theme: fifty cards in a list share one sheet instead of making fifty. */
const sheets = new WeakMap<(theme: Theme) => unknown, { theme: Theme; styles: unknown }>();
function sheetFor<T>(factory: (theme: Theme) => T, theme: Theme): T {
  const last = sheets.get(factory);
  if (last && last.theme === theme) return last.styles as T;
  const styles = factory(theme);
  sheets.set(factory, { theme, styles });
  return styles;
}

export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const { theme } = useTheme();
  return useMemo(() => sheetFor(factory, theme), [theme, factory]);
}

/**
 * One font family throughout the app; each role uses its actual font weight. The names point at Inter most of the
 * year and at Playfair Display (set upright, no italics) during the Winter Lord event; see useFonts.ts.
 */
export const FONTS = {
  display: 'Saint_500',
  displaySemi: 'Saint_600',
  displayItalic: 'Saint_500Italic',
  body: 'Saint_400',
  bodyMed: 'Saint_500',
  bodySemi: 'Saint_600',
  bodyBold: 'Saint_700',
} as const;

/** Light-themed verses for the All Hallows' Eve room's scripture tickers. */
export const HALLOWEEN_VERSES = [
  { text: 'Thy word is a lamp unto my feet', ref: 'Psalm 119:105' },
  { text: 'The light shineth in darkness', ref: 'John 1:5' },
  { text: 'Let your light so shine before men', ref: 'Matthew 5:16' },
  { text: 'The night shineth as the day', ref: 'Psalm 139:12' },
  { text: 'I am the light of the world', ref: 'John 8:12' },
  { text: 'The Lord is my light and my salvation', ref: 'Psalm 27:1' },
  { text: 'Where two or three are gathered together in my name, there am I', ref: 'Matthew 18:20' },
];

/** Verses for the Give Thanks room: three for the top ticker, two for the middle, two for the bottom. */
export const THANKSGIVING_VERSES = [
  { text: 'O give thanks unto the Lord, for he is good', ref: 'Psalm 107:1' },
  { text: 'In every thing give thanks', ref: '1 Thessalonians 5:18' },
  { text: 'Enter into his gates with thanksgiving', ref: 'Psalm 100:4' },
  { text: 'Every good gift and every perfect gift is from above', ref: 'James 1:17' },
  { text: 'Let us come before his presence with thanksgiving', ref: 'Psalm 95:2' },
  { text: 'This is the day which the Lord hath made', ref: 'Psalm 118:24' },
  { text: 'Where two or three are gathered together in my name, there am I', ref: 'Matthew 18:20' },
];

/** Verses for the God With Us room, laid out the same way. */
export const CHRISTMAS_VERSES = [
  { text: 'For unto us a child is born', ref: 'Isaiah 9:6' },
  { text: 'Glory to God in the highest', ref: 'Luke 2:14' },
  { text: 'The people that walked in darkness have seen a great light', ref: 'Isaiah 9:2' },
  { text: 'They shall call His name Emmanuel', ref: 'Matthew 1:23' },
  { text: 'The Word was made flesh', ref: 'John 1:14' },
  { text: 'O sing unto the Lord a new song', ref: 'Psalm 98:1' },
  { text: 'Where two or three are gathered together in my name, there am I', ref: 'Matthew 18:20' },
];

/** Verses for the Long Winter room (KJV, from the "Face the Winter Lord" clip and the season), laid out the same way. */
export const WINTER_VERSES = [
  { text: 'He giveth snow like wool', ref: 'Psalm 147:16' },
  { text: 'He sendeth out his word, and melteth them', ref: 'Psalm 147:18' },
  { text: 'Wash me, and I shall be whiter than snow', ref: 'Psalm 51:7' },
  { text: 'The people that walked in darkness have seen a great light', ref: 'Isaiah 9:2' },
  { text: 'A light to lighten the Gentiles', ref: 'Luke 2:32' },
  { text: 'Hast thou entered into the treasures of the snow?', ref: 'Job 38:22' },
  { text: 'Where two or three are gathered together in my name, there am I', ref: 'Matthew 18:20' },
];

/** Verses for the Beloved room (KJV, the Song of Songs and 1 Corinthians 13), laid out the same way. */
export const BELOVED_VERSES = [
  { text: 'Many waters cannot quench love, neither can the floods drown it', ref: 'Song of Solomon 8:7' },
  { text: 'For, lo, the winter is past, the rain is over and gone', ref: 'Song of Solomon 2:11' },
  { text: 'The flowers appear on the earth', ref: 'Song of Solomon 2:12' },
  { text: 'Charity suffereth long, and is kind', ref: '1 Corinthians 13:4' },
  { text: 'Charity never faileth', ref: '1 Corinthians 13:8' },
  { text: 'We love him, because he first loved us', ref: '1 John 4:19' },
  { text: 'I am my beloved’s, and my beloved is mine', ref: 'Song of Solomon 6:3' },
];

/** Verses for the Swamp King room (KJV, Psalm 40 and the spring, Lent to Easter), laid out the same way. */
export const SWAMP_VERSES = [
  { text: 'He brought me up also out of an horrible pit, out of the miry clay', ref: 'Psalm 40:2' },
  { text: 'And set my feet upon a rock', ref: 'Psalm 40:2' },
  { text: 'I waited patiently for the LORD', ref: 'Psalm 40:1' },
  { text: 'He hath put a new song in my mouth', ref: 'Psalm 40:3' },
  { text: 'He is not here: for he is risen', ref: 'Matthew 28:6' },
  { text: 'Weeping may endure for a night, but joy cometh in the morning', ref: 'Psalm 30:5' },
  { text: 'I will even make a way in the wilderness, and rivers in the desert', ref: 'Isaiah 43:19' },
];

/** Verses for the Sword of the Spirit room (KJV, Ephesians 6 and the Word of God), laid out the same way. */
export const SWORD_VERSES = [
  { text: 'Take the helmet of salvation, and the sword of the Spirit, which is the word of God', ref: 'Ephesians 6:17' },
  { text: 'Put on the whole armour of God', ref: 'Ephesians 6:11' },
  { text: 'Be strong in the Lord, and in the power of his might', ref: 'Ephesians 6:10' },
  { text: 'For the word of God is quick, and powerful, and sharper than any twoedged sword', ref: 'Hebrews 4:12' },
  { text: 'Above all, taking the shield of faith', ref: 'Ephesians 6:16' },
  { text: 'Praying always with all prayer and supplication in the Spirit', ref: 'Ephesians 6:18' },
  { text: 'Having done all, to stand', ref: 'Ephesians 6:13' },
];

export const VERSES = [
  { text: 'Pray without ceasing', ref: '1 Thessalonians 5:17' },
  { text: 'Be still, and know that I am God', ref: 'Psalm 46:10' },
  { text: 'Where two or three are gathered together in my name, there am I', ref: 'Matthew 18:20' },
  { text: 'Casting all your care upon him; for he careth for you', ref: '1 Peter 5:7' },
  { text: "Bear ye one another's burdens", ref: 'Galatians 6:2' },
];
