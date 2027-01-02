// The Prayer Nook as a room. Here is the whole picture put together from the back to the front (RoomPicture), the small
// window into it on the Me tab (RoomWindow), and the room full screen, where you look around with a finger and pick up
// whatever you like (RoomScreen). What can stand where is in model.ts, carrying in hand.ts, the painting of the place in
// stage.tsx, outside.tsx and light.tsx, and the drawings of the pieces in pieces/.

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Modal, StyleSheet, useWindowDimensions, View, type AccessibilityActionInfo } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withDecay, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { EASE_IN_OUT } from '@/components/saint/motion';

import { useMotionEnabled } from '../anim';
import { PetMotion } from '../petMotion';
import { webLevelFor, type Lighting, type NookState, type SceneId } from '../nookData';
import type { PetId } from '../registry';
import type { PipStage } from '../PipLamb';
import { BAR, Bar, Basket, TopBar } from './Decorate';
import { gripFor, gripNew, inRoom, lookMax, pointOf, useCarrier, type Carry } from './hand';
import { Halo, Mark, RoomLight, RoomPools, Shadow, type Light } from './light';
import {
  begin, boxOf, change, couldStandOn, fieldFor, handOf, layOut, nextAt, nudge, PAL_KEY, put, putAway, putDown, putOn, redo, setLit, shapeOf, takeOut,
  thingsAt, turnIt, undo, waysOf, whereIs, withRiders, type History, type Placed, type Room, type Shell, type Step,
} from './model';
import { drawnAt, hasOver } from './Piece';
import { PalInRoom, type PalBody, type PalPlace } from './PalInRoom';
import { WindowPiece } from './outside';
import { nameOf, withRoom } from './save';
import { hourIn, shellOf, wallsUp } from './shells';
import { tidy, WINDOW } from './setup';
import { sizeOf } from './sizes';
import { clampCam, floorAt, fullView, scaleAt, STAGE, windowView, type View as RoomView } from './space';
import { StageBack, StageBeam, StageFloor, StageFront } from './stage';
import { ThingView } from './ThingView';

/* ------------------------------ the picture ------------------------------ */

/** What is drawn when, from the back to the front. Things between two of these are in the order of model.ts. */
const Z = { back: 0, wall: 10, floor: 400, pools: 402, flat: 410, landing: 700, stand: 710, light: 4000, front: 4010, mark: 4990, held: 5000 } as const;

/** What the finger carries: the thing and everything that stands on it, each with how far it is from the foot of the thing. */
export type Held = { key: string; group: Record<string, { ox: number; oy: number }> };

type PictureProps = {
  room: Room;
  scene: SceneId;
  lighting: Lighting;
  view: RoomView;
  cam: SharedValue<number>;
  has: (key: string) => boolean;
  petId: PetId;
  stage: PipStage;
  offered: number;
  /** Where you look when nothing moves, so that only what can be seen moves by itself. Undefined: everything holds still. */
  rest?: number;
  carry?: Carry;
  held?: Held | null;
  up?: string | null;
  words?: Words;
  reduce: boolean;
  /** What has just been put down, and how often somebody has stepped in: for the pal. */
  put?: { key: string; n: number };
  opened?: number;
  taps?: number;
  /** Where you look now that it has stopped sliding. */
  look?: number;
  call?: { x: number; z: number; n: number };
  /** Where the pal is at this moment, when somebody outside the picture wants to know. */
  body?: PalBody;
};

/** What the things are called and what can be done with them, for somebody who listens to the room. */
export type Words = {
  name: (key: string) => string;
  hint?: string;
  actions?: Record<string, AccessibilityActionInfo[]>;
  act: (key: string, action: string) => void;
};

const isLit = (room: Room, key: string) => room.things[key]?.lit !== false;

/** Every light that burns, where its flame is. */
function lightsOf(placed: Placed[], room: Room, gone?: Held | null): Light[] {
  return placed.flatMap(p => {
    const glow = p.key === PAL_KEY ? undefined : sizeOf(p.key).glow;
    if (!glow || !isLit(room, p.key) || gone?.group[p.key]) return [];
    const f = scaleAt(p.depth);
    const across = (p.dx + (p.shape.flip ? -glow.x : glow.x)) * p.s;
    const down = p.Y - (p.dy + glow.y) * p.s;
    return [{ key: p.key, x: p.X + across / f, y: (STAGE.backY + p.depth - down) / f, z: p.depth, r: (glow.r * p.s) / f, tone: glow.tone }];
  });
}

/** What is shown of the room. Outside there is no wall for the window to be in: it is kept, and back when the walls are. */
function useShown(has: (key: string) => boolean, scene: SceneId, walls: boolean) {
  return useMemo(() => (wallsUp(scene, walls) ? has : (key: string) => key !== WINDOW && has(key)), [has, scene, walls]);
}

