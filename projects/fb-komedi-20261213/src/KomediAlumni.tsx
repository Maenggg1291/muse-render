import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Stick } from "./KomediGajian";

// Sketsa #22 "Grup Alumni" — Page Budi & Emak, UJI 2.5D parallax 13 Des 2026
// (perintah Bos 08.34: lapisan depan-tengah-belakang beda kecepatan +
// gerakan kamera, tanpa Flow; format/suara terkunci tetap, uji hari ini saja)
// 720x1280, 30fps, TOTAL 992 frame (~33,1 dtk)
// Suara: narasi vg_id_f31, Budi vg_id_m31, Teman vg_id_m44, Emak vg_id_f44
export const ALUMNI_TOTAL = 992;
const STARTS = [0, 201, 342, 489, 597, 727, 830];
const DURS = [201, 141, 147, 108, 130, 103, 162];
const AUDIO_FRAMES = [177, 117, 123, 84, 106, 79, 150];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const FONT = "'Baloo 2','Trebuchet MS',sans-serif";

// Kamera 2.5D: tiap adegan pan/zoom; lapisan bergerak beda kecepatan
// (belakang 0.35x, tengah 1x, depan 1.9x) -> parallax berlapis.
const CAMS = [
  { x: [-46, 46], s: [1.04, 1.16] },   // pan kanan + push-in
  { x: [40, -30], s: [1.18, 1.06] },   // pan kiri + pull-back
  { x: [-20, 20], s: [1.02, 1.24] },   // zoom dramatis
  { x: [34, -44], s: [1.1, 1.2] },
  { x: [-44, 30], s: [1.16, 1.05] },
  { x: [24, -24], s: [1.05, 1.18] },
  { x: [-38, 38], s: [1.2, 1.03] },    // zoom-out penutup
];
const Layer: React.FC<{ depth: number; frame: number; dur: number; scene: number; children: React.ReactNode }> =
  ({ depth, frame, dur, scene, children }) => {
    const t = clamp01(frame / dur), cam = CAMS[scene];
    const tx = lerp(cam.x[0], cam.x[1], t) * depth;
    const sc = 1 + (lerp(cam.s[0], cam.s[1], t) - 1) * (0.5 + depth * 0.5);
    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: -90, transform: `translateX(${tx}px) scale(${sc})` }}>{children}</div>
      </AbsoluteFill>
    );
  };
