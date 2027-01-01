import React, { useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

import type { Star } from './SceneParticles';

// The event rooms are a sky, things that move in front of it (stars, an aurora, mist), and the land in front of those.
// Drawn just like that they are a stack of pictures as big as the screen, about 12 MB each on a 3x phone, and the graphics
// chip lays all of them over each other again on every frame, mostly to find nothing there. But what moves behind the
// land only reaches so far down. Below that line the sky and the land are one picture, and above it the land is a strip.

/** The artboard the rooms are painted on. It fills the frame and is cropped, like preserveAspectRatio="xMidYMid slice". */
const W = 390;
const H = 844;

type Frame = { w: number; h: number };
const filling = ({ w, h }: Frame) => {
  const k = Math.max(w / W, h / H);
  return { k, x: (w - W * k) / 2, y: (h - H * k) / 2 };
};

/** How far down something gets, in points of the frame. */
export type Reaches = (frame: Frame) => number;
export const starsReach = (stars: Star[]): Reaches => ({ h }) => Math.max(...stars.map(([, y, r]) => y * h + 2 * r));
/** Art on a DriftLayer, down to `y` on the artboard. (The layer is wider than the frame by its reach, so its art is a little larger.) */
export const driftReaches = (y: number, reach: number): Reaches => ({ w, h }) => {
  const at = filling({ w: w + 2 * Math.abs(reach), h });
  return at.y + y * at.k;
};

/** The artboard between two heights of the frame, as one picture. Whole points, so that two of them meet without a seam. */
function Band({ frame, from, to, children }: { frame: Frame; from: number; to: number; children: React.ReactNode }) {
  const { k, x, y } = filling(frame);
  if (to <= from) return null;
  return (
    <Svg
      pointerEvents="none"
      width={frame.w}
      height={to - from}
      viewBox={`${-x / k} ${(from - y) / k} ${frame.w / k} ${(to - from) / k}`}
      style={{ position: 'absolute', left: 0, top: from }}>
      {children}
    </Svg>
  );
}

export function SkyAndLand({ sky, land, top, behind, children }: {
  sky: React.ReactNode;
  land: React.ReactNode;
  /** Where the land begins, on the artboard. */
  top: number;
  /** How far down each of the things in `children` gets. */
  behind: Reaches[];
  /** What moves between the sky and the land. */
  children: React.ReactNode;
}) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const fit = (w: number, h: number) => {
    if (w > 0 && h > 0) setFrame(was => (was && Math.abs(was.w - w) < 0.5 && Math.abs(was.h - h) < 0.5 ? was : { w, h }));
  };
  // Before the first picture is shown, so nothing pops in.
  useLayoutEffect(() => {
    const at = (ref.current as unknown as { getBoundingClientRect?: () => { width: number; height: number } } | null)?.getBoundingClientRect?.();
    if (at) fit(at.width, at.height);
  }, []);

  let drawn: React.ReactNode = null;
  if (frame) {
    const { k, y } = filling(frame);
    const line = Math.min(Math.ceil(Math.max(...behind.map(low => low(frame)))) + 1, Math.ceil(frame.h));
    drawn = (
      <>
        {/* (It goes on a little under the next one: if the page is ever shown a shade smaller, no line can show between them.) */}
        <Band frame={frame} from={0} to={Math.min(line + 2, Math.ceil(frame.h))}>{sky}</Band>
        <Band frame={frame} from={line} to={Math.ceil(frame.h)}>{sky}{land}</Band>
        {children}
        <Band frame={frame} from={Math.max(0, Math.floor(y + top * k) - 1)} to={line}>{land}</Band>
      </>
    );
  }
  return (
    <View ref={ref} style={StyleSheet.absoluteFill} onLayout={e => fit(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}>
      {drawn}
    </View>
  );
}
