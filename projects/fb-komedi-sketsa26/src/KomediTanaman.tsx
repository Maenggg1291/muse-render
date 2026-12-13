import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Sketsa #26 "Budi dan Tanaman Hias" — Page Budi & Emak, stickman_ai Jalur B
// 720x1280, 30fps, TOTAL 1366 frame (~45,5 dtk), render muted (audio dirakit di luar)
export const TANAMAN_TOTAL = 1366;
const STARTS = [0, 208, 402, 572, 781, 936, 1103];
const DURS = [208, 194, 170, 209, 155, 167, 263];
const AUDIO_FRAMES = [184, 170, 146, 185, 131, 143, 209];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";

// KAMERA TERKUNCI:
// Adegan dialog (1, 2, 4, 5) DIAM TOTAL tanpa gerak kamera (scale=1.02, tx=0, ty=0).
// Adegan narasi (0, 3, 6) gerak pelan halus saja.
const Cam26: React.FC<{ frame: number; dur: number; kind: number; children: React.ReactNode }> = ({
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

// Transisi crossfade silang 13 frame antar adegan (tanpa fade ke/dari hitam)
const XFADE = 13;
const sceneFadeIn = (frame: number, idx: number) =>
  idx === 0
    ? 1
    : interpolate(frame, [-1, XFADE - 1], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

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

const Badge26: React.FC = () => (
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
    Sketsa #26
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
}> = ({ children, opacity, speaker, size = 42 }) => {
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

// ---------- LATAR TERAS RUMAH KONSISTEN ----------
const TerasRumah: React.FC<{ frame: number; mood?: "cerah" | "mendung" }> = ({ frame, mood = "cerah" }) => {
  const isMendung = mood === "mendung";
  const cloudDrift = Math.sin(frame * 0.015) * 18;
  const leafBgSway = Math.sin(frame * 0.07) * 3;

  return (
    <AbsoluteFill
      style={{
        background: isMendung
          ? "linear-gradient(180deg, #9EB2C0 0%, #C5D3DC 30%, #EBE1CE 31%, #DED0B6 100%)"
          : "linear-gradient(180deg, #6EC6F5 0%, #CBEFFF 30%, #FFF3D4 31%, #F6DFB0 100%)",
        zIndex: 0,
      }}
    >
      {/* Langit di atas teras */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 416,
          background: isMendung
            ? "linear-gradient(180deg, #90A4AE 0%, #B0BEC5 65%, #CFD8DC 100%)"
            : "linear-gradient(180deg, #64B5F6 0%, #90CAF9 55%, #D9F2FF 100%)",
          zIndex: 0,
        }}
      >
        {/* Matahari pagi (cerah) */}
        {!isMendung && (
          <div
            style={{
              position: "absolute",
              right: 118,
              top: 108,
              width: 92,
              height: 92,
              borderRadius: "50%",
              background: "#FFD54F",
              boxShadow: "0 0 42px 14px rgba(255, 224, 130, 0.72)",
            }}
          />
        )}

        {/* Awan pelan di langit */}
        <svg
          viewBox="0 0 860 360"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
        >
          <g transform={`translate(${cloudDrift}, 0)`} opacity={isMendung ? 0.88 : 0.92}>
            <ellipse cx={210} cy={195} rx={72} ry={28} fill={isMendung ? "#B0BEC5" : "#FFFFFF"} />
            <ellipse cx={248} cy={176} rx={52} ry={30} fill={isMendung ? "#B0BEC5" : "#FFFFFF"} />
            <ellipse cx={175} cy={186} rx={42} ry={22} fill={isMendung ? "#B0BEC5" : "#FFFFFF"} />
          </g>
          <g transform={`translate(${-cloudDrift * 0.7}, 0)`} opacity={isMendung ? 0.84 : 0.86}>
            <ellipse cx={620} cy={240} rx={84} ry={28} fill={isMendung ? "#90A4AE" : "#FFFFFF"} />
            <ellipse cx={660} cy={222} rx={54} ry={28} fill={isMendung ? "#90A4AE" : "#FFFFFF"} />
            <ellipse cx={578} cy={234} rx={44} ry={22} fill={isMendung ? "#90A4AE" : "#FFFFFF"} />
          </g>
          {isMendung && (
            <g transform={`translate(${cloudDrift * 0.5}, 0)`} opacity={0.78}>
              <ellipse cx={430} cy={156} rx={96} ry={30} fill="#9AAEB9" />
              <ellipse cx={475} cy={140} rx={64} ry={28} fill="#9AAEB9" />
            </g>
          )}
        </svg>
      </div>

      {/* Atap tritisan genteng teras rumah */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 374,
          height: 54,
          background: isMendung
            ? "linear-gradient(180deg, #9C5A3C 0%, #7E452B 100%)"
            : "linear-gradient(180deg, #C96A3B 0%, #A8522A 100%)",
          borderTop: "5px solid #4E342E",
          borderBottom: "6px solid #5D4037",
          boxShadow: "0 8px 14px rgba(0,0,0,0.16)",
          zIndex: 1,
        }}
      >
        {/* Garis genteng */}
        {[90, 160, 230, 300, 370, 440, 510, 580, 650, 720, 790].map((x) => (
          <div
            key={x}
            style={{
              position: "absolute",
              left: x,
              top: 0,
              bottom: 0,
              width: 3,
              background: "rgba(62, 39, 35, 0.35)",
            }}
          />
        ))}
      </div>

      {/* Dinding krem teras rumah */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 428,
          bottom: 310,
          background: isMendung
            ? "linear-gradient(180deg, #EAE0CE 0%, #E0D3BC 100%)"
            : "linear-gradient(180deg, #FFF5DB 0%, #F7E2B6 100%)",
          zIndex: 0,
        }}
      />

      {/* Panel bawah dinding teras (plint krem hangat) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 310,
          height: 120,
          background: isMendung ? "#D5C6AE" : "#ECD0A0",
          borderTop: "5px solid #C5A073",
          zIndex: 0,
        }}
      />

      {/* Tiang teras kiri & kanan */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 428,
          bottom: 306,
          width: 36,
          background: isMendung ? "#DDD6C8" : "#FFF8EA",
          borderLeft: "4px solid #8D6E63",
          borderRight: "4px solid #8D6E63",
          zIndex: 1,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 64,
          top: 428,
          bottom: 306,
          width: 36,
          background: isMendung ? "#DDD6C8" : "#FFF8EA",
          borderLeft: "4px solid #8D6E63",
          borderRight: "4px solid #8D6E63",
          zIndex: 1,
        }}
      />

      {/* Jendela rumah di kiri dinding teras */}
      <div
        style={{
          position: "absolute",
          left: 140,
          top: 520,
          width: 176,
          height: 204,
          background: isMendung
            ? "linear-gradient(180deg, #9EB4C0 0%, #C7D6DF 100%)"
            : "linear-gradient(180deg, #B3E5FC 0%, #E1F5FE 100%)",
          border: "8px solid #795548",
          borderRadius: 10,
          boxShadow: "inset 0 0 0 3px #2E1F18, 0 4px 12px rgba(0,0,0,0.12)",
          zIndex: 1,
        }}
      >
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 7, marginLeft: -3.5, background: "#795548" }} />
        <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 7, marginTop: -3.5, background: "#795548" }} />
        {/* Kilau kaca jendela */}
        <div
          style={{
            position: "absolute",
            left: 16,
            top: 16,
            width: 34,
            height: 8,
            background: "rgba(255,255,255,0.55)",
            borderRadius: 4,
            transform: "rotate(-28deg)",
          }}
        />
        {/* Kusen bawah jendela */}
        <div
          style={{
            position: "absolute",
            left: -14,
            right: -14,
            bottom: -16,
            height: 14,
            background: "#8D6E63",
            border: "3px solid #3E2723",
            borderRadius: 4,
          }}
        />
      </div>

      {/* Pintu kayu depan rumah di kanan dinding teras */}
      <div
        style={{
          position: "absolute",
          right: 138,
          bottom: 310,
          width: 196,
          height: 446,
          background: "#8D6E63",
          border: "8px solid #5D4037",
          borderBottom: "none",
          borderRadius: "10px 10px 0 0",
          boxShadow: "inset 0 0 0 3px #3E2723",
          zIndex: 1,
        }}
      >
        {/* Ventilasi atas pintu */}
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            top: 16,
            height: 44,
            background: isMendung ? "#B0BEC5" : "#C9ECFF",
            border: "4px solid #4E342E",
            borderRadius: 6,
          }}
        />
        {/* Panel kayu pintu */}
        <div
          style={{
            position: "absolute",
            left: 22,
            right: 22,
            top: 82,
            height: 140,
            background: "#A1887F",
            border: "4px solid #5D4037",
            borderRadius: 6,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 22,
            right: 22,
            top: 242,
            height: 160,
            background: "#A1887F",
            border: "4px solid #5D4037",
            borderRadius: 6,
          }}
        />
        {/* Gagang pintu */}
        <div
          style={{
            position: "absolute",
            left: 16,
            top: 230,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#FFD54F",
            border: "3px solid #3E2723",
          }}
        />
      </div>

      {/* Pot-pot terakota dekoratif latar di tepi teras */}
      <div style={{ position: "absolute", left: 110, bottom: 306, width: 64, height: 108, zIndex: 1 }}>
        <svg viewBox="0 0 64 108" width="100%" height="100%">
          <g transform={`rotate(${leafBgSway} 32 60)`}>
            <path d="M32,60 Q10,36 16,14 Q28,28 32,56" fill="#43A047" stroke="#111" strokeWidth={3} />
            <path d="M32,60 Q54,36 48,14 Q36,28 32,56" fill="#66BB6A" stroke="#111" strokeWidth={3} />
            <ellipse cx={32} cy={16} rx={8} ry={12} fill="#4CAF50" stroke="#111" strokeWidth={2.5} />
          </g>
          <polygon points="14,60 50,60 44,104 20,104" fill="#D87D4A" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <rect x={10} y={54} width={44} height={10} rx={3} fill="#E68A55" stroke="#111" strokeWidth={3} />
        </svg>
      </div>
      <div style={{ position: "absolute", right: 108, bottom: 306, width: 58, height: 96, zIndex: 1 }}>
        <svg viewBox="0 0 64 108" width="100%" height="100%">
          <g transform={`rotate(${-leafBgSway} 32 62)`}>
            <path d="M32,62 Q14,40 18,22 Q30,34 32,58" fill="#388E3C" stroke="#111" strokeWidth={3} />
            <path d="M32,62 Q50,40 46,22 Q34,34 32,58" fill="#4CAF50" stroke="#111" strokeWidth={3} />
          </g>
          <polygon points="16,62 48,62 42,104 22,104" fill="#C96F3E" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <rect x={12} y={56} width={40} height={10} rx={3} fill="#DC7F4D" stroke="#111" strokeWidth={3} />
        </svg>
      </div>

      {/* Lantai teras ubin hangat */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 310,
          background: isMendung
            ? "linear-gradient(180deg, #C3A88B 0%, #B19578 100%)"
            : "linear-gradient(180deg, #D9B084 0%, #C59769 100%)",
          borderTop: "6px solid #795548",
          zIndex: 1,
        }}
      />
      {/* Garis ubin teras */}
      {[150, 290, 430, 570, 710].map((x) => (
        <div
          key={x}
          style={{
            position: "absolute",
            left: x,
            bottom: 0,
            width: 2,
            height: 304,
            background: "rgba(93, 64, 55, 0.24)",
            zIndex: 1,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 155,
          height: 2,
          background: "rgba(93, 64, 55, 0.24)",
          zIndex: 1,
        }}
      />

      {/* Overlay tipis konsisten untuk suasana mendung (tanpa flicker) */}
      {isMendung && (
        <AbsoluteFill
          style={{
            background: "rgba(45, 62, 80, 0.12)",
            pointerEvents: "none",
            zIndex: 2,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// ---------- PROP TANAMAN & BENDA VEKTOR ----------

// 1. Pot Tanaman Hias Sehat (hijau subur daun banyak + opsional label "PALING GAMPANG DIRAWAT!")
const PotTanamanSehat: React.FC<{
  left: number;
  bottom: number;
  width?: number;
  frame: number;
  showLabel?: boolean;
  sparkle?: boolean;
  zIndex?: number;
}> = ({ left, bottom, width = 166, frame, showLabel = false, sparkle = false, zIndex = 5 }) => {
  const height = width * (230 / 180);
  const sway1 = Math.sin(frame * 0.08) * 3.5;
  const sway2 = Math.sin(frame * 0.08 + 1.4) * 3.2;

  return (
    <div style={{ position: "absolute", left, bottom, width, height, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 180 230" width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* Bayangan pot */}
        <ellipse cx={90} cy={222} rx={52} ry={8} fill="rgba(60, 40, 20, 0.24)" />

        {/* Daun rimbun belakang */}
        <g transform={`rotate(${sway2} 90 132)`}>
          <path d="M90,134 Q36,92 34,42 Q68,62 90,126 Z" fill="#2E7D32" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M90,134 Q144,92 146,42 Q112,62 90,126 Z" fill="#2E7D32" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M90,132 Q66,64 78,16 Q104,54 90,126 Z" fill="#388E3C" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M90,132 Q118,66 112,22 Q86,58 90,126 Z" fill="#43A047" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        </g>

        {/* Daun rimbun depan */}
        <g transform={`rotate(${sway1} 90 134)`}>
          <path d="M90,136 Q24,114 20,76 Q62,86 90,128 Z" fill="#4CAF50" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M90,136 Q156,114 160,76 Q118,86 90,128 Z" fill="#66BB6A" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M90,134 Q54,88 58,48 Q84,74 90,128 Z" fill="#66BB6A" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <path d="M90,134 Q126,88 122,48 Q96,74 90,128 Z" fill="#81C784" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          {/* Tulang daun */}
          <path d="M90,126 Q54,90 42,60" fill="none" stroke="#1B5E20" strokeWidth={2.5} strokeLinecap="round" />
          <path d="M90,126 Q126,90 138,60" fill="none" stroke="#1B5E20" strokeWidth={2.5} strokeLinecap="round" />
        </g>

        {/* Tanah pot */}
        <ellipse cx={90} cy={136} rx={48} ry={10} fill="#5D4037" stroke="#111" strokeWidth={3.5} />

        {/* Badan pot terakota */}
        <polygon
          points="42,140 138,140 124,220 56,220"
          fill="#D87D4A"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        {/* Kilau cahaya pot */}
        <polygon points="54,148 70,148 64,212 52,212" fill="#E99A6B" opacity={0.55} />
        {/* Bibir pot terakota */}
        <rect x={34} y={128} width={112} height={18} rx={6} fill="#E68A55" stroke="#111" strokeWidth={4.5} />

        {/* Kilau segar halus */}
        {sparkle &&
          [
            { x: 22, y: 40, s: 0.9, ph: 0.3 },
            { x: 158, y: 34, s: 1.0, ph: 1.9 },
            { x: 92, y: 4, s: 0.85, ph: 3.2 },
          ].map((sp, i) => {
            const sc = sp.s * (0.65 + 0.35 * (0.5 + 0.5 * Math.sin(frame * 0.14 + sp.ph)));
            const op = 0.55 + 0.45 * Math.sin(frame * 0.14 + sp.ph);
            return (
              <g key={i} transform={`translate(${sp.x}, ${sp.y}) scale(${sc})`} opacity={op}>
                <path
                  d="M0,-14 L3.5,-3.5 L14,0 L3.5,3.5 L0,14 L-3.5,3.5 L-14,0 L-3.5,-3.5 Z"
                  fill="#FFF9C4"
                  stroke="#F57F17"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
      </svg>

      {/* Label tancap / stiker di pot: "PALING GAMPANG DIRAWAT!" */}
      {showLabel && (
        <div
          style={{
            position: "absolute",
            left: -24,
            bottom: -14,
            width: width + 48,
            background: "#FFF59D",
            border: "4px solid #111",
            borderRadius: 14,
            padding: "5px 10px",
            boxShadow: "0 4px 10px rgba(0,0,0,0.28)",
            transform: "rotate(-3deg)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 18,
              color: "#1B5E20",
              lineHeight: 1.08,
              letterSpacing: 0.3,
            }}
          >
            PALING GAMPANG
            <br />
            DIRAWAT!
          </div>
        </div>
      )}
    </div>
  );
};

// 2. Pot Tanaman Kering (pot terakota SAMA, tanaman cokelat layu & daun rontok)
const PotTanamanKering: React.FC<{
  left: number;
  bottom: number;
  width?: number;
  frame: number;
  showFloorLeaves?: boolean;
  zIndex?: number;
}> = ({ left, bottom, width = 166, frame, showFloorLeaves = true, zIndex = 5 }) => {
  const height = width * (230 / 180);
  const droop = Math.sin(frame * 0.06) * 2.2;

  return (
    <div style={{ position: "absolute", left, bottom, width, height, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 180 230" width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* Bayangan pot */}
        <ellipse cx={90} cy={222} rx={52} ry={8} fill="rgba(60, 40, 20, 0.24)" />

        {/* Daun cokelat rontok berserakan di lantai sekitar pot */}
        {showFloorLeaves && (
          <g>
            <ellipse cx={24} cy={220} rx={15} ry={6} fill="#8D6E63" stroke="#111" strokeWidth={2.5} transform="rotate(-18 24 220)" />
            <ellipse cx={48} cy={228} rx={13} ry={5} fill="#A1887F" stroke="#111" strokeWidth={2.5} transform="rotate(12 48 228)" />
            <ellipse cx={146} cy={222} rx={16} ry={6} fill="#795548" stroke="#111" strokeWidth={2.5} transform="rotate(16 146 222)" />
            <ellipse cx={166} cy={214} rx={12} ry={5} fill="#A1887F" stroke="#111" strokeWidth={2.5} transform="rotate(-24 166 214)" />
            <ellipse cx={126} cy={230} rx={12} ry={5} fill="#8D6E63" stroke="#111" strokeWidth={2.5} transform="rotate(-8 126 230)" />
          </g>
        )}

        {/* Batang layu cokelat kering */}
        <g transform={`rotate(${droop} 90 134)`}>
          <path d="M90,134 Q78,86 44,98" fill="none" stroke="#5D4037" strokeWidth={6} strokeLinecap="round" />
          <path d="M90,134 Q102,72 138,88" fill="none" stroke="#5D4037" strokeWidth={6} strokeLinecap="round" />
          <path d="M90,134 Q92,82 74,58" fill="none" stroke="#4E342E" strokeWidth={5.5} strokeLinecap="round" />
          <path d="M88,108 Q64,78 54,68" fill="none" stroke="#6D4C41" strokeWidth={4} strokeLinecap="round" />

          {/* Daun layu cokelat keriput terkulai */}
          <path d="M44,98 Q26,110 34,126 Q52,118 48,100 Z" fill="#8D6E63" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M138,88 Q158,98 152,116 Q134,110 134,90 Z" fill="#795548" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M74,58 Q56,64 60,80 Q76,76 76,60 Z" fill="#A1887F" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M108,80 Q122,64 134,74 Q124,90 108,82 Z" fill="#8D6E63" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
        </g>

        {/* Tanah retak kering */}
        <ellipse cx={90} cy={136} rx={48} ry={10} fill="#8D6E63" stroke="#111" strokeWidth={3.5} />
        <path d="M68,136 L78,133 L86,138 L98,134" fill="none" stroke="#4E342E" strokeWidth={2.5} />

        {/* Pot terakota YANG SAMA */}
        <polygon
          points="42,140 138,140 124,220 56,220"
          fill="#D87D4A"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <polygon points="54,148 70,148 64,212 52,212" fill="#E99A6B" opacity={0.45} />
        <rect x={34} y={128} width={112} height={18} rx={6} fill="#E68A55" stroke="#111" strokeWidth={4.5} />
      </svg>
    </div>
  );
};

// 3. Pot Rumput Liar Super Subur Tinggi Berbunga (pot sebelah!)
const PotRumputLiar: React.FC<{
  left: number;
  bottom: number;
  width?: number;
  frame: number;
  sparkle?: boolean;
  championRibbon?: boolean;
  zIndex?: number;
}> = ({ left, bottom, width = 176, frame, sparkle = true, championRibbon = false, zIndex = 5 }) => {
  const height = width * (270 / 190);
  const swayA = Math.sin(frame * 0.085) * 3.8;
  const swayB = Math.sin(frame * 0.085 + 1.8) * 4.2;

  return (
    <div style={{ position: "absolute", left, bottom, width, height, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 190 270" width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* Bayangan pot */}
        <ellipse cx={95} cy={262} rx={56} ry={9} fill="rgba(60, 40, 20, 0.25)" />

        {/* Lapisan belakang rumput liar tinggi & tidak rapi */}
        <g transform={`rotate(${swayB} 95 170)`}>
          <path d="M84,172 Q46,96 22,36 Q66,86 92,168 Z" fill="#1B5E20" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M106,172 Q144,90 172,30 Q126,86 98,168 Z" fill="#1B5E20" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M94,170 Q76,74 72,6 Q104,68 100,168 Z" fill="#2E7D32" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M98,170 Q122,72 132,12 Q102,76 92,168 Z" fill="#2E7D32" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
        </g>

        {/* Lapisan depan rumput liar lebat menjuntai */}
        <g transform={`rotate(${swayA} 95 172)`}>
          <path d="M80,174 Q26,132 6,86 Q56,110 88,170 Z" fill="#43A047" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M110,174 Q164,132 184,82 Q134,110 102,170 Z" fill="#43A047" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M88,172 Q54,100 44,50 Q80,96 94,170 Z" fill="#4CAF50" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M102,172 Q138,100 150,52 Q112,96 96,170 Z" fill="#66BB6A" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M94,172 Q98,96 102,28 Q112,98 100,170 Z" fill="#81C784" stroke="#111" strokeWidth={3.5} strokeLinejoin="round" />
          {/* Helai menjuntai keluar bibir pot */}
          <path d="M56,174 Q24,180 12,202 Q36,192 62,182 Z" fill="#43A047" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
          <path d="M134,174 Q166,180 178,200 Q154,192 128,182 Z" fill="#4CAF50" stroke="#111" strokeWidth={3} strokeLinejoin="round" />

          {/* Bunga-bunga kecil liar */}
          {[
            { x: 46, y: 54, c: "#FFD54F" },
            { x: 102, y: 30, c: "#FF80AB" },
            { x: 148, y: 56, c: "#FFFFFF" },
            { x: 74, y: 88, c: "#FFFFFF" },
            { x: 126, y: 92, c: "#FFD54F" },
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.x}, ${fl.y})`}>
              <circle cx={-6} cy={0} r={5.5} fill={fl.c} stroke="#111" strokeWidth={2} />
              <circle cx={6} cy={0} r={5.5} fill={fl.c} stroke="#111" strokeWidth={2} />
              <circle cx={0} cy={-6} r={5.5} fill={fl.c} stroke="#111" strokeWidth={2} />
              <circle cx={0} cy={6} r={5.5} fill={fl.c} stroke="#111" strokeWidth={2} />
              <circle cx={0} cy={0} r={4.5} fill="#FF9800" stroke="#111" strokeWidth={2} />
            </g>
          ))}
        </g>

        {/* Tanah basah gelap (sering disiram!) */}
        <ellipse cx={95} cy={174} rx={50} ry={10} fill="#3E2723" stroke="#111" strokeWidth={3.5} />

        {/* Pot terakota sebelah */}
        <polygon
          points="46,178 144,178 130,260 60,260"
          fill="#C96F3E"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <polygon points="58,186 74,186 68,252 56,252" fill="#DE8858" opacity={0.5} />
        <rect x={38} y={166} width={114} height={18} rx={6} fill="#DC7F4D" stroke="#111" strokeWidth={4.5} />

        {/* Pita/lencana juara opsional di adegan 6 */}
        {championRibbon && (
          <g transform="translate(95, 218)">
            <polygon points="-14,12 -22,38 -8,32 -2,40 4,12" fill="#D32F2F" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
            <polygon points="14,12 22,38 8,32 2,40 -4,12" fill="#D32F2F" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
            <circle cx={0} cy={0} r={22} fill="#FFD54F" stroke="#111" strokeWidth={3.5} />
            <text
              x={0}
              y={7}
              textAnchor="middle"
              fontFamily={FONT}
              fontWeight={800}
              fontSize={20}
              fill="#B71C1C"
            >
              #1
            </text>
          </g>
        )}

        {/* Kilau subur */}
        {sparkle &&
          [
            { x: 18, y: 54, s: 0.9, ph: 0.5 },
            { x: 172, y: 46, s: 1.0, ph: 2.1 },
            { x: 96, y: 4, s: 0.95, ph: 3.4 },
          ].map((sp, i) => {
            const sc = sp.s * (0.6 + 0.4 * (0.5 + 0.5 * Math.sin(frame * 0.14 + sp.ph)));
            const op = 0.5 + 0.5 * Math.sin(frame * 0.14 + sp.ph);
            return (
              <g key={i} transform={`translate(${sp.x}, ${sp.y}) scale(${sc})`} opacity={op}>
                <path
                  d="M0,-14 L3.5,-3.5 L14,0 L3.5,3.5 L0,14 L-3.5,3.5 L-14,0 L-3.5,-3.5 Z"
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

// 4. Meja Teras + Pot Kaktus Kecil + Cangkir Kopi (Adegan 2)
const MejaKaktusKopi: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 4,
}) => {
  const steam = Math.sin(frame * 0.12) * 4;
  return (
    <div style={{ position: "absolute", left, bottom, width: 224, height: 210, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 224 210" width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* Bayangan meja */}
        <ellipse cx={112} cy={204} rx={88} ry={10} fill="rgba(60, 40, 20, 0.24)" />

        {/* Kaki meja teras kayu */}
        <rect x={30} y={118} width={16} height={82} rx={4} fill="#6D4C41" stroke="#111" strokeWidth={4} />
        <rect x={178} y={118} width={16} height={82} rx={4} fill="#6D4C41" stroke="#111" strokeWidth={4} />
        <rect x={38} y={162} width={148} height={12} fill="#5D4037" stroke="#111" strokeWidth={3.5} />
        {/* Daun meja */}
        <rect x={12} y={102} width={200} height={22} rx={8} fill="#8D6E63" stroke="#111" strokeWidth={4.5} />

        {/* Pot Kaktus Kecil di sisi kiri meja */}
        <g transform="translate(26, 18)">
          {/* Badan kaktus kecil */}
          <rect x={30} y={16} width={28} height={46} rx={14} fill="#43A047" stroke="#111" strokeWidth={4} />
          <path d="M30,40 Q14,40 16,28 Q18,22 24,26" fill="none" stroke="#43A047" strokeWidth={11} strokeLinecap="round" />
          <path d="M30,40 Q14,40 16,28 Q18,22 24,26" fill="none" stroke="#111" strokeWidth={3.5} strokeLinecap="round" />
          <path d="M58,36 Q72,36 70,24 Q68,18 62,22" fill="none" stroke="#43A047" strokeWidth={11} strokeLinecap="round" />
          <path d="M58,36 Q72,36 70,24 Q68,18 62,22" fill="none" stroke="#111" strokeWidth={3.5} strokeLinecap="round" />
          {/* Duri kaktus */}
          <line x1={38} y1={24} x2={34} y2={20} stroke="#111" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={50} y1={28} x2={54} y2={24} stroke="#111" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={42} y1={42} x2={38} y2={40} stroke="#111" strokeWidth={2.5} strokeLinecap="round" />
          {/* Genangan kopi cokelat di tanah pot kaktus! */}
          <ellipse cx={44} cy={58} rx={24} ry={6} fill="#4E342E" stroke="#111" strokeWidth={2.5} />
          {/* Pot kecil */}
          <polygon points="20,58 68,58 60,86 28,86" fill="#D87D4A" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          <rect x={16} y={54} width={56} height={10} rx={3} fill="#E68A55" stroke="#111" strokeWidth={3.5} />
        </g>

        {/* Cangkir Kopi di sisi kanan meja */}
        <g transform="translate(122, 34)">
          {/* Uap kopi hangat */}
          <path
            d={`M28,${14 + steam} Q22,${4 + steam} 28,${-6 + steam}`}
            fill="none"
            stroke="rgba(121, 85, 72, 0.72)"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <path
            d={`M46,${12 - steam} Q52,${2 - steam} 46,${-8 - steam}`}
            fill="none"
            stroke="rgba(121, 85, 72, 0.72)"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          {/* Tatakan cangkir */}
          <ellipse cx={38} cy={68} rx={34} ry={7} fill="#ECEFF1" stroke="#111" strokeWidth={3.5} />
          {/* Pegangan cangkir */}
          <path d="M62,32 Q78,32 76,46 Q74,58 58,56" fill="none" stroke="#111" strokeWidth={4.5} />
          {/* Badan cangkir */}
          <path d="M12,24 L64,24 L58,66 L18,66 Z" fill="#FFFFFF" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          {/* Kopi hitam di dalam cangkir */}
          <ellipse cx={38} cy={24} rx={24} ry={6} fill="#4E342E" stroke="#111" strokeWidth={3} />
          {/* Label KOPI di badan cangkir */}
          <text
            x={38}
            y={52}
            textAnchor="middle"
            fontFamily={FONT}
            fontWeight={800}
            fontSize={16}
            fill="#4E342E"
          >
            KOPI
          </text>
        </g>
      </svg>
    </div>
  );
};

// 5. Gayung Air Plastik Biru (Adegan 5 & 6)
const GayungAir: React.FC<{
  left: number;
  bottom: number;
  width?: number;
  rotate?: number;
  flipX?: boolean;
  zIndex?: number;
}> = ({ left, bottom, width = 112, rotate = 0, flipX = false, zIndex = 6 }) => {
  const height = width * (76 / 120);
  return (
    <div
      style={{
        position: "absolute",
        left,
        bottom,
        width,
        height,
        transform: `scaleX(${flipX ? -1 : 1}) rotate(${rotate}deg)`,
        zIndex,
        pointerEvents: "none",
      }}
    >
      <svg viewBox="0 0 120 76" width="100%" height="100%" style={{ overflow: "visible" }}>
        {/* Gagang gayung */}
        <path
          d="M68,20 L114,14 Q118,18 114,26 L68,32 Z"
          fill="#29B6F6"
          stroke="#111"
          strokeWidth={4}
          strokeLinejoin="round"
        />
        {/* Badan gayung */}
        <path
          d="M12,16 L72,16 L64,66 Q42,72 20,66 Z"
          fill="#29B6F6"
          stroke="#111"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        {/* Air di dalam gayung */}
        <ellipse cx={42} cy={18} rx={27} ry={6} fill="#81D4FA" stroke="#111" strokeWidth={3} />
        {/* Kilau plastik */}
        <path d="M22,28 L30,28 L28,58 L20,58 Z" fill="#B3E5FC" opacity={0.7} />
      </svg>
    </div>
  );
};

// 6. Tetes Air Menyiram Halus (Adegan 6 — loop tanpa flicker)
const WaterDrops: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const drops = [
    { x: 16, off: 0, speed: 0.045, s: 1.0 },
    { x: 34, off: 0.33, speed: 0.048, s: 0.85 },
    { x: 50, off: 0.66, speed: 0.044, s: 0.95 },
    { x: 26, off: 0.5, speed: 0.052, s: 0.78 },
    { x: 42, off: 0.16, speed: 0.046, s: 0.88 },
  ];

  return (
    <div style={{ position: "absolute", left, bottom, width: 84, height: 150, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 84 150" width="100%" height="100%" style={{ overflow: "visible" }}>
        {drops.map((d, i) => {
          const p = (frame * d.speed + d.off) % 1;
          const y = 8 + p * 132;
          const x = d.x - p * 14;
          const op = Math.sin(p * Math.PI);
          return (
            <g key={i} transform={`translate(${x}, ${y}) scale(${d.s})`} opacity={op}>
              <path
                d="M0,-10 C6,-2 8,4 8,7 A8,8 0 1 1 -8,7 C-8,4 -6,-2 0,-10 Z"
                fill="#4FC3F7"
                stroke="#0277BD"
                strokeWidth={2.5}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// 7. Daun Cokelat Jatuh Pelan Halus (Adegan 3 & 4 — loop tanpa flicker)
const FallingLeaves: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const leaves = [
    { x: 26, off: 0.0, speed: 0.016, sway: 16, rot: 25 },
    { x: 94, off: 0.36, speed: 0.014, sway: -18, rot: -30 },
    { x: 146, off: 0.7, speed: 0.018, sway: 14, rot: 20 },
  ];

  return (
    <div style={{ position: "absolute", left, bottom, width: 180, height: 180, zIndex, pointerEvents: "none" }}>
      <svg viewBox="0 0 180 180" width="100%" height="100%" style={{ overflow: "visible" }}>
        {leaves.map((lf, i) => {
          const p = (frame * lf.speed + lf.off) % 1;
          const y = 12 + p * 152;
          const x = lf.x + Math.sin(p * Math.PI * 2) * lf.sway;
          const rot = lf.rot + Math.sin(p * Math.PI * 2) * 28;
          const op = Math.sin(p * Math.PI);
          return (
            <g key={i} transform={`translate(${x}, ${y}) rotate(${rot})`} opacity={op}>
              <path
                d="M-12,0 Q0,-9 12,0 Q0,9 -12,0 Z"
                fill={i % 2 === 0 ? "#8D6E63" : "#A1887F"}
                stroke="#111"
                strokeWidth={2.5}
              />
              <line x1={-8} y1={0} x2={8} y2={0} stroke="#4E342E" strokeWidth={1.8} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// 8. Tetes keringat komik vektor
const SweatDrop: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({
  left,
  bottom,
  frame,
  zIndex = 6,
}) => {
  const dropY = Math.sin(frame * 0.16) * 4.5;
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

// 9. Tanda Tanya / Kaget Mengambang Halus (Adegan 4 & 5)
const ComicSymbol: React.FC<{
  left: number;
  bottom: number;
  text: string;
  color?: string;
  frame: number;
  size?: number;
  zIndex?: number;
}> = ({ left, bottom, text, color = "#1976D2", frame, size = 48, zIndex = 6 }) => {
  const bob = Math.sin(frame * 0.12) * 5;
  const tilt = Math.sin(frame * 0.09) * 5;
  return (
    <div
      style={{
        position: "absolute",
        left,
        bottom: bottom + bob,
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: size,
        color,
        WebkitTextStroke: "2.5px #111",
        textShadow: "0 4px 0 rgba(0,0,0,0.22)",
        transform: `rotate(${tilt}deg)`,
        zIndex,
        pointerEvents: "none",
      }}
    >
      {text}
    </div>
  );
};

// ---------- 7 ADEGAN ----------

// ADEGAN 0 — NARASI (kamera gerak pelan halus):
// Teras rumah cerah, Budi bangga memegang pot tanaman hias hijau subur berlabel
// "PALING GAMPANG DIRAWAT!", Emak di samping menatap curiga.
// Teks: "Beli tanaman PALING GAMPANG dirawat!"
const Scene0: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[0];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[0]);
  const potPop = interpolate(f, [4, 22], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lookBob = Math.sin(f * 0.1) * 3;

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 0) }}>
      <Cam26 frame={f} dur={dur} kind={0}>
        <TerasRumah frame={f} mood="cerah" />

        {/* Pot terakota sebelah (foreshadowing halus di latar lantai teras) */}
        <div style={{ position: "absolute", left: 422, bottom: 266, width: 92, height: 84, zIndex: 3 }}>
          <svg viewBox="0 0 110 96" width="100%" height="100%">
            <ellipse cx={55} cy={90} rx={36} ry={7} fill="rgba(60,40,20,0.22)" />
            <ellipse cx={55} cy={22} rx={34} ry={8} fill="#5D4037" stroke="#111" strokeWidth={3} />
            {/* Tunas rumput mungil di pot sebelah */}
            <path d="M55,22 Q48,8 42,6" fill="none" stroke="#4CAF50" strokeWidth={4} strokeLinecap="round" />
            <path d="M55,22 Q62,8 68,6" fill="none" stroke="#66BB6A" strokeWidth={4} strokeLinecap="round" />
            <polygon points="20,24 90,24 80,88 30,88" fill="#C96F3E" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
            <rect x={14} y={14} width={82} height={14} rx={5} fill="#DC7F4D" stroke="#111" strokeWidth={4} />
          </svg>
        </div>

        {/* Budi bangga berdiri di kiri-tengah */}
        <div style={{ ...charWrap(138, 248, 220), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={3} />
        </div>

        {/* Pot tanaman hias hijau subur dipegang Budi + label "PALING GAMPANG DIRAWAT!" */}
        <div style={{ position: "absolute", inset: 0, transform: `scale(${potPop})`, transformOrigin: "368px 1040px", zIndex: 5 }}>
          <PotTanamanSehat left={294} bottom={280} width={148} frame={f} showLabel sparkle zIndex={5} />
        </div>

        {/* Garis tatapan curiga Emak ke Budi & tanamannya */}
        <svg
          viewBox="0 0 180 80"
          style={{ position: "absolute", left: 422, bottom: 486 + lookBob, width: 158, height: 74, zIndex: 5, pointerEvents: "none" }}
        >
          <line x1={142} y1={32} x2={26} y2={48} stroke="#C2185B" strokeWidth={4.5} strokeDasharray="8 8" strokeLinecap="round" />
          <polygon points="14,50 34,36 36,56" fill="#C2185B" />
        </svg>

        {/* Emak menatap curiga di samping kanan */}
        <div style={{ ...charWrap(528, 248, 218), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={-4} />
        </div>
        <ComicSymbol left={580} bottom={562} text="..." color="#C2185B" frame={f} size={42} zIndex={6} />
      </Cam26>

      <BigHookText opacity={textOp} size={40}>
        Beli tanaman
        <br />
        PALING GAMPANG dirawat!
      </BigHookText>
      <Badge26 />
    </AbsoluteFill>
  );
};

// ADEGAN 1 — DIALOG BUDI (KAMERA DIAM TOTAL, badge BUDI):
// Budi dada membusung menunjuk tanaman, Emak tangan di pinggang.
// Teks: "Tanaman ini ANTI MATI, Mak!"
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[1];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[1]);
  const badgePop = interpolate(f, [8, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 1) }}>
      <Cam26 frame={f} dur={dur} kind={1}>
        <TerasRumah frame={f} mood="cerah" />

        {/* Bangku/rak kecil teras tempat pot tanaman */}
        <div style={{ position: "absolute", left: 344, bottom: 248, width: 174, height: 68, zIndex: 3 }}>
          <svg viewBox="0 0 174 68" width="100%" height="100%">
            <rect x={16} y={18} width={14} height={48} rx={3} fill="#6D4C41" stroke="#111" strokeWidth={4} />
            <rect x={144} y={18} width={14} height={48} rx={3} fill="#6D4C41" stroke="#111" strokeWidth={4} />
            <rect x={6} y={4} width={162} height={18} rx={6} fill="#8D6E63" stroke="#111" strokeWidth={4} />
          </svg>
        </div>

        {/* Pot tanaman hias hijau subur berkilau di tengah */}
        <PotTanamanSehat left={348} bottom={304} width={166} frame={f} sparkle zIndex={4} />

        {/* Stiker bangga "ANTI MATI!" di atas pot */}
        <div
          style={{
            position: "absolute",
            left: 356,
            bottom: 534,
            background: "#2E7D32",
            color: "#FFFFFF",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 22,
            padding: "5px 14px",
            borderRadius: 12,
            border: "3px solid #111",
            boxShadow: "0 4px 10px rgba(0,0,0,0.28)",
            opacity: badgePop,
            transform: `scale(${0.78 + 0.22 * badgePop}) rotate(-3deg)`,
            zIndex: 6,
          }}
        >
          ✓ ANTI MATI!
        </div>

        {/* Panah bangga Budi menunjuk ke tanaman */}
        <svg
          viewBox="0 0 150 96"
          style={{ position: "absolute", left: 266, bottom: 404, width: 138, height: 88, opacity: badgePop, zIndex: 6, pointerEvents: "none" }}
        >
          <path d="M10,56 Q64,20 120,44" fill="none" stroke="#1976D2" strokeWidth={8} strokeLinecap="round" />
          <polygon points="136,50 108,28 106,60" fill="#1976D2" />
        </svg>

        {/* Budi dada membusung percaya diri di kiri */}
        <div style={{ ...charWrap(120, 248, 224), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={-6} />
        </div>

        {/* Emak tangan di pinggang di kanan */}
        <div style={{ ...charWrap(540, 248, 220), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={-2} />
        </div>
      </Cam26>

      <BigHookText opacity={textOp} speaker="BUDI" size={42}>
        Tanaman ini
        <br />
        ANTI MATI, Mak!
      </BigHookText>
      <Badge26 />
    </AbsoluteFill>
  );
};

// ADEGAN 2 — DIALOG EMAK (KAMERA DIAM TOTAL, badge EMAK):
// Emak menunjuk pot kaktus kecil + cangkir kopi di meja, Budi nyengir malu.
// Teks: "Kaktus saja kamu siram KOPI!"
const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[2];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[2]);
  const arrowPop = interpolate(f, [8, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const emakSway = Math.sin(f * 0.32) * 1.4;

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 2) }}>
      <Cam26 frame={f} dur={dur} kind={2}>
        <TerasRumah frame={f} mood="cerah" />

        {/* Meja teras + pot kaktus kecil + cangkir kopi di tengah */}
        <MejaKaktusKopi left={318} bottom={246} frame={f} zIndex={4} />

        {/* Tanda kesal komik di dekat kepala Emak */}
        <svg viewBox="0 0 60 60" style={{ position: "absolute", left: 268, bottom: 520, width: 46, height: 46, opacity: arrowPop, zIndex: 6 }}>
          <path d="M12,24 Q24,24 24,12" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
          <path d="M48,24 Q36,24 36,12" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
          <path d="M12,36 Q24,36 24,48" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
          <path d="M48,36 Q36,36 36,48" fill="none" stroke="#D32F2F" strokeWidth={5} strokeLinecap="round" />
        </svg>

        {/* Panah tegas Emak menunjuk pot kaktus + kopi */}
        <svg
          viewBox="0 0 150 100"
          style={{ position: "absolute", left: 274, bottom: 404, width: 142, height: 94, opacity: arrowPop, zIndex: 6, pointerEvents: "none" }}
        >
          <path d="M12,22 Q68,18 118,62" fill="none" stroke="#C2185B" strokeWidth={8} strokeLinecap="round" />
          <polygon points="132,74 118,44 102,68" fill="#C2185B" />
        </svg>

        {/* Emak berkacak pinggang di kiri */}
        <div
          style={{
            ...charWrap(108, 248, 224),
            transform: `rotate(${emakSway}deg)`,
            transformOrigin: "bottom center",
            zIndex: 4,
          }}
        >
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={4} />
        </div>

        {/* Budi nyengir malu di kanan */}
        <div style={{ ...charWrap(546, 248, 218), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={-5} />
        </div>
        <SweatDrop left={686} bottom={518} frame={f} zIndex={6} />
      </Cam26>

      <BigHookText opacity={textOp} speaker="EMAK" size={42}>
        Kaktus saja kamu
        <br />
        siram KOPI!
      </BigHookText>
      <Badge26 />
    </AbsoluteFill>
  );
};

// ADEGAN 3 — NARASI (kamera gerak pelan halus):
// Kartu/kalender "SEMINGGU KEMUDIAN..." lalu tanaman di pot yang sama kering cokelat
// daun rontok di lantai, Budi lemas.
// Teks: "Seminggu kemudian... KERING!"
const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[3];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[3]);

  // Kalender "SEMINGGU KEMUDIAN..." muncul mulus di awal lalu memudar naik membuka adegan
  const calIn = interpolate(f, [6, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const calOut = interpolate(f, [56, 72], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const calOp = Math.min(calIn, calOut);
  const calY = interpolate(f, [56, 72], [0, -34], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 3) }}>
      <Cam26 frame={f} dur={dur} kind={3}>
        <TerasRumah frame={f} mood="mendung" />

        {/* Pot tanaman yang SAMA di tengah, sekarang kering cokelat & daun rontok di lantai */}
        <PotTanamanKering left={412} bottom={252} width={186} frame={f} showFloorLeaves zIndex={4} />

        {/* Daun-daun cokelat tambahan berserakan di lantai teras */}
        <svg
          viewBox="0 0 360 80"
          style={{ position: "absolute", left: 324, bottom: 224, width: 360, height: 80, zIndex: 3, pointerEvents: "none" }}
        >
          <ellipse cx={58} cy={46} rx={16} ry={6} fill="#8D6E63" stroke="#111" strokeWidth={2.5} transform="rotate(-14 58 46)" />
          <ellipse cx={112} cy={62} rx={14} ry={5} fill="#A1887F" stroke="#111" strokeWidth={2.5} transform="rotate(20 112 62)" />
          <ellipse cx={286} cy={54} rx={16} ry={6} fill="#795548" stroke="#111" strokeWidth={2.5} transform="rotate(-20 286 54)" />
          <ellipse cx={322} cy={40} rx={13} ry={5} fill="#8D6E63" stroke="#111" strokeWidth={2.5} transform="rotate(10 322 40)" />
        </svg>

        {/* Daun cokelat berjatuhan pelan */}
        <FallingLeaves left={418} bottom={348} frame={f} zIndex={5} />

        {/* Budi duduk lemas di sebelah kiri */}
        <div style={{ ...charWrap(156, 244, 232), zIndex: 5 }}>
          <Stick costume="budi" pose="slump" frame={f} mouth="worried" />
        </div>

        {/* Garis aura lemas halus di belakang Budi */}
        <svg
          viewBox="0 0 120 90"
          style={{ position: "absolute", left: 196, bottom: 458, width: 112, height: 84, opacity: 0.72, zIndex: 5, pointerEvents: "none" }}
        >
          <line x1={26} y1={10} x2={26} y2={62} stroke="#546E7A" strokeWidth={4} strokeLinecap="round" />
          <line x1={48} y1={6} x2={48} y2={54} stroke="#546E7A" strokeWidth={4} strokeLinecap="round" />
          <line x1={70} y1={14} x2={70} y2={68} stroke="#546E7A" strokeWidth={4} strokeLinecap="round" />
        </svg>
      </Cam26>

      {/* Kartu / Kalender "SEMINGGU KEMUDIAN..." (tanpa layar gelap di batas adegan) */}
      {calOp > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 410 + calY,
            display: "flex",
            justifyContent: "center",
            opacity: calOp,
            transform: `scale(${0.86 + 0.14 * calIn})`,
            zIndex: 6,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: 452,
              background: "#FFFDF7",
              border: "6px solid #111",
              borderRadius: 24,
              overflow: "hidden",
              boxShadow: "0 12px 28px rgba(0,0,0,0.34)",
            }}
          >
            {/* Header kalender merah */}
            <div
              style={{
                background: "#D32F2F",
                padding: "12px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "5px solid #111",
              }}
            >
              <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#FFF8E1", border: "3px solid #111" }} />
              <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 26, color: "#FFFFFF", letterSpacing: 2 }}>
                KALENDER
              </div>
              <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#FFF8E1", border: "3px solid #111" }} />
            </div>
            {/* Isi kartu */}
            <div style={{ padding: "22px 24px 26px", textAlign: "center" }}>
              <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 54, color: "#D32F2F", lineHeight: 1.0 }}>
                7 HARI
              </div>
              <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 34, color: "#263238", marginTop: 8, lineHeight: 1.15 }}>
                SEMINGGU KEMUDIAN...
              </div>
            </div>
          </div>
        </div>
      )}

      <BigHookText opacity={textOp} size={42}>
        Seminggu kemudian...
        <br />
        KERING!
      </BigHookText>
      <Badge26 />
    </AbsoluteFill>
  );
};

// ADEGAN 4 — DIALOG BUDI (KAMERA DIAM TOTAL, badge BUDI):
// Budi memegang pot tanaman kering, mulut sedih, daun cokelat jatuh.
// Teks: "Kok mati?! Padahal kuajak NGOBROL!"
const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[4];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[4]);
  const bubblePop = interpolate(f, [10, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 4) }}>
      <Cam26 frame={f} dur={dur} kind={4}>
        <TerasRumah frame={f} mood="mendung" />

        {/* Budi memegang pot tanaman kering dengan mulut sedih */}
        <div style={{ ...charWrap(142, 248, 222), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="worried" lean={4} />
        </div>

        {/* Pot tanaman kering di tangan Budi */}
        <PotTanamanKering left={296} bottom={288} width={150} frame={f} showFloorLeaves={false} zIndex={5} />

        {/* Daun cokelat jatuh dari pot yang dipegang Budi */}
        <FallingLeaves left={290} bottom={238} frame={f} zIndex={6} />

        {/* Daun cokelat di lantai bawah pot */}
        <svg
          viewBox="0 0 200 44"
          style={{ position: "absolute", left: 278, bottom: 238, width: 200, height: 44, zIndex: 3, pointerEvents: "none" }}
        >
          <ellipse cx={46} cy={26} rx={15} ry={5.5} fill="#8D6E63" stroke="#111" strokeWidth={2.5} transform="rotate(-12 46 26)" />
          <ellipse cx={104} cy={30} rx={14} ry={5} fill="#795548" stroke="#111" strokeWidth={2.5} transform="rotate(14 104 30)" />
          <ellipse cx={154} cy={24} rx={13} ry={5} fill="#A1887F" stroke="#111" strokeWidth={2.5} transform="rotate(-18 154 24)" />
        </svg>

        {/* Tanda tanya & keringat bingung di dekat Budi */}
        <ComicSymbol left={146} bottom={548} text="?" color="#1976D2" frame={f} size={52} zIndex={6} />
        <ComicSymbol left={364} bottom={528} text="?" color="#1565C0" frame={f + 14} size={42} zIndex={6} />
        <SweatDrop left={312} bottom={518} frame={f} zIndex={6} />

        {/* Balon kecil simbol "ngobrol" */}
        <div
          style={{
            position: "absolute",
            left: 404,
            bottom: 458,
            background: "#FFFFFF",
            border: "3.5px solid #111",
            borderRadius: 18,
            padding: "5px 14px",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 22,
            color: "#37474F",
            opacity: bubblePop,
            transform: `scale(${0.8 + 0.2 * bubblePop})`,
            zIndex: 6,
          }}
        >
          &ldquo;Halo, sehat?&rdquo;
        </div>

        {/* Emak di kanan memperhatikan dengan tatapan datar */}
        <div style={{ ...charWrap(560, 248, 214), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={-3} />
        </div>
      </Cam26>

      <BigHookText opacity={textOp} speaker="BUDI" size={40}>
        Kok mati?! Padahal
        <br />
        kuajak NGOBROL!
      </BigHookText>
      <Badge26 />
    </AbsoluteFill>
  );
};

// ADEGAN 5 — DIALOG EMAK (KAMERA DIAM TOTAL, badge EMAK):
// Emak menunjuk pot sebelah berisi rumput liar hijau sangat subur tinggi berbunga,
// ada gayung air di dekat pot rumput itu; Budi melongo.
// Teks: "Yang kamu siram POT SEBELAHNYA!"
const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[5];
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[5]);
  const arrowPop = interpolate(f, [8, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 5) }}>
      <Cam26 frame={f} dur={dur} kind={5}>
        <TerasRumah frame={f} mood="mendung" />

        {/* Pot tanaman hias kering (di sebelah kiri pot rumput liar, kontras jelas!) */}
        <PotTanamanKering left={270} bottom={252} width={114} frame={f} showFloorLeaves zIndex={3} />

        {/* Pot SEBELAHNYA: Rumput liar hijau sangat subur tinggi berbunga! */}
        <PotRumputLiar left={364} bottom={250} width={180} frame={f} sparkle zIndex={4} />

        {/* Gayung air plastik biru tergeletak tepat di dekat pot rumput liar */}
        <GayungAir left={492} bottom={240} width={104} rotate={-10} zIndex={5} />

        {/* Panah tegas Emak menunjuk ke pot rumput liar */}
        <svg
          viewBox="0 0 180 110"
          style={{ position: "absolute", left: 244, bottom: 454, width: 170, height: 102, opacity: arrowPop, zIndex: 6, pointerEvents: "none" }}
        >
          <path d="M12,24 Q84,12 146,72" fill="none" stroke="#C2185B" strokeWidth={8} strokeLinecap="round" />
          <polygon points="162,84 146,52 128,76" fill="#C2185B" />
        </svg>

        {/* Emak berkacak pinggang tegas di kiri */}
        <div style={{ ...charWrap(98, 248, 218), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={6} />
        </div>

        {/* Budi melongo kaget di kanan */}
        <div style={{ ...charWrap(564, 248, 214), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="worried" lean={-8} />
        </div>
        <ComicSymbol left={602} bottom={552} text="?!" color="#D32F2F" frame={f} size={50} zIndex={6} />
        <SweatDrop left={570} bottom={504} frame={f} zIndex={6} />
      </Cam26>

      <BigHookText opacity={textOp} speaker="EMAK" size={40}>
        Yang kamu siram
        <br />
        POT SEBELAHNYA!
      </BigHookText>
      <Badge26 />
    </AbsoluteFill>
  );
};

// ADEGAN 6 — NARASI PENUTUP (kamera gerak pelan halus):
// Budi menyiram rumput liar yang subur sambil pasrah, Emak tertawa;
// lalu kartu akhir besar: "Besok: Antre Bensin" + "Jangan sampai ketinggalan!".
// Teks hook: "Rumput liarnya yang JUARA!"
const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[6];
  const cardIn = interpolate(f, [dur - 54, dur - 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[6]) * (1 - cardIn);
  const laughBob = Math.sin(f * 0.24) * 4;
  const pourTilt = -28 + Math.sin(f * 0.1) * 4;

  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 6) }}>
      <Cam26 frame={f} dur={dur} kind={6}>
        <TerasRumah frame={f} mood="cerah" />

        {/* Pot tanaman hias kering di sudut latar (pasrah tersisih) */}
        <PotTanamanKering left={108} bottom={264} width={96} frame={f} showFloorLeaves={false} zIndex={3} />

        {/* Pot rumput liar super subur berbunga + lencana #1 JUARA */}
        <PotRumputLiar left={186} bottom={248} width={186} frame={f} sparkle championRibbon zIndex={4} />

        {/* Budi berdiri pasrah sambil menyiram rumput liar */}
        <div style={{ ...charWrap(356, 248, 218), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="flat" lean={-6} />
        </div>

        {/* Gayung air miring di tangan Budi menuangkan tetes air ke rumput liar */}
        <GayungAir left={332} bottom={392} width={108} rotate={pourTilt} zIndex={6} />
        <WaterDrops left={294} bottom={290} frame={f} zIndex={6} />

        {/* Emak tertawa senang di kanan */}
        <div
          style={{
            ...charWrap(560, 248, 218),
            transform: `translateY(${laughBob * 0.6}px)`,
            zIndex: 4,
          }}
        >
          <Stick costume="emak" pose="standHips" frame={f} mouth="smile" lean={-4} />
        </div>

        {/* Balon tawa Emak "HAHAHA!" */}
        <div
          style={{
            position: "absolute",
            left: 536,
            bottom: 554 + laughBob,
            background: "#FFFFFF",
            border: "4px solid #111",
            borderRadius: 22,
            padding: "6px 16px",
            boxShadow: "0 5px 12px rgba(0,0,0,0.2)",
            zIndex: 6,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 26, color: "#C2185B", lineHeight: 1.1 }}>
            HAHAHA!
          </div>
        </div>
      </Cam26>

      <BigHookText opacity={textOp} size={44}>
        Rumput liarnya
        <br />
        yang JUARA!
      </BigHookText>
      <Badge26 />

      {/* Kartu akhir besar */}
      <AbsoluteFill
        style={{
          background: "rgba(24, 14, 6, 0.80)",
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
          SKETSA #26
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 46,
            color: "#FFFFFF",
            textAlign: "center",
            marginTop: 8,
            lineHeight: 1.15,
          }}
        >
          Budi dan Tanaman Hias
        </div>
        <div
          style={{
            marginTop: 34,
            background: "rgba(255, 213, 79, 0.14)",
            border: "4px solid #FFD54F",
            borderRadius: 24,
            padding: "20px 30px",
            textAlign: "center",
            boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
          }}
        >
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 46,
              color: "#FFD54F",
              lineHeight: 1.15,
            }}
          >
            Besok: Antre Bensin
          </div>
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 30,
              color: "#FFFFFF",
              marginTop: 12,
              lineHeight: 1.2,
            }}
          >
            Jangan sampai ketinggalan!
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- MAIN ----------
export const KomediTanaman: React.FC = () => (
  <AbsoluteFill style={{ background: "#FFF3D4" }}>
    <Sequence from={STARTS[0]} durationInFrames={DURS[0] + XFADE - 1}>
      <Scene0 />
    </Sequence>
    <Sequence from={STARTS[1]} durationInFrames={DURS[1] + XFADE - 1}>
      <Scene1 />
    </Sequence>
    <Sequence from={STARTS[2]} durationInFrames={DURS[2] + XFADE - 1}>
      <Scene2 />
    </Sequence>
    <Sequence from={STARTS[3]} durationInFrames={DURS[3] + XFADE - 1}>
      <Scene3 />
    </Sequence>
    <Sequence from={STARTS[4]} durationInFrames={DURS[4] + XFADE - 1}>
      <Scene4 />
    </Sequence>
    <Sequence from={STARTS[5]} durationInFrames={DURS[5] + XFADE - 1}>
      <Scene5 />
    </Sequence>
    <Sequence from={STARTS[6]} durationInFrames={DURS[6]}>
      <Scene6 />
    </Sequence>
  </AbsoluteFill>
);
