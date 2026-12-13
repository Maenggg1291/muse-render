import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Sketsa #24 "Malam Tahun Baru di Rumah" — Page Budi & Emak, stickman_ai Jalur B
// 720x1280, 30fps, TOTAL 1455 frame (~48,5 dtk), render muted (audio dirakit di luar)
export const TAHUNBARU_TOTAL = 1455;
const STARTS = [0, 239, 443, 603, 825, 986, 1150];
const DURS = [239, 204, 160, 222, 161, 164, 305];
const AUDIO_FRAMES = [215, 180, 136, 198, 137, 140, 281];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";

// Kamera #24 TERKUNCI:
// Adegan dialog (2,3,5,6 => kind 1,2,4,5) DIAM TOTAL (scale=1.04, tx=0, ty=0).
// Adegan narasi (1,4,7 => kind 0,3,6) gerak pelan halus saja.
const Cam24: React.FC<{ frame: number; dur: number; kind: number; children: React.ReactNode }> = ({
  frame,
  dur,
  kind,
  children,
}) => {
  const t = clamp01(frame / dur);
  let scale = 1.04;
  let tx = 0;
  let ty = 0;
  if (kind === 0) {
    scale = lerp(1.0, 1.07, t);
    ty = lerp(6, -6, t);
  } else if (kind === 3) {
    scale = 1.04;
    tx = lerp(-16, 16, t);
  } else if (kind === 6) {
    scale = lerp(1.07, 1.0, t);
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

const charWrap = (left: number, bottom: number, width: number): React.CSSProperties => ({
  position: "absolute",
  left,
  bottom,
  width,
  height: width * (340 / 240),
});

const Badge24: React.FC = () => (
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
      boxShadow: "0 3px 10px rgba(0,0,0,0.45)",
      zIndex: 5,
    }}
  >
    Sketsa #24
  </div>
);

const BigText: React.FC<{ children: React.ReactNode; opacity: number; top?: number; size?: number }> = ({
  children,
  opacity,
  top = 104,
  size = 40,
}) => (
  <div
    style={{
      position: "absolute",
      left: 24,
      right: 24,
      top,
      display: "flex",
      justifyContent: "center",
      opacity,
      zIndex: 5,
    }}
  >
    <span
      style={{
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: size,
        color: "#FFD54F",
        textShadow: "0 4px 0 rgba(7,16,40,0.95), 0 6px 16px rgba(0,0,0,0.65)",
        textAlign: "center",
        lineHeight: 1.15,
      }}
    >
      {children}
    </span>
  </div>
);

const Bubble: React.FC<{
  left: number;
  top: number;
  width: number;
  bg: string;
  border: string;
  titleColor: string;
  title: string;
  body?: string;
  opacity: number;
}> = ({ left, top, width, bg, border, titleColor, title, body, opacity }) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width,
      background: bg,
      border: `4px solid ${border}`,
      borderRadius: 20,
      padding: "12px 16px",
      opacity,
      zIndex: 6,
      boxShadow: "0 5px 14px rgba(0,0,0,0.35)",
    }}
  >
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 25, color: titleColor, lineHeight: 1.18 }}>{title}</div>
    {body && (
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 21, color: "#111", marginTop: 4, lineHeight: 1.22 }}>
        {body}
      </div>
    )}
  </div>
);

// ---------- latar malam konsisten: langit biru tua, bintang kontinu, bulan, rumah/teras/pagar ----------
const STARS: { x: number; y: number; r: number; phase: number }[] = [
  { x: 108, y: 112, r: 3.2, phase: 0.2 },
  { x: 164, y: 186, r: 2.4, phase: 1.3 },
  { x: 222, y: 128, r: 3.6, phase: 2.5 },
  { x: 288, y: 170, r: 2.2, phase: 0.7 },
  { x: 344, y: 118, r: 3.0, phase: 3.1 },
  { x: 416, y: 156, r: 2.6, phase: 4.2 },
  { x: 482, y: 122, r: 3.4, phase: 1.9 },
  { x: 548, y: 176, r: 2.3, phase: 5.0 },
  { x: 610, y: 132, r: 3.2, phase: 2.8 },
  { x: 742, y: 146, r: 2.8, phase: 0.9 },
  { x: 130, y: 264, r: 2.5, phase: 3.6 },
  { x: 256, y: 248, r: 2.8, phase: 1.1 },
  { x: 378, y: 236, r: 2.2, phase: 4.7 },
  { x: 512, y: 254, r: 3.0, phase: 2.2 },
  { x: 634, y: 240, r: 2.4, phase: 5.4 },
  { x: 752, y: 274, r: 3.1, phase: 1.6 },
  { x: 184, y: 332, r: 2.3, phase: 0.5 },
  { x: 318, y: 318, r: 2.7, phase: 3.9 },
  { x: 454, y: 326, r: 2.5, phase: 2.0 },
  { x: 590, y: 312, r: 3.0, phase: 4.5 },
  { x: 716, y: 342, r: 2.4, phase: 1.4 },
  { x: 142, y: 406, r: 2.2, phase: 2.9 },
  { x: 396, y: 394, r: 2.6, phase: 5.2 },
  { x: 676, y: 410, r: 2.5, phase: 0.4 },
];

const LAMP_COLORS = ["#FF5252", "#FFD54F", "#40C4FF", "#69F0AE", "#FF4081", "#FFAB40", "#E040FB", "#40C4FF", "#FFD54F", "#FF5252"];

const LangitBintang: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill
    style={{
      background: "linear-gradient(180deg, #071028 0%, #0E1F4A 46%, #183068 100%)",
      zIndex: 0,
    }}
  >
    <svg viewBox="0 0 860 520" style={{ position: "absolute", left: 0, top: 0, width: 860, height: 520 }}>
      {STARS.map((s, i) => {
        const op = 0.45 + 0.48 * (0.5 + 0.5 * Math.sin(frame * 0.045 + s.phase));
        return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFDE7" opacity={op} />;
      })}
      {/* Bulan sabit di langit malam kanan atas */}
      <g transform="translate(684, 174)">
        <circle cx={0} cy={0} r={46} fill="rgba(255,245,157,0.12)" />
        <circle cx={0} cy={0} r={30} fill="#FFF59D" />
        <circle cx={12} cy={-6} r={26} fill="#0D1D44" />
      </g>
    </svg>
  </AbsoluteFill>
);

const HiasanLampu: React.FC<{ frame: number; top: number; left?: number; width?: number }> = ({
  frame,
  top,
  left = 70,
  width = 720,
}) => (
  <svg
    viewBox="0 0 720 84"
    style={{ position: "absolute", left, top, width, height: 84, zIndex: 3, pointerEvents: "none" }}
  >
    <path d="M10,12 Q360,58 710,12" fill="none" stroke="#1C2841" strokeWidth={4} strokeLinecap="round" />
    {LAMP_COLORS.map((c, i) => {
      const u = (i + 0.5) / LAMP_COLORS.length;
      const x = 18 + u * 684;
      const y = 12 + 4 * 23 * u * (1 - u) * 1.05;
      const glow = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(frame * 0.07 + i * 0.85));
      return (
        <g key={i}>
          <circle cx={x} cy={y + 11} r={14} fill={c} opacity={0.24 * glow} />
          <rect x={x - 3} y={y - 1} width={6} height={6} fill="#263238" rx={1} />
          <circle cx={x} cy={y + 11} r={7.5} fill={c} stroke="#111" strokeWidth={2} opacity={0.78 + 0.22 * glow} />
        </g>
      );
    })}
  </svg>
);

