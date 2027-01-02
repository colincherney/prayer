// The Quests page: one place on the road. A signpost with the words of a quest on its board, the thing to do hanging
// under it, the place's own little picture, and a flower at the foot of the post for every day somebody came by.
//
// A board that nobody has chosen yet is turned a little away, along the road. Choosing it turns it to face you, and
// finishing it lights its lantern.

import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { enterFade } from '@/components/saint/motion';
import { GF } from '@/games/ui';

import { TapBoard, Wooden, type Act } from './Boards';
import { bedOf, Foot, Head, type Blossom } from './Flowers';
import { Glow, Ground } from './Land';
import { Lantern } from './Lantern';
import { FLOWERS, type Light } from './light';
import { Near, STOPS, useRoad, type StopId } from './parts';
import { PICTURES, type Kind } from './Pictures';
import { across, feetAt, throughPlace, type Side } from './road';
import { usePlace } from './usePlace';

/** How far a board is turned away before it is chosen, in degrees. */
const AWAY = 11;
/** The post: how wide it is, how far it stands in from the board's end, and how far it rises above the board. */
const POST = 13;
const POST_IN = 20;
export const POST_UP = 52;
/** How far in from the board's outer end the middle of the picture is. */
export const ASIDE = 77;

export type PlaceState = 'wait' | 'new' | 'active' | 'done';

/** The picture of a place, standing on the grass behind the board. */
export const Picture = memo(function Picture({ kind, x, y, scale, light, lit }: { kind: Kind; x: number; y: number; scale: number; light: Light; lit?: boolean }) {
  const { Art, left, right, up } = PICTURES[kind];
  const [w, h] = [left + right, up + 14];
  return (
    <Svg pointerEvents="none" width={w * scale} height={h * scale} viewBox={`${-left} ${-up} ${w} ${h}`} style={{ position: 'absolute', left: x - left * scale, top: y - up * scale }}>
      <Art c={light} lit={lit} />
    </Svg>
  );
});

/** The same, and how it changes when the quest here is done: the fire catches, the lamp is lit. */
function Scene({ done, still, fresh, ...at }: { kind: Kind; x: number; y: number; scale: number; light: Light; done: boolean; still: boolean; fresh: boolean }) {
  // (what was done before the page was opened is drawn once, as it is)
  const [before, setBefore] = useState(done);
  if (fresh ? before !== done : before && !done) setBefore(done);
  if (before) return <Picture {...at} lit />;
  return (
    <>
      <Picture {...at} />
      <Glow on={done} still={still}>
        <Picture {...at} lit />
      </Glow>
    </>
  );
}

/** The post itself, behind the board. The arm its lantern hangs from reaches in over the board. */
const Post = memo(function Post({ side, light, up }: { side: Side; light: Light; up: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: -up }]}>
      <View style={[styles.post, { backgroundColor: light.post }, side === 'left' ? { right: POST_IN } : { left: POST_IN }]}>
        <View style={[styles.postShade, { backgroundColor: light.postDark }]} />
      </View>
      <Svg width={52} height={30} viewBox="0 0 52 30" style={[styles.arm, side === 'left' ? { right: POST_IN + POST - 2 } : { left: POST_IN + POST - 2, transform: [{ scaleX: -1 }] }]}>
        <G>
          <Path d="M52 8.500H9" stroke={light.postDark} strokeWidth={6} strokeLinecap="round" />
          <Path d="M52 7.300H9" stroke={light.post} strokeWidth={4} strokeLinecap="round" />
          <Path d="M50 25C42 23 36 18 33 10" stroke={light.postDark} strokeWidth={3.600} strokeLinecap="round" fill="none" />
        </G>
      </Svg>
    </View>
  );
});

/** The next place, to know which stretch of the road the far side of this one belongs to. */
export const after = (id: StopId): StopId => STOPS[STOPS.indexOf(id) + 1] ?? 'town';

