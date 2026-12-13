import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Sketsa #23 "Budi Jadi Fotografer" — Page Budi & Emak, stickman_ai Jalur B
// 720x1280, 30fps, TOTAL 1278 frame (~42,6 dtk), render muted (audio dirakit di luar)
export const FOTOGRAFER_TOTAL = 1278;
const STARTS = [0, 232, 384, 530, 759, 916, 1076];
const DURS = [232, 152, 146, 229, 157, 160, 202];
const AUDIO_FRAMES = [208, 128, 122, 205, 133, 136, 178];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";

// Kamera #23: adegan dialog (2,3,5,6 => kind 1,2,4,5) DIAM total;
// adegan narasi (1,4,7 => kind 0,3,6) gerak pelan halus.
const Cam23: React.FC<{ frame: number; dur: number; kind: number; children: React.ReactNode }> = ({ frame, dur, kind, children }) => {
  const t = clamp01(frame / dur);
  let scale = 1.04;
  let tx = 0;
  let ty = 0;
  if (kind === 0) {
    scale = lerp(1.0, 1.08, t);
    ty = lerp(6, -6, t);
  } else if (kind === 3) {
    scale = 1.04;
    tx = lerp(-18, 18, t);
  } else if (kind === 6) {
    scale = lerp(1.08, 1.0, t);
    ty = lerp(-6, 4, t);
  }
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: -70, transform: `scale(${scale}) translate(${tx}px, ${ty}px)` }}>{children}</div>
    </AbsoluteFill>
  );
};

