// What Four Baskets is drawn with: the woven baskets, the food in them, and the little loaves the words are written on.
// The drawings stand still, and each is drawn once. Board.tsx moves them about.

import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { GF } from '../ui';
import type { Plan } from './fit';
import { LINE } from './letters';

/** One wicker for all four, the same wood as the rest of the games. */
const WICKER = { body: '#B98149', strand: '#D5A86F', rim: '#DDB27A', braid: '#B98149', handle: '#8F6234', shine: '#DDB27A' };
/** The napkin each one is lined with: what tells them apart, with what is in them. */
const NAPKINS = [
  { cloth: '#7DB5D1', fold: '#5F9BBB' },
  { cloth: '#E8998A', fold: '#D27F70' },
  { cloth: '#8FC6A9', fold: '#70AC8C' },
  { cloth: '#B5A3DC', fold: '#9886C6' },
] as const;

/** The label, and the words on it: the same on every page, like the basket it is sewn to. */
const LINEN = '#FDF5E4';
export const LABEL_INK = '#38240F';

const n = (v: number) => Math.round(v * 10) / 10;

/**
 * The woven side of a basket, narrower at the foot by `lean` on each side. Every strand is cut to end inside it. With a
 * label (`sewn`) the last row of them is where it can be seen: in the middle of the strip under the label.
 */
function woven(w: number, h: number, top: number, lean: number, sewn?: number) {
  const inset = (y: number) => 3 + (lean * (y - top)) / (h - top);
  const foot = h - 10;
  const side = `M3 ${n(top)}H${n(w - 3)}L${n(w - inset(foot))} ${n(foot)}Q${n(w - inset(h))} ${h} ${n(w - inset(h) - 10)} ${h}H${n(inset(h) + 10)}Q${n(inset(h))} ${h} ${n(inset(foot))} ${n(foot)}Z`;
  // a few broad strands with air between them: close together they look like bricks
  let strands = '';
  const last = sewn === undefined ? h - 4 : h - sewn / 2;
  for (let y = sewn === undefined ? top + 9.6 : top + ((last - top) % 9.6), row = 0; y <= last + 0.01; y += 9.6, row++) {
    const from = inset(y) + 5 + (y > foot ? 4 : 0);
    const to = w - from;
    for (let x = row % 2 ? -6 : 6; x < w; x += 25) {
      const a = Math.max(x, from);
      const b = Math.min(x + 13, to);
      if (b - a > 2.5) strands += `M${n(a)} ${n(y)}H${n(b)}`;
    }
  }
  return { side, strands };
}

/**
 * The front of a basket: its woven side and its rim. With a label, unless it is still empty. `top` is where the rim is.
 * The stitches round the label are left out on a small phone, where the words need the room.
 */
export const Front = memo(function Front({ tone, w, h, top, band, label }: { tone: number; w: number; h: number; top: number; band: number; label?: Plan['basket']['label'] }) {
  const { side, strands } = woven(w, h, top + band - 3, label ? label.side - 4 : 12, label?.below); // the label stays inside it
  let braid = '';
  for (let x = 12; x < w - 12; x += 14) braid += `M${n(x)} ${n(top + band - 3.2)}l4.6 ${n(6.4 - band)}`;
  const y = top + band + (label?.above ?? 0);
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Path d={side} fill={WICKER.body} />
      <Path d={strands} stroke={WICKER.strand} strokeWidth={4.6} strokeLinecap="round" fill="none" />
      <Rect x={0} y={top} width={w} height={band} rx={band / 2} fill={WICKER.rim} />
      <Path d={braid} stroke={WICKER.braid} strokeOpacity={0.6} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      {label ? (
        <>
          <Rect x={label.side} y={y} width={w - 2 * label.side} height={h - y - label.below} rx={9} fill={LINEN} />
          {label.padY > 4 ? (
            <Rect x={label.side + 2.5} y={y + 2.5} width={w - 2 * label.side - 5} height={h - y - label.below - 5} rx={6.5} fill="none" stroke={NAPKINS[tone].fold} strokeOpacity={0.75} strokeWidth={1.2} strokeDasharray="3.5 3" />
          ) : null}
        </>
      ) : null}
    </Svg>
  );
});

