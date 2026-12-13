import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {WORDS, PHRASES} from './words_lighthouse';
import {clamp, fadeWin, Stars} from './zelva_shared';

// Ep15 THE LIGHTHOUSE — Flannan Isles (83.3s, 2500 frames @30fps)
// Night File 3D style: dark scene, single light source, red = subject,
// faceless figures, evidence inserts, typewriter date stamps.
// Beats: 1 hook 0-244 | 2 station/names 234-828 | 3 log/slate 818-1303 |
// 4 midnight steamer + sim inset 1293-1498 | 5 Hesperus/station 1488-1939 |
// 6 Muirhead wave 1929-2196 | 7 closing + title 2186-2500

const RED = '#e11d2e';
const CREAM = '#f3ead8';
const GOLD = '#ffd21f';
const MONO = 'Courier New, monospace';

const DateStamp = ({line1, line2, opacity = 1}) => (
  <g opacity={opacity} fontFamily={MONO} fontWeight={700}>
    <text x={44} y={96} fontSize={34} fill={CREAM} letterSpacing={2}>{line1}</text>
    <text x={44} y={140} fontSize={26} fill="#9fb3c8" letterSpacing={2}>{line2}</text>
    <line x1={44} y1={158} x2={340} y2={158} stroke={RED} strokeWidth={4} />
  </g>
);

const BigText = ({y, text, size = 40, color = '#f5f7fa', opacity = 1}) => (
  <text x={360} y={y} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={size}
    fill={color} stroke="#04060f" strokeWidth={6} opacity={opacity}
    style={{paintOrder: 'stroke'}}>{text}</text>
);

const Lantern = ({x, y, frame, s = 1}) => {
  const flick = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={135} fill="#ffb84d" opacity={0.14 * flick} />
      <circle r={62} fill="#ffb84d" opacity={0.24 * flick} />
      <rect x={-13} y={-26} width={26} height={40} rx={5} fill="#1a1206" stroke="#ffb84d" strokeWidth={3} />
      <circle cy={-6} r={9} fill="#ffd98a" opacity={flick} />
      <line x1={0} y1={-26} x2={0} y2={-44} stroke="#ffb84d" strokeWidth={4} />
    </g>
  );
};

// faceless figure: red = subject, near-black with red rim = witness/keeper
const Figure = ({x, y, s = 1, subject = false, arm = 0, bob = 0, opacity = 1, rot = 0}) => {
  const fill = subject ? RED : '#0a0e16';
  const stroke = subject ? '#ff5a68' : 'rgba(225,29,46,0.55)';
  return (
    <g transform={`translate(${x},${y + bob}) rotate(${rot}) scale(${s})`} opacity={opacity}>
      {subject && <circle cy={-95} r={86} fill={RED} opacity={0.18} />}
      <circle cy={-168} r={30} fill={fill} stroke={stroke} strokeWidth={3} />
      <path d="M-34,0 L-26,-118 Q0,-138 26,-118 L34,0 Z" fill={fill} stroke={stroke} strokeWidth={3} />
      <line x1={-24} y1={-108} x2={-58} y2={-108 + arm} stroke={fill} strokeWidth={17} strokeLinecap="round" />
      <line x1={24} y1={-108} x2={58} y2={-108 - arm} stroke={fill} strokeWidth={17} strokeLinecap="round" />
    </g>
  );
};

const Sea = ({frame, y = 880, storm = 0}) => {
  const w = Math.sin(frame * 0.1) * (8 + storm * 16);
  return (
    <g>
      <rect x={0} y={y} width={720} height={1280 - y} fill="#060d1a" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} stroke={storm ? '#385d87' : '#2c4a6e'} strokeWidth={6} fill="none" strokeLinecap="round"
          opacity={0.78 - i * 0.13}
          d={`M-20,${y + 42 + i * 74 + (i % 2 ? -w : w)} Q110,${y + 8 + i * 74 + (i % 2 ? -w : w)} 240,${y + 42 + i * 74 + (i % 2 ? -w : w)} T500,${y + 42 + i * 74 + (i % 2 ? -w : w)} T760,${y + 42 + i * 74 + (i % 2 ? -w : w)}`} />
      ))}
    </g>
  );
};

const Rain = ({frame, opacity = 0.6, count = 22}) => (
  <g stroke="#9fb3c8" strokeWidth={4} strokeLinecap="round" opacity={opacity}>
    {Array.from({length: count}).map((_, i) => {
      const x = 20 + i * (700 / count);
      const y = 180 + ((i * 73 + frame * 11) % 720);
      return <line key={i} x1={x} y1={y} x2={x - 20} y2={y + 54} />;
    })}
  </g>
);

const SkyDark = () => (<>
  <defs>
    <linearGradient id="nfsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#04060f" /><stop offset="100%" stopColor="#101d33" />
    </linearGradient>
    <radialGradient id="vig" cx="50%" cy="46%" r="75%">
      <stop offset="62%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.58" />
    </radialGradient>
    <radialGradient id="beamGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff7cc" stopOpacity="0.95" />
      <stop offset="35%" stopColor="#ffd21f" stopOpacity="0.45" />
      <stop offset="100%" stopColor="#ffd21f" stopOpacity="0" />
    </radialGradient>
  </defs>
  <rect width={720} height={1280} fill="url(#nfsky)" />
  <Stars />
  <circle cx={612} cy={112} r={28} fill="#dfe6f2" opacity={0.7} />
  <circle cx={612} cy={112} r={62} fill="#dfe6f2" opacity={0.1} />
</>);

