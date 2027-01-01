// Crossroads: the big wooden signs. Each way on is a board to read and to tap, and all of them are nailed to one post.
// The first points to the left and the last to the right, like the little ones in the picture above them, so that the
// pal goes the way the board points.

import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GF, useGameColors } from '../ui';
import { paintFor, signPaintFor, type SignPaint } from './colors';
import { POST_TOP, turnsFor, type Turn } from './road';

/** The pointed end of a board. */
const TIP = 21;
/** Room above a board for the point of the one that says straight on. */
const PEAK = 11;
/** How far apart the boards are. In a room there is space on top of each for whoever votes for it. */
const GAP = 13;
const GAP_VOTES = 27;
/** And above the first one, where the words of the question are. */
const TOP_VOTES = 36;
/** How large a number is. */
export const PLATE = 25;

/** The outline of a board `w` by `h`. No two sides are quite straight. */
function boardShape(w: number, h: number, turn: Turn): string {
  const b = h - 2.5;
  if (turn === 'left') return `M3 ${h * 0.52} L${TIP} 3.5 Q${w * 0.5} 1.5 ${w - 4} 4 L${w - 3} ${b - 1} Q${w * 0.55} ${b + 1.5} ${TIP + 1} ${b - 0.5} Z`;
  if (turn === 'right') return `M${w - 3} ${h * 0.5} L${w - TIP} 3 Q${w * 0.48} 5 4 3.5 L3 ${b} Q${w * 0.45} ${b - 2} ${w - TIP - 1} ${b} Z`;
  const m = w / 2;
  return `M3.5 4 L${m - 17} 3 L${m} ${-PEAK + 3.5} L${m + 17} 3 L${w - 3} 4.5 L${w - 4} ${b} Q${m} ${b + 1.5} 3 ${b - 1} Z`;
}

/** A turn of the road by its number: on the land when the whole road is seen, and in the list below it. */
export function NumberPlate({ n }: { n: number }) {
  const { theme } = useTheme();
  const c = signPaintFor(theme.isDark);
  return (
    <View style={[styles.plate, { backgroundColor: c.wood, borderColor: c.edge }]}>
      <Text allowFontScaling={false} style={[styles.digit, { color: c.words }]}>{n}</Text>
    </View>
  );
}

/** The marks of two sandals: somebody has been this way before. */
function Footprints({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <G fill={color}>
        <G transform="rotate(14 6 12)">
          <Ellipse cx={6} cy={9.6} rx={2.5} ry={3.5} />
          <Ellipse cx={6} cy={15.6} rx={1.9} ry={2} />
        </G>
        <G transform="rotate(14 14 7)">
          <Ellipse cx={14} cy={4.6} rx={2.5} ry={3.5} />
          <Ellipse cx={14} cy={10.6} rx={1.9} ry={2} />
        </G>
      </G>
    </Svg>
  );
}

function Wood({ w, h, turn, c, lit }: { w: number; h: number; turn: Turn; c: SignPaint; lit?: string }) {
  const d = boardShape(w, h, turn);
  const from = turn === 'left' ? 30 : 16;
  const to = turn === 'right' ? w - 30 : w - 16;
  const knot = turn === 'right' ? w * 0.13 : w * 0.89;
  return (
    <Svg pointerEvents="none" width={w} height={h + PEAK + 4} viewBox={`0 ${-PEAK} ${w} ${h + PEAK + 4}`} style={{ position: 'absolute', left: 0, top: -PEAK }}>
      <Path d={d} fill={c.edge} stroke={c.edge} strokeWidth={5} strokeLinejoin="round" transform="translate(0 3)" />
      {lit ? <Path d={d} fill={lit} stroke={lit} strokeWidth={9} strokeLinejoin="round" /> : null}
      <Path d={d} fill={c.wood} stroke={c.wood} strokeWidth={5} strokeLinejoin="round" />
      <Path
        // (none of them runs through the words)
        d={`M${from} ${h * 0.17} Q${w * 0.4} ${h * 0.11} ${to} ${h * 0.19} M${from - 8} ${h * 0.47} q${w * 0.04} 2 ${w * 0.08} 0.5 M${to - w * 0.07} ${h * 0.5} q${w * 0.04} -2 ${w * 0.08} 0.5 M${from + 4} ${h * 0.87} Q${w * 0.6} ${h * 0.81} ${to - 6} ${h * 0.88}`}
        stroke={c.grain}
        strokeWidth={1.3}
        strokeLinecap="round"
        fill="none"
        opacity={0.75}
      />
      <Ellipse cx={knot} cy={h * 0.7} rx={4.6} ry={2.2} stroke={c.grain} strokeWidth={1.3} fill="none" opacity={0.75} />
      <Circle cx={w / 2 - 4} cy={turn === 'on' ? 4 : 7.5} r={1.9} fill={c.nail} />
      <Circle cx={w / 2 + 4} cy={h - 7.5} r={1.9} fill={c.nail} />
    </Svg>
  );
}

