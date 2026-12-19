import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_bennington';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep22 FIVE VANISHED — Bennington Triangle, Vermont 1945-1950 (89s, 2670 frames)
// Night File 2.5D deep parallax. Neon/Hydrogen quota exhausted 19 Dec 2026, scene code by Muse.
// Motif: five red trail-marker ribbons on pine branches, fading one per victim.
const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';
const DEPTH = {FAR: 0.15, MID: 0.45, MAIN_BACK: 0.85, MAIN: 1.0, MAIN_FRONT: 1.15, FG: 1.72, FG_FOG: 1.95};
const smoothGlide = (t) => 0.58 * t + 0.42 * (t * t * (3 - 2 * t));
const makeCam = (frame, f0, f1, x0, x1, y0 = 0, y1 = 0, z0 = 0, z1 = 0) => {
  const t = smoothGlide(interpolate(frame, [f0, f1], [0, 1], clamp));
  return {x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, zoom: z0 + (z1 - z0) * t};
};
const ParallaxLayer = ({cam, depth = 1, ox = 360, oy = 640, opacity = 1, children}) => (
  <g transform={`translate(${ox - (cam.x || 0) * depth},${oy - (cam.y || 0) * depth}) scale(${1 + (cam.zoom || 0) * depth}) translate(${-ox},${-oy})`} opacity={opacity}>{children}</g>
);
const SceneDefs = () => (
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#02040b" /><stop offset="55%" stopColor="#0a1830" /><stop offset="100%" stopColor="#14273f" />
    </linearGradient>
    <linearGradient id="snowG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3a5a82" /><stop offset="45%" stopColor="#2c4a6e" /><stop offset="100%" stopColor="#12263e" />
    </linearGradient>
    <linearGradient id="streamG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2c5f8a" /><stop offset="100%" stopColor="#0d2c47" />
    </linearGradient>
    <linearGradient id="fogG" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#a7c2de" stopOpacity="0" /><stop offset="30%" stopColor="#a7c2de" stopOpacity="0.8" />
      <stop offset="70%" stopColor="#94b2d1" stopOpacity="0.7" /><stop offset="100%" stopColor="#a7c2de" stopOpacity="0" />
    </linearGradient>
    <radialGradient id="vig" cx="50%" cy="46%" r="76%">
      <stop offset="56%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.66" />
    </radialGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#e8f1ff" stopOpacity="0.4" /><stop offset="100%" stopColor="#5d82b0" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="warmPool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffd478" stopOpacity="0.55" /><stop offset="100%" stopColor="#ff9e3d" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="redGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ff5a4d" stopOpacity="0.8" /><stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
    </radialGradient>
    <filter id="fgBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" /></filter>
    <filter id="fogSoft" x="-20%" y="-45%" width="140%" height="190%"><feGaussianBlur stdDeviation="10" /></filter>
  </defs>
);
const Sky = ({cam, frame, moonX = 560, moonY = 170}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.FAR}>
    <rect x={-300} y={-200} width={1320} height={1500} fill="url(#sky)" />
    {Array.from({length: 110}).map((_, i) => (
      <circle key={i} cx={-200 + rnd(i, 1) * 1120} cy={-80 + rnd(i, 2) * 620} r={0.8 + rnd(i, 3) * 1.7}
        fill="#cfe4ff" opacity={0.25 + rnd(i, 4) * 0.65} />
    ))}
    <circle cx={moonX} cy={moonY} r={150} fill="url(#moonHalo)" />
    <circle cx={moonX} cy={moonY} r={46} fill="#eef4ff" />
    <circle cx={moonX - 14} cy={moonY - 8} r={8} fill="#c9d6ea" opacity={0.7} />
    {[0, 1, 2].map((i) => {
      const x = -260 + ((frame * (0.22 + i * 0.09) + i * 420) % 1300);
      return <ellipse key={i} cx={x} cy={150 + i * 95} rx={230} ry={34} fill="#0a1626" opacity={0.55} filter="url(#fogSoft)" />;
    })}
  </ParallaxLayer>
);
// one black pine, snow-dusted tiers; origin at trunk base
const Pine = ({x, y, h = 220, tone = '#06121f', snow = 0.5}) => {
  const w = h * 0.34;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-5} y={-h * 0.16} width={10} height={h * 0.16} fill="#0a0d12" />
      {[0, 1, 2, 3].map((i) => {
        const ty = -h * (0.12 + i * 0.22);
        const tw = w * (1 - i * 0.2);
        return (
          <g key={i}>
            <polygon points={`${-tw},${ty} ${tw},${ty} 0,${ty - h * 0.34}`} fill={tone} />
            <path d={`M${-tw * 0.62},${ty - h * 0.1} Q0,${ty - h * 0.16} ${tw * 0.62},${ty - h * 0.1}`}
              stroke="#cfe2f5" strokeWidth={4} fill="none" opacity={snow} strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
};
// MID layer: Glastenbury ridge + dense pine rows
const Ridge = ({cam, horizonY = 660}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.MID}>
    <path d={`M-300,${horizonY + 130} L60,${horizonY - 190} L300,${horizonY - 90} L520,${horizonY - 230} L780,${horizonY - 80} L1020,${horizonY + 60} L1020,1320 L-300,1320 Z`} fill="#0a1a2e" />
    <path d={`M60,${horizonY - 190} L130,${horizonY - 140} L10,${horizonY - 128} Z M520,${horizonY - 230} L596,${horizonY - 172} L462,${horizonY - 164} Z`} fill="#dbeafe" opacity={0.42} />
    {Array.from({length: 22}).map((_, i) => (
      <Pine key={i} x={-260 + i * 60 + rnd(i, 11) * 26} y={horizonY + 70 + rnd(i, 12) * 60}
        h={150 + rnd(i, 13) * 150} tone="#071526" snow={0.35} />
    ))}
    {Array.from({length: 15}).map((_, i) => (
      <Pine key={`b${i}`} x={-220 + i * 86 + rnd(i, 14) * 30} y={horizonY + 150 + rnd(i, 15) * 50}
        h={210 + rnd(i, 16) * 140} tone="#050f1c" snow={0.45} />
    ))}
  </ParallaxLayer>
);
// snow ground + winding dark trail
const SnowGround = ({y = 780, trail = true}) => (
  <g>
    <path d={`M-300,${y} Q360,${y - 90} 1020,${y + 10} L1020,1320 L-300,1320 Z`} fill="url(#snowG)" />
    {Array.from({length: 13}).map((_, i) => { const x = -120 + i * 95 + rnd(i, 46) * 30; if (x > 320 && x < 570) return null; return <Pine key={i} x={x} y={y + 36 + rnd(i, 47) * 26} h={100 + rnd(i, 48) * 80} tone="#0a1a2e" snow={0.4} />; })}
    <ellipse cx={360} cy={y - 26} rx={560} ry={44} fill="url(#fogG)" opacity={0.55} filter="url(#fogSoft)" />
    {trail && <path d={`M210,1320 Q300,${y + 260} 360,${y + 120} Q420,${y + 20} 470,${y - 40} L540,${y - 40} Q480,${y + 60} 470,${y + 170} Q460,${y + 320} 560,1320 Z`} fill="#22395a" opacity={0.85} />}
    {Array.from({length: 26}).map((_, i) => (
      <ellipse key={i} cx={-160 + rnd(i, 41) * 1040} cy={y + 60 + rnd(i, 42) * 420}
        rx={26 + rnd(i, 43) * 60} ry={7 + rnd(i, 44) * 8} fill="#e8f2fd" opacity={0.07 + rnd(i, 45) * 0.1} />
    ))}
  </g>
);
// red trail-marker ribbon tied to a pine branch; lit 1 = glowing, 0 = faded
const Ribbon = ({x, y, s = 1, frame = 0, phase = 0, lit = 1}) => {
  const sway = Math.sin(frame * 0.05 + phase * 1.9) * 7;
  const flick = 0.8 + 0.2 * Math.sin(frame * 0.14 + phase * 2.3);
  const col = lit > 0.5 ? RED : '#5e2733';
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={0.42 + 0.58 * lit}>
      <polygon points="-86,14 -34,-34 -18,16" fill="#050f1c" /><polygon points="-70,-6 -30,-48 -8,-2" fill="#071526" />
      <path d="M-52,-14 Q-24,-5 6,2" stroke="#050f1c" strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M-50,-13 Q-26,-5 -2,0" stroke="#cfe2f5" strokeWidth={3.5} fill="none" opacity={0.55} strokeLinecap="round" />
      {lit > 0.05 && <circle cx={8} cy={16} r={56} fill="url(#redGlow)" opacity={lit * flick} />}
      <g transform={`rotate(${sway} 4 0)`}>
        <polygon points="4,0 -26,-13 -20,14" fill={col} />
        <polygon points="4,0 34,-11 28,15" fill={col} opacity={0.88} />
        <circle cx={4} cy={1} r={7} fill={col} />
        <path d="M0,6 Q-8,34 -16,52 L-2,50 Q2,30 6,10 Z" fill={col} opacity={0.92} />
        <path d="M9,6 Q16,32 24,46 L12,48 Q8,28 6,10 Z" fill={col} opacity={0.8} />
      </g>
    </g>
  );
};
const RIBBON_POS = [[176, 1064, 1.15], [262, 972, 0.92], [338, 900, 0.74], [414, 848, 0.58], [482, 808, 0.46]];
const RibbonTrail = ({frame, lits}) => (
  <g>{RIBBON_POS.map(([x, y, s], i) => (
    <Ribbon key={i} x={x} y={y} s={s} frame={frame} phase={i} lit={lits[i]} />
  ))}</g>
);
// wooden Long Trail signpost
const Signpost = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={54} ry={10} fill="#000" opacity={0.45} />
    <rect x={-8} y={-238} width={16} height={244} fill="#2a1a0c" />
    <path d="M-8,-238 L8,-238 L0,-258 Z" fill="#e8f2fd" opacity={0.85} />
    <g transform="rotate(-2)">
      <rect x={-16} y={-232} width={196} height={46} fill="#3a2612" stroke="#170d04" strokeWidth={3} />
      <polygon points="180,-232 216,-209 180,-186" fill="#3a2612" stroke="#170d04" strokeWidth={3} />
      <text x={78} y={-200} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={27} fill={CREAM} letterSpacing={2}>LONG TRAIL</text>
    </g>
    <g transform="rotate(1.6)">
      <rect x={-178} y={-172} width={188} height={42} fill="#33200f" stroke="#170d04" strokeWidth={3} />
      <polygon points="-178,-172 -212,-151 -178,-130" fill="#33200f" stroke="#170d04" strokeWidth={3} />
      <text x={-84} y={-143} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={22} fill={CREAM} letterSpacing={1}>GLASTENBURY</text>
    </g>
    <rect x={-34} y={-104} width={68} height={34} fill="#3a2612" stroke="#170d04" strokeWidth={3} />
    <path d="M0,-96 L14,-87 L0,-78 L-14,-87 Z" fill="#e8f2fd" opacity={0.9} />
  </g>
);
// hunting camp cabin, warm windows
const Cabin = ({x, y, s = 1, lit = true}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {lit && <ellipse cx={0} cy={-34} rx={150} ry={86} fill="url(#warmPool)" />}
    <rect x={-86} y={-92} width={172} height={100} fill="#14100b" />
    {[0, 1, 2, 3].map((i) => <rect key={i} x={-86} y={-92 + i * 25} width={172} height={4} fill="#241708" />)}
    <polygon points="-104,-90 0,-158 104,-90" fill="#0c1420" />
    <path d="M-104,-90 L0,-158 L104,-90 L88,-90 L0,-146 L-88,-90 Z" fill="#e8f2fd" opacity={0.8} />
    <rect x={44} y={-150} width={20} height={46} fill="#14100b" />
    <ellipse cx={54} cy={-162} rx={16} ry={10} fill="#a7c2de" opacity={0.35} filter="url(#fogSoft)" />
    <rect x={-58} y={-62} width={34} height={40} fill={lit ? '#ffbe55' : '#1d2f4a'} />
    <rect x={24} y={-62} width={34} height={40} fill={lit ? '#ffd98a' : '#1d2f4a'} />
    <path d="M-41,-62 L-41,-22 M-58,-42 L-24,-42 M41,-62 L41,-22 M24,-42 L58,-42" stroke="#14100b" strokeWidth={4} />
    <rect x={-14} y={-54} width={28} height={62} fill="#060b14" />
  </g>
);
// faceless back-view figures -------------------------------------------------
const Hunter = ({x, y, s = 1, frame = 0, walkPhase = 0, lantern = false, rifle = true, opacity = 1}) => {
  const sw = Math.sin(walkPhase) * 16;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={50} ry={10} fill="#000" opacity={0.5} />
      <g transform={`translate(-15,-92) rotate(${sw})`}><rect x={-10} y={0} width={20} height={92} rx={9} fill="#0a1018" /><rect x={-12} y={84} width={28} height={13} rx={5} fill="#05080f" /></g>
      <g transform={`translate(15,-92) rotate(${-sw})`}><rect x={-10} y={0} width={20} height={92} rx={9} fill="#0d1420" /><rect x={-12} y={84} width={28} height={13} rx={5} fill="#05080f" /></g>
      <path d="M-38,-84 L-30,-168 Q0,-184 30,-168 L38,-84 Q0,-72 -38,-84 Z" fill="#101826" />
      <path d="M-30,-168 Q0,-156 30,-168 L26,-146 Q0,-136 -26,-146 Z" fill="#1a2638" />
      {rifle && (<g transform="rotate(38 0 -140)">
        <rect x={-5} y={-228} width={10} height={150} rx={4} fill="#1c1108" />
        <rect x={-3} y={-252} width={6} height={34} fill="#39465c" />
      </g>)}
      <path d={`M-30,-158 Q-52,-118 ${-48 - sw * 0.4},-84`} stroke="#101826" strokeWidth={17} fill="none" strokeLinecap="round" />
      <path d={`M30,-158 Q54,-122 ${52 + sw * 0.4},-92`} stroke="#101826" strokeWidth={17} fill="none" strokeLinecap="round" />
      <circle cx={0} cy={-196} r={26} fill="#0a0f18" />
      <rect x={-40} y={-214} width={80} height={11} rx={5} fill="#0a0f18" />
      <path d="M-26,-212 Q0,-244 26,-212 Z" fill="#0a0f18" />
      <path d="M-26,-216 Q0,-232 26,-216" stroke="#e8f2fd" strokeWidth={4} fill="none" opacity={0.7} />
      {lantern && (<g>
        <ellipse cx={58} cy={-72} rx={92} ry={92} fill="url(#warmPool)" opacity={0.85 + 0.15 * Math.sin(frame * 0.3)} />
        <rect x={44} y={-98} width={28} height={40} rx={5} fill="#1a1206" stroke="#ffbe55" strokeWidth={3} />
        <circle cx={58} cy={-78} r={9} fill="#ffd98a" />
      </g>)}
    </g>
  );
};
const WomanRed = ({x, y, s = 1, walkPhase = 0, opacity = 1}) => {
  const sw = Math.sin(walkPhase) * 18;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={46} ry={9} fill="#000" opacity={0.5} />
      <g transform={`translate(-14,-88) rotate(${sw})`}><rect x={-9} y={0} width={18} height={86} rx={8} fill="#141c2c" /><rect x={-13} y={80} width={32} height={14} rx={6} fill="#f4f6f9" /></g>
      <g transform={`translate(14,-88) rotate(${-sw})`}><rect x={-9} y={0} width={18} height={86} rx={8} fill="#101826" /><rect x={-13} y={80} width={32} height={14} rx={6} fill="#e8edf4" /></g>
      <path d="M-36,-80 L-30,-164 Q0,-180 30,-164 L36,-80 Q0,-68 -36,-80 Z" fill={RED} />
      <path d="M0,-176 L0,-74" stroke="#8f0f1d" strokeWidth={5} />
      <path d={`M-29,-154 Q-50,-114 ${-46 - sw * 0.4},-82`} stroke={RED} strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d={`M29,-154 Q50,-114 ${46 + sw * 0.4},-82`} stroke="#c41427" strokeWidth={16} fill="none" strokeLinecap="round" />
      <circle cx={0} cy={-192} r={25} fill="#0a0f18" />
      <path d="M-25,-198 Q0,-228 25,-198 L30,-140 Q14,-156 0,-154 Q-16,-156 -30,-140 Z" fill="#05080f" />
    </g>
  );
};
const ManCoat = ({x, y, s = 1, walkPhase = 0, duffel = false, opacity = 1, tilt = 0}) => {
  const sw = Math.sin(walkPhase) * 15;
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={48} ry={10} fill="#000" opacity={0.5} />
      <g transform={`translate(-15,-92) rotate(${sw})`}><rect x={-10} y={0} width={20} height={92} rx={9} fill="#0a1018" /><rect x={-12} y={84} width={28} height={13} rx={5} fill="#05080f" /></g>
      <g transform={`translate(15,-92) rotate(${-sw})`}><rect x={-10} y={0} width={20} height={92} rx={9} fill="#0d1420" /><rect x={-12} y={84} width={28} height={13} rx={5} fill="#05080f" /></g>
      <path d="M-36,-82 L-29,-166 Q0,-182 29,-166 L36,-82 Q0,-70 -36,-82 Z" fill="#16202f" />
      <path d={`M-29,-156 Q-50,-118 ${-46 - sw * 0.4},-86`} stroke="#16202f" strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d={`M29,-156 Q52,-120 ${50 + sw * 0.4},-90`} stroke="#16202f" strokeWidth={16} fill="none" strokeLinecap="round" />
      {duffel && (<g transform={`translate(${56 + sw * 0.4},-66)`}>
        <rect x={-34} y={-20} width={68} height={42} rx={20} fill="#24331f" />
        <path d="M-18,-20 Q0,-38 18,-20" stroke="#24331f" strokeWidth={7} fill="none" />
        <rect x={-34} y={-4} width={68} height={7} fill="#141f10" />
      </g>)}
      <circle cx={0} cy={-194} r={26} fill="#0a0f18" />
      <rect x={-38} y={-212} width={76} height={10} rx={5} fill="#0a0f18" />
      <rect x={-24} y={-240} width={48} height={30} rx={6} fill="#0a0f18" />
    </g>
  );
};
const Boy = ({x, y, s = 1, walkPhase = 0, opacity = 1}) => {
  const sw = Math.sin(walkPhase) * 20;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={4} rx={36} ry={8} fill="#000" opacity={0.5} />
      <g transform={`translate(-11,-62) rotate(${sw})`}><rect x={-8} y={0} width={16} height={62} rx={7} fill="#101826" /><rect x={-10} y={56} width={24} height={11} rx={5} fill="#05080f" /></g>
      <g transform={`translate(11,-62) rotate(${-sw})`}><rect x={-8} y={0} width={16} height={62} rx={7} fill="#0d1420" /><rect x={-10} y={56} width={24} height={11} rx={5} fill="#05080f" /></g>
      <path d="M-30,-56 L-24,-122 Q0,-134 24,-122 L30,-56 Q0,-46 -30,-56 Z" fill="#5b2430" />
      <path d={`M-23,-114 Q-40,-84 ${-37 - sw * 0.35},-60`} stroke="#5b2430" strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={`M23,-114 Q40,-84 ${37 + sw * 0.35},-60`} stroke="#4c1d28" strokeWidth={14} fill="none" strokeLinecap="round" />
      <circle cx={0} cy={-146} r={22} fill="#0a0f18" />
      <path d="M-22,-150 Q0,-176 22,-150 L22,-140 Q0,-152 -22,-140 Z" fill="#05080f" />
      <rect x={-26} y={-158} width={52} height={9} rx={4} fill="#3a2612" />
    </g>
  );
};
const WomanHiker = ({x, y, s = 1, walkPhase = 0, opacity = 1, tilt = 0}) => {
  const sw = Math.sin(walkPhase) * 17;
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={5} rx={45} ry={9} fill="#000" opacity={0.5} />
      <g transform={`translate(-14,-90) rotate(${sw})`}><rect x={-9} y={0} width={18} height={90} rx={8} fill="#101826" /><rect x={-12} y={84} width={29} height={13} rx={5} fill="#05080f" /></g>
      <g transform={`translate(14,-90) rotate(${-sw})`}><rect x={-9} y={0} width={18} height={90} rx={8} fill="#0d1420" /><rect x={-12} y={84} width={29} height={13} rx={5} fill="#05080f" /></g>
      <path d="M-35,-82 L-29,-162 Q0,-178 29,-162 L35,-82 Q0,-70 -35,-82 Z" fill="#274435" />
      <path d={`M-28,-152 Q-50,-112 ${-46 - sw * 0.4},-80`} stroke="#274435" strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d={`M28,-152 Q50,-112 ${46 + sw * 0.4},-80`} stroke="#1f382b" strokeWidth={16} fill="none" strokeLinecap="round" />
      <circle cx={0} cy={-190} r={25} fill="#0a0f18" />
      <circle cx={0} cy={-216} r={12} fill="#05080f" />
      <path d="M-25,-196 Q0,-224 25,-196 L28,-146 Q13,-160 0,-158 Q-15,-160 -28,-146 Z" fill="#05080f" />
    </g>
  );
};
// bloodhound silhouette, nose down
const Bloodhound = ({x, y, s = 1, frame = 0, opacity = 1}) => {
  const sniff = Math.sin(frame * 0.22) * 4;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={0} cy={4} rx={78} ry={9} fill="#000" opacity={0.5} />
      <path d="M-72,-58 Q-92,-92 -104,-84 Q-96,-58 -78,-44 Z" fill="#0a0f18" />
      <path d="M-76,-66 Q0,-92 66,-70 L72,-34 Q0,-18 -70,-32 Z" fill="#0d1420" />
      <rect x={-62} y={-38} width={17} height={40} rx={8} fill="#0a0f18" />
      <rect x={-30} y={-36} width={17} height={38} rx={8} fill="#0d1420" />
      <rect x={34} y={-36} width={17} height={38} rx={8} fill="#0a0f18" />
      <rect x={58} y={-38} width={17} height={40} rx={8} fill="#0d1420" />
      <g transform={`translate(66,${-62 + sniff}) rotate(24)`}>
        <ellipse cx={26} cy={0} rx={34} ry={22} fill="#0d1420" />
        <path d="M6,-14 Q-12,26 2,52 Q20,30 22,-8 Z" fill="#070d18" />
        <ellipse cx={56} cy={8} rx={15} ry={11} fill="#070d18" />
      </g>
    </g>
  );
};
// 1940s bus, side profile; one window glows over an empty seat
const Bus = ({x, y, s = 1, emptyGlow = 1, frame = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx={0} cy={10} rx={300} ry={16} fill="#000" opacity={0.55} />
    <ellipse cx={-40} cy={-110} rx={330} ry={150} fill="url(#warmPool)" opacity={0.5} />
    <path d="M-290,0 L-290,-190 Q-290,-232 -240,-236 L196,-236 Q272,-232 292,-168 L300,-40 Q300,0 258,0 Z" fill="#101c2e" />
    <path d="M-290,-64 L300,-64 L300,-34 L-290,-34 Z" fill="#1d2f4a" />
    <path d="M-290,-234 Q0,-246 220,-238 L196,-234 L-240,-234 Z" fill="#e8f2fd" opacity={0.5} />
    {Array.from({length: 7}).map((_, i) => {
      const wx = -252 + i * 72;
      const isEmpty = i === 3;
      return (
        <g key={i}>
          <rect x={wx} y={-214} width={56} height={66} rx={8}
            fill={isEmpty ? '#ffd98a' : '#31445f'} opacity={isEmpty ? 0.55 + 0.45 * emptyGlow : 0.9} />
          {isEmpty
            ? <path d={`M${wx + 14},-148 L${wx + 14},-184 Q${wx + 28},-194 ${wx + 42},-184 L${wx + 42},-148 Z`} fill="#7a5410" opacity={0.85} />
            : <circle cx={wx + 28} cy={-176} r={15} fill="#0a0f18" opacity={0.85} />}
        </g>
      );
    })}
    <path d="M238,-214 L282,-160 L282,-148 L238,-148 Z" fill="#31445f" />
    <rect x={238} y={-140} width={46} height={140} fill="#0a1420" stroke="#31445f" strokeWidth={3} />
    <circle cx={-196} cy={0} r={42} fill="#05080f" /><circle cx={-196} cy={0} r={18} fill="#39465c" />
    <circle cx={196} cy={0} r={42} fill="#05080f" /><circle cx={196} cy={0} r={18} fill="#39465c" />
    <circle cx={296} cy={-52} r={13} fill="#ffd98a" opacity={0.85 + 0.15 * Math.sin(frame * 0.3)} />
    <path d="M308,-52 L470,-16 L470,26 L308,-30 Z" fill="url(#warmPool)" opacity={0.55} />
    <text x={-120} y={-96} fontFamily={MONO} fontWeight="bold" fontSize={30} fill={CREAM} letterSpacing={4}>BENNINGTON</text>
  </g>
);
// 1950 pickup truck, side profile
const Truck = ({x, y, s = 1, frame = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx={0} cy={10} rx={250} ry={15} fill="#000" opacity={0.55} />
    <ellipse cx={120} cy={-70} rx={240} ry={110} fill="url(#warmPool)" opacity={0.45} />
    <path d="M-240,0 L-240,-96 L-60,-96 L-44,-168 Q-40,-188 -14,-188 L84,-188 Q108,-188 124,-162 L168,-104 L226,-96 Q248,-92 248,-62 L248,0 Z" fill="#1d2f47" />
    <path d="M-240,-96 L-60,-96 L-60,-70 L-240,-70 Z" fill="#16283f" />
    <path d="M-26,-172 L36,-172 L36,-116 L-34,-116 Z" fill="#d9b878" opacity={0.75} />
    <path d="M52,-176 L84,-176 Q100,-176 112,-156 L136,-112 L52,-112 Z" fill="#31445f" />
    <path d="M-44,-188 L84,-188 L84,-178 L-40,-178 Z" fill="#e8f2fd" opacity={0.8} />
    <circle cx={-160} cy={0} r={40} fill="#05080f" /><circle cx={-160} cy={0} r={17} fill="#39465c" />
    <circle cx={158} cy={0} r={40} fill="#05080f" /><circle cx={158} cy={0} r={17} fill="#39465c" />
    <circle cx={244} cy={-58} r={12} fill="#ffd98a" opacity={0.85 + 0.15 * Math.sin(frame * 0.3)} />
    <path d="M256,-58 L400,-26 L400,18 L256,-38 Z" fill="url(#warmPool)" opacity={0.5} />
  </g>
);
const SnowMotes = ({frame, count = 64}) => (
  <g>
    {Array.from({length: count}).map((_, i) => {
      const speed = 0.9 + rnd(i, 5) * 1.9;
      const x = (rnd(i, 6) * 760 + Math.sin((frame + i * 13) * 0.02) * 16 + 760) % 760 - 20;
      const y = ((rnd(i, 7) * 1280 + frame * speed) % 1330) - 30;
      return <circle key={i} cx={x} cy={y} r={1.4 + rnd(i, 8) * 2.8} fill="#ffffff"
        opacity={0.3 + rnd(i, 9) * 0.55} />;
    })}
  </g>
);
const FogFront = ({cam, frame, y = 820}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
    {[0, 1].map((i) => {
      const x = 360 + Math.sin((frame + i * 260) * 0.006) * 190;
      return <ellipse key={i} cx={x} cy={y + i * 150} rx={520} ry={52} fill="url(#fogG)" opacity={0.42} filter="url(#fogSoft)" />;
    })}
  </ParallaxLayer>
);
const Foreground = ({cam}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.FG}>
    <g filter="url(#fgBlur)" opacity={0.94}>
      <path d="M-70,1320 L-70,640 Q60,780 30,1320 Z" fill="#03070d" />
      <path d="M790,1320 L790,610 Q660,760 695,1320 Z" fill="#03070d" />
      <g stroke="#03070d" strokeWidth={13} strokeLinecap="round" fill="none">
        <path d="M-30,700 Q120,630 205,500" /><path d="M750,660 Q610,600 535,475" />
        <path d="M20,1320 Q55,1110 5,960" /><path d="M705,1320 Q670,1080 720,940" />
      </g>
      <polygon points="-40,640 130,600 -10,470" fill="#03070d" />
      <polygon points="760,600 590,565 730,435" fill="#03070d" />
      <ellipse cx={40} cy={1300} rx={230} ry={70} fill="#0a1626" />
      <ellipse cx={690} cy={1306} rx={240} ry={76} fill="#0a1626" />
    </g>
  </ParallaxLayer>
);
const Stamp = ({x = 360, y = 300, text, width = 580, fontSize = 32, opacity = 1, scale = 1, rot = -2.2}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <rect x={-width / 2} y={-36} width={width} height={72} fill="none" stroke={RED} strokeWidth={4} />
    <text x={0} y={12} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={fontSize} fill={RED} letterSpacing={2}>{text}</text>
  </g>
);
const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fill={CREAM}>
    <text x={54} y={96} fontSize={27} letterSpacing={3}>{line1}</text>
    <text x={54} y={134} fontSize={22} letterSpacing={3} opacity={0.8}>{line2}</text>
    <rect x={54} y={150} width={120} height={4} fill={RED} />
  </g>
);
const BigText = ({y, text, size = 42, color = '#f5f7fa', opacity = 1, x = 360}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={size}
    fill={color} opacity={opacity} letterSpacing={2}>{text}</text>
);
const NameCard = ({y = 238, text, opacity = 1, width = 420}) => (
  <g opacity={opacity}>
    <rect x={360 - width / 2} y={y - 32} width={width} height={64} fill="#0d1c33" opacity={0.92} stroke="#8fa9c9" strokeWidth={2} />
    <text x={360} y={y + 10} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={28} fill={CREAM} letterSpacing={2}>{text}</text>
  </g>
);
const Grain = ({frame}) => (
  <g opacity={0.5}>
    {Array.from({length: 36}).map((_, i) => (
      <circle key={i} cx={rnd(i + Math.floor(frame / 3) * 37, 21) * 720} cy={rnd(i + Math.floor(frame / 3) * 37, 22) * 1280}
        r={1.1} fill="#fff" opacity={0.12} />
    ))}
  </g>
);
const Stream = ({y = 960, bright = 0}) => (
  <g>
    <path d={`M-300,${y} Q180,${y - 70} 420,${y + 30} T1020,${y - 30} L1020,1320 L-300,1320 Z`} fill="url(#streamG)" opacity={0.92} />
    {Array.from({length: 22}).map((_, i) => (
      <path key={i} d={`M${-160 + rnd(i, 41) * 980},${y + 40 + rnd(i, 42) * 300} q46,-10 92,0`}
        stroke="#bcd8f5" strokeWidth={3} fill="none" opacity={0.22 + rnd(i, 43) * 0.3 + bright * 0.25} strokeLinecap="round" />
    ))}
    <ellipse cx={520} cy={y + 110} rx={170} ry={26} fill="#dbeafe" opacity={0.2 + bright * 0.3} filter="url(#fogSoft)" />
    {[120, 300, 560].map((x, i) => (
      <ellipse key={i} cx={x} cy={y + 26 + i * 34} rx={54} ry={15} fill="#e8f2fd" opacity={0.55 - bright * 0.3} />
    ))}
  </g>
);
const FrameShell = ({cam, frame, children, moonX, moonY, horizonY, fogY = 820}) => (
  <AbsoluteFill>
    <svg width={720} height={1280} viewBox="0 0 720 1280">
      <SceneDefs />
      <Sky cam={cam} frame={frame} moonX={moonX} moonY={moonY} />
      <Ridge cam={cam} horizonY={horizonY} />
      {children}
      <Foreground cam={cam} />
      <FogFront cam={cam} frame={frame} y={fogY} />
      <SnowMotes frame={frame} />
      <rect x={0} y={0} width={720} height={1280} fill="url(#vig)" />
      <Grain frame={frame} />
    </svg>
  </AbsoluteFill>
);

