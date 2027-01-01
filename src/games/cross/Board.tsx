// The squares of a crossword, as little tiles of paper lying on the page. There are no black squares: where there is no
// letter there is only the page. A tile that belongs to a finished word settles: it sinks into the page, and its ink
// turns green.
//
// A letter typed draws two tiles again and leaves the rest alone (Tile is memoised, and everything it is given is a
// plain value or stays the same object).

import React, { memo, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { EASE_OUT, SPRING_LAND, SPRING_SNAP } from '@/components/saint/motion';

import { shakeHead } from '../motion';
import { GF } from '../ui';
import { cluesOf, currentClue, type Play, settledSquares } from './play';
import type { Tones } from './tones';

/** How big things are: from one tile to the next, a tile, and how much of its thickness shows. */
export type Fit = { pitch: number; tile: number; edge: number };
/** The biggest tiles that fit the room there is. */
export function fitBoard(width: number, height: number, rows: number, cols: number): Fit {
  const pitch = Math.max(16, Math.floor(Math.min(width / cols, height / rows, 52) * 2) / 2);
  const gap = pitch < 36 ? 2 : 3;
  return { pitch, tile: pitch - gap, edge: pitch < 36 ? 2 : 3 };
}
/** How big the whole board is. */
export const boardSize = (fit: Fit, rows: number, cols: number) => ({ width: cols * fit.pitch - (fit.pitch - fit.tile), height: rows * fit.pitch - (fit.pitch - fit.tile) });

/**
 * A tile that gives a little jump, or (`no`) shakes its head along with the rest of a word that is not right. `id` is
 * new for each one, `wait` is how long it holds still first.
 */
export type Beat = { id: number; wait: number; no?: boolean };

type TileProps = {
  at: number;
  x: number;
  y: number;
  tile: number;
  edge: number;
  letter: string;
  n: number | undefined;
  look: 'plain' | 'word' | 'here';
  settled: boolean;
  wrong: boolean;
  shown: boolean;
  beat: Beat | undefined;
  tones: Tones;
  /** "Row 2, column 3". */
  place: string;
  onTap: ((at: number) => void) | undefined;
};

const Tile = memo(function Tile({ at, x, y, tile, edge, letter, n, look, settled, wrong, shown, beat, tones, place, onTap }: TileProps) {
  const reduce = useReducedMotion();
  const flat = useSharedValue(settled ? 1 : 0); // 1: sunk into the page
  const lift = useSharedValue(0);
  const sway = useSharedValue(0);
  const stamp = useSharedValue(0); // the letter landing on the paper
  const before = useRef({ letter, beat: beat?.id });

  useEffect(() => {
    const was = before.current;
    const wait = beat && beat.id !== was.beat && !reduce ? beat.wait : 0;
    before.current = { letter, beat: beat?.id };
    if (reduce) {
      flat.set(settled ? 1 : 0);
      return;
    }
    if (letter !== was.letter && letter !== ' ') {
      stamp.set(1);
      stamp.set(withTiming(0, { duration: 150, easing: EASE_OUT }));
    }
    if (beat && beat.id !== was.beat) {
      if (beat.no) sway.set(shakeHead(Math.min(6, tile * 0.16)));
      else lift.set(withDelay(wait, withSequence(withTiming(1, { duration: 130, easing: EASE_OUT }), withSpring(0, SPRING_LAND))));
    }
    flat.set(withDelay(wait + (settled ? 110 : 0), withTiming(settled ? 1 : 0, { duration: 170 })));
  }, [letter, settled, beat, reduce, tile, flat, lift, sway, stamp]);

  const ground = look === 'here' ? tones.here : look === 'word' ? tones.wash : tones.paper;
  const sunk = look === 'plain' ? tones.settled : ground;
  const ink = look === 'here' ? tones.letter : tones.settledLetter;
  const jump = tile * 0.2;
  const face = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(flat.get(), [0, 1], [ground, sunk]),
    transform: [{ translateX: sway.get() }, { translateY: edge * flat.get() - jump * lift.get() }],
  }));
  const print = useAnimatedStyle(() => ({
    color: interpolateColor(flat.get(), [0, 1], [tones.letter, ink]),
    opacity: 1 - 0.5 * stamp.get(),
    transform: [{ scale: 1 + 0.4 * stamp.get() }],
  }));

  const radius = Math.round(tile * 0.2);
  // on a small tile the number moves up and the letter down, so that "10" and a wide letter do not touch
  const tight = tile < 34;
  return (
    <Pressable
      disabled={!onTap}
      hitSlop={2} // (the gaps between the tiles belong to one or the other)
      onPress={onTap ? () => onTap(at) : undefined}
      accessibilityRole="button"
      accessibilityLabel={`${n ? `${n}. ` : ''}${place}, ${letter === ' ' ? 'empty' : letter}${wrong ? ', not right' : shown ? ', shown' : ''}`}
      accessibilityState={{ selected: look === 'here' }}
      style={{ position: 'absolute', left: x, top: y, width: tile, height: tile }}>
      <View style={[StyleSheet.absoluteFill, { top: edge + 2, borderRadius: radius, backgroundColor: tones.edge }]} />
      <Animated.View style={[{ width: tile, height: tile - edge, borderRadius: radius, alignItems: 'center', justifyContent: 'center' }, face]}>
        {letter === ' ' ? null : (
          <Animated.Text allowFontScaling={false} style={[styles.letter, { fontSize: tile * 0.56, marginTop: tile * (tight ? 0.11 : 0.07) }, print]}>{letter}</Animated.Text>
        )}
        {n ? (
          <Text allowFontScaling={false} style={[styles.number, { fontSize: Math.max(8, tile * 0.25), left: tile * 0.1, top: tight ? -1 : 0, color: tones.number }]}>{n}</Text>
        ) : null}
        {wrong ? <View style={[styles.strike, { width: tile * 1.05, backgroundColor: tones.wrong }]} /> : null}
        {shown ? <View style={[styles.dot, { backgroundColor: tones.number }]} /> : null}
      </Animated.View>
    </Pressable>
  );
});