const fadeIO = (frame: number, dur: number, idx: number, last: number) => {
  let o = 1;
  if (idx > 0) o = Math.min(o, interpolate(frame, [0, 13], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  if (idx < last) o = Math.min(o, interpolate(frame, [dur - 13, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return o;
};

const flashAlpha = (frame: number, beats: number[], peak = 0.72) => {
  let a = 0;
  for (const b of beats) {
    if (frame >= b - 2 && frame <= b + 12) {
      const v =
        frame < b
          ? interpolate(frame, [b - 2, b], [0, peak], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
          : interpolate(frame, [b, b + 12], [peak, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      if (v > a) a = v;
    }
  }
  return a;
};

const charWrap = (left: number, bottom: number, width: number): React.CSSProperties => ({
  position: "absolute",
  left,
  bottom,
  width,
  height: width * (340 / 240),
});

const Badge23: React.FC = () => (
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
      boxShadow: "0 3px 10px rgba(0,0,0,0.35)",
      zIndex: 5,
    }}
  >
    Sketsa #23
  </div>
);

const BigText: React.FC<{ children: React.ReactNode; opacity: number; top?: number; size?: number }> = ({
  children,
  opacity,
  top = 108,
  size = 40,
}) => (
  <div style={{ position: "absolute", left: 24, right: 24, top, display: "flex", justifyContent: "center", opacity, zIndex: 5 }}>
    <span
      style={{
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: size,
        color: "#B71C1C",
        textShadow: "0 3px 0 rgba(255,255,255,0.92)",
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
      boxShadow: "0 4px 12px rgba(0,0,0,0.18)",
    }}
  >
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 26, color: titleColor, lineHeight: 1.18 }}>{title}</div>
    {body && <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 22, color: "#111", marginTop: 4, lineHeight: 1.22 }}>{body}</div>}
  </div>
);

const GARLAND_COLORS = ["#E53935", "#FFB300", "#1E88E5", "#43A047", "#EC407A", "#FB8C00", "#8E24AA", "#00ACC1", "#E53935", "#FFB300", "#43A047"];

// Latar ruang keluarga acara: dinding krem, banner/garland warna-warni, jendela,
// bingkai foto keluarga, sofa, meja kue/minuman, karpet, lantai konsisten bottom=272.
const RuangKeluarga: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#FFF8E7 0%,#F6E6C8 68%,#EBD4AF 100%)" }}>
    {/* Garland warna-warni di dinding atas */}
    <svg viewBox="0 0 860 120" style={{ position: "absolute", left: 0, top: 270, width: 860, height: 120, zIndex: 1 }}>
      <path d="M60,18 Q430,78 800,18" fill="none" stroke="#5D4037" strokeWidth={5} strokeLinecap="round" />
      {GARLAND_COLORS.map((c, i) => {
        const u = (i + 0.5) / GARLAND_COLORS.length;
        const x = 80 + u * 700;
        const y = 18 + 4 * 30 * u * (1 - u) * 1.9;
        return <polygon key={i} points={`${x - 22},${y} ${x + 22},${y} ${x},${y + 42}`} fill={c} stroke="#111" strokeWidth={3} strokeLinejoin="round" />;
      })}
    </svg>

    {/* Jendela kiri dengan tirai */}
    <div
      style={{
        position: "absolute",
        left: 112,
        top: 410,
        width: 176,
        height: 210,
        background: "linear-gradient(180deg,#B3E5FC 0%,#E1F5FE 100%)",
        border: "6px solid #6D4C41",
        borderRadius: 10,
        boxShadow: "inset 0 0 0 3px #111",
        zIndex: 1,
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 6, marginLeft: -3, background: "#6D4C41" }} />
      <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 6, marginTop: -3, background: "#6D4C41" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 32, height: 170, background: "#FFCC80", borderRight: "3px solid #111", borderRadius: "0 0 28px 0" }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: 32, height: 170, background: "#FFCC80", borderLeft: "3px solid #111", borderRadius: "0 0 0 28px" }} />
    </div>

    {/* Bingkai foto keluarga di dinding kanan */}
    <div
      style={{
        position: "absolute",
        left: 492,
        top: 424,
        width: 120,
        height: 136,
        background: "#FFF3E0",
        border: "7px solid #5D4037",
        borderRadius: 8,
        boxShadow: "0 3px 0 rgba(0,0,0,0.18)",
        zIndex: 1,
      }}
    >
      <svg viewBox="0 0 100 116" width="100%" height="100%">
        <rect x={0} y={0} width={100} height={116} fill="#FFF8E1" />
        <circle cx={34} cy={40} r={14} fill="#F06292" stroke="#111" strokeWidth={3} />
        <rect x={22} y={56} width={24} height={42} rx={8} fill="#F06292" stroke="#111" strokeWidth={3} />
        <circle cx={68} cy={44} r={13} fill="#2E7CD6" stroke="#111" strokeWidth={3} />
        <rect x={57} y={59} width={22} height={39} rx={8} fill="#2E7CD6" stroke="#111" strokeWidth={3} />
      </svg>
    </div>
    <div
      style={{
        position: "absolute",
        left: 632,
        top: 454,
        width: 102,
        height: 112,
        background: "#E8F5E9",
        border: "6px solid #795548",
        borderRadius: 8,
        boxShadow: "0 3px 0 rgba(0,0,0,0.18)",
        zIndex: 1,
      }}
    >
      <svg viewBox="0 0 90 96" width="100%" height="100%">
        <circle cx={45} cy={36} r={15} fill="#FFB300" stroke="#111" strokeWidth={3} />
        <path d="M22,86 Q45,52 68,86 Z" fill="#43A047" stroke="#111" strokeWidth={3} />
      </svg>
    </div>

    {/* Lantai ruang keluarga */}
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 272, background: "#D7B18A", zIndex: 0 }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 264, height: 12, background: "#A1887F", borderTop: "3px solid #5D4037", zIndex: 1 }} />
    {/* Garis ubin lantai tipis deterministik */}
    {[140, 280, 430, 580, 720].map((x) => (
      <div key={x} style={{ position: "absolute", left: x, bottom: 0, width: 2, height: 264, background: "rgba(93,64,55,0.18)", zIndex: 0 }} />
    ))}

    {/* Karpet merah-emas di lantai */}
    <div
      style={{
        position: "absolute",
        left: 165,
        bottom: 184,
        width: 530,
        height: 76,
        background: "#C62828",
        border: "4px solid #7F0000",
        borderRadius: 18,
        zIndex: 1,
      }}
    >
      <div style={{ position: "absolute", inset: 9, border: "3px dashed #FFD54F", borderRadius: 10 }} />
    </div>

    {/* Sofa ruang keluarga */}
    <div style={{ position: "absolute", left: 170, bottom: 264, width: 416, height: 180, zIndex: 2 }}>
      {/* Sandaran */}
      <div style={{ position: "absolute", left: 26, top: 0, width: 364, height: 108, background: "#3D8B7D", border: "4px solid #111", borderRadius: "24px 24px 10px 10px" }} />
      {/* Bantal sofa */}
      <div style={{ position: "absolute", left: 52, top: 34, width: 58, height: 52, background: "#FFD54F", border: "3px solid #111", borderRadius: 12, transform: "rotate(-8deg)" }} />
      <div style={{ position: "absolute", right: 52, top: 34, width: 58, height: 52, background: "#FF8A65", border: "3px solid #111", borderRadius: 12, transform: "rotate(8deg)" }} />
      {/* Dudukan */}
      <div style={{ position: "absolute", left: 22, top: 88, width: 372, height: 70, background: "#4DB6AC", border: "4px solid #111", borderRadius: 14 }} />
      {/* Sandaran tangan kiri & kanan */}
      <div style={{ position: "absolute", left: 0, top: 64, width: 38, height: 96, background: "#2E7D6F", border: "4px solid #111", borderRadius: 14 }} />
      <div style={{ position: "absolute", right: 0, top: 64, width: 38, height: 96, background: "#2E7D6F", border: "4px solid #111", borderRadius: 14 }} />
      {/* Kaki sofa menyentuh lantai */}
      <div style={{ position: "absolute", left: 28, bottom: -6, width: 18, height: 24, background: "#5D4037", border: "3px solid #111", borderRadius: 4 }} />
      <div style={{ position: "absolute", right: 28, bottom: -6, width: 18, height: 24, background: "#5D4037", border: "3px solid #111", borderRadius: 4 }} />
    </div>

    {/* Meja kue & minuman di kanan */}
    <div style={{ position: "absolute", left: 614, bottom: 260, width: 146, height: 128, zIndex: 2 }}>
      {/* Kue acara */}
      <div style={{ position: "absolute", left: 16, top: -32, width: 64, height: 34, background: "#FFF3E0", border: "3px solid #111", borderRadius: "10px 10px 4px 4px" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 12, background: "#F06292", borderBottom: "2px solid #111", borderRadius: "7px 7px 0 0" }} />
        <div style={{ position: "absolute", left: 26, top: -11, width: 10, height: 10, background: "#D32F2F", border: "2px solid #111", borderRadius: "50%" }} />
      </div>
      {/* Minuman */}
      <div style={{ position: "absolute", left: 90, top: -34, width: 22, height: 36, background: "#FFB74D", border: "3px solid #111", borderRadius: "4px 4px 6px 6px" }} />
      <div style={{ position: "absolute", left: 116, top: -28, width: 20, height: 30, background: "#F48FB1", border: "3px solid #111", borderRadius: "4px 4px 6px 6px" }} />
      {/* Papan meja */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 146, height: 26, background: "#8D6E63", border: "4px solid #111", borderRadius: 8 }} />
      {/* Kaki meja */}
      <div style={{ position: "absolute", left: 16, top: 24, width: 14, height: 104, background: "#6D4C41", border: "3px solid #111" }} />
      <div style={{ position: "absolute", right: 16, top: 24, width: 14, height: 104, background: "#6D4C41", border: "3px solid #111" }} />
    </div>
  </AbsoluteFill>
);

