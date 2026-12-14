// Experiment: Advent calendar (flag adventCalendar). A painted wooden calendar with 25 little doors. Each door opens on
// its own day in December: tap it and it swings open on its hinge to a small picture and a verse, walking from the
// prophets to Bethlehem. Doors you've opened stay ajar. Kept on this phone.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { LabPage, LF } from '@/experiments/ui';

const DAYS: { ref: string; text: string }[] = [
  { ref: 'Isaiah 9:2', text: 'The people that walked in darkness have seen a great light.' },
  { ref: 'Isaiah 9:6', text: 'For unto us a child is born, unto us a son is given.' },
  { ref: 'Isaiah 7:14', text: 'Behold, a virgin shall conceive, and bear a son, and shall call his name Immanuel.' },
  { ref: 'Micah 5:2', text: 'But thou, Bethlehem Ephratah, though thou be little among the thousands of Judah, yet out of thee shall he come forth.' },
  { ref: 'Isaiah 40:3', text: 'Prepare ye the way of the LORD, make straight in the desert a highway for our God.' },
  { ref: 'Isaiah 11:1', text: 'And there shall come forth a rod out of the stem of Jesse, and a Branch shall grow out of his roots.' },
  { ref: 'Luke 1:30', text: 'Fear not, Mary: for thou hast found favour with God.' },
  { ref: 'Luke 1:38', text: 'Behold the handmaid of the Lord; be it unto me according to thy word.' },
  { ref: 'Luke 1:46–47', text: 'My soul doth magnify the Lord, and my spirit hath rejoiced in God my Saviour.' },
  { ref: 'Matthew 1:20', text: 'Joseph, thou son of David, fear not to take unto thee Mary thy wife.' },
  { ref: 'Matthew 1:21', text: 'Thou shalt call his name JESUS: for he shall save his people from their sins.' },
  { ref: 'Luke 1:78–79', text: 'The dayspring from on high hath visited us, to give light to them that sit in darkness.' },
  { ref: 'Luke 2:1', text: 'And it came to pass in those days, that there went out a decree from Caesar Augustus, that all the world should be taxed.' },
  { ref: 'Luke 2:4', text: 'And Joseph also went up from Galilee, out of the city of Nazareth, into Judaea, unto the city of David, which is called Bethlehem.' },
  { ref: 'Isaiah 60:1', text: 'Arise, shine; for thy light is come, and the glory of the LORD is risen upon thee.' },
  { ref: 'Zephaniah 3:17', text: 'The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy.' },
  { ref: 'John 1:5', text: 'And the light shineth in darkness; and the darkness comprehended it not.' },
  { ref: 'John 1:14', text: 'And the Word was made flesh, and dwelt among us.' },
  { ref: 'Matthew 2:2', text: 'Where is he that is born King of the Jews? for we have seen his star in the east, and are come to worship him.' },
  { ref: 'Psalm 24:7', text: 'Lift up your heads, O ye gates; and be ye lift up, ye everlasting doors; and the King of glory shall come in.' },
  { ref: 'Luke 2:7', text: 'And laid him in a manger; because there was no room for them in the inn.' },
  { ref: 'Luke 2:8', text: 'And there were in the same country shepherds abiding in the field, keeping watch over their flock by night.' },
  { ref: 'Luke 2:10', text: 'Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.' },
  { ref: 'Luke 2:14', text: 'Glory to God in the highest, and on earth peace, good will toward men.' },
  { ref: 'Luke 2:11', text: 'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.' },
];
const keyFor = (year: number) => `saint.labs.advent.${year}`;
const DOOR_COLORS = ['#B5483A', '#3F6B57', '#2F4E7A', '#C08A3E', '#7A4A6B'];

