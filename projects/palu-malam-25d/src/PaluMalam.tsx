import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

export const FPS = 30;
export const TOTAL_FRAMES = 360; // 12 detik

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Satu ilustrasi dipotong jadi 3 lapis kedalaman (2.5D parallax):
// belakang = langit & gunung, tengah = jembatan & kota, depan = air & perahu.
const Layer: React.FC<{
  top: number; // persen mulai lapis
  bottom: number; // persen akhir lapis
  shift: number; // geser horizontal px
  scale: number;
  feather: boolean;
}> = ({ top, bottom, shift, scale, feather }) => {
  const mask = feather
    ? `linear-gradient(to bottom, transparent ${top - 4}%, black ${top + 3}%, black ${bottom - 3}%, transparent ${bottom + 4}%)`
    : undefined;
  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        WebkitMaskImage: mask,
        maskImage: mask,
      }}
    >
      <Img
        src={staticFile("palu.jpg")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `translateX(${shift}px) scale(${scale})`,
        }}
      />
    </AbsoluteFill>
  );
};

export const PaluMalam: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / TOTAL_FRAMES;
  // kamera pan perlahan; tiap lapis beda kecepatan
  const cam = interpolate(t, [0, 1], [1, -1], clamp);
  const zoom = interpolate(t, [0, 1], [1.14, 1.22], clamp);
  const textOpacity = interpolate(frame, [18, 48], [0, 1], clamp);
  const fadeOut = interpolate(frame, [330, 359], [0, 0.55], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a1420", overflow: "hidden" }}>
      <Layer top={0} bottom={46} shift={cam * 14} scale={zoom} feather={false} />
      <Layer top={40} bottom={74} shift={cam * 34} scale={zoom} feather />
      <Layer top={68} bottom={100} shift={cam * 62} scale={zoom} feather />

      {/* gradasi bawah untuk teks */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to top, rgba(4,10,18,0.82) 0%, rgba(4,10,18,0) 34%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 92,
          textAlign: "center",
          opacity: textOpacity,
          padding: "0 60px",
        }}
      >
        <div
          style={{
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 64,
            fontWeight: 900,
            color: "#ffffff",
            textShadow: "3px 3px 0 rgba(0,0,0,0.55), 0 8px 22px rgba(0,0,0,0.6)",
          }}
        >
          Selamat malam, Palu
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: "Arial, Helvetica, sans-serif",
            fontSize: 34,
            fontWeight: 600,
            color: "#ffe3a3",
            textShadow: "2px 2px 0 rgba(0,0,0,0.55)",
          }}
        >
          bulan sabit di atas teluk
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 34,
          right: 40,
          fontFamily: "Arial, sans-serif",
          fontSize: 27,
          fontWeight: 600,
          color: "#ffffff",
          border: "2px solid rgba(255,255,255,0.65)",
          borderRadius: 999,
          padding: "6px 18px",
          backgroundColor: "rgba(0,0,0,0.35)",
        }}
      >
        ilustrasi AI
      </div>
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
