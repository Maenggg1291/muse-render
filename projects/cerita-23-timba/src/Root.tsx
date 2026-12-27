import React from "react";
import { Composition } from "remotion";
import { Scene, FPS, TITLE_FRAMES } from "./Scene";
import { WORDS1 } from "./words1";
import { WORDS2 } from "./words2";
import { WORDS3 } from "./words3";
const dur = (w: { end: number }[]) => TITLE_FRAMES + Math.ceil((w[w.length - 1].end + 1.8) * FPS);
export const Root: React.FC = () => (
  <>
    <Composition id="Bagian1" component={Scene} durationInFrames={dur(WORDS1)} fps={FPS} width={1080} height={1920} defaultProps={{ part: 1 }} />
    <Composition id="Bagian2" component={Scene} durationInFrames={dur(WORDS2)} fps={FPS} width={1080} height={1920} defaultProps={{ part: 2 }} />
    <Composition id="Bagian3" component={Scene} durationInFrames={dur(WORDS3)} fps={FPS} width={1080} height={1920} defaultProps={{ part: 3 }} />
  </>
);
