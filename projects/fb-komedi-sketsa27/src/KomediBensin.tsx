import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Sketsa #27 "Antre Bensin" — Page Budi & Emak, stickman_ai Jalur B
// 720x1280, 30fps, TOTAL 1434 frame (~47,8 dtk), render muted (audio dirakit di luar)
export const BENSIN_TOTAL = 1434;
const STARTS = [0, 230, 385, 532, 770, 936, 1066];
const DURS = [230, 155, 147, 238, 166, 130, 368];
const AUDIO_FRAMES = [206, 131, 123, 214, 142, 106, 314];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";

// KAMERA TERKUNCI:
// Adegan dialog (1, 2, 4, 5) DIAM TOTAL tanpa gerak kamera (scale=1.02, tx=0, ty=0).
// Adegan narasi (0, 3, 6) gerak pelan halus saja.
const Cam27: React.FC<{ frame: number; dur: number; kind: number; children: React.ReactNode }> = ({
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

const Badge27: React.FC = () => (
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
    Sketsa #27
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

// ---------- LATAR SPBU ----------
const SPBU: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#8ED8FF 0%,#CDEFFF 42%,#FFF3D4 72%,#FFE0B2 100%)" }}>
    <svg viewBox="0 0 720 1280" width="100%" height="100%" preserveAspectRatio="none" style={{ position: "absolute", inset: 0 }}>
      <circle cx={624} cy={150} r={52} fill="#FFD54F" stroke="#F9A825" strokeWidth={6} />
      <ellipse cx={140} cy={150} rx={92} ry={30} fill="#FFFFFF" opacity={0.9} />
      <ellipse cx={420} cy={110} rx={76} ry={24} fill="#FFFFFF" opacity={0.85} />
      {/* kanopi SPBU */}
      <rect x={40} y={330} width={640} height={54} rx={16} fill="#D32F2F" stroke="#111" strokeWidth={5} />
      <rect x={40} y={384} width={640} height={22} fill="#FFFFFF" stroke="#111" strokeWidth={4} />
      <text x={360} y={372} textAnchor="middle" fontFamily="'Baloo 2','Trebuchet MS',sans-serif" fontWeight={800} fontSize={40} fill="#FFFFFF">SPBU</text>
      <rect x={96} y={406} width={26} height={470} fill="#ECEFF1" stroke="#111" strokeWidth={4} />
      <rect x={598} y={406} width={26} height={470} fill="#ECEFF1" stroke="#111" strokeWidth={4} />
      {/* lantai + jalan */}
      <rect x={0} y={876} width={720} height={404} fill="#B0BEC5" />
      <rect x={0} y={1006} width={720} height={274} fill="#546E7A" />
      {[30, 190, 350, 510].map((x) => (
        <rect key={x} x={x + ((frame * 2) % 160)} y={1128} width={92} height={16} rx={8} fill="#FFD54F" />
      ))}
      <rect x={0} y={876} width={720} height={14} fill="#37474F" />
    </svg>
  </AbsoluteFill>
);

const Pompa: React.FC<{ left: number; bottom: number; scale?: number; zIndex?: number }> = ({ left, bottom, scale = 1, zIndex = 3 }) => (
  <div style={{ position: "absolute", left, bottom, width: 150 * scale, height: 300 * scale, zIndex }}>
    <svg viewBox="0 0 150 300" width="100%" height="100%">
      <rect x={18} y={20} width={104} height={262} rx={16} fill="#FFFFFF" stroke="#111" strokeWidth={5} />
      <rect x={18} y={20} width={104} height={58} rx={16} fill="#D32F2F" stroke="#111" strokeWidth={5} />
      <text x={70} y={60} textAnchor="middle" fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={26} fill="#fff">BENSIN</text>
      <rect x={36} y={96} width={68} height={54} rx={8} fill="#263238" stroke="#111" strokeWidth={4} />
      <text x={70} y={132} textAnchor="middle" fontFamily="monospace" fontWeight={800} fontSize={24} fill="#69F0AE">40:00</text>
      <circle cx={70} cy={196} r={30} fill="#FFF8E1" stroke="#111" strokeWidth={5} />
      <text x={48} y={190} fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={20} fill="#D32F2F">E</text>
      <text x={84} y={190} fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={20} fill="#2E7D32">F</text>
      <line x1={70} y1={196} x2={92} y2={178} stroke="#D32F2F" strokeWidth={6} strokeLinecap="round" />
      <path d="M122,110 Q146,170 128,240" fill="none" stroke="#111" strokeWidth={9} strokeLinecap="round" />
      <rect x={112} y={88} width={26} height={44} rx={8} fill="#37474F" stroke="#111" strokeWidth={4} />
    </svg>
  </div>
);

const Motor: React.FC<{ left: number; bottom: number; width?: number; color?: string; zIndex?: number }> = ({ left, bottom, width = 330, color = "#2E7CD6", zIndex = 3 }) => (
  <div style={{ position: "absolute", left, bottom, width, height: width * 0.52, zIndex }}>
    <svg viewBox="0 0 340 178" width="100%" height="100%">
      <ellipse cx={170} cy={166} rx={150} ry={10} fill="rgba(0,0,0,0.22)" />
      <circle cx={66} cy={132} r={40} fill="#263238" stroke="#111" strokeWidth={6} />
      <circle cx={66} cy={132} r={17} fill="#CFD8DC" stroke="#111" strokeWidth={4} />
      <circle cx={282} cy={132} r={40} fill="#263238" stroke="#111" strokeWidth={6} />
      <circle cx={282} cy={132} r={17} fill="#CFD8DC" stroke="#111" strokeWidth={4} />
      <path d="M66,132 L140,78 L216,78 L282,132 L226,132 L196,98 L118,98 L92,132 Z" fill={color} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
      <rect x={104} y={62} width={112} height={24} rx={12} fill="#263238" stroke="#111" strokeWidth={5} />
      <path d="M238,80 L272,34 L300,40" fill="none" stroke="#111" strokeWidth={9} strokeLinecap="round" />
      <circle cx={302} cy={42} r={11} fill="#FFF59D" stroke="#111" strokeWidth={4} />
      <path d="M52,96 Q30,112 40,132" fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" />
    </svg>
  </div>
);

const Papan: React.FC<{ left: number; bottom: number; text: string; sub?: string; bg?: string; zIndex?: number }> = ({ left, bottom, text, sub, bg = "#D32F2F", zIndex = 6 }) => (
  <div style={{ position: "absolute", left, bottom, background: bg, border: "5px solid #fff", borderRadius: 18, padding: "10px 20px", boxShadow: "0 6px 16px rgba(0,0,0,0.35)", zIndex, textAlign: "center" }}>
    <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 34, color: "#fff", lineHeight: 1.1 }}>{text}</div>
    {sub && <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 24, color: "#FFD54F", lineHeight: 1.1 }}>{sub}</div>}
  </div>
);

