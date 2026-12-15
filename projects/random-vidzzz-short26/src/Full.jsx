import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Sound } from './Sound.jsx';
import { Captions } from './Captions.jsx';
import { useFontsReady } from './useFontsReady.js';
import sentenceData from '../sentence_times.json';
import './fonts.css';

const CUTS = sentenceData.cuts;
const BG = '#F4F1EA';
const CREAM = '#F4F1EA';
const CREAM_DOT = '#DDD6C7';
const INK = '#1A1A1E';
const SKIN = '#E8B89A';
const PINK = '#E57A8A';
const PINK_DEEP = '#C65B6E';
const RED = '#D62839';
const CYAN = '#4FD1E8';
const XRAY_BG = '#12313D';
const XRAY_GRID = '#1D495A';
const YELLOW = '#FFD43B';
const GREEN = '#2EAD6B';
const CARD = '#FFFFFF';
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";
const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ip = (p, a, b, x, y) => interpolate(p, [a, b], [x, y], CLAMP);

function getActiveShot(t) {
  for (let i = 0; i < CUTS.length - 1; i++) {
    if (t < CUTS[i + 1]) return i;
  }
  return CUTS.length - 2;
}

function getDipOpacity(t) {
  for (let i = 1; i < CUTS.length - 1; i++) {
    const d = Math.abs(t - CUTS[i]);
    if (d < 0.18) return 1 - d / 0.18;
  }
  return 0;
}

const CAM_KEYS = [
  // 1: pull-back melebar (s 1.18 -> 0.98)
  [{ p: 0, s: 1.18, fx: 360, fy: 600, r: 0 }, { p: 1, s: 0.98, fx: 360, fy: 620, r: 0 }],
  // 2: tracking menyamping kanan (fx 300 -> 430)
  [{ p: 0, s: 1.0, fx: 300, fy: 610, r: 0 }, { p: 1, s: 1.0, fx: 430, fy: 610, r: 0 }],
  // 3: crane naik mengikuti sinyal (fy 640 -> 500)
  [{ p: 0, s: 1.02, fx: 360, fy: 640, r: 0 }, { p: 1, s: 1.06, fx: 360, fy: 500, r: 0 }],
  // 4: dolly menyamping kiri (fx 420 -> 300)
  [{ p: 0, s: 1.0, fx: 420, fy: 610, r: 0 }, { p: 1, s: 1.0, fx: 300, fy: 610, r: 0 }],
  // 5: push-in perlahan ke hidung (s 0.98 -> 1.16)
  [{ p: 0, s: 0.98, fx: 360, fy: 570, r: 0 }, { p: 1, s: 1.16, fx: 360, fy: 560, r: 0 }],
  // 6: orbit kecil (r -4 -> 4, s ~1.05)
  [{ p: 0, s: 1.05, fx: 360, fy: 580, r: -4 }, { p: 1, s: 1.05, fx: 360, fy: 580, r: 4 }],
  // 7: zoom dramatis sesaat lalu tahan (s 0.95 -> 1.15 di p0.5 -> 1.08)
  [
    { p: 0, s: 0.95, fx: 360, fy: 570, r: 0 },
    { p: 0.5, s: 1.15, fx: 360, fy: 560, r: 0 },
    { p: 1, s: 1.08, fx: 360, fy: 560, r: 0 },
  ],
  // 8: crane turun (fy 500 -> 620)
  [{ p: 0, s: 1.02, fx: 360, fy: 500, r: 0 }, { p: 1, s: 1.04, fx: 360, fy: 620, r: 0 }],
  // 9: orbit berlawanan (r 4 -> -4, pull-back ringan)
  [{ p: 0, s: 1.08, fx: 360, fy: 590, r: 4 }, { p: 1, s: 0.98, fx: 360, fy: 600, r: -4 }],
];

function camParams(shot, p) {
  const k = CAM_KEYS[shot];
  const f = (field) => interpolate(p, k.map((x) => x.p), k.map((x) => x[field]), CLAMP);
  return { s: f('s'), fx: f('fx'), fy: f('fy'), r: f('r') };
}

const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

const Hud = ({ cam, children }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      transformOrigin: '0 0',
      transform: `translate(${cam.fx}px,${cam.fy}px) scale(${1 / cam.s}) rotate(${-cam.r}deg) translate(-360px,-640px)`,
    }}
  >
    {children}
  </div>
);

const Bg = () => (
  <div style={{ position: 'absolute', top: -400, left: -400, right: -400, bottom: -400, background: BG }}>
    <svg width="1520" height="2080" viewBox="0 0 1520 2080" style={{ display: 'block', position: 'absolute', inset: 0 }}>
      {Array.from({ length: 48 }).map((_, i) => (
        <circle
          key={i}
          cx={95 + (i % 6) * 265}
          cy={110 + Math.floor(i / 6) * 260}
          r={i % 3 === 0 ? 10 : 6}
          fill={CREAM_DOT}
        />
      ))}
    </svg>
  </div>
);

const Title = ({ children, fs = 40, accent = YELLOW }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: 52, display: 'flex', justifyContent: 'center' }}>
    <div
      style={{
        maxWidth: 644,
        textAlign: 'center',
        background: INK,
        color: '#FFFFFF',
        border: `4px solid ${accent}`,
        borderRadius: 18,
        padding: '12px 24px',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: fs,
        lineHeight: 1.08,
      }}
    >
      {children}
    </div>
  </div>
);

const Chip = ({ p, children, bg = YELLOW, fg = INK, start = 0.18, end = 0.38 }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      top: 855,
      display: 'flex',
      justifyContent: 'center',
      opacity: ip(p, start, end, 0, 1),
    }}
  >
    <div
      style={{
        background: bg,
        color: fg,
        border: `4px solid ${INK}`,
        borderRadius: 14,
        padding: '9px 20px',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 25,
        lineHeight: 1.1,
        textAlign: 'center',
        maxWidth: 640,
      }}
    >
      {children}
    </div>
  </div>
);

const Pill = ({ x, y, children, bg = YELLOW, fg = INK, fs = 22, rot = 0, scale = 1, opacity = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      background: bg,
      color: fg,
      border: `4px solid ${INK}`,
      borderRadius: 999,
      padding: '5px 14px',
      fontFamily: FONT,
      fontWeight: 800,
      fontSize: fs,
      lineHeight: 1.1,
      whiteSpace: 'nowrap',
      transform: `rotate(${rot}deg) scale(${scale})`,
      opacity,
    }}
  >
    {children}
  </div>
);

