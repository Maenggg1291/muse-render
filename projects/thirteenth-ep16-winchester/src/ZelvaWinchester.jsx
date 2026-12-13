import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_winchester';
import {clamp, fadeWin, Stars} from './zelva_shared';

// Ep16 THE HOUSE THAT NEVER ENDS — Winchester Mystery House (81.2s, 2436 frames @30fps)
// Night File 3D style: dark navy night sky, stars, moon, film grain/vignette,
// red (#e11d2e) faceless subject figure, near-black witness figures with red rim,
// Courier date stamps top-left with red underline, cream evidence cards,
// big bold white text with dark stroke, word-by-word yellow-highlight captions.
// Beats:
// 1 HOOK 0-234 | 2 SARAH 234-612 | 3 THE LEGEND 612-1050 |
// 4 THE HOUSE GROWS 1050-1578 | 5 THE NUMBERS 1578-2022 | 6 CLOSING 2022-2436

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';

const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={30} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={136} fontSize={24} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={154} x2={360} y2={154} stroke={RED} strokeWidth={4} />
  </g>
);

const BigText = ({y, text, size = 44, color = '#f5f7fa', opacity = 1}) => (
  <text x={360} y={y} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={size}
    fill={color} stroke="#04060f" strokeWidth={6} opacity={opacity}
    style={{paintOrder: 'stroke'}}>{text}</text>
);

const StampBox = ({x, y, text, rot = -9, opacity = 1, scale = 1, fontSize = 32, w = 270, h = 58, color = RED}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="rgba(4,6,15,0.55)" stroke={color} strokeWidth={5} />
    <text y={fontSize * 0.34} textAnchor="middle" fontFamily={MONO} fontWeight={900}
      fontSize={fontSize} fill={color} letterSpacing={3}>{text}</text>
  </g>
);

const Lantern = ({x, y, frame, s = 1}) => {
  const flick = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={128} fill="#ffb84d" opacity={0.14 * flick} />
      <circle r={58} fill="#ffb84d" opacity={0.25 * flick} />
      <rect x={-12} y={-24} width={24} height={38} rx={5} fill="#1a1206" stroke="#ffb84d" strokeWidth={3} />
      <circle cy={-5} r={8.5} fill="#ffd98a" opacity={flick} />
      <line x1={0} y1={-24} x2={0} y2={-42} stroke="#ffb84d" strokeWidth={4} />
    </g>
  );
};

