'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { Fx, SoftGlow as Glow } from './Fx';
import { Bloom, Breath, CHEEK, Eyes, Head, INK, LieEyes, LieProps, Looks, Part, Pillow, dots, heart, leaf, sparkle } from './lyingParts';
import type { Act, Look } from './moments/types';
import { markArt } from './svgSplit';

// The seasonal companions (Gobbles and Noel) and the event ones (Snowcap, the Beloved, Vesper, Shard) lying down, one
// drawing each, three stages each. The event companions stand as painted images; these are drawn to match them.

/* ------------------------------------------------------------------ Gobbles the turkey */

const FEATHERS = ['#C9433A', '#E8913A', '#F2C462', '#8A5A3C', '#F2C462', '#E8913A', '#C9433A'];

export function TurkeyLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  const baby = stage === 1;
  const angles = baby ? [-40, -16, 8, 32, 56] : [-58, -38, -18, 2, 22, 42, 62];
  const colors = baby ? FEATHERS.slice(1, 6) : FEATHERS;
  const len = baby ? 21 : 29;
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={112} cy={50} r={62} color="#F2A93B" />
        </>
      ) : null}
      <Part act={act} name="fan" kind={sleep ? 'sway' : 'fanT'} ox={103} oy={84}>
        {/* f0 is the feather nearest its head */}
        {angles.map((a, i) => (
          <Part key={a} act={act} name={`f${i}`} ox={103} oy={84}>
            <Ellipse cx={103} cy={84 - 15 - len} rx={baby ? 8.4 : 9.4} ry={len} fill={colors[i]} stroke={stage === 3 ? '#F7D98A' : 'none'} strokeWidth={2.4} transform={`rotate(${a} 103 84)`} />
          </Part>
        ))}
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d="M36 96 C34 74 72 62 98 62 C126 60 146 74 142 90 C140 96 134 96 128 96 Z" fill={baby ? '#A8704A' : '#8A5A3C'} />
        <Ellipse cx={74} cy={88} rx={22} ry={9} fill={baby ? '#C8946A' : '#A8704A'} />
        <Path d="M84 74 C98 64 130 66 140 78 C132 92 104 96 92 88 C86 84 82 78 84 74 Z" fill="#6E4630" />
        <Path d="M100 80 q6 6 12 0 M114 80 q6 6 12 0 M107 87 q6 5 12 0" stroke="#8A5A3C" strokeWidth={2} fill="none" strokeLinecap="round" />
      </Breath>
      <Path d="M88 95 L78 97.5 M92 95 L92 98 M112 95 L102 97.5 M116 95 L116 98" stroke="#E8A24B" strokeWidth={3} strokeLinecap="round" />
      {sleep ? <Pillow id="turkey" /> : null}
      {stage === 3 ? (
        // the harvest garland, resting on the chest
        <>
          <Path d="M26 76 Q48 98 72 76" stroke="#C9A24B" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d={leaf(66, 83, 14, 7, 0) + leaf(66, 83, 14, 7, -70) + leaf(31, 83, 13, 7, 200)} fill="#C9433A" />
          <Circle cx={67} cy={83} r={3.8} fill="#F2C462" />
        </>
      ) : null}
      <Head at={[48, 60]} s={1.06} from={[100, 104]} act={act}>
        <Circle cx={100} cy={104} r={22} fill="#B9783F" />
        <Eyes l={91} r={109} y={101} mode={eyes} rad={3.4} act={act} />
        <Part act={act} name="beak" ox={100} oy={107}>
          <Polygon points="94.5,107 105.5,107 100,115" fill="#E8A24B" />
        </Part>
        {baby ? null : (
          <Part act={act} name="wattle" ox={103} oy={111}>
            <Path d="M103 111 Q111 120 104 129 Q98 121 103 111 Z" fill="#C9433A" />
          </Part>
        )}
        <Path d={dots([85, 110, 3.8], [115, 110, 3.8])} fill={CHEEK} opacity={0.5} />
        {stage === 3 ? (
          <>
            <Path d={leaf(97, 85, 17, 6, 150)} fill="#C9433A" />
            <Path d={leaf(100, 86, 17, 6, 90)} fill="#F2C462" />
            <Path d={leaf(103, 85, 17, 6, 30)} fill="#E8913A" />
          </>
        ) : null}
        {baby ? <Path d={leaf(99, 84, 11, 4, 105) + leaf(101, 84, 10, 4, 65)} fill="#8A5A3C" /> : null}
      </Head>
    </>
  );
}

/* ------------------------------------------------------------------ Noel the donkey */

