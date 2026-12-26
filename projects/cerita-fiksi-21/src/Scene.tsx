import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { WORDS1, type W } from "./words1";
import { WORDS2 } from "./words2";
import { WORDS3 } from "./words3";

export const FPS = 30;
export const TITLE_FRAMES = 90;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DEPTH = {
  SKY: { parallax: 0.15, scaleStart: 1.02, scaleEnd: 1.14, blur: 1.5 },
  DAM: { parallax: 0.35, scaleStart: 1.03, scaleEnd: 1.24, blur: 0.9 },
  VALVE: { parallax: 0.62, scaleStart: 1.04, scaleEnd: 1.48, blur: 0 },
  ATMOSPHERE: { parallax: 1.0, scaleStart: 1.05, scaleEnd: 1.62, blur: 0.35 },
  FOREGROUND: { parallax: 1.48, scaleStart: 1.06, scaleEnd: 1.78, blur: 3.6 },
} as const;
const CAMERA_ORIGIN = "50% 48%";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const ease = (x: number) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
const layerStyle = (camX: number, camY: number, dolly: number, cfg: { parallax: number; scaleStart: number; scaleEnd: number; blur: number }): React.CSSProperties => ({
  position: "absolute", inset: 0,
  transform: `translate3d(${(camX * cfg.parallax).toFixed(2)}px, ${(camY * cfg.parallax).toFixed(2)}px, 0) scale(${(cfg.scaleStart + (cfg.scaleEnd - cfg.scaleStart) * dolly).toFixed(4)})`,
  transformOrigin: CAMERA_ORIGIN,
  filter: cfg.blur > 0 ? `blur(${cfg.blur}px)` : undefined,
  willChange: "transform",
});

const STARS: ReadonlyArray<readonly [number, number, number, number]> = Array.from({ length: 42 }, (_, i) => [
  (i * 173) % 1060 + 10, (i * 97) % 430 + 40, 1 + (i % 3) * 0.5, i * 0.7,
] as const);
const CLOUDS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [150, 210, 300, 60, 4], [540, 170, 350, 72, 3], [920, 240, 310, 62, 5],
  [280, 350, 370, 70, 5.5], [770, 380, 390, 76, 4.5], [120, 500, 330, 62, 6],
  [620, 490, 430, 80, 5], [990, 530, 340, 66, 5.8], [430, 620, 470, 72, 6.5],
];
const RIPPLES: ReadonlyArray<readonly [number, number, number, number]> = Array.from({ length: 22 }, (_, i) => [
  80 + (i * 211) % 940, 760 + (i * 53) % 260, 60 + (i % 5) * 18, i * 0.9,
] as const);
const MOTES: ReadonlyArray<readonly [number, number, number, number, number]> = Array.from({ length: 34 }, (_, i) => [
  90 + (i * 149) % 920, 500 + (i * 113) % 850, 2 + (i % 3), (i % 2 ? 1 : -1) * (14 + i % 18), i * 0.63,
] as const);
const DROPS: ReadonlyArray<readonly [number, number, number, number, number]> = Array.from({ length: 26 }, (_, i) => [
  300 + (i * 67) % 520, 980 + (i * 41) % 260, 3 + (i % 4), 90 + (i % 5) * 35, i * 0.37,
] as const);
const FOOTPRINTS: ReadonlyArray<readonly [number, number, number, boolean]> = [
  [300, 1330, 38, false], [362, 1352, 30, true], [424, 1370, 22, false],
  [486, 1386, 14, true], [548, 1398, 6, false], [606, 1406, -2, true],
];
const CONCRETE_LINES = Array.from({ length: 9 }, (_, i) => 640 + i * 86);
const DAM_SEAMS = Array.from({ length: 11 }, (_, i) => -80 + i * 124);

interface St {
  camX: number; camY: number; dolly: number; wheel: number; gate: number;
  redLamp: number; fog: number; shake: number; door: number; book: number;
  gauge: number; foot: number; footFade: number; dawn: number; warm: number;
  dread: number; spray: number; write: number;
}

