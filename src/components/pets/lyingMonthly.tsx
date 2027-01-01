'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { Fx, SoftGlow as Glow } from './Fx';
import { Bloom, Breath, CHEEK, Eyes, Head, INK, LieProps, Part, Pillow, dots, heart, leaf, sparkle } from './lyingParts';
import { tint, TintName } from './tint';
import { markArt } from './svgSplit';

// The twelve monthly companions lying down, one drawing each, three stages each. Colors and faces are the standing
// art's (zodiacArt.tsx), and each stage keeps what makes it itself there: the nutshell, the haystack, the lantern.
// What is in a Part has a name, and can be moved by itself in the Prayer Nook (moments/).

const paint = (name: TintName, on: boolean) => (c: string) => (on ? tint(name, c) : c);
const wag = (eyes: LieProps['eyes'], awake: 'zSwish' | 'zWag' | 'zCurly' | 'tailWag' = 'zSwish') => (eyes === 'sleep' ? 'sway' : awake);

/* ------------------------------------------------------------------ Nib the rat */

export function RatLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? (
        <Part act={act} name="post" ox={166} oy={97}>
          <Part act={act} name="glow" ox={148} oy={46}>
            <Glow cx={148} cy={46} r={38} color="#F2A93B" kind="glowEmber" />
          </Part>
          <Path d="M166 96 L162 26 Q160 16 148 20" stroke="#7A5232" strokeWidth={3.4} fill="none" strokeLinecap="round" />
          <Part act={act} name="lantern" kind="zLantern" ox={148} oy={20}>
            <Path d="M148 20 V28" stroke="#C9A24B" strokeWidth={1.6} />
            <Ellipse cx={148} cy={42} rx={11} ry={12} fill="#FFF1C4" />
            <Ellipse cx={148} cy={43} rx={5} ry={6.5} fill="#F2A93B" />
            <Path d="M140 28 H156 V31 H140 Z M140 53 H156 V56 H140 Z" fill="#C9A24B" />
          </Part>
        </Part>
      ) : null}
      <Part act={act} name="tail" kind={wag(eyes)} ox={142} oy={86}>
        <Path d={stage === 3 ? 'M136 86 C154 98 174 92 170 76' : 'M136 82 C166 92 178 62 160 46 C154 40 146 44 149 51'} stroke="#E3A9A6" strokeWidth={3.8} fill="none" strokeLinecap="round" />
      </Part>
      {stage === 1 ? <Ellipse cx={104} cy={70} rx={52} ry={10} fill="#5A3A24" /> : null}
      <Breath eyes={eyes} act={act}>
        <Path d={stage === 1 ? 'M62 88 C58 68 78 55 102 56 C130 57 148 70 146 88 Z' : 'M36 96 C36 80 64 56 102 56 C132 56 150 70 150 84 C150 92 146 96 140 96 Z'} fill="#B9B4C2" />
        <Ellipse cx={126} cy={80} rx={19} ry={15} fill="#C8C3D0" />
        {stage === 1 ? null : <Ellipse cx={88} cy={90} rx={24} ry={7} fill="#E3DEE8" />}
      </Breath>
      {stage === 1 ? (
        <>
          <Path d="M52 70 Q104 84 156 70 Q154 97 118 97 H90 Q54 97 52 70 Z" fill="#9A6646" />
          <Path d="M70 80 Q76 90 88 93 M138 80 Q132 90 120 93 M104 82 V93" stroke="#7A4E34" strokeWidth={2} fill="none" strokeLinecap="round" />
          <G transform="translate(158 88) rotate(24)">
            <Ellipse cx={0} cy={0} rx={5.5} ry={8} fill="#E8C27A" />
            <Path d="M-1 -5 L1 5" stroke="#C9A04A" strokeWidth={1.2} />
          </G>
        </>
      ) : (
        <Ellipse cx={128} cy={94} rx={12} ry={4.4} fill="#E8A9B4" />
      )}
      {sleep ? <Pillow id="rat" /> : null}
      {stage === 3 ? <Path d="M66 80 L82 91 L74 97 L60 88 Z M24 74 Q48 92 72 74 L73 83 Q48 101 23 83 Z" fill="#E8A24B" /> : null}
      <Head act={act} at={[48, 60]} s={0.72}>
        <Part act={act} name="earL" ox={78} oy={76}>
          <Circle cx={66} cy={62} r={20} fill="#B9B4C2" />
          <Circle cx={66} cy={62} r={12} fill="#E8A9B4" />
        </Part>
        <Part act={act} name="earR" ox={122} oy={76}>
          <Circle cx={134} cy={62} r={20} fill="#B9B4C2" />
          <Circle cx={134} cy={62} r={12} fill="#E8A9B4" />
        </Part>
        <Circle cx={100} cy={92} r={36} fill="#C8C3D0" />
        <Ellipse cx={100} cy={107} rx={14} ry={11} fill="#E3DEE8" />
        <Part act={act} name="nose" ox={100} oy={101}>
          <Circle cx={100} cy={101} r={4.4} fill={CHEEK} />
        </Part>
        <Part act={act} name="whiskers" ox={100} oy={106}>
          <Path d="M86 104 L60 99 M86 110 L61 113 M114 104 L140 99 M114 110 L139 113" stroke="#8A8494" strokeWidth={1.8} strokeLinecap="round" />
        </Part>
        <Eyes l={86} r={114} y={90} mode={eyes} rad={4.8} k={1.4} act={act} />
      </Head>
      <Part act={act} name="pawL" ox={stage === 1 ? 58 : 34} oy={stage === 1 ? 82 : 94}>
        <Circle cx={stage === 1 ? 58 : 34} cy={stage === 1 ? 82 : 94} r={5} fill="#E8A9B4" />
      </Part>
      <Part act={act} name="pawR" ox={stage === 1 ? 72 : 60} oy={stage === 1 ? 84 : 94}>
        <Circle cx={stage === 1 ? 72 : 60} cy={stage === 1 ? 84 : 94} r={5} fill="#E8A9B4" />
      </Part>
    </>
  );
}

/* ------------------------------------------------------------------ Bao the ox */

