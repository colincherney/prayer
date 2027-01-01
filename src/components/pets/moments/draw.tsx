'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Ellipse, G } from 'react-native-svg';

import type { BelovedForm } from '@/lib/belovedForm';

import { Fx, FxLoop } from '../Fx';
import { Breath, Eyes, Head, Looks, Part, type LieEyes, type LieProps } from '../lyingParts';
import { LYING_ART } from '../LyingPets';
import type { PipStage } from '../PipLamb';
import type { PetId } from '../registry';
import { parked } from '../svgSplit';
import { Bit } from './kit';
import { actOf, restFrom, type Act, type Scene } from './types';

// Puts one pal on the rug of the nook: at rest, or in the middle of a moment.

/** The frame: the lying-down drawing (170x100) with room around it for a hop, a smoke ring or a passing butterfly. */
export const NOOK_BOX = { x: -14, y: -54, w: 200, h: 164 } as const;
/** Where the pal touches the ground, and the middle of it, in the same units. */
export const NOOK_FEET = 97;
export const NOOK_MIDDLE = 86;

const RIG: ReadonlySet<unknown> = new Set([Part, Looks, Eyes, Breath, Head, Bit]);
const each = (kids: React.ReactNode): React.ReactNode[] => (Array.isArray(kids) ? kids : [kids]);

/**
 * Only the parts a moment (or the breathing) asks for may move in the nook. Every other loop in the drawing, a
 * twinkle, a glow, a swaying bell, becomes a plain group in its resting pose, so between moments the phone has a
 * breath and a blink to do and nothing else.
 */
function quiet(node: React.ReactNode, own = false): React.ReactNode {
  if (Array.isArray(node)) return node.map(n => quiet(n));
  if (!React.isValidElement<{ children?: React.ReactNode }>(node)) return node;
  const type = node.type as unknown;
  // a piece of a pal that was handed `act` has parts of its own inside
  if (RIG.has(type) || (typeof type === 'function' && 'act' in node.props)) {
    const inside = quiet((type as (p: object) => React.ReactNode)(node.props), true);
    return node.key == null ? inside : <React.Fragment key={node.key}>{inside}</React.Fragment>;
  }
  if (type === React.Fragment || type === G || type === FxLoop || (own && type === Fx)) {
    return React.cloneElement(node, undefined, ...each(quiet(node.props.children)));
  }
  return React.cloneElement(parked(node), node.key == null ? undefined : { key: node.key });
}

type Drawing = {
  id: PetId;
  stage: PipStage;
  /** How the eyes are when nothing happens: open by day, asleep (and a pillow under its head) at night. */
  eyes: LieEyes;
  /** What it is doing. Without one it lies there, breathing. */
  scene?: Scene | null;
  /** Instead of what the scene says about its parts. */
  act?: Act;
  /** How long it has been lying there, in ms (see Act). */
  since?: number;
  form?: BelovedForm;
};

/** One pal in the nook. */
export function drawPal({ id, stage, eyes, scene, since = 0, act = scene ? actOf(scene, since) : restFrom(since), form }: Drawing): React.ReactElement {
  const Own = LYING_ART[id] as (p: LieProps) => React.ReactNode;
  const pal = (
    <>
      {scene?.behind}
      <Part act={act} name="all" ox={NOOK_MIDDLE} oy={NOOK_FEET}>{Own({ stage, eyes, form, act })}</Part>
      {scene?.front}
    </>
  );
  return (
    <>
      {quiet(<Part act={act} name="shadow" ox={92} oy={98}><Ellipse cx={92} cy={98} rx={72} ry={4} fill="#000" opacity={0.25} /></Part>)}
      {/* the little ones are drawn a little smaller, as everywhere else (LyingPet) */}
      {stage === 1 ? <G transform="translate(8.5 9.6) scale(0.9)">{quiet(pal)}</G> : quiet(pal)}
    </>
  );
}
