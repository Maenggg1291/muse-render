/**
 * Group measured words into caption chunks, and break any chunk that would not
 * fit the frame.
 *
 * Two rules shape a chunk. Structurally it holds at most three words, ends at
 * punctuation, and never crosses a shot cut. Then, if the result is still too
 * wide, it is split at a word boundary.
 *
 * Every chunk is drawn at ONE size. An earlier version shrank a wide chunk
 * instead of splitting it, which made the row change size from caption to
 * caption — "In 1930," at 40 px and "eleven-thousand-ton building ninety" at
 * 28 px in the same video. Splitting keeps the type steady and lets the phrase
 * arrive in two beats, which is how an editor would cut it.
 */

import {
  ADVANCES,
  FALLBACK_ADVANCE_EM,
  LETTER_SPACING_EM,
  WORD_GAP_EM,
} from './textMetrics.js';

export const PUNCT_BREAK = [',', '.', ':', ';', '!', '?'];
export const MAX_WORDS = 3;

/** The one size every caption is drawn at. */
export const CAPTION_FONT_SIZE = 40;

/** Usable row width: 720 px canvas less the layer's 40 px side padding. */
export const CAPTION_MAX_WIDTH = 640;

/**
 * Room kept for the active word's highlight box and the text stroke.
 *
 * The active word is padded 8 px per side and scaled 1.08 about its centre, so
 * it is charged its own width × 0.08 plus the padding. Every word bleeds half
 * the 6 px stroke per side, which is 6 px per word, not 8 px per chunk.
 */
const ACTIVE_PAD_PX = 16;
const ACTIVE_POP = 0.08;
const STROKE_BLEED_PER_WORD_PX = 6;

/** Width of one word in px at CAPTION_FONT_SIZE. */
export function wordWidthPx(word) {
  const text = word.word ?? word;
  let em = 0;
  for (const ch of text) {
    em += ADVANCES[ch] ?? FALLBACK_ADVANCE_EM;
  }
  em += LETTER_SPACING_EM * text.length;
  return em * CAPTION_FONT_SIZE;
}

/**
 * Width of a whole chunk in px, including the gaps between words, the active
 * word's highlight box and the paint of the text stroke. The reservation is
 * included here so a caller can compare against CAPTION_MAX_WIDTH directly,
 * with no second rule to remember.
 */
export function chunkWidthPx(chunk) {
  const n = chunk.words.length;
  if (n === 0) return 0;
  const text = chunk.words.reduce((sum, w) => sum + wordWidthPx(w), 0);
  const gaps = WORD_GAP_EM * CAPTION_FONT_SIZE * (n - 1);
  // Charge the pop to the widest word: whichever word is active, the row must
  // fit at that word's scaled width.
  const widest = Math.max(...chunk.words.map(wordWidthPx));
  const pop = ACTIVE_POP * (widest + ACTIVE_PAD_PX);
  return text + gaps + ACTIVE_PAD_PX + pop + STROKE_BLEED_PER_WORD_PX * n;
}

const asChunk = (words, shot) => ({
  words,
  start: words[0].start,
  end: words[words.length - 1].end,
  shot,
});

/**
 * Break `chunk` at word boundaries until every part fits the frame.
 *
 * A single word wider than the whole frame is kept as it is. Dropping it would
 * lose the word from the video, and no split can make one word narrower.
 *
 * @returns {object[]} one or more chunks, in order, tiling the original span
 */
export function splitChunkToFit(chunk) {
  if (chunk.words.length <= 1 || chunkWidthPx(chunk) <= CAPTION_MAX_WIDTH) {
    return [chunk];
  }

  const parts = [];
  let current = [];

  for (const word of chunk.words) {
    const trial = [...current, word];
    if (current.length > 0 && chunkWidthPx({ words: trial }) > CAPTION_MAX_WIDTH) {
      parts.push(asChunk(current, chunk.shot));
      current = [word];
    } else {
      current = trial;
    }
  }
  if (current.length > 0) parts.push(asChunk(current, chunk.shot));

  return parts;
}

/**
 * @param {{word:string, start:number, end:number, shot:number, i:number}[]} words
 * @param {number} maxWords
 * @returns {{words:object[], start:number, end:number, shot:number}[]}
 */