export function OxLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={58} r={62} color="#D9B25A" />
          <Part act={act} name="wheat" kind="sway" ox={156} oy={96}>
            <Path d="M150 96 L151 34 M157 96 L160 26 M162 96 L167 38" stroke="#C9A24B" strokeWidth={2} strokeLinecap="round" />
            <Path d={leaf(151, 42, 22, 7, 90) + leaf(160, 34, 22, 7, 86) + leaf(166.5, 46, 20, 7, 82)} fill="#E8C462" />
          </Part>
        </>
      ) : null}
      <Part act={act} name="tail" kind={wag(eyes)} ox={146} oy={70}>
        {stage === 3 ? (
          <>
            <Path d="M146 68 C158 70 162 78 159 86" stroke="#8A5A3C" strokeWidth={5} fill="none" strokeLinecap="round" />
            <Path d="M159 82 C166 86 166 94 160 97 C152 95 152 87 159 82 Z" fill="#4A2E22" />
          </>
        ) : (
          <>
            <Path d="M144 70 C164 70 168 54 160 42" stroke="#8A5A3C" strokeWidth={5} fill="none" strokeLinecap="round" />
            <Path d="M160 46 C150 40 154 28 162 24 C170 32 168 42 160 46 Z" fill="#4A2E22" />
          </>
        )}
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d="M34 96 C32 78 66 46 92 50 C106 53 118 52 130 54 C148 57 155 70 154 84 C154 92 150 96 144 96 Z" fill="#8A5A3C" />
        <Ellipse cx={102} cy={90} rx={30} ry={9} fill="#C8946A" />
        <Path d="M114 96 C112 74 146 70 150 96 Z" fill="#9A6646" />
      </Breath>
      {stage === 1 ? (
        <Part act={act} name="hay" ox={100} oy={97}>
          <Path d="M36 97 Q42 86 58 88 Q68 78 80 82 Q92 72 108 80 Q126 70 138 80 Q158 76 166 97 Z" fill="#E3C06A" />
          <Path d="M52 95 L58 90 M72 93 L80 86 M90 94 L94 82 M108 94 L104 84 M122 93 L130 84 M142 94 L144 84 M154 94 L160 88 M98 82 L88 72 M132 80 L142 70" stroke="#C9A04A" strokeWidth={2} strokeLinecap="round" />
        </Part>
      ) : (
        <>
          <Path d="M112 91 Q112 87 118 87 H140 Q146 87 146 92 Q146 97 140 97 H118 Q112 97 112 91 Z" fill="#8A5A3C" />
          <Path d="M112 91 Q112 87 118 87 H121 V97 H118 Q112 97 112 91 Z" fill="#3A2A22" />
        </>
      )}
      {sleep ? <Pillow id="ox" /> : null}
      <Head act={act} at={[48, 60]} s={0.72}>
        <Path d="M74 72 Q46 62 54 32 Q66 52 88 60 Z M126 72 Q154 62 146 32 Q134 52 112 60 Z" fill="#F3EBDD" />
        <Part act={act} name="earL" ox={72} oy={86}>
          <Ellipse cx={60} cy={86} rx={15} ry={8} fill="#7A4E34" />
        </Part>
        <Part act={act} name="earR" ox={128} oy={86}>
          <Ellipse cx={140} cy={86} rx={15} ry={8} fill="#7A4E34" />
        </Part>
        <Circle cx={100} cy={92} r={36} fill="#9A6646" />
        <Path d={dots([92, 60, 7], [101, 57, 7.5], [109, 61, 6])} fill="#4A2E22" />
        <Part act={act} name="muzzle" ox={100} oy={104}>
          <Ellipse cx={100} cy={112} rx={24} ry={15} fill="#E3B994" />
          <Path d={dots([91, 110, 3], [109, 110, 3])} fill="#6B3F2A" />
        </Part>
        <Part act={act} name="ring" ox={100} oy={116}>
          <Circle cx={100} cy={122} r={6.5} fill="none" stroke="#F2C462" strokeWidth={3} />
        </Part>
        <Eyes l={85} r={115} y={87} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([73, 101, 5], [127, 101, 5])} fill={CHEEK} opacity={0.45} />
        {stage === 3 ? (
          <Part act={act} name="crown" ox={100} oy={58}>
            <Path d="M62 60 Q100 40 138 60" stroke="#C9A24B" strokeWidth={5} fill="none" strokeLinecap="round" />
            <Path d={leaf(74, 55, 17, 7, 140) + leaf(86, 50, 17, 7, 118) + leaf(114, 50, 17, 7, 62) + leaf(126, 55, 17, 7, 40)} fill="#F2C462" />
            <Bloom x={100} y={47} r={5.4} fill="#E8735F" />
          </Part>
        ) : null}
      </Head>
      {stage === 1 ? (
        <Part act={act} name="bell" ox={66} oy={82}>
          <Circle cx={66} cy={87} r={5.4} fill="#F2C462" />
          <Circle cx={66} cy={89.6} r={1.5} fill="#8A6A2A" />
        </Part>
      ) : (
        <>
          <Part act={act} name="pawL" ox={44} oy={95}>
            <Path d="M22 92 Q22 87 28 87 H44 V97 H28 Q22 97 22 92 Z" fill="#8A5A3C" />
            <Path d="M22 92 Q22 87 28 87 H31 V97 H28 Q22 97 22 92 Z" fill="#3A2A22" />
          </Part>
          <Part act={act} name="pawR" ox={56} oy={95}>
            <Path d="M56 87 H72 Q78 87 78 92 Q78 97 72 97 H56 Z" fill="#8A5A3C" />
            <Path d="M69 87 H72 Q78 87 78 92 Q78 97 72 97 H69 Z" fill="#3A2A22" />
          </Part>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Rory the tiger */

export function TigerLying({ stage, eyes, act }: LieProps) {
  const t = paint('white', stage === 3);
  const sleep = eyes === 'sleep';
  const fur = t('#E8913A');
  const cream = t('#FFF3E2');
  const stripe = t('#3A2A22');
  return (
    <>
      {stage === 3 ? <Glow cx={92} cy={56} r={62} color="#8EC9F0" /> : null}
      <Part act={act} name="tail" kind={wag(eyes)} ox={144} oy={76}>
        <Path d="M142 76 C168 78 174 52 158 36" stroke={fur} strokeWidth={8} fill="none" strokeLinecap="round" />
        <Path d="M152 80 L155 72 M162 70 L169 71 M162 56 L171 53" stroke={stripe} strokeWidth={3} strokeLinecap="round" />
        <Circle cx={158} cy={36} r={4.4} fill={stripe} />
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d="M34 96 C34 80 68 54 100 55 C132 54 152 68 152 84 C152 92 148 96 142 96 Z" fill={fur} />
        <Ellipse cx={94} cy={90} rx={26} ry={8} fill={cream} />
        <Path d="M112 96 C110 74 144 70 148 96 Z" fill={t('#EFA04A')} />
        <Part act={act} name="stripes" ox={110} oy={70}>
          <Path d="M88 56 L90 68 M102 55 L103 69 M116 56 L114 66 M126 76 L136 74 M126 84 L138 83" stroke={stripe} strokeWidth={3.4} strokeLinecap="round" />
        </Part>
      </Breath>
      <Ellipse cx={128} cy={94} rx={14} ry={5.4} fill={cream} />
      {sleep ? <Pillow id="tiger" /> : null}
      {stage === 3 ? (
        <>
          <Part act={act} name="scarf" ox={64} oy={82}>
            <Path d="M66 80 L86 90 L76 97 L60 88 Z" fill="#4A86C2" />
          </Part>
          <Path d="M24 74 Q48 92 72 74 L73 83 Q48 101 23 83 Z" fill="#5A9BD6" />
        </>
      ) : null}
      <Head act={act} at={[48, 60]} s={0.72}>
        <Part act={act} name="earL" ox={76} oy={70}>
          <Circle cx={68} cy={62} r={14} fill={fur} />
          <Circle cx={68} cy={62} r={7} fill={cream} />
        </Part>
        <Part act={act} name="earR" ox={124} oy={70}>
          <Circle cx={132} cy={62} r={14} fill={fur} />
          <Circle cx={132} cy={62} r={7} fill={cream} />
        </Part>
        <Circle cx={100} cy={92} r={36} fill={t('#EFA04A')} />
        <Path d={dots([88, 108, 12], [112, 108, 12], [80, 106, 9], [120, 106, 9])} fill={cream} />
        <Part act={act} name="mask" ox={100} oy={76}>
          <Path d="M90 64 L110 64 M88 72 L112 72 M94 80 L106 80 M100 62 L100 80 M65 86 L76 90 M65 97 L76 97 M135 86 L124 90 M135 97 L124 97" stroke={stripe} strokeWidth={3.4} strokeLinecap="round" />
        </Part>
        <Path d="M94 101 L106 101 L100 108 Z" fill={t('#E8998A')} />
        <Part act={act} name="mouth" ox={100} oy={108}>
          <Path d="M100 108 Q96 113 91 111 M100 108 Q104 113 109 111" stroke={stripe} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={86} r={114} y={90} mode={eyes} rad={4.8} k={1.4} act={act} />
      </Head>
      {stage === 1 ? (
        <>
          <Path d="M88 92 Q74 97 60 95" stroke="#8FC6A9" strokeWidth={2} fill="none" strokeLinecap="round" />
          <Part act={act} name="yarn" kind={sleep ? 'sway' : 'zYarn'} ox={84} oy={84}>
            <Circle cx={84} cy={84} r={12} fill="#8FC6A9" />
            <Path d="M74 79 Q84 74 94 82 M73 87 Q84 82 94 90 M79 74 Q90 84 82 95" stroke="#6AA88A" strokeWidth={1.6} fill="none" />
          </Part>
        </>
      ) : null}
      <Part act={act} name="pawR" ox={70} oy={95}>
        {stage === 1 ? <Ellipse cx={64} cy={93} rx={13} ry={5.4} fill={cream} rotation={-14} originX={64} originY={93} /> : <Ellipse cx={62} cy={95} rx={13} ry={5.4} fill={cream} />}
      </Part>
      <Part act={act} name="pawL" ox={42} oy={96}>
        <Ellipse cx={34} cy={95} rx={13} ry={5.4} fill={cream} />
      </Part>
    </>
  );
}

/* ------------------------------------------------------------------ Mochi the rabbit */

export function RabbitLying({ stage, eyes, act }: LieProps) {
  const t = paint('moon', stage === 3);
  const sleep = eyes === 'sleep';
  const fur = t('#F4F1EA');
  const up = stage === 1 ? 5 : 0; // the teacup holds her a little higher
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={128} cy={40} r={46} color="#B9A6F0" />
          <Part act={act} name="moon" ox={134} oy={26}>
            <Path d="M150 -2 A32 32 0 1 0 164 54 A25 25 0 1 1 150 -2 Z" fill="#F4EED8" opacity={0.92} />
          </Part>
          <Fx kind="zTwinkle" ox={92} oy={16}>
            <Path d={sparkle(92, 16, 6)} fill="#F4EED8" />
          </Fx>
        </>
      ) : null}
      {stage === 1 ? null : (
        <Part act={act} name="tail" kind={wag(eyes, 'tailWag')} ox={144} oy={84}>
          <Circle cx={150} cy={80} r={9} fill={t('#FFFFFF')} />
        </Part>
      )}
      {stage === 1 ? <Ellipse cx={102} cy={66} rx={50} ry={9} fill="#C9D7EA" /> : null}
      <Breath eyes={eyes} act={act}>
        <Path d={stage === 1 ? 'M62 88 C58 68 78 57 100 56 C126 54 146 66 146 88 Z' : 'M36 96 C36 80 70 58 100 56 C130 53 150 68 150 84 C150 92 146 96 140 96 Z'} fill={fur} />
        {stage === 1 ? null : (
          <>
            <Path d="M108 96 C106 72 144 66 148 96 Z" fill={t('#FAF7F0')} />
            <Path d="M110 84 C114 74 126 70 136 74" stroke={t('#E6E0D6')} strokeWidth={2} fill="none" strokeLinecap="round" />
          </>
        )}
      </Breath>
      {stage === 1 ? (
        <Part act={act} name="cup" ox={102} oy={97}>
          <Path d="M148 74 Q170 72 167 84 Q163 93 142 90" stroke="#F2F5FA" strokeWidth={5.5} fill="none" strokeLinecap="round" />
          <Path d="M52 66 Q102 80 152 66 Q148 96 116 96 H88 Q56 96 52 66 Z" fill="#F2F5FA" />
          <Path d="M52 66 Q102 80 152 66" stroke="#C9D7EA" strokeWidth={2} fill="none" />
          <Ellipse cx={102} cy={95.6} rx={50} ry={3} fill="#DCE5F1" />
          <Bloom x={90} y={83} r={3} fill="#F2B6B8" />
          <Bloom x={110} y={86} r={3} fill="#B5DCC6" />
          <Bloom x={130} y={82} r={3} fill="#F2B6B8" />
        </Part>
      ) : (
        <Ellipse cx={128} cy={94} rx={16} ry={5} fill={t('#FFFFFF')} />
      )}
      {sleep ? <Pillow id="rabbit" /> : null}
      <Part act={act} name="head" kind="headNod" ox={48} oy={86}>
        {/* ears laid back along her neck */}
        <Part act={act} name="earR" kind="earFlopR" ox={60} oy={46 - up}>
          <Ellipse cx={82} cy={38 - up} rx={27} ry={9} fill={fur} rotation={-20} originX={82} originY={38 - up} />
          <Ellipse cx={82} cy={38 - up} rx={19} ry={4.2} fill={t('#F2B6B8')} rotation={-20} originX={82} originY={38 - up} />
        </Part>
        <Part act={act} name="earL" ox={45} oy={43 - up}>
          <Ellipse cx={52} cy={24 - up} rx={8.5} ry={23} fill={fur} rotation={20} originX={52} originY={24 - up} />
          <Ellipse cx={52} cy={25 - up} rx={4} ry={17} fill={t('#F2B6B8')} rotation={20} originX={52} originY={25 - up} />
        </Part>
        <G transform={`translate(-24 ${-6 - up}) scale(0.72)`}>
          <Circle cx={100} cy={94} r={35} fill={t('#FAF7F0')} />
          <Part act={act} name="nose" ox={100} oy={105}>
            <Ellipse cx={100} cy={105} rx={4.6} ry={3.4} fill={t('#E8998A')} />
          </Part>
          <Part act={act} name="mouth" ox={100} oy={110}>
            <Path d="M100 109 Q96 114 91 112 M100 109 Q104 114 109 112" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
            <Rect x={97} y={112} width={6} height={6} rx={1} fill="#FFFFFF" stroke={t('#E6E0D6')} strokeWidth={1} />
          </Part>
          <Eyes l={86} r={114} y={94} mode={eyes} rad={4.8} k={1.4} act={act} />
          <Path d={dots([77, 106, 5.4], [123, 106, 5.4])} fill={CHEEK} opacity={0.5} />
        </G>
        {act?.onHead}
      </Part>
      <Part act={act} name="pawL" ox={stage === 1 ? 57 : 36} oy={stage === 1 ? 80 : 95}>
        <Path d={stage === 1 ? dots([57, 78, 6]) : dots([32, 92, 5.4], [40, 92, 5.4])} fill={stage === 1 ? '#FAF7F0' : t('#FFFFFF')} />
      </Part>
      <Part act={act} name="pawR" ox={stage === 1 ? 70 : 62} oy={stage === 1 ? 82 : 95}>
        <Path d={stage === 1 ? dots([70, 80, 6]) : dots([58, 92, 5.4], [66, 92, 5.4])} fill={stage === 1 ? '#FAF7F0' : t('#FFFFFF')} />
      </Part>
    </>
  );
}