// Properti kunci: kamera besar di tangan Budi / di atas tripod
const KameraBesar: React.FC<{
  left: number;
  bottom: number;
  scale?: number;
  rotate?: number;
  flash?: number;
  timerLed?: number;
  zIndex?: number;
}> = ({ left, bottom, scale = 1, rotate = 0, flash = 0, timerLed = 0, zIndex = 5 }) => (
  <div
    style={{
      position: "absolute",
      left,
      bottom,
      width: 118,
      height: 82,
      transform: `scale(${scale}) rotate(${rotate}deg)`,
      transformOrigin: "center center",
      zIndex,
    }}
  >
    {/* Viewfinder / flash housing atas */}
    <div style={{ position: "absolute", left: 32, top: -18, width: 46, height: 22, background: "#263238", border: "4px solid #111", borderRadius: "10px 10px 0 0" }} />
    {/* Tombol shutter merah */}
    <div style={{ position: "absolute", right: 14, top: -12, width: 18, height: 12, background: "#E53935", border: "3px solid #111", borderRadius: 4 }} />
    {/* Badan kamera hitam */}
    <div style={{ position: "absolute", inset: 0, background: "#212121", border: "4px solid #111", borderRadius: 16, boxShadow: "0 4px 10px rgba(0,0,0,0.3)" }}>
      {/* Lensa lingkaran */}
      <div
        style={{
          position: "absolute",
          left: 31,
          top: 10,
          width: 56,
          height: 56,
          background: "#455A64",
          border: "4px solid #111",
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: 34, height: 34, background: "#26C6DA", border: "4px solid #111", borderRadius: "50%", position: "relative" }}>
          <div style={{ position: "absolute", left: 6, top: 5, width: 9, height: 9, background: "#fff", borderRadius: "50%" }} />
        </div>
      </div>
      {/* Lampu flash kotak */}
      <div
        style={{
          position: "absolute",
          left: 9,
          top: 10,
          width: 18,
          height: 14,
          background: flash > 0.1 ? "#FFFFFF" : "#FFF59D",
          border: "3px solid #111",
          borderRadius: 4,
          boxShadow: flash > 0.1 ? "0 0 24px 12px rgba(255,255,255,0.95)" : "none",
        }}
      />
      {/* Lampu timer merah (tripod) */}
      {timerLed > 0 && (
        <div
          style={{
            position: "absolute",
            right: 10,
            top: 12,
            width: 14,
            height: 14,
            background: "#FF1744",
            border: "2px solid #111",
            borderRadius: "50%",
            opacity: timerLed,
            boxShadow: `0 0 ${Math.round(14 * timerLed)}px rgba(255,23,68,0.95)`,
          }}
        />
      )}
    </div>
    {/* Kilatan bintang saat flash menyala */}
    {flash > 0.08 && (
      <svg viewBox="0 0 120 120" style={{ position: "absolute", left: -42, top: -46, width: 120, height: 120, opacity: clamp01(flash * 1.4), pointerEvents: "none" }}>
        <polygon
          points="60,4 72,44 114,42 80,66 94,108 60,82 26,108 40,66 6,42 48,44"
          fill="#FFFFFF"
          stroke="#FFD54F"
          strokeWidth={4}
        />
      </svg>
    )}
  </div>
);

const FlashOverlay: React.FC<{ alpha: number }> = ({ alpha }) =>
  alpha > 0.01 ? <AbsoluteFill style={{ background: "#FFFFFF", opacity: alpha, zIndex: 7, pointerEvents: "none" }} /> : null;

// Tripod untuk Adegan 7
const TripodKamera: React.FC<{ left: number; bottom: number; flash: number; timerLed: number }> = ({ left, bottom, flash, timerLed }) => (
  <div style={{ position: "absolute", left, bottom, width: 150, height: 270, zIndex: 5 }}>
    <svg viewBox="0 0 150 220" style={{ position: "absolute", left: 0, bottom: 0, width: 150, height: 220 }}>
      {/* Tiga kaki tripod menapak lantai */}
      <line x1={75} y1={28} x2={18} y2={212} stroke="#212121" strokeWidth={10} strokeLinecap="round" />
      <line x1={75} y1={28} x2={132} y2={212} stroke="#212121" strokeWidth={10} strokeLinecap="round" />
      <line x1={75} y1={28} x2={75} y2={206} stroke="#424242" strokeWidth={9} strokeLinecap="round" />
      {/* Dudukan kepala tripod */}
      <rect x={54} y={14} width={42} height={20} rx={6} fill="#37474F" stroke="#111" strokeWidth={4} />
    </svg>
    <KameraBesar left={16} bottom={200} scale={0.95} flash={flash} timerLed={timerLed} zIndex={6} />
  </div>
);

