// The lines on a floor of boards, tiles or flagstones. They are painted once, for somebody who looks straight at the
// middle, and lean as you look around, so that they always run to the same far place (camera.tsx, Lean).

import React, { memo, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import { Path } from 'react-native-svg';

import { Bit, Lean, type Camera } from './camera';
import type { Floor } from './shells';
import { STAGE, scaleAt } from './space';

const { backY, far } = STAGE;
/** The pattern comes round again after this much, so the picture only has to be as wide as the phone and not as the room. */
const REPEAT = 300;
/** The floor goes on past the last place to stand, to the foot of the picture. */
const DEEP = STAGE.h - backY;
const NEAR = scaleAt(DEEP);

/** One board in six: where its joints are. */
const JOINTS = [[96, 268], [190], [44, 228], [140, 318], [70, 250], [168]];
const ROWS = { tiles: [0, 30, 63, 99, 138, 180, 226, 276, DEEP], stone: [0, 36, 78, 126, 180, 240, 306, DEEP] };
const CUTS = { tiles: [[0, 100, 200], [50, 150, 250]], stone: [[0, 112, 196], [60, 158, 262], [22, 128, 226]] };

/** The lines, and the few boards or stones that are a little darker than the rest. */
function lines(kind: Floor['kind'], half: number) {
  const at = (x: number, z: number) => `${(x * scaleAt(z)).toFixed(1)} ${z.toFixed(1)}`;
  const slab = (x0: number, x1: number, z0: number, z1: number) => `M${at(x0, z0)}L${at(x1, z0)}L${at(x1, z1)}L${at(x0, z1)}Z`;
  const from = -Math.ceil(half / REPEAT) * REPEAT;
  let line = '';
  let dark = '';
  if (kind === 'boards') {
    const wide = REPEAT / JOINTS.length;
    for (let x = from; x < -from; x += REPEAT) {
      JOINTS.forEach((joints, i) => {
        const [l, r] = [x + i * wide, x + (i + 1) * wide];
        line += `M${at(l, 0)}L${at(l, DEEP)}`;
        for (const z of joints) line += `M${at(l, z)}L${at(r, z)}`;
        if (i === 1) dark += slab(l, r, 0, joints[0]);
        if (i === 3) dark += slab(l, r, joints[0], joints[1]);
        if (i === 4) dark += slab(l, r, joints[1], DEEP);
      });
    }
    return { line, dark };
  }
  // rows that get deeper towards you, each set off from the one behind it
  const rows = ROWS[kind];
  rows.slice(0, -1).forEach((z0, r) => {
    const z1 = rows[r + 1];
    if (r) line += `M${at(from, z0)}L${at(-from, z0)}`;
    const cuts = CUTS[kind][r % CUTS[kind].length];
    for (let x = from; x < -from; x += REPEAT) {
      cuts.forEach((c, i) => {
        line += `M${at(x + c, z0)}L${at(x + c, z1)}`;
        if ((r * 3 + i * 5) % 7 === 0) dark += slab(x + c, x + (cuts[i + 1] ?? cuts[0] + REPEAT), z0, z1);
      });
    }
  });
  return { line, dark };
}

export const FloorLines = memo(function FloorLines({ kind, color, cam, view }: Camera & { kind: Floor['kind']; color: string }) {
  const { px, top, w } = view;
  // what of the floor can be seen along the wall, and one turn of the pattern more
  const half = w / 2 / px / far + REPEAT / 2;
  const { line, dark } = useMemo(() => lines(kind, half), [kind, half]);
  // the pattern is the same every REPEAT units: lean the nearest one like it
  const near = useDerivedValue(() => cam.get() - Math.round(cam.get() / REPEAT) * REPEAT);
  const away = useDerivedValue(() => -near.get());
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -near.get() * far * px }] }));
  const wide = w / 2 / px + (REPEAT / 2) * NEAR + 4;
  const boards = kind === 'boards';
  return (
    <Animated.View pointerEvents="none" style={[styles.pin, { left: w / 2, top: top + backY * px }, slide]}>
      <Lean away={away}>
        <Bit px={px} coarse={1.5} x={-wide} y={0} w={wide * 2} h={DEEP}>
          <Path d={dark} fill={color} opacity={boards ? 0.16 : 0.22} />
          <Path d={line} stroke={color} strokeWidth={kind === 'stone' ? 2.4 : 1.7} strokeLinecap="round" fill="none" opacity={boards ? 0.85 : 0.7} />
        </Bit>
      </Lean>
    </Animated.View>
  );
});

const styles = StyleSheet.create({ pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] } });
