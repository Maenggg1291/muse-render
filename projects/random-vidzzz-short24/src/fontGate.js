/**
 * Decide whether the two bundled faces are really usable.
 *
 * `document.fonts.check()` cannot answer this. It reports "no pending loads",
 * so it returns true for a family that does not exist at all: with no
 * `@font-face` rule for `Bangers`, Chromium paints the next family in the
 * stack (`cursive`, i.e. a serif) and `check('400 54px Bangers')` still says
 * true. A missing `fonts.css` import therefore shipped every in-world label in
 * serif with no error.
 *
 * The only evidence that a face resolved is a `FontFace` entry whose
 * `family` matches and whose `status` is `loaded`.
 */
export const REQUIRED_FACES = [
  { family: 'Bangers', weight: '400' },
  { family: 'Baloo 2', weight: '800' },
];

/**
 * @param {{family:string, status:string}[]} entries FontFaceSet entries
 * @returns {string[]} the required faces that are not loaded, by family
 */
export function missingFaces(entries) {
  return REQUIRED_FACES.filter(
    (req) => !entries.some(
      (e) => e.family === req.family && e.status === 'loaded',
    ),
  ).map((req) => req.family);
}

/** Read the live FontFaceSet as plain entries, for `missingFaces`. */
export function loadedFaceEntries(fontSet) {
  const out = [];
  fontSet.forEach((face) => {
    out.push({ family: face.family, status: face.status });
  });
  return out;
}