const Grain = ({frame}) => (
  <g fill="#ffffff">
    {Array.from({length: 70}).map((_, i) => {
      const x = ((i * 173 + frame * 37) % 720);
      const y = ((i * 311 + frame * 53) % 1280);
      return <circle key={i} cx={x} cy={y} r={1.3} opacity={0.05 + ((i * 7) % 5) * 0.02} />;
    })}
    <rect width={720} height={1280} fill="url(#vig)" />
  </g>
);

const Evidence = ({x, y, w, h, title, lines, rot = -2, opacity = 1, stamp}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={CREAM} />
    <rect x={-w / 2} y={-h / 2} width={w} height={54} fill="#1c2433" />
    <text x={0} y={-h / 2 + 37} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={26} fill={CREAM} letterSpacing={2}>{title}</text>
    {lines.map((ln, i) => (
      <text key={i} x={-w / 2 + 28} y={-h / 2 + 108 + i * 48} fontFamily={MONO} fontWeight={700}
        fontSize={ln.size || 27} fill={ln.color || '#26303f'}>{ln.text}</text>
    ))}
    {stamp && (
      <g transform={`rotate(-11) translate(0,${h / 2 - 58})`}>
        <rect x={-150} y={-34} width={300} height={62} fill="none" stroke={RED} strokeWidth={6} rx={6} />
        <text y={12} textAnchor="middle" fontFamily={MONO} fontWeight={900} fontSize={38}
          fill={RED} letterSpacing={4}>{stamp}</text>
      </g>
    )}
  </g>
);

// Chalkboard slate card for Dec 15 9AM weather notes
const SlateCard = ({x, y, w, h, title, lines, rot = 1.6, opacity = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} rx={10}
      fill="#3a2a1c" stroke="#5c432d" strokeWidth={4} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="#141b24" />
    <line x1={-w / 2 + 24} y1={-h / 2 + 58} x2={w / 2 - 24} y2={-h / 2 + 58}
      stroke="#9fb3c8" strokeWidth={2} strokeDasharray="8 6" opacity={0.6} />
    <text x={0} y={-h / 2 + 40} textAnchor="middle" fontFamily={MONO} fontWeight={700}
      fontSize={26} fill={GOLD} letterSpacing={2}>{title}</text>
    {lines.map((ln, i) => (
      <text key={i} x={-w / 2 + 28} y={-h / 2 + 106 + i * 48} fontFamily={MONO} fontWeight={700}
        fontSize={ln.size || 26} fill={ln.color || '#e2e9f2'} opacity={0.92}>{ln.text}</text>
    ))}
  </g>
);