// Helper: spiky pollen star path
function starPath(cx, cy, rOuter, rInner, spikes = 8) {
  let d = '';
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / spikes;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

// Shot 1: HOOK - Tokoh faceless bersin beruntun 3x HACHI! + partikel cyan
function Shot1({ p, cam }) {
  const bursts = [
    { t: 0.1, x: 405, y: 248, rot: -8, bg: YELLOW, fg: INK },
    { t: 0.45, x: 432, y: 382, rot: 5, bg: RED, fg: '#FFFFFF' },
    { t: 0.8, x: 402, y: 522, rot: -5, bg: YELLOW, fg: INK },
  ];

  // Deterministic head snap on each sneeze
  let snap = 0;
  for (let i = 0; i < bursts.length; i++) {
    const dt = p - bursts[i].t;
    if (dt >= -0.08 && dt < 0) {
      snap -= ((dt + 0.08) / 0.08) * 10;
    } else if (dt >= 0 && dt < 0.24) {
      const k = 1 - dt / 0.24;
      snap += Math.sin(k * Math.PI) * 15;
    }
  }
  const joltY = Math.abs(snap) * 0.45;

  return (
    <>
      <svg width="540" height="540" viewBox="0 0 540 540" style={{ position: 'absolute', left: 90, top: 215, overflow: 'visible' }}>
        {/* Back accent circle on cream */}
        <circle cx="195" cy="260" r="168" fill="#EBE4D5" />

        {/* Faceless character torso (kaos flat) */}
        <g transform={`translate(0, ${joltY.toFixed(1)})`}>
          {/* Shoulders & T-shirt */}
          <path
            d="M52 515 Q62 350 185 350 Q305 350 315 515 Z"
            fill={INK}
            stroke={INK}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {/* T-shirt collar trim */}
          <path d="M138 352 Q185 385 232 352" fill="none" stroke={YELLOW} strokeWidth="10" strokeLinecap="round" />
          {/* Raised arm bracing slightly on sneeze */}
          <path
            d="M90 495 L68 418 L128 388"
            fill="none"
            stroke={INK}
            strokeWidth="36"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Neck */}
          <rect x="155" y="290" width="60" height="72" rx="22" fill={SKIN} stroke={INK} strokeWidth="7" />

          {/* Faceless head (NO eyes, NO nose, NO mouth) */}
          <g transform={`translate(185, 295) rotate(${snap.toFixed(1)}) translate(-185, -295)`}>
            {/* Ear */}
            <circle cx="96" cy="218" r="22" fill={SKIN} stroke={INK} strokeWidth="7" />
            {/* Blank round head */}
            <circle cx="190" cy="205" r="102" fill={SKIN} stroke={INK} strokeWidth="7" />
            {/* Simple flat hair cap */}
            <path
              d="M90 198 Q84 102 188 94 Q282 90 290 162 Q248 128 190 132 Q132 136 112 192 Q100 205 90 198 Z"
              fill={INK}
              stroke={INK}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Simple hair tuft */}
            <path d="M170 96 Q192 66 226 88 Q205 104 170 96 Z" fill={INK} />
          </g>
        </g>

        {/* Cyan spray particles bursting from lower-right blank face area on each sneeze */}
        {bursts.map((b, bi) => {
          const prog = ip(p, b.t, b.t + 0.24, 0, 1);
          if (prog <= 0.01 || prog >= 0.99) return null;
          const op = prog < 0.7 ? 1 : ip(prog, 0.7, 1, 1, 0);
          return (
            <g key={bi} opacity={op}>
              {/* Burst speed lines */}
              {[-24, -4, 18].map((ang, li) => {
                const rad = (ang * Math.PI) / 180;
                const x1 = 290 + Math.cos(rad) * (18 + prog * 35);
                const y1 = 242 + Math.sin(rad) * (18 + prog * 35);
                const x2 = 290 + Math.cos(rad) * (58 + prog * 115);
                const y2 = 242 + Math.sin(rad) * (58 + prog * 115);
                return (
                  <line
                    key={li}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={CYAN}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                );
              })}
              {/* Spray droplets */}
              {[0, 1, 2, 3, 4, 5, 6].map((di) => {
                const spread = (di - 3) * 14 + (bi - 1) * 6;
                const rad = (spread * Math.PI) / 180;
                const dist = 30 + prog * (115 + (di % 3) * 42);
                const cx = 288 + Math.cos(rad) * dist;
                const cy = 242 + Math.sin(rad) * dist;
                const r = 6 + (di % 3) * 4;
                return <circle key={di} cx={cx} cy={cy} r={r} fill={CYAN} stroke={INK} strokeWidth="3" />;
              })}
            </g>
          );
        })}

        {/* Small sneeze counter 1 - 2 - 3 */}
        {[0, 1, 2].map((i) => {
          const lit = p >= bursts[i].t;
          return (
            <g key={i} transform={`translate(${120 + i * 56}, 472)`}>
              <circle cx="0" cy="0" r="20" fill={lit ? RED : CREAM} stroke={INK} strokeWidth="4" />
              <text
                x="0"
                y="8"
                textAnchor="middle"
                fill={lit ? '#FFFFFF' : INK}
                fontFamily={FONT}
                fontWeight="800"
                fontSize="24"
              >
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Three sequential HACHI! comic bursts */}
      {bursts.map((b, i) => {
        const pop = ip(p, b.t, b.t + 0.09, 0, 1);
        const overshoot = pop < 0.7 ? ip(pop, 0, 0.7, 0.4, 1.12) : ip(pop, 0.7, 1, 1.12, 1);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: b.x,
              top: b.y,
              background: b.bg,
              color: b.fg,
              border: `5px solid ${INK}`,
              borderRadius: 18,
              padding: '8px 18px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 42,
              lineHeight: 1,
              transform: `rotate(${b.rot}deg) scale(${overshoot})`,
              opacity: pop,
            }}
          >
            HACHI!
          </div>
        );
      })}

      <Hud cam={cam}>
        <Title>BERSIN BERUNTUN?</Title>
        <Chip p={p} bg={YELLOW}>
          BUKAN KEBETULAN!
        </Chip>
      </Hud>
    </>
  );
}

