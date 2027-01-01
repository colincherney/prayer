// What is round the room while you decorate: the bar at the foot with the basket in the middle of it, and the basket
// itself, opened. Everything a thumb needs is down here, and everything is a picture first and a word second.
//
// The last tab of the basket is the room as a list, with a step in every direction for each thing: the same room for
// somebody who does not see it, or who cannot drag.

import React, { memo, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { EASE_DRAWER, EASE_OUT } from '@/components/saint/motion';
import { FONTS, mixColors, useTheme } from '@/components/saint/theme';
import { useReleases } from '@/lib/releases';
import { itemProductId, sceneProductId } from '@/lib/store';

import { ROWS, SCENES, type Lighting, type SceneId } from '../nookData';
import { PetMotion } from '../petMotion';
import { KEEP, layOut, PAL_KEY, shapeOf, whereIs, type Room } from './model';
import { PlaceThumb } from './outside';
import { above, PieceDrawing } from './Piece';
import { FREE_PIECES, WINDOW } from './setup';
import { nameOf, sceneIsMine, type Drawer } from './save';
import { canOpen } from './shells';

/** The bar's height above the edge of the phone. */
export const BAR = 74;

/* ------------------------------ little pictures ------------------------------ */

type Ink = { color: string; size?: number };
const line = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Icon = ({ size = 24, children }: { size?: number; children: React.ReactNode }) => <Svg width={size} height={size} viewBox="0 0 24 24">{children}</Svg>;
const BackArrow = ({ color }: Ink) => <Icon><Path d="M8.5 5.5 4.5 9.5 8.5 13.5M4.5 9.5H14a5 5 0 0 1 0 10h-3" stroke={color} {...line} /></Icon>;
const AgainArrow = ({ color }: Ink) => <Icon><Path d="M15.5 5.5 19.5 9.5 15.5 13.5M19.5 9.5H10a5 5 0 0 0 0 10h3" stroke={color} {...line} /></Icon>;
const Turn = ({ color }: Ink) => <Icon><Path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.6 2.8v4h-4" stroke={color} {...line} /></Icon>;
const Broom = ({ color }: Ink) => <Icon><Path d="M19.5 4.5 12.6 11.4M9.2 9.6l5.2 5.2c-1.4 3-4.6 5-8.9 4.7-.9-.1-1.2-.9-.6-1.5 1.9-2.2 2.1-5.3 4.3-8.4ZM8.3 18.8l2.2-2.7M5.9 18l2.9-3.4" stroke={color} {...line} /></Icon>;
const Check = ({ color, size }: Ink) => <Icon size={size}><Path d="M5 12.8 9.8 17.5 19 7.5" stroke={color} {...line} strokeWidth={2.4} /></Icon>;
const Cross = ({ color }: Ink) => <Icon size={20}><Path d="M6 6 18 18M18 6 6 18" stroke={color} {...line} /></Icon>;
const Flame = ({ color, on }: Ink & { on: boolean }) => <Icon><Path d="M12 3.5c3.4 4.3 5 6.8 5 9.7a5 5 0 0 1-10 0c0-2.9 1.6-5.4 5-9.7Z" stroke={color} {...line} fill={on ? '#F2B84E' : 'none'} /></Icon>;
const Lock = ({ color }: Ink) => <Icon size={13}><Path d="M6 11h12v9H6ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3" stroke={color} {...line} strokeWidth={2.6} /></Icon>;
const Arrow = ({ color, turn }: Ink & { turn: number }) => <View style={{ transform: [{ rotate: `${turn}deg` }] }}><Icon size={20}><Path d="M14.5 5.5 8 12l6.5 6.5" stroke={color} {...line} /></Icon></View>;

/** The basket everything comes out of and goes back into. Woven, with a cloth in it. */
function BasketPicture({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 80 64">
      <Path d="M15 27C15 9 26 4 40 4s25 5 25 23" stroke="#A8743A" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Ellipse cx={40} cy={29} rx={33} ry={9} fill="#5B4130" />
      <Path d="M12 30c6-9 13-4 19-7 7-3 12-4 18 0 6 3 12 0 19 6l-4 6H15Z" fill="#F3E8D3" />
      <Path d="M49 23c6 3 12 0 19 6l-4 6H46c5-4 6-8 3-12Z" fill="#DCCBAE" />
      <Path d="M7 31h66l-7 26c-1 3-3 5-6 5H20c-3 0-5-2-6-5Z" fill="#C99450" />
      <Path d="M58 31h15l-7 26c-1 3-3 5-6 5h-9c5-8 7-19 7-31Z" fill="#B07C3C" />
      <Path d="M10 41h60M13 51h54" stroke="#8A5C2C" strokeWidth={2} strokeLinecap="round" />
      <Path d="M21 33l2 27M33 33l1 28M46 33l-1 28M58 33l-2 27" stroke="#DDB27A" strokeWidth={2.4} strokeLinecap="round" />
      <Rect x={4} y={28} width={72} height={7} rx={3.5} fill="#DDB27A" />
    </Svg>
  );
}

/* ------------------------------ buttons ------------------------------ */

function Round({ label, onPress, disabled, children, fill, size = 50 }: { label: string; onPress: () => void; disabled?: boolean; children: React.ReactNode; fill?: string; size?: number }) {
  return (
    <PressScale
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} scaleTo={0.9} haptic={null}
      style={[styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: fill ?? 'transparent', opacity: disabled ? 0.32 : 1 }]}>
      {children}
    </PressScale>
  );
}