export function DonkeyLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  const baby = stage === 1;
  return (
    <>
      {stage === 3 ? <Glow cx={92} cy={56} r={62} color="#F2C462" /> : null}
      {baby ? null : (
        <Part act={act} name="star" kind="zTwinkle" ox={136} oy={stage === 3 ? 22 : 26}>
          <Path d={stage === 3 ? 'M136 4 L139.6 18.4 L152 22 L139.6 25.6 L136 42 L132.4 25.6 L120 22 L132.4 18.4 Z' : 'M136 14 L139 23 L148 26 L139 29 L136 38 L133 29 L124 26 L133 23 Z'} fill="#F2C462" />
        </Part>
      )}
      <Part act={act} name="tail" kind={sleep ? 'sway' : 'swishN'} ox={146} oy={74}>
        <Path d="M144 72 C160 72 166 82 163 90" stroke="#9C8E80" strokeWidth={4} fill="none" strokeLinecap="round" />
        <Ellipse cx={162} cy={91} rx={5} ry={6} fill="#5C5048" />
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d="M32 96 C32 80 70 53 94 57 C112 60 118 55 128 56 C146 58 153 70 152 84 C152 92 148 96 142 96 Z" fill="#A89A8C" />
        <Ellipse cx={90} cy={90} rx={26} ry={8} fill="#D8CFC4" />
        <Path d="M112 96 C110 75 144 70 148 96 Z" fill="#B4A698" />
        {stage === 3 ? (
          <>
            <Path d="M84 56 C98 60 112 58 124 56 L128 82 Q106 88 86 82 Z" fill="#2F4B8A" />
            <Path d="M86 82 Q106 88 128 82" stroke="#F2C462" strokeWidth={3} fill="none" strokeLinecap="round" />
            <Path d={dots([91, 87, 1.8], [101, 89, 1.8], [112, 89, 1.8], [123, 87, 1.8])} fill="#F2C462" />
            <Path d={sparkle(106, 70, 7)} fill="#F2C462" />
          </>
        ) : null}
      </Breath>
      <Path d="M112 89 H138 Q144 89 144 93 Q144 97 138 97 H112 Q106 97 106 93 Q106 89 112 89 Z" fill="#A89A8C" />
      <Path d="M112 89 H115 V97 H112 Q106 97 106 93 Q106 89 112 89 Z" fill="#5C5048" />
      {sleep ? <Pillow id="donkey" x={44} /> : null}
      <Head at={[46, 60]} s={0.7} from={[100, 94]} act={act}>
        <Part act={act} name="earL" kind="earN" ox={80} oy={74}>
          <Ellipse cx={76} cy={44} rx={10} ry={baby ? 24 : 28} fill="#A89A8C" rotation={-10} originX={76} originY={44} />
          <Ellipse cx={76} cy={46} rx={4.6} ry={baby ? 16 : 20} fill="#D8CFC4" rotation={-10} originX={76} originY={46} />
        </Part>
        <Part act={act} name="earR" kind="earNR" ox={120} oy={74}>
          <Ellipse cx={124} cy={44} rx={10} ry={baby ? 24 : 28} fill="#A89A8C" rotation={10} originX={124} originY={44} />
          <Ellipse cx={124} cy={46} rx={4.6} ry={baby ? 16 : 20} fill="#D8CFC4" rotation={10} originX={124} originY={46} />
        </Part>
        <Ellipse cx={100} cy={94} rx={31} ry={34} fill="#B4A698" />
        <Path d={dots([100, 61, 8], [109, 57, 7], [91, 57, 6.5])} fill="#5C5048" />
        <Ellipse cx={100} cy={117} rx={24} ry={15} fill="#E6DED4" />
        <Path d={dots([92, 116, 2.8], [108, 116, 2.8])} fill="#6B5E52" />
        <Part act={act} name="mouth" ox={100} oy={125}>
          <Path d="M93 124 Q100 129 107 124" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={86} r={114} y={90} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([76, 103, 5.4], [124, 103, 5.4])} fill={CHEEK} opacity={0.5} />
      </Head>
      {baby ? null : (
        <>
          <Part act={act} name="scarf" kind="floatyN" ox={70} oy={86}>
            <Path d="M66 82 L88 86 L87 95 L64 91 Z" fill="#C9433A" />
            <Path d="M82 85 L81 94 M78 84 L77 93" stroke="#FFFFFF" strokeWidth={1.6} />
          </Part>
          <Path d="M22 80 Q46 94 72 79 L73 88 Q47 101 23 89 Z" fill="#C9433A" />
          <Path d={dots([34, 88, 1.5], [47, 91, 1.5], [60, 88, 1.5])} fill="#FFFFFF" opacity={0.85} />
        </>
      )}
      <Path d="M24 90 H42 V97 H24 Q18 97 18 93.5 Q18 90 24 90 Z M56 90 H72 Q78 90 78 93.5 Q78 97 72 97 H56 Z" fill="#A89A8C" />
      <Path d="M24 90 H27 V97 H24 Q18 97 18 93.5 Q18 90 24 90 Z M69 90 H72 Q78 90 78 93.5 Q78 97 72 97 H69 Z" fill="#5C5048" />
    </>
  );
}

/* ------------------------------------------------------------------ Snowcap the polar bear wizard */

const NAVY = '#22306A';
const NAVY_DARK = '#1A2450';
const TRIM = '#E8C268';
const ICE_LIGHT = '#DDF3FF';
const ICE_BLUE = '#9FDBF7';
const SNOW_FUR = '#F4F2EC';

/** A six-armed snowflake of radius `r`. */
const flake = (x: number, y: number, r: number) => [0, 60, 120].map(a => {
  const dx = Math.cos((a * Math.PI) / 180) * r;
  const dy = Math.sin((a * Math.PI) / 180) * r;
  return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
}).join('');

