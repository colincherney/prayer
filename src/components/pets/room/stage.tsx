// The stage of the room: the back wall, the floor, the two side walls, the beam, and outside the same place without
// walls, as an open pergola. What is to be seen through the window and all round outside is painted in outside.tsx.
//
// Big flat things are plain coloured views, which cost no memory. Only what has a drawn line in it is a picture, cut as
// small as it can be. Nothing here moves by itself: looking around slides finished pictures (camera.tsx).
//
// Order, back to front: StageBack, [wall things], StageFloor, [pools of light, rugs, everything standing], StageBeam in
// its place among them (z 140), [evening and lights], StageFront.

import React, { memo } from 'react';
import { StyleSheet, View as Box } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Path, Rect } from 'react-native-svg';

import { stream } from '@/games/day';

import type { Lighting, SceneId } from '../nookData';
import { Bit, Slab, Slide, type Camera } from './camera';
import { FloorLines } from './floor';
import { Edge, Ground, Outside, Vine } from './outside';
import { WOOD } from './paint';
import { hourIn, placeOf, wallsUp, type Wall } from './shells';
import { STAGE, scaleAt } from './space';
import { inRoom } from './tone';

export type StageProps = Camera & {
  scene: SceneId;
  /** Inside, with the walls up, or outside. */
  walls: boolean;
  lighting: Lighting;
};

const { backY, far, h: FOOT } = STAGE;
/** Half the back wall, as wide as it is drawn. */
const HALF = (STAGE.w / 2) * far;
const BEAM = scaleAt(STAGE.beamZ);
/** The beam: from here to STAGE.beamY. Above it is the dark under the roof. */
const BEAM_TOP = STAGE.beamY - 34;
/** How big things are where the floor runs out of the picture. */
const NEAR = scaleAt(FOOT - backY);

/** The paint of a place at an hour, mixed once. */
function mixed<T>(pick: (place: ReturnType<typeof placeOf>, hour: Lighting) => T) {
  const known = new Map<string, T>();
  return (scene: SceneId, hour: Lighting): T => {
    const key = `${scene} ${hour}`;
    if (!known.has(key)) known.set(key, pick(placeOf(scene), hour));
    return known.get(key)!;
  };
}
// (a place where it is always night has its evening walls painted already)
const wallAt = mixed((p, hour) => (p.hour === 'night' ? p.wall : inRoom(p.wall, hour, 'wall')));
const floorAt = mixed((p, hour) => inRoom(p.floor, hour));
const beamAt = mixed((p, hour) => inRoom(WOOD[p.beam], hour));

/* ------------------------------ the back wall ------------------------------ */

export const StageBack = memo(function StageBack({ scene, walls, lighting, cam, view }: StageProps) {
  if (!wallsUp(scene, walls)) {
    return (
      <>
        <Outside scene={scene} lighting={lighting} cam={cam} view={view} />
        <Rail scene={scene} hour={hourIn(scene, lighting)} cam={cam} view={view} />
      </>
    );
  }
  const wall = wallAt(scene, hourIn(scene, lighting));
  const { px, top, w } = view;
  return (
    <>
      <Box pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: wall.face }]} />
      <Slide f={far} cam={cam} view={view}>
        <WallFace wall={wall} px={px} />
      </Slide>
      {/* the dark under the roof, above the beam */}
      <Box pointerEvents="none" style={[styles.at, { left: 0, top: 0, width: w, height: top + (BEAM_TOP + 8) * px, backgroundColor: wall.shade }]} />
    </>
  );
});