// Shot 2: X-RAY hidung - panel cyan gelap, potongan melintang hidung pink, partikel kuning menempel + label
function Shot2({ p, cam }) {
  const jitter = Math.sin(p * Math.PI * 16) * 3;
  const enter1 = ip(p, 0.05, 0.42, 0, 1);
  const enter2 = ip(p, 0.14, 0.52, 0, 1);
  const enter3 = ip(p, 0.24, 0.62, 0, 1);

  // Particle positions moving from nostril up into pink nasal lining
  const pDust = { x: ip(enter1, 0, 1, 128, 224), y: ip(enter1, 0, 1, 412, 236) };
  const pPollen = { x: ip(enter2, 0, 1, 150, 294), y: ip(enter2, 0, 1, 430, 198) };
  const pIrritant = { x: ip(enter3, 0, 1, 170, 342), y: ip(enter3, 0, 1, 420, 286) };

  const label1 = ip(p, 0.28, 0.45, 0, 1);
  const label2 = ip(p, 0.4, 0.57, 0, 1);
  const label3 = ip(p, 0.52, 0.69, 0, 1);
  const pulse = 0.45 + 0.55 * Math.abs(Math.sin(p * Math.PI * 6));

  return (
    <>
      {/* Dark cyan X-ray panel strictly within x=112..612 so fx 300->430 never clips */}
      <svg width="500" height="540" viewBox="0 0 500 540" style={{ position: 'absolute', left: 112, top: 215 }}>
        {/* Panel frame */}
        <rect x="6" y="6" width="488" height="528" rx="28" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />
        <rect x="2" y="2" width="496" height="536" rx="31" fill="none" stroke={INK} strokeWidth="4" />

        {/* Flat x-ray grid lines */}
        {[90, 180, 270, 360, 450].map((gy) => (
          <line key={gy} x1="16" y1={gy} x2="484" y2={gy} stroke={XRAY_GRID} strokeWidth="2" />
        ))}
        {[100, 200, 300, 400].map((gx) => (
          <line key={gx} x1={gx} y1="16" x2={gx} y2="524" stroke={XRAY_GRID} strokeWidth="2" />
        ))}

        {/* X-RAY tag */}
        <rect x="22" y="24" width="228" height="32" rx="10" fill={CYAN} />
        <text x="136" y="46" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="18">
          X-RAY RONGGA HIDUNG
        </text>

        {/* Outer nose profile x-ray silhouette */}
        <path
          d="M255 92 L120 278 Q88 326 112 372 Q132 406 205 402 L404 402 Q435 402 435 362 L435 128 Q435 92 385 92 Z"
          fill="#1A4454"
          stroke={CYAN}
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Large pink cross-section nasal lining */}
        <path
          d="M250 116 L140 272 Q118 308 136 346 Q152 374 208 370 L398 370 Q416 370 416 342 L416 144 Q416 116 378 116 Z"
          fill={PINK}
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />

        {/* Inner nasal airway cavity */}
        <path
          d="M156 355 Q172 310 198 258 Q232 184 316 184 Q388 184 396 254 Q400 315 384 345 L156 355 Z"
          fill={XRAY_BG}
          stroke={INK}
          strokeWidth="5"
        />

        {/* Pink nasal turbinates (lipatan dalam hidung) */}
        <path d="M250 228 Q312 208 368 232 Q325 262 250 250 Z" fill={PINK_DEEP} stroke={INK} strokeWidth="4" />
        <path d="M225 288 Q305 268 374 294 Q315 322 225 310 Z" fill={PINK_DEEP} stroke={INK} strokeWidth="4" />

        {/* Agitated nerve fibers along upper lining */}
        <path
          d={`M220 ${168 + jitter * 0.5} Q285 ${144 - jitter} 360 ${168 + jitter * 0.5}`}
          fill="none"
          stroke={YELLOW}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="10 8"
        />
        {[235, 288, 336].map((nx, ni) => (
          <circle key={ni} cx={nx} cy={164 + (ni % 2 ? -6 : 4) + jitter * 0.5} r="7" fill={RED} opacity={pulse} />
        ))}

        {/* Airflow dashed guide into nostril */}
        <path
          d="M115 478 Q135 426 168 370"
          fill="none"
          stroke={CYAN}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="12 10"
        />
        <polygon points="174,358 152,370 172,384" fill={CYAN} />

        {/* Contact red irritation rings once particles stick */}
        {enter1 > 0.85 && <circle cx={pDust.x} cy={pDust.y} r={20 + pulse * 6} fill="none" stroke={RED} strokeWidth="4" />}
        {enter2 > 0.85 && <circle cx={pPollen.x} cy={pPollen.y} r={22 + pulse * 6} fill="none" stroke={RED} strokeWidth="4" />}
        {enter3 > 0.85 && <circle cx={pIrritant.x} cy={pIrritant.y} r={19 + pulse * 6} fill="none" stroke={RED} strokeWidth="4" />}

        {/* Yellow particles: DEBU, SERBUK SARI, IRITAN */}
        <rect
          x={pDust.x - 11}
          y={pDust.y - 10}
          width="22"
          height="20"
          rx="5"
          fill={YELLOW}
          stroke={INK}
          strokeWidth="4"
          transform={`rotate(18 ${pDust.x} ${pDust.y})`}
        />
        <path d={starPath(pPollen.x, pPollen.y, 17, 9, 8)} fill={YELLOW} stroke={INK} strokeWidth="3.5" />
        <polygon
          points={`${pIrritant.x},${pIrritant.y - 14} ${pIrritant.x + 14},${pIrritant.y + 8} ${pIrritant.x - 14},${pIrritant.y + 10}`}
          fill={YELLOW}
          stroke={INK}
          strokeWidth="3.5"
        />

        {/* Pointer lines + Labels: DEBU, SERBUK SARI, IRITAN */}
        <g opacity={label1}>
          <polyline points={`116,142 184,142 ${pDust.x - 8},${pDust.y - 8}`} fill="none" stroke={YELLOW} strokeWidth="4" />
          <circle cx={pDust.x - 8} cy={pDust.y - 8} r="5" fill={YELLOW} />
          <rect x="26" y="122" width="96" height="38" rx="12" fill={YELLOW} stroke={INK} strokeWidth="4" />
          <text x="74" y="148" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="22">
            DEBU
          </text>
        </g>

        <g opacity={label2}>
          <polyline points={`355,66 322,66 ${pPollen.x + 4},${pPollen.y - 14}`} fill="none" stroke={CYAN} strokeWidth="4" />
          <circle cx={pPollen.x + 4} cy={pPollen.y - 14} r="5" fill={CYAN} />
          <rect x="292" y="42" width="182" height="38" rx="12" fill={CARD} stroke={INK} strokeWidth="4" />
          <text x="383" y="68" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="21">
            SERBUK SARI
          </text>
        </g>

        <g opacity={label3}>
          <polyline points={`394,458 370,458 ${pIrritant.x + 6},${pIrritant.y + 12}`} fill="none" stroke={RED} strokeWidth="4" />
          <circle cx={pIrritant.x + 6} cy={pIrritant.y + 12} r="5" fill={RED} />
          <rect x="336" y="446" width="136" height="40" rx="12" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="404" y="473" textAnchor="middle" fill="#FFFFFF" fontFamily={FONT} fontWeight="800" fontSize="22">
            IRITAN
          </text>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title accent={CYAN}>IRITAN MENEMPEL</Title>
        <Chip p={p} bg={CYAN}>
          SARAF HIDUNG GELISAH
        </Chip>
      </Hud>
    </>
  );
}