// Overlay mata tertutup (berkedip) yang sejajar persis dengan mata Stick (pose="stand")
const MataBerkedipOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const bob = Math.sin(frame * 0.05) * 1.5;
  return (
    <svg viewBox="0 0 240 340" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
      <g transform={`translate(0 ${bob})`}>
        <ellipse cx={100} cy={58} rx={10} ry={13} fill="#FFFFFF" />
        <ellipse cx={140} cy={58} rx={10} ry={13} fill="#D5DDE8" />
        <line x1={88} y1={59} x2={112} y2={59} stroke="#111" strokeWidth={6} strokeLinecap="round" />
        <line x1={128} y1={59} x2={152} y2={59} stroke="#111" strokeWidth={6} strokeLinecap="round" />
      </g>
    </svg>
  );
};

// 1 HOOK: Budi bangga pegang kamera besar di depan, Emak+keluarga berpose di sofa belakang
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[0];
  const pop = interpolate(f, [4, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fl = flashAlpha(f, [84, 162], 0.55);
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 0, 6) }}>
      <Cam23 frame={f} dur={dur} kind={0}>
        <RuangKeluarga />
        {/* Keluarga berpose di depan sofa */}
        <div style={{ ...charWrap(150, 248, 178), zIndex: 3 }}><Stick costume="bapak" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(256, 248, 192), zIndex: 3 }}><Stick costume="emak" pose="standHips" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(386, 248, 176), zIndex: 3 }}><Stick costume="teman-hijau" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(492, 248, 174), zIndex: 3 }}><Stick costume="teman-kuning" pose="stand" frame={f} mouth="smile" /></div>
        {/* Budi bangga di depan pegang kamera besar */}
        <div style={{ ...charWrap(526, 248, 224), zIndex: 4 }}><Stick costume="budi" pose="stand" frame={f} mouth="smile" /></div>
        <KameraBesar left={510} bottom={372} scale={1.12} rotate={-6} flash={fl} zIndex={5} />
        <FlashOverlay alpha={fl} />
      </Cam23>
      <BigText opacity={pop}>
        FOTOGRAFER RESMI:
        <br />
        BUDI!
      </BigText>
      <Badge23 />
    </AbsoluteFill>
  );
};

// 2 DIALOG Budi (kamera DIAM total): Budi mengarahkan, keluarga senyum kaku, hitungan 1-2-3 + flash
const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[1];
  const pop = interpolate(f, [8, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fl = flashAlpha(f, [106], 0.8);
  const countLabel = f < 46 ? "1" : f < 74 ? "2" : f < 104 ? "3" : "CEKREK!";
  const countBg = f < 104 ? "#1976D2" : "#D32F2F";
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 1, 6) }}>
      <Cam23 frame={f} dur={dur} kind={1}>
        <RuangKeluarga />
        {/* Keluarga senyum kaku berbaris di kanan */}
        <div style={{ ...charWrap(346, 248, 180), zIndex: 3 }}><Stick costume="bapak" pose="stand" frame={f} mouth="flat" /></div>
        <div style={{ ...charWrap(446, 248, 190), zIndex: 3 }}><Stick costume="emak" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(564, 248, 178), zIndex: 3 }}><Stick costume="teman-kuning" pose="stand" frame={f} mouth="flat" /></div>
        {/* Budi di kiri mengarahkan dengan kamera besar */}
        <div style={{ ...charWrap(108, 248, 225), zIndex: 4 }}><Stick costume="budi" pose="standHips" frame={f} mouth="smile" /></div>
        <KameraBesar left={236} bottom={386} scale={1.08} rotate={4} flash={fl} zIndex={5} />
        {/* Hitungan 1 - 2 - 3 - CEKREK! */}
        <div
          style={{
            position: "absolute",
            left: 510,
            top: 300,
            minWidth: 165,
            padding: "10px 24px",
            background: countBg,
            color: "#FFD54F",
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: f < 104 ? 64 : 38,
            textAlign: "center",
            borderRadius: 24,
            border: "5px solid #fff",
            boxShadow: "0 5px 14px rgba(0,0,0,0.3)",
            opacity: pop,
            zIndex: 6,
          }}
        >
          {countLabel}
        </div>
        <Bubble
          left={112}
          top={292}
          width={360}
          bg="#E3F2FD"
          border="#1565C0"
          titleColor="#1565C0"
          title="SATU, DUA, TIGA..."
          body="CEKREK!"
          opacity={pop}
        />
        <FlashOverlay alpha={fl} />
      </Cam23>
      <Badge23 />
    </AbsoluteFill>
  );
};

