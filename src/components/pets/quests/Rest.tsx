// The Quests page: halfway down the road, a pool with palms to sit under, and one signpost with the ways that lead off
// from here: today's word to gather, and a Bible story that could go three ways. Its boards point off the road, as the
// ones in Crossroads do, and it has no lantern: nothing here is ever counted.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { GF } from '@/games/ui';

import { Wooden } from './Boards';
import { Ground, tufts } from './Land';
import type { Light } from './light';
import { Near, STOPS, useRoad, type StopId } from './parts';
import { after, Picture } from './Place';
import { feetAt, throughPlace, type Side } from './road';
import { usePlace } from './usePlace';

export type Way = {
  id: 'manna' | 'fork';
  words: React.ReactNode;
  /** A line under the words. */
  small?: string;
  /** What tapping it does, in a word or two. */
  button?: string;
  /** What a screen reader says for all of it. */
  said: string;
  /** How many tries have been used, of how many. */
  crumbs?: { used: number; of: number };
  /** Finished for today: it is good to know, and it counts for nothing. */
  done?: boolean;
  onPress: () => void;
};

function WayBoard({ way, side, light }: { way: Way; side: Side; light: Light }) {
  const { words, small, button, said, crumbs, onPress } = way;
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={said} haptic="select" onPress={onPress}>
      <Wooden light={light} cut={side} guess={{ w: 280, h: 84 }} style={[styles.board, side === 'left' ? { paddingLeft: 32 } : { paddingRight: 32 }]}>
        <Text maxFontSizeMultiplier={1.5} lineBreakStrategyIOS="push-out" textBreakStrategy="balanced" style={[styles.words, { color: light.words }]}>{words}</Text>
        {small ? <Text maxFontSizeMultiplier={1.5} lineBreakStrategyIOS="push-out" textBreakStrategy="balanced" style={[styles.small, { color: light.words }]}>{small}</Text> : null}
        {button || crumbs ? (
          <View style={styles.row}>
            {button ? <Text maxFontSizeMultiplier={1.5} style={[styles.button, { color: light.redWords }]}>{button}</Text> : null}
            {crumbs ? (
              <View style={styles.crumbs}>
                {Array.from({ length: crumbs.of }, (_, i) => (
                  <View key={i} style={[styles.crumb, { backgroundColor: i < crumbs.used ? light.paper : light.woodEdge }]} />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </Wooden>
    </PressScale>
  );
}

export function Rest({ id = 'rest', side, ways }: { id?: 'rest'; side: Side; ways: readonly Way[] }) {
  const { frame, light, walked, still, fresh } = useRoad();
  const { board, margin, w, art, band } = frame;
  const feet = feetAt(frame);
  const { h, mid, onLayout } = usePlace(id, { side, guess: band + 212, through: throughPlace, feet });
  const wide = Math.min(board, 300);
  const stop: StopId = id;
  return (
    <View style={{ width: w, paddingTop: band, paddingBottom: 30 }} onLayout={onLayout}>
      <Near id={id}>
        <Ground id={id} frame={frame} light={light} h={h} mid={mid} feet={feet} side={side} field={STOPS.indexOf(stop)} lit={[walked(stop), walked(after(stop))]} still={still} fresh={fresh} />
        <Picture kind="rest" x={side === 'left' ? margin + 60 * art : w - margin - 60 * art} y={band - 8} scale={art} light={light} />
      </Near>
      <View style={{ width: wide, marginLeft: side === 'left' ? margin : w - margin - wide, gap: 11 }}>
        <View pointerEvents="none" style={[styles.post, { left: wide / 2 - 6.5, backgroundColor: light.post }]}>
          <View style={[styles.postShade, { backgroundColor: light.postDark }]} />
        </View>
        <Svg pointerEvents="none" width={80} height={22} viewBox="0 0 80 22" style={[styles.foot, { left: wide / 2 - 40 }]}>
          <Path d={tufts([[22, 19, 1], [33, 21, 0.9], [50, 20, 1.1], [60, 18, 0.9]])} stroke={light.tuft} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </Svg>
        {ways.map(way => <WayBoard key={way.id} way={way} side={side} light={light} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { minHeight: 60, paddingHorizontal: 20, paddingTop: 11, paddingBottom: 13, justifyContent: 'center' },
  words: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23, textAlign: 'center' },
  small: { fontFamily: GF.medium, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 12, marginTop: 3 },
  button: { fontFamily: GF.bold, fontSize: 15, lineHeight: 21 },
  crumbs: { flexDirection: 'row', gap: 5 },
  crumb: { width: 9, height: 8, borderRadius: 4 },
  post: { position: 'absolute', top: -16, bottom: -20, width: 13, borderTopLeftRadius: 5, borderTopRightRadius: 5, overflow: 'hidden' },
  postShade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 4.5 },
  foot: { position: 'absolute', bottom: -24 },
});