// Kamera beda tiap beat: [narTime, camX, camY, dolly]
const CAM: Record<number, ReadonlyArray<readonly [number, number, number, number]>> = {
  1: [[-3, 26, 18, 0], [0, 18, 10, 0.08], [3.4, -14, 4, 0.2], [7.08, 10, -8, 0.3], [10.26, -22, -18, 0.42], [13.72, 16, 14, 0.5], [16.64, -18, 26, 0.58], [20.08, 12, 34, 0.66], [23.36, -8, 6, 0.82], [26.54, 20, -4, 0.9], [29.86, -26, 12, 0.96], [33, -26, 12, 1]],
  2: [[-3, -20, 10, 0.55], [0, -24, 8, 0.62], [2.4, 14, 2, 0.68], [5.96, 30, 18, 0.84], [9.14, 18, 10, 0.9], [12.7, -16, -14, 0.62], [15.86, -6, 0, 0.78], [19.08, 8, 8, 0.84], [22.42, -12, -6, 0.9], [25.64, 6, 36, 0.96], [28.3, 0, 18, 1], [33, 0, 18, 1]],
  3: [[-3, 10, 6, 0.6], [0, 22, -10, 0.72], [3.34, 34, -16, 0.9], [6.7, -18, -20, 0.55], [10.08, 8, 0, 0.68], [13.56, -8, 6, 0.74], [16.44, -4, 4, 0.88], [19.58, 4, 2, 0.94], [22.86, 28, 16, 0.9], [26.56, 6, 34, 0.8], [29.12, -10, -6, 0.5], [33, -10, -6, 0.46]],
};
const camAt = (part: number, t: number) => {
  const k = CAM[part];
  const times = k.map((x) => x[0]);
  return {
    camX: interpolate(t, times, k.map((x) => x[1]), clamp),
    camY: interpolate(t, times, k.map((x) => x[2]), clamp),
    dolly: interpolate(t, times, k.map((x) => x[3]), clamp),
  };
};

const compute = (part: number, t: number, n: number): St => {
  const c = camAt(part, n);
  let wheel = 0, gate = 0, redLamp = 0.25, fog = 0.35, shake = 0, door = 1,
    book = 0, gauge = 0.35, foot = 0, footFade = 1, dawn = 0, warm = 0, dread = 0, write = 0;
  if (part === 1) {
    fog = 0.3 + 0.55 * ramp(n, 7.08, 9.72);
    redLamp = n < 10.26 ? 0.25 : (Math.sin(n * 7) > 0 ? 1 : 0.15);
    shake = 2.2 * ramp(n, 13.72, 14.4) * (1 - ramp(n, 15.6, 16.22)) + 3 * ramp(n, 26.54, 27.2) * (1 - ramp(n, 28.6, 29.2));
    foot = ramp(n, 20.08, 22.84) * 6;
    wheel = 720 * ease(ramp(n, 23.36, 29.2)) + 90 * ramp(n, 29.2, 32.86);
    gate = ease(ramp(n, 26.54, 29.2));
    door = 1 - ease(ramp(n, 29.86, 30.5));
    dread = 0.22 * ramp(n, 26.54, 32.86);
  } else if (part === 2) {
    gate = 0.85 - 0.45 * ramp(n, 2.4, 5.36) + 0.35 * ramp(n, 28.3, 32.28);
    wheel = 810 + 140 * ramp(n, 0, 5.36) + 260 * ramp(n, 28.3, 32.28);
    door = ease(ramp(n, 2.4, 4.2));
    book = ramp(n, 5.96, 8.58);
    warm = 0.7 * ramp(n, 9.14, 12.18) * (1 - ramp(n, 19.08, 21.84));
    redLamp = n < 22.42 ? (Math.sin(n * 6) > -0.2 ? 0.9 : 0.3) : 0.03;
    fog = 0.45 + 0.4 * ramp(n, 22.42, 28.3);
    foot = 6; footFade = 0.55 + 0.45 * ramp(n, 25.64, 28.3);
    gauge = 0.55 + 0.3 * ramp(n, 28.3, 32.28);
    shake = 4.5 * ramp(n, 28.3, 30.5);
    dread = 0.3 * ramp(n, 22.42, 32.28);
  } else {
    gate = 0.75 + 0.25 * ramp(n, 6.7, 9.5) - 0.85 * ramp(n, 22.86, 29.12);
    wheel = 1210 + 620 * ease(ramp(n, 16.44, 22.3));
    redLamp = 0.05 + 0.2 * ramp(n, 29.12, 32.82);
    gauge = 0.85 + 0.15 * ramp(n, 3.34, 6.12) - 0.55 * ramp(n, 22.86, 26.04);
    warm = 0.8 * ramp(n, 10.08, 15.88);
    book = ramp(n, 22.86, 24.5);
    write = ramp(n, 23.9, 26.04);
    foot = 6; footFade = 1 - ramp(n, 26.56, 29.12);
    fog = 0.6 - 0.4 * ramp(n, 22.86, 32.82);
    dawn = ramp(n, 26.56, 32.82);
    shake = 2 * ramp(n, 6.7, 8) * (1 - ramp(n, 16.44, 19.08));
  }
  return { ...c, wheel, gate: clamp01(gate), redLamp, fog, shake, door, book, gauge, foot, footFade, dawn, warm, dread, spray: clamp01(gate), write };
};

