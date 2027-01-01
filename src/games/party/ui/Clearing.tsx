// Where a room meets: the clearing by the lake (src/games/scenes/PartyScene.tsx), with a fire in the middle of it.
// Daylight on the light themes, and a clear night on the dark ones. People are put on top of it by whoever uses it
// (`children`), and the board hangs over them.

import React, { memo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { Fx } from '@/components/pets/Fx';
import { LayeredSvg } from '@/components/pets/LayeredSvg';
import { mixColors, useTheme } from '@/components/saint/theme';

import { paintFor } from '../../paint';
import { PartyScene } from '../../scenes/PartyScene';
import { GF } from '../../ui';
import { SPOKEN } from '../letters';
import { readOut, spelled } from './words';

/** The clearing is this wide, and everything in it is placed in these units. */
export const WIDE = 350;
/** The painted scene is this wide, and grows with a phone that is wider (src/games/scenes/Scene.tsx). */
const SCENE = 390;

const DAY = { ground: '#CDD9AD', blade: '#9DB07C', ink: '#2A2118', soft: '#5F5440' };
const NIGHT: typeof DAY = { ground: '#21494B', blade: '#3E7170', ink: '#F4EFE0', soft: '#C9D6CB' };
/** The colours of the clearing in this theme, for the words that stand on it. */
export function useClearing(): typeof DAY {
  const { theme } = useTheme();
  return theme.isDark ? NIGHT : DAY;
}

/** How far above the foot of the picture the grass ends at `x`: a little uneven, the way grass does. */
const edge = (x: number): number => 9 + 3 * Math.sin(x / 29) + 2 * Math.sin(x / 11 + 1);
const TUFTS = [9, 31, 58, 77, 104, 139, 168, 201, 227, 262, 283, 311, 338] as const;

/**
 * It goes at the very top of a page, from edge to edge. `tall`: how high it is. `horizon`: how far down the grass
 * begins. `fire`: where its foot is, and how big it is (1 is about 70 across); `out` leaves only a wisp of smoke.
 * All of these are in units (WIDE of them across). `sky` is how much more sky there is above, behind the phone's own
 * clock, in dp: `children` are laid out below it. `won`: the evening is over, and there are lights between the tents.
 */
export function Clearing({
  width,
  tall,
  horizon,
  sky,
  fire,
  won = false,
  children,
}: {
  width: number;
  tall: number;
  horizon: number;
  sky: number;
  fire?: { x: number; y: number; s: number; out?: boolean };
  won?: boolean;
  children?: React.ReactNode;
}) {
  const k = width / WIDE;
  const f = fire ? 120 * fire.s * k : 0;
  const light = fire && !fire.out ? fire.s : 0;
  // (a whole number, so that no sliver of grass is left between the foot of the picture and the page)
  const high = Math.round(sky + tall * k);
  return (
    <View style={{ width, height: high }}>
      <Land width={width} high={high} sky={sky} tall={tall} horizon={horizon} light={light} x={light ? fire!.x : 0} y={light ? fire!.y : 0} won={won} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: sky, bottom: 0 }}>
        {fire ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: fire.x * k - f / 2, top: fire.y * k - f * 0.86 }}>
            <Fire size={f} out={fire.out} />
          </View>
        ) : null}
        {children}
      </View>
    </View>
  );
}

/**
 * The scene, the light of the fire on it, and the grass it ends in. Nothing in it moves, and it is drawn once: the
 * fire, and whoever comes and goes, are put on top.
 */
