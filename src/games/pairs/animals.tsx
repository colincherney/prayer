// The animals of Two by Two, each drawn on a 64 by 64 board. They are cousins of the app's pals: soft round shapes, small
// dark eyes, pink cheeks. (They are not the pals themselves: some of those are a secret until their day.)
// They have to be told apart at the size of a small card, so no two share both a colour and an outline.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { AnimalId } from './rules';

const INK = '#2B2420';
const CHEEK = '#E8998A';

/* ------------------------------ what they share ------------------------------ */

/** Two eyes, `x` to each side of the middle, each with a glint. */
function Eyes({ x, y, r = 2.7, at = 32 }: { x: number; y: number; r?: number; at?: number }) {
  return (
    <>
      <Circle cx={at - x} cy={y} r={r} fill={INK} />
      <Circle cx={at + x} cy={y} r={r} fill={INK} />
      <Circle cx={at - x + 0.9} cy={y - 1} r={r * 0.33} fill="#FFFFFF" />
      <Circle cx={at + x + 0.9} cy={y - 1} r={r * 0.33} fill="#FFFFFF" />
    </>
  );
}

function Cheeks({ x, y, r = 3.1, at = 32, o = 0.6 }: { x: number; y: number; r?: number; at?: number; o?: number }) {
  return (
    <>
      <Circle cx={at - x} cy={y} r={r} fill={CHEEK} opacity={o} />
      <Circle cx={at + x} cy={y} r={r} fill={CHEEK} opacity={o} />
    </>
  );
}

/** A small smile, hanging from (x - w, y) to (x + w, y). */
function Smile({ x = 32, y, w = 3.2, d = 3, color = INK }: { x?: number; y: number; w?: number; d?: number; color?: string }) {
  return <Path d={`M${x - w} ${y} Q${x} ${y + d} ${x + w} ${y}`} stroke={color} strokeWidth={1.5} strokeLinecap="round" fill="none" />;
}

/** The same again on the other side of the face. */
const Mirror = ({ children }: { children: React.ReactNode }) => (
  <>
    {children}
    <G transform="matrix(-1 0 0 1 64 0)">{children}</G>
  </>
);

/* ------------------------------ the animals ------------------------------ */

function Elephant() {
  return (
    <>
      <Mirror>
        <Ellipse cx={13.5} cy={27} rx={12} ry={15.5} fill="#7E9AB8" />
        <Ellipse cx={14.5} cy={28} rx={7.6} ry={10.6} fill="#EDBDB4" />
      </Mirror>
      <Path d="M29.5 10 Q28.5 6.5 26 5.5 M32 9.5 V4.6 M34.5 10 Q35.5 6.5 38 5.5" stroke="#6F8BA9" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Ellipse cx={32} cy={27} rx={17} ry={18} fill="#A3BAD3" />
      <Path d="M32 34 C32 45 30.5 56.5 39 56.5 C44.5 56.5 46 51.5 44.5 48" stroke="#A3BAD3" strokeWidth={10} strokeLinecap="round" fill="none" />
      <Path d="M27.6 40.5 Q32 42.4 36.4 40.5 M27.8 45.6 Q32.2 47.4 36.6 45.2 M30 51.6 Q33.6 51.6 36.4 48.8" stroke="#7E9AB8" strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Eyes x={8.6} y={26} />
      <Cheeks x={10.8} y={32.6} o={0.8} />
    </>
  );
}