export const RoomPicture = memo(function RoomPicture({ room, scene, lighting, view, cam, has: mine, petId, stage, offered, rest, carry, held, up, words, reduce, put: last, opened = 0, taps, look, call, body }: PictureProps) {
  const walls = room.walls;
  const has = useShown(mine, scene, walls);
  const placed = useMemo(() => layOut(room, has), [room, has]);
  const lights = useMemo(() => lightsOf(placed, room, held), [placed, room, held]);
  const dark = hourIn(scene, lighting) === 'night';
  const moving = useMotionEnabled(rest !== undefined);
  const beamAt = placed.findIndex(p => p.layer === 'stand' && p.depth > STAGE.beamZ);
  const at = { scene, walls, lighting, cam, view };
  const shell = useMemo(() => shellOf(scene, walls), [scene, walls]);
  const web = webLevelFor(offered);
  const layer = (z: number, children: React.ReactNode) => <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: z }]}>{children}</View>;
  const thing = (p: Placed, i: number, over = false) => {
    const base = p.layer === 'wall' ? Z.wall : p.layer === 'flat' ? Z.flat : Z.stand;
    const ride = held?.group[p.key];
    const t = room.things[p.key];
    const glow = ride && !over && isLit(room, p.key) ? sizeOf(p.key).glow : undefined;
    const unit = drawnAt(p.shape.place) * view.px;
    let alive = moving;
    if (alive) {
      const b = boxOf(p, rest!, view);
      alive = b.x < view.w + 40 && b.x + b.w > -40;
    }
    return (
      <PetMotion.Provider key={over ? `${p.key} over` : p.key} value={alive}>
        <ThingView
          id={p.key} shape={p.shape} X={p.X} Y={p.Y} s={p.s} dx={p.dx} dy={p.dy}
          order={(ride ? Z.held : base) + (over ? p.last * 2 + 1 : i * 2)}
          view={view} cam={cam} carry={carry} carried={!!ride} ox={ride?.ox} oy={ride?.oy} up={up === p.key}
          lit={isLit(room, p.key)} dark={dark} cord={p.shape.place === 'beam' ? t?.y ?? 0 : p.layer === 'wall' && p.root === p.key && !wallsUp(scene, walls) ? STAGE.wallH - (t?.y ?? 0) : 0} web={web} over={over} reduce={reduce}
          halo={glow ? <View style={{ position: 'absolute', left: (p.shape.flip ? -glow.x : glow.x) * unit, top: -glow.y * unit, width: 1, height: 1 }}><Halo tone={glow.tone} r={glow.r * unit} scene={scene} lighting={lighting} /></View> : undefined}
          label={words && !over ? `${words.name(p.key)}, ${whereIs(room, p.key, words.name)}` : undefined} hint={words?.hint} actions={words?.actions?.[p.key]} onAct={words?.act}>
          {p.key === WINDOW ? <WindowPiece scene={scene} lighting={lighting} x={p.X} y={t?.y ?? 0} cam={cam} view={view} />
            : undefined}
        </ThingView>
      </PetMotion.Provider>
    );
  };
  const pal = (p: Placed, i: number) => (
    <PalSpot
      key={PAL_KEY} p={p} index={i} placed={placed} room={room} shell={shell} scene={scene} hour={hourIn(scene, lighting)} dark={dark} petId={petId} stage={stage} view={view} cam={cam}
      carry={carry} held={held} up={up === PAL_KEY} calm={moving} words={words} reduce={reduce} put={last} opened={opened} taps={taps} look={look ?? rest} call={call} body={body} />
  );
  return (
    <View style={{ width: view.w, height: view.h, overflow: 'hidden' }}>
      {layer(Z.back, <StageBack {...at} />)}
      {layer(Z.floor, <StageFloor {...at} />)}
      {layer(Z.pools, <RoomPools {...at} lights={lights} />)}
      {layer(Z.stand + (beamAt < 0 ? placed.length : beamAt) * 2 - 1, <StageBeam {...at} />)}
      {placed.map((p, i) => (p.key === PAL_KEY ? pal(p, i) : thing(p, i)))}
      {placed.map((p, i) => (hasOver(p.key) && p.last > i ? thing(p, i, true) : null))}
      {layer(Z.light, <RoomLight {...at} lights={lights} />)}
      {layer(Z.front, <StageFront {...at} />)}
      {carry && held ? <Landing carry={carry} room={room} held={held} dark={dark} cam={cam} view={view} /> : null}
    </View>
  );
});

type PalSpotProps = {
  p: Placed;
  index: number;
  placed: Placed[];
  room: Room;
  shell: Shell;
  scene: SceneId;
  hour: Lighting;
  dark: boolean;
  petId: PetId;
  stage: PipStage;
  view: RoomView;
  cam: SharedValue<number>;
  carry?: Carry;
  held?: Held | null;
  up: boolean;
  calm: boolean;
  words?: Words;
  reduce: boolean;
  put?: { key: string; n: number };
  opened: number;
  taps?: number;
  look?: number;
  call?: { x: number; z: number; n: number };
  body?: PalBody;
};

