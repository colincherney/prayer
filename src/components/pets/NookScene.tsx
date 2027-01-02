import React, { useContext, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { LayeredSvg } from './LayeredSvg';
import { ArtPiece, ArtScene, ArtSpace, hasArtPiece, hasArtScene } from './NookArt';
import { CollectionDecorPiece, isCollectionDecor } from './collectionDecor';
import { Fx, FxLoop, PetMotion, SmoothMotion, SoftGlow, TwinkleDot, TwinkleStar, type Preset } from './Fx';
import { useLoop, useMotionEnabled } from './anim';
import { NookBox } from './NookBox';
import { SceneId } from './nookData';
import { ceilingOf, farOf, floorOf, WHOLE, type Cast, type Opening } from './nookDepth';
import { NookScale } from './nookScale';
import { markArt } from './svgSplit';

export const NOOK_W = 342;
export const NOOK_H = 440;

export { NookScale };

/** A drawing over the whole nook, in the nook's own units. */
function NookSheet({ children }: { children: React.ReactNode }) {
  const px = useContext(NookScale);
  return (
    <LayeredSvg width={NOOK_W * px} height={NOOK_H * px} viewBox={`0 0 ${NOOK_W} ${NOOK_H}`} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {children}
    </LayeredSvg>
  );
}

/** A scene, as the far end of the nook's box: a little smaller and higher up than it is drawn (nookDepth.ts). */
export function SceneArt({ scene }: { scene: SceneId }) {
  'use no memo';
  const floor = floorOf(scene);
  const far = farOf(floor);
  return (
    <G transform={`translate(${far.x} ${far.y}) scale(${far.scale})`}>
      {/* the ground goes on past the sides and the foot of the drawing, and so does the sky over a small one */}
      <Rect x={-60} y={(floor.back - far.y) / far.scale - 4} width={470} height={400} fill={floor.ground} />
      {floor.far ? <Rect x={-60} y={-260} width={470} height={120} fill={floor.shade} /> : null}
      {hasArtScene(scene) && <ArtScene id={scene} />}
      {scene === 'meadow' && (
        <>
          <Ellipse cx={90} cy={430} rx={220} ry={120} fill="#173A2E" />
          <Ellipse cx={300} cy={440} rx={200} ry={100} fill="#1C4636" />
          <G fill="#F2E07A">
            <TwinkleDot cx={60} cy={250} r={2.2} />
            <TwinkleDot cx={250} cy={200} r={2} delay={700} />
            <TwinkleDot cx={300} cy={280} r={2.2} delay={1400} />
            <TwinkleDot cx={40} cy={160} r={1.8} delay={700} />
          </G>
          <G fill="#F7F2E8">
            <Fx kind="seed"><Circle cx={80} cy={340} r={2} /></Fx>
            <Fx kind="seed" delay={2300}><Circle cx={210} cy={330} r={2} /></Fx>
            <Fx kind="seed" delay={4600}><Circle cx={300} cy={350} r={2} /></Fx>
          </G>
          <G fill="#E8998A">
            <Circle cx={40} cy={380} r={3} />
            <Circle cx={300} cy={372} r={3} />
            <Circle cx={250} cy={400} r={2.5} />
          </G>
          <G fill="#F7F2E8">
            <Circle cx={70} cy={404} r={2.5} />
            <Circle cx={320} cy={398} r={2.5} />
          </G>
        </>
      )}
      {scene === 'aurora' && (
        <>
          <Fx kind="driftA">
            <Path d="M-40 120 C40 60 120 160 200 90 C260 40 320 120 380 70 L380 200 C320 230 260 160 200 210 C120 270 40 170 -40 230 Z" fill="#5FD3A8" opacity={0.16} />
          </Fx>
          <Fx kind="driftB">
            <Path d="M-40 170 C60 110 140 210 220 140 C280 100 330 170 380 130 L380 230 C320 260 260 200 200 250 C120 300 50 220 -40 270 Z" fill="#9C84E8" opacity={0.14} />
          </Fx>
          <G fill="#F2E9D8">
            <TwinkleDot cx={30} cy={60} r={1.3} />
            <TwinkleDot cx={230} cy={40} r={1.2} delay={700} />
            <TwinkleDot cx={320} cy={250} r={1.3} delay={1400} />
          </G>
        </>
      )}
      {scene === 'advent' && (
        <>
          <G fill="#F2A93B">
            <Fx kind="bokeh"><Circle cx={40} cy={110} r={18} /></Fx>
            <Fx kind="bokeh" delay={1600}><Circle cx={300} cy={150} r={24} /></Fx>
            <Fx kind="bokeh" delay={3200}><Circle cx={90} cy={300} r={14} /></Fx>
            <Fx kind="bokeh" delay={1600}><Circle cx={262} cy={104} r={12} /></Fx>
            <Fx kind="bokeh"><Circle cx={210} cy={190} r={10} /></Fx>
            <Fx kind="bokeh" delay={3200}><Circle cx={320} cy={330} r={16} /></Fx>
          </G>
          {/* it hangs just under the ceiling of the box */}
          <G transform="translate(0 26)">
            <Path d="M-10 28 Q85 78 171 40 Q257 78 352 28" stroke="#2F5B3A" strokeWidth={10} fill="none" strokeLinecap="round" />
            <G fill="#C0453A">
              <Circle cx={40} cy={46} r={4} />
              <Circle cx={110} cy={62} r={4} />
              <Circle cx={171} cy={40} r={4} />
              <Circle cx={232} cy={62} r={4} />
              <Circle cx={302} cy={46} r={4} />
            </G>
          </G>
          <Rect x={-60} y={360} width={462} height={80} fill="#24180F" />
        </>
      )}
      {scene === 'harvest' && (
        <>
          <Rect x={-60} y={-180} width={462} height={620} fill="#140F2A" />
          <Rect x={-60} y={150} width={462} height={170} fill="#5A2F4A" opacity={0.28} />
          <G fill="#F2E9D8">
            <TwinkleDot cx={30} cy={40} r={1.3} />
            <TwinkleDot cx={90} cy={96} r={1.1} delay={900} />
            <TwinkleDot cx={150} cy={34} r={1.4} delay={1800} />
            <TwinkleDot cx={310} cy={150} r={1.1} delay={900} />
            <TwinkleDot cx={22} cy={170} r={1.2} />
          </G>
          <Fx kind="glowMoon">
            <Circle cx={248} cy={84} r={70} fill="#F6E2B0" opacity={0.2} />
          </Fx>
          <Circle cx={248} cy={84} r={30} fill="#F4E3B5" />
          <G fill="#E3CC92" opacity={0.6}>
            <Circle cx={239} cy={76} r={5} />
            <Circle cx={256} cy={94} r={4} />
          </G>
          <Path d="M-60 304 L0 300 C60 272 130 288 190 280 C250 272 300 288 342 280 L402 284 L402 440 L-60 440 Z" fill="#2A1B3A" />
          <G fill="#1E1430">
            <Rect x={44} y={262} width={22} height={18} />
            <Polygon points="42,263 55,251 68,263" />
            <Rect x={51} y={238} width={8} height={14} />
            <Polygon points="50,239 55,226 60,239" />
          </G>
          <Fx kind="candle">
            <Rect x={50} y={268} width={4} height={7} rx={2} fill="#F2C462" />
          </Fx>
          <Path d="M-60 366 L0 360 C80 336 170 352 250 338 C300 330 330 340 342 336 L402 340 L402 440 L-60 440 Z" fill="#22162F" />
          <Fx kind="mist">
            <Ellipse cx={120} cy={340} rx={140} ry={12} fill="#8A6FA6" opacity={0.12} />
          </Fx>
          <G transform="translate(60 392)">
            <Ellipse cx={-10} cy={0} rx={11} ry={13} fill="#C9672A" />
            <Ellipse cx={10} cy={0} rx={11} ry={13} fill="#C9672A" />
            <Ellipse cx={0} cy={0} rx={13} ry={14} fill="#E07E34" />
            <Rect x={-2} y={-18} width={4} height={6} fill="#4A2E1A" />
          </G>
          <G transform="translate(282 398) scale(0.85)">
            <Ellipse cx={-10} cy={0} rx={11} ry={13} fill="#C9672A" />
            <Ellipse cx={10} cy={0} rx={11} ry={13} fill="#C9672A" />
            <Ellipse cx={0} cy={0} rx={13} ry={14} fill="#E07E34" />
            <Rect x={-2} y={-18} width={4} height={6} fill="#4A2E1A" />
            <Fx kind="candle">
              <Path d="M-8 -4 L-4 -8 L0 -4 Z M8 -4 L4 -8 L0 -4 Z" fill="#FFE08A" />
              <Path d="M-8 5 Q0 11 8 5 Q0 8 -8 5 Z" fill="#FFE08A" />
            </Fx>
          </G>
          <G fill="#E8873A">
            <Fx kind="firefly"><Circle cx={40} cy={330} r={2} /></Fx>
            <Fx kind="firefly" delay={1300}><Circle cx={170} cy={310} r={2.2} /></Fx>
            <Fx kind="firefly" delay={2600}><Circle cx={300} cy={340} r={2} /></Fx>
          </G>
          <Fx kind="leafFallH">
            <Ellipse cx={70} cy={-8} rx={5} ry={3} fill="#D9762E" />
          </Fx>
          <Fx kind="leafFallH" delay={3000}>
            <Ellipse cx={210} cy={-8} rx={5} ry={3} fill="#C9433A" />
          </Fx>
        </>
      )}
      {scene === 'easter' && (
        <>
          <Rect x={-60} y={190} width={462} height={130} fill="#E8A9A0" opacity={0.12} />
          <Rect x={-60} y={260} width={462} height={90} fill="#F2C462" opacity={0.1} />
          <Fx kind="glow">
            <Circle cx={171} cy={352} r={70} fill="#F7E3B5" />
          </Fx>
          <Circle cx={171} cy={352} r={34} fill="#FFF3C4" opacity={0.85} />
          <Path d="M-60 366 L-10 360 C80 330 140 340 200 352 C260 364 300 340 360 336 L402 340 L402 440 L-60 440 Z" fill="#3A2E48" />
          <Path d="M50 328 L50 346 M45 333 L55 333 M64 324 L64 344 M59 329 L69 329 M78 328 L78 344 M73 333 L83 333" stroke="#1E1830" strokeWidth={2} />
        </>
      )}
    </G>
  );
}

/**
 * The static-plus-twinkling backdrop for each scene, and the box it is the far end of: its floor and its walls
 * (NookBox.tsx), with the shadows that fall on them. `opening`: how much of it can be seen, in the nook's units. Only that
 * is painted.
 */
export function SceneBackdrop({ scene, opening = WHOLE, casts, lamps }: { scene: SceneId; opening?: Opening; casts?: readonly Cast[]; lamps?: number }) {
  const px = useContext(NookScale);
  const { x, w } = opening;
  const y = Math.floor(ceilingOf(opening));
  const h = opening.y + opening.h - y;
  return (
    <>
      <LayeredSvg width={w * px} height={h * px} viewBox={`${x} ${y} ${w} ${h}`} style={{ position: 'absolute', left: x * px, top: y * px }}>
        <SceneArt scene={scene} />
      </LayeredSvg>
      <NookBox scene={scene} opening={opening} casts={casts} lamps={lamps} />
    </>
  );
}

const WEB_SPOKES =
  'M171 230 L431 230 M171 230 L354.8 413.8 M171 230 L171 490 M171 230 L-12.8 413.8 M171 230 L-89 230 M171 230 L-12.8 46.2 M171 230 L171 -30 M171 230 L354.8 46.2';
const RINGS = [
  'M231 230 Q206 240 213.4 272.4 Q181 268 171 290 Q161 268 128.6 272.4 Q136 240 111 230 Q136 220 128.6 187.6 Q161 192 171 170 Q181 192 213.4 187.6 Q206 220 231 230 Z',
  'M276 230 Q236 244 245.2 304.2 Q190 296 171 335 Q152 296 96.8 304.2 Q106 244 66 230 Q106 216 96.8 155.8 Q152 164 171 125 Q190 164 245.2 155.8 Q236 216 276 230 Z',
  'M326 230 Q270 250 280.6 339.6 Q200 328 171 385 Q142 328 61.4 339.6 Q72 250 16 230 Q72 210 61.4 120.4 Q142 132 171 75 Q200 132 280.6 120.4 Q270 210 326 230 Z',
];
const PLUS_SPOTS: [number, number][] = [
  [276, 230], [245.2, 304.2], [171, 335], [96.8, 304.2], [66, 230], [96.8, 155.8], [171, 125], [245.2, 155.8],
];
const NODE_SPOTS: [number, number, number, number][] = [
  [276, 230, 1.8, 0], [96.8, 155.8, 1.6, 700], [171, 335, 1.8, 1400], [280.6, 120.4, 1.5, 700],
  [61.4, 339.6, 1.6, 0], [16, 230, 1.4, 1400], [231, 230, 1.4, 0], [111, 230, 1.4, 700],
];

/** The prayer web: a mandala that gains rings with prayers offered, plus the four flows from the corner stats. */
/** The great web (rings, spokes and the twinkles on them) and the prayer lights (lines and travelling lights), each optional. */
// This used to be one drawing, and the dashes marching through it repainted all of it, the size of the nook, 60 times a
// second. Now every moving part is a picture painted once and then only slid or faded.
export function PrayerWeb({ level, web = true, lights = true }: { level: 1 | 2 | 3 | 4; web?: boolean; lights?: boolean }) {
  const px = useContext(NookScale);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: NOOK_W * px, height: NOOK_H * px }}>
      {lights && level >= 4 ? (
        <NookSheet>
          <Defs>
            <RadialGradient id="webglow">
              <Stop offset="0" stopColor="#F2C462" stopOpacity={0.45} />
              <Stop offset="1" stopColor="#F2C462" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Fx kind="bigglow">
            <Circle cx={171} cy={230} r={210} fill="url(#webglow)" />
          </Fx>
        </NookSheet>
      ) : null}
      {web ? <GreatWeb level={level} /> : null}
      {lights ? <PrayerLights level={level} /> : null}
    </View>
  );
}