// Shot 3: Sinyal ke batang otak - profil kepala x-ray cyan, saraf kuning berdenyut, batang otak merah, panah udara keluar
function Shot3({ p, cam }) {
  const sigProg = ip(p, 0.05, 0.52, 0, 1);
  const brainHit = ip(p, 0.38, 0.56, 0, 1);
  const blast = ip(p, 0.58, 0.85, 0, 1);
  const brainPulse = 1 + 0.18 * Math.abs(Math.sin(p * Math.PI * 8));

  // Signal dot positions along nose (345,256) -> nerve curve -> brainstem (212,262)
  const nervePts = [
    { x: 344, y: 256 },
    { x: 312, y: 212 },
    { x: 266, y: 196 },
    { x: 230, y: 218 },
    { x: 214, y: 262 },
  ];
  const sampleNerve = (u) => {
    const clamped = Math.max(0, Math.min(1, u));
    const idx = clamped * (nervePts.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(nervePts.length - 1, i0 + 1);
    const f = idx - i0;
    return {
      x: nervePts[i0].x + (nervePts[i1].x - nervePts[i0].x) * f,
      y: nervePts[i0].y + (nervePts[i1].y - nervePts[i0].y) * f,
    };
  };

  return (
    <>
      <svg width="550" height="460" viewBox="0 0 550 460" style={{ position: 'absolute', left: 85, top: 220 }}>
        {/* X-ray container frame */}
        <rect x="6" y="6" width="538" height="448" rx="28" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />
        <rect x="2" y="2" width="546" height="456" rx="31" fill="none" stroke={INK} strokeWidth="4" />

        {/* Subtle x-ray grid */}
        {[115, 230, 345].map((y) => (
          <line key={y} x1="16" y1={y} x2="534" y2={y} stroke={XRAY_GRID} strokeWidth="2" />
        ))}
        {[135, 275, 415].map((x) => (
          <line key={x} x1={x} y1="16" x2={x} y2="444" stroke={XRAY_GRID} strokeWidth="2" />
        ))}

        {/* Side-profile x-ray head silhouette facing right (no facial features) */}
        <path
          d="M150 434 L150 356 Q100 315 96 226 Q94 94 222 72 Q335 58 358 164 L394 236 Q400 256 376 268 L362 276 Q362 325 322 346 L278 356 L278 434 Z"
          fill="#1A4454"
          stroke={CYAN}
          strokeWidth="7"
          strokeLinejoin="round"
        />

        {/* Brain (pink) + Brainstem */}
        <path
          d="M142 204 Q134 128 214 108 Q298 96 318 162 Q324 206 276 224 Q246 234 228 242 L228 336 L194 336 L194 246 Q152 242 142 204 Z"
          fill={PINK}
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* Nasal cavity inside profile */}
        <path d="M322 232 Q358 228 370 258 Q352 274 316 268 Z" fill={PINK_DEEP} stroke={INK} strokeWidth="4" />

        {/* Nerve path from nose to brainstem (yellow) */}
        <path
          d="M344 256 Q314 196 266 196 Q224 196 214 262"
          fill="none"
          stroke={YELLOW}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="14 10"
          strokeDashoffset={-p * 140}
        />

        {/* Traveling pulsing yellow signal dots */}
        {[0, 0.16, 0.32].map((off, i) => {
          const u = sigProg - off;
          if (u < 0 || u > 1) return null;
          const pt = sampleNerve(u);
          return <circle key={i} cx={pt.x} cy={pt.y} r={10 - i * 2} fill={YELLOW} stroke={INK} strokeWidth="3" />;
        })}

        {/* Brainstem pulsing red hotspot */}
        <g transform={`translate(212, 266)`}>
          <circle cx="0" cy="0" r={36 * brainPulse} fill="none" stroke={RED} strokeWidth="5" opacity={brainHit} />
          <circle cx="0" cy="0" r={22 * brainPulse} fill={RED} stroke={INK} strokeWidth="4" />
        </g>

        {/* Pointer label: BATANG OTAK */}
        <g opacity={ip(p, 0.2, 0.42, 0, 1)}>
          <polyline points="140,368 184,368 206,288" fill="none" stroke={RED} strokeWidth="4" />
          <rect x="24" y="346" width="154" height="40" rx="12" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="101" y="373" textAnchor="middle" fill="#FFFFFF" fontFamily={FONT} fontWeight="800" fontSize="20">
            BATANG OTAK
          </text>
        </g>

        {/* Label: SINYAL SARAF */}
        <g opacity={ip(p, 0.08, 0.28, 0, 1)}>
          <rect x="296" y="28" width="184" height="38" rx="12" fill={YELLOW} stroke={INK} strokeWidth="4" />
          <text x="388" y="54" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
            SINYAL SARAF
          </text>
          <line x1="340" y1="66" x2="290" y2="188" stroke={YELLOW} strokeWidth="4" />
        </g>

        {/* Big outgoing air arrow blasting out of nose */}
        <g opacity={blast} transform={`translate(${ip(blast, 0, 1, -24, 0)}, 0)`}>
          <path
            d="M388 238 L472 238 L472 206 L528 262 L472 318 L472 286 L388 286 Z"
            fill={CYAN}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <line x1="398" y1="262" x2="468" y2="262" stroke={YELLOW} strokeWidth="7" strokeLinecap="round" />
          <rect x="374" y="334" width="154" height="38" rx="12" fill={CYAN} stroke={INK} strokeWidth="4" />
          <text x="451" y="360" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
            UDARA KELUAR!
          </text>
        </g>
      </svg>

      <Hud cam={cam}>
        <Title accent={CYAN}>SINYAL KE BATANG OTAK</Title>
        <Chip p={p} bg={YELLOW}>
          NAPAS DITARIK, UDARA DISEMBURKAN
        </Chip>
      </Hud>
    </>
  );
}