/** What is painted on the wall itself. In units of the stage, the middle of the room at 0. */
const WallFace = memo(function WallFace({ wall, px }: { wall: Wall; px: number }) {
  const rail = backY - 122 * far;
  const skirt = backY - 17 * far;
  return (
    <>
      {wall.kind === 'stone' ? <Stones wall={wall} px={px} /> : null}
      {wall.kind === 'logs' ? <Logs wall={wall} px={px} /> : null}
      {wall.kind === 'boards' ? <WallBoards wall={wall} px={px} /> : null}
      {wall.kind === 'plaster' ? <Plaster wall={wall} px={px} /> : null}
      {wall.low ? (
        <>
          <Slab px={px} x={-HALF} y={rail} w={HALF * 2} h={backY - rail + 1} color={wall.low} />
          {PANELS.map(x => <Slab key={x} px={px} x={x - 0.8} y={rail + 6} w={1.6} h={skirt - rail - 8} color={wall.lowLine ?? wall.shade} r={0.8} />)}
          <Slab px={px} x={-HALF} y={rail - 1} w={HALF * 2} h={5.5} color={wall.trim} />
          <Slab px={px} x={-HALF} y={rail + 4} w={HALF * 2} h={1.6} color={wall.lowLine ?? wall.shade} o={0.7} />
        </>
      ) : null}
      {wall.kind === 'logs' ? null : (
        <>
          <Slab px={px} x={-HALF} y={skirt} w={HALF * 2} h={backY - skirt + 1} color={wall.trim} />
          <Slab px={px} x={-HALF} y={skirt - 1.4} w={HALF * 2} h={1.4} color={wall.lowLine ?? wall.shade} o={0.7} />
        </>
      )}
    </>
  );
});

const PANELS = Array.from({ length: 21 }, (_, i) => Math.round((-HALF + (i + 0.5) * ((HALF * 2) / 21)) * 10) / 10);

/** Where the trowel went over it once more: a few pale strokes, and that is all. */
const TROWEL = [[-262, 226, 1], [-150, 372, 0], [-62, 168, 0], [30, 398, 1], [226, 404, 0], [270, 214, 1]] as const;
function Plaster({ wall, px }: { wall: Wall; px: number }) {
  return TROWEL.map(([x, y, long]) => (
    <Bit key={x} px={px} x={x - 30} y={y - 12} w={60} h={24}>
      <Path
        d={long ? `M${x - 24} ${y}q20 -8 42 -5M${x - 10} ${y + 7}q14 -4 32 -2` : `M${x - 18} ${y + 2}q16 -6 34 -3`}
        stroke={wall.light} strokeWidth={3.4} strokeLinecap="round" fill="none" />
    </Bit>
  ));
}

/** Stones here and there, where the plaster is thin: never a whole wall of lines. */
const STONES = (() => {
  const next = stream(7);
  return [[-300, 150], [-196, 262], [-104, 142], [-18, 330], [84, 160], [176, 288], [262, 176], [296, 352], [-286, 388]].map(([x, y]) => {
    const rows = [0, 1, 2].map(r => {
      let at = (next() - 0.5) * 26;
      return Array.from({ length: 2 + Math.round(next()) }, () => {
        const w = 22 + next() * 16;
        const stone = { x: at, y: r * 17, w, tone: next() };
        at += w + 2.5;
        return stone;
      });
    });
    return { x, y, rows: rows.flat() };
  });
})();
function Stones({ wall, px }: { wall: Wall; px: number }) {
  return STONES.map(({ x, y, rows }) => (
    <Bit key={x} px={px} x={x - 14} y={y} w={140} h={51}>
      {rows.map((s, i) => <Rect key={i} x={x + s.x} y={y + s.y} width={s.w} height={14.5} rx={4.5} fill={s.tone > 0.45 ? wall.light : wall.shade} opacity={s.tone > 0.45 ? 0.9 : 0.42} />)}
    </Bit>
  ));
}

/** One log on the other: each has the light along its top and its own shadow under it. */
const LOG = 33;
function Logs({ wall, px }: { wall: Wall; px: number }) {
  return Array.from({ length: 13 }, (_, i) => {
    const y = backY - LOG * (i + 1);
    return (
      <React.Fragment key={i}>
        <Slab px={px} x={-HALF} y={y + 3} w={HALF * 2} h={6} color={wall.light} r={3} />
        <Slab px={px} x={-HALF} y={y + LOG - 9} w={HALF * 2} h={7} color={wall.shade} o={0.55} />
        <Slab px={px} x={-HALF} y={y + LOG - 2.5} w={HALF * 2} h={2.5} color={wall.trim} />
      </React.Fragment>
    );
  });
}

