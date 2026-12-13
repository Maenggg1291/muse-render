import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { WORDS } from "./words";

export const FPS = 30;
export const TITLE_FRAMES = 90; // 3s title card
export const TOTAL_FRAMES = 975; // 32.5s

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Target window: third floor, room nine
const WIN = { x: 640, y: 760, w: 110, h: 140 };

const Stars: React.FC = () => {
  const pts: Array<[number, number, number]> = [
    [420, 140, 2.4], [560, 90, 1.8], [700, 200, 2.2], [880, 120, 1.6],
    [980, 260, 2.0], [620, 320, 1.5], [1020, 90, 2.4], [460, 420, 1.6],
    [760, 420, 1.8], [960, 470, 1.5], [380, 260, 1.7], [840, 330, 1.4],
    [520, 560, 1.4], [1010, 560, 1.6], [60, 520, 1.8], [90, 760, 1.4],
    [660, 540, 1.3], [240, 620, 1.3],
  ];
  return (
    <g fill="#cfe0ee">
      {pts.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} opacity={0.35 + (i % 4) * 0.12} />
      ))}
    </g>
  );
};

const Scene: React.FC<{
  glow: number;
  silh: number;
  flick: number;
  approach: number;
  leave: number;
  lit8: number;
  lit7: number;
  lit6: number;
  allLit: number;
  lamp: number;
  cam: number;
}> = ({ glow, silh, flick, approach, leave, lit8, lit7, lit6, allLit, lamp, cam }) => {
  const winOpacity = Math.max(0.1, glow * (1 - leave * 0.92), allLit * 0.95) * flick;
  const floors = [760, 980, 1200];
  const cols = [300, 430, 510, 780, 890];
  const silhScale = 1 + 0.45 * approach;
  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <defs>
        <linearGradient id="skyH" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#263444" />
          <stop offset="55%" stopColor="#16202c" />
          <stop offset="100%" stopColor="#0a1017" />
        </linearGradient>
        <linearGradient id="coneH" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd98c" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#ffd98c" stopOpacity="0.02" />
        </linearGradient>
        <radialGradient id="haloH" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffca66" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffca66" stopOpacity="0" />
        </radialGradient>
        <clipPath id="winClipH">
          <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} />
        </clipPath>
      </defs>

      <rect x="-120" y="0" width="1320" height="1920" fill="url(#skyH)" />
      {/* LAPIS BELAKANG: langit, bintang, bulan — parallax lambat */}
      <g transform={`translate(${cam * 0.25} ${cam * 0.04})`}>
      <Stars />

      {/* moon */}
      <circle cx="185" cy="252" r="150" fill="#e9eff3" opacity="0.07" />
      <circle cx="185" cy="252" r="116" fill="#e9eff3" />
      <circle cx="150" cy="220" r="17" fill="#d5dde3" />
      <circle cx="215" cy="285" r="12" fill="#d5dde3" />
      <circle cx="180" cy="310" r="8" fill="#dbe2e8" />
      <circle cx="228" cy="215" r="9" fill="#dbe2e8" />

      {/* tree branches top-left */}
      <g stroke="#070b0f" fill="none" strokeLinecap="round">
        <path d="M-10 60 C 90 90, 170 70, 260 20" strokeWidth="17" />
        <path d="M60 78 C 110 130, 130 160, 175 205" strokeWidth="10" />
        <path d="M150 68 C 200 110, 235 120, 285 118" strokeWidth="8" />
        <path d="M105 118 C 130 150, 138 175, 140 205" strokeWidth="6" />
        <path d="M205 92 C 240 105, 262 100, 292 82" strokeWidth="5" />
        <path d="M-10 170 C 60 185, 105 175, 155 140" strokeWidth="11" />
      </g>

      </g>
      {/* ground */}
      <rect x="-120" y="1480" width="1320" height="440" fill="#070c11" />
      <ellipse cx="620" cy="1518" rx="420" ry="30" fill="#000000" opacity="0.4" />

      {/* LAPIS TENGAH: gedung rumah sakit — parallax sedang */}
      <g transform={`translate(${cam * 0.6} 0)`}>
        {/* main block */}
        <rect x="260" y="680" width="760" height="800" fill="#232e3c" />
        <rect x="260" y="680" width="760" height="800" fill="#ffffff" opacity="0.02" />
        {/* roof + cornice */}
        <polygon points="240,686 1040,686 990,620 290,620" fill="#141c26" />
        <rect x="240" y="680" width="800" height="16" fill="#10161f" />
        {/* floor bands */}
        <rect x="260" y="940" width="760" height="10" fill="#1b2531" />
        <rect x="260" y="1160" width="760" height="10" fill="#1b2531" />
        {/* faded red cross sign on roof */}
        <g opacity="0.85">
          <rect x="612" y="520" width="56" height="96" fill="#5a2730" />
          <rect x="592" y="540" width="96" height="56" fill="#5a2730" />
        </g>
        <rect x="632" y="616" width="16" height="14" fill="#0d131b" />

        {/* unlit windows */}
        {floors.map((y) =>
          cols.map((x) => (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width="80" height="140" fill="#121a24" stroke="#0c1219" strokeWidth="6" />
              <line x1={x + 40} y1={y} x2={x + 40} y2={y + 140} stroke="#0c1219" strokeWidth="5" />
              <line x1={x} y1={y + 70} x2={x + 80} y2={y + 70} stroke="#0c1219" strokeWidth="4" />
            </g>
          ))
        )}
        {/* one dim ground-floor guard window */}
        <rect x="300" y="1200" width="80" height="140" fill="#f6c96d" opacity="0.28" />
        <rect x="300" y="1200" width="80" height="140" fill="none" stroke="#0c1219" strokeWidth="6" />
        <line x1="340" y1="1200" x2="340" y2="1340" stroke="#0c1219" strokeWidth="5" />

        {/* target window halo + glass */}
        <ellipse cx={WIN.x + WIN.w / 2} cy={WIN.y + WIN.h / 2} rx="135" ry="150" fill="url(#haloH)" opacity={winOpacity} />
        <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="#121a24" />
        <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="#f6c96d" opacity={winOpacity} />
        {/* silhouette woman against lit window */}
        <g clipPath="url(#winClipH)" opacity={silh * (1 - leave)}>
          <g transform={`translate(695 900) scale(${silhScale}) translate(-695 -900)`}>
            <path d="M678 900 L678 818 C678 788 686 778 695 778 C704 778 712 788 712 818 L712 900 Z" fill="#04060a" />
            <ellipse cx="695" cy="800" rx="16" ry="20" fill="#04060a" />
            <path d="M672 900 C676 872 686 862 695 862 C704 862 714 872 718 900 Z" fill="#04060a" />
          </g>
        </g>
        <line x1={WIN.x + WIN.w / 2} y1={WIN.y} x2={WIN.x + WIN.w / 2} y2={WIN.y + WIN.h} stroke="#0c1219" strokeWidth="5" />
        <line x1={WIN.x} y1={WIN.y + 70} x2={WIN.x + WIN.w} y2={WIN.y + 70} stroke="#0c1219" strokeWidth="4" />
        <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill="none" stroke="#0c1219" strokeWidth="6" />
        {/* room number */}
        <text x="695" y="748" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="30" fontWeight="700" fill="#7d8ea1">9</text>

        {/* sequential bells: rooms 8, 7, 6 light up approaching */}
        {[[510, lit8, "8"], [430, lit7, "7"], [300, lit6, "6"]].map(([x, o, n]) => (
          <g key={String(n)}>
            <rect x={Number(x) + 7} y={767} width="66" height="126" fill="#f6c96d" opacity={Math.max(Number(o), allLit) * 0.92 * flick} />
            <rect x={Number(x)} y={760} width="80" height="140" fill="none" stroke="#0c1219" strokeWidth="6" />
            <line x1={Number(x) + 40} y1={760} x2={Number(x) + 40} y2={900} stroke="#0c1219" strokeWidth="5" />
            <text x={Number(x) + 40} y={748} textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="30" fontWeight="700" fill="#7d8ea1">{n}</text>
          </g>
        ))}
        {/* all third-floor windows blaze at the end */}
        {[780, 890].map((x) => (
          <rect key={x} x={x + 7} y={767} width="66" height="126" fill="#f6c96d" opacity={allLit * 0.92 * flick} />
        ))}

        {/* entrance */}
        <rect x="600" y="1330" width="150" height="150" fill="#18212c" />
        <rect x="600" y="1330" width="150" height="150" fill="none" stroke="#0d131b" strokeWidth="5" />
        <line x1="675" y1="1330" x2="675" y2="1480" stroke="#0d131b" strokeWidth="4" />
        <polygon points="585,1332 765,1332 740,1296 610,1296" fill="#141c26" />
        <circle cx="675" cy="1312" r="8" fill="#ffd98c" opacity="0.8" />
        <ellipse cx="675" cy="1492" rx="130" ry="18" fill="#ffd98c" opacity="0.08" />
      </g>

      {/* LAPIS DEPAN: lampu jalan + pohon mati — parallax cepat */}
      <g transform={`translate(${cam * 1.15} ${cam * 0.1})`}>
      <polygon points="110,826 0,1502 330,1502" fill="url(#coneH)" opacity={lamp} />
      {/* lamp post (foreground, left) */}
      <rect x="104" y="826" width="12" height="664" fill="#0a0f15" />
      <path d="M110 832 C110 790 116 772 146 764" stroke="#0a0f15" strokeWidth="11" fill="none" strokeLinecap="round" />
      <polygon points="124,750 172,750 160,778 136,778" fill="#0a0f15" />
      <circle cx="148" cy="782" r="10" fill="#ffd98c" opacity={0.15 + 0.85 * lamp} />
      <circle cx="148" cy="782" r="24" fill="#ffd98c" opacity={0.18 * lamp} />
      <ellipse cx="150" cy="1508" rx="150" ry="24" fill="#ffd98c" opacity={0.10 * lamp} />
      <rect x="86" y="1492" width="48" height="10" fill="#0a0f15" />

      {/* dead tree right */}
      <g stroke="#070b0f" fill="none" strokeLinecap="round">
        <path d="M1015 1490 C1010 1350 1012 1250 1000 1140" strokeWidth="16" />
        <path d="M1005 1280 C960 1220 930 1200 890 1190" strokeWidth="9" />
        <path d="M1002 1180 C1030 1120 1045 1090 1075 1060" strokeWidth="8" />
        <path d="M1000 1145 C970 1090 945 1065 905 1045" strokeWidth="7" />
      </g>
      </g>
    </svg>
  );
};