// Shot 4: CTA biner - kiri putih TIM BERSIN SEKALI + LEGA!, kanan kuning TIM BERSIN BERUNTUN + HACHI HACHI!, VS merah
function Shot4({ p, cam }) {
  const vsScale = 1 + 0.07 * Math.sin(p * Math.PI * 5);
  const leftPop = ip(p, 0.04, 0.22, 0.88, 1);
  const rightPop = ip(p, 0.14, 0.34, 0.88, 1);
  const subOp = ip(p, 0.6, 0.78, 0, 1);

  return (
    <>
      {/* Left card: x=106..348 so fx 420->300 keeps >=40px margins */}
      <div
        style={{
          position: 'absolute',
          left: 106,
          top: 325,
          width: 242,
          height: 340,
          background: CARD,
          border: `5px solid ${INK}`,
          borderRadius: 22,
          transform: `rotate(-2deg) scale(${leftPop})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          padding: '16px 12px',
        }}
      >
        <div
          style={{
            background: CREAM,
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '4px 18px',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 26,
            color: INK,
          }}
        >
          1x
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 54, color: RED, lineHeight: 1 }}>LEGA!</div>
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: INK, lineHeight: 1.15 }}>
          TIM BERSIN
          <br />
          SEKALI
        </div>
      </div>

      {/* Right card: x=372..614 */}
      <div
        style={{
          position: 'absolute',
          left: 372,
          top: 325,
          width: 242,
          height: 340,
          background: YELLOW,
          border: `5px solid ${INK}`,
          borderRadius: 22,
          transform: `rotate(2deg) scale(${rightPop})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: '16px 12px',
        }}
      >
        <div
          style={{
            background: RED,
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '4px 18px',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 26,
            color: '#FFFFFF',
          }}
        >
          3x+
        </div>
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 38, color: INK, lineHeight: 1.02 }}>
          HACHI
          <br />
          HACHI!
        </div>
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 27, color: INK, lineHeight: 1.15 }}>
          TIM BERSIN
          <br />
          BERUNTUN
        </div>
      </div>

      {/* Center VS red circle */}
      <div
        style={{
          position: 'absolute',
          left: 322,
          top: 457,
          width: 76,
          height: 76,
          borderRadius: 38,
          background: RED,
          border: `5px solid ${INK}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 30,
          color: '#FFFFFF',
          transform: `scale(${vsScale})`,
        }}
      >
        VS
      </div>

      <Hud cam={cam}>
        <Title>KAMU TIM YANG MANA?</Title>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 855,
            display: 'flex',
            justifyContent: 'center',
            opacity: subOp,
          }}
        >
          <div
            style={{
              background: RED,
              color: '#FFFFFF',
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '10px 20px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 25,
              textAlign: 'center',
            }}
          >
            YANG TIM BERUNTUN, SUBSCRIBE YA!
          </div>
        </div>
      </Hud>
    </>
  );
}

// Shot 5: Cross-section hidung pink - semburan pertama mengusir sebagian, beberapa partikel kuning TETAP menempel (lingkar merah)
function Shot5({ p, cam }) {
  const gust = ip(p, 0.06, 0.56, 0, 1);
  const gustOp = p < 0.45 ? ip(p, 0.04, 0.16, 0, 1) : ip(p, 0.45, 0.68, 1, 0);
  const circlePop = ip(p, 0.48, 0.72, 0, 1);
  const wiggle = Math.sin(p * Math.PI * 14) * (1 - circlePop * 0.4) * 3;

  const stuck = [
    { x: 162, y: 158 },
    { x: 274, y: 142 },
    { x: 236, y: 344 },
  ];

  const blown = [
    { x0: 140, y: 232, r: 10 },
    { x0: 195, y: 266, r: 12 },
    { x0: 235, y: 224, r: 9 },
    { x0: 278, y: 260, r: 11 },
  ];

  return (
    <>
      <svg width="520" height="500" viewBox="0 0 520 500" style={{ position: 'absolute', left: 100, top: 210 }}>
        <defs>
          <clipPath id="s5clip">
            <rect x="9" y="9" width="502" height="482" rx="24" />
          </clipPath>
        </defs>
        {/* Cutaway nasal chamber frame */}
        <rect x="6" y="6" width="508" height="488" rx="28" fill={XRAY_BG} stroke={INK} strokeWidth="6" />

        <g clipPath="url(#s5clip)">
          {/* Upper thick pink nasal wall with crevices */}
          <path
            d="M12 12 L508 12 L508 148 Q425 182 340 146 Q275 118 228 158 Q170 185 115 148 Q64 128 12 158 Z"
            fill={PINK}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M16 142 Q75 114 135 138 Q188 168 242 138 Q295 104 358 134 Q432 162 504 132"
            fill="none"
            stroke={PINK_DEEP}
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Lower thick pink nasal wall */}
          <path
            d="M12 488 L508 488 L508 352 Q420 326 335 352 Q245 376 175 344 Q92 318 12 350 Z"
            fill={PINK}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M16 364 Q95 334 178 358 Q252 386 340 364 Q422 342 504 366"
            fill="none"
            stroke={PINK_DEEP}
            strokeWidth="12"
            strokeLinecap="round"
          />
        </g>
        <rect x="6" y="6" width="508" height="488" rx="28" fill="none" stroke={INK} strokeWidth="6" />

        {/* First sneeze wind gust sweeping left -> right */}
        <g opacity={gustOp}>
          {[210, 250, 290].map((wy, i) => (
            <line
              key={i}
              x1={42 + gust * 110 + i * 18}
              y1={wy}
              x2={210 + gust * 220 + i * 12}
              y2={wy}
              stroke={CYAN}
              strokeWidth={i === 1 ? 16 : 9}
              strokeLinecap="round"
            />
          ))}
          <polygon
            points={`${250 + gust * 215},250 ${214 + gust * 215},224 ${214 + gust * 215},276`}
            fill={CYAN}
          />
        </g>

        {/* Blown particles escaping out right side */}
        {blown.map((b, i) => {
          const bx = b.x0 + gust * 340;
          const bop = ip(gust, 0.65, 1, 1, 0);
          return (
            <circle
              key={i}
              cx={Math.min(492, bx)}
              cy={b.y + Math.sin(gust * Math.PI * 3 + i) * 14}
              r={b.r}
              fill={YELLOW}
              stroke={INK}
              strokeWidth="3.5"
              opacity={bop}
            />
          );
        })}

        {/* Stubborn yellow particles remaining stuck on the pink lining */}
        {stuck.map((s, i) => (
          <g key={i}>
            <path
              d={starPath(s.x + wiggle, s.y, 15, 8, 7)}
              fill={YELLOW}
              stroke={INK}
              strokeWidth="3.5"
            />
            {/* Red highlight circle popping around each stuck irritant */}
            <circle
              cx={s.x}
              cy={s.y}
              r={28 + (1 - circlePop) * 16}
              fill="none"
              stroke={RED}
              strokeWidth="6"
              strokeDasharray="12 6"
              opacity={circlePop}
            />
          </g>
        ))}

        {/* Label pill inside scene pointing to stuck irritants */}
        <g opacity={circlePop}>
          <rect x="296" y="408" width="194" height="44" rx="14" fill={RED} stroke={INK} strokeWidth="4" />
          <text x="393" y="437" textAnchor="middle" fill="#FFFFFF" fontFamily={FONT} fontWeight="800" fontSize="22">
            MASIH NEMPEL!
          </text>
          <line x1="296" y1="428" x2="254" y2="372" stroke={RED} strokeWidth="5" />
        </g>

        {/* Top badge */}
        <rect x="28" y="30" width="188" height="38" rx="12" fill={CYAN} stroke={INK} strokeWidth="4" />
        <text x="122" y="56" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
          SEMBURAN KE-1
        </text>
      </svg>

      <Hud cam={cam}>
        <Title fs={36}>BERSIN PERTAMA BELUM BERSIH</Title>
        <Chip p={p} bg={YELLOW}>
          IRITAN MASIH MENEMPEL
        </Chip>
      </Hud>
    </>
  );
}

// Shot 6: Alarm berulang - lingkaran panah loop mengelilingi hidung kecil + bel merah bergetar + 3 gelombang sinyal
function Shot6({ p, cam }) {
  const bellShake = Math.sin(p * Math.PI * 18) * 14;
  const loopRot = p * 70;

  return (
    <>
      <svg width="520" height="520" viewBox="0 0 520 520" style={{ position: 'absolute', left: 100, top: 220, overflow: 'visible' }}>
        {/* Rotating circular loop arrows */}
        <g transform={`translate(260, 275) rotate(${loopRot.toFixed(1)})`}>
          {[0, 120, 240].map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M 0 -178 A 178 178 0 0 1 154 -89"
                fill="none"
                stroke={idx === 1 ? RED : INK}
                strokeWidth="16"
                strokeLinecap="round"
              />
              <polygon points="168,-72 130,-74 156,-108" fill={idx === 1 ? RED : INK} />
            </g>
          ))}
        </g>

        {/* Center circle housing small pink nose */}
        <circle cx="260" cy="275" r="118" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />
        <circle cx="260" cy="275" r="122" fill="none" stroke={INK} strokeWidth="4" />

        {/* Small pink nose cross-section inside loop */}
        <path
          d="M250 198 L194 282 Q182 308 196 326 Q210 342 252 338 L314 338 Q326 338 326 318 L326 218 Q326 198 302 198 Z"
          fill={PINK}
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M214 322 Q232 272 274 252 Q308 242 312 292 L308 322 Z" fill={XRAY_BG} stroke={INK} strokeWidth="4" />
        {/* Two yellow irritant specks still inside */}
        <circle cx="256" cy="264" r="9" fill={YELLOW} stroke={INK} strokeWidth="3" />
        <circle cx="290" cy="282" r="8" fill={YELLOW} stroke={INK} strokeWidth="3" />

        {/* Vibrating red alarm bell at top */}
        <g transform={`translate(260, 102) rotate(${bellShake.toFixed(1)})`}>
          {/* Bell handle */}
          <circle cx="0" cy="-42" r="12" fill={YELLOW} stroke={INK} strokeWidth="5" />
          {/* Bell body */}
          <path
            d="M-40 24 L-32 -12 Q-28 -42 0 -42 Q28 -42 32 -12 L40 24 Z"
            fill={RED}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <rect x="-46" y="20" width="92" height="14" rx="7" fill={RED} stroke={INK} strokeWidth="5" />
          {/* Clapper */}
          <circle cx="0" cy="40" r="11" fill={YELLOW} stroke={INK} strokeWidth="4" />
        </g>

        {/* Three signal waves on both sides of the alarm bell */}
        {[0, 1, 2].map((i) => {
          const waveOp = 0.28 + 0.72 * Math.abs(Math.sin(p * Math.PI * 5 - i * 0.85));
          const off = i * 24;
          return (
            <g key={i} opacity={waveOp}>
              {/* Right waves */}
              <path
                d={`M${320 + off} ${64 - i * 8} Q${342 + off} 102 ${320 + off} ${140 + i * 8}`}
                fill="none"
                stroke={i === 1 ? YELLOW : RED}
                strokeWidth="8"
                strokeLinecap="round"
              />
              {/* Left waves */}
              <path
                d={`M${200 - off} ${64 - i * 8} Q${178 - off} 102 ${200 - off} ${140 + i * 8}`}
                fill="none"
                stroke={i === 1 ? YELLOW : RED}
                strokeWidth="8"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Loop stage pills */}
        <rect x="26" y="424" width="128" height="38" rx="12" fill={YELLOW} stroke={INK} strokeWidth="4" />
        <text x="90" y="450" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="20">
          ALARM LAGI
        </text>
        <rect x="352" y="424" width="144" height="38" rx="12" fill={RED} stroke={INK} strokeWidth="4" />
        <text x="424" y="450" textAnchor="middle" fill="#FFFFFF" fontFamily={FONT} fontWeight="800" fontSize="20">
          BERSIN LAGI!
        </text>
      </svg>

      <Hud cam={cam}>
        <Title>ALARM DIKIRIM LAGI</Title>
        <Chip p={p} bg={YELLOW}>
          OTAK MENGULANG BERSINNYA
        </Chip>
      </Hud>
    </>
  );
}

// Shot 7: Alergi/histamin - lapisan hidung pink membengkak, sel mast melepas histamin kuning + 4x HACHI! kecil
function Shot7({ p, cam }) {
  const swell = ip(p, 0.05, 0.55, 0, 42);
  const release = ip(p, 0.14, 0.72, 0, 1);
  const pulse = Math.sin(p * Math.PI * 10) * 3;

  const histamines = [
    { x0: 150, y0: 360, dx: -26, dy: -115 },
    { x0: 164, y0: 356, dx: 18, dy: -138 },
    { x0: 178, y0: 362, dx: 54, dy: -102 },
    { x0: 145, y0: 358, dx: -52, dy: -82 },
    { x0: 342, y0: 358, dx: -36, dy: -124 },
    { x0: 358, y0: 354, dx: 8, dy: -146 },
    { x0: 374, y0: 360, dx: 48, dy: -108 },
    { x0: 350, y0: 362, dx: -68, dy: -86 },
  ];

  const miniHachi = [
    { t: 0.34, x: 108, y: 212, rot: -6, bg: YELLOW, fg: INK },
    { t: 0.48, x: 236, y: 196, rot: 4, bg: RED, fg: '#FFFFFF' },
    { t: 0.62, x: 366, y: 210, rot: -5, bg: YELLOW, fg: INK },
    { t: 0.76, x: 488, y: 198, rot: 6, bg: RED, fg: '#FFFFFF' },
  ];

  return (
    <>
      <svg width="524" height="465" viewBox="0 0 524 465" style={{ position: 'absolute', left: 98, top: 248 }}>
        <defs>
          <clipPath id="s7clip">
            <rect x="9" y="9" width="506" height="447" rx="24" />
          </clipPath>
        </defs>
        {/* Cutaway dark x-ray panel */}
        <rect x="6" y="6" width="512" height="453" rx="28" fill={XRAY_BG} stroke={CYAN} strokeWidth="6" />

        <g clipPath="url(#s7clip)">
          {/* Swelling upper pink nasal lining */}
          <path
            d={`M12 12 L512 12 L512 ${110 + swell} Q385 ${148 + swell} 262 ${126 + swell} Q138 ${150 + swell} 12 ${114 + swell} Z`}
            fill={PINK}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          {/* Red inflammation band on upper wall */}
          <path
            d={`M16 ${108 + swell} Q138 ${142 + swell} 262 ${120 + swell} Q385 ${142 + swell} 508 ${104 + swell}`}
            fill="none"
            stroke={RED}
            strokeWidth="10"
            strokeLinecap="round"
            opacity={ip(p, 0.15, 0.55, 0.25, 1)}
          />

          {/* Swelling lower pink nasal lining */}
          <path
            d={`M12 453 L512 453 L512 ${356 - swell * 0.7} Q385 ${324 - swell * 0.7} 262 ${346 - swell * 0.7} Q138 ${322 - swell * 0.7} 12 ${354 - swell * 0.7} Z`}
            fill={PINK}
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
        </g>
        <rect x="6" y="6" width="512" height="453" rx="28" fill="none" stroke={CYAN} strokeWidth="6" />
        <rect x="2" y="2" width="520" height="461" rx="31" fill="none" stroke={INK} strokeWidth="4" />

        {/* Swell inward arrows */}
        <g opacity={ip(p, 0.1, 0.45, 0, 1)}>
          <line x1="262" y1="36" x2="262" y2={88 + swell * 0.5} stroke={RED} strokeWidth="7" strokeLinecap="round" />
          <polygon points={`262,${102 + swell * 0.5} 248,${80 + swell * 0.5} 276,${80 + swell * 0.5}`} fill={RED} />
        </g>

        {/* Two Mast Cells embedded in lower lining */}
        {[162, 356].map((mx, i) => (
          <g key={i} transform={`translate(${mx}, ${386 - swell * 0.45})`}>
            <ellipse cx="0" cy="0" rx={46 + pulse * 0.6} ry={34 - pulse * 0.4} fill={RED} stroke={INK} strokeWidth="5" />
            <ellipse cx="-10" cy="4" rx="14" ry="11" fill={PINK_DEEP} stroke={INK} strokeWidth="3" />
            {/* Granules inside mast cell */}
            <circle cx="16" cy="-10" r="6" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            <circle cx="22" cy="8" r="5" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
            <circle cx="-22" cy="-12" r="5" fill={YELLOW} stroke={INK} strokeWidth="2.5" />
          </g>
        ))}

        {/* Released yellow Histamine dots */}
        {histamines.map((h, i) => {
          const prog = ip(release, i * 0.05, 0.65 + i * 0.04, 0, 1);
          const hx = h.x0 + h.dx * prog;
          const hy = h.y0 - swell * 0.4 + h.dy * prog;
          return (
            <circle
              key={i}
              cx={hx}
              cy={hy}
              r={9 + (i % 2) * 3}
              fill={YELLOW}
              stroke={INK}
              strokeWidth="3.5"
              opacity={prog > 0.02 ? 1 : 0}
            />
          );
        })}

        {/* Pointer label: HISTAMIN */}
        <g opacity={ip(p, 0.22, 0.42, 0, 1)}>
          <rect x="184" y="196" width="154" height="42" rx="14" fill={YELLOW} stroke={INK} strokeWidth="4" />
          <text x="261" y="224" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="24">
            HISTAMIN
          </text>
          <line x1="210" y1="238" x2="184" y2="256" stroke={YELLOW} strokeWidth="4" />
          <line x1="312" y1="238" x2="344" y2="256" stroke={YELLOW} strokeWidth="4" />
        </g>

        {/* Small SEL MAST tag */}
        <rect x="24" y="408" width="122" height="32" rx="10" fill={CARD} stroke={INK} strokeWidth="3.5" />
        <text x="85" y="430" textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize="18">
          SEL MAST
        </text>
      </svg>

      {/* 4x small sequential HACHI! chain */}
      {miniHachi.map((h, i) => {
        const pop = ip(p, h.t, h.t + 0.1, 0, 1);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: h.x,
              top: h.y,
              background: h.bg,
              color: h.fg,
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '5px 12px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 25,
              lineHeight: 1,
              transform: `rotate(${h.rot}deg) scale(${0.5 + pop * 0.5})`,
              opacity: pop,
            }}
          >
            HACHI!
          </div>
        );
      })}

      <Hud cam={cam}>
        <Title accent={CYAN}>ALERGI = LEBIH SENSITIF</Title>
        <Chip p={p} bg={CYAN}>
          HISTAMIN MEMICU RENTETAN
        </Chip>
      </Hud>
    </>
  );
}

// Shot 8: Kesimpulan - hidung bersih bersinar cyan + centang hijau/kuning besar + kartu PEKERJAAN BELUM SELESAI & coretan merah TUBUH RUSAK
function Shot8({ p, cam }) {
  const checkPop = ip(p, 0.12, 0.34, 0, 1);
  const strikeProg = ip(p, 0.3, 0.58, 0, 1);
  const card1Op = ip(p, 0.12, 0.3, 0, 1);
  const card2Op = ip(p, 0.38, 0.58, 0, 1);
  const rayRot = p * 35;

  return (
    <>
      {/* Top hero: Clean nose shining cyan + big green/yellow checkmark (y=210..430) */}
      <svg width="560" height="235" viewBox="0 0 560 235" style={{ position: 'absolute', left: 80, top: 210, overflow: 'visible' }}>
        {/* Flat cyan starburst rays (no blur/glow) */}
        <g transform={`translate(280, 118) rotate(${rayRot.toFixed(1)})`}>
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
            <line
              key={a}
              x1="0"
              y1="-102"
              x2="0"
              y2="-122"
              stroke={CYAN}
              strokeWidth="8"
              strokeLinecap="round"
              transform={`rotate(${a})`}
            />
          ))}
        </g>

        {/* Clean cyan badge circle */}
        <circle cx="280" cy="118" r="94" fill={CYAN} stroke={INK} strokeWidth="6" />
        <circle cx="280" cy="118" r="78" fill={XRAY_BG} stroke={INK} strokeWidth="4" />

        {/* Clean pink nose cross-section */}
        <path
          d="M276 62 L232 126 Q224 146 238 158 Q250 168 284 166 L320 166 Q330 166 330 150 L330 78 Q330 62 310 62 Z"
          fill={PINK}
          stroke={INK}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M248 152 Q262 116 294 102 Q318 96 320 132 L316 152 Z" fill={CYAN} stroke={INK} strokeWidth="3.5" />

        {/* Crisp flat sparkle diamonds */}
        <path d="M172 56 L180 40 L188 56 L204 64 L188 72 L180 88 L172 72 L156 64 Z" fill={YELLOW} stroke={INK} strokeWidth="3" />
        <path d="M388 46 L394 34 L400 46 L412 52 L400 58 L394 70 L388 58 L376 52 Z" fill={CYAN} stroke={INK} strokeWidth="3" />

        {/* Big green/yellow checkmark badge */}
        <g transform={`translate(358, 162) scale(${0.4 + checkPop * 0.6})`} opacity={checkPop}>
          <circle cx="0" cy="0" r="42" fill={GREEN} stroke={INK} strokeWidth="6" />
          <path d="M-18 2 L-4 16 L20 -14" fill="none" stroke={YELLOW} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>

      {/* Card 1: TUBUH RUSAK crossed out with red X (y=462..552) */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 462,
          width: 528,
          height: 92,
          background: CARD,
          border: `5px solid ${INK}`,
          borderRadius: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          opacity: card1Op,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            background: RED,
            border: `4px solid ${INK}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 32,
            color: '#FFFFFF',
          }}
        >
          X
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 34, color: INK, letterSpacing: '0.02em' }}>
          TUBUH RUSAK
        </div>

        {/* Animated red strikethrough + red X overlay */}
        <svg width="528" height="92" viewBox="0 0 528 92" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <line
            x1="126"
            y1="46"
            x2={126 + strikeProg * 320}
            y2="46"
            stroke={RED}
            strokeWidth="10"
            strokeLinecap="round"
          />
          <line
            x1="446"
            y1="20"
            x2={446 + strikeProg * 44}
            y2={20 + strikeProg * 52}
            stroke={RED}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <line
            x1="490"
            y1="20"
            x2={490 - strikeProg * 44}
            y2={20 + strikeProg * 52}
            stroke={RED}
            strokeWidth="9"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Card 2: PEKERJAAN BELUM SELESAI (y=576..672) */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 576,
          width: 528,
          height: 96,
          background: YELLOW,
          border: `5px solid ${INK}`,
          borderRadius: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          opacity: card2Op,
          transform: `scale(${0.92 + card2Op * 0.08})`,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            background: GREEN,
            border: `4px solid ${INK}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="30" height="30" viewBox="0 0 30 30">
            <path d="M6 16 L13 22 L24 8" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, color: INK }}>
          PEKERJAAN BELUM SELESAI
        </div>
      </div>

      <Hud cam={cam}>
        <Title accent={CYAN}>BUKAN TUBUHMU RUSAK</Title>
        <Chip p={p} bg={CYAN}>
          PEKERJAANNYA BELUM SELESAI
        </Chip>
      </Hud>
    </>
  );
}

// Shot 9: Penutup biner - TIM BERSIN SEKALI vs TIM BERSIN BERUNTUN + chip merah TULIS DI KOMENTAR! (p>0.45)
function Shot9({ p, cam }) {
  const pulse = 1 + 0.06 * Math.sin(p * Math.PI * 4);
  const ctaOp = ip(p, 0.45, 0.65, 0, 1);

  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 325,
          width: 250,
          height: 320,
          background: CARD,
          border: `5px solid ${INK}`,
          borderRadius: 22,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 16,
          transform: 'rotate(-2deg)',
        }}
      >
        <div
          style={{
            background: CREAM,
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '5px 20px',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 30,
            color: INK,
          }}
        >
          1x
        </div>
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 30, color: INK, lineHeight: 1.15 }}>
          TIM BERSIN
          <br />
          SEKALI
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 374,
          top: 325,
          width: 250,
          height: 320,
          background: YELLOW,
          border: `5px solid ${INK}`,
          borderRadius: 22,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 16,
          transform: 'rotate(2deg)',
        }}
      >
        <div
          style={{
            background: RED,
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '5px 20px',
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 30,
            color: '#FFFFFF',
          }}
        >
          3x+
        </div>
        <div style={{ textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 30, color: INK, lineHeight: 1.15 }}>
          TIM BERSIN
          <br />
          BERUNTUN
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 322,
          top: 447,
          width: 76,
          height: 76,
          borderRadius: 38,
          background: RED,
          border: `5px solid ${INK}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 30,
          color: '#FFFFFF',
          transform: `scale(${pulse})`,
        }}
      >
        VS
      </div>

      <Hud cam={cam}>
        <Title>KAMU TIM YANG MANA?</Title>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 855,
            display: 'flex',
            justifyContent: 'center',
            opacity: ctaOp,
          }}
        >
          <div
            style={{
              background: RED,
              color: '#FFFFFF',
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '10px 26px',
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 30,
            }}
          >
            TULIS DI KOMENTAR!
          </div>
        </div>
      </Hud>
    </>
  );
}