// Faceless figure: red = subject (widow dress option), near-black with red rim = witness/husband/medium,
// ghost = pale translucent drifting spirit
const Figure = ({x, y, s = 1, subject = false, widow = false, ghost = false, arm = 0, bob = 0, opacity = 1, rot = 0}) => {
  const fill = ghost ? '#cfe3f8' : subject ? RED : '#0a0e16';
  const stroke = ghost ? '#eef6ff' : subject ? '#ff5a68' : 'rgba(225,29,46,0.55)';
  return (
    <g transform={`translate(${x},${y + bob}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {subject && <circle cy={-95} r={88} fill={RED} opacity={0.18} />}
      {ghost && <circle cy={-105} r={76} fill="#cfe3f8" opacity={0.14} />}
      {/* Widow Victorian veil / hair bun silhouette */}
      {widow && (
        <>
          <circle cx={0} cy={-196} r={11} fill={fill} stroke={stroke} strokeWidth={2.5} />
          <path d="M-24,-182 Q-38,-146 -32,-112 L-16,-122 Z" fill={fill} opacity={0.85} />
          <path d="M24,-182 Q38,-146 32,-112 L16,-122 Z" fill={fill} opacity={0.85} />
        </>
      )}
      <circle cy={-168} r={29} fill={fill} stroke={stroke} strokeWidth={3} />
      {widow ? (
        <path d="M-48,0 L-26,-116 Q0,-136 26,-116 L48,0 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      ) : ghost ? (
        <path d="M-32,8 Q-18,-10 0,6 Q18,-8 32,8 L24,-118 Q0,-138 -24,-118 Z" fill={fill} stroke={stroke} strokeWidth={2.5} />
      ) : (
        <path d="M-34,0 L-26,-118 Q0,-138 26,-118 L34,0 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      )}
      <line x1={-24} y1={-108} x2={-58} y2={-108 + arm} stroke={fill} strokeWidth={16} strokeLinecap="round" />
      <line x1={24} y1={-108} x2={58} y2={-108 - arm} stroke={fill} strokeWidth={16} strokeLinecap="round" />
    </g>
  );
};

const SkyDark = ({uid = 'base'}) => (
  <>
    <defs>
      <linearGradient id={`nfsky-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#04060f" />
        <stop offset="100%" stopColor="#101d33" />
      </linearGradient>
      <radialGradient id={`vig-${uid}`} cx="50%" cy="46%" r="75%">
        <stop offset="62%" stopColor="#000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000" stopOpacity="0.6" />
      </radialGradient>
      <radialGradient id={`orbGlow-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.95" />
        <stop offset="35%" stopColor="#8ce6ff" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#4bb8ff" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width={720} height={1280} fill={`url(#nfsky-${uid})`} />
    <Stars />
    <circle cx={612} cy={112} r={28} fill="#dfe6f2" opacity={0.72} />
    <circle cx={612} cy={112} r={64} fill="#dfe6f2" opacity={0.11} />
  </>
);

const Grain = ({frame, uid = 'base'}) => (
  <g fill="#ffffff">
    {Array.from({length: 70}).map((_, i) => {
      const x = (i * 173 + frame * 37) % 720;
      const y = (i * 311 + frame * 53) % 1280;
      return <circle key={i} cx={x} cy={y} r={1.3} opacity={0.05 + ((i * 7) % 5) * 0.02} />;
    })}
    <rect width={720} height={1280} fill={`url(#vig-${uid})`} />
  </g>
);

const Mist = ({frame, y = 890, opacity = 0.22}) => {
  const dx1 = Math.sin(frame * 0.022) * 38;
  const dx2 = Math.cos(frame * 0.017) * 46;
  return (
    <g opacity={opacity}>
      <ellipse cx={210 + dx1} cy={y} rx={260} ry={42} fill="#8fa9c9" />
      <ellipse cx={520 + dx2} cy={y + 18} rx={280} ry={48} fill="#6c87a8" />
      <ellipse cx={360 - dx1 * 0.7} cy={y + 34} rx={340} ry={44} fill="#9bb4d4" opacity={0.65} />
    </g>
  );
};

const Evidence = ({x, y, w, h, title, lines, rot = -2, opacity = 1, stamp, stampOpacity = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={CREAM} />
    <rect x={-w / 2} y={-h / 2} width={w} height={54} fill="#1c2433" />
    <text x={0} y={-h / 2 + 37} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={25} fill={CREAM} letterSpacing={2}>{title}</text>
    {lines.map((ln, i) => (
      <text key={i} x={-w / 2 + 26} y={-h / 2 + 104 + i * 48} fontFamily={MONO} fontWeight={700}
        fontSize={ln.size || 24} fill={ln.color || '#26303f'} opacity={ln.opacity ?? 1}>{ln.text}</text>
    ))}
    {stamp && (
      <g transform={`rotate(-10) translate(10,${h / 2 - 54})`} opacity={stampOpacity}>
        <rect x={-148} y={-32} width={296} height={58} fill="none" stroke={RED} strokeWidth={5.5} rx={6} />
        <text y={11} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={34}
          fill={RED} letterSpacing={4}>{stamp}</text>
      </g>
    )}
  </g>
);

// Animated hammering motion lines & sparks around construction points
const HammerBurst = ({x, y, frame, phase = 0, opacity = 1}) => {
  const cyc = (frame + phase) % 18;
  const hit = cyc < 7 ? interpolate(cyc, [0, 3, 7], [0.2, 1, 0], clamp) : 0;
  const swing = Math.sin(((frame + phase) * Math.PI) / 9) * 34;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {/* Animated small hammer silhouette striking */}
      <g transform={`rotate(${-35 + swing})`}>
        <line x1={0} y1={0} x2={-28} y2={-30} stroke="#a68a64" strokeWidth={5} strokeLinecap="round" />
        <rect x={-38} y={-38} width={22} height={11} rx={2} fill="#cfd8e3" stroke="#182233" strokeWidth={2} />
      </g>
      {/* Radiating impact motion lines */}
      {hit > 0.05 && (
        <g opacity={hit} stroke={GOLD} strokeWidth={3.5} strokeLinecap="round">
          <line x1={-12} y1={-16} x2={-28} y2={-34} />
          <line x1={4} y1={-22} x2={6} y2={-44} />
          <line x1={18} y1={-14} x2={36} y2={-28} />
          <line x1={22} y1={4} x2={40} y2={6} />
        </g>
      )}
    </g>
  );
};

// Sprawling Victorian Winchester Mansion silhouette with progressive growth (0..1)
// so gables, wings, turrets, chimneys, and glowing amber windows multiply organically
const WinchesterMansion = ({x = 360, y = 895, s = 1, growth = 1, frame = 0, dark = false, showHill = true}) => {
  const g1 = interpolate(growth, [0.0, 0.25], [0, 1], clamp);
  const g2 = interpolate(growth, [0.18, 0.52], [0, 1], clamp);
  const g3 = interpolate(growth, [0.42, 0.78], [0, 1], clamp);
  const g4 = interpolate(growth, [0.68, 1.0], [0, 1], clamp);

  const winColor = (seed) => {
    if (dark) return '#09101c';
    const flick = 0.72 + 0.28 * Math.sin(frame * 0.22 + seed * 1.9);
    return `rgba(255, 198, 92, ${flick.toFixed(2)})`;
  };

  const WindowPane = ({wx, wy, ww = 16, wh = 24, seed = 1}) => (
    <g>
      <rect x={wx} y={wy} width={ww} height={wh} rx={2} fill={winColor(seed)} stroke="#324763" strokeWidth={1.6} />
      <line x1={wx + ww / 2} y1={wy} x2={wx + ww / 2} y2={wy + wh} stroke="#141e2e" strokeWidth={1.4} />
      <line x1={wx} y1={wy + wh / 2} x2={wx + ww} y2={wy + wh / 2} stroke="#141e2e" strokeWidth={1.4} />
    </g>
  );

  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Dark lawn/hill base (top ridge stroked only, no bottom box border) */}
      {showHill && (
        <>
          <path d="M-420,40 Q-200,-24 0,-12 Q210,-26 420,40 L420,460 L-420,460 Z" fill="#070d19" />
          <path d="M-420,40 Q-200,-24 0,-12 Q210,-26 420,40" fill="none" stroke="#22354f" strokeWidth={3} />
        </>
      )}

      {/* STAGE 4: Back tall bell-tower & rear chimneys */}
      <g transform={`translate(0,${(1 - g4) * 140})`} opacity={g4}>
        <rect x={44} y={-440} width={78} height={190} fill="#0e1726" stroke="#3c5370" strokeWidth={3} />
        <polygon points="34,-440 83,-524 132,-440" fill="#0a111d" stroke="#4b6687" strokeWidth={3} />
        <line x1={83} y1={-524} x2={83} y2={-558} stroke="#8aa3c2" strokeWidth={3} />
        <polygon points="62,-465 83,-494 104,-465" fill="#162338" stroke="#4d6787" strokeWidth={2} />
        <WindowPane wx={74} wy={-414} ww={18} wh={28} seed={11} />
        <WindowPane wx={74} wy={-368} ww={18} wh={28} seed={12} />
        {/* Extra chimneys */}
        <rect x={-166} y={-348} width={20} height={74} fill="#142033" stroke="#3e5673" strokeWidth={2.5} />
        <rect x={160} y={-328} width={22} height={68} fill="#142033" stroke="#3e5673" strokeWidth={2.5} />
        {/* Rear sprawling attic gables */}
        <polygon points="-248,-220 -196,-302 -144,-220" fill="#0c1421" stroke="#3f5775" strokeWidth={3} />
        <polygon points="140,-210 198,-296 256,-210" fill="#0c1421" stroke="#3f5775" strokeWidth={3} />
      </g>

      {/* STAGE 3: Tall Left Victorian Watch Tower & Right Conical Turret */}
      <g transform={`translate(0,${(1 - g3) * 110})`} opacity={g3}>
        {/* Left Watch Tower */}
        <rect x={-216} y={-378} width={96} height={378} fill="#111b2c" stroke="#455f80" strokeWidth={3} />
        <polygon points="-228,-378 -168,-476 -108,-378" fill="#0b121f" stroke="#536e91" strokeWidth={3} />
        <line x1={-168} y1={-476} x2={-168} y2={-516} stroke="#92abc9" strokeWidth={3.2} />
        {/* Gable dormer on left tower */}
        <polygon points="-194,-394 -168,-434 -142,-394" fill="#172438" stroke="#536e91" strokeWidth={2.5} />
        <WindowPane wx={-198} wy={-344} ww={18} wh={30} seed={5} />
        <WindowPane wx={-158} wy={-344} ww={18} wh={30} seed={6} />
        <WindowPane wx={-198} wy={-278} ww={18} wh={28} seed={7} />
        <WindowPane wx={-158} wy={-278} ww={18} wh={28} seed={8} />
        <WindowPane wx={-198} wy={-198} ww={18} wh={30} seed={9} />
        <WindowPane wx={-158} wy={-198} ww={18} wh={30} seed={10} />

        {/* Right Conical Witch-Hat Turret */}
        <rect x={148} y={-275} width={104} height={275} fill="#111b2c" stroke="#455f80" strokeWidth={3} />
        <polygon points="136,-275 200,-412 264,-275" fill="#0b121f" stroke="#536e91" strokeWidth={3} />
        <line x1={200} y1={-412} x2={200} y2={-448} stroke="#92abc9" strokeWidth={3} />
        <WindowPane wx={168} wy={-240} ww={18} wh={28} seed={13} />
        <WindowPane wx={212} wy={-240} ww={18} wh={28} seed={14} />
        <WindowPane wx={168} wy={-168} ww={18} wh={28} seed={15} />
        <WindowPane wx={212} wy={-168} ww={18} wh={28} seed={16} />
      </g>

      {/* STAGE 2: Expanding side wings & multiplied gables */}
      <g transform={`translate(0,${(1 - g2) * 80})`} opacity={g2}>
        {/* Far-left wing */}
        <rect x={-298} y={-196} width={96} height={196} fill="#0f1829" stroke="#3c5473" strokeWidth={3} />
        <polygon points="-310,-196 -250,-264 -190,-196" fill="#0b121e" stroke="#496485" strokeWidth={3} />
        <WindowPane wx={-276} wy={-162} ww={16} wh={26} seed={17} />
        <WindowPane wx={-240} wy={-162} ww={16} wh={26} seed={18} />
        <WindowPane wx={-276} wy={-94} ww={16} wh={28} seed={19} />
        <WindowPane wx={-240} wy={-94} ww={16} wh={28} seed={20} />

        {/* Far-right wing */}
        <rect x={236} y={-174} width={78} height={174} fill="#0f1829" stroke="#3c5473" strokeWidth={3} />
        <polygon points="228,-174 275,-236 322,-174" fill="#0b121e" stroke="#496485" strokeWidth={3} />
        <WindowPane wx={252} wy={-142} ww={16} wh={24} seed={21} />
        <WindowPane wx={282} wy={-142} ww={16} wh={24} seed={22} />

        {/* Multiplied central steep gables */}
        <polygon points="-112,-248 -56,-348 2,-248" fill="#131f33" stroke="#516c8f" strokeWidth={3} />
        <polygon points="-14,-248 48,-356 110,-248" fill="#101a2b" stroke="#516c8f" strokeWidth={3} />
        <WindowPane wx={-65} wy={-308} ww={16} wh={24} seed={23} />
        <WindowPane wx={39} wy={-314} ww={16} wh={24} seed={24} />
      </g>

      {/* STAGE 1: Core Central Mansion Block & Wraparound Porch */}
      <g opacity={0.35 + 0.65 * g1}>
        <rect x={-136} y={-252} width={286} height={252} fill="#142033" stroke="#4c678a" strokeWidth={3.2} />
        {/* Mansard center roof */}
        <polygon points="-148,-252 -118,-312 128,-312 162,-252" fill="#0c1422" stroke="#4f6a8c" strokeWidth={3} />
        {/* Central chimney */}
        <rect x={-26} y={-370} width={28} height={64} fill="#172336" stroke="#4b6482" strokeWidth={2.5} />

        {/* Second & Third story lit windows */}
        <WindowPane wx={-106} wy={-216} ww={20} wh={32} seed={1} />
        <WindowPane wx={-46} wy={-216} ww={20} wh={32} seed={2} />
        <WindowPane wx={20} wy={-216} ww={20} wh={32} seed={3} />
        <WindowPane wx={84} wy={-216} ww={20} wh={32} seed={4} />

        {/* Wraparound porch roof & pillars */}
        <polygon points="-162,-102 -140,-134 166,-134 188,-102" fill="#0b1320" stroke="#4f698a" strokeWidth={3} />
        <rect x={-148} y={-102} width={316} height={102} fill="#0e1726" stroke="#3d5473" strokeWidth={2.5} />
        {[-124, -64, 54, 114, 152].map((px, i) => (
          <line key={i} x1={px} y1={-102} x2={px} y2={0} stroke="#4e688a" strokeWidth={5} />
        ))}
        {/* Porch windows & arched front entrance */}
        <WindowPane wx={-104} wy={-82} ww={22} wh={36} seed={25} />
        <WindowPane wx={74} wy={-82} ww={22} wh={36} seed={26} />
        <path d="M-20,0 L-20,-64 A20,20 0 0 1 20,-64 L20,0 Z"
          fill={dark ? '#060a12' : '#ffcf70'} stroke="#5c7696" strokeWidth={3} opacity={dark ? 1 : 0.72} />
      </g>
    </g>
  );
};

// Small rocking baby cradle icon for Scene 2
const Cradle = ({x, y, frame, rockAmp = 1, opacity = 1}) => {
  const rock = Math.sin(frame * 0.09) * 6 * rockAmp;
  return (
    <g transform={`translate(${x},${y}) rotate(${rock})`} opacity={opacity}>
      {/* Curved rockers */}
      <path d="M-54,18 Q0,36 54,18" fill="none" stroke="#80694f" strokeWidth={6} strokeLinecap="round" />
      {/* Cradle basket */}
      <path d="M-44,-22 L44,-22 L34,16 L-34,16 Z" fill="#1d2738" stroke="#8f785c" strokeWidth={3.5} />
      {/* Slats */}
      {[-22, 0, 22].map((sx, i) => (
        <line key={i} x1={sx} y1={-20} x2={sx * 0.8} y2={14} stroke="#5c4d3b" strokeWidth={3} />
      ))}
      {/* Hood */}
      <path d="M-44,-22 Q-46,-54 -14,-52 L-14,-22 Z" fill="#253247" stroke="#8f785c" strokeWidth={3} />
      {/* Soft cream blanket edge */}
      <path d="M-12,-22 Q16,-30 38,-22" fill="none" stroke={CREAM} strokeWidth={4} opacity={0.75} />
    </g>
  );
};

// =========================================================================
// SCENE 1 — HOOK (0-234, overlap fade out 230-244)
// Huge Victorian mansion growing/gables multiplying under moon,
// red widow figure small in front holding lantern, hammering motion lines,
// date stamp 'SAN JOSE, CALIFORNIA' / '1884 - 1922',
// big text '38 YEARS' then 'NEVER FINISHED'
// =========================================================================
const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 0, 10, 230, 244);
  const growth = interpolate(frame, [0, 195], [0.22, 1], clamp);
  const push = 1 + interpolate(frame, [0, 240], [0, 0.06], clamp);
  const bob = Math.sin(frame * 0.09) * 3;
  const neverIn = interpolate(frame, [98, 122], [0, 1], clamp);
  const yearsIn = interpolate(frame, [4, 22], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark uid="s1" />
        <DateStamp line1="SAN JOSE, CALIFORNIA" line2="1884 - 1922" />

        {/* Growing Victorian mansion silhouette */}
        <g transform={`translate(360,890) scale(${push}) translate(-360,-890)`}>
          <WinchesterMansion x={360} y={885} s={0.96} growth={growth} frame={frame} />
          {/* Hammering motion lines on active growing rooflines */}
          <HammerBurst x={200} y={505} frame={frame} phase={0} opacity={interpolate(frame, [30, 60], [0, 0.95], clamp)} />
          <HammerBurst x={535} y={560} frame={frame} phase={7} opacity={interpolate(frame, [65, 95], [0, 0.95], clamp)} />
          <HammerBurst x={425} y={425} frame={frame} phase={13} opacity={interpolate(frame, [110, 140], [0, 0.95], clamp)} />
        </g>

        <Mist frame={frame} y={915} opacity={0.22} />

        {/* Small red widow figure in front holding flickering lantern */}
        <Figure x={215} y={942} s={0.62} subject widow arm={-28 + Math.sin(frame * 0.08) * 4} bob={bob} />
        <Lantern x={256} y={866 + bob} frame={frame} s={0.85} />

        {/* Big text: 38 YEARS then NEVER FINISHED */}
        <BigText y={258} text="38 YEARS" size={58} color={GOLD} opacity={yearsIn} />
        <BigText y={322} text="NEVER FINISHED" size={52} color={RED} opacity={neverIn} />

        <Grain frame={frame} uid="s1" />
      </svg>
    </AbsoluteFill>
  );
};