// Lighthouse tower on a rocky cliff island:
// tapered white tower with dark bands, gallery railing, lamp room, cupola, rotating beam when lit
const Lighthouse = ({x = 360, y = 890, s = 1, lit = false, frame = 0, beamOpacity = 1}) => {
  const phase = frame * 0.065;
  const dir = Math.cos(phase);
  const front = Math.max(0, Math.sin(phase));
  const flick = 0.92 + 0.08 * Math.sin(frame * 0.8);
  const bOp = lit ? beamOpacity * flick : 0;
  const towerFill = lit && beamOpacity > 0.2 ? '#dde5f0' : '#96a5b8';

  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* Rotating light beam behind/around lamp room */}
      {bOp > 0.01 && (
        <g transform="translate(0,-468)" opacity={bOp}>
          <polygon
            points={`0,0 ${dir * 620},${-115 + Math.sin(phase) * 28} ${dir * 620},${105 + Math.sin(phase) * 28}`}
            fill="#ffd966" opacity={0.28 + 0.12 * Math.abs(dir)} />
          <polygon
            points={`0,0 ${dir * 520},${-52 + Math.sin(phase) * 20} ${dir * 520},${48 + Math.sin(phase) * 20}`}
            fill="#fff5bf" opacity={0.26} />
          <polygon
            points={`0,0 ${-dir * 460},${-88 - Math.sin(phase) * 20} ${-dir * 460},${82 - Math.sin(phase) * 20}`}
            fill="#ffd21f" opacity={0.14} />
          <circle r={165 * (0.7 + 0.45 * front)} fill="url(#beamGlow)" opacity={0.55 + 0.4 * front} />
          <circle r={62 * (0.8 + 0.35 * front)} fill="#ffe680" opacity={0.32 + 0.28 * front} />
        </g>
      )}

      {/* Rocky cliff island */}
      <path d="M-295,36 L-248,-24 L-196,-68 L-142,-104 L-92,-134 L94,-134 L152,-98 L212,-58 L268,-14 L300,36 Z"
        fill="#0d1524" stroke="#2c415e" strokeWidth={4} />
      <path d="M-196,-68 L-120,-104 L-92,-134 L-22,-134 L-55,-65 L-138,-20 Z"
        fill="#16233a" opacity={0.75} />
      <path d="M40,-134 L94,-134 L152,-98 L195,-42 L92,-38 L52,-88 Z"
        fill="#080d17" opacity={0.85} />
      <path d="M-112,-132 L112,-132" stroke="#455d7a" strokeWidth={4} />

      {/* Small keeper's station cottage beside tower */}
      <g transform="translate(76,-132)">
        <rect x={-32} y={-44} width={64} height={44} fill="#182336" stroke="#3c5270" strokeWidth={3} />
        <polygon points="-38,-44 0,-66 38,-44" fill="#101827" stroke="#3c5270" strokeWidth={3} />
        <rect x={-16} y={-32} width={13} height={15} fill={bOp > 0.2 ? '#ffb84d' : '#070b14'}
          stroke="#4d6482" strokeWidth={1.5} />
        <rect x={6} y={-32} width={13} height={15} fill={bOp > 0.2 ? '#ffb84d' : '#070b14'}
          stroke="#4d6482" strokeWidth={1.5} />
      </g>

      {/* Tapered white lighthouse tower */}
      <path d="M-44,-132 L-26,-430 L26,-430 L44,-132 Z" fill={towerFill} stroke="#4d627d" strokeWidth={3} />

      {/* Dark horizontal bands matched to tower taper */}
      <path d="M-39,-208 L-36.3,-256 L36.3,-256 L39,-208 Z" fill="#182233" />
      <path d="M-32.3,-322 L-29.7,-368 L29.7,-368 L32.3,-322 Z" fill="#182233" />
      <rect x={-48} y={-146} width={96} height={16} rx={2} fill="#1c2738" />

      {/* 3D cylindrical shadow on right side of tower */}
      <path d="M8,-430 L26,-430 L44,-132 L14,-132 Z" fill="#070e1c" opacity={0.36} />

      {/* Tower doorway & slit windows */}
      <path d="M-11,-132 L-11,-162 A11,11 0 0 1 11,-162 L11,-132 Z" fill="#0a101c" stroke="#3a4e68" strokeWidth={2} />
      <rect x={-4} y={-292} width={8} height={18} rx={2} fill={bOp > 0.2 ? '#ffcf66' : '#0a101c'} />
      <rect x={-4} y={-398} width={8} height={16} rx={2} fill={bOp > 0.2 ? '#ffcf66' : '#0a101c'} />

      {/* Gallery deck & railing */}
      <path d="M-38,-430 L38,-430 L32,-418 L-32,-418 Z" fill="#1d2a3d" stroke="#536b8a" strokeWidth={2} />
      <rect x={-42} y={-440} width={84} height={10} rx={2} fill="#24344d" stroke="#5e7899" strokeWidth={2} />
      <line x1={-40} y1={-456} x2={40} y2={-456} stroke="#7d96b5" strokeWidth={3} />
      {[-38, -25, -12, 0, 12, 25, 38].map((rx, i) => (
        <line key={i} x1={rx} y1={-440} x2={rx} y2={-456} stroke="#637b99" strokeWidth={2.4} />
      ))}

      {/* Lamp room */}
      <rect x={-24} y={-452} width={48} height={12} fill="#182233" />
      <rect x={-22} y={-490} width={44} height={38}
        fill={bOp > 0.05 ? '#ffe175' : '#0b1322'}
        stroke="#4f6685" strokeWidth={2.5} />
      {bOp > 0.05 && (
        <circle cx={0} cy={-471} r={14} fill="#ffffff" opacity={0.9 * bOp} />
      )}
      {[-11, 0, 11].map((mx, i) => (
        <line key={i} x1={mx} y1={-490} x2={mx} y2={-452} stroke="#1a2436" strokeWidth={2.4} />
      ))}
      <line x1={-22} y1={-471} x2={22} y2={-471} stroke="#1a2436" strokeWidth={2.4} />

      {/* Cupola dome & finial */}
      <path d="M-26,-490 Q0,-518 26,-490 Z" fill="#182233" stroke="#5c7494" strokeWidth={2.5} />
      <circle cx={0} cy={-511} r={4.5} fill="#8aa3c2" />
      <line x1={0} y1={-515} x2={0} y2={-532} stroke="#8aa3c2" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