const fadeIO = (frame: number, dur: number, idx: number) => {
  let o = 1;
  if (idx > 0) o = Math.min(o, interpolate(frame, [0, 13], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  if (idx < 6) o = Math.min(o, interpolate(frame, [dur - 13, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return o;
};
const charWrap = (left: number, bottom: number, width: number): React.CSSProperties => ({
  position: "absolute", left, bottom, width, height: width * (340 / 240),
});
const Badge: React.FC = () => (
  <div style={{ position: "absolute", left: 28, top: 30, background: "#D32F2F", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 26, padding: "8px 18px", borderRadius: 999, border: "3px solid #fff", boxShadow: "0 3px 10px rgba(0,0,0,0.35)", zIndex: 8 }}>Sketsa #22</div>
);
const BigText: React.FC<{ children: React.ReactNode; opacity: number; top?: number; size?: number }> =
  ({ children, opacity, top = 96, size = 40 }) => (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity, zIndex: 7 }}>
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: size, color: "#B71C1C", background: "rgba(255,255,255,0.82)", padding: "4px 22px", borderRadius: 999, textAlign: "center", lineHeight: 1.15 }}>{children}</span>
    </div>
  );

// LAPISAN BELAKANG: dinding ruang tamu, jendela, foto wisuda, jam
const Back: React.FC<{ night?: boolean }> = ({ night }) => (
  <AbsoluteFill style={{ background: night ? "linear-gradient(180deg,#37474F 0%,#546E7A 60%,#78909C 100%)" : "linear-gradient(180deg,#FFF3E0 0%,#FFE0B2 60%,#FFCCBC 100%)" }}>
    <div style={{ position: "absolute", left: 70, top: 190, width: 200, height: 250, background: night ? "#263238" : "#B3E5FC", border: "7px solid #795548", borderRadius: 10 }} />
    <div style={{ position: "absolute", left: 166, top: 190, width: 8, height: 250, background: "#795548" }} />
    <div style={{ position: "absolute", left: 70, top: 308, width: 200, height: 8, background: "#795548" }} />
    {!night && <div style={{ position: "absolute", left: 105, top: 225, width: 70, height: 70, background: "#FFEB3B", border: "5px solid #FF9800", borderRadius: "50%" }} />}
    {night && <div style={{ position: "absolute", left: 110, top: 230, width: 56, height: 56, background: "#ECEFF1", borderRadius: "50%" }} />}
    {/* foto wisuda berbingkai */}
    <div style={{ position: "absolute", left: 430, top: 200, width: 190, height: 230, background: "#fff", border: "8px solid #5D4037", borderRadius: 8 }}>
      <div style={{ position: "absolute", left: 55, top: 34, width: 64, height: 64, background: "#FFCCBC", border: "4px solid #111", borderRadius: "50%" }} />
      <div style={{ position: "absolute", left: 38, top: 22, width: 98, height: 20, background: "#111", transform: "rotate(-4deg)" }} />
      <div style={{ position: "absolute", left: 34, top: 108, width: 106, height: 92, background: "#263238", borderRadius: "40px 40px 0 0" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 19, color: "#5D4037" }}>WISUDA 2016</div>
    </div>
    {/* jam dinding */}
    <div style={{ position: "absolute", left: 680, top: 215, width: 110, height: 110, background: "#fff", border: "7px solid #37474F", borderRadius: "50%" }} />
    <div style={{ position: "absolute", left: 731, top: 242, width: 7, height: 32, background: "#111", borderRadius: 4 }} />
    <div style={{ position: "absolute", left: 731, top: 268, width: 7, height: 40, background: "#D32F2F", borderRadius: 4, transform: "rotate(120deg)", transformOrigin: "top center" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 210, height: 26, background: "#A1887F", borderTop: "4px solid #795548" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 210, background: night ? "#455A64" : "#BCAAA4" }} />
  </AbsoluteFill>
);
// LAPISAN DEPAN: tanaman + tirai tepi (bergerak paling cepat, sedikit blur)
const Fore: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: -30, top: 0, width: 74, height: 1280, background: "repeating-linear-gradient(90deg,#C2185B 0 18px,#AD1457 18px 36px)", opacity: 0.92, filter: "blur(1.5px)" }} />
    <div style={{ position: "absolute", right: -30, top: 0, width: 74, height: 1280, background: "repeating-linear-gradient(90deg,#AD1457 0 18px,#C2185B 18px 36px)", opacity: 0.92, filter: "blur(1.5px)" }} />
    <div style={{ position: "absolute", left: 26, bottom: 60, width: 110, height: 90, background: "#C8734A", border: "5px solid #111", borderRadius: "0 0 34px 34px", filter: "blur(1px)" }} />
    {[0, 1, 2, 3, 4].map((i) => (
      <div key={i} style={{ position: "absolute", left: 38 + i * 20, bottom: 140, width: 26, height: 120 + (i % 3) * 36, background: "#2E7D32", borderRadius: 999, transform: `rotate(${-24 + i * 12}deg)`, transformOrigin: "bottom center", filter: "blur(1px)" }} />
    ))}
  </AbsoluteFill>
);
// HP besar dengan layar grup chat
const Phone: React.FC<{ left: number; top: number; width: number; title: string; children: React.ReactNode; shake?: number }> =
  ({ left, top, width, title, children, shake = 0 }) => (
    <div style={{ position: "absolute", left, top, width, height: width * 1.9, background: "#263238", border: "7px solid #111", borderRadius: 36, transform: `rotate(${shake}deg)`, zIndex: 3, boxShadow: "0 14px 30px rgba(0,0,0,0.35)" }}>
      <div style={{ position: "absolute", inset: 12, background: "#ECE5DD", borderRadius: 26, overflow: "hidden" }}>
        <div style={{ background: "#075E54", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 25, padding: "14px 18px" }}>{title}</div>
        <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
      </div>
    </div>
  );
