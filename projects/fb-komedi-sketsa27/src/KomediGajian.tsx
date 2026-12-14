import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

// Sketsa #1 "Gajian Tanggal 25" — Page Budi & Emak, stickman_ai Jalur B (Remotion)
// 720x1280, 30fps, TOTAL 1189 frame (~39,6 dtk). Narasi vg_id_f31, Emak vg_id_f44.

export const GAJIAN_TOTAL = 1189;
const STARTS = [0, 199, 319, 443, 762, 942];
const DURS = [187, 120, 112, 304, 171, 247];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------- characters ----------
type Costume = "budi" | "emak" | "teman-hijau" | "teman-kuning" | "bapak" | "ojol";
type PoseName = "jump" | "sitTable" | "phone" | "eat" | "slump" | "standHips" | "stand" | "ride";

const SHIRT: Record<Costume, string> = {
  budi: "#2E7CD6",
  emak: "#F06292",
  "teman-hijau": "#43A047",
  "teman-kuning": "#F9A825",
  bapak: "#795548",
  ojol: "#00AA13",
};

export const Stick: React.FC<{
  costume: Costume;
  pose: PoseName;
  frame: number;
  mouth?: "smile" | "neutral" | "worried" | "flat";
  lean?: number;
}> = ({ costume, pose, frame, mouth = "smile", lean = 0 }) => {
  const isEmak = costume === "emak";
  // base geometry (standing)
  let headCY = 62;
  let neckY = 116;
  let hipY = 218;
  let bob = Math.sin(frame * 0.05) * 1.5;
  if (pose === "jump") {
    const j = Math.abs(Math.sin(frame * 0.28));
    bob = -j * 34;
    headCY = 62;
  } else if (pose === "sitTable" || pose === "eat" || pose === "slump" || pose === "ride") {
    headCY = 116;
    neckY = 170;
    hipY = 264;
  }
  if (pose === "slump") {
    headCY = 138;
    neckY = 186;
    lean = 14;
  }
  const shoulderY = neckY + 16;

  // hands
  let HL: [number, number] = [84, shoulderY + 62];
  let HR: [number, number] = [156, shoulderY + 62];
  if (pose === "jump") {
    const w = Math.sin(frame * 0.28) * 8;
    HL = [58 + w, shoulderY - 42];
    HR = [182 - w, shoulderY - 42];
  } else if (pose === "sitTable") {
    HL = [96, shoulderY + 46];
    HR = [144, shoulderY + 46];
  } else if (pose === "phone") {
    HR = [178, shoulderY - 34];
    HL = [92, shoulderY + 58];
  } else if (pose === "eat") {
    const slurp = Math.sin(frame * 0.4) * 0.5 + 0.5;
    HR = [lerp(150, 176, slurp), lerp(250, 214, slurp)];
    HL = [84, 288];
  } else if (pose === "slump") {
    HL = [78, shoulderY + 70];
    HR = [162, shoulderY + 70];
  } else if (pose === "standHips") {
    HL = [66, shoulderY + 44];
    HR = [174, shoulderY + 44];
  } else if (pose === "ride") {
    // tangan ke depan memegang setang / bahu pengemudi
    HL = [150, shoulderY + 26];
    HR = [196, shoulderY + 22];
  }

  // legs
  let legL = "";
  let legR = "";
  if (pose === "jump") {
    legL = `120,${hipY} 92,${hipY + 44} 78,${hipY + 78}`;
    legR = `120,${hipY} 148,${hipY + 44} 162,${hipY + 78}`;
  } else if (pose === "sitTable" || pose === "eat" || pose === "slump" || pose === "ride") {
    legL = `120,${hipY} 68,290 140,318`;
    legR = `120,${hipY} 172,290 100,318`;
  } else {
    const s = pose === "phone" ? 4 : 0;
    legL = `120,${hipY} ${120 - s},${hipY + 50} ${120 - s},318`;
    legR = `120,${hipY} ${120 + s},${hipY + 50} ${120 + s},318`;
  }

  const armPoly = (sx: number, sy: number, hx: number, hy: number, out: number) => {
    const mx = (sx + hx) / 2 + out;
    const my = (sy + hy) / 2 + 12;
    return `${sx},${sy} ${mx},${my} ${hx},${hy}`;
  };

  const mouthPath =
    mouth === "smile"
      ? `M104,${headCY + 15} Q120,${headCY + 33} 136,${headCY + 15}`
      : mouth === "worried"
        ? `M105,${headCY + 26} Q120,${headCY + 12} 135,${headCY + 26}`
        : mouth === "flat"
          ? `M109,${headCY + 23} L131,${headCY + 23}`
          : `M106,${headCY + 22} L134,${headCY + 22}`;

  const eyeY = headCY - 4 + (pose === "slump" ? 6 : 0);

  return (
    <svg viewBox="0 0 240 340" width="100%" height="100%">
      <defs>
        <clipPath id={`hc-${costume}`}>
          <circle cx={120} cy={headCY} r={52} />
        </clipPath>
      </defs>
      <g transform={`rotate(${lean} 120 318) translate(0 ${bob})`}>
        <ellipse cx={120} cy={322} rx={72} ry={10} fill="rgba(60,40,20,0.20)" />
        {/* legs (hidden under daster for Emak when seated/standing) */}
        {!(isEmak && (pose === "sitTable" || pose === "eat" || pose === "standHips" || pose === "stand")) && (
          <>
            <polyline points={legL} fill="none" stroke="#111" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={legR} fill="none" stroke="#111" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {/* torso: shirt / daster */}
        {isEmak ? (
          <path
            d={`M96,${neckY - 6} L144,${neckY - 6} L168,${pose === "standHips" || pose === "stand" ? 312 : 300} L72,${pose === "standHips" || pose === "stand" ? 312 : 300} Z`}
            fill={SHIRT.emak}
            stroke="#111"
            strokeWidth={5}
            strokeLinejoin="round"
          />
        ) : (
          <>
            <line x1={120} y1={neckY} x2={120} y2={hipY} stroke="#111" strokeWidth={8} strokeLinecap="round" />
            <path
              d={`M98,${neckY - 2} L142,${neckY - 2} L146,${hipY - 14} L94,${hipY - 14} Z`}
              fill={SHIRT[costume]}
              stroke="#111"
              strokeWidth={4}
              strokeLinejoin="round"
            />
          </>
        )}
        {/* daster dots */}
        {isEmak && (
          <>
            <circle cx={108} cy={neckY + 60} r={5} fill="#fff" opacity={0.85} />
            <circle cx={134} cy={neckY + 96} r={5} fill="#fff" opacity={0.85} />
            <circle cx={112} cy={neckY + 130} r={5} fill="#fff" opacity={0.85} />
            <circle cx={140} cy={neckY + 160} r={5} fill="#fff" opacity={0.85} />
          </>
        )}
        {/* arms */}
        <polyline points={armPoly(120, shoulderY, HL[0], HL[1], -12)} fill="none" stroke="#111" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={armPoly(120, shoulderY, HR[0], HR[1], 12)} fill="none" stroke="#111" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={HL[0]} cy={HL[1]} r={10} fill="#fff" stroke="#111" strokeWidth={5} />
        <circle cx={HR[0]} cy={HR[1]} r={10} fill="#fff" stroke="#111" strokeWidth={5} />
        {/* phone in right hand */}
        {pose === "phone" && (
          <g transform={`translate(${HR[0] + 4} ${HR[1] - 34}) rotate(-12)`}>
            <rect x={-16} y={-26} width={34} height={56} rx={7} fill="#263238" stroke="#111" strokeWidth={4} />
            <rect x={-11} y={-20} width={24} height={34} rx={3} fill="#4FC3F7" />
            <circle cx={1} cy={22} r={4} fill="#ECEFF1" />
          </g>
        )}
        {/* head */}
        <circle cx={120} cy={headCY} r={52} fill="#fff" stroke="#111" strokeWidth={7} />
        <g clipPath={`url(#hc-${costume})`}>
          <circle cx={152} cy={headCY} r={44} fill="rgba(140,160,190,0.30)" />
        </g>
        <ellipse cx={100} cy={eyeY} rx={7} ry={11} fill="#111" />
        <ellipse cx={140} cy={eyeY} rx={7} ry={11} fill="#111" />
        <path d={mouthPath} fill="none" stroke="#111" strokeWidth={5} strokeLinecap="round" />
        {/* Bapak: kumis tebal di atas mulut (dua jambul, bukan senyum) */}
        {costume === "bapak" && (
          <path
            d={`M100,${headCY + 12} Q110,${headCY + 4} 120,${headCY + 12} Q130,${headCY + 4} 140,${headCY + 12}`}
            fill="none"
            stroke="#111"
            strokeWidth={7}
            strokeLinecap="round"
          />
        )}
        {/* Budi: TOPI MERAH TERBALIK — brim ke belakang (kiri) */}
        {costume === "budi" && (
          <g>
            <path
              d={`M70,${headCY - 18} A52,52 0 0 1 170,${headCY - 18} L170,${headCY - 26} A52,52 0 0 0 70,${headCY - 26} Z`}
              fill="#D32F2F"
              stroke="#111"
              strokeWidth={4}
            />
            <path
              d={`M72,${headCY - 22} L34,${headCY - 34} L40,${headCY - 12} L74,${headCY - 6} Z`}
              fill="#D32F2F"
              stroke="#111"
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <circle cx={120} cy={headCY - 52} r={6} fill="#D32F2F" stroke="#111" strokeWidth={3} />
          </g>
        )}
        {/* Ojol: HELM HIJAU — kubah di atas kepala, mata tetap terlihat */}
        {costume === "ojol" && (
          <g>
            <path
              d={`M70,${headCY - 14} A52,52 0 0 1 170,${headCY - 14} Z`}
              fill="#00AA13"
              stroke="#111"
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path
              d={`M118,${headCY - 62} L122,${headCY - 62} L121,${headCY - 16} L119,${headCY - 16} Z`}
              fill="#fff"
              opacity={0.9}
            />
            <circle cx={76} cy={headCY - 2} r={9} fill="#00AA13" stroke="#111" strokeWidth={3.5} />
            <circle cx={120} cy={headCY - 52} r={5} fill="#fff" stroke="#111" strokeWidth={3} />
          </g>
        )}
        {/* Emak: 3 ROL RAMBUT pink */}
        {isEmak && (
          <g>
            {[
              [92, headCY - 46],
              [120, headCY - 54],
              [148, headCY - 46],
            ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={11} fill="#F8BBD0" stroke="#AD1457" strokeWidth={3.5} />
                <line x1={x - 7} y1={y} x2={x + 7} y2={y} stroke="#AD1457" strokeWidth={2.5} />
                <line x1={x} y1={y - 7} x2={x} y2={y + 7} stroke="#AD1457" strokeWidth={2.5} />
              </g>
            ))}
          </g>
        )}
      </g>
    </svg>
  );
};

// ---------- camera wrapper ----------
const Cam: React.FC<{
  frame: number;
  dur: number;
  kind: 0 | 1 | 2 | 3 | 4 | 5;
  children: React.ReactNode;
}> = ({ frame, dur, kind, children }) => {
  const t = clamp01(frame / dur);
  let scale = 1.1;
  let tx = 0;
  let ty = 0;
  if (kind === 0) {
    scale = lerp(1.2, 1.03, t);
    ty = lerp(24, 0, t);
  } else if (kind === 1) {
    scale = 1.12;
    tx = lerp(36, -36, t);
  } else if (kind === 2) {
    scale = lerp(1.03, 1.22, t);
  } else if (kind === 3) {
    scale = lerp(1.22, 1.0, t);
    ty = lerp(-12, 14, t);
  } else if (kind === 4) {
    scale = lerp(1.04, 1.17, t);
    ty = lerp(6, -10, t);
  } else {
    scale = 1.08;
    ty = lerp(-20, 10, t);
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

// ---------- rooms (flat vector) ----------
const RoomDay: React.FC<{ dim?: boolean }> = ({ dim = false }) => (
  <AbsoluteFill style={{ background: "#FFE3A3" }}>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, background: "#C89B6A" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 296, height: 8, background: "#A67C52" }} />
    {/* window + sun */}
    <div style={{ position: "absolute", left: 64, top: 110, width: 190, height: 230, background: "#BFE3F5", border: "10px solid #8D6E63", borderRadius: 8 }}>
      <div style={{ position: "absolute", left: 26, top: 24, width: 74, height: 74, borderRadius: "50%", background: "#FFD54F" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 108, height: 8, background: "#8D6E63" }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 86, width: 8, background: "#8D6E63" }} />
    </div>
    {/* poster */}
    <div style={{ position: "absolute", right: 56, top: 130, width: 150, height: 190, background: "#FFF8E1", border: "6px solid #5D4037", borderRadius: 6, transform: "rotate(2deg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 30, color: "#5D4037", textAlign: "center" }}>KOS<br />BUDI</span>
    </div>
    {/* rug */}
    <div style={{ position: "absolute", left: 130, bottom: 60, width: 460, height: 120, borderRadius: "50%", background: "#EF5350", opacity: 0.85 }} />
    {dim && <AbsoluteFill style={{ background: "rgba(20,20,60,0.18)" }} />}
  </AbsoluteFill>
);

const RoomNight: React.FC = () => (
  <AbsoluteFill style={{ background: "#232C4E" }}>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, background: "#4A3428" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 296, height: 8, background: "#3A2A20" }} />
    <div style={{ position: "absolute", left: 64, top: 110, width: 190, height: 230, background: "#101736", border: "10px solid #5D4037", borderRadius: 8 }}>
      <div style={{ position: "absolute", left: 96, top: 22, width: 62, height: 62, borderRadius: "50%", background: "#FFF9C4" }} />
      <div style={{ position: "absolute", left: 30, top: 60, width: 6, height: 6, borderRadius: "50%", background: "#fff" }} />
      <div style={{ position: "absolute", left: 56, top: 120, width: 6, height: 6, borderRadius: "50%", background: "#fff" }} />
      <div style={{ position: "absolute", left: 130, top: 150, width: 6, height: 6, borderRadius: "50%", background: "#fff" }} />
    </div>
    <div style={{ position: "absolute", right: 56, top: 130, width: 150, height: 190, background: "#37474F", border: "6px solid #263238", borderRadius: 6, transform: "rotate(2deg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 30, color: "#ECEFF1", textAlign: "center" }}>KOS<br />BUDI</span>
    </div>
    <div style={{ position: "absolute", left: 130, bottom: 60, width: 460, height: 120, borderRadius: "50%", background: "#6D4C41", opacity: 0.7 }} />
  </AbsoluteFill>
);

const Warung: React.FC = () => (
  <AbsoluteFill style={{ background: "#FFF3D6" }}>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, background: "#BCAAA4" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 296, height: 8, background: "#8D6E63" }} />
    {/* hanging lamp */}
    <div style={{ position: "absolute", left: 340, top: 0, width: 8, height: 150, background: "#5D4037" }} />
    <div style={{ position: "absolute", left: 300, top: 140, width: 88, height: 60, background: "#FFB300", borderRadius: "0 0 44px 44px", border: "5px solid #5D4037" }} />
    {/* table */}
    <div style={{ position: "absolute", left: 90, bottom: 330, width: 540, height: 46, background: "#8D6E63", borderRadius: 10, border: "4px solid #5D4037" }} />
    <div style={{ position: "absolute", left: 130, bottom: 250, width: 20, height: 90, background: "#6D4C41" }} />
    <div style={{ position: "absolute", left: 570, bottom: 250, width: 20, height: 90, background: "#6D4C41" }} />
    {/* plates & glasses on table */}
    {[170, 320, 480].map((x) => (
      <div key={x} style={{ position: "absolute", left: x, bottom: 378, width: 64, height: 16, borderRadius: "50%", background: "#fff", border: "3px solid #90A4AE" }} />
    ))}
    <div style={{ position: "absolute", left: 250, bottom: 380, width: 26, height: 40, background: "#FF7043", borderRadius: "4px 4px 8px 8px" }} />
    <div style={{ position: "absolute", left: 420, bottom: 380, width: 26, height: 40, background: "#4FC3F7", borderRadius: "4px 4px 8px 8px" }} />
  </AbsoluteFill>
);