/** Up in the corner: the way out. */
export const TopBar = memo(function TopBar({ decorating, carrying, top, onClose }: { decorating: boolean; carrying: boolean; top: number; onClose: () => void }) {
  if (carrying) return null;
  return (
    <View pointerEvents="box-none" style={[styles.top, { top: top + 6 }]}>
      <PressScale accessibilityRole="button" accessibilityLabel={decorating ? 'Save and close the room' : 'Close the room'} onPress={onClose} hitSlop={6} scaleTo={0.9} style={styles.close}>
        <Cross color="#FFFBF2" />
      </PressScale>
    </View>
  );
});

type BarProps = {
  decorating: boolean;
  carrying: boolean;
  /** Something is held over the basket. */
  over: boolean;
  height: number;
  up: string | null;
  canTurn: boolean;
  canStow: boolean;
  /** Whether what is taken up is a light that burns, or null when it is no light. */
  light: boolean | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onTurn: () => void;
  onLight: () => void;
  onTidy: () => void;
  onBasket: () => void;
  onDown: () => void;
  onDone: () => void;
};

/** The bar: back, again, the basket, tidy, done. With something taken up: turn it, light it, put it away, put it down. */
export const Bar = memo(function Bar({ decorating, carrying, over, height, up, canTurn, canStow, light, canUndo, canRedo, onUndo, onRedo, onTurn, onLight, onTidy, onBasket, onDown, onDone }: BarProps) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const shown = useSharedValue(decorating ? 1 : 0);
  const big = useSharedValue(0);
  useEffect(() => {
    shown.set(withTiming(decorating ? 1 : 0, { duration: reduce ? 0 : 340, easing: EASE_DRAWER }));
  }, [decorating, reduce, shown]);
  useEffect(() => {
    big.set(withTiming(over ? 1 : carrying ? 0.4 : 0, { duration: reduce ? 0 : 140, easing: EASE_OUT }));
  }, [over, carrying, reduce, big]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.get()) * (height + 12) }] }));
  const grow = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * big.get() }, { scale: 1 + 0.2 * big.get() }] }));
  const tools = useAnimatedStyle(() => ({ opacity: 1 - shown.get() }));
  const ink = theme.ink;
  return (
    <>
      <Animated.View pointerEvents={decorating ? 'none' : 'box-none'} style={[styles.enter, { bottom: height - BAR + 16 }, tools]}>
        <PressScale accessibilityRole="button" accessibilityLabel="Decorate the room" onPress={onBasket} scaleTo={0.92} style={[styles.enterButton, { backgroundColor: theme.surface }]}>
          <BasketPicture size={46} />
        </PressScale>
      </Animated.View>
      <Animated.View accessibilityElementsHidden={!decorating} importantForAccessibility={decorating ? 'auto' : 'no-hide-descendants'} pointerEvents={decorating && !carrying ? 'auto' : 'none'}
        style={[styles.bar, { height: height + 12, backgroundColor: theme.surface }, slide]}>
        <View style={[styles.barRow, { opacity: 1 }]}>
          <View style={[styles.slot, carrying && styles.gone]}>
            {up ? (canTurn ? <Round label={`Turn the ${nameOf(up).toLowerCase()}`} onPress={onTurn}><Turn color={ink} /></Round> : null)
              : <Round label="Undo" disabled={!canUndo} onPress={onUndo}><BackArrow color={ink} /></Round>}
          </View>
          <View style={[styles.slot, carrying && styles.gone]}>
            {up ? (light === null ? null : <Round label={light ? 'Put the light out' : 'Light it'} onPress={onLight}><Flame color={ink} on={light} /></Round>)
              : <Round label="Redo" disabled={!canRedo} onPress={onRedo}><AgainArrow color={ink} /></Round>}
          </View>
          <Animated.View style={[styles.basketSlot, grow]}>
            <PressScale accessibilityRole="button" accessibilityLabel={up && canStow ? `Put the ${nameOf(up).toLowerCase()} in the basket` : 'Open the basket'} onPress={onBasket} scaleTo={0.93} haptic={null} hitSlop={6}>
              <BasketPicture size={72} />
              {up && canStow && !carrying ? (
                <View style={[styles.into, { backgroundColor: theme.accent }]}><View style={{ transform: [{ rotate: '-90deg' }] }}><Icon size={16}><Path d="M14.5 5.5 8 12l6.5 6.5" stroke={theme.accentInk} {...line} strokeWidth={3} /></Icon></View></View>
              ) : null}
            </PressScale>
          </Animated.View>
          <View style={[styles.slot, carrying && styles.gone]}>
            {up ? null : <Round label="Tidy up for me" onPress={onTidy}><Broom color={ink} /></Round>}
          </View>
          <View style={[styles.slot, carrying && styles.gone]}>
            <Round label={up ? 'Put it down' : 'Done'} onPress={up ? onDown : onDone} fill={theme.accent}><Check color={theme.accentInk} /></Round>
          </View>
        </View>
      </Animated.View>
    </>
  );
});