const Chat: React.FC<{ text: string; mine?: boolean; small?: string }> = ({ text, mine, small }) => (
  <div style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "88%", background: mine ? "#DCF8C6" : "#fff", borderRadius: 16, padding: "10px 14px", fontFamily: FONT, fontWeight: 700, fontSize: 23, color: "#111", lineHeight: 1.25, boxShadow: "0 2px 4px rgba(0,0,0,0.18)" }}>
    {small && <div style={{ fontSize: 18, color: "#C2185B", fontWeight: 800 }}>{small}</div>}{text}
  </div>
);
const CatSuit: React.FC = () => (
  <div style={{ alignSelf: "flex-start", background: "#fff", borderRadius: 16, padding: 12, boxShadow: "0 2px 4px rgba(0,0,0,0.18)" }}>
    <div style={{ position: "relative", width: 190, height: 190, background: "#FFF3E0", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 48, top: 30, width: 94, height: 84, background: "#FF9800", border: "5px solid #111", borderRadius: "46%" }} />
      <div style={{ position: "absolute", left: 50, top: 8, width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderBottom: "34px solid #FF9800" }} />
      <div style={{ position: "absolute", left: 104, top: 8, width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderBottom: "34px solid #FF9800" }} />
      <div style={{ position: "absolute", left: 72, top: 62, width: 13, height: 13, background: "#111", borderRadius: "50%" }} />
      <div style={{ position: "absolute", left: 106, top: 62, width: 13, height: 13, background: "#111", borderRadius: "50%" }} />
      <div style={{ position: "absolute", left: 40, top: 118, width: 110, height: 76, background: "#263238", borderRadius: "26px 26px 0 0" }} />
      <div style={{ position: "absolute", left: 82, top: 118, width: 26, height: 60, background: "#fff" }} />
      <div style={{ position: "absolute", left: 90, top: 122, width: 10, height: 44, background: "#D32F2F" }} />
    </div>
    <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 20, color: "#555", marginTop: 6 }}>📷 foto_terkirim.jpg</div>
  </div>
);
const Sofa: React.FC = () => (
  <div style={{ position: "absolute", left: 70, bottom: 215, width: 580, height: 120, background: "#7E57C2", border: "6px solid #111", borderRadius: 36, zIndex: 1 }}>
    <div style={{ position: "absolute", left: 18, top: -70, width: 544, height: 92, background: "#9575CD", border: "6px solid #111", borderRadius: 36 }} />
  </div>
);