export type BoardState =
  /** Can be tapped. */
  | 'open'
  /** In a room: the one I voted for. */
  | 'mine'
  /** The way that is taken. */
  | 'taken'
  /** Another way was taken. Still there to be read, but farther off (in a room, with its votes), or `gone`. */
  | 'passed'
  | 'gone';

/** About how tall a board will be, so that it can be drawn before it has been measured. */
const guess = (label: string, w: number): number => (label.length * 8.6 > w - 66 ? 76 : 56);

export function Board({
  label,
  turn,
  width,
  state,
  onPress,
  said,
  been,
  glide = 0,
  low,
  above,
}: {
  label: string;
  turn: Turn;
  width: number;
  state: BoardState;
  onPress?: () => void;
  /** What a screen reader says after the words on it ("2 votes"). */
  said?: string;
  /** This way was taken on an earlier walk. */
  been?: boolean;
  /** How far down the page it was a moment ago: it slides up from there when it is first drawn. */
  glide?: number;
  /** Not quite as tall, for where there is less room. */
  low?: boolean;
  /** What stands on top of it. */
  above?: React.ReactNode;
}) {
  const { theme } = useTheme();
  const c = signPaintFor(theme.isDark);
  const game = useGameColors('crossroads');
  const reduce = useReducedMotion();
  const w = width - 12;
  const [h, setH] = useState(() => guess(label, w));
  const lean = turn === 'left' ? -0.7 : turn === 'on' ? 0.5 : 0.7;
  const swing = useSharedValue(0);
  const from = useSharedValue(reduce ? 0 : glide);
  const seen = useSharedValue(state === 'gone' ? 0 : 1);
  const pale = useSharedValue(state === 'passed' ? 1 : 0);

  const before = useRef(state);
  useEffect(() => {
    const was = before.current;
    before.current = state;
    if (was === state) return;
    const soft = { duration: reduce ? 0 : 260, easing: EASE_OUT };
    seen.set(withTiming(state === 'gone' ? 0 : 1, soft));
    pale.set(withTiming(state === 'passed' ? 1 : 0, soft));
    // it is nailed on in the middle, so it rocks there when it is chosen
    if (state === 'taken' && !reduce) {
      swing.set(withSequence(withTiming(-2.8, { duration: 110 }), withTiming(2.3, { duration: 140 }), withTiming(-1.5, { duration: 130 }), withTiming(0.8, { duration: 120 }), withTiming(0, { duration: 120 })));
    }
  }, [state, reduce, seen, pale, swing]);
  useEffect(() => {
    if (glide && !reduce) from.set(withTiming(0, { duration: 380, easing: EASE_OUT }));
    // (only when it is first drawn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // (one that was not taken steps back: a little smaller as well as paler, so that it is not told by colour alone)
  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ translateY: from.get() }, { rotate: `${lean + swing.get()}deg` }, { scale: 1 - 0.07 * pale.get() }] }));
  // (the page's own colour laid over the wood, and not over the words: those can still be read)
  const veil = useAnimatedStyle(() => ({ opacity: c.pale * pale.get() }));
  const ink = useAnimatedStyle(() => ({ opacity: 1 - (1 - c.quiet) * pale.get() }));
  const asks = state === 'open' && !!onPress;
  const words = [label, been ? 'you went this way before' : '', said ?? ''].filter(Boolean).join(', ');
  return (
    <Animated.View style={[{ width: w, marginLeft: turn === 'right' ? 12 : turn === 'on' ? 6 : 0 }, style]}>
      <PressScale
        // (one that cannot be tapped any more is not "disabled": that would make it faint, and the one that was chosen
        // should be the brightest thing on the page)
        haptic={asks ? 'select' : null}
        accessibilityRole={asks ? 'button' : 'text'}
        accessibilityLabel={words}
        accessibilityState={asks ? undefined : { selected: state === 'mine' || state === 'taken' }}
        onPress={asks ? onPress : undefined}
        scaleTo={asks ? 0.97 : 1}
        style={[styles.board, low && styles.low, { paddingLeft: turn === 'left' ? 32 : 24, paddingRight: turn === 'right' ? 32 : 24 }]}
        onLayout={e => {
          const tall = Math.round(e.nativeEvent.layout.height);
          if (tall > 0 && Math.abs(tall - h) > 0.5) setH(tall);
        }}>
        <Wood w={w} h={h} turn={turn} c={c} lit={state === 'mine' ? game.main : undefined} />
        {state === 'passed' ? (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, veil]}>
            <Svg width={w} height={h + PEAK + 4} viewBox={`0 ${-PEAK} ${w} ${h + PEAK + 4}`} style={{ position: 'absolute', left: 0, top: -PEAK }}>
              <Path d={boardShape(w, h, turn)} fill={theme.bg} stroke={theme.bg} strokeWidth={6} strokeLinejoin="round" />
              <Path d={boardShape(w, h, turn)} fill={theme.bg} stroke={theme.bg} strokeWidth={6} strokeLinejoin="round" transform="translate(0 3)" />
            </Svg>
          </Animated.View>
        ) : null}
        <Animated.Text maxFontSizeMultiplier={1.35} style={[styles.words, { color: c.words }, ink]}>{label}</Animated.Text>
        {been ? (
          <View pointerEvents="none" style={[styles.been, turn === 'right' ? { left: 9 } : { right: 9 }]}>
            <Footprints color={c.nail} />
          </View>
        ) : null}
      </PressScale>
      {above ? <View pointerEvents="none" style={styles.above}>{above}</View> : null}
    </Animated.View>
  );
}