export function FrostLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  const hand = stage === 1 ? 74 : 86;
  return (
    <>
      {stage === 3 ? <Glow cx={96} cy={54} r={62} color="#BFE6FF" /> : null}
      <Part act={act} name="tail" ox={150} oy={92}>
        <Ellipse cx={156} cy={85} rx={9} ry={11} fill={SNOW_FUR} />
      </Part>
      <Breath eyes={eyes} act={act}>
        {/* lying on his side in his robe, its hem toward his feet */}
        <Path d="M26 96 C26 82 70 55 102 56 C132 55 152 64 158 96 Z" fill={NAVY} />
        <Path d="M124 57 C142 60 153 72 158 96 H134 C136 80 132 68 124 57 Z" fill={NAVY_DARK} />
        <Path d="M145 65 C153 73 157 84 158.5 96" stroke="#D6DFEE" strokeWidth={4} fill="none" />
        {stage === 1 ? (
          <>
            <Path d={flake(106, 76, 7)} stroke={TRIM} strokeWidth={2.4} strokeLinecap="round" />
            <Path d={sparkle(90, 86, 3.4) + sparkle(128, 72, 3.4) + sparkle(122, 88, 3) + sparkle(92, 66, 2.8)} fill="#C5CEE6" />
          </>
        ) : (
          <>
            <Path d="M80 72 C104 66 130 70 151 76 L156 91 C130 86 104 84 82 89 Z" fill="#5CB3E0" />
            <Path d="M80 72 C104 66 130 70 151 76 M82 89 C104 84 130 86 156 91" stroke={TRIM} strokeWidth={2.4} fill="none" />
            {stage === 3 ? <Circle cx={112} cy={77.5} r={8.6} fill={NAVY_DARK} stroke={TRIM} strokeWidth={2.4} /> : null}
            <Path d={flake(112, 77.5, stage === 3 ? 5 : 6.6)} stroke={stage === 3 ? ICE_LIGHT : TRIM} strokeWidth={stage === 3 ? 1.8 : 2.4} strokeLinecap="round" />
            <Path d={sparkle(94, 63, 3) + sparkle(120, 62, 3) + sparkle(134, 66, 2.6)} fill="#C5CEE6" />
          </>
        )}
      </Breath>
      {sleep ? <Pillow id="frostLord" /> : null}
      {/* the staff (the apprentice's is only a wand) lies along the ground beside him */}
      <Part act={act} name="staff" ox={hand} oy={92.5}>
        <Path d={stage === 1 ? 'M70 94 L104 91' : 'M66 95.5 L154 90'} stroke={stage === 3 ? '#5A3F28' : '#7A5232'} strokeWidth={4} strokeLinecap="round" />
        <Part act={act} name="shine" ox={stage === 1 ? 110 : 163} oy={stage === 1 ? 90 : 89}>
          <Fx kind="glowEmber">
            <Circle cx={stage === 1 ? 110 : 163} cy={stage === 1 ? 90 : 89} r={13} fill={ICE_LIGHT} />
          </Fx>
        </Part>
        {stage === 1 ? (
          <>
            <Path d="M102 91.2 L110 86 L119 90 L111 95 Z" fill={ICE_BLUE} />
            <Path d="M102 91.2 L110 86 L119 90 Z" fill={ICE_LIGHT} />
          </>
        ) : (
          <>
            <Path d="M150 90.5 Q156 82 164 84 M150 90.5 Q157 97 165 94" stroke={stage === 3 ? '#D9C48A' : '#8A6A4A'} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            <Path d="M152 90 L163 83 L175 88.5 L164 95.5 Z" fill={ICE_BLUE} />
            <Path d="M152 90 L163 83 L175 88.5 Z" fill={ICE_LIGHT} />
          </>
        )}
      </Part>
      <Part act={act} name="head" kind="headNod" ox={48} oy={88}>
        <Path d={dots([29, 47, 7.5], [67, 47, 7.5])} fill={SNOW_FUR} />
        {stage === 3 ? <Path d="M20 82 L18 66 L25 72 L28 60 L34 80 Z M76 82 L80 66 L72 72 L70 60 L62 80 Z" fill={ICE_BLUE} /> : null}
        <Path d="M22 62 C22 44 34 40 48 40 C62 40 74 44 74 62 C74 78 62 86 48 86 C34 86 22 78 22 62 Z" fill={SNOW_FUR} />
        <Ellipse cx={48} cy={55} rx={19} ry={11} fill="#FFFFFF" />
        <Ellipse cx={48} cy={72} rx={12} ry={8.6} fill="#E2DED6" />
        <Ellipse cx={48} cy={67.5} rx={4.4} ry={3.4} fill="#14161F" />
        <Part act={act} name="mouth" ox={48} oy={72}>
          <Path d="M48 71 Q46 75 42.5 73 M48 71 Q50 75 53.5 73" stroke="#14161F" strokeWidth={1.7} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={38} r={58} y={60} mode={eyes} rad={4} pupil="#14161F" k={1.05} act={act} />
        <Path d={dots([30, 69, 4], [66, 69, 4])} fill="#F2C9CE" />
        {/* (what a moment puts on his head lies under his hat) */}
        {act?.onHead}
        {/* the hat, bent back over him */}
        <Part act={act} name="hat" ox={48} oy={45}>
          <Path d={stage === 1 ? 'M32 43 C34 24 48 8 74 2 C66 14 64 28 65 43 Z' : 'M31 43 C32 22 52 6 88 4 C74 14 66 28 66 43 Z'} fill={NAVY} />
          <Path d={stage === 1 ? 'M38 40 C40 26 50 13 68 6' : 'M37 40 C39 24 54 11 78 7'} stroke="#2E3F86" strokeWidth={2.6} fill="none" strokeLinecap="round" />
          <Path d={stage === 1 ? sparkle(50, 28, 3.4) + sparkle(56, 17, 2.8) : sparkle(50, 27, 3.4) + sparkle(57, 17, 3) + sparkle(69, 11, 2.4)} fill="#E6ECF8" />
          <Path d="M10 43 Q48 52 86 43 Q48 34 10 43 Z" fill={NAVY_DARK} />
          <Path d="M32 38 Q48 42.5 65 38 L65.5 43 Q48 47.5 31.5 43 Z" fill={TRIM} />
          {stage === 3 ? <Path d="M34 40 L37 31 L40 41 Z M41 41 L44.5 28 L48 42 Z M48 42 L51.5 24 L55 42 Z M55 41.5 L58.5 28 L61 41 Z" fill={ICE_LIGHT} /> : null}
          <Circle cx={stage === 1 ? 75 : 88} cy={stage === 1 ? 2.4 : 5} r={4.4} fill={stage === 3 ? ICE_LIGHT : SNOW_FUR} />
          {stage === 3 ? <Path d={flake(88, 5, 3)} stroke="#6FB9E8" strokeWidth={1.1} strokeLinecap="round" /> : null}
        </Part>
        {stage === 1 ? null : (
          <>
            <Path d="M20.5 70 L24.5 76 L20.5 84 L16.5 76 Z M75.5 70 L79.5 76 L75.5 84 L71.5 76 Z" fill={ICE_BLUE} />
            <Path d={dots([21, 68, 2.2], [75, 68, 2.2])} fill={TRIM} />
          </>
        )}
      </Part>
      {stage === 1 ? (
        <Path d="M30 86 Q48 95 68 85" stroke={TRIM} strokeWidth={2.6} strokeDasharray="0.1 4.4" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <Path d="M22 84 Q48 95 74 82 L79 88 Q74 97 66 93 Q58 99 50 95 Q40 99 33 94 Q24 96 19 89 Z" fill={SNOW_FUR} />
          <Path d="M29 88.5 Q50 97 70 87.5" stroke={TRIM} strokeWidth={2.4} strokeDasharray="0.1 4.2" fill="none" strokeLinecap="round" />
        </>
      )}
      <Part act={act} name="pawL" ox={30} oy={97}>
        <Circle cx={30} cy={94} r={6} fill={SNOW_FUR} />
      </Part>
      <Part act={act} name="pawR" ox={hand} oy={92.5}>
        <Circle cx={hand} cy={92.5} r={6} fill={SNOW_FUR} />
        <Rect x={hand - 3.5} y={92.4} width={7} height={2.4} rx={1.2} fill={TRIM} />
      </Part>
    </>
  );
}