const Land = memo(function Land({ width, high, sky, tall, horizon, light, x, y, won }: { width: number; high: number; sky: number; tall: number; horizon: number; light: number; x: number; y: number; won: boolean }) {
  const { theme } = useTheme();
  const { width: screen } = useWindowDimensions();
  const c = useClearing();
  const k = width / WIDE;
  const scale = Math.max(1, screen / SCENE);
  // (on a tablet the page is narrower than the screen, and the land goes on to both sides of it)
  const beside = Math.max(0, (screen / k - WIDE) / 2);
  const steps = Math.ceil((WIDE + 2 * beside) / 10);
  const foot = Array.from({ length: steps + 1 }, (_, i) => -beside + i * 10).map(at => `L${at.toFixed(1)} ${(tall - edge(at)).toFixed(1)}`).join('');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: (width - screen) / 2, width: screen, height: high, overflow: 'hidden' }}>
      {/* (it stops just short of the foot, where the page has begun already: two edges on one line would show) */}
      <View style={{ height: high - 2, overflow: 'hidden' }}>
        <PartyScene height={high / scale} horizon={(sky + horizon * k) / scale} fade={0} mood={won ? 'won' : 'play'} />
      </View>
      <Svg width={screen} height={high} viewBox={`${-beside} ${-sky / k} ${WIDE + 2 * beside} ${high / k}`} style={StyleSheet.absoluteFill}>
        {light ? (
          <>
            <Defs>
              <RadialGradient id="partyglow" cx={x} cy={y} r={150 * light} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#F2A93B" stopOpacity={theme.isDark ? 0.55 : 0.42} />
                <Stop offset="0.45" stopColor="#F2A93B" stopOpacity={theme.isDark ? 0.16 : 0.12} />
                <Stop offset="1" stopColor="#F2A93B" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={x} cy={y} r={150 * light} fill="url(#partyglow)" />
          </>
        ) : null}
        <Path d={`M${-beside - 1} ${tall + 2}${foot}L${WIDE + beside + 10} ${tall + 2}Z`} fill={theme.bg} />
        <Path d={TUFTS.map(at => `M${at} ${(tall - edge(at) + 1).toFixed(1)}l-2.6 -6m2.6 6l0.4 -8m-0.4 8l3.2 -5.4`).join('')} stroke={c.blade} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
});

/**
 * A board on two ropes, hung from the top of the page, with a few words on it or the letters of a code. It is the same
 * pale plank that the other games write on (src/games/paint.ts). Under each letter is the word that it is read out
 * with (../letters.ts), for a friend across the room or on the phone.
 */
export function Board({ width, sky, code, words }: { width: number; sky: number; code?: string; words?: string }) {
  const { theme } = useTheme();
  const p = paintFor(theme.isDark);
  const k = width / WIDE;
  const rope = { width: 3 * k, height: sky + 20 * k, backgroundColor: p.boardShade };
  const nail = { width: 5 * k, height: 5 * k, borderRadius: 3 * k, backgroundColor: p.woodLine };
  const size = !words ? 0 : words.length < 14 ? 27 : words.length < 23 ? 21 : 18;
  const grain = (left: `${number}%`, right: `${number}%`, at: { top: number } | { bottom: number }) => <View style={[styles.grain, { left, right, backgroundColor: p.boardShade }, at]} />;
  const ink = { color: p.boardInk };
  return (
    <View style={[styles.hang, { top: -sky }]}>
      <View style={{ flexDirection: 'row', gap: 122 * k }}>
        <View style={rope} />
        <View style={rope} />
      </View>
      {/* the lower edge of the wood, and its face */}
      <View style={{ maxWidth: (words && words.length > 14 ? 304 : 236) * k, borderRadius: 12 * k, marginTop: -6 * k, paddingBottom: 4 * k, backgroundColor: p.boardShade }}>
        <View style={[styles.board, { minHeight: 54 * k, paddingHorizontal: (code ? 8 : 20) * k, paddingVertical: 4 * k, borderRadius: 12 * k, backgroundColor: p.board }]}>
          {grain('6%', '58%', { top: 9 * k })}
          {grain('56%', '7%', { top: 7 * k })}
          {/* (not where the small words are) */}
          {code ? null : grain('5%', '68%', { bottom: 8 * k })}
          {code ? null : grain('44%', '6%', { bottom: 10 * k })}
          <View style={[styles.nails, { top: 4.5 * k, gap: 120 * k }]}>
            <View style={nail} />
            <View style={nail} />
          </View>
          {code ? (
            <View accessible accessibilityRole="header" accessibilityLabel={`Room code: ${spelled(code)}`} accessibilityHint={`As in ${readOut(code)}`} style={{ flexDirection: 'row' }}>
              {[...code].map((letter, i) => (
                <View key={i} style={{ width: 48 * k, alignItems: 'center' }}>
                  <Text allowFontScaling={false} style={[styles.letter, ink, { fontSize: 39 * k, lineHeight: 43 * k }]}>{letter}</Text>
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.spoken, { color: mixColors(p.boardInk, p.board, 0.18), fontSize: 14 * k, lineHeight: 17 * k, marginBottom: 2 * k }]}>{SPOKEN[letter] ?? ''}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} numberOfLines={2} style={[styles.letter, ink, { fontSize: size * k, lineHeight: size * 1.25 * k }]}>{words}</Text>
          )}
        </View>
      </View>
    </View>
  );
}