// =========================================================================
// SCENE 2 — SARAH (234-612, overlap 230-622)
// Evidence card 'SARAH WINCHESTER' ('WIDOW OF WILLIAM WIRT WINCHESTER' /
// 'HEIR TO THE RIFLE FORTUNE'), red widow + dark husband fading out,
// small cradle icon fading, stamps '1866' and '1881', big text 'TWO LOSSES'
// =========================================================================
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 230, 242, 608, 622);

  // Evidence card visible while bio & rifle fortune are narrated (f 238..455)
  const cardOp = fadeWin(frame, 238, 256, 442, 464);
  const fortuneOp = fadeWin(frame, 342, 364, 440, 460);

  // Baby daughter (1866) fades f 455..512, William (1881) fades f 530..595
  const cradleOp = interpolate(frame, [452, 514], [0.95, 0.08], clamp);
  const cradleRock = interpolate(frame, [440, 505], [1, 0], clamp);
  const husbandOp = interpolate(frame, [526, 594], [0.96, 0.06], clamp);

  // Stamps 1866 and 1881
  const stamp1866Op = interpolate(frame, [472, 488], [0, 1], clamp);
  const stamp1866Sc = interpolate(frame, [472, 492], [1.28, 1], clamp);
  const stamp1881Op = interpolate(frame, [548, 564], [0, 1], clamp);
  const stamp1881Sc = interpolate(frame, [548, 568], [1.28, 1], clamp);

  // BigText: TWO LOSSES + 1866 / 1881
  const lossesOp = interpolate(frame, [458, 480], [0, 1], clamp);

  const bobSarah = Math.sin(frame * 0.08) * 3;
  const bobWill = Math.sin(frame * 0.07 + 1.4) * 3;
  const reachArm = interpolate(frame, [470, 560], [-12, -32], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark uid="s2" />
        <DateStamp line1="NEW HAVEN, CONN." line2="1866 – 1881" />

        {/* Subtle distant wrought-iron estate gate & dark horizon */}
        <g opacity={0.35}>
          <rect x={0} y={880} width={720} height={400} fill="#070d19" />
          <line x1={0} y1={880} x2={720} y2={880} stroke="#2a3e59" strokeWidth={3} />
          {Array.from({length: 16}).map((_, i) => (
            <line key={i} x1={24 + i * 45} y1={740} x2={24 + i * 45} y2={880} stroke="#22344d" strokeWidth={3} />
          ))}
          <line x1={0} y1={768} x2={720} y2={768} stroke="#22344d" strokeWidth={3} />
        </g>

        <Mist frame={frame} y={905} opacity={0.25} />

        {/* Evidence card: SARAH WINCHESTER */}
        <Evidence
          x={360}
          y={442}
          w={614}
          h={228}
          rot={-1.6}
          opacity={cardOp}
          title="SARAH WINCHESTER"
          lines={[
            {text: 'WIDOW OF WILLIAM WIRT WINCHESTER', size: 22, color: '#1b2433'},
            {text: 'HEIR TO THE RIFLE FORTUNE', size: 24, color: RED},
          ]}
        />

        {/* Repeating rifle silhouette subtle motif during 'rifle fortune' */}
        <g transform="translate(360,610)" opacity={fortuneOp * 0.85}>
          <rect x={-165} y={-8} width={220} height={11} rx={3} fill="#7d93ad" />
          <rect x={50} y={-6} width={125} height={7} rx={2} fill="#9db2cc" />
          <path d="M-165,-8 L-230,6 L-235,28 L-152,10 Z" fill="#593e29" stroke="#8c694a" strokeWidth={2} />
          <circle cx={-108} cy={12} r={8} fill="none" stroke="#9db2cc" strokeWidth={2.5} />
        </g>

        {/* Red widow figure (Sarah) */}
        <Figure x={200} y={928} s={0.92} subject widow arm={reachArm} bob={bobSarah} />
        <text x={200} y={964} textAnchor="middle" fontFamily={MONO} fontWeight={700}
          fontSize={22} fill={CREAM} letterSpacing={2}>SARAH</text>

        {/* Small cradle icon rocking & fading out */}
        <Cradle x={365} y={892} frame={frame} rockAmp={cradleRock} opacity={cradleOp} />

        {/* Dark husband figure (William) fading out */}
        <Figure x={520} y={928} s={0.96} arm={14} bob={bobWill} opacity={husbandOp} />
        <text x={520} y={964} textAnchor="middle" fontFamily={MONO} fontWeight={700}
          fontSize={22} fill="#9fb3c8" letterSpacing={2} opacity={husbandOp}>WILLIAM</text>

        {/* Stamps '1866' and '1881' appearing */}
        <StampBox x={310} y={678} text="1866" rot={-8} w={175} h={58} fontSize={36}
          opacity={stamp1866Op} scale={stamp1866Sc} color={GOLD} />
        <StampBox x={536} y={626} text="1881" rot={7} w={175} h={58} fontSize={36}
          opacity={stamp1881Op} scale={stamp1881Sc} color={RED} />

        {/* Big text */}
        <BigText y={262} text="THE RIFLE FORTUNE" size={44} color={GOLD} opacity={fortuneOp} />
        <g opacity={lossesOp}>
          <BigText y={258} text="1866  •  1881" size={44} color={GOLD} />
          <BigText y={322} text="TWO LOSSES" size={54} color={RED} />
        </g>

        <Grain frame={frame} uid="s2" />
      </svg>
    </AbsoluteFill>
  );
};