const Botol: React.FC<{ left: number; bottom: number; width?: number; zIndex?: number }> = ({ left, bottom, width = 64, zIndex = 6 }) => (
  <div style={{ position: "absolute", left, bottom, width, height: width * 2.1, zIndex }}>
    <svg viewBox="0 0 64 134" width="100%" height="100%">
      <rect x={24} y={2} width={16} height={16} rx={4} fill="#1976D2" stroke="#111" strokeWidth={4} />
      <path d="M24,18 L40,18 L48,44 L48,122 Q48,132 38,132 L26,132 Q16,132 16,122 L16,44 Z" fill="#B3E5FC" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
      <rect x={16} y={66} width={32} height={34} fill="#FFFFFF" stroke="#111" strokeWidth={3} />
      <text x={32} y={90} textAnchor="middle" fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={15} fill="#1976D2">AIR</text>
    </svg>
  </div>
);

const JarumF: React.FC<{ left: number; bottom: number; frame: number; zIndex?: number }> = ({ left, bottom, frame, zIndex = 6 }) => {
  const pop = interpolate(frame, [10, 30], [0.7, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left, bottom, width: 250, height: 250, zIndex, transform: `scale(${pop})` }}>
      <svg viewBox="0 0 250 250" width="100%" height="100%">
        <circle cx={125} cy={125} r={112} fill="#FFF8E1" stroke="#111" strokeWidth={8} />
        <path d="M45,165 A92,92 0 0 1 205,165" fill="none" stroke="#CFD8DC" strokeWidth={16} />
        <path d="M150,52 A92,92 0 0 1 205,165" fill="none" stroke="#43A047" strokeWidth={16} />
        <text x={38} y={205} fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={44} fill="#D32F2F">E</text>
        <text x={192} y={205} fontFamily="'Baloo 2',sans-serif" fontWeight={800} fontSize={44} fill="#2E7D32">F</text>
        <line x1={125} y1={140} x2={196} y2={82} stroke="#D32F2F" strokeWidth={11} strokeLinecap="round" />
        <circle cx={125} cy={140} r={15} fill="#263238" stroke="#111" strokeWidth={4} />
      </svg>
    </div>
  );
};

