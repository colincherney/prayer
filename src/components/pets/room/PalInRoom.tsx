// The pal at home in its room. Where it stands (size, speed, shadow, what covers what) is the room's work: it follows
// `body` by itself. What the pal does with its day is decided in life.ts (one timer, asleep for most of a minute), an
// outing is planned in walk.ts and its parts in palActs.ts, and here it is played: one clock on the animation thread for
// as long as an outing lasts, and nothing at all in between but a breath and a blink.
//
// It is the same lying-down drawing that has its small moments in the nook (palDraw.tsx). It is mounted once; an outing
// only gives its parts something else to do, and its legs are there while it is on its feet.

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg from 'react-native-svg';

import { useBelovedForm } from '@/lib/belovedForm';

import { LayeredSvg } from '../LayeredSvg';
import type { LieEyes } from '../lyingParts';
import { MOMENTS } from '../moments';
import { actOf, LOOP_MS, restFrom, type Act, type MomentKind, type Scene } from '../moments/types';
import type { Lighting, SceneId } from '../nookData';
import { dayAndMinute, tappedMoment } from '../nookMoments';
import type { PipStage } from '../PipLamb';
import type { PetId } from '../registry';
import { ART, FAR, HIP, legAt, legLong, reachFor, wayOf, type Legs } from './gaits';
import { fieldOf, palMind, wayTo, type Goal, type Lying, type Mind, type World } from './life';
import { PAL_KEY, type Placed, type Room, type Shell } from './model';
import { DOING_MS, stepsFor } from './palActs';
import { BOX, drawPalAtHome, FEET, Leg, MIDDLE, slither } from './palDraw';
import { STAGE } from './space';
import { eighths, farFrom, planOuting, RISE, whereAt, type Now, type Outing } from './walk';

/** Where the pal is, in room units. Move these with withTiming and it walks. */
export type PalBody = {
  x: SharedValue<number>;
  /** How far forward: 0 at the back wall, STAGE.depth at the front. */
  z: SharedValue<number>;
  /** How high above the floor there: 0, or the top of what it lies on. A hop goes here too. */
  up: SharedValue<number>;
};
/** A place for it: where its foot would be, and on what. */
export type PalPlace = { x: number; z: number; up: number; on: string };

export type PalLife = {
  body: PalBody;
  petId: PetId;
  stage: PipStage;
  /** Points a unit at the front of the floor: how big it is to be drawn. */
  px: number;
  /** Where somebody put it. It wanders from there and comes back there. */
  home: PalPlace;
  room: Room;
  shell: Shell;
  /** Everything in the room from the back to the front (model.ts, layOut). */
  placed: Placed[];
  scene: SceneId;
  /** The hour it is in this place. */
  hour: Lighting;
  /** It may move: the room is in front, nobody is decorating, and motion is allowed. */
  calm: boolean;
  /** Somebody is carrying it, or what it stands on. */
  held: boolean;
  /** What has been put down last. `n` is another number every time. */
  put?: { key: string; n: number };
  /** Goes up every time somebody steps into the room. 0 in the small window on the Me tab. */
  opened: number;
  /** How often it has been tapped while nobody decorates. */
  taps?: number;
  /** The x in the middle of the picture, once it has stopped sliding. */
  look?: number;
  /** Somebody has tapped the bare floor here. `n` is another number every time. */
  call?: { x: number; z: number; n: number };
  /** It is night in this place. */
  dark?: boolean;
};

/** Those who fly when it is far or high, and those who get up on a window sill. */
const FLIES: ReadonlySet<PetId> = new Set<PetId>(['dove']);
const CLIMBS: ReadonlySet<PetId> = new Set<PetId>(['dove', 'rat', 'monkey', 'tiger', 'lion', 'loong', 'gladi', 'vesper', 'beloved']);
/** An outing is played as one long loop that never comes round (moments/types.ts): it must be over before that. */
const LONGEST = LOOP_MS - 1400;
/** Where it jumps down to from something: this far in front of it. */
const DOWN = 24;

/** What is shown: lying somewhere, one of its small moments, or out and about. `since`: how long the drawing has been there. */
type Show =
  | { kind: 'rest'; lying: Lying; since: number }
  | { kind: 'moment'; moment: MomentKind; lying: Lying; since: number }
  | { kind: 'out'; act: Act; scene: Scene | null; since: number };

type Playing = { o: Outing; t0: number; goal: Goal };