/* ------------------------------ the basket, opened ------------------------------ */

const DRAWERS: { id: Drawer | 'list'; label: string; picture: (color: string) => React.ReactNode }[] = [
  { id: 'floor', label: 'Furniture', picture: c => <Path d="M7 3.5v10M7 13.5h10M7 13.5 6 20.5M17 13.5l1 7M17 13.5v-3.2H7" stroke={c} {...line} /> },
  { id: 'small', label: 'Small things', picture: c => <><Path d="M8.5 20.5h7v-9h-7ZM12 11.5V9.8" stroke={c} {...line} /><Path d="M12 3.4c1.6 2 2.2 3 2.2 4.2a2.2 2.2 0 0 1-4.4 0c0-1.2.6-2.2 2.2-4.2Z" fill={c} /></> },
  { id: 'wall', label: 'For the wall', picture: c => <><Rect x={4} y={5.5} width={16} height={13} rx={1.5} stroke={c} {...line} /><Path d="M6.5 16l3.8-4.4 2.6 2.8 2.2-2 2.6 3.4" stroke={c} {...line} /></> },
  { id: 'beam', label: 'To hang from the beam', picture: c => <Path d="M3.5 4h17M12 4v6.5M6.5 16.5a5.5 5.5 0 0 1 11 0ZM12 16.8v2.4" stroke={c} {...line} /> },
  { id: 'flat', label: 'Rugs', picture: c => <><Ellipse cx={12} cy={13} rx={9} ry={5.2} stroke={c} {...line} /><Ellipse cx={12} cy={13} rx={4.6} ry={2.3} stroke={c} {...line} /></> },
  { id: 'keep', label: 'Keepsakes', picture: c => <Path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 18.9l1-5.4-4-3.8 5.4-.7Z" stroke={c} {...line} /> },
  { id: 'places', label: 'Places', picture: c => <><Path d="M3 18.5c3.4-6 6-6 9-2.2 2.2-3.4 5-4.2 9 2.2Z" stroke={c} {...line} /><Circle cx={16.5} cy={7} r={2.6} stroke={c} {...line} /></> },
  { id: 'list', label: 'Everything in the room, as a list', picture: c => <Path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4.2 6.5h.1M4.2 12h.1M4.2 17.5h.1" stroke={c} {...line} /> },
];

const drawerOf = (id: string): Drawer => {
  const shape = shapeOf(id);
  return shape.place === 'ground' ? (shape.small ? 'small' : 'floor') : shape.place;
};

type Out = { fx: SharedValue<number>; fy: SharedValue<number>; start: (key: string, x: number, y: number) => void; end: () => void };
/** How long a finger rests on a piece in the basket before it comes along. */
const PULL_MS = 170;

/** Hold a piece in the basket and it comes along with the finger. */
function Pull({ id, out, children }: { id: string; out: Out; children: React.ReactNode }) {
  const going = useSharedValue(0);
  const { fx, fy, start, end } = out;
  const pull = Gesture.Pan()
    .maxPointers(1)
    .activateAfterLongPress(PULL_MS)
    .shouldCancelWhenOutside(false)
    .onStart(e => {
      going.set(1);
      scheduleOnRN(start, id, e.absoluteX, e.absoluteY);
    })
    .onUpdate(e => {
      fx.set(e.absoluteX);
      fy.set(e.absoluteY);
    })
    .onFinalize(() => {
      if (going.get()) scheduleOnRN(end);
      going.set(0);
    });
  return (
    <GestureDetector gesture={pull}>
      <View collapsable={false} style={styles.tile}>{children}</View>
    </GestureDetector>
  );
}

type BasketProps = {
  open: boolean;
  bottom: number;
  height: number;
  room: Room;
  scene: SceneId;
  lighting: Lighting;
  owned: ReadonlySet<string>;
  keepsakes: readonly string[];
  has: (key: string) => boolean;
  name: (key: string) => string;
  /** For a finger that pulls something straight out of the basket into the room. */
  out: Out;
  /** That finger is still down: the basket closes, but stays until it is lifted. */
  keep: boolean;
  onTake: (key: string) => void;
  onAct: (key: string, action: string) => void;
  onStore: () => void;
  onClose: () => void;
  onScene: (id: SceneId) => void;
  onWalls: (up: boolean) => void;
};

export function Basket(props: BasketProps) {
  const { open, bottom, height, keep } = props;
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const shown = useSharedValue(0);
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  useEffect(() => {
    shown.set(withTiming(open ? 1 : 0, { duration: reduce ? 0 : open ? 320 : 220, easing: open ? EASE_DRAWER : Easing.in(Easing.quad) }));
    if (open || keep) return;
    const timer = setTimeout(() => setThere(false), 260);
    return () => clearTimeout(timer);
  }, [open, keep, reduce, shown]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.get()) * (height + 30) }], opacity: shown.get() > 0.01 ? 1 : 0 }));
  if (!there) return null;
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[styles.sheet, { bottom: bottom - 2, height, backgroundColor: theme.surface }, slide]}>
      <Inside {...props} />
    </Animated.View>
  );
}