const SceneShell: React.FC<{ idx: number; night?: boolean; big?: string; bigTop?: number; mid: (f: number) => React.ReactNode }> =
  ({ idx, night, big, bigTop, mid }) => {
    const f = useCurrentFrame(), dur = DURS[idx];
    return (
      <AbsoluteFill style={{ opacity: fadeIO(f, dur, idx), background: "#1a1409" }}>
        <Layer depth={0.35} frame={f} dur={dur} scene={idx}><Back night={night} /></Layer>
        <Layer depth={1} frame={f} dur={dur} scene={idx}>{mid(f)}</Layer>
        <Layer depth={1.9} frame={f} dur={dur} scene={idx}><Fore /></Layer>
        <Badge />
        {big && <BigText opacity={interpolate(f, [10, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} top={bigTop}>{big}</BigText>}
      </AbsoluteFill>
    );
  };

const Scene1: React.FC = () => (
  <SceneShell idx={0} big="SEPI 10 TAHUN..." mid={(f) => (
    <>
      <Sofa />
      <div style={charWrap(150, 300, 330)}><Stick costume="budi" pose="phone" frame={f} mouth="flat" /></div>
      <Phone left={420} top={370} width={260} title="🎓 Alumni 2016 (48)">
        <Chat small="Rina" text="HBD yaaa 🎂" />
        <Chat small="Dodi" text="Telat 3 bulan 😅" />
        <div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 20, color: "#888" }}>— 8 bulan lalu —</div>
      </Phone>
      <span style={{ position: "absolute", left: 470, top: 250, fontFamily: FONT, fontWeight: 900, fontSize: 54, color: "#78909C" }}>Zzz</span>
    </>
  )} />
);
const Scene2: React.FC = () => (
  <SceneShell idx={1} big="FOTO SIAPA INI?!" mid={(f) => (
    <>
      <Sofa />
      <div style={charWrap(110, 300, 330)}><Stick costume="budi" pose="phone" frame={f} mouth="worried" /></div>
      <Phone left={400} top={340} width={290} title="🎓 Alumni 2016 (48)" shake={Math.sin(f * 0.9) * 1.6}>
        <CatSuit />
      </Phone>
      <span style={{ position: "absolute", left: 360, top: 230, fontFamily: FONT, fontWeight: 900, fontSize: 84, color: "#D32F2F", transform: "rotate(-10deg)", zIndex: 6 }}>?!</span>
    </>
  )} />
);
const Scene3: React.FC = () => (
  <SceneShell idx={2} big="GRUPNYA MELEDAK! 💥" mid={(f) => {
    const n = Math.min(6, 1 + Math.floor(f / 16));
    const msgs = ["WKWKWK 😂", "Kucing siapa itu?!", "Halo semuaaa!", "Lama nggak muncul!", "Apa kabar kalian?", "Kumpul yuk!!"];
    return (
      <>
        <Sofa />
        <div style={charWrap(90, 300, 330)}><Stick costume="budi" pose="phone" frame={f} mouth="smile" /></div>
        <Phone left={380} top={320} width={300} title="🎓 Alumni 2016 (48)" shake={Math.sin(f * 1.4) * 2}>
          {msgs.slice(0, n).map((m, i) => <Chat key={i} text={m} mine={i % 3 === 2} small={["Rina", "Dodi", "Budi", "Sari", "Agus", "Rina"][i]} />)}
        </Phone>
        <div style={{ position: "absolute", left: 540, top: 262, background: "#D32F2F", color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 34, padding: "6px 20px", borderRadius: 999, border: "4px solid #fff", zIndex: 6 }}>{Math.min(999, 12 + f * 9)} pesan</div>
      </>
    );
  }} />
);
const Scene4: React.FC = () => (
  <SceneShell idx={3} big="REUNI! WAJIB DATANG!" mid={(f) => (
    <>
      <Sofa />
      <div style={charWrap(90, 300, 330)}><Stick costume="budi" pose="phone" frame={f} mouth="smile" /></div>
      <Phone left={380} top={340} width={300} title="🎓 Alumni 2016 (48)">
        <Chat small="Dodi (Ketua)" text="REUNI! Bulan depan! Semua WAJIB datang, titik! 🎉" />
        <Chat small="Sari" text="GASSS 🔥" />
        <Chat small="Agus" text="Siap, bawa istri!" />
      </Phone>
    </>
  )} />
);
const Scene5: React.FC = () => (
  <SceneShell idx={4} big="EMAK IKUT YA!" mid={(f) => (
    <>
      <Sofa />
      <div style={charWrap(120, 300, 330)}><Stick costume="budi" pose="phone" frame={f} mouth="worried" /></div>
      <div style={charWrap(400, 285, 330)}><Stick costume="emak" pose="standHips" frame={f} mouth="smile" /></div>
      <div style={{ position: "absolute", left: 330, top: 300, width: 330, background: "#fff", border: "5px solid #C2185B", borderRadius: 22, padding: "14px 18px", fontFamily: FONT, fontWeight: 800, fontSize: 27, color: "#111", zIndex: 5 }}>
        Bawa pasangan? Emak ikut saja, biar ramai!
      </div>
    </>
  )} />
);
const Scene6: React.FC = () => (
  <SceneShell idx={5} big="BUKAN ARISAN RT, MAK!" mid={(f) => (
    <>
      <Sofa />
      <div style={charWrap(120, 300, 330)}><Stick costume="budi" pose="stand" frame={f} mouth="worried" /></div>
      <div style={charWrap(400, 285, 330)}><Stick costume="emak" pose="standHips" frame={f} mouth="flat" /></div>
      <span style={{ position: "absolute", left: 360, top: 280, fontSize: 90, zIndex: 5 }}>😅</span>
    </>
  )} />
);
const Scene7: React.FC = () => (
  <SceneShell idx={6} night big="SEPI LAGI..." mid={(f) => (
    <>
      <Sofa />
      <div style={charWrap(150, 300, 330)}><Stick costume="budi" pose="phone" frame={f} mouth="flat" /></div>
      <Phone left={420} top={370} width={260} title="🎓 Alumni 2016 (48)">
        <Chat small="Dodi" text="Jadi reuni nggak nih?" />
        <div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 20, color: "#888" }}>— dibaca 47 orang —</div>
        <div style={{ textAlign: "center", fontSize: 54 }}>🦗</div>
      </Phone>
      {f > DURS[6] - 62 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, display: "flex", justifyContent: "center", zIndex: 7 }}>
          <span style={{ background: "#263238", color: "#FFD54F", fontFamily: FONT, fontWeight: 800, fontSize: 34, padding: "12px 30px", borderRadius: 999, border: "4px solid #FFD54F" }}>Besok: Budi Jadi Fotografer 📸</span>
        </div>
      )}
    </>
  )} />
);

