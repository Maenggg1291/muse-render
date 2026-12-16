import vo from '../../voiceover.wav';
import music from './music.mp3';
import sfx from './sfx.mp3';

/**
 * Audio sources for the composition.
 *
 * A missing stem cannot be reported from here. `import music from
 * './music.mp3'` is resolved by webpack at bundle time: if the file is absent
 * the bundle fails before any module code runs, so an `if (!music)` branch is
 * unreachable — the buyer sees `src/audio/music.mp3 doesn't exist` from
 * webpack and never sees a repair hint. That check lives where it can run:
 *
 * - `tools/preflight_audio.py`, called by `render.bat` and `test_render.bat`
 *   before the bundler starts;
 * - `tests/test_preflight_audio.py`, which pins the message.
 *
 * This module stays a plain re-export so the bundle has one place to change
 * if a stem moves.
 */
export function getAudioSources() {
  return { vo, music, sfx };
}
