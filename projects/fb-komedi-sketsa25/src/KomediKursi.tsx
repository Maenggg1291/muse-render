import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Sketsa #25 "Kursi Paling Enak" — Page Budi & Emak, stickman_ai Jalur B
// 720x1280, 30fps, TOTAL 1615 frame (~53,8 dtk), render muted (audio dirakit di luar)
export const KURSI_TOTAL = 1615;
const STARTS = [0, 292, 462, 648, 917, 1105, 1282];
const DURS = [292, 170, 186, 269, 188, 177, 333];
const AUDIO_FRAMES = [268, 146, 162, 245, 164, 153, 309];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";

// KAMERA TERKUNCI:
// Adegan dialog (1, 2, 4, 5) DIAM TOTAL tanpa gerak kamera (scale=1.02, tx=0, ty=0).
// Adegan narasi (0, 3, 6) gerak pelan halus saja.
const Cam25: React.FC<{ frame: number; dur: number; kind: number; children: React.ReactNode }> = ({
  frame,
  dur,
  kind,
  children,
}) => {
  const t = clamp01(frame / dur);
  let scale = 1.02;
  let tx = 0;
  let ty = 0;
  if (kind === 0) {
    scale = lerp(1.0, 1.06, t);
    ty = lerp(6, -6, t);
  } else if (kind === 3) {
    scale = 1.04;
    tx = lerp(-12, 12, t);
  } else if (kind === 6) {
    scale = lerp(1.06, 1.0, t);
    ty = lerp(-6, 4, t);
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: -70,
          transform: `scale(${scale}) translate(${tx}px, ${ty}px)`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

// Transisi fade 13 frame seperti #24
const fadeIO = (frame: number, dur: number, idx: number, last: number) => {
  let o = 1;
  if (idx > 0) {
    o = Math.min(o, interpolate(frame, [0, 13], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  if (idx < last) {
    o = Math.min(o, interpolate(frame, [dur - 13, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return o;
};

// Teks hook tampil selama audio (AUDIO_FRAMES[idx])
const audioTextOpacity = (frame: number, audioFrames: number) => {
  const fadeIn = interpolate(frame, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [audioFrames - 10, audioFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return Math.min(fadeIn, fadeOut);
};

const charWrap = (left: number, bottom: number, width: number): React.CSSProperties => ({
  position: "absolute",
  left,
  bottom,
  width,
  height: width * (340 / 240),
});

const Badge25: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 28,
      top: 30,
      background: "#D32F2F",
      color: "#fff",
      fontFamily: FONT,
      fontWeight: 800,
      fontSize: 26,
      padding: "8px 18px",
      borderRadius: 999,
      border: "3px solid #fff",
      boxShadow: "0 3px 10px rgba(0,0,0,0.4)",
      zIndex: 7,
    }}
  >
    Sketsa #25
  </div>
);

const SPEAKER_BADGE: Record<"BUDI" | "EMAK", { bg: string; label: string }> = {
  BUDI: { bg: "#1976D2", label: "BUDI" },
  EMAK: { bg: "#C2185B", label: "EMAK" },
};

const BigHookText: React.FC<{
  children: React.ReactNode;
  opacity: number;
  speaker?: "BUDI" | "EMAK";
  size?: number;
}> = ({ children, opacity, speaker, size = 44 }) => {
  const sp = speaker ? SPEAKER_BADGE[speaker] : null;
  return (
    <div
      style={{
        position: "absolute",
        left: 26,
        right: 26,
        top: 102,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
        zIndex: 7,
        pointerEvents: "none",
      }}
    >
      {sp && (
        <div
          style={{
            background: sp.bg,
            color: "#FFFFFF",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 23,
            padding: "4px 20px",
            borderRadius: 999,
            border: "3px solid #FFFFFF",
            boxShadow: "0 4px 10px rgba(0,0,0,0.35)",
            marginBottom: 8,
            letterSpacing: 1,
          }}
        >
          {sp.label}
        </div>
      )}
      <div
        style={{
          background: "rgba(38, 22, 10, 0.88)",
          border: "4px solid #FFD54F",
          borderRadius: 22,
          padding: "10px 24px",
          boxShadow: "0 6px 18px rgba(0,0,0,0.38)",
          maxWidth: 656,
        }}
      >
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: size,
            color: "#FFD54F",
            textShadow: "0 3px 0 rgba(18,10,4,0.95)",
            textAlign: "center",
            lineHeight: 1.15,
            letterSpacing: 0.5,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

// ---------- LATAR RUANG KELUARGA KONSISTEN ----------
const RuangKeluarga: React.FC<{ frame: number; spotlightX?: number; spotlightStrong?: boolean }> = ({
  frame,
  spotlightX = 430,
  spotlightStrong = false,
}) => {
  const pulse = 0.88 + 0.12 * Math.sin(frame * 0.08);
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #FFF4D8 0%, #FFE6B8 68%, #F8D9A0 100%)",
        zIndex: 0,
      }}
    >
      {/* Garis motif dinding ruang keluarga halus */}
      {[120, 220, 320, 420, 520, 620, 720].map((x) => (
        <div
          key={x}
          style={{
            position: "absolute",
            left: x,
            top: 0,
            bottom: 310,
            width: 3,
            background: "rgba(180, 128, 66, 0.10)",
          }}
        />
      ))}

      {/* Panel dinding bawah (wainscoting) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 310,
          height: 150,
          background: "#F4D19B",
          borderTop: "6px solid #C89B6A",
        }}
      />

      {/* Jendela ruang keluarga di kiri */}
      <div
        style={{
          position: "absolute",
          left: 112,
          top: 368,
          width: 152,
          height: 184,
          background: "linear-gradient(180deg, #B3E5FC 0%, #E1F5FE 100%)",
          border: "8px solid #795548",
          borderRadius: 10,
          boxShadow: "inset 0 0 0 3px #111, 0 4px 12px rgba(0,0,0,0.12)",
          zIndex: 1,
        }}
      >
        <div style={{ position: "absolute", left: 20, top: 18, width: 42, height: 42, borderRadius: "50%", background: "#FFD54F" }} />
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 7, marginLeft: -3.5, background: "#795548" }} />
        <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 7, marginTop: -3.5, background: "#795548" }} />
        {/* Tirai kiri-kanan jendela */}
        <div
          style={{
            position: "absolute",
            left: -12,
            top: -10,
            width: 28,
            height: 196,
            background: "#EF9A9A",
            border: "3px solid #111",
            borderRadius: "6px 0 12px 6px",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -12,
            top: -10,
            width: 28,
            height: 196,
            background: "#EF9A9A",
            border: "3px solid #111",
            borderRadius: "0 6px 6px 12px",
          }}
        />
      </div>

      {/* Jam dinding klasik di tengah-kanan atas */}
      <div
        style={{
          position: "absolute",
          left: 392,
          top: 362,
          width: 76,
          height: 76,
          borderRadius: "50%",
          background: "#FFFFFF",
          border: "6px solid #5D4037",
          boxShadow: "0 4px 10px rgba(0,0,0,0.16)",
          zIndex: 1,
        }}
      >
        <svg viewBox="0 0 76 76" width="100%" height="100%">
          <circle cx={38} cy={38} r={32} fill="none" stroke="#111" strokeWidth={2} />
          <line x1={38} y1={38} x2={38} y2={18} stroke="#111" strokeWidth={4} strokeLinecap="round" />
          <line x1={38} y1={38} x2={52} y2={42} stroke="#D32F2F" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={38} cy={38} r={4} fill="#111" />
        </svg>
      </div>

      {/* Bingkai foto keluarga di dinding kanan */}
      <div
        style={{
          position: "absolute",
          right: 112,
          top: 378,
          width: 146,
          height: 120,
          background: "#FFFDF5",
          border: "7px solid #6D4C41",
          borderRadius: 8,
          boxShadow: "0 4px 12px rgba(0,0,0,0.16)",
          overflow: "hidden",
          zIndex: 1,
        }}
      >
        <svg viewBox="0 0 140 110" width="100%" height="100%">
          <rect x={0} y={0} width={140} height={68} fill="#B3E5FC" />
          <rect x={0} y={68} width={140} height={42} fill="#A5D6A7" />
          <polygon points="10,72 48,26 86,72" fill="#81C784" stroke="#388E3C" strokeWidth={2} />
          <polygon points="56,72 98,30 134,72" fill="#66BB6A" stroke="#2E7D32" strokeWidth={2} />
          <circle cx={112} cy={22} r={11} fill="#FFD54F" />
        </svg>
      </div>

      {/* Pot tanaman hias kecil di sudut kanan lantai */}
      <div style={{ position: "absolute", right: 98, bottom: 306, width: 64, height: 112, zIndex: 1 }}>
        <svg viewBox="0 0 64 112" width="100%" height="100%">
          <path d="M32,62 Q10,36 16,14 Q30,28 32,58" fill="#43A047" stroke="#111" strokeWidth={3} />
          <path d="M32,62 Q54,36 48,14 Q34,28 32,58" fill="#66BB6A" stroke="#111" strokeWidth={3} />
          <path d="M32,62 Q32,26 32,8" fill="none" stroke="#2E7D32" strokeWidth={4} strokeLinecap="round" />
          <ellipse cx={32} cy={14} rx={8} ry={12} fill="#4CAF50" stroke="#111" strokeWidth={2.5} />
          <polygon points="14,62 50,62 44,108 20,108" fill="#D87D4A" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <rect x={10} y={56} width={44} height={10} rx={3} fill="#E68A55" stroke="#111" strokeWidth={3} />
        </svg>
      </div>

      {/* Lantai ubin hangat */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 310,
          background: "linear-gradient(180deg, #CFA272 0%, #BD8F5E 100%)",
          borderTop: "6px solid #795548",
          zIndex: 1,
        }}
      />
      {/* Garis ubin lantai */}
      {[160, 300, 440, 580, 720].map((x) => (
        <div
          key={x}
          style={{
            position: "absolute",
            left: x,
            bottom: 0,
            width: 2,
            height: 304,
            background: "rgba(93, 64, 55, 0.22)",
            zIndex: 1,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 160,
          height: 2,
          background: "rgba(93, 64, 55, 0.22)",
          zIndex: 1,
        }}
      />

      {/* Karpet ruang keluarga di tengah */}
      <div
        style={{
          position: "absolute",
          left: 145,
          bottom: 120,
          width: 570,
          height: 152,
          borderRadius: "50%",
          background: "#E57373",
          border: "6px solid #C62828",
          boxShadow: "inset 0 0 0 12px #FFCDD2",
          opacity: 0.9,
          zIndex: 1,
        }}
      />

      {/* Sorotan emas hangat untuk kursi legendaris */}
      {spotlightStrong && (
        <div
          style={{
            position: "absolute",
            left: spotlightX - 240,
            top: 260,
            width: 480,
            height: 760,
            background:
              "radial-gradient(ellipse at 50% 62%, rgba(255,213,79,0.44) 0%, rgba(255,224,130,0.18) 48%, rgba(255,213,79,0) 76%)",
            opacity: pulse,
            pointerEvents: "none",
            zIndex: 2,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// ---------- KURSI PLASTIK HIJAU LEGENDARIS (KONSISTEN DI SEMUA ADEGAN) ----------
const KursiLegendaris: React.FC<{
  left: number;
  bottom: number;
  width?: number;
  frame: number;
  glow?: boolean;
  strongRays?: boolean;
  hasCushion?: boolean;
  cushionDrop?: number;
  cushionTilt?: number;
  zIndex?: number;
}> = ({
  left,
  bottom,
  width = 224,
  frame,
  glow = true,
  strongRays = false,
  hasCushion = false,
  cushionDrop = 0,
  cushionTilt = 0,
  zIndex = 3,
}) => {
  const height = width * (260 / 220);
  const rayRot = frame * 0.45;
  const glowPulse = 0.78 + 0.22 * Math.sin(frame * 0.11);

  return (
    <div
      style={{
        position: "absolute",
        left,
        bottom,
        width,
        height,
        zIndex,
      }}
    >
      {/* Sinar emas berputar seperti trofi */}
      {glow && (
        <svg
          viewBox="-150 -150 300 300"
          style={{
            position: "absolute",
            left: -width * 0.45,
            top: -height * 0.34,
            width: width * 1.9,
            height: width * 1.9,
            pointerEvents: "none",
            overflow: "visible",
          }}
        >
          <defs>
            <radialGradient id="kursiGoldHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF59D" stopOpacity={strongRays ? 0.85 : 0.6} />
              <stop offset="52%" stopColor="#FFD54F" stopOpacity={strongRays ? 0.38 : 0.24} />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={0} cy={12} r={strongRays ? 138 : 112} fill="url(#kursiGoldHalo)" opacity={glowPulse} />
          <g transform={`translate(0, 12) rotate(${rayRot})`} opacity={strongRays ? 0.52 * glowPulse : 0.3 * glowPulse}>
            {Array.from({ length: 12 }).map((_, i) => (
              <polygon
                key={i}
                points="0,0 -11,-134 11,-134"
                fill={i % 2 === 0 ? "#FFD54F" : "#FFF59D"}
                transform={`rotate(${i * 30})`}
              />
            ))}
          </g>
        </svg>
      )}

      {/* Vektor Kursi Plastik Hijau Legendaris */}
      <svg viewBox="0 0 220 260" width="100%" height="100%" style={{ position: "relative", overflow: "visible" }}>
        {/* Bayangan kursi */}
        <ellipse cx={110} cy={248} rx={76} ry={11} fill="rgba(60, 40, 20, 0.24)" />

        {/* Kaki belakang (lebih gelap untuk kedalaman) */}
        <path
          d="M58,154 L48,236 L60,236 L68,158 Z"
          fill="#1B6E2F"
          stroke="#111"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        <path
          d="M162,154 L172,236 L160,236 L152,158 Z"
          fill="#1B6E2F"
          stroke="#111"
          strokeWidth={4}
          strokeLinejoin="round"
        />

        {/* Sandaran melengkung khas kursi plastik hijau */}
        <path
          d="M46,138 L52,32 Q110,10 168,32 L174,138 Z"
          fill="#2E9E47"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        {/* Kilau cahaya plastik pada sandaran */}
        <path d="M58,42 Q110,24 162,42 L164,56 Q110,38 56,56 Z" fill="#4BC766" opacity={0.7} />

        {/* 3 lubang ventilasi vertikal khas kursi plastik */}
        <rect x={74} y={48} width={14} height={68} rx={7} fill="#FFF2D6" stroke="#111" strokeWidth={3.5} />
        <rect x={103} y={42} width={14} height={74} rx={7} fill="#FFF2D6" stroke="#111" strokeWidth={3.5} />
        <rect x={132} y={48} width={14} height={68} rx={7} fill="#FFF2D6" stroke="#111" strokeWidth={3.5} />

        {/* Dudukan kursi plastik hijau */}
        <path
          d="M36,136 L184,136 L194,162 Q110,174 26,162 Z"
          fill="#37B252"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <ellipse cx={110} cy={148} rx={58} ry={8} fill="#57D172" opacity={0.55} />

        {/* Bantal milik Budi (opsional, untuk adegan 1 & 2) */}
        {hasCushion && (
          <g transform={`translate(110, ${134 - cushionDrop}) rotate(${cushionTilt})`}>
            <rect
              x={-54}
              y={-22}
              width={108}
              height={40}
              rx={16}
              fill="#42A5F5"
              stroke="#111"
              strokeWidth={4}
            />
            <path d="M-40,-8 Q0,-16 40,-8" fill="none" stroke="#BBDEFB" strokeWidth={3.5} strokeLinecap="round" />
            <path d="M-38,6 Q0,14 38,6" fill="none" stroke="#1E88E5" strokeWidth={3} strokeLinecap="round" />
            <circle cx={-52} cy={-16} r={5} fill="#FFD54F" stroke="#111" strokeWidth={2.5} />
            <circle cx={52} cy={-16} r={5} fill="#FFD54F" stroke="#111" strokeWidth={2.5} />
          </g>
        )}

        {/* Sandaran tangan kiri & kanan menyatu ke kaki depan */}
        <path
          d="M50,94 L28,104 Q22,110 24,124 L32,162 L38,248 L54,248 L52,162 L44,122 L56,112 Z"
          fill="#2E9E47"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <path
          d="M170,94 L192,104 Q198,110 196,124 L188,162 L182,248 L166,248 L168,162 L176,122 L164,112 Z"
          fill="#2E9E47"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />

        {/* Bibir depan dudukan */}
        <path
          d="M34,158 Q110,172 186,158 L184,174 Q110,186 36,174 Z"
          fill="#24883B"
          stroke="#111"
          strokeWidth={4}
          strokeLinejoin="round"
        />

        {/* Kilau bintang berkilau di sekitar kursi legendaris */}
        {glow &&
          [
            { x: 24, y: 34, s: 1.0, ph: 0.2 },
            { x: 196, y: 26, s: 1.15, ph: 1.6 },
            { x: 110, y: -6, s: 0.95, ph: 3.0 },
            { x: 14, y: 120, s: 0.78, ph: 4.1 },
            { x: 204, y: 112, s: 0.85, ph: 2.3 },
          ].map((sp, i) => {
            const sc = sp.s * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(frame * 0.16 + sp.ph)));
            const op = 0.5 + 0.5 * Math.sin(frame * 0.16 + sp.ph);
            return (
              <g key={i} transform={`translate(${sp.x}, ${sp.y}) scale(${sc})`} opacity={op}>
                <path
                  d="M0,-16 L4,-4 L16,0 L4,4 L0,16 L-4,4 L-16,0 L-4,-4 Z"
                  fill="#FFF9C4"
                  stroke="#F57F17"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
      </svg>
    </div>
  );
};

// Bagian depan sandaran tangan kursi hijau agar Emak tampak duduk nyaman di dalamnya (Adegan 6)
const KursiLegendarisDepan: React.FC<{ left: number; bottom: number; width?: number; zIndex?: number }> = ({
  left,
  bottom,
  width = 224,
  zIndex = 5,
}) => {
  const height = width * (260 / 220);
  return (
    <div style={{ position: "absolute", left, bottom, width, height, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 220 260" width="100%" height="100%" style={{ overflow: "visible" }}>
        <path
          d="M50,94 L28,104 Q22,110 24,124 L32,162 L38,248 L54,248 L52,162 L44,122 L56,112 Z"
          fill="#2E9E47"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <path
          d="M170,94 L192,104 Q198,110 196,124 L188,162 L182,248 L166,248 L168,162 L176,122 L164,112 Z"
          fill="#2E9E47"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <path
          d="M34,158 Q110,172 186,158 L184,174 Q110,186 36,174 Z"
          fill="#24883B"
          stroke="#111"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// Kursi plastik biasa dengan SATU kaki lebih pendek (Adegan 6)
const KursiBiasaKakiPendek: React.FC<{ width?: number }> = ({ width = 196 }) => {
  const height = width * (240 / 200);
  return (
    <svg viewBox="0 0 200 240" width={width} height={height} style={{ overflow: "visible" }}>
      {/* Kaki belakang kiri (normal) */}
      <path d="M52,140 L44,218 L56,218 L62,142 Z" fill="#607D8B" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      {/* Kaki belakang kanan (normal) */}
      <path d="M148,140 L156,218 L144,218 L138,142 Z" fill="#607D8B" stroke="#111" strokeWidth={4} strokeLinejoin="round" />

      {/* Sandaran plastik polos kusam */}
      <path
        d="M48,128 L52,40 Q100,28 148,40 L152,128 Z"
        fill="#90A4AE"
        stroke="#111"
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      <rect x={78} y={56} width={44} height={46} rx={10} fill="#FFF2D6" stroke="#111" strokeWidth={3.5} />

      {/* Dudukan plastik polos */}
      <path
        d="M36,126 L164,126 L172,150 Q100,158 28,150 Z"
        fill="#B0BEC5"
        stroke="#111"
        strokeWidth={4.5}
        strokeLinejoin="round"
      />

      {/* Kaki depan kiri (panjang normal) */}
      <path d="M36,146 L34,232 L50,232 L52,148 Z" fill="#78909C" stroke="#111" strokeWidth={4.5} strokeLinejoin="round" />

      {/* Kaki depan kanan (SATU KAKI LEBIH PENDEK!) */}
      <path d="M148,148 L150,196 L166,196 L164,146 Z" fill="#78909C" stroke="#111" strokeWidth={4.5} strokeLinejoin="round" />
      {/* Garis putus-putus penanda kaki lebih pendek */}
      <line x1={158} y1={202} x2={158} y2={232} stroke="#D32F2F" strokeWidth={4} strokeDasharray="5 5" strokeLinecap="round" />
    </svg>
  );
};

// Nampan & panci dibawa Emak (Adegan 5)
const NampanPanci: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const steam = Math.sin(frame * 0.12) * 4;
  return (
    <div style={{ position: "absolute", left, bottom, width: 144, height: 112, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 144 112" width="100%" height="100%">
        {/* Uap hangat dari panci */}
        <path
          d={`M56,${26 + steam} Q50,${16 + steam} 56,${8 + steam}`}
          fill="none"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <path
          d={`M84,${24 - steam} Q90,${14 - steam} 84,${6 - steam}`}
          fill="none"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        {/* Nampan */}
        <path d="M8,88 L136,88 L124,104 L20,104 Z" fill="#8D6E63" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        {/* Pegangan samping panci */}
        <path d="M32,54 Q18,54 20,66 Q22,74 34,72" fill="none" stroke="#111" strokeWidth={4} />
        <path d="M112,54 Q126,54 124,66 Q122,74 110,72" fill="none" stroke="#111" strokeWidth={4} />
        {/* Badan panci aluminium */}
        <rect x={32} y={46} width={80} height={44} rx={8} fill="#CFD8DC" stroke="#111" strokeWidth={4} />
        <rect x={42} y={54} width={14} height={28} rx={4} fill="#FFFFFF" opacity={0.65} />
        {/* Tutup panci + kenop */}
        <path d="M28,48 Q72,30 116,48 Z" fill="#B0BEC5" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        <circle cx={72} cy={32} r={7} fill="#37474F" stroke="#111" strokeWidth={3.5} />
      </svg>
    </div>
  );
};

// Tetes keringat komik vektor
const SweatDrop: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const dropY = Math.sin(frame * 0.18) * 5;
  return (
    <svg
      viewBox="0 0 32 42"
      style={{ position: "absolute", left, bottom: bottom + dropY, width: 28, height: 36, zIndex, pointerEvents: "none" }}
    >
      <path d="M16,3 C24,16 28,24 28,29 A12,12 0 1 1 4,29 C4,24 8,16 16,3 Z" fill="#4FC3F7" stroke="#111" strokeWidth={3} />
      <circle cx={12} cy={26} r={3} fill="#FFFFFF" opacity={0.85} />
    </svg>
  );
};

// Efek sakit pinggang komik vektor (garis kilat merah)
const PinggangSakitFx: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const pulse = 0.85 + 0.18 * Math.sin(frame * 0.25);
  return (
    <svg
      viewBox="0 0 90 90"
      style={{
        position: "absolute",
        left,
        bottom,
        width: 84,
        height: 84,
        transform: `scale(${pulse})`,
        zIndex,
        pointerEvents: "none",
      }}
    >
      <polyline points="26,12 12,34 28,36 14,58" fill="none" stroke="#D32F2F" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      <line x1={44} y1={16} x2={56} y2={6} stroke="#FF5252" strokeWidth={5} strokeLinecap="round" />
      <line x1={52} y1={36} x2={70} y2={32} stroke="#FF5252" strokeWidth={5} strokeLinecap="round" />
      <line x1={46} y1={56} x2={64} y2={64} stroke="#FF5252" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
};

// Mahkota ratu emas untuk Emak (Adegan 6)
const MahkotaEmas: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const bob = Math.sin(frame * 0.08) * 3;
  return (
    <svg
      viewBox="0 0 96 64"
      style={{ position: "absolute", left, bottom: bottom + bob, width: 82, height: 55, zIndex, pointerEvents: "none" }}
    >
      <polygon
        points="10,52 16,14 36,34 48,8 60,34 80,14 86,52"
        fill="#FFD54F"
        stroke="#111"
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      <rect x={10} y={46} width={76} height={12} rx={4} fill="#FFB300" stroke="#111" strokeWidth={4} />
      <circle cx={48} cy={8} r={6} fill="#E53935" stroke="#111" strokeWidth={3} />
      <circle cx={16} cy={14} r={5} fill="#29B6F6" stroke="#111" strokeWidth={2.5} />
      <circle cx={80} cy={14} r={5} fill="#29B6F6" stroke="#111" strokeWidth={2.5} />
    </svg>
  );
};

// ---------- 7 ADEGAN ----------

// ADEGAN 0 — NARASI (kamera pelan halus):
// Ruang keluarga, SATU kursi plastik hijau legendaris di tengah berpendar emas seperti trofi,
// sinar/berkilau, Budi & Emak menatap kursi dari dua sisi. Teks: "KURSI PALING ENAK SEDUNIA"
const Scene0: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[0];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[0]);
  const chairPop = interpolate(f, [6, 24], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 0, 6) }}>
      <Cam25 frame={f} dur={dur} kind={0}>
        <RuangKeluarga frame={f} spotlightX={430} spotlightStrong />

        {/* Podium cahaya lantai di bawah kursi trofi */}
        <div
          style={{
            position: "absolute",
            left: 294,
            bottom: 242,
            width: 272,
            height: 44,
            borderRadius: "50%",
            background: "radial-gradient(ellipse, rgba(255,213,79,0.72) 0%, rgba(255,213,79,0) 72%)",
            zIndex: 2,
          }}
        />

        {/* Kursi plastik hijau legendaris di tengah berpendar emas */}
        <div style={{ position: "absolute", inset: 0, transform: `scale(${chairPop})`, transformOrigin: "430px 1040px", zIndex: 4 }}>
          <KursiLegendaris left={318} bottom={258} width={224} frame={f} glow strongRays zIndex={4} />
        </div>

        {/* Garis tatapan dramatis dari Budi (kiri) & Emak (kanan) ke kursi */}
        <svg viewBox="0 0 860 320" style={{ position: "absolute", left: 0, bottom: 380, width: 860, height: 320, zIndex: 5, pointerEvents: "none" }}>
          <line x1={274} y1={170} x2={344} y2={198} stroke="#1976D2" strokeWidth={5} strokeDasharray="10 8" strokeLinecap="round" />
          <polygon points="354,202 334,186 330,206" fill="#1976D2" />
          <line x1={586} y1={170} x2={516} y2={198} stroke="#C2185B" strokeWidth={5} strokeDasharray="10 8" strokeLinecap="round" />
          <polygon points="506,202 526,186 530,206" fill="#C2185B" />
        </svg>

        {/* Budi menatap kursi dari sisi kiri */}
        <div style={{ ...charWrap(108, 248, 204), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={6} />
        </div>

        {/* Emak menatap kursi dari sisi kanan */}
        <div style={{ ...charWrap(548, 248, 204), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={-5} />
        </div>
      </Cam25>

      <BigHookText opacity={textOp} size={44}>
        KURSI PALING ENAK
        <br />
        SEDUNIA
      </BigHookText>
      <Badge25 />
    </AbsoluteFill>
  );
};

// ADEGAN 1 — DIALOG BUDI (KAMERA DIAM TOTAL):
// Budi menaruh bantal di kursi, menunjuk bangga. Teks: "SUDAH AKU TANDAI!"
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[1];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[1]);
  const dropProgress = interpolate(f, [6, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cushionDrop = (1 - dropProgress) * 95 + Math.sin(dropProgress * Math.PI) * 14 * (1 - dropProgress);
  const tagPop = interpolate(f, [24, 38], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 1, 6) }}>
      <Cam25 frame={f} dur={dur} kind={1}>
        <RuangKeluarga frame={f} spotlightX={520} />

        {/* Kursi plastik hijau legendaris + bantal yang ditaruh Budi */}
        <KursiLegendaris
          left={422}
          bottom={256}
          width={228}
          frame={f}
          glow
          hasCushion
          cushionDrop={cushionDrop}
          cushionTilt={-3}
          zIndex={4}
        />

        {/* Panah penunjuk bangga dari Budi ke bantal di kursi */}
        <svg viewBox="0 0 180 120" style={{ position: "absolute", left: 320, bottom: 410, width: 180, height: 120, opacity: tagPop, zIndex: 6, pointerEvents: "none" }}>
          <path d="M12,68 Q78,24 148,54" fill="none" stroke="#1976D2" strokeWidth={8} strokeLinecap="round" />
          <polygon points="164,60 134,36 132,70" fill="#1976D2" />
        </svg>

        {/* Tanda bendera kecil "PUNYA BUDI" muncul setelah bantal mendarat */}
        <div
          style={{
            position: "absolute",
            left: 468,
            bottom: 536,
            background: "#1976D2",
            color: "#FFFFFF",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 22,
            padding: "5px 14px",
            borderRadius: 12,
            border: "3px solid #111",
            boxShadow: "0 4px 10px rgba(0,0,0,0.28)",
            opacity: tagPop,
            transform: `scale(${0.75 + 0.25 * tagPop}) rotate(3deg)`,
            zIndex: 6,
          }}
        >
          ✓ PUNYA BUDI
        </div>

        {/* Budi menunjuk bangga di sebelah kiri kursi */}
        <div style={{ ...charWrap(156, 248, 224), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={6} />
        </div>
      </Cam25>

      <BigHookText opacity={textOp} speaker="BUDI" size={44}>
        SUDAH AKU TANDAI!
      </BigHookText>
      <Badge25 />
    </AbsoluteFill>
  );
};

// ADEGAN 2 — DIALOG EMAK (KAMERA DIAM TOTAL):
// Emak berkacak pinggang menunjuk kursi, Budi ciut. Teks: "WARISAN NENEKMU!"
const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[2];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[2]);
  const shrink = interpolate(f, [8, 28], [1, 0.82], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const arrowPop = interpolate(f, [8, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const emakShake = Math.sin(f * 0.45) * 1.6;

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 2, 6) }}>
      <Cam25 frame={f} dur={dur} kind={2}>
        <RuangKeluarga frame={f} spotlightX={430} />

        {/* Kursi plastik hijau legendaris di tengah (bantal masih miring di atasnya) */}
        <KursiLegendaris
          left={334}
          bottom={256}
          width={202}
          frame={f}
          glow
          hasCushion
          cushionTilt={7}
          zIndex={4}
        />

        {/* Tanda kesal komik vektor di dekat kepala Emak */}
        <svg viewBox="0 0 60 60" style={{ position: "absolute", left: 266, bottom: 518, width: 48, height: 48, opacity: arrowPop, zIndex: 6 }}>
          <path d="M12,24 Q24,24 24,12" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
          <path d="M48,24 Q36,24 36,12" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
          <path d="M12,36 Q24,36 24,48" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
          <path d="M48,36 Q36,36 36,48" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
        </svg>

        {/* Panah tegas Emak menunjuk kursi */}
        <svg viewBox="0 0 150 100" style={{ position: "absolute", left: 274, bottom: 400, width: 146, height: 96, opacity: arrowPop, zIndex: 6, pointerEvents: "none" }}>
          <path d="M12,26 Q68,20 122,58" fill="none" stroke="#C2185B" strokeWidth={8} strokeLinecap="round" />
          <polygon points="136,68 118,40 106,66" fill="#C2185B" />
        </svg>

        {/* Emak berkacak pinggang di kiri */}
        <div style={{ ...charWrap(110, 248, 224), transform: `rotate(${emakShake}deg)`, transformOrigin: "bottom center", zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={4} />
        </div>

        {/* Budi ciut di kanan */}
        <div
          style={{
            ...charWrap(540, 248, 212),
            transform: `scale(${shrink})`,
            transformOrigin: "bottom center",
            zIndex: 4,
          }}
        >
          <Stick costume="budi" pose="slump" frame={f} mouth="worried" />
        </div>
        <SweatDrop left={622} bottom={418} frame={f} zIndex={6} />
      </Cam25>

      <BigHookText opacity={textOp} speaker="EMAK" size={44}>
        WARISAN NENEKMU!
      </BigHookText>
      <Badge25 />
    </AbsoluteFill>
  );
};

// ADEGAN 3 — NARASI (kamera pelan halus):
// Kumpul keluarga, Budi pura-pura menguap besar + memegang pinggang,
// keluarga stickman kecil di latar, kursi tetap berpendar. Teks: "SEMUA JURUS KELUAR"
const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[3];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[3]);
  const yawnBob = Math.sin(f * 0.14) * 5;
  const yawnPop = interpolate(f, [14, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 3, 6) }}>
      <Cam25 frame={f} dur={dur} kind={3}>
        <RuangKeluarga frame={f} spotlightX={564} spotlightStrong />

        {/* Keluarga stickman kecil di latar (berdiri/duduk di tepi belakang lantai, tiap kostum unik agar clipPath aman) */}
        <div style={{ ...charWrap(114, 290, 134), opacity: 0.94, zIndex: 2 }}>
          <Stick costume="bapak" pose="stand" frame={f} mouth="smile" />
        </div>
        <div style={{ ...charWrap(238, 292, 128), opacity: 0.94, zIndex: 2 }}>
          <Stick costume="teman-hijau" pose="sitTable" frame={f} mouth="smile" />
        </div>
        <div style={{ ...charWrap(352, 292, 128), opacity: 0.94, zIndex: 2 }}>
          <Stick costume="teman-kuning" pose="sitTable" frame={f} mouth="smile" />
        </div>
        <div style={{ ...charWrap(620, 286, 138), opacity: 0.96, zIndex: 2 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" />
        </div>

        {/* Meja camilan kecil keluarga di latar tengah */}
        <div style={{ position: "absolute", left: 268, bottom: 274, width: 174, height: 48, zIndex: 3 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 174, height: 18, background: "#8D6E63", border: "3px solid #111", borderRadius: 6 }} />
          <div style={{ position: "absolute", left: 16, top: 16, width: 12, height: 32, background: "#5D4037", border: "3px solid #111" }} />
          <div style={{ position: "absolute", right: 16, top: 16, width: 12, height: 32, background: "#5D4037", border: "3px solid #111" }} />
          {/* Toples kue & teko teh */}
          <div style={{ position: "absolute", left: 32, top: -22, width: 32, height: 24, background: "#FFCC80", border: "3px solid #111", borderRadius: 6 }} />
          <div style={{ position: "absolute", left: 96, top: -26, width: 36, height: 28, background: "#4FC3F7", border: "3px solid #111", borderRadius: "8px 8px 4px 4px" }} />
        </div>

        {/* Kursi plastik hijau legendaris tetap berpendar emas di depan-kanan */}
        <KursiLegendaris left={464} bottom={220} width={206} frame={f} glow strongRays zIndex={4} />

        {/* Budi pura-pura menguap besar + memegang pinggang */}
        <div style={{ ...charWrap(166, 214, 224), zIndex: 5 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="worried" lean={14} />
        </div>

        {/* Efek pegang pinggang sakit (kilat merah di belakang pinggang Budi) */}
        <PinggangSakitFx left={204} bottom={292} frame={f} zIndex={6} />

        {/* Balon komik menguap besar "HOAAAM..." */}
        <div
          style={{
            position: "absolute",
            left: 296,
            bottom: 526 + yawnBob,
            background: "#FFFFFF",
            border: "4px solid #111",
            borderRadius: 24,
            padding: "8px 18px",
            boxShadow: "0 5px 12px rgba(0,0,0,0.22)",
            opacity: yawnPop,
            transform: `scale(${0.8 + 0.2 * yawnPop})`,
            zIndex: 6,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 28, color: "#1565C0", lineHeight: 1.1 }}>
            HOAAAM...
          </div>
          <div
            style={{
              position: "absolute",
              left: 30,
              bottom: -14,
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: "#FFFFFF",
              border: "3px solid #111",
            }}
          />
        </div>
      </Cam25>

      <BigHookText opacity={textOp} size={44}>
        SEMUA JURUS KELUAR
      </BigHookText>
      <Badge25 />
    </AbsoluteFill>
  );
};

// ADEGAN 4 — DIALOG BUDI (KAMERA DIAM TOTAL):
// Budi membungkuk memegang pinggang, wajah memelas ke kursi. Teks: "PINGGANGKU..."
const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[4];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[4]);
  const tremble = Math.sin(f * 0.35) * 1.4;
  const heartBob = Math.sin(f * 0.12) * 5;

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 4, 6) }}>
      <Cam25 frame={f} dur={dur} kind={4}>
        <RuangKeluarga frame={f} spotlightX={564} spotlightStrong />

        {/* Kursi plastik hijau legendaris berkilau di kanan */}
        <KursiLegendaris left={452} bottom={254} width={224} frame={f} glow strongRays zIndex={4} />

        {/* Garis tatapan memelas dari Budi menuju kursi hijau */}
        <svg viewBox="0 0 220 120" style={{ position: "absolute", left: 312, bottom: 388 + heartBob, width: 200, height: 110, zIndex: 6, pointerEvents: "none" }}>
          <path d="M12,60 Q94,20 176,56" fill="none" stroke="#E53935" strokeWidth={5} strokeDasharray="9 8" strokeLinecap="round" />
          <polygon points="188,62 164,42 162,68" fill="#E53935" />
        </svg>

        {/* Budi membungkuk memegang pinggang, wajah memelas ke kursi */}
        <div style={{ ...charWrap(154, 248, 228), transform: `translateX(${tremble}px)`, zIndex: 5 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="worried" lean={20} />
        </div>

        {/* Efek kilat nyeri pinggang & keringat memelas */}
        <PinggangSakitFx left={206} bottom={326} frame={f} zIndex={6} />
        <SweatDrop left={386} bottom={516} frame={f} zIndex={6} />
      </Cam25>

      <BigHookText opacity={textOp} speaker="BUDI" size={48}>
        PINGGANGKU...
      </BigHookText>
      <Badge25 />
    </AbsoluteFill>
  );
};

// ADEGAN 5 — DIALOG EMAK (KAMERA DIAM TOTAL):
// Emak membawa nampan/panci, menunjuk Budi rebahan. Teks: "SEHARIAN REBAHAN!"
const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[5];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[5]);
  const pointPop = interpolate(f, [8, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 5, 6) }}>
      <Cam25 frame={f} dur={dur} kind={5}>
        <RuangKeluarga frame={f} spotlightX={420} />

        {/* Kursi hijau legendaris tetap konsisten terlihat di latar tengah ruang keluarga (di lantai) */}
        <KursiLegendaris left={356} bottom={294} width={146} frame={f} glow zIndex={2} />

        {/* Tikar & bantal lantai tempat Budi rebahan */}
        <div
          style={{
            position: "absolute",
            left: 416,
            bottom: 228,
            width: 316,
            height: 44,
            background: "#66BB6A",
            border: "4px solid #111",
            borderRadius: 18,
            zIndex: 3,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 424,
            bottom: 262,
            width: 88,
            height: 48,
            background: "#42A5F5",
            border: "4px solid #111",
            borderRadius: 16,
            transform: "rotate(-14deg)",
            zIndex: 3,
          }}
        />

        {/* Emak berdiri membawa nampan/panci di kiri */}
        <div style={{ ...charWrap(112, 248, 220), zIndex: 4 }}>
          <Stick costume="emak" pose="stand" frame={f} mouth="flat" lean={4} />
        </div>
        <NampanPanci left={204} bottom={356} frame={f} zIndex={6} />

        {/* Panah Emak menunjuk tajam ke Budi yang rebahan */}
        <svg viewBox="0 0 190 110" style={{ position: "absolute", left: 312, bottom: 448, width: 186, height: 108, opacity: pointPop, zIndex: 6, pointerEvents: "none" }}>
          <path d="M12,32 Q92,16 164,74" fill="none" stroke="#C2185B" strokeWidth={8} strokeLinecap="round" />
          <polygon points="178,84 162,54 146,78" fill="#C2185B" />
        </svg>

        {/* Budi rebahan santai sambil pegang HP lalu kaget tertangkap basah */}
        <div
          style={{
            position: "absolute",
            left: 530,
            bottom: 242,
            width: 204,
            height: 204 * (340 / 240),
            transform: "rotate(-48deg)",
            transformOrigin: "bottom center",
            zIndex: 4,
          }}
        >
          <Stick costume="budi" pose="phone" frame={f} mouth="worried" />
        </div>
        <SweatDrop left={444} bottom={452} frame={f} zIndex={6} />
      </Cam25>

      <BigHookText opacity={textOp} speaker="EMAK" size={44}>
        SEHARIAN REBAHAN!
      </BigHookText>
      <Badge25 />
    </AbsoluteFill>
  );
};

// ADEGAN 6 — PENUTUP NARASI (kamera pelan halus):
// Emak duduk santai di kursi legendaris seperti ratu,
// Budi duduk miring di kursi plastik biasa satu kaki lebih pendek, bergoyang.
// Kartu akhir: "Besok: Budi dan Tanaman Hias". Teks: "EMAK MENANG LAGI"
const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[6];
  const cardIn = interpolate(f, [dur - 54, dur - 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[6]) * (1 - cardIn);
  const wobble = 5 + Math.sin(f * 0.22) * 7.5;

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 6, 6) }}>
      <Cam25 frame={f} dur={dur} kind={6}>
        <RuangKeluarga frame={f} spotlightX={268} spotlightStrong />

        {/* Kursi plastik hijau legendaris di kiri + Emak duduk santai seperti ratu */}
        <KursiLegendaris left={148} bottom={248} width={240} frame={f} glow strongRays zIndex={3} />
        <div style={{ ...charWrap(156, 294, 224), zIndex: 4 }}>
          <Stick costume="emak" pose="sitTable" frame={f} mouth="smile" />
        </div>
        <KursiLegendarisDepan left={148} bottom={248} width={240} zIndex={5} />
        {/* Mahkota ratu di atas kepala Emak */}
        <MahkotaEmas left={227} bottom={566} frame={f} zIndex={6} />

        {/* Cangkir teh santai di tangan Emak */}
        <svg viewBox="0 0 48 48" style={{ position: "absolute", left: 288, bottom: 392, width: 42, height: 42, zIndex: 6 }}>
          <path d="M12,18 L34,18 L31,38 L15,38 Z" fill="#FFF8E1" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M34,22 Q43,22 42,30 Q41,35 32,34" fill="none" stroke="#111" strokeWidth={3.5} />
          <path d="M18,12 Q15,7 19,3" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={3} strokeLinecap="round" />
          <path d="M27,12 Q30,7 26,3" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={3} strokeLinecap="round" />
        </svg>

        {/* Budi duduk miring di kursi plastik biasa satu kaki lebih pendek, bergoyang */}
        <div
          style={{
            position: "absolute",
            left: 486,
            bottom: 254,
            width: 224,
            height: 360,
            transform: `rotate(${wobble}deg)`,
            transformOrigin: "44% 94%",
            zIndex: 4,
          }}
        >
          <div style={{ position: "absolute", left: 14, bottom: 0 }}>
            <KursiBiasaKakiPendek width={196} />
          </div>
          <div style={{ ...charWrap(14, 38, 196) }}>
            <Stick costume="budi" pose="sitTable" frame={f} mouth="worried" />
          </div>
        </div>

        {/* Garis gerak goyang komik di kiri-kanan kursi Budi */}
        <svg viewBox="0 0 280 120" style={{ position: "absolute", left: 458, bottom: 454, width: 280, height: 120, zIndex: 6, pointerEvents: "none" }}>
          <path d="M24,38 Q12,60 24,82" fill="none" stroke="#5D4037" strokeWidth={4.5} strokeLinecap="round" />
          <path d="M12,46 Q3,60 12,74" fill="none" stroke="#5D4037" strokeWidth={3.5} strokeLinecap="round" />
          <path d="M256,38 Q268,60 256,82" fill="none" stroke="#5D4037" strokeWidth={4.5} strokeLinecap="round" />
          <path d="M268,46 Q277,60 268,74" fill="none" stroke="#5D4037" strokeWidth={3.5} strokeLinecap="round" />
        </svg>
        <SweatDrop left={526} bottom={518} frame={f} zIndex={6} />
      </Cam25>

      <BigHookText opacity={textOp} size={46}>
        EMAK MENANG LAGI
      </BigHookText>
      <Badge25 />

      {/* Kartu akhir */}
      <AbsoluteFill
        style={{
          background: "rgba(24, 14, 6, 0.78)",
          opacity: cardIn,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 36px",
          zIndex: 8,
        }}
      >
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, color: "#FFD54F", letterSpacing: 3 }}>
          SKETSA #25
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 52,
            color: "#FFFFFF",
            textAlign: "center",
            marginTop: 8,
            lineHeight: 1.15,
          }}
        >
          Kursi Paling Enak
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 28,
            color: "#FFD54F",
            marginTop: 26,
            textAlign: "center",
            lineHeight: 1.25,
          }}
        >
          Besok: Budi dan Tanaman Hias
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- MAIN ----------
export const KomediKursi: React.FC = () => (
  <AbsoluteFill style={{ background: "#26160A" }}>
    <Sequence from={STARTS[0]} durationInFrames={DURS[0]}>
      <Scene0 />
    </Sequence>
    <Sequence from={STARTS[1]} durationInFrames={DURS[1]}>
      <Scene1 />
    </Sequence>
    <Sequence from={STARTS[2]} durationInFrames={DURS[2]}>
      <Scene2 />
    </Sequence>
    <Sequence from={STARTS[3]} durationInFrames={DURS[3]}>
      <Scene3 />
    </Sequence>
    <Sequence from={STARTS[4]} durationInFrames={DURS[4]}>
      <Scene4 />
    </Sequence>
    <Sequence from={STARTS[5]} durationInFrames={DURS[5]}>
      <Scene5 />
    </Sequence>
    <Sequence from={STARTS[6]} durationInFrames={DURS[6]}>
      <Scene6 />
    </Sequence>
  </AbsoluteFill>
);