const Layer1: React.FC<{ t: number; s: St }> = ({ t, s }) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#060d1d" /><stop offset="0.45" stopColor="#0d1d33" />
        <stop offset="0.75" stopColor="#16304a" /><stop offset="1" stopColor="#0a1826" />
      </linearGradient>
      <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#f4ecd2" /><stop offset="0.7" stopColor="#d9d2b4" /><stop offset="1" stopColor="#b8b294" />
      </radialGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#sky)" />
    {STARS.map(([x, y, r, p], i) => <circle key={i} cx={x} cy={y} r={r} fill="#dfe9f5" opacity={0.25 + 0.3 * Math.abs(Math.sin(t * 0.7 + p))} />)}
    <circle cx="842" cy="252" r="86" fill="#e8e0c2" opacity={0.14 + 0.1 * s.dawn} />
    <circle cx="842" cy="252" r="54" fill="url(#moon)" opacity="0.92" />
    <circle cx="822" cy="238" r="9" fill="#c9c2a4" opacity="0.6" /><circle cx="862" cy="270" r="7" fill="#c9c2a4" opacity="0.5" />
    {CLOUDS.map(([x, y, rx, ry, sp], i) => (
      <ellipse key={i} cx={x + Math.sin(t * 0.05 * sp + i) * 26} cy={y} rx={rx} ry={ry} fill="#13263e" opacity={0.42} />
    ))}
    <path d="M0 720 L180 600 L360 690 L540 580 L730 680 L900 590 L1080 690 L1080 1920 L0 1920 Z" fill="#0a1a29" />
    <path d="M0 800 L220 700 L460 790 L700 695 L1080 800 L1080 1920 L0 1920 Z" fill="#081521" />
    <rect x="0" y="740" width="1080" height="330" fill="#0e2a42" opacity="0.85" />
    {RIPPLES.map(([x, y, w, p], i) => (
      <line key={i} x1={x - w / 2 + Math.sin(t * 0.8 + p) * 12} y1={y} x2={x + w / 2 + Math.sin(t * 0.8 + p) * 12} y2={y} stroke="#9fc4e0" strokeWidth="3" opacity={0.1 + 0.12 * Math.abs(Math.sin(t + p))} strokeLinecap="round" />
    ))}
    <ellipse cx="842" cy="830" rx="70" ry="150" fill="#e8e0c2" opacity="0.1" />
  </svg>
);