// Latar Teras Rumah Malam (Adegan 1, 2, 3, 4)
const TerasMalam: React.FC<{ frame: number; showLights?: boolean }> = ({ frame, showLights = true }) => (
  <AbsoluteFill>
    <LangitBintang frame={frame} />

    {/* Atap rumah & lisplang teras */}
    <svg viewBox="0 0 860 140" style={{ position: "absolute", left: 0, top: 320, width: 860, height: 140, zIndex: 1 }}>
      <polygon points="48,96 150,24 710,24 812,96" fill="#3B2B49" stroke="#111" strokeWidth={5} strokeLinejoin="round" />
      <rect x={44} y={92} width={772} height={24} rx={5} fill="#5D4037" stroke="#111" strokeWidth={4} />
    </svg>

    {/* Dinding teras rumah malam */}
    <div
      style={{
        position: "absolute",
        left: 82,
        top: 432,
        width: 696,
        height: 720,
        background: "linear-gradient(180deg, #27385E 0%, #304572 100%)",
        borderLeft: "5px solid #111",
        borderRight: "5px solid #111",
        zIndex: 1,
      }}
    />

    {/* Tiang teras kiri & kanan */}
    <div
      style={{
        position: "absolute",
        left: 94,
        top: 432,
        width: 24,
        height: 720,
        background: "#4E342E",
        border: "3px solid #111",
        zIndex: 2,
      }}
    />
    <div
      style={{
        position: "absolute",
        right: 94,
        top: 432,
        width: 24,
        height: 720,
        background: "#4E342E",
        border: "3px solid #111",
        zIndex: 2,
      }}
    />

    {/* Jendela rumah menyala hangat di dinding teras kiri */}
    <div
      style={{
        position: "absolute",
        left: 150,
        top: 500,
        width: 158,
        height: 176,
        background: "linear-gradient(180deg, #FFE082 0%, #FFB74D 100%)",
        border: "6px solid #4E342E",
        borderRadius: 10,
        boxShadow: "0 0 28px rgba(255,213,79,0.28), inset 0 0 0 3px #111",
        zIndex: 1,
      }}
    >
      <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 6, marginLeft: -3, background: "#4E342E" }} />
      <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 6, marginTop: -3, background: "#4E342E" }} />
    </div>

    {/* Pintu kayu rumah di sisi kanan teras */}
    <div
      style={{
        position: "absolute",
        right: 146,
        top: 512,
        width: 136,
        height: 334,
        background: "#6D4C41",
        border: "5px solid #111",
        borderRadius: "10px 10px 0 0",
        zIndex: 1,
      }}
    >
      <div style={{ position: "absolute", left: 16, right: 16, top: 20, height: 112, border: "3px solid #4E342E", borderRadius: 6 }} />
      <div style={{ position: "absolute", left: 16, right: 16, top: 152, height: 130, border: "3px solid #4E342E", borderRadius: 6 }} />
      <div style={{ position: "absolute", left: 16, top: 156, width: 12, height: 12, borderRadius: "50%", background: "#FFD54F", border: "2px solid #111" }} />
    </div>

    {/* Pagar rendah teras belakang */}
    <div
      style={{
        position: "absolute",
        left: 118,
        right: 118,
        bottom: 272,
        height: 86,
        zIndex: 1,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
      }}
    >
      <div style={{ position: "absolute", left: 0, right: 0, top: 14, height: 10, background: "#5D4037", border: "2px solid #111" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, height: 10, background: "#5D4037", border: "2px solid #111" }} />
      {Array.from({ length: 13 }).map((_, i) => (
        <div
          key={i}
          style={{
            width: 16,
            height: 82,
            background: "#795548",
            border: "2.5px solid #111",
            borderRadius: "4px 4px 0 0",
          }}
        />
      ))}
    </div>

    {/* Hiasan lampu warna-warni di bawah atap teras */}
    {showLights && <HiasanLampu frame={frame} top={432} left={70} width={720} />}

    {/* Lantai teras malam */}
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 272, background: "#394664", zIndex: 1 }} />
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 264,
        height: 12,
        background: "#26314A",
        borderTop: "3px solid #111",
        zIndex: 2,
      }}
    />
    {[140, 280, 430, 580, 720].map((x) => (
      <div
        key={x}
        style={{ position: "absolute", left: x, bottom: 0, width: 2, height: 264, background: "rgba(15,24,45,0.35)", zIndex: 1 }}
      />
    ))}
  </AbsoluteFill>
);

// Tumpukan kotak kembang api berlabel "MAHAL" di halaman tetangga
const TumpukanKembangApi: React.FC<{ left: number; bottom: number; scale?: number; zIndex?: number }> = ({
  left,
  bottom,
  scale = 1,
  zIndex = 2,
}) => (
  <div
    style={{
      position: "absolute",
      left,
      bottom,
      width: 190,
      height: 185,
      transform: `scale(${scale})`,
      transformOrigin: "bottom center",
      zIndex,
    }}
  >
    {/* Roket kembang api menyembul dari tumpukan kotak */}
    <svg viewBox="0 0 190 90" style={{ position: "absolute", left: 0, top: -32, width: 190, height: 90 }}>
      {/* Roket kiri */}
      <g transform="translate(34, 46) rotate(-18)">
        <rect x={-5} y={10} width={10} height={36} fill="#D7CCC8" stroke="#111" strokeWidth={2.5} />
        <rect x={-11} y={-20} width={22} height={34} rx={4} fill="#E53935" stroke="#111" strokeWidth={3} />
        <polygon points="-14,-18 0,-42 14,-18" fill="#FFD54F" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
      </g>
      {/* Roket tengah */}
      <g transform="translate(95, 36) rotate(4)">
        <rect x={-5} y={12} width={10} height={38} fill="#D7CCC8" stroke="#111" strokeWidth={2.5} />
        <rect x={-12} y={-24} width={24} height={38} rx={4} fill="#8E24AA" stroke="#111" strokeWidth={3} />
        <polygon points="-16,-22 0,-48 16,-22" fill="#FF5252" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
      </g>
      {/* Roket kanan */}
      <g transform="translate(150, 48) rotate(20)">
        <rect x={-5} y={10} width={10} height={36} fill="#D7CCC8" stroke="#111" strokeWidth={2.5} />
        <rect x={-11} y={-20} width={22} height={34} rx={4} fill="#1E88E5" stroke="#111" strokeWidth={3} />
        <polygon points="-14,-18 0,-40 14,-18" fill="#69F0AE" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
      </g>
    </svg>

    {/* Kotak atas */}
    <div
      style={{
        position: "absolute",
        left: 26,
        bottom: 84,
        width: 138,
        height: 62,
        background: "#7B1FA2",
        border: "4px solid #111",
        borderRadius: 8,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 18, color: "#FFD54F", letterSpacing: 1 }}>SUPER BOOM</span>
    </div>

    {/* Kotak bawah besar berlabel "MAHAL" */}
    <div
      style={{
        position: "absolute",
        left: 6,
        bottom: 0,
        width: 178,
        height: 88,
        background: "#D32F2F",
        border: "4px solid #111",
        borderRadius: 10,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
      }}
    >
      <div
        style={{
          background: "#FFD54F",
          color: "#B71C1C",
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 30,
          padding: "2px 16px",
          borderRadius: 8,
          border: "3px solid #111",
          lineHeight: 1.1,
          letterSpacing: 1,
        }}
      >
        MAHAL
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 14, color: "#FFF8E1", marginTop: 3 }}>KEMBANG API VIP</div>
    </div>
  </div>
);