// =========================================================================
// SCENE 3 — THE LEGEND (612-1050, overlap 608-1060)
// Seance table scene: red widow facing dark medium across round table with
// glowing crystal ball & candle, ghostly pale faceless silhouettes rising behind,
// stamp 'THE FAMOUS STORY', big text 'THE LEGEND' then 'NEVER STOP BUILDING'
// =========================================================================
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 608, 620, 1046, 1060);

  const legendTextOp = fadeWin(frame, 616, 636, 832, 852);
  const revengeSubOp = fadeWin(frame, 720, 742, 832, 852);
  const buildTextOp = interpolate(frame, [844, 868], [0, 1], clamp);
  const nightDayOp = interpolate(frame, [946, 970], [0, 1], clamp);

  const stampScale = interpolate(frame, [618, 642], [1.22, 1], clamp);
  const ghostRise = interpolate(frame, [680, 790], [0, 1], clamp);

  const orbPulse = 0.84 + 0.16 * Math.sin(frame * 0.15);
  const candleFlick = 0.85 + 0.15 * Math.sin(frame * 0.88) * Math.cos(frame * 0.41);
  const mediumArm = -26 + Math.sin(frame * 0.11) * 14;
  const sarahBob = Math.sin(frame * 0.08) * 3;
  const mediumBob = Math.sin(frame * 0.08 + 2.1) * 3;

  const ghosts = [
    {bx: 140, by: 690, s: 0.72, spd: 0.055, ph: 0.2},
    {bx: 255, by: 625, s: 0.8, spd: 0.048, ph: 1.5},
    {bx: 365, by: 585, s: 0.86, spd: 0.052, ph: 2.7},
    {bx: 480, by: 630, s: 0.78, spd: 0.06, ph: 3.9},
    {bx: 590, by: 695, s: 0.7, spd: 0.05, ph: 5.1},
  ];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark uid="s3" />
        <DateStamp line1="THE FAMOUS STORY" line2="SPIRITUALIST LEGEND" />

        {/* Parlor dark curtains framing edges */}
        <path d="M0,180 L96,180 Q58,520 82,950 L0,950 Z" fill="#080d18" opacity={0.85} />
        <path d="M720,180 L624,180 Q662,520 638,950 L720,950 Z" fill="#080d18" opacity={0.85} />

        {/* Ghostly pale faceless silhouettes rising & drifting behind table */}
        <g opacity={0.14 + 0.86 * ghostRise}>
          {ghosts.map((g, idx) => {
            const driftX = Math.sin(frame * g.spd + g.ph) * 20;
            const driftY = (1 - ghostRise) * 130 + Math.cos(frame * g.spd * 0.8 + g.ph) * 14;
            const gOp = (0.16 + 0.14 * Math.sin(frame * 0.07 + g.ph)) * (0.35 + 0.65 * ghostRise);
            return (
              <Figure key={idx} x={g.bx + driftX} y={g.by + driftY} s={g.s}
                ghost arm={Math.sin(frame * 0.06 + g.ph) * 18} opacity={gOp} />
            );
          })}
        </g>

        {/* Floor */}
        <rect x={0} y={880} width={720} height={400} fill="#070c17" />
        <line x1={0} y1={880} x2={720} y2={880} stroke="#23344d" strokeWidth={3} />

        {/* Ambient mystic light pool radiating from crystal ball & candle */}
        <circle cx={360} cy={778} r={220 * orbPulse} fill={`url(#orbGlow-s3)`} opacity={0.34} />

        {/* Red widow figure (left, facing table) */}
        <Figure x={165} y={935} s={0.95} subject widow arm={-24 + Math.sin(frame * 0.07) * 5} bob={sarahBob} />

        {/* Dark spiritualist medium figure (right, facing table) */}
        <g>
          {/* Hooded shawl silhouette behind medium head */}
          <path d={`M508,${788 + mediumBob} Q555,${715 + mediumBob} 602,${788 + mediumBob} L616,${928 + mediumBob} L494,${928 + mediumBob} Z`}
            fill="#090d16" stroke="rgba(225,29,46,0.45)" strokeWidth={2.5} />
          <Figure x={555} y={935} s={0.95} arm={mediumArm} bob={mediumBob} />
        </g>

        {/* Round Seance Table */}
        <g transform="translate(360,842)">
          {/* Pedestal & draped dark crimson/navy cloth */}
          <path d="M-120,0 L120,0 L138,118 Q0,136 -138,118 Z" fill="#161021" stroke="#473359" strokeWidth={3} />
          <ellipse cx={0} cy={0} rx={138} ry={34} fill="#251c33" stroke="#755a8a" strokeWidth={3.5} />
          <ellipse cx={0} cy={-2} rx={118} ry={24} fill="#1b1426" stroke="#533d66" strokeWidth={2} />

          {/* Glowing Crystal Ball on ornate brass stand */}
          <g transform="translate(-14,-22)">
            <path d="M-24,18 L24,18 L14,4 L-14,4 Z" fill="#876b3b" stroke="#c9a55d" strokeWidth={2} />
            <circle cy={-24} r={34} fill="#7bd8ff" opacity={0.22 * orbPulse} />
            <circle cy={-24} r={28} fill="#1b3a54" stroke="#9be4ff" strokeWidth={3} />
            <circle cy={-24} r={20 * orbPulse} fill="#b8f0ff" opacity={0.62} />
            <path d={`M-14,-24 Q${Math.sin(frame * 0.14) * 10},-38 14,-24 Q${-Math.sin(frame * 0.14) * 10},-10 -14,-24`}
              fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={0.75} />
            <circle cx={-9} cy={-34} r={5.5} fill="#ffffff" opacity={0.85} />
          </g>

          {/* Flickering Seance Candle */}
          <g transform="translate(56,-14)">
            <circle cy={-48} r={52 * candleFlick} fill="#ffb84d" opacity={0.24} />
            <rect x={-9} y={-32} width={18} height={42} rx={2} fill={CREAM} stroke="#b8a991" strokeWidth={1.5} />
            <ellipse cx={0} cy={10} rx={18} ry={6} fill="#876b3b" stroke="#c9a55d" strokeWidth={2} />
            {/* Animated flame */}
            <path d={`M0,-34 C-9,-44 -6,-58 ${Math.sin(frame * 0.6) * 2.5},-68 C6,-58 9,-44 0,-34 Z`}
              fill="#ff8a1f" opacity={0.95} />
            <path d={`M0,-36 C-5,-44 -3,-52 ${Math.sin(frame * 0.6) * 1.5},-59 C3,-52 5,-44 0,-36 Z`}
              fill="#fff099" />
          </g>
        </g>

        <Mist frame={frame} y={950} opacity={0.24} />

        {/* Prominent 'THE FAMOUS STORY' legend stamp */}
        <StampBox x={520} y={405} text="THE FAMOUS STORY" rot={7} w={308} h={52}
          fontSize={22} scale={stampScale} color={RED} />

        {/* Big text: THE LEGEND -> NEVER STOP BUILDING */}
        <g opacity={legendTextOp}>
          <BigText y={262} text="THE LEGEND" size={56} color={GOLD} />
          <BigText y={322} text="SPIRITS SEEKING REVENGE" size={34} color="#f5f7fa" opacity={revengeSubOp} />
        </g>
        <g opacity={buildTextOp}>
          <BigText y={266} text="NEVER STOP BUILDING" size={46} color={RED} />
          <BigText y={324} text="NIGHT AND DAY" size={36} color={GOLD} opacity={nightDayOp} />
        </g>

        <Grain frame={frame} uid="s3" />
      </svg>
    </AbsoluteFill>
  );
};