const WEB_LINES = [WEB_SPOKES, ...RINGS];
/** The web comes up ring by ring, each a little after the one inside it. */
const WEB_FADE_MS = 2600;
const WEB_FADE_GAP = 350;
/** When all of it is there it becomes one picture: just as its shimmer (4000 ms) comes round, so nothing jumps. */
const WEB_SETTLED_MS = 4000;

function GreatWeb({ level }: { level: 1 | 2 | 3 | 4 }) {
  const showing = useMotionEnabled(true);
  const [settled, setSettled] = useState(!showing);
  useEffect(() => {
    if (settled) return;
    const timer = setTimeout(() => setSettled(true), showing ? WEB_SETTLED_MS : 0);
    return () => clearTimeout(timer);
  }, [settled, showing]);
  const drawn = (lines: string[]) => (
    <NookSheet>
      <Fx kind="shimmer">
        <G fill="none" stroke="#8FC6A9" strokeOpacity={level === 1 ? 0.2 : level === 2 ? 0.28 : 0.36} strokeWidth={level >= 3 ? 1.3 : 1}>
          {lines.map(d => <Path key={d} d={d} />)}
        </G>
      </Fx>
    </NookSheet>
  );
  return (
    <>
      {settled ? drawn(WEB_LINES) : WEB_LINES.map((d, i) => <ComeUp key={d} delay={i * WEB_FADE_GAP}>{drawn([d])}</ComeUp>)}
      {level >= 2 ? (
        <NookSheet>
          <G fill="#DDF3E8">
            {NODE_SPOTS.map(([x, y, r, d], i) => (
              <TwinkleDot key={i} cx={x} cy={y} r={r} delay={d} />
            ))}
          </G>
          {level >= 3 ? PLUS_SPOTS.map(([x, y], i) => (
            <G key={i} transform={`translate(${x} ${y})`}>
              <Fx kind="twinkle" delay={(i % 3) * 700}>
                <Path d="M-5 0 L5 0 M0 -6 L0 6" stroke="#F2C462" strokeWidth={1.6} strokeLinecap="round" />
              </Fx>
            </G>
          )) : null}
        </NookSheet>
      ) : null}
    </>
  );
}