const PARTS = [
  { start: STARTS[0], dur: AUDIO_FRAMES[0], speaker: "NARASI", phrases: [
    { text: "Grup alumni Budi sepi sepuluh tahun.", words: 6 },
    { text: "Isinya cuma ucapan ulang tahun... itu pun telat.", words: 8 } ] },
  { start: STARTS[1], dur: AUDIO_FRAMES[1], speaker: "BUDI", phrases: [
    { text: "Eh, ada yang kirim foto? Siapa ini...", words: 8 },
    { text: "kok foto kucing pakai jas?", words: 5 } ] },
  { start: STARTS[2], dur: AUDIO_FRAMES[2], speaker: "NARASI", phrases: [
    { text: "Satu foto salah kirim,", words: 4 },
    { text: "dan grup yang mati suri langsung meledak!", words: 7 } ] },
  { start: STARTS[3], dur: AUDIO_FRAMES[3], speaker: "TEMAN", phrases: [
    { text: "Reuni! Bulan depan!", words: 3 },
    { text: "Semua wajib datang, titik!", words: 4 } ] },
  { start: STARTS[4], dur: AUDIO_FRAMES[4], speaker: "EMAK", phrases: [
    { text: "Budi, reuni itu bawa pasangan ya?", words: 6 },
    { text: "Emak ikut saja, biar ramai!", words: 5 } ] },
  { start: STARTS[5], dur: AUDIO_FRAMES[5], speaker: "BUDI", phrases: [
    { text: "Mak, ini reuni alumni...", words: 4 },
    { text: "bukan arisan RT!", words: 3 } ] },
  { start: STARTS[6], dur: AUDIO_FRAMES[6], speaker: "NARASI", phrases: [
    { text: "Seminggu dibahas heboh...", words: 3 },
    { text: "lalu grupnya sepi lagi,", words: 4 },
    { text: "seperti tidak terjadi apa-apa.", words: 4 } ] },
];
const SPEAKER_STYLE: Record<string, { bg: string }> = { NARASI: { bg: "#5D4037" }, BUDI: { bg: "#1565C0" }, EMAK: { bg: "#C2185B" }, TEMAN: { bg: "#795548" } };
const GOLD = new Set(["tahun.", "telat.", "foto?", "jas?", "kirim,", "meledak!", "Reuni!", "titik!", "ya?", "ramai!", "alumni...", "RT!", "heboh...", "lagi,", "apa-apa."]);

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
          <div style={{ position: "absolute", left: 36, right: 36, bottom: 54, display: "flex", flexDirection: "column", alignItems: "center", zIndex: 9 }}>
            <div style={{ background: sp.bg, color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 22, padding: "4px 16px", borderRadius: 999, border: "2px solid #fff", marginBottom: 8 }}>{part.speaker}</div>
            <div style={{ background: "rgba(20,14,6,0.55)", borderRadius: 18, padding: "14px 22px", fontFamily: FONT, fontWeight: 800, fontSize: 33, lineHeight: 1.3, textAlign: "center", maxWidth: 640 }}>
              {words.map((w, wi) => (
                <span key={wi} style={{ color: wi < spoken ? (GOLD.has(w) ? "#FFD54F" : "#FFFFFF") : "rgba(255,255,255,0.42)" }}>
                  {w}{wi < words.length - 1 ? " " : ""}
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

export const KomediAlumni: React.FC = () => (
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