function Giraffe() {
  return (
    <>
      <Path d="M24.5 40 L22 64 H42 L39.5 40 Z" fill="#EEBE55" />
      <Ellipse cx={27.4} cy={52} rx={3} ry={2.6} fill="#C98A45" />
      <Ellipse cx={36.6} cy={55} rx={3.2} ry={2.8} fill="#C98A45" />
      <Ellipse cx={28.6} cy={60.4} rx={3.2} ry={2.6} fill="#C98A45" />
      <Mirror>
        <Ellipse cx={13} cy={21.5} rx={7.6} ry={4.4} fill="#EEBE55" transform="rotate(20 13 21.5)" />
        <Ellipse cx={13.4} cy={21.8} rx={4.6} ry={2.2} fill="#F2B9A0" transform="rotate(20 13.4 21.8)" />
        <Path d="M26.6 14 L25.2 6.8" stroke="#DFAC49" strokeWidth={3.4} strokeLinecap="round" />
        <Circle cx={25} cy={5.4} r={3.1} fill="#8A5A3C" />
      </Mirror>
      <Path d="M32 10 C42 10 46.5 16.5 46 25 C45.6 32 43.4 38 42.6 41 C41 49 23 49 21.4 41 C20.6 38 18.4 32 18 25 C17.5 16.5 22 10 32 10 Z" fill="#F5CE6E" />
      <Path d="M32 12.6 C34.6 12.6 36 14.6 35.2 16.8 C34.4 19 29.6 19 28.8 16.8 C28 14.6 29.4 12.6 32 12.6 Z" fill="#D89B50" />
      <Ellipse cx={22.4} cy={19.6} rx={2.2} ry={2.8} fill="#D89B50" />
      <Ellipse cx={41.6} cy={19.6} rx={2.2} ry={2.8} fill="#D89B50" />
      <Ellipse cx={32} cy={40} rx={11.6} ry={7.8} fill="#FCECCD" />
      <Ellipse cx={28.4} cy={37.6} rx={1.1} ry={1.5} fill="#A8743A" />
      <Ellipse cx={35.6} cy={37.6} rx={1.1} ry={1.5} fill="#A8743A" />
      <Smile y={41.6} />
      <Eyes x={8.4} y={26.6} />
      <Cheeks x={11} y={32.8} r={2.8} />
    </>
  );
}

function Zebra() {
  return (
    <>
      <Mirror>
        <Ellipse cx={18} cy={13.5} rx={5.2} ry={8.8} fill="#FFFEFA" transform="rotate(-20 18 13.5)" />
        <Ellipse cx={18.2} cy={13.8} rx={2.6} ry={5.6} fill="#3A3B47" transform="rotate(-20 18.2 13.8)" />
      </Mirror>
      <Path d="M22.6 38 C21.6 48 19.6 56 17.6 64 H46.4 C44.4 56 42.4 48 41.4 38 Z" fill="#FFFEFA" />
      <Mirror>
        <Path d="M19.8 56.6 Q23.6 57 26.4 60 M18.4 62.4 Q21 62.6 23 64" stroke="#3A3B47" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      </Mirror>
      <Path d="M32 9 C43 9 47.6 16 47.2 25 C46.8 33 43.8 40 42.6 46 C41 56 23 56 21.4 46 C20.2 40 17.2 33 16.8 25 C16.4 16 21 9 32 9 Z" fill="#FFFEFA" />
      <Path d="M26.4 13 C25 5.6 28 2.4 32 2.4 C36 2.4 39 5.6 37.6 13 L34.2 21.5 Q32 24.5 29.8 21.5 Z" fill="#3A3B47" />
      <Mirror>
        <Path d="M18.8 17.4 Q23.6 17.6 26.4 21.4 M17.2 23.4 Q20.6 22.8 23 24.4 M19 36 Q23.6 35.6 26.4 38.4 M20.6 41.4 Q23.8 41 25.8 42.4" stroke="#3A3B47" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      </Mirror>
      <Ellipse cx={32} cy={49} rx={11.4} ry={8.6} fill="#6C6A7A" />
      <Ellipse cx={27.8} cy={46.6} rx={1.5} ry={2} fill="#3A3B47" />
      <Ellipse cx={36.2} cy={46.6} rx={1.5} ry={2} fill="#3A3B47" />
      <Smile y={51} color="#FFFEFA" />
      <Eyes x={8} y={30} />
    </>
  );
}

function Hippo() {
  return (
    <>
      <Mirror>
        <Circle cx={18} cy={12.5} r={5.4} fill="#B397C2" />
        <Circle cx={18.4} cy={13} r={2.8} fill="#EDBDB4" />
      </Mirror>
      <Ellipse cx={32} cy={25} rx={18} ry={16} fill="#BFA5CD" />
      <Path d="M32 28 C47 28 58.5 34 58.5 43.5 C58.5 53.5 47 58.5 32 58.5 C17 58.5 5.5 53.5 5.5 43.5 C5.5 34 17 28 32 28 Z" fill="#D3BEDD" />
      <Ellipse cx={22.5} cy={36} rx={2.6} ry={3.4} fill="#8F739F" />
      <Ellipse cx={41.5} cy={36} rx={2.6} ry={3.4} fill="#8F739F" />
      <Path d="M24.4 49.6 H29 V53.4 Q26.7 55.4 24.4 53.4 Z M35 49.6 H39.6 V53.4 Q37.3 55.4 35 53.4 Z" fill="#FFFEFA" />
      <Path d="M15 46.4 Q32 53.4 49 46.4" stroke="#7D628C" strokeWidth={1.7} strokeLinecap="round" fill="none" />
      <Eyes x={8} y={21.5} />
      <Cheeks x={20.5} y={42.5} r={3.4} />
    </>
  );
}