/** Fades what is in it up once. */
function ComeUp({ delay, children }: { delay: number; children: React.ReactNode }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(delay, withTiming(1, { duration: WEB_FADE_MS, easing: Easing.out(Easing.quad) })));
    return () => cancelAnimation(shown);
  }, [shown, delay]);
  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/** The corner stats, where the prayer lights come from, and the middle of the web, where they go. */
const LIGHT_FROM: [number, number][] = [[74, 52], [268, 52], [74, 388], [268, 388]];
const LIGHT_TO: [number, number] = [171, 230];
/** A light's way to the middle in three seconds, fading in and out. (Steady going with an eased fade: the fade is written out in short straight pieces.) */
const LIGHT_WAYS: Preset[] = LIGHT_FROM.map(([x, y]) => {
  const fade = [[0, 0], [0.0825, 0.1464], [0.165, 0.5], [0.2475, 0.8536], [0.33, 1], [0.5, 1], [0.66, 1], [0.745, 0.8536], [0.83, 0.5], [0.915, 0.1464], [1, 0]];
  return { dur: 3000, linear: true, rest: 0.5, stops: fade.map(([at]) => at), poses: fade.map(([at, o]) => ({ o, tx: (LIGHT_TO[0] - x) * at, ty: (LIGHT_TO[1] - y) * at })) };
});

