import {interpolate, Easing} from 'remotion';
import {WORDS} from '../words_lighthouse';

export const FPS = 30;
export const WIDTH = 720;
export const HEIGHT = 1280;
export const TOTAL_FRAMES = 2500;

/**
 * Six narrative beats aligned strictly to script-lighthouse.txt and WORDS timestamps:
 * 1. Opening — Vanished keepers, tower goes dark (0.00s – 7.83s)
 * 2. Eilean Mor — Flannan Isles, Outer Hebrides, 3 keepers on duty (7.83s – 26.73s)
 * 3A. Watchroom — Last log entries, chalked slate, trimmed lamp & lens (26.73s – 42.83s)
 * 3B. Midnight Steamer — Passing steamer sees no light at all (42.83s – 49.17s)
 * 4A. Hesperus Arrives — Relief tender arrives, Joseph Moore climbs up (49.17s – 55.50s)
 * 4B. Empty Station — Empty beds, dead fire, stopped clocks, missing coats (55.50s – 63.93s)
 * 5. West Landing Wave — Muirhead's conclusion, huge wave sweeps them away (63.93s – 72.50s)
 * 6. Epilogue — No bodies found, lighthouse waiting for nightfall (72.50s – 83.33s)
 */
export const SCENES = [
  {
    id: 'opening',
    beat: 1,
    start: 0,
    end: 235,
    fadeIn: 0, // Never black at frame 0
    fadeOut: 22,
    camera: {
      x0: -38,
      x1: 26,
      y0: 26,
      y1: -22,
      zoom0: 1.01,
      zoom1: 1.15,
      rot0: -0.35,
      rot1: 0.25,
    },
  },
  {
    id: 'eileanMor',
    beat: 2,
    start: 235,
    end: 802,
    fadeIn: 22,
    fadeOut: 24,
    camera: {
      x0: -78,
      x1: 76,
      y0: -12,
      y1: 14,
      zoom0: 1.07,
      zoom1: 1.13,
      rot0: 0.25,
      rot1: -0.3,
    },
  },
  {
    id: 'watchroom',
    beat: 3,
    start: 802,
    end: 1285,
    fadeIn: 24,
    fadeOut: 22,
    camera: {
      x0: 62,
      x1: -64,
      y0: 20,
      y1: -16,
      zoom0: 1.02,
      zoom1: 1.16,
      rot0: -0.2,
      rot1: 0.35,
    },
  },
  {
    id: 'steamer',
    beat: 3,
    start: 1285,
    end: 1475,
    fadeIn: 22,
    fadeOut: 22,
    camera: {
      x0: -68,
      x1: 68,
      y0: 8,
      y1: -10,
      zoom0: 1.13,
      zoom1: 1.03,
      rot0: 0.3,
      rot1: -0.25,
    },
  },
  {
    id: 'hesperus',
    beat: 4,
    start: 1475,
    end: 1665,
    fadeIn: 22,
    fadeOut: 24,
    camera: {
      x0: 36,
      x1: -28,
      y0: 44,
      y1: -26,
      zoom0: 1.01,
      zoom1: 1.15,
      rot0: -0.25,
      rot1: 0.2,
    },
  },
  {
    id: 'emptyQuarters',
    beat: 4,
    start: 1665,
    end: 1918,
    fadeIn: 24,
    fadeOut: 22,
    camera: {
      x0: -74,
      x1: 74,
      y0: -10,
      y1: 12,
      zoom0: 1.03,
      zoom1: 1.14,
      rot0: 0.15,
      rot1: -0.2,
    },
  },
  {
    id: 'rogueWave',
    beat: 5,
    start: 1918,
    end: 2175,
    fadeIn: 22,
    fadeOut: 24,
    camera: {
      x0: 66,
      x1: -60,
      y0: -32,
      y1: 28,
      zoom0: 1.02,
      zoom1: 1.21,
      rot0: -0.45,
      rot1: 0.6,
    },
  },
  {
    id: 'epilogue',
    beat: 6,
    start: 2175,
    end: TOTAL_FRAMES,
    fadeIn: 24,
    fadeOut: 0, // Hold richly lit final frame to end (no black frame)
    camera: {
      x0: -28,
      x1: 18,
      y0: 24,
      y1: -20,
      zoom0: 1.18,
      zoom1: 1.0,
      rot0: 0.25,
      rot1: 0.0,
    },
  },
];

/**
 * Returns scene visibility opacity (0..1) using crossfade overlap so the
 * composition NEVER drops to black between beats.
 * Outgoing scene holds at full opacity underneath while incoming scene fades in.
 */
export function getSceneOpacity(scene, frame) {
  const idx = SCENES.findIndex((s) => s.id === scene.id);
  const nextScene = idx < SCENES.length - 1 ? SCENES[idx + 1] : null;
  const holdOut = nextScene ? nextScene.fadeIn : 0;

  if (frame < scene.start || frame >= scene.end + holdOut) {
    return 0;
  }

  if (scene.fadeIn > 0 && frame < scene.start + scene.fadeIn) {
    return interpolate(
      frame,
      [scene.start, scene.start + scene.fadeIn],
      [0, 1],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      },
    );
  }

  return 1;
}