function Inside({ room, scene, lighting, owned, keepsakes, has, name, out, onTake, onAct, onStore, onScene, onWalls }: BasketProps) {
  const { theme } = useTheme();
  const { isAvailable } = useReleases();
  const inBasket = useMemo(() => {
    const all = [...FREE_PIECES, WINDOW, ...ROWS.flatMap(row => row.items.map(i => i.id)).filter(id => isAvailable(itemProductId(id)) || has(id)), ...keepsakes.map(id => `${KEEP}${id}`)];
    return all.filter(id => !room.things[id]);
  }, [room.things, isAvailable, has, keepsakes]);
  const mineIn = (id: Drawer) => inBasket.filter(key => has(key) && (key.startsWith(KEEP) ? 'keep' : drawerOf(key)) === id);
  const [at, setAt] = useState<Drawer | 'list'>(() => (['floor', 'small', 'wall', 'beam', 'flat', 'keep'] as Drawer[]).find(d => mineIn(d).length) ?? 'places');
  const soft = mixColors(theme.surface, theme.accent, 0.16);
  const linen = theme.isDark ? mixColors(theme.surface, theme.accent, 0.12) : '#F3E8D3';
  const shown = at === 'list' || at === 'places' ? [] : inBasket.filter(key => (key.startsWith(KEEP) ? 'keep' : drawerOf(key)) === at);
  shown.sort((a, b) => Number(has(b)) - Number(has(a)));
  return (
    <>
      <View accessibilityRole="tablist" style={[styles.tabs, { borderBottomColor: theme.line }]}>
        {DRAWERS.filter(d => d.id !== 'keep' || keepsakes.length).map(d => (
          <PressScale key={d.id} accessibilityRole="tab" accessibilityLabel={d.label} accessibilityState={{ selected: at === d.id }} haptic="select" scaleTo={0.92} onPress={() => setAt(d.id)}
            style={[styles.tab, at === d.id && { backgroundColor: soft }]}>
            <Icon>{d.picture(at === d.id ? theme.ink : theme.inkSoft)}</Icon>
          </PressScale>
        ))}
      </View>
      <PetMotion.Provider value={false}>
        <ScrollView key={at} showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawer}>
          {at === 'list' ? <RoomList room={room} has={has} name={name} onAct={onAct} /> : null}
          {at === 'places' ? <Places scene={scene} walls={room.walls} lighting={lighting} owned={owned} onScene={onScene} onWalls={onWalls} onStore={onStore} /> : null}
          {shown.map(key => {
            const mine = has(key);
            const tile = (
              <PressScale accessibilityRole="button" accessibilityLabel={mine ? `${name(key)}, take it out` : `${name(key)}, in the store`} haptic={null} scaleTo={0.94} onPress={() => (mine ? onTake(key) : onStore())} style={styles.tilePress}>
                <View style={[styles.picture, { backgroundColor: linen }, !mine && { opacity: 0.55 }]}><Small id={key} size={58} /></View>
                {mine ? null : <View style={[styles.lock, { backgroundColor: theme.surface }]}><Lock color={theme.ink} /></View>}
                <Text numberOfLines={2} style={[styles.name, { color: theme.ink }]}>{name(key)}</Text>
              </PressScale>
            );
            return mine ? <Pull key={key} id={key} out={out}>{tile}</Pull> : <View key={key} style={styles.tile}>{tile}</View>;
          })}
          {at !== 'list' && at !== 'places' && !shown.length ? <Text style={[styles.empty, { color: theme.inkSoft }]}>Everything from here is in your room.</Text> : null}
        </ScrollView>
      </PetMotion.Provider>
    </>
  );
}