// BEAT 1 HOOK 0-260
const Scene1 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 0, 260, -46, 30, 18, -14, 0, 0.07);
  const op = fadeWin(frame, 0, 14, 244, 264);
  const stampOp = interpolate(frame, [118, 144], [0, 1], clamp);
  const lits = RIBBON_POS.map((_, i) => interpolate(frame, [36 + i * 34, 68 + i * 34], [0, 1], clamp));
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={566} moonY={168} horizonY={620}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <SnowGround y={760} />
          <Pine x={96} y={1120} h={430} tone="#04101d" snow={0.55} />
          <Pine x={648} y={1080} h={390} tone="#04101d" snow={0.55} />
          <Signpost x={486} y={1006} s={0.88} />
          <RibbonTrail frame={frame} lits={lits} />
        </ParallaxLayer>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <DateStamp line1="VERMONT" line2="1945-1950" opacity={interpolate(frame, [10, 40], [0, 1], clamp)} />
          <Stamp y={356} text="FIVE VANISHED" width={520} fontSize={52} opacity={stampOp}
            scale={interpolate(frame, [118, 144], [1.35, 1], clamp)} />
          <BigText y={452} text="ONE MOUNTAIN. FIVE PEOPLE." size={27} color={CREAM}
            opacity={interpolate(frame, [176, 208], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 2 MIDDIE RIVERS 260-770
const Scene2 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 260, 770, 52, -42, -10, 16, 0.02, 0.09);
  const op = fadeWin(frame, 250, 272, 754, 774);
  const walk = interpolate(frame, [300, 620], [0, 1], clamp);
  const hx = 196 + walk * 218;
  const hy = 1030 - walk * 96 + Math.abs(Math.sin(frame * 0.14)) * 5;
  const hunterOp = interpolate(frame, [566, 656], [1, 0], clamp);
  const clothOp = interpolate(frame, [656, 716], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={612} moonY={140} horizonY={600} fogY={780}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <SnowGround y={740} />
          <Cabin x={566} y={856} s={1.08} />
          <Pine x={84} y={1080} h={400} tone="#04101d" snow={0.55} />
          <Pine x={676} y={980} h={300} tone="#04101d" snow={0.5} />
          {/* four distant hunters behind */}
          {[[128, 968, 0.62], [196, 946, 0.56], [262, 962, 0.6], [92, 1010, 0.7]].map(([x, y, s], i) => (
            <Hunter key={i} x={x + walk * 60} y={y - walk * 26} s={s} frame={frame}
              walkPhase={frame * 0.14 + i * 1.7} lantern={i === 1} opacity={0.88} />
          ))}
          {/* footprints ahead of the party, then only his */}
          {Array.from({length: 14}).map((_, i) => {
            const t = i / 13;
            if (t > walk) return null;
            return <ellipse key={i} cx={216 + t * 218 + (i % 2 ? 14 : -14)} cy={1046 - t * 96}
              rx={9} ry={15} fill="#22395a" opacity={0.75} transform={`rotate(18 ${216 + t * 218} ${1046 - t * 96})`} />;
          })}
          <Hunter x={hx} y={hy} s={1.12} frame={frame} walkPhase={frame * 0.14} lantern opacity={hunterOp} />
          {/* fog swallowing him */}
          <ellipse cx={hx + 40} cy={hy - 110} rx={190} ry={120} fill="url(#fogG)" filter="url(#fogSoft)"
            opacity={interpolate(frame, [540, 660], [0.15, 0.85], clamp)} />
          {/* spring: white handkerchief on a branch */}
          <g opacity={clothOp}>
            <ellipse cx={392} cy={880} rx={300} ry={210} fill="url(#warmPool)" opacity={0.8} />
            <path d="M238,952 Q360,884 520,906" stroke="#14100b" strokeWidth={15} fill="none" strokeLinecap="round" />
            <g transform={`translate(392,902) rotate(${Math.sin(frame * 0.06) * 6})`}>
              <path d="M-46,-8 Q0,-26 46,-6 L34,74 Q0,56 -34,76 Z" fill="#f4f6f9" />
              <path d="M-46,-8 Q0,10 46,-6" stroke="#c9d6ea" strokeWidth={4} fill="none" />
              <path d="M-20,66 L-8,30 M16,64 L8,28" stroke="#c9d6ea" strokeWidth={3} fill="none" />
            </g>
            <BigText y={1046} text="FOUND THE FOLLOWING SPRING" size={27} color={CREAM} />
          </g>
          <Ribbon x={104} y={786} s={0.8} frame={frame} phase={0}
            lit={interpolate(frame, [600, 690], [1, 0.12], clamp)} />
          <NameCard y={244} text="MIDDIE RIVERS · 74" opacity={interpolate(frame, [306, 346], [0, 1], clamp)} />
          <Stamp y={356} text="HE KNEW EVERY TRAIL" width={576} fontSize={35}
            opacity={fadeWin(frame, 440, 468, 612, 642)}
            scale={interpolate(frame, [440, 468], [1.35, 1], clamp)} />
          <DateStamp line1="GLASTENBURY MOUNTAIN" line2="NOVEMBER 1945" opacity={interpolate(frame, [276, 310], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 3 PAULA WELDEN 770-1560
const Scene3 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 770, 1560, -58, 48, 22, -20, 0, 0.08);
  const op = fadeWin(frame, 760, 782, 1544, 1564);
  const walk = interpolate(frame, [810, 1120], [0, 1], clamp);
  const px = 288 + walk * 128;
  const py = 1064 - walk * 196 + Math.abs(Math.sin(frame * 0.17)) * 5;
  const paulaOp = interpolate(frame, [1020, 1130], [1, 0], clamp);
  const insetOp = fadeWin(frame, 1006, 1040, 1256, 1290);
  const insetScale = interpolate(frame, [1006, 1290], [1, 1.09], clamp);
  const badgeOp = fadeWin(frame, 1360, 1406, 1506, 1540);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={580} moonY={150} horizonY={580} fogY={800}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <SnowGround y={720} />
          <Pine x={86} y={1100} h={440} tone="#04101d" snow={0.55} />
          <Pine x={652} y={1060} h={410} tone="#04101d" snow={0.55} />
          <Signpost x={232} y={1010} s={1.0} />
          {/* sneaker footprints ending abruptly */}
          {Array.from({length: 13}).map((_, i) => {
            const t = i / 12;
            const show = interpolate(frame, [1180 + i * 8, 1210 + i * 8], [0, 1], clamp);
            return <ellipse key={i} cx={312 + t * 118 + (i % 2 ? 15 : -15)} cy={1080 - t * 196}
              rx={10} ry={17} fill="#22395a" opacity={0.8 * show}
              transform={`rotate(14 ${312 + t * 118} ${1080 - t * 196})`} />;
          })}
          <circle cx={430} cy={884} r={64} fill="none" stroke={RED} strokeWidth={5}
            opacity={interpolate(frame, [1296, 1330], [0, 0.9], clamp)} />
          <WomanRed x={px} y={py} s={1.18 - walk * 0.38} walkPhase={frame * 0.17} opacity={paulaOp} />
          <ellipse cx={px + 30} cy={py - 120} rx={200} ry={130} fill="url(#fogG)" filter="url(#fogSoft)"
            opacity={interpolate(frame, [960, 1140], [0.1, 0.85], clamp)} />
          {/* search party lanterns sweeping */}
          <g opacity={fadeWin(frame, 1150, 1200, 1480, 1520)}>
            {[[118, 1010, 0.72, 0], [606, 990, 0.68, 2.1], [360, 930, 0.5, 4.2]].map(([x, y, s, ph], i) => {
              const sweep = Math.sin((frame + ph * 60) * 0.03) * 66;
              return (
                <g key={i}>
                  <ellipse cx={x + sweep} cy={y - 90} rx={150} ry={110} fill="url(#warmPool)" opacity={0.75} />
                  <Hunter x={x} y={y} s={s} frame={frame} walkPhase={frame * 0.1 + ph} rifle={false} lantern />
                </g>
              );
            })}
            <BigText y={700} text="HUNDREDS SEARCHED. THE FBI JOINED." size={26} color={CREAM}
              opacity={fadeWin(frame, 1210, 1250, 1420, 1460)} />
          </g>
          {/* Vermont State Police badge card */}
          <g opacity={badgeOp} transform="translate(360,612) rotate(-1.6)">
            <rect x={-232} y={-128} width={464} height={256} fill="#e9dfc9" />
            <rect x={-232} y={-128} width={464} height={52} fill="#16263f" />
            <text x={0} y={-92} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={25} fill={CREAM} letterSpacing={2}>VERMONT STATE POLICE</text>
            <polygon points="0,-58 17,-24 54,-20 26,4 35,40 0,20 -35,40 -26,4 -54,-20 -17,-24"
              fill="#c9a24d" stroke="#8a6b32" strokeWidth={4} transform="translate(0,8)" />
            <text x={0} y={102} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={30} fill="#2a2118">CREATED · 1947</text>
          </g>
          <Ribbon x={602} y={826} s={0.78} frame={frame} phase={1}
            lit={interpolate(frame, [1120, 1230], [1, 0.12], clamp)} />
          <NameCard y={244} text="PAULA WELDEN · 18" opacity={interpolate(frame, [806, 846], [0, 1], clamp)} />
          <Stamp y={356} text="RED JACKET. SNEAKERS." width={560} fontSize={35}
            opacity={fadeWin(frame, 866, 894, 972, 1000)}
            scale={interpolate(frame, [866, 894], [1.35, 1], clamp)} />
          <Stamp y={356} text="NEVER FOUND" width={440} fontSize={40}
            opacity={fadeWin(frame, 1306, 1334, 1466, 1496)}
            scale={interpolate(frame, [1306, 1334], [1.35, 1], clamp)} />
          <DateStamp line1="THE LONG TRAIL" line2="DECEMBER 1946" opacity={interpolate(frame, [786, 820], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
      <AbsoluteFill style={{opacity: insetOp, alignItems: 'center', paddingTop: 336}}>
        <div style={{transform: `rotate(-1.6deg) scale(${insetScale})`, background: '#e9dfc9', padding: 12, boxShadow: '0 18px 44px rgba(0,0,0,0.6)'}}>
          <Img src={staticFile('bennington-sim.jpg')} style={{width: 360, height: 360, objectFit: 'cover', display: 'block'}} />
          <div style={{fontFamily: MONO, fontSize: 21, letterSpacing: 3, color: '#2a2118', textAlign: 'center', paddingTop: 9}}>THE LONG TRAIL · 1946</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
// BEAT 4 JAMES TEDFORD 1560-1910
const Scene4 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 1560, 1910, 34, -30, -16, 18, 0.03, 0.1);
  const op = fadeWin(frame, 1550, 1572, 1894, 1914);
  const board = interpolate(frame, [1596, 1710], [0, 1], clamp);
  const manOp = interpolate(frame, [1686, 1746], [1, 0], clamp);
  const busX = 352 + interpolate(frame, [1746, 1890], [0, 56], clamp);
  const flip = interpolate(frame, [1786, 1846], [0, 1], clamp);
  const flipScale = Math.abs(1 - flip * 2);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={612} moonY={146} horizonY={640} fogY={900}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <SnowGround y={800} trail={false} />
          {/* night road */}
          <path d="M-300,1010 L1020,940 L1020,1180 L-300,1260 Z" fill="#0c1420" />
          {Array.from({length: 9}).map((_, i) => (
            <rect key={i} x={-220 + i * 150} y={1096 - i * 7} width={76} height={11} fill="#c9d6ea" opacity={0.5} transform={`rotate(-3 ${-220 + i * 150} ${1096 - i * 7})`} />
          ))}
          <Pine x={70} y={980} h={360} tone="#04101d" snow={0.5} />
          <Pine x={668} y={940} h={320} tone="#04101d" snow={0.5} />
          <Bus x={busX} y={1046} s={1.02} frame={frame}
            emptyGlow={interpolate(frame, [1746, 1830], [0.25, 1], clamp)} />
          <ManCoat x={96 + board * 470} y={1136 - board * 40} s={1.08}
            walkPhase={frame * 0.15} duffel opacity={manOp} />
          {/* calendar pages */}
          <g transform="translate(360,548)" opacity={interpolate(frame, [1606, 1650], [0, 1], clamp)}>
            <g transform={`scale(${Math.max(flipScale, 0.04)},1)`}>
              <rect x={-196} y={-140} width={392} height={280} fill="#e9dfc9" />
              <rect x={-196} y={-140} width={392} height={58} fill={RED} />
              {flip < 0.5 ? (
                <g>
                  <text x={0} y={-100} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={30} fill="#fff" letterSpacing={4}>DECEMBER 1949</text>
                  <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={96} fill="#2a2118">DEC 1</text>
                  <text x={0} y={108} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#2a2118">BOARDED THE BUS HOME</text>
                </g>
              ) : (
                <g>
                  <text x={0} y={-100} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={30} fill="#fff" letterSpacing={4}>ONE WEEK LATER</text>
                  <text x={0} y={52} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={80} fill="#2a2118">DEC 8</text>
                  <text x={0} y={108} textAnchor="middle" fontFamily={MONO} fontSize={24} fill={RED}>REPORTED MISSING</text>
                </g>
              )}
            </g>
          </g>
          <Ribbon x={104} y={748} s={0.74} frame={frame} phase={2}
            lit={interpolate(frame, [1760, 1860], [1, 0.12], clamp)} />
          <NameCard y={244} text="JAMES TEDFORD · 68" opacity={interpolate(frame, [1586, 1626], [0, 1], clamp)} />
          <Stamp y={344} text="HE NEVER ARRIVED" width={500} fontSize={37}
            opacity={interpolate(frame, [1836, 1864], [0, 1], clamp)}
            scale={interpolate(frame, [1836, 1864], [1.35, 1], clamp)} />
          <DateStamp line1="THE BUS TO BENNINGTON" line2="DECEMBER 1 · 1949" opacity={interpolate(frame, [1576, 1610], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 5 PAUL JEPSON + FRIEDA LANGER 1910-2400
const Scene5 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 1910, 2400, -40, 36, 14, -12, 0, 0.06);
  const op = fadeWin(frame, 1900, 1922, 2384, 2404);
  const jepsonOp = fadeWin(frame, 1922, 1952, 2166, 2216);
  const boyWalk = interpolate(frame, [1960, 2120], [0, 1], clamp);
  const boyOp = interpolate(frame, [2076, 2176], [1, 0], clamp);
  const langerOp = interpolate(frame, [2186, 2226], [0, 1], clamp);
  const slip = frame > 2246 && frame < 2306 ? Math.sin((frame - 2246) / 60 * Math.PI) * 13 : 0;
  const langerWalk = interpolate(frame, [2296, 2386], [0, 1], clamp);
  const langerFade = interpolate(frame, [2336, 2400], [1, 0.25], clamp);
  const thaw = interpolate(frame, [2346, 2400], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={600} moonY={140} horizonY={600} fogY={840}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <SnowGround y={740} />
          <Pine x={84} y={1080} h={420} tone="#04101d" snow={0.55} />
          <Pine x={656} y={1040} h={400} tone="#04101d" snow={0.55} />
          {/* JEPSON */}
          <g opacity={jepsonOp}>
            <Truck x={296} y={1004} s={1.0} frame={frame} />
            <Boy x={520 + boyWalk * 108} y={1064 - boyWalk * 92} s={1.05 - boyWalk * 0.3}
              walkPhase={frame * 0.18} opacity={boyOp} />
            <ellipse cx={600} cy={930} rx={210} ry={140} fill="url(#fogG)" filter="url(#fogSoft)"
              opacity={interpolate(frame, [2026, 2156], [0.1, 0.85], clamp)} />
            {/* bloodhound losing the scent at the crossroads */}
            <g opacity={interpolate(frame, [2056, 2106], [0, 1], clamp)}>
              <path d="M120,1160 L640,1086 M300,1200 L520,1040" stroke="#22395a" strokeWidth={34} opacity={0.7} strokeLinecap="round" />
              {Array.from({length: 8}).map((_, i) => (
                <circle key={i} cx={452 + i * 26} cy={1096 - i * 9} r={6 - i * 0.5} fill={RED}
                  opacity={0.85 - i * 0.11} />
              ))}
              <Bloodhound x={356} y={1112} s={0.95} frame={frame} />
              <BigText y={700} text="THE DOGS LOST HIS SCENT" size={27} color={CREAM}
                opacity={fadeWin(frame, 2086, 2126, 2146, 2176)} />
            </g>
            <NameCard y={244} text="PAUL JEPSON · 8" opacity={interpolate(frame, [1936, 1976], [0, 1], clamp)} />
            <DateStamp line1="HIS MOTHER'S TRUCK" line2="OCTOBER 1950" opacity={interpolate(frame, [1926, 1960], [0, 1], clamp)} />
          </g>
          {/* LANGER */}
          <g opacity={langerOp}>
            <Stream y={980} bright={thaw} />
            <Cabin x={584} y={846} s={0.94} />
            <WomanHiker x={300 + langerWalk * 176} y={1046 - langerWalk * 118} s={1.1 - langerWalk * 0.26}
              walkPhase={frame * 0.16} tilt={slip} opacity={langerFade} />
            <ellipse cx={470} cy={930} rx={220} ry={140} fill="url(#fogG)" filter="url(#fogSoft)"
              opacity={interpolate(frame, [2306, 2396], [0.12, 0.85], clamp)} />
            <g opacity={thaw}>
              <ellipse cx={360} cy={1076} rx={330} ry={190} fill="url(#warmPool)" opacity={0.75} />
              <BigText y={700} text="FOUND THE NEXT SPRING" size={28} color={CREAM} />
            </g>
            <NameCard y={244} text="FRIEDA LANGER · 53" opacity={interpolate(frame, [2216, 2256], [0, 1], clamp)} />
          </g>
          <Ribbon x={150} y={836} s={0.76} frame={frame} phase={3}
            lit={interpolate(frame, [2086, 2176], [1, 0.12], clamp)} />
          <Ribbon x={584} y={820} s={0.7} frame={frame} phase={4}
            lit={interpolate(frame, [2316, 2396], [1, 0.3], clamp)} />
          <Stamp y={356} text="SIXTEEN DAYS APART" width={556} fontSize={36}
            opacity={fadeWin(frame, 2226, 2254, 2336, 2366)}
            scale={interpolate(frame, [2226, 2254], [1.35, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 6 CLOSING 2400-2670
const Scene6 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 2400, 2670, 30, -24, -8, 20, 0.04, 0.12);
  const op = interpolate(frame, [2390, 2414], [0, 1], clamp);
  const titleOp = interpolate(frame, [2496, 2534], [0, 1], clamp);
  const lits = [0.22, 0.22, 0.22, 0.22, 0.68];
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={360} moonY={196} horizonY={620} fogY={780}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <SnowGround y={760} />
          <Pine x={92} y={1100} h={440} tone="#04101d" snow={0.55} />
          <Pine x={646} y={1070} h={420} tone="#04101d" snow={0.55} />
          <Signpost x={476} y={1052} s={0.88} />
          <RibbonTrail frame={frame} lits={lits} />
          <ellipse cx={360} cy={900} rx={420} ry={130} fill="url(#fogG)" filter="url(#fogSoft)" opacity={0.6} />
          {['COINCIDENCE?', 'OR SOMETHING IN', 'THOSE WOODS?'].map((q, i) => (
            <g key={q} opacity={fadeWin(frame, 2426 + i * 26, 2452 + i * 26, 2490, 2516)}>
              <rect x={52 + i * 212} y={470} width={200} height={64} fill="#0d1c33" opacity={0.9} stroke="#8fa9c9" strokeWidth={2} />
              <text x={152 + i * 212} y={512} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={23} fill={CREAM}>{q}</text>
            </g>
          ))}
          <g opacity={titleOp}>
            <rect x={56} y={318} width={608} height={196} fill="#04070f" opacity={0.74} />
            <text x={360} y={402} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={56} fill={CREAM} letterSpacing={3}>FIVE</text>
            <text x={360} y={470} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={56} fill={CREAM} letterSpacing={3}>VANISHED</text>
            <rect x={250} y={490} width={220} height={5} fill={RED} />
          </g>
          <BigText y={574} text="FOUR WERE NEVER FOUND." size={30} color={CREAM}
            opacity={interpolate(frame, [2566, 2600], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
const Captions = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  let active = -1;
  PHRASES.forEach(([a, b], i) => {
    if (t >= WORDS[a][1] - 0.04 && t <= WORDS[b - 1][2] + 0.22) active = i;
  });
  if (active < 0) return null;
  const [a, b] = PHRASES[active];
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 108}}>
      <div style={{maxWidth: 660, textAlign: 'center', display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
        fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 900, fontSize: 47, lineHeight: 1.25, textTransform: 'uppercase'}}>
        {WORDS.slice(a, b).map(([w, s], i) => (
          <span key={i} style={{color: t >= s - 0.03 ? GOLD : '#f4f6f9',
            textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000', marginRight: 12}}>{w}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
export const ZelvaBennington = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-bennington.mp3')} />
      {frame < 265 && <Scene1 />}
      {frame >= 250 && frame < 775 && <Scene2 />}
      {frame >= 760 && frame < 1565 && <Scene3 />}
      {frame >= 1550 && frame < 1915 && <Scene4 />}
      {frame >= 1900 && frame < 2405 && <Scene5 />}
      {frame >= 2390 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