/* ------------------------------------------------------------------ Long the dragon */

const LONG_BODY = 'M52 82 C66 50 88 50 98 72 C108 94 126 90 134 74 C140 62 152 60 160 66';

export function LoongLying({ stage, eyes, act }: LieProps) {
  const t = paint('gold', stage === 3);
  const sleep = eyes === 'sleep';
  const gold = t('#F2C462');
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={56} r={62} color="#E8C27A" />
          <Path d={dots([128, 92, 9], [142, 88, 11], [156, 91, 9]) + 'M118 97 H168 Q168 88 158 88 H128 Q118 88 118 97 Z'} fill="#F2E9D8" opacity={0.7} />
        </>
      ) : null}
      <Part act={act} name="tail" kind={sleep ? 'sway' : 'tailFlick'} ox={156} oy={66}>
        <Path d="M154 60 L171 45 L164 60 L172.5 66 L163 70 L168 80 L154 74 Z" fill={gold} />
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d={LONG_BODY} stroke={t('#C9433A')} strokeWidth={21} fill="none" strokeLinecap="round" />
        <Path d={LONG_BODY} stroke={gold} strokeWidth={4.6} strokeDasharray="7 6" fill="none" strokeLinecap="round" />
        <Path d={leaf(74, 53, 11, 5, 105) + leaf(84, 51, 11, 5, 80) + leaf(136, 61, 10, 5, 110) + leaf(145, 56, 10, 5, 90)} fill={t('#2F9E8F')} />
      </Breath>
      {stage === 1 ? (
        <Part act={act} name="shell" ox={107} oy={97}>
          <Path d="M64 78 L74 68 L84 78 L96 66 L108 78 L120 66 L130 78 L142 69 L150 78 Q150 97 126 97 H88 Q64 97 64 78 Z" fill="#F3EBDD" />
          <Path d={dots([84, 87, 2.6], [106, 90, 2.2], [128, 86, 2.6])} fill="#E8C27A" />
        </Part>
      ) : (
        <Part act={act} name="feet" ox={114} oy={95}>
          <Path d={dots([110, 95, 5], [118, 96, 5])} fill={t('#D9534A')} />
        </Part>
      )}
      {sleep ? <Pillow id="loong" /> : null}
      <Head act={act} at={[48, 61]} s={0.74} from={[100, 94]}>
        <Part act={act} name="mane" ox={100} oy={84}>
          <Path d={dots([62, 92, 13], [138, 92, 13], [70, 70, 12], [130, 70, 12], [100, 62, 10])} fill={t('#2F9E8F')} />
        </Part>
        <Path d="M82 70 L72 42 M77 56 L65 50 M118 70 L128 42 M123 56 L135 50" stroke={gold} strokeWidth={5} strokeLinecap="round" />
        <Ellipse cx={100} cy={94} rx={34} ry={30} fill={t('#D9534A')} />
        <Part act={act} name="browL" ox={92} oy={83}>
          <Path d="M78 79 L92 83" stroke={t('#8E2A24')} strokeWidth={3} strokeLinecap="round" />
        </Part>
        <Part act={act} name="browR" ox={108} oy={83}>
          <Path d="M122 79 L108 83" stroke={t('#8E2A24')} strokeWidth={3} strokeLinecap="round" />
        </Part>
        <Ellipse cx={100} cy={112} rx={24} ry={14} fill={t('#E8735F')} />
        <Path d={dots([92, 109, 2.8], [108, 109, 2.8])} fill={t('#8E2A24')} />
        <Part act={act} name="mouth" ox={100} oy={118}>
          <Path d="M91 117 Q100 123 109 117" stroke={t('#8E2A24')} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </Part>
        <Part act={act} name="whiskerL" ox={80} oy={112}>
          <Path d="M80 112 C62 122 52 106 38 116" stroke={gold} strokeWidth={3.2} fill="none" strokeLinecap="round" />
        </Part>
        <Part act={act} name="whiskerR" ox={120} oy={112}>
          <Path d="M120 112 C138 122 148 106 162 116" stroke={gold} strokeWidth={3.2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={86} r={114} y={93} mode={eyes} rad={4.8} k={1.4} act={act} />
        {stage === 1 ? (
          <Part act={act} name="cap" ox={100} oy={76}>
            <Path d="M76 78 Q100 40 124 78 L117 71 L111 80 L105 71 L100 80 L94 71 L88 80 L82 71 Z" fill="#F3EBDD" />
          </Part>
        ) : null}
      </Head>
      <Part act={act} name="pawL" ox={38} oy={96}>
        <Path d={dots([32, 95, 5], [40, 96, 5])} fill={t('#D9534A')} />
      </Part>
      <Part act={act} name="pawR" ox={62} oy={96}>
        <Path d={dots([60, 96, 5], [68, 95, 5])} fill={t('#D9534A')} />
      </Part>
      {stage === 3 ? (
        <Part act={act} name="pearls" ox={142} oy={29}>
          <Fx kind="zPearl">
            <Path d={dots([128, 34, 9], [156, 24, 8])} fill="#FFF1C4" opacity={0.4} />
          </Fx>
          <Path d={dots([128, 34, 5], [156, 24, 4.4])} fill="#F7F2E8" />
        </Part>
      ) : null}
      {stage === 1 ? null : (
        <Part act={act} name="pearl" ox={stage === 3 ? 98 : 104} oy={stage === 3 ? 26 : 30}>
          <Fx kind="zPearl">
            <Circle cx={stage === 3 ? 98 : 104} cy={stage === 3 ? 26 : 30} r={stage === 3 ? 12 : 14} fill={stage === 3 ? '#FFF1C4' : '#F2C462'} opacity={0.4} />
          </Fx>
          <Circle cx={stage === 3 ? 98 : 104} cy={stage === 3 ? 26 : 30} r={stage === 3 ? 7 : 8} fill="#F7F2E8" />
        </Part>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Ribbon the snake */

export function SnakeLying({ stage, eyes, act }: LieProps) {
  const t = paint('jade', stage === 3);
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={60} r={58} color="#5FBF8A" />
          <Ellipse cx={98} cy={95} rx={72} ry={5} fill="#2F6B4A" />
        </>
      ) : null}
      {stage === 1 ? (
        <>
          <Path d="M0 90 Q80 58 176 84 Q108 108 0 90 Z" fill="#4E7A3A" />
          <Path d="M6 90 Q90 82 168 85" stroke="#6E9B4E" strokeWidth={2} fill="none" />
        </>
      ) : null}
      <Breath eyes={eyes} act={act} ox={108}>
        <Part act={act} name="tail" ox={142} oy={89}>
          <Path d="M136 88 C158 96 172 86 168 74" stroke={t('#5E9E6C')} strokeWidth={7} fill="none" strokeLinecap="round" />
        </Part>
        {/* three coils, one on top of the other */}
        <Part act={act} name="coil1" ox={109} oy={96}>
          <Rect x={64} y={74} width={90} height={22} rx={11} fill={t('#5E9E6C')} />
          <Rect x={68} y={74} width={82} height={16} rx={8} fill={t('#6BAF7A')} />
          <Path d={dots([82, 82, 2.8], [100, 84, 2.8], [118, 84, 2.8], [136, 82, 2.8])} fill={t('#4E8E5C')} />
        </Part>
        <Part act={act} name="coil2" ox={108} oy={78}>
          <Rect x={74} y={59} width={68} height={19} rx={9.5} fill={t('#5E9E6C')} />
          <Rect x={78} y={59} width={60} height={14} rx={7} fill={t('#7DBF8A')} />
          <Path d={dots([92, 66, 2.6], [108, 67, 2.6], [124, 66, 2.6])} fill={t('#4E8E5C')} />
        </Part>
        <Part act={act} name="coil3" ox={108} oy={62}>
          <Rect x={86} y={46} width={44} height={16} rx={8} fill={t('#5E9E6C')} />
          <Rect x={89} y={46} width={38} height={12} rx={6} fill={t('#86C893')} />
          <Path d={dots([101, 52, 2.2], [115, 52, 2.2])} fill={t('#4E8E5C')} />
        </Part>
      </Breath>
      {sleep ? <Pillow id="snake" x={44} /> : null}
      <Part act={act} name="head" kind={sleep ? 'headNod' : 'zSway'} ox={84} oy={86}>
        {/* the neck carries on from the bottom coil */}
        <Path d="M112 86.5 H84 C66 86.5 58 82 50 70" stroke={t('#5E9E6C')} strokeWidth={19} fill="none" strokeLinecap="round" />
        <Path d="M112 83.5 H84 C66 83.5 59 79 51 68" stroke={t('#6BAF7A')} strokeWidth={13} fill="none" strokeLinecap="round" />
        <G transform="translate(-30 -13) scale(0.8)">
          <Ellipse cx={93} cy={97} rx={31} ry={26} fill={t('#86C893')} />
          {/* (in the nook it stays in, unless a moment puts it out) */}
          {sleep || act ? null : (
            <Fx kind="zFlick" ox={93} oy={119}>
              <Path d="M93 119 L93 128 L89 133 M93 128 L97 133" stroke="#C9433A" strokeWidth={2.4} fill="none" strokeLinecap="round" />
            </Fx>
          )}
          <Part act={act} name="mouth" ox={93} oy={112}>
            <Path d="M84 110 Q93 117 102 110" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
          </Part>
          <Eyes l={80} r={106} y={94} mode={eyes} rad={4.6} k={1.3} act={act} />
          <Path d={dots([70, 106, 5], [116, 106, 5])} fill={CHEEK} opacity={0.5} />
          {stage === 1 ? (
            <Part act={act} name="sprout" ox={93} oy={73}>
              <Path d="M93 72 Q92 62 97 56" stroke="#6E9B4E" strokeWidth={3} fill="none" strokeLinecap="round" />
              <Path d={leaf(97, 57, 18, 10, 30) + leaf(96, 59, 16, 9, 150)} fill="#8DAA62" />
            </Part>
          ) : null}
        </G>
        {act?.onHead}
      </Part>
      {stage === 3 ? (
        <Part act={act} name="lotus" ox={152} oy={95}>
          <Path d={leaf(152, 95, 22, 11, 90)} fill="#F4C2D0" />
          <Path d={leaf(152, 95, 22, 10, 128) + leaf(152, 95, 22, 10, 52) + leaf(152, 95, 19, 8, 160) + leaf(152, 95, 19, 8, 20)} fill="#F2A7C0" />
          <Circle cx={152} cy={89} r={3} fill="#F2C462" />
        </Part>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ Dash the horse */

export function HorseLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? <Glow cx={96} cy={52} r={60} color="#E6EEF8" /> : null}
      <Part act={act} name="tail" kind={wag(eyes)} ox={146} oy={70}>
        <Path d="M142 66 C162 62 174 74 168 95 C162 93 158 90 156 84 C152 80 148 78 144 78 Z" fill="#4A2E22" />
      </Part>
      <Breath eyes={eyes} act={act}>
        {/* the back dips, the way a horse's does, between withers and rump */}
        <Path d="M32 96 C32 78 66 48 88 56 C102 62 112 60 124 56 C144 53 154 68 154 84 C154 92 150 96 144 96 Z" fill="#B0703A" />
        <Path d="M112 96 C110 74 144 68 150 96 Z" fill="#B9783F" />
      </Breath>
      <Part act={act} name="hoofB" ox={140} oy={95}>
        <Path d="M110 88 H138 Q144 88 144 92.5 Q144 97 138 97 H110 Q104 97 104 92.5 Q104 88 110 88 Z" fill="#B0703A" />
        <Path d="M110 88 H113 V97 H110 Q104 97 104 92.5 Q104 88 110 88 Z" fill="#3A2A22" />
      </Part>
      {stage === 3 ? (
        <Part act={act} name="wing" kind="ruffle" ox={92} oy={70}>
          <Path d="M82 74 C84 52 104 36 134 30 C132 38 136 40 146 40 C140 46 144 50 152 52 C144 56 144 60 150 64 C140 66 136 70 138 75 C120 72 102 84 90 84 C84 84 82 80 82 74 Z" fill="#F7F5F0" stroke="#E8C27A" strokeWidth={1.6} strokeLinejoin="round" />
          <Path d="M100 66 C112 52 124 46 138 42 M102 72 C116 62 130 56 144 54 M104 77 C116 70 128 66 140 66" stroke="#DAD3C6" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </Part>
      ) : null}
      {sleep ? <Pillow id="horse" x={44} /> : null}
      <Head act={act} at={[46, 58]} s={0.72} from={[100, 90]}>
        <Part act={act} name="mane" ox={124} oy={80}>
          <Path d={dots([124, 62, 11], [134, 78, 11], [138, 94, 10])} fill="#4A2E22" />
        </Part>
        <Part act={act} name="earL" ox={88} oy={60}>
          <Polygon points="78,64 80,32 97,56" fill="#B9783F" />
          <Polygon points="83,56 84,42 91,54" fill="#D9A274" />
        </Part>
        <Part act={act} name="earR" ox={112} oy={60}>
          <Polygon points="103,56 120,32 122,64" fill="#B9783F" />
          <Polygon points="109,54 116,42 117,56" fill="#D9A274" />
        </Part>
        <Ellipse cx={100} cy={90} rx={31} ry={37} fill="#B9783F" />
        <Path d="M100 62 L95 99 L105 99 Z" fill="#F3EBDD" opacity={0.9} />
        <Part act={act} name="forelock" ox={100} oy={56}>
          <Path d={dots([84, 58, 8], [94, 52, 8.5], [106, 52, 8.5], [117, 58, 8])} fill="#4A2E22" />
        </Part>
        <Part act={act} name="muzzle" ox={100} oy={108}>
          <Ellipse cx={100} cy={117} rx={22} ry={14} fill="#D9A274" />
          <Path d={dots([92, 116, 2.8], [108, 116, 2.8])} fill="#6B3F2A" />
          <Path d="M94 123 Q100 127 106 123" stroke="#6B3F2A" strokeWidth={2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={84} r={116} y={86} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([77, 99, 5], [123, 99, 5])} fill={CHEEK} opacity={0.45} />
        <Path d="M74 103 Q100 110 126 103" stroke="#C9433A" strokeWidth={3.6} fill="none" />
        <Path d={dots([74, 103, 4], [126, 103, 4])} fill="#F2C462" />
        {stage === 1 ? <Bloom x={124} y={56} r={6} fill="#FFFFFF" /> : null}
      </Head>
      <Part act={act} name="pawL" ox={44} oy={95}>
        <Path d="M24 88 H44 V97 H24 Q18 97 18 92.5 Q18 88 24 88 Z" fill="#B0703A" />
        <Path d="M24 88 H27 V97 H24 Q18 97 18 92.5 Q18 88 24 88 Z" fill="#3A2A22" />
      </Part>
      <Part act={act} name="pawR" ox={58} oy={95}>
        <Path d="M58 88 H76 Q82 88 82 92.5 Q82 97 76 97 H58 Z" fill="#B0703A" />
        <Path d="M73 88 H76 Q82 88 82 92.5 Q82 97 76 97 H73 Z" fill="#3A2A22" />
      </Part>
      {stage === 1 ? (
        <>
          <Path d="M160 97 L156 82 M164 97 L165 78 M168 97 L173 84" stroke="#6E8B4E" strokeWidth={2.6} strokeLinecap="round" />
          <Bloom x={156} y={80} r={3.4} fill="#FFFFFF" />
        </>
      ) : null}
      {stage === 3 ? (
        <Fx kind="zTwinkle" ox={104} oy={18}>
          <Path d={sparkle(104, 18, 7)} fill="#FFF1C4" />
        </Fx>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ Clover the goat */

export function GoatLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={56} r={62} color="#9CCB7A" />
          <Path d={dots([70, 92, 13], [94, 88, 15], [122, 88, 15], [146, 92, 13]) + 'M58 97 H160 Q160 86 146 86 H70 Q58 86 58 97 Z'} fill="#F2F5FA" />
        </>
      ) : null}
      {stage === 1 ? (
        <>
          <Path d="M24 97 Q32 84 58 84 Q66 78 78 80 Q106 72 132 80 Q158 80 164 97 Z" fill="#7C766F" />
          <Path d="M84 90 Q102 84 120 88" stroke="#9C968F" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d={dots([150, 82, 3.4], [156, 82, 3.4], [153, 77, 3.4])} fill="#8DAA62" />
          <Ellipse cx={138} cy={91} rx={8} ry={3} fill="#6E8B4E" />
        </>
      ) : null}
      <G transform={stage === 1 ? 'translate(0 -12)' : stage === 3 ? 'translate(0 -5)' : undefined}>
        <Part act={act} name="tail" kind={wag(eyes, 'tailWag')} ox={144} oy={68}>
          <Path d={leaf(140, 70, 24, 12, 50)} fill="#FFFBF2" />
        </Part>
        <Breath eyes={eyes} act={act}>
          <Path d="M36 96 C36 80 70 56 100 57 C130 56 150 68 150 84 C150 92 146 96 140 96 Z" fill="#F4ECDA" />
          <Path d="M110 95 C108 76 142 72 146 95 Z" fill="#FFFBF2" />
          {/* the shaggy fringe under a hill goat */}
          <Path d="M64 88 L70 96 L76 89 L82 97 L88 89 L94 97 L100 89 L106 96 L110 88 Z" fill="#E6DCC4" />
        </Breath>
        <Part act={act} name="hoofB" ox={140} oy={95}>
          <Path d="M112 88 H138 Q144 88 144 92.5 Q144 97 138 97 H112 Q106 97 106 92.5 Q106 88 112 88 Z" fill="#E6DCC4" />
          <Path d="M112 88 H116 V97 H112 Q106 97 106 92.5 Q106 88 112 88 Z" fill="#6B5E52" />
        </Part>
      </G>
      {sleep ? <Pillow id="goat" /> : null}
      <Head act={act} at={[48, 58]} s={0.72}>
        <Path d="M84 66 C70 44 92 34 95 54 M116 66 C130 44 108 34 105 54" stroke="#9C9488" strokeWidth={8} fill="none" strokeLinecap="round" />
        <Part act={act} name="earL" ox={74} oy={86}>
          <Ellipse cx={62} cy={88} rx={17} ry={7} fill="#E6DCC4" rotation={-12} originX={62} originY={88} />
        </Part>
        <Part act={act} name="earR" ox={126} oy={86}>
          <Ellipse cx={138} cy={88} rx={17} ry={7} fill="#E6DCC4" rotation={12} originX={138} originY={88} />
        </Part>
        <Part act={act} name="beard" ox={100} oy={119}>
          <Path d="M92 118 L100 142 L108 118 Z" fill="#E6DCC4" />
        </Part>
        <Circle cx={100} cy={92} r={34} fill="#F4ECDA" />
        <Path d={dots([91, 63, 6.5], [100, 60, 7], [109, 63, 6.5])} fill="#FFFBF2" />
        <Ellipse cx={100} cy={107} rx={6.5} ry={4.4} fill={CHEEK} />
        <Part act={act} name="mouth" ox={100} oy={115}>
          <Path d="M93 114 Q100 120 107 114" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={86} r={114} y={91} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([76, 103, 5.4], [124, 103, 5.4])} fill={CHEEK} opacity={0.5} />
        {stage === 3 ? (
          <>
            <Bloom x={80} y={52} r={5} fill="#F2A7C0" />
            <Bloom x={120} y={52} r={5} fill="#F2F5FA" />
          </>
        ) : null}
      </Head>
      {stage === 3 ? (
        <>
          <Bloom x={29} y={79} r={3.8} fill="#F2F5FA" />
          <Bloom x={40} y={85} r={3.8} fill="#F2A7C0" />
          <Bloom x={56} y={85} r={3.8} fill="#F2C462" mid="#E8913A" />
          <Bloom x={67} y={79} r={3.8} fill="#B5DCC6" />
        </>
      ) : null}
      <Part act={act} name="pawL" ox={42} oy={96}>
        <Path d="M28 89 H42 V97 H28 Q22 97 22 93 Q22 89 28 89 Z" fill="#E6DCC4" />
        <Path d="M28 89 H32 V97 H28 Q22 97 22 93 Q22 89 28 89 Z" fill="#6B5E52" />
      </Part>
      <Part act={act} name="pawR" ox={58} oy={96}>
        <Path d="M58 89 H72 Q78 89 78 93 Q78 97 72 97 H58 Z" fill="#E6DCC4" />
        <Path d="M68 89 H72 Q78 89 78 93 Q78 97 72 97 H68 Z" fill="#6B5E52" />
      </Part>
    </>
  );
}

