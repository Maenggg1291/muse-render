import React from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  interpolate,
} from 'remotion';
import {
  SCENES,
  getSceneOpacity,
  getCameraState,
  WIDTH,
  HEIGHT,
} from './lighthouse/sceneConfig';
import {
  FarSkyLayer,
  MidSeaLayer,
  MainLighthouseLayer,
  WestLandingWaveLayer,
  ForegroundLayer,
  MistLayer,
} from './lighthouse/ParallaxLayers';
import {WatchroomScene, EmptyQuartersScene} from './lighthouse/InteriorScenes';
import {Captions} from './lighthouse/Captions';

// Deterministic coastal drizzle streaks for Night File atmosphere
const RAIN_DROPS = Array.from({length: 34}, (_, i) => ({
  x: (i * 97) % (WIDTH + 140) - 70,
  yOffset: (i * 173) % HEIGHT,
  len: 28 + (i % 5) * 14,
  speed: 18 + (i % 4) * 7,
  opacity: 0.1 + (i % 4) * 0.045,
}));

const RainOverlay = ({frame, intensity}) => {
  if (intensity <= 0.02) return null;
  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 25,
        opacity: intensity,
      }}
    >
      {RAIN_DROPS.map((d, i) => {
        const y = ((d.yOffset + frame * d.speed) % (HEIGHT + 120)) - 60;
        const x = ((d.x - frame * (d.speed * 0.22)) % (WIDTH + 160) + (WIDTH + 160)) % (WIDTH + 160) - 80;
        return (
          <line
            key={i}
            x1={x}
            y1={y}
            x2={x - d.len * 0.22}
            y2={y + d.len}
            stroke="#b6d2ec"
            strokeWidth={1.1}
            strokeLinecap="round"
            opacity={d.opacity}
          />
        );
      })}
    </svg>
  );
};

/**
 * Small subtle opening title: "THE LIGHTHOUSE"
 * Only non-caption text in the entire composition, shown gently at the start.
 */
const OpeningTitle = ({frame}) => {
  if (frame > 225) return null;
  const opacity = interpolate(frame, [0, 18, 170, 215], [0.85, 0.94, 0.94, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(frame, [0, 215], [0, -8], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        top: 112,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 40,
        opacity,
        transform: `translateY(${translateY.toFixed(2)}px)`,
      }}
    >
      <div
        style={{
          fontFamily:
            '"Inter", "Helvetica Neue", "Segoe UI", Arial, sans-serif',
          fontSize: 21,
          fontWeight: 700,
          letterSpacing: '0.42em',
          color: '#e2ecf7',
          textShadow:
            '0 2px 14px rgba(0, 0, 0, 0.92), 0 0 24px rgba(245, 158, 11, 0.22)',
          paddingLeft: '0.42em',
        }}
      >
        THE LIGHTHOUSE
      </div>
      <div
        style={{
          marginTop: 10,
          width: 58,
          height: 2,
          borderRadius: 2,
          background:
            'linear-gradient(90deg, rgba(245,158,11,0) 0%, rgba(251,191,36,0.85) 50%, rgba(245,158,11,0) 100%)',
        }}
      />
    </div>
  );
};