/** The travelling is what this piece is, so it goes on in the decorator too, where everything else holds still. */
function PrayerLights({ level }: { level: 1 | 2 | 3 | 4 }) {
  return (
    <PetMotion.Provider value>
      <MarchingLines />
      {/* A light that crosses the nook steps visibly at 30 a second, so these run at 60. */}
      <SmoothMotion.Provider value>
        <NookSheet>
          {LIGHT_FROM.slice(0, level >= 2 ? 4 : 1).map(([x, y], i) => (
            <FxLoop key={i} preset={LIGHT_WAYS[i]} delay={i * 750}>
              <Circle cx={x} cy={y} r={3} fill="#F2C462" />
            </FxLoop>
          ))}
        </NookSheet>
      </SmoothMotion.Provider>
    </PetMotion.Provider>
  );
}

/** One dash and the gap after it, in nook units: how far the dashes march before they are where they started. */
const DASH = 12;
const DASH_MS = 1400;
/** Half a dash's width: its round end sticks out of the line by this much. */
const DASH_CAP = 0.75;

/** The dashes marching to the middle: each line is a strip of dashes painted once, sliding along behind a slot. */
function MarchingLines() {
  const px = useContext(NookScale);
  const p = useLoop(DASH_MS, 0, useMotionEnabled(true), 0, false);
  const march = useAnimatedStyle(() => ({ transform: [{ translateX: DASH * px * p.get() }] }));
  const deep = Math.ceil(DASH_CAP * 2 * px) + 2;
  return LIGHT_FROM.map(([x, y]) => {
    const [dx, dy] = [LIGHT_TO[0] - x, LIGHT_TO[1] - y];
    const long = Math.hypot(dx, dy);
    const strip = long + DASH + DASH_CAP * 2;
    return (
      <View key={`${x} ${y}`} pointerEvents="none" style={{
        position: 'absolute', left: (x - DASH_CAP) * px, top: y * px - deep / 2, width: (long + DASH_CAP * 2) * px, height: deep, overflow: 'hidden',
        transformOrigin: [DASH_CAP * px, deep / 2, 0], transform: [{ rotate: `${(Math.atan2(dy, dx) * 180) / Math.PI}deg` }],
      }}>
        <Animated.View style={[{ position: 'absolute', left: -DASH * px, top: 0, width: strip * px, height: deep }, march]}>
          <Svg width={strip * px} height={deep} viewBox={`${-DASH - DASH_CAP} ${-deep / 2 / px} ${strip} ${deep / px}`}>
            <Path d={`M${-DASH} 0 L${long} 0`} stroke="#8FC6A9" strokeWidth={DASH_CAP * 2} strokeOpacity={0.65} strokeLinecap="round" strokeDasharray={`3 ${DASH - 3}`} />
          </Svg>
        </Animated.View>
      </View>
    );
  });
}