/** Where the pal lives, out of its place in the room: as somebody who walks would say it. */
const homeOf = (p: Placed, room: Room): PalPlace => ({
  x: p.X + p.dx, z: p.layer === 'wall' ? 0 : p.depth, up: p.dy + (p.layer === 'wall' ? (STAGE.backY - p.Y) / p.s : 0), on: p.root === p.key ? '' : room.things[PAL_KEY]?.on ?? '',
});

/** The pal, who may be anywhere: it walks by itself (PalInRoom), and passes before one thing and behind another. */
function PalSpot({ p, index, placed, room, shell, scene, hour, dark, petId, stage, view, cam, carry, held, up, calm, words, reduce, put: last, opened, taps, look, call, body: shared }: PalSpotProps) {
  const home = useMemo(() => homeOf(p, room), [p, room]);
  const ownX = useSharedValue(home.x);
  const ownZ = useSharedValue(home.z);
  const ownUp = useSharedValue(home.up);
  const body = useMemo<PalBody>(() => shared ?? { x: ownX, z: ownZ, up: ownUp }, [shared, ownX, ownZ, ownUp]);
  const { x, z } = body;
  // What stands nearer than it comes in front of it. At home it is in the order of the room, which also knows beds.
  const near = useMemo(() => placed.flatMap((q, i) => (q.layer === 'stand' && q.key !== PAL_KEY ? [{ depth: q.depth, i }] : [])), [placed]);
  const [past, setPast] = useState(-1);
  useAnimatedReaction(
    () => {
      if (Math.abs(z.get() - home.z) < 1 && Math.abs(x.get() - home.x) < 1) return -1;
      const next = near.find(q => q.depth > z.get());
      return next ? next.i : 9999;
    },
    (now, before) => {
      if (now !== before) scheduleOnRN(setPast, now);
    },
    [near, home],
  );
  const mine = held?.group[PAL_KEY];
  const order = mine ? Z.held + index * 2 : past < 0 ? (p.layer === 'wall' ? Z.wall : Z.stand) + index * 2 : Z.stand + Math.min(past, placed.length) * 2 - 1;
  return (
    <ThingView
      id={PAL_KEY} shape={p.shape} X={p.X} Y={p.Y} s={p.s} dx={p.dx} dy={p.dy} order={order} view={view} cam={cam} carry={carry} carried={!!mine} ox={mine?.ox} oy={mine?.oy} up={up}
      lit={false} dark={dark} reduce={reduce} body={body}
      label={words ? `${words.name(PAL_KEY)}, ${whereIs(room, PAL_KEY, words.name)}` : undefined} hint={words?.hint} actions={words?.actions?.[PAL_KEY]} onAct={words?.act}>
      <PetMotion.Provider value={calm}>
        <PalInRoom body={body} petId={petId} stage={stage} px={view.px} home={home} room={room} shell={shell} placed={placed} scene={scene} hour={hour} calm={calm} held={!!mine} put={last} opened={opened} taps={taps} look={look} call={call} dark={dark} />
      </PetMotion.Provider>
    </ThingView>
  );
}

/** Where the thing in the hand would stand: the same ring it stood in when it was taken up, and its shadow, a little paler. */
function Landing({ carry, room, held, dark, cam, view }: { carry: Carry; room: Room; held: Held; dark: boolean; cam: SharedValue<number>; view: RoomView }) {
  const { place, w, h, d, foot } = shapeOf(held.key, room.things[held.key]?.turn);
  const standing = place === 'ground';
  const { px } = view;
  // on the floor it lies under everything that stands there, on a table it lies over the table
  const mark = (onTop: boolean) => () => {
    'worklet';
    const spot = carry.spot.get();
    if (!spot || (standing && (spot.on !== '') !== onTop)) return { opacity: 0 };
    const at = pointOf(spot, cam.get(), view);
    return { opacity: carry.rise.get() * (1 - carry.away.get()), transform: [{ translateX: at.x }, { translateY: at.y }, { scale: spot.s }] };
  };
  const low = useAnimatedStyle(mark(false));
  const high = useAnimatedStyle(mark(true));
  if (place === 'beam') return null;
  const picture = (
    <>
      {standing && held.key !== PAL_KEY ? <View style={styles.pale}><Shadow w={foot * px} d={d * px} dark={dark} /></View> : null}
      <Mark place={place} w={(standing ? foot : w) * px} h={h * px} d={d * px} />
    </>
  );
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.mark, { zIndex: place === 'wall' ? Z.floor - 1 : Z.landing }, low]}>{picture}</Animated.View>
      {standing ? <Animated.View pointerEvents="none" style={[styles.mark, { zIndex: Z.mark }, high]}>{picture}</Animated.View> : null}
    </>
  );
}

/* ------------------------------ the window on the Me tab ------------------------------ */

type WindowProps = {
  nook: NookState;
  room: Room;
  has: (key: string) => boolean;
  width: number;
  height: number;
  lighting: Lighting;
  petId: PetId;
  stage: PipStage;
  offered: number;
  onOpen: () => void;
};

