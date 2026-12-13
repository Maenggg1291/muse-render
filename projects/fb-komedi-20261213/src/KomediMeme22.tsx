import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Meme sore 13 Des 2026 — Page Budi & Emak, UJI 2.5D parallax:
// foto meme jadi video pendek 7 dtk (lapisan depan-tengah-belakang
// beda kecepatan + kamera pan/zoom, tanpa Flow; uji hari ini saja).
// Ide: Budi disuruh angkat jemuran sebelum hujan, keluarnya pas hujan reda.
// 720x1280, 30fps, 210 frame. Narasi vg_id_f31.
export const MEME22_TOTAL = 210;
const FONT = "'Noto Sans','Trebuchet MS',sans-serif";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const charWrap = (left: number, bottom: number, width: number): React.CSSProperties => ({
  position: "absolute", left, bottom, width, height: width * (340 / 240),
});
const Layer: React.FC<{ depth: number; children: React.ReactNode }> = ({ depth, children }) => {
  const f = useCurrentFrame(), t = clamp01(f / MEME22_TOTAL);
  const tx = lerp(-42, 42, t) * depth;
  const sc = 1 + lerp(0.03, 0.15, t) * (0.5 + depth * 0.5);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: -80, transform: `translateX(${tx}px) scale(${sc})` }}>{children}</div>
    </AbsoluteFill>
  );
};

export const KomediMeme22: React.FC = () => {
  const f = useCurrentFrame();
  const rain = f < 105 ? 1 : Math.max(0, 1 - (f - 105) / 30); // hujan reda di tengah
  const sun = interpolate(f, [105, 150], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const budiX = interpolate(f, [70, 130], [90, 300], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#90A4AE" }}>
      {/* BELAKANG: langit, awan hujan -> matahari, rumah tetangga */}
      <Layer depth={0.35}>
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${rain > 0.5 ? "#607D8B" : "#81D4FA"} 0%, ${rain > 0.5 ? "#90A4AE" : "#B3E5FC"} 70%)` }} />
        <div style={{ position: "absolute", left: 540, top: 190, width: 130, height: 130, background: "#FFEB3B", border: "6px solid #FF9800", borderRadius: "50%", opacity: sun }} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: "absolute", left: 90 + i * 230 - f * (0.4 + i * 0.2), top: 210 + i * 46, width: 260, height: 84, background: rain > 0.5 ? "#546E7A" : "#FFFFFF", borderRadius: 999, opacity: 0.95 }} />
        ))}
        <div style={{ position: "absolute", left: 470, top: 560, width: 250, height: 210, background: "#FFE0B2", border: "6px solid #795548" }} />
        <div style={{ position: "absolute", left: 445, top: 500, width: 0, height: 0, borderLeft: "150px solid transparent", borderRight: "150px solid transparent", borderBottom: "80px solid #B71C1C" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 170, height: 190, background: "#66BB6A" }} />
      </Layer>
      {/* TENGAH: jemuran basah, Budi, Emak */}
      <Layer depth={1}>
        <div style={{ position: "absolute", left: 60, top: 540, width: 10, height: 380, background: "#5D4037" }} />
        <div style={{ position: "absolute", left: 640, top: 540, width: 10, height: 380, background: "#5D4037" }} />
        <div style={{ position: "absolute", left: 60, top: 548, width: 590, height: 6, background: "#37474F" }} />
        <div style={{ position: "absolute", left: 60, top: 636, width: 590, height: 6, background: "#37474F" }} />
        {["#EF5350", "#42A5F5", "#FFCA28", "#AB47BC"].map((c, i) => (
          <div key={i} style={{ position: "absolute", left: 105 + i * 140, top: 554, width: 104, height: 128, background: c, border: "5px solid #111", borderRadius: "0 0 18px 18px", transform: `rotate(${Math.sin(f * 0.12 + i) * 3}deg)`, transformOrigin: "top center" }} />
        ))}
        {["#26A69A", "#FF7043", "#5C6BC0"].map((c, i) => (
          <div key={i} style={{ position: "absolute", left: 160 + i * 150, top: 642, width: 96, height: 110, background: c, border: "5px solid #111", borderRadius: "0 0 18px 18px", transform: `rotate(${Math.sin(f * 0.12 + i + 2) * 3}deg)`, transformOrigin: "top center" }} />
        ))}
        {/* genangan */}
        <div style={{ position: "absolute", left: 150, bottom: 205, width: 420, height: 54, background: "#4FC3F7", border: "4px solid #0288D1", borderRadius: "50%", opacity: 0.9 }} />
        <div style={charWrap(budiX, 230, 310)}><Stick costume="budi" pose="stand" frame={f} mouth={f > 130 ? "worried" : "smile"} /></div>
        <div style={charWrap(490, 220, 285)}><Stick costume="emak" pose="standHips" frame={f} mouth="flat" /></div>
        {f > 130 && <span style={{ position: "absolute", left: budiX + 215, top: 560, fontFamily: FONT, fontWeight: 900, fontSize: 72, color: "#D32F2F", transform: "rotate(12deg)" }}>!</span>}
      </Layer>
      {/* DEPAN: hujan deras (paling cepat) + daun tepi */}
      <Layer depth={1.9}>
        {rain > 0 && Array.from({ length: 46 }).map((_, i) => {
          const x = ((i * 173 + f * 26) % 860) - 70, y = ((i * 291 + f * 44) % 1280);
          return <div key={i} style={{ position: "absolute", left: x, top: y, width: 5, height: 52, background: "#B3E5FC", borderRadius: 999, transform: "rotate(14deg)", opacity: 0.75 * rain, filter: "blur(0.6px)" }} />;
        })}
        <div style={{ position: "absolute", left: -46, bottom: 120, width: 130, height: 300, background: "#2E7D32", borderRadius: "0 90px 90px 0", filter: "blur(2px)", opacity: 0.95 }} />
        <div style={{ position: "absolute", right: -46, bottom: 90, width: 130, height: 340, background: "#1B5E20", borderRadius: "90px 0 0 90px", filter: "blur(2px)", opacity: 0.95 }} />
      </Layer>
      {/* banner meme */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 150, background: "#D32F2F", borderBottom: "6px solid #111", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 36px", zIndex: 8 }}>
        <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 50, lineHeight: 1.15, color: "#fff", textAlign: "center", textShadow: "0 4px 0 rgba(0,0,0,0.35)" }}>DISURUH ANGKAT JEMURAN</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150, background: "#263238", borderTop: "6px solid #111", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 36px", zIndex: 8 }}>
        <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 42, lineHeight: 1.15, color: "#FFD54F", textAlign: "center", textShadow: "0 4px 0 rgba(0,0,0,0.4)" }}>KELUARNYA PAS HUJAN SUDAH REDA!</span>
      </div>
    </AbsoluteFill>
  );
};