const Layer2: React.FC<{ t: number; s: St }> = ({ t, s }) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="dam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3d4a58" /><stop offset="0.5" stopColor="#2b3745" /><stop offset="1" stopColor="#18222e" />
      </linearGradient>
    </defs>
    <path d="M-60 640 Q540 540 1140 640 L1140 1500 Q540 1400 -60 1500 Z" fill="url(#dam)" />
    {DAM_SEAMS.map((x, i) => <path key={i} d={`M${x} 620 Q${x + 30} 1060 ${x} 1490`} stroke="#101a26" strokeWidth="5" opacity="0.55" fill="none" />)}
    {CONCRETE_LINES.map((y, i) => <path key={i} d={`M-60 ${y} Q540 ${y - 90} 1140 ${y}`} stroke="#131e2a" strokeWidth="4" opacity="0.5" fill="none" />)}
    <path d="M-60 640 Q540 540 1140 640 L1140 692 Q540 592 -60 692 Z" fill="#4a5a6c" />
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x={30 + i * 92} y={600 - Math.sin((i / 11) * Math.PI) * 42} width="10" height="54" fill="#22303f" />
    ))}
    <path d="M20 606 Q540 506 1060 606" stroke="#5a6d80" strokeWidth="8" fill="none" />
    <g>
      <rect x="856" y="470" width="118" height="150" fill="#24313f" stroke="#101a26" strokeWidth="5" />
      <path d="M842 472 L915 416 L988 472 Z" fill="#16222f" />
      <rect x="886" y="510" width="58" height="66" fill="#f2c66d" opacity={0.35 + 0.4 * s.warm} />
      <line x1="915" y1="510" x2="915" y2="576" stroke="#24313f" strokeWidth="6" />
    </g>
    {Array.from({ length: 10 }, (_, i) => (
      <rect key={i} x={120 + i * 26} y={700 + i * 44} width="150" height="18" fill="#334353" stroke="#141f2b" strokeWidth="3" />
    ))}
    <ellipse cx="540" cy="1560" rx="620" ry="190" fill="#0d2438" opacity="0.9" />
    {RIPPLES.slice(0, 12).map(([x, y, w, p], i) => (
      <line key={i} x1={x - w / 2} y1={1460 + (y - 760) * 0.55} x2={x + w / 2} y2={1460 + (y - 760) * 0.55} stroke="#8fb8d8" strokeWidth="3" opacity={0.12 + 0.1 * Math.abs(Math.sin(t * 1.2 + p))} strokeLinecap="round" />
    ))}
  </svg>
);