// ---------- 7 ADEGAN ----------
const Scene0: React.FC = () => {
  const f = useCurrentFrame();
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[0]);
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 0) }}>
      <Cam27 frame={f} dur={DURS[0]} kind={0}>
        <SPBU frame={f} />
        <Pompa left={470} bottom={300} scale={0.95} />
        <Motor left={-30} bottom={330} width={250} color="#F9A825" zIndex={3} />
        <Motor left={150} bottom={286} width={300} color="#43A047" zIndex={3} />
        <Motor left={300} bottom={232} width={360} color="#2E7CD6" zIndex={4} />
        <div style={{ ...charWrap(390, 330, 210), zIndex: 5 }}>
          <Stick costume="budi" pose="ride" frame={f} mouth="worried" lean={4} />
        </div>
        <Papan left={78} bottom={700} text="HARGA MAU NAIK!" sub="ANTRE 40 MENIT" />
      </Cam27>
      <BigHookText opacity={textOp} size={42}>Harga bensin MAU NAIK!<br />Antreannya mengular!</BigHookText>
      <Badge27 />
    </AbsoluteFill>
  );
};

const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[1]);
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 1) }}>
      <Cam27 frame={f} dur={DURS[1]} kind={1}>
        <SPBU frame={f} />
        <Pompa left={520} bottom={300} />
        <Motor left={120} bottom={238} width={380} zIndex={4} />
        <div style={{ ...charWrap(215, 345, 225), zIndex: 5 }}>
          <Stick costume="budi" pose="ride" frame={f} mouth="smile" lean={5} />
        </div>
        <div style={{ ...charWrap(478, 238, 205), zIndex: 5 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" lean={-4} />
        </div>
        <Papan left={86} bottom={690} text="40 MENIT" sub="SANGGUP!" bg="#1976D2" />
      </Cam27>
      <BigHookText opacity={textOp} speaker="BUDI" size={42}>40 menit pun<br />Budi sanggupi!</BigHookText>
      <Badge27 />
    </AbsoluteFill>
  );
};

const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[2]);
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 2) }}>
      <Cam27 frame={f} dur={DURS[2]} kind={2}>
        <SPBU frame={f} />
        <Pompa left={36} bottom={300} />
        <Motor left={230} bottom={238} width={380} zIndex={4} />
        <div style={{ ...charWrap(325, 345, 225), zIndex: 5 }}>
          <Stick costume="budi" pose="ride" frame={f} mouth="smile" lean={3} />
        </div>
        <div style={{ ...charWrap(60, 238, 215), zIndex: 5 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="worried" lean={5} />
        </div>
        <Papan left={400} bottom={690} text="KEMARIN BARU DIISI!" bg="#C2185B" />
      </Cam27>
      <BigHookText opacity={textOp} speaker="EMAK" size={42}>Tangkinya kemarin<br />baru diisi, Bud!</BigHookText>
      <Badge27 />
    </AbsoluteFill>
  );
};

const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[3]);
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 3) }}>
      <Cam27 frame={f} dur={DURS[3]} kind={3}>
        <SPBU frame={f} />
        <Pompa left={60} bottom={290} scale={1.15} />
        <Motor left={250} bottom={232} width={380} zIndex={4} />
        <div style={{ ...charWrap(345, 340, 225), zIndex: 5 }}>
          <Stick costume="budi" pose="ride" frame={f} mouth="worried" lean={-4} />
        </div>
        <div style={{ ...charWrap(150, 238, 200), zIndex: 5 }}>
          <Stick costume="ojol" pose="stand" frame={f} mouth="flat" lean={4} />
        </div>
        <JarumF left={352} bottom={640} frame={f} />
        <Papan left={92} bottom={700} text="40 MENIT KEMUDIAN..." bg="#37474F" />
      </Cam27>
      <BigHookText opacity={textOp} size={44}>Jarumnya...<br />MENTOK DI F!</BigHookText>
      <Badge27 />
    </AbsoluteFill>
  );
};

