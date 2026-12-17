import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_devil';
import {clamp, fadeWin, rnd} from './zelva_shared';

// Ep20 FOOTPRINTS IN THE SNOW — Devil's Footprints, Devon 1855 (80s, 2400 frames)
// Night File 2.5D deep parallax. Neon/Hydrogen quota exhausted 17 Dec 2026, scene code by Muse.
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
      <stop offset="0%" stopColor="#02040b" /><stop offset="55%" stopColor="#0a1830" /><stop offset="100%" stopColor="#1b3358" />
    </linearGradient>
    <linearGradient id="snowG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#9db8d8" /><stop offset="45%" stopColor="#c9d9ee" /><stop offset="100%" stopColor="#e8f0fa" />
    </linearGradient>
    <linearGradient id="snowDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#40597e" /><stop offset="100%" stopColor="#16263f" />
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
      <stop offset="0%" stopColor="#ff3b4d" stopOpacity="0.5" /><stop offset="100%" stopColor="#e11d2e" stopOpacity="0" />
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
    <circle cx={moonX + 16} cy={moonY + 14} r={6} fill="#c9d6ea" opacity={0.6} />
    {[0, 1, 2].map((i) => {
      const x = -260 + ((frame * (0.22 + i * 0.09) + i * 420) % 1300);
      return <ellipse key={i} cx={x} cy={150 + i * 95} rx={230} ry={34} fill="#16263f" opacity={0.55} filter="url(#fogSoft)" />;
    })}
  </ParallaxLayer>
);
const Cottage = ({x, y, s = 1, lit = true}) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <rect x={-70} y={-80} width={140} height={90} fill="#101c2e" />
    <polygon points="-88,-78 0,-140 88,-78" fill="#d7e5f5" />
    <polygon points="-88,-78 0,-140 88,-78 70,-78 0,-124 -70,-78" fill="#8fa9c9" opacity={0.55} />
    <rect x={38} y={-132} width={18} height={42} fill="#101c2e" />
    <rect x={-46} y={-52} width={30} height={36} fill={lit ? '#ffbe55' : '#1d2f4a'} />
    <rect x={16} y={-52} width={30} height={36} fill={lit ? '#ffd98a' : '#1d2f4a'} />
    <rect x={-12} y={-44} width={24} height={54} fill="#060b14" />
    {lit && <ellipse cx={0} cy={-30} rx={120} ry={70} fill="url(#warmPool)" />}
  </g>
);
const Church = ({x, y, s = 1}) => (
  <g transform={`translate(${x},${y}) scale(${s})`} fill="#0a1526">
    <rect x={-70} y={-90} width={150} height={100} />
    <polygon points="-82,-88 5,-140 92,-88" fill="#c9d9ee" />
    <rect x={-28} y={-230} width={52} height={150} />
    <polygon points="-36,-228 -2,-330 32,-228" />
    <rect x={-14} y={-196} width={24} height={44} rx={12} fill="#ffbe55" />
  </g>
);
const MidVillage = ({cam, horizonY = 700}) => (
  <ParallaxLayer cam={cam} depth={DEPTH.MID}>
    <path d={`M-300,${horizonY + 60} Q120,${horizonY - 90} 380,${horizonY - 20} T1020,${horizonY + 30} L1020,1320 L-300,1320 Z`} fill="url(#snowDark)" />
    <Church x={130} y={horizonY - 30} s={0.85} />
    <Cottage x={330} y={horizonY + 6} s={0.8} />
    <Cottage x={520} y={horizonY - 14} s={0.65} lit={false} />
    <Cottage x={660} y={horizonY + 16} s={0.9} />
    {Array.from({length: 14}).map((_, i) => {
      const x = -180 + i * 82 + rnd(i, 11) * 30; const y = horizonY + 10 + rnd(i, 12) * 50; const h = 70 + rnd(i, 13) * 70;
      return (<g key={i} stroke="#060b14" strokeWidth={5} strokeLinecap="round">
        <path d={`M${x},${y} L${x + 4},${y - h}`} /><path d={`M${x + 2},${y - h * 0.6} L${x - 26},${y - h * 0.85}`} />
        <path d={`M${x + 3},${y - h * 0.75} L${x + 30},${y - h}`} />
      </g>);
    })}
  </ParallaxLayer>
);
const Hoofprint = ({x, y, s = 1, rot = 0, opacity = 1, glow = false}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={opacity}>
    {glow && <ellipse cx={0} cy={0} rx={30} ry={38} fill="url(#redGlow)" />}
    <path d="M-4,-20 C-20,-18 -24,8 -12,20 C-5,26 -1,18 -1,-18 Z" fill="#22365a" />
    <path d="M4,-20 C20,-18 24,8 12,20 C5,26 1,18 1,-18 Z" fill="#22365a" />
    <path d="M-4,-20 C-20,-18 -24,8 -12,20" fill="none" stroke="#f4f8ff" strokeWidth={2.5} opacity={0.8} />
    <path d="M4,-20 C20,-18 24,8 12,20" fill="none" stroke="#f4f8ff" strokeWidth={2.5} opacity={0.8} />
  </g>
);
// prints along a straight segment, appearing by progress 0..1
const PrintLine = ({x0, y0, x1, y1, n = 14, progress = 1, s0 = 0.5, s1 = 1.1, glowLast = true}) => (
  <g>
    {Array.from({length: n}).map((_, i) => {
      const t = n === 1 ? 0 : i / (n - 1);
      if (t > progress) return null;
      const x = x0 + (x1 - x0) * t; const y = y0 + (y1 - y0) * t;
      const rot = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI + 90;
      const isLast = glowLast && i === Math.min(n - 1, Math.floor(progress * (n - 1)));
      return <Hoofprint key={i} x={x} y={y} s={s0 + (s1 - s0) * t} rot={rot} glow={isLast} opacity={0.92} />;
    })}
  </g>
);
const Snowfall = ({frame, count = 70}) => (
  <g>
    {Array.from({length: count}).map((_, i) => {
      const sp = 1.1 + rnd(i, 5) * 2.2;
      const x = (rnd(i, 6) * 760 + Math.sin((frame + i * 13) * 0.02) * 16 + 760) % 760 - 20;
      const y = ((rnd(i, 7) * 1280 + frame * sp) % 1340) - 30;
      return <circle key={i} cx={x} cy={y} r={1.4 + rnd(i, 8) * 2.8} fill="#fff" opacity={0.3 + rnd(i, 9) * 0.55} />;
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
      <path d="M-60,1320 L-60,760 Q60,860 40,1320 Z" fill="#04070f" />
      <path d="M780,1320 L780,700 Q660,830 690,1320 Z" fill="#04070f" />
      <g stroke="#04070f" strokeWidth={10} strokeLinecap="round">
        <path d="M-20,760 Q120,700 190,600" fill="none" /><path d="M740,700 Q620,640 560,540" fill="none" />
      </g>
      {[70, 150, 580, 660].map((x, i) => (
        <g key={i}><rect x={x} y={1060} width={22} height={230} fill="#04070f" />
        <rect x={x - 8} y={1046} width={38} height={20} rx={9} fill="#d7e5f5" opacity={0.85} /></g>
      ))}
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
    fill={color} opacity={opacity} letterSpacing={2} style={{textShadow: '0 3px 0 #000'}}>{text}</text>
);
const Card = ({x, y, w = 300, h = 210, rot = -1.5, opacity = 1, title, lines = [], stamp, stampOp = 0, children}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} fill="#000" opacity={0.45} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#e9dfc9" />
    <rect x={-w / 2} y={-h / 2} width={w} height={44} fill="#16263f" />
    <text x={0} y={-h / 2 + 30} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={23} fill={CREAM} letterSpacing={2}>{title}</text>
    <g transform="translate(0,-30)">{children}</g>
    {lines.map((ln, i) => (
      <text key={i} x={0} y={h / 2 - 52 + i * 30} textAnchor="middle" fontFamily={MONO} fontSize={21} fill="#2a2118">{ln}</text>
    ))}
    {stamp && stampOp > 0 && (
      <g transform="rotate(-9)" opacity={stampOp}>
        <rect x={-105} y={-26} width={210} height={52} fill="none" stroke={RED} strokeWidth={4} />
        <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={28} fill={RED} letterSpacing={3}>{stamp}</text>
      </g>
    )}
  </g>
);
const Villager = ({x, y, s = 1, flip = false, lantern = true, frame = 0}) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <ellipse cx={0} cy={4} rx={52} ry={10} fill="#0a1526" opacity={0.5} />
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
const FrameShell = ({cam, frame, children, moonX, moonY, horizonY}) => (
  <AbsoluteFill>
    <svg width={720} height={1280} viewBox="0 0 720 1280">
      <SceneDefs />
      <Sky cam={cam} frame={frame} moonX={moonX} moonY={moonY} />
      <MidVillage cam={cam} horizonY={horizonY} />
      {children}
      <Foreground cam={cam} />
      <FogFront cam={cam} frame={frame} />
      <Snowfall frame={frame} />
      <rect x={0} y={0} width={720} height={1280} fill="url(#vig)" />
      <Grain frame={frame} />
    </svg>
  </AbsoluteFill>
);

// BEAT 1 HOOK 0-310
const Scene1 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 0, 310, -46, 30, 18, -14, 0, 0.07);
  const op = fadeWin(frame, 0, 14, 292, 312);
  const prog = interpolate(frame, [26, 250], [0, 1], clamp);
  const stampOp = interpolate(frame, [218, 238], [0, 1], clamp);
  const stampScale = interpolate(frame, [218, 238], [1.35, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={566} moonY={168} horizonY={660}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,760 Q360,660 1020,780 L1020,1320 L-300,1320 Z" fill="url(#snowG)" />
          <path d="M250,1320 L430,740 L520,740 L560,1320 Z" fill="#dbe8f7" opacity={0.65} />
          <PrintLine x0={468} y0={748} x1={392} y1={1170} n={13} progress={prog} s0={0.42} s1={1.5} />
          <Cottage x={168} y={806} s={1.05} />
          <Villager x={590} y={1010} s={0.92} flip frame={frame} />
        </ParallaxLayer>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN_FRONT}>
          <DateStamp line1="DEVON · ENGLAND" line2="FEBRUARY 1855" opacity={interpolate(frame, [10, 40], [0, 1], clamp)} />
          <Stamp y={330} text="IT NEVER TURNED ASIDE" width={600} fontSize={34} opacity={stampOp} scale={stampScale} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 2 DAWN REPORTS 310-915
const Scene2 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 310, 915, 52, -42, -10, 16, 0.02, 0.09);
  const op = fadeWin(frame, 300, 322, 897, 917);
  const towns = [['EXMOUTH', 150, 470], ['TOPSHAM', 300, 392], ['DAWLISH', 478, 520], ['TEIGNMOUTH', 590, 420]];
  const insetOp = fadeWin(frame, 560, 592, 852, 884);
  const insetScale = interpolate(frame, [560, 884], [1, 1.09], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={128} moonY={150} horizonY={730}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,820 Q360,730 1020,850 L1020,1320 L-300,1320 Z" fill="url(#snowG)" />
          {/* estuary map card */}
          <g opacity={fadeWin(frame, 330, 366, 560, 600)}>
            <rect x={66} y={300} width={588} height={330} fill="#0d1c33" opacity={0.88} stroke="#8fa9c9" strokeWidth={2} />
            <path d="M90,560 Q260,470 360,500 T640,360" fill="none" stroke="#5b8fd6" strokeWidth={34} opacity={0.5} strokeLinecap="round" />
            <PrintLine x0={110} y0={590} x1={620} y1={350} n={16} progress={interpolate(frame, [360, 560], [0, 1], clamp)} s0={0.4} s1={0.4} glowLast={false} />
            {towns.map(([name, x, y], i) => {
              const o = interpolate(frame, [390 + i * 46, 420 + i * 46], [0, 1], clamp);
              return (<g key={name} opacity={o}>
                <circle cx={x} cy={y} r={11} fill={RED} /><circle cx={x} cy={y} r={22} fill="none" stroke={RED} strokeWidth={2} opacity={0.6} />
                <text x={x} y={y - 30} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={22} fill={CREAM} letterSpacing={2}>{name}</text>
              </g>);
            })}
            <BigText y={332} text="THE EXE ESTUARY" size={28} color={CREAM} />
          </g>
          <g opacity={fadeWin(frame, 470, 505, 880, 905)}>
            <rect x={92} y={660} width={536} height={118} fill="#e9dfc9" transform="rotate(-1 360 719)" />
            <text x={360} y={708} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={27} fill="#2a2118">4 INCHES LONG · SINGLE FILE</text>
            <text x={360} y={748} textAnchor="middle" fontFamily={MONO} fontSize={25} fill="#2a2118">8–16 INCHES APART</text>
          </g>
          <BigText y={840} text="30+ PLACES" size={44} opacity={fadeWin(frame, 620, 655, 880, 905)} />
          <BigText y={894} text="40–100 MILES" size={48} color={RED} opacity={fadeWin(frame, 700, 738, 880, 905)} />
        </ParallaxLayer>
      </FrameShell>
      {/* simulation inset */}
      <AbsoluteFill style={{opacity: insetOp, alignItems: 'center', paddingTop: 236}}>
        <div style={{transform: `rotate(-1.6deg) scale(${insetScale})`, background: '#e9dfc9', padding: 12, boxShadow: '0 18px 44px rgba(0,0,0,0.6)'}}>
          <Img src={staticFile('devil-sim.jpg')} style={{width: 380, height: 300, objectFit: 'cover', display: 'block'}} />
          <div style={{fontFamily: MONO, fontSize: 21, letterSpacing: 3, color: '#2a2118', textAlign: 'center', paddingTop: 9}}>DEVON · FEBRUARY 1855</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
// BEAT 3 IMPOSSIBLE 915-1360
const Scene3 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 915, 1360, -58, 48, 22, -20, 0, 0.08);
  const op = fadeWin(frame, 905, 927, 1342, 1362);
  const prog = interpolate(frame, [945, 1280], [0, 1], clamp);
  const stampOp = interpolate(frame, [1240, 1262], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={580} moonY={150} horizonY={620}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,900 Q360,820 1020,930 L1020,1320 L-300,1320 Z" fill="url(#snowG)" />
          {/* house with prints over roof */}
          <g transform="translate(215,760)">
            <rect x={-130} y={-110} width={260} height={150} fill="#101c2e" />
            <polygon points="-160,-108 0,-230 160,-108" fill="#e3eefb" />
            <rect x={-84} y={-70} width={44} height={54} fill="#ffbe55" />
            <rect x={40} y={-70} width={44} height={54} fill="#ffd98a" />
            <ellipse cx={0} cy={-40} rx={180} ry={100} fill="url(#warmPool)" />
          </g>
          <PrintLine x0={66} y0={642} x1={215} y1={548} n={5} progress={Math.min(1, prog * 2.4)} s0={0.62} s1={0.62} glowLast={false} />
          <PrintLine x0={215} y0={548} x1={364} y1={642} n={5} progress={Math.max(0, Math.min(1, prog * 2.4 - 0.35))} s0={0.62} s1={0.62} glowLast={false} />
          {/* high wall */}
          <g transform="translate(500,830)">
            <rect x={-120} y={-170} width={240} height={210} fill="#26344d" />
            {Array.from({length: 5}).map((_, r) => Array.from({length: 4}).map((_, c) => (
              <rect key={`${r}-${c}`} x={-112 + c * 58 + (r % 2) * 26} y={-158 + r * 40} width={50} height={30} fill="#31445f" />
            )))}
            <rect x={-132} y={-192} width={264} height={26} rx={12} fill="#e3eefb" />
          </g>
          <PrintLine x0={386} y0={646} x1={620} y1={646} n={7} progress={Math.max(0, Math.min(1, prog * 2.4 - 0.7))} s0={0.68} s1={0.68} glowLast={false} />
          {/* haystack + drainpipe */}
          <g transform="translate(190,1010)">
            <path d="M-105,60 Q-90,-110 0,-140 Q90,-110 105,60 Z" fill="#8a6b32" />
            <path d="M-105,60 Q-90,-110 0,-140 Q90,-110 105,60" fill="none" stroke="#e3eefb" strokeWidth={16} opacity={0.85} />
            {[-60, -25, 15, 55].map((x, i) => <path key={i} d={`M${x},55 Q${x + 12},-40 ${x - 6},-105`} stroke="#6e5426" strokeWidth={5} fill="none" />)}
          </g>
          <PrintLine x0={95} y0={912} x1={300} y1={912} n={6} progress={Math.max(0, Math.min(1, prog * 2.4 - 1.25))} s0={0.55} s1={0.55} glowLast={false} />
          <g transform="translate(478,1005)" opacity={fadeWin(frame, 1120, 1160, 1345, 1360)}>
            <rect x={-150} y={-58} width={300} height={116} rx={58} fill="#31445f" />
            <ellipse cx={-150} cy={0} rx={26} ry={58} fill="#060b14" />
            <ellipse cx={150} cy={0} rx={26} ry={58} fill="#060b14" />
            <rect x={-150} y={-76} width={300} height={22} rx={11} fill="#e3eefb" />
            <text x={0} y={-102} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={22} fill={CREAM} letterSpacing={1}>DRAINPIPE · 4 INCHES WIDE</text>
          </g>
          <PrintLine x0={330} y0={1005} x1={700} y1={1005} n={9} progress={Math.max(0, Math.min(1, prog * 2.4 - 1.7))} s0={0.5} s1={0.5} />
          <Stamp y={330} text="NOTHING TURNED IT ASIDE" width={612} fontSize={33} opacity={stampOp}
            scale={interpolate(frame, [1240, 1262], [1.35, 1], clamp)} />
          <DateStamp line1="ROOFS · WALLS · HAYSTACKS" line2="REPORTED IN 1855" opacity={interpolate(frame, [935, 970], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};

// BEAT 4 CLOVEN / SATAN 1360-1580
const Scene4 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 1360, 1580, 34, -30, -16, 18, 0.03, 0.11);
  const op = fadeWin(frame, 1350, 1372, 1562, 1582);
  const stampOp = interpolate(frame, [1470, 1492], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={140} moonY={160} horizonY={640}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,780 Q360,700 1020,800 L1020,1320 L-300,1320 Z" fill="url(#snowG)" />
          <ellipse cx={360} cy={760} rx={142} ry={122} fill="#dbe8f7" />
          <Hoofprint x={360} y={750} s={2.9} glow opacity={interpolate(frame, [1375, 1420], [0, 1], clamp)} />
          <PrintLine x0={360} y0={920} x1={360} y1={1140} n={4} progress={interpolate(frame, [1420, 1540], [0, 1], clamp)} s0={1.1} s1={1.6} />
          <Villager x={132} y={1020} s={1.12} frame={frame} />
          <Villager x={598} y={1035} s={1.02} flip frame={frame} />
          <Church x={612} y={700} s={0.72} />
          <Stamp y={348} text="SATAN WALKED THROUGH DEVON" width={596} fontSize={27} opacity={stampOp}
            scale={interpolate(frame, [1470, 1492], [1.35, 1], clamp)} />
          <BigText y={452} text="SOME MARKS LOOKED CLOVEN" size={29} color={CREAM}
            opacity={interpolate(frame, [1400, 1440], [0, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 5 THEORIES 1580-2100
const TheoryIcon = ({kind}) => {
  if (kind === 'badger') return (<g transform="translate(0,-6)">
    <ellipse cx={0} cy={18} rx={62} ry={34} fill="#3a3f4a" /><circle cx={58} cy={4} r={24} fill="#e9dfc9" />
    <path d="M42,-12 L74,16 M74,-14 L44,18" stroke="#14181f" strokeWidth={11} />
    <rect x={-44} y={42} width={16} height={26} fill="#14181f" /><rect x={28} y={42} width={16} height={26} fill="#14181f" /></g>);
  if (kind === 'donkey') return (<g transform="translate(0,-8)">
    <ellipse cx={-8} cy={22} rx={58} ry={32} fill="#6b7280" /><path d="M38,8 L78,-30 L96,-16 L58,26 Z" fill="#6b7280" />
    <path d="M70,-34 L62,-76 L82,-42 M88,-30 L96,-70 L102,-34" fill="#6b7280" />
    <rect x={-48} y={44} width={13} height={34} fill="#4b5563" /><rect x={24} y={44} width={13} height={34} fill="#4b5563" /></g>);
  if (kind === 'mouse') return (<g transform="translate(0,6)">
    <ellipse cx={0} cy={22} rx={46} ry={28} fill="#8a7a63" /><circle cx={42} cy={8} r={20} fill="#8a7a63" />
    <circle cx={34} cy={-12} r={13} fill="#c9a9a0" /><path d="M-44,30 Q-96,44 -112,8" stroke="#c9a9a0" strokeWidth={6} fill="none" />
    <Hoofprint x={-70} y={66} s={0.55} /><Hoofprint x={6} y={70} s={0.55} /><Hoofprint x={80} y={66} s={0.55} /></g>);
  if (kind === 'kangaroo') return (<g transform="translate(0,-14)">
    <path d="M-24,66 Q-38,-6 6,-42 Q40,-64 52,-30 Q58,6 30,30 L58,66 L22,66 L6,40 L-6,66 Z" fill="#9a6b43" />
    <circle cx={54} cy={-52} r={20} fill="#9a6b43" /><path d="M42,-68 L36,-98 L56,-74 M62,-68 L70,-96 L76,-66" fill="#9a6b43" />
    <path d="M-26,58 Q-88,74 -112,44" stroke="#9a6b43" strokeWidth={13} fill="none" strokeLinecap="round" /></g>);
  return (<g transform="translate(0,10) scale(0.78)">
    <ellipse cx={0} cy={-34} rx={58} ry={66} fill="#7a2430" />
    <path d="M-58,-34 Q0,-58 58,-34 M-40,-88 Q0,-66 40,-88" stroke="#e9dfc9" strokeWidth={5} fill="none" opacity={0.7} />
    <path d="M-24,24 L-14,58 M24,24 L14,58" stroke="#e9dfc9" strokeWidth={3} />
    <rect x={-20} y={58} width={40} height={26} fill="#5b4326" />
    <path d="M-14,84 Q-30,116 -52,126 M14,84 Q34,112 58,120" stroke="#31445f" strokeWidth={4} fill="none" />
    <circle cx={-58} cy={128} r={10} fill="none" stroke="#9aa7ba" strokeWidth={6} />
    <circle cx={64} cy={122} r={10} fill="none" stroke="#9aa7ba" strokeWidth={6} /></g>);
};
const Scene5 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 1580, 2100, -40, 36, 14, -12, 0, 0.06);
  const op = fadeWin(frame, 1570, 1592, 2082, 2102);
  const cards = [
    ['BADGER', 'badger', 196, 430, -2], ['DONKEY', 'donkey', 524, 430, 1.6],
    ['WOOD MOUSE', 'mouse', 196, 716, 1.4], ['KANGAROO', 'kangaroo', 524, 716, -1.8],
    ['BALLOON + SHACKLES', 'balloon', 360, 968, -1],
  ];
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={600} moonY={140} horizonY={980}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <BigText y={238} text="THE EXPLANATIONS" size={40} color={CREAM} opacity={interpolate(frame, [1590, 1630], [0, 1], clamp)} />
          {cards.map(([title, kind, x, y, rot], i) => {
            const a = 1620 + i * 82;
            const wide = kind === 'balloon';
            return (
              <Card key={title} x={x} y={y} w={wide ? 470 : 300} h={wide ? 236 : 252} rot={rot}
                opacity={interpolate(frame, [a, a + 34], [0, 1], clamp)} title={title}
                stamp="UNPROVEN" stampOp={interpolate(frame, [a + 52, a + 72], [0, 1], clamp)}>
                <TheoryIcon kind={kind} />
              </Card>
            );
          })}
          <Stamp y={292} text="NO SINGLE EXPLANATION FITS" width={620} fontSize={31}
            opacity={interpolate(frame, [2010, 2034], [0, 1], clamp)}
            scale={interpolate(frame, [2010, 2034], [1.35, 1], clamp)} />
        </ParallaxLayer>
      </FrameShell>
    </AbsoluteFill>
  );
};
// BEAT 6 CLOSING 2100-2400
const Scene6 = () => {
  const frame = useCurrentFrame();
  const cam = makeCam(frame, 2100, 2400, 30, -24, -8, 20, 0.04, 0.12);
  const op = interpolate(frame, [2090, 2114], [0, 1], clamp);
  const titleOp = interpolate(frame, [2258, 2296], [0, 1], clamp);
  const melt = interpolate(frame, [2140, 2340], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <FrameShell cam={cam} frame={frame} moonX={360} moonY={196} horizonY={700}>
        <ParallaxLayer cam={cam} depth={DEPTH.MAIN}>
          <path d="M-300,820 Q360,730 1020,850 L1020,1320 L-300,1320 Z" fill="url(#snowG)" opacity={1 - melt * 0.35} />
          <PrintLine x0={360} y0={800} x1={360} y1={1160} n={9} progress={1} s0={0.55} s1={1.55} glowLast={false} />
          <ellipse cx={360} cy={1010} rx={240 + melt * 180} ry={90 + melt * 60} fill="#7fa3cc" opacity={melt * 0.4} filter="url(#fogSoft)" />
          {['ANIMAL?', 'HOAX?', 'BALLOON?'].map((q, i) => (
            <g key={q} opacity={fadeWin(frame, 2136 + i * 40, 2166 + i * 40, 2246, 2276)}>
              <rect x={96 + i * 184} y={430} width={164} height={64} fill="#0d1c33" opacity={0.9} stroke="#8fa9c9" strokeWidth={2} />
              <text x={178 + i * 184} y={472} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={27} fill={CREAM}>{q}</text>
            </g>
          ))}
          <g opacity={titleOp}>
            <rect x={56} y={300} width={608} height={196} fill="#04070f" opacity={0.72} />
            <text x={360} y={382} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={56} fill={CREAM} letterSpacing={3}>FOOTPRINTS</text>
            <text x={360} y={452} textAnchor="middle" fontFamily={MONO} fontWeight="bold" fontSize={56} fill={CREAM} letterSpacing={3}>IN THE SNOW</text>
            <rect x={250} y={472} width={220} height={5} fill={RED} />
          </g>
          <BigText y={552} text="THE SNOW MELTED." size={31} color={CREAM} opacity={interpolate(frame, [2310, 2342], [0, 1], clamp)} />
          <BigText y={594} text="THE PRINTS NEVER" size={26} color={CREAM} opacity={interpolate(frame, [2336, 2370], [0, 1], clamp)} />
          <BigText y={636} text="EXPLAINED THEMSELVES." size={26} color={CREAM} opacity={interpolate(frame, [2336, 2370], [0, 1], clamp)} />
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
export const ZelvaDevil = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-devil.mp3')} />
      {frame < 315 && <Scene1 />}
      {frame >= 300 && frame < 920 && <Scene2 />}
      {frame >= 905 && frame < 1365 && <Scene3 />}
      {frame >= 1350 && frame < 1585 && <Scene4 />}
      {frame >= 1570 && frame < 2105 && <Scene5 />}
      {frame >= 2090 && <Scene6 />}
      <Captions />
    </AbsoluteFill>
  );
};