export function Place({
  id,
  kind,
  side,
  state,
  focus,
  words,
  passage,
  days = 0,
  daysWords,
  small,
  action,
  other,
  read,
  doneWords = 'Done',
  said,
}: {
  id: StopId;
  kind: Exclude<Kind, 'rest'>;
  /** Where the board stands. It alternates down the page. */
  side: Side;
  /** `wait`: the quests are still on their way, and the board is blank. */
  state: PlaceState;
  /** The thing to do here is the one that is painted. */
  focus?: boolean;
  words?: string;
  /** What to read, in a small line under the words. */
  passage?: string;
  /** Days this week, 0 to 7: that many flowers. */
  days?: number;
  daysWords?: string;
  small?: string;
  /** The thing to do. Left out once it is done: then the place has a board of its own that says so. */
  action?: Act;
  /** Another quest in this place: an arrow nailed to the post. */
  other?: Act;
  /** Takes the place of `other`: the passage, to read it again. */
  read?: Act;
  doneWords?: string;
  /** What a screen reader says for the board. Its words, and how things stand, if it is left out. */
  said?: string;
}) {
  const { frame, light, lit, walked, still, fresh } = useRoad();
  const { band, board, margin, w, art, reach } = frame;
  const feet = feetAt(frame);
  const { h, mid, onLayout } = usePlace(id, { side, guess: band + 212, through: throughPlace, feet });
  const left = side === 'left' ? margin : w - margin - board;
  const done = state === 'done';

  const turn = useSharedValue(state === 'new' ? 1 : 0);
  const turnedTo = useRef(state === 'new' ? 1 : 0);
  useEffect(() => {
    const to = state === 'new' ? 1 : 0;
    if (turnedTo.current === to) return;
    turnedTo.current = to;
    turn.set(still ? to : withSpring(to, { damping: 12, stiffness: 120, mass: 0.9 }));
  }, [state, still, turn]);
  const turned = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${(side === 'left' ? -1 : 1) * AWAY * turn.get()}deg` }] }));
  const hinge = side === 'left' ? board - POST_IN - POST / 2 : POST_IN + POST / 2;

  const field = STOPS.indexOf(id);
  const stands = said ?? [words, passage, done ? 'Done' : state === 'active' ? 'You chose this one' : ''].filter(Boolean).join('. ');
  const second = read ?? other;
  const blossom: Blossom | undefined = kind in FLOWERS ? (kind as Blossom) : undefined;
  const bed = bedOf(days);
  return (
    <View style={{ width: w, paddingTop: band, paddingBottom: 19 }} onLayout={onLayout}>
      <Near id={id}>
        <Ground id={id} frame={frame} light={light} h={h} mid={mid} feet={feet} side={side} field={field} lit={[walked(id), walked(after(id))]} still={still} fresh={fresh} />
        <Scene kind={kind} x={side === 'left' ? margin + ASIDE * art : w - margin - ASIDE * art} y={band - 6} scale={art} light={light} done={done} still={still} fresh={fresh} />
      </Near>
      <View style={{ marginLeft: left, width: board }}>
        <Post side={side} light={light} up={POST_UP} />
        <Lantern x={side === 'left' ? board - POST_IN - POST - 38 : POST_IN + POST + 38} y={-POST_UP + 14} lit={lit.has(id)} light={light} still={still} />
        {/* (in a view of its own: on an iPhone something turned in depth cuts through whatever lies beside it, and the post does) */}
        <View collapsable={false}>
          <Animated.View style={[{ transformOrigin: [hinge, 40, 0] }, turned]}>
            <Wooden light={light} nails={[side === 'left' ? -(POST_IN + POST / 2) : POST_IN + POST / 2]} guess={{ w: board, h: 78 }} style={styles.board}>
              <View accessible accessibilityRole="text" accessibilityLabel={stands}>
                <Text maxFontSizeMultiplier={1.5} lineBreakStrategyIOS="push-out" textBreakStrategy="balanced" style={[styles.words, { color: light.words }]}>{words ?? ' '}</Text>
                {passage ? <Text maxFontSizeMultiplier={1.5} style={[styles.passage, { color: light.words }]}>{passage}</Text> : null}
              </View>
            </Wooden>
          </Animated.View>
        </View>
        {state === 'wait' ? (
          <View style={{ height: 56 }} />
        ) : (
          <View style={[styles.hung, side === 'left' ? { flexDirection: 'row', marginLeft: 4, marginRight: -reach } : { flexDirection: 'row-reverse', marginRight: 4, marginLeft: -reach }]}>
            {done ? (
              <Animated.View key="done" entering={still ? undefined : enterFade(220).delay(300)} style={styles.done}>
                <Rope light={light} />
                <Wooden light={light} guess={{ w: 160, h: 46 }} style={styles.doneBoard}>
                  {blossom ? (
                    <View>
                      <Svg width={19} height={19} viewBox="-9.5 -9.5 19 19">
                        <Head kind={blossom} />
                      </Svg>
                    </View>
                  ) : null}
                  <Text accessibilityElementsHidden importantForAccessibility="no" maxFontSizeMultiplier={1.4} style={[styles.doneWords, { color: light.words }]}>{doneWords}</Text>
                </Wooden>
              </Animated.View>
            ) : action ? (
              <Animated.View key={action.label} entering={still ? undefined : enterFade(180)} style={[styles.main, { maxWidth: board - POST_IN - POST - 12 }]}>
                <Rope light={light} />
                <TapBoard light={light} act={action} painted={focus || state === 'active'} />
              </Animated.View>
            ) : null}
            {second ? (
              // (if the words are so large that it has to hang under the other one, it is still nailed to the post)
              <Animated.View key={second.label} entering={still ? undefined : enterFade(180)} style={side === 'left' ? { marginLeft: 'auto' } : { marginRight: 'auto' }}>
                <TapBoard light={light} act={second} cut={across(side)} small nails={[side === 'left' ? -(POST_IN + POST / 2 + reach) : POST_IN + POST / 2 + reach]} />
              </Animated.View>
            ) : null}
          </View>
        )}
        <View style={[styles.foot, side === 'left' ? { paddingRight: POST_IN + POST / 2 + bed, paddingLeft: 6 } : { paddingLeft: POST_IN + POST / 2 + bed, paddingRight: 6 }]}>
          <Foot key={state === 'wait' ? 'wait' : 'here'} kind={blossom} days={days} light={light} reduce={still} at={hinge} road={across(side)} />
          {daysWords ? <Text maxFontSizeMultiplier={1.5} style={[styles.days, { color: light.ink }]}>{daysWords}</Text> : null}
          {small ? <Text maxFontSizeMultiplier={1.5} style={[styles.small, { color: light.inkSoft }]}>{small}</Text> : null}
        </View>
      </View>
    </View>
  );
}

/** The two short ropes a small board hangs from. */
function Rope({ light }: { light: Light }) {
  return (
    <View pointerEvents="none" style={styles.ropes}>
      <View style={[styles.rope, { backgroundColor: light.woodDarker }]} />
      <View style={[styles.rope, { backgroundColor: light.woodDarker }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  post: { position: 'absolute', top: 0, bottom: 0, width: POST, borderTopLeftRadius: 5, borderTopRightRadius: 5, overflow: 'hidden' },
  postShade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 4.5 },
  arm: { position: 'absolute', top: 2 },
  board: { minHeight: 60, paddingHorizontal: 18, paddingTop: 13, paddingBottom: 15, justifyContent: 'center' },
  words: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23, textAlign: 'center' },
  passage: { fontFamily: GF.medium, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 3 },
  hung: { flexWrap: 'wrap', alignItems: 'flex-start', gap: 8, marginTop: 10 },
  main: { flexGrow: 1 },
  done: { minWidth: 108 },
  doneBoard: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12 },
  doneWords: { fontFamily: GF.bold, fontSize: 16, lineHeight: 22 },
  ropes: { position: 'absolute', left: 27, right: 27, top: -14, height: 20, flexDirection: 'row', justifyContent: 'space-between' },
  rope: { width: 2.5, height: 20, borderRadius: 1 },
  foot: { marginTop: 11, minHeight: 40, justifyContent: 'center' },
  days: { fontFamily: GF.semi, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: GF.medium, fontSize: 13, lineHeight: 18 },
});