const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[4]);
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 4) }}>
      <Cam27 frame={f} dur={DURS[4]} kind={4}>
        <SPBU frame={f} />
        <Pompa left={500} bottom={300} />
        <Motor left={60} bottom={232} width={340} zIndex={3} />
        <div style={{ ...charWrap(120, 238, 220), zIndex: 5 }}>
          <Stick costume="budi" pose="slump" frame={f} mouth="worried" lean={-6} />
        </div>
        <div style={{ ...charWrap(400, 238, 205), zIndex: 5 }}>
          <Stick costume="ojol" pose="stand" frame={f} mouth="smile" lean={-4} />
        </div>
        <Botol left={372} bottom={430} width={70} />
        <Papan left={100} bottom={690} text="MASIH PENUH..." bg="#37474F" />
      </Cam27>
      <BigHookText opacity={textOp} speaker="BUDI" size={42}>Air mineral<br />satu saja, Pak...</BigHookText>
      <Badge27 />
    </AbsoluteFill>
  );
};

const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[5]);
  const laugh = Math.sin(f * 0.24) * 4;
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 5) }}>
      <Cam27 frame={f} dur={DURS[5]} kind={5}>
        <SPBU frame={f} />
        <Motor left={250} bottom={232} width={360} zIndex={3} />
        <div style={{ ...charWrap(300, 238, 220), zIndex: 5 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="flat" lean={-4} />
        </div>
        <Botol left={492} bottom={400} width={66} />
        <div style={{ ...charWrap(64, 238, 220), transform: `translateY(${laugh * 0.6}px)`, zIndex: 5 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="smile" lean={5} />
        </div>
        <Papan left={330} bottom={700} text="TUH KAN!" bg="#C2185B" />
      </Cam27>
      <BigHookText opacity={textOp} speaker="EMAK" size={42}>Yang kosong itu<br />perutmu, Bud!</BigHookText>
      <Badge27 />
    </AbsoluteFill>
  );
};

const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[6];
  const cardIn = interpolate(f, [dur - 54, dur - 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const textOp = audioTextOpacity(f, AUDIO_FRAMES[6]) * (1 - cardIn);
  const laugh = Math.sin(f * 0.24) * 4;
  return (
    <AbsoluteFill style={{ opacity: sceneFadeIn(f, 6) }}>
      <Cam27 frame={f} dur={dur} kind={6}>
        <SPBU frame={f} />
        <Motor left={170} bottom={232} width={380} zIndex={3} />
        <div style={{ ...charWrap(215, 238, 220), zIndex: 5 }}>
          <Stick costume="budi" pose="stand" frame={f} mouth="flat" lean={-5} />
        </div>
        <Botol left={408} bottom={415} width={72} />
        <div style={{ ...charWrap(478, 238, 210), transform: `translateY(${laugh * 0.6}px)`, zIndex: 5 }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="smile" lean={-4} />
        </div>
        <Papan left={86} bottom={700} text="ANTRE 40 MENIT" sub="DAPATNYA AIR MINERAL" bg="#1976D2" />
      </Cam27>
      <BigHookText opacity={textOp} size={44}>Pulang cuma bawa<br />air mineral!</BigHookText>
      <Badge27 />
      <AbsoluteFill style={{ background: "rgba(24,14,6,0.80)", opacity: cardIn, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 36px", zIndex: 8 }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, color: "#FFD54F", letterSpacing: 3 }}>SKETSA #27</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 50, color: "#FFFFFF", textAlign: "center", marginTop: 8, lineHeight: 1.15 }}>Antre Bensin</div>
        <div style={{ marginTop: 34, background: "rgba(255,213,79,0.14)", border: "4px solid #FFD54F", borderRadius: 24, padding: "20px 30px", textAlign: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, color: "#FFD54F", lineHeight: 1.15 }}>Besok: Les Online Adik</div>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, color: "#FFFFFF", marginTop: 12, lineHeight: 1.2 }}>Jangan sampai ketinggalan!</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- MAIN ----------
export const KomediBensin: React.FC = () => (
  <AbsoluteFill style={{ background: "#FFF3D4" }}>
    <Sequence from={STARTS[0]} durationInFrames={DURS[0] + XFADE - 1}><Scene0 /></Sequence>
    <Sequence from={STARTS[1]} durationInFrames={DURS[1] + XFADE - 1}><Scene1 /></Sequence>
    <Sequence from={STARTS[2]} durationInFrames={DURS[2] + XFADE - 1}><Scene2 /></Sequence>
    <Sequence from={STARTS[3]} durationInFrames={DURS[3] + XFADE - 1}><Scene3 /></Sequence>
    <Sequence from={STARTS[4]} durationInFrames={DURS[4] + XFADE - 1}><Scene4 /></Sequence>
    <Sequence from={STARTS[5]} durationInFrames={DURS[5] + XFADE - 1}><Scene5 /></Sequence>
    <Sequence from={STARTS[6]} durationInFrames={DURS[6]}><Scene6 /></Sequence>
  </AbsoluteFill>
);