/* ------------------------------------------------------------------ the Beloved: Cherub, Muse, The Beloved (and the Seraph) */

const MARBLE = { skin: '#F7F2EB', shade: '#EBE4D9', line: '#D0C3AF', dress: '#FFFFFF', pink: '#E8879B', rose: '#C2546F', cheek: '#F3BFC9', gold: '#E8C268', deep: '#B98E2E', eye: '#33291F' };
/** Her neon spirit form, the second look of the final stage. */
const SPIRIT: typeof MARBLE = { skin: '#D2F1F8', shade: '#A6E8FA', line: '#FA4FA0', dress: '#EAF7FB', pink: '#FA4FA0', rose: '#D62E7E', cheek: '#F79AC4', gold: '#5CF0FF', deep: '#35BFE6', eye: '#8A2A66' };

/** A wreath along the brow: leaves fanning out to both sides, in two tones. */
const wreath = (x: number, y: number, s: number, odd: boolean) =>
  [-4, -3, -2, -1, 1, 2, 3, 4].filter(i => (Math.abs(i) % 2 === 1) === odd).map(i => leaf(x + i * 5.2 * s, y - i * i * 0.34 * s, 11 * s, 5 * s, 90 - i * 13)).join('');

/** Her lashes: they go along with what her eyes do. */
function Lashes({ mode, ink, act }: { mode: LieEyes; ink: string; act?: Act }) {
  const draw = (look: Exclude<Look, 'rest'>) => {
    const d = look === 'shut' ? 'M35.5 65.5 L33 67.5 M60.5 65.5 L63 67.5'
      : look === 'glad' || look === 'tight' ? 'M35.3 65 L32.4 65.6 M60.7 65 L63.6 65.6'
      : look === 'wide' ? 'M35.6 60 L32.8 58 M60.4 60 L63.2 58'
      : look === 'half' ? 'M35.4 64.6 L32.4 64.2 M60.6 64.6 L63.6 64.2' : 'M36.3 61.5 L33.7 59.8 M59.7 61.5 L62.3 59.8';
    return <Path d={d} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />;
  };
  if (act?.looks) return <Looks act={act} mode={mode} draw={draw} />;
  return draw(mode === 'sleep' ? 'shut' : 'open');
}