/** Wide boards, one over the other, with a line of shadow under each. */
function WallBoards({ wall, px }: { wall: Wall; px: number }) {
  return Array.from({ length: 11 }, (_, i) => (
    <React.Fragment key={i}>
      <Slab px={px} x={-HALF} y={94 + i * 37} w={HALF * 2} h={2} color={wall.shade} />
      <Slab px={px} x={-HALF} y={96 + i * 37} w={HALF * 2} h={3.5} color={wall.light} />
    </React.Fragment>
  ));
}

/* ------------------------------ the floor ------------------------------ */

export const StageFloor = memo(function StageFloor({ scene, walls, lighting, cam, view }: StageProps) {
  const up = wallsUp(scene, walls);
  const { px, top, w, h } = view;
  if (!up) return <Ground scene={scene} lighting={lighting} cam={cam} view={view} />;
  const hour = hourIn(scene, lighting);
  const [floor, wall] = [floorAt(scene, hour), wallAt(scene, hour)];
  const y = top + backY * px;
  return (
    <>
      <Box pointerEvents="none" style={[styles.at, { left: 0, top: y, width: w, height: h - y, backgroundColor: floor.face }]} />
      {/* the floor is darkest where it goes under the wall */}
      <Box pointerEvents="none" style={[styles.at, { left: 0, top: y, width: w, height: 13 * px, backgroundColor: floor.far }]} />
      <FloorLines kind={floor.kind} color={floor.line} cam={cam} view={view} />
      <SideWall wall={wall} left cam={cam} view={view} />
      <SideWall wall={wall} cam={cam} view={view} />
    </>
  );
});

/* ------------------------------ the side walls ------------------------------ */

/** They are painted once, as seen from this far away, and then drawn wider or narrower as you come nearer or go. */
const SEEN_FROM = 250;

const SideWall = memo(function SideWall({ wall, left, cam, view }: Camera & { wall: Wall; left?: boolean }) {
  const { px, top, w } = view;
  const style = useAnimatedStyle(() => {
    const away = left ? STAGE.w / 2 + cam.get() : STAGE.w / 2 - cam.get();
    return { transform: [{ scaleX: ((left ? -1 : 1) * Math.max(0, away)) / SEEN_FROM }] };
  });
  const a = SEEN_FROM * far;
  const b = SEEN_FROM * NEAR;
  // a line along the wall, this high above the floor
  const at = (high: number): [number, number] => [backY - high * far, FOOT - high * NEAR];
  const band = (low: number, high: number) => {
    const [l0, l1] = at(low);
    const [h0, h1] = at(high);
    return `M${a} ${h0}L${b + 1} ${h1}V${l1}L${a} ${l0}Z`;
  };
  const face = left ? wall.shade : wall.light;
  const up = at(132)[0] - 4;
  return (
    <Animated.View pointerEvents="none" style={[styles.pin, { left: w / 2, top }, style]}>
      <Slab px={px} x={a} y={-80} w={b - a + 60} h={up + 82} color={face} />
      <Bit px={px} x={a} y={up} w={b - a + 1} h={FOOT - up}>
        <Path d={`M${a} ${up}H${b + 1}V${FOOT}L${a} ${backY}Z`} fill={face} />
        {left ? null : <Path d={`M${a} ${up}H${b + 1}V${FOOT}L${a} ${backY}Z`} fill={wall.shade} opacity={0.34} />}
        {wall.low ? (
          <>
            <Path d={band(0, 122)} fill={wall.low} />
            {left ? <Path d={band(0, 122)} fill={wall.lowLine ?? wall.shade} opacity={0.4} /> : null}
            <Path d={band(114, 124)} fill={wall.trim} />
          </>
        ) : null}
        {wall.kind === 'logs' ? [1, 2, 3].map(i => <Path key={i} d={band(i * 50 - 3, i * 50 + 1)} fill={wall.trim} opacity={0.8} />) : <Path d={band(0, 17)} fill={wall.trim} />}
      </Bit>
      {left ? null : <Slab px={px} x={a} y={-80} w={b - a + 60} h={up + 80} color={wall.shade} o={0.34} />}
    </Animated.View>
  );
});

/* ------------------------------ the beam, and the pergola outside ------------------------------ */

/** The grain: from, to, how far down the beam. */
const GRAIN = [[-384, -322, 14], [-300, -268, 20], [-206, -120, 13], [-92, -58, 19], [22, 74, 14], [118, 196, 20], [226, 262, 13], [306, 378, 18]];
const KNOTS = [[-244, 17], [92, 16], [286, 19]];

