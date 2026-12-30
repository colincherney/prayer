import { Image } from 'expo-image';
import { router } from '@/lib/nav';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Pressable } from '@/components/saint/HapticPressable';
import { SafeAreaView } from '@/components/saint/SafeArea';

import { AppearanceMode, useAppearanceMode } from '@/components/saint/appearanceMode';
import { BackIcon } from '@/components/saint/Icons';
import {
  PRAYER_ROOM_LABELS,
  PRAYER_ROOMS,
  PrayerRoomName,
  useAvailableRooms,
  usePrayerRoom,
} from '@/components/saint/prayerRoom';
import {
  FONTS,
  Theme,
  ThemeName,
  THEME_ORDER,
  THEMES,
  useTheme,
  useThemedStyles,
} from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import {
  type AppIconChoice,
  getCurrentAppIcon,
  setAppIconChoice,
} from '@/lib/appIcon';

const APP_ICONS: { key: AppIconChoice; label: string; image: number }[] = [
  // Small copies of the app icons: the full 1254px icons cost 6 MB each to draw at this size.
  { key: 'default', label: 'Default', image: require('../../assets/images/icon-thumb.png') },
  { key: 'pink', label: 'Pink', image: require('../../assets/images/icon-pink-thumb.png') },
];

const ModePicker: React.FC = () => {
  const { mode, setMode } = useAppearanceMode();
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const OPTIONS: { key: AppearanceMode; label: string }[] = [
    { key: 'room', label: 'Prayer room' },
    { key: 'theme', label: 'Theme' },
  ];
  return (
    <View style={styles.modeRow}>
      {OPTIONS.map(({ key, label }) => {
        const active = key === mode;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => setMode(key)}
            style={[
              styles.modePill,
              {
                backgroundColor: active ? THEME.accent : THEME.surface,
                borderColor: active ? THEME.accent : THEME.line,
              },
            ]}>
            <Text
              style={[
                styles.modePillText,
                { color: active ? THEME.accentInk : THEME.muted },
              ]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const ThemePicker: React.FC = () => {
  const { name, setTheme } = useTheme();
  const { setMode } = useAppearanceMode();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.themeRow}>
      {THEME_ORDER.map(key => {
        const t = THEMES[key];
        const active = key === name;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityLabel={`${t.name} theme`}
            accessibilityState={{ checked: active }}
            onPress={() => {
              setTheme(key as ThemeName);
              setMode('theme');
            }}
            style={[
              styles.themeSwatch,
              { borderColor: active ? t.accent : t.line, backgroundColor: t.bg },
            ]}>
            <View style={[styles.themeDotMain, { backgroundColor: t.cardDark }]} />
            <View style={[styles.themeDotAccent, { backgroundColor: t.accent }]} />
            <Text style={[styles.themeName, { color: t.ink }]}>{t.name}</Text>
            {active ? <View style={[styles.themeCheck, { backgroundColor: t.accent }]} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
};

// Tiny stand-in for each room's full SVG — just enough atmosphere to tell
// the scenes apart at swatch size.
const PrayerRoomPreview: React.FC<{ room: PrayerRoomName }> = ({ room }) => {
  const palette = PRAYER_ROOMS[room];
  if (room === 'window') {
    return (
      <View
        style={{
          width: '100%',
          height: 64,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: '#e8d8be',
        }}>
        {/* arched window */}
        <View
          style={{
            position: 'absolute',
            left: '18%',
            right: '18%',
            top: 6,
            bottom: 14,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            backgroundColor: '#3a2a18',
            padding: 2,
          }}>
          <View
            style={{
              flex: 1,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              backgroundColor: '#f5b8a0',
            }}
          />
        </View>
        {/* floor */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 10,
            backgroundColor: '#7a5435',
          }}
        />
      </View>
    );
  }
  if (room === 'stars') {
    // Starlit Garden — indigo sky fading to dawn-rose, moon halo, tiny stars,
    // a chapel silhouette, lampposts pooling warmth on a path.
    return (
      <View
        style={{
          width: '100%',
          height: 64,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: '#0a0e22',
        }}>
        {/* dawn strip near the horizon */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 12,
            height: 18,
            backgroundColor: '#a06458',
            opacity: 0.65,
          }}
        />
        {/* moon */}
        <View
          style={{
            position: 'absolute',
            left: 10,
            top: 10,
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: '#fff7e0',
          }}
        />
        {/* tiny stars */}
        {[
          [22, 14],
          [38, 8],
          [60, 18],
          [76, 6],
          [92, 16],
        ].map(([left, top], i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: `${left}%`,
              top,
              width: 2,
              height: 2,
              borderRadius: 1,
              backgroundColor: '#fff',
            }}
          />
        ))}
        {/* chapel silhouette */}
        <View
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 14,
            marginLeft: -4,
            width: 8,
            height: 8,
            backgroundColor: '#0a0e22',
          }}
        />
        {/* lamppost halos */}
        <View
          style={{
            position: 'absolute',
            left: '20%',
            bottom: 0,
            width: 28,
            height: 14,
            borderRadius: 14,
            backgroundColor: '#f5b96a',
            opacity: 0.35,
          }}
        />
        <View
          style={{
            position: 'absolute',
            right: '20%',
            bottom: 0,
            width: 28,
            height: 14,
            borderRadius: 14,
            backgroundColor: '#f5b96a',
            opacity: 0.35,
          }}
        />
        {/* ground */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 8,
            backgroundColor: '#1a1410',
          }}
        />
      </View>
    );
  }
  if (room === 'jungle') {
    // Rainforest Vigil — teal-emerald sky, moon, layered canopy silhouettes,
    // hut window glow, fireflies above.
    return (
      <View
        style={{
          width: '100%',
          height: 64,
          borderRadius: 12,
          overflow: 'hidden',
          backgroundColor: '#08111c',
        }}>
        {/* moon */}
        <View
          style={{
            position: 'absolute',
            right: 12,
            top: 8,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: '#fff5dc',
          }}
        />
        {/* stars */}
        {[
          [12, 10],
          [28, 6],
          [44, 14],
          [68, 8],
        ].map(([left, top], i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: `${left}%`,
              top,
              width: 1.5,
              height: 1.5,
              borderRadius: 1,
              backgroundColor: '#f4f1d9',
            }}
          />
        ))}
        {/* far canopy */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 18,
            height: 18,
            backgroundColor: '#163d31',
            opacity: 0.9,
          }}
        />
        {/* mid canopy */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 8,
            height: 16,
            backgroundColor: '#0d2820',
          }}
        />
        {/* near canopy */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 12,
            backgroundColor: '#061a14',
          }}
        />
        {/* hut window glow */}
        <View
          style={{
            position: 'absolute',
            left: '28%',
            bottom: 22,
            width: 4,
            height: 4,
            backgroundColor: '#f5b96a',
          }}
        />
        {/* a firefly or two */}
        <View
          style={{
            position: 'absolute',
            left: '55%',
            top: 32,
            width: 2,
            height: 2,
            borderRadius: 1,
            backgroundColor: '#fff4a8',
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: '70%',
            top: 38,
            width: 2,
            height: 2,
            borderRadius: 1,
            backgroundColor: '#fff4a8',
          }}
        />
      </View>
    );
  }
  if (room.startsWith('m2027')) {
    // A monthly room: its sky, a glow in its accent, and the dark card color as a hill.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: palette.bg }}>
        <View style={{ position: 'absolute', right: 16, top: 10, width: 20, height: 20, borderRadius: 10, backgroundColor: palette.accent, opacity: 0.8 }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -18, height: 40, borderRadius: 40, backgroundColor: palette.accentSoft, opacity: 0.55 }} />
      </View>
    );
  }
  if (room === 'thanksgiving') {
    // Give Thanks — golden sky, a low sun, brown fields, a hay bale.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: '#EEC08E' }}>
        <View style={{ position: 'absolute', left: '50%', top: 20, marginLeft: -15, width: 30, height: 30, borderRadius: 15, backgroundColor: '#FBE3A6' }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -14, height: 36, borderRadius: 36, backgroundColor: '#A85F38' }} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, backgroundColor: '#6E3E24' }} />
        <View style={{ position: 'absolute', right: 16, bottom: 12, width: 24, height: 10, borderRadius: 3, backgroundColor: '#D9B25A' }} />
      </View>
    );
  }
  if (room === 'winter') {
    // The Long Winter — navy sky, an aurora band, a snowcapped peak, snowy hill.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: palette.bg }}>
        <View style={{ position: 'absolute', left: -10, right: -10, top: 12, height: 14, borderRadius: 14, backgroundColor: '#5FE3C0', opacity: 0.28, transform: [{ rotate: '-6deg' }] }} />
        <View style={{ position: 'absolute', right: 30, bottom: 14, width: 0, height: 0, borderLeftWidth: 22, borderRightWidth: 22, borderBottomWidth: 30, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#2E4880' }} />
        <View style={{ position: 'absolute', right: 45, bottom: 34, width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#C9D9F0' }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -18, height: 40, borderRadius: 40, backgroundColor: '#B7CBE6' }} />
        <View style={{ position: 'absolute', left: 18, top: 8, width: 4, height: 4, borderRadius: 2, backgroundColor: '#E9C46A' }} />
      </View>
    );
  }
  if (room === 'beloved') {
    // The Beloved — a blush sky, a marble temple, a hedge of roses and a heart.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F7D6DD' }}>
        <View style={{ position: 'absolute', left: '22%', right: '22%', top: 14, height: 8, backgroundColor: '#F1E6DE' }} />
        {[0.26, 0.4, 0.54, 0.68].map(x => (
          <View key={x} style={{ position: 'absolute', left: `${x * 100}%`, top: 22, width: 6, height: 30, backgroundColor: '#F4EBE4' }} />
        ))}
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -14, height: 28, borderRadius: 28, backgroundColor: '#8FA872' }} />
        <View style={{ position: 'absolute', left: 22, bottom: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E07C93' }} />
        <View style={{ position: 'absolute', right: 30, bottom: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: '#E07C93' }} />
        <Text style={{ position: 'absolute', right: 14, top: 6, fontSize: 12, color: '#E8879B' }}>♥</Text>
      </View>
    );
  }
  if (room === 'sword') {
    // The Sword of the Spirit — teal night, a glowing blade standing in the lake, wings of light and the lake below.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: '#163A4C' }}>
        <View style={{ position: 'absolute', left: '50%', top: 6, marginLeft: -22, width: 44, height: 44, borderRadius: 22, backgroundColor: '#7FDDF2', opacity: 0.28 }} />
        <View style={{ position: 'absolute', left: '50%', top: 18, marginLeft: -30, width: 60, height: 4, borderRadius: 2, backgroundColor: '#2A3A4E' }} />
        <View style={{ position: 'absolute', left: '50%', top: 6, marginLeft: -2, width: 4, height: 12, backgroundColor: '#2A3A4E' }} />
        <View style={{ position: 'absolute', left: '50%', top: 22, marginLeft: -4, width: 8, height: 30, backgroundColor: '#E6F8FF' }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -14, height: 26, borderRadius: 26, backgroundColor: '#0E2A3A' }} />
        <View style={{ position: 'absolute', left: '50%', bottom: 8, marginLeft: -16, width: 32, height: 4, borderRadius: 2, backgroundColor: '#BFEAF6', opacity: 0.6 }} />
        <View style={{ position: 'absolute', left: 22, top: 10, width: 3, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF' }} />
        <View style={{ position: 'absolute', right: 26, top: 16, width: 3, height: 3, borderRadius: 2, backgroundColor: '#D8B45A' }} />
      </View>
    );
  }
  if (room === 'swamp') {
    // The Swamp King — dusk violet sky, a low sun, dark water, a mossy stump and a blue wisp.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: '#3A3350' }}>
        <View style={{ position: 'absolute', left: '50%', top: 22, marginLeft: -16, width: 32, height: 32, borderRadius: 16, backgroundColor: '#E8B97A', opacity: 0.4 }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: 12, height: 14, backgroundColor: '#2A3644' }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -14, height: 28, borderRadius: 28, backgroundColor: '#2E3A2C' }} />
        <View style={{ position: 'absolute', right: 24, bottom: 14, width: 20, height: 10, borderRadius: 3, backgroundColor: '#5E8A4E' }} />
        <View style={{ position: 'absolute', left: 30, bottom: 30, width: 5, height: 5, borderRadius: 3, backgroundColor: '#6FC3FF' }} />
      </View>
    );
  }
  if (room === 'christmas') {
    // God With Us — navy sky, the star, snowy hill, a pine.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: palette.bg }}>
        <View style={{ position: 'absolute', right: 20, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#F7DFA0', opacity: 0.35 }} />
        <View style={{ position: 'absolute', right: 27, top: 13, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFF0C2' }} />
        <View style={{ position: 'absolute', left: -20, right: -20, bottom: -18, height: 40, borderRadius: 40, backgroundColor: '#C9D7EA' }} />
        <View style={{ position: 'absolute', left: 14, bottom: 10, width: 0, height: 0, borderLeftWidth: 9, borderRightWidth: 9, borderBottomWidth: 20, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#1E3A3A' }} />
      </View>
    );
  }
  if (room === 'halloween') {
    // All Hallows' Eve — plum sky, big pale moon, dark hill, a glowing pumpkin.
    return (
      <View style={{ width: '100%', height: 64, borderRadius: 12, overflow: 'hidden', backgroundColor: palette.bg }}>
        <View
          style={{
            position: 'absolute',
            right: 14,
            top: 8,
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: '#f4e3b5',
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: -20,
            right: -20,
            bottom: -18,
            height: 40,
            borderRadius: 40,
            backgroundColor: '#2a1b3a',
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: 18,
            bottom: 8,
            width: 20,
            height: 17,
            borderRadius: 9,
            backgroundColor: '#e07e34',
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: 24,
            bottom: 13,
            width: 8,
            height: 3,
            borderRadius: 2,
            backgroundColor: '#ffe08a',
          }}
        />
      </View>
    );
  }
  // lamp — dusky scene with a warm halo
  return (
    <View
      style={{
        width: '100%',
        height: 64,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: palette.bg,
      }}>
      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: 8,
          marginLeft: -22,
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: '#f5cba2',
          opacity: 0.55,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: 16,
          marginLeft: -12,
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: '#fff0c8',
          opacity: 0.85,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 14,
          backgroundColor: '#2a1f15',
        }}
      />
    </View>
  );
};

const PrayerRoomPicker: React.FC = () => {
  const { name, setRoom } = usePrayerRoom();
  const rooms = useAvailableRooms();
  const { setMode } = useAppearanceMode();
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.roomRow}>
      {rooms.map(key => {
        const active = key === name;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityLabel={`${PRAYER_ROOM_LABELS[key]} wallpaper`}
            accessibilityState={{ checked: active }}
            onPress={() => {
              setRoom(key);
              setMode('room');
            }}
            style={[
              styles.roomSwatch,
              {
                borderColor: active ? THEME.accent : THEME.line,
                backgroundColor: THEME.surface,
              },
            ]}>
            <PrayerRoomPreview room={key} />
            <Text style={[styles.roomName, { color: THEME.ink }]}>
              {PRAYER_ROOM_LABELS[key]}
            </Text>
            {active ? (
              <View style={[styles.roomCheck, { backgroundColor: THEME.accent }]} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
};

const AppIconPicker: React.FC = () => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [active, setActive] = useState<AppIconChoice>('default');
  const [pending, setPending] = useState<AppIconChoice | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const current = await getCurrentAppIcon();
      if (!cancelled) setActive(current);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onSelect = useCallback(async (choice: AppIconChoice) => {
    if (pending || choice === active) return;
    setPending(choice);
    const result = await setAppIconChoice(choice);
    setPending(null);
    if (result === null || result !== choice) {
      const current = await getCurrentAppIcon();
      setActive(current);
      Alert.alert(
        'Couldn’t change icon',
        'Make sure the app was installed from a build that includes this version. Try reopening the app.',
      );
      return;
    }
    setActive(result);
  }, [active, pending]);

  return (
    <View style={styles.iconRow}>
      {APP_ICONS.map(({ key, label, image }) => {
        const isActive = active === key;
        const isPending = pending === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityLabel={`${label} app icon`}
            accessibilityState={{ checked: isActive, busy: isPending, disabled: pending !== null }}
            onPress={() => onSelect(key)}
            disabled={pending !== null}
            style={[
              styles.iconSwatch,
              {
                borderColor: isActive ? THEME.accent : THEME.line,
                backgroundColor: THEME.surface,
                opacity: pending && !isPending ? 0.5 : 1,
              },
            ]}>
            <Image source={image} style={styles.iconImage} contentFit="cover" />
            <Text style={[styles.iconLabel, { color: THEME.ink }]}>{label}</Text>
            {isActive ? <View style={[styles.iconCheck, { backgroundColor: THEME.accent }]} /> : null}
            {isPending ? (
              <View style={styles.iconPendingOverlay}>
                <ActivityIndicator size="small" color={THEME.accent} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
};

export default function CustomizationScreen() {
  const fontsLoaded = useSaintFonts();
  const { theme: THEME } = useTheme();
  const { mode } = useAppearanceMode();
  const styles = useThemedStyles(makeStyles);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: THEME.bg }} />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
        <View style={styles.brandRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.iconBtnSurface}>
            <BackIcon size={15} color={THEME.ink} />
          </Pressable>
          <Text style={styles.brandText}>
            Saint <Text style={{ fontFamily: FONTS.body }}>Central</Text>
          </Text>
          <View style={styles.brandSpacer} />
        </View>

        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={styles.title}>
              Make it{'\n'}
              <Text style={styles.titleItalic}>yours</Text>
            </Text>
            <Text style={styles.subtitle}>
              Theme and app icon. The rest stays anonymous.
            </Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 22, gap: 18, marginTop: 8 }}>
          <View style={{ gap: 10 }}>
            <Text style={styles.subLabel}>Appearance</Text>
            <ModePicker />
          </View>
          {mode === 'theme' ? (
            <View style={{ gap: 10 }}>
              <Text style={styles.subLabel}>Theme</Text>
              <ThemePicker />
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={styles.subLabel}>Prayer room</Text>
              <PrayerRoomPicker />
            </View>
          )}
          <View style={{ gap: 10 }}>
            <Text style={styles.subLabel}>App icon</Text>
            <AppIconPicker />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (THEME: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 6,
  },
  iconBtnSurface: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    color: THEME.ink,
    letterSpacing: -0.2,
  },
  brandSpacer: { width: 38, height: 38 },

  titleRow: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 4,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: -1.3,
    color: THEME.ink,
  },
  titleItalic: {
    fontFamily: FONTS.display,
    color: THEME.accent,
  },
  subtitle: {
    marginTop: 8,
    fontFamily: FONTS.body,
    fontSize: 13,
    color: THEME.muted,
  },

  subLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    letterSpacing: 0.4,
    color: THEME.muted,
  },

  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modePill: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  modePillText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    letterSpacing: 0.2,
  },

  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeSwatch: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 8,
    position: 'relative',
  },
  themeDotMain: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  themeDotAccent: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  themeName: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  themeCheck: {
    position: 'absolute',
    bottom: 8,
    width: 18,
    height: 3,
    borderRadius: 2,
  },

  roomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  roomSwatch: {
    // 2 columns: each swatch takes ~half, minus the 10px gap.
    flexBasis: '48%',
    flexGrow: 1,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    gap: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  roomName: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    letterSpacing: 0.4,
    textAlign: 'center',
    paddingBottom: 6,
  },
  roomCheck: {
    position: 'absolute',
    bottom: 8,
    left: '50%',
    marginLeft: -9,
    width: 18,
    height: 3,
    borderRadius: 2,
  },

  iconRow: {
    flexDirection: 'row',
    gap: 10,
  },
  iconSwatch: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  iconImage: {
    width: 56,
    height: 56,
    borderRadius: 14,
  },
  iconLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  iconCheck: {
    position: 'absolute',
    bottom: 8,
    width: 18,
    height: 3,
    borderRadius: 2,
  },
  iconPendingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
