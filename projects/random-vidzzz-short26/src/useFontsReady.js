import { useEffect, useRef, useState } from 'react';
import { cancelRender, continueRender, delayRender } from 'remotion';
import { loadedFaceEntries, missingFaces } from './fontGate.js';

/**
 * Hold the render until both bundled faces are decoded.
 *
 * `createSignTexture` paints text into a canvas once, at world build time. If
 * the face has not loaded yet, Chromium silently draws the fallback serif and
 * the label is baked wrong for the whole shot. Canvas has no reflow, so the
 * gate has to happen before `buildWorld()` runs.
 *
 * Returns true once both faces are usable. While false the caller renders a
 * plain cream frame; Remotion waits on the delayRender handle.
 *
 * The check is on the loaded `FontFace` entries, not `document.fonts.check()`.
 * `check()` answers "no pending loads", which is also true when no `@font-face`
 * rule exists at all — a missing `fonts.css` import shipped serif labels with
 * no error. See `fontGate.js`.
 */
export function useFontsReady() {
  const [ready, setReady] = useState(false);
  const handleRef = useRef(null);
  if (handleRef.current === null) {
    handleRef.current = delayRender('fonts');
  }

  useEffect(() => {
    let cancelled = false;
    const handle = handleRef.current;

    Promise.all([
      document.fonts.load('400 54px Bangers'),
      document.fonts.load('800 40px "Baloo 2"'),
    ])
      .then(() => {
        if (cancelled) return;
        const missing = missingFaces(loadedFaceEntries(document.fonts));
        if (missing.length > 0) {
          throw new Error(
            `bundled face(s) not loaded: ${missing.join(', ')}`
          );
        }
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        if (cancelled) return;
        cancelRender(
          new Error(`FontLoadError: ${err.message}. Check src/fonts.css and src/fonts/*.woff2`)
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return ready;
}