/** The handle and the napkin, which are behind what is in the basket. */
export const Handle = memo(function Handle({ tone, w, top }: { tone: number; w: number; top: number }) {
  const c = NAPKINS[tone];
  const x = w * 0.12;
  const foot = top + 5;
  const high = (4.6 - foot / 4) / 0.75; // so that the top of the curve just touches the top of the picture
  const arch = `M${n(x)} ${n(foot)}C${n(x + 3)} ${n(high)} ${n(w - x - 3)} ${n(high)} ${n(w - x)} ${n(foot)}`;
  // two corners of it stand up out of the basket, one at each end, with what is in the basket between them
  const at = (across: number, up: number) => `${n(w * across)} ${n(top - top * up)}`;
  const cloth = `M${at(0.05, -0.1)}Q${at(0.05, 0.34)} ${at(0.095, 0.6)}Q${at(0.2, 0.52)} ${at(0.38, 0.1)}H${n(w * 0.62)}Q${at(0.8, 0.52)} ${at(0.905, 0.6)}Q${at(0.95, 0.34)} ${at(0.95, -0.1)}Z`;
  const folds = `M${at(0.095, 0.6)}Q${at(0.17, 0.34)} ${at(0.17, -0.1)}H${n(w * 0.33)}Q${at(0.25, 0.42)} ${at(0.095, 0.6)}ZM${at(0.905, 0.6)}Q${at(0.86, 0.3)} ${at(0.86, -0.1)}H${n(w * 0.95)}Q${at(0.95, 0.34)} ${at(0.905, 0.6)}Z`;
  return (
    <Svg width={w} height={foot + 4} style={styles.behind}>
      <Path d={arch} stroke={WICKER.handle} strokeWidth={6.6} strokeLinecap="round" fill="none" />
      <Path d={arch} stroke={WICKER.shine} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="5 7" fill="none" />
      <Path d={cloth} fill={c.cloth} stroke={c.cloth} strokeWidth={3} strokeLinejoin="round" />
      <Path d={folds} fill={c.fold} />
    </Svg>
  );
});

function Bread({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Ellipse cx={0} cy={0} rx={r} ry={r * 0.74} fill="#CB8D45" />
      <Ellipse cx={0} cy={-1.6} rx={r - 0.4} ry={r * 0.66} fill="#E5AE66" />
      <Path
        d={`M${n(-r * 0.5)} ${n(-r * 0.16)}l${n(r * 0.2)} ${n(-r * 0.3)}M${n(-r * 0.08)} ${n(-r * 0.2)}l${n(r * 0.2)} ${n(-r * 0.32)}M${n(r * 0.34)} ${n(-r * 0.16)}l${n(r * 0.2)} ${n(-r * 0.3)}`}
        stroke="#FBE8C4"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </G>
  );
}

/** A fish lying on its side, looking left. */
function Fish({ x, y, turn, color, belly }: { x: number; y: number; turn: number; color: string; belly: string }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Path d="M-4 -8C-1 -12.5 6 -12.5 9 -8.5L5 -5Z" fill={color} />
      <Path d="M-21 0.5C-16 -9.5 0 -12 12.5 -2.6L21.5 -9.5C19.4 -3.6 19.4 3.6 21.5 9.5L12.5 2.6C0 12 -16 10.5 -21 0.5Z" fill={color} />
      <Path d="M-21 0.5C-16 10.5 0 12 12.5 2.6C3 5.4 -12 5.4 -21 0.5Z" fill={belly} />
      <Path d="M-9.6 -6.2Q-6.4 0 -9.6 6" stroke="#2B4650" strokeOpacity={0.55} strokeWidth={1.3} strokeLinecap="round" fill="none" />
      <Circle cx={-14} cy={-2.2} r={1.9} fill="#1F2F38" />
      <Circle cx={-14.6} cy={-2.9} r={0.65} fill="#FFFFFF" />
    </G>
  );
}

const GRAPES: readonly { x: number; y: number; light?: boolean }[] = [
  { x: -13, y: 1 },
  { x: 13, y: 1, light: true },
  { x: -9.5, y: -7.5, light: true },
  { x: 0, y: -10 },
  { x: 9.5, y: -7.5 },
  { x: -5, y: 0 },
  { x: 5, y: 0.5, light: true },
];