/** The fire, in its ring of stones. Out, there is only a wisp of smoke. */
export function Fire({ size, out }: { size: number; out?: boolean }) {
  return (
    <LayeredSvg viewBox="0 0 120 120" width={size} height={size}>
      <Ellipse cx={60} cy={104} rx={50} ry={12} fill="#000000" opacity={0.16} />
      <G fill="#8F8880">
        <Ellipse cx={24} cy={96} rx={11} ry={7.5} />
        <Ellipse cx={96} cy={96} rx={11} ry={7.5} />
        <Ellipse cx={38} cy={90} rx={9} ry={6} />
        <Ellipse cx={82} cy={90} rx={9} ry={6} />
      </G>
      <Path d="M34 101 L84 88" stroke="#6B4A2A" strokeWidth={10} strokeLinecap="round" />
      <Path d="M86 101 L36 88" stroke="#7E5833" strokeWidth={10} strokeLinecap="round" />
      <Circle cx={34.5} cy={101} r={3.4} fill="#C79A64" />
      <Circle cx={85.5} cy={101} r={3.4} fill="#C79A64" />
      {out ? (
        <Fx kind="smoke">
          <Path d="M60 82 C52 74 68 66 60 56 C54 48 64 42 62 34" stroke="#B9B4AC" strokeWidth={4.5} strokeLinecap="round" fill="none" opacity={0.8} />
        </Fx>
      ) : (
        <>
          <Fx kind="artFlicker" ox={60} oy={94}>
            <Path d="M60 96 C34 90 34 64 48 50 C48 62 54 66 57 58 C62 44 54 34 62 18 C74 36 88 52 84 74 C82 90 72 96 60 96 Z" fill="#E8873A" />
            <Path d="M60 96 C44 90 44 72 54 60 C55 72 62 72 63 62 C72 72 78 82 74 90 C71 95 66 96 60 96 Z" fill="#F2C462" />
          </Fx>
          <Fx kind="flicker" delay={300} ox={60} oy={94}>
            <Path d="M60 96 C51 92 53 82 59 74 C65 82 69 90 65 94 C63 96 62 96 60 96 Z" fill="#FFF3C4" />
          </Fx>
        </>
      )}
      <G fill="#A8A199">
        <Ellipse cx={42} cy={106} rx={11} ry={7.5} />
        <Ellipse cx={61} cy={109} rx={11} ry={7} />
        <Ellipse cx={80} cy={106} rx={11} ry={7.5} />
      </G>
    </LayeredSvg>
  );
}

const styles = StyleSheet.create({
  hang: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  board: { alignItems: 'center', justifyContent: 'center' },
  grain: { position: 'absolute', height: 1.5, borderRadius: 1, opacity: 0.55 },
  nails: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center' },
  letter: { textAlign: 'center', fontFamily: GF.bold },
  spoken: { textAlign: 'center', fontFamily: GF.semi },
});