/**
 * Computes virtual 2.5D camera state (x, y, zoom, rotate) for a scene at a frame.
 * Includes subtle organic camera breathing so the frame always feels alive.
 */
export function getCameraState(scene, frame) {
  const idx = SCENES.findIndex((s) => s.id === scene.id);
  const nextScene = idx < SCENES.length - 1 ? SCENES[idx + 1] : null;
  const totalSpan = scene.end + (nextScene ? nextScene.fadeIn : 0) - scene.start;
  const localFrame = Math.max(0, frame - scene.start);
  const rawProgress = Math.min(1, localFrame / Math.max(1, totalSpan));

  // Smooth S-curve progress with slight linear base so motion never stalls at edges
  const eased =
    rawProgress * 0.35 + Easing.inOut(Easing.sin)(rawProgress) * 0.65;

  const {x0, x1, y0, y1, zoom0, zoom1, rot0, rot1} = scene.camera;

  // Gentle organic breathing micro-drift
  const breathX = Math.sin(frame * 0.028 + scene.beat) * 3.5;
  const breathY = Math.cos(frame * 0.022 + scene.beat * 1.7) * 2.5;

  // Storm impact shake during the rogue wave crest in Beat 5
  let shakeX = 0;
  let shakeY = 0;
  if (scene.id === 'rogueWave' && frame >= 2030 && frame <= 2140) {
    const intensity = Math.sin(
      interpolate(frame, [2030, 2140], [0, Math.PI], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    );
    shakeX = Math.sin(frame * 1.9) * 11 * intensity;
    shakeY = Math.cos(frame * 2.3) * 8 * intensity;
  }

  return {
    x: x0 + (x1 - x0) * eased + breathX + shakeX,
    y: y0 + (y1 - y0) * eased + breathY + shakeY,
    zoom: zoom0 + (zoom1 - zoom0) * eased,
    rot: rot0 + (rot1 - rot0) * eased,
    progress: rawProgress,
    localFrame,
  };
}

/**
 * Generates CSS transform for a 2.5D parallax plane.
 * depthFactor:
 *   0.15 = Far sky / moon / clouds
 *   0.45 = Mid sea / distant islands / back wall
 *   1.00 = Main subject (lighthouse, keepers, table, clock)
 *   1.70 = Foreground blurred rocks / waves / doorway
 *   1.90 = Mist passing IN FRONT of subject
 */
export function getParallaxTransform(cam, depthFactor, extraX = 0, extraY = 0) {
  const tx = -cam.x * depthFactor + extraX;
  const ty = -cam.y * depthFactor + extraY;
  // Scale responds proportionally to depth for genuine perspective dolly feel
  const zoomResponse = 0.25 + depthFactor * 0.75;
  const scale = 1 + (cam.zoom - 1) * zoomResponse;
  const rot = cam.rot * Math.min(1, 0.35 + depthFactor * 0.5);
  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
}

/**
 * Builds crisp, Shorts-friendly caption phrase groups covering ALL 198 words
 * in src/words_lighthouse.js without skipping or altering a single word.
 */
export function buildCaptionGroups() {
  const groups = [];
  let start = 0;

  while (start < WORDS.length) {
    let end = start;
    let charCount = 0;

    while (end < WORDS.length) {
      const [word, wStart, wEnd] = WORDS[end];
      const nextWord = end + 1 < WORDS.length ? WORDS[end + 1] : null;
      const wordCount = end - start + 1;
      const nextCharCount = charCount + word.length + (wordCount > 1 ? 1 : 0);

      // If adding this word exceeds compact 2-line budget, stop before it (when we have >= 2 words)
      if (wordCount > 1 && (wordCount > 5 || nextCharCount > 32)) {
        break;
      }

      charCount = nextCharCount;
      end += 1;

      const endsSentence = /[.!?]$/.test(word);
      const endsClause = /[,;:]$/.test(word);
      const pauseAfter = nextWord ? nextWord[1] - wEnd : 99;

      if (endsSentence || pauseAfter > 0.48) {
        break;
      }
      if (endsClause && wordCount >= 3) {
        break;
      }
      if (wordCount >= 5) {
        break;
      }
    }

    // Avoid tiny 1-word orphan before sentence end if we can merge? No, keep exact order;
    // only check if remaining words in same sentence is 1 tiny word and current group <= 4 words.
    if (
      end < WORDS.length &&
      end - start <= 4 &&
      /[.!?]$/.test(WORDS[end][0]) &&
      charCount + 1 + WORDS[end][0].length <= 36
    ) {
      const prevEnd = WORDS[end - 1][2];
      const nextStart = WORDS[end][1];
      if (nextStart - prevEnd < 0.35) {
        end += 1;
      }
    }

    groups.push({
      startIdx: start,
      endIdx: end,
      startTime: start === 0 ? 0 : WORDS[start][1],
      endTime: WORDS[end - 1][2],
    });
    start = end;
  }

  return groups;
}

export const CAPTION_GROUPS = buildCaptionGroups();