/** The room seen through the arch: a finger looks around in it, a tap steps inside. */
export const RoomWindow = memo(function RoomWindow({ nook, room, has, width, height, lighting, petId, stage, offered, onOpen }: WindowProps) {
  const reduce = useReducedMotion();
  const view = useMemo(() => windowView(width, height), [width, height]);
  const start = clampCam(room.things[PAL_KEY]?.x ?? 0, view);
  const cam = useSharedValue(start);
  const from = useSharedValue(0);
  // (where the picture has come to rest; it begins again at the pal when the pal has been given another place)
  const [stopped, setStopped] = useState({ start, at: start });
  const rest = stopped.start === start ? stopped.at : start;
  useEffect(() => {
    cam.set(start);
  }, [start, cam]);
  const settled = () => setStopped({ start, at: cam.get() });
  const look = Gesture.Pan()
    .activeOffsetX([-9, 9])
    .failOffsetY([-12, 12])
    .onBegin(() => {
      cancelAnimation(cam);
      from.set(cam.get());
    })
    .onUpdate(e => {
      cam.set(clampCam(from.get() - e.translationX / (0.86 * view.px), view));
    })
    .onEnd(e => {
      const most = lookMax(view, view.w, 1);
      cam.set(withDecay({ velocity: -e.velocityX / (0.86 * view.px), deceleration: 0.996, clamp: [-most, most] }, () => scheduleOnRN(settled)));
    });
  const tap = Gesture.Tap().maxDuration(260).onEnd((_e, ok) => {
    if (ok) scheduleOnRN(onOpen);
  });
  return (
    <GestureDetector gesture={Gesture.Race(look, tap)}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel="Your room"
        accessibilityHint="Opens it, so that you can look around and move things"
        onAccessibilityTap={onOpen}
        style={{ width, height }}>
        <RoomPicture room={room} scene={nook.scene} lighting={lighting} view={view} cam={cam} has={has} petId={petId} stage={stage} offered={offered} rest={rest} reduce={reduce} />
      </View>
    </GestureDetector>
  );
});

/* ------------------------------ the room, full screen ------------------------------ */

type State = { scene: SceneId; room: Room };
export type RoomScreenProps = {
  nook: NookState;
  room: Room;
  has: (key: string) => boolean;
  owned: ReadonlySet<string>;
  keepsakes: readonly string[];
  lighting: Lighting;
  petId: PetId;
  petName: string;
  stage: PipStage;
  offered: number;
  /** Begin with decorating. */
  decorate?: boolean;
  onSave: (nook: NookState) => void;
  onClose: (nook: NookState) => void;
  onStore: () => void;
};

const STEPS: { name: Step; label: string }[] = [
  { name: 'left', label: 'Move left' }, { name: 'right', label: 'Move right' }, { name: 'nearer', label: 'Move nearer' }, { name: 'further', label: 'Move further away' },
];
/** The first look round: after the room has opened, so long it stays at the corner and so long it takes. */
const TOUR = { wait: 560, takes: 1500 };
/** How long a finger has to rest on a thing before it is taken up: a moment while decorating, a little longer otherwise. */
const HOLD = { look: 320, decorate: 150 };