export const PalInRoom = memo(function PalInRoom({ body, home, held, petId, stage, px, room, shell, placed, hour, calm, put, opened, taps = 0, look, call, dark }: PalLife) {
  const form = useBelovedForm();
  const { width } = useWindowDimensions();
  const night = hour === 'night';
  const way = useMemo(() => wayOf(petId, stage), [petId, stage]);
  const mine = MOMENTS[petId];
  const [show, setShow] = useState<Show>({ kind: 'rest', lying: night ? 'sleep' : 'awake', since: 0 });

  /** The outing that is played, and how far it has got, in ms. */
  const plan = useSharedValue<Outing | null>(null);
  const clock = useSharedValue(0);
  /** The way it looks while it lies there: 1 as it is drawn, to the left. */
  const facing = useSharedValue(1);
  const now = useDerivedValue<Now | null>(() => {
    const o = plan.get();
    return o ? whereAt(o, clock.get()) : null;
  });
  useAnimatedReaction(
    () => now.get(),
    n => {
      if (!n) return;
      body.x.set(n.x);
      body.z.set(n.z);
      body.up.set(n.up);
    },
    [body],
  );

  // What the timers and the mind need to know, as it is now.
  const world = useRef<World>(null as unknown as World);
  const at = useRef<PalPlace>(home);
  const face = useRef<1 | -1>(1);
  const playing = useRef<Playing | null>(null);
  const done = useRef<ReturnType<typeof setTimeout> | null>(null);
  const began = useRef(0);
  const mind = useRef<Mind | null>(null);
  const lies = useRef<Lying>(night ? 'sleep' : 'awake');
  const who = useRef({ petId, stage, way });
  useEffect(() => {
    who.current = { petId, stage, way };
    world.current = {
      room, shell, placed, home, hour, inside: room.walls, climbs: CLIMBS.has(petId),
      look: look ?? home.x, half: width / 2 / px, small: opened === 0,
    };
  });
  // The drawing's loops have just begun, in the same breath as this (it is made anew with the same key, below).
  useEffect(() => {
    began.current = performance.now();
  }, [petId, stage, calm]);
  const since = () => Math.max(0, Math.round(performance.now() - began.current));

  const rest = useCallback((lying: Lying) => {
    lies.current = lying;
    setShow({ kind: 'rest', lying, since: since() });
  }, []);

  /** It is where it wanted to be, and lies down. */
  const arrive = useCallback(() => {
    const p = playing.current;
    if (!p) return;
    playing.current = null;
    const last = p.o.turns[p.o.turns.length - 1];
    face.current = last ? last.to : p.o.face;
    at.current = { ...p.o.to, on: p.goal.on };
    facing.set(face.current);
    cancelAnimation(clock);
    plan.set(null);
    body.x.set(p.o.to.x);
    body.z.set(p.o.to.z);
    body.up.set(p.o.to.up);
    rest(p.goal.lying);
  }, [body, clock, facing, plan, rest]);

  /** Where it is at this instant, also in the middle of an outing. */
  const here = useCallback((): PalPlace => (playing.current ? { x: body.x.get(), z: body.z.get(), up: body.up.get(), on: '' } : at.current), [body]);

  const go = useCallback((goal: Goal): number => {
    const w = world.current;
    const { petId: id, stage: age, way: mode } = who.current;
    const from = here();
    const before = playing.current;
    const standing = !!before;
    const flies = FLIES.has(id) && (farFrom(from, goal.at) > 240 || Math.abs(goal.at.up - from.up) > 40);
    const over: { x: number; z: number }[] = [];
    if (!flies) {
      const target = goal.on && goal.floor ? goal.floor : goal.at;
      let start = { x: from.x, z: from.z };
      if (from.up > 0) {
        // down first, in front of what it lies on
        start = { x: from.x, z: Math.min(STAGE.depth, from.z < 1 ? 34 : from.z + DOWN) };
        over.push(start);
      }
      const corners = wayTo(start, target, fieldOf(w).solids, w.shell.floor);
      if (!corners) return 0;
      over.push(...corners);
    }
    const looks: 1 | -1 = before ? (whereAt(before.o, performance.now() - before.t0).flip < 0 ? -1 : 1) : face.current;
    const quick = goal.why === 'hello' || goal.why === 'call' || goal.why === 'follow' ? 1.25 : 1;
    const make = (hurry: number) => planOuting({
      way: mode, from: { x: from.x, z: from.z, up: from.up }, over, to: goal.at, face: looks, look: goal.side || undefined, stands: standing,
      stay: DOING_MS[goal.doing], hurry, flies,
    });
    let o = make(quick);
    if (o.end > LONGEST) {
      // far, for somebody slow: it hurries, and if that is not enough it stays where it is
      o = make(Math.min(2.4, ((quick * o.end) / LONGEST) * 1.15));
      if (o.end > LONGEST) return 0;
    }
    const steps = stepsFor(id, mode, o, goal.doing, { pillow: !standing && w.hour === 'night' && lies.current === 'sleep' });
    const scene: Scene | null = id === 'snake' ? { behind: slither(age, o.stride, eighths(o), RISE, o.sit) } : null;
    playing.current = { o, t0: performance.now(), goal };
    plan.set(o);
    clock.set(0);
    clock.set(withTiming(o.end, { duration: o.end, easing: Easing.linear }));
    setShow({ kind: 'out', act: { part: steps.part, looks: steps.looks, since: since() }, scene, since: since() });
    if (done.current) clearTimeout(done.current);
    done.current = setTimeout(arrive, o.end + 30);
    return o.end + 60;
  }, [arrive, clock, here, plan]);

  // Somebody has given it another place, carries it, or decorates: it is at home, lying there, and nothing waits.
  useEffect(() => {
    if (done.current) clearTimeout(done.current);
    done.current = null;
    playing.current = null;
    cancelAnimation(clock);
    plan.set(null);
    const place = { x: home.x, z: home.z, up: home.up, on: home.on };
    at.current = place;
    if (!held) {
      body.x.set(place.x);
      body.z.set(place.z);
      body.up.set(place.up);
    }
    rest(hour === 'night' ? 'sleep' : 'awake');
    // (not the hour: when evening comes it goes to bed by itself)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, home.x, home.z, home.up, home.on, held, calm, clock, plan, rest]);

  // Its day. (After the one above: it sets out from home.)
  const seen = useRef(0);
  const fresh = useRef<string | null>(null);
  useEffect(() => {
    if (!calm || held) return;
    const m = palMind({ world: () => world.current, here, go });
    mind.current = m;
    const entered = opened > seen.current;
    seen.current = opened;
    m.start(entered);
    if (fresh.current) m.news(fresh.current);
    fresh.current = null;
    return () => {
      mind.current = null;
      m.stop();
    };
  }, [calm, held, opened, petId, stage, home.x, home.z, home.up, home.on, here, go]);
  useEffect(() => () => {
    if (done.current) clearTimeout(done.current);
  }, []);

  // What has been put down is looked at: at once, or when the decorating is over.
  const heardPut = useRef(put?.n);
  useEffect(() => {
    if (!put || put.n === heardPut.current) return;
    heardPut.current = put.n;
    if (put.key === PAL_KEY) return;
    if (mind.current) mind.current.news(put.key);
    else fresh.current = put.key;
  }, [put]);
  const heardCall = useRef(call?.n);
  useEffect(() => {
    if (!call || call.n === heardCall.current) return;
    heardCall.current = call.n;
    mind.current?.call({ x: call.x, z: call.z });
  }, [call]);
  useEffect(() => {
    mind.current?.changed();
  }, [look, placed, hour]);

  // A tap while it lies there: its next small moment, as in the nook.
  const heardTaps = useRef(taps);
  const lastMoment = useRef<MomentKind | undefined>(undefined);
  const momentOver = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (taps === heardTaps.current) return;
    heardTaps.current = taps;
    if (!calm || !mine || playing.current) return;
    const moment = tappedMoment({ day: dayAndMinute(new Date()).day, last: lastMoment.current });
    lastMoment.current = moment;
    setShow(s => (s.kind === 'out' ? s : { kind: 'moment', moment, lying: s.lying, since: since() }));
    if (momentOver.current) clearTimeout(momentOver.current);
    momentOver.current = setTimeout(() => setShow(s => (s.kind === 'moment' ? { kind: 'rest', lying: s.lying, since: since() } : s)), mine[moment].ms + 60);
    return () => {
      if (momentOver.current) clearTimeout(momentOver.current);
    };
  }, [taps, calm, mine]);

  const eyes: LieEyes = night ? 'sleep' : 'open';
  const art = useMemo(() => {
    if (show.kind === 'out') return drawPalAtHome({ id: petId, stage, eyes, form, act: show.act, scene: show.scene });
    if (show.kind === 'moment' && mine) {
      const scene = mine[show.moment].scene({ stage, night, form });
      return drawPalAtHome({ id: petId, stage, eyes, form, act: actOf(scene, show.since), scene });
    }
    const base = restFrom(calm ? show.since : 0);
    const lying = show.lying;
    // awake at night its eyes are open and the pillow stays; by day it can shut them in the sun, or look up at the window
    const act: Act = lying === 'gaze' ? { ...base, looks: [[0, 'up']] }
      : lying === 'bask' || lying === 'doze' || (lying === 'sleep' && !night) ? { ...base, looks: [[0, 'shut']] }
      : lying === 'awake' && night ? { ...base, looks: [[0, 'open']] }
      : base;
    return drawPalAtHome({ id: petId, stage, eyes, form, act });
  }, [show, mine, petId, stage, eyes, night, form, calm]);

  // One unit of the drawing in points. The little ones are drawn a little smaller, as everywhere else.
  const u = ART * (stage === 1 ? 0.9 : 1) * px;
  const lift = way.lift;
  const turned = useAnimatedStyle(() => {
    const n = now.get();
    return { transform: [{ scaleX: n ? n.flip : facing.get() }] };
  });
  const shade = useAnimatedStyle(() => {
    const n = now.get();
    const sh = n ? 1 - Math.min(0.4, n.air / 70) : 1;
    return { opacity: sh, transform: [{ scaleX: sh }, { scaleY: sh }] };
  });
  const lifted = useAnimatedStyle(() => {
    const n = now.get();
    if (!n) return { transform: [{ translateY: 0 }, { rotate: '0deg' }, { scaleX: 1 }, { scaleY: 1 }] };
    return { transform: [{ translateY: (-lift * n.stand - n.air + n.dy) * u }, { rotate: `${n.rot}deg` }, { scaleX: n.sx }, { scaleY: n.sy }] };
  });

  const legs = show.kind === 'out' ? way.legs : undefined;
  const both = way.gait === 'hop' || way.gait === 'bound';
  const long = legLong(way);
  const reach = reachFor(way, way.stride);
  const leg = (x: number, pair: 'a' | 'b', far: boolean) => <LegView key={`${x}${far}`} now={now} legs={legs!} long={long} reach={reach} x={x} pair={pair} far={far} u={u} />;
  return (
    <Animated.View pointerEvents="none" style={[styles.pin, turned]}>
      <Animated.View
        style={[
          { position: 'absolute', left: (10 - 64) * u, top: -9.5 * u, width: 128 * u, height: 18 * u, borderRadius: 64 * u, backgroundColor: dark ? 'rgba(14,10,34,0.30)' : 'rgba(60,40,20,0.17)' },
          shade,
        ]} />
      {legs ? (
        <>
          {leg(legs.front[1], both ? 'a' : 'b', true)}
          {legs.hind ? leg(legs.hind[1], both ? 'b' : 'a', true) : null}
          {legs.hind ? leg(legs.hind[0], 'b', false) : null}
          {leg(legs.front[0], 'a', false)}
        </>
      ) : null}
      <Animated.View
        style={[
          { position: 'absolute', left: (BOX.x - MIDDLE) * u, top: (BOX.y - FEET) * u, width: BOX.w * u, height: BOX.h * u, transformOrigin: [(MIDDLE + 16 - BOX.x) * u, (FEET - BOX.y) * u, 0] },
          lifted,
        ]}>
        {/* made anew when it may move again, so that its loops count from the same moment as `began` */}
        <LayeredSvg key={`${petId}${stage}${calm}`} viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} width={BOX.w * u} height={BOX.h * u}>
          {art}
        </LayeredSvg>
      </Animated.View>
    </Animated.View>
  );
});