// Steamship silhouette (passing steamer / relief tender Hesperus)
const Steamer = ({x, y, s = 1, flip = false, frame = 0, opacity = 1}) => {
  const bob = Math.sin(frame * 0.08) * 3;
  const tilt = Math.sin(frame * 0.06) * 1.8;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s}) rotate(${tilt})`} opacity={opacity}>
      {/* Smoke trail */}
      {[0, 1, 2, 3].map((i) => {
        const dx = -16 - i * 28 - ((frame * 0.9) % 18);
        const dy = -112 - i * 11;
        return <circle key={i} cx={dx} cy={dy} r={11 + i * 5} fill="#4d6078" opacity={0.38 - i * 0.08} />;
      })}
      {/* Smokestack */}
      <rect x={-16} y={-106} width={22} height={64} fill="#182336" stroke="#4f6885" strokeWidth={2.5} />
      <rect x={-16} y={-96} width={22} height={14} fill={RED} opacity={0.78} />
      {/* Masts */}
      <line x1={58} y1={-32} x2={58} y2={-114} stroke="#4b627d" strokeWidth={4} />
      <line x1={-66} y1={-28} x2={-66} y2={-92} stroke="#4b627d" strokeWidth={3.5} />
      <circle cx={58} cy={-112} r={4} fill="#ffd98a" opacity={0.9} />
      {/* Deckhouse */}
      <rect x={-52} y={-48} width={96} height={26} rx={3} fill="#121d2e" stroke="#455c78" strokeWidth={2.5} />
      {[-34, -14, 6, 26].map((px, i) => (
        <circle key={i} cx={px} cy={-35} r={3.4} fill="#ffcf66" opacity={0.85} />
      ))}
      {/* Hull */}
      <path d="M-128,-22 L124,-22 L144,-28 L112,24 L-106,24 Z" fill="#0d1626" stroke="#516c8c" strokeWidth={3.5} />
      <line x1={-118} y1={0} x2={122} y2={0} stroke={RED} strokeWidth={3} opacity={0.7} />
    </g>
  );
};

// Stopped wall clock for Scene 5
const StoppedClock = ({x, y, r = 56, highlight = 0}) => (
  <g transform={`translate(${x},${y})`}>
    {highlight > 0.05 && (
      <circle r={r + 16} fill="none" stroke={RED} strokeWidth={5} opacity={highlight} />
    )}
    {/* Motionless pendulum */}
    <line x1={0} y1={r - 4} x2={0} y2={r + 54} stroke="#8f7a56" strokeWidth={4} />
    <circle cx={0} cy={r + 58} r={12} fill="#b59862" stroke="#5e4b2c" strokeWidth={3} />
    {/* Clock casing & face */}
    <circle r={r} fill="#2c2116" stroke="#7d6442" strokeWidth={5} />
    <circle r={r - 8} fill={CREAM} />
    {Array.from({length: 12}).map((_, i) => {
      const a = (i * 30 * Math.PI) / 180;
      const x1 = Math.sin(a) * (r - 17);
      const y1 = -Math.cos(a) * (r - 17);
      const x2 = Math.sin(a) * (r - 11);
      const y2 = -Math.cos(a) * (r - 11);
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1c2433" strokeWidth={i % 3 === 0 ? 3.5 : 2} />;
    })}
    {/* Frozen hands (stopped) */}
    <line x1={0} y1={0} x2={-18} y2={-22} stroke="#141a24" strokeWidth={5} strokeLinecap="round" />
    <line x1={0} y1={0} x2={26} y2={-12} stroke="#141a24" strokeWidth={3.5} strokeLinecap="round" />
    <circle r={5} fill={RED} />
  </g>
);

// 1 HOOK (0-244): dark lighthouse on cliff, storm sea, text, 3 faceless figures fade out
const Scene1 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 0, 10, 234, 244);
  const push = 1 + interpolate(frame, [0, 244], [0, 0.07], clamp);
  const figOp = interpolate(frame, [70, 165], [0.88, 0], clamp);
  const darkText = interpolate(frame, [130, 165], [0, 1], clamp);
  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <DateStamp line1="DEC 1900" line2="SCOTTISH ISLAND" />
        <g transform={`translate(360,880) scale(${push}) translate(-360,-880)`}>
          <Lighthouse x={360} y={885} s={0.94} lit={false} frame={frame} />
        </g>
        <g opacity={figOp}>
          <Figure x={235} y={870} s={0.56} bob={Math.sin(frame * 0.08) * 3} />
          <Figure x={360} y={860} s={0.6} subject bob={Math.sin(frame * 0.08 + 1.5) * 3} />
          <Figure x={485} y={870} s={0.56} bob={Math.sin(frame * 0.08 + 3) * 3} />
        </g>
        <Sea frame={frame} y={900} storm={1} />
        <Rain frame={frame} opacity={0.55} />
        <BigText y={272} text="THREE KEEPERS VANISHED" size={40} />
        <BigText y={332} text="THE TOWER WENT DARK" size={42} color={RED} opacity={0.35 + 0.65 * darkText} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 2 STATION & NAMES (234-828): lit lighthouse, DateStamp, BARELY A YEAR OLD,
// 3 figures DUCAT / MARSHALL / McARTHUR (one red subject), COVERING FOR WILLIAM ROSS — SICK LEAVE
const Scene2 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 234, 244, 818, 828);
  const yearOld = fadeWin(frame, 385, 408, 495, 515);
  const namesHeader = fadeWin(frame, 505, 525, 678, 695);
  const covering = interpolate(frame, [688, 712], [0, 1], clamp);

  const ducatIn = interpolate(frame, [510, 535], [0, 1], clamp);
  const marshallIn = interpolate(frame, [565, 590], [0, 1], clamp);
  const mcarthurIn = interpolate(frame, [618, 645], [0, 1], clamp);
  const bob = Math.sin(frame * 0.07) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <DateStamp line1="DEC 1900" line2="EILEAN MOR, FLANNAN ISLES" />
        <Lighthouse x={360} y={805} s={0.78} lit={true} frame={frame} />
        <Sea frame={frame} y={815} storm={0.2} />
        <rect x={0} y={945} width={720} height={335} fill="#080e1a" opacity={0.85} />

        {/* Three keepers on rocky foreground */}
        <g opacity={ducatIn}>
          <Figure x={155} y={935} s={0.84} arm={18} bob={bob} />
          <text x={155} y={978} textAnchor="middle" fontFamily={MONO} fontWeight={700}
            fontSize={24} fill={CREAM} letterSpacing={2}>DUCAT</text>
        </g>
        <g opacity={marshallIn}>
          <Figure x={360} y={935} s={0.84} arm={-14} bob={Math.sin(frame * 0.07 + 1.8) * 3} />
          <text x={360} y={978} textAnchor="middle" fontFamily={MONO} fontWeight={700}
            fontSize={24} fill={CREAM} letterSpacing={2}>MARSHALL</text>
        </g>
        <g opacity={mcarthurIn}>
          <Figure x={565} y={935} s={0.88} subject arm={-22} bob={Math.sin(frame * 0.07 + 3.4) * 3} />
          <text x={565} y={978} textAnchor="middle" fontFamily={MONO} fontWeight={700}
            fontSize={24} fill={GOLD} letterSpacing={2}>McARTHUR</text>
        </g>

        {/* Beat text kept clear of caption zone */}
        <g opacity={yearOld}>
          <BigText y={278} text="BARELY A YEAR OLD" size={44} color={GOLD} />
        </g>
        <g opacity={namesHeader}>
          <BigText y={278} text="THREE KEEPERS ON DUTY" size={38} />
        </g>
        <g opacity={covering}>
          <BigText y={268} text="COVERING FOR WILLIAM ROSS" size={34} />
          <BigText y={322} text="— SICK LEAVE" size={40} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 3 LOG & SLATE (818-1303): Evidence KEEPERS LOG DEC 13, slate DEC 15 9AM weather notes,
// lamp trimmed / lens cleaned / ready to light, beam ON then STOPS
const Scene3 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 818, 828, 1293, 1303);
  const logOp = fadeWin(frame, 826, 848, 948, 972);
  const slateOp = fadeWin(frame, 956, 982, 1138, 1162);
  const readyOp = interpolate(frame, [1152, 1178], [0, 1], clamp);
  const beamOp = interpolate(frame, [1145, 1170], [0, 1], clamp) *
    interpolate(frame, [1252, 1272], [1, 0], clamp);
  const stoppedOp = interpolate(frame, [1256, 1276], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <DateStamp line1="DEC 13 – 15, 1900" line2="THE LAST RECORDS" />
        <Lighthouse x={360} y={885} s={0.9} lit={beamOp > 0.01} frame={frame} beamOpacity={beamOp} />
        <Sea frame={frame} y={900} storm={0.25} />

        {/* Evidence card: Keepers Log Dec 13 */}
        <Evidence x={360} y={505} w={560} h={345} title="KEEPERS LOG — EILEAN MOR"
          rot={-1.8} opacity={logOp} lines={[
            {text: 'DEC 12 ... HEAVY GALES', size: 26},
            {text: 'DEC 13 ... LAST ENTRY', size: 28, color: RED},
            {text: 'DEC 14 ...', size: 26},
            {text: '(NO FURTHER ENTRIES)', size: 24, color: '#7a7466'},
          ]} />

        {/* Slate: Dec 15 9AM weather notes */}
        <SlateCard x={360} y={505} w={570} h={345} title="SLATE — DEC 15, 9:00 AM"
          rot={1.5} opacity={slateOp} lines={[
            {text: 'SATURDAY, DEC 15 — 9AM', size: 26, color: CREAM},
            {text: 'WEATHER NOTES CHALKED', size: 26, color: '#9fb3c8'},
            {text: 'MORNING WORK COMPLETED', size: 26, color: CREAM},
            {text: 'READY TO COPY TO LOG', size: 24, color: '#9fb3c8'},
          ]} />

        {/* Lamp trimmed, lens cleaned, ready to light -> beam cuts out */}
        <BigText y={268} text="LAMP TRIMMED • LENS CLEANED" size={32} opacity={readyOp} />
        <BigText y={322} text="READY TO LIGHT" size={42} color={GOLD} opacity={readyOp * (1 - stoppedOp)} />
        <BigText y={322} text="NO LIGHT CAME ON" size={42} color={RED} opacity={stoppedOp} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 4 MIDNIGHT STEAMER (1293-1498): steamer passes, lighthouse DARK,
// text MIDNIGHT, DEC 15 / NO LIGHT AT ALL + simulation image inset 1330-1470 with slow zoom
const Scene4 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1293, 1303, 1488, 1498);
  const shipX = interpolate(frame, [1293, 1498], [-90, 810], clamp);
  const simOp = fadeWin(frame, 1330, 1350, 1450, 1470);
  const zoom = 1 + interpolate(frame, [1330, 1470], [0, 0.09], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <DateStamp line1="DEC 15, 1900" line2="MIDNIGHT" />
        <Lighthouse x={515} y={860} s={0.76} lit={false} frame={frame} />
        <Steamer x={shipX} y={888} s={0.78} frame={frame} />
        <Sea frame={frame} y={905} storm={0.3} />
        <BigText y={268} text="MIDNIGHT, DEC 15" size={42} />
        <BigText y={328} text="NO LIGHT AT ALL" size={46} color={RED} />
        <Grain frame={frame} />
      </svg>
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 390, opacity: simOp}}>
        <div style={{
          width: 624, height: 352, overflow: 'hidden', borderRadius: 14,
          border: '5px solid #f3ead8', boxShadow: '0 12px 34px rgba(0,0,0,0.72)',
        }}>
          <Img src={staticFile('lighthouse-sim.jpg')}
            style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`}} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// 5 HESPERUS DEC 26 (1488-1939): relief ship arrives, Joseph Moore with lantern enters empty station:
// empty beds, dead fire, stopped clock, TWO SETS OF OUTDOOR CLOTHING MISSING
const Scene5 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1488, 1498, 1929, 1939);
  const interior = interpolate(frame, [1600, 1626], [0, 1], clamp);
  const shipX = interpolate(frame, [1488, 1620], [110, 295], clamp);

  const emptyHeader = fadeWin(frame, 1612, 1632, 1696, 1714);
  const cluesHeader = fadeWin(frame, 1705, 1724, 1826, 1844);
  const clothesOp = interpolate(frame, [1836, 1858], [0, 1], clamp);
  const bedHl = fadeWin(frame, 1700, 1716, 1742, 1760);
  const fireHl = fadeWin(frame, 1738, 1756, 1788, 1806);
  const clockHl = fadeWin(frame, 1788, 1806, 1840, 1860);
  const mooreX = interpolate(frame, [1605, 1690], [120, 215], clamp);
  const bob = Math.sin(frame * 0.08) * 3;

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <DateStamp line1="DEC 26, 1900" line2="RELIEF TENDER HESPERUS" />

        {/* Part A: Hesperus arrives at dark island */}
        <g opacity={1 - interior}>
          <Lighthouse x={520} y={850} s={0.78} lit={false} frame={frame} />
          <Steamer x={shipX} y={890} s={0.92} frame={frame} />
          <Sea frame={frame} y={905} storm={0.2} />
          <BigText y={268} text="RELIEF SHIP HESPERUS" size={40} />
          <BigText y={322} text="ARRIVED DECEMBER 26" size={36} color={GOLD} />
        </g>

        {/* Part B: Joseph Moore with lantern inside empty station */}
        <g opacity={interior}>
          {/* Room interior frame (y=325..915, well clear of bottom 250px caption zone) */}
          <rect x={48} y={325} width={624} height={585} rx={10} fill="#0e1624" stroke="#3c526e" strokeWidth={5} />
          {/* Floor */}
          <rect x={51} y={785} width={618} height={122} fill="#141e30" />
          <line x1={50} y1={785} x2={670} y2={785} stroke="#2f435e" strokeWidth={3} />

          {/* Empty beds (left-back) */}
          <g transform="translate(70,575)">
            {bedHl > 0.05 && (
              <rect x={-10} y={-16} width={202} height={134} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={bedHl} />
            )}
            <rect x={0} y={14} width={182} height={86} rx={4} fill="#1f2d42" stroke="#47607d" strokeWidth={3} />
            <rect x={8} y={24} width={166} height={36} rx={4} fill="#2c3e59" />
            <rect x={12} y={8} width={56} height={24} rx={8} fill={CREAM} opacity={0.82} />
            <rect x={0} y={0} width={14} height={112} fill="#3c4f69" />
            <rect x={168} y={28} width={14} height={84} fill="#3c4f69" />
            <text x={91} y={86} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={18} fill="#9fb3c8">EMPTY BEDS</text>
          </g>

          {/* Stopped wall clock (center-top) */}
          <StoppedClock x={360} y={428} r={54} highlight={clockHl} />

          {/* Dead fire / cold hearth (center-bottom) */}
          <g transform="translate(360,720)">
            {fireHl > 0.05 && (
              <rect x={-96} y={-92} width={192} height={154} rx={10} fill="none" stroke={GOLD} strokeWidth={4} opacity={fireHl} />
            )}
            <rect x={-82} y={-78} width={164} height={134} fill="#1a2434" stroke="#455b78" strokeWidth={4} />
            <rect x={-94} y={-88} width={188} height={16} rx={3} fill="#2a3a52" />
            <path d="M-54,56 L-54,-22 A54,48 0 0 1 54,-22 L54,56 Z" fill="#070b14" />
            {/* Cold grey ash mound & charred unlit logs */}
            <ellipse cx={0} cy={46} rx={44} ry={12} fill="#3a4554" />
            <line x1={-32} y1={46} x2={28} y2={26} stroke="#242b36" strokeWidth={11} strokeLinecap="round" />
            <line x1={-24} y1={28} x2={34} y2={48} stroke="#1c222b" strokeWidth={11} strokeLinecap="round" />
            <text x={0} y={-50} textAnchor="middle" fontFamily={MONO} fontWeight={700}
              fontSize={17} fill="#9fb3c8">DEAD FIRE</text>
          </g>

          {/* Coat rack (right wall): 1 coat left, 2 hooks empty */}
          <g transform="translate(555,510)">
            <rect x={-82} y={-10} width={164} height={16} rx={3} fill="#3b2b1d" stroke="#664b32" strokeWidth={2.5} />
            {/* 1 remaining oilskin coat on left hook */}
            <circle cx={-50} cy={12} r={5} fill="#8a7456" />
            <path d="M-66,22 L-34,22 L-24,132 L-76,132 Z" fill="#2c3a4d" stroke="#536a87" strokeWidth={2.5} />
            {/* 2 missing coats (empty hooks) */}
            <circle cx={6} cy={12} r={5} fill="#8a7456" />
            <circle cx={56} cy={12} r={5} fill="#8a7456" />
            <path d="M-6,26 L18,26 L22,126 L-10,126 Z" fill="none" stroke="#5c6e85" strokeWidth={2.5} strokeDasharray="8 6" opacity={0.65} />
            <path d="M44,26 L68,26 L72,126 L40,126 Z" fill="none" stroke="#5c6e85" strokeWidth={2.5} strokeDasharray="8 6" opacity={0.65} />
            <ellipse cx={31} cy={76} rx={58} ry={68} fill="none" stroke={RED} strokeWidth={6} opacity={clothesOp} />
          </g>

          {/* Joseph Moore with lantern illuminating the empty station */}
          <Figure x={mooreX} y={880} s={0.95} arm={-34} bob={bob} />
          <Lantern x={mooreX + 66} y={764 + bob} frame={frame} s={1.15} />
          <text x={mooreX} y={904} textAnchor="middle" fontFamily={MONO} fontWeight={700}
            fontSize={20} fill={GOLD} letterSpacing={1}>J. MOORE</text>

          {/* Status text above room (y=235..292, clear of DateStamp & room) */}
          <g opacity={emptyHeader}>
            <BigText y={238} text="JOSEPH MOORE FOUND" size={34} />
            <BigText y={288} text="THE STATION EMPTY" size={42} color={RED} />
          </g>
          <g opacity={cluesHeader}>
            <BigText y={238} text="EMPTY BEDS • DEAD FIRE" size={34} />
            <BigText y={288} text="THE CLOCKS HAD STOPPED" size={38} color={GOLD} />
          </g>
          <g opacity={clothesOp}>
            <BigText y={238} text="TWO SETS OF OUTDOOR" size={36} />
            <BigText y={288} text="CLOTHING MISSING" size={42} color={RED} />
          </g>
        </g>

        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 6 MUIRHEAD CONCLUSION (1929-2196): west landing cliff, huge wave crashing over landing/crane,