function Turtle() {
  return (
    <G transform="translate(0 3)">
      <Ellipse cx={13} cy={54} rx={8} ry={5} fill="#7BAF8B" />
      <Ellipse cx={51} cy={54} rx={8} ry={5} fill="#7BAF8B" />
      <Path d="M5 46 C5 22.5 16.5 8.5 32 8.5 C47.5 8.5 59 22.5 59 46 Z" fill="#B0844A" />
      <Path d="M26 13.6 H38 L43 23 L37.6 31 H26.4 L21 23 Z" fill="#CDA464" />
      <Mirror>
        <Path d="M20 16.6 L17 23.6 L21.6 32 L17.4 41.6 H9.6 C10 30.6 13.4 21.4 20 16.6 Z" fill="#CDA464" />
      </Mirror>
      <Path d="M5.5 43.4 H58.5 Q61 43.4 61 46 Q61 50.4 56.6 50.4 H7.4 Q3 50.4 3 46 Q3 43.4 5.5 43.4 Z" fill="#E8CD96" />
      <Circle cx={32} cy={44.6} r={13.4} fill="#96C7A3" />
      <Eyes x={6} y={42.6} />
      <Cheeks x={9} y={47.6} r={2.7} />
      <Smile y={48} />
    </G>
  );
}

function Penguin() {
  return (
    <>
      <Ellipse cx={24} cy={59.4} rx={6.4} ry={3.4} fill="#F0A24B" />
      <Ellipse cx={40} cy={59.4} rx={6.4} ry={3.4} fill="#F0A24B" />
      <Mirror>
        <Path d="M14 27 C6.6 33 3.4 42 6 48.4 C11 47 15 41 16 34 Z" fill="#344468" />
      </Mirror>
      <Path d="M32 4.5 C47 4.5 53 17.5 53 34 C53 50.5 46 59 32 59 C18 59 11 50.5 11 34 C11 17.5 17 4.5 32 4.5 Z" fill="#435681" />
      <Path d="M32 20 C28 11.5 16 14 16.4 25.6 C16.8 32 19 34 18.6 40 C18.2 50.4 24 56 32 56 C40 56 45.8 50.4 45.4 40 C45 34 47.2 32 47.6 25.6 C48 14 36 11.5 32 20 Z" fill="#FFFDF6" />
      <Path d="M27.4 30.6 Q32 27.4 36.6 30.6 Q34.6 36.4 32 36.4 Q29.4 36.4 27.4 30.6 Z" fill="#F0A24B" />
      <Eyes x={7.4} y={25.6} />
      <Cheeks x={10.8} y={31.8} />
    </>
  );
}

function Owl() {
  return (
    <>
      <Mirror>
        <Path d="M10.6 27 L9.4 7.6 Q9.4 5 12 6 L27 13 Z" fill="#9A4B36" />
      </Mirror>
      <Path d="M32 9 C47 9 54.5 20 54.5 35 C54.5 50 46 59.5 32 59.5 C18 59.5 9.5 50 9.5 35 C9.5 20 17 9 32 9 Z" fill="#B5604A" />
      <Mirror>
        <Path d="M10 32 C6.4 40 8.4 50.4 15.6 54 C19.4 47 18 37 10 32 Z" fill="#9A4B36" />
      </Mirror>
      <Ellipse cx={32} cy={47} rx={12.6} ry={11.4} fill="#F3DDB6" />
      <Path d="M25.4 44 q2.2 2.6 4.4 0 M34.2 44 q2.2 2.6 4.4 0 M29.8 49.4 q2.2 2.6 4.4 0" stroke="#C98A5A" strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Mirror>
        <Circle cx={21.6} cy={26.4} r={10.6} fill="#FFF6E2" />
        <Circle cx={22.4} cy={26.4} r={6.8} fill="#F2C462" />
        <Circle cx={22.8} cy={26.4} r={4.2} fill={INK} />
      </Mirror>
      <Circle cx={24.3} cy={24.8} r={1.4} fill="#FFFFFF" />
      <Circle cx={42.7} cy={24.8} r={1.4} fill="#FFFFFF" />
      <Path d="M28.6 31 Q32 28.8 35.4 31 L32 37.4 Z" fill="#E8963F" />
    </>
  );
}