export const StageBeam = memo(function StageBeam({ scene, walls, lighting, cam, view }: StageProps) {
  const { px } = view;
  const c = beamAt(scene, hourIn(scene, lighting));
  const half = (STAGE.w / 2) * BEAM;
  const up = wallsUp(scene, walls);
  return (
    <Slide f={BEAM} cam={cam} view={view}>
      {/* the posts at its two ends, or the brackets that hold it to the walls */}
      {[-1, 1].map(side => (
        <Bit key={side} px={px} x={side < 0 ? -half : half - 46} y={STAGE.beamY - 2} w={46} h={50}>
          <Path d={side < 0 ? `M${-half} ${STAGE.beamY - 2}H${-half + 44}Q${-half + 12} ${STAGE.beamY + 8} ${-half} ${STAGE.beamY + 46}Z` : `M${half} ${STAGE.beamY - 2}H${half - 44}Q${half - 12} ${STAGE.beamY + 8} ${half} ${STAGE.beamY + 46}Z`} fill={c.low} />
        </Bit>
      ))}
      <Slab px={px} x={-half} y={BEAM_TOP} w={half * 2} h={34} color={c.face} />
      <Slab px={px} x={-half} y={BEAM_TOP} w={half * 2} h={8} color={c.top} />
      <Slab px={px} x={-half} y={STAGE.beamY - 6} w={half * 2} h={6} color={c.low} />
      {GRAIN.map(([a, b, y]) => <Slab key={a} px={px} x={a} y={BEAM_TOP + y} w={b - a} h={1.5} r={0.75} color={c.line} />)}
      {KNOTS.map(([x, y]) => <Slab key={x} px={px} x={x} y={BEAM_TOP + y - 2} w={9} h={5} r={2.5} color={c.line} />)}
      {up ? null : <Vine px={px} half={half} scene={scene} lighting={lighting} />}
    </Slide>
  );
});

/** Outside, along the back: four posts and a rail, so that whatever hangs on a wall has something to hang from. */
function Rail({ scene, hour, cam, view }: Camera & { scene: SceneId; hour: Lighting }) {
  const { px } = view;
  const c = beamAt(scene, hour);
  const y = backY - STAGE.wallH * far;
  return (
    <Slide f={far} cam={cam} view={view}>
      {/* the inner two stand where they frame the view when you look straight ahead */}
      {[-HALF + 8, -178, 178, HALF - 8].map(x => (
        <React.Fragment key={x}>
          <Slab px={px} x={x - 5} y={y} w={10} h={backY - y + 3} color={c.face} />
          <Slab px={px} x={x + 1.5} y={y} w={3.5} h={backY - y + 3} color={c.low} o={0.55} />
        </React.Fragment>
      ))}
      <Slab px={px} x={-HALF - 6} y={y - 2} w={HALF * 2 + 12} h={11} color={c.face} />
      <Slab px={px} x={-HALF - 6} y={y - 2} w={HALF * 2 + 12} h={3} color={c.top} />
      <Slab px={px} x={-HALF - 6} y={y + 7} w={HALF * 2 + 12} h={2.5} color={c.low} />
    </Slide>
  );
}

/* ------------------------------ what leans into the picture at the front edge ------------------------------ */

export const StageFront = memo(function StageFront({ scene, walls, lighting, cam, view }: StageProps) {
  return wallsUp(scene, walls) ? null : <Edge scene={scene} lighting={lighting} cam={cam} view={view} />;
});

/* ------------------------------ cords ------------------------------ */

/**
 * The cord something hangs on, straight up from its (0, 0): `long` in the piece's own units. `from`: it begins this far
 * above (0, 0), for a wall thing, whose (0, 0) is its middle. Outside, wall things hang from the rail (a wide one twice).
 */
export function Cord({ long, px, x = 0, from = 0 }: { long: number; px: number; x?: number; from?: number }) {
  return <Box pointerEvents="none" style={[styles.at, { left: (x - 0.9) * px, top: -(from + long) * px, width: 1.8 * px, height: (long + 1) * px, backgroundColor: '#8A6A48' }]} />;
}

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
});