// =========================================================================
// SCENE 4 — THE HOUSE GROWS (1050-1578, overlap 1046-1588)
// 4A (1050-1295): Small 8-room farmhouse on left morphing/growing into
//    sprawling mansion with many lit windows
// 4B (1295-1468): Staircase climbing into ceiling panel + door opening
//    onto empty air with drop below; 'STAIRS TO NOWHERE'
// 4C (1468-1578): 13-paned window + big '13' numerals appearing repeatedly;
//    '13... 13... 13'
// =========================================================================
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1046, 1058, 1574, 1588);

  const pA = fadeWin(frame, 1046, 1060, 1288, 1304);
  const pB = fadeWin(frame, 1290, 1306, 1460, 1476);
  const pC = interpolate(frame, [1464, 1480], [0, 1], clamp);

  // Phase 4A animations
  const expand = interpolate(frame, [1170, 1285], [0, 1], clamp);
  const farmText = fadeWin(frame, 1110, 1130, 1226, 1236);
  const multiText = interpolate(frame, [1238, 1252], [0, 1], clamp);
  const smokeRise = (frame * 1.4) % 70;

  // Phase 4B animations
  const doorOpen = interpolate(frame, [1365, 1410], [0, 1], clamp);
  const doorsTextOp = interpolate(frame, [1368, 1388], [0, 1], clamp);
  const stairsClimb = Math.sin(frame * 0.08) * 3;

  // Phase 4C animations
  const count13 = Math.floor(interpolate(frame, [1472, 1532], [1, 13.9], clamp));
  const title13Step =
    frame < 1498 ? '13...' : frame < 1524 ? '13... 13...' : '13... 13... 13';

  const floating13s = [
    {x: 112, y: 465, s: 1.0, rot: -14, start: 1474, col: RED},
    {x: 608, y: 472, s: 1.15, rot: 12, start: 1484, col: GOLD},
    {x: 96, y: 705, s: 0.9, rot: 9, start: 1496, col: CREAM},
    {x: 618, y: 710, s: 1.05, rot: -11, start: 1506, col: RED},
    {x: 138, y: 882, s: 0.85, rot: -8, start: 1516, col: GOLD},
    {x: 582, y: 885, s: 0.95, rot: 14, start: 1524, col: CREAM},
    {x: 215, y: 376, s: 0.88, rot: -6, start: 1532, col: RED},
    {x: 505, y: 376, s: 0.88, rot: 8, start: 1538, col: GOLD},
  ];

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark uid="s4" />
        <DateStamp line1="SAN JOSE, CALIFORNIA" line2="1884 — CONSTRUCTION" />

        {/* PHASE 4A: 8-room farmhouse on left -> sprawling mansion with many lit windows */}
        <g opacity={pA}>
          <rect x={0} y={888} width={720} height={392} fill="#070d19" />
          <line x1={0} y1={888} x2={720} y2={888} stroke="#283d59" strokeWidth={3} />

          {/* Small 8-room farmhouse on left */}
          <g transform="translate(166,888)">
            {/* Puffing chimney smoke */}
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={44 + i * 10} cy={-168 - ((smokeRise + i * 24) % 70)}
                r={7 + i * 4} fill="#8ea6c4" opacity={0.28 - i * 0.08} />
            ))}
            <rect x={36} y={-166} width={16} height={42} fill="#182438" stroke="#455d7d" strokeWidth={2} />
            <rect x={-64} y={-112} width={128} height={112} fill="#182538" stroke="#536e91" strokeWidth={3} />
            <polygon points="-76,-112 0,-172 76,-112" fill="#101827" stroke="#5c789c" strokeWidth={3} />
            {/* 4 warm farmhouse windows */}
            {[-42, 18].map((wx, i) => (
              <React.Fragment key={i}>
                <rect x={wx} y={-94} width={22} height={24} fill="#ffc966" stroke="#3c5270" strokeWidth={2} />
                <rect x={wx} y={-52} width={22} height={26} fill="#ffc966" stroke="#3c5270" strokeWidth={2} />
              </React.Fragment>
            ))}
            <rect x={-10} y={-44} width={20} height={44} fill="#0b111d" stroke="#5c789c" strokeWidth={2} />
            <text x={0} y={36} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={20} fill={CREAM} letterSpacing={1}>8 ROOMS</text>
          </g>

          {/* Expansion arrow from farmhouse to sprawling mansion */}
          <g opacity={interpolate(frame, [1175, 1205], [0, 1], clamp)}>
            <line x1={246} y1={780} x2={246 + 44 * expand} y2={780} stroke={GOLD} strokeWidth={5} strokeDasharray="8 6" />
            <polygon points={`${290},780 ${274},768 ${274},792`} fill={GOLD} opacity={expand} />
          </g>

          {/* Sprawling mansion growing on right */}
          <g opacity={expand}>
            <WinchesterMansion x={492} y={888} s={0.7 * (0.65 + 0.35 * expand)} growth={expand} frame={frame} showHill={false} />
            <HammerBurst x={395} y={620} frame={frame} phase={2} opacity={expand} />
            <HammerBurst x={578} y={590} frame={frame} phase={11} opacity={expand} />
          </g>

          {/* Small red widow figure directing from foreground */}
          <Figure x={62} y={935} s={0.5} subject widow arm={-26 + Math.sin(frame * 0.1) * 6}
            bob={Math.sin(frame * 0.09) * 3} />

          <BigText y={268} text="8-ROOM FARMHOUSE" size={44} color={CREAM} opacity={farmText} />
          <BigText y={268} text="ROOMS MULTIPLIED" size={48} color={GOLD} opacity={multiText} />
        </g>

        {/* PHASE 4B: Staircase climbing into ceiling + Door opening onto empty air */}
        <g opacity={pB}>
          {/* LEFT PANEL: Staircase climbing straight into solid ceiling panel */}
          <g transform="translate(48,370)">
            <rect x={0} y={0} width={300} height={530} rx={10} fill="#0e1624" stroke="#47607f" strokeWidth={4} />
            {/* Heavy solid ceiling slab blocking the stairs */}
            <rect x={4} y={4} width={292} height={92} fill="#1f2d42" stroke="#627d9e" strokeWidth={3} />
            <line x1={4} y1={96} x2={296} y2={96} stroke={RED} strokeWidth={5} />
            <text x={150} y={58} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={22} fill={CREAM} letterSpacing={2}>SOLID CEILING</text>

            {/* Ascending wooden staircase hitting the ceiling */}
            {Array.from({length: 11}).map((_, i) => {
              const sx = 22 + i * 23;
              const sy = 480 - i * 36;
              return (
                <g key={i}>
                  <rect x={sx} y={sy} width={36} height={14} fill="#5c432b" stroke="#8f6c48" strokeWidth={2} />
                  <rect x={sx + 4} y={sy + 14} width={28} height={24} fill="#362618" />
                </g>
              );
            })}
            {/* Handrail going right into ceiling */}
            <line x1={26} y1={426} x2={264} y2={96} stroke="#9c7751" strokeWidth={7} strokeLinecap="round" />
            {/* Blocked collision pulse at top of stairs */}
            <circle cx={264} cy={104} r={16 + Math.sin(frame * 0.25) * 6} fill="none" stroke={RED} strokeWidth={4} opacity={0.85} />
            {/* Small red widow silhouette standing partway up stairs */}
            <Figure x={120} y={365} s={0.48} subject widow arm={-24} bob={stairsClimb} />
            <text x={150} y={512} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={19} fill={GOLD} letterSpacing={1}>STAIRS INTO CEILING</text>
          </g>

          {/* RIGHT PANEL: Door opening onto empty night air with sheer drop */}
          <g transform="translate(372,370)">
            <rect x={0} y={0} width={300} height={530} rx={10} fill="#09111f" stroke="#47607f" strokeWidth={4} />
            {/* Exterior brick/wood mansion wall on left of panel */}
            <rect x={4} y={4} width={118} height={522} fill="#182436" stroke="#425978" strokeWidth={2} />
            {/* Sheer night sky & moon visible outside the second-story door */}
            <circle cx={246} cy={74} r={16} fill="#dfe6f2" opacity={0.65} />
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={146 + i * 28} y1={288 + ((frame * 3 + i * 40) % 160)}
                x2={146 + i * 28} y2={316 + ((frame * 3 + i * 40) % 160)}
                stroke="#6b8aad" strokeWidth={2.5} strokeLinecap="round" opacity={0.5} />
            ))}
            {/* Door frame on second story */}
            <rect x={54} y={108} width={68} height={156} fill="#060c18" stroke="#9c7a54" strokeWidth={4} />
            {/* Animated door panel swinging outward into empty air */}
            <polygon
              points={`122,108 ${122 + 56 * doorOpen},${108 + 14 * doorOpen} ${122 + 56 * doorOpen},${264 + 14 * doorOpen} 122,264`}
              fill="#4d3622" stroke="#9c7a54" strokeWidth={3}
            />
            {/* Warm lantern glow & small red silhouette peering out */}
            <circle cx={92} cy={196} r={30 * (0.7 + 0.3 * Math.sin(frame * 0.4))} fill="#ffb84d" opacity={0.26} />
            <Figure x={88} y={262} s={0.44} subject widow arm={-14} bob={Math.sin(frame * 0.09) * 2} />
            {/* Sheer drop warning arrows into empty air */}
            <line x1={184} y1={282} x2={184} y2={446} stroke={RED} strokeWidth={4} strokeDasharray="10 8" />
            <polygon points="184,462 172,440 196,440" fill={RED} />
            <text x={242} y={372} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={20} fill={RED} letterSpacing={1}>DROP</text>
            <text x={150} y={512} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={19} fill={GOLD} letterSpacing={1}>DOOR TO EMPTY AIR</text>
          </g>

          <BigText y={260} text="STAIRS TO NOWHERE" size={46} color={GOLD} />
          <BigText y={318} text="DOORS TO EMPTY AIR" size={38} color={RED} opacity={doorsTextOp} />
        </g>

        {/* PHASE 4C: 13-paned Victorian window + repeated big '13' numerals */}
        <g opacity={pC}>
          {/* Repeated floating/stamped '13' numerals */}
          {floating13s.map((item, idx) => {
            const appear = interpolate(frame, [item.start, item.start + 12], [0, 1], clamp);
            const pop = interpolate(frame, [item.start, item.start + 14], [1.4, 1], clamp);
            const drift = Math.sin(frame * 0.08 + idx) * 6;
            return (
              <g key={idx} transform={`translate(${item.x},${item.y + drift}) rotate(${item.rot}) scale(${item.s * pop})`}
                opacity={appear * 0.85}>
                <text textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900}
                  fontSize={72} fill={item.col} stroke="#04060f" strokeWidth={5}
                  style={{paintOrder: 'stroke'}}>13</text>
              </g>
            );
          })}

          {/* Centered ornate 13-paned Victorian window (1 arched top pane + 3x4 = 12 panes = 13 panes) */}
          <g transform="translate(360,645)">
            {/* Outer window casing */}
            <path d="M-136,195 L-136,-110 A136,115 0 0 1 136,-110 L136,195 Z"
              fill="#152033" stroke="#7d6448" strokeWidth={8} />
            {/* Top Pane #13 (arched transom) */}
            <path d="M-118,-108 A118,96 0 0 1 118,-108 Z"
              fill={count13 >= 13 ? '#ffd97a' : '#101929'} stroke="#3a2c1e" strokeWidth={5} />
            {/* 3 columns x 4 rows = 12 panes */}
            {Array.from({length: 12}).map((_, idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const px = -114 + col * 78;
              const py = -96 + row * 70;
              const lit = idx + 1 <= count13;
              const flick = 0.82 + 0.18 * Math.sin(frame * 0.25 + idx);
              return (
                <rect key={idx} x={px} y={py} width={72} height={62} rx={2}
                  fill={lit ? `rgba(255, 198, 92, ${flick.toFixed(2)})` : '#0d1524'}
                  stroke="#3a2c1e" strokeWidth={4} />
              );
            })}
            {/* Window sill */}
            <rect x={-152} y={192} width={304} height={18} rx={4} fill="#3d2f20" stroke="#7d6448" strokeWidth={3} />
            <text x={0} y={244} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={24} fill={CREAM} letterSpacing={3}>13-PANED WINDOW</text>
          </g>

          <BigText y={272} text={title13Step} size={56} color={RED} />
        </g>

        <Grain frame={frame} uid="s4" />
      </svg>
    </AbsoluteFill>
  );
};