/** The little picture behind each door. */
function Picture({ day, size }: { day: number; size: number }) {
  const c = '#F2C46B';
  const kinds = ['star', 'candle', 'dove', 'lamb', 'crown', 'bell', 'heart', 'lantern', 'tree', 'snow', 'wings', 'gift'];
  const kind = day === 25 ? 'manger' : kinds[(day - 1) % kinds.length];
  const p = { stroke: c, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'star' ? <Path d="M12 3l2.4 5.6 6 .5-4.6 4 1.4 6-5.2-3.2-5.2 3.2 1.4-6-4.6-4 6-.5z" fill={c} /> : null}
      {kind === 'candle' ? <><Path d="M12 3c1.6 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .4-2 2-4z" fill={c} /><Rect x={9.5} y={10} width={5} height={10} rx={1} {...p} /></> : null}
      {kind === 'dove' ? <Path d="M4 13c3 0 5-2 6-5 1 3 3 4 6 4l4-2-2 4c-1 3-4 5-8 5-3 0-5-2-6-6z" {...p} /> : null}
      {kind === 'lamb' ? <><Circle cx={10} cy={13} r={5} {...p} /><Circle cx={16.5} cy={10} r={2.6} {...p} /><Path d="M8 18v3 M12 18v3" {...p} /></> : null}
      {kind === 'crown' ? <Path d="M4 18h16 M4 18L3 8l5 4 4-6 4 6 5-4-1 10" {...p} /> : null}
      {kind === 'bell' ? <><Path d="M6 17h12l-1.5-2V11a4.5 4.5 0 0 0-9 0v4z" {...p} /><Path d="M10.5 19.5a1.6 1.6 0 0 0 3 0" {...p} /></> : null}
      {kind === 'heart' ? <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={c} /> : null}
      {kind === 'lantern' ? <><Path d="M9 6h6l2 4v7l-2 3H9l-2-3v-7z" {...p} /><Path d="M12 3v3" {...p} /><Circle cx={12} cy={13} r={1.8} fill={c} /></> : null}
      {kind === 'tree' ? <Path d="M12 3l5 7h-3l4 6H6l4-6H7z M12 16v5" {...p} /> : null}
      {kind === 'snow' ? <Path d="M12 3v18 M4.2 7.5l15.6 9 M19.8 7.5l-15.6 9" {...p} /> : null}
      {kind === 'wings' ? <><Circle cx={12} cy={7} r={2.4} {...p} /><Path d="M12 10v8 M12 12c-3-3-7-2-8 1 3 0 5 1 8 3 M12 12c3-3 7-2 8 1-3 0-5 1-8 3" {...p} /></> : null}
      {kind === 'gift' ? <><Rect x={4} y={10} width={16} height={10} rx={1} {...p} /><Path d="M3 10h18 M12 10v10 M12 10c-2-4-6-4-5-1 M12 10c2-4 6-4 5-1" {...p} /></> : null}
      {kind === 'manger' ? <><Path d="M3 3l2 3 M21 3l-2 3" {...p} /><Path d="M12 2l1 2 2 .3-1.5 1.3.4 2-1.9-1-1.9 1 .4-2L9 4.3l2-.3z" fill={c} /><Path d="M4 13h16l-2 5H6z M6 18l-2 3 M18 18l2 3" {...p} /><Circle cx={12} cy={11} r={2} fill={c} /></> : null}
    </Svg>
  );
}

function Door({ day, w, open, locked, onOpen, color }: { day: number; w: number; open: boolean; locked: boolean; onOpen: () => void; color: string }) {
  const angle = useSharedValue(0);
  const shake = useSharedValue(0);
  // Swings open when it's opened, and doors opened on earlier days swing open as the calendar appears.
  useEffect(() => {
    if (open) angle.set(withSpring(-112, { damping: 13, stiffness: 90, mass: 0.9 }));
  }, [open, angle]);
  const doorStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 500 }, { rotateY: `${angle.get()}deg` }, { translateX: shake.get() }],
  }));
  const h = w * 1.18;
  return (
    <PressScale
      haptic={null}
      accessibilityRole="button"
      accessibilityLabel={locked ? `Day ${day}, not yet` : open ? `Day ${day}, open` : `Day ${day}. Open the door.`}
      onPress={() => {
        if (locked) {
          authHaptic('error');
          shake.set(withSequence(withTiming(-3, { duration: 50 }), withTiming(3, { duration: 60 }), withTiming(0, { duration: 60 })));
          return;
        }
        onOpen();
      }}
      style={{ width: w, height: h }}>
      {/* the little recess behind the door */}
      <View style={[styles.recess, { width: w, height: h }]}>
        <Picture day={day} size={w * 0.56} />
      </View>
      <Animated.View style={[styles.door, { width: w, height: h, backgroundColor: color, transformOrigin: 'left center', opacity: locked ? 0.72 : 1 }, doorStyle]}>
        <View style={[styles.doorInset, { borderColor: 'rgba(255,255,255,0.22)' }]}>
          <Text style={[styles.num, { fontSize: w * 0.36 }]}>{day}</Text>
        </View>
        <View style={styles.knob} />
      </Animated.View>
    </PressScale>
  );
}

