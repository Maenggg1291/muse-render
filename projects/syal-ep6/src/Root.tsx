import React from "react";
import { Composition } from "remotion";
import { ApiKecil, FPS, TOTAL_FRAMES } from "./ApiKecil";
export const Root: React.FC = () => (
  <Composition id="ApiKecilEp6" component={ApiKecil} durationInFrames={TOTAL_FRAMES} fps={FPS} width={720} height={1280} />
);