type LegProps = { now: SharedValue<Now | null>; legs: Legs; long: number; reach: number; x: number; pair: 'a' | 'b'; far: boolean; u: number };

/** One leg: it turns about its hip, which is behind the body, and is only there while the pal is on its feet. */
function LegView({ now, legs, long, reach, x, pair, far, u }: LegProps) {
  const style = useAnimatedStyle(() => {
    const n = now.get();
    if (!n) return { opacity: 0 };
    const { deg, up } = legAt(pair === 'a' ? n.a : n.b, pair === 'a' ? n.liftA : n.liftB, reach, long);
    const y = -long - HIP - (far ? FAR : 0) - up - n.air + (1 - Math.min(1, n.stand)) * 7;
    return { opacity: Math.min(1, Math.max(0, n.stand * 3)), transform: [{ translateX: (x - MIDDLE) * u }, { translateY: y * u }, { rotate: `${deg}deg` }] };
  });
  // room for the foot, which reaches forward
  const x0 = -legs.w * 2.6 - 2;
  const y0 = -5;
  const w = legs.w * 4.4 + 4;
  const h = long + HIP + 9;
  return (
    <Animated.View style={[styles.pin, style]}>
      <View style={{ position: 'absolute', left: x0 * u, top: y0 * u, width: w * u, height: h * u }}>
        <Svg viewBox={`${x0} ${y0} ${w} ${h}`} width={w * u} height={h * u}>
          <Leg legs={legs} long={long} far={far} />
        </Svg>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
});