/** All the ways on from here. */
export function Signs({
  options,
  width,
  taken = null,
  mine = null,
  lit = true,
  been,
  shut,
  room,
  low = room,
  above,
  said,
  onChoose,
  onPlace,
  onSpot,
}: {
  options: readonly string[];
  width: number;
  /** The way that is taken, once it is. */
  taken?: number | null;
  /** In a room: my own vote. Once there is one, nothing can be tapped any more. */
  mine?: number | null;
  /** Whether my own vote is lit up. */
  lit?: boolean;
  /** The ways that were taken on earlier walks. */
  been?: readonly number[];
  /** The ones that have been tried and led back here. They stay, with your footprints on them, but cannot be tapped again. */
  shut?: readonly number[];
  /** In a room the other boards stay, with their votes, and there is space for the pals on top. */
  room?: boolean;
  /** Boards that are not quite as tall, in a room and on the smallest phones. */
  low?: boolean;
  /** In a room: who stands on each board. */
  above?: readonly React.ReactNode[];
  said?: readonly string[];
  onChoose?: (option: number) => void;
  /** How far below the first board each one is. */
  onPlace?: (option: number, y: number) => void;
  /** Where on the screen the one that was tapped is. */
  onSpot?: (y: number) => void;
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const c = signPaintFor(theme.isDark);
  const grass = paintFor(theme.isDark);
  const turns = turnsFor(options.length);
  const gap = room ? GAP_VOTES : GAP;
  const post = useSharedValue(1);
  const gone = taken !== null && !room;
  useEffect(() => {
    post.set(withTiming(gone ? 0 : 1, { duration: reduce ? 0 : 260 }));
  }, [gone, reduce, post]);
  const fade = useAnimatedStyle(() => ({ opacity: post.get() }));
  const boards = useRef<(React.ComponentRef<typeof View> | null)[]>([]);
  const choose = (option: number) => {
    if (onSpot) boards.current[option]?.measureInWindow?.((_x, y) => onSpot(y));
    onChoose?.(option);
  };
  return (
    <View style={{ width, marginTop: room ? 2 : 8, paddingTop: room ? TOP_VOTES : POST_TOP, paddingBottom: room ? 18 : 26 }}>
      <Animated.View pointerEvents="none" entering={reduce ? undefined : enterUp(0)} style={styles.postBox}>
        <Animated.View style={[styles.post, { backgroundColor: c.post }, fade]}>
          <View style={[styles.postShade, { backgroundColor: c.postDark }]} />
        </Animated.View>
        <Animated.View style={[styles.foot, fade]}>
          <Svg width={110} height={22} viewBox="0 0 110 22">
            <Path d="M6 20 C24 9 86 9 104 20 Z" fill={grass.fields[1]} />
            <Path d="M24 17l-3-8M30 16l1-11M36 16l3-7M70 16l-3-8M76 15l0-11M82 16l4-7M92 18l2-6M16 18l-2-5" stroke={grass.tuft} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
      {options.map((label, i) => (
        <Animated.View
          key={`${i}${label}`}
          entering={reduce ? undefined : enterUp(i + 1)}
          onLayout={e => onPlace?.(i, e.nativeEvent.layout.y - (room ? TOP_VOTES : POST_TOP))}
          style={i ? { marginTop: gap } : null}>
          <View
            ref={view => {
              boards.current[i] = view;
            }}
            collapsable={false}>
            <Board
              label={label}
              turn={turns[Math.min(i, turns.length - 1)]}
              width={width}
              state={taken === null ? (mine === i && lit ? 'mine' : shut?.includes(i) ? 'passed' : 'open') : taken === i ? 'taken' : room ? 'passed' : 'gone'}
              low={low}
              been={been?.includes(i) || shut?.includes(i)}
              above={above?.[i]}
              said={said?.[i] ?? (shut?.includes(i) ? 'it led back here' : undefined)}
              onPress={onChoose && taken === null && mine === null && !shut?.includes(i) ? () => choose(i) : undefined}
            />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { minHeight: 56, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  low: { minHeight: 48, paddingVertical: 11 },
  words: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23, textAlign: 'center' },
  been: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  above: { position: 'absolute', left: 30, right: 30, bottom: '100%', alignItems: 'center' },
  plate: { width: PLATE, height: PLATE, borderRadius: PLATE / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  // (the font's own numbers stand at different heights; these all stand on the line)
  digit: { fontFamily: GF.bold, fontSize: 13.5, lineHeight: 18, textAlign: 'center', fontVariant: ['lining-nums'] },
  postBox: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  post: { position: 'absolute', top: 0, bottom: 8, width: 15, borderTopLeftRadius: 6, borderTopRightRadius: 6, overflow: 'hidden' },
  postShade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 5 },
  foot: { position: 'absolute', bottom: 0 },
});
