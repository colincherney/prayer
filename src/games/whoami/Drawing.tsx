// Turns a list of shapes (drawing.ts) into a picture.

import React, { memo } from 'react';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import { BOARD, person, type Shape } from './drawing';
import { lookOf } from './looks';

/** How wide somebody is when they are `height` high. */
export const widthOf = (height: number): number => (height * BOARD.w) / BOARD.h;

const draw = (shapes: readonly Shape[]): React.ReactNode =>
  shapes.map((s, i) =>
    s.kind === 'group' ? (
      <G key={i} transform={`translate(${s.x} ${s.y}) scale(${s.scale})`}>{draw(s.shapes)}</G>
    ) : s.kind === 'oval' ? (
      <Ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={s.fill} opacity={s.o ?? 1} />
    ) : (
      <Path key={i} d={s.d} fill={s.fill ?? 'none'} stroke={s.stroke ?? 'none'} strokeWidth={s.width ?? 0} strokeLinecap="round" strokeLinejoin="round" opacity={s.o ?? 1} />
    ),
  );

export const Drawing = memo(function Drawing({ shapes, height }: { shapes: readonly Shape[]; height: number }) {
  return (
    <Svg width={widthOf(height)} height={height} viewBox={`0 0 ${BOARD.w} ${BOARD.h}`}>
      {draw(shapes)}
    </Svg>
  );
});

/** Somebody you have met, standing by themselves. */
export const Somebody = memo(function Somebody({ name, height }: { name: string; height: number }) {
  return <Drawing shapes={person(lookOf(name))} height={height} />;
});