/** A piece in a little square, as it will look in the room. */
const Small = memo(function Small({ id, size }: { id: string; size: number }) {
  const shape = shapeOf(id);
  const px = Math.min(size / shape.w, size / shape.h);
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: size / 2, top: size / 2 + (above(shape) - shape.h / 2) * px, width: 1, height: 1 }}>
        <PieceDrawing id={id} shape={shape} lit px={px} />
      </View>
    </View>
  );
});

const THUMB = 56;
function Places({ scene, walls, lighting, owned, onScene, onWalls, onStore }: { scene: SceneId; walls: boolean; lighting: Lighting; owned: ReadonlySet<string>; onScene: (id: SceneId) => void; onWalls: (up: boolean) => void; onStore: () => void }) {
  const { theme } = useTheme();
  const { isAvailable } = useReleases();
  const list = SCENES.filter(s => s.id === scene || isAvailable(sceneProductId(s.id)) || sceneIsMine(s.id, owned));
  list.sort((a, b) => Number(sceneIsMine(b.id, owned)) - Number(sceneIsMine(a.id, owned)));
  return (
    <>
      {canOpen(scene) ? (
        <View style={styles.inout}>
          {[true, false].map(up => (
            <PressScale key={String(up)} accessibilityRole="radio" accessibilityState={{ checked: walls === up }} accessibilityLabel={up ? 'Inside, with a window' : 'Outside'} haptic="select" onPress={() => onWalls(up)}
              style={[styles.inoutButton, { borderColor: walls === up ? theme.accent : theme.line, backgroundColor: walls === up ? mixColors(theme.surface, theme.accent, 0.16) : theme.surface }]}>
              <Text style={[styles.inoutText, { color: theme.ink }]}>{up ? 'Inside' : 'Outside'}</Text>
            </PressScale>
          ))}
        </View>
      ) : null}
      {list.map(s => {
        const mine = sceneIsMine(s.id, owned);
        return (
          <PressScale key={s.id} accessibilityRole="button" accessibilityLabel={mine ? s.name : `${s.name}, in the store`} accessibilityState={{ selected: s.id === scene }} haptic="select" scaleTo={0.94} onPress={() => (mine ? onScene(s.id) : onStore())} style={styles.tile}>
            <View style={[styles.place, { borderColor: s.id === scene ? theme.accent : 'transparent' }, !mine && { opacity: 0.55 }]}><PlaceThumb scene={s.id} lighting={lighting} width={THUMB} /></View>
            {mine ? null : <View style={[styles.lock, { backgroundColor: theme.surface }]}><Lock color={theme.ink} /></View>}
            <Text numberOfLines={2} style={[styles.name, { color: theme.ink }]}>{s.name}</Text>
          </PressScale>
        );
      })}
    </>
  );
}