export function buildChunks(words, maxWords = MAX_WORDS) {
  const chunks = [];
  let current = [];

  const flush = () => {
    if (current.length === 0) return;
    chunks.push(...splitChunkToFit(asChunk(current, current[0].shot)));
    current = [];
  };

  for (const w of words) {
    if (current.length > 0) {
      const prev = current[current.length - 1];
      const crossesShot = prev.shot !== w.shot;
      const prevEndsSentence = PUNCT_BREAK.some((p) => prev.word.endsWith(p));
      if (crossesShot || prevEndsSentence || current.length >= maxWords) {
        flush();
      }
    }
    current.push(w);
  }
  flush();
  return chunks;
}

/**
 * Give every word in a chunk a highlight window.
 *
 * A word keeps its measured interval. The highlight must land on the word the
 * viewer hears: splitting the whole chunk evenly put "Indianapolis" on screen
 * while "rotated" was being spoken, because a four-syllable word and a
 * one-syllable word do not take equal time.
 *
 * Two script words can share one ASR token boundary, so a word's measured
 * interval may be zero-length. Those words — and any gap the measured times
 * leave behind — are filled from the neighbouring words so the windows still
 * tile the chunk: every word gets a turn, none overlaps.
 */
export function wordWindows(chunk) {
  const n = chunk.words.length;
  if (n === 0) return [];

  const span = chunk.end - chunk.start;
  if (span <= 0) {
    return chunk.words.map(() => ({ start: chunk.start, end: chunk.start }));
  }

  // Measured windows, clamped into the chunk.
  const raw = chunk.words.map((w) => ({
    start: Math.max(chunk.start, Math.min(chunk.end, w.start)),
    end: Math.max(chunk.start, Math.min(chunk.end, w.end)),
  }));

  // Any word whose measured interval is empty borrows a turn: first from the
  // gap that follows the previous word, and if there is no gap at all, from
  // the next spoken word's own interval.
  const out = raw.map((r) => ({ ...r }));
  let i = 0;
  while (i < n) {
    if (out[i].end > out[i].start) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < n && !(out[j].end > out[j].start)) j += 1;
    const from = i === 0 ? chunk.start : out[i - 1].end;
    const to = j < n ? out[j].start : chunk.end;
    const gap = Math.max(0, to - from);
    if (gap > 0) {
      const share = gap / (j - i);
      for (let k = i; k < j; k++) {
        out[k] = { start: from + share * (k - i), end: from + share * (k - i + 1) };
      }
    } else if (j < n) {
      // No gap: carve the turn out of the next spoken word's opening.
      const turn = Math.min(0.12, (out[j].end - out[j].start) / 2);
      for (let k = i; k < j; k++) {
        out[k] = { start: out[j].start, end: out[j].start + turn };
      }
      out[j].start = out[j].start + turn;
    } else if (i > 0) {
      // Trailing zero-length word with no following word: carve from the
      // previous word's tail, which is silence the viewer never hears a word
      // in.
      const turn = Math.min(0.12, (out[i - 1].end - out[i - 1].start) / 2);
      out[i - 1].end = out[i - 1].end - turn;
      for (let k = i; k < j; k++) {
        out[k] = {
          start: out[i - 1].end + turn * (k - i),
          end: out[i - 1].end + turn * (k - i + 1),
        };
      }
    }
    i = j;
  }

  // Close any gap left between measured words by extending the earlier word.
  for (let k = 1; k < n; k++) {
    if (out[k].start > out[k - 1].end) out[k - 1].end = out[k].start;
  }
  out[0].start = chunk.start;
  out[n - 1].end = chunk.end;
  return out;
}

/**
 * Find the chunk visible at time `t`, or null.
 * A chunk stays 120 ms after its last word ends, but yields immediately to a
 * chunk that has already started — chunks are contiguous, so the hold would
 * otherwise flash the finished phrase under the next one for four frames.
 */
export function chunkAt(chunks, t, holdSeconds = 0.12) {
  let found = null;
  for (const c of chunks) {
    if (t >= c.start && t <= c.end + holdSeconds) found = c;
    else if (c.start > t) break;
  }
  return found;
}

/**
 * Index of the word inside a chunk that is being spoken at time `t`.
 * Uses the proportional windows, so a zero-length measured word still gets
 * its turn on screen.
 */
export function activeWordIndex(chunk, t) {
  if (!chunk || chunk.words.length === 0) return -1;
  const windows = wordWindows(chunk);
  for (let i = 0; i < windows.length; i++) {
    if (t < windows[i].end) return i;
  }
  return windows.length - 1;
}