// three figures swept silhouette, text SWEPT AWAY BY A HUGE WAVE?
const Scene6 = () => {
  const frame = useCurrentFrame();
  const op = fadeWin(frame, 1929, 1939, 2186, 2196);
  const surge = interpolate(frame, [1960, 2120], [0, 1], clamp);
  const waveX = interpolate(frame, [1945, 2140], [320, -45], clamp);
  const waveH = interpolate(frame, [1945, 2100], [0.55, 1.15], clamp);
  const sweep = interpolate(frame, [2015, 2150], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <DateStamp line1="THE INQUIRY" line2="WEST LANDING, EILEAN MOR" />

        {/* Steep West Landing rocky cliff on left */}
        <path d="M-20,470 L120,490 L195,620 L345,745 L370,795 L340,940 L-20,940 Z"
          fill="#0d1524" stroke="#314766" strokeWidth={4} />
        <path d="M-20,540 L100,565 L175,675 L285,755 L230,930 L-20,930 Z"
          fill="#152238" opacity={0.75} />

        {/* West Landing crane / derrick & supply gear crate */}
        <g transform="translate(225,745)">
          <rect x={-16} y={-140} width={16} height={140} fill="#25344a" stroke="#536b8a" strokeWidth={3} />
          <line x1={-6} y1={-132} x2={120} y2={-198} stroke="#4e6685" strokeWidth={11} strokeLinecap="round" />
          <line x1={-8} y1={-138} x2={-58} y2={0} stroke="#364a66" strokeWidth={8} />
          <line x1={116} y1={-194} x2={116} y2={-58} stroke="#9fb3c8" strokeWidth={3} strokeDasharray="6 4" />
          {/* Gear crate on ledge */}
          <rect x={36} y={-44} width={66} height={44} fill="#3a2a1b" stroke="#75593b" strokeWidth={3} />
          <line x1={36} y1={-44} x2={102} y2={0} stroke="#5c442d" strokeWidth={3} />
          <line x1={102} y1={-44} x2={36} y2={0} stroke="#5c442d" strokeWidth={3} />
        </g>

        {/* Three figures swept by the wave */}
        <Figure
          x={255 + sweep * 135}
          y={742 - sweep * 85 + Math.sin(frame * 0.16) * 8}
          s={0.62}
          rot={sweep * 38}
          arm={36}
          opacity={1 - sweep * 0.25}
        />
        <Figure
          x={318 + sweep * 155}
          y={754 - sweep * 115 + Math.sin(frame * 0.16 + 1.4) * 8}
          s={0.66}
          subject
          rot={sweep * -32}
          arm={-40}
          opacity={1 - sweep * 0.2}
        />
        <Figure
          x={376 + sweep * 145}
          y={768 - sweep * 68 + Math.sin(frame * 0.16 + 2.8) * 8}
          s={0.6}
          rot={sweep * 46}
          arm={30}
          opacity={1 - sweep * 0.3}
        />

        {/* Huge towering wave crashing over landing & crane */}
        <g transform={`translate(${waveX},910) scale(1,${waveH})`}>
          <path
            d="M840,60 L840,-280 C660,-395 455,-415 330,-300 C255,-230 275,-135 375,-165 C315,-225 365,-295 465,-260 C340,-185 240,-105 160,-55 L110,60 Z"
            fill="#143252" stroke="#6aa0cc" strokeWidth={6} opacity={0.92} />
          <path
            d="M820,40 L820,-185 C630,-285 450,-280 320,-175 C235,-108 180,-45 120,40 Z"
            fill="#0b1f36" opacity={0.85} />
          {/* Crashing white foam crest */}
          <path
            d="M325,-302 C265,-245 270,-165 352,-164 C308,-208 325,-268 415,-274 C495,-280 610,-322 720,-280"
            fill="none" stroke="#dce9f7" strokeWidth={10} strokeLinecap="round" opacity={0.88} />
          {/* Spray droplets */}
          {Array.from({length: 14}).map((_, i) => {
            const sx = 240 + (i * 39) % 240 - surge * 65;
            const sy = -345 + (i * 53) % 170 - Math.sin(frame * 0.2 + i) * 14;
            return <circle key={i} cx={sx} cy={sy} r={3 + (i % 4) * 2.2} fill="#e6f0fa" opacity={0.75} />;
          })}
        </g>

        <Sea frame={frame} y={900} storm={1} />
        <Rain frame={frame} opacity={0.7} count={26} />

        <text x={360} y={232} textAnchor="middle" fontFamily={MONO} fontWeight={700}
          fontSize={26} fill={CREAM} letterSpacing={2}>MUIRHEAD&apos;S CONCLUSION</text>
        <BigText y={292} text="SWEPT AWAY BY" size={44} />
        <BigText y={354} text="A HUGE WAVE?" size={52} color={GOLD} />
        <Grain frame={frame} />
      </svg>
    </AbsoluteFill>
  );
};