const Layer3: React.FC<{ t: number; s: St }> = ({ t, s }) => {
  const gateY = 1010 - s.gate * 190;
  const needle = -115 + s.gauge * 230;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#54626f" /><stop offset="0.5" stopColor="#394654" /><stop offset="1" stopColor="#232f3c" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfeaf8" /><stop offset="1" stopColor="#4d87ad" />
        </linearGradient>
        <radialGradient id="redglow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff5a4a" stopOpacity="0.85" /><stop offset="1" stopColor="#ff5a4a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="70" y="560" width="940" height="880" rx="26" fill="#1b2734" opacity="0.88" />
      <rect x="70" y="560" width="940" height="880" rx="26" fill="none" stroke="#0d1622" strokeWidth="10" />
      {CONCRETE_LINES.map((y, i) => <line key={i} x1="90" y1={y} x2="990" y2={y} stroke="#121e2b" strokeWidth="4" opacity="0.6" />)}
      {/* pintu ruang kiri */}
      <g>
        <rect x="118" y="820" width="168" height="470" fill="#0c141f" stroke="#334353" strokeWidth="8" />
        <g transform={`translate(${118 + (1 - s.door) * 0} 820) scale(${Math.max(0.12, s.door)} 1)`}>
          <rect x="0" y="0" width="168" height="470" fill="url(#steel)" stroke="#141f2b" strokeWidth="6" />
          <circle cx="132" cy="240" r="15" fill="#8a97a5" />
          <rect x="22" y="60" width="124" height="120" fill="none" stroke="#1c2836" strokeWidth="6" />
          <rect x="22" y="280" width="124" height="120" fill="none" stroke="#1c2836" strokeWidth="6" />
        </g>
        <rect x="118" y="780" width="168" height="34" fill="#24313f" />
      </g>
      {/* lampu darurat merah */}
      <circle cx="540" cy="648" r={120 + 40 * s.redLamp} fill="url(#redglow)" opacity={s.redLamp * 0.75} />
      <rect x="508" y="606" width="64" height="26" fill="#2a3644" />
      <circle cx="540" cy="652" r="27" fill={s.redLamp > 0.2 ? "#ff4a3a" : "#5a2a28"} stroke="#1c2836" strokeWidth="6" />
      {/* pintu air ketiga */}
      <g>
        <rect x="330" y="760" width="330" height="540" fill="#0a1622" stroke="#3d4f61" strokeWidth="10" />
        <rect x="330" y="1180" width="330" height="120" fill="#123650" opacity="0.9" />
        <g transform={`translate(0 ${gateY - 1010})`}>
          <rect x="346" y="1010" width="298" height="280" fill="url(#steel)" stroke="#141f2b" strokeWidth="7" />
          {[0, 1, 2, 3].map((i) => <line key={i} x1="346" y1={1070 + i * 58} x2="644" y2={1070 + i * 58} stroke="#1c2836" strokeWidth="8" />)}
          {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={386 + i * 56} cy="1042" r="9" fill="#8a97a5" />)}
          <text x="495" y="1150" textAnchor="middle" fontFamily="Arial" fontSize="92" fontWeight="900" fill="#c8d4e0" opacity="0.8">3</text>
        </g>
        {s.spray > 0.03 && (
          <g opacity={s.spray}>
            <path d={`M346 ${gateY + 280} L644 ${gateY + 280} L700 1400 L290 1400 Z`} fill="url(#water)" opacity="0.55" />
            {DROPS.map(([x, y, r, sp, p], i) => {
              const yy = 1120 + ((t * sp + p * 160) % 300);
              return <circle key={i} cx={x} cy={yy} r={r} fill="#dff2fc" opacity={0.35 + 0.4 * Math.abs(Math.sin(t * 3 + p))} />;
            })}
            <ellipse cx="495" cy="1406" rx="240" ry="34" fill="#e6f5fd" opacity={0.35 + 0.2 * Math.sin(t * 5)} />
          </g>
        )}
      </g>
      {/* roda katup */}
      <g>
        <rect x="742" y="1040" width="34" height="250" fill="#2a3644" />
        <g transform={`rotate(${s.wheel.toFixed(1)} 759 940)`}>
          <circle cx="759" cy="940" r="158" fill="none" stroke="#7a4a34" strokeWidth="30" />
          <circle cx="759" cy="940" r="158" fill="none" stroke="#a06a48" strokeWidth="10" opacity="0.7" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <line key={a} x1="759" y1="940" x2={759 + 150 * Math.cos((a * Math.PI) / 180)} y2={940 + 150 * Math.sin((a * Math.PI) / 180)} stroke="#7a4a34" strokeWidth="22" strokeLinecap="round" />
          ))}
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle key={a} cx={759 + 158 * Math.cos((a * Math.PI) / 180)} cy={940 + 158 * Math.sin((a * Math.PI) / 180)} r="17" fill="#8a563c" />
          ))}
        </g>
        <circle cx="759" cy="940" r="42" fill="#4a382c" stroke="#241a14" strokeWidth="7" />
        <circle cx="759" cy="940" r="15" fill="#9aa7b4" />
      </g>
      {/* jarum pengukur */}
      <g>
        <circle cx="892" cy="712" r="76" fill="#d8dee2" stroke="#2a3644" strokeWidth="10" />
        <path d="M838 660 A76 76 0 0 1 946 660" fill="none" stroke="#c63a2e" strokeWidth="13" />
        {[-115, -60, 0, 60, 115].map((a) => (
          <line key={a} x1={892 + 56 * Math.sin((a * Math.PI) / 180)} y1={712 - 56 * Math.cos((a * Math.PI) / 180)} x2={892 + 68 * Math.sin((a * Math.PI) / 180)} y2={712 - 68 * Math.cos((a * Math.PI) / 180)} stroke="#2a3644" strokeWidth="5" />
        ))}
        <line x1="892" y1="712" x2={892 + 62 * Math.sin((needle * Math.PI) / 180)} y2={712 - 62 * Math.cos((needle * Math.PI) / 180)} stroke="#c63a2e" strokeWidth="8" strokeLinecap="round" />
        <circle cx="892" cy="712" r="11" fill="#2a3644" />
      </g>
      {/* buku catatan */}
      <g opacity={0.75 + 0.25 * s.book}>
        <rect x="700" y="1246" width="230" height="26" fill="#4a3a2c" />
        <g transform="rotate(-4 815 1210)">
          <rect x="716" y="1148" width="198" height="104" rx="8" fill="#d9cdb2" stroke="#6a5a44" strokeWidth="5" />
          <line x1="815" y1="1148" x2="815" y2="1252" stroke="#6a5a44" strokeWidth="4" />
          {[0, 1, 2, 3].map((i) => <line key={i} x1="734" y1={1174 + i * 19} x2="798" y2={1174 + i * 19} stroke="#7a6c54" strokeWidth="4" opacity="0.75" />)}
          {[0, 1, 2].map((i) => <line key={i} x1="832" y1={1174 + i * 19} x2="896" y2={1174 + i * 19} stroke="#7a6c54" strokeWidth="4" opacity="0.75" />)}
          {s.write > 0 && <line x1="832" y1="1231" x2={832 + 64 * s.write} y2="1231" stroke="#3a4a6a" strokeWidth="5" strokeLinecap="round" />}
          <ellipse cx="770" cy="1216" rx="42" ry="20" fill="#8fb8d8" opacity="0.35" />
        </g>
        {s.book > 0.05 && <ellipse cx="815" cy="1200" rx="150" ry="86" fill="#f2c66d" opacity={0.14 * s.book} />}
      </g>
      {/* jejak basah */}
      {FOOTPRINTS.map(([x, y, rot, right], i) => {
        const op = clamp01(s.foot - i) * s.footFade;
        if (op <= 0.01) return null;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`} opacity={op * 0.85}>
            <ellipse cx={right ? 10 : -10} cy="0" rx="17" ry="34" fill="#bfe0f2" opacity="0.5" />
            <ellipse cx={right ? 10 : -10} cy="40" rx="14" ry="15" fill="#bfe0f2" opacity="0.45" />
          </g>
        );
      })}
      <rect x="70" y="1396" width="940" height="44" fill="#141f2b" opacity="0.85" />
      <ellipse cx="540" cy="1418" rx="430" ry="22" fill="#7fb2d4" opacity={0.14 + 0.18 * s.spray} />
    </svg>
  );
};

const Layer4: React.FC<{ t: number; s: St }> = ({ t, s }) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <radialGradient id="torch" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.5" /><stop offset="1" stopColor="#ffe2a0" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx={540 + Math.sin(t * 0.45) * 190} cy={980 + Math.cos(t * 0.37) * 130} rx="430" ry="520" fill="url(#torch)" opacity="0.75" />
    {MOTES.map(([x, y, r, dx, p], i) => (
      <circle key={i} cx={x + Math.sin(t * 0.35 + p) * dx} cy={y + Math.cos(t * 0.28 + p) * 22} r={r} fill="#dfeaf4" opacity={(0.14 + 0.3 * s.fog) * (0.5 + 0.5 * Math.abs(Math.sin(t + p)))} />
    ))}
    {[0, 1, 2, 3, 4].map((i) => (
      <ellipse key={i} cx={200 + i * 190 + Math.sin(t * 0.22 + i * 1.7) * 60} cy={760 + i * 130} rx={300} ry={64} fill="#cfe0ee" opacity={0.1 * s.fog + 0.05} />
    ))}
    {DROPS.slice(0, 14).map(([x, , r, sp, p], i) => (
      <line key={i} x1={x + 160} y1={620 + ((t * sp * 1.6 + p * 220) % 700)} x2={x + 154} y2={656 + ((t * sp * 1.6 + p * 220) % 700)} stroke="#bfe0f2" strokeWidth={r * 0.7} opacity={0.28 * s.fog + 0.1} strokeLinecap="round" />
    ))}
  </svg>
);

const Layer5: React.FC<{ t: number; s: St }> = ({ t }) => (
  <svg width="1080" height="1920" viewBox="0 0 1080 1920">
    <circle cx="-90" cy="1620" r="300" fill="none" stroke="#5a3a2a" strokeWidth="64" opacity="0.75" />
    <circle cx="1170" cy="330" r="240" fill="none" stroke="#4a3024" strokeWidth="52" opacity="0.6" />
    {Array.from({ length: 12 }, (_, i) => {
      const x = 70 + (i * 173) % 960, y = 240 + (i * 211) % 1250;
      return <ellipse key={i} cx={x} cy={y + Math.sin(t * 0.3 + i) * 8} rx={8 + (i % 4) * 3} ry={12 + (i % 4) * 4} fill="#cfe6f4" opacity="0.3" />;
    })}
  </svg>
);

const Captions: React.FC<{ words: W[]; narTime: number }> = ({ words, narTime }) => {
  if (narTime < 0) return null;
  let cur = -1;
  for (const w of words) if (narTime >= w.start - 0.02) cur = Math.max(cur, w.sent);
  if (cur < 0) return null;
  const sentWords = words.filter((w) => w.sent === cur);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1555, display: "flex", justifyContent: "center", padding: "0 72px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 936, fontFamily: "Arial, Helvetica, sans-serif", fontSize: 54, fontWeight: 800, lineHeight: 1.34, color: "#ffffff", textAlign: "center", wordWrap: "break-word", textShadow: "3px 3px 0 #000, -3px 3px 0 #000, 3px -3px 0 #000, -3px -3px 0 #000, 0 8px 18px rgba(0,0,0,0.8)" }}>
        {sentWords.map((w, i) => (
          <span key={i} style={{ opacity: narTime >= w.start - 0.02 ? 1 : 0 }}>{w.w}{i < sentWords.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </div>
  );
};

export const Scene: React.FC<{ part: number }> = ({ part }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const narTime = t - TITLE_FRAMES / FPS;
  const words = part === 1 ? WORDS1 : part === 2 ? WORDS2 : WORDS3;
  const lastWordEnd = words[words.length - 1].end;
  const s = compute(part, t, narTime);
  const shakeX = s.shake * Math.sin(t * 43), shakeY = s.shake * Math.cos(t * 37) * 0.6;
  const titleOpacity = interpolate(frame, [0, 14, 74, 89], [0, 1, 1, 0], clamp);
  const dimOpacity = interpolate(frame, [0, 89], [0.34, 0], clamp);
  const endOpacity = interpolate(narTime, [lastWordEnd - 0.3, lastWordEnd + 0.5], [0, 1], clamp);
  const endTitle = part === 3 ? "TAMAT" : "BERSAMBUNG...";
  const endSubtitle = part === 1 ? "Bagian 2 besok siang · ikuti Cerita Fiksi Malam"
    : part === 2 ? "Bagian 3 malam ini · ikuti Cerita Fiksi Malam"
    : "Ikuti Cerita Fiksi Malam untuk cerita baru";
  return (
    <AbsoluteFill style={{ backgroundColor: "#04080f", overflow: "hidden" }}>
      <div style={layerStyle(s.camX + shakeX, s.camY + shakeY, s.dolly, DEPTH.SKY)}><Layer1 t={t} s={s} /></div>
      <div style={layerStyle(s.camX + shakeX, s.camY + shakeY, s.dolly, DEPTH.DAM)}><Layer2 t={t} s={s} /></div>
      <div style={layerStyle(s.camX + shakeX, s.camY + shakeY, s.dolly, DEPTH.VALVE)}><Layer3 t={t} s={s} /></div>
      <div style={layerStyle(s.camX + shakeX, s.camY + shakeY, s.dolly, DEPTH.ATMOSPHERE)}><Layer4 t={t} s={s} /></div>
      <div style={layerStyle(s.camX + shakeX, s.camY + shakeY, s.dolly, DEPTH.FOREGROUND)}><Layer5 t={t} s={s} /></div>
      {(s.warm > 0.01 || s.dawn > 0.01) && (
        <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 84% 72% at 50% 48%, rgba(255,204,122,${(0.14 * s.warm + 0.18 * s.dawn).toFixed(3)}) 0%, rgba(255,168,94,0) 78%)` }} />
      )}
      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse 74% 64% at 50% 48%, rgba(0,0,0,0) 36%, rgba(3,6,11,0.52) 78%, rgba(2,4,8,0.86) 100%)" }} />
      <AbsoluteFill style={{ pointerEvents: "none", background: "linear-gradient(to bottom, rgba(2,5,9,0.44) 0%, rgba(2,5,9,0) 14%, rgba(2,5,9,0) 76%, rgba(2,5,9,0.8) 100%)" }} />
      <AbsoluteFill style={{ backgroundColor: "#020408", opacity: Math.max(dimOpacity, s.dread), pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: 34, left: 40, fontFamily: "Arial, sans-serif", fontSize: 24, fontWeight: 700, letterSpacing: 3.5, textTransform: "uppercase", color: "#ffffff", opacity: 0.72, textShadow: "2px 2px 0 #000" }}>Cerita Fiksi Malam</div>
      <div style={{ position: "absolute", top: 30, right: 40, fontFamily: "Arial, sans-serif", fontSize: 27, fontWeight: 600, color: "#ffffff", opacity: 0.9, border: "2px solid rgba(255,255,255,0.65)", borderRadius: 999, padding: "6px 18px", backgroundColor: "rgba(0,0,0,0.38)", textShadow: "1px 1px 0 #000" }}>cerita fiksi</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 612, textAlign: "center", opacity: titleOpacity, padding: "0 48px" }}>
        <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 64, fontWeight: 900, lineHeight: 1.1, letterSpacing: 1.6, color: "#ffffff", textShadow: "4px 4px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, 0 10px 24px rgba(0,0,0,0.75)" }}>
          PINTU AIR BENDUNGAN<br />TERBUKA SENDIRI
        </div>
        <div style={{ marginTop: 26, fontFamily: "Arial, Helvetica, sans-serif", fontSize: 40, fontWeight: 600, color: "#d7e1ea", textShadow: "2px 2px 0 #000" }}>
          {`Bagian ${part} dari 3 · cerita fiksi`}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 446, textAlign: "center", opacity: endOpacity, padding: "0 56px" }}>
        <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 48, fontWeight: 800, letterSpacing: 8, color: "#ffffff", textShadow: "3px 3px 0 #000, 0 8px 16px rgba(0,0,0,0.75)" }}>{endTitle}</div>
        <div style={{ marginTop: 20, fontFamily: "Arial, Helvetica, sans-serif", fontSize: 32, fontWeight: 600, letterSpacing: 1, color: "#dce6f0", textShadow: "2px 2px 0 #000, 0 4px 12px rgba(0,0,0,0.8)" }}>{endSubtitle}</div>
      </div>
      <Captions words={words} narTime={narTime} />
      <Sequence from={TITLE_FRAMES}><Audio src={staticFile(`narasi${part}.mp3`)} /></Sequence>
    </AbsoluteFill>
  );
};