/** Further than this many tiles away the ring does not travel: it would fly over half the letters. It simply turns up. */
const FAR = 2.6;

/** The line round the square being written in. It glides to the next one when that is near. */
function Ring({ x, y, tile, sunk, wait, tones }: { x: number; y: number; tile: number; /** How far down the tile has settled. */ sunk: number; wait: number; tones: Tones }) {
  const reduce = useReducedMotion();
  const down = y + sunk;
  const left = useSharedValue(x);
  const top = useSharedValue(down);
  const come = useSharedValue(1);
  const was = useRef({ x, down });
  useEffect(() => {
    const from = was.current;
    was.current = { x, down };
    const far = Math.hypot(x - from.x, down - from.down) > tile * FAR;
    if (reduce || far) {
      left.set(x);
      top.set(down);
      if (!reduce) {
        come.set(0);
        come.set(withDelay(wait, withTiming(1, { duration: 200, easing: EASE_OUT })));
      }
      return;
    }
    left.set(withSpring(x, SPRING_SNAP));
    top.set(withSpring(down, SPRING_SNAP));
    // (`wait` comes with the move it is for, and a change of it alone moves nothing)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, down, tile, reduce, left, top, come]);
  const style = useAnimatedStyle(() => ({
    opacity: come.get(),
    transform: [{ translateX: left.get() }, { translateY: top.get() }, { scale: 1.35 - 0.35 * come.get() }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: -2, top: -2, width: tile + 4, height: tile + 4 - sunk, borderRadius: Math.round(tile * 0.2) + 2, borderWidth: 2, borderColor: tones.ring }, style]}
    />
  );
}

export function Board({
  play,
  fit,
  beats,
  pause,
  tones,
  onTap,
}: {
  play: Play;
  fit: Fit;
  /** The tiles that are to jump, by their square. */
  beats: Readonly<Record<number, Beat>>;
  /** How long the ring holds back before it turns up somewhere else: a word that was just finished has its moment first. */
  pause: number;
  tones: Tones;
  /** Left out: a finished puzzle, to look at only. It must stay the same function, or every tile is drawn again. */
  onTap?: (at: number) => void;
}) {
  const { cross, letters, at: here } = play;
  const cols = cross.rows[0].length;
  const numbers: Record<number, number> = {};
  for (const clue of cluesOf(cross)) numbers[clue.squares[0]] = clue.n;
  const settled = settledSquares(play);
  const word = onTap ? currentClue(play).squares : [];
  const { pitch, tile, edge } = fit;
  return (
    <View style={boardSize(fit, cross.rows.length, cols)}>
      {[...letters].map((letter, at) => {
        if (letter === '.') return null;
        const r = Math.floor(at / cols);
        const c = at % cols;
        return (
          <Tile
            key={at}
            at={at}
            x={c * pitch}
            y={r * pitch}
            tile={tile}
            edge={edge}
            letter={letter}
            n={numbers[at]}
            look={onTap && at === here ? 'here' : word.includes(at) ? 'word' : 'plain'}
            settled={settled.has(at)}
            wrong={play.wrong.includes(at)}
            shown={play.shown.includes(at)}
            beat={beats[at]}
            tones={tones}
            place={`Row ${r + 1}, column ${c + 1}`}
            onTap={onTap}
          />
        );
      })}
      {onTap ? <Ring x={(here % cols) * pitch} y={Math.floor(here / cols) * pitch} tile={tile} sunk={settled.has(here) ? edge : 0} wait={pause} tones={tones} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  letter: { fontFamily: GF.bold, textAlign: 'center' },
  number: { position: 'absolute', fontFamily: GF.semi },
  strike: { position: 'absolute', height: 2, borderRadius: 1, transform: [{ rotate: '-45deg' }] },
  dot: { position: 'absolute', right: 4, top: 4, width: 4, height: 4, borderRadius: 2 },
});