const WAYS = [{ name: 'left', label: 'left', turn: 0 }, { name: 'right', label: 'right', turn: 180 }, { name: 'further', label: 'further away', turn: 90 }, { name: 'nearer', label: 'nearer', turn: -90 }] as const;

/** The room in words, with a step every way for each thing. */
function RoomList({ room, has, name, onAct }: { room: Room; has: (key: string) => boolean; name: (key: string) => string; onAct: (key: string, action: string) => void }) {
  const { theme } = useTheme();
  // from the left to the right, as you would tell somebody
  const keys = useMemo(() => layOut(room, has).sort((a, b) => a.X + a.dx - b.X - b.dx).map(p => p.key), [room, has]);
  return keys.map(key => (
    <View key={key} style={[styles.row, { borderBottomColor: theme.line }]}>
      <View style={styles.rowWords}>
        <Text numberOfLines={1} style={[styles.rowName, { color: theme.ink }]}>{name(key)}</Text>
        <Text numberOfLines={2} style={[styles.rowWhere, { color: theme.inkSoft }]}>{whereIs(room, key, name)}</Text>
      </View>
      {WAYS.map(w => (
        <PressScale key={w.name} accessibilityRole="button" accessibilityLabel={`Move ${name(key)} ${w.label}`} haptic="select" scaleTo={0.88} onPress={() => onAct(key, w.name)} style={styles.step}>
          <Arrow color={theme.ink} turn={w.turn} />
        </PressScale>
      ))}
      <PressScale accessibilityRole="button" accessibilityLabel={`Put ${name(key)} in the basket`} disabled={key === PAL_KEY} haptic="select" scaleTo={0.88} onPress={() => onAct(key, 'away')} style={[styles.step, key === PAL_KEY && { opacity: 0 }]}>
        <BasketPicture size={26} />
      </PressScale>
    </View>
  ));
}

const styles = StyleSheet.create({
  round: { alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: 14, right: 14, flexDirection: 'row' },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(43,32,24,0.55)' },
  enter: { position: 'absolute', right: 16 },
  enterButton: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  barRow: { height: BAR + 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  slot: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  gone: { opacity: 0 },
  basketSlot: { width: 84, alignItems: 'center', justifyContent: 'center' },
  into: { position: 'absolute', alignSelf: 'center', top: -9, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  sheet: { position: 'absolute', left: 0, right: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 8, paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  drawer: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, paddingTop: 10, paddingBottom: 22 },
  tile: { width: '25%', alignItems: 'center', paddingHorizontal: 3, paddingBottom: 10 },
  tilePress: { width: '100%', alignItems: 'center' },
  picture: { width: 72, height: 72, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  place: { padding: 4, borderWidth: 2.5, borderTopLeftRadius: THUMB, borderTopRightRadius: THUMB, borderBottomLeftRadius: 11, borderBottomRightRadius: 11 },
  lock: { position: 'absolute', top: 50, right: 8, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 5, fontFamily: FONTS.bodySemi, fontSize: 12, lineHeight: 15, textAlign: 'center' },
  empty: { width: '100%', paddingVertical: 34, fontFamily: FONTS.bodySemi, fontSize: 15, textAlign: 'center' },
  inout: { width: '100%', flexDirection: 'row', gap: 10, paddingHorizontal: 4, paddingBottom: 14 },
  inoutButton: { flex: 1, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  inoutText: { fontFamily: FONTS.bodySemi, fontSize: 15 },
  row: { width: '100%', minHeight: 58, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, paddingLeft: 6 },
  rowWords: { flex: 1, paddingRight: 4, paddingVertical: 7 },
  rowName: { fontFamily: FONTS.bodySemi, fontSize: 15, lineHeight: 20 },
  rowWhere: { fontFamily: FONTS.body, fontSize: 12.5, lineHeight: 16 },
  step: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
});