// 3 DIALOG Emak (kamera DIAM total): Emak kesal menunjuk lantai, Budi slump motret lantai + gambar lantai besar
const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[2];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fl = flashAlpha(f, [44, 96], 0.45);
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 2, 6) }}>
      <Cam23 frame={f} dur={dur} kind={2}>
        <RuangKeluarga />
        {/* Panel hasil foto besar: isinya lantai ubin cokelat */}
        <div
          style={{
            position: "absolute",
            left: 256,
            top: 332,
            width: 348,
            height: 258,
            background: "#FFF8E1",
            border: "6px solid #111",
            borderRadius: 18,
            padding: 12,
            boxShadow: "0 6px 16px rgba(0,0,0,0.28)",
            opacity: pop,
            zIndex: 5,
          }}
        >
          <div
            style={{
              width: "100%",
              height: 182,
              background: "#C69C6D",
              border: "4px solid #5D4037",
              borderRadius: 10,
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Pola ubin lantai besar */}
            <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gridTemplateRows: "1fr 1fr" }}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} style={{ border: "2px solid rgba(93,64,55,0.45)", background: i % 2 === 0 ? "#D7B18A" : "#C9A178" }} />
              ))}
            </div>
            <div
              style={{
                position: "absolute",
                left: 56,
                top: 64,
                background: "rgba(33,33,33,0.8)",
                color: "#FFD54F",
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 28,
                padding: "4px 16px",
                borderRadius: 10,
              }}
            >
              FOTO LANTAI
            </div>
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 22, color: "#B71C1C", textAlign: "center", marginTop: 8 }}>
            JEPRETAN BUDI #1 - #12
          </div>
        </div>

        {/* Panah merah dari Emak menunjuk ke lantai */}
        <svg viewBox="0 0 180 140" style={{ position: "absolute", left: 292, bottom: 320, width: 180, height: 140, opacity: pop, zIndex: 5 }}>
          <path d="M18,22 Q86,44 134,110" fill="none" stroke="#D32F2F" strokeWidth={10} strokeLinecap="round" />
          <polygon points="146,124 114,112 138,90" fill="#D32F2F" />
        </svg>

        {/* Emak kesal di kiri */}
        <div style={{ ...charWrap(112, 248, 228), zIndex: 4 }}><Stick costume="emak" pose="standHips" frame={f} mouth="worried" /></div>
        {/* Budi jongkok/slump memotret lantai di kanan */}
        <div style={{ ...charWrap(486, 248, 222), zIndex: 4 }}><Stick costume="budi" pose="slump" frame={f} mouth="flat" /></div>
        {/* Kamera besar miring ke bawah menyorot lantai */}
        <KameraBesar left={438} bottom={312} scale={1.0} rotate={46} flash={fl} zIndex={5} />
        <FlashOverlay alpha={fl} />
      </Cam23>
      <BigText opacity={pop}>
        YANG DIFOTO:
        <br />
        LANTAI?!
      </BigText>
      <Badge23 />
    </AbsoluteFill>
  );
};

// 4 NARASI (boleh gerak pelan): Budi keliling ruangan gaya pro, flash berkali-kali, penghitung foto naik sampai 200
const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[3];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fl = flashAlpha(f, [22, 54, 86, 118, 150, 184], 0.62);
  const photoCount = Math.min(200, Math.max(1, Math.floor(interpolate(f, [6, dur - 28], [1, 200], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))));
  const sweep = Math.sin((f / dur) * Math.PI * 3.1);
  const budiX = 330 + sweep * 190;
  const budiLean = Math.cos((f / dur) * Math.PI * 3.1) * 9;
  const camOffsetX = budiLean >= 0 ? 112 : -18;
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 3, 6) }}>
      <Cam23 frame={f} dur={dur} kind={3}>
        <RuangKeluarga />
        {/* Keluarga berpose di belakang */}
        <div style={{ ...charWrap(168, 248, 176), zIndex: 3 }}><Stick costume="bapak" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(280, 248, 188), zIndex: 3 }}><Stick costume="emak" pose="standHips" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(406, 248, 176), zIndex: 3 }}><Stick costume="teman-hijau" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(520, 248, 174), zIndex: 3 }}><Stick costume="teman-kuning" pose="stand" frame={f} mouth="smile" /></div>

        {/* Penghitung foto deterministik 1 -> 200 */}
        <div
          style={{
            position: "absolute",
            left: 248,
            top: 336,
            width: 364,
            background: "#212121",
            border: "5px solid #FFD54F",
            borderRadius: 22,
            padding: "14px 22px",
            boxShadow: "0 6px 16px rgba(0,0,0,0.35)",
            opacity: pop,
            zIndex: 6,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 26, color: "#FFD54F" }}>JUMLAH FOTO</span>
            <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 54, color: "#FFFFFF", lineHeight: 1 }}>
              {photoCount}
              <span style={{ fontSize: 26, color: "#BDBDBD" }}>/200</span>
            </span>
          </div>
          <div style={{ marginTop: 10, height: 14, background: "#424242", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ width: `${(photoCount / 200) * 100}%`, height: "100%", background: "#E53935" }} />
          </div>
        </div>

        {/* Budi keliling ruangan gaya profesional */}
        <div style={{ ...charWrap(budiX, 248, 218), zIndex: 4 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="smile" lean={budiLean} />
        </div>
        <KameraBesar left={budiX + camOffsetX} bottom={376} scale={1.06} rotate={budiLean * 1.4} flash={fl} zIndex={5} />
        <FlashOverlay alpha={fl} />
      </Cam23>
      <BigText opacity={pop}>
        200 FOTO
        <br />
        DALAM SEKEJAP!
      </BigText>
      <Badge23 />
    </AbsoluteFill>
  );
};