function Fox() {
  return (
    <>
      <Mirror>
        <Path d="M8.4 32 L6.4 8 Q6.4 4.6 9.6 6 L29 16.4 Z" fill="#EE8D44" />
        <Path d="M6.9 14 L6.4 8 Q6.4 4.6 9.6 6 L16.4 9.7 Z" fill="#5A3B2E" />
        <Path d="M12.6 23.6 L11.8 13.8 L21.4 18.8 Z" fill="#F9D9B8" />
      </Mirror>
      <Path d="M32 14 C46 14 57.6 21.6 57.6 30.6 C57.6 41.6 44 50.6 35.4 57.6 Q32 60.2 28.6 57.6 C20 50.6 6.4 41.6 6.4 30.6 C6.4 21.6 18 14 32 14 Z" fill="#EE8D44" />
      <Mirror>
        <Path d="M6.4 31 C15 29.4 26 35 32 51 V58.9 Q30.2 58.9 28.6 57.6 C20 50.6 6.6 41.8 6.4 31 Z" fill="#FFF7EA" />
      </Mirror>
      <Ellipse cx={32} cy={54.4} rx={3.8} ry={3.1} fill={INK} />
      <Eyes x={10.4} y={32} r={2.9} />
      <Cheeks x={15.4} y={39.4} />
    </>
  );
}

function Bear() {
  return (
    <>
      <Mirror>
        <Circle cx={13.5} cy={16} r={8.8} fill="#7A4F34" />
        <Circle cx={14.2} cy={16.6} r={4.8} fill="#C4946F" />
      </Mirror>
      <Ellipse cx={32} cy={34.5} rx={25.4} ry={23.6} fill="#8F6142" />
      <Ellipse cx={32} cy={43.4} rx={12} ry={9.4} fill="#EFD8B6" />
      <Ellipse cx={32} cy={38.8} rx={4.4} ry={3.2} fill={INK} />
      <Path d="M32 41.6 V44.4 M27.6 45 Q29.8 47.8 32 44.6 Q34.2 47.8 36.4 45" stroke={INK} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Eyes x={10} y={31} r={2.9} />
      <Cheeks x={16} y={39} r={3.3} o={0.75} />
    </>
  );
}

function Frog() {
  return (
    <>
      <Mirror>
        <Circle cx={17} cy={19} r={10.6} fill="#86BD57" />
      </Mirror>
      <Path d="M32 17.6 C50 17.6 60 27.6 60 38.6 C60 50.6 48.6 57.4 32 57.4 C15.4 57.4 4 50.6 4 38.6 C4 27.6 14 17.6 32 17.6 Z" fill="#86BD57" />
      <Path d="M9.4 41.6 Q32 57 54.6 41.6 C53 50.4 44 54.6 32 54.6 C20 54.6 11 50.4 9.4 41.6 Z" fill="#CBE5A2" />
      <Mirror>
        <Circle cx={17} cy={18.6} r={7.2} fill="#FFFEF4" />
        <Circle cx={18} cy={19} r={4} fill={INK} />
      </Mirror>
      <Circle cx={19.4} cy={17.4} r={1.3} fill="#FFFFFF" />
      <Circle cx={47.4} cy={17.4} r={1.3} fill="#FFFFFF" />
      <Path d="M9.4 40.6 Q32 56 54.6 40.6" stroke="#47742F" strokeWidth={1.9} strokeLinecap="round" fill="none" />
      <Circle cx={29.4} cy={31.6} r={1} fill="#47742F" />
      <Circle cx={34.6} cy={31.6} r={1} fill="#47742F" />
      <Cheeks x={21.4} y={35.6} r={3.5} o={0.75} />
    </>
  );
}