export function BelovedLying({ stage, eyes, form, act }: LieProps) {
  const spirit = stage === 3 && form === 'spirit';
  const c = spirit ? SPIRIT : MARBLE;
  const sleep = eyes === 'sleep';
  const cherub = stage === 1;
  const crown: [string, string] = stage === 3 ? [c.gold, c.deep] : ['#9DB07A', '#7A9560'];
  const up = cherub ? 0 : 6; // she reclines on her plinth
  return (
    <>
      {stage === 3 ? <Glow cx={96} cy={54} r={62} color={spirit ? '#C08BFF' : '#F4B6C4'} /> : null}
      {cherub ? null : spirit ? (
        <Path d="M40 92 h5 v5 h-5 Z M84 91 h4 v4 h-4 Z M118 92 h6 v6 h-6 Z M146 91 h4 v4 h-4 Z M62 93 h4 v4 h-4 Z" fill="#FA4FA0" opacity={0.8} />
      ) : (
        <>
          <Rect x={10} y={89} width={154} height={5} rx={2} fill="#F7F2EB" />
          <Rect x={16} y={93} width={142} height={4.6} fill="#EBE4D9" />
        </>
      )}
      <G transform={up ? `translate(0 ${-up})` : undefined}>
        {cherub ? <Ellipse cx={152} cy={91} rx={8} ry={5.4} fill={c.skin} /> : null}
        <Breath eyes={eyes} act={act}>
          {/* the gown, falling away toward her feet */}
          <Path d="M30 96 C30 84 66 64 90 68 C108 58 128 60 144 72 C152 80 156 88 160 96 Z" fill={c.dress} />
          <Path d="M100 78 C108 68 128 74 146 88 M102 86 C114 82 128 86 140 94 M108 66 C126 66 142 76 153 91" stroke={c.line} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          <Path d="M88 67.5 L97 65 C94 76 94 86 97 96 L87 96 C84 86 85 76 88 67.5 Z" fill={c.pink} />
        </Breath>
        {cherub ? (
          <Part act={act} name="wing" kind={sleep ? 'ruffle' : 'flap'} ox={82} oy={72}>
            <Path d="M80 76 C82 50 104 34 134 34 C130 42 126 46 128 50 C120 50 118 54 118 58 C110 58 108 62 106 68 C98 68 88 72 80 76 Z" fill="#FFFFFF" stroke="#DDD2C2" strokeWidth={1.2} strokeLinejoin="round" />
            <Path d="M134 34 C130 42 126 46 128 50" stroke={c.gold} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            <Path d="M88 68 C98 52 112 44 126 40 M92 70 C102 60 110 56 118 54" stroke={c.line} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </Part>
        ) : null}
        {spirit ? (
          <Part act={act} name="wing" kind="zGlint" ox={86} oy={68}>
            <Path d="M84 66 Q112 24 164 44 M112 42 L120 26 M132 37 L142 22 M150 39 L160 27" stroke="#5CF0FF" strokeWidth={3.4} fill="none" strokeLinecap="round" />
            <Path d="M88 70 Q118 42 156 60 M116 54 L124 42 M136 53 L146 42" stroke="#FA4FA0" strokeWidth={3} fill="none" strokeLinecap="round" />
          </Part>
        ) : null}
        {stage === 2 ? (
          <Part act={act} name="lyre" ox={123} oy={87}>
            <G transform="translate(126 74) rotate(14)">
              <Path d="M-12 -24 C-20 -12 -16 6 -6 12 H6 C16 6 20 -12 12 -24" stroke="#E8C268" strokeWidth={5} fill="none" strokeLinecap="round" />
              <Path d="M-14 -17 H14" stroke="#B98E2E" strokeWidth={3} strokeLinecap="round" />
              <Path d="M-6 -16 V11 M0 -16 V11 M6 -16 V11" stroke="#FFF6DC" strokeWidth={1.3} />
            </G>
          </Part>
        ) : null}
        {sleep ? <G transform={up ? `translate(0 ${up - 1})` : undefined}><Pillow id="beloved" /></G> : null}
        <Part act={act} name="head" kind="headNod" ox={48} oy={88}>
          {/* hair behind: a bun on top, and long curls down her shoulder */}
          {cherub ? null : (
            <Path d={dots([48, 25, 10], [38, 31, 6], [58, 31, 6], [75, 66, 8.5], [79, 77, 8], [82, 87, 7], [22, 68, 7], [19, 79, 6.5])} fill={c.shade} />
          )}
          <Circle cx={48} cy={60} r={26.5} fill={c.shade} />
          <Ellipse cx={48} cy={63} rx={22.5} ry={21} fill={c.skin} />
          <Path d={dots([29, 50, 7.5], [36, 43, 7.5], [48, 40, 8], [60, 43, 7.5], [67, 50, 7.5], [25, 60, 6.5], [71, 60, 6.5], [26, 71, 5.5], [70, 71, 5.5])} fill={c.skin} />
          <Path d="M27 53 a4 4 0 1 1 5 -4 M34 45 a4 4 0 1 1 5 -4 M46 43 a4 4 0 1 1 5 -4 M58 44 a4 4 0 1 1 5 -3 M65 52 a4 4 0 1 1 5 -3 M23 63 a3.6 3.6 0 1 1 4 -4 M70 63 a3.6 3.6 0 1 1 4 -4" stroke={c.line} strokeWidth={1.5} fill="none" strokeLinecap="round" />
          {cherub ? null : <Path d="M72 70 a4 4 0 1 1 5 -4 M77 81 a4 4 0 1 1 5 -4" stroke={c.line} strokeWidth={1.5} fill="none" strokeLinecap="round" />}
          <Eyes l={39.5} r={56.5} y={64} mode={eyes} rad={3.9} pupil={c.eye} act={act} />
          <Lashes mode={eyes} ink={c.eye} act={act} />
          <Path d={dots([33, 71.5, 4], [63, 71.5, 4])} fill={c.cheek} />
          <Path d="M46.5 70 Q48 71.5 49.5 70" stroke={c.line} strokeWidth={1.4} fill="none" strokeLinecap="round" />
          <Part act={act} name="mouth" ox={48} oy={76}>
            <Path d="M44 75 Q48 78.5 52 75" stroke={c.rose} strokeWidth={1.9} fill="none" strokeLinecap="round" />
          </Part>
          <Part act={act} name="wreath" ox={48} oy={38}>
            <Path d={wreath(48, 38, 1, true)} fill={crown[0]} />
            <Path d={wreath(48, 38, 1, false)} fill={crown[1]} />
            <Circle cx={48} cy={33} r={5} fill={c.pink} />
            <Path d="M46 34 a2.4 2.4 0 1 1 3.6 0.6" stroke={c.rose} strokeWidth={1.3} fill="none" strokeLinecap="round" />
          </Part>
          {spirit ? (
            <Part act={act} name="halo" ox={50} oy={22}>
              <Ellipse cx={50} cy={22} rx={30} ry={7} stroke="#5CF0FF" strokeWidth={2.2} fill="none" rotation={-8} originX={50} originY={22} />
            </Part>
          ) : null}
          {act?.onHead}
        </Part>
        {/* arms folded in front; the cherub and the Beloved hold a heart */}
        <Path d="M80 76 Q86 91 68 92 H28" stroke={c.shade} strokeWidth={8.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M80 75.5 Q86 90 68 91 H28" stroke={c.skin} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {stage === 2 ? null : (
          <>
            <Part act={act} name="heart" ox={73} oy={88}>
              <Path d={heart(73, 87, 1.6)} fill={c.pink} />
              <Circle cx={68.5} cy={81.5} r={1.9} fill="#FFFFFF" opacity={0.7} />
            </Part>
            <Path d={dots([64, 91.5, 4], [81, 89, 4.2])} fill={c.skin} />
          </>
        )}
      </G>
      {stage === 3 && !spirit ? (
        <Part act={act} name="roses" ox={141} oy={94}>
          <Path d={leaf(150, 88, 12, 6, 20) + leaf(128, 90, 11, 6, 160)} fill="#7A9560" />
          <Path d={dots([140, 86, 6], [150, 89, 5], [131, 90, 4.6])} fill="#E8879B" />
          <Path d="M137.5 87.5 a3 3 0 1 1 4.4 0.6 M148 90 a2.4 2.4 0 1 1 3.6 0.4" stroke="#C2546F" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        </Part>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ Vesper of the fen */

const CLOAK = '#2E4A3A';
const HOOD = '#3E5C48';
const CLOAK_DARK = '#23382D';
const SWORD_GOLD = '#C9A35A';
const GRIP = '#8A6A3A';

/** Eyes like two lamps in the dark of the hood; shut, they are two soft blue lines. */
function LampEyes({ l, r, y, mode, act }: { l: number; r: number; y: number; mode: LieEyes; act?: Act }) {
  const halo = (dx = 0, dy = 0, k = 1, rx = dx) => <Path d={dots([l + dx, y + dy, 7 * k], [r + rx, y + dy, 7 * k])} fill="#2C3A54" />;
  const light = (dx = 0, dy = 0, k = 1, rx = dx) => (
    <>
      <Path d={dots([l + dx, y + dy, 3.9 * k], [r + rx, y + dy, 3.9 * k])} fill="#4FA6F2" />
      <Path d={dots([l + dx, y + dy - 0.4, 1.8 * k], [r + rx, y + dy - 0.4, 1.8 * k])} fill="#FFFFFF" />
    </>
  );
  /** Lines of light, with a little of it on the dark around them. */
  const glowing = (d: string) => (
    <>
      <Path d={d} stroke="#2C3A54" strokeWidth={6.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={d} stroke="#6FC3FF" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
  const draw = (look: Exclude<Look, 'rest'>) => {
    switch (look) {
      case 'shut': return <Eyes l={l} r={r} y={y} mode="sleep" pupil="#6FC3FF" />;
      case 'glad': return glowing(`M${l - 4.4} ${y + 2} Q${l} ${y - 5.4} ${l + 4.4} ${y + 2} M${r - 4.4} ${y + 2} Q${r} ${y - 5.4} ${r + 4.4} ${y + 2}`);
      case 'tight': return glowing(`M${l - 3.4} ${y - 3} L${l + 2.6} ${y} L${l - 3.4} ${y + 3} M${r + 3.4} ${y - 3} L${r - 2.6} ${y} L${r + 3.4} ${y + 3}`);
      // turned down low
      case 'half': return <><Path d={dots([l, y + 1, 5], [r, y + 1, 5])} fill="#232C42" /><Path d={`M${l - 3.6} ${y + 0.6}a3.6 3.2 0 0 0 7.2 0Z M${r - 3.6} ${y + 0.6}a3.6 3.2 0 0 0 7.2 0Z`} fill="#4FA6F2" /></>;
      case 'wide': return <>{halo(0, -0.5, 1.2)}{light(0, -0.5, 1.35)}</>;
      case 'up': return <>{halo(0, -2.6)}{light(0, -2.6)}</>;
      case 'down': return <>{halo(0, 2)}{light(0, 2.6)}</>;
      case 'left': return <>{halo(-1.6)}{light(-3)}</>;
      case 'right': return <>{halo(1.6)}{light(3)}</>;
      case 'nose': return <>{halo()}{light(2.4, 1.4, 1, -2.4)}</>;
      default: return <>{halo()}{light()}</>;
    }
  };
  if (act?.looks) return <Looks act={act} mode={mode} draw={draw} />;
  if (mode === 'sleep') return draw('shut');
  const dy = mode === 'up' ? -2.6 : 0;
  return (
    <>
      {halo(0, dy)}
      <Part act={act} name="eyes" kind="blink" ox={(l + r) / 2} oy={y + dy}>{light(0, dy)}</Part>
    </>
  );
}

/** The little white dove that keeps Vesper company, facing left, standing at (x, y). */
function LittleDove({ x, y, sleep, act }: { x: number; y: number; sleep: boolean; act?: Act }) {
  return (
    <Part act={act} name="dove" kind="peck" ox={x} oy={y}>
      <G transform={`translate(${x} ${y})`}>
        <Path d="M6 -7 L15 -5 L7 -2 Z" fill="#E3DED2" />
        <Path d="M-8 -5 a7.5 5.2 0 1 0 15 0 a7.5 5.2 0 1 0 -15 0Z" fill="#F4F1EA" />
        <Part act={act} name="doveHead" ox={-4} oy={-7}>
          <Circle cx={-5.5} cy={-9.5} r={3.8} fill="#F4F1EA" />
          <Path d="M-9 -10 L-12.5 -8.8 L-9 -7.8 Z" fill="#E8A24B" />
          {sleep ? <Path d="M-8 -10 Q-6.8 -9 -5.6 -10" stroke={INK} strokeWidth={0.9} fill="none" /> : <Circle cx={-6.6} cy={-10.2} r={0.9} fill={INK} />}
        </Part>
        <Part act={act} name="doveWing" ox={0} oy={-5}>
          <Path d="M-1 -5 Q2 -14 9 -12 Q8 -5 3 -3 Z" fill="#E3DED2" />
        </Part>
      </G>
    </Part>
  );
}

export function VesperLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  const hood = stage === 3 ? CLOAK : HOOD;
  return (
    <>
      {stage === 3 ? <Glow cx={96} cy={54} r={62} color="#6FC3FF" /> : null}
      {stage === 1 ? (
        // the broken sword is still strapped across the back
        <Part act={act} name="sword" ox={120} oy={70}>
          <Path d="M128 62 L110 78" stroke="#C5CCD8" strokeWidth={9} />
          <Path d="M118 48 L141 72" stroke={GRIP} strokeWidth={6.4} strokeLinecap="round" />
          <Path d="M131 59 L147 44" stroke="#3A2C26" strokeWidth={6.4} strokeLinecap="round" />
          <Path d={dots([117, 47, 4.6], [142, 73, 4.6], [151, 40, 6])} fill={SWORD_GOLD} />
          <Circle cx={151} cy={40} r={2.6} fill="#6FC3FF" />
        </Part>
      ) : null}
      {stage === 3 ? null : <Path d="M144 85 H165 M142 93 H168" stroke="#2A2433" strokeWidth={6} strokeLinecap="round" />}
      <Breath eyes={eyes} act={act}>
        {/* wrapped in the cloak, its torn hem at the feet */}
        <Path d={stage === 3
          ? 'M26 96 C26 78 70 53 104 54 C136 52 158 64 164 78 L156 80 L168 87 L158 89 L170 96 Z'
          : 'M34 96 C34 80 70 56 102 58 C128 57 146 66 152 76 L145 79 L156 85 L146 88 L156 96 Z'} fill={CLOAK} />
        <Path d={stage === 3 ? 'M112 54 C136 54 158 64 164 78 L156 80 L168 87 L158 89 L170 96 H134 C138 80 128 64 112 54 Z' : 'M112 58 C130 58 146 66 152 76 L145 79 L156 85 L146 88 L156 96 H128 C132 82 124 68 112 58 Z'} fill={CLOAK_DARK} />
        <Path d="M80 66 C94 60 106 66 110 78 C112 86 110 92 108 96 H98 C102 82 96 70 80 66 Z" fill={HOOD} opacity={0.8} />
      </Breath>
      {stage === 3 ? (
        <>
          <Path d="M118 58 C122 64 118 68 121 74 M146 66 C150 72 146 76 149 82" stroke="#6E8B4E" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Ellipse cx={132} cy={58} rx={10} ry={3} fill="#4E7A5E" />
          <Part act={act} name="lily" ox={132} oy={58}>
            <Bloom x={132} y={54} r={3.6} fill="#F2B6C8" />
          </Part>
        </>
      ) : null}
      {stage === 2 ? (
        <>
          <Ellipse cx={82} cy={68} rx={15} ry={9} fill="#4E6B55" stroke={SWORD_GOLD} strokeWidth={2.6} rotation={24} originX={82} originY={68} />
          <Part act={act} name="beads" ox={118} oy={63}>
            <Path d="M118 63 C124 68 125 74 124 80" stroke="#D9C08A" strokeWidth={3.6} strokeDasharray="0.1 4.4" fill="none" strokeLinecap="round" />
            <Path d="M124 81 V91 M120.5 84.5 H127.5" stroke={TRIM} strokeWidth={2.6} strokeLinecap="round" />
          </Part>
        </>
      ) : null}
      {stage === 3 ? <Path d={dots([76, 76, 11], [90, 70, 10], [84, 84, 9], [24, 82, 8])} fill="#8FA58A" /> : null}
      {stage === 3 ? <Path d={dots([70, 84, 9], [84, 76, 7]) } fill="#A5B8A0" /> : null}
      {sleep ? <Pillow id="vesper" /> : null}
      <Part act={act} name="head" kind="headNod" ox={48} oy={88}>
        <Path d={stage === 2
          ? 'M48 88 C28 88 18 76 19 60 C20 42 38 34 52 12 C54 9 58 11 56 15 C60 32 77 42 77 60 C78 76 68 88 48 88 Z'
          : 'M48 32 C66 32 77 44 77 60 C77 78 66 88 48 88 C30 88 19 78 19 60 C19 44 30 32 48 32 Z'} fill={hood} />
        {stage === 3 ? null : <Path d={stage === 2 ? 'M26 44 Q42 34 50 20' : 'M28 58 Q30 38 48 38 Q66 38 68 58'} stroke="#55745C" strokeWidth={3.4} fill="none" strokeLinecap="round" />}
        <Circle cx={48} cy={64} r={19.5} fill="#1B1424" />
        <LampEyes l={40.5} r={55.5} y={63} mode={eyes} act={act} />
        {stage === 3 ? (
          <Part act={act} name="crown" ox={48} oy={38}>
            <Path d="M25 36 L27 14 L36 26 L43 10 L48.5 24 L54 10 L61 26 L70 14 L71 36 Z" fill="#B98C3E" />
            <Path d="M24.5 32 H71.5 V38 H24.5 Z" fill="#8F6A2C" />
            <Path d={dots([35, 35, 2], [48, 35, 2.8], [61, 35, 2])} fill="#6FC3FF" />
            <Path d="M48.5 -3 V9 M44 1 H53" stroke={TRIM} strokeWidth={2.8} strokeLinecap="round" />
            <Path d="M29 38 Q27 44 30 49 M67 38 Q70 46 67 51" stroke="#6E8B4E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
          </Part>
        ) : null}
        {act?.onHead}
      </Part>
      {stage === 1 ? (
        <>
          <Path d="M28 84 Q48 98 70 82" stroke="#D9C08A" strokeWidth={5} strokeDasharray="0.1 6" fill="none" strokeLinecap="round" />
          <Part act={act} name="beads" ox={49} oy={88}>
            <Path d="M49 89 V97.5 M45.5 92 H52.5" stroke={TRIM} strokeWidth={2.8} strokeLinecap="round" />
          </Part>
          <LittleDove x={48} y={33} sleep={sleep} act={act} />
          <Path d={dots([78, 93, 5])} fill="#2A2433" />
        </>
      ) : (
        // the sword lies along the ground in front, a hand resting on the grip
        <>
          <Part act={act} name="sword" ox={86} oy={92}>
            <Path d="M100 88.5 L160 89.5 L170 92.5 L160 95.5 L100 96 Z" fill="#B9C1CE" />
            <Path d="M100 88.5 L160 89.5 L170 92.5 L100 92 Z" fill="#DDE3EC" />
            {stage === 2 ? (
              <Path d="M126 88 L130 93 L134 89 L138 96" stroke={TRIM} strokeWidth={2} fill="none" strokeLinejoin="round" />
            ) : (
              <Path d="M106 92.2 H152" stroke="#8FCBF5" strokeWidth={2} strokeLinecap="round" />
            )}
            <Path d="M78 92.3 H98" stroke="#3A2C26" strokeWidth={5.4} strokeLinecap="round" />
            <Path d="M100 82 V96" stroke={GRIP} strokeWidth={5.4} strokeLinecap="round" />
            <Path d={dots([100, 80, 3.8], [73, 92.3, 4.6])} fill={SWORD_GOLD} />
            <Circle cx={73} cy={92.3} r={2} fill="#6FC3FF" />
            <Circle cx={86} cy={92} r={5} fill={stage === 3 ? '#D8D2C0' : '#2A2433'} />
          </Part>
          <LittleDove x={stage === 3 ? 108 : 104} y={stage === 3 ? 55 : 59} sleep={sleep} act={act} />
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Shard, the sword spirit */

const LIGHT = '#E8FAFF';
const SEA = '#5EC8E0';
const SKY = '#8EE6F5';
const FROST = '#C8F6FF';
const STEEL = '#2A3A4E';
const RIM = '#D9B457';

/** One of the little crosses on the blade, turned to lie along it. */
function bladeCross(x: number, y: number, tip: number): string {
  const a = Math.atan2(27, tip - 74);
  const p = (along: number, across: number) => `${(x + along * Math.cos(a) - across * Math.sin(a)).toFixed(1)} ${(y + along * Math.sin(a) + across * Math.cos(a)).toFixed(1)}`;
  return `M${p(-4.5, 0)}L${p(5.5, 0)}M${p(-1.2, -2.8)}L${p(-1.2, 2.8)}`;
}

/** A sword at rest: tipped over onto its pommel and point, wings folded back along the blade. */
export function GladiLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  const tip = stage === 1 ? 138 : stage === 2 ? 158 : 171;
  const wide = stage === 1 ? 7 : stage === 2 ? 11 : 13;
  const r = 25;
  return (
    <>
      {stage === 3 ? <Glow cx={92} cy={56} r={62} color="#7FDDF2" /> : null}
      {/* the far wing */}
      {stage === 1 ? null : (
        <Part act={act} name="farWing" ox={66} oy={56}>
          <Path d={leaf(62, 52, stage === 3 ? 64 : 50, 13, 44) + leaf(64, 56, stage === 3 ? 70 : 54, 13, 31)} fill={SEA} />
        </Part>
      )}
      <Part act={act} name="blade" ox={74} oy={68}>
        <Path d={`M74 ${66 - wide} L${tip} 95 L70 ${68 + wide} Z`} fill={LIGHT} />
        <Path d={`M74 68 L${tip} 95 L70 ${68 + wide} Z`} fill="#A3DCE8" />
        <Path d={`M80 69.6 L${tip - 22} 89`} stroke="#3E9DB8" strokeWidth={2.2} strokeLinecap="round" />
        <Path d={stage === 1 ? bladeCross(106, 81, tip) : bladeCross(74 + (tip - 74) * 0.5, 81.5, tip) + bladeCross(74 + (tip - 74) * 0.68, 86.5, tip)} stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />
      </Part>
      {/* the near wing, folded over the blade. (In the nook it is what breathes: a sword has no chest.) */}
      <Part act={act} name="body" kind={act ? (sleep ? 'breatheSlow' : 'breatheLie') : undefined} ox={74} oy={84}>
        {/* (in a group of its own, so that the breath and the wing are two layers with two names) */}
        <G>
        <Part act={act} name="wing" kind={sleep ? 'breatheSlow' : 'ruffle'} ox={74} oy={70}>
          {stage === 1 ? (
            <>
              <Path d={leaf(62, 50, 30, 9, 38)} fill={SEA} />
              <Path d={leaf(66, 58, 30, 9, 20)} fill={SKY} />
              <Path d={leaf(68, 66, 26, 8, 4)} fill={FROST} />
            </>
          ) : (
            <>
              <Path d={leaf(66, 54, stage === 3 ? 82 : 62, 12, 21) + leaf(70, 74, stage === 3 ? 54 : 40, 9, -20)} fill={SEA} />
              <Path d={leaf(66, 58, stage === 3 ? 82 : 62, 12, 11) + leaf(70, 70, stage === 3 ? 60 : 46, 9, -10)} fill={SKY} />
              <Path d={leaf(66, 62, stage === 3 ? 74 : 56, 11, 1)} fill={FROST} />
              {stage === 3 ? <Path d={leaf(68, 58, 46, 9, 15) + leaf(68, 64, 44, 8, 4)} fill="#EAFCFF" /> : null}
            </>
          )}
        </Part>
        </G>
      </Part>
      {sleep ? <Pillow id="gladi" /> : null}
      {/* the crossguard, on its side */}
      <Path d="M83 36 Q70 66 74 92" stroke={STEEL} strokeWidth={9} fill="none" strokeLinecap="round" />
      <Path d="M83 36 Q71 66 75 92" stroke={RIM} strokeWidth={2} fill="none" />
      {stage === 3 ? <Path d="M78 46 L88 47 L77 56 Z M73 78 L83 82 L73 87 Z" fill={RIM} /> : null}
      <Path d={dots([85, 34, 5.4], [76, 92, 5])} fill={STEEL} stroke={RIM} strokeWidth={2} />
      <Path d="M75 60 L81 67 L75 74 L70 67 Z" fill="#6FEAF5" stroke={RIM} strokeWidth={1.8} />
      <Part act={act} name="head" kind="headNod" ox={48} oy={90}>
        <Part act={act} name="plume" ox={40} oy={58}>
          {stage === 1 ? <Path d={leaf(34, 46, 16, 7, 130) + leaf(28, 54, 16, 7, 150)} fill={SEA} /> : (
            <>
              <Path d={leaf(38, 48, stage === 3 ? 44 : 34, 10, 112) + leaf(27, 64, stage === 3 ? 28 : 23, 8, 166)} fill={SEA} />
              <Path d={leaf(32, 54, stage === 3 ? 38 : 30, 10, 134)} fill={SKY} />
              <Path d={leaf(29, 60, stage === 3 ? 33 : 27, 9, 150)} fill={FROST} />
            </>
          )}
        </Part>
        <Circle cx={48} cy={66} r={r} fill={LIGHT} />
        <Path d="M56 42.5 A25 25 0 0 1 56 89.5 Q68 66 56 42.5 Z" fill="#BFE4EE" />
        <Circle cx={48} cy={66} r={r} fill="none" stroke={RIM} strokeWidth={2.6} />
        <Eyes l={38.5} r={57.5} y={68} mode={eyes} rad={4.2} pupil="#14202C" k={1.05} act={act} />
        <Part act={act} name="mouth" ox={48} oy={78}>
          <Path d="M44.5 77 Q48 80 51.5 77" stroke="#14202C" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </Part>
        <Path d="M31.5 75.5 a4 2.6 0 1 0 8 0 a4 2.6 0 1 0 -8 0Z M56.5 75.5 a4 2.6 0 1 0 8 0 a4 2.6 0 1 0 -8 0Z" fill="#F2C3CE" />
        {stage === 3 && !sleep ? (
          <Part act={act} name="brows" ox={48} oy={61}>
            <Path d="M33 58.5 L43 62.5 M63 58.5 L53 62.5" stroke="#14202C" strokeWidth={2} strokeLinecap="round" />
          </Part>
        ) : null}
        {stage === 1 ? null : (
          <>
            <Path d="M48 45.5 L51.5 50.5 L48 55.5 L44.5 50.5 Z" fill="#6FEAF5" stroke={RIM} strokeWidth={1.3} />
            <Part act={act} name="halo" kind="haloFloat" ox={48} oy={31}>
              <Ellipse cx={48} cy={31} rx={19} ry={5} fill="none" stroke={RIM} strokeWidth={2.8} />
              {stage === 3 ? <Path d="M33 29 L35 22 L38 27.5 Z M40 27 L42.5 19 L45 26.5 Z M46 26 L48 16 L50.5 26 Z M51.5 26.5 L54 19 L56.5 27 Z M58.5 27.5 L61.5 22 L63 29 Z" fill={RIM} /> : null}
            </Part>
          </>
        )}
        {act?.onHead}
      </Part>
      <Part act={act} name="stars" kind="twinkle" ox={136} oy={stage === 3 ? 14 : 34}>
        <Path d={stage === 1 ? sparkle(122, 52, 5) : sparkle(136, stage === 3 ? 14 : 34, 6) + sparkle(160, stage === 3 ? 56 : 62, 4.4)} fill="#F2FDFF" />
      </Part>
    </>
  );
}

markArt(TurkeyLying, DonkeyLying, FrostLying, LampEyes, LittleDove, VesperLying, GladiLying, Lashes, BelovedLying);