// 5 DIALOG Budi (kamera DIAM total): Budi lihat galeri layar besar isi lantai & langit-langit
const GALLERY_TILES: { kind: "lantai" | "langit"; label: string }[] = [
  { kind: "langit", label: "LANGIT-LANGIT" },
  { kind: "lantai", label: "LANTAI" },
  { kind: "langit", label: "LANGIT-LANGIT" },
  { kind: "langit", label: "LANGIT-LANGIT" },
  { kind: "lantai", label: "LANTAI" },
  { kind: "langit", label: "LANGIT-LANGIT" },
];

const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[4];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 4, 6) }}>
      <Cam23 frame={f} dur={dur} kind={4}>
        <RuangKeluarga />
        {/* Bubble Budi di atas kiri */}
        <Bubble
          left={112}
          top={238}
          width={410}
          bg="#E3F2FD"
          border="#1565C0"
          titleColor="#1565C0"
          title="KOK LANGIT-LANGIT SEMUA?!"
          body="Lantai lagi... plafon lagi..."
          opacity={pop}
        />

        {/* Layar kamera/HP besar menampilkan galeri thumbnail */}
        <div
          style={{
            position: "absolute",
            left: 350,
            top: 386,
            width: 392,
            height: 454,
            background: "#212121",
            border: "6px solid #111",
            borderRadius: 28,
            padding: "16px 16px 22px 16px",
            boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
            opacity: pop,
            zIndex: 5,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 22, color: "#FFD54F" }}>GALERI BUDI</span>
            <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 18, color: "#B0BEC5" }}>200 FOTO</span>
          </div>
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr 1fr", gap: 10 }}>
            {GALLERY_TILES.map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: item.kind === "lantai" ? "#C99E72" : "#F5F5F5",
                  border: "3px solid #424242",
                  borderRadius: 10,
                  position: "relative",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 8,
                  overflow: "hidden",
                }}
              >
                {item.kind === "lantai" ? (
                  <>
                    <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, background: "rgba(93,64,55,0.4)" }} />
                    <div style={{ position: "absolute", top: "48%", left: 0, right: 0, height: 2, background: "rgba(93,64,55,0.4)" }} />
                  </>
                ) : (
                  <div
                    style={{
                      position: "absolute",
                      top: 14,
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "#FFF59D",
                      border: "3px solid #BDBDBD",
                    }}
                  />
                )}
                <span
                  style={{
                    position: "relative",
                    zIndex: 1,
                    background: item.kind === "lantai" ? "#5D4037" : "#37474F",
                    color: "#FFFFFF",
                    fontFamily: FONT,
                    fontWeight: 800,
                    fontSize: 15,
                    padding: "2px 8px",
                    borderRadius: 6,
                  }}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Budi worried melihat layar */}
        <div style={{ ...charWrap(112, 248, 226), zIndex: 4 }}><Stick costume="budi" pose="phone" frame={f} mouth="worried" /></div>
      </Cam23>
      <Badge23 />
    </AbsoluteFill>
  );
};

// 6 DIALOG Emak (kamera DIAM total): Galeri 10 foto jelas semua berkedip, Emak standHips kesal, Budi slump
const BLINK_PORTRAITS = [
  { bg: "#FFEBEE", shirt: "#F06292", extra: "emak" },
  { bg: "#E3F2FD", shirt: "#795548", extra: "bapak" },
  { bg: "#E8F5E9", shirt: "#43A047", extra: "none" },
  { bg: "#FFFDE7", shirt: "#F9A825", extra: "none" },
  { bg: "#F3E5F5", shirt: "#F06292", extra: "emak" },
  { bg: "#E0F7FA", shirt: "#795548", extra: "bapak" },
  { bg: "#FFF3E0", shirt: "#43A047", extra: "none" },
  { bg: "#FCE4EC", shirt: "#F9A825", extra: "none" },
  { bg: "#E8EAF6", shirt: "#F06292", extra: "emak" },
  { bg: "#EFEBE9", shirt: "#795548", extra: "bapak" },
];