// 7 CLOSING (2186-2500): dark lighthouse, NO BODIES WERE EVER FOUND,
// then big yellow title THE LIGHTHOUSE (fontSize 72, nowrap) + FLANNAN ISLES — 1900
const Scene7 = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [2186, 2196], [0, 1], clamp);
  const push = 1 + interpolate(frame, [2186, 2500], [0.05, 0], clamp);
  const bodiesOut = interpolate(frame, [2350, 2372], [1, 0], clamp);
  const titleIn = interpolate(frame, [2372, 2394], [0, 1], clamp);
  const titleScale = interpolate(frame, [2372, 2398], [1.35, 1], clamp);
  const subIn = interpolate(frame, [2394, 2412], [0, 1], clamp);

  return (
    <AbsoluteFill style={{opacity: op}}>
      <svg width={720} height={1280} viewBox="0 0 720 1280">
        <SkyDark />
        <g transform={`translate(360,880) scale(${push}) translate(-360,-880)`}>
          <Lighthouse x={360} y={888} s={0.92} lit={false} frame={frame} />
        </g>
        <Sea frame={frame} y={902} storm={0.25} />
        <g opacity={bodiesOut}>
          <BigText y={306} text="NO BODIES WERE" size={44} />
          <BigText y={372} text="EVER FOUND." size={54} color={RED} />
        </g>
        <Grain frame={frame} />
      </svg>
      <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 215}}>
        <div style={{
          opacity: titleIn,
          transform: `scale(${titleScale})`,
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontWeight: 900,
          fontSize: 72,
          letterSpacing: 1,
          color: GOLD,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          textShadow: '0 0 34px rgba(255,210,31,0.5), 0 6px 0 rgba(0,0,0,0.85)',
        }}>THE LIGHTHOUSE</div>
        <div style={{
          opacity: subIn,
          marginTop: 16,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 32,
          letterSpacing: 3,
          color: '#f5f7fa',
          textShadow: '0 3px 0 rgba(0,0,0,0.9)',
        }}>FLANNAN ISLES — 1900</div>
      </AbsoluteFill>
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

export const ZelvaLighthouse = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#04060f'}}>
      <Audio src={staticFile('narration-lighthouse.mp3')} />
      {frame < 249 && <Scene1 />}
      {frame >= 234 && frame < 833 && <Scene2 />}
      {frame >= 818 && frame < 1308 && <Scene3 />}
      {frame >= 1293 && frame < 1503 && <Scene4 />}
      {frame >= 1488 && frame < 1944 && <Scene5 />}
      {frame >= 1929 && frame < 2201 && <Scene6 />}
      {frame >= 2186 && <Scene7 />}
      <Captions />
    </AbsoluteFill>
  );
};