const fadeIO = (frame: number, dur: number, idx: number, last: number) => {
  let o = 1;
  if (idx > 0) o = Math.min(o, interpolate(frame, [0, 13], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  if (idx < last) o = Math.min(o, interpolate(frame, [dur - 13, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return o;
};

const charWrap = (left: number, bottom: number, width: number): React.CSSProperties => ({
  position: "absolute",
  left,
  bottom,
  width,
  height: width * (340 / 240),
});

const Badge: React.FC = () => (
  <div
    style={{
      position: "absolute",
      left: 28,
      top: 30,
      background: "#D32F2F",
      color: "#fff",
      fontFamily: "'Baloo 2','Trebuchet MS',sans-serif",
      fontWeight: 800,
      fontSize: 26,
      padding: "8px 18px",
      borderRadius: 999,
      border: "3px solid #fff",
      boxShadow: "0 3px 10px rgba(0,0,0,0.35)",
      zIndex: 5,
    }}
  >
    Sketsa #1
  </div>
);

// ---------- scenes ----------
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[0];
  const pop = interpolate(f, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const coins = [
    { x: 120, d: 0, s: 1 },
    { x: 260, d: 9, s: 0.8 },
    { x: 420, d: 4, s: 1.1 },
    { x: 560, d: 14, s: 0.9 },
    { x: 190, d: 20, s: 0.7 },
    { x: 500, d: 26, s: 0.8 },
  ];
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 0, 5) }}>
      <Cam frame={f} dur={dur} kind={0}>
        <RoomDay />
        {coins.map((c, i) => {
          const y = ((f * 7 + c.d * 40) % 1400) - 100;
          const rot = (f * 6 + i * 55) % 360;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: c.x,
                top: y,
                width: 56 * c.s,
                height: 56 * c.s,
                borderRadius: "50%",
                background: "#FFD54F",
                border: "4px solid #B8860B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: `rotate(${rot}deg)`,
                fontFamily: "'Baloo 2','Trebuchet MS',sans-serif",
                fontWeight: 800,
                fontSize: 20,
                color: "#8D6E00",
              }}
            >
              Rp
            </div>
          );
        })}
        <div style={charWrap(212, 300, 300)}>
          <Stick costume="budi" pose="jump" frame={f} mouth="smile" />
        </div>
      </Cam>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 300,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${0.6 + pop * 0.4}) rotate(${-3 + pop * 3}deg)`,
          opacity: pop,
        }}
      >
        <span
          style={{
            fontFamily: "'Baloo 2','Trebuchet MS',sans-serif",
            fontWeight: 800,
            fontSize: 110,
            color: "#FFD54F",
            textShadow: "0 4px 0 #B8860B, 0 8px 24px rgba(0,0,0,0.45)",
            letterSpacing: 2,
          }}
        >
          GAJIAN!
        </span>
      </div>
      <Badge />
    </AbsoluteFill>
  );
};

const Scene2a: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[1];
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 1, 5) }}>
      <Cam frame={f} dur={dur} kind={1}>
        <Warung />
        <div style={charWrap(84, 300, 210)}>
          <Stick costume="teman-hijau" pose="sitTable" frame={f} mouth="smile" />
        </div>
        <div style={charWrap(430, 300, 210)}>
          <Stick costume="teman-kuning" pose="sitTable" frame={f} mouth="smile" />
        </div>
        <div style={charWrap(256, 300, 220)}>
          <Stick costume="budi" pose="sitTable" frame={f} mouth="smile" />
        </div>
      </Cam>
      <Badge />
    </AbsoluteFill>
  );
};

const Scene2b: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[2];
  const cartPop = interpolate(f, [30, 46], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 2, 5) }}>
      <Cam frame={f} dur={dur} kind={2}>
        <RoomNight />
        {/* Budi rebahan: miring */}
        <div style={{ position: "absolute", left: 120, bottom: 330, width: 480, transform: "rotate(-8deg)", transformOrigin: "bottom left" }}>
          <div style={{ width: 300, height: 300 * (340 / 240) }}>
            <Stick costume="budi" pose="phone" frame={f} mouth="smile" />
          </div>
        </div>
        {/* cart bubble */}
        <div
          style={{
            position: "absolute",
            right: 70,
            top: 420,
            background: "#fff",
            border: "4px solid #111",
            borderRadius: 20,
            padding: "16px 22px",
            transform: `scale(${cartPop})`,
            opacity: cartPop,
          }}
        >
          <div style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 34, color: "#111" }}>
            🛒 Keranjang: 12 barang
          </div>
          <div style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 30, color: "#D32F2F" }}>
            CHECKOUT!
          </div>
        </div>
      </Cam>
      <Badge />
    </AbsoluteFill>
  );
};

const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[3];
  const slurp = Math.sin(f * 0.4);
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 3, 5) }}>
      <Cam frame={f} dur={dur} kind={3}>
        <RoomDay dim />
        <div style={charWrap(210, 300, 300)}>
          <Stick costume="budi" pose="eat" frame={f} mouth="flat" />
        </div>
        {/* noodle bowl + steam */}
        <div style={{ position: "absolute", left: 330, bottom: 268, width: 150, height: 70 }}>
          <div style={{ position: "absolute", left: 10, bottom: 0, width: 130, height: 56, background: "#D32F2F", border: "4px solid #111", borderRadius: "8px 8px 60px 60px" }} />
          <div style={{ position: "absolute", left: 18, bottom: 48, width: 114, height: 16, background: "#FFD54F", borderRadius: 8, border: "3px solid #111" }} />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 40 + i * 32,
                bottom: 70 + Math.sin(f * 0.12 + i * 2) * 6,
                width: 8,
                height: 26,
                background: "rgba(255,255,255,0.75)",
                borderRadius: 4,
                opacity: 0.5 + slurp * 0.2,
              }}
            />
          ))}
        </div>
        {/* HP saldo on floor */}
        <div style={{ position: "absolute", left: 520, bottom: 300, width: 120, height: 200, background: "#263238", border: "5px solid #111", borderRadius: 14, transform: "rotate(8deg)" }}>
          <div style={{ position: "absolute", left: 8, right: 8, top: 26, bottom: 40, background: "#fff", borderRadius: 8, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 15, color: "#78909C" }}>SALDO</span>
            <span style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 24, color: "#D32F2F" }}>Rp20.000</span>
          </div>
        </div>
      </Cam>
      <Badge />
    </AbsoluteFill>
  );
};

const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[4];
  const emakIn = interpolate(f, [0, 26], [560, 430], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shake = Math.sin(f * 0.5) * 3;
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 4, 5) }}>
      <Cam frame={f} dur={dur} kind={4}>
        <RoomDay dim />
        <div style={charWrap(150, 300, 270)}>
          <Stick costume="budi" pose="slump" frame={f} mouth="worried" />
        </div>
        <div style={{ position: "absolute", left: emakIn, bottom: 300, width: 250, height: 250 * (340 / 240), transform: `rotate(${shake}deg)` }}>
          <Stick costume="emak" pose="standHips" frame={f} mouth="flat" />
        </div>
      </Cam>
      <Badge />
    </AbsoluteFill>
  );
};

const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const dur = DURS[5];
  const eyesIn = interpolate(f, [70, 88], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cardIn = interpolate(f, [dur - 46, dur - 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: fadeIO(f, dur, 5, 5) }}>
      <Cam frame={f} dur={dur} kind={5}>
        <RoomDay dim />
        <div style={charWrap(180, 300, 290)}>
          <Stick costume="budi" pose="eat" frame={f} mouth="flat" />
        </div>
        {/* bowl staring back */}
        <div style={{ position: "absolute", left: 310, bottom: 268, width: 150, height: 70 }}>
          <div style={{ position: "absolute", left: 10, bottom: 0, width: 130, height: 56, background: "#D32F2F", border: "4px solid #111", borderRadius: "8px 8px 60px 60px" }} />
          <div style={{ position: "absolute", left: 18, bottom: 48, width: 114, height: 16, background: "#FFD54F", borderRadius: 8, border: "3px solid #111" }} />
          <div style={{ opacity: eyesIn }}>
            <div style={{ position: "absolute", left: 52, bottom: 56, width: 12, height: 16, background: "#111", borderRadius: "50%" }} />
            <div style={{ position: "absolute", left: 88, bottom: 56, width: 12, height: 16, background: "#111", borderRadius: "50%" }} />
          </div>
        </div>
        {/* wallet pingsan: X X eyes */}
        <div style={{ position: "absolute", left: 520, bottom: 310, width: 150, height: 84, background: "#6D4C41", border: "4px solid #111", borderRadius: 12, transform: "rotate(-14deg)" }}>
          <div style={{ position: "absolute", left: 26, top: 24, fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 30, color: "#fff" }}>X&nbsp;&nbsp;X</div>
          <div style={{ position: "absolute", left: 20, right: 20, bottom: 10, height: 6, background: "#4E342E", borderRadius: 3 }} />
        </div>
      </Cam>
      {/* end card */}
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.55)", opacity: cardIn, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 30, color: "#FFD54F", letterSpacing: 3 }}>SKETSA #1</div>
        <div style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 56, color: "#fff", textAlign: "center", marginTop: 8 }}>Gajian Tanggal 25</div>
        <div style={{ fontFamily: "'Baloo 2','Trebuchet MS',sans-serif", fontWeight: 800, fontSize: 30, color: "#FFD54F", marginTop: 26, textAlign: "center" }}>
          Besok: Grup WhatsApp Keluarga
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- captions ----------
type Part = { start: number; dur: number; phrases: { text: string; words: number }[] };
const PARTS: Part[] = [
  {
    start: STARTS[0], dur: DURS[0],
    phrases: [
      { text: "Tanggal dua puluh lima! Gajian!", words: 5 },
      { text: "Budi merasa jadi orang paling kaya sedunia.", words: 7 },
    ],
  },
  {
    start: STARTS[1], dur: DURS[1] + DURS[2],
    phrases: [
      { text: "Siang traktir teman sekantor.", words: 4 },
      { text: "Malam belanja online sampai keranjang penuh.", words: 6 },
      { text: "Semua dibeli, semua dibayar!", words: 4 },
    ],
  },
  {
    start: STARTS[3], dur: DURS[3],
    phrases: [
      { text: "Empat hari kemudian.", words: 3 },
      { text: "Budi duduk di kos.", words: 4 },
      { text: "Di depannya mi instan.", words: 4 },
      { text: "Di tangannya HP, saldo tinggal dua puluh ribu.", words: 8 },
    ],
  },
  {
    start: STARTS[4], dur: DURS[4],
    phrases: [
      { text: "Nak, baru tanggal dua puluh sembilan.", words: 6 },
      { text: "Gajianmu masih dua puluh enam hari lagi.", words: 7 },
    ],
  },
  {
    start: STARTS[5], dur: 202,
    phrases: [
      { text: "Budi menatap mi instannya.", words: 4 },
      { text: "Mi instan itu menatap balik.", words: 5 },
      { text: "Dan dompetnya sudah duluan pingsan.", words: 5 },
    ],
  },
];
const GOLD = new Set(["Gajian!", "kaya", "traktir", "keranjang", "dibayar!", "instan.", "ribu.", "sembilan.", "pingsan."]);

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
        return (
          <div style={{ position: "absolute", left: 36, right: 36, bottom: 54, display: "flex", justifyContent: "center", zIndex: 6 }}>
            <div
              style={{
                background: "rgba(20,14,6,0.55)",
                borderRadius: 18,
                padding: "14px 22px",
                fontFamily: "'Baloo 2','Trebuchet MS',sans-serif",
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

// ---------- main ----------
export const KomediGajian: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#1a1409" }}>
      <Audio src={staticFile("komedi/narasi-gajian.mp3")} />
      <Sequence from={STARTS[0]} durationInFrames={DURS[0]}>
        <Scene1 />
      </Sequence>
      <Sequence from={STARTS[1]} durationInFrames={DURS[1]}>
        <Scene2a />
      </Sequence>
      <Sequence from={STARTS[2]} durationInFrames={DURS[2]}>
        <Scene2b />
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
      <Captions />
    </AbsoluteFill>
  );
};