const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[5];
  const pop = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 5, 6) }}>
      <Cam23 frame={f} dur={dur} kind={5}>
        <RuangKeluarga />
        {/* Panel galeri 10 foto jelas, semua wajah berkedip (mata garis) */}
        <div
          style={{
            position: "absolute",
            left: 118,
            top: 326,
            width: 624,
            background: "#FFFFFF",
            border: "5px solid #111",
            borderRadius: 22,
            padding: "12px 14px 14px 14px",
            boxShadow: "0 8px 20px rgba(0,0,0,0.28)",
            opacity: pop,
            zIndex: 5,
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 22, color: "#C2185B", textAlign: "center", marginBottom: 8 }}>
            10 FOTO JELAS — SEMUA MATA TERTUTUP!
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8 }}>
            {BLINK_PORTRAITS.map((p, i) => (
              <div
                key={i}
                style={{
                  background: p.bg,
                  border: "3px solid #111",
                  borderRadius: 10,
                  height: 116,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg viewBox="0 0 100 104" width="100%" height="100%">
                  {/* Bahu/baju */}
                  <path d="M18,104 Q50,74 82,104 Z" fill={p.shirt} stroke="#111" strokeWidth={4} />
                  {/* Rol pink Emak */}
                  {p.extra === "emak" && (
                    <>
                      <circle cx={34} cy={18} r={9} fill="#F48FB1" stroke="#111" strokeWidth={3} />
                      <circle cx={50} cy={14} r={9} fill="#F48FB1" stroke="#111" strokeWidth={3} />
                      <circle cx={66} cy={18} r={9} fill="#F48FB1" stroke="#111" strokeWidth={3} />
                    </>
                  )}
                  {/* Wajah lingkaran */}
                  <circle cx={50} cy={48} r={26} fill="#FFFFFF" stroke="#111" strokeWidth={4} />
                  {/* Mata garis (berkedip) */}
                  <line x1={34} y1={45} x2={45} y2={45} stroke="#111" strokeWidth={4} strokeLinecap="round" />
                  <line x1={55} y1={45} x2={66} y2={45} stroke="#111" strokeWidth={4} strokeLinecap="round" />
                  {/* Kumis Bapak */}
                  {p.extra === "bapak" && <path d="M38,56 Q44,52 50,56 Q56,52 62,56" fill="none" stroke="#111" strokeWidth={4} strokeLinecap="round" />}
                  {/* Senyum */}
                  <path d="M40,60 Q50,68 60,60" fill="none" stroke="#111" strokeWidth={3.5} strokeLinecap="round" />
                </svg>
              </div>
            ))}
          </div>
        </div>

        {/* Emak standHips kesal di kiri, Budi slump di kanan */}
        <div style={{ ...charWrap(138, 248, 224), zIndex: 4 }}><Stick costume="emak" pose="standHips" frame={f} mouth="worried" /></div>
        <div style={{ ...charWrap(486, 248, 218), zIndex: 4 }}><Stick costume="budi" pose="slump" frame={f} mouth="worried" /></div>
      </Cam23>
      <BigText opacity={pop}>
        10 FOTO JELAS...
        <br />
        SEMUA BERKEDIP!
      </BigText>
      <Badge23 />
    </AbsoluteFill>
  );
};

// 7 NARASI penutup: tripod timer berkedip merah, Budi lari masuk frame, flash,
// semua senyum kecuali Budi berkedip + kartu akhir fade-in 50 frame terakhir.
const Scene7: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[6];
  const flashFrame = 84;
  const fl = flashAlpha(f, [flashFrame], 0.85);
  const timerLed = f < flashFrame ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(f * 0.52)) : 0;
  const budiRunT = clamp01((f - 6) / 56);
  const budiX = lerp(164, 344, budiRunT);
  const isRunning = f >= 6 && f < 62;
  const budiBlink = f >= flashFrame;
  const labelPop = interpolate(f, [flashFrame + 4, flashFrame + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cardIn = interpolate(f, [dur - 50, dur - 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 6, 6) }}>
      <Cam23 frame={f} dur={dur} kind={6}>
        <RuangKeluarga />
        {/* Tripod dengan lampu timer berkedip merah */}
        <TripodKamera left={108} bottom={248} flash={fl} timerLed={timerLed} />
        {f < flashFrame && (
          <div
            style={{
              position: "absolute",
              left: 118,
              bottom: 534,
              background: "#D32F2F",
              color: "#FFD54F",
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 22,
              padding: "4px 14px",
              borderRadius: 12,
              border: "3px solid #fff",
              zIndex: 6,
            }}
          >
            TIMER...
          </div>
        )}

        {/* Keluarga + Emak sudah berpose senyum rapi */}
        <div style={{ ...charWrap(256, 248, 174), zIndex: 3 }}><Stick costume="bapak" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(434, 248, 188), zIndex: 3 }}><Stick costume="emak" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(538, 248, 174), zIndex: 3 }}><Stick costume="teman-hijau" pose="stand" frame={f} mouth="smile" /></div>
        <div style={{ ...charWrap(616, 248, 168), zIndex: 3 }}><Stick costume="teman-kuning" pose="stand" frame={f} mouth="smile" /></div>

        {/* Budi lari masuk frame lalu berkedip sendirian saat flash */}
        <div style={{ ...charWrap(budiX, 248, 196), zIndex: 4 }}>
          <Stick costume="budi" pose={isRunning ? "jump" : "stand"} frame={f} mouth="smile" lean={isRunning ? 8 : 0} />
          {budiBlink && <MataBerkedipOverlay frame={f} />}
        </div>

        {/* Label tegas BUDI BERKEDIP menunjuk Budi setelah flash */}
        {budiBlink && (
          <div
            style={{
              position: "absolute",
              left: 318,
              top: 760,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              opacity: labelPop,
              zIndex: 6,
            }}
          >
            <div
              style={{
                background: "#D32F2F",
                color: "#FFD54F",
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 28,
                padding: "6px 18px",
                borderRadius: 14,
                border: "4px solid #fff",
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
              }}
            >
              BUDI BERKEDIP!
            </div>
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: "14px solid transparent",
                borderRight: "14px solid transparent",
                borderTop: "18px solid #fff",
                marginTop: -2,
              }}
            />
          </div>
        )}

        <FlashOverlay alpha={fl} />
      </Cam23>
      <Badge23 />
      {/* Kartu akhir fade-in 50 frame terakhir */}
      <AbsoluteFill
        style={{
          background: "rgba(0,0,0,0.58)",
          opacity: cardIn,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 36px",
          zIndex: 8,
        }}
      >
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, color: "#FFD54F", letterSpacing: 3 }}>SKETSA #23</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 50, color: "#fff", textAlign: "center", marginTop: 8, lineHeight: 1.15 }}>
          Budi Jadi Fotografer
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 28, color: "#FFD54F", marginTop: 26, textAlign: "center", lineHeight: 1.25 }}>
          Besok: Malam Tahun Baru di Rumah
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