/* ------------------------------------------------------------------ Kiki the monkey */

/** A ripe peach of radius `r`. */
function Peach({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${r / 13})`}>
      <Circle cx={0} cy={0} r={13} fill="#F7B49A" />
      <Circle cx={-5} cy={-3} r={6} fill="#F9CDB8" opacity={0.8} />
      <Path d="M0 -12 Q-3 0 0 12" stroke="#E8826A" strokeWidth={1.4} fill="none" />
      <Path d="M0 -12 Q7 -20 14 -16 Q8 -10 0 -12 Z" fill="#6E8B4E" />
    </G>
  );
}

export function MonkeyLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={56} r={60} color="#F2A7C0" />
          <Path d="M171 7 Q150 0 118 14 M150 4 L146 14" stroke="#5A3A24" strokeWidth={3.4} fill="none" strokeLinecap="round" />
          <Bloom x={118} y={15} r={4} fill="#F2A7C0" />
          <Bloom x={146} y={17} r={3.6} fill="#F7C6D6" />
          <Bloom x={164} y={5} r={4} fill="#F2A7C0" />
        </>
      ) : null}
      <Part act={act} name="tail" kind={wag(eyes)} ox={142} oy={82}>
        <Path d="M138 84 C176 88 178 40 156 40 C143 40 145 57 156 53" stroke="#8A5A3C" strokeWidth={5.6} fill="none" strokeLinecap="round" />
      </Part>
      <Breath eyes={eyes} act={act}>
        {/* lying on her side: a round tummy to the front, one knee up */}
        <Path d="M40 96 C40 82 72 58 104 60 C132 61 150 74 150 88 C150 94 146 96 142 96 Z" fill="#8A5A3C" />
        <Ellipse cx={92} cy={86} rx={24} ry={11} fill="#F0CFA8" />
        <Path d="M110 96 C108 76 142 70 146 96 Z" fill="#7A4E34" />
      </Breath>
      <Part act={act} name="foot" ox={134} oy={94}>
        <Ellipse cx={142} cy={93} rx={13} ry={5.4} fill="#F0CFA8" />
      </Part>
      {stage === 1 ? <Part act={act} name="peach" ox={92} oy={83}><Peach x={92} y={83} r={13} /></Part> : null}
      {sleep ? <Pillow id="monkey" /> : null}
      <Head act={act} at={[48, 60]} s={0.74}>
        <Part act={act} name="earL" ox={70} oy={92}>
          <Circle cx={61} cy={92} r={14} fill="#8A5A3C" />
          <Circle cx={61} cy={92} r={7.5} fill="#F0CFA8" />
        </Part>
        <Part act={act} name="earR" ox={130} oy={92}>
          <Circle cx={139} cy={92} r={14} fill="#8A5A3C" />
          <Circle cx={139} cy={92} r={7.5} fill="#F0CFA8" />
        </Part>
        <Circle cx={100} cy={92} r={34} fill="#8A5A3C" />
        <Part act={act} name="hair" ox={100} oy={62}>
          <Path d="M90 62 Q96 40 104 50 Q112 46 110 62 Z" fill="#6E4630" />
        </Part>
        <Path d={`${dots([90, 90, 15], [110, 90, 15])}M77 106 a23 16 0 1 0 46 0 a23 16 0 1 0 -46 0Z`} fill="#F0CFA8" />
        <Path d={dots([96.4, 103, 1.8], [103.6, 103, 1.8])} fill="#6B3F2A" />
        {stage === 3 ? <Path d="M84 111 Q100 142 116 111 Q100 118 84 111 Z" fill="#F2F5FA" /> : null}
        <Part act={act} name="mouth" ox={100} oy={112}>
          <Path d="M89 110 Q100 119 111 110" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={88} r={112} y={89} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([79, 104, 5], [121, 104, 5])} fill={CHEEK} opacity={0.5} />
        {stage === 3 ? (
          <Part act={act} name="glasses" ox={100} oy={88}>
            <Path d="M79 88 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M103 88 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 M97 88 H103" stroke="#C9A24B" strokeWidth={2.2} fill="none" />
          </Part>
        ) : null}
      </Head>
      <Part act={act} name="pawR" ox={72} oy={stage === 1 ? 78 : 83}>
        {stage === 1 ? (
          <>
            <Path d="M72 78 Q82 76 90 86" stroke="#8A5A3C" strokeWidth={7} fill="none" strokeLinecap="round" />
            <Circle cx={92} cy={88} r={5} fill="#F0CFA8" />
          </>
        ) : (
          <>
            <Path d="M72 82 Q74 92 62 94" stroke="#8A5A3C" strokeWidth={7.4} fill="none" strokeLinecap="round" />
            <Ellipse cx={58} cy={94} rx={8} ry={5} fill="#F0CFA8" />
          </>
        )}
      </Part>
      <Part act={act} name="pawL" ox={34} oy={95}>
        <Ellipse cx={34} cy={95} rx={9} ry={5} fill="#F0CFA8" />
      </Part>
      {stage === 3 ? <Part act={act} name="peach" ox={86} oy={86}><Peach x={86} y={86} r={10} /></Part> : null}
    </>
  );
}

/* ------------------------------------------------------------------ Dawn the rooster */

export function RoosterLying({ stage, eyes, act }: LieProps) {
  const t = paint('chick', stage === 1);
  const sleep = eyes === 'sleep';
  const white = t('#F7F5F0');
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={62} r={62} color="#F2934A" />
          <Part act={act} name="rays" ox={92} oy={88}>
            <Path d="M92 88 L40 4 M92 88 L70 -2 M92 88 L104 -4 M92 88 L18 26" stroke="#FFD49A" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
          </Part>
        </>
      ) : null}
      {stage === 1 ? null : (
        <Part act={act} name="tail" kind={sleep ? 'sway' : 'zFan'} ox={132} oy={78}>
          <Path d="M120 66 C130 32 158 24 166 44 C156 44 152 58 146 76 Z" fill={stage === 3 ? '#F2C462' : '#2F7D68'} />
          <Path d="M126 72 C146 44 172 48 172 66 C160 62 154 72 144 82 Z" fill="#E8913A" />
          <Path d="M128 80 C150 62 172 70 170 86 C158 78 150 86 140 90 Z" fill={stage === 3 ? '#F7D27A' : '#C9433A'} />
          {stage === 3 ? <Path d="M116 64 C116 26 142 4 160 14 C144 20 138 42 138 70 Z" fill="#F7D27A" /> : null}
        </Part>
      )}
      <Breath eyes={eyes} act={act}>
        <Path d="M40 96 C26 74 60 58 88 60 C114 62 126 58 142 66 C152 80 134 96 118 96 Z" fill={white} />
        {stage === 1 ? <Path d="M132 72 L152 62 L146 76 L156 80 L140 86 Z" fill={white} /> : null}
        <Part act={act} name="wing" kind="ruffle" ox={108} oy={74}>
          <Path d="M78 72 C92 62 122 64 134 76 C128 88 98 94 84 86 C78 82 76 76 78 72 Z" fill={t('#E6E1D7')} />
          <Path d="M96 78 q6 6 12 0 M110 78 q6 6 12 0 M102 85 q6 5 12 0" stroke={t('#C9C2B4')} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </Part>
      </Breath>
      {stage === 1 ? (
        <Part act={act} name="shell" ox={101} oy={97}>
          <Path d="M62 80 L72 71 L82 81 L94 70 L106 81 L118 71 L128 80 L138 73 Q142 97 114 97 H86 Q62 97 62 80 Z" fill="#F3EBDD" />
          <Path d="M80 86 L86 91 L82 95" stroke="#DCCFB8" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </Part>
      ) : (
        <Part act={act} name="feet" ox={102} oy={92}>
          <Path d="M92 94 L84 97 M96 94 L96 98 M112 94 L104 97 M116 94 L116 98" stroke="#E8A24B" strokeWidth={3} strokeLinecap="round" />
        </Part>
      )}
      {sleep ? <Pillow id="rooster" /> : null}
      <Head act={act} at={[48, 58]} s={0.72} from={[100, 104]}>
        {stage === 1 ? null : (
          <Part act={act} name="comb" ox={100} oy={74}>
            <Path d={dots([86, 70, 9], [100, 63, 11], [114, 70, 9])} fill="#C9433A" />
          </Part>
        )}
        <Circle cx={100} cy={106} r={36} fill={white} />
        <Part act={act} name="beak" ox={100} oy={113}>
          <Polygon points="91,112 109,112 100,125" fill="#E8A24B" />
        </Part>
        {stage === 1 ? null : (
          <Part act={act} name="wattle" ox={100} oy={123}>
            <Path d="M100 123 Q109 134 100 143 Q91 134 100 123 Z" fill="#C9433A" />
          </Part>
        )}
        <Eyes l={85} r={115} y={102} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([76, 116, 5.4], [124, 116, 5.4])} fill={CHEEK} opacity={0.6} />
        {stage === 1 ? (
          <Part act={act} name="cap" ox={100} oy={90}>
            <Path d="M68 92 Q70 62 100 62 Q130 62 132 92 L122 82 L112 93 L102 82 L92 93 L80 82 Z" fill="#F3EBDD" />
          </Part>
        ) : null}
      </Head>
    </>
  );
}

/* ------------------------------------------------------------------ Biscuit the dog */

const PAW = (x: number, y: number) => `${dots([x - 4, y - 4, 1.7], [x, y - 5.6, 1.7], [x + 4, y - 4, 1.7])}M${x - 4} ${y + 1} a4 3.4 0 1 0 8 0 a4 3.4 0 1 0 -8 0Z`;

const BONE = `M62 84 V92 H92 V84 Z${dots([61, 84, 5], [61, 92, 5], [93, 84, 5], [93, 92, 5])}`;

export function DogLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? (
        <>
          <Glow cx={92} cy={56} r={60} color="#6E9BEA" />
          <Path d={PAW(112, 34) + PAW(130, 22) + PAW(150, 26)} fill="#DCE8FF" opacity={0.75} />
        </>
      ) : null}
      <Part act={act} name="tail" kind={wag(eyes, 'zWag')} ox={144} oy={72}>
        <Path d="M142 74 Q164 68 162 46" stroke="#D9A86A" strokeWidth={9} fill="none" strokeLinecap="round" />
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d="M34 96 C34 80 70 56 100 57 C130 56 152 68 152 84 C152 92 148 96 142 96 Z" fill="#D9A86A" />
        <Path d="M96 57 C112 55 126 58 134 64 C126 74 104 72 96 57 Z" fill="#B5824A" />
        <Ellipse cx={92} cy={90} rx={26} ry={8} fill="#F3E2C8" />
        <Path d="M112 96 C110 76 144 72 148 96 Z" fill="#E3B57A" />
      </Breath>
      <Ellipse cx={128} cy={94} rx={15} ry={5.4} fill="#F3E2C8" />
      {sleep ? <Pillow id="dog" /> : null}
      <Head act={act} at={[48, 60]} s={0.72}>
        <Circle cx={100} cy={92} r={36} fill="#E3B57A" />
        <Part act={act} name="earL" kind="zFlopL" ox={66} oy={72}>
          <Ellipse cx={64} cy={96} rx={13} ry={26} fill="#8A5A3C" />
        </Part>
        <Part act={act} name="earR" kind="zFlopR" ox={134} oy={72}>
          <Ellipse cx={136} cy={96} rx={13} ry={26} fill="#8A5A3C" />
        </Part>
        <Ellipse cx={86} cy={88} rx={13} ry={12} fill="#B5824A" />
        <Ellipse cx={100} cy={110} rx={21} ry={15} fill="#F3E2C8" />
        <Ellipse cx={100} cy={102} rx={7} ry={5} fill={INK} />
        {sleep ? null : (
          <Part act={act} name="tongue" ox={100} oy={114}>
            <Ellipse cx={100} cy={119} rx={5.4} ry={6.4} fill={CHEEK} />
          </Part>
        )}
        <Part act={act} name="mouth" ox={100} oy={112}>
          <Path d="M100 108 V112 M100 112 Q94 117 89 113 M100 112 Q106 117 111 113" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={86} r={114} y={88} mode={eyes} rad={4.8} k={1.4} act={act} />
      </Head>
      {stage === 3 ? (
        <Part act={act} name="scarf" ox={48} oy={81}>
          <Path d="M28 79 Q48 88 68 79 L74 86 L52 98 L30 90 Z" fill="#3E6FC8" />
          <Path d={heart(52, 91, 0.75)} fill="#F2C462" />
        </Part>
      ) : null}
      {stage === 1 ? (
        <Part act={act} name="bone" ox={77} oy={92}>
          <G transform="rotate(-8 76 88)">
            <Path d={BONE} fill="#C09A6A" transform="translate(0.6 1.6)" />
            <Path d={BONE} fill="#FFFBF2" />
          </G>
        </Part>
      ) : null}
      <Part act={act} name="pawL" ox={43} oy={96}>
        <Ellipse cx={35} cy={95} rx={13} ry={5.4} fill="#F3E2C8" />
      </Part>
      <Part act={act} name="pawR" ox={stage === 3 ? 84 : 72} oy={96}>
        <Ellipse cx={stage === 3 ? 77 : 65} cy={stage === 3 ? 95 : 96} rx={13} ry={5.4} fill="#F3E2C8" />
      </Part>
    </>
  );
}

/* ------------------------------------------------------------------ Rosie the pig */

export function PigLying({ stage, eyes, act }: LieProps) {
  const sleep = eyes === 'sleep';
  return (
    <>
      {stage === 3 ? <Glow cx={92} cy={58} r={60} color="#F08CA6" /> : null}
      <Part act={act} name="tail" kind={wag(eyes, 'zCurly')} ox={146} oy={68}>
        <Path d="M146 70 C156 62 164 74 154 78 C146 80 150 64 164 62" stroke="#E89A9E" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      </Part>
      <Breath eyes={eyes} act={act}>
        <Path d="M32 96 C30 78 68 49 102 51 C136 51 156 66 155 84 C155 92 150 96 144 96 Z" fill="#F2B6B8" />
        <Path d="M114 96 C112 76 146 72 150 96 Z" fill="#F5C2C4" />
        <Ellipse cx={92} cy={91} rx={24} ry={6} fill="#FAD6D7" />
      </Breath>
      <Part act={act} name="hoofB" ox={140} oy={95}>
        <Path d="M116 89 H138 Q144 89 144 93 Q144 97 138 97 H116 Q110 97 110 93 Q110 89 116 89 Z" fill="#F2B6B8" />
        <Path d="M116 89 H120 V97 H116 Q110 97 110 93 Q110 89 116 89 Z" fill="#C97F84" />
      </Part>
      {sleep ? <Pillow id="pig" /> : null}
      <Head act={act} at={[48, 60]} s={0.72} from={[100, 94]}>
        <Part act={act} name="earL" ox={80} oy={72}>
          <Polygon points="68,78 72,46 94,64" fill="#E89A9E" />
        </Part>
        <Part act={act} name="earR" ox={120} oy={72}>
          <Polygon points="106,64 128,46 132,78" fill="#E89A9E" />
        </Part>
        <Circle cx={100} cy={94} r={37} fill="#F5C2C4" />
        <Part act={act} name="snout" ox={100} oy={108}>
          <Ellipse cx={100} cy={108} rx={17} ry={12} fill="#E89A9E" />
          <Path d="M92 108 a2.6 3.8 0 1 0 5.2 0 a2.6 3.8 0 1 0 -5.2 0Z M102.8 108 a2.6 3.8 0 1 0 5.2 0 a2.6 3.8 0 1 0 -5.2 0Z" fill="#C97F84" />
        </Part>
        <Part act={act} name="mouth" ox={100} oy={124}>
          <Path d="M92 123 Q100 128 108 123" stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </Part>
        <Eyes l={84} r={116} y={88} mode={eyes} rad={4.8} k={1.4} act={act} />
        <Path d={dots([73, 104, 5.6], [127, 104, 5.6])} fill={CHEEK} opacity={0.6} />
        {stage === 1 ? (
          <Part act={act} name="bow" ox={124} oy={58}>
            <Path d="M124 58 L111 48 L111 68 Z M124 58 L137 48 L137 68 Z" fill="#E86A8A" />
            <Circle cx={124} cy={58} r={4} fill="#C94A6A" />
          </Part>
        ) : null}
        {stage === 3 ? (
          <Part act={act} name="crown" ox={100} oy={64}>
            <Path d="M66 68 Q100 48 134 68" stroke="#6E8B4E" strokeWidth={4} fill="none" strokeLinecap="round" />
            <Bloom x={68} y={66} r={6} fill="#F2B6B8" />
            <Bloom x={83} y={58} r={6} fill="#FFFFFF" />
            <Bloom x={100} y={55} r={6.6} fill="#F08CA6" />
            <Bloom x={117} y={58} r={6} fill="#FFFFFF" />
            <Bloom x={132} y={66} r={6} fill="#F2B6B8" />
          </Part>
        ) : null}
      </Head>
      <Part act={act} name="pawL" ox={44} oy={96}>
        <Path d="M28 89 H44 V97 H28 Q22 97 22 93 Q22 89 28 89 Z" fill="#F2B6B8" />
        <Path d="M28 89 H32 V97 H28 Q22 97 22 93 Q22 89 28 89 Z" fill="#C97F84" />
      </Part>
      <Part act={act} name="pawR" ox={54} oy={96}>
        <Path d="M54 89 H70 Q76 89 76 93 Q76 97 70 97 H54 Z" fill="#F2B6B8" />
        <Path d="M66 89 H70 Q76 89 76 93 Q76 97 70 97 H66 Z" fill="#C97F84" />
      </Part>
      {stage === 1 ? (
        <>
          <Bloom x={92} y={92} r={3.6} fill="#FFFFFF" />
          <Bloom x={156} y={91} r={3.6} fill="#FFFFFF" />
          <Bloom x={166} y={93} r={3} fill="#F2B6B8" />
        </>
      ) : null}
      {stage === 3 ? (
        <Part act={act} name="basket" ox={96} oy={97}>
          <Path d="M82 82 Q96 62 110 82" stroke="#8A5A3C" strokeWidth={3} fill="none" />
          <Path d={dots([89, 80, 5.4], [103, 80, 5.4])} fill="#C9433A" />
          <Circle cx={96} cy={78} r={5.4} fill="#E8735F" />
          <Path d="M80 82 H112 L108 97 H84 Z" fill="#B5824A" />
          <Path d="M82 87 H110 M83 92 H109 M91 82 V97 M101 82 V97" stroke="#8A5A3C" strokeWidth={1.4} />
        </Part>
      ) : null}
    </>
  );
}

markArt(RatLying, OxLying, TigerLying, RabbitLying, LoongLying, SnakeLying, HorseLying, GoatLying, Peach, MonkeyLying, RoosterLying, DogLying, PigLying);