export default function AdventCalendar() {
  const { theme } = useTheme();
  const { width: W } = useWindowDimensions();
  const [opened, setOpened] = useState<number[]>([]);
  const [showing, setShowing] = useState<number | null>(null);
  const [hop, setHop] = useState(0);
  // This year's Advent: doors open through December; after Christmas they all stay open until the year turns.
  const [{ today, year }] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), today: d.getMonth() === 11 ? Math.min(25, d.getDate()) : 0 };
  });
  const KEY = keyFor(year);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setOpened(v ? JSON.parse(v) : [])).catch(() => {});
  }, [KEY]);

  const open = (day: number) => {
    setShowing(day);
    if (!opened.includes(day)) {
      setTimeout(() => prayerHaptic(false), 280);
      setHop(h => h + 1);
      const next = [...opened, day];
      setOpened(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    } else {
      authHaptic('select');
    }
  };

  const cols = 5;
  const boardPad = 14;
  const gap = 8;
  const boardW = Math.min(W - 32, 440);
  const doorW = (boardW - boardPad * 2 - gap * (cols - 1)) / cols;
  const v = showing ? DAYS[showing - 1] : null;

  return (
    <LabPage
      title="Advent calendar"
      subtitle={today === 0 ? 'The first door opens on December 1.' : today >= 25 ? 'Merry Christmas. Every door is open to you.' : `Day ${today}. ${25 - today} more ${25 - today === 1 ? 'sleep' : 'sleeps'} till Christmas.`}>
      <View style={{ alignItems: 'center', marginTop: 18 }}>
        <View style={[styles.board, { width: boardW, padding: boardPad, gap }]}>
          {/* snow on the roof of the cabinet */}
          <View style={styles.snow} />
          {Array.from({ length: 5 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row', gap }}>
              {Array.from({ length: cols }, (_, c) => {
                const day = r * cols + c + 1;
                return (
                  <Door
                    key={day}
                    day={day}
                    w={doorW}
                    open={opened.includes(day)}
                    locked={day > today}
                    color={DOOR_COLORS[(day * 3) % DOOR_COLORS.length]}
                    onOpen={() => open(day)}
                  />
                );
              })}
            </View>
          ))}
        </View>
        <View style={{ marginTop: -8 }}>
          <ScreenPet size={70} hop={hop} interactive />
        </View>
      </View>

      <View style={{ paddingHorizontal: 22, marginTop: 6, minHeight: 130 }}>
        {v ? (
          <Animated.View key={showing} entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <Text style={[styles.cardDay, { color: theme.accent }]}>December {showing}</Text>
            <Text style={[styles.cardText, { color: theme.ink }]}>{v.text}</Text>
            <Text style={[styles.cardRef, { color: theme.muted }]}>{v.ref}</Text>
          </Animated.View>
        ) : (
          <Text style={[styles.hint, { color: theme.inkSoft }]}>
            {today > 0 && !opened.includes(Math.min(today, 25)) ? `Today’s door is number ${Math.min(today, 25)}.` : 'Tap an open door to read it again.'}
          </Text>
        )}
      </View>
    </LabPage>
  );
}

const styles = StyleSheet.create({
  board: {
    backgroundColor: '#6B4630',
    borderRadius: 18,
    borderWidth: 4,
    borderColor: '#4E3121',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  snow: { position: 'absolute', top: -6, left: 8, right: 8, height: 10, borderRadius: 6, backgroundColor: '#FBFAF6' },
  recess: { position: 'absolute', left: 0, top: 0, borderRadius: 6, backgroundColor: '#2A1B14', alignItems: 'center', justifyContent: 'center' },
  door: { borderRadius: 6, padding: 3, justifyContent: 'center' },
  doorInset: { flex: 1, borderWidth: 1.5, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: LF.bold, color: '#FBF3E2' },
  knob: { position: 'absolute', right: 5, top: '50%', width: 4, height: 4, borderRadius: 2, backgroundColor: '#E8C46B' },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 6 },
  cardDay: { fontFamily: LF.semi, fontSize: 13.5 },
  cardText: { fontFamily: LF.medium, fontSize: 18, lineHeight: 27 },
  cardRef: { fontFamily: LF.semi, fontSize: 13 },
  hint: { fontFamily: LF.medium, fontSize: 15, textAlign: 'center', marginTop: 10 },
});