const BATS: [number, number, number, number][] = [
  [171, 72, 1.1, 0],
  [146, 100, 0.85, 800],
  [198, 92, 0.95, 1600],
];
/** A gentle droop along the top of the nook, for the candy corn garland. */
const garlandY = (x: number) => 4 + 20 * Math.sin((Math.PI * (x - 10)) / 322);
const GARLAND_POINTS: [number, number][] = Array.from({ length: 11 }, (_, i) => {
  const x = 20 + i * 30.2;
  return [x, garlandY(x)];
});
const GARLAND_PATH = Array.from({ length: 33 }, (_, i) => {
  const x = 10 + i * 10.06;
  return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${garlandY(x).toFixed(1)}`;
}).join(' ');
const LEAF_COLORS = ['#C9433A', '#E8913A', '#F2C462'];
const WREATH_LEAVES: [number, number, number, string][] = Array.from({ length: 12 }, (_, i) => {
  const a = (i * 30 * Math.PI) / 180;
  return [292 + 22 * Math.cos(a), 100 + 22 * Math.sin(a), i * 30 + 90, LEAF_COLORS[i % 3]];
});

type ItemArtProps = {
  id: string;
  lanternBright: boolean;
  leafOn: boolean;
  hangFast: boolean;
};

/** One piece of decor, drawn at its original spot in the 342x440 nook. The caller moves it with a transform. */
export function ItemArt({ id, lanternBright, leafOn, hangFast }: ItemArtProps) {
  'use no memo';
  if (isCollectionDecor(id)) return <CollectionDecorPiece id={id} />;
  const swing = hangFast ? 'swingFast' : 'swing';
  if (id === 'lantern') {
    return (
      <>
        <ArtSpace>
          <Fx kind={lanternBright ? 'glowb' : 'glow'}>
            <Circle cx={112} cy={476} r={lanternBright ? 50 : 34} fill="#F2C462" />
          </Fx>
        </ArtSpace>
        <ArtPiece id={id} />
      </>
    );
  }
  if (hasArtPiece(id)) return <ArtPiece id={id} />;
  switch (id) {
    case 'glass':
      return (
        <>
          <Path d="M14 440 L14 120 A157 110 0 0 1 328 120 L328 440" stroke="#C9A24B" strokeWidth={4} fill="none" opacity={0.85} />
          <Circle cx={40} cy={60} r={5} fill="#8FC6A9" />
          <Circle cx={90} cy={24} r={5} fill="#E8998A" />
          <Circle cx={171} cy={10} r={6} fill="#F2C462" />
          <Circle cx={252} cy={24} r={5} fill="#9C84E8" />
          <Circle cx={302} cy={60} r={5} fill="#8FC6A9" />
        </>
      );
    case 'tapestry':
      return (
        <>
          <Path d="M20 128 L84 128" stroke="#8A6A45" strokeWidth={3} strokeLinecap="round" />
          <Rect x={26} y={130} width={52} height={92} rx={3} fill="#3A2A4A" />
          <Rect x={31} y={135} width={42} height={82} rx={2} fill="none" stroke="#C9A24B" strokeWidth={1.5} />
          <SvgText x={52} y={170} textAnchor="middle" fontSize={22} fill="#F2C462">Α</SvgText>
          <SvgText x={52} y={204} textAnchor="middle" fontSize={22} fill="#F2C462">Ω</SvgText>
          <Path d="M30 222 L30 230 M38 222 L38 230 M46 222 L46 230 M54 222 L54 230 M62 222 L62 230 M70 222 L70 230" stroke="#C9A24B" strokeWidth={1.5} />
        </>
      );
    case 'lamp':
      return (
        <>
          <Path d="M171 0 L171 104" stroke="#8A6A45" strokeWidth={2} strokeDasharray="3 2" />
          <Fx kind={swing} ox={171} oy={0}>
            <Fx kind="glow">
              <Circle cx={171} cy={112} r={28} fill="#F2A93B" />
            </Fx>
            <Path d="M148 110 Q171 128 194 110 L188 104 L154 104 Z" fill="#B5734A" />
            <Path d="M188 104 L198 100 L194 108 Z" fill="#B5734A" />
            <Fx kind="flicker" ox={198} oy={100}>
              <Ellipse cx={198} cy={94} rx={3.5} ry={6.5} fill="#FFE08A" />
            </Fx>
          </Fx>
        </>
      );
    case 'mobile':
      return (
        <>
          <Path d="M171 0 L171 96" stroke="#C9A24B" strokeWidth={1.5} />
          <Fx kind={swing} ox={171} oy={0}>
            <Path d="M128 96 L214 96 M136 96 L136 116 M171 96 L171 124 M206 96 L206 112" stroke="#C9A24B" strokeWidth={1.5} fill="none" />
            <TwinkleStar x={126} y={114} fill="#F2C462" />
            <TwinkleStar x={161} y={122} fill="#F7E3B5" delay={700} />
            <TwinkleStar x={196} y={110} fill="#F2C462" delay={1400} />
          </Fx>
        </>
      );
    case 'chimes':
      return (
        <>
          <Path d="M171 0 L171 92" stroke="#C9A24B" strokeWidth={1.5} />
          <Fx kind={swing} ox={171} oy={0}>
            <Ellipse cx={171} cy={94} rx={22} ry={5} fill="#C9A24B" />
            <G fill="#B5DCC6" opacity={0.9}>
              <Rect x={152} y={98} width={4} height={30} rx={2} />
              <Rect x={162} y={98} width={4} height={40} rx={2} />
              <Rect x={176} y={98} width={4} height={34} rx={2} />
              <Rect x={186} y={98} width={4} height={26} rx={2} />
            </G>
            <Circle cx={171} cy={126} r={4} fill="#C9A24B" />
          </Fx>
        </>
      );
    case 'cushion':
      return (
        <>
          <Rect x={104} y={270} width={134} height={34} rx={14} fill="#1E2E5A" stroke="#C9A24B" strokeWidth={2} />
          <Rect x={112} y={273} width={118} height={10} rx={5} fill="#2A3E72" />
          <G fill="#F2C462">
            <Circle cx={104} cy={272} r={4} />
            <Circle cx={238} cy={272} r={4} />
            <Circle cx={104} cy={302} r={4} />
            <Circle cx={238} cy={302} r={4} />
          </G>
        </>
      );
    case 'wreath':
      return (
        <>
          <Ellipse cx={171} cy={288} rx={96} ry={22} fill="#1E3326" />
          <G fill="#8DAA62">
            <Ellipse cx={267} cy={288} rx={9} ry={4} transform="rotate(90 267 288)" />
            <Ellipse cx={248.7} cy={300.9} rx={9} ry={4} transform="rotate(-30 248.7 300.9)" />
            <Ellipse cx={200.7} cy={308.9} rx={9} ry={4} />
            <Ellipse cx={141.3} cy={308.9} rx={9} ry={4} />
            <Ellipse cx={93.3} cy={300.9} rx={9} ry={4} transform="rotate(30 93.3 300.9)" />
            <Ellipse cx={75} cy={288} rx={9} ry={4} transform="rotate(90 75 288)" />
            <Ellipse cx={93.3} cy={275.1} rx={9} ry={4} transform="rotate(-30 93.3 275.1)" />
            <Ellipse cx={141.3} cy={267.1} rx={9} ry={4} />
            <Ellipse cx={200.7} cy={267.1} rx={9} ry={4} />
            <Ellipse cx={248.7} cy={275.1} rx={9} ry={4} transform="rotate(30 248.7 275.1)" />
          </G>
          <G fill="#FFFBF2">
            <Circle cx={171} cy={310} r={4} />
            <Circle cx={120} cy={306} r={3.5} />
            <Circle cx={222} cy={306} r={3.5} />
            <Circle cx={84} cy={281} r={3} />
            <Circle cx={258} cy={281} r={3} />
            <Circle cx={171} cy={266} r={3.5} />
          </G>
        </>
      );
    case 'pilgrimlantern':
      // Earned on the Quests page: the guide's own lantern, hanging from a shepherd's crook.
      return (
        <>
          <Path d="M54 342 L56 262" stroke="#7A5232" strokeWidth={5} strokeLinecap="round" />
          <Path d="M56 264 C56 246 78 244 78 260" stroke="#7A5232" strokeWidth={5} fill="none" strokeLinecap="round" />
          <Ellipse cx={55} cy={342} rx={12} ry={3} fill="#5A3A24" />
          <Fx kind="swing" ox={78} oy={260}>
            <Path d="M78 260 L78 270" stroke="#C9A24B" strokeWidth={1.6} />
            <SoftGlow cx={78} cy={288} r={lanternBright ? 44 : 32} color="#F2C462" kind={lanternBright ? 'glowb' : 'glow'} />
            <Polygon points="69,276 78,268 87,276" fill="#C9A24B" />
            <Rect x={69} y={276} width={18} height={26} rx={3} fill="#2A2236" stroke="#C9A24B" strokeWidth={2} />
            <Path d="M78 280 V298 M73 285 H83" stroke="#C9A24B" strokeWidth={1.2} opacity={0.6} />
            <Fx kind="flicker" ox={78} oy={296}>
              <Ellipse cx={78} cy={290} rx={3.6} ry={6} fill="#FFE08A" />
            </Fx>
            <Rect x={67} y={301} width={22} height={4} rx={2} fill="#C9A24B" />
          </Fx>
        </>
      );
    case 'censer':
      return (
        <>
          <Fx kind="smoke"><Path d="M70 290 C62 272 78 258 70 240" stroke="#E6E9EE" strokeWidth={3} fill="none" strokeLinecap="round" /></Fx>
          <Fx kind="smoke" delay={1100}><Path d="M72 290 C80 274 64 260 72 242" stroke="#E6E9EE" strokeWidth={3} fill="none" strokeLinecap="round" /></Fx>
          <Fx kind="smoke" delay={2200}><Path d="M69 290 C60 276 76 264 68 248" stroke="#E6E9EE" strokeWidth={2.5} fill="none" strokeLinecap="round" /></Fx>
          <Rect x={66} y={318} width={8} height={22} fill="#8A6A45" />
          <Ellipse cx={70} cy={341} rx={14} ry={3.5} fill="#8A6A45" />
          <Path d="M54 306 Q70 328 86 306 Z" fill="#B9BFC9" />
          <Path d="M56 306 Q70 288 84 306 Z" fill="#D6DBE2" />
          <Circle cx={70} cy={292} r={3} fill="#C9A24B" />
        </>
      );
    case 'plant':
      return (
        <>
          <Fx kind="sway" ox={287} oy={296}>
            <Ellipse cx={287} cy={282} rx={5} ry={15} fill="#8DAA62" />
            <Ellipse cx={276} cy={290} rx={5} ry={13} fill="#6E8B4E" transform="rotate(-45 276 290)" />
            <Ellipse cx={298} cy={290} rx={5} ry={13} fill="#6E8B4E" transform="rotate(45 298 290)" />
            <Ellipse cx={281} cy={272} rx={4} ry={10} fill="#6E8B4E" transform="rotate(-20 281 272)" />
          </Fx>
          <Rect x={269} y={306} width={36} height={8} rx={3} fill="#C98760" />
          <Polygon points="272,314 302,314 298,342 276,342" fill="#B5734A" />
          {leafOn && <FallingLeaf />}
        </>
      );
    case 'scripture':
      return (
        <>
          <Fx kind="glow">
            <Circle cx={285} cy={282} r={24} fill="#F2C462" />
          </Fx>
          <Path d="M272 342 L285 300 L298 342" stroke="#8A6A45" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d="M264 298 L285 292 L285 270 L264 276 Z" fill="#F3EBDD" />
          <Path d="M306 298 L285 292 L285 270 L306 276 Z" fill="#FFF8EC" />
          <Path d="M268 282 L281 278 M268 287 L281 283 M289 278 L302 282 M289 283 L302 287" stroke="#C9B89A" strokeWidth={1.2} />
        </>
      );
    case 'jackolantern':
      return (
        <>
          <Fx kind="glowP">
            <Circle cx={70} cy={318} r={34} fill="#F2A93B" />
          </Fx>
          <Ellipse cx={58} cy={320} rx={13} ry={16} fill="#C9672A" />
          <Ellipse cx={82} cy={320} rx={13} ry={16} fill="#C9672A" />
          <Ellipse cx={70} cy={320} rx={15} ry={17} fill="#E07E34" />
          <Rect x={68} y={299} width={4} height={7} fill="#4A2E1A" />
          <Fx kind="candle">
            <Path d="M62 316 L66 312 L70 316 Z M78 316 L74 312 L70 316 Z" fill="#FFE08A" />
            <Path d="M62 325 Q70 331 78 325 Q70 328 62 325 Z" fill="#FFE08A" />
          </Fx>
        </>
      );
    case 'hay':
      return (
        <>
          <Rect x={176} y={298} width={78} height={34} rx={8} fill="#D9B24A" />
          <Path d="M180 306 H250 M180 314 H250 M180 322 H250" stroke="#B8902E" strokeWidth={1.4} />
          <Path d="M188 298 l4 -7 M200 298 l-2 -8 M214 298 l3 -7 M228 298 l-3 -8 M240 298 l4 -7" stroke="#E8C86A" strokeWidth={1.6} strokeLinecap="round" />
          <Path d="M196 298 V332 M232 298 V332" stroke="#9C7424" strokeWidth={2} />
        </>
      );
    case 'wheat':
      return (
        <Fx kind="sheaf" ox={318} oy={342}>
          <Path d="M308 342 L312 286 M316 342 L318 280 M324 342 L324 288" stroke="#C9A24B" strokeWidth={2.5} strokeLinecap="round" />
          <G fill="#F2C462">
            <Ellipse cx={312} cy={282} rx={4} ry={9} />
            <Ellipse cx={318} cy={276} rx={4} ry={9} />
            <Ellipse cx={324} cy={284} rx={4} ry={9} />
          </G>
          <Path d="M308 322 L326 322" stroke="#C9433A" strokeWidth={3} />
        </Fx>
      );
    case 'bats':
      return (
        <>
          {BATS.map(([x, y, s, d], i) => (
            <Fx key={i} kind="bobH" delay={d}>
              <G transform={`translate(${x} ${y}) scale(${s})`}>
                <Fx kind="wingBeat" ox={0} oy={0}>
                  <Path d="M0 0 Q-10 -9 -20 -3 Q-14 0 -12 6 Q-6 2 0 6 Q6 2 12 6 Q14 0 20 -3 Q10 -9 0 0 Z" fill="#241A38" />
                </Fx>
                <Ellipse cx={0} cy={2} rx={4} ry={6} fill="#241A38" />
                <Path d="M-3 -3 L-4 -8 L-1 -4 M3 -3 L4 -8 L1 -4" fill="#241A38" />
                <Circle cx={-1.6} cy={-1} r={0.9} fill="#F2C462" />
                <Circle cx={1.6} cy={-1} r={0.9} fill="#F2C462" />
              </G>
            </Fx>
          ))}
        </>
      );
    case 'garland':
      return (
        <Fx kind="swing" ox={171} oy={0}>
          <Path d={GARLAND_PATH} stroke="#8A6A45" strokeWidth={2} fill="none" />
          {GARLAND_POINTS.map(([x, y], i) => (
            <G key={i}>
              <Polygon points={`${x - 7},${y} ${x + 7},${y} ${x},${y + 18}`} fill="#E8913A" />
              <Polygon points={`${x - 7},${y} ${x + 7},${y} ${x + 4.7},${y + 6} ${x - 4.7},${y + 6}`} fill="#F2C462" />
              <Polygon points={`${x - 2.3},${y + 12} ${x + 2.3},${y + 12} ${x},${y + 18}`} fill="#FFFBF2" />
            </G>
          ))}
        </Fx>
      );
    case 'autumnwreath':
      return (
        <>
          <Circle cx={292} cy={100} r={22} fill="none" stroke="#6E8B4E" strokeWidth={6} />
          {WREATH_LEAVES.map(([x, y, rot, c], i) => (
            <Ellipse key={i} cx={x} cy={y} rx={7} ry={3.4} fill={c} transform={`rotate(${rot} ${x} ${y})`} />
          ))}
          <G transform="translate(292 124)">
            <Ellipse cx={-4} cy={0} rx={5} ry={6} fill="#C9672A" />
            <Ellipse cx={4} cy={0} rx={5} ry={6} fill="#C9672A" />
            <Ellipse cx={0} cy={0} rx={6} ry={6.5} fill="#E07E34" />
            <Rect x={-1} y={-9} width={2} height={3} fill="#4A2E1A" />
          </G>
        </>
      );
    case 'web':
      return (
        <>
          <Path d="M0 0 L70 70 M0 0 L92 30 M0 0 L30 92" stroke="#F2E9D8" strokeOpacity={0.35} strokeWidth={1} />
          <Path d="M45 5 Q40 40 5 45 M75 8 Q66 66 8 75 M105 12 Q92 92 12 105" stroke="#F2E9D8" strokeOpacity={0.3} strokeWidth={1} fill="none" />
          <Fx kind="swing" ox={70} oy={0}>
            <Path d="M70 0 L70 48" stroke="#F2E9D8" strokeOpacity={0.5} strokeWidth={1} />
            <Circle cx={70} cy={52} r={4.5} fill="#1A1228" />
            <Path d="M66 50 L61 46 M66 53 L60 54 M74 50 L79 46 M74 53 L80 54" stroke="#1A1228" strokeWidth={1.2} strokeLinecap="round" />
            <Circle cx={68.6} cy={51} r={0.9} fill="#F2C462" />
            <Circle cx={71.4} cy={51} r={0.9} fill="#F2C462" />
          </Fx>
        </>
      );
    default:
      return null;
  }
}

type EffectsProps = { warmLight: boolean; easterSet: boolean; sanctuarySet: boolean };

/** Whole-nook effects that are not tied to one piece: warm light motes, drifting petals, set-bonus sparks. */
export function NookEffects({ warmLight, easterSet, sanctuarySet }: EffectsProps) {
  if (!warmLight && !easterSet && !sanctuarySet) return null;
  return (
    <NookSheet>
      {warmLight && (
        <G fill="#FFE08A">
          <Fx kind="mote"><Circle cx={132} cy={262} r={2} /></Fx>
          <Fx kind="mote" delay={1300}><Circle cx={212} cy={270} r={1.8} /></Fx>
          <Fx kind="mote" delay={2600}><Circle cx={178} cy={230} r={1.6} /></Fx>
        </G>
      )}
      {easterSet && (
        <G fill="#FFFBF2">
          <Fx kind="petal"><Ellipse cx={-10} cy={120} rx={5} ry={3} /></Fx>
          <Fx kind="petal" delay={3000}><Ellipse cx={-10} cy={200} rx={5} ry={3} /></Fx>
          <Fx kind="petal" delay={6000}><Ellipse cx={-10} cy={160} rx={4} ry={2.5} /></Fx>
        </G>
      )}
      {sanctuarySet && (
        <G fill="#F2C462">
          <Fx kind="spark"><Circle cx={10} cy={420} r={2} /></Fx>
          <Fx kind="spark" delay={1000}><Circle cx={332} cy={400} r={2} /></Fx>
          <Fx kind="spark" delay={2000}><Circle cx={12} cy={300} r={1.8} /></Fx>
          <Fx kind="spark" delay={1000}><Circle cx={330} cy={260} r={1.8} /></Fx>
          <Fx kind="spark"><Circle cx={331} cy={180} r={1.6} /></Fx>
          <Fx kind="spark" delay={2000}><Circle cx={11} cy={160} r={1.6} /></Fx>
        </G>
      )}
    </NookSheet>
  );
}

/** A full-size drawing layer for one piece, so each piece can be moved on its own. */
/** `bleed` is how far the piece's canvas reaches past the nook, so art past the edge isn't cut off when it's dragged in. */
export function ItemLayer({ bleed, children }: { bleed: number; children: React.ReactNode }) {
  const px = useContext(NookScale);
  const width = NOOK_W + bleed * 2;
  const height = NOOK_H + bleed * 2;
  return (
    <LayeredSvg width={width * px} height={height * px} viewBox={`${-bleed} ${-bleed} ${width} ${height}`} style={{ position: 'absolute', left: -bleed * px, top: -bleed * px }} pointerEvents="none">
      {children}
    </LayeredSvg>
  );
}

/** The leaf that drops from the fig plant when tapped: one-shot fall, spin and fade. */
function FallingLeaf() {
  'use no memo';
  return (
    <FallOnce>
      <Ellipse cx={296} cy={286} rx={4} ry={8} fill="#8DAA62" />
    </FallOnce>
  );
}

const AnimG = Animated.createAnimatedComponent(G);

/**
 * The leaf after `k` of its fall, turning round its own middle. A browser goes by the three names. On a phone a drawing that
 * is moved like this knows only a matrix, and the leaf would fade away where it hangs: so it says the same again as one.
 */
function fallen(k: number) {
  'worklet';
  const turn = (170 * k * Math.PI) / 180;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const x = 296 + 16 * k;
  const y = 286 + 60 * k;
  return { translateX: 16 * k, translateY: 60 * k, rotation: 170 * k, opacity: 1 - k, matrix: [c, s, -s, c, x - 296 * c + 286 * s, y - 296 * s - 286 * c] };
}

function FallOnce({ children }: { children: React.ReactNode }) {
  const t = useSharedValue(0);
  React.useEffect(() => {
    t.set(withTiming(1, { duration: 1600, easing: Easing.in(Easing.quad) }));
  }, [t]);
  const animatedProps = useAnimatedProps(() => fallen(t.get()));
  return (
    <AnimG animatedProps={animatedProps} originX={296} originY={286}>
      {children}
    </AnimG>
  );
}

// LayeredSvg may look inside these (they have no hooks).
markArt(SceneArt, ItemArt, FallingLeaf);