const SceneRenderer = ({scene, frame}) => {
  const cam = getCameraState(scene, frame);
  const {localFrame, progress} = cam;

  switch (scene.id) {
    // BEAT 1: Opening — Three keepers vanish, tower goes completely dark (0.00s - 7.83s)
    case 'opening': {
      // Three silhouetted keepers fade into sea-mist as "three lighthouse keepers vanished" plays
      const keepersOpacity = interpolate(frame, [35, 65, 148], [0.88, 0.92, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      // Rotating beam flickers and dies out as "leaving their tower completely dark" plays
      const flicker =
        frame >= 152 && frame <= 186
          ? 0.5 + 0.5 * Math.sin(frame * 1.7)
          : 1;
      const baseBeam = interpolate(frame, [0, 150, 194], [0.85, 0.78, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const beamIntensity = baseBeam * flicker;

      return (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <FarSkyLayer
            cam={cam}
            frame={frame}
            moonX={455}
            moonY={390}
            moonOpacity={0.92}
            stormIntensity={0.55}
          />
          <MidSeaLayer
            cam={cam}
            frame={frame}
            horizonY={895}
            roughness={1.15}
            moonReflectionX={455}
          />
          <MainLighthouseLayer
            cam={cam}
            frame={frame}
            towerX={695}
            towerBaseY={945}
            towerScale={1.03}
            beamIntensity={beamIntensity}
            beamSpeed={0.048}
            beamPhase={0.4}
            keepersMode="vanishing"
            keepersOpacity={keepersOpacity}
          />
          <ForegroundLayer cam={cam} frame={frame} waveViolence={1.15} />
          <MistLayer
            cam={cam}
            frame={frame}
            density={0.78}
            windSpeed={1.15}
            amberTint={beamIntensity * 0.6}
          />
        </AbsoluteFill>
      );
    }

    // BEAT 2: Eilean Mor, Flannan Isles & 3 Keepers on Duty (7.83s - 26.73s)
    case 'eileanMor': {
      // Active lighthouse barely a year old — bright rotating Fresnel beam
      const beamIntensity = interpolate(localFrame, [0, 42], [0.45, 0.96], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      // Keepers emerge onto the rocky ridge around "On duty were..." (~16s / frame 480)
      const keepersOpacity = interpolate(frame, [455, 505], [0, 0.96], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      let activeKeeperIndex = -1;
      if (frame >= 518 && frame < 572) activeKeeperIndex = 0; // James Ducat
      else if (frame >= 572 && frame < 608) activeKeeperIndex = 1; // Thomas Marshall
      else if (frame >= 608) activeKeeperIndex = 2; // Donald McArthur

      return (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <FarSkyLayer
            cam={cam}
            frame={frame}
            moonX={780}
            moonY={370}
            moonOpacity={0.95}
            stormIntensity={0.35}
          />
          <MidSeaLayer
            cam={cam}
            frame={frame}
            horizonY={880}
            roughness={0.95}
            moonReflectionX={780}
          />
          <MainLighthouseLayer
            cam={cam}
            frame={frame}
            towerX={660}
            towerBaseY={930}
            towerScale={0.96}
            beamIntensity={beamIntensity}
            beamSpeed={0.044}
            beamPhase={1.1}
            keepersMode="trio"
            keepersOpacity={keepersOpacity}
            activeKeeperIndex={activeKeeperIndex}
          />
          <ForegroundLayer cam={cam} frame={frame} waveViolence={0.95} />
          <MistLayer
            cam={cam}
            frame={frame}
            density={0.68}
            windSpeed={0.95}
            amberTint={0.65}
          />
        </AbsoluteFill>
      );
    }

    // BEAT 3A: Watchroom Interior — Last log, chalked slate, trimmed lamp & lens (26.73s - 42.83s)
    case 'watchroom':
      return <WatchroomScene cam={cam} frame={frame} localFrame={localFrame} />;

    // BEAT 3B: Midnight Passing Steamer sees no light at all (42.83s - 49.17s)
    case 'steamer':
      return (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <FarSkyLayer
            cam={cam}
            frame={frame}
            moonX={515}
            moonY={385}
            moonOpacity={0.68}
            stormIntensity={0.72}
            skyTop="#030710"
            skyMid="#0a1526"
            skyHorizon="#15263a"
          />
          <MidSeaLayer
            cam={cam}
            frame={frame}
            horizonY={885}
            roughness={1.25}
            moonReflectionX={515}
            steamerProgress={progress}
          />
          <MainLighthouseLayer
            cam={cam}
            frame={frame}
            towerX={765}
            towerBaseY={955}
            towerScale={0.92}
            beamIntensity={0} // Completely dark tower!
            keepersMode="none"
          />
          <ForegroundLayer cam={cam} frame={frame} waveViolence={1.25} />
          <MistLayer
            cam={cam}
            frame={frame}
            density={0.84}
            windSpeed={1.35}
            amberTint={0}
          />
        </AbsoluteFill>
      );

    // BEAT 4A: Relief Tender Hesperus Arrives & Joseph Moore Ascends (49.17s - 55.50s)
    case 'hesperus':
      return (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <FarSkyLayer
            cam={cam}
            frame={frame}
            moonX={420}
            moonY={375}
            moonOpacity={0.85}
            stormIntensity={0.5}
          />
          <MidSeaLayer
            cam={cam}
            frame={frame}
            horizonY={895}
            roughness={1.1}
            moonReflectionX={420}
            showHesperus
            hesperusProgress={progress}
          />
          <MainLighthouseLayer
            cam={cam}
            frame={frame}
            towerX={715}
            towerBaseY={942}
            towerScale={1.0}
            beamIntensity={0}
            keepersMode="moore"
            keepersOpacity={1}
            mooreProgress={progress}
          />
          <ForegroundLayer cam={cam} frame={frame} waveViolence={1.05} />
          <MistLayer
            cam={cam}
            frame={frame}
            density={0.74}
            windSpeed={1.0}
            amberTint={0.18}
          />
        </AbsoluteFill>
      );

    // BEAT 4B: Empty Quarters — Empty beds, dead fire, stopped clocks, missing coats (55.50s - 63.93s)
    case 'emptyQuarters':
      return (
        <EmptyQuartersScene cam={cam} frame={frame} localFrame={localFrame} />
      );

    // BEAT 5: Investigator Muirhead — Huge Rogue Wave at West Landing (63.93s - 72.50s)
    case 'rogueWave': {
      // Subtle muffled storm sheet-lightning pulses (never harsh whiteout)
      const pulse1 = Math.max(0, 1 - Math.abs(localFrame - 58) / 14);
      const pulse2 = Math.max(0, 1 - Math.abs(localFrame - 156) / 18);
      const lightningFlash = Math.min(1, pulse1 * 0.75 + pulse2 * 0.9);

      return (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <FarSkyLayer
            cam={cam}
            frame={frame}
            moonX={410}
            moonY={355}
            moonOpacity={0.58}
            stormIntensity={0.95}
            lightningFlash={lightningFlash}
            skyTop="#040812"
            skyMid="#0b1729"
            skyHorizon="#192d44"
          />
          <MidSeaLayer
            cam={cam}
            frame={frame}
            horizonY={865}
            roughness={1.85}
            moonReflectionX={410}
          />
          <WestLandingWaveLayer
            cam={cam}
            frame={frame}
            localFrame={localFrame}
          />
          <ForegroundLayer cam={cam} frame={frame} waveViolence={1.9} />
          <MistLayer
            cam={cam}
            frame={frame}
            density={0.88}
            windSpeed={2.25}
            amberTint={0}
          />
        </AbsoluteFill>
      );
    }

    // BEAT 6: Epilogue — No bodies found, lighthouse waiting for three keepers who never came back (72.50s - 83.33s)
    case 'epilogue': {
      // Lonely amber gleam slowly kindles inside the ready lantern room near "ready for nightfall"
      const beamIntensity = interpolate(frame, [2290, 2385], [0, 0.62], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

      return (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <FarSkyLayer
            cam={cam}
            frame={frame}
            moonX={505}
            moonY={365}
            moonOpacity={0.98}
            stormIntensity={0.28}
            skyTop="#060e1c"
            skyMid="#11233b"
            skyHorizon="#213a54"
          />
          <MidSeaLayer
            cam={cam}
            frame={frame}
            horizonY={895}
            roughness={0.82}
            moonReflectionX={505}
          />
          <MainLighthouseLayer
            cam={cam}
            frame={frame}
            towerX={665}
            towerBaseY={935}
            towerScale={0.98}
            beamIntensity={beamIntensity}
            beamSpeed={0.028}
            beamPhase={-0.7}
            keepersMode="none"
          />
          <ForegroundLayer cam={cam} frame={frame} waveViolence={0.85} />
          <MistLayer
            cam={cam}
            frame={frame}
            density={0.68}
            windSpeed={0.78}
            amberTint={beamIntensity * 0.55}
          />
        </AbsoluteFill>
      );
    }

    default:
      return null;
  }
};

export const ZelvaLighthouse = () => {
  const frame = useCurrentFrame();

  // Compute weather drizzle intensity smoothly per narrative beat (gentler indoors)
  const rainIntensity = interpolate(
    frame,
    [0, 235, 800, 825, 1275, 1300, 1655, 1680, 1905, 1935, 2170, 2210, 2500],
    [0.65, 0.45, 0.35, 0.08, 0.08, 0.68, 0.48, 0.06, 0.06, 0.95, 0.92, 0.35, 0.25],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#060d18',
        overflow: 'hidden',
      }}
    >
      {/* Full narration audio from frame 0 */}
      <Audio src={staticFile('narration-lighthouse.mp3')} />

      {/* Layered 2.5D parallax scenes with smooth overlap crossfades (zero black frames) */}
      {SCENES.map((scene) => {
        const opacity = getSceneOpacity(scene, frame);
        if (opacity <= 0) return null;
        return (
          <AbsoluteFill key={scene.id} style={{opacity}}>
            <SceneRenderer scene={scene} frame={frame} />
          </AbsoluteFill>
        );
      })}

      {/* Coastal storm rain streaks */}
      <RainOverlay frame={frame} intensity={rainIntensity} />

      {/* Night File cinematic vignette framing */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 30,
          background:
            'radial-gradient(ellipse 76% 70% at 50% 46%, rgba(6, 13, 24, 0) 48%, rgba(4, 9, 17, 0.52) 86%, rgba(2, 6, 12, 0.82) 100%)',
        }}
      />

      {/* Subtle Night File cold-slate atmospheric color grade */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 31,
          background:
            'linear-gradient(180deg, rgba(14, 34, 58, 0.14) 0%, rgba(10, 22, 38, 0.04) 50%, rgba(4, 10, 18, 0.28) 100%)',
        }}
      />

      {/* Small opening title "THE LIGHTHOUSE" only */}
      <OpeningTitle frame={frame} />

      {/* Synchronized word-by-word captions in Shorts safe zone */}
      <Captions />
    </AbsoluteFill>
  );
};