const SHOTS = [Shot1, Shot2, Shot3, Shot4, Shot5, Shot6, Shot7, Shot8, Shot9];

export const Full = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fontsReady = useFontsReady();
  const t = frame / fps;
  const dip = getDipOpacity(t);
  const shot = getActiveShot(t);
  const p = Math.min(1, Math.max(0, (t - CUTS[shot]) / (CUTS[shot + 1] - CUTS[shot])));
  const cam = camParams(shot, easeInOut(p));
  const Shot = SHOTS[shot];

  if (!fontsReady) return <AbsoluteFill style={{ backgroundColor: BG }} />;

  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Sound />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '0 0',
          transform: `translate(360px,640px) rotate(${cam.r}deg) scale(${cam.s}) translate(${-cam.fx}px,${-cam.fy}px)`,
        }}
      >
        <Bg />
        <Shot p={p} cam={cam} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 30, display: 'flex', justifyContent: 'center', gap: 6 }}>
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 56,
              height: 8,
              borderRadius: 4,
              background: i === shot ? RED : 'rgba(26,26,30,0.22)',
            }}
          />
        ))}
      </div>
      <Captions dip={dip} />
      {dip > 0 && <div style={{ position: 'absolute', inset: 0, backgroundColor: BG, opacity: dip, pointerEvents: 'none' }} />}
    </AbsoluteFill>
  );
};
