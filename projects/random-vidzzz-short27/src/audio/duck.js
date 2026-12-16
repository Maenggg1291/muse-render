/**
 * Music ducking, computed as a pure function of time.
 *
 * The duck is deliberately NOT baked into music.mp3. A baked curve is tied to
 * one voice-over: a buyer who records a new take gets the old take's duck
 * points, and a new duration truncates the stem. Reading the sentence times
 * here keeps the stem neutral and re-times the duck automatically.
 */

export const DUCK_DB = -12;
export const DUCK_DEPTH = Math.pow(10, DUCK_DB / 20); // 0.251
export const ATTACK_S = 0.12;
export const RELEASE_S = 0.3;

function smoothstep(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

/**
 * @param {number} t seconds
 * @param {{start:number, speech_end:number}[]} sentences
 * @returns {number} gain multiplier in [DUCK_DEPTH, 1]
 */
export function duckGain(t, sentences) {
  if (!sentences || sentences.length === 0) return 1;

  let gain = 1;
  for (const s of sentences) {
    const start = s.start;
    const end = s.speech_end ?? s.end;
    if (end <= start) continue;

    // Attack: ramp down over [start - ATTACK_S, start].
    if (t >= start - ATTACK_S && t < start) {
      const u = (t - (start - ATTACK_S)) / ATTACK_S;
      const g = 1 - (1 - DUCK_DEPTH) * smoothstep(u);
      gain = Math.min(gain, g);
      continue;
    }
    // Hold: fully ducked for the whole spoken span.
    if (t >= start && t <= end) {
      gain = Math.min(gain, DUCK_DEPTH);
      continue;
    }
    // Release: ramp back over [end, end + RELEASE_S].
    if (t > end && t < end + RELEASE_S) {
      const u = (t - end) / RELEASE_S;
      const g = DUCK_DEPTH + (1 - DUCK_DEPTH) * smoothstep(u);
      gain = Math.min(gain, g);
    }
  }
  return gain;
}
