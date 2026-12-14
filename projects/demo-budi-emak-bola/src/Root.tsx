import React from "react";
import { Composition } from "remotion";
import { BudiEmakBola, FPS, TOTAL_FRAMES } from "./BudiEmakBola";

export const Root: React.FC = () => {
  return (
    <Composition
      id="BudiEmakBola"
      component={BudiEmakBola}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={720}
      height={1280}
    />
  );
};