// Latar Halaman & Pagar (Adegan 5, 6, 7): sudut rumah Budi di kiri, pagar tengah, rumah tetangga di kanan
const HalamanPagar: React.FC<{
  frame: number;
  neighborBright?: boolean;
  showFireworkBoxes?: boolean;
}> = ({ frame, neighborBright = false, showFireworkBoxes = false }) => {
  const glowPulse = 0.85 + 0.15 * Math.sin(frame * 0.06);
  return (
    <AbsoluteFill>
      <LangitBintang frame={frame} />

      {/* Sudut teras rumah Budi di sisi kiri */}
      <div
        style={{
          position: "absolute",
          left: 42,
          bottom: 355,
          width: 152,
          height: 360,
          background: "#27385E",
          border: "4px solid #111",
          zIndex: 1,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -14,
            top: -22,
            width: 184,
            height: 28,
            background: "#5D4037",
            border: "4px solid #111",
            borderRadius: 6,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 24,
            top: 42,
            width: 84,
            height: 108,
            background: "#FFCC80",
            border: "4px solid #4E342E",
            borderRadius: 6,
            opacity: 0.82,
          }}
        />
      </div>

      {/* Rumah tetangga sebelah pagar (kanan) */}
      <div
        style={{
          position: "absolute",
          left: 454,
          bottom: 365,
          width: 344,
          height: 374,
          zIndex: 2,
        }}
      >
        {/* Cahaya hangat memancar jika lampu rumah tetangga terang */}
        {neighborBright && (
          <div
            style={{
              position: "absolute",
              left: -34,
              top: 10,
              width: 412,
              height: 360,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,241,118,0.34) 0%, rgba(255,241,118,0) 72%)",
              opacity: glowPulse,
              pointerEvents: "none",
            }}
          />
        )}
        {/* Atap megah rumah tetangga */}
        <svg viewBox="0 0 360 110" style={{ position: "absolute", left: -8, top: -20, width: 360, height: 110 }}>
          <polygon
            points="10,98 180,14 350,98"
            fill={neighborBright ? "#6A1B9A" : "#2D2345"}
            stroke="#111"
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <rect x={260} y={24} width={28} height={46} fill="#4E342E" stroke="#111" strokeWidth={4} />
        </svg>
        {/* Badan rumah tetangga */}
        <div
          style={{
            position: "absolute",
            left: 16,
            top: 74,
            width: 312,
            height: 300,
            background: neighborBright ? "#455A8A" : "#223052",
            border: "5px solid #111",
            borderRadius: "6px 6px 0 0",
          }}
        >
          {/* Jendela-jendela rumah tetangga */}
          {[
            { l: 28, t: 28, w: 96, h: 92 },
            { l: 184, t: 28, w: 96, h: 92 },
            { l: 28, t: 154, w: 96, h: 96 },
          ].map((win, idx) => (
            <div
              key={idx}
              style={{
                position: "absolute",
                left: win.l,
                top: win.t,
                width: win.w,
                height: win.h,
                background: neighborBright ? "#FFF59D" : "#37476A",
                border: "4px solid #111",
                borderRadius: 6,
                boxShadow: neighborBright ? "0 0 26px rgba(255,245,157,0.85)" : "none",
              }}
            >
              <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 4, marginLeft: -2, background: "#4E342E" }} />
              <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 4, marginTop: -2, background: "#4E342E" }} />
            </div>
          ))}
          {/* Pintu rumah tetangga */}
          <div
            style={{
              position: "absolute",
              left: 186,
              bottom: 0,
              width: 92,
              height: 144,
              background: neighborBright ? "#8D6E63" : "#4E342E",
              border: "4px solid #111",
              borderBottom: "none",
              borderRadius: "8px 8px 0 0",
            }}
          />
        </div>
        {/* Lampu hias atap rumah tetangga saat terang */}
        {neighborBright && <HiasanLampu frame={frame} top={74} left={12} width={320} />}
      </div>

      {/* Tumpukan kotak kembang api "MAHAL" di halaman tetangga */}
      {showFireworkBoxes && <TumpukanKembangApi left={446} bottom={365} scale={0.96} zIndex={2} />}

      {/* Pagar halaman pemisah (melintang di belakang Budi & Emak) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 344,
          height: 112,
          zIndex: 3,
          display: "flex",
          justifyContent: "space-between",
          padding: "0 48px",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 22,
            height: 14,
            background: "#6D4C41",
            borderTop: "3px solid #111",
            borderBottom: "3px solid #111",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 22,
            height: 14,
            background: "#6D4C41",
            borderTop: "3px solid #111",
            borderBottom: "3px solid #111",
          }}
        />
        {Array.from({ length: 17 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 24,
              height: 110,
              background: "#8D6E63",
              border: "3px solid #111",
              borderRadius: "10px 10px 0 0",
            }}
          />
        ))}
      </div>

      {/* Tanah / halaman malam Budi & Emak */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 350,
          background: "linear-gradient(180deg, #1E3342 0%, #172636 100%)",
          borderTop: "4px solid #111",
          zIndex: 1,
        }}
      />
      {/* Jalan setapak batu teras */}
      <div
        style={{
          position: "absolute",
          left: 88,
          right: 88,
          bottom: 220,
          height: 92,
          background: "#31415C",
          border: "3px solid #1B263B",
          borderRadius: 16,
          zIndex: 1,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- properti cerita ----------

// Jagung bakar kuning di tusuk sate
const JagungBakar: React.FC<{
  left: number;
  bottom: number;
  rotate?: number;
  scale?: number;
  frame?: number;
  zIndex?: number;
}> = ({ left, bottom, rotate = -14, scale = 1, frame = 0, zIndex = 5 }) => {
  const steamY = Math.sin(frame * 0.09) * 4;
  return (
    <div
      style={{
        position: "absolute",
        left,
        bottom,
        width: 56,
        height: 132,
        transform: `scale(${scale}) rotate(${rotate}deg)`,
        transformOrigin: "bottom center",
        zIndex,
        pointerEvents: "none",
      }}
    >
      <svg viewBox="0 0 60 140" width="100%" height="100%">
        {/* Uap hangat tipis kontinu */}
        <path
          d={`M22,${24 + steamY} Q16,${14 + steamY} 22,${6 + steamY}`}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <path
          d={`M38,${26 - steamY} Q44,${16 - steamY} 38,${8 - steamY}`}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth={3}
          strokeLinecap="round"
        />
        {/* Tusuk kayu */}
        <rect x={26} y={96} width={8} height={42} rx={3} fill="#D7CCC8" stroke="#111" strokeWidth={3} />
        {/* Daun kelobot kecil di pangkal */}
        <path d="M18,98 Q10,80 22,86 Z" fill="#43A047" stroke="#111" strokeWidth={2.5} />
        <path d="M42,98 Q50,80 38,86 Z" fill="#43A047" stroke="#111" strokeWidth={2.5} />
        {/* Tongkol jagung kuning */}
        <ellipse cx={30} cy={60} rx={17} ry={38} fill="#FFD54F" stroke="#111" strokeWidth={4} />
        {/* Garis biji jagung */}
        <line x1={22} y1={28} x2={22} y2={92} stroke="#F57F17" strokeWidth={2} />
        <line x1={30} y1={24} x2={30} y2={95} stroke="#F57F17" strokeWidth={2} />
        <line x1={38} y1={28} x2={38} y2={92} stroke="#F57F17" strokeWidth={2} />
        {[38, 52, 66, 80].map((y) => (
          <line key={y} x1={15} y1={y} x2={45} y2={y} stroke="#F57F17" strokeWidth={2} />
        ))}
        {/* Bekas bakaran cokelat menggoda */}
        <ellipse cx={25} cy={46} rx={5} ry={3} fill="#6D4C41" opacity={0.78} />
        <ellipse cx={35} cy={62} rx={6} ry={3.5} fill="#5D4037" opacity={0.75} />
        <ellipse cx={26} cy={76} rx={5} ry={3} fill="#6D4C41" opacity={0.72} />
      </svg>
    </div>
  );
};

// Panggangan kecil + jagung di teras (Adegan 4)
const PangganganJagung: React.FC<{ left: number; bottom: number; frame: number }> = ({ left, bottom, frame }) => {
  const emberGlow = 0.72 + 0.28 * Math.sin(frame * 0.11);
  return (
    <div style={{ position: "absolute", left, bottom, width: 224, height: 176, zIndex: 4 }}>
      <svg viewBox="0 0 224 176" width="100%" height="100%">
        {/* Asap panggangan naik halus kontinu */}
        {[0, 1, 2, 3].map((i) => {
          const cycle = ((frame * 0.8 + i * 24) % 96) / 96;
          const y = 62 - cycle * 54;
          const x = 58 + i * 36 + Math.sin(frame * 0.08 + i * 1.6) * 8;
          const op = Math.sin(cycle * Math.PI) * 0.55;
          return <circle key={i} cx={x} cy={y} r={8 + cycle * 9} fill="#ECEFF1" opacity={op} />;
        })}

        {/* Kaki panggangan menyentuh lantai teras */}
        <line x1={48} y1={108} x2={34} y2={170} stroke="#263238" strokeWidth={9} strokeLinecap="round" />
        <line x1={176} y1={108} x2={190} y2={170} stroke="#263238" strokeWidth={9} strokeLinecap="round" />
        <line x1={40} y1={146} x2={184} y2={146} stroke="#37474F" strokeWidth={6} strokeLinecap="round" />

        {/* Bak arang */}
        <path d="M24,78 L200,78 L184,118 L40,118 Z" fill="#37474F" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
        {/* Bara api hangat */}
        <ellipse cx={112} cy={78} rx={76} ry={12} fill="#BF360C" opacity={0.85 * emberGlow} />
        <ellipse cx={86} cy={78} rx={24} ry={7} fill="#FF7043" opacity={emberGlow} />
        <ellipse cx={136} cy={78} rx={26} ry={7} fill="#FFAB40" opacity={emberGlow} />

        {/* Kisi-kisi panggangan */}
        <rect x={22} y={70} width={180} height={10} rx={4} fill="#546E7A" stroke="#111" strokeWidth={3} />

        {/* Tiga jagung bakar sedang dipanggang */}
        {[64, 112, 160].map((cx, idx) => (
          <g key={idx} transform={`translate(${cx}, 60) rotate(${idx === 1 ? -4 : idx === 0 ? -12 : 10})`}>
            <rect x={-3} y={12} width={6} height={18} rx={2} fill="#D7CCC8" stroke="#111" strokeWidth={2} />
            <ellipse cx={0} cy={0} rx={12} ry={22} fill="#FFD54F" stroke="#111" strokeWidth={3} />
            <line x1={-5} y1={-16} x2={-5} y2={16} stroke="#F57F17" strokeWidth={1.8} />
            <line x1={5} y1={-16} x2={5} y2={16} stroke="#F57F17" strokeWidth={1.8} />
            <ellipse cx={-3} cy={-4} rx={4} ry={2.5} fill="#5D4037" opacity={0.75} />
            <ellipse cx={4} cy={6} rx={4} ry={2.5} fill="#6D4C41" opacity={0.75} />
          </g>
        ))}
      </svg>
    </div>
  );
};

// Kembang api mekar kontinu (tanpa kedip/strobo full-screen)
type FireworkSpec = {
  cx: number;
  cy: number;
  color1: string;
  color2: string;
  maxR: number;
  period: number;
  offset: number;
  rays: number;
};

const FIREWORKS: FireworkSpec[] = [
  { cx: 560, cy: 256, color1: "#FFD54F", color2: "#FF5252", maxR: 118, period: 78, offset: 8, rays: 14 },
  { cx: 690, cy: 332, color1: "#40C4FF", color2: "#E040FB", maxR: 102, period: 72, offset: 34, rays: 12 },
  { cx: 420, cy: 224, color1: "#69F0AE", color2: "#FFD54F", maxR: 106, period: 84, offset: 54, rays: 12 },
  { cx: 248, cy: 288, color1: "#FF4081", color2: "#FFAB40", maxR: 96, period: 76, offset: 22, rays: 12 },
  { cx: 636, cy: 196, color1: "#FFAB40", color2: "#FFF59D", maxR: 92, period: 68, offset: 48, rays: 10 },
  { cx: 336, cy: 356, color1: "#EA80FC", color2: "#40C4FF", maxR: 86, period: 80, offset: 66, rays: 10 },
];

const KembangApiLangit: React.FC<{ frame: number }> = ({ frame }) => (
  <svg
    viewBox="0 0 860 600"
    style={{ position: "absolute", left: 0, top: 60, width: 860, height: 600, zIndex: 2, pointerEvents: "none" }}
  >
    {FIREWORKS.map((fw, idx) => {
      const p = ((frame + fw.offset) % fw.period) / fw.period;
      // Fase 0..0.18: luncuran naik lembut; 0.18..1.0: mekar kontinu lalu pudar halus
      if (p < 0.18) {
        const u = p / 0.18;
        const y = fw.cy + (1 - u) * 140;
        const op = Math.sin(u * Math.PI) * 0.85;
        return (
          <g key={idx} opacity={op}>
            <line x1={fw.cx} y1={y} x2={fw.cx} y2={y + 28} stroke={fw.color1} strokeWidth={4} strokeLinecap="round" />
            <circle cx={fw.cx} cy={y} r={5} fill="#FFFFFF" />
          </g>
        );
      }
      const b = (p - 0.18) / 0.82;
      const easeOut = 1 - Math.pow(1 - b, 2.2);
      const radius = fw.maxR * easeOut;
      const innerR = radius * 0.42;
      // Opacity mulus dari 0 -> 1 -> 0 tanpa lonjakan tajam
      const fadeIn = clamp01(b / 0.14);
      const fadeOut = clamp01((1 - b) / 0.38);
      const opacity = fadeIn * fadeOut;

      return (
        <g key={idx} opacity={opacity}>
          {/* Halo lembut di pusat mekar */}
          <circle cx={fw.cx} cy={fw.cy} r={radius * 0.65} fill={fw.color1} opacity={0.14 * fadeOut} />
          {Array.from({ length: fw.rays }).map((_, rIdx) => {
            const ang = (rIdx / fw.rays) * Math.PI * 2 + idx * 0.25;
            const cos = Math.cos(ang);
            const sin = Math.sin(ang);
            const x1 = fw.cx + cos * innerR;
            const y1 = fw.cy + sin * innerR + b * b * 14;
            const x2 = fw.cx + cos * radius;
            const y2 = fw.cy + sin * radius + b * b * 22;
            const midX = fw.cx + cos * (radius * 0.68);
            const midY = fw.cy + sin * (radius * 0.68) + b * b * 18;
            const col = rIdx % 2 === 0 ? fw.color1 : fw.color2;
            return (
              <g key={rIdx}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={4.5} strokeLinecap="round" />
                <circle cx={x2} cy={y2} r={4.5} fill="#FFFFFF" />
                <circle cx={midX} cy={midY} r={3} fill={col} />
              </g>
            );
          })}
        </g>
      );
    })}
  </svg>
);

// ---------- 7 ADEGAN ----------

// 1 NARASI (kamera pelan halus): Budi jump semangat di teras, papan rencana "PESTA BESAR!", lampu warna, Emak standHips menatap
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[0];
  const pop = interpolate(f, [4, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const boardPop = interpolate(f, [14, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 0, 6) }}>
      <Cam24 frame={f} dur={dur} kind={0}>
        <TerasMalam frame={f} showLights />

        {/* Papan rencana "PESTA BESAR!" di teras */}
        <div
          style={{
            position: "absolute",
            left: 256,
            top: 498,
            width: 342,
            background: "#FFFDF5",
            border: "6px solid #4E342E",
            borderRadius: 18,
            padding: "14px 18px 18px 18px",
            boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
            opacity: boardPop,
            transform: `scale(${0.92 + 0.08 * boardPop})`,
            zIndex: 3,
          }}
        >
          <div
            style={{
              background: "#D32F2F",
              color: "#FFD54F",
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 30,
              textAlign: "center",
              padding: "4px 10px",
              borderRadius: 10,
              border: "3px solid #111",
              marginBottom: 12,
            }}
          >
            PESTA BESAR!
          </div>
          {[
            { icon: "★", label: "Kembang Api", color: "#E53935" },
            { icon: "★", label: "Bakar-bakaran", color: "#FB8C00" },
            { icon: "★", label: "Musik Kencang", color: "#1E88E5" },
          ].map((item, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 24,
                color: "#1B263B",
                marginTop: 6,
              }}
            >
              <span style={{ color: item.color, fontSize: 26 }}>{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* Emak standHips menatap dari kiri */}
        <div style={{ ...charWrap(120, 248, 222), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" />
        </div>

        {/* Budi jump semangat di kanan */}
        <div style={{ ...charWrap(506, 248, 224), zIndex: 4 }}>
          <Stick costume="budi" pose="jump" frame={f} mouth="smile" />
        </div>
      </Cam24>
      <BigText opacity={pop}>
        MALAM TAHUN BARU:
        <br />
        PESTA BESAR!
      </BigText>
      <Badge24 />
    </AbsoluteFill>
  );
};

// 2 DIALOG Budi (kamera DIAM TOTAL): Budi pegang gulungan daftar belanja sangat panjang menjuntai ke lantai, Emak di samping
const SHOPPING_ITEMS = [
  "1. Kembang api x50",
  "2. Daging sapi 5 kg",
  "3. Speaker gede",
  "4. Sosis 10 pak",
  "5. Jagung 30 buah",
  "6. Arang 3 karung",
  "7. Lampu disko",
  "8. Terompet x20",
  "9. Es krim 5 ember",
  "10. Balon 100 biji",
  "... masih panjang!",
];

const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[1];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const unroll = interpolate(f, [10, 62], [0.24, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scrollHeight = Math.round(lerp(140, 495, unroll));

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 1, 6) }}>
      <Cam24 frame={f} dur={dur} kind={1}>
        <TerasMalam frame={f} showLights />

        {/* Bubble dialog Budi */}
        <Bubble
          left={110}
          top={294}
          width={420}
          bg="#E3F2FD"
          border="#1565C0"
          titleColor="#1565C0"
          title="PESTA PALING MERIAH SE-RT!"
          body="Daftar belanjaannya sudah siap, Mak!"
          opacity={pop}
        />

        {/* Budi di kiri memegang gulungan daftar belanja sangat panjang */}
        <div style={{ ...charWrap(120, 248, 224), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" />
        </div>

        {/* Gulungan daftar belanja sangat panjang menjuntai sampai lantai */}
        <div
          style={{
            position: "absolute",
            left: 312,
            top: 632,
            width: 214,
            height: scrollHeight,
            background: "#FFFDF2",
            border: "4px solid #111",
            borderRadius: "10px 10px 18px 18px",
            padding: "12px 14px",
            boxShadow: "0 8px 18px rgba(0,0,0,0.4)",
            overflow: "hidden",
            zIndex: 5,
          }}
        >
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 20,
              color: "#D32F2F",
              borderBottom: "3px dashed #90A4AE",
              paddingBottom: 6,
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            DAFTAR BELANJA
          </div>
          {SHOPPING_ITEMS.map((item, idx) => (
            <div
              key={idx}
              style={{
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 17,
                color: idx === SHOPPING_ITEMS.length - 1 ? "#C62828" : "#263238",
                lineHeight: 1.5,
                borderBottom: "1px solid rgba(120,144,156,0.25)",
              }}
            >
              {item}
            </div>
          ))}
        </div>
        {/* Ujung gulungan kertas yang bergulung di lantai */}
        <div
          style={{
            position: "absolute",
            left: 304,
            top: 632 + scrollHeight - 24,
            width: 230,
            height: 30,
            background: "#F5E6C8",
            border: "4px solid #111",
            borderRadius: 999,
            zIndex: 6,
          }}
        />

        {/* Emak di samping kanan menatap datar */}
        <div style={{ ...charWrap(540, 248, 220), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" />
        </div>
      </Cam24>
      <Badge24 />
    </AbsoluteFill>
  );
};

// 3 DIALOG Emak (kamera DIAM TOTAL): Emak standHips, Budi phone menatap HP, bubble saldo kecil "Rp12.500" muncul
const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[2];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const saldoPop = interpolate(f, [42, 58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 2, 6) }}>
      <Cam24 frame={f} dur={dur} kind={2}>
        <TerasMalam frame={f} showLights />

        {/* Bubble dialog Emak */}
        <Bubble
          left={110}
          top={294}
          width={420}
          bg="#FCE4EC"
          border="#C2185B"
          titleColor="#AD1457"
          title="DOMPETMU YANG PENDEK!"
          body="Cek dulu saldonya, Bud."
          opacity={pop}
        />

        {/* Bubble saldo kecil "Rp12.500" muncul di atas HP Budi */}
        <div
          style={{
            position: "absolute",
            left: 486,
            top: 564,
            width: 232,
            background: "#FFFFFF",
            border: "5px solid #D32F2F",
            borderRadius: 20,
            padding: "10px 16px",
            textAlign: "center",
            boxShadow: "0 8px 18px rgba(0,0,0,0.45)",
            opacity: saldoPop,
            transform: `scale(${0.75 + 0.25 * saldoPop})`,
            transformOrigin: "bottom center",
            zIndex: 6,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 18, color: "#607D8B", letterSpacing: 1 }}>
            SALDO REKENING
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 38, color: "#D32F2F", lineHeight: 1.1, marginTop: 2 }}>
            Rp12.500
          </div>
          {/* Ekor bubble menunjuk ke HP */}
          <div
            style={{
              position: "absolute",
              left: 98,
              bottom: -18,
              width: 0,
              height: 0,
              borderLeft: "14px solid transparent",
              borderRight: "14px solid transparent",
              borderTop: "18px solid #D32F2F",
            }}
          />
        </div>

        {/* Emak standHips di kiri */}
        <div style={{ ...charWrap(128, 248, 228), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" />
        </div>

        {/* Budi phone menatap HP dengan ekspresi cemas */}
        <div style={{ ...charWrap(470, 248, 224), zIndex: 4 }}>
          <Stick costume="budi" pose="phone" frame={f} mouth="worried" />
        </div>
      </Cam24>
      <Badge24 />
    </AbsoluteFill>
  );
};

// 4 NARASI (kamera pelan halus): Papan PESTA BESAR dicoret/menyusut jadi "BAKAR JAGUNG", panggangan kecil + jagung, Budi slump lalu duduk, Emak menyiapkan jagung
const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[3];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const strikeP = interpolate(f, [24, 54], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shrinkP = interpolate(f, [58, 92], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const budiSeated = f >= 108;

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 3, 6) }}>
      <Cam24 frame={f} dur={dur} kind={3}>
        <TerasMalam frame={f} showLights />

        {/* Papan rencana PESTA BESAR yang dicoret & menyusut lalu muncul papan BAKAR JAGUNG */}
        <div
          style={{
            position: "absolute",
            left: 162,
            top: 470,
            width: 248,
            background: "#FFFDF5",
            border: "5px solid #4E342E",
            borderRadius: 14,
            padding: "10px 14px",
            transform: `scale(${lerp(1, 0.72, shrinkP)})`,
            transformOrigin: "left top",
            opacity: lerp(1, 0.58, shrinkP),
            zIndex: 3,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 24, color: "#B71C1C", textAlign: "center" }}>
            PESTA BESAR!
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 16, color: "#546E7A", textAlign: "center", marginTop: 4 }}>
            Kembang Api • Musik
          </div>
          {/* Coretan silang merah animasi kontinu */}
          <svg
            viewBox="0 0 248 92"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <line
              x1={18}
              y1={16}
              x2={lerp(18, 230, clamp01(strikeP * 1.4))}
              y2={lerp(16, 76, clamp01(strikeP * 1.4))}
              stroke="#D32F2F"
              strokeWidth={10}
              strokeLinecap="round"
            />
            {strikeP > 0.35 && (
              <line
                x1={230}
                y1={16}
                x2={lerp(230, 18, clamp01((strikeP - 0.35) / 0.65))}
                y2={lerp(16, 76, clamp01((strikeP - 0.35) / 0.65))}
                stroke="#D32F2F"
                strokeWidth={10}
                strokeLinecap="round"
              />
            )}
          </svg>
        </div>

        {/* Panah & papan baru "BAKAR JAGUNG" */}
        <div
          style={{
            position: "absolute",
            left: 416,
            top: 472,
            width: 286,
            background: "#FFF8E1",
            border: "6px solid #F57F17",
            borderRadius: 18,
            padding: "12px 16px",
            textAlign: "center",
            boxShadow: "0 8px 18px rgba(0,0,0,0.4)",
            opacity: shrinkP,
            transform: `scale(${0.75 + 0.25 * shrinkP})`,
            zIndex: 4,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 18, color: "#6D4C41" }}>RENCANA BARU:</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 32, color: "#E65100", lineHeight: 1.1, marginTop: 2 }}>
            BAKAR JAGUNG
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 17, color: "#2E7D32", marginTop: 4 }}>
            Hemat di Teras Rumah
          </div>
        </div>

        {/* Bangku kecil tempat Budi duduk di kiri */}
        <div
          style={{
            position: "absolute",
            left: 164,
            bottom: 248,
            width: 112,
            height: 62,
            zIndex: 3,
          }}
        >
          <div style={{ position: "absolute", left: 0, top: 0, width: 112, height: 18, background: "#8D6E63", border: "3px solid #111", borderRadius: 6 }} />
          <div style={{ position: "absolute", left: 12, top: 16, width: 14, height: 46, background: "#5D4037", border: "3px solid #111" }} />
          <div style={{ position: "absolute", right: 12, top: 16, width: 14, height: 46, background: "#5D4037", border: "3px solid #111" }} />
        </div>

        {/* Budi slump lalu duduk pasrah */}
        <div style={{ ...charWrap(112, 248, 214), zIndex: 4 }}>
          <Stick costume="budi" pose={budiSeated ? "sitTable" : "slump"} frame={f} mouth={budiSeated ? "flat" : "worried"} />
        </div>

        {/* Panggangan kecil + jagung di tengah teras */}
        <PangganganJagung left={328} bottom={248} frame={f} />

        {/* Emak menyiapkan jagung di kanan */}
        <div style={{ ...charWrap(546, 248, 218), zIndex: 4 }}>
          <Stick costume="emak" pose="stand" frame={f} mouth="smile" />
        </div>
        {/* Jagung di tangan Emak */}
        <JagungBakar left={552} bottom={350} rotate={-22} scale={0.86} frame={f} zIndex={5} />
      </Cam24>
      <BigText opacity={pop}>
        RENCANA MENYUSUT:
        <br />
        BAKAR JAGUNG!
      </BigText>
      <Badge24 />
    </AbsoluteFill>
  );
};

