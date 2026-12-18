import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_cottingley';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep21 THE FAIRY PHOTOS — Cottingley Fairies 1917-1983 (84s, 2520 frames)
// Night File 2.5D deep parallax. Neon/Hydrogen quota exhausted 18 Dec 2026, scene code by Muse.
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
      <stop offset="0%" stopColor="#02040b" /><stop offset="55%" stopColor="#0a1830" /><stop offset="100%" stopColor="#17351f" />
    </linearGradient>
    <linearGradient id="groundG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1d3a28" /><stop offset="50%" stopColor="#12271a" /><stop offset="100%" stopColor="#07130c" />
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
    <radialGradient id="fairyGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.85" /><stop offset="100%" stopColor="#ffb84d" stopOpacity="0" />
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
      return <ellipse key={i} cx={x} cy={150 + i * 95} rx={230} ry={34} fill="#10241a" opacity={0.55} filter="url(#fogSoft)" />;
    })}
  </ParallaxLayer>
);
const Cottage = ({x, y, s = 1, lit = true}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-70} y={-80} width={140} height={90} fill="#101c2e" />
    <polygon points="-88,-78 0,-140 88,-78" fill="#1c2f22" />
    <rect x={38} y={-132} width={18} height={42} fill="#101c2e" />
    <rect x={-46} y={-52} width={30} height={36} fill={lit ? '#ffbe55' : '#1d2f4a'} />
    <rect x={16} y={-52} width={30} height={36} fill={lit ? '#ffd98a' : '#1d2f4a'} />
    <rect x={-12} y={-44} width={24} height={54} fill="#060b14" />
    {lit && <ellipse cx={0} cy={-30} rx={120} ry={70} fill="url(#warmPool)" />}
  </g>
);
const Trees = ({cam, horizonY = 700}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.MID}>
    <path d={`M-300,${horizonY + 60} Q120,${horizonY - 90} 380,${horizonY - 20} T1020,${horizonY + 30} L1020,1320 L-300,1320 Z`} fill="#0c2013" />
    <Cottage x={150} y={horizonY - 6} s={0.85} />
    <Cottage x={640} y={horizonY + 10} s={0.7} lit={false} />
    {Array.from({length: 16}).map((_, i) => {
      const x = -200 + i * 78 + rnd(i, 11) * 30; const y = horizonY + 16 + rnd(i, 12) * 46; const h = 120 + rnd(i, 13) * 130;
      return (<g key={i}>
        <path d={`M${x},${y} L${x + 5},${y - h}`} stroke="#040a06" strokeWidth={9} strokeLinecap="round" />
        <ellipse cx={x} cy={y - h - 26} rx={52 + rnd(i, 14) * 34} ry={44 + rnd(i, 15) * 26} fill="#0a1f11" opacity={0.95} />
        <ellipse cx={x - 30} cy={y - h + 6} rx={36} ry={28} fill="#0e2a16" opacity={0.9} />
      </g>);
    })}
    {/* stone bridge */}
    <g transform={`translate(430,${horizonY + 96})`}>
      <path d="M-190,40 Q0,-64 190,40 L190,74 L-190,74 Z" fill="#26344d" />
      <path d="M-96,74 Q0,-16 96,74 Z" fill="#07130c" />
      <path d="M-190,40 Q0,-64 190,40" fill="none" stroke="#3d5a43" strokeWidth={13} />
    </g>
  </ParallaxLayer>
);
// glowing paper fairy cutout on a hatpin
const Fairy = ({x, y, s = 1, frame = 0, phase = 0, lit = 1, pin = true, flip = false}) => {
  const bob = Math.sin((frame + phase * 40) * 0.045) * 7;
  const flick = 0.82 + 0.18 * Math.sin(frame * 0.32 + phase * 2.1);
  const body = lit > 0.5 ? '#fff3cf' : '#8b93a3';
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s})`} opacity={0.35 + 0.65 * lit}>
      {lit > 0.05 && <circle cx={0} cy={-34} r={74} fill="url(#fairyGlow)" opacity={lit * flick} />}
      {pin && <path d="M2,-6 L8,86" stroke="#c8cfda" strokeWidth={3} />}
      {pin && <circle cx={8} cy={88} r={5} fill="#c8cfda" />}
      <path d="M-4,-62 Q-52,-104 -58,-66 Q-54,-34 -8,-44 Z" fill={body} opacity={0.9} />
      <path d="M6,-64 Q48,-110 56,-72 Q52,-38 10,-46 Z" fill={body} opacity={0.75} />
      <circle cx={0} cy={-72} r={11} fill={body} />
      <path d="M-7,-62 Q0,-68 8,-62 L20,-4 Q0,6 -18,-4 Z" fill={body} />
      <path d="M-6,-52 Q-30,-40 -38,-22 M8,-52 Q30,-44 40,-58" stroke={body} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M-4,-4 L-16,24 M8,-4 L20,18" stroke={body} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};
const Ferns = ({y = 1060, n = 18, seed = 31}) => (
  <g>
    {Array.from({length: n}).map((_, i) => {
      const x = -40 + i * (800 / n) + rnd(i, seed) * 26;
      const h = 70 + rnd(i, seed + 1) * 90;
      return (<g key={i} stroke="#14331e" strokeWidth={5} fill="none" strokeLinecap="round">
        <path d={`M${x},${y} Q${x - 34},${y - h * 0.7} ${x - 58},${y - h}`} />
        <path d={`M${x},${y} Q${x},${y - h * 0.8} ${x + 6},${y - h * 1.15}`} />
        <path d={`M${x},${y} Q${x + 36},${y - h * 0.7} ${x + 60},${y - h * 0.9}`} />
      </g>);
    })}
  </g>
);
const Fireflies = ({frame, count = 42}) => (
  <g>
    {Array.from({length: count}).map((_, i) => {
      const x = (rnd(i, 6) * 760 + Math.sin((frame + i * 17) * 0.013) * 42 + 760) % 760 - 20;
      const y = 420 + rnd(i, 7) * 760 + Math.cos((frame + i * 23) * 0.017) * 26;
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(frame * 0.05 + i * 1.7));
      return <circle key={i} cx={x} cy={y} r={1.6 + rnd(i, 8) * 2.2} fill="#ffe9a8" opacity={tw * 0.8} />;
    })}
  </g>
);
const FogFront = ({cam, frame, y = 820}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.FG_FOG}>
    {[0, 1].map((i) => {
      const x = 360 + Math.sin((frame + i * 260) * 0.006) * 190;
      return <ellipse key={i} cx={x} cy={y + i * 150} rx={520} ry={52} fill="url(#fogG)" opacity={0.4} filter="url(#fogSoft)" />;
    })}
  </ParallaxLayer>
);
const Foreground = ({cam}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.FG}>
    <g filter="url(#fgBlur)" opacity={0.92}>
      <path d="M-60,1320 L-60,720 Q70,850 40,1320 Z" fill="#030805" />
      <path d="M780,1320 L780,680 Q650,820 690,1320 Z" fill="#030805" />
      <g stroke="#030805" strokeWidth={11} strokeLinecap="round" fill="none">
        <path d="M-20,720 Q130,660 200,540" /><path d="M740,680 Q610,620 545,505" />
        <path d="M30,1320 Q60,1120 10,980" /><path d="M700,1320 Q665,1100 715,960" />
      </g>
      <ellipse cx={66} cy={620} rx={90} ry={64} fill="#030805" />
      <ellipse cx={668} cy={580} rx={96} ry={70} fill="#030805" />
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
const Card = ({x, y, w = 300, h = 210, rot = -1.5, opacity = 1, title, lines = [], stamp, stampOp = 0, children}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} fill="#000" opacity={0.45} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#e9dfc9" />
    <rect x={-w / 2} y={-h / 2} width={w} height={44} fill="#16263f" />
    <text x={0} y={-h / 2 + 30} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={23} fill={CREAM} letterSpacing={2}>{title}</text>
    <g transform="translate(0,-24)">{children}</g>
    {lines.map((ln, i) => (
      <text key={i} x={0} y={h / 2 - 52 + i * 30} textAnchor="middle" fontFamily={MONO} fontSize={21} fill="#2a2118">{ln}</text>
    ))}
    {stamp && stampOp > 0 && (
      <g transform="rotate(-9)" opacity={stampOp}>
        <rect x={-140} y={-26} width={280} height={52} fill="none" stroke={RED} strokeWidth={4} />
        <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={26} fill={RED} letterSpacing={2}>{stamp}</text>
      </g>
    )}
  </g>
);
// faceless period girl silhouette, back view
const Girl = ({x, y, s = 1, flip = false, dress = '#0a1220'}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <ellipse cx={0} cy={4} rx={48} ry={9} fill="#000" opacity={0.5} />
    <path d="M-16,-148 Q0,-158 16,-148 L44,0 L-44,0 Z" fill={dress} />
    <path d="M-40,-2 L40,-2 L44,8 L-44,8 Z" fill="#e9dfc9" opacity={0.28} />
    <circle cx={0} cy={-172} r={24} fill="#0a0f18" />
    <path d="M-24,-178 Q0,-206 24,-178 L28,-128 Q12,-142 0,-140 Q-14,-142 -28,-128 Z" fill="#05080f" />
    <path d="M14,-138 Q42,-112 48,-76 M-14,-138 Q-40,-110 -44,-80" stroke={dress} strokeWidth={15} fill="none" strokeLinecap="round" />
    <rect x={-30} y={2} width={20} height={10} rx={4} fill="#05080f" />
    <rect x={12} y={2} width={20} height={10} rx={4} fill="#05080f" />
  </g>
);
const ManSilhouette = ({x, y, s = 1, flip = false, lantern = false, frame = 0}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <ellipse cx={0} cy={4} rx={52} ry={10} fill="#000" opacity={0.5} />
    <path d="M-34,0 L-26,-150 Q0,-168 26,-150 L34,0 Z" fill="#070d18" />
    <circle cx={0} cy={-176} r={27} fill="#070d18" />
    <rect x={-38} y={-196} width={76} height={10} rx={5} fill="#070d18" />
    <rect x={-24} y={-238} width={48} height={44} rx={6} fill="#070d18" />
    <path d="M24,-132 Q58,-104 66,-66" stroke="#070d18" strokeWidth={17} fill="none" strokeLinecap="round" />
    {lantern && (<g>
      <ellipse cx={70} cy={-52} rx={86} ry={86} fill="url(#warmPool)" opacity={0.85 + 0.15 * Math.sin(frame * 0.3)} />
      <rect x={56} y={-78} width={28} height={40} rx={5} fill="#1a1206" stroke="#ffbe55" strokeWidth={3} />
      <circle cx={70} cy={-58} r={9} fill="#ffd98a" />
    </g>)}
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
const Stream = ({y = 940}) => (
  <g>
    <path d={`M-300,${y} Q180,${y - 70} 420,${y + 30} T1020,${y - 30} L1020,1320 L-300,1320 Z`} fill="url(#streamG)" opacity={0.92} />
    {Array.from({length: 22}).map((_, i) => (
      <path key={i} d={`M${-160 + rnd(i, 41) * 980},${y + 40 + rnd(i, 42) * 300} q46,-10 92,0`}
        stroke="#bcd8f5" strokeWidth={3} fill="none" opacity={0.22 + rnd(i, 43) * 0.3} strokeLinecap="round" />
    ))}
    <ellipse cx={520} cy={y + 120} rx={150} ry={26} fill="#dbeafe" opacity={0.2} filter="url(#fogSoft)" />
  </g>
);
const FrameShell = ({cam, frame, children, moonX, moonY, horizonY}) => (
  <AbsoluteFill>
    <svg width={720} height={1280} viewBox="0 0 720 1280">
      <SceneDefs />
      <Sky cam={cam} frame={frame} moonX={moonX} moonY={moonY} />
      <Trees cam={cam} horizonY={horizonY} />
      {children}
      <Foreground cam={cam} />
      <FogFront cam={cam} frame={frame} />
      <Fireflies frame={frame} />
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
  const stampOp = interpolate(frame, [176, 198], [0, 1], clamp);
  const fairies = [[212, 972, 0.95, 0], [330, 1018, 1.2, 1], [462, 976, 1.0, 2], [566, 1032, 0.85, 3]];
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={566} moonY={168} horizonY={640}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,760 Q360,670 1020,780 L1020,1320 L-300,1320 Z" fill="url(#groundG)" />
          <Stream y={902} />
          <Cottage x={150} y={800} s={1.0} />
          {fairies.map(([x, y, s, ph], i) => (
            <Fairy key={i} x={x} y={y} s={s} frame={frame} phase={ph}
              lit={interpolate(frame, [34 + i * 34, 66 + i * 34], [0, 1], clamp)} flip={i % 2 === 1} />
          ))}
          <Ferns y={1140} />
        </ParallaxLayer>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <DateStamp line1="COTTINGLEY · YORKSHIRE" line2="1917" opacity={interpolate(frame, [10, 40], [0, 1], clamp)} />
          <Stamp y={338} text="THEY PHOTOGRAPHED FAIRIES" width={624} fontSize={31} opacity={stampOp}
            scale={interpolate(frame, [176, 198], [1.35, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 2 THE GIRLS 260-660
const Scene2 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 260, 660, 52, -42, -10, 16, 0.02, 0.09);
  const op = fadeWin(frame, 250, 272, 644, 664);
  const walk = interpolate(frame, [286, 560], [0, 1], clamp);
  const gx = 150 + walk * 250;
  const gy = 856 + walk * 120 + Math.abs(Math.sin(frame * 0.16)) * 5;
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={128} moonY={150} horizonY={620}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,740 Q360,650 1020,760 L1020,1320 L-300,1320 Z" fill="url(#groundG)" />
          <Stream y={980} />
          <Cottage x={132} y={792} s={1.15} />
          {/* wet footprints trailing back */}
          {Array.from({length: 12}).map((_, i) => {
            const t = i / 11;
            if (t > walk) return null;
            return <ellipse key={i} cx={168 + t * 250 + (i % 2 ? 13 : -13)} cy={884 + t * 118}
              rx={10} ry={16} fill="#9fc4e8" opacity={0.5} transform={`rotate(24 ${168 + t * 250} ${884 + t * 118})`} />;
          })}
          <Girl x={gx + 86} y={gy} s={1.06} dress="#101c30" />
          <Girl x={gx} y={gy + 26} s={0.78} dress="#1c1430" />
          <Fairy x={566} y={1010} s={0.8} frame={frame} phase={2} lit={interpolate(frame, [470, 530], [0, 1], clamp)} />
          <Fairy x={636} y={1052} s={0.65} frame={frame} phase={0} lit={interpolate(frame, [520, 580], [0, 1], clamp)} flip />
          <Ferns y={1160} seed={47} />
          <g opacity={interpolate(frame, [300, 340], [0, 1], clamp)}>
            <rect x={86} y={356} width={252} height={64} fill="#0d1c33" opacity={0.92} stroke="#8fa9c9" strokeWidth={2} />
            <text x={212} y={398} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={27} fill={CREAM}>FRANCES · 9</text>
            <rect x={386} y={356} width={252} height={64} fill="#0d1c33" opacity={0.92} stroke="#8fa9c9" strokeWidth={2} />
            <text x={512} y={398} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={27} fill={CREAM}>ELSIE · 16</text>
          </g>
          <Stamp y={512} text="WET SHOES. EVERY DAY." width={520} fontSize={32}
            opacity={interpolate(frame, [540, 566], [0, 1], clamp)}
            scale={interpolate(frame, [540, 566], [1.35, 1], clamp)} />
          <DateStamp line1="THE STREAM BEHIND" line2="THE HOUSE" opacity={interpolate(frame, [276, 310], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 3 THE PHOTOGRAPH 660-1160
const CameraTripod = ({x, y, s = 1, flash = 0}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {flash > 0 && <circle cx={118} cy={-196} r={170} fill="url(#fairyGlow)" opacity={flash} />}
    <path d="M-8,-96 L-86,120 M14,-96 L96,120 M2,-96 L2,124" stroke="#241708" strokeWidth={15} strokeLinecap="round" />
    <rect x={-96} y={-252} width={150} height={166} rx={10} fill="#2a1a0c" stroke="#8a6b32" strokeWidth={4} />
    <path d="M54,-238 L132,-206 L132,-118 L54,-100 Z" fill="#17100a" />
    <circle cx={132} cy={-162} r={36} fill="#0d1c33" stroke="#c9a24d" strokeWidth={7} />
    <circle cx={132} cy={-162} r={16} fill="#2c5f8a" />
    <rect x={-80} y={-236} width={52} height={40} fill="#0d1c33" opacity={0.8} />
  </g>
);
const Scene3 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 660, 1160, -58, 48, 22, -20, 0, 0.08);
  const op = fadeWin(frame, 650, 672, 1144, 1164);
  const flash = frame > 792 && frame < 824 ? interpolate(frame, [792, 800, 824], [0, 1, 0], clamp) : 0;
  const plateOp = interpolate(frame, [824, 884], [0, 1], clamp);
  const insetOp = fadeWin(frame, 884, 916, 1086, 1118);
  const insetScale = interpolate(frame, [884, 1118], [1, 1.09], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={580} moonY={150} horizonY={600}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,800 Q360,710 1020,820 L1020,1320 L-300,1320 Z" fill="url(#groundG)" />
          <Stream y={1010} />
          <CameraTripod x={196} y={962} s={1.12} flash={flash} />
          <Girl x={520} y={1006} s={0.92} dress="#101c30" />
          {[[408, 1036, 0.8, 0], [486, 1078, 0.95, 1], [580, 1042, 0.82, 2], [652, 1086, 0.7, 3]].map(([x, y, s, ph], i) => (
            <Fairy key={i} x={x} y={y} s={s} frame={frame} phase={ph}
              lit={interpolate(frame, [700 + i * 26, 736 + i * 26], [0, 1], clamp)} flip={i % 2 === 1} />
          ))}
          {/* developing plate */}
          <g opacity={plateOp * (1 - insetOp)} transform="translate(468,560) rotate(-2)">
            <rect x={-168} y={-208} width={336} height={416} fill="#e9dfc9" />
            <rect x={-148} y={-188} width={296} height={336} fill="#20344d" />
            <ellipse cx={0} cy={66} rx={140} ry={62} fill="#12271a" />
            <Girl x={-58} y={96} s={0.72} dress="#31445f" />
            <Fairy x={30} y={66} s={0.62} frame={frame} phase={1} lit={1} />
            <Fairy x={96} y={92} s={0.5} frame={frame} phase={3} lit={1} flip />
            <text x={0} y={192} textAnchor="middle" fontFamily={MONO} fontSize={22} letterSpacing={3} fill="#2a2118">PLATE ONE · 1917</text>
          </g>
          <g opacity={fadeWin(frame, 960, 1000, 1136, 1156)}>
            <ManSilhouette x={120} y={1128} s={0.94} lantern frame={frame} />
            <Girl x={626} y={1138} s={0.98} dress="#241428" />
          </g>
          <Stamp y={252} text="FATHER SAID PRANK" width={520} fontSize={34}
            opacity={fadeWin(frame, 986, 1012, 1064, 1090)}
            scale={interpolate(frame, [986, 1012], [1.35, 1], clamp)} />
          <Stamp y={252} text="MOTHER BELIEVED" width={480} fontSize={36}
            opacity={interpolate(frame, [1096, 1122], [0, 1], clamp)}
            scale={interpolate(frame, [1096, 1122], [1.35, 1], clamp)} />
          <DateStamp line1="FATHER'S CAMERA" line2="WITHIN THE HOUR" opacity={interpolate(frame, [676, 710], [0, 1], clamp)} />
          <Ferns y={1180} seed={59} />
        </ParallaxLayer>
      </FrameShell>
      <AbsoluteFill style={{opacity: insetOp, alignItems: 'center', paddingTop: 300}}>
        <div style={{transform: `rotate(-1.6deg) scale(${insetScale})`, background: '#e9dfc9', padding: 12, boxShadow: '0 18px 44px rgba(0,0,0,0.6)'}}>
          <Img src={staticFile('cottingley-sim.jpg')} style={{width: 360, height: 360, objectFit: 'cover', display: 'block'}} />
          <div style={{fontFamily: MONO, fontSize: 21, letterSpacing: 3, color: '#2a2118', textAlign: 'center', paddingTop: 9}}>COTTINGLEY · 1917</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
// BEAT 4 CONAN DOYLE 1160-1830
const Scene4 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 1160, 1830, 34, -30, -16, 18, 0.03, 0.1);
  const op = fadeWin(frame, 1150, 1172, 1814, 1834);
  const magX = 250 + Math.sin((frame - 1500) * 0.02) * 130;
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={140} moonY={160} horizonY={940}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <rect x={-300} y={760} width={1320} height={560} fill="#0a1420" />
          {/* study shelves */}
          {[0, 1, 2].map((r) => (
            <g key={r} opacity={0.85}>
              <rect x={-40} y={452 + r * 118} width={800} height={12} fill="#241708" />
              {Array.from({length: 18}).map((_, i) => (
                <rect key={i} x={-24 + i * 44 + rnd(i + r * 20, 61) * 8} y={372 + r * 118}
                  width={26 + rnd(i, 62) * 12} height={80} fill={['#31445f', '#5b2430', '#274435', '#6b5426'][i % 4]} />
              ))}
            </g>
          ))}
          <ManSilhouette x={128} y={1064} s={1.22} lantern frame={frame} />
          {/* Strand magazine */}
          <g opacity={interpolate(frame, [1210, 1266], [0, 1], clamp)} transform="translate(452,640) rotate(2)">
            <rect x={-176} y={-248} width={352} height={496} fill="#e9dfc9" />
            <rect x={-176} y={-248} width={352} height={86} fill="#16263f" />
            <text x={0} y={-196} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={44} fill={CREAM} letterSpacing={4}>THE STRAND</text>
            <text x={0} y={-164} textAnchor="middle" fontFamily={MONO} fontSize={21} fill={CREAM} letterSpacing={3}>CHRISTMAS 1920</text>
            <rect x={-146} y={-140} width={292} height={300} fill="#20344d" />
            <ellipse cx={0} cy={104} rx={140} ry={56} fill="#12271a" />
            <Girl x={-52} y={128} s={0.78} dress="#31445f" />
            <Fairy x={38} y={92} s={0.68} frame={frame} phase={0} lit={1} />
            <Fairy x={104} y={120} s={0.54} frame={frame} phase={2} lit={1} flip />
            <text x={0} y={206} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={27} fill={RED}>FAIRIES PHOTOGRAPHED</text>
          </g>
          {/* three more photo cards */}
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={interpolate(frame, [1390 + i * 66, 1430 + i * 66], [0, 1], clamp)}
              transform={`translate(${196 + i * 168},${1028 - (i % 2) * 26}) rotate(${-4 + i * 4})`}>
              <rect x={-76} y={-96} width={152} height={192} fill="#e9dfc9" />
              <rect x={-62} y={-82} width={124} height={128} fill="#20344d" />
              <Fairy x={0} y={22} s={0.5} frame={frame} phase={i} lit={1} flip={i === 1} />
              {/* secretly marked plate corner */}
              <path d="M46,-82 L62,-82 L62,-66" fill="none" stroke={RED} strokeWidth={5} />
              <text x={0} y={76} textAnchor="middle" fontFamily={MONO} fontSize={17} fill="#2a2118">MARKED PLATE</text>
            </g>
          ))}
          {/* magnifying glass over negative */}
          <g opacity={fadeWin(frame, 1560, 1604, 1776, 1806)}>
            <circle cx={magX} cy={468} r={86} fill="#bcd8f5" opacity={0.18} stroke="#c9a24d" strokeWidth={10} />
            <path d={`M${magX + 62},${530} L${magX + 132},${612}`} stroke="#241708" strokeWidth={22} strokeLinecap="round" />
          </g>
          <Stamp y={318} text="PROOF FAIRIES ARE REAL" width={600} fontSize={32}
            opacity={fadeWin(frame, 1290, 1318, 1450, 1480)}
            scale={interpolate(frame, [1290, 1318], [1.35, 1], clamp)} />
          <Stamp y={318} text="NO DARKROOM TRICK" width={540} fontSize={36}
            opacity={interpolate(frame, [1660, 1690], [0, 1], clamp)}
            scale={interpolate(frame, [1660, 1690], [1.35, 1], clamp)} />
          <DateStamp line1="SIR ARTHUR CONAN DOYLE" line2="CREATOR OF SHERLOCK HOLMES" opacity={interpolate(frame, [1176, 1210], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};

// BEAT 5 THE CONFESSION 1830-2310
const Scene5 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 1830, 2310, -40, 36, 14, -12, 0, 0.06);
  const op = fadeWin(frame, 1820, 1842, 2294, 2314);
  const year = Math.round(interpolate(frame, [1860, 2030], [1920, 1983], clamp));
  const reveal = interpolate(frame, [2040, 2140], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={600} moonY={140} horizonY={640}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,780 Q360,690 1020,800 L1020,1320 L-300,1320 Z" fill="url(#groundG)" />
          <Stream y={1020} />
          {/* calendar */}
          <g transform="translate(360,520)" opacity={fadeWin(frame, 1846, 1886, 2060, 2100)}>
            <rect x={-190} y={-150} width={380} height={300} fill="#e9dfc9" />
            <rect x={-190} y={-150} width={380} height={62} fill={RED} />
            <text x={0} y={-106} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={30} fill="#fff" letterSpacing={4}>THE SECRET KEPT</text>
            <text x={0} y={66} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={104} fill="#2a2118">{year}</text>
            <text x={0} y={122} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#2a2118">MORE THAN SIXTY YEARS</text>
          </g>
          {/* elderly silhouettes */}
          <g opacity={interpolate(frame, [1980, 2030], [0, 1], clamp)}>
            <Girl x={132} y={1076} s={0.98} dress="#1a1a26" />
            <Girl x={592} y={1076} s={0.92} dress="#141c26" />
          </g>
          {/* fairies revealed as paper on hatpins */}
          {[[252, 936, 0.95, 0], [360, 976, 1.12, 1], [468, 936, 0.95, 2]].map(([x, y, s, ph], i) => (
            <Fairy key={i} x={x} y={y} s={s} frame={frame} phase={ph} lit={1 - reveal} flip={i === 2} />
          ))}
          {/* scissors + card */}
          <g opacity={reveal} transform="translate(360,796)">
            <rect x={-150} y={-44} width={300} height={88} fill="#e9dfc9" transform="rotate(-2)" />
            <path d="M-110,22 Q-60,-34 -6,-8 Q52,-36 104,14" fill="none" stroke="#8b93a3" strokeWidth={4} strokeDasharray="9 8" />
            <g transform="translate(118,-6) rotate(24)" stroke="#c8cfda" strokeWidth={7} fill="none" strokeLinecap="round">
              <path d="M0,0 L-64,-30 M0,0 L-60,34" />
              <circle cx={16} cy={-16} r={15} /><circle cx={18} cy={18} r={15} />
            </g>
            <text x={-18} y={34} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#2a2118">DRAWN · CUT · PINNED</text>
          </g>
          <Stamp y={330} text="CARDBOARD AND HATPINS" width={596} fontSize={33}
            opacity={interpolate(frame, [2120, 2150], [0, 1], clamp)}
            scale={interpolate(frame, [2120, 2150], [1.35, 1], clamp)} />
          <BigText y={440} text="THE TRICK STOOD IN FRONT" size={30} color={CREAM}
            opacity={interpolate(frame, [2180, 2220], [0, 1], clamp)} />
          <BigText y={482} text="OF THE LENS" size={30} color={CREAM}
            opacity={interpolate(frame, [2180, 2220], [0, 1], clamp)} />
          <Ferns y={1170} seed={71} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 6 CLOSING 2310-2520
const Scene6 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 2310, 2520, 30, -24, -8, 20, 0.04, 0.12);
  const op = interpolate(frame, [2300, 2324], [0, 1], clamp);
  const titleOp = interpolate(frame, [2406, 2444], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={360} moonY={196} horizonY={660}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,800 Q360,710 1020,820 L1020,1320 L-300,1320 Z" fill="url(#groundG)" />
          <Stream y={1000} />
          {[[196, 1030, 0.85, 0], [300, 1076, 0.95, 1], [428, 1076, 0.95, 2], [530, 1030, 0.85, 3]].map(([x, y, s, ph], i) => (
            <Fairy key={i} x={x} y={y} s={s} frame={frame} phase={ph} lit={0} flip={i % 2 === 1} />
          ))}
          {/* the fifth, still glowing */}
          <Fairy x={364} y={978} s={0.78} frame={frame} phase={2}
            lit={interpolate(frame, [2346, 2400], [0, 1], clamp)} />
          {['JOKE?', 'OR ONE REAL', 'PICTURE?'].map((q, i) => (
            <g key={q} opacity={fadeWin(frame, 2330 + i * 26, 2356 + i * 26, 2400, 2426)}>
              <rect x={72 + i * 202} y={470} width={186} height={64} fill="#0d1c33" opacity={0.9} stroke="#8fa9c9" strokeWidth={2} />
              <text x={165 + i * 202} y={512} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={26} fill={CREAM}>{q}</text>
            </g>
          ))}
          <g opacity={titleOp}>
            <rect x={56} y={320} width={608} height={196} fill="#04070f" opacity={0.72} />
            <text x={360} y={404} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={54} fill={CREAM} letterSpacing={3}>THE FAIRY</text>
            <text x={360} y={472} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={54} fill={CREAM} letterSpacing={3}>PHOTOS</text>
            <rect x={250} y={492} width={220} height={5} fill={RED} />
          </g>
          <BigText y={572} text="SHE INSISTED THE FIFTH" size={29} color={CREAM}
            opacity={interpolate(frame, [2462, 2496], [0, 1], clamp)} />
          <BigText y={612} text="WAS GENUINE." size={29} color={CREAM}
            opacity={interpolate(frame, [2462, 2496], [0, 1], clamp)} />
          <Ferns y={1180} seed={83} />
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
export const ZelvaCottingley = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-cottingley.mp3')} />
      {frame < 265 && <Scene1 />}
      {frame >= 250 && frame < 665 && <Scene2 />}
      {frame >= 650 && frame < 1165 && <Scene3 />}
      {frame >= 1150 && frame < 1835 && <Scene4 />}
      {frame >= 1820 && frame < 2315 && <Scene5 />}
      {frame >= 2300 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
