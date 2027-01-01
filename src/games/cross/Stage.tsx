// The room between the top of the page and the clue, with the board in the middle of it. Once the puzzle is finished the
// board draws back to one side, small, like a picture of itself. Your pal comes and stands next to it, and what there is
// to read comes underneath (`children`).

import React, { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { petFeetOffset } from '@/components/pets/ScreenPet';
import { EASE_IN_OUT, EASE_OUT, SPRING_LAND } from '@/components/saint/motion';

import { Pal } from '../ui';
import { type Beat, Board, boardSize, fitBoard } from './Board';
import { cluesOf, type Play } from './play';
import type { Tones } from './tones';

/** Space at the sides of the board while it is being played. */
const SIDE = 8;
/** How long the board takes to its place on the finished page. Your pal is on its way down when it gets there. */
const MOVE_MS = 460;
const DROP_MS = 260;

type Room = { width: number; height: number };
type Props = {
  play: Play;
  small: boolean;
  beats: Readonly<Record<number, Beat>>;
  /** See Board. */
  pause: number;
  tones: Tones;
  /** Finished, and the cheering is over. */
  resting: boolean;
  /** It was finished just now, and not some other time. */
  cheer: boolean;
  onTap: (at: number) => void;
  children: React.ReactNode;
};

/** Your pal, coming to stand beside a puzzle that was finished just now: it jumps down to its place. */
function Landing({ size, cheer, hearts }: { size: number; cheer: boolean; /** Where no pal was there for the last letter, the hearts come now. */ hearts: boolean }) {
  const jumps = !useReducedMotion() && cheer;
  const [landed, setLanded] = useState(0);
  const y = useSharedValue(jumps ? -56 : 0);
  const seen = useSharedValue(jumps ? 0 : 1);
  useEffect(() => {
    if (!jumps) return;
    y.set(withDelay(DROP_MS, withSpring(0, SPRING_LAND)));
    seen.set(withDelay(DROP_MS, withTiming(1, { duration: 90 })));
  }, [jumps, y, seen]);
  useEffect(() => {
    if (!cheer || !hearts) return;
    const t = setTimeout(() => setLanded(1), jumps ? DROP_MS + 160 : 0);
    return () => clearTimeout(t);
  }, [cheer, hearts, jumps]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View style={style}>
      <Pal size={size} cheer={landed} />
    </Animated.View>
  );
}

export function Stage(props: Props) {
  const { resting } = props;
  const [room, setRoom] = useState<Room | null>(null);
  return (
    <View
      style={{ flex: 1 }}
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout;
        // (once it is finished the room is taller, and the board stays as it was, unless the iPad is turned)
        setRoom(had => (had && had.width === width && (resting || had.height === height) ? had : { width, height }));
      }}>
      {/* not before the room is known: everything in it starts from where it stands */}
      {room ? <Laid {...props} room={room} /> : null}
    </View>
  );
}

function Laid({ play, small, beats, pause, tones, resting, cheer, onTap, children, room: { width, height } }: Props & { room: Room }) {
  const reduce = useReducedMotion();
  const screen = useWindowDimensions().height;
  const t = useSharedValue(resting ? 1 : 0);
  useEffect(() => {
    t.set(reduce || !resting ? (resting ? 1 : 0) : withTiming(1, { duration: MOVE_MS, easing: EASE_IN_OUT }));
  }, [resting, reduce, t]);

  // a board that has just been laid fades in, a touch smaller than it is
  const come = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    come.set(reduce ? 1 : withTiming(1, { duration: 280, easing: EASE_OUT }));
  }, [reduce, come]);
  const coming = useAnimatedStyle(() => ({ opacity: come.get(), transform: [{ scale: 0.96 + 0.04 * come.get() }] }));

  const rows = play.cross.rows.length;
  const cols = play.cross.rows[0].length;
  const fit = fitBoard(width - SIDE * 2, height - 8, rows, cols);
  const board = boardSize(fit, rows, cols);
  // where it is while it is played, and where it goes afterwards
  const pal = small ? 76 : 96;
  const gap = 12;
  const k = Math.max(0.2, Math.min(1, (width - 40 - pal - gap) / board.width, (small ? 152 : Math.max(176, screen * 0.21)) / board.height));
  const fromX = (width - board.width) / 2;
  const fromY = (height - board.height) / 2;
  const toX = (width - board.width * k - gap - pal) / 2;
  const toY = small ? 6 : 14;
  const after = toY + board.height * k + 8;

  const area = useAnimatedStyle(() => ({ height: height + (after - height) * t.get() }));
  const move = useAnimatedStyle(() => ({
    transform: [{ translateX: fromX + (toX - fromX) * t.get() }, { translateY: fromY + (toY - fromY) * t.get() }, { scale: 1 + (k - 1) * t.get() }],
  }));
  return (
    <ScrollView scrollEnabled={resting} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: resting ? 16 : 0 }}>
      <Animated.View style={area}>
        <Animated.View
          // a finished one is a picture, and not fifty squares to step through on the way to the words
          accessible={resting}
          accessibilityRole={resting ? 'image' : undefined}
          accessibilityLabel={resting ? `The finished crossword, ${cluesOf(play.cross).length} words` : undefined}
          style={[{ position: 'absolute', left: 0, top: 0, transformOrigin: '0% 0%' }, move]}>
          <Animated.View style={coming}>
            <Board play={play} fit={fit} beats={beats} pause={pause} tones={tones} onTap={resting || cheer ? undefined : onTap} />
          </Animated.View>
        </Animated.View>
        {resting ? (
          <View style={{ position: 'absolute', left: toX + board.width * k + gap, top: toY + board.height * k - petFeetOffset(pal), width: pal }}>
            <Landing size={pal} cheer={cheer} hearts={small} />
          </View>
        ) : null}
      </Animated.View>
      {resting ? children : null}
    </ScrollView>
  );
}