export function RoomScreen({ nook, room: first, has: mine, owned, keepsakes, lighting, petId, petName, stage, offered, decorate, onSave, onClose, onStore }: RoomScreenProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const bar = BAR + Math.min(insets.bottom, 24);
  /** While you decorate you stand a step further back, so that the bar at the foot covers nothing of the floor. */
  const back = (height - bar) / height;
  // drawn a little wider than the screen, so that there is something to see at the sides after that step
  const view = useMemo<RoomView>(() => ({ ...fullView(width, height), w: Math.ceil(width / back) }), [width, height, back]);

  // The very first time, once, you come in looking at the left corner and then over to the pal: so you know, without a
  // word, that the room goes on to both sides. A finger on the glass ends it.
  const [tour] = useState(() => !first.toured && !decorate && !reduce);
  const [history, setHistory] = useState<History<State>>(() => begin({ scene: nook.scene, room: tour ? { ...first, toured: true } : first }));
  const [decorating, setDecorating] = useState(!!decorate);
  const [held, setHeld] = useState<Held | null>(null);
  const [up, setUp] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [overBasket, setOverBasket] = useState(false);
  const [last, setLast] = useState<{ key: string; n: number }>();
  const [taps, setTaps] = useState(0);
  const [call, setCall] = useState<{ x: number; z: number; n: number }>();
  const { scene, room } = history.now;
  const shell = useMemo(() => shellOf(scene, room.walls), [scene, room.walls]);
  const has = useShown(mine, scene, room.walls);

  const start = clampCam(first.things[PAL_KEY]?.x ?? 0, view);
  const cam = useSharedValue(tour ? -lookMax(view, width, 1) : start);
  const zoom = useSharedValue(decorate ? back : 1);
  const [rest, setRest] = useState(start);
  useEffect(() => {
    if (!tour) return;
    cam.set(withDelay(TOUR.wait, withTiming(start, { duration: TOUR.takes, easing: Easing.inOut(Easing.cubic) })));
    // (once: where the pal is when the room opens)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // saved at once, every time something has changed
  const saved = useRef(tour ? null : history.now);
  const latest = useRef<NookState>(nook);
  useEffect(() => {
    if (saved.current === history.now) return;
    saved.current = history.now;
    latest.current = withRoom(latest.current, history.now.scene, history.now.room);
    onSave(latest.current);
  }, [history, onSave]);

  const edit = useCallback((next: (room: Room) => Room) => setHistory(h => {
    const now = next(h.now.room);
    return now === h.now.room ? h : change(h, { ...h.now, room: now });
  }), []);

  const beginDecorating = useCallback((on: boolean) => {
    setDecorating(on);
    if (!on) {
      setUp(null);
      setOpen(false);
    }
    zoom.set(reduce ? (on ? back : 1) : withTiming(on ? back : 1, { duration: 340, easing: EASE_IN_OUT }));
    const most = lookMax(view, width, on ? back : 1);
    if (Math.abs(cam.get()) > most) cam.set(withTiming(Math.sign(cam.get()) * most, { duration: 340, easing: EASE_IN_OUT }));
  }, [back, cam, reduce, view, width, zoom]);

  const carrier = useCarrier({
    view, cam, zoom, screen: width, tall: height, bar, reduce,
    onBasket: over => {
      isOver.current = over;
      setOverBasket(over);
      if (over) authHaptic('select');
    },
    onSurface: softHaptic,
  });

  /* ---------- what the finger does (these run in the app's own thread, a frame after the finger) ---------- */

  const placed = useMemo(() => layOut(room, has), [room, has]);
  // where the pal is now: it may have wandered off from where it lives
  const palHome = useMemo(() => {
    const p = placed.find(q => q.key === PAL_KEY);
    return p ? homeOf(p, room) : { x: 0, z: 200, up: 0, on: '' };
  }, [placed, room]);
  const palX = useSharedValue(palHome.x);
  const palZ = useSharedValue(palHome.z);
  const palUp = useSharedValue(palHome.up);
  const body = useMemo<PalBody>(() => ({ x: palX, z: palZ, up: palUp }), [palX, palZ, palUp]);
  /** Everything as it is at this moment, the pal where it is and not where it lives. */
  const placedNow = (): Placed[] => {
    const i = placed.findIndex(p => p.key === PAL_KEY);
    const [x, z] = [palX.get(), palZ.get()];
    if (i < 0 || (Math.abs(x - palHome.x) < 1 && Math.abs(z - palHome.z) < 1)) return placed;
    const now: Placed = { ...placed[i], root: PAL_KEY, layer: 'stand', depth: z, X: x, Y: STAGE.backY + z, s: scaleAt(z), dx: 0, dy: palUp.get() };
    const rest = placed.filter(p => p.key !== PAL_KEY);
    const before = rest.findIndex(p => p.layer === 'stand' && p.depth > z);
    return before < 0 ? [...rest, now] : [...rest.slice(0, before), now, ...rest.slice(before)];
  };

  const busy = useRef<(() => void) | null>(null);
  const inHand = useRef<string | null>(null);
  const isOver = useRef(false);
  const under = (ex: number, ey: number) => {
    const at = inRoom(ex, ey, zoom.get(), width, view);
    return thingsAt(placedNow(), at.x, at.y, cam.get(), view);
  };
  /** Takes the thing under the finger. The one that was taken up already goes first, wherever in the heap it is. */
  const grab = (ex: number, ey: number, only?: 'up') => {
    busy.current?.();
    const list = under(ex, ey);
    const key = up && list.includes(up) ? up : only ? null : list[0];
    const now = placedNow();
    const p = key ? now.find(q => q.key === key) : undefined;
    if (!key || !p) return false;
    const field = fieldFor(room, key, shell, has);
    const at = inRoom(ex, ey, zoom.get(), width, view);
    carrier.take(gripFor(handOf(room, key), field, p, ex, ey, at, cam.get(), view), p, ex, ey);
    const group: Held['group'] = {};
    for (const rider of withRiders(room, key)) {
      const r = now.find(q => q.key === rider);
      if (r) group[rider] = { ox: r.dx - p.dx, oy: r.dy - p.dy };
    }
    inHand.current = key;
    isOver.current = false;
    setHeld({ key, group });
    setUp(null);
    setOpen(false);
    authHaptic('press');
    if (!decorating) beginDecorating(true);
    return true;
  };
  /** Pulls a piece straight out of the basket with the finger that is on it. The room as it was without it is kept until it stands. */
  const before = useRef<Room | null>(null);
  const pulled = useRef(false);
  /** (what the basket shows meanwhile: the piece under the finger must not vanish from it, or the finger is lost) */
  const [packed, setPacked] = useState<Room | null>(null);
  const unpack = (key: string, ex: number, ey: number) => {
    busy.current?.();
    const next = takeOut(room, key, cam.get(), shell, has);
    const p = layOut(next, has).find(q => q.key === key);
    if (next === room || !p) return;
    before.current = room;
    setPacked(room);
    setHistory(h => ({ ...h, now: { ...h.now, room: next } }));
    carrier.take(gripNew(handOf(next, key), fieldFor(next, key, shell, has), p, ex, ey, view), p, ex, ey, true);
    inHand.current = key;
    isOver.current = false;
    setHeld({ key, group: { [key]: { ox: 0, oy: 0 } } });
    setUp(null);
    setOpen(false);
    authHaptic('press');
  };
  const letGo = () => {
    const key = inHand.current;
    if (!key) return;
    inHand.current = null;
    const without = before.current;
    before.current = null;
    if (without) {
      pulled.current = true;
      setTimeout(() => {
        pulled.current = false;
      }, 400);
    }
    const into = isOver.current;
    const spot = carrier.where();
    let done = false;
    const finish = (moved = true) => {
      if (done) return;
      done = true;
      busy.current = null;
      if (without) {
        // taken out and put down is one step, and taken out and put back is none
        setHistory(h => into ? { ...h, now: { ...h.now, room: without } } : change({ ...h, now: { ...h.now, room: without } }, { ...h.now, room: spot ? put(h.now.room, key, spot) : h.now.room }));
        if (!into) setLast(was => ({ key, n: (was?.n ?? 0) + 1 }));
      } else if (into) edit(r => putAway(r, key, shell));
      else if (spot && moved) {
        edit(r => put(r, key, spot));
        setLast(was => ({ key, n: (was?.n ?? 0) + 1 }));
      }
      setHeld(null);
      setPacked(null);
      setOverBasket(false);
      // (the finger's own place for it stays good until the room has been drawn with the new one. By then the next thing
      // may be in the hand already, and that one is not let go)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!busy.current && !inHand.current) carrier.let();
      }));
      setRest(cam.get());
    };
    busy.current = finish;
    if (into) carrier.drop(finish);
    else {
      carrier.settle(finish, spot);
      softHaptic();
    }
  };
  const press = (ex: number, ey: number) => {
    const list = under(ex, ey);
    if (!decorating) {
      const key = list[0];
      if (key === PAL_KEY) {
        setTaps(n => n + 1);
        softHaptic();
        return;
      }
      if (!key || shapeOf(key).place === 'flat') {
        // the bare floor, or a rug on it: the pal is called over
        const at = inRoom(ex, ey, zoom.get(), width, view);
        const down = (at.y - view.top) / view.px - STAGE.backY;
        if (down > 4) setCall(was => ({ ...floorAt(at.x, at.y, cam.get(), view), n: (was?.n ?? 0) + 1 }));
        return;
      }
      if (sizeOf(key).glow && !['window', 'glass'].includes(sizeOf(key).glow!.tone)) {
        edit(r => setLit(r, key, !isLit(r, key)));
        softHaptic();
      }
      return;
    }
    const next = nextAt(list, up);
    setUp(next);
    if (next) authHaptic('select');
    else if (open) setOpen(false);
  };

  /* ---------- the gestures ---------- */

  const from = useSharedValue(0);
  const speed = useSharedValue(1);
  /** What this finger is doing: 0 nothing, 1 looking around, 2 carrying. */
  const doing = useSharedValue(0);
  const settled = useLatest(() => setRest(cam.get()));
  const beginLook = (x: number, y: number, moved: number) => {
    'worklet';
    doing.set(1);
    from.set(cam.get());
    // what is under the finger stays under it, near or far
    const z = Math.min(STAGE.depth, Math.max(0, (inRoom(x, y, zoom.get(), width, view).y - view.top) / view.px - STAGE.backY));
    speed.set(scaleAt(z) * view.px * zoom.get());
    from.set(cam.get() + moved / speed.get());
  };
  const lookOn = (moved: number) => {
    'worklet';
    const most = lookMax(view, width, zoom.get());
    const want = from.get() - moved / speed.get();
    // past the end it gives a little, and comes back
    cam.set(Math.abs(want) <= most ? want : Math.sign(want) * (most + (Math.abs(want) - most) * 0.25));
  };
  const endLook = (velocity: number) => {
    'worklet';
    const most = lookMax(view, width, zoom.get());
    const done = () => {
      'worklet';
      scheduleOnRN(settled);
    };
    if (Math.abs(cam.get()) > most) cam.set(withTiming(Math.sign(cam.get()) * most, { duration: 260, easing: Easing.out(Easing.cubic) }, done));
    else cam.set(withDecay({ velocity: -velocity / speed.get(), deceleration: 0.9965, clamp: [-most, most] }, done));
  };
  const take = useLatest((ex: number, ey: number, only?: 'up') => {
    // nothing there to hold: then the finger looks around
    if (!grab(ex, ey, only)) doing.set(3);
  });
  const release = useLatest(letGo);
  const touch = useLatest(press);
  const startedOnUp = useSharedValue(0);
  const hold = Gesture.Pan()
    .maxPointers(1)
    .activateAfterLongPress(decorating ? HOLD.decorate : HOLD.look)
    .shouldCancelWhenOutside(false)
    .onStart(e => {
      doing.set(2);
      scheduleOnRN(take, e.x, e.y);
    })
    .onUpdate(e => {
      if (doing.get() === 3) beginLook(e.x, e.y, e.translationX);
      if (doing.get() === 1) {
        lookOn(e.translationX);
        return;
      }
      carrier.fx.set(e.x);
      carrier.fy.set(e.y);
    })
    .onFinalize(e => {
      if (doing.get() === 2) scheduleOnRN(release);
      if (doing.get() === 1) endLook(e.velocityX);
      doing.set(0);
    });
  const upBox = useSharedValue({ x0: 1, x1: 0, y0: 1, y1: 0 });
  const look = Gesture.Pan()
    .maxPointers(1)
    .minDistance(7)
    .shouldCancelWhenOutside(false)
    .onBegin(e => {
      cancelAnimation(cam);
      const at = inRoom(e.x, e.y, zoom.get(), width, view);
      const b = upBox.get();
      startedOnUp.set(at.x >= b.x0 && at.x <= b.x1 && at.y >= b.y0 && at.y <= b.y1 ? 1 : 0);
    })
    .onStart(e => {
      if (startedOnUp.get()) {
        doing.set(2);
        scheduleOnRN(take, e.x - e.translationX, e.y - e.translationY, 'up');
        return;
      }
      beginLook(e.x, e.y, e.translationX);
    })
    .onUpdate(e => {
      if (doing.get() === 3) beginLook(e.x, e.y, e.translationX);
      if (doing.get() === 1) {
        lookOn(e.translationX);
        return;
      }
      carrier.fx.set(e.x);
      carrier.fy.set(e.y);
    })
    .onFinalize(e => {
      if (doing.get() === 2) scheduleOnRN(release);
      if (doing.get() === 1) endLook(e.velocityX);
      doing.set(0);
    });
  const tap = Gesture.Tap()
    .maxDuration(280)
    .maxDistance(9)
    .onEnd((e, ok) => {
      if (ok) scheduleOnRN(touch, e.x, e.y);
    });

  // Where the thing that is taken up is, for a finger that wants to drag it away at once.
  const upAt = up ? placed.find(p => p.key === up) : undefined;
  useEffect(() => {
    const b = upAt ? boxOf(upAt, rest, view) : null;
    upBox.set(b ? { x0: b.x - 10, x1: b.x + b.w + 10, y0: b.y - 22, y1: b.y + b.h + 10 } : { x0: 1, x1: 0, y0: 1, y1: 0 });
  }, [upAt, rest, view, upBox]);

  /* ---------- the buttons, and the same things said aloud ---------- */

  const tell = (words: string) => AccessibilityInfo.announceForAccessibility(words);
  const turn = () => {
    if (!up) return;
    edit(r => turnIt(r, up, shell));
    softHaptic();
  };
  const toBasket = (key: string) => {
    edit(r => putAway(r, key, shell));
    setUp(null);
    authHaptic('select');
    tell(`${nameOf(key)}, put away`);
  };
  const fromBasket = (key: string) => {
    // (the finger that has just pulled it out was no tap on it)
    if (inHand.current || pulled.current) return;
    edit(r => takeOut(r, key, cam.get(), shell, has));
    setUp(key);
    setOpen(false);
    authHaptic('press');
    tell(`${nameOf(key)}, in the room`);
  };
  const name = (key: string) => (key === PAL_KEY ? petName : nameOf(key));
  const act = (key: string, action: string) => {
    if (action === 'activate') return decorating ? setUp(was => (was === key ? null : key)) : key === PAL_KEY ? setTaps(n => n + 1) : undefined;
    if (action === 'turn') return edit(r => turnIt(r, key, shell));
    if (action === 'away') return toBasket(key);
    if (action === 'light') return edit(r => setLit(r, key, !isLit(r, key)));
    const moved = action === 'down' ? putDown(room, key, shell, has)
      : action.startsWith('on ') ? putOn(room, key, action.split(' ')[1], Number(action.split(' ')[2]), shell, has)
      : nudge(room, key, action as Step, shell, has);
    edit(() => moved);
    tell(moved === room ? 'It is as far that way as it can go' : `${name(key)}, ${whereIs(moved, key, name)}`);
  };
  const reader = useScreenReader();
  const doIt = useLatest(act);
  // (what can be done with each thing is only worked out for somebody who will hear it)
  const words = useMemo<Words>(() => {
    const called = (key: string) => (key === PAL_KEY ? petName : nameOf(key));
    const actions = (key: string) => [
      { name: 'activate', label: 'Take up' },
      ...STEPS,
      ...couldStandOn(room, key, shell, has).slice(0, 3).map(o => ({ name: `on ${o.key} ${o.top}`, label: `Put on the ${called(o.key).toLowerCase()}` })),
      ...(room.things[key]?.on ? [{ name: 'down', label: 'Put on the floor' }] : []),
      ...(waysOf(key) > 1 ? [{ name: 'turn', label: 'Turn' }] : []),
      ...(key !== PAL_KEY ? [{ name: 'away', label: 'Put in the basket' }] : []),
    ];
    return {
      name: called,
      hint: decorating ? 'Hold and drag to move it' : undefined,
      actions: decorating && reader ? Object.fromEntries(placed.map(p => [p.key, actions(p.key)])) : undefined,
      act: doIt,
    };
  }, [petName, decorating, reader, placed, room, shell, has, doIt]);

  const step = (to: (h: History<State>) => History<State>) => {
    setUp(null);
    setHistory(to);
    softHaptic();
  };
  const close = () => onClose(latest.current);

  const shown = useAnimatedStyle(() => ({ transform: [{ scale: zoom.get() }] }));
  const ground = wallsUp(scene, room.walls) ? '#3A2A1E' : '#2B3A2A';
  return (
    <View style={[styles.fill, { backgroundColor: ground }]}>
      <GestureDetector gesture={Gesture.Race(hold, look, tap)}>
        <View style={StyleSheet.absoluteFill}>
          <Animated.View style={[{ position: 'absolute', left: (width - view.w) / 2, top: 0, width: view.w, height: view.h, transformOrigin: [view.w / 2, 0, 0] }, shown]}>
            <RoomPicture
              room={room} scene={scene} lighting={lighting} view={view} cam={cam} has={has} petId={petId} stage={stage} offered={offered}
              rest={decorating ? undefined : rest} carry={carrier} held={held} up={up} words={words} reduce={reduce} put={last} opened={1} taps={taps} look={rest} call={call} body={body} />
          </Animated.View>
        </View>
      </GestureDetector>
      <TopBar decorating={decorating} carrying={!!held} top={insets.top} onClose={close} />
      <Bar
        decorating={decorating} carrying={!!held} over={overBasket} height={bar} up={up} canTurn={!!up && waysOf(up) > 1} canStow={up !== PAL_KEY}
        light={up && sizeOf(up).glow && up !== PAL_KEY && !['window', 'glass'].includes(sizeOf(up).glow!.tone) ? isLit(room, up) : null}
        canUndo={history.past.length > 0} canRedo={history.next.length > 0}
        onUndo={() => step(undo)} onRedo={() => step(redo)} onTurn={turn}
        onLight={() => up && edit(r => setLit(r, up, !isLit(r, up)))}
        onTidy={() => {
          setUp(null);
          edit(r => tidy(r, shell, has));
          authHaptic('success');
          tell('Tidied up');
        }}
        onBasket={() => (!decorating ? (beginDecorating(true), setOpen(true)) : up && up !== PAL_KEY ? toBasket(up) : setOpen(o => !o))}
        onDown={() => setUp(null)} onDone={() => beginDecorating(false)} />
      <Basket
        open={decorating && open && !held} bottom={bar} height={Math.min(360, height * 0.46)} room={packed ?? room} scene={scene} lighting={lighting} owned={owned} keepsakes={keepsakes} has={mine} name={name}
        out={{ fx: carrier.fx, fy: carrier.fy, start: unpack, end: letGo }} keep={!!held} onTake={fromBasket} onAct={act} onStore={onStore} onClose={() => setOpen(false)}
        onScene={id => setHistory(h => (h.now.scene === id ? h : change(h, { ...h.now, scene: id })))}
        onWalls={walls => edit(r => (r.walls === walls ? r : { ...r, walls }))} />
    </View>
  );
}