const Captions: React.FC<{ narTime: number }> = ({ narTime }) => {
  if (narTime < 0) return null;
  let cur = -1;
  for (const w of WORDS) {
    if (narTime >= w.start - 0.02) cur = Math.max(cur, w.sent);
  }
  if (cur < 0) return null;
  const sentWords = WORDS.filter((w) => w.sent === cur);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1560,
        display: "flex",
        justifyContent: "center",
        padding: "0 70px",
      }}
    >
      <div
        style={{
          fontFamily: "Arial, Helvetica, sans-serif",
          fontSize: 56,
          fontWeight: 800,
          lineHeight: 1.35,
          color: "#ffffff",
          textAlign: "center",
          textShadow:
            "3px 3px 0 #000, -3px 3px 0 #000, 3px -3px 0 #000, -3px -3px 0 #000, 0 8px 16px rgba(0,0,0,0.65)",
        }}
      >
        {sentWords.map((w, i) => (
          <span key={i} style={{ opacity: narTime >= w.start - 0.02 ? 1 : 0 }}>
            {w.w}
            {i < sentWords.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </div>
  );
};

export const BelKamar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = frame / FPS;
  const narTime = t - TITLE_FRAMES / FPS;

  const zoom = interpolate(frame, [0, durationInFrames], [1.04, 1.16], clamp);
  // kamera 2.5D: pan perlahan, tiap lapis bergerak beda kecepatan
  const cam = interpolate(frame, [0, durationInFrames], [46, -46], clamp);
  // room nine already lit, dies as he turns around (~0.7s)
  const glow = 1;
  const flick = 0.94 + 0.06 * Math.sin(frame * 0.55) * Math.sin(frame * 0.13);
  const silh = interpolate(narTime, [0, 0.6], [1, 0], clamp);
  const approach = 0;
  const leave = interpolate(narTime, [0.6, 1.4], [0, 1], clamp);
  // bells approach: room 8 (~5.1s), 7 (~6.3s), 6 (~7.2s)
  const lit8 = interpolate(narTime, [4.7, 5.3], [0, 1], clamp);
  const lit7 = interpolate(narTime, [6.0, 6.6], [0, 1], clamp);
  const lit6 = interpolate(narTime, [7.0, 7.5], [0, 1], clamp);
  // flashlight dies (~24.2s); every bell at once (~26.2s)
  const lamp = interpolate(narTime, [23.9, 24.4], [1, 0], clamp);
  const allLit = interpolate(narTime, [25.9, 26.6], [0, 1], clamp);

  const titleOpacity = interpolate(frame, [0, 14, 74, 89], [0, 1, 1, 0], clamp);
  const dimOpacity = interpolate(frame, [0, 89], [0.34, 0], clamp);
  const endOpacity = interpolate(narTime, [27.8, 28.5], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a1017", overflow: "hidden" }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          transform: `scale(${zoom})`,
          transformOrigin: "62% 48%",
        }}
      >
        <Scene glow={glow} silh={silh} flick={flick} approach={approach} leave={leave} lit8={lit8} lit7={lit7} lit6={lit6} allLit={allLit} lamp={lamp} cam={cam} />
      </div>

      {/* dim during title */}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: dimOpacity }} />

      {/* labels */}
      <div
        style={{
          position: "absolute",
          top: 34,
          left: 40,
          fontFamily: "Arial, sans-serif",
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 4,
          color: "#ffffff",
          opacity: 0.7,
          textShadow: "2px 2px 0 #000",
        }}
      >
        CERITA FIKSI MALAM
      </div>
      <div
        style={{
          position: "absolute",
          top: 30,
          right: 40,
          fontFamily: "Arial, sans-serif",
          fontSize: 27,
          fontWeight: 600,
          color: "#ffffff",
          opacity: 0.9,
          border: "2px solid rgba(255,255,255,0.65)",
          borderRadius: 999,
          padding: "6px 18px",
          backgroundColor: "rgba(0,0,0,0.35)",
          textShadow: "1px 1px 0 #000",
        }}
      >
        cerita fiksi
      </div>

      {/* title card */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 700,
          textAlign: "center",
          opacity: titleOpacity,
          padding: "0 60px",
        }}
      >
        <div
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 88,
            fontWeight: 900,
            letterSpacing: 3,
            color: "#ffffff",
            textShadow:
              "4px 4px 0 #000, -2px 2px 0 #000, 2px -2px 0 #000, 0 10px 24px rgba(0,0,0,0.7)",
          }}
        >
          BEL KAMAR SEMBILAN
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 40,
            fontWeight: 600,
            color: "#d7e1ea",
            textShadow: "2px 2px 0 #000",
          }}
        >
          Bagian 2 dari 3 · cerita fiksi
        </div>
      </div>

      {/* end hook */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1080,
          textAlign: "center",
          opacity: endOpacity,
          fontFamily: "Arial, Helvetica, sans-serif",
          fontSize: 46,
          fontWeight: 800,
          letterSpacing: 8,
          color: "#ffffff",
          textShadow: "3px 3px 0 #000, 0 8px 16px rgba(0,0,0,0.7)",
        }}
      >
        BERSAMBUNG...
      </div>

      <Captions narTime={narTime} />

      <Sequence from={TITLE_FRAMES}>
        <Audio src={staticFile("narasi.mp3")} />
      </Sequence>
    </AbsoluteFill>
  );
};