type Part = { start: number; dur: number; speaker: string; phrases: { text: string; words: number }[] };
const PARTS: Part[] = [
  {
    start: STARTS[0],
    dur: AUDIO_FRAMES[0],
    speaker: "NARASI",
    phrases: [
      { text: "Acara keluarga dimulai,", words: 3 },
      { text: "dan Budi ditunjuk jadi fotografer resmi.", words: 6 },
      { text: "Dua ratus foto? Gampang, katanya!", words: 5 },
    ],
  },
  {
    start: STARTS[1],
    dur: AUDIO_FRAMES[1],
    speaker: "BUDI",
    phrases: [
      { text: "Tenang, semua!", words: 2 },
      { text: "Senyum... satu, dua, tiga!", words: 4 },
      { text: "Cekrek!", words: 1 },
    ],
  },
  {
    start: STARTS[2],
    dur: AUDIO_FRAMES[2],
    speaker: "EMAK",
    phrases: [
      { text: "Bud, jangan motret lantai terus!", words: 5 },
      { text: "Emak sudah dandan dari subuh!", words: 5 },
    ],
  },
  {
    start: STARTS[3],
    dur: AUDIO_FRAMES[3],
    speaker: "NARASI",
    phrases: [
      { text: "Budi semangat keliling ruangan.", words: 4 },
      { text: "Cekrek di sini, cekrek di sana,", words: 6 },
      { text: "gayanya sudah seperti profesional.", words: 4 },
    ],
  },
  {
    start: STARTS[4],
    dur: AUDIO_FRAMES[4],
    speaker: "BUDI",
    phrases: [
      { text: "Hasilnya pasti bagus.", words: 3 },
      { text: "Lihat nih...", words: 2 },
      { text: "eh, kok langit-langit semua?", words: 4 },
    ],
  },
  {
    start: STARTS[5],
    dur: AUDIO_FRAMES[5],
    speaker: "EMAK",
    phrases: [
      { text: "Dua ratus foto, yang jelas cuma sepuluh.", words: 7 },
      { text: "Itu pun semua orang lagi berkedip!", words: 6 },
    ],
  },
  {
    start: STARTS[6],
    dur: AUDIO_FRAMES[6],
    speaker: "NARASI",
    phrases: [
      { text: "Akhirnya foto keluarga pakai timer.", words: 5 },
      { text: "Budi ikut masuk frame...", words: 4 },
      { text: "dan tetap berkedip sendirian!", words: 4 },
    ],
  },
];

const SPEAKER_STYLE: Record<string, { bg: string }> = {
  NARASI: { bg: "#5D4037" },
  BUDI: { bg: "#1976D2" },
  EMAK: { bg: "#C2185B" },
};

const GOLD = new Set([
  "dimulai,",
  "resmi.",
  "Gampang,",
  "katanya!",
  "semua!",
  "tiga!",
  "Cekrek!",
  "lantai",
  "terus!",
  "subuh!",
  "ruangan.",
  "sini,",
  "sana,",
  "profesional.",
  "bagus.",
  "nih...",
  "langit-langit",
  "semua?",
  "sepuluh.",
  "berkedip!",
  "timer.",
  "frame...",
  "berkedip",
  "sendirian!",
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
          <div style={{ position: "absolute", left: 36, right: 36, bottom: 54, display: "flex", flexDirection: "column", alignItems: "center", zIndex: 6 }}>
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
                background: "rgba(20,14,6,0.55)",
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
                <span key={wi} style={{ color: wi < spoken ? (GOLD.has(w) ? "#FFD54F" : "#FFFFFF") : "rgba(255,255,255,0.42)" }}>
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

export const KomediFotografer: React.FC = () => (
  <AbsoluteFill style={{ background: "#1a1409" }}>
    <Sequence from={STARTS[0]} durationInFrames={DURS[0]}><Scene1 /></Sequence>
    <Sequence from={STARTS[1]} durationInFrames={DURS[1]}><Scene2 /></Sequence>
    <Sequence from={STARTS[2]} durationInFrames={DURS[2]}><Scene3 /></Sequence>
    <Sequence from={STARTS[3]} durationInFrames={DURS[3]}><Scene4 /></Sequence>
    <Sequence from={STARTS[4]} durationInFrames={DURS[4]}><Scene5 /></Sequence>
    <Sequence from={STARTS[5]} durationInFrames={DURS[5]}><Scene6 /></Sequence>
    <Sequence from={STARTS[6]} durationInFrames={DURS[6]}><Scene7 /></Sequence>
    <Captions />
  </AbsoluteFill>
);
