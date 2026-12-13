import React from "react";
import { Composition } from "remotion";
import { FPS, TOTAL_FRAMES, VsComparison } from "./VsComparison";

export const Root: React.FC = () => {
  return (
    <Composition
      id="VsComparison09"
      component={VsComparison}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={720}
      height={1280}
    />
  );
};