// 5 DIALOG Budi (kamera DIAM TOTAL di pagar): Budi memegang jagung bakar, menunjuk langit kosong
const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[4];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const qFloat = Math.sin(f * 0.08) * 6;

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 4, 6) }}>
      <Cam24 frame={f} dur={dur} kind={4}>
        <HalamanPagar frame={f} neighborBright={false} showFireworkBoxes={false} />

        {/* Penanda langit malam masih kosong + tanda tanya */}
        <div
          style={{
            position: "absolute",
            left: 444,
            top: 294 + qFloat,
            width: 248,
            padding: "10px 16px",
            borderRadius: 18,
            border: "3px dashed rgba(255,213,79,0.7)",
            background: "rgba(9,19,46,0.52)",
            textAlign: "center",
            opacity: pop,
            zIndex: 4,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, color: "#FFD54F", lineHeight: 1 }}>?</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 20, color: "#CFD8DC", marginTop: 2 }}>
            LANGIT MASIH SEPI
          </div>
        </div>

        {/* Panah halus dari Budi menunjuk ke langit kosong */}
        <svg
          viewBox="0 0 210 190"
          style={{ position: "absolute", left: 294, top: 430, width: 210, height: 190, opacity: pop, zIndex: 5 }}
        >
          <path
            d="M20,174 Q94,104 176,28"
            fill="none"
            stroke="#FFD54F"
            strokeWidth={7}
            strokeDasharray="12 10"
            strokeLinecap="round"
          />
          <polygon points="190,14 156,22 178,44" fill="#FFD54F" />
        </svg>

        {/* Bubble dialog Budi */}
        <Bubble
          left={108}
          top={294}
          width={318}
          bg="#E3F2FD"
          border="#1565C0"
          titleColor="#1565C0"
          title="KEMBANG APINYA?"
          body="Tetap harus ada, Mak!"
          opacity={pop}
        />

        {/* Budi berdiri di pagar memegang jagung bakar */}
        <div style={{ ...charWrap(154, 248, 222), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="worried" />
        </div>
        <JagungBakar left={302} bottom={350} rotate={18} scale={0.95} frame={f} zIndex={5} />

        {/* Emak tenang di sebelah kanan pagar */}
        <div style={{ ...charWrap(468, 248, 222), zIndex: 4 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="smile" />
        </div>
      </Cam24>
      <Badge24 />
    </AbsoluteFill>
  );
};

// 6 DIALOG Emak (kamera DIAM TOTAL): Emak senyum menunjuk rumah tetangga terang + kotak kembang api "MAHAL", Budi kaget senang
const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[5];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const delightPop = interpolate(f, [34, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 5, 6) }}>
      <Cam24 frame={f} dur={dur} kind={5}>
        <HalamanPagar frame={f} neighborBright showFireworkBoxes />

        {/* Bubble dialog Emak */}
        <Bubble
          left={108}
          top={294}
          width={362}
          bg="#FCE4EC"
          border="#C2185B"
          titleColor="#AD1457"
          title="TENANG, BUD!"
          body="Tetangga beli yang mahal. Nonton gratis!"
          opacity={pop}
        />

        {/* Panah dari Emak menunjuk ke tumpukan kotak kembang api "MAHAL" */}
        <svg
          viewBox="0 0 180 120"
          style={{ position: "absolute", left: 326, top: 750, width: 180, height: 120, opacity: pop, zIndex: 5 }}
        >
          <path d="M12,72 Q86,28 152,58" fill="none" stroke="#FFD54F" strokeWidth={8} strokeLinecap="round" />
          <polygon points="168,66 138,38 134,74" fill="#FFD54F" />
        </svg>

        {/* Tanda kaget senang di atas Budi */}
        <div
          style={{
            position: "absolute",
            left: 112,
            top: 716,
            background: "#FFD54F",
            color: "#1565C0",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 24,
            padding: "5px 14px",
            borderRadius: 14,
            border: "3px solid #111",
            opacity: delightPop,
            transform: `scale(${0.8 + 0.2 * delightPop})`,
            zIndex: 6,
          }}
        >
          WAH, IYA YA!
        </div>

        {/* Budi kaget senang memegang jagung bakar */}
        <div style={{ ...charWrap(96, 248, 212), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={-4} />
        </div>
        <JagungBakar left={112} bottom={350} rotate={-20} scale={0.88} frame={f} zIndex={5} />

        {/* Emak senyum di samping Budi menunjuk ke rumah tetangga */}
        <div style={{ ...charWrap(286, 248, 218), zIndex: 4 }}>
          <Stick costume="emak" pose="stand" frame={f} mouth="smile" lean={5} />
        </div>
      </Cam24>
      <Badge24 />
    </AbsoluteFill>
  );
};

// 7 NARASI penutup (kamera pelan halus): kembang api warna-warni mekar kontinu, Budi+Emak di pagar pegang jagung, label "NONTON GRATIS!", kartu akhir 50 frame terakhir
const Scene7: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[6];
  const pop = interpolate(f, [6, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const labelPop = interpolate(f, [28, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cardIn = interpolate(f, [dur - 50, dur - 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const clapBob = Math.sin(f * 0.22) * 3;

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 6, 6) }}>
      <Cam24 frame={f} dur={dur} kind={6}>
        <HalamanPagar frame={f} neighborBright showFireworkBoxes />

        {/* Kembang api warna-warni mekar kontinu di langit atas rumah tetangga */}
        <KembangApiLangit frame={f} />

        {/* Label "NONTON GRATIS!" */}
        <div
          style={{
            position: "absolute",
            left: 112,
            top: 660,
            background: "#D32F2F",
            color: "#FFD54F",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 30,
            padding: "8px 20px",
            borderRadius: 16,
            border: "4px solid #FFFFFF",
            boxShadow: "0 6px 16px rgba(0,0,0,0.45)",
            opacity: labelPop,
            transform: `scale(${0.82 + 0.18 * labelPop}) rotate(-3deg)`,
            zIndex: 6,
          }}
        >
          NONTON GRATIS!
        </div>

        {/* Efek tepuk tangan halus di dekat Budi & Emak */}
        <div
          style={{
            position: "absolute",
            left: 248,
            top: 752 + clapBob,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 22,
            color: "#FFD54F",
            textShadow: "0 2px 6px rgba(0,0,0,0.85)",
            opacity: labelPop,
            zIndex: 6,
          }}
        >
          PROK! PROK!
        </div>

        {/* Budi & Emak senang di pagar memegang jagung bakar */}
        <div style={{ ...charWrap(126, 248, 214), zIndex: 4 }}>
          <Stick costume="budi" pose="jump" frame={f} mouth="smile" />
        </div>
        <JagungBakar left={122} bottom={388 + Math.abs(Math.sin(f * 0.28)) * 22} rotate={-26} scale={0.9} frame={f} zIndex={5} />

        <div style={{ ...charWrap(312, 248, 218), zIndex: 4 }}>
          <Stick costume="emak" pose="stand" frame={f} mouth="smile" />
        </div>
        <JagungBakar left={452} bottom={350} rotate={20} scale={0.9} frame={f} zIndex={5} />
      </Cam24>

      <BigText opacity={pop * (1 - cardIn)}>
        PESTA TERMURAH,
        <br />
        PEMANDANGAN TERMAHAL!
      </BigText>
      <Badge24 />

      {/* Kartu akhir fade-in 50 frame terakhir */}
      <AbsoluteFill
        style={{
          background: "rgba(6,12,28,0.72)",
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
          SKETSA #24
        </div>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 50,
            color: "#fff",
            textAlign: "center",
            marginTop: 8,
            lineHeight: 1.15,
          }}
        >
          Malam Tahun Baru di Rumah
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
          Besok: Kursi Paling Enak
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- captions karaoke persis pola Fotografer ----------
type Part = { start: number; dur: number; speaker: string; phrases: { text: string; words: number }[] };

const PARTS: Part[] = [
  {
    start: STARTS[0],
    dur: AUDIO_FRAMES[0],
    speaker: "NARASI",
    phrases: [
      { text: "Malam tahun baru,", words: 3 },
      { text: "Budi rencana pesta besar!", words: 4 },
      { text: "Kembang api, bakar-bakaran,", words: 3 },
      { text: "musik kencang, pokoknya heboh!", words: 4 },
    ],
  },
  {
    start: STARTS[1],
    dur: AUDIO_FRAMES[1],
    speaker: "BUDI",
    phrases: [
      { text: "Mak, tahun ini kita pesta", words: 5 },
      { text: "paling meriah se-RT!", words: 3 },
      { text: "Aku sudah siapkan daftar belanjaannya!", words: 5 },
    ],
  },
  {
    start: STARTS[2],
    dur: AUDIO_FRAMES[2],
    speaker: "EMAK",
    phrases: [
      { text: "Daftar boleh panjang, Bud.", words: 4 },
      { text: "Dompetmu itu yang pendek.", words: 4 },
      { text: "Cek dulu saldonya.", words: 3 },
    ],
  },
  {
    start: STARTS[3],
    dur: AUDIO_FRAMES[3],
    speaker: "NARASI",
    phrases: [
      { text: "Saldo dicek.", words: 2 },
      { text: "Rencana langsung menyusut:", words: 3 },
      { text: "dari pesta besar,", words: 3 },
      { text: "jadi bakar jagung di teras rumah.", words: 6 },
    ],
  },
  {
    start: STARTS[4],
    dur: AUDIO_FRAMES[4],
    speaker: "BUDI",
    phrases: [
      { text: "Ya sudah, jagung bakar saja.", words: 5 },
      { text: "Tapi kembang apinya", words: 3 },
      { text: "tetap harus ada, Mak!", words: 4 },
    ],
  },
  {
    start: STARTS[5],
    dur: AUDIO_FRAMES[5],
    speaker: "EMAK",
    phrases: [
      { text: "Tenang.", words: 1 },
      { text: "Tetangga sebelah beli yang mahal.", words: 5 },
      { text: "Kita nonton gratis dari pagar.", words: 5 },
    ],
  },
  {
    start: STARTS[6],
    dur: AUDIO_FRAMES[6],
    speaker: "NARASI",
    phrases: [
      { text: "Tengah malam, kembang api tetangga", words: 5 },
      { text: "meledak indah.", words: 2 },
      { text: "Budi dan Emak tepuk tangan dari pagar,", words: 7 },
      { text: "jagung bakar di tangan.", words: 4 },
      { text: "Pesta termurah, pemandangan termahal!", words: 4 },
    ],
  },
];

const SPEAKER_STYLE: Record<string, { bg: string }> = {
  NARASI: { bg: "#5D4037" },
  BUDI: { bg: "#1976D2" },
  EMAK: { bg: "#C2185B" },
};

const GOLD = new Set([
  "baru,",
  "pesta",
  "besar!",
  "Kembang",
  "api,",
  "bakar-bakaran,",
  "heboh!",
  "meriah",
  "se-RT!",
  "daftar",
  "belanjaannya!",
  "panjang,",
  "Dompetmu",
  "pendek.",
  "saldonya.",
  "dicek.",
  "menyusut:",
  "besar,",
  "bakar",
  "jagung",
  "rumah.",
  "saja.",
  "kembang",
  "apinya",
  "ada,",
  "Tenang.",
  "Tetangga",
  "mahal.",
  "nonton",
  "gratis",
  "pagar.",
  "malam,",
  "indah.",
  "tepuk",
  "tangan",
  "pagar,",
  "termurah,",
  "termahal!",
]);

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  for (const part of PARTS) {
    const totalWords = part.phrases.reduce((a, p) => a + p.words, 0);
    let acc = 0;
    for (const ph of part.phrases) {
      const start = part.start + (acc / totalWords) * part.dur;
      acc += ph.words;
      const end = part.start + (acc / totalWords) * part.dur;
      if (frame >= start && frame < end) {
        const words = ph.text.split(" ");
        const spoken = Math.floor(((frame - start) / (end - start)) * words.length) + 1;
        const sp = SPEAKER_STYLE[part.speaker] ?? SPEAKER_STYLE.NARASI;
        return (
          <div
            style={{
              position: "absolute",
              left: 36,
              right: 36,
              bottom: 54,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              zIndex: 6,
            }}
          >
            <div
              style={{
                background: sp.bg,
                color: "#fff",
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 22,
                padding: "4px 16px",
                borderRadius: 999,
                border: "2px solid #fff",
                marginBottom: 8,
              }}
            >
              {part.speaker}
            </div>
            <div
              style={{
                background: "rgba(10,16,36,0.72)",
                borderRadius: 18,
                padding: "14px 22px",
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 33,
                lineHeight: 1.3,
                textAlign: "center",
                maxWidth: 640,
              }}
            >
              {words.map((w, wi) => (
                <span
                  key={wi}
                  style={{
                    color: wi < spoken ? (GOLD.has(w) ? "#FFD54F" : "#FFFFFF") : "rgba(255,255,255,0.42)",
                  }}
                >
                  {w}
                  {wi < words.length - 1 ? " " : ""}
                </span>
              ))}
            </div>
          </div>
        );
      }
    }
  }
  return null;
};

export const KomediTahunBaru: React.FC = () => (
  <AbsoluteFill style={{ background: "#071028" }}>
    <Sequence from={STARTS[0]} durationInFrames={DURS[0]}>
      <Scene1 />
    </Sequence>
    <Sequence from={STARTS[1]} durationInFrames={DURS[1]}>
      <Scene2 />
    </Sequence>
    <Sequence from={STARTS[2]} durationInFrames={DURS[2]}>
      <Scene3 />
    </Sequence>
    <Sequence from={STARTS[3]} durationInFrames={DURS[3]}>
      <Scene4 />
    </Sequence>
    <Sequence from={STARTS[4]} durationInFrames={DURS[4]}>
      <Scene5 />
    </Sequence>
    <Sequence from={STARTS[5]} durationInFrames={DURS[5]}>
      <Scene6 />
    </Sequence>
    <Sequence from={STARTS[6]} durationInFrames={DURS[6]}>
      <Scene7 />
    </Sequence>
    <Captions />
  </AbsoluteFill>
);