// =========================================================================
// SCENE 5 — THE NUMBERS (1578-2022, overlap 1574-2032)
// Simulation image inset framed center with slow zoom (frames ~1650-1900,
// no label text on it), number cards '160 ROOMS', '2,000 DOORS', '10,000 WINDOWS',
// then hammer icon stopping, stamp 'SEPTEMBER 1922', big text 'THE HAMMERING STOPPED'
// =========================================================================
const NumberCard = ({x, y, tag, num, label, rot = 0, opacity = 1, scale = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <rect x={-98} y={-90} width={196} height={180} rx={7} fill={CREAM} />
    <rect x={-98} y={-90} width={196} height={38} rx={4} fill="#1c2433" />
    <text x={0} y={-64} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={17} fill={GOLD} letterSpacing={2}>{tag}</text>
    <text x={0} y={12} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900}
      fontSize={44} fill={RED}>{num}</text>
    <text x={0} y={58} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={24} fill="#1c2433" letterSpacing={1}>{label}</text>
  </g>
);

const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1574, 1586, 2018, 2032);

  // Intro before sim inset (1578-1660)
  const introOp = fadeWin(frame, 1576, 1594, 1648, 1666);

  // Simulation image inset (~1650-1900) with slow zoom, NO text on it
  const simOp = fadeWin(frame, 1650, 1670, 1882, 1902);
  const simZoom = 1 + interpolate(frame, [1650, 1902], [0, 0.1], clamp);

  // Number cards popping in one by one below the inset
  const c1Op = fadeWin(frame, 1726, 1742, 1894, 1912);
  const c1Sc = interpolate(frame, [1726, 1746], [0.82, 1], clamp);
  const c2Op = fadeWin(frame, 1796, 1812, 1894, 1912);
  const c2Sc = interpolate(frame, [1796, 1816], [0.82, 1], clamp);
  const c3Op = fadeWin(frame, 1844, 1860, 1894, 1912);
  const c3Sc = interpolate(frame, [1844, 1864], [0.82, 1], clamp);

  // Hammer stopping finale (1900-2022)
  const hammerStageOp = interpolate(frame, [1898, 1916], [0, 1], clamp);
  const hammerMotion = interpolate(frame, [1900, 1962], [1, 0], clamp);
  const hammerAngle = Math.sin(frame * 0.52) * 38 * hammerMotion;
  const freezePulse = fadeWin(frame, 1958, 1968, 1995, 2012);
  const stopStampOp = interpolate(frame, [1918, 1936], [0, 1], clamp);
  const stopStampSc = interpolate(frame, [1918, 1938], [1.26, 1], clamp);
  const stopTextOp = interpolate(frame, [1922, 1944], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark uid="s5" />
        <DateStamp line1="SEPTEMBER 1922" line2="THE FINAL COUNT" />

        {/* Background mansion silhouette with flickering lights (dimming once hammering stops) */}
        <g opacity={0.48}>
          <WinchesterMansion x={360} y={915} s={0.92} growth={1} frame={frame} dark={frame > 1964} />
        </g>
        <Mist frame={frame} y={920} opacity={0.22} />

        {/* Intro beat (1578-1655): 'SEPTEMBER 1922' & Sarah silhouette dimming */}
        <g opacity={introOp}>
          <Figure x={360} y={920} s={0.86} subject widow arm={-14} bob={Math.sin(frame * 0.08) * 3}
            opacity={interpolate(frame, [1585, 1650], [0.95, 0.3], clamp)} />
          <BigText y={272} text="SEPTEMBER 1922" size={50} color={GOLD} />
          <StampBox x={360} y={445} text="SEPTEMBER 1922" rot={-6} w={370} h={64} fontSize={32} color={RED} />
        </g>

        {/* Three Evidence/Number cards appearing one by one below the sim inset */}
        <NumberCard x={144} y={762} tag="COUNT 01" num="160" label="ROOMS" rot={-2} opacity={c1Op} scale={c1Sc} />
        <NumberCard x={360} y={754} tag="COUNT 02" num="2,000" label="DOORS" rot={1.2} opacity={c2Op} scale={c2Sc} />
        <NumberCard x={576} y={762} tag="COUNT 03" num="10,000" label="WINDOWS" rot={-1.6} opacity={c3Op} scale={c3Sc} />

        {/* Hammer icon swinging then abruptly stopping + stamp + big text */}
        <g opacity={hammerStageOp}>
          <g transform="translate(360,555)">
            {/* Impact freeze ring when hammer stops */}
            {freezePulse > 0.05 && (
              <circle r={112 + (1 - freezePulse) * 36} fill="none" stroke={RED} strokeWidth={5} opacity={freezePulse} />
            )}
            <circle r={116} fill="#0c1424" stroke="#3c5270" strokeWidth={4} opacity={0.88} />
            {/* Motion lines visible only while still hammering */}
            {hammerMotion > 0.08 && (
              <g opacity={hammerMotion * 0.85} stroke={GOLD} strokeWidth={4.5} strokeLinecap="round">
                <line x1={-66} y1={-56} x2={-92} y2={-78} />
                <line x1={-40} y1={-76} x2={-52} y2={-102} />
                <line x1={-78} y1={-24} x2={-106} y2={-30} />
              </g>
            )}
            {/* Stylized Carpenter Hammer */}
            <g transform={`translate(18,54) rotate(${-24 + hammerAngle})`}>
              {/* Wooden handle */}
              <rect x={-11} y={-118} width={22} height={134} rx={8} fill="#7d5936" stroke="#b3885b" strokeWidth={3} />
              {/* Steel claw head */}
              <path d="M-54,-128 L34,-128 Q62,-128 74,-104 L52,-96 Q44,-110 26,-110 L-54,-110 Z"
                fill="#c2cfde" stroke="#304157" strokeWidth={3.5} />
              <rect x={-64} y={-132} width={20} height={28} rx={3} fill="#dce6f2" stroke="#304157" strokeWidth={3} />
            </g>
            {/* Red diagonal slash once stopped */}
            <line x1={-82} y1={82} x2={82} y2={-82} stroke={RED} strokeWidth={8} strokeLinecap="round"
              opacity={interpolate(frame, [1960, 1974], [0, 0.9], clamp)} />
          </g>

          <StampBox x={360} y={760} text="SEPTEMBER 1922" rot={-6} w={370} h={64} fontSize={32}
            opacity={stopStampOp} scale={stopStampSc} color={RED} />

          <g opacity={stopTextOp}>
            <BigText y={262} text="THE HAMMERING" size={48} color="#f5f7fa" />
            <BigText y={324} text="STOPPED" size={58} color={RED} />
          </g>
        </g>

        <Grain frame={frame} uid="s5" />
      </svg>

      {/* Framed simulation image inset (~1650-1900) with slow zoom, NO label text on it */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 196, opacity: simOp}}>
        <div style={{
          width: 590,
          height: 410,
          overflow: 'hidden',
          borderRadius: 14,
          border: '5px solid #f3ead8',
          boxShadow: '0 14px 36px rgba(0,0,0,0.78)',
        }}>
          <Img
            src={staticFile('winchester-sim.jpg')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 34%',
              transform: `scale(${simZoom})`,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// =========================================================================
// SCENE 6 — CLOSING (2022-2436, overlap 2018-2436)
// Evidence card 'ARCHIVE NOTES' ('NO PROOF OF A MEDIUM' / 'NO PROOF SHE FELT HAUNTED'),
// red widow walks into mansion doorway and door closes,
// final title card last ~90 frames: 'THE HOUSE' / 'THAT NEVER ENDS' + 'THE THIRTEENTH DRAWER'
// =========================================================================
const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2018, 2030], [0, 1], clamp);

  // Part A: Archive Notes evidence card (2024-2228)
  const cardOp = fadeWin(frame, 2026, 2044, 2212, 2232);
  const line1Op = interpolate(frame, [2050, 2068], [0, 1], clamp);
  const line2Op = interpolate(frame, [2110, 2128], [0, 1], clamp);
  const unverifiedOp = interpolate(frame, [2148, 2166], [0, 1], clamp);

  // Part B: Doorway walk & closing door (2216-2436)
  const doorwayOp = interpolate(frame, [2216, 2236], [0, 1], clamp);
  const walkProg = interpolate(frame, [2226, 2314], [0, 1], clamp);
  const sarahX = interpolate(walkProg, [0, 1], [195, 360], clamp);
  const sarahY = interpolate(walkProg, [0, 1], [936, 868], clamp);
  const sarahS = interpolate(walkProg, [0, 1], [0.92, 0.64], clamp);
  const sarahEnterOp = interpolate(frame, [2296, 2318], [1, 0], clamp);
  const walkBob = Math.abs(Math.sin(frame * 0.24)) * -8 * (1 - interpolate(frame, [2300, 2316], [0, 1], clamp));

  // Heavy mansion door swings/closes shut after she steps inside
  const doorOpen = interpolate(frame, [2312, 2346], [1, 0], clamp);
  const questionOp = fadeWin(frame, 2232, 2252, 2330, 2346);
  const stampFade = interpolate(frame, [2332, 2348], [1, 0], clamp);

  // Part C: Final title card (last ~90 frames: 2346-2436)
  const titleIn = interpolate(frame, [2346, 2368], [0, 1], clamp);
  const titleScale = interpolate(frame, [2346, 2372], [1.22, 1], clamp);
  const subIn = interpolate(frame, [2368, 2390], [0, 1], clamp);
  const finalPush = 1 + interpolate(frame, [2346, 2436], [0, 0.04], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark uid="s6" />
        <DateStamp line1="ARCHIVE NOTES" line2="HISTORICAL RECORD" opacity={stampFade} />

        {/* Part A backdrop: mansion silhouette & Sarah holding lantern */}
        <g opacity={1 - doorwayOp * 0.85}>
          <WinchesterMansion x={360} y={895} s={0.86} growth={1} frame={frame} />
          <Figure x={190} y={935} s={0.62} subject widow arm={-24} bob={Math.sin(frame * 0.08) * 3} />
          <Lantern x={232} y={860 + Math.sin(frame * 0.08) * 3} frame={frame} s={0.82} />
        </g>

        {/* Evidence Card: ARCHIVE NOTES */}
        <Evidence
          x={360}
          y={455}
          w={614}
          h={304}
          rot={-1.5}
          opacity={cardOp}
          title="ARCHIVE NOTES"
          lines={[
            {text: 'NO PROOF OF A MEDIUM', size: 27, color: RED, opacity: line1Op},
            {text: 'NO PROOF SHE FELT HAUNTED', size: 24, color: '#1e2736', opacity: line2Op},
            {text: 'NO CONTEMPORARY RECORD', size: 22, color: '#6b6559', opacity: line2Op},
          ]}
          stamp="UNVERIFIED"
          stampOpacity={unverifiedOp}
        />

        {/* Part B & C: Mansion arched doorway, red widow walks inside, door closes */}
        <g opacity={doorwayOp} transform={`translate(360,860) scale(${finalPush}) translate(-360,-860)`}>
          {/* Facade stone/timber wall */}
          <rect x={80} y={528} width={560} height={412} fill="#111a2b" stroke="#3c5473" strokeWidth={4} />
          {/* Victorian gable pediment above doorway */}
          <polygon points="62,532 360,440 658,532" fill="#0b1220" stroke="#4d688a" strokeWidth={4} />
          {/* Flanking fluted columns */}
          <rect x={212} y={556} width={30} height={328} fill="#1a273d" stroke="#4d688a" strokeWidth={3} />
          <rect x={478} y={556} width={30} height={328} fill="#1a273d" stroke="#4d688a" strokeWidth={3} />
          {/* Stone entrance steps */}
          <rect x={182} y={884} width={356} height={24} fill="#1b2638" stroke="#415875" strokeWidth={2.5} />
          <rect x={156} y={908} width={408} height={28} fill="#141d2c" stroke="#364b66" strokeWidth={2.5} />
          <rect x={0} y={936} width={720} height={344} fill="#070c17" />

          {/* Arched doorway interior glow (fades out as door closes) */}
          <path d="M268,884 L268,644 A92,86 0 0 1 452,644 L452,884 Z"
            fill={doorOpen > 0.04 ? '#ffca6b' : '#080e1a'}
            opacity={0.18 + 0.72 * doorOpen}
            stroke="#6a543c" strokeWidth={6} />

          {/* Warm light trapezoid spilling onto steps while open */}
          {doorOpen > 0.04 && (
            <polygon points="274,884 446,884 520,968 200,968" fill="#ffc966" opacity={0.2 * doorOpen} />
          )}

          {/* Fanlight transom window above door */}
          <path d="M276,640 A84,74 0 0 1 444,640 Z"
            fill="#ffb84d" opacity={0.18 + 0.45 * doorOpen} stroke="#4d3d2c" strokeWidth={3} />
          <line x1={360} y1={566} x2={360} y2={640} stroke="#4d3d2c" strokeWidth={3} />
          <line x1={302} y1={594} x2={360} y2={640} stroke="#4d3d2c" strokeWidth={2.5} />
          <line x1={418} y1={594} x2={360} y2={640} stroke="#4d3d2c" strokeWidth={2.5} />

          {/* Red widow figure walking up steps into the open doorway */}
          <Figure x={sarahX} y={sarahY} s={sarahS} subject widow
            arm={Math.sin(frame * 0.24) * 16} bob={walkBob} opacity={sarahEnterOp} />

          {/* Heavy paneled Victorian double-door leaves closing shut */}
          <g>
            {/* Left leaf */}
            <rect x={268} y={644} width={92 * (1 - doorOpen * 0.88)} height={240}
              fill="#2e2016" stroke="#6e533c" strokeWidth={3} />
            {/* Right leaf */}
            <rect x={452 - 92 * (1 - doorOpen * 0.88)} y={644} width={92 * (1 - doorOpen * 0.88)} height={240}
              fill="#281c13" stroke="#6e533c" strokeWidth={3} />
            {/* Brass handles visible as door seals */}
            {doorOpen < 0.25 && (
              <>
                <circle cx={346} cy={778} r={4.5} fill="#d6b065" />
                <circle cx={374} cy={778} r={4.5} fill="#d6b065" />
              </>
            )}
          </g>
        </g>

        <Mist frame={frame} y={945} opacity={0.28} />

        {/* Closing question headline before final title card */}
        <g opacity={questionOp}>
          <BigText y={258} text="HIDING FROM GHOSTS..." size={38} color="#f5f7fa" />
          <BigText y={318} text="OR A LABYRINTH?" size={46} color={GOLD} />
        </g>

        <Grain frame={frame} uid="s6" />
      </svg>

      {/* Final Title Card — last ~90 frames (2346-2436), completely clear of faded-out captions */}
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 158}}>
        <div style={{
          opacity: titleIn,
          transform: `scale(${titleScale})`,
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontWeight: 900,
          textAlign: 'center',
          lineHeight: 1.06,
        }}>
          <div style={{
            fontSize: 76,
            letterSpacing: 2,
            color: GOLD,
            whiteSpace: 'nowrap',
            textShadow: '0 0 34px rgba(255,210,31,0.5), 0 6px 0 rgba(0,0,0,0.88)',
          }}>THE HOUSE</div>
          <div style={{
            fontSize: 56,
            letterSpacing: 1.5,
            color: '#f5f7fa',
            whiteSpace: 'nowrap',
            marginTop: 6,
            textShadow: '0 0 26px rgba(225,29,46,0.45), 0 6px 0 rgba(0,0,0,0.9)',
          }}>THAT NEVER ENDS</div>
        </div>

        <div style={{
          opacity: subIn,
          marginTop: 26,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}>
          <div style={{width: 240, height: 4, backgroundColor: RED, marginBottom: 14}} />
          <div style={{
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 25,
            letterSpacing: 4,
            color: CREAM,
            whiteSpace: 'nowrap',
            textShadow: '0 3px 0 rgba(0,0,0,0.92)',
          }}>THE THIRTEENTH DRAWER</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Exact caption implementation pattern from REFERENSI-Ep15.jsx,
// faded out after frame 2340 so captions never overlap the final title card
const Captions = () => {
  const frame = useCurrentFrame();
  const fadeOut = interpolate(frame, [2340, 2350], [1, 0], clamp);
  if (fadeOut <= 0) return null;
  const t = frame / 30;
  let active = -1;
  PHRASES.forEach(([a, b], i) => {
    if (t >= WORDS[a][1] - 0.04 && t <= WORDS[b - 1][2] + 0.22) active = i;
  });
  if (active < 0) return null;
  const [a, b] = PHRASES[active];
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 108, opacity: fadeOut}}>
      <div style={{
        maxWidth: 660,
        textAlign: 'center',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontWeight: 900,
        fontSize: 47,
        lineHeight: 1.25,
        textTransform: 'uppercase',
      }}>
        {WORDS.slice(a, b).map(([w, s], i) => (
          <span key={i} style={{
            color: t >= s - 0.03 ? GOLD : '#f4f6f9',
            textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000',
            marginRight: 12,
          }}>{w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const ZelvaWinchester = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-winchester.mp3')} />
      {frame < 248 && <Scene1 />}
      {frame >= 228 && frame < 626 && <Scene2 />}
      {frame >= 606 && frame < 1064 && <Scene3 />}
      {frame >= 1044 && frame < 1592 && <Scene4 />}
      {frame >= 1572 && frame < 2036 && <Scene5 />}
      {frame >= 2016 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