function Camel() {
  return (
    <>
      <Path d="M34 64 C34 52 40 47.6 44 44 C46 35.4 56 34.4 58.6 43 C62.6 47.6 63 56 63 64 Z" fill="#C9A067" />
      <Path d="M39.6 64 C29 60 31 44 33.4 30" stroke="#DDB980" strokeWidth={13.6} strokeLinecap="round" fill="none" />
      <Path d="M35.6 62 Q40.6 62.6 42.6 57 M28.2 47 Q26 52 28.4 57" stroke="#B98C52" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Ellipse cx={38.6} cy={12.6} rx={3.2} ry={5.6} fill="#C9A067" transform="rotate(30 38.6 12.6)" />
      <Path d="M30 8.6 C38.6 8.6 41.6 15 40.4 22 C39.2 29.6 31 32.4 24 31.6 C20 35 6.6 35.4 4.8 27.6 C3.4 20.6 10 18 17 17 C19 11.6 23.4 8.6 30 8.6 Z" fill="#E4C38D" />
      <Path d="M24.6 9.4 Q24 4.6 27.6 5.8 Q29.6 1.4 32.4 5.2 Q36.6 3.2 36 8.6 Q34.6 12 30 11.2 Q26 12.4 24.6 9.4 Z" fill="#8A5A3C" />
      <Ellipse cx={8.6} cy={22.6} rx={1.2} ry={1.7} fill="#9A6F3C" transform="rotate(20 8.6 22.6)" />
      <Path d="M6.6 28.4 Q13 31.4 19 26.6" stroke="#8A5F33" strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Circle cx={25} cy={19} r={3.4} fill={INK} />
      <Path d="M20.8 18.8 C21.2 14 28.8 14 29.2 18.8 Z" fill="#C9A067" />
      <Path d="M20.6 18.9 H29.4" stroke="#6B4A2A" strokeWidth={1.5} strokeLinecap="round" />
      <Circle cx={30} cy={25} r={3.1} fill={CHEEK} opacity={0.6} />
    </>
  );
}

/** A ring of points, for the hedgehog's back. */
function spikes(cx: number, cy: number, out: number, into: number, n: number): string {
  let d = '';
  for (let k = 0; k < n * 2; k++) {
    const a = (Math.PI * k) / n - Math.PI / 2;
    const r = k % 2 ? into : out;
    d += `${k ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)} `;
  }
  return `${d}Z`;
}
const SPIKES_OUT = spikes(32, 32, 29.5, 22.5, 17);
const SPIKES_IN = spikes(32, 32, 24, 18.5, 15);

function Hedgehog() {
  return (
    <>
      <Path d={SPIKES_OUT} fill="#6E5A50" stroke="#6E5A50" strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={SPIKES_IN} fill="#8D766A" stroke="#8D766A" strokeWidth={1.2} strokeLinejoin="round" />
      <Mirror>
        <Circle cx={17.4} cy={28} r={4.4} fill="#E3C39B" />
      </Mirror>
      <Path d="M32 27.6 C35 22.6 47 23.6 48.6 34 C50 45 43 54.4 32 54.4 C21 54.4 14 45 15.4 34 C17 23.6 29 22.6 32 27.6 Z" fill="#F7E3C4" />
      <Ellipse cx={32} cy={42} rx={4.2} ry={3.4} fill={INK} />
      <Circle cx={33.2} cy={40.9} r={1} fill="#FFFFFF" />
      <Smile y={47.6} w={3.4} />
      <Eyes x={8.4} y={36.6} />
      <Cheeks x={11.4} y={43} />
    </>
  );
}