/** Always the same function, and it does what the latest one does: for the gestures, which are not made anew with every picture. */
function useLatest<A extends unknown[]>(what: (...args: A) => void): (...args: A) => void {
  const latest = useRef(what);
  useEffect(() => {
    latest.current = what;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}

/** True while somebody listens to the screen instead of looking at it. */
function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let here = true;
    AccessibilityInfo.isScreenReaderEnabled().then(now => here && setOn(now)).catch(() => {});
    const watch = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      here = false;
      watch.remove();
    };
  }, []);
  return on;
}

/** The room over the Me tab. */
export function RoomModal(props: RoomScreenProps) {
  const reduce = useReducedMotion();
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withTiming(1, { duration: reduce ? 0 : 320, easing: Easing.out(Easing.cubic) }));
  }, [shown, reduce]);
  const leaving = useRef(false);
  const { onClose, onStore } = props;
  const leave = (then: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    shown.set(withTiming(0, { duration: reduce ? 0 : 220 }, finished => {
      if (finished) scheduleOnRN(then);
    }));
  };
  const style = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ scale: reduce ? 1 : 0.9 + 0.1 * shown.get() }] }));
  const last = useRef(props.nook);
  const save = props.onSave;
  const onSave = useCallback((nook: NookState) => {
    last.current = nook;
    save(nook);
  }, [save]);
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent supportedOrientations={['portrait']} onRequestClose={() => leave(() => onClose(last.current))}>
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[styles.fill, style]}>
          <RoomScreen {...props} onSave={onSave} onClose={nook => leave(() => onClose(nook))} onStore={() => leave(() => { onClose(last.current); onStore(); })} />
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  mark: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
  pale: { opacity: 0.5, width: 1, height: 1, transform: [{ scale: 0.85 }], transformOrigin: [0, 0, 0] },
});