/** What is in each basket: a loaf on either side, and in the middle more bread, fish, grapes, or a jar of honey. */
export const Food = memo(function Food({ kind, w, top }: { kind: number; w: number; top: number }) {
  const scale = n((top / 30) * 10) / 10;
  return (
    <Svg width={w} height={top + 20} style={styles.behind}>
      <G transform={`translate(${n(w / 2)} ${top + 1}) scale(${scale})`}>
        <Bread x={-29} y={-1} r={15} turn={-16} />
        <Bread x={29} y={-1} r={15} turn={16} />
        {kind === 0 ? <Bread x={0} y={-6} r={18.5} turn={0} /> : null}
        {kind === 1 ? (
          <>
            <Fish x={10} y={-10} turn={-17} color="#82B0A0" belly="#C9E0D3" />
            <Fish x={-4} y={-8} turn={-3} color="#6496A8" belly="#BCD8DE" />
          </>
        ) : null}
        {kind === 2 ? (
          <>
            <Path d="M0 -14C0.6 -18 3 -20.5 6.5 -21" stroke="#6B5A2E" strokeWidth={2.2} strokeLinecap="round" fill="none" />
            <Path d="M-1 -14.5C-6 -22.5 -15 -22.5 -18.5 -17C-14 -16.6 -13.4 -13 -9 -12.4C-5.4 -12 -2.4 -12.6 -1 -14.5Z" fill="#7F9A4C" />
            {GRAPES.map(g => (
              <G key={`${g.x}`}>
                <Circle cx={g.x} cy={g.y} r={6.1} fill={g.light ? '#8F6194' : '#774A7B'} />
                <Circle cx={g.x - 1.9} cy={g.y - 2.1} r={1.5} fill="#FFFFFF" fillOpacity={0.5} />
              </G>
            ))}
          </>
        ) : null}
        {kind === 3 ? (
          <>
            <Path d="M17 4L25.5 -17" stroke="#8D6233" strokeWidth={2.8} strokeLinecap="round" />
            <Ellipse cx={26.5} cy={-19} rx={4.2} ry={6.2} transform="rotate(22 26.5 -19)" fill="#B98445" />
            <Path d="M-15 -12H15C19.6 -5 20 4 17 14H-17C-20 4 -19.6 -5 -15 -12Z" fill="#DE9C35" />
            <Path d="M-11.5 -12V-5A3.2 3.2 0 0 0 -5.1 -5V-7A2.8 2.8 0 0 1 0.5 -7V-1.6A3.2 3.2 0 0 0 6.9 -1.6V-12Z" fill="#F8D077" />
            <Rect x={-14.5} y={-19.5} width={29} height={8} rx={3.6} fill="#F6E7CA" />
          </>
        ) : null}
      </G>
    </Svg>
  );
});

const PLAIN = { top: '#F4DAAE', crust: '#D5AA6D', score: '#FFF3D9', ink: '#3B260E' };
const TOASTED = { top: '#EFBC74', crust: '#9C6527', score: '#FFE6B8', ink: '#341F08' };

/** A little loaf with a word on it. A loaf that has been picked is toasted. */
export function Loaf({ h, lines, size, picked }: { h: number; lines: readonly string[]; size: number; picked?: boolean }) {
  const c = picked ? TOASTED : PLAIN;
  const high = Math.round(h * 0.38);
  const low = Math.round(h * 0.27);
  const foot = { borderBottomLeftRadius: low, borderBottomRightRadius: low };
  // the baker's three cuts stand above the words; two lines of words on a low loaf leave no room for them
  const line = Math.round(size * LINE);
  const scored = h - lines.length * line >= 20;
  return (
    <View style={{ height: h }}>
      {/* only the foot of the crust: all the way up, a thin brown line of it would show round the top */}
      <View style={[styles.crust, foot, { height: low + 8, backgroundColor: c.crust }]} />
      <View style={[styles.crumb, foot, { height: h - 4, paddingTop: scored ? 6 : 0, borderTopLeftRadius: high, borderTopRightRadius: high, backgroundColor: c.top }]}>
        {scored ? (
          <Svg width={30} height={9} style={styles.score}>
            <Path d="M3 7L7 2.5M13 7L17 2.5M23 7L27 2.5" stroke={c.score} strokeWidth={2.2} strokeLinecap="round" />
          </Svg>
        ) : null}
        {lines.map((words, i) => (
          <Text key={i} allowFontScaling={false} numberOfLines={1} selectable={false} style={{ fontFamily: GF.semi, fontSize: size, lineHeight: line, color: c.ink }}>
            {words}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  behind: { position: 'absolute', left: 0, top: 0 },
  crust: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  crumb: { alignItems: 'center', justifyContent: 'center' },
  score: { position: 'absolute', top: 4 },
});