function Otter() {
  return (
    <>
      <Path d="M16 64 C15 48 19 37 32 37 C45 37 49 48 48 64 Z" fill="#96694A" />
      <Path d="M23 64 C22.4 51 26 42 32 42 C38 42 41.6 51 41 64 Z" fill="#F0DDC0" />
      <Mirror>
        <Circle cx={12.4} cy={15} r={4.6} fill="#96694A" />
      </Mirror>
      <Path d="M32 5.6 C46 5.6 54 13.6 54 24 C54 34.4 45 41.4 32 41.4 C19 41.4 10 34.4 10 24 C10 13.6 18 5.6 32 5.6 Z" fill="#AD7E5B" />
      <Path d="M32 25 C36 20.6 47.4 22.6 47.4 30.6 C47.4 37.6 40 40 32 40 C24 40 16.6 37.6 16.6 30.6 C16.6 22.6 28 20.6 32 25 Z" fill="#F7E8CF" />
      <Path d="M27.6 24.4 Q32 21.4 36.4 24.4 Q35.4 29.4 32 29.4 Q28.6 29.4 27.6 24.4 Z" fill={INK} />
      <Path d="M32 29.4 V31.6 M28 32.6 Q30 35 32 31.8 Q34 35 36 32.6" stroke={INK} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <Path d="M20.6 29 L12.6 27.4 M20.6 32.4 L13 33.4 M43.4 29 L51.4 27.4 M43.4 32.4 L51 33.4" stroke="#8A6248" strokeWidth={1.1} strokeLinecap="round" />
      <Eyes x={10} y={19.4} />
      <Path d="M32 44.6 L35 50 L41 51 L36.8 55.4 L37.6 61.4 L32 58.6 L26.4 61.4 L27.2 55.4 L23 51 L29 50 Z" fill="#F2A15F" stroke="#F2A15F" strokeWidth={2.4} strokeLinejoin="round" />
      <Mirror>
        <Path d="M17.4 50 C18 55.6 21 58.6 25.4 57.4" stroke="#83583B" strokeWidth={6} strokeLinecap="round" fill="none" />
      </Mirror>
    </>
  );
}

function Flamingo() {
  return (
    <>
      <Path d="M39 56 V64" stroke="#E27F95" strokeWidth={3} strokeLinecap="round" />
      <Path d="M58 38.6 C61.6 44 60 51.6 52 56 C44 60 29 59.4 24.4 51 C21 44.6 25.6 38.6 33 38 C42 37.4 52 42.4 58 38.6 Z" fill="#F4A4B8" />
      <Path d="M34 45 C41 42 50 45.6 56.4 43 C56.4 51 46.6 55.6 38.6 53.4 C34 52 32 48.4 34 45 Z" fill="#E8829B" />
      <Path d="M27.6 47.6 C18.4 41.6 21 34.4 29 31 C39 26.6 42 12.6 31 10.6" stroke="#F4A4B8" strokeWidth={7.4} strokeLinecap="round" fill="none" />
      <Circle cx={28} cy={13} r={8.6} fill="#F7B3C4" />
      <Path d="M21 8.4 C14 8 8.6 12 8 19.4 C7.8 24 11.6 25.4 13.4 21.6 C14.8 18.6 17.6 18 21.6 18 Z" fill="#FDEDE2" />
      <Path d="M9.6 14.6 C8.6 16 8.2 17.6 8 19.4 C7.8 24 11.6 25.4 13.4 21.6 C13.9 20.5 14.6 19.7 15.4 19.2 Z" fill={INK} />
      <Circle cx={26.6} cy={11.6} r={2.5} fill={INK} />
      <Circle cx={27.4} cy={10.7} r={0.85} fill="#FFFFFF" />
      <Circle cx={30.6} cy={16.6} r={2.7} fill={CHEEK} opacity={0.8} />
    </>
  );
}

function Snail() {
  return (
    <G transform="translate(0 4)">
      <Path d="M15.4 24 L10.6 10.6 M21 23 L23.6 9.6" stroke="#EBCB98" strokeWidth={3} strokeLinecap="round" />
      <Path d="M8 30 C8 22 27 20.6 27.6 31 C28 38 26.6 44 31 46 H55 C60 47 62.6 52 61.6 55.4 Q61 57.6 58 57.6 H16 C8.6 57.6 7.6 50 8.4 43.4 C8.8 39 8 35 8 30 Z" fill="#F5DDB2" />
      <Circle cx={40.4} cy={32.4} r={19} fill="#5FAE9F" />
      <Path
        d="M55.4 39.6 C52.4 48 42 50.6 33.4 45.4 C25 39.8 24.8 27.4 33 22.2 C40.6 17.6 51 21.6 52.4 29.8 C53.6 37 47.2 42.4 41 40.6 C35 38.8 33.8 31.6 38.4 29 C42 27.2 45.8 30 45 33.2"
        stroke="#D5EFE4"
        strokeWidth={3.2}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={10} cy={9} r={4.2} fill="#F5DDB2" />
      <Circle cx={24} cy={8} r={4.2} fill="#F5DDB2" />
      <Circle cx={9.6} cy={9} r={2.5} fill={INK} />
      <Circle cx={23.6} cy={8} r={2.5} fill={INK} />
      <Circle cx={10.4} cy={8.1} r={0.85} fill="#FFFFFF" />
      <Circle cx={24.4} cy={7.1} r={0.85} fill="#FFFFFF" />
      <Smile x={14.6} y={33.4} w={3.2} />
      <Circle cx={10.4} cy={31.2} r={2.3} fill={CHEEK} opacity={0.7} />
      <Circle cx={18.9} cy={31.2} r={2.3} fill={CHEEK} opacity={0.7} />
    </G>
  );
}

function Sheep() {
  return (
    <>
      <G fill="#FFFEFA">
        <Circle cx={14} cy={25} r={9.5} />
        <Circle cx={50} cy={25} r={9.5} />
        <Circle cx={11.6} cy={38} r={9} />
        <Circle cx={52.4} cy={38} r={9} />
        <Circle cx={18} cy={51} r={9.4} />
        <Circle cx={46} cy={51} r={9.4} />
        <Circle cx={32} cy={54} r={9.4} />
        <Circle cx={22} cy={14.6} r={9} />
        <Circle cx={42} cy={14.6} r={9} />
        <Circle cx={32} cy={11.4} r={8.6} />
        <Circle cx={32} cy={34} r={21} />
      </G>
      <Mirror>
        <Path d="M9 24.4 a4.6 4.6 0 0 1 8.6 -1.6 M7.4 44.6 a4.6 4.6 0 0 1 2.6 -7.8 M14.6 54 a4.6 4.6 0 0 0 8.4 1.6 M17.6 13.4 a4.4 4.4 0 0 1 8 -1.4" stroke="#DCD2C4" strokeWidth={1.7} strokeLinecap="round" fill="none" />
        <Ellipse cx={14.6} cy={33.4} rx={7} ry={4} fill="#4A3F46" transform="rotate(-16 14.6 33.4)" />
      </Mirror>
      <Path d="M32 21 C40.6 21 45 27 44.6 35 C44 45 39.6 52 32 52 C24.4 52 20 45 19.4 35 C19 27 23.4 21 32 21 Z" fill="#5D5059" />
      <G fill="#FFFEFA">
        <Circle cx={24.6} cy={22.6} r={5.6} />
        <Circle cx={32} cy={20.4} r={6.4} />
        <Circle cx={39.4} cy={22.6} r={5.6} />
        <Circle cx={26.4} cy={35} r={3.7} />
        <Circle cx={37.6} cy={35} r={3.7} />
      </G>
      <Eyes x={5.4} y={35.2} r={2.4} />
      <Path d="M29.6 43 H34.4 L32 45.4 Z M32 45 V46.6 M29 47 Q30.6 48.8 32 46.8 Q33.4 48.8 35 47" stroke="#F0BDB2" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Cheeks x={8.8} y={41} r={2.5} o={0.8} />
    </>
  );
}

const ART: Record<AnimalId, () => React.JSX.Element> = {
  elephant: Elephant,
  giraffe: Giraffe,
  zebra: Zebra,
  hippo: Hippo,
  turtle: Turtle,
  penguin: Penguin,
  owl: Owl,
  fox: Fox,
  bear: Bear,
  frog: Frog,
  camel: Camel,
  hedgehog: Hedgehog,
  otter: Otter,
  flamingo: Flamingo,
  snail: Snail,
  sheep: Sheep,
};

/** The ones whose neck or body runs out at the foot of the board: they have to stand on the edge of what they are in. */
export const ROOTED: ReadonlySet<AnimalId> = new Set<AnimalId>(['giraffe', 'zebra', 'camel', 'otter', 'flamingo']);

/** One of the animals. It is a picture only: whatever it sits on says what it is. */
export const Animal = React.memo(function Animal({ id, size }: { id: AnimalId; size: number }) {
  const Art = ART[id];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Art />
    </Svg>
  );
});
